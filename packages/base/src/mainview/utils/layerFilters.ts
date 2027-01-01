import { IJGISFilter, IJGISFilterItem, IJGISLayer } from '@jupytergis/schema';
import { JSONExt } from '@lumino/coreutils';

/** A filter expression in the array form OpenLayers and MapLibre both read. */
export type LayerFilterExpression = [string, ...unknown[]];

function compileFilterItem(
  item: IJGISFilterItem,
  index: number,
  variables?: Record<string, unknown>,
): LayerFilterExpression {
  const field = ['get', item.feature];
  const value = (name: string, literal: unknown) => {
    if (!variables) {
      return literal;
    }
    variables[`filter${index}${name}`] = literal;
    return ['var', `filter${index}${name}`];
  };
  // MapLibre has no `between` operator, so spell it out for both renderers.
  return item.operator === 'between'
    ? [
        'all',
        ['>=', field, value('Min', item.betweenMin)],
        ['<=', field, value('Max', item.betweenMax)],
      ]
    : [item.operator, field, value('', item.value)];
}

/**
 * Compile a layer's `filters` (the temporal slider writes these) into a
 * boolean expression that both OpenLayers and MapLibre accept, or undefined
 * when there is nothing to filter. Renderers apply it as a layer filter, so a
 * feature that fails it is not drawn at all, whatever its symbology says.
 *
 * Given `variables`, the values are written there and the expression reads
 * them with `['var', name]`, so a WebGL layer can move the filter by updating
 * its style variables instead of recompiling its shaders.
 */
export function compileLayerFilters(
  filters?: IJGISFilter,
  variables?: Record<string, unknown>,
): LayerFilterExpression | undefined {
  const items = (filters?.appliedFilters ?? []).map((item, index) =>
    compileFilterItem(item, index, variables),
  );
  if (items.length === 0) {
    return undefined;
  }
  if (items.length === 1) {
    return items[0];
  }
  return [filters?.logicalOp ?? 'all', ...items];
}

/** Whether two layers differ in nothing but their filters. */
export function sameExceptFilters(a: IJGISLayer, b: IJGISLayer): boolean {
  return JSONExt.deepEqual(
    { ...a, filters: undefined },
    { ...b, filters: undefined },
  );
}
