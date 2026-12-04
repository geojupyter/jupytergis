import {
  GeoArrowPathLayer,
  GeoArrowPolygonLayer,
  GeoArrowScatterplotLayer,
} from '@geoarrow/deck.gl-geoarrow';
import type { IJGISLayer } from '@jupytergis/schema';
import type { RecordBatch } from 'apache-arrow';

import type { LogFn } from './createDeckLayers';
import { geometryFamily, type INativeParquetSource } from './geoParquet';
import {
  grammarToDeckAccessors,
  toArrowAccessor,
  type DeckColorAccessor,
  type DeckNumberAccessor,
} from './grammarToDeckAccessors';

interface IPaintParameters {
  opacity?: number;
  filled?: boolean;
  stroked?: boolean;
  extruded?: boolean;
  wireframe?: boolean;
  symbologyState?: Parameters<typeof grammarToDeckAccessors>[0];
}

/**
 * One GeoArrow deck layer per record batch. The geometry accessor is the
 * column's Arrow data so the layer does not depend on extension metadata.
 */
export function createGeoArrowLayers(
  layerId: string,
  layer: IJGISLayer,
  source: INativeParquetSource,
  log: LogFn,
): unknown[] {
  const parameters = layer.parameters as IPaintParameters | undefined;
  const style = grammarToDeckAccessors(
    parameters?.symbologyState,
    source.table,
  );
  const symbologyKey = JSON.stringify(parameters?.symbologyState ?? null);
  const family = geometryFamily(source.geometryType);
  const layers: unknown[] = [];

  source.table.batches.forEach((batch, batchIndex) => {
    const geometry = geometryData(batch, source.geometryColumn);
    if (!geometry) {
      log(
        'error',
        `GeoArrow layer "${layerId}" has no "${source.geometryColumn}" data in batch ${batchIndex}.`,
      );

      return;
    }

    const id = `${layerId}:${batchIndex}`;
    const shared = {
      id,
      data: batch,
      opacity: parameters?.opacity,
      visible: layer.visible ?? true,
      pickable: true,
    };

    if (family === 'point') {
      const getRadius = toArrowAccessor(style.getPointRadius);
      layers.push(
        new GeoArrowScatterplotLayer({
          ...shared,
          getPosition: geometry as never,
          ...definedProps({
            filled: parameters?.filled,
            stroked: parameters?.stroked,
          }),
          ...colorProps(style.getFillColor, style.getLineColor),
          ...widthProps('getLineWidth', style.getLineWidth),
          // Scatterplot defaults are 1 meter with radiusMinPixels 0, which is
          // invisible on a world map. Always draw in pixels like GeoJsonLayer.
          getRadius: getRadius ?? 5,
          radiusUnits: 'pixels' as const,
          radiusMinPixels:
            typeof getRadius === 'number' ? Math.max(getRadius, 1) : 1,
          updateTriggers: {
            getFillColor: symbologyKey,
            getLineColor: symbologyKey,
            getLineWidth: symbologyKey,
            getRadius: symbologyKey,
          },
        }),
      );

      return;
    }

    if (family === 'line') {
      const getColor = toArrowAccessor(style.getLineColor);
      const getWidth = toArrowAccessor(style.getLineWidth);
      layers.push(
        new GeoArrowPathLayer({
          ...shared,
          getPath: geometry as never,
          ...(getColor !== null ? { getColor } : {}),
          ...(getWidth !== null
            ? {
                getWidth,
                widthUnits: 'pixels' as const,
                widthMinPixels: typeof getWidth === 'number' ? getWidth : 0,
              }
            : {}),
          updateTriggers: {
            getColor: symbologyKey,
            getWidth: symbologyKey,
          },
        }),
      );

      return;
    }

    const getElevation = toArrowAccessor(style.getElevation);
    layers.push(
      new GeoArrowPolygonLayer({
        ...shared,
        getPolygon: geometry as never,
        ...definedProps({
          filled: parameters?.filled,
          stroked: parameters?.stroked,
          extruded: parameters?.extruded,
          wireframe: parameters?.wireframe,
        }),
        ...colorProps(style.getFillColor, style.getLineColor),
        ...widthProps('getLineWidth', style.getLineWidth),
        ...(getElevation !== null ? { getElevation } : {}),
        updateTriggers: {
          getFillColor: symbologyKey,
          getLineColor: symbologyKey,
          getLineWidth: symbologyKey,
          getElevation: symbologyKey,
        },
      }),
    );
  });

  return layers;
}

function geometryData(batch: RecordBatch, column: string): unknown {
  const vector = batch.getChild(column);
  if (!vector || vector.data.length === 0) {
    return undefined;
  }

  return vector.data[0];
}

/** Omit keys whose value is undefined so deck createProps keeps layer defaults. */
function definedProps(
  props: Record<string, unknown>,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(props).filter(([, value]) => value !== undefined),
  );
}

function colorProps(
  fill: DeckColorAccessor | null,
  line: DeckColorAccessor | null,
): Record<string, unknown> {
  const getFillColor = toArrowAccessor(fill);
  const getLineColor = toArrowAccessor(line);

  return {
    ...(getFillColor !== null ? { getFillColor } : {}),
    ...(getLineColor !== null ? { getLineColor } : {}),
  };
}

function widthProps(
  name: 'getLineWidth',
  accessor: DeckNumberAccessor | null,
): Record<string, unknown> {
  const value = toArrowAccessor(accessor);
  if (value === null) {
    return {};
  }

  return {
    [name]: value,
    lineWidthUnits: 'pixels',
    lineWidthMinPixels: typeof value === 'number' ? value : 0,
  };
}
