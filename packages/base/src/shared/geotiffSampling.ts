import { GeoTIFF, GeoTIFFImage } from 'geotiff';

/**
 * Largest image we are willing to decode to look at pixel values (e.g. to
 * estimate band ranges). geotiff.js decodes the whole image before it
 * resamples, so this bounds what a sample costs. Files without an image this
 * small (e.g. a large GeoTIFF without overviews) are never read for pixels.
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
 * Estimate every band's value range from a downsampled read of the smallest
 * overview, skipping nodata and non-finite values.
 *
 * Returns `undefined`, without reading any pixels, when the GeoTIFF has no
 * image small enough (see `getSamplingImage`) or the read fails.
 */
export async function sampleBandRanges(
  tiff: GeoTIFF,
): Promise<{ minimum: number; maximum: number }[] | undefined> {
  const image = await getSamplingImage(tiff);
  if (!image) {
    return undefined;
  }

  try {
    const rasters = await image.readRasters({
      width: Math.min(SAMPLE_SIZE, image.getWidth()),
      height: Math.min(SAMPLE_SIZE, image.getHeight()),
      resampleMethod: 'nearest',
    });

    if (!Array.isArray(rasters)) {
      return undefined;
    }

    const noData = (await tiff.getImage(0)).getGDALNoData();

    return rasters.map((band) => {
      let minimum = Infinity;
      let maximum = -Infinity;

      for (let i = 0; i < band.length; i++) {
        const value = band[i];
        if (!Number.isFinite(value) || value === noData) {
          continue;
        }
        if (value < minimum) {
          minimum = value;
        }
        if (value > maximum) {
          maximum = value;
        }
      }

      return { minimum, maximum };
    });
  } catch {
    return undefined;
  }
}

function pixelCount(image: GeoTIFFImage): number {
  return image.getWidth() * image.getHeight();
}
