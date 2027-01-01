import type { IGeoZarrLayer } from '@jupytergis/schema';

import { zarrSymbologyOptions } from '../adapters/maplibre/zarrSymbology';

const BAND_NAMES = ['b04', 'b03', 'b02'];

const symbologyState = (value: unknown) =>
  value as IGeoZarrLayer['symbologyState'];

const stateWithMapping = (mapping: unknown) =>
  symbologyState({
    layers: [{ id: 'layer', rules: [{ mappings: [mapping] }] }],
  });

describe('zarrSymbologyOptions', () => {
  it('maps a band field, domain and color stops', () => {
    const options = zarrSymbologyOptions(
      stateWithMapping({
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
      stateWithMapping({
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
      }),
      BAND_NAMES,
    );

    expect(options.bandName).toBe('b03');
    expect(options.clim).toEqual([-1, 9]);
  });

  it('ignores symbology without color encodings', () => {
    expect(zarrSymbologyOptions(undefined, BAND_NAMES)).toEqual({});
    expect(
      zarrSymbologyOptions(
        stateWithMapping({
          fields: ['band_1'],
          encodings: ['stroke-width'],
          scale: { scheme: 'scalar', params: { domain: [0, 5] } },
        }),
        BAND_NAMES,
      ),
    ).toEqual({});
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
