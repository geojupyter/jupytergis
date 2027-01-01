import {
  stacAssetEntries,
  stacAssetKind,
  stacImageCoordinates,
} from '@/src/mainview/adapters/maplibre/stacAssets';

describe('stacAssetKind', () => {
  it('classifies GeoTIFF and COG media types', () => {
    expect(stacAssetKind('image/tiff; application=geotiff')).toBe('cog');
    expect(
      stacAssetKind('image/tiff; application=geotiff; profile=cloud-optimized'),
    ).toBe('cog');
    expect(stacAssetKind('image/vnd.stac.geotiff')).toBe('cog');
  });

  it('classifies GeoJSON', () => {
    expect(stacAssetKind('application/geo+json')).toBe('geojson');
  });

  it('classifies browser images', () => {
    expect(stacAssetKind('image/png')).toBe('image');
    expect(stacAssetKind('IMAGE/JPEG')).toBe('image');
  });

  it('classifies Zarr by prefix', () => {
    expect(stacAssetKind('application/vnd.zarr; version=3')).toBe('zarr');
    expect(stacAssetKind('application/x-zarr')).toBe('zarr');
  });

  it('is case insensitive and trims', () => {
    expect(stacAssetKind('  Application/Geo+JSON ')).toBe('geojson');
  });

  it('falls back to unsupported', () => {
    expect(stacAssetKind(undefined)).toBe('unsupported');
    expect(stacAssetKind('application/x-unknown')).toBe('unsupported');
  });
});

describe('stacAssetEntries', () => {
  it('keeps the asset order', () => {
    const item = {
      assets: {
        first: { href: 'https://example.test/first.tif' },
        second: { href: 'https://example.test/second.json' },
      },
    };

    expect(stacAssetEntries(item).map(([key]) => key)).toEqual([
      'first',
      'second',
    ]);
  });

  it('drops assets without an href', () => {
    const item = {
      assets: {
        good: { href: 'https://example.test/good.tif' },
        bad: { type: 'image/png' } as unknown as { href: string },
      },
    };

    expect(stacAssetEntries(item).map(([key]) => key)).toEqual(['good']);
  });

  it('handles a missing item', () => {
    expect(stacAssetEntries(undefined)).toEqual([]);
  });
});

describe('stacImageCoordinates', () => {
  it('turns a bbox into clockwise corner coordinates', () => {
    expect(stacImageCoordinates([-10, -5, 10, 5])).toEqual([
      [-10, 5],
      [10, 5],
      [10, -5],
      [-10, -5],
    ]);
  });

  it('returns undefined for invalid bboxes', () => {
    expect(stacImageCoordinates(undefined)).toBeUndefined();
    expect(stacImageCoordinates([1, 2, 3])).toBeUndefined();
    expect(stacImageCoordinates([1, 2, Number.NaN, 4])).toBeUndefined();
  });
});
