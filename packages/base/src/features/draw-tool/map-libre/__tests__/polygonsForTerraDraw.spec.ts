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
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [0, 0] },
        properties: { name: 'pin', mode: 'point' },
      },
    ]);
    expect(polygon.properties).toEqual({ name: 'park' });
    expect(collection.features).toHaveLength(2);
  });

  it('copies a point and a line with their modes', () => {
    const point: Feature = {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [1, 1] },
      properties: { name: 'pin' },
    };
    const line: Feature = {
      type: 'Feature',
      id: 'line-1',
      geometry: {
        type: 'LineString',
        coordinates: [
          [0, 0],
          [1, 1],
        ],
      },
      properties: { name: 'road' },
    };

    expect(
      polygonsForTerraDraw({
        type: 'FeatureCollection',
        features: [point, line],
      }),
    ).toEqual([
      {
        type: 'Feature',
        geometry: point.geometry,
        properties: { name: 'pin', mode: 'point' },
      },
      {
        type: 'Feature',
        id: 'line-1',
        geometry: line.geometry,
        properties: { name: 'road', mode: 'linestring' },
      },
    ]);
    expect(point.properties).toEqual({ name: 'pin' });
  });
});
