/**
 * Layer filters (`layer.filters`, written by the temporal slider) compile to
 * one expression that every vector renderer applies as a layer filter
 * (issue #2025). The expression is checked here with OpenLayers' own
 * evaluator.
 */

jest.mock('@jupytergis/schema', () => ({}));
jest.mock('geotiff', () => ({ Pool: class {}, fromUrl: jest.fn() }));
jest.mock('@/src/tools', () => ({ objectEntries: Object.entries }));

import { IGrammarSymbologyState, IJGISFilter } from '@jupytergis/schema';
import { buildExpression, newEvaluationContext } from 'ol/expr/cpu';
import { BooleanType, newParsingContext } from 'ol/expr/expression';

import { grammarToMapLibreLayers } from '@/src/mainview/adapters/maplibre/grammerToMLStyle';
import { compileLayerFilters } from '@/src/mainview/utils/layerFilters';

/** What the temporal slider writes for a window of [min, max]. */
function sliderWindow(min: number, max: number): IJGISFilter {
  return {
    logicalOp: 'all',
    appliedFilters: [
      {
        feature: 'timems',
        operator: 'between',
        value: min,
        betweenMin: min,
        betweenMax: max,
      },
    ],
  };
}

function olPasses(filter: any, properties: Record<string, unknown>): boolean {
  const evaluate = buildExpression(filter, BooleanType, newParsingContext());
  const context = newEvaluationContext();
  context.properties = properties;
  return evaluate(context) as boolean;
}

describe('compileLayerFilters', () => {
  it('keeps features inside the slider window and drops the rest', () => {
    const filter = compileLayerFilters(sliderWindow(10, 20));

    expect(olPasses(filter, { timems: 10 })).toBe(true);
    expect(olPasses(filter, { timems: 15 })).toBe(true);
    expect(olPasses(filter, { timems: 20 })).toBe(true);
    expect(olPasses(filter, { timems: 9 })).toBe(false);
    expect(olPasses(filter, { timems: 21 })).toBe(false);

    // A feature with no time, or one that failed to parse, is outside.
    expect(olPasses(filter, {})).toBe(false);
    expect(olPasses(filter, { timems: null })).toBe(false);
    expect(olPasses(filter, { timems: NaN })).toBe(false);
  });
});

describe('grammarToMapLibreLayers with layer filters', () => {
  const RED = [255, 0, 0, 1];

  // The layer guard ORs two predicates, and the rule has a guard of its own.
  const state = {
    layers: [
      {
        id: 'gl',
        when: [
          { type: 'fieldEquals', field: 'kind', value: 'a' },
          { type: 'fieldEquals', field: 'kind', value: 'b' },
        ],
        whenOp: 'any',
        rules: [
          {
            id: 'r',
            when: [{ type: 'fieldCompare', field: 'size', op: '>', value: 3 }],
            mappings: [
              {
                scale: { scheme: 'constant_rgba', params: { value: RED } },
                encodings: ['circle-fill-color', 'fill-color'],
              },
            ],
          },
        ],
      },
    ],
  } as unknown as IGrammarSymbologyState;

  const options = {
    id: 'layer-1',
    sourceId: 'source-1',
    state,
    featureValues: [],
    opacity: 1,
    visible: true,
  };

  it('ANDs the layer filter into every sub-layer filter', () => {
    const plain = grammarToMapLibreLayers(options);
    const filtered = grammarToMapLibreLayers({
      ...options,
      filters: sliderWindow(10, 20),
    });
    const window = compileLayerFilters(sliderWindow(10, 20));

    expect(filtered.map((s) => s.type)).toEqual(['fill', 'circle']);
    filtered.forEach((spec, i) => {
      expect(spec.filter).toEqual(['all', plain[i].filter, window]);
      // The grammar guards still drive the paint, untouched.
      expect(spec.paint).toEqual(plain[i].paint);
    });
  });
});
