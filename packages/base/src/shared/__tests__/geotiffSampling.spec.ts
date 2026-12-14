import { GeoTIFF } from 'geotiff';

import {
  getSamplingImage,
  MAX_PIXELS_FOR_SAMPLING,
  sampleBandRanges,
} from '../geotiffSampling';

interface IFakeImage {
  width: number;
  height: number;
  bands?: number;
  subfileType?: number;
  noData?: number | null;
  data?: number[][];
}

/**
 * A stand-in for geotiff.js's GeoTIFF that records which images had their
 * pixels read.
 */
function fakeTiff(images: IFakeImage[]) {
  const reads: number[] = [];
  const toImage = (spec: IFakeImage, index: number) => ({
    getWidth: () => spec.width,
    getHeight: () => spec.height,
    getSamplesPerPixel: () => spec.bands ?? 1,
    getFileDirectory: () => ({ NewSubfileType: spec.subfileType ?? 0 }),
    getGDALNoData: () => spec.noData ?? null,
    readRasters: async () => {
      reads.push(index);
      return (spec.data ?? []).map((band) => Float64Array.from(band));
    },
  });
  const tiff = {
    getImageCount: async () => images.length,
    getImage: async (index = 0) => toImage(images[index], index),
  } as unknown as GeoTIFF;
  return { tiff, reads };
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
    expect(await sampleBandRanges(tiff)).toEqual([
      { minimum: 7, maximum: 30 },
      { minimum: 5, maximum: 9 },
    ]);
    expect(reads).toEqual([1]);
  });

  it('never reads pixels of a large GeoTIFF without overviews', async () => {
    const { tiff, reads } = fakeTiff([
      { width: 40000, height: 25000, data: [[1, 2, 3]] },
    ]);
    expect(await sampleBandRanges(tiff)).toBeUndefined();
    expect(reads).toEqual([]);
  });
});
