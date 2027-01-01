import {
  BitmapLayer,
  GeoJsonLayer,
  PolygonLayer,
  type GeoJsonLayerProps,
} from '@deck.gl/layers';
import { ScenegraphLayer } from '@deck.gl/mesh-layers';
import type {
  IGeoJsonLayer,
  IImageLayer,
  IJGISFilterItem,
  IJGISLayer,
  IJGISSource,
  IModelLayer,
  IPolygonLayer,
  IPolygonSource,
} from '@jupytergis/schema';
import type { Feature, FeatureCollection, Point } from 'geojson';

import {
  grammarToFeatureStyle,
  type FeatureNumberAccessor,
} from '@/src/features/layers/symbology/grammarToFeatureStyle';
import { definedProps, errorMessage } from '@/src/tools';

import { createGeoArrowLayers } from './createGeoArrowLayers';
import type { INativeParquetSource } from './types';

export const DEFAULT_POLYGON_FIELD = 'polygon';

export const JSON_RECORD_SOURCES = new Set(['PolygonSource']);

/** VectorLayers that Deck draws instead of MapLibre. */
export const DECK_VECTOR_FILE_SOURCES = new Set([
  'ShapefileSource',
  'GeoParquetSource',
]);

export const DECK_OVERLAY_LAYER_TYPES = new Set([
  'PolygonLayer',
  'GeoJsonLayer',
  'ImageLayer',
  'ModelLayer',
]);

export type DeckImageData = {
  url: string;
  bounds: [number, number, number, number];
};

type LngLat = [longitude: number, latitude: number];

export type RecordGetter = (record: unknown) => unknown;

export type LogFn = (
  level: 'debug' | 'info' | 'warning' | 'error' | 'critical',
  message: string,
) => void;

export interface IDeckLayerBuildContext {
  jsonRecords: Map<string, unknown[]>;
  geoJsonData: Map<string, unknown>;
  arrowTables: Map<string, INativeParquetSource>;
  imageData: Map<string, DeckImageData>;
  modelUrl: (path: string) => string | undefined;
  getSource: (id: string) => IJGISSource | undefined;
  getter: (expression: string) => RecordGetter;
  log: LogFn;
}

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;
const MEMBER_PATH = /^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)*$/;

/**
 * Reads a property path from a record.
 *
 * `name` and `name.a.b` walk the record. `param => param.a.b` walks from
 * the parameter, which stands for the record. Parentheses around the
 * parameter are optional. Anything else is rejected.
 */
export function compileGetter(expression: string): RecordGetter {
  const keys = propertyKeys(expression.trim());
  if (!keys) {
    throw new Error(`Unsupported getter "${expression.trim()}"`);
  }

  return readProperties(keys);
}

function propertyKeys(expression: string): string[] | null {
  const arrowAt = expression.indexOf('=>');
  if (arrowAt === -1) {
    return MEMBER_PATH.test(expression) ? expression.split('.') : null;
  }

  let parameter = expression.slice(0, arrowAt).trim();
  if (parameter.startsWith('(') && parameter.endsWith(')')) {
    parameter = parameter.slice(1, -1).trim();
  }

  if (!IDENTIFIER.test(parameter)) {
    return null;
  }

  const body = expression.slice(arrowAt + 2).trim();
  if (!body.startsWith(`${parameter}.`) || !MEMBER_PATH.test(body)) {
    return null;
  }

  return body.split('.').slice(1);
}

function elevationAccessor(
  elevation: FeatureNumberAccessor | null,
): FeatureNumberAccessor | undefined {
  if (elevation === null) {
    return undefined;
  }

  if (typeof elevation === 'number') {
    return elevation;
  }

  return (feature) => {
    const height = elevation(feature);
    return height;
  };
}

function geometryField(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : fallback;
}

function sourceParameters<T>(
  ctx: IDeckLayerBuildContext,
  sourceId: string | undefined,
): T | undefined {
  if (!sourceId) {
    return undefined;
  }

  return ctx.getSource(sourceId)?.parameters as T | undefined;
}

function readProperties(keys: string[]): RecordGetter {
  return (record) => {
    let value = record;
    for (const key of keys) {
      if (value === null || typeof value !== 'object') {
        return undefined;
      }

      value = (value as Record<string, unknown>)[key];
    }

    return value;
  };
}

export function isRing(value: unknown, minLength = 2): value is unknown[] {
  return Array.isArray(value) && value.length >= minLength;
}

/**
 * Bounding box [minLng, minLat, maxLng, maxLat] for PolygonSource records.
 */
export function computePolygonRecordsExtent(
  records: unknown[] | undefined,
  polygonField?: string,
): number[] | undefined {
  if (!records?.length) {
    return undefined;
  }

  const field = geometryField(polygonField, DEFAULT_POLYGON_FIELD);
  const getPolygon = compileGetter(field);

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const record of records) {
    const ring = getPolygon(record);
    if (!isRing(ring, 3)) {
      continue;
    }

    for (const coord of ring) {
      if (
        !Array.isArray(coord) ||
        typeof coord[0] !== 'number' ||
        typeof coord[1] !== 'number'
      ) {
        continue;
      }
      minX = Math.min(minX, coord[0]);
      minY = Math.min(minY, coord[1]);
      maxX = Math.max(maxX, coord[0]);
      maxY = Math.max(maxY, coord[1]);
    }
  }

  if (
    !Number.isFinite(minX) ||
    !Number.isFinite(minY) ||
    !Number.isFinite(maxX) ||
    !Number.isFinite(maxY)
  ) {
    return undefined;
  }

  return [minX, minY, maxX, maxY];
}

export function createPolygonLayer(
  id: string,
  layer: IJGISLayer,
  ctx: IDeckLayerBuildContext,
): PolygonLayer | undefined {
  const parameters = layer.parameters as IPolygonLayer | undefined;
  const records = parameters?.source
    ? ctx.jsonRecords.get(parameters.source)
    : undefined;
  if (!records || records.length === 0) {
    return undefined;
  }

  const sourceParams = sourceParameters<IPolygonSource>(
    ctx,
    parameters?.source,
  );
  const polygonField = geometryField(
    sourceParams?.polygonField,
    DEFAULT_POLYGON_FIELD,
  );
  const getPolygon = ctx.getter(polygonField);
  const polygons = records.filter((record) => isRing(getPolygon(record), 3));
  if (polygons.length === 0) {
    ctx.log(
      'warning',
      `polygon layer "${layer.name ?? id}" has no polygons for ${polygonField}.`,
    );
    return undefined;
  }

  const style = grammarToFeatureStyle(parameters?.symbologyState, polygons);
  const symbologyKey = JSON.stringify(parameters?.symbologyState ?? null);
  const getElevation = elevationAccessor(style.getElevation);

  return new PolygonLayer({
    id,
    data: polygons,
    getPolygon: (record) => getPolygon(record) as LngLat[],
    ...(getElevation !== undefined ? { getElevation } : {}),
    filled: parameters?.filled,
    stroked: parameters?.stroked,
    extruded: parameters?.extruded,
    ...(style.getFillColor !== null
      ? { getFillColor: style.getFillColor }
      : {}),
    ...(style.getLineColor !== null
      ? { getLineColor: style.getLineColor }
      : {}),
    ...(style.getLineWidth !== null
      ? {
          getLineWidth: style.getLineWidth,
          lineWidthUnits: 'pixels' as const,
          lineWidthMinPixels:
            typeof style.getLineWidth === 'number' ? style.getLineWidth : 0,
        }
      : {}),
    opacity: parameters?.opacity,
    visible: layer.visible ?? true,
    pickable: true,
    updateTriggers: {
      getFillColor: symbologyKey,
      getLineColor: symbologyKey,
      getLineWidth: symbologyKey,
      getElevation: symbologyKey,
      getPolygon: polygonField,
    },
  });
}

export function createGeoJsonLayer(
  id: string,
  layer: IJGISLayer,
  ctx: IDeckLayerBuildContext,
): GeoJsonLayer | undefined {
  const parameters = layer.parameters as IGeoJsonLayer | undefined;
  const data = parameters?.source
    ? ctx.geoJsonData.get(parameters.source)
    : undefined;
  if (!data) {
    return undefined;
  }

  const style = grammarToFeatureStyle(parameters?.symbologyState, data);
  const getElevation = elevationAccessor(style.getElevation);
  const symbologyKey = JSON.stringify(parameters?.symbologyState ?? null);

  return new GeoJsonLayer({
    id,
    data: data as GeoJsonLayerProps['data'],
    ...definedProps({
      filled: parameters?.filled,
      stroked: parameters?.stroked,
      extruded: parameters?.extruded,
      wireframe: parameters?.wireframe,
      getFillColor: style.getFillColor ?? undefined,
      getLineColor: style.getLineColor ?? undefined,
      getElevation,
    }),
    ...(style.getLineWidth !== null
      ? {
          getLineWidth: style.getLineWidth,
          lineWidthUnits: 'pixels' as const,
          lineWidthMinPixels:
            typeof style.getLineWidth === 'number' ? style.getLineWidth : 0,
        }
      : {}),
    ...(style.getPointRadius !== null
      ? {
          getPointRadius: style.getPointRadius,
          pointRadiusUnits: 'pixels' as const,
        }
      : {}),
    opacity: parameters?.opacity,
    visible: layer.visible ?? true,
    pickable: true,
    updateTriggers: {
      getFillColor: symbologyKey,
      getLineColor: symbologyKey,
      getLineWidth: symbologyKey,
      getPointRadius: symbologyKey,
      getElevation: symbologyKey,
    },
  });
}

export function createImageLayer(
  id: string,
  layer: IJGISLayer,
  ctx: IDeckLayerBuildContext,
): BitmapLayer | undefined {
  const parameters = layer.parameters as IImageLayer | undefined;
  const data = parameters?.source
    ? ctx.imageData.get(parameters.source)
    : undefined;

  if (!data) {
    return undefined;
  }

  return new BitmapLayer({
    id,
    image: data.url,
    bounds: data.bounds,
    opacity: parameters?.opacity,
    visible: layer.visible ?? true,
  });
}

interface IModelInstance {
  position: number[];
  heading: number;
}

interface ITrack {
  times: number[];
  positions: number[][];
}

const trackCache = new WeakMap<object, { key: string; tracks: ITrack[] }>();

function tracksOf(
  data: FeatureCollection,
  points: Feature<Point>[],
  timeField: string,
  trackField: string,
): ITrack[] {
  const key = `${timeField}:${trackField}`;
  const cached = trackCache.get(data);
  if (cached?.key === key) {
    return cached.tracks;
  }

  const groups = new Map<unknown, Feature<Point>[]>();
  for (const point of points) {
    const track = point.properties?.[trackField];
    const time = point.properties?.[timeField];
    if (track === undefined || !Number.isFinite(time)) {
      continue;
    }

    const group = groups.get(track);
    if (group) {
      group.push(point);
    } else {
      groups.set(track, [point]);
    }
  }

  const tracks: ITrack[] = [];
  for (const group of groups.values()) {
    if (group.length < 2) {
      continue;
    }

    group.sort((a, b) => a.properties![timeField] - b.properties![timeField]);
    tracks.push({
      times: group.map((point) => point.properties![timeField]),
      positions: group.map((point) => point.geometry.coordinates),
    });
  }

  trackCache.set(data, { key, tracks });

  return tracks;
}

function bearing([lng0, lat0]: number[], [lng1, lat1]: number[]): number {
  const dx = (lng1 - lng0) * Math.cos((lat0 * Math.PI) / 180);

  return (Math.atan2(dx, lat1 - lat0) * 180) / Math.PI;
}

function modelOnTrack(
  { times, positions }: ITrack,
  time: number,
): IModelInstance | undefined {
  const last = times.length - 1;
  if (time < times[0] || time > times[last]) {
    return undefined;
  }

  let lo = 0;
  let hi = last - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (times[mid] <= time) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }

  const span = times[lo + 1] - times[lo];
  const t = span > 0 ? (time - times[lo]) / span : 0;
  const from = positions[lo];
  const to = positions[lo + 1];

  return {
    position: from.map((value, i) => value + ((to[i] ?? value) - value) * t),
    heading: bearing(from, to),
  };
}

function modelsAtTime(
  data: FeatureCollection,
  points: Feature<Point>[],
  filter: IJGISFilterItem,
  trackField: string | undefined,
): IModelInstance[] {
  if (trackField) {
    const time = Number(filter.value);

    return tracksOf(data, points, filter.feature, trackField).flatMap(
      (track) => modelOnTrack(track, time) ?? [],
    );
  }

  return points
    .filter((point) => {
      const time = point.properties?.[filter.feature];

      return time >= filter.betweenMin! && time <= filter.betweenMax!;
    })
    .map((point) => ({ position: point.geometry.coordinates, heading: 0 }));
}

function modelsWithoutTime(
  points: Feature<Point>[],
  trackField: string | undefined,
): IModelInstance[] {
  if (!trackField) {
    return points.map((point) => ({
      position: point.geometry.coordinates,
      heading: 0,
    }));
  }

  const starts = new Map<unknown, number[][]>();
  for (const point of points) {
    const track = point.properties?.[trackField];
    if (track === undefined) {
      continue;
    }

    const start = starts.get(track);
    if (!start) {
      starts.set(track, [point.geometry.coordinates]);
    } else if (start.length === 1) {
      start.push(point.geometry.coordinates);
    }
  }

  return [...starts.values()].map(([from, to]) => ({
    position: from,
    heading: to ? bearing(from, to) : 0,
  }));
}

export function createModelLayer(
  id: string,
  layer: IJGISLayer,
  ctx: IDeckLayerBuildContext,
): ScenegraphLayer<IModelInstance> | undefined {
  const parameters = layer.parameters as IModelLayer | undefined;
  const data = parameters?.source
    ? (ctx.geoJsonData.get(parameters.source) as FeatureCollection | undefined)
    : undefined;
  const scenegraph = parameters?.model
    ? ctx.modelUrl(parameters.model)
    : undefined;
  if (!data || !scenegraph) {
    return undefined;
  }

  const points = (data.features ?? []).filter(
    (feature): feature is Feature<Point> => feature.geometry?.type === 'Point',
  );
  if (points.length === 0) {
    ctx.log('warning', `model layer "${layer.name ?? id}" has no points.`);
    return undefined;
  }

  const timeFilter = layer.filters?.appliedFilters.find(
    (filter) => filter.operator === 'between',
  );
  const models = timeFilter
    ? modelsAtTime(data, points, timeFilter, parameters?.trackField)
    : modelsWithoutTime(points, parameters?.trackField);

  return new ScenegraphLayer<IModelInstance>({
    id,
    data: models,
    scenegraph,
    getPosition: (model) => model.position as [number, number],
    // glTF models are Y-up, deck.gl is Z-up.
    getOrientation: (model) => [0, -model.heading, 90],
    sizeScale: parameters?.sizeScale,
    opacity: parameters?.opacity,
    visible: layer.visible ?? true,
  });
}

/**
 * Build deck.gl overlay layers for the given document layer ids.
 */
export function buildDeckOverlayLayers(
  layerIds: string[],
  getLayer: (id: string) => IJGISLayer | undefined,
  ctx: IDeckLayerBuildContext,
): unknown[] {
  const layers: unknown[] = [];

  for (const id of layerIds) {
    const layer = getLayer(id);
    if (!layer) {
      continue;
    }

    switch (layer.type) {
      case 'PolygonLayer': {
        const created = createPolygonLayer(id, layer, ctx);
        if (created) {
          layers.push(created);
        }

        break;
      }
      case 'GeoJsonLayer':
      case 'VectorLayer': {
        const sourceId = (layer.parameters as { source?: string } | undefined)
          ?.source;
        const native = sourceId ? ctx.arrowTables.get(sourceId) : undefined;
        if (native) {
          layers.push(...createGeoArrowLayers(id, layer, native, ctx.log));

          break;
        }

        const created = createGeoJsonLayer(id, layer, ctx);
        if (created) {
          layers.push(created);
        }

        break;
      }
      case 'ImageLayer': {
        const created = createImageLayer(id, layer, ctx);
        if (created) {
          layers.push(created);
        }

        break;
      }
      case 'ModelLayer': {
        const created = createModelLayer(id, layer, ctx);
        if (created) {
          layers.push(created);
        }

        break;
      }
    }
  }

  return layers;
}

// !TODO this is getting repeated a lot should centralize
export function makeCachedGetter(
  cache: Map<string, RecordGetter>,
  log: LogFn,
  prefix = 'DeckGL',
): (expression: string) => RecordGetter {
  return (expression: string) => {
    const cached = cache.get(expression);
    if (cached) {
      return cached;
    }

    let getter: RecordGetter;
    try {
      const compiled = compileGetter(expression);
      let logged = false;
      getter = (record) => {
        try {
          return compiled(record);
        } catch (error) {
          if (!logged) {
            logged = true;
            log(
              'error',
              `${prefix}: getter "${expression}" failed: ${errorMessage(error)}`,
            );
          }
          return undefined;
        }
      };
    } catch (error) {
      log(
        'error',
        `${prefix}: getter "${expression}" is not a function: ${errorMessage(error)}`,
      );
      getter = () => undefined;
    }

    cache.set(expression, getter);
    return getter;
  };
}
