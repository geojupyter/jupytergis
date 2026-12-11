import type { Feature, FeatureCollection } from 'geojson';

import { appendDrawnPolygon } from '../appendDrawnPolygon';

const empty: FeatureCollection = {
  type: 'FeatureCollection',
  features: [],
};

const polygon: Feature = {
  type: 'Feature',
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
  properties: { mode: 'polygon' },
};

describe('appendDrawnPolygon', () => {
  it('appends a polygon and keeps properties.mode', () => {
    const next = appendDrawnPolygon(empty, polygon);

    expect(next.features).toHaveLength(1);
    expect(next.features[0]).toBe(polygon);
    expect(next.features[0].properties).toEqual({ mode: 'polygon' });
    expect(empty.features).toHaveLength(0);
  });

  it('appends a point and keeps properties.mode', () => {
    const point: Feature = {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [0, 0] },
      properties: { mode: 'point' },
    };

    const next = appendDrawnPolygon(empty, point);

    expect(next.features).toEqual([point]);
    expect(empty.features).toHaveLength(0);
  });

  it('appends a line and keeps properties.mode', () => {
    const line: Feature = {
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: [
          [0, 0],
          [1, 1],
        ],
      },
      properties: { mode: 'linestring' },
    };

    expect(appendDrawnPolygon(empty, line).features).toEqual([line]);
  });
});
