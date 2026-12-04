import { IJGISLayer } from '@jupytergis/schema';
import VectorSource from 'ol/source/Vector';

/**
 * Store `<field>ms`, the epoch milliseconds of `field`, on every feature the
 * layer draws, so a between filter can compare the time as a number.
 *
 * The source is looked up by the id the document holds: a layer with two or
 * more grammar layers is an OL LayerGroup, which has no source of its own.
 */
export function setFeatureTimeMs(
  layer: IJGISLayer | undefined,
  sources: Map<string, unknown>,
  field: string,
): void {
  const source = sources.get(layer?.parameters?.source);
  if (!(source instanceof VectorSource)) {
    return;
  }
  source.forEachFeature((feature) => {
    const time = feature.get(field);
    feature.set(
      `${field}ms`,
      typeof time === 'string' ? Date.parse(time) : time,
    );
  });
}
