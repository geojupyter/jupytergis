import type { Feature, FeatureCollection } from 'geojson';

import { drawnFeatureMode } from './drawnFeatureMode';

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
