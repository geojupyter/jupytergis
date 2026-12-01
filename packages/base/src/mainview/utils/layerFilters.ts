import { IJGISFilter, IJGISFilterItem } from '@jupytergis/schema';

function compileFilterItem(item: IJGISFilterItem): any[] {
  const field = ['get', item.feature];
  // MapLibre has no `between` operator, so spell it out for both renderers.
  return item.operator === 'between'
    ? ['all', ['>=', field, item.betweenMin], ['<=', field, item.betweenMax]]
    : [item.operator, field, item.value];
}

/**
 * Compile a layer's `filters` (the temporal slider writes these) into a
 * boolean expression that both OpenLayers and MapLibre accept, or undefined
 * when there is nothing to filter. Renderers apply it as a layer filter, so a
 * feature that fails it is not drawn at all, whatever its symbology says.
 */
export function compileLayerFilters(filters?: IJGISFilter): any[] | undefined {
  const items = filters?.appliedFilters ?? [];
  if (items.length === 0) {
    return undefined;
  }
  if (items.length === 1) {
    return compileFilterItem(items[0]);
  }
  return [filters?.logicalOp ?? 'all', ...items.map(compileFilterItem)];
}
