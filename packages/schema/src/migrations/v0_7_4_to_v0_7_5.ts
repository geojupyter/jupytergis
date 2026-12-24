/**
 * Migration from schema version 0.7.4 to 0.7.5.
 *
 * A layer comparison saved its two layer ids as `layers`, left first. It now
 * saves a list of layer ids for each side of the divider, as `left` and
 * `right`, so that several layers can be compared on each side.
 */

export function migrate(doc: Record<string, any>): Record<string, any> {
  const comparison = doc.options?.comparison;
  if (!comparison?.layers) {
    return doc;
  }

  const { layers, ...rest } = comparison;

  return {
    ...doc,
    options: {
      ...doc.options,
      comparison: { ...rest, left: [layers[0]], right: [layers[1]] },
    },
  };
}
