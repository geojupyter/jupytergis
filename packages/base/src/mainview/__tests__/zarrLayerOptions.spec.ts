import type { IGeoZarrSource } from '@jupytergis/schema';

import {
  buildGeoZarrLayerOptions,
  geoZarrBandName,
  geoZarrClim,
  percentileClim,
} from '../adapters/maplibre/zarrLayerOptions';

const SOURCE_URL = 'https://example.com/store.zarr';

const DISCOVERED_BANDS = [
  { band: 4, name: 'b04', stats: { minimum: 0, maximum: 255 } },
  { band: 3, name: 'b03', stats: { minimum: 0, maximum: 255 } },
];

const geoZarrSource = (
  overrides: Partial<IGeoZarrSource> = {},
): IGeoZarrSource => ({ url: SOURCE_URL, ...overrides });

describe('geoZarrBandName', () => {
  it('prefers configured bands, then discovered bands, then b04', () => {
    expect(
      geoZarrBandName(geoZarrSource({ bands: ['b02'] }), DISCOVERED_BANDS),
    ).toBe('b02');
    expect(geoZarrBandName(geoZarrSource(), DISCOVERED_BANDS)).toBe('b04');
    expect(geoZarrBandName(geoZarrSource(), [])).toBe('b04');
  });
});

describe('geoZarrClim', () => {
  it('uses matching band stats and falls back to 0-1', () => {
    const bands = [
      { band: 1, name: 'temp', stats: { minimum: 1, maximum: 9 } },
    ];

    expect(geoZarrClim('temp', bands)).toEqual([1, 9]);
    expect(geoZarrClim('temperature_2m', DISCOVERED_BANDS)).toEqual([0, 1]);
  });
});

describe('percentileClim', () => {
  it('returns the 2nd and 98th percentiles', () => {
    const values = Array.from({ length: 100 }, (_, index) => index);

    expect(percentileClim(values)).toEqual([2, 98]);
  });

  it('ignores non-finite values', () => {
    expect(percentileClim([NaN, 0, 1, Infinity, 2, 3])).toEqual([0, 3]);
  });

  it('returns undefined without a finite range', () => {
    expect(percentileClim([NaN, Infinity])).toBeUndefined();
    expect(percentileClim([5, 5, 5])).toBeUndefined();
  });
});

describe('buildGeoZarrLayerOptions', () => {
  it('maps the input onto zarr-layer options', () => {
    const options = buildGeoZarrLayerOptions({
      layerId: 'layer-1',
      url: SOURCE_URL,
      variable: 'b04',
      clim: [0, 255],
      opacity: 0.5,
    });

    expect(options).toEqual({
      id: 'layer-1',
      source: SOURCE_URL,
      variable: 'b04',
      clim: [0, 255],
      colormap: ['#000000', '#ffffff'],
      opacity: 0.5,
    });
  });
});
