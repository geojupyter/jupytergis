import type { IGeoZarrSource } from '@jupytergis/schema';

import {
  buildGeoZarrLayerOptions,
  geoZarrClim,
  geoZarrSelector,
  geoZarrVariable,
  percentileClim,
} from '../adapters/maplibre/zarrLayerOptions';

const SOURCE_URL = 'https://example.com/store.zarr';

const DISCOVERED_BANDS = [
  {
    band: 4,
    name: 'b04',
    stats: { minimum: 0, maximum: 255 },
  },
  {
    band: 3,
    name: 'b03',
    stats: { minimum: 0, maximum: 255 },
  },
];

function geoZarrSource(
  overrides: Partial<IGeoZarrSource> = {},
): IGeoZarrSource {
  return { url: SOURCE_URL, ...overrides };
}

describe('geoZarrVariable', () => {
  it('prefers the explicit variable over bands and discovery', () => {
    const source = geoZarrSource({
      variable: 'temperature_2m',
      bands: ['b02'],
    });

    expect(geoZarrVariable(source, DISCOVERED_BANDS)).toBe('temperature_2m');
  });

  it('uses the first configured band when no variable is set', () => {
    const source = geoZarrSource({ bands: ['b02', 'b03'] });

    expect(geoZarrVariable(source, DISCOVERED_BANDS)).toBe('b02');
  });

  it('uses the first discovered band when nothing is configured', () => {
    expect(geoZarrVariable(geoZarrSource(), DISCOVERED_BANDS)).toBe('b04');
  });

  it('falls back to b04 when nothing is known', () => {
    expect(geoZarrVariable(geoZarrSource(), [])).toBe('b04');
  });
});

describe('geoZarrClim', () => {
  it('uses the stats of the matching band', () => {
    const bands = [
      { band: 1, name: 'temp', stats: { minimum: 1, maximum: 9 } },
    ];

    expect(geoZarrClim('temp', bands)).toEqual([1, 9]);
  });

  it('falls back to 0-1 when the variable is not discovered', () => {
    expect(geoZarrClim('temperature_2m', DISCOVERED_BANDS)).toEqual([0, 1]);
  });
});

describe('geoZarrSelector', () => {
  it('returns an empty selector when there are no dimensions', () => {
    expect(geoZarrSelector(undefined)).toEqual({});
  });

  it('treats numeric dimension values as indices', () => {
    expect(geoZarrSelector({ lead_time: 2 })).toEqual({
      lead_time: { selected: 2, type: 'index' },
    });
  });

  it('passes string dimension values through as coordinate labels', () => {
    expect(geoZarrSelector({ init_time: '2024-01-01' })).toEqual({
      init_time: '2024-01-01',
    });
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

  it('returns undefined when there are no finite values', () => {
    expect(percentileClim([NaN, Infinity])).toBeUndefined();
  });

  it('returns undefined when all values are equal', () => {
    expect(percentileClim([5, 5, 5])).toBeUndefined();
  });
});

describe('buildGeoZarrLayerOptions', () => {
  it('maps the input onto zarr-layer options with a grayscale colormap', () => {
    const options = buildGeoZarrLayerOptions({
      layerId: 'layer-1',
      url: SOURCE_URL,
      variable: 'b04',
      clim: [0, 255],
      opacity: 0.5,
      selector: {},
    });

    expect(options).toEqual({
      id: 'layer-1',
      source: SOURCE_URL,
      variable: 'b04',
      clim: [0, 255],
      colormap: ['#000000', '#ffffff'],
      opacity: 0.5,
      selector: {},
    });
  });

  it('defaults opacity to 1', () => {
    const options = buildGeoZarrLayerOptions({
      layerId: 'layer-1',
      url: SOURCE_URL,
      variable: 'b04',
      clim: [0, 255],
      selector: {},
    });

    expect(options.opacity).toBe(1);
  });
});
