import type { Feature, FeatureCollection } from 'geojson';

export function replaceDrawnPolygon(
  collection: FeatureCollection,
  feature: Feature,
): FeatureCollection {
  if (feature.id === undefined || feature.geometry?.type !== 'Polygon') {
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
