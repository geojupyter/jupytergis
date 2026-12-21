import type { ColormapArray, ZarrLayerOptions } from '@carbonplan/zarr-layer';
import { FetchStore, get, open, slice } from 'zarrita';

import { getColorMap } from '@/src/features/layers/symbology/colorRampUtils';
import { analyzeZarrStore } from '@/src/features/layers/symbology/zarrBandDiscovery';

import { percentileClim } from './zarrLayerOptions';

/** The options a GeoZarr layer was built with, plus the band currently applied. */
export interface IZarrLayerState {
  bandNames: string[];
  options: ZarrLayerOptions;
  currentBandName: string;
}

const RAMP_SAMPLE_COUNT = 9;
type RgbColor = [number, number, number];

function parseRgbaString(color: string): RgbColor | undefined {
  const match = /rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/.exec(color);
  if (!match) {
    return undefined;
  }

  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

/** Samples a named color ramp into a zarr-layer colormap, or undefined for unknown names. */
export function colormapForRampName(name: string): ColormapArray | undefined {
  const ramp = getColorMap(name as never);
  if (!ramp || ramp.colors.length === 0) {
    return undefined;
  }

  const sampled: RgbColor[] = [];
  for (let sampleIndex = 0; sampleIndex < RAMP_SAMPLE_COUNT; sampleIndex++) {
    const colorIndex = Math.round(
      (sampleIndex * (ramp.colors.length - 1)) / (RAMP_SAMPLE_COUNT - 1),
    );
    const rgb = parseRgbaString(ramp.colors[colorIndex]);
    if (rgb) {
      sampled.push(rgb);
    }
  }

  return sampled.length > 0 ? sampled : undefined;
}

const ZARR_CLIM_SAMPLE_SIDE = 512;

function zarrClimStride(length: number): number {
  return Math.max(1, Math.ceil(length / ZARR_CLIM_SAMPLE_SIDE));
}

/**
 * Reads a strided sample of the band at the coarsest pyramid level, applies the
 * array's scale_factor/add_offset, and returns its percentile color limits.
 */
export async function loadZarrClim(
  url: string,
  bandName: string,
): Promise<[number, number] | undefined> {
  const { resolutionLevels } = await analyzeZarrStore(url);
  const coarsestLevel = resolutionLevels[resolutionLevels.length - 1];
  const arrayPath = coarsestLevel
    ? `${url}/${coarsestLevel}/${bandName}`
    : `${url}/${bandName}`;

  const array = await open(new FetchStore(arrayPath), { kind: 'array' });
  const spatialAxisStart = array.shape.length - 2;
  const selection = array.shape.map((length, axis) =>
    axis >= spatialAxisStart ? slice(0, length, zarrClimStride(length)) : 0,
  );

  const chunk = await get(array, selection);
  const attrs = array.attrs as { scale_factor?: unknown; add_offset?: unknown };
  const scaleFactor =
    typeof attrs.scale_factor === 'number' ? attrs.scale_factor : 1;
  const addOffset = typeof attrs.add_offset === 'number' ? attrs.add_offset : 0;
  const fillNumber =
    array.fillValue === null ? undefined : Number(array.fillValue);

  const values: number[] = [];
  for (const raw of chunk.data) {
    const rawNumber = Number(raw);
    if (!Number.isFinite(rawNumber) || rawNumber === fillNumber) {
      continue;
    }
    values.push(rawNumber * scaleFactor + addOffset);
  }

  return percentileClim(values);
}
