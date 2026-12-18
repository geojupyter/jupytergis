import { FetchStore, get, open, slice } from 'zarrita';

import { analyzeZarrStore } from '@/src/features/layers/symbology/zarrBandDiscovery';

import { percentileClim } from './zarrLayerOptions';

const SAMPLE_SIDE = 512;

function strideFor(length: number): number {
  return Math.max(1, Math.ceil(length / SAMPLE_SIDE));
}

/**
 * Reads a strided sample of the variable at the coarsest pyramid level, applies the
 * array's scale_factor/add_offset, and returns its percentile color limits.
 */
export async function loadZarrClim(
  url: string,
  variable: string,
  dimensions: Record<string, number | string> | undefined,
): Promise<[number, number] | undefined> {
  const { resolutionLevels } = await analyzeZarrStore(url);
  const coarsestLevel = resolutionLevels[resolutionLevels.length - 1];
  const arrayPath = coarsestLevel
    ? `${url}/${coarsestLevel}/${variable}`
    : `${url}/${variable}`;

  const array = await open(new FetchStore(arrayPath), { kind: 'array' });
  const spatialAxisStart = array.shape.length - 2;
  const selection = array.shape.map((length, axis) => {
    if (axis >= spatialAxisStart) {
      return slice(0, length, strideFor(length));
    }
    const name = array.dimensionNames?.[axis];
    const selected = name ? dimensions?.[name] : undefined;
    return typeof selected === 'number' ? selected : 0;
  });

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
