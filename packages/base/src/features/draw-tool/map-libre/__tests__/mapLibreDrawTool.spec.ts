import type { Feature, FeatureCollection } from 'geojson';

import {
  appendDrawnPolygon,
  polygonsForTerraDraw,
  removeDrawnPolygons,
  replaceDrawnPolygon,
} from '../utils';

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

const point: Feature = {
  type: 'Feature',
  geometry: { type: 'Point', coordinates: [0, 0] },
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

describe('appendDrawnPolygon', () => {
  it('appends the feature and leaves the original collection untouched', () => {
    const empty: FeatureCollection = {
      type: 'FeatureCollection',
      features: [],
    };

    const next = appendDrawnPolygon(empty, polygon);

    expect(next.features).toEqual([polygon]);
    expect(empty.features).toHaveLength(0);
  });
});

describe('polygonsForTerraDraw', () => {
  it('copies supported features with their mode and preserves properties and ids', () => {
    const collection: FeatureCollection = {
      type: 'FeatureCollection',
      features: [polygon, point, line],
    };

    expect(polygonsForTerraDraw(collection)).toEqual([
      {
        type: 'Feature',
        id: 'source-1',
        geometry: polygon.geometry,
        properties: { name: 'park', mode: 'polygon' },
      },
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
    expect(polygon.properties).toEqual({ name: 'park' });
    expect(collection.features).toHaveLength(3);
  });
});

describe('removeDrawnPolygons', () => {
  it('removes the feature with that id and keeps the rest', () => {
    const collection: FeatureCollection = {
      type: 'FeatureCollection',
      features: [polygon, line],
    };

    const next = removeDrawnPolygons(collection, ['source-1']);

    expect(next.features).toEqual([line]);
    expect(collection.features).toEqual([polygon, line]);
  });

  it('returns the same collection when no id matches', () => {
    const collection: FeatureCollection = {
      type: 'FeatureCollection',
      features: [polygon, line],
    };

    expect(removeDrawnPolygons(collection, ['missing'])).toBe(collection);
  });
});

describe('replaceDrawnPolygon', () => {
  it('replaces the geometry of the feature with the same id', () => {
    const collection: FeatureCollection = {
      type: 'FeatureCollection',
      features: [{ ...polygon, properties: { name: 'park', mode: 'polygon' } }],
    };
    const edited: Feature = {
      ...polygon,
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
      properties: { mode: 'polygon', createdAt: 1 },
    };

    const next = replaceDrawnPolygon(collection, edited);

    expect(next.features[0].geometry).toEqual(edited.geometry);
    expect(next.features[0].properties).toEqual({
      name: 'park',
      mode: 'polygon',
    });
    expect(next.features[0].id).toBe('source-1');
    expect(collection.features[0].geometry).toEqual(polygon.geometry);
  });

  it('returns the same collection when the id is absent', () => {
    const collection: FeatureCollection = {
      type: 'FeatureCollection',
      features: [polygon],
    };
    const edited: Feature = {
      ...polygon,
      id: 'missing',
    };

    expect(replaceDrawnPolygon(collection, edited)).toBe(collection);
  });
});
