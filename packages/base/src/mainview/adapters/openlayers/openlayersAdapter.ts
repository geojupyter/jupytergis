import { faCrosshairs } from '@fortawesome/free-solid-svg-icons';
import {
  IJGISLayer,
  IJGISSource,
  IMarkerSource,
  IGeoParquetSource,
  IGeoZarrSource,
  IGeoTiffSource,
  IImageSource,
  IShapefileSource,
  IOpenEOTileSource,
  IVectorTileSource,
  IRasterDemSource,
  IRasterSource,
  IWmsTileSource,
  IViewState,
  IRasterLayer,
  IVectorLayer,
  IGrammarSymbologyState,
  IHillshadeLayer,
  IImageLayer,
  IOpenEOTileLayer,
  IGeoTiffLayer,
  IGeoZarrLayer,
  IJGISFilterItem,
  IJGISOptions,
  IStacLayer,
  IJupyterGISModel,
  IStorySegmentLayer,
  IVectorTileLayer,
  IDict,
  IIdentifiedFeatureEntry,
  IJGISUIState,
  JgisCoordinates,
  IIdentifiedFeature,
  IFeatureStoreSource,
  buildFeatureStoreTileUrlTemplate,
} from '@jupytergis/schema';
import { ILoggerRegistry } from '@jupyterlab/logconsole';
import { ServerConnection } from '@jupyterlab/services';
import { UUID } from '@lumino/coreutils';
import { Feature as GeoJSONFeature, Geometry } from 'geojson';
import {
  Collection,
  Feature,
  Geolocation,
  getUid,
  MapBrowserEvent,
  Map as OlMap,
  VectorTile,
  View,
} from 'ol';
//@ts-expect-error no types for ol-pmtiles
import { PMTilesRasterSource, PMTilesVectorSource } from 'ol-pmtiles';
import StacLayer from 'ol-stac';
import { asArray } from 'ol/color';
import { Control, FullScreen, Rotate, ScaleLine, Zoom } from 'ol/control';
import { Coordinate } from 'ol/coordinate';
import { linear } from 'ol/easing';
import type { EventsKey } from 'ol/events';
import { singleClick } from 'ol/events/condition';
import { getCenter } from 'ol/extent';
import { FeatureLike } from 'ol/Feature';
import { GeoJSON, MVT } from 'ol/format';
import FeatureFormat from 'ol/format/Feature';
import { GeolocationError } from 'ol/Geolocation';
import { Geometry as OLGeometry, Point } from 'ol/geom';
import ImageTile from 'ol/ImageTile';
import {
  DoubleClickZoom,
  DragAndDrop,
  DragPan,
  DragRotate,
  DragZoom,
  Interaction,
  KeyboardPan,
  KeyboardZoom,
  MouseWheelZoom,
  PinchRotate,
  PinchZoom,
  Select,
} from 'ol/interaction';
import { defaults } from 'ol/interaction/defaults';
import {
  Image as ImageLayer,
  Layer,
  Vector as VectorLayer,
  VectorImage as VectorImageLayer,
  VectorTile as VectorTileLayer,
  WebGLTile as RasterLayer,
} from 'ol/layer';
import LayerGroup from 'ol/layer/Group';
import TileLayer from 'ol/layer/Tile';
import { toDegrees, toRadians } from 'ol/math';
import { unByKey } from 'ol/Observable';
import {
  fromLonLat,
  get as getProjection,
  getPointResolution,
  toLonLat,
  transform,
  transformExtent,
} from 'ol/proj';
import { register } from 'ol/proj/proj4.js';
import RenderFeature, { toGeometry } from 'ol/render/Feature';
import {
  GeoTIFF as GeoTIFFSource,
  ImageTile as ImageTileSource,
  Source,
  TileWMS as TileWMSSource,
  Vector as VectorSource,
  VectorTile as VectorTileSource,
  XYZ as XYZSource,
} from 'ol/source';
import GeoZarr from 'ol/source/GeoZarr';
import Static from 'ol/source/ImageStatic';
import TileSource, { TileSourceEvent } from 'ol/source/Tile';
import { Fill, Icon, Style } from 'ol/style';
import { Rule } from 'ol/style/flat';
import TileState from 'ol/TileState';
import projcodes from 'proj-codes';
import proj4 from 'proj4';

import type { IDrawToolAdapter } from '@/src/features/draw-tool';
import { OpenLayersDrawToolController } from '@/src/features/draw-tool/open-layers/openLayersDrawToolController';
import {
  ensureHighlightLayer,
  buildHighlightStyle,
} from '@/src/features/identify/utils/highlightLayer';
import { DEFAULT_FLAT_STYLE } from '@/src/features/layers/symbology/styleBuilder';
import {
  buildZarrColorStyle,
  getBandInfoFromZarr,
  getDefaultRGBBands,
  IZarrBandInfo,
} from '@/src/features/layers/symbology/zarrBandDiscovery';
import { grammarToOLLayer } from '@/src/mainview/adapters/openlayers/grammarToOLLayer';
import {
  extractEncodingFieldValues,
  grammarToOLStyle,
} from '@/src/mainview/adapters/openlayers/grammarToOLStyle';
import { OpenEOTileSource } from '@/src/mainview/adapters/openlayers/openEOTileSource';
import {
  IMapAdapter,
  IMapLayerComparison,
  IMapProjection,
  IMapAdapterCallbacks,
  IMapAdapterOptions,
  VIEWPORT_SYNC_INTERVAL,
} from '@/src/mainview/mapAdapter';
import { markerIcon } from '@/src/shared/icons';
import { maybeProxied } from '@/src/shared/proxy';
import { debounce, getCssVarValue, loadFile, throttle } from '@/src/tools';

import { ClientPointer } from '../../CollaboratorPointers';
import {
  OPENLAYERS_FEATURES,
  getUnsupportedReason,
} from '../../mapAdapterFeatures';
import {
  getZoomExtentForOlLayer,
  hasValidStoryCamera,
  isValidExtent,
  transformExtentToViewProjection,
} from '../../utils/olLayerZoomExtent';

type OlLayerTypes =
  | TileLayer
  | VectorLayer
  | VectorImageLayer
  | VectorTileLayer
  | RasterLayer
  | StacLayer
  | ImageLayer<any>
  | LayerGroup;

type FeatureOrGeometry = GeoJSONFeature | Geometry | OLGeometry;

/**
 * Every layer renders under a class of its own, so that the comparison can clip
 * one without touching its neighbours: OpenLayers shares a canvas between
 * adjacent layers whose class names match.
 */
function comparisonLayerClass(layerId: string): string {
  return `jgis-layer-${layerId}`;
}

function setClipPath(
  viewport: HTMLElement,
  layerId: string,
  clip: string,
): void {
  viewport
    .querySelectorAll<HTMLElement>(`.${comparisonLayerClass(layerId)}`)
    .forEach((element) => {
      if (element.style.clipPath !== clip) {
        element.style.clipPath = clip;
      }
    });
}

/** Highlight tombstoned baseline features that are pending delete. */
function highlightTombstones(rules: Rule[], ids: readonly string[]): Rule[] {
  if (ids.length === 0) {
    return rules;
  }

  const marked = [
    'any',
    ['in', ['get', 'id'], ['literal', ids]],
    ['in', ['get', '_id'], ['literal', ids]],
  ];
  const stroke = getCssVarValue('--jp-error-color1') || '#e67e22';
  const [red, green, blue] = asArray(
    getCssVarValue('--jp-error-color0') || '#e67e22',
  );

  return [
    ...rules,
    {
      filter: marked,
      style: {
        'stroke-color': stroke,
        'stroke-width': 3,
        'stroke-line-dash': [8, 6],
        'fill-color': `rgba(${red}, ${green}, ${blue}, 0.28)`,
        'circle-radius': 9,
        'circle-fill-color': 'none',
        'circle-stroke-color': stroke,
        'circle-stroke-width': 3,
        'circle-stroke-line-dash': [4, 3],
        'z-index': 1,
      },
    },
  ];
}

function tombstoneKey(ids: readonly string[]): string {
  return [...ids].sort().join('\0');
}

/** Tornado uses 599 when the upstream connection fails before an HTTP status. */
const WMS_PROXY_RETRY_STATUS = 599;
const WMS_TILE_MAX_RETRIES = 2;

function loadProxiedWmsTile(
  tile: ImageTile,
  proxyUrl: string,
  attempt = 0,
): void {
  if (tile.getState() !== TileState.LOADING) {
    return;
  }

  void fetch(proxyUrl, { cache: 'no-store' })
    .then(async (response) => {
      if (tile.getState() !== TileState.LOADING) {
        return;
      }

      if (
        response.status === WMS_PROXY_RETRY_STATUS &&
        attempt < WMS_TILE_MAX_RETRIES
      ) {
        window.setTimeout(
          () => loadProxiedWmsTile(tile, proxyUrl, attempt + 1),
          (attempt + 1) * 1000,
        );
        return;
      }

      if (!response.ok) {
        tile.setState(TileState.ERROR);
        return;
      }

      const blob = await response.blob();
      if (tile.getState() !== TileState.LOADING) {
        return;
      }
      const image = tile.getImage() as HTMLImageElement;
      const objectUrl = URL.createObjectURL(blob);
      image.src = objectUrl;
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 5000);
    })
    .catch(() => {
      if (tile.getState() !== TileState.LOADING) {
        return;
      }

      if (attempt < WMS_TILE_MAX_RETRIES) {
        window.setTimeout(
          () => loadProxiedWmsTile(tile, proxyUrl, attempt + 1),
          (attempt + 1) * 1000,
        );
        return;
      }

      tile.setState(TileState.ERROR);
    });
}

const MM_PER_INCH = 25.4;
/** OGC default screen pixel size (mm). Used by OpenLayers ScaleLine. */
const OGC_PIXEL_SIZE_MM = 0.28;
const OGC_SCREEN_DPI = MM_PER_INCH / OGC_PIXEL_SIZE_MM;
const INCHES_PER_METER = 1000 / MM_PER_INCH;

export class OpenLayersAdapter implements IMapAdapter {
  constructor(model: IJupyterGISModel) {
    this._model = model;
    this._loadingLayers = new Set();
    this._drawTool = new OpenLayersDrawToolController({
      getMap: () => this._map,
      getLayer: (layerId) => this.getLayer(layerId),
      getModel: () => this._model,
      getFeatureStoreOverlay: (storeId) =>
        this._featureStoreSources.get(storeId)?.overlay,
      onDrawLayerIdChange: (layerId) =>
        this._callbacks?.onDrawLayerIdChange?.(layerId),
      onDrawGeometryLabelChange: (label) =>
        this._callbacks?.onDrawGeometryLabelChange?.(label),
      setModifyHighlight: (features) => this._setHighlightFeatures(features),
      log: (level, message) => this._log(level, message),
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
      layers = {},
      sources = {},
      controlsTarget,
      zoomButtonsEnabled = false,
      isSpectaMode = false,
      mainViewId,
      callbacks,
      loggerRegistry,
    } = options;

    this._callbacks = callbacks;
    this._mainViewId = mainViewId;
    this._controlsTarget = controlsTarget;
    this._loggerRegistry = loggerRegistry;

    this.ensureProjectionRegistered(projection);
    const proj = getProjection(projection);

    if (!proj) {
      throw new Error(`Invalid projection: ${projection}`);
    }

    const initialCenter = lonLat ? fromLonLat(lonLat, proj) : center;

    const controls: Control[] = [new ScaleLine({ target: controlsTarget })];

    if (!isSpectaMode) {
      controls.push(new FullScreen({ target: controlsTarget }));
    }

    controls.push(new Rotate({ target: controlsTarget, autoHide: true }));

    if (zoomButtonsEnabled) {
      this._zoomControl = new Zoom({ target: controlsTarget });
      controls.push(this._zoomControl);
    }

    // Discard events that should not apply to the map.
    const discardEventTarget = (
      event: MapBrowserEvent<KeyboardEvent | PointerEvent | WheelEvent>,
    ): boolean => {
      const eventTarget = event.originalEvent.target;

      if (!(eventTarget instanceof Node)) {
        return false;
      }

      return this._map?.getTargetElement()?.contains(eventTarget) ?? false;
    };

    const interactions = defaults({
      keyboard: false,
    }).extend([
      new KeyboardPan({
        condition: discardEventTarget,
      }),
      new KeyboardZoom({
        condition: discardEventTarget,
      }),
    ]);

    target.tabIndex = 0;

    this._map = new OlMap({
      target,
      view: new View({
        center: initialCenter,
        zoom,
        rotation: -toRadians(rotation),
        projection: proj,
      }),
      controls,
      interactions,
      keyboardEventTarget: target,
    });

    const notifyLayerZoomEligibilityChanged = () =>
      this._callbacks?.onLayerZoomEligibilityChanged?.();
    this._map.getLayerGroup().on('change', notifyLayerZoomEligibilityChanged);
    this._map.on('change:view', notifyLayerZoomEligibilityChanged);

    for (const [sourceId, source] of Object.entries(sources)) {
      void this.addSource(sourceId, source);
    }

    let index = 0;

    for (const [layerId, layer] of Object.entries(layers)) {
      void this.addLayer(layerId, layer, index++);
    }

    this._setupInteractions();
    this._setupViewEvents();
    this._setupGeolocation();

    await new Promise<void>((resolve) => {
      if (!this._map) {
        resolve();
        return;
      }

      if (this._map.getSize()) {
        resolve();
        return;
      }

      const timeout = window.setTimeout(() => {
        resolve();
      }, 100);

      this._map.once('postrender', () => {
        window.clearTimeout(timeout);
        resolve();
      });
    });
  }

  /**
   * Map-level interactions that used to live in MainView.generateMap():
   * drag-and-drop of GeoJSON files onto the map, plus the select
   * interaction used for identify/highlight.
   */
  private _setupInteractions(): void {
    const dragAndDropInteraction = new DragAndDrop({
      formatConstructors: [GeoJSON as unknown as typeof FeatureFormat],
    });

    dragAndDropInteraction.on('addfeatures', (event) => {
      const sourceId = UUID.uuid4();

      const sourceModel: IJGISSource = {
        type: 'GeoJSONSource',
        name: 'Drag and Drop source',
        parameters: { path: event.file.name },
      };

      const layerId = UUID.uuid4();

      void this.addSource(sourceId, sourceModel);
      this._model.sharedModel.addSource(sourceId, sourceModel);

      const layerModel: IJGISLayer = {
        type: 'VectorLayer',
        visible: true,
        name: 'Drag and Drop layer',
        parameters: {
          color: '#FF0000',
          opacity: 1.0,
          type: 'line',
          source: sourceId,
        },
      };

      void this.addLayer(layerId, layerModel, this.getLayerIDs().length);
      this._model.addLayer(layerId, layerModel);
    });

    this._map.addInteraction(dragAndDropInteraction);

    this.createSelectInteraction();
  }

  /**
   * View/map event wiring that used to live in MainView.generateMap().
   * Anything that can be resolved against the model directly (options,
   * viewport sync, bbox signal) is done right here; only the bits that
   * are genuinely MainView's concern (React state, floaters, the Lumino
   * context menu) are forwarded through `this._callbacks`.
   */
  private _setupViewEvents(): void {
    const view = this._map.getView();

    const emitBboxChanged = debounce(() => {
      const extentIn4326 = this.getViewBbox();
      this._model.updateBboxSignal.emit(extentIn4326);
    }, 100);

    const syncViewportThrottled = throttle(() => {
      // Not syncing center if following someone else
      if (this._model.localState?.remoteUser) {
        return;
      }

      const currentView = this._map.getView();
      const currentCenter = currentView.getCenter();
      const currentZoom = currentView.getZoom();

      if (!currentCenter || !currentZoom) {
        return;
      }

      const currentExtent = currentView.calculateExtent(this._map.getSize());
      this._model.syncViewport(
        {
          coordinates: {
            x: currentCenter[0],
            y: currentCenter[1],
          },
          zoom: currentZoom,
          extent: [
            currentExtent[0],
            currentExtent[1],
            currentExtent[2],
            currentExtent[3],
          ],
        },
        this._mainViewId,
      );
    }, VIEWPORT_SYNC_INTERVAL);

    view.on('change:center', () => {
      emitBboxChanged();
      this._callbacks?.onClientPointerPositionChanged?.();
      syncViewportThrottled();
    });

    view.on('change:resolution', () => {
      this._callbacks?.onClientPointerPositionChanged?.();
      syncViewportThrottled();
    });

    this._map.on('postrender', () => {
      this._callbacks?.onPostRender?.();
    });

    this._map.on('moveend', () => {
      const currentOptions = this._model.getOptions();

      const moveEndView = this._map.getView();
      const center = moveEndView.getCenter() || [0, 0];
      const zoom = moveEndView.getZoom() || 0;

      const currentProjection =
        getProjection(currentOptions.projection) ?? moveEndView.getProjection();
      const latLng = toLonLat(center, currentProjection);
      const bearing = -toDegrees(moveEndView.getRotation());

      const updatedOptions: Partial<IJGISOptions> = {
        latitude: latLng[1],
        longitude: latLng[0],
        bearing,
        projection: currentProjection.getCode(),
        zoom,
      };

      updatedOptions.extent = moveEndView.calculateExtent();

      this._model.setOptions({
        ...currentOptions,
        ...updatedOptions,
      });

      this._publishScale();
    });

    this._map.on('click', (event) => {
      this._identifyFeature(event);
    });
    this._map.on('click', (event) => {
      void this._addMarker(event);
    });

    const viewport = this._map.getViewport();

    if (!viewport) {
      throw new Error('Map viewport is not available');
    }

    viewport.addEventListener('pointermove', (event: PointerEvent) => {
      const pixel = this._map.getEventPixel(event);
      this._lastPointerCoord = this._map.getCoordinateFromPixel(pixel);
      this._syncPointer(this._lastPointerCoord);
    });

    viewport.addEventListener('pointerleave', () => {
      this._syncPointer(null);
    });

    viewport.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      event.stopPropagation();
      this._callbacks?.onContextMenu?.(
        event as MouseEvent,
        this._lastPointerCoord,
      );
    });
  }

  private _identifyFeature(e: MapBrowserEvent<any>) {
    if (this._model.currentMode !== 'identifying') {
      return;
    }

    const localState = this._model?.sharedModel.awareness.getLocalState();
    const selectedLayer = localState?.selected?.value;

    if (!selectedLayer) {
      if (this._model.isStoryPresentationActive()) {
        this._identifyFeaturesAtPixel(e);
      } else {
        this._log('warning', 'Layer must be selected to use identify tool');
      }
      return;
    }

    const layerId = Object.keys(selectedLayer)[0];
    const jgisLayer = this._model.getLayer(layerId);

    switch (jgisLayer?.type) {
      case 'VectorLayer':
        {
          // Overlay (VectorImageLayer) is handled by selectInteraction.
          // Feature-store tipg baseline (VectorTileLayer) is hit-tested here.
          const sourceId = jgisLayer.parameters?.source;
          const jgisSource = sourceId
            ? this._model.getSource(sourceId)
            : undefined;

          if (jgisSource?.type === 'FeatureStoreSource') {
            this._identifyFeatureStoreBaseline(
              e,
              layerId,
              jgisSource.parameters as IFeatureStoreSource,
            );
          }
        }
        break;

      case 'VectorTileLayer':
      case 'StorySegmentLayer': {
        this._identifyFeaturesAtPixel(e);
        break;
      }

      case 'GeoTiffLayer':
      case 'GeoZarrLayer': {
        const layer = this.getLayer(layerId) as RasterLayer;
        const data = layer.getData(e.pixel);

        // TODO: Handle dataviews?
        if (!data || data instanceof DataView) {
          return;
        }

        const bandValues: IDict<number> = {};

        // Data is an array of band values
        for (let i = 0; i < data.length - 1; i++) {
          bandValues[`Band ${i + 1}`] = data[i];
        }

        // last element is alpha
        bandValues['Alpha'] = data[data.length - 1];

        this._model.syncIdentifiedFeatures(
          [
            {
              feature: bandValues,
              floaterOpen: this._model.isStoryPresentationActive(),
            },
          ],
          this._mainViewId ?? this._model.getClientId().toString(),
        );

        const coordinate = this._map.getCoordinateFromPixel(e.pixel);
        const point = new Point(coordinate);

        // trigger highlight via signal
        this._model.highlightFeatureSignal.emit(point);

        break;
      }
    }
  }

  private _identifyFeaturesAtPixel(e: MapBrowserEvent<any>): void {
    const geometries: OLGeometry[] = [];
    const features: IIdentifiedFeatureEntry[] = [];
    let foundAnyFeatures = false;

    this._map.forEachFeatureAtPixel(e.pixel, (feature: FeatureLike) => {
      foundAnyFeatures = true;

      let geom: OLGeometry | undefined;
      let props = {};

      if (feature instanceof RenderFeature) {
        geom = toGeometry(feature);
      } else if ('getGeometry' in feature) {
        geom = feature.getGeometry();
      }

      const rawProps = feature.getProperties();
      const fid = feature.getId?.() ?? rawProps?.fid;

      if (rawProps && Object.keys(rawProps).length > 1) {
        const { ...clean } = rawProps;
        props = clean;
        if (fid !== null) {
          // TODO Clean the cache under some condition?
          this._featureAttributeCache.set(fid, props);
        }
      } else if (fid !== null && this._featureAttributeCache.has(fid)) {
        props = this._featureAttributeCache.get(fid);
      }

      if (geom) {
        geometries.push(geom);
      }
      if (props && Object.keys(props).length > 0) {
        features.push({
          feature: props,
          // Specta has no IdentifyPanel to open floaters so we show them on identify.
          floaterOpen: this._model.isStoryPresentationActive(),
        });
      }

      return true;
    });

    if (features.length > 0) {
      this._model.syncIdentifiedFeatures(
        features,
        this._model.getClientId().toString(),
      );
    } else if (!foundAnyFeatures) {
      this._model.syncIdentifiedFeatures(
        [],
        this._model.getClientId().toString(),
      );
    }

    if (geometries.length > 0) {
      for (const geom of geometries) {
        this._model.highlightFeatureSignal.emit(geom);
      }
    } else {
      const coordinate = this._map.getCoordinateFromPixel(e.pixel);
      const point = new Point(coordinate);
      this._model.highlightFeatureSignal.emit(point);
    }
  }

  private async _addMarker(e: MapBrowserEvent<any>) {
    if (this._model.currentMode !== 'marking') {
      return;
    }

    const coordinate = this._map.getCoordinateFromPixel(e.pixel);

    const lonLat = toLonLat(coordinate, this._map.getView().getProjection());
    const sourceId = UUID.uuid4();
    const layerId = UUID.uuid4();

    const sourceParameters: IMarkerSource = {
      feature: { coords: [lonLat[0], lonLat[1]] },
    };

    const layerParams: IVectorLayer = {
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
      parameters: layerParams,
    };

    this._model.sharedModel.addSource(sourceId, sourceModel);
    await this.addSource(sourceId, sourceModel);

    this._model.addLayer(layerId, layerModel);
    await this.addLayer(layerId, layerModel, this.getLayerIDs().length);
  }

  private _syncPointer = throttle((coordinates: Coordinate | null) => {
    const pointer = coordinates
      ? { coordinates: { x: coordinates[0], y: coordinates[1] } }
      : undefined;
    this._model.syncPointer(pointer);

    if (!coordinates) {
      this._callbacks?.onCursorChange?.(null);
      return;
    }

    this._callbacks?.onCursorChange?.({
      x: coordinates[0],
      y: coordinates[1],
      unit: this._map.getView().getProjection().getUnits(),
    });
  });

  /**
   * Publish this map on `window.jupytergisMaps` under a unique key, and tag the
   * map container with that key.
   *
   * Notebook widgets all share one synthetic document path, so the path alone
   * is not a unique key; a suffix is appended when it is already taken. The
   * container carries the key so a test holding a cell element can find its map
   * without a second lookup mechanism.
   */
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
    this._map.getTargetElement()?.setAttribute('data-jgis-map', key);
  }

  unregisterMap(): void {
    if (window.jupytergisMaps === undefined || this._mapKey === undefined) {
      return;
    }
    delete window.jupytergisMaps[this._mapKey];
    this._mapKey = undefined;
    this._map.getTargetElement()?.removeAttribute('data-jgis-map');
  }

  getZoom(): number {
    return this._map.getView().getZoom() ?? 0;
  }

  getViewportId(): string {
    const viewport = this._map.getViewport();

    if (!viewport) {
      throw new Error('Map viewport is not available');
    }

    return viewport.id;
  }

  setProjection(code: string): IMapProjection | undefined {
    const view = this._map.getView();
    const currentProjection = view.getProjection();

    if (currentProjection.getCode() === code) {
      return undefined;
    }

    this.ensureProjectionRegistered(code);
    const nextProjection = getProjection(code);
    if (!nextProjection) {
      this._log('warning', `Invalid projection: ${code}`);
      return undefined;
    }

    const center = view.getCenter();
    const resolution = view.getResolution();
    if (!center || resolution === undefined) {
      this._log(
        'warning',
        'Cannot change projection: view has no center or resolution',
      );
      return undefined;
    }

    const rotation = view.getRotation();
    const nextCenter = transform(center, currentProjection, nextProjection);
    const currentMpu = currentProjection.getMetersPerUnit() ?? 1;
    const nextMpu = nextProjection.getMetersPerUnit() ?? 1;
    const currentPointResolution =
      getPointResolution(currentProjection, 1 / currentMpu, center, 'm') *
      currentMpu;
    const nextPointResolution =
      getPointResolution(nextProjection, 1 / nextMpu, nextCenter, 'm') *
      nextMpu;
    const nextResolution =
      (resolution * currentPointResolution) / nextPointResolution;

    const nextView = new View({
      projection: nextProjection,
      center: nextCenter,
      resolution: nextResolution,
      rotation,
    });

    this._geolocation?.setProjection(nextProjection);
    this._map.setView(nextView);
    this._publishScale();

    const lonLat = toLonLat(nextCenter, nextProjection);
    const currentOptions = this._model.getOptions();
    this._model.setOptions({
      ...currentOptions,
      projection: nextProjection.getCode(),
      longitude: lonLat[0],
      latitude: lonLat[1],
      zoom: nextView.getZoom() ?? currentOptions.zoom,
      bearing: -toDegrees(rotation),
      extent: nextView.calculateExtent(this._map.getSize()),
    });

    void this._rereadViewProjectedVectorSources();

    return {
      code: nextProjection.getCode(),
      units: nextProjection.getUnits(),
    };
  }

  /**
   * Vector sources loaded with `featureProjection: view` keep coords in the
   * old view CRS. Reread them after the view projection changes. Tile and
   * image sources carry their own projection and are left alone.
   */
  private async _rereadViewProjectedVectorSources(): Promise<void> {
    for (const [storeId, { overlay }] of this._featureStoreSources) {
      this._syncFeatureStoreOverlaySource(storeId, overlay);
    }

    this._highlightLayerRef.current?.getSource()?.clear();

    const sources = this._model.getSources();
    for (const [id, source] of Object.entries(sources)) {
      if (
        source.type !== 'GeoJSONSource' &&
        source.type !== 'ShapefileSource' &&
        source.type !== 'GeoParquetSource' &&
        source.type !== 'MarkerSource'
      ) {
        continue;
      }

      try {
        await this.updateSource(id, source);
      } catch (error: any) {
        this._log(
          'warning',
          `Failed to reread source "${id}" after projection change: ${error?.message ?? error}`,
        );
      }
    }

    this._drawTool.handleViewProjectionChanged();
  }

  getProjection(): IMapProjection {
    const projection = this._map.getView().getProjection();

    return {
      code: projection.getCode(),
      units: projection.getUnits(),
    };
  }

  /** Same scale formula as OpenLayers ScaleLine (status bar). */
  private _publishScale(): void {
    const view = this._map.getView();
    const resolution = view.getResolution();
    const center = view.getCenter();
    if (resolution === undefined || !center) {
      return;
    }

    const metersPerPixel = getPointResolution(
      view.getProjection(),
      resolution,
      center,
      'm',
    );

    this._callbacks?.onScaleChange?.(
      metersPerPixel * INCHES_PER_METER * OGC_SCREEN_DPI,
    );
  }

  getPixelFromCoordinate(coordinate: Coordinate): [number, number] {
    const pixel = this._map.getPixelFromCoordinate(coordinate);

    if (!pixel) {
      return [0, 0];
    }

    return [pixel[0], pixel[1]];
  }

  /** Converts map coordinate to [longitude, latitude]. */
  toLonLat(coordinate: number[], projection?: IMapProjection): number[] {
    const olProjection = projection
      ? getProjection(projection.code)
      : undefined;

    return olProjection
      ? toLonLat(coordinate, olProjection)
      : toLonLat(coordinate);
  }

  updateClientPointerPositions(
    clientPointers: Record<number, ClientPointer>,
  ): Record<number, ClientPointer> {
    const updatedPointers = { ...clientPointers };

    Object.entries(updatedPointers).forEach(([clientId, pointer]) => {
      const coordinate = fromLonLat([
        pointer.lonLat.longitude,
        pointer.lonLat.latitude,
      ]);

      const pixel = this._map.getPixelFromCoordinate(coordinate);

      updatedPointers[Number(clientId)] = {
        ...pointer,
        coordinates: {
          x: pixel[0],
          y: pixel[1],
        },
      };
    });

    return updatedPointers;
  }

  /** Compute the current view extent in `targetProjection`. */
  private getViewBbox(targetProjection = 'EPSG:4326'): number[] {
    const view = this._map.getView();
    const extent = view.calculateExtent(this._map.getSize());

    if (view.getProjection().getCode() === targetProjection) {
      return extent;
    }

    return transformExtent(extent, view.getProjection(), targetProjection);
  }

  /**
   * Geolocation tracking used by the "center on my location" UI state.
   * Moved verbatim out of MainView.generateMap().
   */
  private _setupGeolocation(): void {
    this._geolocation = new Geolocation({
      tracking: false,
      trackingOptions: {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: Infinity,
      },
      projection: this._map.getView().getProjection(),
    });
    this._geolocation.on('error', (err: GeolocationError) => {
      console.warn(`Geolocation error (${err.code}): ${err.message}`);
      this._model.setUIState({ locationIndicatorActive: false });
    });

    this._geolocationAccuracyFeature = new Feature();
    this._geolocationAccuracyFeature.setStyle(
      new Style({
        fill: new Fill({ color: 'rgba(135, 206, 250, 0.5)' }),
      }),
    );
    this._geolocation.on('change:accuracyGeometry', () => {
      if (
        this._geolocationAccuracyFeature === undefined ||
        this._geolocation === undefined
      ) {
        throw new Error('State incorrectly initialized. This is a bug.');
      }

      this._geolocationAccuracyFeature.setGeometry(
        this._geolocation.getAccuracyGeometry() ?? undefined,
      );
    });

    /**
     * Built as an inline SVG rather than via OL's Icon `color` option as this icon needs a
     * contrasting white stroke and the OL API does not support that in a single icon.
     */
    const [iconWidth, iconHeight, , , iconPathData] = faCrosshairs.icon;
    const iconPath = Array.isArray(iconPathData)
      ? iconPathData.join(' ')
      : iconPathData;
    const crosshairsSrc = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
      `<svg
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 ${iconWidth} ${iconHeight}"
      >
        <path
          d="${iconPath}"
          fill="blue"
          stroke="white"
          stroke-width="40"
          paint-order="stroke"
          stroke-linejoin="round"
        />
      </svg>`,
    )}`;

    this._geolocationPositionFeature = new Feature();
    this._geolocationPositionFeature.setStyle(
      new Style({
        image: new Icon({ src: crosshairsSrc }),
      }),
    );

    this._geolocation.on('change:position', () => {
      if (
        this._geolocation === undefined ||
        this._geolocationPositionFeature === undefined
      ) {
        throw new Error('State incorrectly initialized. This is a bug.');
      }

      const coordinates = this._geolocation.getPosition();
      this._geolocationPositionFeature.setGeometry(
        coordinates ? new Point(coordinates) : undefined,
      );
    });

    this._geolocationSource = new VectorSource({});
    new VectorLayer({
      map: this._map,
      source: this._geolocationSource,
    });
  }

  destroy(): void {
    if (!this._map) {
      return;
    }

    this._drawTool.leaveDrawMode();

    // Clearing the collection calls setMap(null) on each control, which
    // removes its element from controlsTarget (scale, fullscreen, rotate, zoom).
    this._map.getControls().clear();
    this._zoomControl = undefined;

    this._map.setTarget(undefined);
    this._sources.clear();
  }

  setZoomButtonsEnabled(enabled: boolean): void {
    if (!enabled && this._zoomControl) {
      this._map.removeControl(this._zoomControl);
      this._zoomControl = undefined;
      return;
    }

    if (enabled && !this._zoomControl) {
      this._zoomControl = new Zoom({ target: this._controlsTarget });
      this._map.addControl(this._zoomControl);
    }
  }

  setNavigationEnabled(enabled: boolean): void {
    const navigationInteractions = [
      DragPan,
      DragRotate,
      DragZoom,
      KeyboardPan,
      KeyboardZoom,
      MouseWheelZoom,
      PinchRotate,
      PinchZoom,
      DoubleClickZoom,
    ];

    this._map?.getInteractions().forEach((interaction) => {
      if (
        navigationInteractions.some(
          (InteractionClass) => interaction instanceof InteractionClass,
        )
      ) {
        interaction.setActive(enabled);
      }
    });

    const controlsRoot = this._controlsTarget ?? this._map?.getTargetElement();
    controlsRoot
      ?.querySelectorAll<HTMLButtonElement>('.ol-zoom button')
      .forEach((button) => (button.disabled = !enabled));
  }

  /**
   * Clip the first compared layer to the left of a vertical divider and the
   * second to the right.
   *
   * The clip is applied to the container elements OpenLayers renders each
   * layer into, because that is the only clip every renderer honours: setting
   * a layer extent has no effect on heatmaps, whose renderer ignores it.
   */
  setLayerComparison(comparison: IMapLayerComparison | null): void {
    this._unclipComparedLayers();
    this._comparison = comparison;

    if (comparison && !this._comparisonKey) {
      // OpenLayers recreates those container elements when layers are
      // restyled or reordered, so re-apply the clip after every render.
      this._comparisonKey = this._map?.on('postrender', () =>
        this._clipComparedLayers(),
      );
    } else if (!comparison && this._comparisonKey) {
      unByKey(this._comparisonKey);
      this._comparisonKey = undefined;
    }

    this._clipComparedLayers();
    this._map?.render();
  }

  private _clipComparedLayers(): void {
    const viewport = this._map?.getViewport();
    const comparison = this._comparison;

    if (!viewport || !comparison) {
      return;
    }

    const splitPercent = Math.min(100, Math.max(0, comparison.position * 100));
    const [left, right] = comparison.layers;

    setClipPath(viewport, left, `inset(0 ${100 - splitPercent}% 0 0)`);
    setClipPath(viewport, right, `inset(0 0 0 ${splitPercent}%)`);
  }

  private _unclipComparedLayers(): void {
    const viewport = this._map?.getViewport();

    for (const layerId of this._comparison?.layers ?? []) {
      if (viewport) {
        setClipPath(viewport, layerId, '');
      }
    }
  }

  enterPresentationMode(): void {
    if (!this._map) {
      return;
    }

    const interactionArray = this._map.getInteractions().getArray();

    // Remove interactions except Select (used by identify)
    const interactionsToRemove = [
      DragPan,
      DragRotate,
      DragZoom,
      KeyboardPan,
      KeyboardZoom,
      MouseWheelZoom,
      PinchRotate,
      PinchZoom,
      DoubleClickZoom,
      DragAndDrop,
      Select,
    ];

    this._spectaRemovedInteractions = [];

    interactionsToRemove.forEach((InteractionClass) => {
      const interaction = interactionArray.find(
        (candidate) => candidate instanceof InteractionClass,
      );
      if (interaction) {
        this._spectaRemovedInteractions.push(interaction);
        this._map.removeInteraction(interaction);
      }
    });

    if (this._zoomControl) {
      this._spectaZoomControlWasRemoved = true;
      this._map.removeControl(this._zoomControl);
    } else {
      this._spectaZoomControlWasRemoved = false;
    }
  }

  exitPresentationMode(): void {
    if (!this._map) {
      return;
    }

    for (const interaction of this._spectaRemovedInteractions) {
      this._map.addInteraction(interaction);
    }
    this._spectaRemovedInteractions = [];

    if (this._spectaZoomControlWasRemoved && this._zoomControl) {
      this._map.addControl(this._zoomControl);
      this._spectaZoomControlWasRemoved = false;
    }
  }

  applyOptions(
    options: IJGISOptions,
  ): { code: string; units: string } | undefined {
    const {
      projection,
      extent,
      useExtent,
      latitude,
      longitude,
      zoom,
      bearing,
    } = options;
    const map = this._map;
    let view = map.getView();
    const currentProjection = view.getProjection().getCode();

    let projectionInfo: { code: string; units: string } | undefined;

    // Need to recreate view if the projection changes
    if (projection !== undefined && currentProjection !== projection) {
      const newProjection = getProjection(projection);
      if (newProjection) {
        projectionInfo = {
          code: newProjection.getCode(),
          units: newProjection.getUnits(),
        };
        view = new View({ projection: newProjection });
        this._geolocation?.setProjection(newProjection);
      } else {
        this._log('warning', `Invalid projection: ${projection}`);
        return undefined;
      }
    }

    view.setRotation(-toRadians(bearing || 0));
    map.setView(view);

    // Use the extent only if explicitly requested (QGIS files).
    if (useExtent && extent) {
      view.fit(extent);
    } else {
      const centerCoord = fromLonLat(
        [longitude || 0, latitude || 0],
        view.getProjection(),
      );

      // Instant: the extent is read from the view on the next line.
      this.moveToPosition(
        { x: centerCoord[0], y: centerCoord[1] },
        zoom || 0,
        0,
      );

      // Save the extent if it does not exist, to allow proper export to qgis.
      if (!options.extent) {
        options.extent = view.calculateExtent();
        this._model.setOptions(options);
      }
    }

    return projectionInfo;
  }

  /**
   * Build the map layer.
   *
   * @param id - id of the layer.
   * @param layer - the layer object.
   * @returns - the map layer.
   */
  private async _buildMapLayer(
    id: string,
    layer: IJGISLayer,
  ): Promise<Layer | LayerGroup | StacLayer | undefined> {
    this._callbacks?.onLayerAddStarted?.();
    this._loadingLayers.add(id);

    let newMapLayer: OlLayerTypes;
    let layerParameters: any;
    const className = comparisonLayerClass(id);
    let sourceId: string | undefined;
    let source: IJGISSource | undefined;

    // Sourceless layers
    if (!['StacLayer', 'StorySegmentLayer'].includes(layer.type)) {
      sourceId = layer.parameters?.source;
      if (!sourceId) {
        return;
      }
      source = this._model.sharedModel.getLayerSource(sourceId);
      if (!source) {
        return;
      }
      if (!this._sources.get(sourceId)) {
        await this.addSource(sourceId, source);
      }
      // Updates GeoZarr layer again after getting bands, styles info from zarr store.
      source = this._model.sharedModel.getLayerSource(sourceId);
    }

    // TODO: OpenLayers provides a bunch of sources for specific tile
    // providers, so maybe set up some way to use those
    switch (layer.type) {
      case 'RasterLayer': {
        layerParameters = layer.parameters as IRasterLayer;

        newMapLayer = new TileLayer({
          opacity: layerParameters.opacity,
          visible: layer.visible,
          source: this._sources.get(layerParameters.source),
          className,
        });

        break;
      }
      case 'VectorLayer': {
        layerParameters = layer.parameters as IVectorLayer;

        if (source?.type === 'FeatureStoreSource') {
          newMapLayer = this._createFeatureStoreGroup(layer, source);
          break;
        }

        if (Array.isArray(layerParameters.symbologyState?.layers)) {
          newMapLayer = this._createGrammarVectorLayer(id, layer, className);
          break;
        }

        newMapLayer = new VectorImageLayer({
          opacity: layerParameters.opacity,
          visible: layer.visible,
          source: this._sources.get(layerParameters.source),
          style: this.vectorLayerStyleRuleBuilder(layer),
          className,
          declutter: layerParameters.declutter ? id : false,
        });

        break;
      }
      case 'VectorTileLayer': {
        layerParameters = layer.parameters as IVectorLayer;

        if (source?.type === 'FeatureStoreSource') {
          newMapLayer = this._createFeatureStoreGroup(layer, source);
          break;
        }

        newMapLayer = new VectorTileLayer({
          opacity: layerParameters.opacity,
          visible: layer.visible,
          source: this._sources.get(layerParameters.source),
          style: this.vectorLayerStyleRuleBuilder(layer),
          declutter: layerParameters.declutter ? id : false,
          className,
        });

        break;
      }
      case 'HillshadeLayer': {
        layerParameters = layer.parameters as IHillshadeLayer;

        newMapLayer = new RasterLayer({
          opacity: layerParameters.opacity ?? 0.3,
          visible: layer.visible,
          source: this._sources.get(layerParameters.source),
          style: {
            color: ['color', this.hillshadeMath()],
          },
          className,
        });

        break;
      }
      case 'ImageLayer': {
        layerParameters = layer.parameters as IImageLayer;

        newMapLayer = new ImageLayer({
          opacity: layerParameters.opacity,
          visible: layer.visible,
          source: this._sources.get(layerParameters.source),
          className,
        });

        break;
      }
      case 'OpenEOTileLayer': {
        layerParameters = layer.parameters as IOpenEOTileLayer;
        const openEOSource = this._sources.get(layerParameters.source);

        if (Array.isArray(layerParameters.symbologyState?.layers)) {
          newMapLayer = grammarToOLLayer({
            layer,
            layerId: id,
            source: openEOSource,
            className,
          }) as OlLayerTypes;
          break;
        }

        newMapLayer = new RasterLayer({
          opacity: layerParameters.opacity,
          visible: layer.visible,
          source: openEOSource,
          className,
        });
        break;
      }
      case 'GeoTiffLayer': {
        layerParameters = layer.parameters as IGeoTiffLayer;
        const geoTiffSource = this._sources.get(layerParameters.source);

        await this._waitForSourceReady(geoTiffSource);

        if (Array.isArray(layerParameters.symbologyState?.layers)) {
          newMapLayer = grammarToOLLayer({
            layer,
            layerId: id,
            source: geoTiffSource,
            className,
          }) as OlLayerTypes;
        } else {
          // This is to handle python sending a None for the color
          const layerOptions: any = {
            opacity: layerParameters.opacity,
            visible: layer.visible,
            source: geoTiffSource,
            className,
          };

          if (layerParameters.color) {
            layerOptions['style'] = {
              color: layerParameters.color,
            };
          }

          newMapLayer = new RasterLayer(layerOptions);
        }
        break;
      }
      case 'GeoZarrLayer': {
        layerParameters = layer.parameters as IGeoZarrLayer;
        const geoZarrSource = this._sources.get(layerParameters.source);

        await this._waitForSourceReady(geoZarrSource);

        if (Array.isArray(layerParameters.symbologyState?.layers)) {
          newMapLayer = grammarToOLLayer({
            layer,
            layerId: id,
            source: geoZarrSource,
            className,
          }) as OlLayerTypes;
        } else {
          const bands = source?.parameters?.bands || [];
          const defaultColor = buildZarrColorStyle(bands);

          newMapLayer = new RasterLayer({
            opacity: layerParameters.opacity ?? 1,
            visible: layer.visible,
            source: geoZarrSource,
            style: {
              gamma: layerParameters.gamma ?? 1,
              color: layerParameters.color ?? defaultColor,
            },
            className,
          });
        }

        break;
      }

      case 'StacLayer': {
        layerParameters = layer.parameters as IStacLayer;

        newMapLayer = new StacLayer({
          displayPreview: true,
          data: layerParameters.data,
          opacity: layerParameters.opacity,
          visible: layer.visible,
          assets: Object.keys(layerParameters.data.assets),
          extent: layerParameters.data.bbox,
        });

        break;
      }

      case 'StorySegmentLayer': {
        // Special layer not for this
        return;
      }

      case 'TerrainLayer': {
        // 3D terrain is only supported by the MapLibre adapter.
        return;
      }

      case 'PolygonLayer': {
        // Contour polygons are only supported by the MapLibre adapter.
        return;
      }

      case 'GeoJsonLayer': {
        // deck.gl GeoJsonLayer is only supported by the MapLibre adapter.
        return;
      }

      default: {
        // Removed or unknown layer types are skipped.
        return;
      }
    }

    // OpenLayers doesn't have name/id field so add it
    newMapLayer.set('id', id);

    // STAC layers don't have source
    if (layerParameters && 'source' in layerParameters) {
      this._sourceToLayerMap.set(layerParameters.source, id);
    }

    if (newMapLayer instanceof Layer) {
      this.addProjection(newMapLayer);
      await this._waitForLayerReady(newMapLayer);
    }

    this._loadingLayers.delete(id);

    return newMapLayer;
  }

  private _createFeatureStoreGroup(
    layer: IJGISLayer,
    source: IJGISSource,
  ): LayerGroup {
    const layerParameters = layer.parameters as IVectorLayer;
    const storeParams = source.parameters as IFeatureStoreSource;
    const overlayStyle = this.vectorLayerStyleRuleBuilder(layer);
    const baselineStyle = highlightTombstones(
      overlayStyle,
      this._tombstoneIds(storeParams.storeId),
    );
    const children: Layer[] = [];
    const baseline = this._featureStoreSources.get(
      storeParams.storeId,
    )?.baseline;

    if (baseline) {
      children.push(
        new VectorTileLayer({
          opacity: layerParameters.opacity,
          source: baseline,
          style: baselineStyle,
        }),
      );
    }
    children.push(
      new VectorImageLayer({
        opacity: layerParameters.opacity,
        source: this._sources.get(layerParameters.source),
        style: overlayStyle,
      }),
    );

    if (storeParams.storeId) {
      this._tombstoneKeys.set(
        storeParams.storeId,
        tombstoneKey(this._tombstoneIds(storeParams.storeId)),
      );
    }

    return new LayerGroup({
      layers: children,
      visible: layer.visible,
    });
  }

  private _createGrammarVectorLayer(
    id: string,
    layer: IJGISLayer,
    className: string,
  ): OlLayerTypes {
    const layerParameters = layer.parameters as IVectorLayer;
    const olSource = this._sources.get(layerParameters.source) as VectorSource;
    const grammarState =
      layerParameters.symbologyState as IGrammarSymbologyState;
    const rows =
      olSource instanceof VectorSource
        ? olSource.getFeatures().map((f) => (f as Feature).getProperties())
        : [];
    const featureValues = extractEncodingFieldValues(grammarState, rows);

    return grammarToOLLayer({
      layer,
      layerId: id,
      source: olSource,
      featureValues,
      className,
      resolutionForZoom: this._resolutionForZoom,
    }) as OlLayerTypes;
  }

  private _resolutionForZoom = (zoom: number): number =>
    this._map.getView().getResolutionForZoom(zoom);

  // Used by VectorTileLayer (which shares a flat-style API with Grammar output).
  vectorLayerStyleRuleBuilder = (layer: IJGISLayer) => {
    const layerParams = layer.parameters as IVectorLayer | undefined;
    const ss = layerParams?.symbologyState;
    if (!ss || Object.keys(ss).length === 0) {
      return [{ style: DEFAULT_FLAT_STYLE }];
    }

    const flatStyle = grammarToOLStyle(
      layerParams.symbologyState as IGrammarSymbologyState,
      [],
      this._resolutionForZoom,
    );

    const layerStyle: Rule = { style: flatStyle };

    if (layer.filters?.logicalOp && layer.filters.appliedFilters?.length > 0) {
      const buildCondition = (filter: IJGISFilterItem): any[] => {
        const base = [filter.operator, ['get', filter.feature]];
        return filter.operator === 'between'
          ? [...base, filter.betweenMin, filter.betweenMax]
          : [...base, filter.value];
      };

      layerStyle.filter =
        layer.filters.appliedFilters.length === 1
          ? buildCondition(layer.filters.appliedFilters[0])
          : [
              layer.filters.logicalOp,
              ...layer.filters.appliedFilters.map(buildCondition),
            ];
    }

    return [layerStyle];
  };

  private createSelectInteraction = () => {
    const selectInteraction = new Select({
      hitTolerance: 3,
      multi: true,
      layers: (layer) => {
        const localState = this._model?.sharedModel.awareness.getLocalState();
        const selectedLayers = localState?.selected?.value;

        if (!selectedLayers) {
          return false;
        }
        const selectedLayerId = Object.keys(selectedLayers)[0];
        const expected = this.getLayer(selectedLayerId);
        if (layer === expected) {
          return true;
        }
        // Grammar multi-layer symbology wraps sub-layers in a LayerGroup.
        // OL Select flattens groups, so we receive leaf layers, not the group.
        if (expected instanceof LayerGroup) {
          return expected.getLayers().getArray().includes(layer);
        }
        return false;
      },
      condition: (event: MapBrowserEvent<any>) => {
        return singleClick(event) && this._model.currentMode === 'identifying';
      },
      // Use the layer's own style so selected features keep their original
      // appearance.  Visual highlight feedback comes from _highlightLayer.
      style: null,
    });

    selectInteraction.on('select', () => {
      const identifiedFeatures: IIdentifiedFeatureEntry[] = [];
      const highlightFeatures: Feature[] = [];

      // Look up the selected layer's style function for adaptive highlights.
      const localState = this._model?.sharedModel.awareness.getLocalState();
      const selectedLayers = localState?.selected?.value;
      const selectedLayerId = selectedLayers
        ? Object.keys(selectedLayers)[0]
        : undefined;
      const mapLayer = selectedLayerId
        ? this.getLayer(selectedLayerId)
        : undefined;

      // For LayerGroup (multi-layer grammar), collect style functions from
      // all sub-layers so we can match the right one per feature.
      const styleFnCandidates: ReturnType<VectorLayer['getStyleFunction']>[] =
        [];
      if (mapLayer instanceof LayerGroup) {
        for (const sub of mapLayer.getLayers().getArray()) {
          if ('getStyleFunction' in sub) {
            styleFnCandidates.push((sub as VectorLayer).getStyleFunction());
          }
        }
      } else if (mapLayer && 'getStyleFunction' in mapLayer) {
        styleFnCandidates.push((mapLayer as VectorLayer).getStyleFunction());
      }
      const resolution = this._map.getView().getResolution() ?? 1;

      selectInteraction.getFeatures().forEach((feature) => {
        identifiedFeatures.push({
          feature: feature.getProperties(),
          // Specta has no IdentifyPanel to open floaters so we show them on identify.
          floaterOpen: this._model.isStoryPresentationActive(),
        });
        const geom = feature.getGeometry();
        if (geom) {
          const hlFeature = new Feature({ geometry: geom });
          // Try each style function candidate; use the first that resolves
          // a non-empty style array (important for LayerGroup sub-layers
          // where only one sub-layer's style applies to this feature).
          for (const fn of styleFnCandidates) {
            if (!fn) {
              continue;
            }
            const resolved = fn(feature, resolution);
            const styles = Array.isArray(resolved)
              ? resolved
              : resolved
                ? [resolved]
                : [];
            if (styles.length > 0) {
              const gType = geom.getType();
              hlFeature.setStyle(
                styles.map((s) => this._buildHighlightStyle(s, gType)),
              );
              break;
            }
          }
          highlightFeatures.push(hlFeature);
        }
      });

      this._model.syncIdentifiedFeatures(
        identifiedFeatures,
        this._mainViewId ?? this._model.getClientId().toString(),
      );

      // Sync _highlightLayer with the current selection (clears on deselect).
      this._setHighlightFeatures(highlightFeatures);
    });

    this._map.addInteraction(selectInteraction);
  };

  handleDrawModeChanged(isDrawing: boolean): void {
    if (isDrawing) {
      this._setHighlightFeatures([]);
    }
  }

  handleGeolocationChanged(newPosition: JgisCoordinates): void {
    const view = this._map.getView();
    const zoom = view.getZoom();
    if (zoom) {
      this.flyToPosition(newPosition, zoom);
    } else {
      throw new Error(
        'Could not move to geolocation, because current zoom is not defined.',
      );
    }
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

  startLocationIndicator(): void {
    if (
      !this._geolocation ||
      !this._geolocationSource ||
      !this._geolocationAccuracyFeature ||
      !this._geolocationPositionFeature
    ) {
      throw new Error('State incorrectly initialized. This is a bug.');
    }
    this._geolocation.setTracking(true);
    this._geolocationSource.clear();
    this._geolocationSource.addFeatures([
      this._geolocationAccuracyFeature,
      this._geolocationPositionFeature,
    ]);
  }

  stopLocationIndicator(): void {
    if (!this._geolocation || !this._geolocationSource) {
      throw new Error('State incorrectly initialized. This is a bug.');
    }
    this._geolocation.setTracking(false);
    this._geolocationSource.clear();
  }

  flyToGeometry(geometry: Geometry): void {
    if (!geometry) {
      this._log(
        'warning',
        `Invalid geometry for flyToGeometry: ${JSON.stringify(geometry)}`,
      );
      return;
    }

    const olGeometry = new GeoJSON().readGeometry(geometry, {
      dataProjection: 'EPSG:4326',
      featureProjection: this._map.getView().getProjection(),
    });

    if (!olGeometry) {
      this._log('warning', 'Failed to parse geometry for flyToGeometry');
      return;
    }

    const view = this._map.getView();

    view.fit(olGeometry.getExtent(), {
      padding: [50, 50, 50, 50],
      duration: 1000,
      maxZoom: 16,
    });
  }

  highlightFeatureOnMap(featureOrGeometry: FeatureOrGeometry): void {
    const geometry =
      'geometry' in featureOrGeometry
        ? featureOrGeometry.geometry
        : featureOrGeometry;

    if (!geometry) {
      this._log(
        'warning',
        `No geometry found in feature: ${JSON.stringify(featureOrGeometry)}`,
      );
      return;
    }

    const isOlGeometry = geometry instanceof OLGeometry;

    const parsedGeometry = isOlGeometry
      ? geometry
      : new GeoJSON().readGeometry(geometry, {
          dataProjection: 'EPSG:4326',
          featureProjection: this._map.getView().getProjection(),
        });

    if (!parsedGeometry) {
      this._log('warning', 'Failed to parse geometry for highlighting');
      return;
    }

    const olFeature = new Feature({
      geometry: parsedGeometry,
      ...(featureOrGeometry !== geometry && 'properties' in featureOrGeometry
        ? featureOrGeometry.properties
        : {}),
    });

    this._ensureHighlightLayer();
    const source = this._highlightLayerRef.current?.getSource();
    source?.clear();
    source?.addFeature(olFeature);
  }

  /**
   * Replace the highlight layer contents with pre-styled features.
   * Each feature carries its own highlight style via feature.setStyle().
   */
  private _setHighlightFeatures(features: Feature[]): void {
    this._ensureHighlightLayer();
    const source = this._highlightLayerRef.current?.getSource();
    source?.clear();
    for (const f of features) {
      source?.addFeature(f);
    }
  }
  private _buildHighlightStyle(original: Style, geomType?: string): Style {
    return buildHighlightStyle(original, geomType);
  }

  private _ensureHighlightLayer(): void {
    ensureHighlightLayer(this._map, this._highlightLayerRef);
  }

  clearHighlightIfNotIdentifying(): void {
    if (
      this._model.currentMode !== 'identifying' &&
      this._highlightLayerRef.current
    ) {
      this._highlightLayerRef.current?.getSource()?.clear();
    }
  }

  private ensureProjectionRegistered(projectionCode: string): void {
    const hasProj4Definition = Boolean(proj4.defs(projectionCode));
    if (!hasProj4Definition) {
      const proj4Definition = projcodes[projectionCode];
      if (!proj4Definition) {
        this._log(
          'warning',
          `Projection code '${projectionCode}' not found in projcodes`,
        );
        return;
      }

      try {
        proj4.defs(projectionCode, proj4Definition.proj4string);
      } catch (error: any) {
        this._log(
          'warning',
          `Failed to register projection '${projectionCode}'. Error: ${error.message}`,
        );
        return;
      }
    }

    // Always register after ensuring proj4 defs exist so OL transform functions
    // are available even when the projection object already exists in cache.
    register(proj4 as any);
  }

  private resolveLayerSourceProjection(layer: IJGISLayer): string | undefined {
    const sourceId = layer.parameters?.source;
    if (!sourceId) {
      return;
    }

    const source = this._model.sharedModel.getLayerSource(sourceId);
    if (!source) {
      return;
    }

    const parameters = source.parameters;
    return parameters?.projection;
  }

  private addProjection(target: Layer | IJGISLayer): void {
    if (target instanceof Layer) {
      const sourceProjection = target.getSource()?.getProjection();
      if (!sourceProjection) {
        this._log('warning', 'Layer source projection is undefined or invalid');
        return;
      }

      this.ensureProjectionRegistered(sourceProjection.getCode());
      return;
    }

    const projectionCode = this.resolveLayerSourceProjection(target);
    if (!projectionCode) {
      return;
    }

    this.ensureProjectionRegistered(projectionCode);
  }

  // ---------------------------------------------------------------------------
  // Layers
  // ---------------------------------------------------------------------------

  /**
   * Add a layer to the map.
   *
   * @param id - id of the layer.
   * @param layer - the layer object.
   * @param index - expected index of the layer.
   */
  async addLayer(id: string, layer: IJGISLayer, index: number): Promise<void> {
    if (this.getLayer(id)) {
      return;
    }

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
          `OpenLayersAdapter: skipping layer ${id}. ${unsupported}`,
        );
        this._callbacks?.onLayerError?.(id, unsupported);
        return;
      }

      this.addProjection(layer);
      const newMapLayer = await this._buildMapLayer(id, layer);

      if (newMapLayer !== undefined) {
        await this._waitForReady();

        const numLayers = this._map.getLayers().getLength();
        const safeIndex = Math.min(index, numLayers);

        this._map.getLayers().insertAt(safeIndex, newMapLayer);
        this._trackLayerViewState(id, newMapLayer);

        if (
          this._model.currentMode === 'drawing' &&
          id === this._drawTool.currentDrawLayerId
        ) {
          this._drawTool.enterLayer();
        }

        this._callbacks?.onLayerInserted?.(numLayers + 1);
        this._callbacks?.onLayerLoaded?.(id);
      }

      if (layer.type !== 'StorySegmentLayer') {
        this._model.syncSelected(
          { [id]: { type: 'layer' } },
          this._model.getClientId().toString(),
        );
      }
    } catch (error: any) {
      const message = error.message || 'invalid file path';
      this._callbacks?.onLayerError?.(id, message);
    } finally {
      this._loadingLayers.delete(id);
      this._callbacks?.onLayerAddSettled?.(id);
    }
  }

  private _reportTileProgress(): void {
    if (this._tilesLoaded === this._tilesTotal) {
      this._tilesLoaded = 0;
      this._tilesTotal = 0;
    }
    this._callbacks?.onTileProgress?.(this._tilesLoaded, this._tilesTotal);
  }

  /**
   * Wait for all layers to be loaded.
   */
  private _waitForReady(): Promise<void> {
    return new Promise((resolve) => {
      const checkReady = () => {
        if (this._loadingLayers.size === 0) {
          this._callbacks?.onAllLayersSettled?.();
          resolve();
        } else {
          setTimeout(checkReady, 50);
        }
      };

      checkReady();
    });
  }

  /**
   * Wait for a layers source state to be 'ready'
   * @param layer The Layer to check
   */
  private _waitForLayerReady(layer: Layer | LayerGroup) {
    return new Promise<void>((resolve, reject) => {
      const checkState = () => {
        const state = layer.getSourceState();
        if (state === 'ready') {
          layer.un('change', checkState);
          resolve();
        } else if (state === 'error') {
          layer.un('change', checkState);
          reject(new Error('Layer failed to load.'));
        }
      };

      // Listen for state changes
      layer.on('change', checkState);

      // Check the state immediately in case it's already 'ready'
      checkState();
    });
  }

  /**
   * Wait for a source to finish loading and configuring
   * @param source The Source to check
   */
  private _waitForSourceReady(source: Source) {
    return new Promise<void>((resolve, reject) => {
      const checkState = () => {
        const state = source.getState();
        if (state === 'ready') {
          source.un('change', checkState);
          resolve();
        } else if (state === 'error') {
          source.un('change', checkState);
          reject(new Error('Source failed to load'));
        }
      };

      // Listen for state changes
      source.on('change', checkState);

      // Check immediately in case already ready
      checkState();
    });
  }

  /**
   * Remove a layer from the map.
   *
   * @param id - the id of the layer.
   */
  removeLayer(id: string): void {
    const mapLayer = this.getLayer(id);
    if (mapLayer) {
      this._map.removeLayer(mapLayer);
    }
  }

  /**
   * Update a layer of the map.
   *
   * Only for updating appearance -- opacity or style.
   * For vector layers, the whole layer is replaced.
   *
   * @param id - id of the layer.
   * @param layer - the layer object.
   */
  async updateLayer(
    id: string,
    layer: IJGISLayer,
    _oldLayer?: IDict,
  ): Promise<void> {
    const mapLayer = this.getLayer(id);
    if (!mapLayer) {
      console.warn(`Could not update layer ${id} - layer not found in adapter`);
      return;
    }

    layer.type !== 'StorySegmentLayer' && mapLayer.setVisible(layer.visible);

    switch (layer.type) {
      case 'RasterLayer': {
        mapLayer.setOpacity(layer.parameters?.opacity ?? 1);
        break;
      }
      case 'VectorLayer': {
        const layerParams = layer.parameters as IVectorLayer;
        const jgisSource = layerParams.source
          ? this._model.sharedModel.getLayerSource(layerParams.source)
          : undefined;

        // Feature-store groups stay in place. The grammar rebuild uses only
        // the overlay source and drops the baseline tiles.
        if (
          jgisSource?.type !== 'FeatureStoreSource' &&
          Array.isArray(layerParams.symbologyState?.layers)
        ) {
          this._syncGrammarSubLayers(id, layer, mapLayer as Layer | LayerGroup);
          break;
        }

        if (mapLayer instanceof LayerGroup) {
          mapLayer.setVisible(layer.visible);
          if (jgisSource?.type === 'FeatureStoreSource') {
            const storeId = (jgisSource.parameters as IFeatureStoreSource)
              .storeId;
            if (storeId) {
              this._applyFeatureStoreGroupStyle(mapLayer, layer, storeId);
            }
            break;
          }

          const style = this.vectorLayerStyleRuleBuilder(layer);

          mapLayer.getLayers().forEach((child) => {
            const sub = child as Layer;
            sub.setOpacity(layerParams.opacity ?? 1);
            if (
              sub instanceof VectorImageLayer ||
              sub instanceof VectorTileLayer
            ) {
              sub.setStyle(style);
            }
          });
          break;
        }

        mapLayer.setOpacity(layerParams.opacity ?? 1);

        (mapLayer as VectorImageLayer).setStyle(
          this.vectorLayerStyleRuleBuilder(layer),
        );
        (mapLayer as VectorImageLayer).setDeclutter(
          layerParams.declutter ? id : false,
        );

        break;
      }
      case 'VectorTileLayer': {
        const layerParams = layer.parameters as IVectorTileLayer;
        const tileSource = layerParams.source
          ? this._model.getSource(layerParams.source)
          : undefined;

        if (
          mapLayer instanceof LayerGroup &&
          tileSource?.type === 'FeatureStoreSource'
        ) {
          mapLayer.setVisible(layer.visible);
          const storeId = (tileSource.parameters as IFeatureStoreSource)
            .storeId;
          if (storeId) {
            this._applyFeatureStoreGroupStyle(mapLayer, layer, storeId);
          }
          break;
        }

        mapLayer.setOpacity(layerParams.opacity ?? 1);

        (mapLayer as VectorTileLayer).setStyle(
          this.vectorLayerStyleRuleBuilder(layer),
        );
        (mapLayer as VectorTileLayer).setDeclutter(
          layerParams.declutter ? id : false,
        );

        break;
      }
      case 'HillshadeLayer': {
        // TODO figure out color here
        mapLayer.setOpacity(layer.parameters?.opacity ?? 0.3);
        break;
      }
      case 'ImageLayer': {
        mapLayer.setOpacity(layer.parameters?.opacity ?? 1);
        break;
      }
      case 'GeoTiffLayer': {
        if (Array.isArray(layer?.parameters?.symbologyState?.layers)) {
          this._syncGrammarSubLayers(id, layer, mapLayer as Layer | LayerGroup);
        } else {
          mapLayer.setOpacity(layer.parameters?.opacity);
          if (layer?.parameters?.color) {
            (mapLayer as RasterLayer).setStyle({
              color: layer.parameters.color,
            });
          }
        }
        break;
      }
      case 'GeoZarrLayer': {
        if (Array.isArray(layer?.parameters?.symbologyState?.layers)) {
          this._syncGrammarSubLayers(id, layer, mapLayer as Layer | LayerGroup);
          break;
        }

        if (layer?.parameters?.opacity !== undefined) {
          mapLayer.setOpacity(layer.parameters?.opacity);
        }

        const source = this._model.getSource(layer?.parameters?.source);
        const bands = (source?.parameters as any)?.bands || [];

        const style: any = {
          color: layer.parameters?.color ?? buildZarrColorStyle(bands),
          gamma: layer.parameters?.gamma ?? 1,
        };

        (mapLayer as RasterLayer).setStyle(style);

        break;
      }
      case 'OpenEOTileLayer': {
        if (Array.isArray(layer?.parameters?.symbologyState?.layers)) {
          this._syncGrammarSubLayers(id, layer, mapLayer as Layer | LayerGroup);
          break;
        }

        const layerParams = layer.parameters as IOpenEOTileLayer;
        const openeoLayer = mapLayer as RasterLayer;

        openeoLayer.setOpacity(layerParams.opacity ?? 1);

        break;
      }
      case 'StacLayer':
        mapLayer.setOpacity(layer.parameters?.opacity ?? 1);
        break;
    }
  }

  /**
   * Convenience method to get list layer IDs from the OpenLayers Map
   */
  private getLayerIDs(): string[] {
    return this._map
      .getLayers()
      .getArray()
      .map((layer) => layer.get('id'));
  }

  /**
   * Move layer `id` in the stack to `index`.
   *
   * @param id - id of the layer.
   * @param index - expected index of the layer.
   */
  private moveLayer(layerId: string, index: number): void {
    if (!this._map) {
      return;
    }

    const currentIndex = this.getLayerIndex(layerId);

    if (currentIndex === -1 || currentIndex === index) {
      return;
    }

    const collection = this._map.getLayers();
    const layer = collection.removeAt(currentIndex);

    if (!layer) {
      return;
    }

    collection.insertAt(index, layer);
  }

  /**
   * Convenience method to get a specific layer from OpenLayers Map
   * @param id Layer to retrieve
   */
  private getLayer(id: string) {
    if (!id) {
      return undefined;
    }

    return this._map
      .getLayers()
      .getArray()
      .find((layer) => layer.get('id') === id) as Layer | undefined;
  }

  /**
   * Convenience method to get a specific layer index from OpenLayers Map
   * @param id Layer to retrieve
   */
  private getLayerIndex(id: string) {
    return this._map
      .getLayers()
      .getArray()
      .findIndex((layer) => layer.get('id') === id);
  }

  /**
   * Add a source in the map.
   *
   * @param id - the source id.
   * @param source - the source object.
   */
  async addSource(id: string, source: IJGISSource): Promise<void> {
    this._log('info', `Loading source "${source.name ?? id}" (${source.type})`);
    let newSource;

    try {
      switch (source.type) {
        case 'RasterSource': {
          const sourceParameters = source.parameters as IRasterSource;

          const pmTiles =
            sourceParameters.url.endsWith('.pmtiles') ||
            sourceParameters.url.endsWith('pmtiles.gz');
          const url = this.computeSourceUrl(source);

          if (!pmTiles) {
            newSource = new XYZSource({
              interpolate: sourceParameters.interpolate,
              attributions: sourceParameters.attribution,
              minZoom: sourceParameters.minZoom,
              maxZoom: sourceParameters.maxZoom,
              tileSize: 256,
              url: url,
            });
          } else {
            newSource = new PMTilesRasterSource({
              interpolate: sourceParameters.interpolate,
              attributions: sourceParameters.attribution,
              tileSize: 256,
              url: url,
            });
          }

          break;
        }

        case 'RasterDemSource': {
          const sourceParameters = source.parameters as IRasterDemSource;

          newSource = new ImageTileSource({
            interpolate: sourceParameters.interpolate,
            url: this.computeSourceUrl(source),
            attributions: sourceParameters.attribution,
          });

          break;
        }

        case 'VectorTileSource': {
          const sourceParameters = source.parameters as IVectorTileSource;

          const pmTiles =
            sourceParameters.url.endsWith('.pmtiles') ||
            sourceParameters.url.endsWith('pmtiles.gz');
          const url = this.computeSourceUrl(source);

          if (!pmTiles) {
            const vtSourceOptions: ConstructorParameters<
              typeof VectorTileSource
            >[0] = {
              attributions: sourceParameters.attribution,
              minZoom: sourceParameters.minZoom,
              maxZoom: sourceParameters.maxZoom,
              url: await maybeProxied(
                url,
                this._model,
                sourceParameters.httpHeaders,
              ),
              format: new MVT({
                featureClass: RenderFeature,
              }),
            };

            newSource = new VectorTileSource(vtSourceOptions);
          } else {
            newSource = new PMTilesVectorSource({
              attributions: sourceParameters.attribution,
              url: url,
            });
          }

          newSource.on('tileloadend', (event: TileSourceEvent) => {
            const tile = event.tile as VectorTile<FeatureLike>;
            const features = tile.getFeatures();

            if (features && features.length > 0) {
              this._model.syncTileFeatures({
                sourceId: id,
                features,
              });
            }
          });

          break;
        }

        case 'OpenEOTileSource': {
          const sourceParameters = source.parameters as IOpenEOTileSource;

          newSource = new OpenEOTileSource(sourceParameters);
          newSource.on('tileloadstart', () => {
            this._tilesTotal += 1;
            this._reportTileProgress();
          });
          newSource.on(['tileloadend', 'tileloaderror'], () => {
            this._tilesLoaded += 1;
            this._reportTileProgress();
          });

          break;
        }

        case 'GeoJSONSource': {
          const data =
            source.parameters?.data ||
            (await loadFile({
              filepath: source.parameters?.path,
              type: 'GeoJSONSource',
              model: this._model,
            }));

          const viewProjection = this._map.getView().getProjection();
          const format = new GeoJSON({
            featureProjection: viewProjection,
          });

          // Force EPSG:4326 so a legacy GeoJSON `crs` (e.g. CRS84) does not
          // become dataProjection — OL has no transform CRS84 → custom EPSGs.
          const featureArray = format.readFeatures(data, {
            dataProjection: 'EPSG:4326',
            featureProjection: viewProjection,
          });

          const featureCollection = new Collection(featureArray);

          featureCollection.forEach((feature) => {
            feature.setId(getUid(feature));
          });

          newSource = new VectorSource({
            features: featureCollection,
          });

          break;
        }

        case 'ShapefileSource': {
          const parameters = source.parameters as IShapefileSource;

          const geojson = await loadFile({
            filepath: parameters.path,
            type: 'ShapefileSource',
            model: this._model,
          });

          const geojsonData = Array.isArray(geojson) ? geojson[0] : geojson;

          const format = new GeoJSON();

          newSource = new VectorSource({
            features: format.readFeatures(geojsonData, {
              dataProjection: 'EPSG:4326',
              featureProjection: this._map.getView().getProjection(),
            }),
          });
          break;
        }

        case 'ImageSource': {
          const sourceParameters = source.parameters as IImageSource;

          // Convert lon/lat array to extent
          // Get lon/lat from source coordinates
          const leftSide = Math.min(
            ...sourceParameters.coordinates.map((corner) => corner[0]),
          );
          const bottomSide = Math.min(
            ...sourceParameters.coordinates.map((corner) => corner[1]),
          );
          const rightSide = Math.max(
            ...sourceParameters.coordinates.map((corner) => corner[0]),
          );
          const topSide = Math.max(
            ...sourceParameters.coordinates.map((corner) => corner[1]),
          );

          const extent = [leftSide, bottomSide, rightSide, topSide];

          const imageUrl = await loadFile({
            filepath: sourceParameters.path,
            type: 'ImageSource',
            model: this._model,
          });

          newSource = new Static({
            interpolate: sourceParameters.interpolate,
            imageExtent: extent,
            projection: 'EPSG:4326',
            url: imageUrl,
            crossOrigin: '',
          });

          break;
        }

        case 'GeoTiffSource': {
          const sourceParameters = source.parameters as IGeoTiffSource;

          const addNoData = (url: (typeof sourceParameters.urls)[0]) => {
            return { ...url, nodata: 0 };
          };
          const sources = await Promise.all(
            sourceParameters.urls.map(async (sourceInfo) => {
              const isRemote =
                sourceInfo.url?.startsWith('http://') ||
                sourceInfo.url?.startsWith('https://');
              const isDataUrl = sourceInfo.url?.startsWith('data:');

              if (isRemote) {
                return {
                  ...addNoData(sourceInfo),
                  url: await maybeProxied(
                    sourceInfo.url!,
                    this._model,
                    sourceParameters.httpHeaders,
                  ),
                };
              } else if (isDataUrl) {
                // Inline base64 GeoTIFF embedded in the .jGIS doc.
                const blob = await (await fetch(sourceInfo.url!)).blob();
                return {
                  ...addNoData(sourceInfo),
                  url: URL.createObjectURL(blob),
                };
              } else {
                const geotiff = await loadFile({
                  filepath: sourceInfo.url ?? '',
                  type: 'GeoTiffSource',
                  model: this._model,
                });
                return {
                  ...addNoData(sourceInfo),
                  geotiff,
                  url: URL.createObjectURL(geotiff.file),
                };
              }
            }),
          );

          newSource = new GeoTIFFSource({
            interpolate: sourceParameters.interpolate,
            sources,
            normalize: sourceParameters.normalize,
            wrapX: sourceParameters.wrapX,
            ...(sourceParameters.projection
              ? { projection: sourceParameters.projection }
              : {}),
          });

          break;
        }

        case 'GeoZarrSource': {
          const sourceParameters = source.parameters as IGeoZarrSource;

          let bands: string[] = sourceParameters.bands || [];

          if (bands.length === 0) {
            let bandInfo: IZarrBandInfo[] = [];

            try {
              bandInfo = await getBandInfoFromZarr(sourceParameters.url);
            } catch (err) {
              console.warn('Failed to auto-detect Zarr bands:', err);
            }

            if (bandInfo.length > 0) {
              bands = getDefaultRGBBands(bandInfo);

              // Persist to model for future loads
              const updatedSource: IJGISSource = {
                ...source,
                parameters: {
                  ...sourceParameters,
                  bands,
                },
              };

              this._model.sharedModel.updateSource(id, updatedSource);
            } else {
              console.warn('No bands detected from Zarr store');
              bands = sourceParameters.bands?.length
                ? sourceParameters.bands
                : ['b04', 'b03', 'b02'];
            }
          }

          newSource = new GeoZarr({
            url: sourceParameters.url,
            bands,
            wrapX: sourceParameters.wrapX,
          });

          break;
        }

        case 'GeoPackageVectorSource': {
          const sourceParameters = source.parameters;

          if (!sourceParameters) {
            throw new Error('GeoPackageSource has no parameters');
          }

          const tableMap = await loadFile({
            filepath: sourceParameters.path,
            type: 'GeoPackageVectorSource',
            model: this._model,
          });

          const table = tableMap[sourceParameters.tables];
          const vectorSource = table.source;
          vectorSource['projection'] = getProjection(
            sourceParameters.projection,
          );
          newSource = vectorSource;
          break;
        }

        case 'GeoPackageRasterSource': {
          const sourceParameters = source.parameters;

          if (!sourceParameters) {
            throw new Error('GeoPackageSource has no parameters');
          }

          const tableMap = await loadFile({
            filepath: sourceParameters.path,
            type: 'GeoPackageRasterSource',
            model: this._model,
          });

          const { gpr, tileDao } = tableMap[sourceParameters.tables];

          const rasterSource = new XYZSource({
            minZoom: sourceParameters.minZoom ?? tileDao.minWebMapZoom,
            maxZoom: sourceParameters.maxZoom ?? tileDao.maxWebMapZoom,
            interpolate: sourceParameters.interpolate,
            url: '{z},{x},{y}',
            tileLoadFunction(tile: any, src) {
              const [z, x, y] = src.split(',').map(Number);
              gpr
                .getTile(x, y, z)
                .then((dataUri: any) => (tile.getImage().src = dataUri));
            },
            attributions: sourceParameters.attribution,
          });

          newSource = rasterSource;
          break;
        }

        case 'GeoParquetSource': {
          const parameters = source.parameters as IGeoParquetSource;

          const geojson = await loadFile({
            filepath: parameters.path,
            type: 'GeoParquetSource',
            model: this._model,
          });

          const geojsonData = Array.isArray(geojson) ? geojson[0] : geojson;

          const format = new GeoJSON();

          newSource = new VectorSource({
            features: format.readFeatures(geojsonData, {
              dataProjection: parameters.projection,
              featureProjection: this._map.getView().getProjection(),
            }),
          });
          break;
        }

        case 'MarkerSource': {
          const parameters = source.parameters as IMarkerSource;
          const point = new Point(
            fromLonLat(
              parameters.feature.coords,
              this._map.getView().getProjection(),
            ),
          );
          const marker = new Feature({
            type: 'icon',
            geometry: point,
          });

          // Replace color placeholder in SVG with the parameter color
          const markerColor = parameters.color || '#3463a0';
          const svgString = markerIcon.svgstr
            .replace('{{COLOR}}', markerColor)
            .replace('<svg', '<svg width="128" height="128"');

          const iconStyle = new Style({
            image: new Icon({
              src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`,
              scale: 0.25,
              anchor: [0.5, 1],
              anchorXUnits: 'fraction',
              anchorYUnits: 'fraction',
            }),
          });

          marker.setStyle(iconStyle);

          newSource = new VectorSource({
            features: [marker],
          });

          break;
        }

        case 'WmsTileSource': {
          const sourceParameters = source.parameters as IWmsTileSource;
          const url = sourceParameters.url;
          const selectedLayer = sourceParameters?.params?.layers;

          newSource = new TileWMSSource({
            attributions: sourceParameters?.attribution,
            url,
            params: {
              LAYERS: selectedLayer,
              TILED: true,
            },
            tileLoadFunction: (tile, src) => {
              void maybeProxied(
                src,
                this._model,
                sourceParameters.httpHeaders,
              ).then((proxyUrl) =>
                loadProxiedWmsTile(tile as ImageTile, proxyUrl),
              );
            },
          });

          break;
        }

        case 'FeatureStoreSource': {
          const parameters = source.parameters as IFeatureStoreSource;
          const storeId = parameters.storeId;
          if (!storeId) {
            throw new Error('FeatureStoreSource requires storeId');
          }

          newSource = new VectorSource();
          this._syncFeatureStoreOverlaySource(storeId, newSource);

          // The PostGIS table does not exist until the first fold, which
          // bumps baselineVersion from 0. Skip tipg until then.
          const baselineVersion = parameters.baselineVersion ?? 0;
          let baselineSource: VectorTileSource | undefined;

          if (baselineVersion > 0) {
            const relativeTemplate =
              parameters.tileUrlTemplate?.trim() ||
              buildFeatureStoreTileUrlTemplate(storeId, baselineVersion);

            const settings = ServerConnection.makeSettings();
            const base = settings.baseUrl.endsWith('/')
              ? settings.baseUrl
              : `${settings.baseUrl}/`;

            const tileUrl = `${base}${relativeTemplate.replace(/^\//, '')}`;
            baselineSource = new VectorTileSource({
              attributions: parameters.attribution,
              url: tileUrl,
              format: new MVT({
                featureClass: RenderFeature,
              }),
              tileLoadFunction: (tile, url) => {
                const vtTile = tile as VectorTile<RenderFeature>;
                vtTile.setLoader((extent, _resolution, projection) => {
                  return ServerConnection.makeRequest(url, {}, settings)
                    .then((response) => {
                      if (!response.ok) {
                        throw new Error(
                          `Baseline tile request failed: ${response.status}`,
                        );
                      }
                      return response.arrayBuffer();
                    })
                    .then((data) => {
                      const features = vtTile.getFormat().readFeatures(data, {
                        extent,
                        featureProjection: projection,
                      });

                      vtTile.setFeatures(features);
                      return features;
                    })
                    .catch((err: Error) => {
                      this._log(
                        'debug',
                        `Collaborative baseline tile error: ${err.message}`,
                      );
                      tile.setState(TileState.ERROR);
                      return [];
                    });
                });
              },
            });

            baselineSource.set('id', `${id}:baseline`);
          }

          this._featureStoreSources.set(storeId, {
            overlay: newSource,
            baseline: baselineSource,
          });
          break;
        }
      }
    } catch (err: any) {
      this._log(
        'error',
        `Failed to load source "${source.name ?? id}" (${source.type}): ${err.message}`,
      );
      return;
    }

    this._log(
      'info',
      `Source "${source.name ?? id}" (${source.type}) loaded successfully`,
    );
    newSource.set('id', id);

    // Forward OL tile/feature load errors to the JupyterLab log console.
    // These errors (CORS failures, network errors, etc.) are written directly
    // by the browser to DevTools and cannot be captured by console patching —
    // OL's own events are the only reliable interception point.
    let hasLoadedData = false;
    newSource.on(['tileloadend', 'featuresloadend'], () => {
      if (!hasLoadedData) {
        hasLoadedData = true;
        this._callbacks?.onSourceDataLoaded?.(id);
      }
    });
    newSource.on('tileloaderror', (evt: any) => {
      const url = evt?.tile?.getKey?.() ?? '';
      this._log(
        'error',
        `Tile load error for source "${id}"${url ? ': ' + url : ''}`,
      );
      if (!hasLoadedData && this._sources.get(id) === evt.target) {
        this._callbacks?.onSourceDataError?.(id);
      }
    });
    newSource.on('featuresloaderror', () => {
      this._log('error', `Features load error for source "${id}"`);
      if (!hasLoadedData) {
        this._callbacks?.onSourceDataError?.(id);
      }
    });

    // _sources is a list of OpenLayers sources
    this._sources.set(id, newSource);

    this._trackSourceExtZoom(id, newSource);
  }

  /**
   * Remove a source from the map.
   *
   * @param id - the source id.
   */
  removeSource(id: string): void {
    const jgisSource = this._model.getSource(id);

    if (jgisSource?.type === 'FeatureStoreSource') {
      const storeId = (jgisSource.parameters as IFeatureStoreSource).storeId;
      if (storeId) {
        this._featureStoreSources.delete(storeId);
        this._tombstoneKeys.delete(storeId);
      }
    }

    this._sources.delete(id);
  }

  /**
   * Updates the position and existence of layers in the OL map based on the layer IDs.
   *
   * @param layerIds - An array of layer IDs that should be present on the map.
   * @returns {} Nothing is returned.
   */
  async updateLayers(layerIds: string[]): Promise<void> {
    // get layers that are currently on the OL map
    const previousLayerIds = this.getLayerIDs();

    // Iterate over the new layer IDs:
    //   * Add layers to the map that are present in the list but not the map.
    //   * Remove layers from the map that are present in the map but not the list.
    //   * Update layer positions to match the list.
    for (
      let targetLayerPosition = 0;
      targetLayerPosition < layerIds.length;
      targetLayerPosition++
    ) {
      const layerId = layerIds[targetLayerPosition];
      const layer = this._model.sharedModel.getLayer(layerId);

      if (this._loadingLayers.has(layerId)) {
        continue;
      }

      if (!layer) {
        this._log(
          'warning',
          `Layer with ID ${layerId} does not exist in the shared model.`,
        );
        continue;
      }

      const mapLayer = this.getLayer(layerId);

      if (mapLayer !== undefined) {
        this.moveLayer(layerId, targetLayerPosition);
      } else {
        await this.addLayer(layerId, layer, targetLayerPosition);
      }

      const previousIndex = previousLayerIds.indexOf(layerId);
      if (previousIndex > -1) {
        previousLayerIds.splice(previousIndex, 1);
      }
    }

    // Remove layers that are no longer in the `layerIds` list.
    previousLayerIds.forEach((layerId) => {
      const layer = this.getLayer(layerId);
      if (layer !== undefined) {
        this._map.removeLayer(layer);
      }
    });

    // If a "zoom to layer" request arrived before its layer was on the map,
    // retry now that layers have been (re)built.
    if (
      this._pendingZoomLayerId &&
      this.getLayer(this._pendingZoomLayerId) !== undefined
    ) {
      const pendingId = this._pendingZoomLayerId;
      this._pendingZoomLayerId = null;
      this.onZoomToPosition(pendingId);
    }
  }

  convertFeatureToMs(args: string) {
    const json = JSON.parse(args);
    const { id: layerId, selectedFeature } = json;
    const olLayer = this.getLayer(layerId);
    const source = olLayer?.getSource() as VectorSource | undefined;

    if (!source) {
      return;
    }

    source.forEachFeature((feature) => {
      const time = feature.get(selectedFeature);
      const parsedTime = typeof time === 'string' ? Date.parse(time) : time;
      feature.set(`${selectedFeature}ms`, parsedTime);
    });
  }

  canZoomToLayer(id: string): boolean | undefined {
    if (!this._map) {
      return undefined;
    }

    const olLayer = this.getLayer(id);
    if (olLayer) {
      return this._getLayerZoomExtent(olLayer) !== undefined;
    }

    const layer = this._model.getLayer(id);
    if (layer?.type === 'StorySegmentLayer') {
      return hasValidStoryCamera(layer.parameters);
    }

    const stacExtent = this._getStacZoomExtent(layer);
    return stacExtent && isValidExtent(stacExtent);
  }

  onZoomToPosition(id: string) {
    // Check if the id is an annotation
    const annotation = this._model.annotationModel?.getAnnotation(id);
    if (annotation) {
      this.flyToPosition(annotation.position, annotation.zoom);
      return;
    }

    const olLayer = this.getLayer(id);
    if (!olLayer) {
      this._zoomToJgisLayerWithoutOlLayer(id, this._model.getLayer(id));
      return;
    }

    this._fitViewToExtent(this._getLayerZoomExtent(olLayer), id);
  }

  flyToPosition(
    center: { x: number; y: number },
    zoom: number,
    duration = 1000,
    transitionType?: 'linear' | 'immediate' | 'smooth',
    _pitch?: number,
    bearing?: number,
  ) {
    const view = this._map.getView();

    // Cancel any in-progress animations before starting new ones
    view.cancelAnimations();

    const targetCenter: Coordinate = [center.x, center.y];
    const rotation = bearing == null ? undefined : -toRadians(bearing);

    if (transitionType === 'linear') {
      // Linear: direct zoom
      view.animate({
        center: targetCenter,
        zoom: zoom,
        rotation,
        duration,
      });

      return;
    }

    if (transitionType === 'smooth') {
      // Smooth: zoom out, center, and zoom in
      // Centering takes full duration, zoom out completes halfway, zoom in starts halfway
      // 3 shows most of the map
      const zoomOutLevel = 3;

      // Start centering (full duration) and zoom out (50% duration) simultaneously
      view.animate({
        center: targetCenter,
        rotation,
        duration: duration,
      });
      // Chain zoom out -> zoom in (zoom in starts when zoom out completes)
      view.animate(
        {
          zoom: zoomOutLevel,
          duration: duration * 0.5,
        },
        {
          zoom: zoom,
          duration: duration * 0.5,
        },
      );

      return;
    }

    // Immediate move
    view.setCenter(targetCenter);
    view.setZoom(zoom);
    if (rotation !== undefined) {
      view.setRotation(rotation);
    }
  }

  moveToPosition(
    center: { x: number; y: number },
    zoom: number,
    duration = 1000,
    easing: 'ease' | 'linear' = 'ease',
  ) {
    const view = this._map.getView();
    const targetCenter: Coordinate = [center.x, center.y];

    view.cancelAnimations();

    if (!duration) {
      view.setZoom(zoom);
      view.setCenter(targetCenter);
      return;
    }

    view.animate({
      center: targetCenter,
      zoom,
      duration,
      easing: easing === 'linear' ? linear : undefined,
    });
  }

  computeFeatureFloaterPosition(
    feature: IIdentifiedFeature,
  ): { x: number; y: number } | undefined {
    const geometry = (feature?.geometry ?? feature?._geometry) as
      | Geometry
      | OLGeometry;

    if (!geometry) {
      return undefined;
    }

    if (geometry instanceof OLGeometry) {
      const extent = geometry.getExtent();
      const center = getCenter(extent);
      const pixels = this._map.getPixelFromCoordinate(center);
      if (pixels) {
        return { x: pixels[0], y: pixels[1] };
      }
      return undefined;
    }

    if (geometry.type === 'Point' && Array.isArray(geometry.coordinates)) {
      const pixels = this._map.getPixelFromCoordinate(geometry.coordinates);
      if (pixels) {
        return { x: pixels[0], y: pixels[1] };
      }
    }

    return undefined;
  }

  /**
   * Update a source in the map.
   *
   * @param id - the source id.
   * @param source - the source object.
   */
  async updateSource(id: string, source: IJGISSource): Promise<void> {
    // get the layer id associated with this source
    const layerId = this._sourceToLayerMap.get(id);
    // get the OL layer
    const mapLayer = this.getLayer(layerId);
    if (!mapLayer) {
      return;
    }
    // remove source being updated
    this.removeSource(id);
    // create updated source
    await this.addSource(id, source);

    // Collaborative sources use a LayerGroup (baseline VT + overlay).
    if (
      mapLayer instanceof LayerGroup &&
      source.type === 'FeatureStoreSource'
    ) {
      const parameters = source.parameters as IFeatureStoreSource;
      const storeSources = this._featureStoreSources.get(parameters.storeId);
      const overlay = storeSources?.overlay;
      const baseline = storeSources?.baseline;

      if (!overlay) {
        return;
      }

      const jgisLayer = this._model.getLayer(layerId)!;
      const overlayStyle = this.vectorLayerStyleRuleBuilder(jgisLayer);
      const baselineStyle = highlightTombstones(
        overlayStyle,
        this._tombstoneIds(parameters.storeId),
      );

      const children: Layer[] = [];

      if (baseline) {
        children.push(
          new VectorTileLayer({
            source: baseline,
            style: baselineStyle,
          }),
        );
      }

      children.push(
        new VectorImageLayer({
          source: overlay,
          style: overlayStyle,
        }),
      );

      if (parameters.storeId) {
        this._tombstoneKeys.set(
          parameters.storeId,
          tombstoneKey(this._tombstoneIds(parameters.storeId)),
        );
      }

      mapLayer.getLayers().clear();
      children.forEach((child) => mapLayer.getLayers().push(child));
      return;
    }

    // change source of target layer
    const nextOlSource = this._sources.get(id);
    if (!nextOlSource) {
      return;
    }

    // Grammar multi-layer symbology (and similar) uses a LayerGroup. Groups
    // have no setSource — push the rebuilt source onto each child instead.
    if (mapLayer instanceof LayerGroup) {
      for (const child of mapLayer.getLayers().getArray()) {
        if (typeof (child as Layer).setSource === 'function') {
          (child as Layer).setSource(nextOlSource);
        }
      }
      return;
    }

    mapLayer.setSource(nextOlSource);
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
   * Taken from https://openlayers.org/en/latest/examples/webgl-shaded-relief.html
   * @returns
   */
  private hillshadeMath = () => {
    // The method used to extract elevations from the DEM.
    // In this case the format used is Terrarium
    // red * 256 + green + blue / 256 - 32768
    //
    // Other frequently used methods include the Mapbox format
    // (red * 256 * 256 + green * 256 + blue) * 0.1 - 10000
    //
    function elevation(xOffset: number, yOffset: number) {
      const red = ['band', 1, xOffset, yOffset];
      const green = ['band', 2, xOffset, yOffset];
      const blue = ['band', 3, xOffset, yOffset];

      // band math operates on normalized values from 0-1
      // so we scale by 255
      return [
        '+',
        ['*', 255 * 256, red],
        ['*', 255, green],
        ['*', 255 / 256, blue],
        -32768,
      ];
    }
    // Generates a shaded relief image given elevation data.  Uses a 3x3
    // neighborhood for determining slope and aspect.
    const dp = ['*', 2, ['resolution']];
    const z0x = ['*', 2, elevation(-1, 0)];
    const z1x = ['*', 2, elevation(1, 0)];
    const dzdx = ['/', ['-', z1x, z0x], dp];
    const z0y = ['*', 2, elevation(0, -1)];
    const z1y = ['*', 2, elevation(0, 1)];
    const dzdy = ['/', ['-', z1y, z0y], dp];
    const slope = ['atan', ['sqrt', ['+', ['^', dzdx, 2], ['^', dzdy, 2]]]];
    const aspect = ['clamp', ['atan', ['-', 0, dzdx], dzdy], -Math.PI, Math.PI];
    const sunEl = ['*', Math.PI / 180, 45];
    const sunAz = ['*', Math.PI / 180, 46];

    const cosIncidence = [
      '+',
      ['*', ['sin', sunEl], ['cos', slope]],
      ['*', ['cos', sunEl], ['sin', slope], ['cos', ['-', sunAz, aspect]]],
    ];
    const scaled = ['*', 255, cosIncidence];

    return scaled;
  };

  private _syncGrammarSubLayers(
    id: string,
    layer: IJGISLayer,
    mapLayer: Layer | LayerGroup,
  ): void {
    const layerParams = layer.parameters as
      | IVectorLayer
      | IGeoTiffLayer
      | IGeoZarrLayer
      | undefined;
    const grammarState = layerParams?.symbologyState as
      | IGrammarSymbologyState
      | undefined;

    if (!grammarState || !Array.isArray(grammarState.layers)) {
      return;
    }

    const sourceId = layerParams?.source;
    const source = sourceId ? this._sources.get(sourceId) : undefined;
    const rows =
      source instanceof VectorSource
        ? source.getFeatures().map((f) => (f as Feature).getProperties())
        : [];
    const featureValues = extractEncodingFieldValues(grammarState, rows);
    const nextLayer = grammarToOLLayer({
      layer,
      layerId: id,
      source,
      featureValues,
      className: comparisonLayerClass(id),
      resolutionForZoom: this._resolutionForZoom,
    });

    if (mapLayer instanceof LayerGroup) {
      if (nextLayer instanceof LayerGroup) {
        const replacementLayers = nextLayer.getLayers().getArray();
        mapLayer.setOpacity(
          layerParams?.opacity ?? layer.parameters?.opacity ?? 1,
        );
        mapLayer.setVisible(layer.visible);
        mapLayer.setLayers(new Collection(replacementLayers));
        return;
      }

      // Collapse back to a single top-level layer so tools that expect a
      // concrete OL Layer (fly-to/identify) keep working.
      nextLayer.set('id', id);
      const index = this.getLayerIndex(id);
      if (index !== -1) {
        this._map.getLayers().setAt(index, nextLayer);
      }
      return;
    }

    nextLayer.set('id', id);
    const index = this.getLayerIndex(id);
    if (index !== -1) {
      this._map.getLayers().setAt(index, nextLayer);
    }
  }

  /**
   * Compute extent for layer or source
   */
  private _computeExtent(
    layer?: Layer | StacLayer,
    source?: any,
  ): number[] | undefined {
    try {
      if (source instanceof VectorSource) {
        const extent = source.getExtent();
        if (extent) {
          return extent;
        }
      }

      if (source instanceof TileSource || source instanceof VectorTileSource) {
        const tileGrid = source.getTileGrid();
        const extent = tileGrid?.getExtent();
        if (extent) {
          return extent;
        }
      }

      if (layer instanceof StacLayer) {
        const extent = layer.getExtent();
        if (extent) {
          return extent;
        }
      }
    } catch (error) {
      const detail =
        error instanceof Error
          ? error.message
          : typeof error === 'string'
            ? error
            : 'Unknown error';

      this._log('warning', `Failed to compute extent: ${detail}`);
    }

    return undefined;
  }

  private _fitViewToExtent(
    extent: number[] | undefined,
    layerId: string,
    options: { duration?: number; padding?: number[] } = {},
  ): void {
    if (!isValidExtent(extent)) {
      this._log('warning', `Layer ${layerId} extent is not valid.`);
      return;
    }

    this._map.getView().fit(extent, {
      size: this._map.getSize(),
      duration: options.duration ?? 500,
      ...(options.padding ? { padding: options.padding } : {}),
    });
  }

  private _getLayerZoomExtent(
    olLayer: Layer | LayerGroup,
  ): number[] | undefined {
    const extent = getZoomExtentForOlLayer(
      olLayer,
      this._map.getView().getProjection(),
      (layer, source) => this._computeExtent(layer, source),
    );
    if (!extent && olLayer instanceof StacLayer) {
      const stacExtent = this._computeExtent(olLayer);
      if (isValidExtent(stacExtent)) {
        return stacExtent;
      }
      const bbox = this._getStacZoomExtent(
        this._model.getLayer(olLayer.get('id')),
      );
      return isValidExtent(bbox) ? bbox : undefined;
    }
    return extent;
  }

  private _getStacZoomExtent(
    layer: IJGISLayer | undefined,
  ): number[] | undefined {
    if (layer?.type !== 'StacLayer') {
      return undefined;
    }

    const bbox = (layer.parameters as IStacLayer | undefined)?.data?.bbox;
    if (bbox?.length === 4) {
      return transformExtentToViewProjection(
        [...bbox],
        this._map.getView().getProjection(),
        getProjection('EPSG:4326'),
      );
    }
    return undefined;
  }

  private _zoomToJgisLayerWithoutOlLayer(
    id: string,
    jgisLayer: IJGISLayer | undefined,
  ): void {
    if (!jgisLayer) {
      return;
    }

    const stacExtent = this._getStacZoomExtent(jgisLayer);
    if (stacExtent) {
      this._fitViewToExtent(stacExtent, id, {
        padding: [250, 250, 250, 250],
      });
      return;
    }

    if (jgisLayer.type === 'StorySegmentLayer') {
      const params = jgisLayer.parameters as IStorySegmentLayer;
      const coords = fromLonLat(
        [params.longitude, params.latitude],
        this._map.getView().getProjection(),
      );
      const viewCenter = this._map.getView().getCenter();
      const alreadyCentered =
        viewCenter !== undefined &&
        Math.abs(viewCenter[0] - coords[0]) < 1e-9 &&
        Math.abs(viewCenter[1] - coords[1]) < 1e-9;

      if (!alreadyCentered) {
        this.flyToPosition(
          { x: coords[0], y: coords[1] },
          params.zoom,
          (params.transition.time ?? 1) * 1000,
          params.transition.type,
          params.pitch,
          params.bearing,
        );
      }

      return;
    }

    this._pendingZoomLayerId = id;
  }

  private _computeZoomFromExtent(extent: number[]): number | null {
    if (!this._map) {
      return null;
    }

    const view = this._map.getView();
    const size = this._map.getSize();

    const resolution = view.getResolutionForExtent(extent, size);
    const zoom = view.getZoomForResolution(resolution);

    return zoom ?? view.getZoom() ?? 0;
  }

  /**
   * Track source's extent and zoom in model's view state
   */
  private _trackSourceExtZoom(sourceId: string, olSource: Source): void {
    const extent = this._computeExtent(undefined, olSource);

    if (extent) {
      const projection = olSource?.getProjection?.()?.getCode?.();
      const zoom = this._computeZoomFromExtent(extent);

      if (zoom === null) {
        return;
      }

      const view: IViewState[string] = {
        extent,
        zoom,
        ...(projection && { projection }),
      };
      this._model.updateLayerViewState(sourceId, view);
    }
  }

  /**
   * Track layer's extent and zoom in model's view state
   */
  private _trackLayerViewState(
    layerId: string,
    olLayer: Layer | LayerGroup,
  ): void {
    const extent = this._getLayerZoomExtent(olLayer);
    if (!isValidExtent(extent)) {
      return;
    }
    const zoom = this._computeZoomFromExtent(extent);
    if (zoom === null) {
      return;
    }

    const view: IViewState[string] = {
      extent,
      zoom,
    };

    this._model.updateLayerViewState(layerId, view);
  }

  onFeatureStoresChanged = (): void => {
    for (const [storeId, { overlay }] of this._featureStoreSources) {
      this._syncFeatureStoreOverlaySource(storeId, overlay);
      this._refreshBaselineTombstoneStyle(storeId);
    }
  };

  private _tombstoneIds(storeId: string): string[] {
    if (!storeId) {
      return [];
    }

    const features = this._model.getFeatureStoreFeatures(storeId);
    const ids: string[] = [];
    for (const feature of Object.values(features)) {
      if (feature.deleted && feature.id) {
        ids.push(feature.id);
      }
    }

    return ids;
  }

  private _applyFeatureStoreGroupStyle(
    group: LayerGroup,
    layer: IJGISLayer,
    storeId: string,
  ): void {
    const layerParams = layer.parameters as IVectorLayer;
    const ids = this._tombstoneIds(storeId);
    const overlayStyle = this.vectorLayerStyleRuleBuilder(layer);
    const baselineStyle = highlightTombstones(overlayStyle, ids);

    group.getLayers().forEach((child) => {
      const sub = child as Layer;
      sub.setOpacity(layerParams.opacity ?? 1);
      if (sub instanceof VectorTileLayer) {
        sub.setStyle(baselineStyle);
      } else if (sub instanceof VectorImageLayer) {
        sub.setStyle(overlayStyle);
      }
    });

    this._tombstoneKeys.set(storeId, tombstoneKey(ids));
  }

  private _refreshBaselineTombstoneStyle(storeId: string): void {
    const ids = this._tombstoneIds(storeId);
    const key = tombstoneKey(ids);
    if (this._tombstoneKeys.get(storeId) === key) {
      return;
    }

    if (!this._featureStoreSources.get(storeId)?.baseline) {
      return;
    }

    for (const [layerId, layer] of Object.entries(this._model.getLayers())) {
      if (layer.type !== 'VectorLayer' && layer.type !== 'VectorTileLayer') {
        continue;
      }

      const sourceId = (layer.parameters as { source?: string }).source;
      if (!sourceId) {
        continue;
      }

      const source = this._model.getSource(sourceId);
      if (source?.type !== 'FeatureStoreSource') {
        continue;
      }

      if ((source.parameters as IFeatureStoreSource).storeId !== storeId) {
        continue;
      }

      const mapLayer = this.getLayer(layerId);
      if (mapLayer instanceof LayerGroup) {
        this._applyFeatureStoreGroupStyle(mapLayer, layer, storeId);
      }
    }
  }

  private _syncFeatureStoreOverlaySource(
    storeId: string,
    source: VectorSource,
  ): void {
    const features = this._model.getFeatureStoreFeatures(storeId);
    const viewProj = this._map.getView().getProjection();
    const format = new GeoJSON();
    const olFeatures: Feature[] = [];

    for (const feature of Object.values(features)) {
      if (feature.deleted) {
        continue;
      }

      const geometry = format.readGeometry(feature.geometry, {
        // Overlay geometries are always stored in EPSG:4326 (matches PostGIS).
        dataProjection: 'EPSG:4326',
        featureProjection: viewProj,
      });

      if (!geometry) {
        continue;
      }

      const olFeature = new Feature({ geometry });
      olFeature.setId(feature.id);
      olFeature.setProperties({ ...feature.props, _id: feature.id });
      olFeatures.push(olFeature);
    }

    source.clear(true);
    source.addFeatures(olFeatures);
  }

  /**
   * Normalize tipg MVT attributes from PostGIS for identify tool.
   */
  private _normalizeTipgBaselineProperties(
    raw: Record<string, unknown>,
  ): IIdentifiedFeature | undefined {
    const drop = new Set(['layer', 'geometry']);
    const out: IIdentifiedFeature = {};

    for (const [key, value] of Object.entries(raw)) {
      if (drop.has(key)) {
        continue;
      }

      if (key === 'id') {
        if (typeof value === 'string' || typeof value === 'number') {
          out._id = String(value);
        }
        continue;
      }

      out[key] = value;
    }

    return Object.keys(out).length > 0 ? out : undefined;
  }

  /**
   * Identify tipg MVT baseline features for a feature store layer.
   * Overlay identify uses Select interaction
   * This only hit-tests the baseline VectorTileLayer.
   */
  private _identifyFeatureStoreBaseline(
    e: MapBrowserEvent<any>,
    layerId: string,
    parameters: IFeatureStoreSource,
  ): void {
    const storeId = parameters.storeId;
    if (!storeId) {
      return;
    }

    const baselineSource = this._featureStoreSources.get(storeId)?.baseline;
    const mapLayer = this.getLayer(layerId);
    if (!baselineSource || !(mapLayer instanceof LayerGroup)) {
      return;
    }

    const baselineLayer = mapLayer
      .getLayers()
      .getArray()
      .find(
        (child) =>
          child instanceof VectorTileLayer &&
          child.getSource() === baselineSource,
      ) as VectorTileLayer | undefined;

    if (!baselineLayer) {
      return;
    }

    const geometries: OLGeometry[] = [];
    const features: IIdentifiedFeatureEntry[] = [];

    this._map.forEachFeatureAtPixel(
      e.pixel,
      (feature: FeatureLike) => {
        let geom: OLGeometry | undefined;
        if (feature instanceof RenderFeature) {
          geom = toGeometry(feature);
        }

        const rawProps = feature.getProperties() as Record<string, unknown>;
        const normalized = this._normalizeTipgBaselineProperties(rawProps);

        if (normalized) {
          features.push({
            feature: normalized,
            floaterOpen: false,
          });
        }

        if (geom) {
          geometries.push(geom);
        }

        return true;
      },
      {
        layerFilter: (layer) => layer === baselineLayer,
        hitTolerance: 3,
      },
    );

    // Only sync when we actually hit baseline features so we do not wipe
    // overlay identify results produced by Select on the same click.
    if (features.length === 0) {
      return;
    }

    this._model.syncIdentifiedFeatures(
      features,
      this._model.getClientId().toString(),
    );

    for (const geom of geometries) {
      this._model.highlightFeatureSignal.emit(geom);
    }
  }

  get drawTool(): IDrawToolAdapter {
    return this._drawTool;
  }

  get supportedFeatures() {
    return OPENLAYERS_FEATURES;
  }

  private _map: OlMap;
  private _sourceToLayerMap = new Map();
  private _sources = new Map<string, any>();
  private _model: IJupyterGISModel;
  private _mainViewId?: string;
  private _drawTool: IDrawToolAdapter;
  private _mapKey?: string;
  private _pendingZoomLayerId: string | null = null;
  private _comparison: IMapLayerComparison | null = null;
  private _comparisonKey?: EventsKey;
  private _loggerRegistry?: ILoggerRegistry;
  private _loadingLayers: Set<string>;
  private _tilesLoaded = 0;
  private _tilesTotal = 0;
  private _highlightLayerRef: {
    current: VectorImageLayer<VectorSource> | null;
  } = { current: null };
  private _callbacks?: IMapAdapterCallbacks;
  private _zoomControl?: Zoom;
  private _controlsTarget?: HTMLElement;
  private _spectaRemovedInteractions: Interaction[] = [];
  private _spectaZoomControlWasRemoved = false;
  private _lastPointerCoord: Coordinate | null = null;
  private _geolocation?: Geolocation;
  private _geolocationSource?: VectorSource;
  private _geolocationPositionFeature?: Feature;
  private _geolocationAccuracyFeature?: Feature;
  private _locationIndicatorActive = false;
  private _featureAttributeCache: Map<string | number, any> = new Map();
  private _featureStoreSources = new Map<
    string,
    { overlay: VectorSource; baseline?: VectorTileSource }
  >();
  private _tombstoneKeys = new Map<string, string>();

  private _log(
    level: 'debug' | 'info' | 'warning' | 'error' | 'critical',
    message: string,
  ): void {
    // Always mirror to the browser console regardless of whether the JupyterLab
    // logger is available.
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

    // Forward to JupyterLab log console when available.
    this._loggerRegistry
      ?.getLogger(this._model.filePath)
      .log({ type: 'text', level, data: message });
  }
}
