import {
  IDict,
  IJGISLayerBrowserRegistry,
  IJGISOptions,
  IJGISSource,
  IJupyterGISModel,
  ILayerGalleryEntry,
  SourceType,
} from '@jupytergis/schema';
import { showErrorMessage } from '@jupyterlab/apputils';
import { PathExt, URLExt } from '@jupyterlab/coreutils';
import { Contents, ServerConnection } from '@jupyterlab/services';
import { VectorTile } from '@mapbox/vector-tile';
import { GeoPackageAPI, GeoPackageTileRetriever } from '@ngageoint/geopackage';
import loadGpkg from 'ol-load-geopackage';
import { Source } from 'ol/source';
import Protobuf from 'pbf';
import shp from 'shpjs';

import LAYER_GALLERY from '@/_generated/layer_gallery.json';
import {
  openEOConnect,
  IOpenEOConnectionInfo,
} from '@/src/features/layers/openeo/connection';
import { DEFAULT_STROKE_WIDTH } from '@/src/features/layers/symbology/colorRampUtils';
import { getRangeReadableFileUrl } from '@/src/shared/filesEndpoint';
import { maybeProxied } from '@/src/shared/proxy';

import { getGdal } from './gdal';
import { loadGeoParquetFeatureCollection } from './mainview/adapters/deckgl/geoParquet';

export const debounce = (
  func: CallableFunction,
  timeout = 100,
): CallableFunction => {
  let timeoutId: number;
  return (...args: any[]) => {
    clearTimeout(timeoutId);
    timeoutId = window.setTimeout(() => {
      func(...args);
    }, timeout);
  };
};

/** Drop undefined values so deck createProps does not override layer defaults. */
export function definedProps(
  props: Record<string, unknown>,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(props).filter(([, value]) => value !== undefined),
  );
}

export function throttle<T extends (...args: any[]) => void>(
  callback: T,
  delay = 100,
): T {
  let last: number;
  let timer: any;
  return function (...args: any[]) {
    const now = +new Date();
    if (last && now < last + delay) {
      clearTimeout(timer);
      timer = setTimeout(() => {
        last = now;
        callback(...args);
      }, delay);
    } else {
      last = now;
      callback(...args);
    }
  } as T;
}

export function getElementFromProperty(
  filePath?: string | null,
  prop?: string | null,
): HTMLElement | undefined | null {
  if (!filePath || !prop) {
    return;
  }
  const parent = document.querySelector(`[data-path="${filePath}"]`);

  if (parent) {
    const el = parent.querySelector(`[id$=${prop}]`);
    return el as HTMLElement;
  }
}

export function nearest(n: number, tol: number): number {
  const round = Math.round(n);
  if (Math.abs(round - n) < tol) {
    return round;
  } else {
    return n;
  }
}

/** Read a CSS custom property from the document root. */
export function getCssVarValue(cssVar: string): string {
  if (typeof document === 'undefined') {
    return '';
  }
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(cssVar)
    .trim();
  if (!value) {
    return '';
  }

  return value;
}

/**
 * Call the API extension
 *
 * @param endPoint API REST end point for the extension
 * @param init Initial values for the request
 * @returns The response body interpreted as JSON
 */
export async function requestAPI<T>(
  endPoint = '',
  init: RequestInit = {},
): Promise<T> {
  // Make request to Jupyter API
  const settings = ServerConnection.makeSettings();
  const requestUrl = URLExt.join(settings.baseUrl, endPoint);

  let response: Response;
  try {
    response = await ServerConnection.makeRequest(requestUrl, init, settings);
  } catch (error) {
    throw new ServerConnection.NetworkError(error as any);
  }

  let data: any = await response.text();

  if (data.length > 0) {
    try {
      data = JSON.parse(data);
    } catch {
      console.error(
        'Jupyter API request failed -- not a JSON response body:',
        response,
      );
    }
  }

  if (!response.ok) {
    throw new ServerConnection.ResponseError(response, data.message || data);
  }

  return data;
}

export function isLightTheme(): boolean {
  return document.body.getAttribute('data-jp-theme-light') === 'true';
}

export function deepCopy<T = IDict<any>>(value: T): T {
  if (!value) {
    return value;
  }
  return JSON.parse(JSON.stringify(value));
}

/**
 * Create a default layer registry
 *
 * @param layerBrowserRegistry Registry to add layers to
 */
export function createDefaultLayerRegistry(
  layerBrowserRegistry: IJGISLayerBrowserRegistry,
): void {
  const LAYER_THUMBNAILS: { [key: string]: string } = {};

  /**
   * Generate object to hold thumbnail URLs
   */
  const importAll = (r: __WebpackModuleApi.RequireContext) => {
    r.keys().forEach((key) => {
      const imageName = key.replace('./', '').replace(/\.\w+$/, '');
      LAYER_THUMBNAILS[imageName] = r(key);
    });
  };

  const context = require.context(
    '../layer_gallery_thumbnails',
    false,
    /\.(png|jpe?g|gif|svg)$/,
  );
  importAll(context);

  for (const entry of Object.keys(LAYER_GALLERY)) {
    const layerProvider: any = (LAYER_GALLERY as any)[entry];

    if ('thumbnailPath' in layerProvider) {
      /*flat layer provider*/
      const tile = convertToRegistryEntry(entry, layerProvider);
      layerBrowserRegistry.addRegistryLayer(tile);
    } else {
      /* nested layer provider */
      Object.keys(layerProvider).forEach((mapName) => {
        const tile = convertToRegistryEntry(
          layerProvider[mapName]['name'],
          layerProvider[mapName],
          entry,
        );

        layerBrowserRegistry.addRegistryLayer(tile);
      });
    }
  }

  // TODO: These need better names
  /**
   * Parse tile information from providers to be usable in the layer registry
   *
   * @param entry - The name of the entry, which may also serve as the default provider name if none is specified.
   * @param layerProvider - An object containing the provider's details, including name, URL, zoom levels, attribution, and possibly other properties relevant to the provider.
   * @param provider - Optional. Specifies the provider name. If not provided, the `entry` parameter is used as the default provider name.
   * @returns - An object representing the registry entry
   */
  function convertToRegistryEntry(
    entry: string,
    layerProvider: { [x: string]: any },
    provider?: string,
  ): ILayerGalleryEntry {
    return {
      name: entry,
      thumbnail: LAYER_THUMBNAILS[layerProvider['name'].replace('.', '-')],
      sourceType: layerProvider['sourceType'],
      layerType: layerProvider['layerType'],
      sourceParameters: layerProvider['sourceParameters'],
      layerParameters: layerProvider['layerParameters'],
      provider: provider ?? entry.split('.', 1)[0],
      description: layerProvider['description'],
    };
  }
}

// Get x/y tile values from lat and lng
// Based on https://wiki.openstreetmap.org/wiki/Slippy_map_tilenames#Mathematics
function getTileCoordinates(latDeg: number, lonDeg: number, zoom: number) {
  const latRad = latDeg * (Math.PI / 180);
  const n = 1 << zoom;
  const xTile = Math.floor(((lonDeg + 180.0) / 360.0) * n);
  const yTile = Math.floor(
    (n * (1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI)) / 2,
  );

  // Check if either xTile or yTile is NaN
  if (isNaN(xTile) || isNaN(yTile)) {
    return { xTile: 0, yTile: 0 };
  }

  return { xTile, yTile };
}

export async function getLayerTileInfo(
  tileUrl: string,
  mapOptions: Pick<IJGISOptions, 'latitude' | 'longitude' | 'extent' | 'zoom'>,
  urlParameters?: IDict<string>,
): Promise<VectorTile> {
  // If it's tilejson, fetch the json to access the pbf url
  if (tileUrl.includes('.json')) {
    const response = await fetch(tileUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch json: ${response.statusText}`);
    }

    const json = await response.json();
    tileUrl = json.tiles[0];
  }

  const latitude = mapOptions.extent
    ? (mapOptions.extent[1] + mapOptions.extent[3]) / 2
    : mapOptions.latitude || 0;
  const longitude = mapOptions.extent
    ? (mapOptions.extent[0] + mapOptions.extent[2]) / 2
    : mapOptions.longitude || 0;
  const zoom = mapOptions.zoom || 0;

  const { xTile, yTile } = getTileCoordinates(latitude, longitude, zoom);

  // Replace url params with currently viewed tile
  tileUrl = tileUrl
    .replace('{z}', String(Math.floor(zoom)))
    .replace('{x}', String(xTile))
    .replace('{y}', String(yTile));

  if (urlParameters) {
    for (const param of Object.keys(urlParameters)) {
      tileUrl = tileUrl.replace(`{${param}}`, urlParameters[param]);
    }
  }

  const response = await fetch(tileUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch tile: ${response.statusText}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  const tile = new VectorTile(new Protobuf(arrayBuffer));

  return tile;
}

export interface IParsedStyle {
  fillColor: string;
  strokeColor: string;
  strokeWidth: string;
  joinStyle: string;
  capStyle: string;
  radius?: number;
}

export function parseColor(style: any): IParsedStyle | undefined {
  if (!style) {
    return;
  }

  const parsedStyle: IParsedStyle = {
    radius: style['circle-radius'] ?? 5,
    fillColor: style['circle-fill-color'] ?? style['fill-color'] ?? '#3399CC',
    strokeColor:
      style['circle-stroke-color'] ?? style['stroke-color'] ?? '#3399CC',
    strokeWidth: String(
      style['circle-stroke-width'] ??
        style['stroke-width'] ??
        DEFAULT_STROKE_WIDTH,
    ),
    joinStyle:
      style['circle-stroke-line-join'] ?? style['stroke-line-join'] ?? 'round',
    capStyle:
      style['circle-stroke-line-cap'] ?? style['stroke-line-cap'] ?? 'round',
  };

  return parsedStyle;
}

/**
 * Open or create an IndexedDB database for caching GeoTIFF files.
 *
 * @returns A promise that resolves to the opened IndexedDB database instance.
 */
export const openDatabase = () => {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('GeoTIFFCache', 1);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('files')) {
        db.createObjectStore('files', { keyPath: 'url' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

/**
 * Save a file and its metadata to the IndexedDB database.
 *
 * @param key file ID (sourceUrl).
 * @param file Blob object representing the file content.
 * @param metadata metadata of file.
 * @returns A promise that resolves once the data is successfully saved.
 */
export const saveToIndexedDB = async (
  key: string,
  file: any,
  metadata?: any,
) => {
  const db = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction('files', 'readwrite');
    const store = transaction.objectStore('files');
    store.put({ url: key, file, metadata });

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
};

/**
 * Retrieve a file and its metadata from the IndexedDB database.
 *
 * @param key fileID (sourceUrl).
 * @returns A promise that resolves to the stored data object or undefined.
 */
export const getFromIndexedDB = async (key: string) => {
  const db = await openDatabase();
  return new Promise<
    | {
        file: any;
        metadata?: any;
      }
    | undefined
  >((resolve, reject) => {
    const transaction = db.transaction('files', 'readonly');
    const store = transaction.objectStore('files');
    const request = store.get(key);

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

export const isJupyterLite = () => {
  return document.querySelectorAll('[data-jupyter-lite-root]')[0] !== undefined;
};

/**
 * Text for a caught value. `catch` bindings are `unknown`, so this is the
 * string that can go into a log message.
 */
export function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === 'string') {
    return error;
  }

  return 'Unknown error';
}

type ConnectionErrorLike = {
  code?: string;
  message?: string;
  response?: { status?: number; statusText?: string };
};

/**
 * Turn a connection failure into something the user can act on. A browser
 * refuses to tell a page why a cross-origin request was rejected, so the
 * opaque "Network Error" an HTTP client reports has to be spelled out
 * rather than repeated verbatim.
 */
export function describeConnectionError(error: unknown, url: string): string {
  const { code, message, response } = (error ?? {}) as ConnectionErrorLike;

  if (response?.status) {
    const status = [response.status, response.statusText]
      .filter(Boolean)
      .join(' ');
    return `${url} answered ${status}: ${message}`;
  }

  if (code === 'ECONNABORTED' || code === 'ETIMEDOUT') {
    return `${url} did not answer in time. The server may be overloaded or unreachable.`;
  }

  if (code === 'ERR_NETWORK' || message === 'Network Error') {
    return (
      `The browser could not reach ${url}. ` +
      `Either the server is down, or it does not allow requests coming from ${globalThis.location?.origin ?? 'this page'} (CORS). ` +
      'The Network tab of your browser developer tools shows the real reason.'
    );
  }

  return message ?? String(error);
}

export const fetchWithProxies = async <T>(
  url: string,
  model: IJupyterGISModel,
  parseResponse: (response: Response) => Promise<T>,
  options?: RequestInit,
): Promise<T | null> => {
  const tryUrl = await maybeProxied(url, model);

  try {
    const response = await fetch(tryUrl, options);
    if (!response.ok) {
      console.warn(`Failed to fetch from ${tryUrl}: ${response.statusText}`);
      return null;
    }
    return await parseResponse(response);
  } catch (error) {
    console.warn(`Error fetching from ${tryUrl}:`, error);
  }

  return null;
};

/**
 * Load a GeoTIFF file from IndexedDB database cache or fetch it .
 *
 * @param sourceInfo object containing the URL of the GeoTIFF file.
 * @returns A promise that resolves to the file as a Blob, or undefined .
 */
export const loadGeoTiff = async (
  sourceInfo: { url?: string | undefined },
  model: IJupyterGISModel,
  file?: Contents.IModel | null,
) => {
  if (!sourceInfo?.url) {
    return null;
  }

  const url = sourceInfo.url;
  const mimeType = getMimeType(url);
  if (!mimeType || !mimeType.startsWith('image/tiff')) {
    throw new Error('Invalid file type. Expected GeoTIFF (image/tiff).');
  }

  const cachedData = await getFromIndexedDB(url);
  if (cachedData) {
    return {
      file: cachedData.file,
      metadata: cachedData.metadata,
      sourceUrl: url,
    };
  }

  let fileBlob: Blob | null = null;

  if (!file) {
    fileBlob = await fetchWithProxies(url, model, async (response) =>
      response.blob(),
    );
    if (!fileBlob) {
      void showErrorMessage('Network error', `Failed to fetch ${url}`);
      throw new Error(`Failed to fetch ${url}`);
    }
  } else {
    fileBlob = await base64ToBlob(file.content, mimeType);
  }

  return {
    file: fileBlob,
    sourceUrl: url,
  };
};

/**
 * A URL geotiff.js (or a COG reader) can open for a GeoTIFF source URL:
 * remote URLs go through the proxy, local files through the `/files/`
 * endpoint when it supports range requests, and otherwise the file is read
 * whole (data URL or contents API) and exposed as an object URL.
 *
 * `isObjectUrl` tells the caller it owns the URL and should revoke it.
 */
export async function resolveGeoTiffUrl(
  url: string,
  model: IJupyterGISModel,
  httpHeaders?: string,
): Promise<{ url: string; isObjectUrl: boolean }> {
  if (url.startsWith('http://') || url.startsWith('https://')) {
    const proxied = await maybeProxied(url, model, httpHeaders);
    return {
      url: new URL(proxied, window.location.href).href,
      isObjectUrl: false,
    };
  }

  if (url.startsWith('data:')) {
    const blob = await (await fetch(url)).blob();
    return { url: URL.createObjectURL(blob), isObjectUrl: true };
  }

  const filesUrl = await getRangeReadableFileUrl(url, model);
  if (filesUrl) {
    return { url: filesUrl, isObjectUrl: false };
  }

  const geotiff = await loadFile({
    filepath: url,
    type: 'GeoTiffSource',
    model,
  });
  if (!geotiff?.file) {
    throw new Error(`Failed to load GeoTIFF: ${url}`);
  }
  return { url: URL.createObjectURL(geotiff.file), isObjectUrl: true };
}

interface IVectorEntry {
  source: Source;
  sld: string | undefined;
}

interface ITileEntry {
  gpr: GeoPackageTileRetriever;
  tileDao: object;
}

type GpkgTable = Record<string, IVectorEntry | ITileEntry>;

const geoPackageCache = new Map<string, Promise<GpkgTable>>();

/**
 * Convert curved geometries to linear geometries for a given GeoPackage vector file, and reproject the data
 *
 * @param fileBlob GeoPackage file as a blob
 * @returns Blob URL created from converted file
 */
async function linearizeReprojectGpkg(
  fileBlob: Blob,
  projection: string,
): Promise<string> {
  const gdal = await getGdal();
  const file = new File([fileBlob], 'input.gpkg', {
    type: 'application/geopackage+sqlite3',
  });
  const ds = await gdal.open(file);
  await gdal.ogr2ogr(
    ds.datasets[0],
    ['-f', 'GPKG', '-nlt', 'CONVERT_TO_LINEAR', '-t_srs', projection],
    'output',
  );
  const bytes = await gdal.getFileBytes('/output/output.gpkg');
  const blob = new Blob([new Uint8Array(bytes)], {
    type: 'application/geopackage+sqlite3',
  });
  const url = URL.createObjectURL(blob);
  return url;
}

function loadGeoPackageVectorFile(
  fileBlob: Blob,
  projection: string,
  cacheFilename: string,
): Promise<GpkgTable> {
  if (geoPackageCache.has(cacheFilename)) {
    return geoPackageCache.get(cacheFilename)!;
  }

  const loader = (async (): Promise<GpkgTable> => {
    try {
      const url = await linearizeReprojectGpkg(fileBlob, projection);
      const [tables, slds] = await loadGpkg(url, projection);
      const tableMap: GpkgTable = {};
      for (const name of Object.keys(tables)) {
        tableMap[name] = {
          source: tables[name],
          sld: slds[name],
        };
      }
      return tableMap;
    } catch (e: any) {
      void showErrorMessage('Failed to load GeoPackage file', e);
      throw e;
    }
  })();
  geoPackageCache.set(cacheFilename, loader);
  return loader;
}

async function loadGeoPackageRasterFile(
  filepath: string,
  cacheFilename: string,
  model?: IJupyterGISModel,
  file_content?: string,
): Promise<GpkgTable> {
  if (geoPackageCache.has(cacheFilename)) {
    return geoPackageCache.get(cacheFilename)!;
  }

  const loader = (async (): Promise<GpkgTable> => {
    try {
      let bytes: Uint8Array;
      if (filepath.startsWith('http://') || filepath.startsWith('https://')) {
        bytes = await loadGkpgFromUrl(filepath, model!);
      } else {
        const arrayBuffer = await stringToArrayBuffer(file_content as string);
        bytes = new Uint8Array(arrayBuffer);
      }

      const geoPackage = await GeoPackageAPI.open(bytes);
      const tileTables = geoPackage.getTileTables();
      const tableMap: GpkgTable = {};

      tileTables.forEach((tableName) => {
        const tileDao = geoPackage.getTileDao(tableName);

        const tileWidth = tileDao.tileMatrices[0].tile_width;
        const tileHeight = tileDao.tileMatrices[0].tile_height;

        tableMap[tableName] = {
          gpr: new GeoPackageTileRetriever(tileDao, tileWidth, tileHeight),
          tileDao,
        };
      });

      return tableMap;
    } catch (error: any) {
      void showErrorMessage(
        `Failed to load GeoPackage file: ${cacheFilename}`,
        error,
      );
      throw error;
    }
  })();

  geoPackageCache.set(cacheFilename, loader);
  return loader;
}

async function loadGkpgFromUrl(
  filepath: string,
  model: IJupyterGISModel,
): Promise<Uint8Array> {
  const response = await fetchWithProxies(filepath, model, async (response) => {
    const arrayBuffer = await response.arrayBuffer();
    return new Uint8Array(arrayBuffer);
  });
  if (!response) {
    throw new Error(`Failed to fetch GeoPackage from URL: ${filepath}`);
  }
  return response;
}

export async function getGeoPackageTableNames(
  filepath: string,
  type: 'GeoPackageVectorSource' | 'GeoPackageRasterSource',
  model: IJupyterGISModel,
) {
  const cacheKey =
    filepath + (type === 'GeoPackageRasterSource' ? 'Raster' : 'Vector');

  try {
    if (!geoPackageCache.has(cacheKey)) {
      await loadFile({ filepath, type, model });
    }

    const tableMap = await geoPackageCache.get(cacheKey);
    if (!tableMap) {
      return [];
    }

    return Object.keys(tableMap);
  } catch {
    return [];
  }
}

/**
 * Generalized file reader for different source types.
 *
 * @param fileInfo - Object containing the file path and source type.
 * @returns A promise that resolves to the file content.
 */
export const loadFile = async (fileInfo: {
  filepath: string;
  type: IJGISSource['type'];
  model: IJupyterGISModel;
}) => {
  const { filepath, type, model } = fileInfo;

  if (!filepath) {
    return;
  }

  if (filepath.startsWith('http://') || filepath.startsWith('https://')) {
    switch (type) {
      case 'ImageSource': {
        try {
          const imageUrl = await maybeProxied(filepath, model);
          const response = await fetch(imageUrl);
          if (!response.ok) {
            throw new Error(`Failed to fetch image from URL: ${filepath}`);
          }

          const contentType = response.headers.get('Content-Type');
          if (!contentType || !contentType.startsWith('image/')) {
            throw new Error(`Invalid image URL. Content-Type: ${contentType}`);
          }

          // load the image to verify it's not corrupted
          await validateImage(await response.blob());
          return imageUrl;
        } catch (error) {
          console.error('Error validating remote image:', error);
          throw error;
        }
      }

      case 'ShapefileSource': {
        const cached = await getFromIndexedDB(filepath);
        if (cached) {
          return cached.file;
        }

        const geojson = await fetchWithProxies(
          filepath,
          model,
          async (response) => {
            const arrayBuffer = await response.arrayBuffer();
            return shp(arrayBuffer);
          },
        );

        if (geojson) {
          await saveToIndexedDB(filepath, geojson);
          return geojson;
        }

        void showErrorMessage('Network error', `Failed to fetch ${filepath}`);
        throw new Error(`Failed to fetch ${filepath}`);
      }

      case 'GeoJSONSource':
      case 'PolygonSource': {
        const cached = await getFromIndexedDB(filepath);
        if (cached) {
          return cached.file;
        }

        const geojson = await fetchWithProxies(
          filepath,
          model,
          async (response) => response.json(),
        );

        if (geojson) {
          await saveToIndexedDB(filepath, geojson);
          return geojson;
        }

        void showErrorMessage('Network error', `Failed to fetch ${filepath}`);
        throw new Error(`Failed to fetch ${filepath}`);
      }

      case 'GeoPackageVectorSource': {
        const projection = model.sharedModel.options.projection;
        if (!projection) {
          throw new Error(`Projection is not specified for ${filepath}`);
        }

        const fileBlob = await fetchWithProxies(
          filepath,
          model,
          async (response) => response.blob(),
        );

        if (!fileBlob) {
          void showErrorMessage('Network error', `Failed to fetch ${filepath}`);
          throw new Error(`Failed to fetch ${filepath}`);
        }

        return loadGeoPackageVectorFile(
          fileBlob,
          projection,
          filepath + 'Vector',
        );
      }

      case 'GeoPackageRasterSource': {
        return loadGeoPackageRasterFile(filepath, filepath + 'Raster', model);
      }

      case 'GeoParquetSource': {
        const cached = await getFromIndexedDB(filepath);
        if (cached) {
          return cached.file;
        }

        const bytes = await readBinarySource(filepath, model);
        const geojson = await loadGeoParquetFeatureCollection(bytes);
        await saveToIndexedDB(filepath, geojson);

        return geojson;
      }

      default: {
        throw new Error(`Unsupported URL handling for source type: ${type}`);
      }
    }
  }

  if (!model.contentsManager || !model.filePath) {
    throw new Error('ContentsManager or filePath is not initialized.');
  }

  const absolutePath = PathExt.resolve(
    PathExt.dirname(model.filePath),
    filepath,
  );

  try {
    const file = await model.contentsManager.get(absolutePath, {
      content: true,
    });

    if (!file.content) {
      throw new Error(`File at ${absolutePath} is empty or inaccessible.`);
    }

    switch (type) {
      case 'GeoJSONSource':
      case 'PolygonSource': {
        switch (file.format) {
          case 'base64': {
            return JSON.parse(atob(file.content));
          }
          case 'text': {
            return JSON.parse(file.content);
          }
          case 'json': {
            return file.content;
          }
        }
        break;
      }

      case 'ShapefileSource': {
        const buffer = await fileToArrayBuffer(file);
        if (!absolutePath.toLowerCase().endsWith('.shp')) {
          return await shp(buffer);
        }

        const { contentsManager } = model;
        const base = absolutePath.slice(0, -4);
        const [dbf, prj, cpg] = await Promise.all(
          ['.dbf', '.prj', '.cpg'].map(async (ext) => {
            const sibling = await contentsManager
              .get(base + ext, { content: true })
              .catch(() => undefined);
            return sibling ? fileToArrayBuffer(sibling) : undefined;
          }),
        );
        return await shp({ shp: buffer, dbf, prj, cpg });
      }

      case 'ImageSource': {
        if (file.format === 'base64') {
          const mimeType = getMimeType(filepath);
          if (!mimeType.startsWith('image/')) {
            throw new Error(`Invalid image file. MIME type: ${mimeType}`);
          }

          // Attempt to decode the base64 data
          try {
            await validateImage(await base64ToBlob(file.content, mimeType));
            return `data:${mimeType};base64,${file.content}`;
          } catch (error) {
            console.error('Error image content failed to decode.:', error);
            throw error;
          }
        } else {
          throw new Error('Invalid file format for image content.');
        }
      }

      case 'GeoTiffSource': {
        if (typeof file.content === 'string') {
          const tiff = loadGeoTiff({ url: filepath }, model, file);
          return tiff;
        } else {
          throw new Error('Invalid file format for tiff content.');
        }
      }

      case 'GeoZarrSource': {
        return null;
      }

      case 'GeoPackageVectorSource': {
        const projection = model.sharedModel.options.projection;
        if (!projection) {
          throw new Error(`Projection is not specified for ${filepath}`);
        }
        const blob = await base64ToBlob(file.content, getMimeType(filepath));
        return loadGeoPackageVectorFile(blob, projection, filepath + 'Vector');
      }

      case 'GeoPackageRasterSource': {
        return loadGeoPackageRasterFile(
          filepath,
          filepath + 'Raster',
          undefined,
          file.content,
        );
      }

      case 'GeoParquetSource': {
        return loadGeoParquetFeatureCollection(await fileToArrayBuffer(file));
      }

      default: {
        throw new Error(`Unsupported source type: ${type}`);
      }
    }
  } catch (error) {
    console.error(`Error reading file '${filepath}':`, error);
    throw error;
  }
};

/**
 * Validates whether a given Blob represents a valid image.
 *
 * @param blob - The Blob to validate.
 * @returns A promise that resolves if the Blob is a valid image, or rejects with an error otherwise.
 */
const validateImage = async (blob: Blob): Promise<void> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(); // Valid image
    img.onerror = () => reject(new Error('Invalid image content.'));
    img.src = URL.createObjectURL(blob);
  });
};

/**
 * Converts a base64-encoded string to a Blob.
 *
 * @param base64 - The base64-encoded string representing the file data.
 * @param mimeType - The MIME type of the data.
 * @returns A promise that resolves to a Blob representing the decoded data.
 */
export const base64ToBlob = async (
  base64: string,
  mimeType: string,
): Promise<Blob> => {
  const response = await fetch(`data:${mimeType};base64,${base64}`);
  return await response.blob();
};

/**
 * A mapping of file extensions to their corresponding MIME types.
 */
export const MIME_TYPES: { [ext: string]: string } = {
  // from https://github.com/python/cpython/blob/3.9/Lib/mimetypes.py
  '.a': 'application/octet-stream',
  '.ai': 'application/postscript',
  '.aif': 'audio/x-aiff',
  '.aifc': 'audio/x-aiff',
  '.aiff': 'audio/x-aiff',
  '.au': 'audio/basic',
  '.avi': 'video/x-msvideo',
  '.bat': 'text/plain',
  '.bcpio': 'application/x-bcpio',
  '.bin': 'application/octet-stream',
  '.bmp': 'image/bmp',
  '.c': 'text/plain',
  '.cdf': 'application/x-netcdf',
  '.cpio': 'application/x-cpio',
  '.csh': 'application/x-csh',
  '.css': 'text/css',
  '.csv': 'text/csv',
  '.dll': 'application/octet-stream',
  '.doc': 'application/msword',
  '.dot': 'application/msword',
  '.dvi': 'application/x-dvi',
  '.eml': 'message/rfc822',
  '.eps': 'application/postscript',
  '.etx': 'text/x-setext',
  '.exe': 'application/octet-stream',
  '.gif': 'image/gif',
  '.gpkg': 'application/geopackage+vnd.sqlite3',
  '.gtar': 'application/x-gtar',
  '.h': 'text/plain',
  '.hdf': 'application/x-hdf',
  '.htm': 'text/html',
  '.html': 'text/html',
  '.ico': 'image/vnd.microsoft.icon',
  '.ief': 'image/ief',
  '.jpe': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpg',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.ksh': 'text/plain',
  '.latex': 'application/x-latex',
  '.m1v': 'video/mpeg',
  '.m3u': 'application/vnd.apple.mpegurl',
  '.m3u8': 'application/vnd.apple.mpegurl',
  '.man': 'application/x-troff-man',
  '.me': 'application/x-troff-me',
  '.mht': 'message/rfc822',
  '.mhtml': 'message/rfc822',
  '.mid': 'audio/midi',
  '.midi': 'audio/midi',
  '.mif': 'application/x-mif',
  '.mjs': 'application/javascript',
  '.mov': 'video/quicktime',
  '.movie': 'video/x-sgi-movie',
  '.mp2': 'audio/mpeg',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.mpa': 'video/mpeg',
  '.mpe': 'video/mpeg',
  '.mpeg': 'video/mpeg',
  '.mpg': 'video/mpeg',
  '.ms': 'application/x-troff-ms',
  '.nc': 'application/x-netcdf',
  '.nws': 'message/rfc822',
  '.o': 'application/octet-stream',
  '.obj': 'application/octet-stream',
  '.oda': 'application/oda',
  '.p12': 'application/x-pkcs12',
  '.p7c': 'application/pkcs7-mime',
  '.pbm': 'image/x-portable-bitmap',
  '.pct': 'image/pict',
  '.pdf': 'application/pdf',
  '.pfx': 'application/x-pkcs12',
  '.pgm': 'image/x-portable-graymap',
  '.pic': 'image/pict',
  '.pict': 'image/pict',
  '.pl': 'text/plain',
  '.png': 'image/png',
  '.pnm': 'image/x-portable-anymap',
  '.pot': 'application/vnd.ms-powerpoint',
  '.ppa': 'application/vnd.ms-powerpoint',
  '.ppm': 'image/x-portable-pixmap',
  '.pps': 'application/vnd.ms-powerpoint',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.ps': 'application/postscript',
  '.pwz': 'application/vnd.ms-powerpoint',
  '.py': 'text/x-python',
  '.pyc': 'application/x-python-code',
  '.pyo': 'application/x-python-code',
  '.qt': 'video/quicktime',
  '.ra': 'audio/x-pn-realaudio',
  '.ram': 'application/x-pn-realaudio',
  '.ras': 'image/x-cmu-raster',
  '.rdf': 'application/xml',
  '.rgb': 'image/x-rgb',
  '.roff': 'application/x-troff',
  '.rtf': 'application/rtf',
  '.rtx': 'text/richtext',
  '.sgm': 'text/x-sgml',
  '.sgml': 'text/x-sgml',
  '.sh': 'application/x-sh',
  '.shar': 'application/x-shar',
  '.snd': 'audio/basic',
  '.so': 'application/octet-stream',
  '.src': 'application/x-wais-source',
  '.sv4cpio': 'application/x-sv4cpio',
  '.sv4crc': 'application/x-sv4crc',
  '.svg': 'image/svg+xml',
  '.swf': 'application/x-shockwave-flash',
  '.t': 'application/x-troff',
  '.tar': 'application/x-tar',
  '.tcl': 'application/x-tcl',
  '.tex': 'application/x-tex',
  '.texi': 'application/x-texinfo',
  '.texinfo': 'application/x-texinfo',
  '.tif': 'image/tiff',
  '.tiff': 'image/tiff',
  '.tr': 'application/x-troff',
  '.tsv': 'text/tab-separated-values',
  '.txt': 'text/plain',
  '.ustar': 'application/x-ustar',
  '.vcf': 'text/x-vcard',
  '.wasm': 'application/wasm',
  '.wav': 'audio/x-wav',
  '.webm': 'video/webm',
  '.webmanifest': 'application/manifest+json',
  '.wiz': 'application/msword',
  '.wsdl': 'application/xml',
  '.xbm': 'image/x-xbitmap',
  '.xlb': 'application/vnd.ms-excel',
  '.xls': 'application/vnd.ms-excel',
  '.xml': 'text/xml',
  '.xpdl': 'application/xml',
  '.xpm': 'image/x-xpixmap',
  '.xsl': 'application/xml',
  '.xul': 'text/xul',
  '.xwd': 'image/x-xwindowdump',
  '.zip': 'application/zip',
  '.ipynb': 'application/json',
};

/**
 * Determine the MIME type based on the file extension.
 *
 * @param filename - The name of the file.
 * @returns A string representing the MIME type.
 */
export const getMimeType = (filename: string): string => {
  const extension = `.${filename.split('.').pop()?.toLowerCase() || ''}`;

  if (MIME_TYPES[extension]) {
    return MIME_TYPES[extension];
  }

  console.warn(
    `Unknown file extension: ${extension}, defaulting to 'application/octet-stream'.`,
  );
  return 'application/octet-stream';
};

/**
 * Helper to convert a string (base64) to ArrayBuffer.
 *
 * @param content - File content as a base64 string.
 * @returns An ArrayBuffer.
 */
const base64ToArrayBuffer = async (content: string): Promise<ArrayBuffer> => {
  const base64Response = await fetch(
    `data:application/octet-stream;base64,${content}`,
  );
  return await base64Response.arrayBuffer();
};

/**
 * Helper to convert a raw string to ArrayBuffer.
 *
 * @param content - Raw string content.
 * @returns An ArrayBuffer.
 */
const stringToArrayBuffer = async (content: string): Promise<ArrayBuffer> => {
  return new TextEncoder().encode(content).buffer;
};

export async function readBinarySource(
  filepath: string,
  model: IJupyterGISModel,
): Promise<ArrayBuffer> {
  if (filepath.startsWith('http://') || filepath.startsWith('https://')) {
    const buffer = await fetchWithProxies(filepath, model, async (response) =>
      response.arrayBuffer(),
    );
    if (!buffer) {
      throw new Error(`Failed to fetch ${filepath}`);
    }

    return buffer;
  }

  if (!model.contentsManager || !model.filePath) {
    throw new Error('ContentsManager or filePath is not initialized.');
  }

  const absolutePath = PathExt.resolve(
    PathExt.dirname(model.filePath),
    filepath,
  );
  const file = await model.contentsManager.get(absolutePath, {
    content: true,
  });
  if (!file.content) {
    throw new Error(`File at ${absolutePath} is empty or inaccessible.`);
  }

  return fileToArrayBuffer(file);
}

const fileToArrayBuffer = async (
  file: Contents.IModel,
): Promise<ArrayBuffer> => {
  switch (file.format) {
    case 'base64':
      return base64ToArrayBuffer(file.content);
    case 'text':
      return stringToArrayBuffer(file.content);
    default:
      throw new Error(`Invalid file format: ${file.format}.`);
  }
};

export const getFeatureAttributes = <T>(
  featureProperties: Record<string, Set<any>>,
  predicate: (key: string, value: any) => boolean = () => true,
): Record<string, Set<T>> => {
  const filteredRecord: Record<string, Set<T>> = {};

  for (const [key, set] of Object.entries(featureProperties)) {
    const firstValue = set.values().next().value;
    const isValid = predicate(key, firstValue);

    if (isValid) {
      filteredRecord[key] = set;
    }
  }

  return filteredRecord;
};

/**
 * Get attributes of the feature which are numeric.
 *
 * @param featureProperties - Attributes of a feature.
 * @returns - Attributes which are numeric.
 */
export const getNumericFeatureAttributes = (
  featureProperties: Record<string, Set<any>>,
): Record<string, Set<number>> => {
  return getFeatureAttributes<number>(featureProperties, (_: string, value) => {
    return !(typeof value === 'string' && isNaN(Number(value)));
  });
};

/**
 * Get attributes of the feature which look like hex color codes.
 *
 * @param featureProperties - Attributes of a feature.
 * @returns - Attributes which look like hex color codes.
 */
export const getColorCodeFeatureAttributes = (
  featureProperties: Record<string, Set<any>>,
): Record<string, Set<string>> => {
  return getFeatureAttributes<string>(featureProperties, (_, value) => {
    return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
  });
};

/**
 * Resolve a path for `fileName` inside `directory`, appending `1`, `2`, ... to
 * the stem until nothing is there, so writing never overwrites an existing file.
 */
export async function getUniqueFilePath(
  contents: Contents.IManager,
  directory: string,
  fileName: string,
): Promise<string> {
  const extension = PathExt.extname(fileName);
  const stem = PathExt.basename(fileName, extension);

  const pathExists = async (path: string) => {
    try {
      await contents.get(path, { content: false });
      return true;
    } catch {
      return false;
    }
  };

  let suffix = 0;
  let path = PathExt.join(directory, fileName);
  while (await pathExists(path)) {
    suffix += 1;
    path = PathExt.join(directory, `${stem}${suffix}${extension}`);
  }

  return path;
}

export async function getGeoJSONDataFromLayerSource(
  source: IJGISSource,
  model: IJupyterGISModel,
): Promise<string | null> {
  const vectorSourceTypes: SourceType[] = ['GeoJSONSource', 'ShapefileSource'];

  if (!vectorSourceTypes.includes(source.type)) {
    console.error(
      `Invalid source type '${source.type}'. Expected one of: ${vectorSourceTypes.join(', ')}`,
    );
    return null;
  }

  if (!source.parameters) {
    console.error('Source parameters are missing.');
    return null;
  }

  if (source.parameters.path) {
    const fileContent = await loadFile({
      filepath: source.parameters.path,
      type: source.type,
      model,
    });
    return typeof fileContent === 'object'
      ? JSON.stringify(fileContent)
      : fileContent;
  } else if (source.parameters.data) {
    return JSON.stringify(source.parameters.data);
  }
  console.error("Source is missing both 'path' and 'data' parameters.");
  return null;
}

/**
 * `Object.entries`, but strongly-typed.
 *
 * `Object.entries` return value is always typed as `[string, any]` for type
 * safety reasons, which means we need to use type assertions to have typed
 * code when using it.
 */
export const objectEntries = Object.entries as <
  T extends Record<PropertyKey, unknown>,
>(
  obj: T,
) => Array<{ [K in keyof T]: [K, T[K]] }[keyof T]>;

export interface IFileFormat {
  id: string;
  title?: string;
  gis_data_types?: string[];
  parameters?: Record<string, any>;
  [key: string]: any;
}

export interface IBackendCatalog {
  collections: any[];
  processes: any[];
  outputFormats: IFileFormat[];
  /**
   * User-defined processes (UDPs) stored on the backend. These are process
   * graphs the backend has registered under `/process_graphs`, referenceable
   * by id from other graphs — the basis for "graphs that extend other
   * graphs". Empty when the backend exposes none (or doesn't support them).
   */
  userProcesses: any[];
}

const _openEOCatalogCache = new Map<string, Promise<IBackendCatalog>>();

function normalizeOpenEOUrl(url: string): string {
  return url.replace(/\/+$/, '').toLowerCase();
}

/**
 * Drop a backend's cached catalog so the next fetch sees server-side changes
 * (e.g. a user-defined process the user just stored).
 */
export function invalidateBackendCatalog(url: string | undefined): void {
  _openEOCatalogCache.delete(normalizeOpenEOUrl(url ?? ''));
}

/**
 * Fetch (and cache) an OpenEO backend's process + collection catalog. Used
 * to give the ModelBuilder port labels and type-aware validation.
 *
 * Connection (and sign-in) is delegated to the shared `connect` helper in
 * OpenEOTileLayer.
 */
export async function fetchBackendCatalog(
  connectionInfo: IOpenEOConnectionInfo,
): Promise<IBackendCatalog> {
  const key = normalizeOpenEOUrl(connectionInfo.url ?? '');
  const existing = _openEOCatalogCache.get(key);
  if (existing) {
    return existing;
  }
  const promise = (async (): Promise<IBackendCatalog> => {
    const connection = await openEOConnect(connectionInfo);
    const [cols, procs, formats, udps] = await Promise.all([
      connection.listCollections(),
      connection.listProcesses(),
      // Older clients / backends may not expose listFileTypes — degrade
      // gracefully rather than failing the whole catalog fetch.
      (async () => {
        try {
          if (typeof (connection as any).listFileTypes === 'function') {
            return await (connection as any).listFileTypes();
          }
        } catch {
          /* ignore */
        }
        return null;
      })(),
      // User-defined processes. Not every backend exposes them; a backend
      // without the /process_graphs endpoint (or an unauthenticated session)
      // should degrade to "no UDPs" rather than failing the whole catalog.
      (async () => {
        try {
          if (typeof (connection as any).listUserProcesses === 'function') {
            return await (connection as any).listUserProcesses();
          }
        } catch {
          /* ignore */
        }
        return null;
      })(),
    ]);
    // openeo-js-client wraps the /file_formats response in a FileTypes
    // class — the raw map lives at getOutputTypes() / .data.output, not
    // at .output directly.
    const outputRaw: Record<string, any> =
      (typeof formats?.getOutputTypes === 'function'
        ? formats.getOutputTypes()
        : formats?.data?.output) ?? {};
    const outputFormats: IFileFormat[] = Object.keys(outputRaw).map((id) => ({
      id,
      ...outputRaw[id],
    }));
    // listUserProcesses() returns a ResponseArray of UserProcess entities;
    // flatten each to plain metadata (id/parameters/…) via toJSON so the
    // rest of the app treats them like any other process spec.
    const userProcesses: any[] = Array.isArray(udps)
      ? udps.map((p: any) => (typeof p?.toJSON === 'function' ? p.toJSON() : p))
      : [];
    return {
      collections: (cols as any)?.collections ?? [],
      processes: (procs as any)?.processes ?? [],
      outputFormats,
      userProcesses,
    };
  })();
  _openEOCatalogCache.set(key, promise);
  try {
    return await promise;
  } catch (err) {
    _openEOCatalogCache.delete(key);
    throw err;
  }
}
