import {
  pickCollectionPreview,
} from '@/src/features/stac-browser/catalogQuery';
import type {
  IStacAsset,
  IStacLink,
} from '@/src/features/stac-browser/types/types';

export type LngLatBounds = [
  west: number,
  south: number,
  east: number,
  north: number,
];

/**
 * Axis-aligned lng/lat box of image corners.
 * OpenLayers places an image the same way.
 */
export function imageBounds(
  coordinates: ReadonlyArray<readonly [number, number]> | undefined,
): LngLatBounds | undefined {
  if (!coordinates || coordinates.length < 4) {
    return undefined;
  }

  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;

  for (const corner of coordinates) {
    const lng = corner?.[0];
    const lat = corner?.[1];

    if (typeof lng !== 'number' || typeof lat !== 'number') {
      return undefined;
    }

    west = Math.min(west, lng);
    south = Math.min(south, lat);
    east = Math.max(east, lng);
    north = Math.max(north, lat);
  }

  if (!(west < east && south < north)) {
    return undefined;
  }

  return [west, south, east, north];
}

export function bboxExtent(bbox: unknown): LngLatBounds | undefined {
  if (!Array.isArray(bbox) || bbox.length < 4) {
    return undefined;
  }

  const [west, south, east, north] = bbox;

  if (
    typeof west !== 'number' ||
    typeof south !== 'number' ||
    typeof east !== 'number' ||
    typeof north !== 'number'
  ) {
    return undefined;
  }

  return imageBounds([
    [west, south],
    [east, south],
    [east, north],
    [west, north],
  ]);
}

/** Overview, thumbnail, or preview link placed on the item bbox. */
export function stacPreview(
  data: unknown,
): { url: string; bounds: LngLatBounds } | undefined {
  if (!data || typeof data !== 'object') {
    return undefined;
  }

  const record = data as {
    assets?: Record<string, IStacAsset>;
    links?: IStacLink[];
    bbox?: unknown;
  };
  const url = pickCollectionPreview(record.assets, record.links ?? []);
  const bounds = bboxExtent(record.bbox);

  if (!url || !bounds) {
    return undefined;
  }

  return { url, bounds };
}
