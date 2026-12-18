import { MapLibreOverlay } from '@deck.gl/maplibre';
import type {
  IJGISLayer,
  IJGISSource,
  IImageSource,
  IJupyterGISModel,
  IModelLayer,
  IPolygonSource,
  IShapefileSource,
  IGeoJSONSource,
  IGeoParquetSource,
} from '@jupytergis/schema';
import { PathExt } from '@jupyterlab/coreutils';
import type { Map as MlMap } from 'maplibre-gl';

import {
  errorMessage,
  fetchWithProxies,
  getFromIndexedDB,
  loadFile,
  readBinarySource,
  saveToIndexedDB,
} from '@/src/tools';

import {
  buildDeckOverlayLayers,
  DECK_OVERLAY_LAYER_TYPES,
  DECK_VECTOR_FILE_SOURCES,
  JSON_RECORD_SOURCES,
  makeCachedGetter,
  type DeckImageData,
  type LogFn,
  type RecordGetter,
} from './createDeckLayers';
import {
  classifyGeoParquetBytes,
  loadNativeParquet,
  readWkbParquetFeatureCollection,
} from './geoParquet';
import type { INativeParquetSource } from './types';

/**
 * Hosts a MapLibreOverlay and builds Polygon/GeoJson/Image deck layers for
 * the MapLibre adapter. VectorLayer+Shapefile/GeoParquet is also deck-backed.
 */
export class DeckOverlayHost {
  constructor(
    model: IJupyterGISModel,
    log: LogFn,
    onLayerError: (id: string, message: string) => void,
  ) {
    this._model = model;
    this._log = log;
    this._onLayerError = onLayerError;
    this._getter = makeCachedGetter(this._getters, log, 'MapLibreDeck');
  }

  attach(map: MlMap): void {
    this._overlay = new MapLibreOverlay({
      interleaved: false,
      layers: [],
    });
    map.addControl(this._overlay);
  }

  detach(map?: MlMap): void {
    if (this._overlay) {
      if (map) {
        try {
          map.removeControl(this._overlay);
        } catch {
          this._overlay.finalize();
        }
      } else {
        this._overlay.finalize();
      }
    }
    this._overlay = undefined;
    this._layerIds = [];
    this._layers.clear();

    for (const url of this._modelUrls.values()) {
      if (url) {
        URL.revokeObjectURL(url);
      }
    }
    this._modelUrls.clear();
  }

  isDeckLayerType(type: string): boolean {
    return DECK_OVERLAY_LAYER_TYPES.has(type);
  }

  /** Deck-native types, or VectorLayer backed by Shapefile/GeoParquet. */
  isDeckBacked(layer: IJGISLayer): boolean {
    if (this.isDeckLayerType(layer.type)) {
      return true;
    }

    if (layer.type !== 'VectorLayer') {
      return false;
    }

    const sourceId = (layer.parameters as { source?: string } | undefined)
      ?.source;
    const source = sourceId ? this._model.getSource(sourceId) : undefined;

    return source !== undefined && DECK_VECTOR_FILE_SOURCES.has(source.type);
  }

  async ensureSource(id: string, source: IJGISSource): Promise<boolean> {
    if (JSON_RECORD_SOURCES.has(source.type)) {
      if (this._jsonRecords.has(id)) {
        return true;
      }

      const label = 'polygon';
      const data = await this._loadJsonPayload(
        id,
        source,
        source.parameters as IPolygonSource | undefined,
        label,
      );
      if (!data) {
        return false;
      }

      this._jsonRecords.set(
        id,
        this._asJsonRecordArray(data, source.name ?? id, label),
      );

      return true;
    }

    if (source.type === 'GeoJSONSource') {
      if (this._geoJsonData.has(id)) {
        return true;
      }

      const data = await this._loadJsonPayload(
        id,
        source,
        source.parameters as IGeoJSONSource | undefined,
        'geojson',
      );
      if (!data) {
        return false;
      }

      this._geoJsonData.set(id, data);

      return true;
    }

    if (source.type === 'ImageSource') {
      if (this._imageData.has(id)) {
        return true;
      }

      const parameters = source.parameters as IImageSource | undefined;
      if (!parameters?.path || !parameters.coordinates?.length) {
        this._log(
          'error',
          `MapLibreDeck: image source "${source.name ?? id}" needs path and coordinates.`,
        );

        return false;
      }

      try {
        const url = await loadFile({
          filepath: parameters.path,
          type: 'ImageSource',
          model: this._model,
        });
        const left = Math.min(...parameters.coordinates.map((c) => c[0]));
        const bottom = Math.min(...parameters.coordinates.map((c) => c[1]));
        const right = Math.max(...parameters.coordinates.map((c) => c[0]));
        const top = Math.max(...parameters.coordinates.map((c) => c[1]));

        this._imageData.set(id, {
          url,
          bounds: [left, bottom, right, top],
        });

        return true;
      } catch (error) {
        this._log(
          'error',
          `MapLibreDeck: image source "${source.name ?? id}" could not be loaded: ${errorMessage(error)}`,
        );

        return false;
      }
    }

    if (source.type === 'GeoParquetSource') {
      return this._ensureParquet(id, source);
    }

    if (source.type === 'ShapefileSource') {
      if (this._geoJsonData.has(id)) {
        return true;
      }

      const parameters = source.parameters as IShapefileSource | undefined;
      if (!parameters?.path) {
        this._log(
          'error',
          `MapLibreDeck: shapefile source "${source.name ?? id}" needs a path.`,
        );

        return false;
      }

      try {
        const geojson = await loadFile({
          filepath: parameters.path,
          type: 'ShapefileSource',
          model: this._model,
        });
        const data = Array.isArray(geojson) ? geojson[0] : geojson;
        this._geoJsonData.set(id, data);

        return true;
      } catch (error) {
        this._log(
          'error',
          `MapLibreDeck: shapefile source "${source.name ?? id}" could not be loaded: ${errorMessage(error)}`,
        );

        return false;
      }
    }

    return false;
  }

  /** Prefer already-loaded GeoJSON (e.g. MapLibre native source cache). */
  setGeoJsonData(id: string, data: unknown): void {
    this._geoJsonData.set(id, data);
  }

  getGeoJsonData(id: string): unknown {
    return this._geoJsonData.get(id);
  }

  /** Loaded JSON-record payloads for PolygonSource (and similar). */
  getJsonRecords(id: string): unknown[] | undefined {
    return this._jsonRecords.get(id);
  }

  getNativeParquet(id: string): INativeParquetSource | undefined {
    return this._arrowTables.get(id);
  }

  /** The layer as last given, e.g. with the temporal controller's filter. */
  updateLayer(id: string, layer: IJGISLayer): void {
    this._layers.set(id, layer);
  }

  removeLayer(id: string): void {
    this._layers.delete(id);
  }

  removeSource(id: string): void {
    this._jsonRecords.delete(id);
    this._geoJsonData.delete(id);
    this._arrowTables.delete(id);
    this._imageData.delete(id);
  }

  syncLayers(layerIds: string[]): void {
    if (!this._overlay) {
      return;
    }

    const getLayer = (id: string) =>
      this._layers.get(id) ?? this._model.getLayer(id);

    this._layerIds = layerIds.filter((id) => {
      const layer = getLayer(id);

      return layer !== undefined && this.isDeckBacked(layer);
    });

    const ctx = {
      jsonRecords: this._jsonRecords,
      geoJsonData: this._geoJsonData,
      arrowTables: this._arrowTables,
      imageData: this._imageData,
      modelUrl: (path: string) => this._modelUrl(path),
      getSource: (id: string) => this._model.getSource(id),
      getter: this._getter,
      log: this._log,
    };

    const layers = buildDeckOverlayLayers(this._layerIds, getLayer, ctx);

    this._overlay.setProps({ layers: layers as any });
  }

  private _modelUrl(path: string): string | undefined {
    if (this._modelUrls.has(path)) {
      return this._modelUrls.get(path) ?? undefined;
    }

    this._modelUrls.set(path, null);
    readBinarySource(path, this._model)
      .then((buffer) => {
        this._modelUrls.set(
          path,
          URL.createObjectURL(
            new Blob([buffer], { type: 'model/gltf-binary' }),
          ),
        );
        this.syncLayers(this._layerIds);
      })
      .catch((error) => {
        const message = `Model "${path}" could not be loaded: ${errorMessage(error)}`;
        for (const id of this._layerIds) {
          const parameters = this._model.getLayer(id)?.parameters as
            | IModelLayer
            | undefined;
          if (parameters?.model === path) {
            this._onLayerError(id, message);
          }
        }
      });

    return undefined;
  }

  private async _loadJsonPayload(
    id: string,
    source: IJGISSource,
    parameters: { path?: string | null; data?: unknown } | undefined,
    label: string,
  ): Promise<unknown> {
    if (parameters?.data !== undefined && parameters?.data !== null) {
      if (!Array.isArray(parameters.data) || parameters.data.length > 0) {
        return parameters.data;
      }
    }

    if (!parameters?.path) {
      this._log(
        'error',
        `MapLibreDeck: ${label} source "${source.name ?? id}" has no data or path.`,
      );

      return undefined;
    }

    const path = parameters.path;
    let data: unknown;
    try {
      if (path.startsWith('http://') || path.startsWith('https://')) {
        data = await fetchWithProxies(path, this._model, async (response) =>
          response.json(),
        );
      } else {
        data = await this._readLocalJson(path);
      }

      if (typeof data === 'string') {
        data = JSON.parse(data) as unknown;
      }
    } catch (error) {
      this._log(
        'error',
        `MapLibreDeck: ${label} source "${source.name ?? id}" could not be loaded: ${errorMessage(error)}`,
      );

      return undefined;
    }

    if (!data) {
      this._log(
        'error',
        `MapLibreDeck: ${label} source "${source.name ?? id}" could not be loaded.`,
      );

      return undefined;
    }

    return data;
  }

  private async _readLocalJson(path: string): Promise<unknown> {
    if (!this._model.contentsManager || !this._model.filePath) {
      throw new Error('ContentsManager or filePath is not initialized.');
    }

    const absolutePath = PathExt.resolve(
      PathExt.dirname(this._model.filePath),
      path,
    );
    const file = await this._model.contentsManager.get(absolutePath, {
      content: true,
    });
    if (!file.content) {
      throw new Error(`File at ${absolutePath} is empty or inaccessible.`);
    }

    switch (file.format) {
      case 'json':
        return file.content;
      case 'text':
        return JSON.parse(file.content) as unknown;
      case 'base64':
        return JSON.parse(atob(file.content)) as unknown;
      default:
        throw new Error(`Invalid deck source file format: ${file.format}.`);
    }
  }

  private async _ensureParquet(
    id: string,
    source: IJGISSource,
  ): Promise<boolean> {
    if (this._arrowTables.has(id) || this._geoJsonData.has(id)) {
      return true;
    }

    const parameters = source.parameters as IGeoParquetSource | undefined;
    const filepath = parameters?.path;
    if (!filepath) {
      this._log(
        'error',
        `MapLibreDeck: GeoParquet source "${source.name ?? id}" needs a path.`,
      );

      return false;
    }

    try {
      if (isHttp(filepath)) {
        const cached = await getFromIndexedDB(filepath);
        if (cached?.file) {
          this._geoJsonData.set(id, cached.file);

          return true;
        }
      }

      const bytes = await readBinarySource(filepath, this._model);
      const kind = await classifyGeoParquetBytes(bytes);
      /**
       * There's currently no tools available to convert WKB to native GeoArrow
       * in the browser, so we fall to GeoJSON if the geom encoding is WKB.
       * Keep an eye on https://github.com/geoarrow/geoarrow-js/issues/54
       */
      if (kind.kind === 'wkb') {
        const geojson = await readWkbParquetFeatureCollection(bytes);
        if (isHttp(filepath)) {
          await saveToIndexedDB(filepath, geojson);
        }

        this._geoJsonData.set(id, geojson);

        return true;
      }

      this._arrowTables.set(id, await loadNativeParquet(bytes, kind));

      return true;
    } catch (error) {
      this._log(
        'error',
        `MapLibreDeck: GeoParquet source "${source.name ?? id}" could not be loaded: ${errorMessage(error)}`,
      );

      return false;
    }
  }

  private _asJsonRecordArray(
    data: unknown,
    sourceName: string,
    label: string,
  ): unknown[] {
    if (!Array.isArray(data)) {
      this._log(
        'warning',
        `MapLibreDeck: ${label} source "${sourceName}" is not a JSON array.`,
      );

      return [];
    }

    return data;
  }

  private readonly _model: IJupyterGISModel;
  private readonly _log: LogFn;
  private readonly _onLayerError: (id: string, message: string) => void;
  private _overlay?: MapLibreOverlay;
  private _layerIds: string[] = [];
  private _layers = new Map<string, IJGISLayer>();
  private _jsonRecords = new Map<string, unknown[]>();
  private _geoJsonData = new Map<string, unknown>();
  private _arrowTables = new Map<string, INativeParquetSource>();
  private _imageData = new Map<string, DeckImageData>();
  private _modelUrls = new Map<string, string | null>();
  private _getters = new Map<string, RecordGetter>();
  private _getter: (expression: string) => RecordGetter;
}

function isHttp(filepath: string): boolean {
  return filepath.startsWith('http://') || filepath.startsWith('https://');
}
