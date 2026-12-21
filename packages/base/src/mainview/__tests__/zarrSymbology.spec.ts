import type { IGeoZarrLayer } from '@jupytergis/schema';

import { zarrSymbologyOptions } from '../adapters/maplibre/zarrSymbology';

const BAND_NAMES = ['b04', 'b03', 'b02'];

function symbologyState(value: unknown): IGeoZarrLayer['symbologyState'] {
  return value as IGeoZarrLayer['symbologyState'];
}

describe('zarrSymbologyOptions', () => {
  it('returns nothing without symbology', () => {
    expect(zarrSymbologyOptions(undefined, BAND_NAMES)).toEqual({});
  });

  it('maps a band field, domain and color stops', () => {
    const options = zarrSymbologyOptions(
      symbologyState({
        layers: [
          {
            id: 'layer',
            rules: [
              {
                mappings: [
                  {
                    fields: ['band_1'],
                    encodings: ['pixel-color'],
                    scale: {
                      scheme: 'colorMap',
                      params: {
                        name: 'viridis',
                        domain: [0, 0.3],
                        colorStops: [
                          { stop: 0, color: [0, 0, 0, 1] },
                          { stop: 0.3, color: [255, 255, 255, 1] },
                        ],
                      },
                    },
                  },
                ],
              },
            ],
          },
        ],
      }),
      BAND_NAMES,
    );

    expect(options.bandName).toBe('b04');
    expect(options.clim).toEqual([0, 0.3]);
    expect(options.colormap).toEqual([
      [0, 0, 0],
      [255, 255, 255],
    ]);
  });

  it('derives clim from color stops when no domain is given', () => {
    const options = zarrSymbologyOptions(
      symbologyState({
        layers: [
          {
            id: 'layer',
            rules: [
              {
                mappings: [
                  {
                    fields: ['band_2'],
                    encodings: ['fill-color'],
                    scale: {
                      scheme: 'colorMap',
                      params: {
                        colorStops: [
                          { stop: -1, color: [0, 0, 0, 1] },
                          { stop: 9, color: [255, 255, 255, 1] },
                        ],
                      },
                    },
                  },
                ],
              },
            ],
          },
        ],
      }),
      BAND_NAMES,
    );

    expect(options.bandName).toBe('b03');
    expect(options.clim).toEqual([-1, 9]);
  });

  it('ignores mappings that are not color encodings', () => {
    const options = zarrSymbologyOptions(
      symbologyState({
        layers: [
          {
            id: 'layer',
            rules: [
              {
                mappings: [
                  {
                    fields: ['band_1'],
                    encodings: ['stroke-width'],
                    scale: { scheme: 'scalar', params: { domain: [0, 5] } },
                  },
                ],
              },
            ],
          },
        ],
      }),
      BAND_NAMES,
    );

    expect(options).toEqual({});
  });

  it('falls back to the flat band and ramp fields', () => {
    const options = zarrSymbologyOptions(
      symbologyState({ redBand: 2, colorRamp: 'viridis' }),
      BAND_NAMES,
    );

    expect(options.bandName).toBe('b03');
    expect(options.rampName).toBe('viridis');
  });
});
