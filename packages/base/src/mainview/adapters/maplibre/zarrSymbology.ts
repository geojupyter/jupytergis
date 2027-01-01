import type { ColormapArray } from '@carbonplan/zarr-layer';
import type { IGeoZarrLayer } from '@jupytergis/schema';

type RgbColor = [number, number, number];

const COLOR_ENCODINGS = new Set([
  'pixel-color',
  'pixel-rgb',
  'pixel-red',
  'fill-color',
  'fill-red',
]);

export interface IZarrSymbologyOptions {
  bandName?: string;
  clim?: [number, number];
  colormap?: ColormapArray;
  /** Named ramp to resolve into a colormap when no explicit stops exist. */
  rampName?: string;
}

function colormapFromStops(
  stops: Array<{ stop: number | string; color: number[] }>,
): ColormapArray | undefined {
  const colors = stops
    .filter((stop) => Array.isArray(stop.color) && stop.color.length >= 3)
    .map((stop): RgbColor => [stop.color[0], stop.color[1], stop.color[2]]);
  return colors.length >= 2 ? colors : undefined;
}

function climFromStops(
  stops: Array<{ stop: number | string; color: number[] }>,
): [number, number] | undefined {
  const stopValues = stops
    .map((stop) => stop.stop)
    .filter(
      (stop): stop is number =>
        typeof stop === 'number' && Number.isFinite(stop),
    );
  if (stopValues.length < 2) {
    return undefined;
  }
  const minimum = Math.min(...stopValues);
  const maximum = Math.max(...stopValues);

  return maximum > minimum ? [minimum, maximum] : undefined;
}

/**
 * Extracts zarr-layer options (variable, color limits, colormap) from a GeoZarr
 * layer's grammar symbology. Only the first color mapping is represented, since
 * zarr-layer renders a single variable per layer.
 */
export function zarrSymbologyOptions(
  symbologyState: IGeoZarrLayer['symbologyState'],
  bandNames: string[],
): IZarrSymbologyOptions {
  const result: IZarrSymbologyOptions = {};

  for (const grammarLayer of symbologyState?.layers ?? []) {
    for (const rule of grammarLayer.rules ?? []) {
      for (const mapping of rule.mappings ?? []) {
        const encodings = mapping.encodings ?? [];
        if (!encodings.some((encoding) => COLOR_ENCODINGS.has(encoding))) {
          continue;
        }

        const bandField = (mapping.fields ?? []).find((field) =>
          /^band_\d+$/.test(field),
        );
        if (bandField && !result.bandName) {
          const bandNumber = Number(bandField.slice('band_'.length));
          const bandName = bandNames[bandNumber - 1];
          if (bandName) {
            result.bandName = bandName;
          }
        }

        const params = (mapping.scale as { params?: Record<string, unknown> })
          ?.params;
        if (!params) {
          continue;
        }

        const domain = params.domain;
        if (
          !result.clim &&
          Array.isArray(domain) &&
          domain.length === 2 &&
          domain.every(
            (value) => typeof value === 'number' && Number.isFinite(value),
          )
        ) {
          result.clim = [domain[0], domain[1]];
        }

        const stops = Array.isArray(params.colorStops)
          ? (params.colorStops as Array<{
              stop: number | string;
              color: number[];
            }>)
          : [];
        if (stops.length >= 2) {
          result.clim ??= climFromStops(stops);
          result.colormap ??= colormapFromStops(stops);
        }

        const rampName = [params.name, params.colorRamp].find(
          (candidate): candidate is string => typeof candidate === 'string',
        );
        if (!result.colormap && !result.rampName && rampName) {
          result.rampName = rampName;
        }
      }
    }
  }

  if (!result.bandName && symbologyState?.redBand !== undefined) {
    result.bandName = bandNames[symbologyState.redBand - 1];
  }
  if (!result.colormap && !result.rampName && symbologyState?.colorRamp) {
    result.rampName = symbologyState.colorRamp;
  }

  return result;
}
