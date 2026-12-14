import type {
  IDict,
  IIdentifiedFeature,
  IJGISLayer,
  IJGISLayers,
  IJGISOptions,
  IJGISSource,
  IJGISSources,
  IJGISUIState,
  IJupyterGISModel,
  IMapAdapterType,
  JgisCoordinates,
} from '@jupytergis/schema';
import { Notification } from '@jupyterlab/apputils';
import { ILoggerRegistry } from '@jupyterlab/logconsole';
import type { Feature as GeoJSONFeature, Geometry } from 'geojson';

import type { IDrawToolAdapter } from '@/src/features/draw-tool';

import { ClientPointer } from './CollaboratorPointers';
import {
  IMapAdapterFeatures,
  MAPLIBRE_FEATURES,
  OPENLAYERS_FEATURES,
} from './mapAdapterFeatures';
import type {
  IMapAdapterRegistration,
  IJupyterGISMapAdapterRegistry,
} from './mapAdapterRegistry';

/**
 * Renderer used when a document does not specify one.
 */
export const DEFAULT_MAP_ADAPTER: IMapAdapterType = 'openlayers';

export const VIEWPORT_SYNC_INTERVAL = 200;

export interface IMapProjection {
  code: string;
  units: string;
}

/**
 * Cursor position in the view projection for the status bar.
 */
export interface ICursorReadout {
  x: number;
  y: number;
  unit: string;
}

export type CursorCoordMode = 'degrees' | 'meters' | 'projection';

/**
 * Built by MainView from `ICursorReadout` + `CursorCoordMode`.
 */
export type ICursorDisplay =
  | { mode: 'degrees'; lon: number; lat: number }
  | { mode: 'meters'; x: number; y: number }
  | { mode: 'projection'; x: number; y: number; unit: string };

export interface IMapLayerComparison {
  /** The compared layers: the first shows on the left, the second on the right. */
  layers: [string, string];
  /** Divider position, expressed as proportion of map width between 0 and 1. */
  position: number;
}

/**
 * Minimal abstraction layer between MainView and map engines.
 *
 * Keep this interface small initially.
 * More methods can be added as MapLibre support grows.
 */
export interface IMapAdapter {
  initialize(target: HTMLElement, options: IMapAdapterOptions): Promise<void>;
  destroy(): void;

  addLayer(id: string, layer: IJGISLayer, index?: number): Promise<void>;
  removeLayer(id: string): void;

  getZoom(): number;
  getViewportId(): string;
  getProjection(): IMapProjection;
  setProjection(code: string): IMapProjection | undefined;
  getPixelFromCoordinate(coordinate: number[]): [number, number];

  registerMap(path?: string): void;
  unregisterMap(): void;

  onZoomToPosition(id: string): void;
  convertFeatureToMs(args: string): void;
  updateClientPointerPositions(
    clientPointers: Record<number, ClientPointer>,
  ): Record<number, ClientPointer>;
  handleLocationIndicatorToggled(uiState: IJGISUIState): void;
  flyToGeometry(geometry: Geometry): void;
  highlightFeatureOnMap(featureOrGeometry: GeoJSONFeature | Geometry): void;
  handleGeolocationChanged(newPosition: JgisCoordinates): void;
  startLocationIndicator(): void;
  stopLocationIndicator(): void;
  computeFeatureFloaterPosition(
    feature: IIdentifiedFeature,
  ): { x: number; y: number } | undefined;
  toLonLat(coordinate: number[], projection?: IMapProjection): number[];
  handleDrawModeChanged(isDrawing: boolean): void;
  flyToPosition(
    center: JgisCoordinates,
    zoom: number,
    duration?: number,
    transitionType?: 'linear' | 'immediate' | 'smooth',
    pitch?: number,
    bearing?: number,
  ): void;
  moveToPosition(
    center: JgisCoordinates,
    zoom: number,
    duration?: number,
    easing?: 'ease' | 'linear',
  ): void;

  applyOptions(
    options: IJGISOptions,
  ): { code: string; units: string } | undefined;

  updateLayer(id: string, layer: IJGISLayer, oldLayer?: IDict): Promise<void>;
  updateLayers(layerIds: string[]): Promise<void>;

  clearHighlightIfNotIdentifying(): void;

  addSource(id: string, source: IJGISSource): Promise<void>;

  removeSource(id: string): void;

  updateSource(id: string, source: IJGISSource): Promise<void>;

  /** Adds or removes the zoom +/- control, matching `enabled`. */
  setZoomButtonsEnabled(enabled: boolean | undefined): void;

  /** Enables or disables pan/zoom navigation (used while following a user). */
  setNavigationEnabled(enabled: boolean): void;

  /** Clips each compared layer to its side of a divider; `null` clears it. */
  setLayerComparison(comparison: IMapLayerComparison | null): void;

  /** Removes the FullScreen control. */
  enterPresentationMode(): void;

  /** Restores whatever enterPresentationMode() removed. */
  exitPresentationMode(): void;

  drawTool: IDrawToolAdapter;
  onFeatureStoresChanged(): void;

  readonly supportedFeatures: IMapAdapterFeatures;
}

export interface IMapAdapterOptions {
  projection?: string;
  center?: [number, number];
  /** Raw [longitude, latitude] in degrees; */
  lonLat?: [number, number];
  zoom?: number;
  rotation?: number;
  pitch?: number;
  layers?: IJGISLayers;
  sources?: IJGISSources;
  controlsTarget?: HTMLElement;
  zoomButtonsEnabled?: boolean;
  isSpectaMode?: boolean;
  mainViewId?: string;
  callbacks?: IMapAdapterCallbacks;
  loggerRegistry?: ILoggerRegistry;
}

/**
 * Hooks for the bits of `generateMap` that are genuinely MainView's
 * concern (React state, Lumino context menu) rather
 * than the map engine's.
 */
export interface IMapAdapterCallbacks {
  onPostRender?: () => void;
  onScaleChange?: (scale: number) => void;
  onCursorChange?: (cursor: ICursorReadout | null) => void;
  onContextMenu?: (
    event: MouseEvent,
    lastPointerCoord: number[] | null,
  ) => void;
  onDrawLayerIdChange?: (layerId: string | undefined) => void;
  onDrawGeometryLabelChange?: (label: string) => void;
  onAllLayersSettled?: () => void;
  onLayerInserted?: (layerCount: number) => void;
  onLayerAddStarted?: () => void;
  onLayerAddSettled?: (id: string) => void;
  onLayerError?: (id: string, message: string) => void;
  onLayerLoaded?: (id: string) => void;
  onTileProgress?: (loaded: number, total: number) => void;
  onSourceDataError?: (sourceId: string) => void;
  onSourceDataLoaded?: (sourceId: string) => void;
  onClientPointerPositionChanged?: () => void;
}

export const OPENLAYERS_REGISTRATION: IMapAdapterRegistration = {
  features: OPENLAYERS_FEATURES,
  load: async () =>
    (await import('./adapters/openlayers/openlayersAdapter')).OpenLayersAdapter,
};

export const MAPLIBRE_REGISTRATION: IMapAdapterRegistration = {
  features: MAPLIBRE_FEATURES,
  load: async () =>
    (await import('./adapters/maplibre/maplibreAdapter')).MapLibreAdapter,
};

export async function createMapAdapter(
  type: IMapAdapterType,
  model: IJupyterGISModel,
  registry: IJupyterGISMapAdapterRegistry,
): Promise<IMapAdapter> {
  let registration = registry.get(type);
  if (!registration) {
    registration = registry.get(DEFAULT_MAP_ADAPTER);
    if (!registration) {
      throw new Error(`Unknown map adapter type: ${JSON.stringify(type)}`);
    }
    Notification.warning(
      `Map renderer "${type}" is not available, using ${registration.features.name} instead.`,
      { autoClose: 5000 },
    );
  }
  const Adapter = await registration.load();
  return new Adapter(model);
}
