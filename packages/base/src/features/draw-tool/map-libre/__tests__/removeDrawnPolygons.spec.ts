import type { Feature, FeatureCollection } from 'geojson';

import { removeDrawnPolygons } from '../removeDrawnPolygons';

const park: Feature = {
  type: 'Feature',
  id: 'park',
  geometry: {
    type: 'Polygon',
    coordinates: [
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 0],
      ],
    ],
  },
  properties: { name: 'park', mode: 'polygon' },
};

const pond: Feature = {
  type: 'Feature',
  id: 'pond',
  geometry: {
    type: 'Polygon',
    coordinates: [
      [
        [2, 2],
        [3, 2],
        [3, 3],
        [2, 2],
      ],
    ],
  },
  properties: { name: 'pond', mode: 'polygon' },
};

const collection: FeatureCollection = {
  type: 'FeatureCollection',
  features: [park, pond],
};

describe('removeDrawnPolygons', () => {
  it('removes the feature with that id and keeps the rest', () => {
    const next = removeDrawnPolygons(collection, ['park']);

    expect(next.features).toEqual([pond]);
    expect(collection.features).toEqual([park, pond]);
  });

  it('returns the same collection when no id matches', () => {
    expect(removeDrawnPolygons(collection, ['missing'])).toBe(collection);
  });
});
