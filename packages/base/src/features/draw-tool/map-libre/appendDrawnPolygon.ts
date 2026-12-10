import type { Feature, FeatureCollection } from 'geojson';

export function appendDrawnPolygon(
  collection: FeatureCollection,
  feature: Feature,
): FeatureCollection {
  if (feature.geometry?.type !== 'Polygon') {
    return collection;
  }

  return {
    type: 'FeatureCollection',
    features: [...collection.features, feature],
  };
}
