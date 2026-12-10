import type { Feature, FeatureCollection, Polygon } from 'geojson';

export function polygonsForTerraDraw(
  collection: FeatureCollection,
): Feature<Polygon>[] {
  const copies: Feature<Polygon>[] = [];

  for (const feature of collection.features) {
    if (feature.geometry?.type !== 'Polygon') {
      continue;
    }

    copies.push({
      type: 'Feature',
      geometry: feature.geometry,
      properties: {
        ...(feature.properties ?? {}),
        mode: 'polygon',
      },
    });
  }

  return copies;
}
