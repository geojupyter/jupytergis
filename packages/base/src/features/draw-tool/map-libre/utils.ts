import type { IDrawCustomAttribute } from '@jupytergis/schema';
import type { Feature, FeatureCollection } from 'geojson';

export type DrawnMode =
  | 'point'
  | 'linestring'
  | 'polygon'
  | 'circle'
  | 'rectangle'
  | 'freehand';

export function drawnFeatureMode(
  geometryOrLabel: string | undefined,
): DrawnMode | undefined {
  if (geometryOrLabel === 'Point') {
    return 'point';
  }

  if (geometryOrLabel === 'LineString') {
    return 'linestring';
  }

  if (geometryOrLabel === 'Polygon') {
    return 'polygon';
  }

  // These UI labels map to modes that produce Polygon geometry.
  if (geometryOrLabel === 'Circle') {
    return 'circle';
  }

  if (geometryOrLabel === 'Rectangle') {
    return 'rectangle';
  }

  if (geometryOrLabel === 'Freehand') {
    return 'freehand';
  }

  return undefined;
}

const DRAWN_MODES = new Set([
  'point',
  'linestring',
  'polygon',
  'circle',
  'rectangle',
  'freehand',
]);

export function isDrawnMode(mode: unknown): mode is DrawnMode {
  return DRAWN_MODES.has(String(mode));
}

interface IDrawnHit {
  id?: string | number;
  properties?: { mode?: string } | null;
}

function isDrawnFeature(hit: IDrawnHit): boolean {
  return DRAWN_MODES.has(String(hit.properties?.mode));
}

export function pickDrawnFeature<F extends IDrawnHit>(
  hits: readonly F[],
): F | undefined {
  for (let index = hits.length - 1; index >= 0; index -= 1) {
    const hit = hits[index];

    if (isDrawnFeature(hit)) {
      return hit;
    }
  }

  return undefined;
}

export function drawnFeatureStamp(
  id: string | number | undefined,
  metadata: IDrawnFeatureMetadata,
): Record<string, unknown> {
  const stamp: Record<string, unknown> = {
    _createdAt: metadata.createdAt,
    _creatorClientId: metadata.creatorClientId,
    _fromDrawTool: true,
  };

  if (id !== undefined) {
    stamp._id = String(id);
  }

  for (const attribute of metadata.customAttributes) {
    stamp[attribute.key] = attribute.value;
  }

  return stamp;
}

export function prepareDrawnFeature(
  feature: Feature,
  metadata: IDrawnFeatureMetadata,
): Feature {
  return {
    ...feature,
    properties: {
      ...feature.properties,
      ...drawnFeatureStamp(feature.id, metadata),
    },
  };
}

export function mergeAttributeUpdates(
  properties: Record<string, unknown> | null | undefined,
  updates: Record<string, unknown>,
): Record<string, unknown> {
  const merged = { ...properties };

  for (const [key, value] of Object.entries(updates)) {
    if (value === undefined) {
      delete merged[key];
      continue;
    }

    merged[key] = value;
  }

  return merged;
}

export function drawnFeatureIds(
  hits: readonly Feature[],
): Array<string | number> {
  return hits
    .filter(isDrawnFeature)
    .map((hit) => hit.id)
    .filter((id): id is string | number => id !== undefined);
}

export interface IDrawnFeatureMetadata {
  createdAt: string;
  creatorClientId: string;
  customAttributes: readonly IDrawCustomAttribute[];
}

export function appendDrawnPolygon(
  collection: FeatureCollection,
  feature: Feature,
): FeatureCollection {
  if (!drawnFeatureMode(feature.geometry?.type)) {
    return collection;
  }

  return {
    type: 'FeatureCollection',
    features: [...collection.features, feature],
  };
}

export function polygonsForTerraDraw(collection: FeatureCollection): Feature[] {
  const copies: Feature[] = [];

  for (const feature of collection.features) {
    const geometryMode = drawnFeatureMode(feature.geometry?.type);
    const storedMode = feature.properties?.mode;
    const mode =
      geometryMode === 'polygon' &&
      (storedMode === 'circle' || storedMode === 'freehand')
        ? storedMode
        : geometryMode;

    if (!mode) {
      continue;
    }

    const copy: Feature = {
      type: 'Feature',
      geometry: feature.geometry,
      properties: {
        ...feature.properties,
        mode,
      },
    };

    if (feature.id !== undefined) {
      copy.id = feature.id;
    }

    copies.push(copy);
  }

  return copies;
}

export function removeDrawnPolygons(
  collection: FeatureCollection,
  ids: Array<string | number>,
): FeatureCollection {
  const remove = new Set(ids);
  const features = collection.features.filter(
    (feature) => feature.id === undefined || !remove.has(feature.id),
  );

  if (features.length === collection.features.length) {
    return collection;
  }

  return {
    type: 'FeatureCollection',
    features,
  };
}

export function replaceDrawnPolygon(
  collection: FeatureCollection,
  feature: Feature,
): FeatureCollection {
  if (feature.id === undefined || !drawnFeatureMode(feature.geometry?.type)) {
    return collection;
  }

  const index = collection.features.findIndex((item) => item.id === feature.id);

  if (index === -1) {
    return collection;
  }

  const features = collection.features.slice();
  const existing = features[index];
  features[index] = {
    ...existing,
    geometry: feature.geometry,
  };

  return {
    type: 'FeatureCollection',
    features,
  };
}
