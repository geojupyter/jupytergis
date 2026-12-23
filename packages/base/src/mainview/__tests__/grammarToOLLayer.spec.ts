/**
 * Unit tests for grammarToOLLayer's multi-layer ordering (issue #1477).
 *
 * The symbology UI lists grammar layers top-to-bottom and lets the user
 * reorder them (drag/arrows), with "top of the list" meaning "should render
 * on top of the map" — the same convention as the regular layer panel.
 *
 * OL layer/group/source classes are mocked (matching grammarToOLStyle.spec.ts's
 * approach) since importing real 'ol/source' pulls in ESM deps jest can't
 * transform. grammarToOLStyle is mocked so each compiled vector/raster
 * sublayer's style carries a marker identifying which grammar layer produced
 * it, independent of the style compiler's own (separately-tested) behavior.
 */

class MockVectorLayer {
  constructor(public opts: any) {}
}
class MockHeatmapLayer {
  constructor(public opts: any) {}
}
class MockWebGLLayer {
  constructor(public opts: any) {}
}

jest.mock('ol/layer', () => ({
  Heatmap: MockHeatmapLayer,
  VectorImage: MockVectorLayer,
  WebGLTile: MockWebGLLayer,
  Layer: MockVectorLayer,
}));
jest.mock('ol/layer/Group', () => ({
  __esModule: true,
  default: class MockGroup {
    constructor(public opts: any) {}
  },
}));
jest.mock('ol/source', () => ({
  Vector: class MockVectorSource {},
}));
jest.mock('ol/source/Cluster', () => ({
  __esModule: true,
  default: class MockClusterSource {
    constructor(public opts: any) {}
  },
}));
jest.mock('ol/Feature', () => ({
  __esModule: true,
  default: class MockFeature {
    constructor(public props: any) {}
    getProperties() {
      return { ...this.props };
    }
    getGeometry() {
      return this.props.geometry;
    }
    set(propertyName: string, propertyValue: any) {
      this.props[propertyName] = propertyValue;
    }
  },
}));
jest.mock('ol/style/flat', () => ({}));
jest.mock('@jupytergis/schema', () => ({}));
jest.mock('@/src/features/layers/symbology/styleBuilder', () => ({
  DEFAULT_FLAT_STYLE: {},
}));
jest.mock('@/src/features/layers/symbology/colorRampUtils', () => ({
  getColorMap: jest.fn(),
}));
jest.mock('../adapters/openlayers/grammarToOLStyle', () => ({
  grammarToOLStyle: jest.fn((state: any) => ({
    __marker: state.layers[0].id,
    'pixel-color': [state.layers[0].id],
  })),
}));

import { IGrammarSymbologyState, IJGISLayer } from '@jupytergis/schema';
import Feature from 'ol/Feature';
import { Vector as MockVectorSource } from 'ol/source';
import ClusterSource from 'ol/source/Cluster';

import {
  abbreviateClusterCount,
  createClusterFeature,
  grammarToOLLayer,
} from '../adapters/openlayers/grammarToOLLayer';

function layerFor(state: IGrammarSymbologyState, type = 'VectorLayer') {
  return {
    type,
    visible: true,
    parameters: { symbologyState: state },
  } as unknown as IJGISLayer;
}

function vectorMarkerOf(layer: MockVectorLayer): string {
  return layer.opts.style[0].style.__marker;
}

// compileRasterLayer wraps the mocked pixel-color array (our marker) inside
// a 'case' alpha-mask expression at index 3: ['case', cond, transparent, colorExpr].
function rasterMarkerOf(layer: MockWebGLLayer): string {
  return layer.opts.style.color[3][0];
}

describe('grammarToOLLayer — multi-layer render order (vector)', () => {
  it('renders the top-of-list grammar layer on top of the map', () => {
    const state: IGrammarSymbologyState = {
      layers: [
        { id: 'top', rules: [] },
        { id: 'bottom', rules: [] },
      ],
    } as any;

    const result = grammarToOLLayer({
      layer: layerFor(state),
      layerId: 'layer-1',
      source: {} as any,
    }) as any;

    // OL renders the last array entry on top, so the UI's top-of-list
    // grammar layer ('top') must end up last.
    expect(result.opts.layers.map(vectorMarkerOf)).toEqual(['bottom', 'top']);
  });

  it('reverses three or more grammar layers the same way', () => {
    const state: IGrammarSymbologyState = {
      layers: [
        { id: 'a', rules: [] },
        { id: 'b', rules: [] },
        { id: 'c', rules: [] },
      ],
    } as any;

    const result = grammarToOLLayer({
      layer: layerFor(state),
      layerId: 'layer-1',
      source: {} as any,
    }) as any;

    expect(result.opts.layers.map(vectorMarkerOf)).toEqual(['c', 'b', 'a']);
  });
});

describe('grammarToOLLayer — multi-layer render order (raster)', () => {
  it('renders the top-of-list grammar layer on top for WebGLTile layers too', () => {
    const state: IGrammarSymbologyState = {
      layers: [
        { id: 'top', rules: [] },
        { id: 'bottom', rules: [] },
      ],
    } as any;

    const result = grammarToOLLayer({
      layer: layerFor(state, 'GeoTiffLayer'),
      layerId: 'layer-1',
      source: { bandCount: 1 } as never,
    }) as any;

    expect(result.opts.layers.map(rasterMarkerOf)).toEqual(['bottom', 'top']);
  });
});

describe('grammarToOLLayer — multi-layer render order (mixed vector + KDE)', () => {
  it('renders a points rule above a heatmap rule listed below it (issue #1477 repro)', () => {
    const state: IGrammarSymbologyState = {
      layers: [
        { id: 'points', rules: [] },
        {
          id: 'heat',
          rules: [],
          preprocess: [{ type: 'kde', weightField: undefined }],
        },
      ],
    } as any;

    const result = grammarToOLLayer({
      layer: layerFor(state),
      layerId: 'layer-1',
      source: {} as any,
    }) as any;
    const sublayers = result.opts.layers;

    expect(sublayers[0]).toBeInstanceOf(MockHeatmapLayer);
    expect(sublayers[1]).toBeInstanceOf(MockVectorLayer);
  });
});

describe('grammarToOLLayer — layer filters (issue #2025)', () => {
  const window = {
    logicalOp: 'all',
    appliedFilters: [
      {
        feature: 'timems',
        operator: 'between',
        value: 10,
        betweenMin: 10,
        betweenMax: 20,
      },
    ],
  };
  const windowExpr = [
    'all',
    ['>=', ['get', 'timems'], 10],
    ['<=', ['get', 'timems'], 20],
  ];

  function filteredLayer(state: IGrammarSymbologyState, filters?: unknown) {
    return { ...layerFor(state), filters } as IJGISLayer;
  }

  it('applies layer.filters to every compiled sub-layer, guards untouched', () => {
    const state: IGrammarSymbologyState = {
      layers: [
        {
          id: 'any-guard',
          when: [
            { type: 'fieldEquals', field: 'kind', value: 'a' },
            { type: 'fieldEquals', field: 'kind', value: 'b' },
          ],
          whenOp: 'any',
          rules: [],
        },
        {
          id: 'heat',
          rules: [],
          preprocess: [{ type: 'kde', weightField: undefined }],
        },
      ],
    } as any;

    const result = grammarToOLLayer({
      layer: filteredLayer(state, window),
      layerId: 'layer-1',
      source: {} as any,
    }) as any;
    const [heatmap, vector] = result.opts.layers;

    expect(vector.opts.style).toEqual([
      {
        style: expect.objectContaining({ __marker: 'any-guard' }),
        filter: windowExpr,
      },
    ]);
    expect(heatmap).toBeInstanceOf(MockHeatmapLayer);
    expect(heatmap.opts.filter).toEqual(windowExpr);
  });

  it('filters a layer with no grammar layers yet', () => {
    const result = grammarToOLLayer({
      layer: filteredLayer({ layers: [] } as any, window),
      layerId: 'layer-1',
      source: {} as any,
    }) as any;

    expect(result.opts.style).toEqual([{ style: {}, filter: windowExpr }]);
  });
});

describe('grammarToOLLayer — cluster', () => {
  function clusterLayer(radius = 40) {
    const state = {
      layers: [
        {
          id: 'clusters',
          rules: [],
          preprocess: [{ type: 'cluster', radius }],
        },
      ],
    } as any;
    return layerFor(state);
  }

  function compile(stateLayer: any, source: any) {
    return grammarToOLLayer({
      layer: stateLayer,
      layerId: 'layer-1',
      source,
    }) as any;
  }

  it('wraps the base source in a Cluster source at the transform radius', () => {
    const baseSource = new MockVectorSource();
    const result = compile(clusterLayer(40), baseSource);

    expect(result).toBeInstanceOf(MockVectorLayer);
    expect(result.opts.source).toBeInstanceOf(ClusterSource as any);
    expect(result.opts.source.opts.source).toBe(baseSource);
    expect(result.opts.source.opts.distance).toBe(40);
    expect(result.opts.source.opts.createCluster).toBe(createClusterFeature);
  });

  it('caches one Cluster source per base source and radius', () => {
    const baseSource = new MockVectorSource();
    const first = compile(clusterLayer(40), baseSource);
    const second = compile(clusterLayer(40), baseSource);
    const otherRadius = compile(clusterLayer(80), baseSource);
    const otherSource = compile(clusterLayer(40), new MockVectorSource());

    expect(second.opts.source).toBe(first.opts.source);
    expect(otherRadius.opts.source).not.toBe(first.opts.source);
    expect(otherSource.opts.source).not.toBe(first.opts.source);
  });

  it('clusters points only', () => {
    const baseSource = new MockVectorSource();
    const result = compile(clusterLayer(), baseSource);
    const { geometryFunction } = result.opts.source.opts;
    const pointGeometry = { getType: () => 'Point' };
    const polygonGeometry = { getType: () => 'Polygon' };

    expect(geometryFunction({ getGeometry: () => pointGeometry } as any)).toBe(
      pointGeometry,
    );
    expect(
      geometryFunction({ getGeometry: () => polygonGeometry } as any),
    ).toBeNull();
    expect(
      geometryFunction({ getGeometry: () => undefined } as any),
    ).toBeNull();
  });

  it('keeps KDE precedence when both transforms are present', () => {
    const state = {
      layers: [
        {
          id: 'both',
          rules: [],
          preprocess: [{ type: 'kde' }, { type: 'cluster', radius: 40 }],
        },
      ],
    } as any;
    const result = compile(layerFor(state), new MockVectorSource());

    expect(result).toBeInstanceOf(MockHeatmapLayer);
  });

  it('falls back to the base source for a non-vector source', () => {
    const nonVectorSource = { notAVectorSource: true } as any;
    const result = compile(clusterLayer(), nonVectorSource);

    expect(result.opts.source).toBe(nonVectorSource);
  });

  it('orders a cluster layer like any other grammar layer', () => {
    const state = {
      layers: [
        {
          id: 'clusters',
          rules: [],
          preprocess: [{ type: 'cluster', radius: 40 }],
        },
        { id: 'points', rules: [] },
      ],
    } as any;
    const baseSource = new MockVectorSource();
    const result = compile(layerFor(state), baseSource);
    const subLayers = result.opts.layers;

    expect(subLayers[0].opts.source).toBe(baseSource);
    expect(subLayers[1].opts.source).toBeInstanceOf(ClusterSource as any);
  });
});

describe('createClusterFeature', () => {
  const clusterPoint = { getType: () => 'Point' } as any;

  function memberFeature(properties: Record<string, unknown>) {
    return new (Feature as any)({
      geometry: { getType: () => 'Point' },
      ...properties,
    });
  }

  it('sets count properties and drops member properties on multi-feature clusters', () => {
    const members = [
      memberFeature({ mag: 1 }),
      memberFeature({ mag: 2 }),
      memberFeature({ mag: 3 }),
    ];
    const clusterFeature = createClusterFeature(clusterPoint, members as any);
    const properties = clusterFeature.getProperties();

    expect(properties.geometry).toBe(clusterPoint);
    expect(properties.features).toBe(members);
    expect(properties.point_count).toBe(3);
    expect(properties.point_count_abbreviated).toBe('3');
    expect(properties.mag).toBeUndefined();
  });

  it('keeps member properties and omits count properties on lone points', () => {
    const member = memberFeature({ mag: 5, place: 'Somewhere' });
    const clusterFeature = createClusterFeature(clusterPoint, [member]);
    const properties = clusterFeature.getProperties();

    expect(properties.geometry).toBe(clusterPoint);
    expect(properties.features).toEqual([member]);
    expect(properties.mag).toBe(5);
    expect(properties.place).toBe('Somewhere');
    expect(properties.point_count).toBeUndefined();
    expect(properties.point_count_abbreviated).toBeUndefined();
  });
});

describe('abbreviateClusterCount', () => {
  it('abbreviates counts MapLibre-style', () => {
    expect(abbreviateClusterCount(1)).toBe('1');
    expect(abbreviateClusterCount(999)).toBe('999');
    expect(abbreviateClusterCount(1000)).toBe('1k');
    expect(abbreviateClusterCount(1500)).toBe('1.5k');
    expect(abbreviateClusterCount(1000000)).toBe('1M');
    expect(abbreviateClusterCount(2500000)).toBe('2.5M');
  });
});
