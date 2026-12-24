/**
 * Builds the MapLibre sources and style layers of a STAC item.
 *
 * A STAC layer has no source of its own: each asset of the item becomes its
 * own source and style layer. The adapter passes a thin host object so this
 * module stays free of adapter internals.
 */

import type { IJGISLayer, IStacLayer } from '@jupytergis/schema';
import type { Feature as GeoJSONFeature, FeatureCollection } from 'geojson';
import type { Map as MlMap } from 'maplibre-gl';

import {
  stacAssetEntries,
  stacAssetKind,
  stacImageCoordinates,
} from './stacAssets';
import type { IStacAssetData, IStacItemData } from './stacAssets';

export type StacLogLevel = 'info' | 'warning' | 'error';

export interface IStacLayerBuildContext {
  map: MlMap;
  proxy: (url: string) => Promise<string>;
  resolveCogUrl: (sourceId: string, url: string) => Promise<string>;
  registerCogSource: (sourceId: string, url: string) => void;
  cacheGeoJson: (
    sourceId: string,
    data: GeoJSONFeature | FeatureCollection,
  ) => void;
  addDefaultStyleLayers: (
    sourceId: string,
    visible: boolean,
    opacity: number,
  ) => string[];
  log: (level: StacLogLevel, message: string) => void;
}

export interface IStacLayerRemovalContext {
  map: MlMap;
  forgetSource: (sourceId: string) => void;
}

export interface IStacLayerBuildResult {
  sourceIds: string[];
  mapLayerIds: string[];
}

interface IStacChild {
  sourceId: string;
  mapLayerIds: string[];
}

/** Builds every renderable asset of the item, in asset order. */
export async function buildStacLayer(
  context: IStacLayerBuildContext,
  layerId: string,
  layer: IJGISLayer,
): Promise<IStacLayerBuildResult> {
  const parameters = layer.parameters as IStacLayer;
  const item = parameters.data as IStacItemData | undefined;
  const visible = layer.visible ?? true;
  const opacity = parameters.opacity ?? 1;

  const mapLayerIds: string[] = [];
  const sourceIds: string[] = [];

  for (const [assetKey, asset] of stacAssetEntries(item)) {
    try {
      const child = await addStacAsset(
        context,
        layerId,
        assetKey,
        asset,
        item,
        visible,
        opacity,
      );
      if (child) {
        sourceIds.push(child.sourceId);
        mapLayerIds.push(...child.mapLayerIds);
      }
    } catch (error) {
      const message =
        (error as { message?: string } | undefined)?.message ?? String(error);
      context.log(
        'error',
        `MapLibreAdapter: failed to add STAC asset "${assetKey}" of layer "${layerId}": ${message}`,
      );
    }
  }

  return { sourceIds, mapLayerIds };
}

/** Removes the sources of a STAC layer, in reverse build order. */
export function removeStacSources(
  context: IStacLayerRemovalContext,
  sourceIds: string[],
): void {
  for (const sourceId of [...sourceIds].reverse()) {
    context.forgetSource(sourceId);
    if (context.map.getSource(sourceId)) {
      context.map.removeSource(sourceId);
    }
  }
}

/** Sets the opacity on whichever paint property the style layer supports. */
export function setStacLayerOpacity(
  map: MlMap,
  mapLayerId: string,
  opacity: number,
): void {
  switch (map.getLayer(mapLayerId)?.type) {
    case 'raster':
      map.setPaintProperty(mapLayerId, 'raster-opacity', opacity);
      break;
    case 'fill':
      map.setPaintProperty(mapLayerId, 'fill-opacity', opacity);
      break;
    case 'line':
      map.setPaintProperty(mapLayerId, 'line-opacity', opacity);
      break;
    case 'circle':
      map.setPaintProperty(mapLayerId, 'circle-opacity', opacity);
      map.setPaintProperty(mapLayerId, 'circle-stroke-opacity', opacity);
      break;
    case 'symbol':
      map.setPaintProperty(mapLayerId, 'icon-opacity', opacity);
      map.setPaintProperty(mapLayerId, 'text-opacity', opacity);
      break;
    case 'heatmap':
      map.setPaintProperty(mapLayerId, 'heatmap-opacity', opacity);
      break;
    default:
      break;
  }
}

async function addStacAsset(
  context: IStacLayerBuildContext,
  layerId: string,
  assetKey: string,
  asset: IStacAssetData,
  item: IStacItemData | undefined,
  visible: boolean,
  opacity: number,
): Promise<IStacChild | undefined> {
  const sourceId = `${layerId}::${assetKey}`;

  switch (stacAssetKind(asset.type)) {
    case 'cog':
      return addStacCogAsset(context, sourceId, asset, visible, opacity);
    case 'geojson':
      return addStacGeoJsonAsset(context, sourceId, asset, visible, opacity);
    case 'image':
      return addStacImageAsset(
        context,
        sourceId,
        asset,
        item,
        visible,
        opacity,
      );
    case 'zarr':
      context.log(
        'warning',
        `MapLibreAdapter: STAC asset "${assetKey}" is a Zarr asset, which the MapLibre renderer does not support.`,
      );
      return undefined;
    default:
      context.log(
        'info',
        `MapLibreAdapter: STAC asset "${assetKey}" has type "${asset.type ?? 'unknown'}", which is not shown.`,
      );
      return undefined;
  }
}

async function addStacCogAsset(
  context: IStacLayerBuildContext,
  sourceId: string,
  asset: IStacAssetData,
  visible: boolean,
  opacity: number,
): Promise<IStacChild> {
  const url = await context.resolveCogUrl(sourceId, asset.href);
  context.registerCogSource(sourceId, url);

  context.map.addSource(sourceId, {
    type: 'raster',
    url: `cog://${url}`,
    tileSize: 256,
  });

  const mapLayerId = `${sourceId}::raster`;
  context.map.addLayer({
    id: mapLayerId,
    type: 'raster',
    source: sourceId,
    layout: { visibility: visible ? 'visible' : 'none' },
    paint: { 'raster-opacity': opacity },
  });

  return { sourceId, mapLayerIds: [mapLayerId] };
}

async function addStacGeoJsonAsset(
  context: IStacLayerBuildContext,
  sourceId: string,
  asset: IStacAssetData,
  visible: boolean,
  opacity: number,
): Promise<IStacChild> {
  const url = await context.proxy(asset.href);
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(
      `Request for ${asset.href} failed with ${response.status}.`,
    );
  }

  const data = (await response.json()) as GeoJSONFeature | FeatureCollection;

  context.cacheGeoJson(sourceId, data);
  context.map.addSource(sourceId, { type: 'geojson', data });

  const mapLayerIds = context.addDefaultStyleLayers(sourceId, visible, opacity);

  return { sourceId, mapLayerIds };
}

async function addStacImageAsset(
  context: IStacLayerBuildContext,
  sourceId: string,
  asset: IStacAssetData,
  item: IStacItemData | undefined,
  visible: boolean,
  opacity: number,
): Promise<IStacChild | undefined> {
  const coordinates = stacImageCoordinates(item?.bbox);
  if (!coordinates) {
    context.log(
      'warning',
      `MapLibreAdapter: STAC image asset "${asset.href}" has no bbox, so it cannot be placed on the map.`,
    );
    return undefined;
  }

  const url = await context.proxy(asset.href);
  context.map.addSource(sourceId, { type: 'image', url, coordinates });

  const mapLayerId = `${sourceId}::raster`;
  context.map.addLayer({
    id: mapLayerId,
    type: 'raster',
    source: sourceId,
    layout: { visibility: visible ? 'visible' : 'none' },
    paint: { 'raster-opacity': opacity },
  });

  return { sourceId, mapLayerIds: [mapLayerId] };
}
