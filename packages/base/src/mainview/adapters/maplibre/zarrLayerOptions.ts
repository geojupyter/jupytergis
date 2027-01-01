import type { ColormapArray, ZarrLayerOptions } from '@carbonplan/zarr-layer';
import type { IGeoZarrSource } from '@jupytergis/schema';

import type { IZarrBandInfo } from '@/src/features/layers/symbology/zarrBandDiscovery';

// Same fallback the OpenLayers GeoZarr path uses when no band is known.
const FALLBACK_VARIABLE = 'b04';
const FALLBACK_CLIM: [number, number] = [0, 1];
const GRAYSCALE_COLORMAP: ColormapArray = ['#000000', '#ffffff'];
const LOWER_PERCENTILE = 2;
const UPPER_PERCENTILE = 98;

/** Returns the 2nd and 98th percentiles of the finite values, or undefined when they don't span a range. */
export function percentileClim(values: number[]): [number, number] | undefined {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (sorted.length === 0) {
    return undefined;
  }

  const lower = sorted[Math.floor((sorted.length * LOWER_PERCENTILE) / 100)];
  const upper = sorted[Math.floor((sorted.length * UPPER_PERCENTILE) / 100)];
  return upper > lower ? [lower, upper] : undefined;
}

export function geoZarrBandName(
  sourceParameters: IGeoZarrSource,
  discoveredBands: IZarrBandInfo[],
): string {
  return (
    sourceParameters.bands?.[0] ?? discoveredBands[0]?.name ?? FALLBACK_VARIABLE
  );
}

export function geoZarrClim(
  bandName: string,
  discoveredBands: IZarrBandInfo[],
): [number, number] {
  const band = discoveredBands.find((candidate) => candidate.name === bandName);
  return band ? [band.stats.minimum, band.stats.maximum] : FALLBACK_CLIM;
}

export interface IGeoZarrLayerOptionsInput {
  layerId: string;
  url: string;
  variable: string;
  clim: [number, number];
  colormap?: ColormapArray;
  opacity?: number;
}

export function buildGeoZarrLayerOptions(
  input: IGeoZarrLayerOptionsInput,
): ZarrLayerOptions {
  return {
    id: input.layerId,
    source: input.url,
    variable: input.variable,
    clim: input.clim,
    colormap: input.colormap ?? GRAYSCALE_COLORMAP,
    opacity: input.opacity ?? 1,
  };
}
