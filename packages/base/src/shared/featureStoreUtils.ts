import type { IFeatureStoreFeature } from '@jupytergis/schema';
import type { Feature, FeatureCollection } from 'geojson';

/**
 * Ydoc store features → a GeoJSON collection for the overlay source.
 * Geometry is EPSG:4326, which is MapLibre's native form, so no
 * reprojection happens here. Deleted features and null geometries are
 * skipped (OL parity). Pure.
 */
export function featureStoreToCollection(
  features: Record<string, IFeatureStoreFeature> | undefined,
): FeatureCollection {
  const collection: Feature[] = [];

  for (const feature of Object.values(features ?? {})) {
    if (feature.deleted || !feature.geometry) {
      continue;
    }

    collection.push({
      type: 'Feature',
      id: feature.id,
      geometry: feature.geometry as Feature['geometry'],
      properties: { ...feature.props, _id: feature.id },
    });
  }

  return { type: 'FeatureCollection', features: collection };
}

export function tombstoneIds(
  features: Record<string, IFeatureStoreFeature> | undefined,
): string[] {
  return Object.values(features ?? {})
    .filter((feature) => feature.deleted && feature.id)
    .map((feature) => feature.id);
}
