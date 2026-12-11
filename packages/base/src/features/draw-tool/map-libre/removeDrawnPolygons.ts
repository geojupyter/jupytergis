import type { FeatureCollection } from 'geojson';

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
