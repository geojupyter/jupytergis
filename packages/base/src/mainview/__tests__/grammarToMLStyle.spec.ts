/**
 * Unit tests for grammarToMapLibreLayers cluster compilation.
 *
 * A cluster grammar layer keeps its normal specs, but pointed at the
 * derived clustered source the adapter resolved for its radius. Without a
 * resolver it stays on the base source.
 */

jest.mock('ol/expr/expression', () => ({}));
jest.mock('ol/style/flat', () => ({}));
jest.mock('@jupytergis/schema', () => ({}));
jest.mock('geotiff', () => ({ Pool: class {}, fromUrl: jest.fn() }));
jest.mock('@/src/tools', () => ({ objectEntries: Object.entries }));

import { IGrammarSymbologyState } from '@jupytergis/schema';

import {
  clusterSourceIdFor,
  grammarToMapLibreLayers,
  IGrammarToMapLibreOptions,
} from '../adapters/maplibre/grammerToMLStyle';

function makeOptions(
  state: IGrammarSymbologyState,
  overrides: Partial<IGrammarToMapLibreOptions> = {},
): IGrammarToMapLibreOptions {
  return {
    id: 'layer-1',
    sourceId: 'source-1',
    state,
    featureValues: [],
    opacity: 1,
    visible: true,
    ...overrides,
  } as IGrammarToMapLibreOptions;
}

const clusterState: IGrammarSymbologyState = {
  layers: [
    {
      id: 'points',
      rules: [],
      preprocess: [{ type: 'cluster', radius: 40 }],
    },
  ],
} as IGrammarSymbologyState;

describe('grammarToMapLibreLayers — cluster', () => {
  it('points clustered specs at the resolved derived source', () => {
    const derivedSourceId = clusterSourceIdFor('source-1', 40);
    const specs = grammarToMapLibreLayers(
      makeOptions(clusterState, {
        resolveClusterSourceId: (clusterTransform) =>
          clusterTransform.radius === 40 ? derivedSourceId : undefined,
      }),
    );

    expect(specs.length).toBeGreaterThan(0);
    expect(specs.every((spec) => spec.source === derivedSourceId)).toBe(true);
  });

  it('does not filter out lone points (fallback rendering)', () => {
    const specs = grammarToMapLibreLayers(
      makeOptions(clusterState, {
        resolveClusterSourceId: () => clusterSourceIdFor('source-1', 40),
      }),
    );
    const circleSpec = specs.find((spec) => spec.type === 'circle');

    expect(circleSpec).toBeDefined();
    expect(JSON.stringify(circleSpec?.filter)).not.toContain('point_count');
  });

  it('falls back to the base source without a resolver', () => {
    const specs = grammarToMapLibreLayers(makeOptions(clusterState));

    expect(specs.length).toBeGreaterThan(0);
    expect(specs.every((spec) => spec.source === 'source-1')).toBe(true);
  });

  it('falls back to the base source when the resolver declines the radius', () => {
    const specs = grammarToMapLibreLayers(
      makeOptions(clusterState, { resolveClusterSourceId: () => undefined }),
    );

    expect(specs.every((spec) => spec.source === 'source-1')).toBe(true);
  });

  it('leaves unclustered grammar layers on the base source', () => {
    const state: IGrammarSymbologyState = {
      layers: [
        { id: 'plain', rules: [] },
        {
          id: 'points',
          rules: [],
          preprocess: [{ type: 'cluster', radius: 40 }],
        },
      ],
    } as IGrammarSymbologyState;
    const derivedSourceId = clusterSourceIdFor('source-1', 40);

    const specs = grammarToMapLibreLayers(
      makeOptions(state, {
        resolveClusterSourceId: () => derivedSourceId,
      }),
    );

    const sources = new Set(specs.map((spec) => spec.source));
    expect(sources).toEqual(new Set(['source-1', derivedSourceId]));
  });

  it('still applies layer filters on top of clustered specs', () => {
    const specs = grammarToMapLibreLayers(
      makeOptions(clusterState, {
        resolveClusterSourceId: () => clusterSourceIdFor('source-1', 40),
        filters: {
          logicalOp: 'all',
          appliedFilters: [
            {
              feature: 'mag',
              operator: 'greater',
              value: 2,
            },
          ],
        } as never,
      }),
    );

    expect(specs.length).toBeGreaterThan(0);
    for (const spec of specs) {
      expect(spec.filter?.[0]).toBe('all');
      expect(JSON.stringify(spec.filter)).toContain('mag');
    }
  });
});

describe('grammarToMapLibreLayers — text (symbol)', () => {
  const labelState: IGrammarSymbologyState = {
    layers: [
      {
        id: 'points',
        preprocess: [{ type: 'cluster', radius: 40 }],
        rules: [
          {
            id: 'label',
            fields: ['point_count_abbreviated'],
            mappings: [
              {
                scale: { scheme: 'identity' },
                encodings: ['text-value'],
              },
            ],
          },
        ],
      },
    ],
  } as IGrammarSymbologyState;

  it('emits a symbol spec on the derived source, drawn last', () => {
    const derivedSourceId = clusterSourceIdFor('source-1', 40);
    const specs = grammarToMapLibreLayers(
      makeOptions(labelState, {
        resolveClusterSourceId: () => derivedSourceId,
      }),
    );
    const symbolSpec = specs[specs.length - 1];

    expect(symbolSpec.type).toBe('symbol');
    expect(symbolSpec.source).toBe(derivedSourceId);
    expect(symbolSpec.layout['text-field']).toEqual([
      'to-string',
      ['coalesce', ['get', 'point_count_abbreviated'], ''],
    ]);
  });

  it('emits no symbol spec without a text-value mapping', () => {
    const specs = grammarToMapLibreLayers(makeOptions(clusterState));

    expect(specs.some((spec) => spec.type === 'symbol')).toBe(false);
  });
});

describe('clusterSourceIdFor', () => {
  it('derives one source id per base source and radius', () => {
    expect(clusterSourceIdFor('source-1', 40)).toBe('source-1#cluster:40');
    expect(clusterSourceIdFor('source-1', 80)).not.toBe(
      clusterSourceIdFor('source-1', 40),
    );
    expect(clusterSourceIdFor('source-2', 40)).not.toBe(
      clusterSourceIdFor('source-1', 40),
    );
  });
});
