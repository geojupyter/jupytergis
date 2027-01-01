import { MapChange } from '@jupyter/ydoc';
import {
  IAnnotation,
  IAnnotationModel,
  IDict,
  IJGISFilterItem,
  IJGISFormSchemaRegistry,
  IJGISLayer,
  IJGISLayerDocChange,
  IJGISLayerTreeDocChange,
  IJGISOptions,
  IJGISSource,
  IJGISSourceDocChange,
  IJupyterGISClientState,
  IJupyterGISDoc,
  IJupyterGISDocChange,
  IJupyterGISModel,
  JupyterGISModel,
  IJupyterGISSettings,
  DEFAULT_PROJECTION,
  IMapAdapterType,
  IIdentifiedFeature,
  IIdentifiedFeatures,
  JgisCoordinates,
  IJGISUIState,
} from '@jupytergis/schema';
import { showErrorMessage } from '@jupyterlab/apputils';
import type { ILoggerRegistry } from '@jupyterlab/logconsole';
import { IObservableMap, ObservableMap } from '@jupyterlab/observables';
import { User } from '@jupyterlab/services';
import { IStateDB } from '@jupyterlab/statedb';
import { CommandRegistry } from '@lumino/commands';
import { JSONValue } from '@lumino/coreutils';
import { ContextMenu, Menu } from '@lumino/widgets';
import type { Feature as GeoJSONFeature, Geometry } from 'geojson';
import * as React from 'react';

import { CommandIDs } from '@/src/constants';
import AnnotationFloater from '@/src/features/annotations/components/AnnotationFloater';
import { EditFeatureAttributesDialog } from '@/src/features/draw-tool/components/EditFeatureAttributesDialog';
import { FollowDialogMirror } from '@/src/features/follow';
import FeatureFloater from '@/src/features/identify/components/FeatureFloater';
import { PlaceSearch } from '@/src/features/place-search/PlaceSearch';
import {
  getStoryPresentationMode,
  isVerticalScrollPresentation,
} from '@/src/features/story/presentation/getStoryPresentationMode';
import { useIsMobile } from '@/src/shared/hooks/useIsMobile';
import { isLightTheme, throttle } from '@/src/tools';
import StatusBar from '@/src/workspace/statusbar/StatusBar';

import { getFeatureIdentifier } from '../features/identify/utils/getFeatureIdentifier';
import { openEOEvents } from '../features/layers/openeo/connection';
import type { IStoryViewerPanelHandle } from '../features/story/StoryViewerPanel';
import { ClientPointer } from './CollaboratorPointers';
import { MainViewMapSurface } from './components/MainViewMapSurface';
import { MainViewOverlayLayer } from './components/MainViewOverlayLayer';
import { MainViewSidePanels } from './components/MainViewSidePanels';
import { MainViewStoryStage } from './components/MainViewStoryStage';
import { PositionedFloater } from './components/PositionedFloater';
import { SwipeDivider } from './components/SwipeDivider';
import {
  loadCursorCoordMode,
  saveCursorCoordMode,
  toCursorDisplay,
} from './cursorDisplay';
import {
  createGeoJSONFeaturePatcher,
  type PatchGeoJSONFeatureAttributes,
} from './geoJsonFeaturePatch';
import {
  clearLayerError,
  clearLayerErrors,
  setLayerError,
} from './layersErrorRegistry';
import { MainViewModel } from './mainviewmodel';
import {
  createMapAdapter,
  CursorCoordMode,
  ICursorDisplay,
  ICursorReadout,
  IMapAdapter,
  IMapLayerComparison,
  DEFAULT_MAP_ADAPTER,
  VIEWPORT_SYNC_INTERVAL,
} from './mapAdapter';
import type { IJupyterGISMapAdapterRegistry } from './mapAdapterRegistry';
import { setMapFeatures } from './mapFeaturesRegistry';
import TemporalSlider from './TemporalSlider';

/** Duration of the initial ease-in when you start following someone. */
const FOLLOW_JUMP_DURATION = 500;
const MAP_SELECTORS = ['.ol-viewport', '.maplibregl-canvas-container'];

interface IMainViewProps {
  viewModel: MainViewModel;
  mapAdapterRegistry: IJupyterGISMapAdapterRegistry;
  state?: IStateDB;
  formSchemaRegistry?: IJGISFormSchemaRegistry;
  annotationModel?: IAnnotationModel;
  loggerRegistry?: ILoggerRegistry;
  /** True when viewport matches (max-width: 960px). Injected by MainViewWithObserver. */
  isMobile: boolean;
  containerRef: React.RefObject<HTMLDivElement>;
}

interface IStates {
  id: string; // ID of the component, it is used to identify which component
  //is the source of awareness updates.
  loading: boolean;
  lightTheme: boolean;
  remoteUser?: User.IIdentity | null;
  annotations: IDict<IAnnotation>;
  clientPointers: IDict<ClientPointer>;
  viewProjection: { code: string; units: string };
  loadingLayer: boolean;
  tileProgress: { loaded: number; total: number };
  cursorCoordMode: CursorCoordMode;
  cursorDisplay: ICursorDisplay | null;
  loadingErrors: Array<{ id: string; error: any; index: number }>;
  displayTemporalController: boolean;
  filterStates: IDict<IJGISFilterItem | undefined>;
  isDrawing: boolean;
  drawGeometryLabel: string | undefined;
  currentDrawLayerId: string | undefined;
  jgisSettings: IJupyterGISSettings;
  isSpectaPresentation: boolean;
  initialLayersReady: boolean;
  identifyFeatureFloatersVersion: number;
  comparison: IMapLayerComparison | null;
  /** Feature whose attributes are being edited from the map context menu. */
  editedFeature: { featureId: string; attributes: IDict<any> } | null;
}

export class MainView extends React.Component<IMainViewProps, IStates> {
  constructor(props: IMainViewProps) {
    super(props);
    this._state = props.state;

    this._formSchemaRegistry = props.formSchemaRegistry;

    this._annotationModel = props.annotationModel;

    this._loggerRegistry = props.loggerRegistry;

    // Enforce the map to take the full available width in the case of Jupyter Notebook viewer
    const el = document.getElementById('main-panel');

    if (el) {
      const setWidthOneHundred = (selector: string) => {
        (document.querySelector(selector) as HTMLElement).style.setProperty(
          'width',
          '100%',
        );
      };
      //We need to observe the size to counteract
      //What the default jupyter plugin will try
      //To do dynamically with the width
      const resizeObserver = new ResizeObserver(() => {
        el.style.setProperty('width', '100%');
        el.style.setProperty('max-width', '100%');
        el?.style.setProperty('left', '0px');

        setWidthOneHundred('#main-panel jp-toolbar');
        setWidthOneHundred('#main-panel .lm-SplitPanel ');

        setWidthOneHundred(
          '#main-panel   .lm-SplitPanel .lm-SplitPanel-child ',
        );
      });

      resizeObserver.observe(el);
    }

    this._mainViewModel = this.props.viewModel;
    this._mainViewModel.viewSettingChanged.connect(this._onViewChanged, this);

    this._model = this._mainViewModel.jGISModel;
    this._patchGeoJSONFeatureAttributes = createGeoJSONFeaturePatcher({
      model: this._model,
      persistAndRefreshSource: this.persistAndRefreshSource,
    });
    this._model.themeChanged.connect(this._handleThemeChange, this);

    this._model.sharedOptionsChanged.connect(
      this._onSharedOptionsChanged,
      this,
    );
    this._model.temporalControllerActiveChanged.connect(
      this._handleTemporalControllerActiveChanged,
      this,
    );
    const remoteUserSignals = [
      this._model.remoteUserChanged,
      this._model.viewportStateChanged,
    ];
    remoteUserSignals.forEach((signal) =>
      signal.connect(this._handleRemoteUserChanged, this),
    );
    this._followDialogMirror = new FollowDialogMirror(this._model);
    this._model.pointerChanged.connect(this._handlePointerChanged, this);
    this._model.selectedChanged.connect(
      this._handleTemporalControllerActiveChanged,
      this,
    );
    this._model.selectedChanged.connect(this._handleSelectedChanged, this);
    this._model.sharedLayersChanged.connect(this._onLayersChanged, this);
    this._model.sharedLayerTreeChanged.connect(this._onLayerTreeChange, this);
    this._model.sharedSourcesChanged.connect(this._onSourcesChange, this);
    this._model.sharedModel.changed.connect(this._onSharedModelStateChange);
    this._model.sharedAnnotationsChanged.connect(
      this._onAnnotationsChanged,
      this,
    );
    this._model.featureStoresChanged.connect(
      this._onFeatureStoresChanged,
      this,
    );

    this._model.identifiedFeaturesChanged.connect(
      this._handleIdentifiedFeaturesChanged,
      this,
    );
    this._model.settingsChanged.connect(this._onSettingsChanged, this);
    this._model.updateLayerSignal.connect(this._triggerLayerUpdate, this);
    this._model.storyPreviewActiveChanged.connect(
      this._onStoryPreviewActiveChanged,
      this,
    );

    // After a user signs in to an OpenEO server, rebuild any of this
    // document's OpenEO tile sources whose serverUrl matches — they
    // would have failed to construct on document load when CONNECTIONS
    // was still empty.
    openEOEvents.connected.connect(this._onOpenEOConnected, this);

    // Keep draw UI/interactions in sync with the exclusive map mode.
    this._model.modeChanged.connect(this._handleModeChanged, this);

    void Promise.resolve().then(() => {
      void this._syncSettingsFromRegistry();
    });

    this.state = {
      id: this._mainViewModel.id,
      lightTheme: isLightTheme(),
      loading: true,
      annotations: {},
      clientPointers: {},
      viewProjection: { code: '', units: '' },
      loadingLayer: false,
      tileProgress: { loaded: 0, total: 0 },
      cursorCoordMode: loadCursorCoordMode(),
      cursorDisplay: null,
      loadingErrors: [],
      displayTemporalController: false,
      filterStates: {},
      isDrawing: false,
      drawGeometryLabel: '',
      currentDrawLayerId: undefined,
      jgisSettings: this._model.jgisSettings,
      isSpectaPresentation: this._model.isStoryPresentationActive(),
      initialLayersReady: false,
      identifyFeatureFloatersVersion: 0,
      comparison: null,
      editedFeature: null,
    };

    this._commands = new CommandRegistry();
    this._contextMenu = new ContextMenu({
      commands: this._commands,
    });
  }

  async componentDidMount(): Promise<void> {
    this.setState({
      annotations: this._model.sharedModel.getAnnotations(),
    });
    if (this._loggerRegistry) {
      const logger = this._loggerRegistry.getLogger(this._model.filePath);
      logger.level = 'debug';
    }

    window.addEventListener('resize', this._handleWindowResize);
    const options = this._model.getOptions();
    const projection = options.projection ?? DEFAULT_PROJECTION;
    const mapAdapterType: IMapAdapterType =
      options.mapAdapter ?? DEFAULT_MAP_ADAPTER;
    const lonLat: [number, number] =
      options.longitude !== undefined && options.latitude !== undefined
        ? [options.longitude, options.latitude]
        : [0, 0];
    const zoom = options.zoom !== undefined ? options.zoom : 1;

    await this.generateMap(lonLat, zoom, projection, mapAdapterType);

    this._syncComparison();

    if (window.jupytergisMaps !== undefined) {
      // The shared model only emits a path change when the document is renamed,
      // so on a normal open the path has to be read directly.
      this._documentPath ??=
        (this._model.sharedModel.getState('path') as string | undefined) ||
        this._model.filePath ||
        undefined;
      this._mapAdapter?.registerMap(this._documentPath);
    }

    this._model.geolocationChanged.connect(this._geolocationListener, this);
    this._model.flyToGeometrySignal.connect(this._flyToGeometryListner, this);
    this._model.projectionChangedSignal.connect(
      this._projectionChangedListener,
      this,
    );
    this._model.deleteDrawSelection.connect(this._deleteDrawSelection, this);
    this._model.uiStateChanged.connect(
      this._handleLocationIndicatorListner,
      this,
    );
    this._model.highlightFeatureSignal.connect(
      this._highlightFeatureListner,
      this,
    );
    this._model.zoomToPositionSignal.connect(
      this._onZoomToPositionListner,
      this,
    );
    this._model.addFeatureAsMsSignal.connect(
      this._convertFeatureToMsListner,
      this,
    );

    this._handleRemoteUserChanged();
    this._handlePointerChanged();
    this._handleTemporalControllerActiveChanged();
    this._handleSelectedChanged();
    this._mainViewModel.initSignal();
    if (this.state.isSpectaPresentation && !this._spectaModeSetupDone) {
      this._setupSpectaMode();
      this._spectaModeSetupDone = true;
    }
  }

  componentDidUpdate(prevProps: IMainViewProps, prevState: IStates): void {
    const enteredPresentation =
      !prevState.isSpectaPresentation && this.state.isSpectaPresentation;
    const exitedPresentation =
      prevState.isSpectaPresentation && !this.state.isSpectaPresentation;

    if (enteredPresentation && !this._spectaModeSetupDone) {
      this._setupSpectaMode();
      this._spectaModeSetupDone = true;
    }

    if (exitedPresentation && this._spectaModeSetupDone) {
      this._teardownSpectaMode();
      this._spectaModeSetupDone = false;
    }
  }

  componentWillUnmount(): void {
    window.removeEventListener('resize', this._handleWindowResize);
    this._mainViewModel.viewSettingChanged.disconnect(
      this._onViewChanged,
      this,
    );

    this._model.themeChanged.disconnect(this._handleThemeChange, this);
    this._model.settingsChanged.disconnect(this._onSettingsChanged, this);
    this._model.sharedOptionsChanged.disconnect(
      this._onSharedOptionsChanged,
      this,
    );
    this._model.sharedLayersChanged.disconnect(this._onLayersChanged, this);
    this._model.sharedLayerTreeChanged.disconnect(
      this._onLayerTreeChange,
      this,
    );
    this._model.sharedSourcesChanged.disconnect(this._onSourcesChange, this);
    this._model.featureStoresChanged.disconnect(
      this._onFeatureStoresChanged,
      this,
    );
    this._model.sharedModel.changed.disconnect(this._onSharedModelStateChange);
    this._model.sharedAnnotationsChanged.disconnect(
      this._onAnnotationsChanged,
      this,
    );

    this._model.temporalControllerActiveChanged.disconnect(
      this._handleTemporalControllerActiveChanged,
      this,
    );
    const remoteUserSignals = [
      this._model.remoteUserChanged,
      this._model.viewportStateChanged,
    ];
    remoteUserSignals.forEach((signal) =>
      signal.disconnect(this._handleRemoteUserChanged, this),
    );
    this._followDialogMirror?.dispose();
    this._followDialogMirror = null;
    openEOEvents.connected.disconnect(this._onOpenEOConnected, this);
    this._model.pointerChanged.disconnect(this._handlePointerChanged, this);
    this._model.updateLayerSignal.disconnect(this._triggerLayerUpdate, this);
    this._model.selectedChanged.disconnect(
      this._handleTemporalControllerActiveChanged,
      this,
    );
    this._model.selectedChanged.disconnect(this._handleSelectedChanged, this);
    this._model.identifiedFeaturesChanged.disconnect(
      this._handleIdentifiedFeaturesChanged,
      this,
    );
    this._model.storyPreviewActiveChanged.disconnect(
      this._onStoryPreviewActiveChanged,
      this,
    );
    this._model.geolocationChanged.disconnect(this._geolocationListener, this);
    this._model.uiStateChanged.disconnect(
      this._handleLocationIndicatorListner,
      this,
    );
    this._model.highlightFeatureSignal.disconnect(
      this._highlightFeatureListner,
      this,
    );
    this._model.flyToGeometrySignal.disconnect(
      this._flyToGeometryListner,
      this,
    );
    this._model.projectionChangedSignal.disconnect(
      this._projectionChangedListener,
      this,
    );
    this._model.deleteDrawSelection.disconnect(this._deleteDrawSelection, this);
    this._model.zoomToPositionSignal.disconnect(
      this._onZoomToPositionListner,
      this,
    );
    this._model.addFeatureAsMsSignal.disconnect(
      this._convertFeatureToMsListner,
      this,
    );
    // Clean up story scroll listener
    this._cleanupStoryScrollListener();

    this._mapAdapter?.unregisterMap();

    this._model.modeChanged.disconnect(this._handleModeChanged, this);
    this._mapAdapter?.stopLocationIndicator();
    if (this._mapAdapter) {
      this._mapAdapter.destroy();
      setMapFeatures(this._model, undefined);
      clearLayerErrors(this._model);
    }

    this._mainViewModel.dispose();
  }

  async generateMap(
    center: number[],
    zoom: number,
    projection = DEFAULT_PROJECTION,
    mapAdapterType: IMapAdapterType = DEFAULT_MAP_ADAPTER,
  ): Promise<void> {
    const layers = this._model.getLayers();

    this._initialLayersCount = Object.values(layers).filter(
      (layer) => layer.type !== 'StorySegmentLayer',
    ).length;

    if (!this.divRef.current) {
      return;
    }

    this._mapAdapter = await createMapAdapter(
      mapAdapterType,
      this._model,
      this.props.mapAdapterRegistry,
    );
    this._mapAdapterType = mapAdapterType;
    setMapFeatures(this._model, this._mapAdapter.supportedFeatures);

    const { bearing = 0, pitch = 0 } = this._model.getOptions();

    await this._mapAdapter.initialize(this.divRef.current, {
      projection,
      lonLat: [center[0], center[1]],
      zoom,
      rotation: bearing,
      pitch,
      controlsTarget: this.controlsToolbarRef.current || undefined,
      zoomButtonsEnabled: this._model.jgisSettings.zoomButtonsEnabled,
      isSpectaMode: this._model.isSpectaMode(),
      mainViewId: this._mainViewModel.id,
      loggerRegistry: this._loggerRegistry,
      callbacks: {
        onPostRender: () => {
          if (this.state.annotations) {
            this._updateAnnotation();
          }
          this._updateFeatureFloaters();
        },
        onCursorChange: (cursor) => {
          this._cursorReadout = cursor;
          this.setState((old) => ({
            ...old,
            cursorDisplay: toCursorDisplay(
              cursor,
              old.cursorCoordMode,
              old.viewProjection.code,
            ),
          }));
        },
        onContextMenu: (event, lastPointerCoordinate) => {
          if (lastPointerCoordinate) {
            this._clickCoords = lastPointerCoordinate;
          }
          this._contextMenu.open(event);
        },
        onDrawLayerIdChange: (layerId) => {
          this.setState((old) =>
            old.currentDrawLayerId === layerId
              ? old
              : { ...old, currentDrawLayerId: layerId },
          );
        },
        onDrawGeometryLabelChange: (label) =>
          this.setState((old) => ({
            ...old,
            drawGeometryLabel: label,
          })),
        onAllLayersSettled: () => {
          this.setState((old) => ({ ...old, loadingLayer: false }));
        },
        onLayerInserted: (layerCount) => {
          if (
            !this.state.initialLayersReady &&
            layerCount >= this._initialLayersCount
          ) {
            this.setState((old) => ({ ...old, initialLayersReady: true }));
          }
        },
        onLayerAddStarted: () => {
          this.setState((old) => ({ ...old, loadingLayer: true }));
          this.setState((old) => ({ ...old, loadingLayer: true }));
        },
        onLayerAddSettled: () => {
          this.setState((old) => ({ ...old, loadingLayer: false }));
        },
        onTileProgress: (loaded, total) => {
          this.setState((old) => ({ ...old, tileProgress: { loaded, total } }));
        },
        onLayerError: (id, message) => {
          // greys the layer out
          setLayerError(this._model, id, String(message));
          const isDuplicate = this.state.loadingErrors.find(
            (item) => item.id === id && item.error === message,
          );
          if (isDuplicate) {
            return;
          }
          this.setState((old) => ({
            loadingErrors: [
              ...old.loadingErrors,
              { id, error: message, index: -1 },
            ],
          }));
          void showErrorMessage('Failed to load layer', message);
        },
        onLayerLoaded: (id) => {
          clearLayerError(this._model, id);
        },
        onSourceDataError: (sourceId) => {
          this._model.sharedModel
            .getLayersBySource(sourceId)
            .forEach((id) =>
              setLayerError(
                this._model,
                id,
                "Could not load this layer's data.",
                'warning',
              ),
            );
        },
        onSourceDataLoaded: (sourceId) => {
          this._model.sharedModel
            .getLayersBySource(sourceId)
            .forEach((id) => clearLayerError(this._model, id, 'warning'));
        },
        onClientPointerPositionChanged: () => {
          if (!this._mapAdapter) {
            return;
          }

          const clientPointers = this._mapAdapter.updateClientPointerPositions(
            this.state.clientPointers,
          );

          this.setState({ clientPointers });
        },
      },
    });

    if (JupyterGISModel.getOrderedLayerIds(this._model).length !== 0) {
      await this._mapAdapter.updateLayers(
        JupyterGISModel.getOrderedLayerIds(this._model),
      );
      const options = this._model.getOptions();
      void this.updateOptions(options);
    }

    const viewProjection = this._mapAdapter.getProjection();
    this.setState((old) => ({
      ...old,
      loading: false,
      viewProjection: viewProjection,
      cursorDisplay: toCursorDisplay(
        this._cursorReadout,
        old.cursorCoordMode,
        viewProjection.code,
      ),
    }));
  }

  addContextMenu = (): void => {
    this._commands.addCommand(CommandIDs.deleteSelectedFeatures, {
      label: 'Delete feature',
      isEnabled: () => {
        if (
          !this._clickCoords ||
          !this._mapAdapter ||
          this._model.currentMode !== 'drawing'
        ) {
          return false;
        }

        return this._mapAdapter.drawTool.hasFeatureAtCoordinate(
          this._clickCoords,
        );
      },
      execute: () => {
        if (this._clickCoords) {
          this._mapAdapter?.drawTool.deleteAtCoordinate(this._clickCoords);
        }
      },
    });

    this._commands.addCommand(CommandIDs.editSelectedFeature, {
      label: 'Edit feature',
      isEnabled: () => {
        if (
          !this._clickCoords ||
          !this._mapAdapter ||
          this._model.currentMode !== 'drawing'
        ) {
          return false;
        }

        return !!this._mapAdapter.drawTool.getFeatureAtCoordinate(
          this._clickCoords,
        );
      },
      execute: () => {
        if (!this._clickCoords) {
          return;
        }

        const feature = this._mapAdapter?.drawTool.getFeatureAtCoordinate(
          this._clickCoords,
        );

        if (!feature) {
          return;
        }

        this.setState((old) => ({ ...old, editedFeature: feature }));
      },
    });

    this._commands.addCommand(CommandIDs.addAnnotation, {
      label: 'Add annotation',
      describedBy: {
        args: {
          type: 'object',
          properties: {},
        },
      },
      isEnabled: () => {
        return !!this._mapAdapter;
      },
      execute: () => {
        if (!this._mapAdapter) {
          return;
        }

        this._mainViewModel.addAnnotation({
          position: {
            x: this._clickCoords[0],
            y: this._clickCoords[1],
          },
          zoom: this._mapAdapter.getZoom(),
          label: 'New annotation',
          contents: [],
          parent: this._mapAdapter.getViewportId(),
          open: true,
        });
      },
    });

    this._commands.addCommand('Copy-Coordinates-Map-CRS', {
      label: () => {
        if (!this._clickCoords) {
          return 'Map CRS';
        }

        const proj = this._mapAdapter?.getProjection().code;
        const coord = this._clickCoords;

        return `Map CRS — ${proj} (${coord[0].toFixed(0)}E, ${coord[1].toFixed(0)}N)`;
      },
      execute: async () => {
        const coord = this._clickCoords;
        const text = `${coord[0].toFixed(0)}, ${coord[1].toFixed(0)}`;
        await navigator.clipboard.writeText(text);
      },
    });

    this._commands.addCommand('Copy-Coordinates-LonLat', {
      label: () => {
        if (!this._clickCoords || !this._mapAdapter) {
          return 'Latitude/Longitude';
        }

        const lonLat = this._mapAdapter.toLonLat(
          this._clickCoords,
          this._mapAdapter.getProjection(),
        );

        return `Latitude/Longitude: (${lonLat[1].toFixed(6)}N, ${lonLat[0].toFixed(6)}E)`;
      },
      execute: async () => {
        if (!this._mapAdapter) {
          return;
        }
        const lonLat = this._mapAdapter.toLonLat(
          this._clickCoords,
          this._mapAdapter.getProjection(),
        );

        const text = `${lonLat[1].toFixed(6)}, ${lonLat[0].toFixed(6)}`;
        await navigator.clipboard.writeText(text);
      },
    });

    const copyCoordinatesMenu = new Menu({ commands: this._commands });

    copyCoordinatesMenu.title.label = 'Copy Coordinates';

    copyCoordinatesMenu.addItem({
      command: 'Copy-Coordinates-Map-CRS',
    });

    copyCoordinatesMenu.addItem({
      command: 'Copy-Coordinates-LonLat',
    });

    MAP_SELECTORS.forEach((selector) => {
      this._contextMenu.addItem({
        command: CommandIDs.deleteSelectedFeatures,
        selector,
        rank: 0,
      });

      this._contextMenu.addItem({
        command: CommandIDs.editSelectedFeature,
        selector,
        rank: 1,
      });

      this._contextMenu.addItem({
        command: CommandIDs.addAnnotation,
        selector,
        rank: 2,
      });

      this._contextMenu.addItem({
        type: 'submenu',
        submenu: copyCoordinatesMenu,
        selector,
        rank: 3,
      });
    });
  };

  private _geolocationListener = (
    _sender: IJupyterGISModel,
    newPosition: JgisCoordinates,
  ): void => {
    this._mapAdapter?.handleGeolocationChanged(newPosition);
  };

  private _handleLocationIndicatorListner = (
    _sender: IJupyterGISModel,
    uiState: IJGISUIState,
  ): void => {
    this._mapAdapter?.handleLocationIndicatorToggled(uiState);
  };

  private _highlightFeatureListner = (
    _sender: IJupyterGISModel,
    featureOrGeometry: GeoJSONFeature | Geometry,
  ): void => {
    this._mapAdapter?.highlightFeatureOnMap(featureOrGeometry);
  };

  private _flyToGeometryListner = (
    _sender: IJupyterGISModel,
    geometry: Geometry,
  ): void => {
    this._mapAdapter?.flyToGeometry(geometry);
  };

  private _projectionChangedListener = (
    _sender: IJupyterGISModel,
    code: string,
  ): void => {
    const projectionInfo = this._mapAdapter?.setProjection(code);
    if (projectionInfo) {
      this.setState((old) => ({
        ...old,
        viewProjection: projectionInfo,
        cursorDisplay: toCursorDisplay(
          this._cursorReadout,
          old.cursorCoordMode,
          projectionInfo.code,
        ),
      }));
    }
  };

  private _deleteDrawSelection = (
    _sender: IJupyterGISModel,
    result: { deleted: boolean },
  ): void => {
    result.deleted =
      this._mapAdapter?.drawTool.deleteSelectedFeatures() ?? false;
  };

  private _onZoomToPositionListner = (
    _sender: IJupyterGISModel,
    id: string,
  ): void => {
    this._mapAdapter?.onZoomToPosition(id);
  };

  private _convertFeatureToMsListner = (
    _sender: IJupyterGISModel,
    args: string,
  ): void => {
    this._mapAdapter?.convertFeatureToMs(args);
  };

  private _handleSelectedChanged = (): void => {
    const localState = this._model.localState;
    if (!localState) {
      return;
    }

    const selectedLayers = localState.selected?.value;
    if (!selectedLayers) {
      return;
    }

    const selectedLayerId = Object.keys(selectedLayers)[0];
    const JGISLayer = this._model.getLayer(selectedLayerId);
    if (!JGISLayer) {
      return;
    }

    this._syncVectorDrawingFromSelection(JGISLayer, selectedLayerId);
  };

  private _syncVectorDrawingFromSelection = (
    layer: IJGISLayer,
    selectedLayerId: string,
  ): void => {
    const decision = this._getVectorDrawingSelectionDecision(
      layer,
      selectedLayerId,
    );
    if (decision.disableEditing) {
      if (this._model.currentMode === 'drawing') {
        this._model.currentMode = 'panning';
        this._notifyInteractionModeCommands();
      }
      return;
    }
    if (!decision.shouldRebind) {
      return;
    }

    this._previousDrawLayerID = selectedLayerId;
    this._mapAdapter?.drawTool.setDrawLayerId(selectedLayerId);
    this._mapAdapter?.drawTool.enterLayer();
  };

  /**
   * Decide how selection changes should affect vector drawing state.
   *
   * This helper only computes whether
   * draw mode must be disabled (non-draw layer selected) and whether draw
   * interactions should be rebound (draw mode enabled and selected draw layer
   * changed).
   */
  private _getVectorDrawingSelectionDecision(
    layer: IJGISLayer,
    selectedLayerId: string,
  ): { disableEditing: boolean; shouldRebind: boolean } {
    const isDrawVectorLayer = this._model.checkIfIsADrawVectorLayer(layer);
    if (!isDrawVectorLayer) {
      return { disableEditing: true, shouldRebind: false };
    }

    if (this._model.currentMode !== 'drawing') {
      return { disableEditing: false, shouldRebind: false };
    }

    if (selectedLayerId === this._previousDrawLayerID) {
      return { disableEditing: false, shouldRebind: false };
    }

    return { disableEditing: false, shouldRebind: true };
  }

  private _handleTemporalControllerActiveChanged = (): void => {
    const localState = this._model.localState;
    if (!localState) {
      return;
    }

    const isTemporalControllerActive =
      localState.isTemporalControllerActive === true;
    const selectedLayers = localState.selected?.value;
    const selectedLayerId = selectedLayers
      ? (Object.keys(selectedLayers)[0] ?? null)
      : null;
    const layerType = selectedLayerId
      ? this._model.getLayer(selectedLayerId)?.type
      : null;
    const isSelectionValid =
      !!selectedLayers &&
      Object.keys(selectedLayers).length === 1 &&
      !this._model.getSource(selectedLayerId!) &&
      layerType === 'VectorLayer';
    const displayTemporalController =
      isTemporalControllerActive && isSelectionValid;

    if (displayTemporalController !== this.state.displayTemporalController) {
      this.setState((old) => ({ ...old, displayTemporalController }));
      this._mainViewModel.commands.notifyCommandChanged(
        CommandIDs.temporalController,
      );
    }
  };

  private _followDialogMirror: FollowDialogMirror | null = null;

  private _handleRemoteUserChanged = (): void => {
    const localState = this._model.localState;
    if (!localState) {
      return;
    }

    const remoteUser = localState.remoteUser;
    const clients = this._model.sharedModel.awareness.getStates() as Map<
      number,
      IJupyterGISClientState
    >;

    // If we are in following mode, update UI and viewport from the remote user.
    if (remoteUser) {
      const remoteState = clients.get(remoteUser);
      if (!remoteState) {
        return;
      }

      if (remoteState.user?.username !== this.state.remoteUser?.username) {
        this.setState((old) => ({
          ...old,
          remoteUser: remoteState.user,
        }));
      }

      const startedFollowing = this._followedClientId !== remoteUser;
      this._followedClientId = remoteUser;

      if (startedFollowing) {
        this._mapAdapter?.setNavigationEnabled(false);
      }

      const remoteViewport = remoteState.viewportState;
      if (remoteViewport.value) {
        const { x, y } = remoteViewport.value.coordinates;
        const zoom = remoteViewport.value.zoom;
        const target = this._followedViewport;
        if (
          !startedFollowing &&
          target &&
          target.x === x &&
          target.y === y &&
          target.zoom === zoom
        ) {
          return;
        }
        this._followedViewport = { x, y, zoom };
        this._mapAdapter?.moveToPosition(
          { x, y },
          zoom,
          startedFollowing ? FOLLOW_JUMP_DURATION : VIEWPORT_SYNC_INTERVAL,
          startedFollowing ? 'ease' : 'linear',
        );
      }
      return;
    }

    this._followedClientId = null;
    this._followedViewport = null;

    // If we are unfollowing, reset to local viewport and clear follow UI.
    if (this.state.remoteUser !== null) {
      this._mapAdapter?.setNavigationEnabled(true);
      this.setState((old) => ({
        ...old,
        remoteUser: null,
      }));
      const viewportState = localState.viewportState?.value;
      if (viewportState) {
        this._mapAdapter?.moveToPosition(
          viewportState.coordinates,
          viewportState.zoom,
        );
      }
    }
  };

  private _handlePointerChanged = (): void => {
    const clients = this._model.sharedModel.awareness.getStates() as Map<
      number,
      IJupyterGISClientState
    >;
    const clientPointers: IDict<ClientPointer> = {};

    clients.forEach((client, clientId) => {
      if (
        !client?.user ||
        this._model.getClientId() === clientId ||
        !this._mapAdapter
      ) {
        return;
      }

      const pointer = client.pointer?.value;
      if (!pointer) {
        return;
      }

      const pixel = this._mapAdapter.getPixelFromCoordinate([
        pointer.coordinates.x,
        pointer.coordinates.y,
      ]);
      const lonLat = this._mapAdapter.toLonLat([
        pointer.coordinates.x,
        pointer.coordinates.y,
      ]);

      clientPointers[clientId] = {
        user: client.user,
        coordinates: {
          x: pixel[0],
          y: pixel[1],
        },
        lonLat: {
          longitude: lonLat[0],
          latitude: lonLat[1],
        },
      };
    });

    this.setState((old) => ({ ...old, clientPointers }));
  };

  private _onStoryPreviewActiveChanged = (): void => {
    this.setState({
      isSpectaPresentation: this._model.isStoryPresentationActive(),
    });
  };

  private _onSharedOptionsChanged = (): void => {
    if (!this._mapAdapter) {
      return;
    }

    const requestedType =
      this._model.getOptions().mapAdapter ?? DEFAULT_MAP_ADAPTER;
    if (requestedType !== this._mapAdapterType) {
      if (this.props.mapAdapterRegistry.get(requestedType)) {
        void this._remountMap(requestedType);
      }
      return;
    }

    if (!this._contextMenuAttached && !this._model.isSpectaMode()) {
      this.addContextMenu();
      this._contextMenuAttached = true;
    }

    if (!this._isPositionInitialized) {
      const options = this._model.getOptions();
      void this.updateOptions(options);
      this._isPositionInitialized = true;
    }

    this._syncComparison();
  };

  private _getMapAdapter(): IMapAdapter | undefined {
    return this._mapAdapter;
  }

  private async _remountMap(type: IMapAdapterType): Promise<void> {
    if (this._isRemounting) {
      return;
    }
    this._isRemounting = true;

    try {
      if (this._model.currentMode === 'drawing') {
        this._model.currentMode = 'panning';
      }

      // Tear down the old adapter (mirrors componentWillUnmount)
      this._mapAdapter?.unregisterMap();
      this._mapAdapter?.stopLocationIndicator();
      this._mapAdapter?.destroy();
      this._mapAdapter = undefined;
      this._mapAdapterType = undefined;
      setMapFeatures(this._model, undefined);
      // The new adapter reports its own failures; drop the old adapter's.
      clearLayerErrors(this._model);

      // Reset the loading state that the new adapter will report again
      this.setState((old) => ({
        ...old,
        loading: true,
        loadingLayer: false,
        initialLayersReady: false,
        loadingErrors: [],
        clientPointers: {},
        comparison: null,
      }));

      // Mount again from the saved options
      const options = this._model.getOptions();
      const lonLat: [number, number] =
        options.longitude !== undefined && options.latitude !== undefined
          ? [options.longitude, options.latitude]
          : [0, 0];

      await this.generateMap(
        lonLat,
        options.zoom ?? 1,
        options.projection ?? DEFAULT_PROJECTION,
        type,
      );

      this._syncComparison();

      if (window.jupytergisMaps !== undefined) {
        this._getMapAdapter()?.registerMap(this._documentPath);
      }
    } finally {
      this._isRemounting = false;
    }
  }

  private async _syncSettingsFromRegistry() {
    const composite = this._model.jgisSettings;
    if (composite) {
      this.setState({ jgisSettings: composite });
      this._onSettingsChanged();
    }
  }

  private _onSettingsChanged = (): void => {
    this.setState({ jgisSettings: this._model.jgisSettings });

    // Handle other settings changes (existing code)
    const enabled = this._model.jgisSettings.zoomButtonsEnabled;
    this._mapAdapter?.setZoomButtonsEnabled(enabled);
  };

  private async updateOptions(options: IJGISOptions): Promise<void> {
    const projectionInfo = this._mapAdapter?.applyOptions(options);
    if (projectionInfo) {
      this.setState((old) => ({
        ...old,
        viewProjection: projectionInfo,
        cursorDisplay: toCursorDisplay(
          this._cursorReadout,
          old.cursorCoordMode,
          projectionInfo.code,
        ),
      }));
    }
  }

  private _onViewChanged = (
    _sender: ObservableMap<JSONValue>,
    _change: IObservableMap.IChangedArgs<JSONValue>,
  ): void => {
    // TODO SOMETHING
  };

  private _onLayersChanged = (
    _: IJupyterGISDoc,
    change: IJGISLayerDocChange,
  ): void => {
    change.layerChange?.forEach((change) => {
      const { id, oldValue: oldLayer, newValue: newLayer } = change;
      if (!this._mapAdapter) {
        return;
      }

      if (!newLayer || Object.keys(newLayer).length === 0) {
        this._mapAdapter.removeLayer(id);
        clearLayerError(this._model, id);
        if (
          this._model.currentMode === 'drawing' &&
          this._model.checkIfIsADrawVectorLayer(oldLayer as IJGISLayer)
        ) {
          this._model.currentMode = 'panning';
          this._notifyInteractionModeCommands();
        }
        return;
      }

      const layerTree = JupyterGISModel.getOrderedLayerIds(this._model);

      if (layerTree.includes(id)) {
        void this._mapAdapter.updateLayer(id, newLayer, oldLayer);

        if (
          this._model.currentMode === 'drawing' &&
          id === this._mapAdapter.drawTool.currentDrawLayerId
        ) {
          this._mapAdapter.drawTool.enterLayer();
        }
      } else {
        void this._mapAdapter.updateLayers(layerTree);
      }
    });
  };

  private _onLayerTreeChange = (
    _sender?: IJupyterGISDoc,
    _change?: IJGISLayerTreeDocChange,
  ): void => {
    this._ready = false;
    // We can't properly use the change, because of the nested groups in the the shared
    // document which is flattened for the map tool.
    void this._mapAdapter?.updateLayers(
      JupyterGISModel.getOrderedLayerIds(this._model),
    );
    this._syncComparison();
  };

  /**
   * Hands the map the document's comparison.
   *
   * Like the map center, the divider position stored in the document is only
   * read when the comparison starts: the collaborator who last moved the
   * divider saves its position, without moving anyone else's.
   */
  private _syncComparison(): void {
    if (!this._mapAdapter) {
      return;
    }

    const stored = this._model.getComparison();
    const current = this.state.comparison;

    // Compared layers may have been deleted since the comparison was stored.
    const exists = (id: string) => !!this._model.getLayer(id);
    const left = stored?.left.filter(exists) ?? [];
    const right = stored?.right.filter(exists) ?? [];

    const comparison: IMapLayerComparison | null =
      left.length && right.length
        ? {
            left,
            right,
            // Keep the local divider where it is while comparing.
            position: current ? current.position : (stored?.position ?? 0.5),
          }
        : null;

    if (
      sameLayerIds(comparison?.left, current?.left) &&
      sameLayerIds(comparison?.right, current?.right)
    ) {
      return;
    }

    this.setState({ comparison });
    this._mapAdapter.setLayerComparison(comparison);
  }

  private _handleStopComparison = (): void => {
    this._model.setComparison(undefined);
  };

  private _handleComparisonSwipe = (position: number): void => {
    const current = this.state.comparison;
    if (!current || !this._mapAdapter) {
      return;
    }

    const comparison = { ...current, position };
    this.setState({ comparison });
    this._mapAdapter.setLayerComparison(comparison);
    this._saveComparisonPosition(position);
  };

  /** Saves the divider position in the document, for the next ones to open it. */
  private _saveComparisonPosition = throttle((position: number): void => {
    const stored = this._model.getComparison();
    if (!stored || !this._model.sharedModel.editable) {
      return;
    }

    this._model.setComparison({ ...stored, position });
  }, 200);

  /**
   * Rebuild every OpenEO tile source in this document whose `serverUrl`
   * matches the freshly-signed-in server. Called when the shared
   * `openEOEvents.connected` signal fires (i.e. right after `connect()`
   * caches a new live connection). Without this, layers created before
   * the user signed in stay broken because their constructor already
   * threw on the empty cache.
   */
  private _onOpenEOConnected = (
    _: unknown,
    { serverUrl }: { serverUrl: string },
  ): void => {
    const sources = this._model.sharedModel.sources ?? {};
    for (const [sourceId, source] of Object.entries(sources)) {
      if (source?.type !== 'OpenEOTileSource') {
        continue;
      }
      const sourceServerUrl = (source.parameters as any)?.serverUrl as
        | string
        | undefined;
      if (!sourceServerUrl) {
        continue;
      }
      // Match the normalization `connect()` does so a saved `localhost:8080`
      // matches the live connection at `https://localhost:8080`.
      const normalize = (u: string) =>
        u.match(/^https?:\/\//i) ? u : `https://${u}`;
      if (normalize(sourceServerUrl) === normalize(serverUrl)) {
        // updateSource removes the OL source and reconstructs it; the new
        // OpenEOTileSource finds the cached connection and renders.
        void this._mapAdapter?.updateSource(sourceId, source);
      }
    }
  };

  private _onSourcesChange = (
    _: IJupyterGISDoc,
    change: IJGISSourceDocChange,
  ): void => {
    change.sourceChange?.forEach((srcChange) => {
      if (!srcChange.newValue || Object.keys(srcChange.newValue).length === 0) {
        this._mapAdapter?.removeSource(srcChange.id);
        return;
      }

      const source = this._model.getSource(srcChange.id);
      if (!source) {
        return;
      }

      if (
        this._model.currentMode === 'drawing' &&
        srcChange.id === this._mapAdapter?.drawTool.currentDrawSourceId &&
        source.type !== 'FeatureStoreSource'
      ) {
        return;
      }

      void this._mapAdapter?.updateSource(srcChange.id, source);
    });

    this.setState((old) => ({
      ...old,
      identifyFeatureFloatersVersion: old.identifyFeatureFloatersVersion + 1,
    }));
  };

  private _onSharedModelStateChange = (
    _: any,
    change: IJupyterGISDocChange,
  ) => {
    const changedState = change.stateChange?.map((value) => value.name);
    if (!changedState?.includes('path') || !this._mapAdapter) {
      return;
    }
    const path = this._model.sharedModel.getState('path');
    if (path !== this._documentPath && typeof path === 'string') {
      this._documentPath = path;
      if (window.jupytergisMaps !== undefined) {
        this._mapAdapter.unregisterMap();
        this._mapAdapter.registerMap(path);
      }
    }
  };

  private _handleIdentifiedFeaturesChanged = (): void => {
    this.setState((old) => ({
      ...old,
      identifyFeatureFloatersVersion: old.identifyFeatureFloatersVersion + 1,
    }));
    this._mapAdapter?.clearHighlightIfNotIdentifying();
  };

  /**
   * Handler for when story maps change in the model.
   * Updates specta state and presentation colors when story data becomes available.
   */
  private _setupSpectaMode = (): void => {
    this._cleanupStoryScrollListener();
    this._removeAllInteractions();
    this._setupStoryScrollListener();

    // Ensure keybindings have a focused target in Specta mode.
    window.requestAnimationFrame(() => {
      this.mainViewRef.current?.focus();
    });
  };

  private _removeAllInteractions = (): void => {
    this._mapAdapter?.enterPresentationMode();
  };

  private _restoreMapInteractions = (): void => {
    this._mapAdapter?.exitPresentationMode();
  };

  private _setupStoryScrollListener = (): void => {
    // Guard: block wheel-driven segment change until transition has ended
    let segmentChangeInProgress = false;
    const clearGuard = (): void => {
      segmentChangeInProgress = false;
    };
    this._clearStoryScrollGuard = clearGuard;

    let accumulatedDeltaY = 0;
    let scrollContainer: HTMLDivElement | null = null;

    const resolveStoryScrollContainer = (): HTMLDivElement | null => {
      const fromStageHost = this.storyScrollContainerRef.current;

      if (fromStageHost && document.contains(fromStageHost)) {
        return fromStageHost;
      }

      const fromPanel =
        this.storyViewerPanelRef.current?.getScrollContainer() ?? null;

      if (fromPanel && document.contains(fromPanel)) {
        return fromPanel;
      }

      return null;
    };

    scrollContainer = resolveStoryScrollContainer();

    const processStoryScrollFrame = (): void => {
      this._pendingStoryScrollRafId = null;

      if (!scrollContainer || !document.contains(scrollContainer)) {
        scrollContainer = resolveStoryScrollContainer();
      }

      const currentPanelHandle = this.storyViewerPanelRef.current;
      const storyType = this._model.getSelectedStory().story?.storyType;

      if (!scrollContainer) {
        accumulatedDeltaY = 0;
        return;
      }

      const deltaY = accumulatedDeltaY;
      accumulatedDeltaY = 0;

      // Vertical scroll is the browser scrolling the virtualizer element.
      if (isVerticalScrollPresentation(getStoryPresentationMode(storyType))) {
        return;
      }

      if (!currentPanelHandle) {
        return;
      }

      const isScrollingUp = deltaY < 0;
      const isScrollingDown = deltaY > 0;
      const isAtTop = currentPanelHandle.getAtTop();
      const isAtBottom = currentPanelHandle.getAtBottom();

      const hasOverflow = !(isAtTop && isAtBottom);
      const canGoInDirection =
        (isScrollingDown && currentPanelHandle.hasNext) ||
        (isScrollingUp && currentPanelHandle.hasPrev);
      const atEdge =
        (isScrollingDown && isAtBottom) || (isScrollingUp && isAtTop);
      const wantSegmentChange = canGoInDirection && (!hasOverflow || atEdge);

      if (wantSegmentChange) {
        if (segmentChangeInProgress) {
          return;
        }
        segmentChangeInProgress = true;

        if (isScrollingDown) {
          currentPanelHandle.handleNext();
        } else {
          currentPanelHandle.handlePrev();
        }

        return;
      }

      scrollContainer.scrollBy({ top: deltaY });
    };

    const handleScroll = (event: Event) => {
      const wheelEvent = event as WheelEvent;
      const verticalScroll = isVerticalScrollPresentation(
        getStoryPresentationMode(
          this._model.getSelectedStory().story?.storyType,
        ),
      );

      if (verticalScroll) {
        if (wheelEvent.ctrlKey) {
          event.preventDefault();
        }
        return;
      }

      event.preventDefault();

      if (!scrollContainer || !document.contains(scrollContainer)) {
        scrollContainer = resolveStoryScrollContainer();
      }
      if (!scrollContainer) {
        return;
      }
      // One physical scroll tick often fires ~4 wheel events (sometimes across
      // frames on slow hardware). We accumulate deltaY and run flush once per
      // frame via rAF—the frame boundary batches events without adding delay.
      // So one scroll means one segment/scroll decision.
      accumulatedDeltaY += wheelEvent.deltaY;
      if (this._pendingStoryScrollRafId === null) {
        this._pendingStoryScrollRafId = requestAnimationFrame(
          processStoryScrollFrame,
        );
      }
    };

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') {
        return;
      }

      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
        return;
      }

      const storyType = this._model.getSelectedStory().story?.storyType;
      if (!isVerticalScrollPresentation(getStoryPresentationMode(storyType))) {
        return;
      }

      if (!scrollContainer || !document.contains(scrollContainer)) {
        scrollContainer = resolveStoryScrollContainer();
      }

      if (!scrollContainer) {
        return;
      }

      event.preventDefault();
      const step = Math.max(5, Math.round(scrollContainer.clientHeight * 0.05));
      scrollContainer.scrollBy({
        top: event.key === 'ArrowDown' ? step : -step,
      });
    };

    this._storyScrollHandler = handleScroll;
    this._storyKeyDownHandler = handleKeyDown;
    const container = this.props.containerRef.current;
    if (container) {
      this._storyScrollContainerEl = container;
      container.addEventListener('wheel', handleScroll, { passive: false });
    }
    // Document-level so arrows work while the map surface holds focus.
    document.addEventListener('keydown', handleKeyDown);
  };

  private _cleanupStoryScrollListener = (): void => {
    if (this._pendingStoryScrollRafId !== null) {
      cancelAnimationFrame(this._pendingStoryScrollRafId);
      this._pendingStoryScrollRafId = null;
    }
    if (this._storyScrollHandler && this._storyScrollContainerEl) {
      this._storyScrollContainerEl.removeEventListener(
        'wheel',
        this._storyScrollHandler,
      );
      this._storyScrollHandler = null;
      this._storyScrollContainerEl = null;
    }
    if (this._storyKeyDownHandler) {
      document.removeEventListener('keydown', this._storyKeyDownHandler);
      this._storyKeyDownHandler = null;
    }
  };

  private _teardownSpectaMode = (): void => {
    this._cleanupStoryScrollListener();
    this._restoreMapInteractions();
  };

  private _onAnnotationsChanged = (_: IJupyterGISModel, changes: MapChange) => {
    const newState = { ...this.state.annotations };
    changes.forEach((val, key) => {
      const data = this._model.sharedModel.getAnnotation(key);

      if (data && (val.action === 'add' || val.action === 'update')) {
        newState[key] = data;
      } else if (val.action === 'delete') {
        delete newState[key];
      }
    });

    this.setState((old) => ({ ...old, annotations: newState }));
  };

  private _computeAnnotationPosition(annotation: IAnnotation) {
    const { x, y } = annotation.position;
    const pixels = this._mapAdapter?.getPixelFromCoordinate([x, y]);

    if (pixels) {
      return { x: pixels[0], y: pixels[1] };
    }
  }

  private _updateAnnotation() {
    Object.keys(this.state.annotations).forEach((key) => {
      const el = document.getElementById(key);
      if (el) {
        const annotation = this._model.annotationModel?.getAnnotation(key);
        if (annotation) {
          const screenPosition = this._computeAnnotationPosition(annotation);
          if (screenPosition) {
            el.style.left = `${Math.round(screenPosition.x)}px`;
            el.style.top = `${Math.round(screenPosition.y)}px`;
          }
        }
      }
    });
  }
  private _getVisibleDrawIdentifiedFeatures(): Array<
    [string, IIdentifiedFeature]
  > {
    const identifiedFeatures: IIdentifiedFeatures =
      this._model.localState?.identifiedFeatures?.value ?? [];

    const drawEntries = identifiedFeatures.filter(
      (entry) => entry.floaterOpen === true,
    );

    const visibleFeatures = drawEntries
      .map((entry) => {
        const featureId = getFeatureIdentifier(entry.feature);
        if (!featureId) {
          return undefined;
        }
        return [featureId, entry.feature] as [string, IIdentifiedFeature];
      })
      .filter((entry): entry is [string, IIdentifiedFeature] => !!entry);

    return visibleFeatures;
  }

  private _updateFeatureFloaters() {
    this._getVisibleDrawIdentifiedFeatures().forEach(
      ([floaterKey, feature]) => {
        const el = document.getElementById(`feature-floater-${floaterKey}`);
        if (!el) {
          return;
        }

        const screenPosition =
          this._mapAdapter?.computeFeatureFloaterPosition(feature);
        if (!screenPosition) {
          return;
        }

        el.style.left = `${Math.round(screenPosition.x)}px`;
        el.style.top = `${Math.round(screenPosition.y)}px`;
      },
    );
  }

  private _triggerLayerUpdate = (_: IJupyterGISModel, args: string) => {
    // ? could send just the filters object and modify that instead of emitting whole layer
    const json = JSON.parse(args);
    const { layerId, layer: jgisLayer } = json;
    const isSourceType =
      typeof jgisLayer?.type === 'string' && jgisLayer.type.includes('Source');

    if (isSourceType) {
      void this._mapAdapter?.updateSource(layerId, jgisLayer);
    }
    if (!jgisLayer) {
      this._log('error', 'Failed to update layer -- layer not found');
      return;
    }
    void this._mapAdapter?.updateLayer(layerId, jgisLayer);
  };

  private _handleThemeChange = (): void => {
    const lightTheme = isLightTheme();

    // TODO SOMETHING

    this.setState((old) => ({ ...old, lightTheme }));
  };

  private _handleWindowResize = (): void => {
    // TODO SOMETHING
  };

  private _handleSpectaTouchStart = (e: React.TouchEvent): void => {
    if (e.touches.length > 0) {
      this._spectaTouchStartX = e.touches[0].clientX;
    }
  };

  private _handleSpectaTouchEnd = (e: React.TouchEvent): void => {
    if (e.changedTouches.length === 0) {
      return;
    }

    const story = this._model.getSelectedStory().story;
    // Don't treat horizontal swipes as guided prev/next segment navigation.
    if (
      isVerticalScrollPresentation(getStoryPresentationMode(story?.storyType))
    ) {
      return;
    }

    const endX = e.changedTouches[0].clientX;
    const deltaX = endX - this._spectaTouchStartX;
    const threshold = 50;
    const segmentCount = story?.storySegments?.length ?? 0;

    if (segmentCount === 0) {
      return;
    }

    const current = this._model.getCurrentSegmentIndex() ?? 0;

    if (deltaX > threshold && current > 0) {
      this._model.setCurrentSegmentIndex(current - 1);
    } else if (deltaX < -threshold && current < segmentCount - 1) {
      this._model.setCurrentSegmentIndex(current + 1);
    }
  };

  private _handleModeChanged = (): void => {
    const isDrawing = this._model.currentMode === 'drawing';
    this.setState((old) => ({ ...old, isDrawing }));

    this._mapAdapter?.handleDrawModeChanged(isDrawing);
    if (isDrawing) {
      this._mapAdapter?.drawTool.enterLayer();
      return;
    }

    this._mapAdapter?.drawTool.leaveDrawMode();
  };

  private _notifyInteractionModeCommands(): void {
    const commands = this._mainViewModel.commands;
    commands.notifyCommandChanged(CommandIDs.identify);
    commands.notifyCommandChanged(CommandIDs.addMarker);
    commands.notifyCommandChanged(CommandIDs.drawFeaturesOnSelectedLayer);
  }

  private _handleDrawGeometryTypeChange = (drawGeometryLabel: string): void => {
    this._mapAdapter?.drawTool.handleGeometryTypeChange(drawGeometryLabel);
  };

  private _handleToggleDeleteMode = (): void => {
    this._mapAdapter?.drawTool.toggleDeleteMode();
  };

  private _handleEditedFeatureSave = (attributeUpdates: IDict<any>): void => {
    const editedFeature = this.state.editedFeature;

    if (editedFeature && Object.keys(attributeUpdates).length > 0) {
      this._mapAdapter?.drawTool.updateFeatureAttributes(
        editedFeature.featureId,
        attributeUpdates,
      );
    }

    this._handleEditedFeatureClose();
  };

  private _handleEditedFeatureClose = (): void => {
    this.setState((old) => ({ ...old, editedFeature: null }));
  };

  /**
   * Shared source update wrapper for child components that need to mutate a
   * source and refresh corresponding map layers.
   */
  persistAndRefreshSource = async (
    id: string,
    source: IJGISSource,
  ): Promise<void> => {
    this._model.sharedModel.updateSource(id, source);
    await this._mapAdapter?.updateSource(id, source);
  };

  private _renderAnnotationFloaters(): React.ReactNode {
    const annotationModel = this._model.annotationModel;
    if (!annotationModel) {
      return null;
    }

    return Object.entries(this.state.annotations).map(([key, annotation]) => {
      const screenPosition = this._computeAnnotationPosition(annotation);
      if (!screenPosition) {
        return null;
      }

      return (
        <PositionedFloater
          key={key}
          id={key}
          className="jGIS-Popup-Wrapper"
          left={screenPosition.x}
          top={screenPosition.y}
        >
          <AnnotationFloater
            itemId={key}
            annotationModel={annotationModel}
          />
        </PositionedFloater>
      );
    });
  }

  private _renderFeatureFloaters(): React.ReactNode {
    return this._getVisibleDrawIdentifiedFeatures().map(
      ([floaterKey, feature]) => {
        const screenPosition =
          this._mapAdapter?.computeFeatureFloaterPosition(feature);
        if (!screenPosition) {
          return null;
        }

        const id = `feature-floater-${floaterKey}`;
        return (
          <PositionedFloater
            key={id}
            id={id}
            className="jGIS-Popup-Wrapper jGIS-FeatureFloater-Wrapper"
            left={screenPosition.x}
            top={screenPosition.y}
          >
            <FeatureFloater feature={feature} />
          </PositionedFloater>
        );
      },
    );
  }

  private _onFeatureStoresChanged = () =>
    this._mapAdapter?.onFeatureStoresChanged();

  render(): JSX.Element {
    const {
      clientPointers,
      comparison,
      displayTemporalController,
      drawGeometryLabel,
      editedFeature,
      isDrawing,
      currentDrawLayerId,
      filterStates,
      initialLayersReady,
      isSpectaPresentation,
      jgisSettings,
      cursorCoordMode,
      cursorDisplay,
      loading,
      loadingLayer,
      tileProgress,
      remoteUser,
      viewProjection,
    } = this.state;
    const { isMobile } = this.props;
    const selectedStory = this._model.getSelectedStory().story;
    const storyPresentationMode = isSpectaPresentation
      ? getStoryPresentationMode(selectedStory?.storyType)
      : 'column';
    const showSidePanels = !isSpectaPresentation;
    const showMergedMobilePanel =
      isMobile &&
      Boolean(this._state) &&
      Boolean(this._formSchemaRegistry) &&
      Boolean(this._annotationModel);
    const spectaMobileTouch = isSpectaPresentation && isMobile;

    return (
      <>
        <MainViewOverlayLayer
          annotationFloaters={this._renderAnnotationFloaters()}
          featureFloaters={this._renderFeatureFloaters()}
          isDrawing={isDrawing}
          drawGeometryLabel={drawGeometryLabel}
          drawLayerId={currentDrawLayerId}
          onDrawGeometryTypeChange={this._handleDrawGeometryTypeChange}
          onToggleDeleteMode={this._handleToggleDeleteMode}
          model={this._model}
        />

        {editedFeature ? (
          <EditFeatureAttributesDialog
            attributes={editedFeature.attributes}
            onSave={this._handleEditedFeatureSave}
            onClose={this._handleEditedFeatureClose}
          />
        ) : null}

        <div
          // Only while presenting, so story arrows miss layer rename fields.
          className={`jGIS-Mainview-Container${
            isSpectaPresentation ? ' jgis-story-presentation' : ''
          }`}
          ref={this.props.containerRef}
        >
          {displayTemporalController ? (
            <TemporalSlider
              model={this._model}
              filterStates={filterStates}
            />
          ) : null}
          <MainViewMapSurface
            mainViewRef={this.mainViewRef}
            loading={loading}
            remoteUser={remoteUser}
            clientPointers={clientPointers}
            spectaMobileTouch={spectaMobileTouch}
            onTouchStart={this._handleSpectaTouchStart}
            onTouchEnd={this._handleSpectaTouchEnd}
          >
            <MainViewStoryStage
              model={this._model}
              storyPresentationMode={storyPresentationMode}
              isMobile={isMobile}
              initialLayersReady={initialLayersReady}
              isSpectaPresentation={isSpectaPresentation}
              stageRef={this.divRef}
              controlsToolbarRef={this.controlsToolbarRef}
              storyScrollContainerRef={this.storyScrollContainerRef}
              columnPanelContainerRef={this.spectaContainerRef}
              storyViewerPanelRef={this.storyViewerPanelRef}
              addLayer={this._addLayerForPanels}
              removeLayer={this._removeLayerForPanels}
              onSegmentTransitionEnd={this._clearStoryScrollGuard}
            />
            {showSidePanels ? (
              <div className="jgis-panels-wrapper">
                <MainViewSidePanels
                  model={this._model}
                  commands={this._mainViewModel.commands}
                  settings={jgisSettings}
                  showMergedMobilePanel={showMergedMobilePanel}
                  state={this._state}
                  formSchemaRegistry={this._formSchemaRegistry}
                  annotationModel={this._annotationModel}
                  patchGeoJSONFeatureAttributes={
                    this._patchGeoJSONFeatureAttributes
                  }
                />
              </div>
            ) : null}
            {showSidePanels ? <PlaceSearch model={this._model} /> : null}
            {comparison ? (
              <SwipeDivider
                position={comparison.position}
                onPositionChange={this._handleComparisonSwipe}
                onStop={this._handleStopComparison}
              />
            ) : null}
          </MainViewMapSurface>
          {!isSpectaPresentation ? (
            <StatusBar
              jgisModel={this._model}
              commands={this._mainViewModel.commands}
              mapAdapterRegistry={this.props.mapAdapterRegistry}
              loading={loadingLayer}
              tileProgress={tileProgress}
              projection={viewProjection}
              onProjectionChange={(code) =>
                this._model.projectionChangedSignal.emit(code)
              }
              cursor={cursorDisplay}
              cursorCoordMode={cursorCoordMode}
              onCursorCoordModeChange={(mode) => {
                saveCursorCoordMode(mode);
                this.setState((old) => ({
                  ...old,
                  cursorCoordMode: mode,
                  cursorDisplay: toCursorDisplay(
                    this._cursorReadout,
                    mode,
                    old.viewProjection.code,
                  ),
                }));
              }}
            />
          ) : null}
        </div>
      </>
    );
  }

  private _clickCoords: number[];
  private _commands: CommandRegistry;
  private _isPositionInitialized = false;
  private _cursorReadout: ICursorReadout | null = null;
  private divRef = React.createRef<HTMLDivElement>(); // Reference of render div
  private mainViewRef = React.createRef<HTMLDivElement>();
  private controlsToolbarRef = React.createRef<HTMLDivElement>();
  private spectaContainerRef = React.createRef<HTMLDivElement>();
  private storyViewerPanelRef = React.createRef<IStoryViewerPanelHandle>();
  private storyScrollContainerRef = React.createRef<HTMLDivElement>();
  private _mapAdapter: IMapAdapter | undefined;
  private _mapAdapterType: IMapAdapterType | undefined;
  private _isRemounting = false;
  private _followedClientId: number | null = null;
  private _followedViewport: { x: number; y: number; zoom: number } | null =
    null;
  private _model: IJupyterGISModel;
  private _mainViewModel: MainViewModel;
  private _ready = false;
  private _documentPath?: string;
  private _contextMenu: ContextMenu;
  private _previousDrawLayerID: string | undefined;
  private _state?: IStateDB;
  private _formSchemaRegistry?: IJGISFormSchemaRegistry;
  private _annotationModel?: IAnnotationModel;
  private _loggerRegistry?: ILoggerRegistry;
  private _addLayerForPanels = (
    id: string,
    layer: IJGISLayer,
    index: number,
  ): Promise<void> => {
    if (!this._mapAdapter) {
      return Promise.resolve();
    }

    return this._mapAdapter.addLayer(id, layer, index);
  };
  private _removeLayerForPanels = (id: string) =>
    this._mapAdapter?.removeLayer(id);
  private _patchGeoJSONFeatureAttributes: PatchGeoJSONFeatureAttributes;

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

  private _contextMenuAttached = false;
  private _spectaModeSetupDone = false;
  private _storyScrollHandler: ((e: Event) => void) | null = null;
  private _storyKeyDownHandler: ((e: KeyboardEvent) => void) | null = null;
  private _storyScrollContainerEl: HTMLDivElement | null = null;
  private _clearStoryScrollGuard: () => void;
  private _pendingStoryScrollRafId: number | null = null;
  private _initialLayersCount: number;
  private _spectaTouchStartX = 0;
}

/** Whether two lists hold the same layer ids, in the same order. */
function sameLayerIds(a?: string[], b?: string[]): boolean {
  return (
    a === b ||
    (!!a && !!b && a.length === b.length && a.every((id, i) => id === b[i]))
  );
}

// ! TODO make mainview a modern react component instead of a class
/* thin React wrapper to resize the panels on window resize with the help of ResizeObserver */
function MainViewWithObserver(
  props: Omit<IMainViewProps, 'isMobile' | 'containerRef'>,
) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile(containerRef);

  React.useEffect(() => {
    containerRef.current?.classList.toggle('jgis-narrow', isMobile);
  }, [isMobile]);

  return (
    <MainView
      {...props}
      isMobile={isMobile}
      containerRef={containerRef}
    />
  );
}

export { MainViewWithObserver };
