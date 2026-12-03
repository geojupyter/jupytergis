import {
  classifyGeoParquet,
  geometryFamily,
} from '../adapters/deckgl/geoParquet';

function footer(geo: unknown) {
  return {
    key_value_metadata: [{ key: 'geo', value: JSON.stringify(geo) }],
  };
}

describe('classifyGeoParquet', () => {
  it('treats a native point encoding as GeoArrow', () => {
    const kind = classifyGeoParquet(
      footer({
        columns: { geometry: { encoding: 'point', bbox: [1, 2, 3, 4] } },
      }),
    );

    expect(kind).toEqual({
      kind: 'native',
      geometryColumn: 'geometry',
      geometryType: 'point',
      bbox: [1, 2, 3, 4],
    });
    if (kind.kind === 'native') {
      expect(geometryFamily(kind.geometryType)).toBe('point');
    }
  });

  it('uses primary_column', () => {
    expect(
      classifyGeoParquet(
        footer({
          primary_column: 'geom',
          columns: { geom: { encoding: 'polygon' } },
        }),
      ),
    ).toEqual({
      kind: 'native',
      geometryColumn: 'geom',
      geometryType: 'polygon',
    });
  });

  it('treats WKB and missing encoding as the GeoJSON path', () => {
    expect(
      classifyGeoParquet(
        footer({ columns: { geometry: { encoding: 'WKB' } } }),
      ),
    ).toEqual({ kind: 'wkb', geometryColumn: 'geometry' });

    expect(classifyGeoParquet({})).toEqual({
      kind: 'wkb',
      geometryColumn: 'geometry',
    });
  });
});
