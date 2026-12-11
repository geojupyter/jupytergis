import type { Feature, FeatureCollection } from 'geojson';

import { drawnFeatureMode } from './drawnFeatureMode';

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
