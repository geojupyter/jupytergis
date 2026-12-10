import type { Feature, FeatureCollection, Polygon } from 'geojson';

export function polygonsForTerraDraw(
  collection: FeatureCollection,
): Feature<Polygon>[] {
  const copies: Feature<Polygon>[] = [];

  for (const feature of collection.features) {
    if (feature.geometry?.type !== 'Polygon') {
      continue;
    }

    const copy: Feature<Polygon> = {
      type: 'Feature',
      geometry: feature.geometry,
      properties: {
        ...(feature.properties ?? {}),
        mode: 'polygon',
      },
    };

    if (feature.id !== undefined) {
      copy.id = feature.id;
    }

    copies.push(copy);
  }

  return copies;
}
