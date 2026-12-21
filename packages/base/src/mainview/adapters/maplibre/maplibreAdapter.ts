import {
  ZarrLayer,
  type ColormapArray,
  type ZarrLayerOptions,
} from '@carbonplan/zarr-layer';
import {
  cogProtocol,
  getCogMetadata,
  locationValues,
  setColorFunction,
} from '@geomatico/maplibre-cog-protocol';
import type {
  IDict,
  IGrammarSymbologyState,
  IHillshadeLayer,
  IIdentifiedFeature,
  IIdentifiedFeatureEntry,
  IFeatureStoreSource,
  IGeoPackageRasterSource,
  IGeoPackageVectorSource,
  IImageSource,
  IJGISFilter,
  IJGISLayer,
  IJGISOptions,
  IJGISSource,
  IJGISUIState,
  IJupyterGISModel,
  IGeoTiffSource,
  IGeoTiffLayer,
  IGeoZarrLayer,
  IGeoZarrSource,
  IMarkerSource,
  IOpenEOTileLayer,
  IOpenEOTileSource,
  IPolygonSource,
  IRasterLayer,
  IRasterSource,
  IRasterDemSource,
  IStorySegmentLayer,
  ITerrainLayer,
  IVectorLayer,
  IVectorTileLayer,
  IVectorTileSource,
  IViewState,
  IWmsTileSource,
  JgisCoordinates,
} from '@jupytergis/schema';
import { buildFeatureStoreTileUrlTemplate } from '@jupytergis/schema';
import { PageConfig } from '@jupyterlab/coreutils';
import { ILoggerRegistry } from '@jupyterlab/logconsole';
import { ServerConnection } from '@jupyterlab/services';
import { UUID } from '@lumino/coreutils';
import type {
  Feature as GeoJSONFeature,
  FeatureCollection,
  Geometry,
} from 'geojson';
import {
  addProtocol,
  CustomLayerInterface,
  FullscreenControl,
  GeoJSONSource,
  IControl,
  LngLatBoundsLike,
  Map as MlMap,
  MapSourceDataEvent,
  Marker,
  NavigationControl,
  RasterDEMSourceSpecification,
  RasterTileSource,
  ScaleControl,
  setWorkerUrl,
  getVersion,
  MapGeoJSONFeature,
} from 'maplibre-gl';
import { FeatureLike } from 'ol/Feature';
import { circular } from 'ol/geom/Polygon';
import { transformExtent } from 'ol/proj';
import proj4 from 'proj4';

import { IDrawToolAdapter } from '@/src/features/draw-tool';
import { MapLibreDrawToolController } from '@/src/features/draw-tool/map-libre/mapLibreDrawToolController';
import { openEOTileServiceUrl } from '@/src/features/layers/openeo/connection';
import { getColorMap } from '@/src/features/layers/symbology/colorRampUtils';
import { getBandInfoFromZarr } from '@/src/features/layers/symbology/zarrBandDiscovery';
import {
  grammarToMapLibreLayers,
  MapLibreSubLayerType,
  tombstoneHighlightLayers,
} from '@/src/mainview/adapters/maplibre/grammerToMLStyle';
import { extractEncodingFieldValues } from '@/src/mainview/adapters/openlayers/grammarToOLStyle';
import { detectVectorTileLayers } from '@/src/shared/detectVectorTileLayers';
import {
  featureStoreToCollection,
  tombstoneIds,
} from '@/src/shared/featureStoreUtils';
import { resolveGeoTiffSource } from '@/src/shared/geotiff';
import { locationIndicatorSrc, markerIcon } from '@/src/shared/icons';
import { maybeProxied } from '@/src/shared/proxy';
import { debounce, getCssVarValue, loadFile, throttle } from '@/src/tools';

import { ClientPointer } from '../../CollaboratorPointers';
import { setDeckOverlayHost } from '../../deckOverlayRegistry';
import {
  IMapAdapter,
  IMapAdapterOptions,
  IMapLayerComparison,
  IMapProjection,
  VIEWPORT_SYNC_INTERVAL,
} from '../../mapAdapter';
import {
  MAPLIBRE_FEATURES,
  getUnsupportedReason,
} from '../../mapAdapterFeatures';
import { isValidExtent } from '../../utils/olLayerZoomExtent';
import {
  computePolygonRecordsExtent,
  JSON_RECORD_SOURCES,
} from '../deckgl/createDeckLayers';
import { DeckOverlayHost } from '../deckgl/deckOverlayHost';
import { extentFromNativeParquet } from '../deckgl/geoParquet';
import {
  compileCogColorExpression,
  compileCogColorFunction,
} from '../maplibre/cogColorFunction';
import {
  geoPackageProtocol,
  geoPackageTilesUrl,
  removeGeoPackageTiles,
} from '../maplibre/geoPackageProtocol';
import {
  openEOProtocol,
  openEOTilesUrl,
  setOpenEOColorFunction,
} from '../maplibre/openEOProtocol';
import {
  buildGeoZarrLayerOptions,
  geoZarrBandName,
  geoZarrClim,
} from '../maplibre/zarrLayerOptions';
import { MapLibreHighlight } from './maplibreHighlight';
import { loadZarrClim } from './zarrClim';
import { zarrSymbologyOptions } from './zarrSymbology';

const WORLD_EXTENT = [-180, -85.051129, 180, 85.051129];
const LOCATION_ACCURACY_ID = 'jgis-location-accuracy';
type MLCoordinates = [number, number];

let cogProtocolRegistred = false;
const registerProtocol = (): void => {
  if (cogProtocolRegistred) {
    return;
  }
  addProtocol('cog', cogProtocol);
  addProtocol('openeo', openEOProtocol);
  addProtocol('gpkg', geoPackageProtocol);
  cogProtocolRegistred = true;
};

const IDENTIFY_HIT_TOLERANCE = 5;

const RAMP_SAMPLE_COUNT = 9;
type RgbColor = [number, number, number];

function parseRgbaString(color: string): RgbColor | undefined {
  const match = /rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/.exec(color);
  if (!match) {
    return undefined;
  }
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

/** Samples a named color ramp into a zarr-layer colormap, or undefined for unknown names. */
function colormapForRampName(name: string): ColormapArray | undefined {
  const ramp = getColorMap(name as never);
  if (!ramp || ramp.colors.length === 0) {
    return undefined;
  }

  const sampled: RgbColor[] = [];
  for (let sampleIndex = 0; sampleIndex < RAMP_SAMPLE_COUNT; sampleIndex++) {
    const colorIndex = Math.round(
      (sampleIndex * (ramp.colors.length - 1)) / (RAMP_SAMPLE_COUNT - 1),
    );
    const rgb = parseRgbaString(ramp.colors[colorIndex]);
    if (rgb) {
      sampled.push(rgb);
    }
  }
  return sampled.length > 0 ? sampled : undefined;
}

/**
 * A custom layer that draws nothing: it limits what the layers above it draw
 * to `box` (drawing-buffer pixels), or lifts that limit when `box` is null.
 */
function scissorLayer(
  id: string,
  box: (gl: WebGL2RenderingContext) => [number, number, number, number] | null,
): CustomLayerInterface {
  return {
    id,
    type: 'custom',
    // A 3D layer keeps the layers above it out of MapLibre's opaque pass,
    // which runs top to bottom and would draw them before the box is set.
    renderingMode: '3d',
    render: (gl) => {
      const scissor = box(gl);
      if (scissor) {
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(...scissor);
      } else {
        gl.disable(gl.SCISSOR_TEST);
      }
    },
  };
}

interface IMapClickEvent {
  point: { x: number; y: number };
  lngLat: { lng: number; lat: number };
}

interface ICogSourceInfo {
  /** URL as handed to the protocol, without the `cog://` prefix. */
  url: string;
  normalize?: boolean;
  min?: number;
  max?: number;
  nodata?: number;
}

interface IFeatureStoreSourceEntry {
  storeId: string;
  sourceId: string;
  baselineSourceId?: string;
}

/** The options a GeoZarr layer was built with, plus the band currently applied. */
interface IZarrLayerState {
  bandNames: string[];
  options: ZarrLayerOptions;
  currentBandName: string;
}

export class MapLibreAdapter implements IMapAdapter {
  constructor(model: IJupyterGISModel) {
    this._model = model;
    this._loadingLayers = new Set();
    this._drawTool = new MapLibreDrawToolController({
      getMap: () => this._map,
      getModel: () => this._model,
      log: (level, message) => this._log(level, message),
      onDrawLayerIdChange: (layerId) =>
        this._callbacks?.onDrawLayerIdChange?.(layerId),
      onDrawGeometryLabelChange: (label) =>
        this._callbacks?.onDrawGeometryLabelChange?.(label),
    });
  }

  async initialize(
    target: HTMLElement,
    options: IMapAdapterOptions,
  ): Promise<void> {
    const {
      projection = 'EPSG:3857',
      center = [0, 0],
      lonLat,
      zoom = 1,
      rotation = 0,
      pitch = 0,
      controlsTarget,
      zoomButtonsEnabled = false,
      mainViewId,
      callbacks,
      loggerRegistry,
    } = options;

    registerProtocol();

    this._callbacks = callbacks;
    this._mainViewId = mainViewId;
    this._controlsTarget = controlsTarget;
    this._loggerRegistry = loggerRegistry;

    if (projection !== 'EPSG:3857') {
      this._log(
        'warning',
        `MapLibre only supports EPSG:3857; ignoring requested projection ${projection}.`,
      );
    }

    // MapLibre v6 derives its default worker URL from its own
    // import.meta.url, which the JupyterLab build rewrites to a non-http
    // (file://) value. MapLibre then falls back to an empty string and
    // constructs `new Worker('', {type: 'module'})`, i.e. a worker whose
    // script is the JupyterLab page itself, which never replies. Point it
    // at a real served copy instead (copied into the labextension static
    // folder at build time, see the cp:maplibreworker script). The worker
    // imports ./maplibre-gl-shared.mjs, so that file must sit beside it.
    // MapLibre's own worker URL adds ?v=<version> so a cached worker from an
    // older release is not reused. That older worker serializes
    // StructArrayLayout2i4ub8, which 6.19 no longer registers.
    const versionedWorkerUrl = new URL(
      `${PageConfig.getOption('fullLabextensionsUrl')}/@jupytergis/jupytergis-core/static/maplibre-gl-worker.mjs`,
      window.location.href,
    );
    versionedWorkerUrl.searchParams.set('v', getVersion());
    setWorkerUrl(versionedWorkerUrl.href);

    this._map = new MlMap({
      container: target,
      style: {
        version: 8,
        sources: {},
        layers: [],
      },
      center: lonLat ?? center,
      zoom,
      bearing: rotation,
      pitch,
      maxPitch: 85,
    });
    (window as any).mapDebug = this._map;
    this._scaleControl = new ScaleControl({});
    this._mountControl(this._scaleControl);

    this._fullscreenControl = new FullscreenControl({});
    this._mountControl(this._fullscreenControl);

    if (zoomButtonsEnabled) {
      this._navigationControl = new NavigationControl({
        showCompass: true,
        visualizePitch: true,
      });
      this._mountControl(this._navigationControl);
    }

    this._setupViewEvents();

    await new Promise<void>((resolve) => {
      if (this._map.loaded()) {
        resolve();
        return;
      }
      this._map.once('load', () => resolve());
    });

    this._map.resize();

    this._deckOverlay = new DeckOverlayHost(this._model, (level, message) =>
      this._log(level, message),
    );
    this._deckOverlay.attach(this._map);
    setDeckOverlayHost(this._model, this._deckOverlay);
    this._model.uiStateChanged.connect(this._onMapViewChanged);
    this._applyMapView(this._model.getUIState().mapView);
  }

  destroy(): void {
    this._drawTool.stop();
    this.unregisterMap();
    this._model.uiStateChanged.disconnect(this._onMapViewChanged);

    setDeckOverlayHost(this._model, undefined);
    this._deckOverlay?.detach(this._map);
    this._deckOverlay = undefined;

    const controls: Array<IControl | undefined> = [
      this._scaleControl,
      this._fullscreenControl,
      this._presentationHadNavigationControl
        ? undefined
        : this._navigationControl,
    ];
    controls.forEach((control) => control && this._unmountControl(control));
    this._scaleControl = undefined;
    this._fullscreenControl = undefined;
    this._navigationControl = undefined;
    this._map?.remove();
  }

  /**
   * Fires the same onScaleChange/onPostRender callbacks MainView already
   * wires up for OpenLayers, so React state (scale readout, annotation/
   * feature-floater repositioning) stays in sync regardless of engine.
   */
  private _setupViewEvents(): void {
    const emitBboxChanged = debounce(() => {
      const extent = this._map.getBounds();

      this._model.updateBboxSignal.emit([
        extent.getWest(),
        extent.getSouth(),
        extent.getEast(),
        extent.getNorth(),
      ]);
    }, 100);

    const syncViewportThrottled = throttle(() => {
      // Not syncing center if following someone else
      if (this._model.localState?.remoteUser) {
        return;
      }

      const center = this._map.getCenter();
      const zoom = this._map.getZoom();
      const bounds = this._map.getBounds();

      this._model.syncViewport(
        {
          coordinates: {
            x: center.lng,
            y: center.lat,
          },
          zoom,
          extent: [
            bounds.getWest(),
            bounds.getSouth(),
            bounds.getEast(),
            bounds.getNorth(),
          ],
        },
        this._mainViewId,
      );
    }, VIEWPORT_SYNC_INTERVAL);

    this._map.on('move', () => {
      emitBboxChanged();

      this._callbacks?.onClientPointerPositionChanged?.();

      syncViewportThrottled();
    });

    this._map.on('render', () => {
      this._callbacks?.onPostRender?.();
    });

    this._map.on('moveend', () => {
      const currentOptions = this._model.getOptions();

      const center = this._map.getCenter();
      const zoom = this._map.getZoom();
      const bearing = this._map.getBearing();
      const pitch = this._map.getPitch();

      const bounds = this._map.getBounds();

      const updatedOptions: Partial<IJGISOptions> = {
        latitude: center.lat,
        longitude: center.lng,
        bearing,
        pitch,
        projection: 'EPSG:3857',
        zoom,
        extent: transformExtent(
          [
            bounds.getWest(),
            bounds.getSouth(),
            bounds.getEast(),
            bounds.getNorth(),
          ],
          'EPSG:4326',
          'EPSG:3857',
        ),
      };

      this._model.setOptions({
        ...currentOptions,
        ...updatedOptions,
      });

      this._updateScale();
    });

    this._map.on('mousemove', (event) => {
      this._lastPointerCoord = [event.lngLat.lng, event.lngLat.lat];

      this._syncPointer(this._lastPointerCoord);
    });

    this._map.getCanvas().addEventListener('mouseleave', () => {
      this._syncPointer(null);
    });

    this._map.on('click', (event) => {
      void this._identifyFeature(event);
    });

    this._map.on('click', (event) => {
      void this._addMarker(event);
    });

    this._map.on('contextmenu', (event) => {
      const domEvent = event.originalEvent;
      event.preventDefault();
      domEvent.preventDefault();
      domEvent.stopPropagation();

      // Set currentTarget to the map canvas container so MainView's
      // context menu handler can find the right target element.
      Object.defineProperty(domEvent, 'currentTarget', {
        value: this._map.getCanvasContainer(),
      });

      this._callbacks?.onContextMenu?.(domEvent, this._lastPointerCoord);
    });

    this._map.on('error', (event: { error?: unknown; sourceId?: string }) => {
      console.error('MapLibre error:', event.error);
      if (event.sourceId && !this._sourcesWithData.has(event.sourceId)) {
        this._callbacks?.onSourceDataError?.(event.sourceId);
      }
    });

    this._map.on('sourcedata', (event) => {
      if (event.tile && !this._sourcesWithData.has(event.sourceId)) {
        this._sourcesWithData.add(event.sourceId);
        this._callbacks?.onSourceDataLoaded?.(event.sourceId);
      }
    });
  }

  private _updateScale(): void {
    const zoom = this._map.getZoom();
    const latitude = this._map.getCenter().lat;

    const earthCircumference = 40075016.686;

    const metersPerPixel =
      (earthCircumference * Math.cos((latitude * Math.PI) / 180)) /
      (512 * Math.pow(2, zoom));

    const dpi = 25.4 / 0.28;
    const inchesPerMeter = 1000 / 25.4;

    const scale = metersPerPixel * inchesPerMeter * dpi;

    this._callbacks?.onScaleChange?.(scale);
  }

  private _syncPointer = throttle((coordinates: MLCoordinates | null) => {
    const pointer = coordinates
      ? { coordinates: { x: coordinates[0], y: coordinates[1] } }
      : undefined;
    this._model.syncPointer(pointer);

    if (!coordinates) {
      this._callbacks?.onCursorChange?.(null);
      return;
    }

    // MapLibre pointer events are lng/lat, the status bar wants view CRS units.
    const [x, y] = proj4('EPSG:4326', 'EPSG:3857', coordinates);
    this._callbacks?.onCursorChange?.({
      x,
      y,
      unit: 'm',
    });
  });

  async addSource(id: string, source: IJGISSource): Promise<void> {
    this._sourceErrors.delete(id);
    this._log('info', `Loading source "${source.name ?? id}" (${source.type})`);

    const pending = this._pendingSourceAdds.get(id);
    if (pending) {
      return pending;
    }

    const promise = this._addSource(id, source).finally(() => {
      this._pendingSourceAdds.delete(id);
    });
    this._pendingSourceAdds.set(id, promise);
    return promise;
  }

  private async _addSource(id: string, source: IJGISSource): Promise<void> {
    try {
      switch (source.type) {
        case 'GeoJSONSource': {
          let data = source.parameters?.data;

          if (!data) {
            data = await loadFile({
              filepath: source.parameters?.path,
              type: 'GeoJSONSource',
              model: this._model,
            });
          }

          if (typeof data === 'string') {
            data = JSON.parse(data);
          }

          this._geojsonData.set(id, data as GeoJSONFeature | FeatureCollection);
          this._deckOverlay?.setGeoJsonData(id, data);

          this._map.addSource(id, {
            type: 'geojson',
            data,
          });

          break;
        }

        case 'MarkerSource': {
          const sourceParameters = source.parameters as IMarkerSource;
          const [lng, lat] = sourceParameters.feature.coords;

          this._map.addSource(id, {
            type: 'geojson',
            data: {
              type: 'Feature',
              geometry: {
                type: 'Point',
                coordinates: [lng, lat],
              },
              properties: sourceParameters.feature.properties ?? {},
            },
          });

          break;
        }

        case 'PolygonSource': {
          const ok = await this._deckOverlay?.ensureSource(id, source);
          if (!ok) {
            throw new Error(
              `Deck source "${source.name ?? id}" could not be loaded.`,
            );
          }

          this._cachePolygonSourceBounds(id);
          break;
        }

        case 'ImageSource': {
          const ok = await this._deckOverlay?.ensureSource(id, source);
          if (!ok) {
            throw new Error(
              `Deck source "${source.name ?? id}" could not be loaded.`,
            );
          }

          this._cacheImageSourceBounds(id);
          break;
        }

        case 'ShapefileSource': {
          const ok = await this._deckOverlay?.ensureSource(id, source);
          if (!ok) {
            throw new Error(
              `Deck source "${source.name ?? id}" could not be loaded.`,
            );
          }

          const data = this._deckOverlay?.getGeoJsonData(id);
          if (data) {
            this._geojsonData.set(
              id,
              data as GeoJSONFeature | FeatureCollection,
            );
          }

          break;
        }

        case 'GeoParquetSource': {
          const ok = await this._deckOverlay?.ensureSource(id, source);
          if (!ok) {
            throw new Error(
              `Deck source "${source.name ?? id}" could not be loaded.`,
            );
          }

          const data = this._deckOverlay?.getGeoJsonData(id);
          if (data) {
            this._geojsonData.set(
              id,
              data as GeoJSONFeature | FeatureCollection,
            );
          }

          this._cacheNativeParquetBounds(id);

          break;
        }

        case 'VectorTileSource': {
          const sourceParameters = source.parameters as IVectorTileSource;

          const url = this.computeSourceUrl(source);

          const isTms = url.includes('{-y}');

          // MapLibre draws one source layer per style layer: without a name,
          // draw every layer the tiles hold, as OpenLayers does.
          const center = this._map.getCenter();
          const sourceLayers = sourceParameters.sourceLayer
            ? [sourceParameters.sourceLayer]
            : await detectVectorTileLayers({
                url,
                minZoom: sourceParameters.minZoom,
                maxZoom: sourceParameters.maxZoom,
                view: {
                  longitude: center.lng,
                  latitude: center.lat,
                  zoom: this._map.getZoom(),
                },
                fetchTile: async (tileUrl) =>
                  fetch(
                    await maybeProxied(
                      tileUrl,
                      this._model,
                      sourceParameters.httpHeaders,
                    ),
                  ),
              });
          this._vectorSourceLayers.set(id, sourceLayers);

          this._map.addSource(id, {
            type: 'vector',
            tiles: [url],
            scheme: isTms ? 'tms' : 'xyz',
            minzoom: sourceParameters.minZoom ?? 0,
            maxzoom: sourceParameters.maxZoom ?? 24,
            attribution: sourceParameters.attribution,
          });

          const handleSourceData = (e: MapSourceDataEvent) => {
            if (e.sourceId !== id || !e.isSourceLoaded) {
              return;
            }

            const features = sourceLayers.flatMap((sourceLayer) =>
              this._map.querySourceFeatures(id, { sourceLayer }),
            );

            const featureMap = new Map<string, FeatureLike>();

            features.forEach((feature, index) => {
              // Prefer the stable ID provided by the vector-tile feature.
              // Fall back to its content when no ID is available.
              const features = feature as MapGeoJSONFeature;
              const featureId =
                feature.id !== undefined
                  ? `${features.sourceLayer}:${feature.id}`
                  : `${features.sourceLayer}:${JSON.stringify([
                      feature.geometry,
                      feature.properties,
                    ])}`;

              featureMap.set(featureId || `${features.sourceLayer}:${index}`, {
                getProperties: () => feature.properties ?? {},
              } as unknown as FeatureLike);
            });

            this._model.replaceTileFeatures({
              sourceId: id,
              features: featureMap,
            });
          };

          this._map.on('sourcedata', handleSourceData);
          this._sourceDataHandlers.set(id, handleSourceData);

          break;
        }

        case 'RasterSource': {
          const sourceParameters = source.parameters as IRasterSource;
          this._map.addSource(id, {
            type: 'raster',
            tiles: [this.computeSourceUrl(source)],
            tileSize: 256,
            minzoom: sourceParameters.minZoom,
            maxzoom: sourceParameters.maxZoom,
            attribution: sourceParameters.attribution,
          });
          break;
        }

        case 'WmsTileSource': {
          const sourceParameters = source.parameters as IWmsTileSource;

          this._map.addSource(id, {
            type: 'raster',
            tiles: [
              await maybeProxied(
                this._computeWmsTileUrl(sourceParameters),
                this._model,
                sourceParameters.httpHeaders,
              ),
            ],
            tileSize: 256,
            attribution: sourceParameters.attribution,
          });
          break;
        }

        case 'OpenEOTileSource': {
          const tilesUrl = openEOTilesUrl(
            await openEOTileServiceUrl(source.parameters as IOpenEOTileSource),
          );
          this._openEOTiles.set(id, tilesUrl);

          this._map.addSource(id, {
            type: 'raster',
            tiles: [tilesUrl],
            tileSize: 256,
          });
          break;
        }

        case 'GeoPackageVectorSource': {
          const sourceParameters = source.parameters as IGeoPackageVectorSource;
          const tableMap = await loadFile({
            filepath: sourceParameters.path,
            type: 'GeoPackageVectorSource',
            model: this._model,
          });
          const data: FeatureCollection = tableMap[sourceParameters.tables!];

          this._geojsonData.set(id, data);
          this._map.addSource(id, { type: 'geojson', data });
          break;
        }

        case 'GeoPackageRasterSource': {
          const sourceParameters = source.parameters as IGeoPackageRasterSource;
          const tableMap = await loadFile({
            filepath: sourceParameters.path,
            type: 'GeoPackageRasterSource',
            model: this._model,
          });
          const { gpr, tileDao } = tableMap[sourceParameters.tables!];

          this._map.addSource(id, {
            type: 'raster',
            tiles: [geoPackageTilesUrl(id, gpr)],
            tileSize: 256,
            minzoom: sourceParameters.minZoom ?? tileDao.minWebMapZoom,
            maxzoom: sourceParameters.maxZoom ?? tileDao.maxWebMapZoom,
            attribution: sourceParameters.attribution,
          });
          break;
        }

        case 'RasterDemSource': {
          const sourceParameters = source.parameters as IRasterDemSource;
          this._map.addSource(id, {
            type: 'raster-dem',
            tiles: [this.computeSourceUrl(source)],
            tileSize: 256,
            encoding: 'terrarium',
            attribution: sourceParameters.attribution,
          });
          break;
        }

        case 'GeoTiffSource': {
          const sourceParameters = source.parameters as IGeoTiffSource;
          const [first] = sourceParameters.urls ?? [];

          if (!first?.url) {
            throw new Error('GeoTIFF source has no URL.');
          }

          const url = await this._resolveCogUrl(
            id,
            first.url,
            sourceParameters,
          );

          const urlInfo = first as {
            min?: number;
            max?: number;
            nodata?: number;
          };
          this._cogSources.set(id, {
            url,
            normalize: sourceParameters.normalize,
            min: urlInfo.min,
            max: urlInfo.max,
            nodata: urlInfo.nodata,
          });

          this._map.addSource(id, {
            type: 'raster',
            url: `cog://${url}`,
            tileSize: 256,
          });

          try {
            // The protocol answers the TileJSON request with the file's
            // bounds and zoom range; wait for it so load errors,
            // notify to surface here and the extent is known.
            await this._waitForSourceMetadata(id);
          } catch (error) {
            if (this._map.getSource(id)) {
              this._map.removeSource(id);
            }
            this._revokeObjectUrls(id);
            this._forgetCogSource(id);
            throw this._describeCogError(error);
          }
          break;
        }

        case 'FeatureStoreSource': {
          const parameters = source.parameters as IFeatureStoreSource;
          const storeId = parameters.storeId;
          if (!storeId) {
            throw new Error('FeatureStoreSource requires storeId');
          }

          const overlayData = featureStoreToCollection(
            this._model.getFeatureStoreFeatures(storeId),
          );
          this._geojsonData.set(id, overlayData);

          this._map.addSource(id, {
            type: 'geojson',
            data: overlayData,
          });

          const baselineVersion = parameters.baselineVersion ?? 0;
          const baselineSourceId =
            baselineVersion > 0
              ? this._addFeatureStoreBaseline(
                  id,
                  storeId,
                  baselineVersion,
                  parameters.tileUrlTemplate,
                )
              : undefined;

          this._featureStoreSources.set(storeId, {
            storeId,
            sourceId: id,
            baselineSourceId,
          });
          break;
        }

        case 'GeoZarrSource': {
          // The GeoZarr layer reads its own store, so nothing is added to the map.
          break;
        }

        default: {
          this._log(
            'warning',
            `MapLibreAdapter: source type "${String(source.type)}" is not yet supported. Skipping source ${id}.`,
          );
          return;
        }
      }
    } catch (error: any) {
      this._sourceErrors.set(id, error?.message ?? String(error));
      this._log(
        'error',
        `MapLibreAdapter: failed to load source "${source.name ?? id}" (${source.type}): ${error?.message}`,
      );
      return;
    }

    if (
      !JSON_RECORD_SOURCES.has(source.type) &&
      source.type !== 'ImageSource' &&
      source.type !== 'ShapefileSource' &&
      source.type !== 'GeoParquetSource' &&
      source.type !== 'GeoZarrSource'
    ) {
      this._trackSourceExtZoom(id, source.type);
    }

    if (this._map.getSource(id)?.type === 'raster') {
      this._map.setSourceTileLodParams(1, 3, id);
    }
  }

  removeSource(id: string): void {
    const terrainSourceId = this._terrainSourceIdFor(id);
    if (this._map.getSource(terrainSourceId)) {
      if (this._map.getTerrain()?.source === terrainSourceId) {
        this._clearTerrain();
      }
      this._map.removeSource(terrainSourceId);
    }
    this._clearVectorTileSource(id);

    for (const entry of this._featureStoreSources.values()) {
      if (entry.sourceId !== id) {
        continue;
      }

      if (
        entry.baselineSourceId &&
        this._map.getSource(entry.baselineSourceId)
      ) {
        this._clearVectorTileSource(entry.baselineSourceId);
        this._map.removeSource(entry.baselineSourceId);
      }
      this._featureStoreSources.delete(entry.storeId);
      break;
    }

    if (this._map.getSource(id)) {
      this._map.removeSource(id);
    }
    this._geojsonData.delete(id);
    this._deckOverlay?.removeSource(id);
    this._sourceBounds.delete(id);
    this._sourcesWithData.delete(id);
    this._revokeObjectUrls(id);
    this._forgetCogSource(id);
    removeGeoPackageTiles(id);

    const openEOTiles = this._openEOTiles.get(id);
    if (openEOTiles) {
      setOpenEOColorFunction(openEOTiles);
      this._openEOTiles.delete(id);
    }
  }

  async updateSource(id: string, source: IJGISSource): Promise<void> {
    // One update at a time per source: addSource() hands back an in-flight add
    // for the same id, which would swallow a newer update.
    const previous = this._sourceUpdates.get(id) ?? Promise.resolve();
    const run = previous
      .catch(() => undefined)
      .then(() => this._replaceSource(id, source));
    this._sourceUpdates.set(id, run);

    try {
      await run;
    } finally {
      if (this._sourceUpdates.get(id) === run) {
        this._sourceUpdates.delete(id);
      }
    }
  }

  private async _replaceSource(
    sourceId: string,
    source: IJGISSource,
  ): Promise<void> {
    const layers = this._model.getLayers();

    // Every JGIS layer currently drawn from this source.
    const dependentIds = Object.keys(layers).filter(
      (layerId) =>
        layers[layerId].parameters?.source === sourceId &&
        this._layerSubIds.has(layerId),
    );

    if (dependentIds.length === 0) {
      this.removeSource(sourceId);
      await this.addSource(sourceId, source);
      return;
    }

    // Remember where each dependent sits in the style: the first style layer
    // above it that is not itself being rebuilt.
    const styleIds = this._map.getLayersOrder();
    const dependentSubIds = new Set(
      dependentIds.flatMap((layerId) => this._layerSubIds.get(layerId) ?? []),
    );
    const placements = dependentIds
      .map((layerId) => {
        const positions = (this._layerSubIds.get(layerId) ?? [])
          .map((subId) => styleIds.indexOf(subId))
          .filter((position) => position >= 0);
        const top = positions.length ? Math.max(...positions) : -1;
        const beforeId =
          top >= 0
            ? styleIds.slice(top + 1).find((sid) => !dependentSubIds.has(sid))
            : undefined;
        return { layerId, top, beforeId };
      })
      // Rebuild bottom to top so relative order is preserved.
      .sort((a, b) => a.top - b.top);

    // MapLibre refuses to remove a source that style layers still use.
    for (const { layerId } of placements) {
      this._removeStyleLayers(layerId);
    }

    this.removeSource(sourceId);
    await this.addSource(sourceId, source);

    const deckOnlySource =
      JSON_RECORD_SOURCES.has(source.type) ||
      source.type === 'ImageSource' ||
      source.type === 'ShapefileSource' ||
      source.type === 'GeoParquetSource' ||
      source.type === 'GeoZarrSource';
    if (!deckOnlySource && !this._map.getSource(sourceId)) {
      for (const { layerId } of placements) {
        this.removeLayer(layerId);
        this._callbacks?.onLayerError?.(
          layerId,
          this._sourceErrors.get(sourceId) ??
            `Source "${source.name ?? sourceId}" could not be reloaded.`,
        );
      }
      return;
    }

    for (const { layerId, beforeId } of placements) {
      // Re-read: the model may have changed while the source was loading.
      const layer = this._model.getLayers()[layerId];
      if (!layer) {
        this.removeLayer(layerId);
        continue;
      }

      const unsupported = getUnsupportedReason(
        this.supportedFeatures,
        layer,
        source,
      );
      if (unsupported) {
        this._log(
          'warning',
          `MapLibreAdapter: dropping layer ${layerId} after source update. ${unsupported}`,
        );
        this.removeLayer(layerId);
        this._callbacks?.onLayerError?.(layerId, unsupported);
        continue;
      }

      try {
        await this._buildMapLayer(layerId, layer);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        this._log(
          'error',
          `MapLibreAdapter: failed to rebuild layer ${layerId}. ${message}`,
        );
        this.removeLayer(layerId);
        this._callbacks?.onLayerError?.(layerId, message);
        continue;
      }

      // _buildMapLayer appends on top; put it back where it was.
      if (beforeId && this._map.getLayer(beforeId)) {
        for (const subId of this._layerSubIds.get(layerId) ?? []) {
          if (this._map.getLayer(subId)) {
            this._map.moveLayer(subId, beforeId);
          }
        }
      }

      this._sourceToLayerMap.set(sourceId, layerId);
      this._trackLayerViewState(layerId); // extent may have changed

      // _buildMapLayer can fail quietly and just return, so only report the
      // layer as loaded when it really was built.
      if (this._isLayerBuilt(layerId)) {
        this._callbacks?.onLayerLoaded?.(layerId);
      }
    }
  }

  private _clearVectorTileSource(sourceId: string): void {
    const handler = this._sourceDataHandlers.get(sourceId);

    if (handler) {
      this._map.off('sourcedata', handler);
      this._sourceDataHandlers.delete(sourceId);
    }

    this._vectorSourceLayers.delete(sourceId);
    this._model.clearTileFeatures(sourceId);
  }

  /**
   * Turns a GeoTIFF source URL into something the COG protocol can fetch:
   */
  private async _resolveCogUrl(
    sourceId: string,
    url: string,
    parameters: IGeoTiffSource,
  ): Promise<string> {
    const resolved = await resolveGeoTiffSource(
      url,
      this._model,
      parameters.httpHeaders,
    );
    if ('url' in resolved) {
      return resolved.url;
    }

    // The COG protocol needs a URL: expose the in-memory file as one, revoked
    // when the source is removed.
    const objectUrl = URL.createObjectURL(resolved.blob);
    this._objectUrls.set(sourceId, [
      ...(this._objectUrls.get(sourceId) ?? []),
      objectUrl,
    ]);
    return objectUrl;
  }

  private _revokeObjectUrls(sourceId: string): void {
    this._objectUrls.get(sourceId)?.forEach((u) => URL.revokeObjectURL(u));
    this._objectUrls.delete(sourceId);
  }

  /** Resolves once a raster source's TileJSON is loaded; rejects on error. */
  private _waitForSourceMetadata(sourceId: string): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const cleanup = () => {
        this._map.off('sourcedata', onData);
        this._map.off('error', onError);
      };

      const onData = (e: MapSourceDataEvent) => {
        if (e.sourceId !== sourceId || e.sourceDataType !== 'metadata') {
          return;
        }
        cleanup();
        const bounds = (this._map.getSource(sourceId) as RasterTileSource)
          ?.bounds;
        if (bounds) {
          this._sourceBounds.set(sourceId, [...bounds]);
        }
        resolve();
      };

      const onError = (e: {
        sourceId?: string;
        error?: { message?: string };
      }) => {
        if (e.sourceId !== sourceId) {
          return;
        }
        cleanup();
        reject(e.error ?? new Error(`Failed to load COG source ${sourceId}`));
      };

      this._map.on('sourcedata', onData);
      this._map.on('error', onError);
    });
  }

  /**
   * The COG protocol only reads EPSG:3857 files and throws a user-facing
   * message otherwise.
   */
  private _describeCogError(error: unknown): Error {
    const message =
      (error as { message?: string } | undefined)?.message ?? String(error);
    const projectionMsg = message.match(/projection\s+(EPSG:\d+)/i)?.[1];

    if (projectionMsg && projectionMsg.toUpperCase() !== 'EPSG:3857') {
      return new Error(
        `This GeoTIFF is in ${projectionMsg}, but the MapLibre map only supports EPSG:3857 (Web Mercator).`,
      );
    }
    return error instanceof Error ? error : new Error(message);
  }

  private _forgetCogSource(sourceId: string): void {
    const info = this._cogSources.get(sourceId);
    if (info) {
      // Color functions are global and keyed by URL; don't leave a stale one.
      setColorFunction(info.url, undefined);
      this._cogSources.delete(sourceId);
    }
  }

  private _applyOpenEOSymbology(sourceId: string, layer: IJGISLayer): void {
    const tilesUrl = this._openEOTiles.get(sourceId);
    if (!tilesUrl) {
      return;
    }

    const state = (layer.parameters as IOpenEOTileLayer).symbologyState as
      | IGrammarSymbologyState
      | undefined;

    // OpenLayers styles the raw values of OpenEO tiles.
    setOpenEOColorFunction(
      tilesUrl,
      state &&
        compileCogColorFunction(state, {
          normalize: false,
          onWarn: (message) =>
            this._log(
              'warning',
              `MapLibreAdapter: OpenEO layer "${layer.name}": ${message}`,
            ),
        }),
    );
  }

  private _applyCogSymbology(sourceId: string, layer: IJGISLayer): void {
    const info = this._cogSources.get(sourceId);
    if (!info) {
      return;
    }

    const parameters = layer.parameters as IGeoTiffLayer;
    const options = {
      normalize: info.normalize,
      min: info.min,
      max: info.max,
      nodata: info.nodata,
      onWarn: (message: string) =>
        this._log(
          'warning',
          `MapLibreAdapter: GeoTIFF layer "${layer.name}": ${message}`,
        ),
    };

    const state = parameters.symbologyState as
      | IGrammarSymbologyState
      | undefined;

    let colorFunction;
    if (state && Array.isArray(state.layers) && state.layers.length > 0) {
      colorFunction = compileCogColorFunction(state, options);
    } else if (parameters.color) {
      // Legacy `color` parameter: a raw OL style expression.
      colorFunction = compileCogColorExpression(parameters.color, options);
    }

    setColorFunction(info.url, colorFunction);
  }

  /**
   * The protocol only applies a new color function to tiles rendered from
   * then on, so re-create the style layer (same position) to repaint.
   */
  private _refreshRasterLayer(
    id: string,
    sourceId: string,
    layer: IJGISLayer,
  ): void {
    const ids = this._map.getLayersOrder();
    const beforeId = ids[ids.indexOf(id) + 1];
    const visible = layer.visible ?? true;
    const parameters = layer.parameters as IGeoTiffLayer;

    this._map.removeLayer(id);
    this._map.addLayer(
      {
        id,
        type: 'raster',
        source: sourceId,
        layout: { visibility: visible ? 'visible' : 'none' },
        paint: { 'raster-opacity': parameters.opacity ?? 1 },
      },
      beforeId,
    );
  }

  private computeSourceUrl(source: IJGISSource): string {
    const parameters = source.parameters as IRasterSource;
    const urlParameters = parameters.urlParameters || {};
    let url: string = parameters.url;

    for (const parameterName of Object.keys(urlParameters)) {
      url = url.replace(`{${parameterName}}`, urlParameters[parameterName]);
    }

    // Special case for max_zoom and min_zoom
    if (url.includes('{max_zoom}')) {
      url = url.replace('{max_zoom}', parameters.maxZoom.toString());
    }
    if (url.includes('{min_zoom}')) {
      url = url.replace('{min_zoom}', parameters.minZoom.toString());
    }

    return url;
  }

  /**
   * Builds the GetMap tile URL template for a WMS source. MapLibre fills in
   * `{bbox-epsg-3857}` per tile, so this is a plain XYZ-style raster source
   * that asks the WMS server for 256px images in Web Mercator. The request
   * parameters match what OpenLayers' TileWMS sends for the same source.
   */
  private _computeWmsTileUrl(parameters: IWmsTileSource): string {
    const baseUrl = parameters.url;
    const layers = parameters.params?.layers;

    if (!baseUrl) {
      throw new Error('WMS source has no URL.');
    }
    if (!layers) {
      throw new Error('WMS source has no layers selected.');
    }

    const query = [
      'SERVICE=WMS',
      'VERSION=1.3.0',
      'REQUEST=GetMap',
      'FORMAT=image/png',
      'TRANSPARENT=true',
      'STYLES=',
      `LAYERS=${encodeURIComponent(layers)}`,
      'TILED=true',
      'CRS=EPSG:3857',
      'WIDTH=256',
      'HEIGHT=256',
      // Must stay unencoded: MapLibre substitutes it for every tile.aditya
      'BBOX={bbox-epsg-3857}',
    ].join('&');

    const seperator = !baseUrl.includes('?')
      ? '?'
      : /[?&]$/.test(baseUrl)
        ? ''
        : '&';

    return `${baseUrl}${seperator}${query}`;
  }

  /**
   * Registers the marker pin for a color as a map image.
   */
  private async _ensureMarkerImage(color: string): Promise<string> {
    const imageId = `jgis-marker-${color}`;

    if (this._map.hasImage(imageId)) {
      return imageId;
    }

    const svg = markerIcon.svgstr
      .split('{{COLOR}}')
      .join(color)
      .replace('<svg', '<svg width="128" height="128"');

    const image = new Image(128, 128);
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('Failed to render marker icon.'));
      image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    });

    if (!this._map.hasImage(imageId)) {
      this._map.addImage(imageId, image, { pixelRatio: 4 });
    }
    return imageId;
  }

  private _getHighlight(): MapLibreHighlight {
    this._highlight ??= new MapLibreHighlight(this._map);
    return this._highlight;
  }

  private async _identifyFeature(event: IMapClickEvent): Promise<void> {
    if (this._model.currentMode !== 'identifying') {
      return;
    }

    const localState = this._model.sharedModel.awareness.getLocalState();
    const selectedLayer = localState?.selected?.value;

    const layerId = selectedLayer ? Object.keys(selectedLayer)[0] : undefined;

    if (!layerId) {
      this._log('warning', 'Layer must be selected to use identify tool');
      return;
    }

    switch (this._model.getLayer(layerId)?.type) {
      case 'VectorLayer':
      case 'VectorTileLayer':
        this._identifyVectorFeatures(layerId, event);
        break;
      case 'GeoTiffLayer':
        await this._identifyGeoTiffValues(layerId, event);
        break;
    }
  }

  private _identifyVectorFeatures(
    layerId: string,
    event: IMapClickEvent,
  ): void {
    // A layer that failed to build has no style layers to query.
    const subIds = (this._layerSubIds.get(layerId) ?? []).filter((subId) =>
      this._map.getLayer(subId),
    );
    if (subIds.length === 0) {
      return;
    }

    const { x, y } = event.point;
    const hits = this._map.queryRenderedFeatures(
      [
        [x - IDENTIFY_HIT_TOLERANCE, y - IDENTIFY_HIT_TOLERANCE],
        [x + IDENTIFY_HIT_TOLERANCE, y + IDENTIFY_HIT_TOLERANCE],
      ],
      { layers: subIds },
    );

    // One feature is returned once per style layer that draws it (a polygon
    // has a fill and a line), and again for each tile it spans.
    const seen = new Set<string>();
    const features: GeoJSONFeature[] = [];
    const entries: IIdentifiedFeatureEntry[] = [];

    for (const hit of hits) {
      const key =
        hit.id !== undefined
          ? `${hit.sourceLayer ?? ''}:${hit.id}`
          : JSON.stringify([hit.properties, hit.geometry]);
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);

      features.push({
        type: 'Feature',
        geometry: hit.geometry,
        properties: hit.properties ?? {},
      });
      if (hit.properties && Object.keys(hit.properties).length > 0) {
        entries.push({
          feature: { ...hit.properties },
          // Specta has no IdentifyPanel to open floaters so we show them on identify.
          floaterOpen: this._model.isStoryPresentationActive(),
        });
      }
    }

    this._publishIdentified(entries);
    if (features.length > 0) {
      this._getHighlight().set(features);
    } else {
      this._highlight?.clear();
    }
  }

  /** Band values under the click, read straight from the COG. */
  private async _identifyGeoTiffValues(
    layerId: string,
    event: IMapClickEvent,
  ): Promise<void> {
    const sourceId = this._sourceIdForLayer(layerId);
    const info = sourceId ? this._cogSources.get(sourceId) : undefined;
    if (!info) {
      return;
    }

    const { lng, lat } = event.lngLat;
    let values: number[];
    let alphaValue: number | undefined;
    try {
      const [bandValues, metadata] = await Promise.all([
        locationValues(
          info.url,
          { latitude: lat, longitude: lng },
          this._map.getZoom(),
        ),
        getCogMetadata(info.url).catch(() => undefined),
      ]);

      values = bandValues;
      // `alphaBand` is the sample the COG declares as alpha, if any.
      const declared = (metadata as { alphaBand?: number } | undefined)
        ?.alphaBand;
      alphaValue =
        declared !== undefined && declared < values.length
          ? declared
          : undefined;
    } catch (error) {
      this._log(
        'warning',
        `MapLibreAdapter: could not read GeoTIFF values: ${(error as Error)?.message}`,
      );
      return;
    }

    // Every band is NaN where nothing is drawn (outside the file, nodata).
    if (values.every((v) => Number.isNaN(v))) {
      this._publishIdentified([]);
      this._highlight?.clear();
      return;
    }

    const bandValues: IDict<number> = {};
    let bandNumber = 1;
    values.forEach((value, i) => {
      if (i !== alphaValue) {
        bandValues[`Band ${bandNumber++}`] = value;
      }
    });
    bandValues['Alpha'] = alphaValue !== undefined ? values[alphaValue] : 255;

    values.forEach((value, i) => {
      bandValues[`Band ${i + 1}`] = value;
    });

    this._publishIdentified([
      {
        feature: bandValues,
        floaterOpen: this._model.isStoryPresentationActive(),
      },
    ]);
    this._getHighlight().set([
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [lng, lat] },
        properties: {},
      },
    ]);
  }

  private _publishIdentified(entries: IIdentifiedFeatureEntry[]): void {
    this._model.syncIdentifiedFeatures(
      entries,
      this._mainViewId ?? this._model.getClientId().toString(),
    );
  }

  private async _addMarker(event: {
    lngLat: { lng: number; lat: number };
  }): Promise<void> {
    if (this._model.currentMode !== 'marking') {
      return;
    }

    const { lng, lat } = event.lngLat;
    const sourceId = UUID.uuid4();
    const layerId = UUID.uuid4();

    const sourceParameters: IMarkerSource = {
      feature: { coords: [lng, lat] },
    };
    const layerParameters: IVectorLayer = {
      opacity: 1.0,
      source: sourceId,
      symbologyState: { layers: [] },
    };

    const sourceModel: IJGISSource = {
      type: 'MarkerSource',
      name: 'Marker',
      parameters: sourceParameters,
    };
    const layerModel: IJGISLayer = {
      type: 'VectorLayer',
      visible: true,
      name: 'Marker',
      parameters: layerParameters,
    };

    this._model.sharedModel.addSource(sourceId, sourceModel);
    await this.addSource(sourceId, sourceModel);

    this._model.addLayer(layerId, layerModel);
    await this.addLayer(layerId, layerModel, this._layerOrder.length);
  }

  private _resolveVectorSourceLayer(sourceId: string): string | undefined {
    const source = this._model.getSource(sourceId);

    if (!source || source.type !== 'VectorTileSource') {
      return undefined;
    }

    const sourceParameters = source.parameters as IVectorTileSource;

    return sourceParameters.sourceLayer || undefined;
  }

  private _addFeatureStoreBaseline(
    sourceId: string,
    storeId: string,
    baselineVersion: number,
    tileUrlTemplate: string | undefined,
  ): string {
    const relativeTemplate =
      tileUrlTemplate?.trim() ||
      buildFeatureStoreTileUrlTemplate(storeId, baselineVersion);

    const settings = ServerConnection.makeSettings();
    const base = settings.baseUrl.endsWith('/')
      ? settings.baseUrl
      : `${settings.baseUrl}/`;
    const tileUrl = `${base}${relativeTemplate.replace(/^\//, '')}`;

    const baselineSourceId = `${sourceId}-baseline`;

    this._map.addSource(baselineSourceId, {
      type: 'vector',
      tiles: [tileUrl],
    });

    return baselineSourceId;
  }

  /** Baseline tiles get their own sub-id prefix so both can
   * coexist under one layer id. */
  private _addFeatureStoreLayerGroups(
    layerId: string,
    layer: IJGISLayer,
    sourceId: string,
    beforeId?: string,
  ): void {
    const parameters = layer.parameters as IVectorLayer;
    const entry = this._featureStoreEntryForSource(sourceId);

    if (entry?.baselineSourceId) {
      this._addFeatureStoreBaselineGroup(
        layerId,
        layer,
        entry.baselineSourceId,
        beforeId,
      );
    }

    this._addStyleLayers(
      layerId,
      sourceId,
      layer.visible ?? true,
      parameters.opacity ?? 1,
      parameters.symbologyState as IGrammarSymbologyState | undefined,
      layer.filters,
      undefined,
      beforeId,
      true,
    );
  }

  private _addFeatureStoreBaselineGroup(
    layerId: string,
    layer: IJGISLayer,
    baselineSourceId: string,
    beforeId?: string,
  ): void {
    const parameters = layer.parameters as IVectorLayer;
    const sourceLayer = 'default';

    const storeEntry = this._featureStoreEntryForSource(
      baselineSourceId.replace(/-baseline$/, ''),
    );
    const tombstones = storeEntry
      ? tombstoneIds(this._model.getFeatureStoreFeatures(storeEntry.storeId))
      : [];

    this._addStyleLayers(
      `${layerId}-baseline`,
      baselineSourceId,
      layer.visible ?? true,
      parameters.opacity ?? 1,
      parameters.symbologyState as IGrammarSymbologyState | undefined,
      layer.filters,
      [sourceLayer],
      beforeId,
      true,
      tombstones,
    );

    const baselineKey = `${layerId}-baseline`;
    const baselineSubIds = this._layerSubIds.get(baselineKey);
    if (baselineSubIds) {
      this._layerSubIds.set(layerId, [
        ...(this._layerSubIds.get(layerId) ?? []),
        ...baselineSubIds,
      ]);
      this._layerSubIds.delete(baselineKey);
    }
  }

  private _featureStoreEntryForSource(
    sourceId: string,
  ): IFeatureStoreSourceEntry | undefined {
    for (const entry of this._featureStoreSources.values()) {
      if (entry.sourceId === sourceId) {
        return entry;
      }
    }

    return undefined;
  }

  private _addStyleLayers(
    id: string,
    sourceId: string,
    visible: boolean,
    opacity: number,
    symbologyState?: IGrammarSymbologyState,
    filters?: IJGISFilter,
    sourceLayers?: string[],
    beforeId?: string,
    appendSubIds = false,
    highlightIds?: string[],
  ): void {
    const data = this._geojsonData.get(sourceId);
    const rows =
      data?.type === 'FeatureCollection'
        ? data.features.map((f) => f.properties ?? {})
        : data?.type === 'Feature'
          ? [data.properties ?? {}]
          : [];

    const featureValues = symbologyState
      ? extractEncodingFieldValues(symbologyState, rows)
      : [];

    const specs = (sourceLayers ?? [undefined]).flatMap((sourceLayer) => {
      const specId = sourceLayer ? `${id}:${sourceLayer}` : id;
      const grammarSpecs = grammarToMapLibreLayers({
        id: specId,
        sourceId,
        state: symbologyState,
        featureValues,
        opacity,
        visible,
        sourceLayer,
        filters,
      });

      if (!highlightIds?.length) {
        return grammarSpecs;
      }

      return [
        ...grammarSpecs,
        ...tombstoneHighlightLayers({
          id: specId,
          sourceId,
          sourceLayer,
          ids: highlightIds,
          color: getCssVarValue('--jp-error-color1'),
          opacity,
          visible,
        }),
      ];
    });
    for (const spec of specs) {
      this._map.addLayer(spec as any, beforeId);
    }

    const newSubIds = specs.map((s) => s.id);
    this._layerSubIds.set(
      id,
      appendSubIds
        ? [...(this._layerSubIds.get(id) ?? []), ...newSubIds]
        : newSubIds,
    );
  }

  async addLayer(id: string, layer: IJGISLayer, index?: number): Promise<void> {
    if (this._layerSubIds.has(id) || this._loadingLayers.has(id)) {
      return;
    }

    this._callbacks?.onLayerAddStarted?.();
    this._loadingLayers.add(id);

    try {
      const sourceId = layer.parameters?.source;
      const source = sourceId ? this._model.getSource(sourceId) : undefined;

      const unsupported = getUnsupportedReason(
        this.supportedFeatures,
        layer,
        source,
      );
      if (unsupported) {
        this._log(
          'warning',
          `MapLibreAdapter: skipping layer ${id}. ${unsupported}`,
        );
        this._callbacks?.onLayerError?.(id, unsupported);
        this._settledLayers.add(id);
        this._callbacks?.onLayerInserted?.(this._settledLayers.size);
        return;
      }

      await this._buildMapLayer(id, layer);

      if (sourceId) {
        this._sourceToLayerMap.set(sourceId, id);
      }

      this._insertIntoLayerOrder(id, index);
      this._applyLayerOrder();
      this._trackLayerViewState(id);

      // _buildMapLayer reports failures itself; only a layer that is really
      // built counts as loaded (lets the UI clear its error state).
      if (this._isLayerBuilt(id)) {
        this._callbacks?.onLayerLoaded?.(id);
      }

      this._settledLayers.add(id);
      this._callbacks?.onLayerInserted?.(this._settledLayers.size);
    } finally {
      this._loadingLayers.delete(id);
      this._callbacks?.onLayerAddSettled?.(id);

      if (this._loadingLayers.size === 0) {
        this._callbacks?.onAllLayersSettled?.();
      }
    }
  }

  private async _addGeoZarrLayer(
    id: string,
    layer: IJGISLayer,
    source: IJGISSource,
  ): Promise<void> {
    const sourceParameters = source.parameters as IGeoZarrSource;
    const layerParameters = layer.parameters as IGeoZarrLayer;
    const visible = layer.visible ?? true;
    const discoveredBands = await getBandInfoFromZarr(
      sourceParameters.url,
    ).catch(() => []);
    const bandNames = sourceParameters.bands?.length
      ? sourceParameters.bands
      : discoveredBands.map((band) => band.name);
    const symbology = zarrSymbologyOptions(
      layerParameters.symbologyState,
      bandNames,
    );
    const bandName =
      symbology.bandName ?? geoZarrBandName(sourceParameters, discoveredBands);

    const layerOptions = buildGeoZarrLayerOptions({
      layerId: id,
      url: sourceParameters.url,
      variable: bandName,
      clim: symbology.clim ?? geoZarrClim(bandName, discoveredBands),
      colormap:
        symbology.colormap ??
        (symbology.rampName
          ? colormapForRampName(symbology.rampName)
          : undefined),
      opacity: layerParameters.opacity,
    });
    const zarrLayer = new ZarrLayer(layerOptions);

    this._map.addLayer(zarrLayer);
    this._map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');

    zarrLayer.ready.catch((error: unknown) => {
      if (this._zarrLayers.get(id) !== zarrLayer) {
        return;
      }
      const message = error instanceof Error ? error.message : String(error);
      this._log(
        'error',
        `MapLibreAdapter: GeoZarr layer "${id}" failed to load: ${message}`,
      );
      this._callbacks?.onLayerError?.(id, message);
    });

    if (!symbology.clim) {
      void zarrLayer.ready
        .then(() => loadZarrClim(sourceParameters.url, bandName))
        .then((clim) => {
          if (!clim || this._zarrLayers.get(id) !== zarrLayer) {
            return;
          }
          zarrLayer.setClim(clim);
          const state = this._zarrLayerStates.get(id);
          if (state) {
            state.options.clim = clim;
          }
        })
        .catch((error: unknown) => {
          const message =
            error instanceof Error ? error.message : String(error);
          this._log(
            'warning',
            `MapLibreAdapter: could not compute color limits for "${id}": ${message}`,
          );
        });
    }

    this._zarrLayers.set(id, zarrLayer);
    this._zarrLayerStates.set(id, {
      bandNames,
      options: layerOptions,
      currentBandName: layerOptions.variable,
    });
    this._layerSubIds.set(id, [id]);
    this._layerVisibility.set(id, visible);
  }

  private async _buildMapLayer(id: string, layer: IJGISLayer): Promise<void> {
    const sourceId = layer.parameters?.source;

    if (!sourceId) {
      return;
    }

    const source = this._model.getSource(sourceId);

    if (!source) {
      this._log(
        'error',
        `MapLibreAdapter: source "${sourceId}" not found for layer "${id}".`,
      );
      return;
    }

    if (layer.type === 'GeoZarrLayer') {
      await this._addGeoZarrLayer(id, layer, source);
      return;
    }

    if (this._deckOverlay?.isDeckBacked(layer)) {
      const ok = await this._deckOverlay.ensureSource(sourceId, source);
      if (!ok) {
        this._log(
          'error',
          `MapLibreAdapter: deck source "${sourceId}" could not be added.`,
        );
        this._callbacks?.onLayerError?.(
          id,
          this._sourceErrors.get(sourceId) ??
            `Source "${source.name ?? sourceId}" could not be added.`,
        );
        return;
      }

      // GeoJSON may also exist as a MapLibre source for vector layers; ensure
      // deck has a copy when the native source path already ran.
      if (source.type === 'GeoJSONSource' && this._geojsonData.has(sourceId)) {
        this._deckOverlay.setGeoJsonData(
          sourceId,
          this._geojsonData.get(sourceId),
        );
      }

      if (
        source.type === 'ShapefileSource' ||
        source.type === 'GeoParquetSource'
      ) {
        const data = this._deckOverlay.getGeoJsonData(sourceId);
        if (data) {
          this._geojsonData.set(
            sourceId,
            data as GeoJSONFeature | FeatureCollection,
          );
        }
      }

      if (source.type === 'GeoParquetSource') {
        this._cacheNativeParquetBounds(sourceId);
      }

      if (source.type === 'PolygonSource') {
        this._cachePolygonSourceBounds(sourceId);
      }

      if (source.type === 'ImageSource') {
        this._cacheImageSourceBounds(sourceId);
      }

      this._layerSubIds.set(id, []);
      this._layerVisibility.set(id, layer.visible ?? true);
      this._syncDeckOverlay();
      return;
    }

    if (!this._map.getSource(sourceId)) {
      await this.addSource(sourceId, source);
    }

    if (!this._map.getSource(sourceId)) {
      this._log(
        'error',
        `MapLibreAdapter: source "${sourceId}" could not be added.`,
      );
      // Show the reason on the layer in the UI, not just in the console.
      this._callbacks?.onLayerError?.(
        id,
        this._sourceErrors.get(sourceId) ??
          `Source "${source.name ?? sourceId}" could not be added.`,
      );
      return;
    }

    const visible = layer.visible ?? true;

    try {
      switch (layer.type) {
        case 'RasterLayer':
        case 'GeoTiffLayer':
        case 'OpenEOTileLayer': {
          const parameters = layer.parameters as
            | IRasterLayer
            | IGeoTiffLayer
            | IOpenEOTileLayer;

          if (layer.type === 'GeoTiffLayer') {
            this._applyCogSymbology(sourceId, layer);
          }
          if (layer.type === 'OpenEOTileLayer') {
            this._applyOpenEOSymbology(sourceId, layer);
          }

          this._map.addLayer({
            id,
            type: 'raster',
            source: sourceId,
            layout: {
              visibility: visible ? 'visible' : 'none',
            },
            paint: {
              'raster-opacity': parameters.opacity ?? 1,
            },
          });

          this._layerSubIds.set(id, [id]);
          break;
        }

        case 'VectorLayer': {
          const parameters = layer.parameters as IVectorLayer;

          if (source.type === 'FeatureStoreSource') {
            this._addFeatureStoreLayerGroups(id, layer, sourceId);
            break;
          }

          if (source.type === 'MarkerSource') {
            const markerSource = source.parameters as IMarkerSource;
            const imageId = await this._ensureMarkerImage(
              markerSource.color || '#3463a0',
            );

            this._map.addLayer({
              id,
              type: 'symbol',
              source: sourceId,
              layout: {
                'icon-image': imageId,
                'icon-anchor': 'bottom',
                'icon-allow-overlap': true,
                'icon-ignore-placement': true,
                visibility: visible ? 'visible' : 'none',
              },
              paint: {
                'icon-opacity': parameters.opacity ?? 1,
              },
            });

            this._layerSubIds.set(id, [id]);
            break;
          }

          this._addStyleLayers(
            id,
            sourceId,
            visible,
            parameters.opacity ?? 1,
            parameters.symbologyState as IGrammarSymbologyState,
            layer.filters,
          );

          break;
        }

        case 'VectorTileLayer': {
          const parameters = layer.parameters as IVectorTileLayer;

          const sourceLayer = this._resolveVectorSourceLayer(sourceId);

          if (!sourceLayer) {
            this._log(
              'warning',
              `No source-layer found for vector source ${sourceId}`,
            );
            return;
          }

          this._addStyleLayers(
            id,
            sourceId,
            visible,
            parameters.opacity ?? 1,
            parameters.symbologyState as IGrammarSymbologyState,
            layer.filters,
            this._vectorSourceLayers.get(sourceId),
          );

          break;
        }

        case 'HillshadeLayer': {
          const parameters = layer.parameters as IHillshadeLayer;

          this._map.addLayer({
            id,
            type: 'hillshade',
            source: sourceId,
            layout: {
              visibility: visible ? 'visible' : 'none',
            },
            paint: {
              'hillshade-shadow-color': parameters.shadowColor ?? '#473B24',
              'hillshade-exaggeration': parameters.opacity ?? 0.3,
            },
          });

          this._layerSubIds.set(id, [id]);
          break;
        }

        case 'TerrainLayer': {
          const parameters = layer.parameters as ITerrainLayer;

          this._applyTerrain(
            id,
            sourceId,
            parameters.exaggeration ?? 1,
            visible,
          );

          // Terrain is a map-level setting, not a style layer, so there are
          // no sub-layers; the entry keeps ordering/removal logic working.
          this._layerSubIds.set(id, []);
          break;
        }

        default:
          this._log(
            'warning',
            `MapLibreAdapter: layer type "${layer.type}" is not yet supported.`,
          );
          return;
      }
    } catch (error: any) {
      // MapLibre throws on invalid style specs (bad color format, unknown
      // property, etc). Previously this propagated out of addLayer() with
      // no catch, so the UI's loading state still cleared via `finally`
      // and the layer looked "loaded" while nothing was ever painted.
      this._log(
        'error',
        `MapLibreAdapter: failed to add layer "${layer.name ?? id}" (${layer.type}) to the map: ${error?.message}`,
      );
      return;
    }

    this._layerVisibility.set(id, visible);
  }

  /*
   * True when a layer was built and everything it added is on the map.
   */
  private _isLayerBuilt(id: string): boolean {
    const subIds = this._layerSubIds.get(id);

    return (
      subIds !== undefined && subIds.every((subId) => this._map.getLayer(subId))
    );
  }

  /** Removes the layer's MapLibre style layers but keeps its order/visibility. */
  private _removeStyleLayers(id: string): void {
    if (this._terrainLayerId === id) {
      this._clearTerrain();
    }

    const subIds = this._layerSubIds.get(id) ?? [id];
    for (const subId of subIds) {
      if (this._map.getLayer(subId)) {
        this._map.removeLayer(subId);
      }
    }
    this._layerSubIds.delete(id);
    this._zarrLayers.delete(id);
    this._zarrLayerStates.delete(id);
  }

  removeLayer(id: string): void {
    this._removeStyleLayers(id);
    this._layerVisibility.delete(id);
    const orderIndex = this._layerOrder.indexOf(id);
    if (orderIndex !== -1) {
      this._layerOrder.splice(orderIndex, 1);
    }
    this._syncDeckOverlay();
  }

  async updateLayer(
    id: string,
    layer: IJGISLayer,
    oldLayer?: IDict,
  ): Promise<void> {
    if (this._deckOverlay?.isDeckBacked(layer)) {
      if (!this._layerSubIds.has(id)) {
        this._log(
          'error',
          `MapLibreAdapter: cannot update layer ${id} - layer not found in adapter`,
        );
        return;
      }
      this._layerVisibility.set(id, layer.visible ?? true);
      this._syncDeckOverlay();
      return;
    }

    const subIds = this._layerSubIds.get(id);

    if (!subIds || !subIds.every((subId) => this._map.getLayer(subId))) {
      this._log(
        'error',
        `MapLibreAdapter: cannot update layer ${id} - layer not found in adapter`,
      );
      return;
    }

    const visible = layer.visible ?? true;
    const visibility = visible ? 'visible' : 'none';

    switch (layer.type) {
      case 'RasterLayer':
      case 'GeoTiffLayer':
      case 'OpenEOTileLayer': {
        const layerParameters = layer.parameters as
          | IRasterLayer
          | IGeoTiffLayer
          | IOpenEOTileLayer;
        this._map.setPaintProperty(
          id,
          'raster-opacity',
          layerParameters.opacity ?? 1,
        );
        this._map.setLayoutProperty(id, 'visibility', visibility);

        if (layer.type === 'GeoTiffLayer' || layer.type === 'OpenEOTileLayer') {
          const next = layerParameters as IGeoTiffLayer;
          const previous = oldLayer?.parameters;
          // Opacity drags also land here; only repaint for a style change.
          const styleChanged =
            JSON.stringify(previous?.symbologyState) !==
              JSON.stringify(next.symbologyState) ||
            JSON.stringify(previous?.color) !== JSON.stringify(next.color);

          if (styleChanged) {
            if (layer.type === 'GeoTiffLayer') {
              this._applyCogSymbology(next.source, layer);
            } else {
              this._applyOpenEOSymbology(next.source, layer);
            }
            this._refreshRasterLayer(id, next.source, layer);
          }
        }
        break;
      }

      case 'HillshadeLayer': {
        const params = layer.parameters as IHillshadeLayer;
        this._map.setPaintProperty(
          id,
          'hillshade-shadow-color',
          params.shadowColor ?? '#473B24',
        );
        this._map.setPaintProperty(
          id,
          'hillshade-exaggeration',
          params.opacity ?? 0.3,
        );
        this._map.setLayoutProperty(id, 'visibility', visibility);
        break;
      }

      case 'TerrainLayer': {
        const params = layer.parameters as ITerrainLayer;
        this._applyTerrain(
          id,
          params.source,
          params.exaggeration ?? 1,
          visible,
        );
        break;
      }

      case 'VectorLayer':
      case 'VectorTileLayer': {
        const params = layer.parameters as IVectorLayer;
        const opacity = params.opacity ?? 1;

        if (this._model.getSource(params.source)?.type === 'MarkerSource') {
          // A marker is a single symbol layer with no symbology to recompile.
          for (const subId of subIds) {
            this._map.setPaintProperty(subId, 'icon-opacity', opacity);
            this._map.setLayoutProperty(subId, 'visibility', visibility);
          }
          break;
        }

        if (
          this._model.getSource(params.source)?.type === 'FeatureStoreSource'
        ) {
          // Recompile both store groups in place, keeping z-position.
          const beforeId = this._removeLayerGroup(subIds);
          this._layerSubIds.delete(id);
          this._addFeatureStoreLayerGroups(id, layer, params.source, beforeId);
          break;
        }

        if (Array.isArray(params.symbologyState?.layers) || layer.filters) {
          // Same as OL's _syncGrammarSubLayers: recompile and swap, keep z-position.
          // Filters are baked into the sub-layer specs, so they recompile too.
          const beforeId = this._removeLayerGroup(subIds);
          this._addStyleLayers(
            id,
            params.source,
            layer.visible ?? true,
            opacity,
            params.symbologyState as IGrammarSymbologyState,
            layer.filters,
            this._vectorSourceLayers.get(params.source),
            beforeId,
          );
        } else {
          for (const subId of subIds) {
            const type = this._map.getLayer(subId)
              ?.type as MapLibreSubLayerType;
            if (!type) {
              continue;
            }
            this._map.setPaintProperty(subId, `${type}-opacity`, opacity);
            if (type === 'circle') {
              this._map.setPaintProperty(
                subId,
                'circle-stroke-opacity',
                opacity,
              );
            }
            this._map.setLayoutProperty(subId, 'visibility', visibility);
          }
        }
        break;
      }

      case 'GeoZarrLayer': {
        const layerParameters = layer.parameters as IGeoZarrLayer;
        const zarrLayer = this._zarrLayers.get(id);
        const zarrState = this._zarrLayerStates.get(id);

        if (zarrLayer && zarrState) {
          zarrLayer.setOpacity(layerParameters.opacity ?? 1);
          const symbology = zarrSymbologyOptions(
            layerParameters.symbologyState,
            zarrState.bandNames,
          );

          const bandName = symbology.bandName ?? zarrState.options.variable;
          if (bandName !== zarrState.currentBandName) {
            const previousBandName = zarrState.currentBandName;
            zarrState.currentBandName = bandName;
            void zarrLayer.setVariable(bandName).catch((error: unknown) => {
              if (zarrState.currentBandName === bandName) {
                zarrState.currentBandName = previousBandName;
              }
              const message =
                error instanceof Error ? error.message : String(error);
              this._log(
                'warning',
                `MapLibreAdapter: could not switch GeoZarr band for "${id}": ${message}`,
              );
            });
          }

          zarrLayer.setClim(symbology.clim ?? zarrState.options.clim);
          zarrLayer.setColormap(
            symbology.colormap ??
              (symbology.rampName
                ? colormapForRampName(symbology.rampName)
                : undefined) ??
              zarrState.options.colormap,
          );
        }

        this._map.setLayoutProperty(id, 'visibility', visibility);
        break;
      }

      default:
        return;
    }

    this._layerVisibility.set(id, layer.visible ?? true);
  }

  async updateLayers(layerIds: string[]): Promise<void> {
    for (
      let targetLayerPosition = 0;
      targetLayerPosition < layerIds.length;
      targetLayerPosition++
    ) {
      const layerId = layerIds[targetLayerPosition];
      const layer = this._model.getLayers()[layerId];

      if (this._loadingLayers.has(layerId)) {
        continue;
      }

      const sourceId = layer.parameters?.source;
      const source = sourceId ? this._model.getSources()[sourceId] : undefined;

      if (sourceId) {
        if (source && !this._map.getSource(sourceId)) {
          await this.addSource(sourceId, source);
        }
      }

      if (!this._layerSubIds.has(layerId)) {
        await this.addLayer(layerId, layer, targetLayerPosition);
      }
    }

    // Remove layers that are no longer in the `layerIds` list.
    const target = new Set(layerIds);
    for (const id of this._layerSubIds.keys()) {
      if (!target.has(id) && !this._loadingLayers.has(id)) {
        this.removeLayer(id);
      }
    }

    this._layerOrder = [...layerIds];
    this._applyLayerOrder();
    this._syncDeckOverlay();

    if (
      this._pendingZoomLayerId &&
      this._layerSubIds.has(this._pendingZoomLayerId)
    ) {
      const pendingId = this._pendingZoomLayerId;
      this._pendingZoomLayerId = null;
      this.onZoomToPosition(pendingId);
    }
  }

  private _syncDeckOverlay(): void {
    this._deckOverlay?.syncLayers(this._layerOrder);
  }

  private _mountControl(control: IControl): void {
    if (this._controlsTarget) {
      this._controlsTarget.appendChild(control.onAdd(this._map));
    } else {
      this._map.addControl(control);
    }
  }

  private _unmountControl(control: IControl): void {
    if (this._controlsTarget) {
      control.onRemove(this._map);
    } else {
      this._map.removeControl(control);
    }
  }

  private _insertIntoLayerOrder(id: string, index?: number): void {
    const existing = this._layerOrder.indexOf(id);
    if (existing !== -1) {
      this._layerOrder.splice(existing, 1);
    }
    if (index === undefined || index >= this._layerOrder.length) {
      this._layerOrder.push(id);
    } else {
      this._layerOrder.splice(index, 0, id);
    }
  }

  private _applyLayerOrder(): void {
    const desired = this._layerOrder
      .flatMap((layerId) => this._layerSubIds.get(layerId) ?? [])
      .filter((subId) => this._map.getLayer(subId));

    if (desired.length > 0) {
      const wanted = new Set(desired);
      const current = this._map
        .getStyle()
        .layers.map((styleLayer) => styleLayer.id)
        .filter((styleId) => wanted.has(styleId));
      let start = 0;

      while (start < desired.length && current[start] === desired[start]) {
        start++;
      }

      if (start < desired.length) {
        for (const subId of desired.slice(start)) {
          this._map.moveLayer(subId);
        }
      }
    }

    if (this._map.getLayer(LOCATION_ACCURACY_ID)) {
      this._map.moveLayer(LOCATION_ACCURACY_ID);
    }

    // 🍝 bug fix for the layer-order bug fix: moveLayer leaves Terra Draw under the basemap
    this._raiseTerraDrawLayers();
    this._placeComparisonClips();
  }

  private _raiseTerraDrawLayers(): void {
    for (const layer of this._map.getStyle().layers) {
      if (layer.id.startsWith('td-')) {
        this._map.moveLayer(layer.id);
      }
    }
  }

  /**
   * Id of the internal DEM source used for terrain.
   */
  private _terrainSourceIdFor(sourceId: string): string {
    return `${sourceId}__terrain`;
  }

  /**
   * Enables or disables 3D terrain. MapLibre supports a single terrain per
   * map, so enabling a second terrain layer replaces the first.
   */
  private _applyTerrain(
    layerId: string,
    sourceId: string,
    exaggeration: number,
    visible: boolean,
  ): void {
    if (!visible) {
      if (this._terrainLayerId === layerId) {
        this._clearTerrain();
      }
      return;
    }

    if (this._terrainLayerId && this._terrainLayerId !== layerId) {
      this._log(
        'warning',
        `MapLibre supports one terrain at a time; "${layerId}" replaces "${this._terrainLayerId}".`,
      );
    }

    const terrainSourceId = this._terrainSourceIdFor(sourceId);
    if (!this._map.getSource(terrainSourceId)) {
      const spec = this._map.getStyle().sources[sourceId];
      if (!spec) {
        this._log(
          'error',
          `MapLibreAdapter: DEM source "${sourceId}" not found for terrain "${layerId}".`,
        );
        return;
      }
      this._map.addSource(terrainSourceId, {
        ...spec,
      } as RasterDEMSourceSpecification);
    }

    const wasActive = this._terrainLayerId === layerId;
    this._map.setTerrain({ source: terrainSourceId, exaggeration });
    this._terrainLayerId = layerId;

    // Terrain looks flat from straight above, so tilt when first enabled,
    // unless a camera move (e.g. a story segment) is already running.
    if (!wasActive && this._map.getPitch() === 0 && !this._map.isMoving()) {
      this._map.easeTo({ pitch: 60, duration: 800 });
    }
  }

  private _clearTerrain(): void {
    this._map.setTerrain(null);
    this._terrainLayerId = null;
  }

  getZoom(): number {
    return this._map.getZoom();
  }

  getViewportId(): string {
    return this._map.getContainer().id;
  }

  getProjection(): IMapProjection {
    return { code: 'EPSG:3857', units: 'm' };
  }

  private _onMapViewChanged = (
    _sender: IJupyterGISModel,
    state: IJGISUIState,
  ): void => {
    this._applyMapView(state.mapView);
  };

  /**
   * Switches the MapLibre view between mercator and globe. Coordinates stay
   * EPSG:3857. The deck.gl overlay follows this projection.
   */
  private _applyMapView(mode: IJGISUIState['mapView']): void {
    const next = mode === 'globe' ? 'globe' : 'mercator';
    if (this._map.getProjection()?.type === next) {
      return;
    }
    this._map.setProjection({ type: next });
  }

  setProjection(code: string): IMapProjection | undefined {
    if (code !== 'EPSG:3857') {
      this._log(
        'warning',
        `MapLibre adapter expects EPSG:3857 map coordinates; received ${code}.`,
      );
    }
    return undefined;
  }

  getPixelFromCoordinate(coordinate: number[]): MLCoordinates {
    const point = this._map.project([coordinate[0], coordinate[1]]);
    return [point.x, point.y];
  }

  /** MapLibre always renders in Web Mercator, so `coordinate` here is
   * already [lng, lat] on the map's own terms; `projection` is accepted
   * for interface parity with OpenLayersAdapter and ignored. */
  toLonLat(coordinate: number[]): number[] {
    return coordinate;
  }

  flyToPosition(
    center: JgisCoordinates,
    zoom: number,
    duration = 1000,
    transitionType?: 'linear' | 'immediate' | 'smooth',
    pitch?: number,
    bearing?: number,
  ): void {
    const targetCenter: MLCoordinates = [center.x, center.y];
    const angles = {
      ...(pitch == null ? {} : { pitch }),
      ...(bearing == null ? {} : { bearing }),
    };

    // Animated moves keep the center elevation frozen unless `freezeElevation`
    // is set, and it can be stale (often 0) before the terrain tiles load,
    // which aims the camera into the ground. Correct it once they have loaded.
    if (this._map.getTerrain()) {
      this._map.once('idle', () => {
        const elevation = this._map.queryTerrainElevation(
          this._map.getCenter(),
        );
        if (elevation !== null) {
          this._map.jumpTo({ elevation });
        }
      });
    }

    if (transitionType === 'linear') {
      this._map.easeTo({
        center: targetCenter,
        zoom,
        ...angles,
        duration,
        easing: (t) => t,
        freezeElevation: true,
      });
      return;
    }

    if (transitionType === 'smooth') {
      this._map.flyTo({
        center: targetCenter,
        zoom,
        ...angles,
        duration,
        curve: 1.8,
        freezeElevation: true,
      });
      return;
    }

    this._map.jumpTo({ center: targetCenter, zoom, ...angles });
  }

  moveToPosition(center: JgisCoordinates, zoom: number, duration = 1000): void {
    this._map.easeTo({ center: [center.x, center.y], zoom, duration });
  }

  applyOptions(
    options: IJGISOptions,
  ): { code: string; units: string } | undefined {
    const { projection, latitude, longitude, zoom, bearing, pitch } = options;

    if (projection !== undefined && projection !== 'EPSG:3857') {
      this._log(
        'warning',
        `MapLibre adapter expects EPSG:3857 map coordinates; received ${projection}.`,
      );
    }

    this._map.jumpTo({
      center: [longitude ?? 0, latitude ?? 0],
      zoom: zoom ?? 0,
      bearing: bearing ?? 0,
      pitch: pitch ?? 0,
    });

    return undefined;
  }

  updateClientPointerPositions(
    clientPointers: Record<number, ClientPointer>,
  ): Record<number, ClientPointer> {
    const updated = { ...clientPointers };

    Object.entries(updated).forEach(([clientId, pointer]) => {
      const point = this._map.project([
        pointer.lonLat.longitude,
        pointer.lonLat.latitude,
      ]);
      updated[Number(clientId)] = {
        ...pointer,
        coordinates: { x: point.x, y: point.y },
      };
    });

    return updated;
  }

  setZoomButtonsEnabled(enabled: boolean): void {
    if (!enabled && this._navigationControl) {
      this._unmountControl(this._navigationControl);
      this._navigationControl = undefined;
      return;
    }
    if (enabled && !this._navigationControl) {
      this._navigationControl = new NavigationControl({
        showCompass: true,
        visualizePitch: true,
      });
      this._mountControl(this._navigationControl);
    }
  }

  setNavigationEnabled(enabled: boolean): void {
    const handlers: Array<keyof MlMap> = [
      'dragPan',
      'dragRotate',
      'scrollZoom',
      'boxZoom',
      'keyboard',
      'doubleClickZoom',
      'touchZoomRotate',
      'touchPitch',
    ];
    handlers.forEach((name) => {
      const handler = this._map[name] as unknown as {
        enable: () => void;
        disable: () => void;
      };
      enabled && !this._inPresentationMode
        ? handler.enable()
        : handler.disable();
    });
  }

  enterPresentationMode(): void {
    this._inPresentationMode = true;
    this.setNavigationEnabled(false);
    if (this._navigationControl) {
      this._presentationHadNavigationControl = true;
      this._unmountControl(this._navigationControl);
    }
  }

  exitPresentationMode(): void {
    this._inPresentationMode = false;
    this.setNavigationEnabled(true);
    if (this._presentationHadNavigationControl && this._navigationControl) {
      this._mountControl(this._navigationControl);
      this._presentationHadNavigationControl = false;
    }
  }

  registerMap(path?: string): void {
    if (window.jupytergisMaps === undefined) {
      return;
    }
    const base = path || 'unsaved';
    let key = base;
    for (let n = 2; window.jupytergisMaps[key] !== undefined; n++) {
      key = `${base}#${n}`;
    }
    window.jupytergisMaps[key] = this._map;
    this._mapKey = key;
    this._map.getContainer().setAttribute('data-jgis-map', key);
  }

  unregisterMap(): void {
    if (window.jupytergisMaps === undefined || this._mapKey === undefined) {
      return;
    }
    delete window.jupytergisMaps[this._mapKey];
    this._map.getContainer().removeAttribute('data-jgis-map');
    this._mapKey = undefined;
  }

  onZoomToPosition(id: string): void {
    // Check if the id is an annotation, same as OpenLayersAdapter.
    const annotation = this._model.annotationModel?.getAnnotation(id);
    if (annotation) {
      this.flyToPosition(annotation.position, annotation.zoom);
      return;
    }

    const layer = this._model.getLayer(id);
    if (layer?.type === 'StorySegmentLayer') {
      const { latitude, longitude, zoom, transition, pitch, bearing } =
        layer.parameters as IStorySegmentLayer;
      this.flyToPosition(
        { x: longitude, y: latitude },
        zoom,
        (transition.time ?? 1) * 1000,
        transition.type,
        pitch,
        bearing,
      );
      return;
    }

    if (!this._layerSubIds.has(id)) {
      // retry until the layer is loaded
      this._pendingZoomLayerId = id;
      return;
    }

    this._fitViewToExtent(this._computeExtentForLayer(id), id);
  }

  convertFeatureToMs(args: string): void {
    const json = JSON.parse(args);
    const { id: layerId, selectedFeature } = json;

    const sourceId = this._sourceIdForLayer(layerId);
    if (!sourceId) {
      return;
    }

    const data = this._geojsonData.get(sourceId);
    if (!data) {
      return;
    }

    const features = this._featuresFromGeoJson(data);

    features.forEach((feature) => {
      if (!feature.properties) {
        feature.properties = {};
      }
      const time = feature.properties[selectedFeature];
      const parsedTime = typeof time === 'string' ? Date.parse(time) : time;
      feature.properties[`${selectedFeature}ms`] = parsedTime;
    });

    const source = this._map.getSource(sourceId) as GeoJSONSource;
    void source?.setData(data);
  }

  /**
   * Computes the source id for a layer.
   */
  private _sourceIdForLayer(layerId: string): string | undefined {
    const layer = this._model.getLayer(layerId);
    return layer?.parameters?.source;
  }

  /**
   * Computes the extent for a layer.
   */
  private _computeExtentForLayer(layerId: string): number[] | undefined {
    const sourceId = this._sourceIdForLayer(layerId);
    if (!sourceId) {
      return undefined;
    }

    const source = this._model.getSource(sourceId);
    return this._computeExtentForSource(sourceId, source?.type);
  }

  /* GeoJSON sources contain feature data, so their extent can be computed
   * from the features. Raster and vector tile sources only provide tile URLs,
   * so MapLibre does not expose dataset bounds for them; use the world extent
   * as a fallback until source bounds are supported.
   */

  private _computeExtentForSource(
    sourceId: string,
    sourceType?: string,
  ): number[] | undefined {
    switch (sourceType) {
      case 'GeoJSONSource':
      case 'ShapefileSource':
      case 'FeatureStoreSource':
      case 'GeoPackageVectorSource':
        return this._computeGeoJsonExtent(sourceId);

      case 'GeoParquetSource':
        return (
          this._sourceBounds.get(sourceId) ??
          this._computeGeoJsonExtent(sourceId)
        );

      case 'RasterSource':
      case 'WmsTileSource':
      case 'VectorTileSource':
        return [...WORLD_EXTENT];

      case 'MarkerSource': {
        const coords = (
          this._model.getSource(sourceId)?.parameters as
            | IMarkerSource
            | undefined
        )?.feature?.coords;
        if (!coords) {
          return undefined;
        }
        // A point has no size; pad it so "zoom to layer" lands on a sensible
        // zoom instead of the maximum.
        const pad = 0.01;
        return [
          coords[0] - pad,
          coords[1] - pad,
          coords[0] + pad,
          coords[1] + pad,
        ];
      }

      case 'GeoTiffSource':
      case 'PolygonSource':
      case 'ImageSource': {
        // GeoTIFF: TileJSON bounds. Polygon/Image: computed when the source loaded.
        const bounds = this._sourceBounds.get(sourceId);
        return bounds ? [...bounds] : undefined;
      }

      default:
        return undefined;
    }
  }

  private _cacheImageSourceBounds(sourceId: string): void {
    const coordinates = (
      this._model.getSource(sourceId)?.parameters as IImageSource | undefined
    )?.coordinates;
    if (!coordinates?.length) {
      this._sourceBounds.delete(sourceId);
      return;
    }

    const left = Math.min(...coordinates.map((c) => c[0]));
    const bottom = Math.min(...coordinates.map((c) => c[1]));
    const right = Math.max(...coordinates.map((c) => c[0]));
    const top = Math.max(...coordinates.map((c) => c[1]));
    this._sourceBounds.set(sourceId, [left, bottom, right, top]);
  }

  private _cacheNativeParquetBounds(sourceId: string): void {
    const native = this._deckOverlay?.getNativeParquet(sourceId);
    if (!native) {
      return;
    }

    const extent = extentFromNativeParquet(native);
    if (extent) {
      this._sourceBounds.set(sourceId, extent);
    } else {
      this._sourceBounds.delete(sourceId);
    }
  }

  /** Cache lng/lat extent for a loaded PolygonSource into `_sourceBounds`. */
  private _cachePolygonSourceBounds(sourceId: string): void {
    const params = this._model.getSource(sourceId)?.parameters as
      | IPolygonSource
      | undefined;
    const extent = computePolygonRecordsExtent(
      this._deckOverlay?.getJsonRecords(sourceId),
      params?.polygonField,
    );

    if (extent) {
      this._sourceBounds.set(sourceId, extent);
    } else {
      this._sourceBounds.delete(sourceId);
    }
  }

  /** Extent of a cached GeoJSON source's features, in lng/lat degrees. */
  private _computeGeoJsonExtent(sourceId: string): number[] | undefined {
    const data = this._geojsonData.get(sourceId);
    if (!data) {
      return undefined;
    }

    return this._computeGeometriesExtent(
      this._featuresFromGeoJson(data).map((feature) => feature.geometry),
    );
  }

  private _computeGeometriesExtent(
    geometries: (Geometry | null | undefined)[],
  ): number[] | undefined {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    const visitCoords = (coords: any): void => {
      if (typeof coords[0] === 'number') {
        const [x, y] = coords;
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
        return;
      }
      coords.forEach(visitCoords);
    };

    const visitGeometry = (geometry: Geometry | null | undefined): void => {
      if (!geometry) {
        return;
      }
      if (geometry.type === 'GeometryCollection') {
        geometry.geometries.forEach(visitGeometry);
        return;
      }
      visitCoords((geometry as any).coordinates);
    };

    geometries.forEach(visitGeometry);

    const extent = [minX, minY, maxX, maxY];
    return isValidExtent(extent) ? extent : undefined;
  }

  private _featuresFromGeoJson(
    data: GeoJSONFeature | FeatureCollection,
  ): GeoJSONFeature[] {
    if (data.type === 'FeatureCollection') {
      return data.features;
    }
    if (data.type === 'Feature') {
      return [data];
    }
    return [];
  }

  /**
   * Fits the view to an extent.
   */
  private _fitViewToExtent(
    extent: number[] | undefined,
    layerId: string,
    options: { duration?: number; padding?: number } = {},
  ): void {
    if (!isValidExtent(extent)) {
      this._log('warning', `Layer ${layerId} extent is not valid.`);
      return;
    }

    this._map.fitBounds(this._toLngLatBounds(extent), {
      duration: options.duration ?? 500,
      padding: options.padding ?? 40,
      maxZoom: 16,
    });
  }

  /**
   * Computes the zoom level from an extent.
   */
  private _computeZoomFromExtent(extent: number[]): number | null {
    if (!this._map || !isValidExtent(extent)) {
      this._log('warning', 'Extent is not valid.');
      return null;
    }

    const camera = this._map.cameraForBounds(this._toLngLatBounds(extent));
    return camera?.zoom ?? this._map.getZoom() ?? null;
  }

  private _toLngLatBounds(extent: number[]): LngLatBoundsLike {
    return [
      [extent[0], extent[1]],
      [extent[2], extent[3]],
    ];
  }

  private _trackSourceExtZoom(sourceId: string, sourceType?: string): void {
    const extent = this._computeExtentForSource(sourceId, sourceType);
    if (!isValidExtent(extent)) {
      this._log('warning', `Source ${sourceId} extent is not valid to track.`);
      return;
    }

    const zoom = this._computeZoomFromExtent(extent);
    if (zoom === null) {
      return;
    }

    const view: IViewState[string] = { extent, zoom };
    this._model.updateLayerViewState(sourceId, view);
  }

  /**
   * Track layer's extent and zoom in model's view state
   */
  private _trackLayerViewState(layerId: string): void {
    const extent = this._computeExtentForLayer(layerId);
    if (!isValidExtent(extent)) {
      this._log('warning', `Layer ${layerId} extent is not valid to track.`);
      return;
    }

    const zoom = this._computeZoomFromExtent(extent);
    if (zoom === null) {
      return;
    }

    const view: IViewState[string] = { extent, zoom };
    this._model.updateLayerViewState(layerId, view);
  }

  /**
   * Clip the first compared layer to the left of a vertical divider and the
   * second to the right.
   *
   * MapLibre draws every layer into one canvas, so each compared layer is
   * wrapped in scissor layers instead.
   */
  setLayerComparison(comparison: IMapLayerComparison | null): void {
    const layersChanged =
      comparison?.layers.join() !== this._comparison?.layers.join();
    this._comparison = comparison;
    if (layersChanged) {
      this._placeComparisonClips();
    }
    this._map.triggerRepaint();
  }

  private _placeComparisonClips(): void {
    for (const side of ['left', 'right']) {
      for (const part of ['start', 'end', 'reset']) {
        if (this._map.getLayer(`jgis-${side}-clip-${part}`)) {
          this._map.removeLayer(`jgis-${side}-clip-${part}`);
        }
      }
    }

    this._comparison?.layers.forEach((layerId, index) => {
      const order = this._map.getLayersOrder();
      const positions = (this._layerSubIds.get(layerId) ?? [])
        .map((subId) => order.indexOf(subId))
        .filter((position) => position >= 0);
      if (!positions.length) {
        return;
      }

      const side = index === 0 ? 'left' : 'right';
      const start = scissorLayer(`jgis-${side}-clip-start`, (gl) => {
        // Terrain draws layers into tile textures first, where the box would
        // cut them in the wrong place.
        if (this._map.getTerrain()) {
          this._notImplemented('setLayerComparison with 3D terrain');
          return null;
        }
        const position = this._comparison?.position ?? 0;
        const split = Math.round(
          Math.min(1, Math.max(0, position)) * gl.drawingBufferWidth,
        );
        return index === 0
          ? [0, 0, split, gl.drawingBufferHeight]
          : [split, 0, gl.drawingBufferWidth - split, gl.drawingBufferHeight];
      });
      const end = scissorLayer(`jgis-${side}-clip-end`, () => null);
      const above = order[Math.max(...positions) + 1];

      this._map.addLayer(start, order[Math.min(...positions)]);
      this._map.addLayer(end, above);

      // MapLibre keeps a source's tile masks until a layer of another source
      // draws its own, and masks drawn inside the scissor box would hide the
      // next layer of the same source outside of it.
      if (!this._map.getSource('jgis-clip-reset')) {
        this._map.addSource('jgis-clip-reset', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        });
      }
      this._map.addLayer(
        {
          id: `jgis-${side}-clip-reset`,
          type: 'line',
          source: 'jgis-clip-reset',
        },
        above,
      );
    });
  }

  handleLocationIndicatorToggled(uiState: IJGISUIState): void {
    const active = Boolean(uiState.locationIndicatorActive);
    if (active === this._locationIndicatorActive) {
      return;
    }
    this._locationIndicatorActive = active;
    if (active) {
      this.startLocationIndicator();
    } else {
      this.stopLocationIndicator();
    }
  }

  flyToGeometry(geometry: Geometry): void {
    const extent = this._computeGeometriesExtent([geometry]);
    if (!extent) {
      this._log(
        'warning',
        `Invalid geometry for flyToGeometry: ${JSON.stringify(geometry)}`,
      );
      return;
    }

    this._map.fitBounds(this._toLngLatBounds(extent), {
      padding: 50,
      duration: 1000,
      maxZoom: 16,
    });
  }

  highlightFeatureOnMap(featureOrGeometry: GeoJSONFeature | Geometry): void {
    const feature: GeoJSONFeature =
      featureOrGeometry.type === 'Feature'
        ? featureOrGeometry
        : { type: 'Feature', geometry: featureOrGeometry, properties: {} };

    if (!feature.geometry) {
      this._log('warning', 'No geometry found in feature to highlight');
      return;
    }
    this._getHighlight().set([feature]);
  }

  handleGeolocationChanged(newPosition: JgisCoordinates): void {
    this.flyToPosition(newPosition, this._map.getZoom());
  }

  startLocationIndicator(): void {
    this._geolocationWatchId ??= navigator.geolocation.watchPosition(
      ({ coords }) => this._showLocation(coords),
      (err) => {
        console.warn(`Geolocation error (${err.code}): ${err.message}`);
        this._model.setUIState({ locationIndicatorActive: false });
      },
      { enableHighAccuracy: true, timeout: 5000, maximumAge: Infinity },
    );
  }

  stopLocationIndicator(): void {
    if (this._geolocationWatchId !== undefined) {
      navigator.geolocation.clearWatch(this._geolocationWatchId);
      this._geolocationWatchId = undefined;
    }
    this._locationMarker?.remove();
    this._locationMarker = undefined;
    if (this._map.getLayer(LOCATION_ACCURACY_ID)) {
      this._map.removeLayer(LOCATION_ACCURACY_ID);
      this._map.removeSource(LOCATION_ACCURACY_ID);
    }
  }

  private _showLocation({
    longitude,
    latitude,
    accuracy,
  }: GeolocationCoordinates): void {
    const data: GeoJSONFeature = {
      type: 'Feature',
      geometry: {
        type: 'Polygon',
        coordinates: circular([longitude, latitude], accuracy).getCoordinates(),
      },
      properties: {},
    };
    const source = this._map.getSource(LOCATION_ACCURACY_ID) as
      | GeoJSONSource
      | undefined;
    if (source) {
      void source.setData(data);
    } else {
      this._map.addSource(LOCATION_ACCURACY_ID, { type: 'geojson', data });
      this._map.addLayer({
        id: LOCATION_ACCURACY_ID,
        type: 'fill',
        source: LOCATION_ACCURACY_ID,
        paint: { 'fill-color': 'rgba(135, 206, 250, 0.5)' },
      });
    }

    if (this._locationMarker) {
      this._locationMarker.setLngLat([longitude, latitude]);
    } else {
      const icon = document.createElement('img');
      icon.src = locationIndicatorSrc;
      this._locationMarker = new Marker({ element: icon })
        .setLngLat([longitude, latitude])
        .addTo(this._map);
    }
  }

  computeFeatureFloaterPosition(
    feature: IIdentifiedFeature,
  ): { x: number; y: number } | undefined {
    this._notImplemented('computeFeatureFloaterPosition', feature);
    return undefined;
  }

  handleDrawModeChanged(isDrawing: boolean): void {
    if (isDrawing) {
      this._drawTool.start();
      this._map.setRenderWorldCopies(false);

      return;
    }

    this._map.setRenderWorldCopies(true);
  }

  clearHighlightIfNotIdentifying(): void {
    if (this._model.currentMode !== 'identifying') {
      this._highlight?.clear();
    }
  }

  get drawTool(): IDrawToolAdapter {
    return this._drawTool;
  }

  onFeatureStoresChanged = (): void => {
    for (const entry of this._featureStoreSources.values()) {
      const collection = featureStoreToCollection(
        this._model.getFeatureStoreFeatures(entry.storeId),
      );
      this._geojsonData.set(entry.sourceId, collection);

      const overlaySource = this._map.getSource(entry.sourceId);
      if (overlaySource?.type === 'geojson') {
        void (overlaySource as GeoJSONSource).setData(collection);
      }

      this._refreshBaselineTombstones(entry);
    }
  };

  /** Rebuild the baseline group in place so tombstoned ids swap their
   * normal style for the pending-delete highlight. */
  private _refreshBaselineTombstones(entry: IFeatureStoreSourceEntry): void {
    const baselineSourceId = entry.baselineSourceId;
    if (!baselineSourceId) {
      return;
    }

    const layerId = this._sourceToLayerMap.get(entry.sourceId);
    const layer = layerId ? this._model.getLayer(layerId) : undefined;
    if (!layerId || !layer) {
      return;
    }

    const baselineSubIds = this._map
      .getStyle()
      .layers.filter(
        (l) => 'source' in l && (l as any).source === baselineSourceId,
      )
      .map((l) => l.id);

    if (baselineSubIds.length === 0) {
      return;
    }

    const beforeId = this._removeLayerGroup(baselineSubIds);
    this._layerSubIds.set(
      layerId,
      (this._layerSubIds.get(layerId) ?? []).filter(
        (subId) => !baselineSubIds.includes(subId),
      ),
    );

    this._addFeatureStoreBaselineGroup(
      layerId,
      layer,
      baselineSourceId,
      beforeId,
    );
  }

  private _removeLayerGroup(subIds: string[]): string | undefined {
    const styleLayerIds = this._map.getStyle().layers.map((l) => l.id);
    const beforeId =
      styleLayerIds[styleLayerIds.indexOf(subIds[subIds.length - 1]) + 1];

    for (const subId of subIds) {
      this._map.removeLayer(subId);
    }

    return beforeId;
  }

  get supportedFeatures() {
    return MAPLIBRE_FEATURES;
  }
  private _notImplemented(name: string, ...args: unknown[]): void {
    if (this._warnedOnce.has(name)) {
      return;
    }
    this._warnedOnce.add(name);
    this._log('warning', `MapLibreAdapter.${name} is not implemented yet.`);
    // eslint-disable-next-line no-console
    if (args.length) {
      console.debug(`MapLibreAdapter.${name} args:`, ...args);
    }
  }

  private _log(
    level: 'debug' | 'info' | 'warning' | 'error' | 'critical',
    message: string,
  ): void {
    if (level === 'error' || level === 'critical') {
      // eslint-disable-next-line no-console
      console.error(message);
    } else if (level === 'warning') {
      // eslint-disable-next-line no-console
      console.warn(message);
    } else {
      // eslint-disable-next-line no-console
      console.log(message);
    }

    this._loggerRegistry
      ?.getLogger(this._model.filePath)
      .log({ type: 'text', level, data: message });
  }

  private _map: MlMap;
  private _model: IJupyterGISModel;
  private _deckOverlay?: DeckOverlayHost;
  private _mainViewId?: string;
  private _drawTool: MapLibreDrawToolController;
  private _mapKey?: string;
  private _loggerRegistry?: ILoggerRegistry;
  private _navigationControl?: NavigationControl;
  private _presentationHadNavigationControl = false;
  private _inPresentationMode = false;
  private _layerVisibility = new Map<string, boolean>();
  private _loadingLayers: Set<string>;
  private _settledLayers = new Set<string>();
  private _pendingSourceAdds = new Map<string, Promise<void>>();
  private _lastPointerCoord: MLCoordinates | null = null;
  private _sourceToLayerMap = new Map<string, string>();
  private _sourceUpdates = new Map<string, Promise<void>>();
  private _sourceBounds = new Map<string, number[]>();
  private _sourceErrors = new Map<string, string>();
  private _vectorSourceLayers = new Map<string, string[]>();
  private _sourcesWithData = new Set<string>();
  private _objectUrls = new Map<string, string[]>();
  private _cogSources = new Map<string, ICogSourceInfo>();
  private _openEOTiles = new Map<string, string>();
  private _zarrLayers = new Map<string, ZarrLayer>();
  private _zarrLayerStates = new Map<string, IZarrLayerState>();
  private _geojsonData = new Map<string, GeoJSONFeature | FeatureCollection>();
  private _featureStoreSources = new Map<string, IFeatureStoreSourceEntry>();
  private _terrainLayerId: string | null = null;
  private _layerSubIds = new Map<string, string[]>();
  private _layerOrder: string[] = [];
  private _comparison: IMapLayerComparison | null = null;
  private _pendingZoomLayerId: string | null = null;
  private _warnedOnce = new Set<string>();
  private _callbacks?: IMapAdapterOptions['callbacks'];
  private _controlsTarget?: HTMLElement;
  private _scaleControl?: ScaleControl;
  private _highlight?: MapLibreHighlight;
  private _locationIndicatorActive = false;
  private _geolocationWatchId?: number;
  private _locationMarker?: Marker;
  private _fullscreenControl?: FullscreenControl;
  private _sourceDataHandlers = new Map<
    string,
    (e: MapSourceDataEvent) => void
  >();
}
