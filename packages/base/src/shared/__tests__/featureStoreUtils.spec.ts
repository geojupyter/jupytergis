import type { IFeatureStoreFeature } from '@jupytergis/schema';

import {
  featureStoreToCollection,
  tombstoneIds,
} from '@/src/shared/featureStoreUtils';

function storeFeature(
  id: string,
  overrides: Partial<IFeatureStoreFeature> = {},
): IFeatureStoreFeature {
  return {
    id,
    geometry: { type: 'Point', coordinates: [1, 2] },
    props: { species: 'oak' },
    updatedAt: '2026-01-01T00:00:00.000Z',
    updatedBy: '42',
    ...overrides,
  };
}

describe('featureStoreToCollection', () => {
  it('converts live store features, stamping _id and preserving props', () => {
    const collection = featureStoreToCollection({
      a: storeFeature('a'),
      b: { ...storeFeature('b'), props: { species: 'pine', dbh: 12 } },
    });

    expect(collection).toEqual({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          id: 'a',
          geometry: { type: 'Point', coordinates: [1, 2] },
          properties: { species: 'oak', _id: 'a' },
        },
        {
          type: 'Feature',
          id: 'b',
          geometry: { type: 'Point', coordinates: [1, 2] },
          properties: { species: 'pine', dbh: 12, _id: 'b' },
        },
      ],
    });
  });

  it('skips deleted features and null geometries', () => {
    const collection = featureStoreToCollection({
      dead: storeFeature('dead', { deleted: true }),
      noGeometry: storeFeature('noGeometry', { geometry: null }),
      alive: storeFeature('alive'),
    });

    expect(collection.features.map((feature) => feature.id)).toEqual(['alive']);
  });

  it('tolerates a missing store', () => {
    expect(featureStoreToCollection(undefined)).toEqual({
      type: 'FeatureCollection',
      features: [],
    });
  });
});

describe('tombstoneIds', () => {
  it('collects the ids of deleted features', () => {
    expect(
      tombstoneIds({
        a: storeFeature('a', { deleted: true }),
        b: storeFeature('b'),
        c: storeFeature('c', { deleted: true }),
      }),
    ).toEqual(['a', 'c']);
  });

  it('returns nothing for live features or a missing store', () => {
    expect(tombstoneIds({ a: storeFeature('a') })).toEqual([]);
    expect(tombstoneIds(undefined)).toEqual([]);
  });
});
