/**
 * Migration from schema version 0.7.3 to 0.7.4.
 *
 * Story segments saved an EPSG:3857 `extent` and flew to its center. They now
 * save that center as `latitude` and `longitude`.
 */

const EARTH_RADIUS = 6378137;

export function migrate(doc: Record<string, any>): Record<string, any> {
  const layers: Record<string, any> = { ...doc.layers };

  for (const [id, layer] of Object.entries(layers)) {
    if (layer?.type !== 'StorySegmentLayer' || !layer.parameters?.extent) {
      continue;
    }

    const { extent, ...rest } = layer.parameters;
    const x = (extent[0] + extent[2]) / 2;
    const y = (extent[1] + extent[3]) / 2;

    layers[id] = {
      ...layer,
      parameters: {
        ...rest,
        latitude:
          ((2 * Math.atan(Math.exp(y / EARTH_RADIUS)) - Math.PI / 2) * 180) /
          Math.PI,
        longitude: ((x / EARTH_RADIUS) * 180) / Math.PI,
      },
    };
  }

  return { ...doc, layers };
}
