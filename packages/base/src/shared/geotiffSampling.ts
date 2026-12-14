import { GeoTIFF, GeoTIFFImage } from 'geotiff';

/**
 * Largest image we are willing to decode to look at pixel values (e.g. to
 * estimate band ranges). geotiff.js decodes the whole image before it
 * resamples, so this bounds what a sample costs. Files without an image this
 * small (e.g. a large GeoTIFF without overviews) are only sampled by blocks
 * (see `sampleBandRanges`).
 */
export const MAX_PIXELS_FOR_SAMPLING = 16_000_000;

/**
 * Size samples are resampled down to. Enough to characterize the value range,
 * small enough to scan instantly.
 */
export const SAMPLE_SIZE = 128;

/**
 * NewSubfileType bit marking a transparency mask rather than image data.
 */
const MASK_SUBFILE_BIT = 4;

/**
 * The smallest image (overview) of the GeoTIFF that is cheap enough to decode,
 * or `undefined` when even the smallest one is above
 * `MAX_PIXELS_FOR_SAMPLING`.
 *
 * Masks, and images with another band count than the full resolution one,
 * are skipped: a COG may store mask overviews next to its data overviews.
 */
export async function getSamplingImage(
  tiff: GeoTIFF,
): Promise<GeoTIFFImage | undefined> {
  const imageCount = await tiff.getImageCount();
  const fullResolution = await tiff.getImage(0);
  const bandCount = fullResolution.getSamplesPerPixel();

  let smallest = fullResolution;
  for (let index = 1; index < imageCount; index++) {
    const image = await tiff.getImage(index);
    const subfileType = image.getFileDirectory()?.NewSubfileType ?? 0;
    if (
      subfileType & MASK_SUBFILE_BIT ||
      image.getSamplesPerPixel() !== bandCount
    ) {
      continue;
    }
    if (pixelCount(image) < pixelCount(smallest)) {
      smallest = image;
    }
  }

  return pixelCount(smallest) <= MAX_PIXELS_FOR_SAMPLING ? smallest : undefined;
}

/**
 * Most blocks (tiles, or strips) read when sampling the full resolution image
 * of a GeoTIFF that has no small enough overview.
 */
export const MAX_SAMPLED_BLOCKS = 16;

/**
 * Most pixels decoded, all blocks together, when sampling blocks: 16 tiles of
 * 512 × 512, a common COG tile size.
 */
export const MAX_PIXELS_FOR_BLOCK_SAMPLING = MAX_SAMPLED_BLOCKS * 512 * 512;

export interface IBandRange {
  minimum: number;
  maximum: number;
}

export interface IBandRangeSample {
  /** Per band. A band with no valid sampled value has infinite bounds. */
  ranges: IBandRange[];
  /**
   * `image`: a downsampled read of a whole image (an overview, or the full
   * resolution image when small enough). `blocks`: a few tiles or strips of
   * the full resolution image, spread over it.
   */
  method: 'image' | 'blocks';
}

/**
 * Estimate every band's value range without reading the whole file, skipping
 * nodata and non-finite values:
 *
 * - from a downsampled read of the smallest overview small enough to decode;
 * - otherwise from a few blocks (tiles or strips) spread over the full
 *   resolution image, as long as they fit in `MAX_PIXELS_FOR_BLOCK_SAMPLING`.
 *
 * Returns `undefined` when neither is possible (e.g. a huge single-strip
 * image) or the read fails.
 */
export async function sampleBandRanges(
  tiff: GeoTIFF,
): Promise<IBandRangeSample | undefined> {
  try {
    const fullResolution = await tiff.getImage(0);
    const noData = fullResolution.getGDALNoData();

    const image = await getSamplingImage(tiff);
    if (image) {
      const rasters = await image.readRasters({
        width: Math.min(SAMPLE_SIZE, image.getWidth()),
        height: Math.min(SAMPLE_SIZE, image.getHeight()),
        resampleMethod: 'nearest',
      });
      if (!Array.isArray(rasters)) {
        return undefined;
      }
      return { ranges: bandRanges([rasters], noData), method: 'image' };
    }

    const windows = getSampleBlocks(fullResolution);
    if (!windows.length) {
      return undefined;
    }

    const reads = [];
    for (const window of windows) {
      const rasters = await fullResolution.readRasters({
        window,
        width: Math.min(SAMPLE_SIZE, window[2] - window[0]),
        height: Math.min(SAMPLE_SIZE, window[3] - window[1]),
        resampleMethod: 'nearest',
      });
      if (!Array.isArray(rasters)) {
        return undefined;
      }
      reads.push(rasters);
    }
    return { ranges: bandRanges(reads, noData), method: 'blocks' };
  } catch {
    return undefined;
  }
}

/**
 * Windows (`[left, top, right, bottom]`), each exactly one block (tile, or
 * strip for untiled files) of the image, spread evenly over it. Reading one
 * only decodes that block. Empty when a single block is already above
 * `MAX_PIXELS_FOR_BLOCK_SAMPLING`.
 */
export function getSampleBlocks(image: GeoTIFFImage): number[][] {
  const width = image.getWidth();
  const height = image.getHeight();
  // For untiled files geotiff.js reports the strip size (width × rows).
  const blockWidth = Math.min(image.getTileWidth(), width);
  const blockHeight = Math.min(image.getTileHeight(), height);

  const blocksX = Math.ceil(width / blockWidth);
  const blocksY = Math.ceil(height / blockHeight);
  const maxBlocks = Math.min(
    MAX_SAMPLED_BLOCKS,
    Math.floor(MAX_PIXELS_FOR_BLOCK_SAMPLING / (blockWidth * blockHeight)),
    blocksX * blocksY,
  );
  if (maxBlocks < 1) {
    return [];
  }

  const countX = Math.min(blocksX, Math.ceil(Math.sqrt(maxBlocks)));
  const countY = Math.min(blocksY, Math.floor(maxBlocks / countX));

  const windows: number[][] = [];
  for (let j = 0; j < countY; j++) {
    const by = Math.floor(((j + 0.5) * blocksY) / countY);
    for (let i = 0; i < countX; i++) {
      const bx = Math.floor(((i + 0.5) * blocksX) / countX);
      windows.push([
        bx * blockWidth,
        by * blockHeight,
        Math.min(width, (bx + 1) * blockWidth),
        Math.min(height, (by + 1) * blockHeight),
      ]);
    }
  }
  return windows;
}

/**
 * Per-band min/max over several reads of the same bands.
 */
function bandRanges(
  reads: ArrayLike<number>[][],
  noData: number | null,
): IBandRange[] {
  const ranges: IBandRange[] = reads[0].map(() => ({
    minimum: Infinity,
    maximum: -Infinity,
  }));

  for (const rasters of reads) {
    rasters.forEach((band, b) => {
      const range = ranges[b];
      for (let i = 0; i < band.length; i++) {
        const value = band[i];
        if (!Number.isFinite(value) || value === noData) {
          continue;
        }
        if (value < range.minimum) {
          range.minimum = value;
        }
        if (value > range.maximum) {
          range.maximum = value;
        }
      }
    });
  }

  return ranges;
}

function pixelCount(image: GeoTIFFImage): number {
  return image.getWidth() * image.getHeight();
}
