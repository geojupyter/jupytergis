import type { Feature, FeatureCollection } from 'geojson';

import { polygonsForTerraDraw } from '../polygonsForTerraDraw';

const polygon: Feature = {
  type: 'Feature',
  id: 'source-1',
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
  properties: { name: 'park' },
};

const collection: FeatureCollection = {
  type: 'FeatureCollection',
  features: [
    polygon,
    {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [0, 0] },
      properties: { name: 'pin' },
    },
  ],
};

describe('polygonsForTerraDraw', () => {
  it('copies polygons with mode polygon and keeps other properties', () => {
    const copies = polygonsForTerraDraw(collection);

    expect(copies).toEqual([
      {
        type: 'Feature',
        id: 'source-1',
        geometry: polygon.geometry,
        properties: { name: 'park', mode: 'polygon' },
      },
    ]);
    expect(polygon.properties).toEqual({ name: 'park' });
    expect(collection.features).toHaveLength(2);
  });

  it('leaves a non-polygon out', () => {
    const points: FeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [1, 1] },
          properties: null,
        },
      ],
    };

    expect(polygonsForTerraDraw(points)).toEqual([]);
  });
});
