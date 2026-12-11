import type { Feature, FeatureCollection } from 'geojson';

export type DrawnMode = 'point' | 'linestring' | 'polygon';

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

  return undefined;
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
    const mode = drawnFeatureMode(feature.geometry?.type);

    if (!mode) {
      continue;
    }

    const copy: Feature = {
      type: 'Feature',
      geometry: feature.geometry,
      properties: {
        ...(feature.properties ?? {}),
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
