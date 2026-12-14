import { GeoTIFF } from 'geotiff';

import {
  getSampleBlocks,
  getSamplingImage,
  MAX_PIXELS_FOR_BLOCK_SAMPLING,
  MAX_PIXELS_FOR_SAMPLING,
  MAX_SAMPLED_BLOCKS,
  sampleBandRanges,
} from '../geotiffSampling';

interface IFakeImage {
  width: number;
  height: number;
  bands?: number;
  subfileType?: number;
  noData?: number | null;
  data?: number[][];
  /** Tile size, or strip size (width × rows per strip) for untiled files. */
  tileWidth?: number;
  tileHeight?: number;
}

/**
 * A stand-in for geotiff.js's GeoTIFF that records which images had their
 * pixels read, and which windows.
 */
function fakeTiff(images: IFakeImage[]) {
  const reads: number[] = [];
  const windows: number[][] = [];
  const toImage = (spec: IFakeImage, index: number) => ({
    getWidth: () => spec.width,
    getHeight: () => spec.height,
    getTileWidth: () => spec.tileWidth ?? spec.width,
    getTileHeight: () => spec.tileHeight ?? spec.height,
    getSamplesPerPixel: () => spec.bands ?? 1,
    getFileDirectory: () => ({ NewSubfileType: spec.subfileType ?? 0 }),
    getGDALNoData: () => spec.noData ?? null,
    readRasters: async (options: { window?: number[] } = {}) => {
      reads.push(index);
      if (options.window) {
        windows.push(options.window);
      }
      return (spec.data ?? []).map((band) => Float64Array.from(band));
    },
  });
  const tiff = {
    getImageCount: async () => images.length,
    getImage: async (index = 0) => toImage(images[index], index),
  } as unknown as GeoTIFF;
  return { tiff, reads, windows };
}

describe('getSamplingImage', () => {
  it('picks the smallest overview', async () => {
    const { tiff } = fakeTiff([
      { width: 40000, height: 25000 },
      { width: 20000, height: 12500 },
      { width: 300, height: 200 },
      { width: 5000, height: 3000 },
    ]);
    expect((await getSamplingImage(tiff))?.getWidth()).toBe(300);
  });

  it('skips masks and images with another band count', async () => {
    const { tiff } = fakeTiff([
      { width: 40000, height: 25000, bands: 4 },
      { width: 600, height: 400, bands: 4 },
      { width: 300, height: 200, bands: 4, subfileType: 1 | 4 },
      { width: 150, height: 100, bands: 1 },
    ]);
    expect((await getSamplingImage(tiff))?.getWidth()).toBe(600);
  });

  it('returns the full resolution image when it is small enough', async () => {
    const { tiff } = fakeTiff([{ width: 1000, height: 1000 }]);
    expect((await getSamplingImage(tiff))?.getWidth()).toBe(1000);
  });

  it('returns nothing for a large GeoTIFF without overviews', async () => {
    const { tiff } = fakeTiff([
      { width: MAX_PIXELS_FOR_SAMPLING + 1, height: 1 },
    ]);
    expect(await getSamplingImage(tiff)).toBeUndefined();
  });
});

describe('sampleBandRanges', () => {
  it('reads only the smallest overview, ignoring nodata', async () => {
    const { tiff, reads } = fakeTiff([
      { width: 40000, height: 25000, bands: 2, noData: 0 },
      {
        width: 300,
        height: 200,
        bands: 2,
        data: [
          [0, 12, 7, 30],
          [5, 0, NaN, 9],
        ],
      },
    ]);
    expect(await sampleBandRanges(tiff)).toEqual({
      method: 'image',
      ranges: [
        { minimum: 7, maximum: 30 },
        { minimum: 5, maximum: 9 },
      ],
    });
    expect(reads).toEqual([1]);
  });

  it('samples a few tiles of a large tiled GeoTIFF without overviews', async () => {
    const { tiff, reads, windows } = fakeTiff([
      {
        width: 40000,
        height: 25000,
        tileWidth: 512,
        tileHeight: 512,
        noData: 0,
        data: [[0, 3, 250]],
      },
    ]);
    expect(await sampleBandRanges(tiff)).toEqual({
      method: 'blocks',
      ranges: [{ minimum: 3, maximum: 250 }],
    });
    expect(reads.length).toBe(MAX_SAMPLED_BLOCKS);
    for (const [left, top, right, bottom] of windows) {
      // Each window is exactly one tile.
      expect(left % 512).toBe(0);
      expect(top % 512).toBe(0);
      expect(right - left).toBeLessThanOrEqual(512);
      expect(bottom - top).toBeLessThanOrEqual(512);
    }
  });

  it('never reads pixels when a single block is too large', async () => {
    // An untiled file stored as one strip: any read decodes all of it.
    const { tiff, reads } = fakeTiff([
      { width: 40000, height: 25000, data: [[1, 2, 3]] },
    ]);
    expect(await sampleBandRanges(tiff)).toBeUndefined();
    expect(reads).toEqual([]);
  });
});

describe('getSampleBlocks', () => {
  const blocksOf = async (spec: IFakeImage) =>
    getSampleBlocks(await fakeTiff([spec]).tiff.getImage(0));

  it('spreads tiles over the image, within the pixel budget', async () => {
    const windows = await blocksOf({
      width: 40000,
      height: 25000,
      tileWidth: 1024,
      tileHeight: 1024,
    });
    expect(windows.length).toBe(4);
    const decoded = windows.reduce(
      (sum, [l, t, r, b]) => sum + (r - l) * (b - t),
      0,
    );
    expect(decoded).toBeLessThanOrEqual(MAX_PIXELS_FOR_BLOCK_SAMPLING);
    const lefts = new Set(windows.map((w) => w[0]));
    const tops = new Set(windows.map((w) => w[1]));
    expect(lefts.size).toBeGreaterThan(1);
    expect(tops.size).toBeGreaterThan(1);
  });

  it('picks strips of an untiled image', async () => {
    const windows = await blocksOf({
      width: 40000,
      height: 25000,
      tileWidth: 40000,
      tileHeight: 1,
    });
    expect(windows.length).toBe(MAX_SAMPLED_BLOCKS);
    for (const [left, top, right, bottom] of windows) {
      expect([left, right, bottom - top]).toEqual([0, 40000, 1]);
    }
    expect(new Set(windows.map((w) => w[1])).size).toBe(MAX_SAMPLED_BLOCKS);
  });

  it('clips edge tiles to the image', async () => {
    const windows = await blocksOf({
      width: 600,
      height: 600,
      tileWidth: 512,
      tileHeight: 512,
    });
    expect(windows).toEqual([
      [0, 0, 512, 512],
      [512, 0, 600, 512],
      [0, 512, 512, 600],
      [512, 512, 600, 600],
    ]);
  });
});
