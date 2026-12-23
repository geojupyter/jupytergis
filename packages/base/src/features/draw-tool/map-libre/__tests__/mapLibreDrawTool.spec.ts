import type { Feature, FeatureCollection } from 'geojson';

import { MapLibreDrawToolController } from '../mapLibreDrawToolController';
import { circleFromRing, formatArea } from '../measurement';
import {
  appendDrawnPolygon,
  drawnFeatureMode,
  drawnFeatureIds,
  drawnFeatureStamp,
  isDrawnMode,
  mergeAttributeUpdates,
  pickDrawnFeature,
  polygonsForTerraDraw,
  prepareDrawnFeature,
  removeDrawnPolygons,
  replaceDrawnPolygon,
} from '../utils';

jest.mock('terra-draw', () => ({
  TerraDraw: class {},
  TerraDrawCircleMode: class {},
  TerraDrawFreehandMode: class {},
  TerraDrawLineStringMode: class {},
  TerraDrawPointMode: class {},
  TerraDrawPolygonMode: class {},
  TerraDrawRectangleMode: class {},
  TerraDrawSelectMode: class {},
}));
jest.mock('terra-draw-maplibre-gl-adapter', () => ({
  TerraDrawMapLibreGLAdapter: class {},
}));
jest.mock('@jupyterlab/apputils', () => ({
  showErrorMessage: jest.fn(),
}));
jest.mock(
  'maplibre-gl',
  () => ({
    LngLat: class {
      constructor(
        public lng: number,
        public lat: number,
      ) {}
      distanceTo(): number {
        return 0;
      }
    },
    Marker: class {
      getElement() {
        return document.createElement('div');
      }
      setLngLat() {
        return this;
      }
      addTo() {
        return this;
      }
      remove() {
        return this;
      }
    },
  }),
  { virtual: true },
);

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

/** A ring of `count` vertices at `radius` degrees around `center`, closed. */
function ringAround(
  center: [number, number],
  radius: number,
  count = 8,
): [number, number][] {
  const ring: [number, number][] = [];

  for (let i = 0; i < count; i += 1) {
    const angle = (2 * Math.PI * i) / count;

    ring.push([
      center[0] + radius * Math.cos(angle),
      center[1] + radius * Math.sin(angle),
    ]);
  }

  ring.push(ring[0]);

  return ring;
}

// TerraDraw's circle mode produces a Polygon geometry tagged mode: 'circle'.
const circle: Feature = {
  type: 'Feature',
  id: 'circle-1',
  geometry: { type: 'Polygon', coordinates: [ringAround([10, 0], 0.01)] },
  properties: { mode: 'circle' },
};

describe('isDrawnMode', () => {
  it('accepts every drawable mode', () => {
    for (const mode of [
      'point',
      'linestring',
      'polygon',
      'circle',
      'rectangle',
      'freehand',
    ]) {
      expect(isDrawnMode(mode)).toBe(true);
    }
  });

  it('rejects TerraDraw helper and tool modes', () => {
    for (const mode of ['select', 'static', 'midpoint', undefined]) {
      expect(isDrawnMode(mode)).toBe(false);
    }
  });
});

describe('appendDrawnPolygon', () => {
  it('appends the feature', () => {
    const empty: FeatureCollection = {
      type: 'FeatureCollection',
      features: [],
    };

    expect(appendDrawnPolygon(empty, polygon).features).toEqual([polygon]);
  });
});

describe('prepareDrawnFeature', () => {
  const metadata = {
    createdAt: '2026-01-01T00:00:00.000Z',
    creatorClientId: '42',
    customAttributes: [
      { key: 'species', value: 'oak' },
      { key: 'status', value: 'draft' },
    ] as const,
  };

  it('preserves existing properties and applies the stamp', () => {
    const drawn = {
      type: 'Feature' as const,
      id: 'f7b1c0de-0000-4000-8000-000000000000',
      geometry: { type: 'Point' as const, coordinates: [0, 0] },
      properties: { mode: 'point' },
    };

    const prepared = prepareDrawnFeature(drawn, metadata);

    expect(prepared.properties).toEqual(
      expect.objectContaining({
        mode: 'point',
        _id: drawn.id,
        species: 'oak',
      }),
    );
  });
});

describe('pickDrawnFeature', () => {
  const drawn = (id: string, mode: string): Feature => ({
    type: 'Feature',
    id,
    geometry: { type: 'Point', coordinates: [0, 0] },
    properties: { mode, selected: true },
  });

  it('returns the last drawn feature, skipping non-drawn hits', () => {
    const hits = [
      drawn('a', 'polygon'),
      drawn('b', 'point'),
      drawn('midpoint', 'midpoint'),
    ];

    expect(pickDrawnFeature(hits)?.id).toBe('b');
  });

  it('treats circles as drawn features', () => {
    expect(
      pickDrawnFeature([
        { ...circle, properties: { mode: 'circle', selected: true } },
        { ...circle, id: 'helper', properties: { mode: 'midpoint' } },
      ])?.id,
    ).toBe('circle-1');
  });

  it('returns undefined when nothing drawable is present', () => {
    expect(pickDrawnFeature([drawn('x', 'midpoint')])).toBeUndefined();
    expect(pickDrawnFeature([])).toBeUndefined();
  });
});

describe('mergeAttributeUpdates', () => {
  it('adds and updates keys while preserving unrelated and TerraDraw properties', () => {
    const properties = {
      mode: 'polygon',
      selected: false,
      species: 'oak',
    };

    const merged = mergeAttributeUpdates(properties, {
      species: 'pine',
      status: 'draft',
    });

    expect(merged).toEqual({
      mode: 'polygon',
      selected: false,
      species: 'pine',
      status: 'draft',
    });
  });

  it('deletes keys whose update value is undefined', () => {
    const merged = mergeAttributeUpdates(
      { mode: 'point', species: 'oak', status: 'draft' },
      { species: undefined },
    );

    expect(merged).toEqual({ mode: 'point', status: 'draft' });
  });

  it('handles features without properties', () => {
    expect(mergeAttributeUpdates(undefined, { species: 'oak' })).toEqual({
      species: 'oak',
    });
  });
});

describe('drawnFeatureIds', () => {
  const drawn = (id: string, mode: string): Feature => ({
    type: 'Feature',
    id,
    geometry: { type: 'Point', coordinates: [0, 0] },
    properties: { mode },
  });

  it('collects the ids of drawn features only, skipping id-less ones', () => {
    const idless: Feature = {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [0, 0] },
      properties: { mode: 'point' },
    };
    const hits = [
      drawn('a', 'polygon'),
      drawn('b', 'midpoint'),
      drawn('c', 'point'),
      idless,
    ];

    expect(drawnFeatureIds(hits)).toEqual(['a', 'c']);
  });

  it('includes circles', () => {
    expect(drawnFeatureIds([circle, drawn('b', 'midpoint')])).toEqual([
      'circle-1',
    ]);
  });
});

describe('drawnFeatureStamp', () => {
  const metadata = {
    createdAt: '2026-01-01T00:00:00.000Z',
    creatorClientId: '42',
    customAttributes: [{ key: 'species', value: 'oak' }] as const,
  };

  it('is exactly the metadata added to a drawn feature', () => {
    expect(drawnFeatureStamp('abc', metadata)).toEqual({
      _id: 'abc',
      _createdAt: '2026-01-01T00:00:00.000Z',
      _creatorClientId: '42',
      _fromDrawTool: true,
      species: 'oak',
    });
  });

  it('omits _id when there is no feature id', () => {
    expect(drawnFeatureStamp(undefined, metadata)).not.toHaveProperty('_id');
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
  });
});

describe('drawn shapes in the draw collection', () => {
  const empty: FeatureCollection = { type: 'FeatureCollection', features: [] };

  it.each([
    ['Circle', 'circle'],
    ['Rectangle', 'rectangle'],
    ['Freehand', 'freehand'],
  ])('preserves %s mode when reloading the stored polygon', (label, mode) => {
    expect(drawnFeatureMode(label)).toBe(mode);

    const feature = {
      ...(mode === 'circle' ? circle : polygon),
      properties: { mode },
    };
    const stored = appendDrawnPolygon(empty, feature);

    expect(stored.features).toEqual([feature]);
    expect(polygonsForTerraDraw(stored)[0].properties?.mode).toBe(mode);
  });

  it('can be moved by replacing the geometry', () => {
    const moved: Feature = {
      ...circle,
      geometry: { type: 'Polygon', coordinates: [ringAround([11, 0], 0.01)] },
    };

    const next = replaceDrawnPolygon(
      { type: 'FeatureCollection', features: [circle] },
      moved,
    );

    expect(next.features[0].geometry).toEqual(moved.geometry);
  });

  it('can be removed by id', () => {
    const stored: FeatureCollection = {
      type: 'FeatureCollection',
      features: [circle, line],
    };

    expect(removeDrawnPolygons(stored, ['circle-1']).features).toEqual([line]);
  });
});

describe('circleFromRing', () => {
  it('finds the center of a ring around the equator', () => {
    const { center } = circleFromRing(ringAround([10, 0], 0.01));

    expect(center[0]).toBeCloseTo(10, 6);
    expect(center[1]).toBeCloseTo(0, 6);
  });

  it('finds the center of a ring away from the prime meridian', () => {
    const ring = ringAround([-70, 0], 0.5);

    expect(circleFromRing(ring).center[0]).toBeCloseTo(-70, 6);
  });
});

describe('formatArea', () => {
  it('uses square meters below one square kilometer', () => {
    expect(formatArea(2500)).toBe('2500.0 m²');
  });

  it('uses square kilometers from one square kilometer up', () => {
    expect(formatArea(2_500_000)).toBe('2.50 km²');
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
  });

  it('returns the same collection when the id is absent', () => {
    const collection: FeatureCollection = {
      type: 'FeatureCollection',
      features: [polygon],
    };
    const edited: Feature = {
      type: 'Feature',
      geometry: polygon.geometry,
      properties: polygon.properties,
    };

    expect(replaceDrawnPolygon(collection, edited)).toBe(collection);
  });
});

describe('MapLibreDrawToolController feature stores', () => {
  const storeFeatureId = 'f0688e0f-0000-4000-8000-000000000000';
  const source = {
    name: 'Feature Store Source',
    type: 'FeatureStoreSource' as const,
    parameters: { storeId: 'store-1' },
  };

  function makeController() {
    const model = {
      getSource: jest.fn(() => source),
      getClientId: jest.fn(() => 42),
      getDrawCustomAttributes: jest.fn(() => []),
      getFeatureStoreFeatures: jest.fn(() => ({
        [storeFeatureId]: {
          id: storeFeatureId,
          geometry: { type: 'Point', coordinates: [1, 1] },
          props: { species: 'oak' },
          updatedAt: '2026-01-01T00:00:00.000Z',
          updatedBy: '7',
        },
      })),
      addFeatureStoreFeature: jest.fn((_args: any) => ({
        ok: true as const,
        nearSoftLimit: false,
        feature: {},
      })),
      setFeatureStoreFeature: jest.fn((_a: string, _b: unknown) => ({
        ok: true as const,
      })),
      removeFeatureStoreFeature: jest.fn(),
    };
    const controller = new MapLibreDrawToolController({
      getMap: () => undefined,
      getModel: () => model as any,
      log: () => undefined,
      onDrawLayerIdChange: () => undefined,
      onDrawGeometryLabelChange: () => undefined,
    });
    (controller as any)._currentDrawSourceId = 'source-1';

    return { controller, model };
  }

  it('commits drawn features and tombstones them by resolved store id', () => {
    const { controller, model } = makeController();

    (controller as any)._commit({
      type: 'Feature',
      id: 3,
      geometry: { type: 'Point', coordinates: [2, 2] },
      properties: { mode: 'point' },
    });

    expect(model.addFeatureStoreFeature).toHaveBeenCalledTimes(1);
    const args = model.addFeatureStoreFeature.mock.calls[0][0];
    expect(args.storeId).toBe('store-1');
    expect(args.geometry).toEqual({ type: 'Point', coordinates: [2, 2] });

    // 3 is a session TerraDraw id, storeFeatureId is already a store id.
    (controller as any)._removeFromSource([3, storeFeatureId]);

    expect(model.removeFeatureStoreFeature).toHaveBeenCalledTimes(2);
    expect(model.removeFeatureStoreFeature).toHaveBeenCalledWith(
      'store-1',
      args.id,
      { tombstone: true },
    );
    expect(model.removeFeatureStoreFeature).toHaveBeenCalledWith(
      'store-1',
      storeFeatureId,
      { tombstone: true },
    );
  });

  it('commits a drawn circle as a polygon geometry', () => {
    const { controller, model } = makeController();

    (controller as any)._commit({
      type: 'Feature',
      id: 4,
      geometry: circle.geometry,
      properties: { mode: 'circle' },
    });

    expect(model.addFeatureStoreFeature).toHaveBeenCalledTimes(1);
    const args = model.addFeatureStoreFeature.mock.calls[0][0];
    expect(args.storeId).toBe('store-1');
    expect(args.geometry).toEqual(circle.geometry);
    expect(args.props).toEqual({ mode: 'circle' });
  });

  it('writes geometry edits through setFeatureStoreFeature', () => {
    const { controller, model } = makeController();

    (controller as any)._update({
      type: 'Feature',
      id: storeFeatureId,
      geometry: { type: 'Point', coordinates: [3, 3] },
      properties: { mode: 'point' },
    });

    const [storeId, feature] = model.setFeatureStoreFeature.mock.calls[0] as [
      string,
      any,
    ];
    expect(storeId).toBe('store-1');
    expect(feature.geometry).toEqual({ type: 'Point', coordinates: [3, 3] });
    expect(feature.props).toEqual({ species: 'oak' });
  });

  it('merges dialog attribute updates into overlay props', () => {
    const { controller, model } = makeController();

    const ok = (controller as any).updateFeatureAttributes(storeFeatureId, {
      species: 'birch',
      status: 'draft',
    });

    expect(ok).toBe(true);
    const [storeId, feature] = model.setFeatureStoreFeature.mock.calls[0] as [
      string,
      any,
    ];
    expect(storeId).toBe('store-1');
    expect(feature.props).toEqual({ species: 'birch', status: 'draft' });
  });
});
