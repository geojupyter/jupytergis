import type { Feature, FeatureCollection } from 'geojson';

import { replaceDrawnPolygon } from '../replaceDrawnPolygon';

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
  properties: { name: 'park', mode: 'polygon' },
};

const collection: FeatureCollection = {
  type: 'FeatureCollection',
  features: [polygon],
};

describe('replaceDrawnPolygon', () => {
  it('replaces the geometry of the feature with the same id', () => {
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
    expect(next.features[0].properties).toEqual(polygon.properties);
    expect(next.features[0].id).toBe('source-1');
    expect(collection.features[0].geometry).toEqual(polygon.geometry);
  });

  it('returns the same collection when the id is absent', () => {
    const edited: Feature = {
      ...polygon,
      id: 'missing',
    };

    expect(replaceDrawnPolygon(collection, edited)).toBe(collection);
  });

  it('replaces a line with the same id', () => {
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
      properties: { mode: 'linestring' },
    };
    const lines: FeatureCollection = {
      type: 'FeatureCollection',
      features: [line],
    };
    const edited: Feature = {
      ...line,
      geometry: {
        type: 'LineString',
        coordinates: [
          [2, 2],
          [3, 3],
        ],
      },
    };

    expect(replaceDrawnPolygon(lines, edited).features[0].geometry).toEqual(
      edited.geometry,
    );
    expect(line.geometry).toEqual({
      type: 'LineString',
      coordinates: [
        [0, 0],
        [1, 1],
      ],
    });
  });
});
