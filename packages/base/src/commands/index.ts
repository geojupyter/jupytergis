import {
  IDict,
  IJGISFormSchemaRegistry,
  IJGISLayer,
  IJGISLayerBrowserRegistry,
  IJGISLayerGroup,
  IJGISLayerItem,
  IJGISSource,
  IJupyterGISModel,
  LayerType,
  SourceType,
  IFeatureStoreSource,
  buildFeatureStoreTileUrlTemplate,
} from '@jupytergis/schema';
import { JupyterFrontEnd } from '@jupyterlab/application';
import { Notification } from '@jupyterlab/apputils';
import type { IEditorServices } from '@jupyterlab/codeeditor';
import { ICompletionProviderManager } from '@jupyterlab/completer';
import { PathExt } from '@jupyterlab/coreutils';
import type {
  IRenderMimeRegistry,
  IUrlResolverFactory,
} from '@jupyterlab/rendermime';
import { IStateDB } from '@jupyterlab/statedb';
import { ITranslator } from '@jupyterlab/translation';
import { CommandRegistry } from '@lumino/commands';
import { ReadonlyPartialJSONObject, UUID } from '@lumino/coreutils';

import {
  getMapFeatures,
  mapFeaturesChanged,
} from '@/src/mainview/mapFeaturesRegistry';
import { getLayerEditHandler } from '@/src/shared/formbuilder/editbehavior';

import { CommandIDs, icons } from '../constants';
import { isFeatureStoreAvailable } from '../features/feature-store/availability';
import { launchFollowable, registerFollowDialogs } from '../features/follow';
import { LayerBrowserWidget } from '../features/layer-browser';
import { showAddFromUrlDialog } from '../features/layers/addFromUrlDialog';
import {
  addLayerFromUrl,
  addLayersFromFiles,
  addLayersFromPaths,
  IAddLayerContext,
  pickFilesToUpload,
  pickJupyterFiles,
} from '../features/layers/addLayer';
import { acceptDroppedLayers } from '../features/layers/dropLayers';
import { LayerCreationFormDialog } from '../features/layers/layerCreationFormDialog';
import {
  editOpenEOLayer,
  showAddOpenEOLayerDialog,
} from '../features/layers/openeo';
import {
  getLatestOpenEOConnection,
  lastUsedOpenEOServer,
  listOpenEOConnections,
} from '../features/layers/openeo/connection';
import { SymbologyWidget } from '../features/layers/symbology/symbologyDialog';
import { showMapRendererDialog } from '../features/map-renderer/mapRendererDialog';
import { ObjectPropertiesWidget } from '../features/objectproperties/objectPropertiesDialog';
import {
  getSingleSelectedLayer,
  selectedLayerIsOfType,
} from '../features/processing/index';
import { addProcessingCommands } from '../features/processing/processingCommands';
import { ProcessingFormDialog } from '../features/processing/ProcessingFormDialog';
import {
  getStoryPresentationMode,
  isVerticalScrollPresentation,
} from '../features/story/presentation/getStoryPresentationMode';
import {
  StoryEditorMode,
  StoryEditorSession,
} from '../features/story/storyEditorSession';
import {
  modelHasHiddenPanel,
  toggleModelPanels,
} from '../features/story/utils/modelPanelState';
import {
  copyStorySegment,
  duplicateStorySegment,
  getStorySegmentClipboard,
  pasteStorySegment,
  removeStorySegment,
} from '../features/story/utils/storySegmentClipboard';
import keybindings from '../keybindings.json';
import type { IJupyterGISMapAdapterRegistry } from '../mainview/mapAdapterRegistry';
import { getGeoJSONDataFromLayerSource, getUniqueFilePath } from '../tools';
import { JupyterGISTracker, SYMBOLOGY_VALID_LAYER_TYPES } from '../types';
import { JupyterGISDocumentWidget } from '../workspace/widget';
import {
  addLayerCreationCommands,
  LayerCreationCommandIDs,
} from './operationCommands';

const POINT_SELECTION_TOOL_CLASS = 'jGIS-point-selection-tool';

const INTERACTION_MODE_COMMANDS = [
  CommandIDs.identify,
  CommandIDs.addMarker,
  CommandIDs.drawFeaturesOnSelectedLayer,
  CommandIDs.drawFeaturesOnNewLayer,
] as const;

function notifyInteractionModeCommands(commands: CommandRegistry): void {
  for (const id of INTERACTION_MODE_COMMANDS) {
    commands.notifyCommandChanged(id);
  }
}

function getDrawingContext(
  tracker: JupyterGISTracker,
): { widget: JupyterGISDocumentWidget; model: IJupyterGISModel } | undefined {
  const widget = tracker.currentWidget;
  if (!(widget instanceof JupyterGISDocumentWidget)) {
    return undefined;
  }

  return { widget, model: widget.model };
}

function isDocumentEditable(tracker: JupyterGISTracker): boolean {
  const context = getDrawingContext(tracker);
  if (!context) {
    return false;
  }

  return context.model.sharedModel.editable;
}

function isDrawing(tracker: JupyterGISTracker): boolean {
  const context = getDrawingContext(tracker);
  if (!context) {
    return false;
  }

  return context.model.currentMode === 'drawing';
}

/**
 * True when the document is editable and the selection is a draw layer.
 * Stays true while drawing so the command can turn drawing off.
 */
function canDrawOnSelectedLayer(tracker: JupyterGISTracker): boolean {
  if (!isDocumentEditable(tracker)) {
    return false;
  }

  if (isDrawing(tracker)) {
    return true;
  }

  const context = getDrawingContext(tracker);
  if (!context) {
    return false;
  }

  return Private.selectedDrawLayerId(context.model, tracker) !== undefined;
}

function toggleDrawing(
  widget: JupyterGISDocumentWidget,
  model: IJupyterGISModel,
  commands: CommandRegistry,
): void {
  model.toggleMode('drawing');
  syncInteractionModeUi(widget, commands);
}

function selectedFeatureStoreId(model: IJupyterGISModel): string | undefined {
  const selectedLayer =
    model.sharedModel.awareness.getLocalState()?.selected?.value;
  if (!selectedLayer) {
    return undefined;
  }

  const layerId = Object.keys(selectedLayer)[0];
  const jgisLayer = model.getLayer(layerId);
  const sourceId = jgisLayer?.parameters?.source;
  const jgisSource = sourceId ? model.getSource(sourceId) : undefined;
  if (jgisSource?.type !== 'FeatureStoreSource') {
    return undefined;
  }

  return (jgisSource.parameters as IFeatureStoreSource).storeId;
}

/**
 * Keep the point-selection cursor class and toolbar toggles in sync with
 * the exclusive map interaction mode.
 */
function syncInteractionModeUi(
  widget: { model: IJupyterGISModel; node: HTMLElement },
  commands: CommandRegistry,
): void {
  const mode = widget.model.currentMode;
  widget.node.classList.toggle(
    POINT_SELECTION_TOOL_CLASS,
    mode === 'identifying' || mode === 'marking',
  );
  notifyInteractionModeCommands(commands);
}

/**
 * Commands for JupyterGIS-only features that cannot be round-tripped through
 * the QGIS format. They are disabled while a QGIS document (`.qgs`/`.qgz`) is
 * open so users don't create work that would be lost on save.
 */
const QGIS_UNSUPPORTED_COMMANDS = new Set<string>([
  // OpenEO layers
  CommandIDs.openNewOpenEODialog,
  CommandIDs.editOpenEOLayer,
  // GeoZarr layers
  CommandIDs.openNewGeoZarrDialog,
  // 3D terrain layers
  CommandIDs.openNewTerrainDialog,
  // DeckGL layers
  CommandIDs.openNewPolygonDialog,
  CommandIDs.openNewGeoJsonLayerDialog,
  // Story maps
  CommandIDs.addStorySegment,
  CommandIDs.openStoryEditor,
  CommandIDs.copyStorySegment,
  CommandIDs.pasteStorySegment,
  CommandIDs.duplicateStorySegment,
  CommandIDs.removeStorySegment,
  CommandIDs.storyPrev,
  CommandIDs.storyNext,
]);

type AdapterFlag = 'drawTool' | 'storyMaps' | 'layerComparison' | 'geolocation';

interface IAdapterRequirement {
  source?: SourceType;
  layer?: LayerType;
  flag?: AdapterFlag;
}

const ADAPTER_REQUIREMENTS: Record<string, IAdapterRequirement> = {
  // Layer creation dialogs
  [CommandIDs.openNewRasterDialog]: {
    source: 'RasterSource',
    layer: 'RasterLayer',
  },
  [CommandIDs.openNewWmsDialog]: {
    source: 'WmsTileSource',
    layer: 'RasterLayer',
  },
  [CommandIDs.openNewVectorTileDialog]: {
    source: 'VectorTileSource',
    layer: 'VectorTileLayer',
  },
  [CommandIDs.openNewGeoJSONDialog]: {
    source: 'GeoJSONSource',
    layer: 'VectorLayer',
  },
  [CommandIDs.openNewPolygonDialog]: {
    source: 'PolygonSource',
    layer: 'PolygonLayer',
  },
  [CommandIDs.openNewGeoJsonLayerDialog]: {
    source: 'GeoJSONSource',
    layer: 'GeoJsonLayer',
  },
  [CommandIDs.openNewShapefileDialog]: {
    source: 'ShapefileSource',
    layer: 'VectorLayer',
  },
  [CommandIDs.openNewGeoParquetDialog]: {
    source: 'GeoParquetSource',
    layer: 'VectorLayer',
  },
  [CommandIDs.openNewHillshadeDialog]: {
    source: 'RasterDemSource',
    layer: 'HillshadeLayer',
  },
  [CommandIDs.openNewTerrainDialog]: {
    source: 'RasterDemSource',
    layer: 'TerrainLayer',
  },
  [CommandIDs.openNewImageDialog]: {
    source: 'ImageSource',
    layer: 'ImageLayer',
  },
  [CommandIDs.openNewGeoTiffDialog]: {
    source: 'GeoTiffSource',
    layer: 'GeoTiffLayer',
  },
  [CommandIDs.openNewGeoZarrDialog]: {
    source: 'GeoZarrSource',
    layer: 'GeoZarrLayer',
  },
  [CommandIDs.openNewOpenEODialog]: {
    source: 'OpenEOTileSource',
    layer: 'OpenEOTileLayer',
  },
  [CommandIDs.openNewFeatureStoreDialog]: {
    source: 'FeatureStoreSource',
    layer: 'VectorLayer',
  },
  [CommandIDs.newGeoPackageVectorEntry]: {
    source: 'GeoPackageVectorSource',
    layer: 'VectorLayer',
  },
  [CommandIDs.newGeoPackageRasterEntry]: {
    source: 'GeoPackageRasterSource',
    layer: 'RasterLayer',
  },

  // Programmatic creation commands
  [LayerCreationCommandIDs.newGeoJSONWithParams]: {
    source: 'GeoJSONSource',
    layer: 'VectorLayer',
  },
  [LayerCreationCommandIDs.newRasterWithParams]: {
    source: 'RasterSource',
    layer: 'RasterLayer',
  },
  [LayerCreationCommandIDs.newVectorTileWithParams]: {
    source: 'VectorTileSource',
    layer: 'VectorTileLayer',
  },
  [LayerCreationCommandIDs.newGeoParquetWithParams]: {
    source: 'GeoParquetSource',
    layer: 'VectorLayer',
  },
  [LayerCreationCommandIDs.newHillshadeWithParams]: {
    source: 'RasterDemSource',
    layer: 'HillshadeLayer',
  },
  [LayerCreationCommandIDs.newImageWithParams]: {
    source: 'ImageSource',
    layer: 'ImageLayer',
  },
  [LayerCreationCommandIDs.newGeoTiffWithParams]: {
    source: 'GeoTiffSource',
    layer: 'GeoTiffLayer',
  },
  [LayerCreationCommandIDs.newGeoZarrWithParams]: {
    source: 'GeoZarrSource',
    layer: 'GeoZarrLayer',
  },
  [LayerCreationCommandIDs.newShapefileWithParams]: {
    source: 'ShapefileSource',
    layer: 'VectorLayer',
  },
  [LayerCreationCommandIDs.newPolygonWithParams]: {
    source: 'PolygonSource',
    layer: 'PolygonLayer',
  },
  [LayerCreationCommandIDs.newGeoJsonLayerWithParams]: {
    source: 'GeoJSONSource',
    layer: 'GeoJsonLayer',
  },

  // Interaction features
  [CommandIDs.drawFeaturesOnSelectedLayer]: { flag: 'drawTool' },
  [CommandIDs.drawFeaturesOnNewLayer]: { flag: 'drawTool' },
  [CommandIDs.addStorySegment]: { flag: 'storyMaps' },
  [CommandIDs.openStoryEditor]: { flag: 'storyMaps' },
  [CommandIDs.compareLayers]: { flag: 'layerComparison' },
  [CommandIDs.getGeolocation]: { flag: 'geolocation' },
  [CommandIDs.toggleLocationIndicator]: { flag: 'geolocation' },
};

interface ICreateEntry {
  tracker: JupyterGISTracker;
  formSchemaRegistry: IJGISFormSchemaRegistry;
  title: string;
  createLayer: boolean;
  createSource: boolean;
  sourceData?: IDict;
  layerData?: IDict;
  sourceType: SourceType;
  layerType?: LayerType;
}

function loadKeybindings(commands: CommandRegistry, keybindings: any[]) {
  keybindings.forEach((binding) => {
    commands.addKeyBinding({
      command: binding.command,
      keys: binding.keys,
      selector: binding.selector,
    });
  });
}

/**
 * Add the commands to the application's command registry.
 */
export function addCommands(
  app: JupyterFrontEnd,
  tracker: JupyterGISTracker,
  translator: ITranslator,
  formSchemaRegistry: IJGISFormSchemaRegistry,
  layerBrowserRegistry: IJGISLayerBrowserRegistry,
  mapAdapterRegistry: IJupyterGISMapAdapterRegistry,
  state: IStateDB,
  editorServices: IEditorServices,
  rendermime: IRenderMimeRegistry,
  urlResolverFactory?: IUrlResolverFactory,
  completionProviderManager?: ICompletionProviderManager,
): void {
  const trans = translator.load('jupyterlab');
  const { commands } = app;

  registerFollowDialogs({
    formSchemaRegistry,
    layerBrowserRegistry,
    state,
    commands,
    editorServices,
    rendermime,
    urlResolverFactory,
  });

  /**
   * Wraps a command definition to automatically disable it when the active
   * document does not support it: in Specta mode, or for JupyterGIS-only
   * features (see QGIS_UNSUPPORTED_COMMANDS) while a QGIS document is open.
   */
  const createRestrictedCommand = (
    id: string,
    command: CommandRegistry.ICommandOptions,
  ): CommandRegistry.ICommandOptions => {
    const originalIsEnabled = command.isEnabled;
    const originalCaption = command.caption;
    const originalLabel = command.label;

    // True when the command is unsupported by QGIS and a QGIS file is open.
    const isQgisRestricted = () => {
      const currentModel = tracker.currentWidget?.model;
      return (
        !!currentModel?.isQgisDocument && QGIS_UNSUPPORTED_COMMANDS.has(id)
      );
    };

    const unsupportedBy = (): string | undefined => {
      const req = ADAPTER_REQUIREMENTS[id];
      const features = getMapFeatures(tracker.currentWidget?.model);
      if (!req || !features) {
        return undefined;
      }
      const supported =
        (!req.source || features.sources[req.source]) &&
        (!req.layer || features.layers[req.layer]) &&
        (!req.flag || features[req.flag]);
      return supported ? undefined : features.name;
    };

    const resolveLabel = (args?: ReadonlyPartialJSONObject): string =>
      typeof originalLabel === 'function'
        ? originalLabel(args ?? {})
        : (originalLabel ?? '');

    return {
      ...command,
      label: (args?: ReadonlyPartialJSONObject) => {
        const label = resolveLabel(args);
        if (isQgisRestricted() && label) {
          return trans.__('%1 (convert to .jGIS to enable)', label);
        }
        return label;
      },
      isEnabled: (args?: ReadonlyPartialJSONObject) => {
        // Disable everything in Specta mode.
        if (tracker.currentWidget?.model?.isSpectaMode()) {
          return false;
        }
        // Disable features unsupported by QGIS while a QGIS file is open,
        // since they cannot be round-tripped through the QGIS format.
        if (isQgisRestricted()) {
          return false;
        }
        // Disable features the active map renderer cannot provide.
        if (unsupportedBy()) {
          return false;
        }
        // Then check the original isEnabled if it exists
        if (originalIsEnabled) {
          return originalIsEnabled(args ?? {});
        }
        // Default to enabled if no original check
        return true;
      },
      caption: (args?: ReadonlyPartialJSONObject) => {
        // Hint the user how to regain access to the disabled feature.
        if (isQgisRestricted()) {
          return trans.__('(convert to .jGIS to enable)');
        }
        const by = unsupportedBy();
        if (by) {
          return trans.__('Not supported by the %1 renderer', by);
        }
        return typeof originalCaption === 'function'
          ? originalCaption(args ?? {})
          : (originalCaption ?? '');
      },
    };
  };

  // Override addCommand to automatically wrap all commands
  const originalAddCommand = commands.addCommand.bind(commands);
  commands.addCommand = (
    id: string,
    options: CommandRegistry.ICommandOptions,
  ) => {
    return originalAddCommand(id, createRestrictedCommand(id, options));
  };

  const refreshAdapterCommands = () => {
    Object.keys(ADAPTER_REQUIREMENTS).forEach((commandId) => {
      if (commands.hasCommand(commandId)) {
        commands.notifyCommandChanged(commandId);
      }
    });
  };
  mapFeaturesChanged.connect(refreshAdapterCommands);
  tracker.currentChanged.connect(refreshAdapterCommands);

  addLayerCreationCommands({ tracker, commands, trans });

  const resolveRendererWidget = (args?: ReadonlyPartialJSONObject) => {
    const filePath =
      typeof args?.filePath === 'string' ? args.filePath : undefined;
    return filePath
      ? tracker.find((w) => w.model.filePath === filePath)
      : tracker.currentWidget;
  };

  commands.addCommand(CommandIDs.openMapRendererDialog, {
    label: trans.__('Map Renderer…'),
    caption: trans.__(
      'Choose the map renderer for this document and compare what each supports.',
    ),
    describedBy: { args: { type: 'object', properties: {} } },
    isEnabled: (args) => {
      const widget = resolveRendererWidget(args);
      return widget ? widget.model.sharedModel.editable : false;
    },

    execute: (args) => {
      const model = resolveRendererWidget(args)?.model;
      if (model) {
        void showMapRendererDialog(model, mapAdapterRegistry);
      }
    },
  });

  commands.addCommand(CommandIDs.symbology, {
    label: trans.__('Edit Symbology'),
    caption: 'Open the symbology editor for the currently selected layer.',
    describedBy: {
      args: {
        type: 'object',
        properties: {
          selected: {
            type: 'object',
            description: 'Currently selected layer(s) in the map view',
          },
        },
      },
    },
    isEnabled: () => {
      const model = tracker.currentWidget?.model;
      const localState = model?.sharedModel.awareness.getLocalState();

      if (!model || !localState || !localState['selected']?.value) {
        return false;
      }

      const selectedLayers = localState['selected'].value;

      // Can't open more than one symbology dialog at once
      if (Object.keys(selectedLayers).length > 1) {
        return false;
      }

      const layerId = Object.keys(selectedLayers)[0];
      const layer = model.getLayer(layerId);

      if (!layer) {
        return false;
      }

      const isValidLayer = SYMBOLOGY_VALID_LAYER_TYPES.includes(layer.type);

      return isValidLayer;
    },
    execute: Private.createSymbologyDialog(tracker, state),

    ...icons.get(CommandIDs.symbology),
  });

  commands.addCommand(CommandIDs.showLayerPropertiesDialog, {
    label: trans.__('Layer Properties'),
    caption: 'Show the properties of the currently selected layer.',
    isEnabled: () => {
      const model = tracker.currentWidget?.model;
      const selected = model?.localState?.selected?.value;

      if (!model || !selected) {
        return false;
      }

      const selectedIds = Object.keys(selected);

      // Only a single object can be edited at a time.
      if (selectedIds.length !== 1) {
        return false;
      }

      const id = selectedIds[0];
      return Boolean(model.getLayer(id) || model.getSource(id));
    },
    execute: async () => {
      const current = tracker.currentWidget;

      if (!current) {
        console.error(
          'Cannot show layer properties: no active JupyterGIS document.',
        );
        return;
      }

      const model = current.model;

      // Each layer type declares how it is edited (see `getLayerEditHandler`).
      // Most types open the Layer Properties dialog, but some (e.g. OpenEO)
      // open a dedicated editor instead.
      const selected = model.localState?.selected?.value ?? {};
      const selectedId = Object.keys(selected)[0];
      const layer = selectedId ? model.getLayer(selectedId) : undefined;

      const editHandler = getLayerEditHandler(layer?.type);
      await editHandler({ model, selectedId, formSchemaRegistry });
    },
    ...icons.get(CommandIDs.showLayerPropertiesDialog),
  });

  commands.addCommand(CommandIDs.showLayerMetadata, {
    label: trans.__('Layer Metadata'),
    caption:
      'Show the projection, extent, bands and tile pyramid of the selected layer.',
    describedBy: {
      args: {
        type: 'object',
        properties: {
          filePath: { type: 'string' },
          layerId: { type: 'string' },
        },
      },
    },

    isEnabled: () => {
      const model = tracker.currentWidget?.model;
      const selected = model?.localState?.selected?.value;

      if (!model || !selected) {
        return false;
      }

      const selectedIds = Object.keys(selected);

      // Only a single object can be described at a time.
      if (selectedIds.length !== 1) {
        return false;
      }

      const id = selectedIds[0];
      return Boolean(model.getLayer(id) || model.getSource(id));
    },

    execute: async (args?: { filePath?: string; layerId?: string }) => {
      const { filePath, layerId } = args ?? {};

      const current = filePath
        ? tracker.find((w) => w.model.filePath === filePath)
        : tracker.currentWidget;

      if (!current) {
        console.error(
          'Cannot show layer information: no active JupyterGIS document.',
        );
        return;
      }

      const model = current.model;

      if (layerId) {
        model.syncSelected(
          { [layerId]: { type: 'layer' } },
          model.getClientId().toString(),
        );
      }

      // Unlike editing, describing a layer is the same for every layer type, so
      // this deliberately bypasses `getLayerEditHandler`: types with their own
      // editor (e.g. OpenEO) still get a Metadata tab.
      const objectId = Object.keys(model.localState?.selected?.value ?? {})[0];
      const dialog = new ObjectPropertiesWidget({
        model,
        formSchemaRegistry,
        initialTab: 'metadata',
      });
      await launchFollowable(
        model,
        {
          kind: 'layerProperties',
          params: { objectId, initialTab: 'metadata' },
        },
        dialog,
      );
    },
    ...icons.get(CommandIDs.showLayerMetadata),
  });

  commands.addCommand(CommandIDs.redo, {
    label: trans.__('Redo'),
    caption:
      'Redo the last undone operation in the specified JupyterGIS document. If filePath is omitted, use the active document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {
          filePath: {
            type: 'string',
            description:
              'Optional .jGIS file path. If omitted, uses active widget.',
          },
        },
      },
    },
    isEnabled: () => {
      return tracker.currentWidget
        ? tracker.currentWidget.model.sharedModel.editable
        : false;
    },
    execute: (args?: { filePath?: string }) => {
      const filePath = args?.filePath;

      const current = filePath
        ? tracker.find((w) => w.model.filePath === filePath)
        : tracker.currentWidget;

      if (current) {
        return current.model.sharedModel.redo();
      }
    },
    ...icons.get(CommandIDs.redo),
  });

  commands.addCommand(CommandIDs.undo, {
    label: trans.__('Undo'),
    caption:
      'Undo the last operation in the specified JupyterGIS document. If filePath is omitted, use the active document.',
    describedBy: {
      args: {
        type: 'object',
        required: [],
        properties: {
          filePath: {
            type: 'string',
            description:
              'Optional .jGIS file path. If omitted, uses active widget.',
          },
        },
      },
    },
    isEnabled: () => {
      return tracker.currentWidget
        ? tracker.currentWidget.model.sharedModel.editable
        : false;
    },
    execute: (args: { filePath?: string }) => {
      const filePath = args?.filePath;

      const current = filePath
        ? tracker.find((w) => w.model.filePath === filePath)
        : tracker.currentWidget;

      if (current) {
        return current.model.sharedModel.undo();
      }
    },
    ...icons.get(CommandIDs.undo),
  });

  commands.addCommand(CommandIDs.identify, {
    label: trans.__('Identify'),
    caption:
      'Toggle identify mode for the selected vector-compatible layer in the specified JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        required: [],
        properties: {
          filePath: {
            type: 'string',
            description:
              'Optional .jGIS file path. If omitted, uses active widget.',
          },
        },
      },
    },

    isToggled: () => {
      const current = tracker.currentWidget;
      if (!current) {
        return false;
      }

      const selectedLayer = getSingleSelectedLayer(tracker);
      if (!selectedLayer) {
        return false;
      }

      const canIdentify = [
        'VectorLayer',
        'ShapefileLayer',
        'GeoTiffLayer',
        'GeoZarrLayer',
        'VectorTileLayer',
      ].includes(selectedLayer.type);

      if (current.model.currentMode === 'identifying' && !canIdentify) {
        current.model.currentMode = 'panning';
        current.node.classList.remove(POINT_SELECTION_TOOL_CLASS);
        return false;
      }

      return current.model.currentMode === 'identifying';
    },
    isEnabled: () => {
      if (tracker.currentWidget?.model.jgisSettings.identifyDisabled) {
        return false;
      }
      const selectedLayer = getSingleSelectedLayer(tracker);
      if (!selectedLayer) {
        return false;
      }
      return [
        'VectorLayer',
        'ShapefileLayer',
        'GeoTiffLayer',
        'GeoZarrLayer',
        'VectorTileLayer',
      ].includes(selectedLayer.type);
    },

    execute: (args) => {
      const filePath = args?.filePath;

      const current = filePath
        ? tracker.find((w) => w.model.filePath === filePath)
        : tracker.currentWidget;

      if (!current) {
        return;
      }

      const luminoEvent = args['_luminoEvent'] as
        | ReadonlyPartialJSONObject
        | undefined;

      if (luminoEvent) {
        const keysPressed = luminoEvent.keys as string[] | undefined;
        if (keysPressed?.includes('Escape')) {
          current.model.currentMode = 'panning';
          syncInteractionModeUi(current, commands);
          return;
        }
      }

      current.model.toggleMode('identifying');
      syncInteractionModeUi(current, commands);
    },
    ...icons.get(CommandIDs.identify),
  });

  commands.addCommand(CommandIDs.temporalController, {
    label: trans.__('Temporal Controller'),
    caption:
      'Toggle the temporal controller for the selected vector or heatmap layer in the specified JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {
          filePath: {
            type: 'string',
            description: 'Optional path to the .jGIS file',
          },
        },
      },
    },
    isToggled: () => {
      return tracker.currentWidget?.model.isTemporalControllerActive || false;
    },
    isEnabled: () => {
      const model = tracker.currentWidget?.model;
      if (!model) {
        return false;
      }

      const selectedLayers = model.localState?.selected?.value;
      if (!selectedLayers) {
        return false;
      }

      const layerId = Object.keys(selectedLayers)[0];
      const layerType = model.getLayer(layerId)?.type;
      if (!layerType) {
        return false;
      }

      return (
        Object.keys(selectedLayers).length === 1 &&
        !model.getSource(layerId) &&
        layerType === 'VectorLayer'
      );
    },

    execute: (args?: { filePath?: string }) => {
      const filePath = args?.filePath;

      const current = filePath
        ? tracker.find((w) => w.model.filePath === filePath)
        : tracker.currentWidget;

      if (!current) {
        return;
      }

      current.model.toggleTemporalController();
      commands.notifyCommandChanged(CommandIDs.temporalController);
    },
    ...icons.get(CommandIDs.temporalController),
  });

  /**
   * SOURCES and LAYERS creation commands.
   */
  commands.addCommand(CommandIDs.openLayerBrowser, {
    label: trans.__('Open Layer Browser'),
    caption:
      'Open the layer browser dialog to browse and add available layers to the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isEnabled: () => {
      return tracker.currentWidget
        ? tracker.currentWidget.model.sharedModel.editable
        : false;
    },
    execute: Private.createLayerBrowser(
      tracker,
      layerBrowserRegistry,
      formSchemaRegistry,
    ),
    ...icons.get(CommandIDs.openLayerBrowser),
  });

  const addLayerContext = (model: IJupyterGISModel): IAddLayerContext => ({
    model,
    formSchemaRegistry,
    assertSupported: ({ sourceType, layerType }) => {
      const id = Object.keys(ADAPTER_REQUIREMENTS).find((id) => {
        const { source, layer } = ADAPTER_REQUIREMENTS[id];
        return source === sourceType && layer === layerType;
      });
      if (id && !commands.isEnabled(id)) {
        throw new Error(`Cannot add a ${layerType}. ${commands.caption(id)}`);
      }
    },
    openWmsDialog: (url) =>
      Private.createEntry({
        tracker,
        formSchemaRegistry,
        title: 'Create WMS Layer',
        createLayer: true,
        createSource: true,
        sourceData: { url },
        layerData: { name: 'Custom WMS Layer' },
        sourceType: 'WmsTileSource',
        layerType: 'RasterLayer',
      })(),
  });

  const isEditable = () => !!tracker.currentWidget?.model.sharedModel.editable;

  tracker.widgetAdded.connect((_, { model, content }) => {
    acceptDroppedLayers(
      content.node,
      addLayerContext(model),
      () => model.sharedModel.editable && !model.isSpectaMode(),
    );
  });

  commands.addCommand(CommandIDs.addLayerFromUrl, {
    label: trans.__('From URL…'),
    caption: 'Add a layer from a URL, whatever its format.',
    describedBy: { args: { type: 'object', properties: {} } },
    isEnabled: isEditable,
    execute: async () => {
      const model = tracker.currentWidget?.model;
      if (!model) {
        return;
      }
      const context = addLayerContext(model);
      const value = await showAddFromUrlDialog(context, getMapFeatures(model));
      if (value) {
        addLayerFromUrl(value.url, value.layers, context);
      }
    },
    ...icons.get(CommandIDs.addLayerFromUrl),
  });

  commands.addCommand(CommandIDs.addLayerFromUpload, {
    label: trans.__('Upload Files…'),
    caption: 'Upload files next to the document and add them as layers.',
    describedBy: { args: { type: 'object', properties: {} } },
    isEnabled: isEditable,
    execute: async () => {
      const model = tracker.currentWidget?.model;
      if (model) {
        addLayersFromFiles(await pickFilesToUpload(), addLayerContext(model));
      }
    },
    ...icons.get(CommandIDs.addLayerFromUpload),
  });

  commands.addCommand(CommandIDs.addLayerFromJupyterFiles, {
    label: trans.__('From Jupyter Files…'),
    caption: 'Add layers from files that are already on the Jupyter server.',
    describedBy: { args: { type: 'object', properties: {} } },
    isEnabled: isEditable,
    execute: async () => {
      const model = tracker.currentWidget?.model;
      if (model) {
        addLayersFromPaths(
          await pickJupyterFiles(formSchemaRegistry),
          addLayerContext(model),
        );
      }
    },
    ...icons.get(CommandIDs.addLayerFromJupyterFiles),
  });

  /**
   * Source and layers
   */
  commands.addCommand(CommandIDs.openNewRasterDialog, {
    label: trans.__('Raster Tile'),
    caption:
      'Open a dialog to create a new raster tile layer and source in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isEnabled: () => {
      return tracker.currentWidget
        ? tracker.currentWidget.model.sharedModel.editable
        : false;
    },
    execute: Private.createEntry({
      tracker,
      formSchemaRegistry,
      title: 'Create Raster Tile Layer',
      createLayer: true,
      createSource: true,
      layerData: { name: 'Custom Raster Tile Layer' },
      sourceType: 'RasterSource',
      layerType: 'RasterLayer',
    }),
    ...icons.get(CommandIDs.openNewRasterDialog),
  });

  commands.addCommand(CommandIDs.openNewVectorTileDialog, {
    label: trans.__('Vector Tile'),
    caption:
      'Open a dialog to create a new vector tile layer and source in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isEnabled: () => {
      return tracker.currentWidget
        ? tracker.currentWidget.model.sharedModel.editable
        : false;
    },
    execute: Private.createEntry({
      tracker,
      formSchemaRegistry,
      title: 'Create Vector Tile Layer',
      createLayer: true,
      createSource: true,
      layerData: { name: 'Custom Vector Tile Layer' },
      sourceType: 'VectorTileSource',
      layerType: 'VectorTileLayer',
    }),
    ...icons.get(CommandIDs.openNewVectorTileDialog),
  });

  commands.addCommand(CommandIDs.openNewGeoParquetDialog, {
    label: trans.__('GeoParquet'),
    caption:
      'Open a dialog to create a new GeoParquet layer and source in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isEnabled: () => {
      return tracker.currentWidget
        ? tracker.currentWidget.model.sharedModel.editable
        : false;
    },
    execute: Private.createEntry({
      tracker,
      formSchemaRegistry,
      title: 'Create GeoParquet Layer',
      createLayer: true,
      createSource: true,
      sourceData: { name: 'Custom GeoParquet Source' },
      layerData: { name: 'Custom GeoParquet Layer' },
      sourceType: 'GeoParquetSource',
      layerType: 'VectorLayer',
    }),
    ...icons.get(CommandIDs.openNewGeoParquetDialog),
  });

  commands.addCommand(CommandIDs.openNewGeoJSONDialog, {
    label: trans.__('GeoJSON'),
    caption:
      'Open a dialog to create a new GeoJSON layer and source in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isEnabled: () => {
      return tracker.currentWidget
        ? tracker.currentWidget.model.sharedModel.editable
        : false;
    },
    execute: Private.createEntry({
      tracker,
      formSchemaRegistry,
      title: 'Create GeoJSON Layer',
      createLayer: true,
      createSource: true,
      layerData: { name: 'Custom GeoJSON Layer' },
      sourceType: 'GeoJSONSource',
      layerType: 'VectorLayer',
    }),
    ...icons.get(CommandIDs.openNewGeoJSONDialog),
  });

  commands.addCommand(CommandIDs.openNewPolygonDialog, {
    label: trans.__('Polygon'),
    caption:
      'Open a dialog to create a new polygon layer and source in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isEnabled: () => {
      return tracker.currentWidget
        ? tracker.currentWidget.model.sharedModel.editable
        : false;
    },
    execute: Private.createEntry({
      tracker,
      formSchemaRegistry,
      title: 'Create Polygon Layer',
      createLayer: true,
      createSource: true,
      layerData: { name: 'Custom Polygon Layer' },
      sourceType: 'PolygonSource',
      layerType: 'PolygonLayer',
    }),
    ...icons.get(CommandIDs.openNewPolygonDialog),
  });

  commands.addCommand(CommandIDs.openNewGeoJsonLayerDialog, {
    label: trans.__('GeoJSON (Deck.gl)'),
    caption:
      'Open a dialog to create a new deck.gl GeoJSON layer and source in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isEnabled: () => {
      return tracker.currentWidget
        ? tracker.currentWidget.model.sharedModel.editable
        : false;
    },
    execute: Private.createEntry({
      tracker,
      formSchemaRegistry,
      title: 'Create GeoJSON Layer',
      createLayer: true,
      createSource: true,
      layerData: { name: 'Custom GeoJSON Layer' },
      sourceType: 'GeoJSONSource',
      layerType: 'GeoJsonLayer',
    }),
    ...icons.get(CommandIDs.openNewGeoJsonLayerDialog),
  });

  commands.addCommand(CommandIDs.openNewWmsDialog, {
    label: trans.__('WMS Layer'),
    caption:
      'Open a dialog to create a new WMS layer and source in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isEnabled: () => {
      return tracker.currentWidget
        ? tracker.currentWidget.model.sharedModel.editable
        : false;
    },
    execute: Private.createEntry({
      tracker,
      formSchemaRegistry,
      title: 'Create WMS Layer',
      createLayer: true,
      createSource: true,
      layerData: { name: 'Custom WMS Layer' },
      sourceType: 'WmsTileSource',
      layerType: 'GeoTiffLayer',
    }),
    ...icons.get(CommandIDs.openNewWmsDialog),
  });

  //Add processing commands
  addProcessingCommands(
    app,
    commands,
    tracker,
    trans,
    formSchemaRegistry,
    Object.fromEntries(formSchemaRegistry.getSchemas()),
  );

  commands.addCommand(CommandIDs.openNewHillshadeDialog, {
    label: trans.__('Hillshade'),
    caption:
      'Open a dialog to create a new hillshade layer and source in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isEnabled: () => {
      return tracker.currentWidget
        ? tracker.currentWidget.model.sharedModel.editable
        : false;
    },
    execute: Private.createEntry({
      tracker,
      formSchemaRegistry,
      title: 'Create Hillshade Layer',
      createLayer: true,
      createSource: true,
      layerData: { name: 'Custom Hillshade Layer' },
      sourceType: 'RasterDemSource',
      layerType: 'HillshadeLayer',
    }),
    ...icons.get(CommandIDs.openNewHillshadeDialog),
  });

  commands.addCommand(CommandIDs.openNewTerrainDialog, {
    label: trans.__('3D Terrain'),
    caption:
      'Open a dialog to create a new 3D terrain layer and DEM source in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isEnabled: () => {
      return tracker.currentWidget
        ? tracker.currentWidget.model.sharedModel.editable
        : false;
    },
    execute: Private.createEntry({
      tracker,
      formSchemaRegistry,
      title: 'Create 3D Terrain Layer',
      createLayer: true,
      createSource: true,
      layerData: { name: 'Custom 3D Terrain Layer' },
      sourceType: 'RasterDemSource',
      layerType: 'TerrainLayer',
    }),
    ...icons.get(CommandIDs.openNewTerrainDialog),
  });

  commands.addCommand(CommandIDs.openNewOpenEODialog, {
    label: trans.__('OpenEO Layer'),
    caption:
      'Open a dialog to add an OpenEO process-graph tile layer to the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isEnabled: () => {
      return tracker.currentWidget
        ? tracker.currentWidget.model.sharedModel.editable
        : false;
    },
    execute: async () => {
      const current = tracker.currentWidget;
      if (!current) {
        return;
      }
      // Seed the dialog from the global pool of live OpenEO connections
      // (shared across all documents): pre-fill with the most recently
      // used server and offer the rest in the picker. With nothing live we
      // suggest the server used last.
      // Capture the current map viewport so the Code tab's exported
      // snippet opens on exactly what the user is looking at, rather than
      // the graph's (often arbitrary) spatial_extent.
      const viewOptions = current.model.getOptions();
      const result = await showAddOpenEOLayerDialog({
        connectionInfo: getLatestOpenEOConnection() ?? lastUsedOpenEOServer(),
        knownServers: listOpenEOConnections(),
        mapView: {
          latitude: viewOptions.latitude,
          longitude: viewOptions.longitude,
          zoom: viewOptions.zoom,
        },
      });
      if (!result) {
        return;
      }
      const model = current.model;
      const sourceId = UUID.uuid4();
      const layerId = UUID.uuid4();
      // The saved tile service url is what lets the layer render without an
      // OpenEO session, for us after a reload and for anyone we share with.
      model.sharedModel.addSource(sourceId, {
        name: `${result.layerName} Source`,
        type: 'OpenEOTileSource',
        parameters: {
          serverUrl: result.serverUrl,
          processGraph: result.processGraph,
          ...(result.tileServiceURL
            ? { tileServiceURL: result.tileServiceURL }
            : {}),
        },
      });
      model.addLayer(layerId, {
        name: result.layerName,
        type: 'OpenEOTileLayer',
        visible: true,
        parameters: { opacity: 0.9, source: sourceId },
      });
    },
    ...icons.get(CommandIDs.openNewOpenEODialog),
  });

  commands.addCommand(CommandIDs.editOpenEOLayer, {
    label: trans.__('Edit OpenEO Layer…'),
    caption: 'Edit the process graph of the selected OpenEO layer.',
    isVisible: () => selectedLayerIsOfType(['OpenEOTileLayer'], tracker),
    isEnabled: () => {
      return tracker.currentWidget
        ? tracker.currentWidget.model.sharedModel.editable
        : false;
    },
    execute: async () => {
      const current = tracker.currentWidget;
      if (!current) {
        return;
      }
      const model = current.model;
      const localState = model.sharedModel.awareness.getLocalState();
      const selected = (localState?.['selected']?.value ?? {}) as Record<
        string,
        any
      >;
      const layerId = Object.keys(selected)[0];
      if (!layerId) {
        return;
      }
      await editOpenEOLayer(model, layerId);
    },
  });

  commands.addCommand(CommandIDs.openNewImageDialog, {
    label: trans.__('Image'),
    caption:
      'Open a dialog to create a new image layer and source in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isEnabled: () => {
      return tracker.currentWidget
        ? tracker.currentWidget.model.sharedModel.editable
        : false;
    },
    execute: Private.createEntry({
      tracker,
      formSchemaRegistry,
      title: 'Create Image Layer',
      createLayer: true,
      createSource: true,
      sourceData: {
        name: 'Custom Image Source',
        path: 'https://maplibre.org/maplibre-gl-js/docs/assets/radar.gif',
        coordinates: [
          [-80.425, 46.437],
          [-71.516, 46.437],
          [-71.516, 37.936],
          [-80.425, 37.936],
        ],
      },
      layerData: { name: 'Custom Image Layer' },
      sourceType: 'ImageSource',
      layerType: 'ImageLayer',
    }),
    ...icons.get(CommandIDs.openNewImageDialog),
  });

  commands.addCommand(CommandIDs.openNewGeoTiffDialog, {
    label: trans.__('GeoTiff'),
    caption:
      'Open a dialog to create a new GeoTiff layer and source in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isEnabled: () => {
      return tracker.currentWidget
        ? tracker.currentWidget.model.sharedModel.editable
        : false;
    },
    execute: Private.createEntry({
      tracker,
      formSchemaRegistry,
      title: 'Create GeoTiff Layer',
      createLayer: true,
      createSource: true,
      sourceData: {
        name: 'Custom GeoTiff Source',
        urls: [{}],
      },
      layerData: { name: 'Custom GeoTiff Layer' },
      sourceType: 'GeoTiffSource',
      layerType: 'GeoTiffLayer',
    }),
    ...icons.get(CommandIDs.openNewGeoTiffDialog),
  });

  commands.addCommand(CommandIDs.openNewGeoZarrDialog, {
    label: trans.__('GeoZarr'),
    caption:
      'Open a dialog to create a new GeoZarr layer and source in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isEnabled: () => {
      return tracker.currentWidget
        ? tracker.currentWidget.model.sharedModel.editable
        : false;
    },
    execute: Private.createEntry({
      tracker,
      formSchemaRegistry,
      title: 'Create GeoZarr Layer',
      createLayer: true,
      createSource: true,
      sourceData: {
        name: 'Custom GeoZarr Source',
        url: '',
        bands: [],
        wrapX: false,
      },
      layerData: { name: 'Custom GeoZarr Layer' },
      sourceType: 'GeoZarrSource',
      layerType: 'GeoZarrLayer',
    }),
    ...icons.get(CommandIDs.openNewGeoZarrDialog),
  });

  commands.addCommand(CommandIDs.openNewShapefileDialog, {
    label: trans.__('Shapefile'),
    caption:
      'Open a dialog to create a new shapefile layer and source in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isEnabled: () => {
      return tracker.currentWidget
        ? tracker.currentWidget.model.sharedModel.editable
        : false;
    },
    execute: Private.createEntry({
      tracker,
      formSchemaRegistry,
      title: 'Create Shapefile Layer',
      createLayer: true,
      createSource: true,
      sourceData: { name: 'Custom Shapefile Source' },
      layerData: { name: 'Custom Shapefile Layer' },
      sourceType: 'ShapefileSource',
      layerType: 'VectorLayer',
    }),
    ...icons.get(CommandIDs.openNewShapefileDialog),
  });
  commands.addCommand(CommandIDs.newGeoPackageVectorEntry, {
    label: trans.__('GeoPackage'),
    isEnabled: () => {
      return tracker.currentWidget
        ? tracker.currentWidget.model.sharedModel.editable
        : false;
    },
    execute: Private.createEntry({
      tracker,
      formSchemaRegistry,
      title: 'Create GeoPackage Layer',
      createLayer: true,
      createSource: true,
      sourceData: { name: 'Custom GeoPackage Vector Source' },
      layerData: { name: 'Custom GeoPackage Vector Layer' },
      sourceType: 'GeoPackageVectorSource',
      layerType: 'VectorLayer',
    }),
    ...icons.get(CommandIDs.newGeoPackageVectorEntry),
  });
  commands.addCommand(CommandIDs.newGeoPackageRasterEntry, {
    label: trans.__('GeoPackage'),
    isEnabled: () => {
      return tracker.currentWidget
        ? tracker.currentWidget.model.sharedModel.editable
        : false;
    },
    execute: Private.createEntry({
      tracker,
      formSchemaRegistry,
      title: 'Create GeoPackage Layer',
      createLayer: true,
      createSource: true,
      sourceData: { name: 'Custom GeoPackage Raster Source' },
      layerData: { name: 'Custom GeoPackage Raster Layer' },
      sourceType: 'GeoPackageRasterSource',
      layerType: 'RasterLayer',
    }),
    ...icons.get(CommandIDs.newGeoPackageRasterEntry),
  });

  /**
   * LAYERS and LAYER GROUP actions.
   */
  commands.addCommand(CommandIDs.renameSelected, {
    label: trans.__('Rename'),
    isEnabled: () => {
      const model = tracker.currentWidget?.model;
      const selected = model?.localState?.selected?.value;
      return !!selected && Object.keys(selected).length === 1;
    },
    execute: async () => {
      const model = tracker.currentWidget?.model;
      const selected = model?.localState?.selected?.value;

      if (!model || !selected) {
        return;
      }

      await Private.renameSelectedItem(model);
    },
    ...icons.get(CommandIDs.renameSelected),
  });

  commands.addCommand(CommandIDs.removeSelected, {
    label: trans.__('Remove'),
    isEnabled: () => {
      const model = tracker.currentWidget?.model;
      const selected = model?.localState?.selected?.value;
      return !!selected && Object.keys(selected).length > 0;
    },
    execute: async () => {
      const model = tracker.currentWidget?.model;
      const selected = model?.localState?.selected?.value;

      if (!model || !selected) {
        return;
      }

      Private.removeSelectedItems(model);
    },
    ...icons.get(CommandIDs.removeSelected),
  });

  commands.addCommand(CommandIDs.deleteSelection, {
    label: trans.__('Delete'),
    isEnabled: () => {
      const model = tracker.currentWidget?.model;
      const selected = model?.localState?.selected?.value;
      return !!selected && Object.keys(selected).length > 0;
    },
    execute: async () => {
      const model = tracker.currentWidget?.model;
      if (!model) {
        return;
      }

      if (model.currentMode === 'drawing') {
        const result = { deleted: false };
        model.deleteDrawSelection.emit(result);

        if (result.deleted) {
          return;
        }
      }

      Private.removeSelectedItems(model);
    },
  });

  commands.addCommand(CommandIDs.duplicateSelected, {
    label: trans.__('Duplicate'),

    isEnabled: () => {
      const model = tracker.currentWidget?.model;
      const selected = model?.localState?.selected?.value;
      if (!selected) {
        return false;
      }

      return Object.values(selected).some((item) => item.type === 'layer');
    },

    execute: () => {
      const model = tracker.currentWidget?.model;
      const selected = model?.localState?.selected?.value;

      if (!model || !selected) {
        return;
      }

      for (const [layerId, selectedItem] of Object.entries(selected)) {
        if (selectedItem.type !== 'layer') {
          continue;
        }

        const layer = model.getLayer(layerId);
        if (!layer) {
          continue;
        }

        const clonedLayer = {
          ...layer,
          name: Private.generateCopyName(layer.name, model),
        };

        model.addLayer(UUID.uuid4(), clonedLayer);
      }
    },
  });

  commands.addCommand(CommandIDs.moveSelectedToGroup, {
    label: (args) =>
      args['label']
        ? (args['label'] as string)
        : trans.__('Move Selection to Root Group'),
    caption:
      'Group layers together in a new group with name "groupName" for the JupyterGIS document "filepath"',
    describedBy: {
      args: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          filePath: { type: 'string' },
          layerIds: {
            type: 'array',
            items: { type: 'string' },
          },
          groupName: { type: 'string' },
        },
      },
    },

    execute: (args?: {
      filePath?: string;
      layerIds?: string[];
      groupName?: string;
      label?: string;
    }) => {
      const { filePath, layerIds, groupName } = args ?? {};

      // Resolve model based on filePath or current widget
      const model = filePath
        ? tracker.find((w) => w.model.filePath === filePath)?.model
        : tracker.currentWidget?.model;

      if (!model || !model.sharedModel.editable) {
        return;
      }

      if (filePath && layerIds && groupName !== undefined) {
        model.moveItemsToGroup(layerIds, groupName);
        return;
      }

      const selectedLayers = model.localState?.selected?.value;
      if (!selectedLayers) {
        return;
      }

      const targetGroup = args?.label as string;
      model.moveItemsToGroup(Object.keys(selectedLayers), targetGroup);
    },
  });

  commands.addCommand(CommandIDs.moveSelectedToNewGroup, {
    label: trans.__('Move Selection to New Group'),
    caption:
      'Move selected layers to a new group in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {
          filePath: { type: 'string' },
          groupName: { type: 'string' },
          layerIds: {
            type: 'array',
            items: { type: 'string' },
          },
        },
      },
    },

    execute: async (args?: {
      filePath?: string;
      groupName?: string;
      layerIds?: string[];
    }) => {
      const { filePath, groupName, layerIds } = args ?? {};

      const model = filePath
        ? tracker.find((w) => w.model.filePath === filePath)?.model
        : tracker.currentWidget?.model;

      if (!model || !model.sharedModel.editable) {
        return;
      }

      if (filePath && groupName && layerIds) {
        const layerMap: { [key: string]: any } = {};
        layerIds.forEach((id) => {
          layerMap[id] = { type: 'layer', selectedNodeId: id };
        });

        const newGroup: IJGISLayerGroup = {
          name: groupName,
          layers: layerIds,
        };

        model.addNewLayerGroup(layerMap, newGroup);
        return;
      }

      const selectedLayers = model.localState?.selected?.value;
      if (!selectedLayers) {
        return;
      }

      function newGroupName() {
        const input = document.createElement('input');
        input.classList.add('jp-gis-left-panel-input');
        input.style.marginLeft = '26px';
        const panel = document.getElementById('jp-gis-layer-tree');
        if (!panel) {
          return;
        }

        panel.appendChild(input);
        input.focus();

        return new Promise<string>((resolve) => {
          input.addEventListener('blur', () => {
            panel.removeChild(input);
            resolve(input.value);
          });

          input.addEventListener('keydown', (event: KeyboardEvent) => {
            if (event.key === 'Enter') {
              event.stopPropagation();
              event.preventDefault();
              input.blur();
            } else if (event.key === 'Escape') {
              event.stopPropagation();
              event.preventDefault();
              input.blur();
            }
          });
        });
      }

      const newName = await newGroupName();
      if (!newName) {
        console.warn('New name cannot be empty');
        return;
      }

      const layers: IJGISLayerItem[] = [];

      Object.keys(selectedLayers).forEach((key) => {
        layers.push(key);
      });

      const newLayerGroup: IJGISLayerGroup = {
        name: newName,
        layers: layers,
      };

      model.addNewLayerGroup(selectedLayers, newLayerGroup);
    },
  });

  commands.addCommand(CommandIDs.compareLayers, {
    label: (args) =>
      args['label'] ? (args['label'] as string) : trans.__('Compare With'),
    caption: 'Swipe to compare two layers in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {
          filePath: { type: 'string' },
          layerIdLeft: { type: 'string' },
          layerIdRight: { type: 'string' },
          label: { type: 'string' },
        },
      },
    },
    execute: (args?: {
      filePath?: string;
      layerIdLeft?: string;
      layerIdRight?: string;
    }) => {
      const { filePath, layerIdRight } = args ?? {};

      const model = filePath
        ? tracker.find((w) => w.model.filePath === filePath)?.model
        : tracker.currentWidget?.model;

      if (!model || !model.sharedModel.editable || !layerIdRight) {
        return;
      }

      const layerIdLeft =
        args?.layerIdLeft ?? Private.getSelectedLayerId(model);
      if (!layerIdLeft || layerIdLeft === layerIdRight) {
        return;
      }

      model.setComparison({
        mode: 'swipe',
        layers: [layerIdLeft, layerIdRight],
      });
      commands.notifyCommandChanged(CommandIDs.stopComparing);
    },
  });

  commands.addCommand(CommandIDs.stopComparing, {
    label: trans.__('Stop Comparing'),
    caption: 'Stop comparing layers.',
    describedBy: {
      args: {
        type: 'object',
        properties: { filePath: { type: 'string' } },
      },
    },
    isVisible: () => Private.isSelectedLayerCompared(tracker),
    execute: (args?: { filePath?: string }) => {
      const model = args?.filePath
        ? tracker.find((w) => w.model.filePath === args.filePath)?.model
        : tracker.currentWidget?.model;

      if (!model) {
        return;
      }

      model.setComparison(undefined);
      commands.notifyCommandChanged(CommandIDs.stopComparing);
    },
  });

  commands.addCommand(CommandIDs.toggleDeclutter, {
    label: trans.__('Declutter'),
    caption:
      'Skip drawing features of the layer that would overlap ones already drawn.',
    describedBy: {
      args: {
        type: 'object',
        properties: {
          filePath: { type: 'string' },
          layerId: { type: 'string' },
        },
      },
    },
    isVisible: (args: { filePath?: string; layerId?: string }) =>
      !!Private.getDeclutterLayer(tracker, formSchemaRegistry, args),
    isEnabled: (args: { filePath?: string; layerId?: string }) =>
      !!Private.getDeclutterLayer(tracker, formSchemaRegistry, args)?.model
        .sharedModel.editable,
    isToggled: (args: { filePath?: string; layerId?: string }) =>
      !!Private.getDeclutterLayer(tracker, formSchemaRegistry, args)?.layer
        .parameters?.declutter,
    execute: (args: { filePath?: string; layerId?: string }) => {
      const target = Private.getDeclutterLayer(
        tracker,
        formSchemaRegistry,
        args,
      );

      if (!target?.model.sharedModel.editable) {
        return;
      }

      target.model.sharedModel.updateObjectParameters(target.id, {
        declutter: !target.layer.parameters?.declutter,
      });
      commands.notifyCommandChanged(CommandIDs.toggleDeclutter);
    },
    ...icons.get(CommandIDs.toggleDeclutter),
  });

  // Console commands
  commands.addCommand(CommandIDs.toggleConsole, {
    label: trans.__('Toggle console'),
    caption: 'Toggle the console in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isVisible: () => tracker.currentWidget instanceof JupyterGISDocumentWidget,
    isEnabled: () => {
      return tracker.currentWidget
        ? tracker.currentWidget.model.sharedModel.editable
        : false;
    },
    isToggled: () => {
      if (tracker.currentWidget instanceof JupyterGISDocumentWidget) {
        return tracker.currentWidget?.content.consoleOpened === true;
      } else {
        return false;
      }
    },
    execute: async () => {
      await Private.toggleConsole(tracker);
      commands.notifyCommandChanged(CommandIDs.toggleConsole);
    },
  });

  commands.addCommand(CommandIDs.executeConsole, {
    label: trans.__('Execute console'),
    caption: 'Execute the console in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isVisible: () => tracker.currentWidget instanceof JupyterGISDocumentWidget,
    isEnabled: () => {
      return tracker.currentWidget
        ? tracker.currentWidget.model.sharedModel.editable
        : false;
    },
    execute: () => Private.executeConsole(tracker),
  });

  commands.addCommand(CommandIDs.removeConsole, {
    label: trans.__('Remove console'),
    caption: 'Remove the console from the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isVisible: () => tracker.currentWidget instanceof JupyterGISDocumentWidget,
    isEnabled: () => {
      return tracker.currentWidget
        ? tracker.currentWidget.model.sharedModel.editable
        : false;
    },
    execute: () => Private.removeConsole(tracker),
  });

  commands.addCommand(CommandIDs.invokeCompleter, {
    label: trans.__('Display the completion helper.'),
    caption:
      'Display the completion helper in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isVisible: () => tracker.currentWidget instanceof JupyterGISDocumentWidget,
    execute: () => {
      const currentWidget = tracker.currentWidget;
      if (
        !currentWidget ||
        !completionProviderManager ||
        !(currentWidget instanceof JupyterGISDocumentWidget)
      ) {
        return;
      }
      const id = currentWidget.content.consolePanel?.id;
      if (id) {
        return completionProviderManager.invoke(id);
      }
    },
  });

  commands.addCommand(CommandIDs.selectCompleter, {
    label: trans.__('Select the completion suggestion.'),
    caption:
      'Select the completion suggestion in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isVisible: () => tracker.currentWidget instanceof JupyterGISDocumentWidget,
    execute: () => {
      const currentWidget = tracker.currentWidget;
      if (
        !currentWidget ||
        !completionProviderManager ||
        !(currentWidget instanceof JupyterGISDocumentWidget)
      ) {
        return;
      }
      const id = currentWidget.content.consolePanel?.id;
      if (id) {
        return completionProviderManager.select(id);
      }
    },
  });

  commands.addCommand(CommandIDs.zoomToLayer, {
    label: trans.__('Zoom to Layer'),
    caption: 'Zoom to the selected layer in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {
          filePath: { type: 'string' },
          layerId: { type: 'string' },
        },
      },
    },

    execute: (args?: { filePath?: string; layerId?: string }) => {
      const { filePath, layerId } = args ?? {};

      // Determine model from provided file path or fallback to current widget
      const current = filePath
        ? tracker.find((w) => w.model.filePath === filePath)
        : tracker.currentWidget;

      if (!current || !current.model.sharedModel.editable) {
        return;
      }

      const model = current.model;

      if (filePath && layerId) {
        model.centerOnPosition(layerId);
        return;
      }

      const selectedItems = model.localState?.selected?.value;
      if (!selectedItems) {
        return;
      }

      const selLayerId = Object.keys(selectedItems)[0];
      model.centerOnPosition(selLayerId);
    },
  });

  commands.addCommand(CommandIDs.exportGeoJSON, {
    label: trans.__('Export as GeoJSON'),
    caption:
      'Export the selected layer as a GeoJSON file next to the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {
          filePath: { type: 'string' },
          layerId: { type: 'string' },
          exportFileName: { type: 'string' },
        },
      },
    },

    isEnabled: () => {
      const layer = getSingleSelectedLayer(tracker);
      return !!layer && ['VectorLayer', 'ShapefileLayer'].includes(layer.type);
    },

    execute: async (args?: {
      filePath?: string;
      layerId?: string;
      exportFileName?: string;
    }) => {
      const exportLayer = async (
        model: IJupyterGISModel,
        layer: any,
        exportFileName: string,
      ) => {
        if (!['VectorLayer', 'ShapefileLayer'].includes(layer.type)) {
          console.warn('Layer type not supported for GeoJSON export');
          return;
        }

        const sources = model.sharedModel.sources ?? {};
        const sourceId = layer.parameters?.source;
        const source = sources[sourceId];
        if (!source) {
          console.warn('Source not found for selected layer');
          return;
        }

        const geojsonString = await getGeoJSONDataFromLayerSource(
          source,
          model,
        );
        if (!geojsonString) {
          console.warn('Failed to generate GeoJSON data');
          return;
        }

        const path = await getUniqueFilePath(
          app.serviceManager.contents,
          PathExt.dirname(model.filePath),
          `${exportFileName}.geojson`,
        );
        await app.serviceManager.contents.save(path, {
          type: 'file',
          format: 'text',
          content: geojsonString,
        });
        Notification.success(trans.__('Exported to %1', path), {
          autoClose: 5000,
        });
      };

      const { filePath, layerId, exportFileName } = args ?? {};

      if (filePath && layerId && exportFileName) {
        const widget = tracker.find((w) => w.model.filePath === filePath);
        if (!widget || !widget.model.sharedModel.editable) {
          console.warn('Invalid or non-editable document');
          return;
        }

        const model = widget.model;
        const layer = model.getLayer(layerId);
        if (!layer) {
          console.warn('Layer not found');
          return;
        }

        return exportLayer(model, layer, exportFileName);
      }

      const selectedLayer = getSingleSelectedLayer(tracker);
      const model = tracker.currentWidget?.model as IJupyterGISModel;

      if (!selectedLayer || !model) {
        return;
      }

      const exportSchema = {
        ...(formSchemaRegistry
          .getSchemas()
          .get('ExportGeoJSONSchema') as IDict),
      };

      const formValues = await new Promise<IDict>((resolve) => {
        const dialog = new ProcessingFormDialog({
          title: 'Export GeoJSON',
          schema: exportSchema,
          model,
          sourceData: { exportFormat: 'GeoJSON' },
          formContext: 'create',
          processingType: 'Export',
          syncData: (props: IDict) => {
            resolve(props);
            dialog.dispose();
          },
        });

        void launchFollowable(
          model,
          {
            kind: 'processing',
            params: {
              title: 'Export GeoJSON',
              schemaId: 'ExportGeoJSONSchema',
              sourceData: { exportFormat: 'GeoJSON' },
              formContext: 'create',
              processingType: 'Export',
            },
          },
          dialog,
        ).catch(() => undefined);
      });

      if (!formValues || !selectedLayer.parameters) {
        return;
      }

      return exportLayer(model, selectedLayer, formValues.exportFileName);
    },
  });

  commands.addCommand(CommandIDs.getGeolocation, {
    label: trans.__('Center on Geolocation'),
    caption: "Center the map on the user's current geolocation.",
    describedBy: {
      args: {
        type: 'object',
        properties: {
          filePath: { type: 'string' },
        },
      },
    },

    execute: async (args?: { filePath?: string }) => {
      const { filePath } = args ?? {};

      // Resolve widget once
      const current = filePath
        ? tracker.find((w) => w.model.filePath === filePath)
        : tracker.currentWidget;

      if (!current) {
        console.warn('No document found');
        return;
      }

      const viewModel = current.model;

      const options: PositionOptions = {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 0,
      };

      const success = (pos: GeolocationPosition) => {
        viewModel.geolocationChanged.emit({
          x: pos.coords.longitude,
          y: pos.coords.latitude,
        });
      };

      const error = (err: GeolocationPositionError) => {
        console.warn(`Geolocation error (${err.code}): ${err.message}`);
      };

      window.navigator.geolocation.getCurrentPosition(success, error, options);
    },
  });

  commands.addCommand(CommandIDs.toggleLocationIndicator, {
    label: trans.__('Toggle Location Indicator'),
    caption: 'Display a live location indicator based on your GPS position.',
    isToggled: () =>
      Boolean(
        tracker.currentWidget?.model.getUIState().locationIndicatorActive,
      ),
    isEnabled: () => Boolean(tracker.currentWidget),
    execute: () => {
      const viewModel = tracker.currentWidget?.model;
      if (!viewModel) {
        return;
      }

      viewModel.setUIState({
        locationIndicatorActive:
          !viewModel.getUIState().locationIndicatorActive,
      });
      commands.notifyCommandChanged(CommandIDs.toggleLocationIndicator);
    },
  });

  // Panel visibility commands
  commands.addCommand(CommandIDs.toggleLeftPanel, {
    label: trans.__('Toggle Left Panel'),
    caption: 'Toggle the left panel in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isEnabled: () => Boolean(tracker.currentWidget),
    isToggled: () => {
      const current = tracker.currentWidget;
      if (!current) {
        return false;
      }
      const open = current.model.getUIState().leftPanelOpen;
      return open !== false;
    },
    execute: () => {
      const current = tracker.currentWidget;
      if (!current) {
        return;
      }
      const open = current.model.getUIState().leftPanelOpen;
      current.model.setUIState({ leftPanelOpen: open === false });
      commands.notifyCommandChanged(CommandIDs.toggleLeftPanel);
      commands.notifyCommandChanged(CommandIDs.togglePanel);
    },
  });

  commands.addCommand(CommandIDs.toggleRightPanel, {
    label: trans.__('Toggle Right Panel'),
    caption: 'Toggle the right panel in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isEnabled: () => Boolean(tracker.currentWidget),
    isToggled: () => {
      const current = tracker.currentWidget;
      if (!current) {
        return false;
      }
      const open = current.model.getUIState().rightPanelOpen;
      return open !== false;
    },
    execute: () => {
      const current = tracker.currentWidget;
      if (!current) {
        return;
      }
      const open = current.model.getUIState().rightPanelOpen;
      current.model.setUIState({ rightPanelOpen: open === false });
      commands.notifyCommandChanged(CommandIDs.toggleRightPanel);
      commands.notifyCommandChanged(CommandIDs.togglePanel);
    },
  });

  commands.addCommand(CommandIDs.toggleStacBrowser, {
    label: trans.__('Add STAC Layer'),
    caption:
      'Toggle the STAC browser panel in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isEnabled: () => {
      const current = tracker.currentWidget;
      if (!current) {
        return false;
      }

      const { stacBrowserDisabled, rightPanelDisabled } =
        current.model.jgisSettings;

      return !stacBrowserDisabled && !rightPanelDisabled;
    },
    isToggled: () => {
      const current = tracker.currentWidget;
      if (!current) {
        return false;
      }

      return current.model.getUIState().stacBrowserOpen === true;
    },
    execute: () => {
      const current = tracker.currentWidget;
      if (!current) {
        return;
      }

      const open = current.model.getUIState().stacBrowserOpen === true;
      current.model.setUIState({ stacBrowserOpen: !open });
      commands.notifyCommandChanged(CommandIDs.toggleStacBrowser);
    },
  });

  commands.addCommand(CommandIDs.togglePlaceSearch, {
    label: trans.__('Search Places'),
    caption: 'Toggle the place search bar in the current JupyterGIS document.',
    isToggled: () =>
      tracker.currentWidget?.model.getUIState().placeSearchOpen === true,
    execute: () => {
      const current = tracker.currentWidget;
      if (!current) {
        return;
      }

      const open = current.model.getUIState().placeSearchOpen === true;
      current.model.setUIState({ placeSearchOpen: !open });
      commands.notifyCommandChanged(CommandIDs.togglePlaceSearch);
    },
    ...icons.get(CommandIDs.togglePlaceSearch),
  });

  commands.addCommand(CommandIDs.togglePanel, {
    label: trans.__('Toggle Panel'),
    caption: () => {
      const current = tracker.currentWidget;
      if (!current) {
        return '';
      }

      return modelHasHiddenPanel(current.model)
        ? trans.__('Show the side panels.')
        : trans.__('Hide the side panels.');
    },
    isEnabled: () => Boolean(tracker.currentWidget),
    isToggled: () => {
      const current = tracker.currentWidget;
      if (!current) {
        return false;
      }
      return modelHasHiddenPanel(current.model);
    },
    execute: () => {
      const current = tracker.currentWidget;
      if (!current) {
        return;
      }
      toggleModelPanels(current.model);
      commands.notifyCommandChanged(CommandIDs.togglePanel);
    },
    ...icons.get(CommandIDs.togglePanel),
  });

  // Left panel tabs
  commands.addCommand(CommandIDs.showLayersTab, {
    label: trans.__('Show Layers Tab'),
    caption: 'Show the layers tab in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isEnabled: () => Boolean(tracker.currentWidget),
    isToggled: () =>
      tracker.currentWidget
        ? !tracker.currentWidget.model.jgisSettings.layersDisabled
        : false,
    execute: async () => {
      const current = tracker.currentWidget;
      if (!current) {
        return;
      }
      const settings = await current.model.getSettings();
      const currentValue =
        settings?.composite?.layersDisabled ??
        current.model.jgisSettings.layersDisabled ??
        false;
      await settings?.set('layersDisabled', !currentValue);
      commands.notifyCommandChanged(CommandIDs.showLayersTab);
    },
  });

  commands.addCommand(CommandIDs.showStacBrowserTab, {
    label: trans.__('Show STAC Browser Tab'),
    caption: 'Show the STAC browser tab in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isEnabled: () => Boolean(tracker.currentWidget),
    isToggled: () =>
      tracker.currentWidget
        ? !tracker.currentWidget.model.jgisSettings.stacBrowserDisabled
        : false,
    execute: async () => {
      const current = tracker.currentWidget;
      if (!current) {
        return;
      }
      const settings = await current.model.getSettings();
      const currentValue =
        settings?.composite?.stacBrowserDisabled ??
        current.model.jgisSettings.stacBrowserDisabled ??
        false;
      await settings?.set('stacBrowserDisabled', !currentValue);
      commands.notifyCommandChanged(CommandIDs.showStacBrowserTab);
      commands.notifyCommandChanged(CommandIDs.toggleStacBrowser);
    },
  });

  // Right panel tabs
  commands.addCommand(CommandIDs.showAnnotationsTab, {
    label: trans.__('Show Annotations Tab'),
    caption: 'Show the annotations tab in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isEnabled: () => Boolean(tracker.currentWidget),
    isToggled: () =>
      tracker.currentWidget
        ? !tracker.currentWidget.model.jgisSettings.annotationsDisabled
        : false,
    execute: async () => {
      const current = tracker.currentWidget;
      if (!current) {
        return;
      }
      const settings = await current.model.getSettings();
      const currentValue =
        settings?.composite?.annotationsDisabled ??
        current.model.jgisSettings.annotationsDisabled ??
        false;
      await settings?.set('annotationsDisabled', !currentValue);
      commands.notifyCommandChanged(CommandIDs.showAnnotationsTab);
    },
  });

  commands.addCommand(CommandIDs.showIdentifyPanelTab, {
    label: trans.__('Show Identify Panel Tab'),
    caption: 'Show the identify panel tab in the current JupyterGIS document.',
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isEnabled: () => Boolean(tracker.currentWidget),
    isToggled: () =>
      tracker.currentWidget
        ? !tracker.currentWidget.model.jgisSettings.identifyDisabled
        : false,
    execute: async () => {
      const current = tracker.currentWidget;
      if (!current) {
        return;
      }
      const settings = await current.model.getSettings();
      const currentValue =
        settings?.composite?.identifyDisabled ??
        current.model.jgisSettings.identifyDisabled ??
        false;
      await settings?.set('identifyDisabled', !currentValue);
      commands.notifyCommandChanged(CommandIDs.showIdentifyPanelTab);
    },
  });

  commands.addCommand(CommandIDs.addMarker, {
    label: trans.__('Add Marker'),
    isToggled: () => {
      const current = tracker.currentWidget;
      if (!current) {
        return false;
      }

      return current.model.currentMode === 'marking';
    },
    isEnabled: () => {
      // TODO should check if at least one layer exists?
      return true;
    },
    execute: () => {
      const current = tracker.currentWidget;
      if (!current) {
        return;
      }

      current.model.toggleMode('marking');
      syncInteractionModeUi(current, commands);
    },
    ...icons.get(CommandIDs.addMarker),
  });

  commands.addCommand(CommandIDs.foldFeatureStore, {
    label: trans.__('Fold to Feature Store'),
    caption: () => {
      if (!isFeatureStoreAvailable()) {
        return trans.__(
          'Feature store requires JGIS_POSTGIS_URL and JGIS_TIPG_URL env vars to be set.',
        );
      }

      return trans.__('Fold overlay features into the feature store baseline.');
    },
    isEnabled: () => {
      if (!isFeatureStoreAvailable()) {
        return false;
      }

      const current = tracker.currentWidget;
      if (!current?.model.sharedModel.editable) {
        return false;
      }

      const storeId = selectedFeatureStoreId(current.model);
      if (!storeId) {
        return true;
      }

      return !current.model.getFeatureStore(storeId)?.meta?.compacting;
    },
    execute: () => {
      const current = tracker.currentWidget;
      if (!current) {
        return;
      }

      const storeId = selectedFeatureStoreId(current.model);
      if (!storeId) {
        console.warn(
          'Fold to Feature Store: select a feature store layer first.',
        );
        return;
      }

      if (current.model.getFeatureStore(storeId)?.meta?.compacting) {
        return;
      }

      current.model.updateFeatureStoreMeta(storeId, { foldRequested: true });
    },
    ...icons.get(CommandIDs.foldFeatureStore),
  });

  commands.addCommand(CommandIDs.openNewFeatureStoreDialog, {
    label: trans.__('Feature Store'),
    caption: trans.__(
      'Create a feature store layer (server-backed baseline with overlay edits).',
    ),
    isEnabled: () => {
      if (!isFeatureStoreAvailable()) {
        return false;
      }

      return tracker.currentWidget
        ? tracker.currentWidget.model.sharedModel.editable
        : false;
    },
    execute: async () => {
      const current = tracker.currentWidget;
      if (!current) {
        return;
      }

      const storeId = UUID.uuid4();
      const dialog = new LayerCreationFormDialog({
        model: current.model,
        title: 'Create Feature Store Layer',
        createLayer: true,
        createSource: true,
        sourceData: {
          name: 'Feature Store Source',
          storeId,
          tileUrlTemplate: buildFeatureStoreTileUrlTemplate(storeId, 0),
          baselineVersion: 0,
        },
        layerData: { name: 'Feature Store' },
        sourceType: 'FeatureStoreSource',
        layerType: 'VectorLayer',
        formSchemaRegistry,
      });
      await dialog.launch();
    },
    ...icons.get(CommandIDs.openNewFeatureStoreDialog),
  });

  commands.addCommand(CommandIDs.drawFeaturesOnSelectedLayer, {
    label: trans.__('Draw features on selected layer'),
    caption: 'Toggle feature editing on the selected draw layer.',
    isToggled: () => isDrawing(tracker),
    isEnabled: () => canDrawOnSelectedLayer(tracker),
    execute: () => {
      const context = getDrawingContext(tracker);
      if (!context || !canDrawOnSelectedLayer(tracker)) {
        return;
      }

      toggleDrawing(context.widget, context.model, commands);
    },
    ...icons.get(CommandIDs.drawFeaturesOnSelectedLayer),
  });

  commands.addCommand(CommandIDs.drawFeaturesOnNewLayer, {
    label: trans.__('Draw features on new layer'),
    caption: 'Create an empty draw layer and start feature editing.',
    isEnabled: () => isDocumentEditable(tracker),
    execute: () => {
      const context = getDrawingContext(tracker);
      if (!context || !isDocumentEditable(tracker)) {
        return;
      }

      const currentMode = context.model.currentMode;
      Private.createDrawLayer(context.model);

      if (currentMode !== 'drawing') {
        toggleDrawing(context.widget, context.model, commands);
      }
    },
    ...icons.get(CommandIDs.drawFeaturesOnNewLayer),
  });

  commands.addCommand(CommandIDs.addStorySegment, {
    label: trans.__('Add Story Segment'),
    isEnabled: () => {
      const current = tracker.currentWidget;
      if (!current) {
        return false;
      }
      return (
        current.model.sharedModel.editable &&
        !current.model.jgisSettings.storyMapsDisabled
      );
    },
    execute: () => {
      const current = tracker.currentWidget;
      if (!current) {
        return;
      }

      current.model.addStorySegment();
    },
    ...icons.get(CommandIDs.addStorySegment),
  });

  commands.addCommand(CommandIDs.openStoryEditor, {
    label: trans.__('Open Story Editor'),
    caption: 'Open the story editor for the current JupyterGIS document.',
    isEnabled: () => {
      const current = tracker.currentWidget;
      if (!current) {
        return false;
      }

      return !current.model.jgisSettings.storyMapsDisabled;
    },
    isToggled: () => {
      const current = tracker.currentWidget;
      if (!current) {
        return false;
      }

      return current.model.isStoryPreviewActive();
    },
    execute: async () => {
      const current = tracker.currentWidget;
      if (!current) {
        return;
      }

      const session = StoryEditorSession.getInstance();
      const mode = session.getMode(current.model);

      if (mode === StoryEditorMode.inactive) {
        await Private.createStoryEditor(
          current.model,
          commands,
          formSchemaRegistry,
          tracker,
          editorServices,
          rendermime,
          urlResolverFactory,
        );
        return;
      }

      if (mode === StoryEditorMode.editing) {
        session.focusDialog();
        return;
      }

      session.restoreEditor();
    },
    ...icons.get(CommandIDs.openStoryEditor),
  });

  commands.addCommand(CommandIDs.copyStorySegment, {
    label: trans.__('Copy Segment'),
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isEnabled: () => {
      const model = tracker.currentWidget?.model;
      return (
        !!model?.sharedModel.editable &&
        model.getSelectedStorySegmentId() !== null
      );
    },
    execute: () => {
      const model = tracker.currentWidget?.model;
      if (!model) {
        return false;
      }

      const segmentId = model.getSelectedStorySegmentId();
      if (!segmentId) {
        return false;
      }

      return copyStorySegment(model, segmentId);
    },
    ...icons.get(CommandIDs.copyStorySegment),
  });

  commands.addCommand(CommandIDs.pasteStorySegment, {
    label: trans.__('Paste Segment'),
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isEnabled: () =>
      !!tracker.currentWidget?.model.sharedModel.editable &&
      getStorySegmentClipboard() !== null,
    execute: () => {
      const model = tracker.currentWidget?.model;
      if (!model) {
        return null;
      }

      return pasteStorySegment(model, model.getSelectedStorySegmentId());
    },
    ...icons.get(CommandIDs.pasteStorySegment),
  });

  commands.addCommand(CommandIDs.duplicateStorySegment, {
    label: trans.__('Duplicate Segment'),
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isEnabled: () => {
      const model = tracker.currentWidget?.model;
      return (
        !!model?.sharedModel.editable &&
        model.getSelectedStorySegmentId() !== null
      );
    },
    execute: () => {
      const model = tracker.currentWidget?.model;
      if (!model) {
        return null;
      }

      const segmentId = model.getSelectedStorySegmentId();
      if (!segmentId) {
        return null;
      }

      return duplicateStorySegment(model, segmentId);
    },
    ...icons.get(CommandIDs.duplicateStorySegment),
  });

  commands.addCommand(CommandIDs.removeStorySegment, {
    label: trans.__('Delete Segment'),
    describedBy: {
      args: {
        type: 'object',
        properties: {},
      },
    },
    isEnabled: () => {
      const model = tracker.currentWidget?.model;
      if (!model?.sharedModel.editable) {
        return false;
      }

      return (
        model.canRemoveStorySegment() &&
        model.getSelectedStorySegmentId() !== null
      );
    },
    execute: () => {
      const model = tracker.currentWidget?.model;
      if (!model) {
        return false;
      }

      const segmentId = model.getSelectedStorySegmentId();
      if (!segmentId) {
        return false;
      }

      return removeStorySegment(model, segmentId);
    },
    ...icons.get(CommandIDs.removeStorySegment),
  });

  /* Enabled during story presentation (Specta or lab preview). */
  originalAddCommand(CommandIDs.storyPrev, {
    label: trans.__('Previous Story Segment'),
    isEnabled: () => {
      const model = tracker.currentWidget?.model;
      const storySegments = model?.getSelectedStory().story?.storySegments;

      if (
        !model ||
        model.jgisSettings.storyMapsDisabled ||
        !storySegments ||
        storySegments.length < 1
      ) {
        return false;
      }

      if (!model.isStoryPresentationActive()) {
        return false;
      }

      if (
        isVerticalScrollPresentation(
          getStoryPresentationMode(model.getSelectedStory().story?.storyType),
        )
      ) {
        return false;
      }

      return model.getCurrentSegmentIndex() > 0;
    },
    execute: () => {
      const model = tracker.currentWidget?.model;
      if (!model) {
        return;
      }
      const current = model.getCurrentSegmentIndex() ?? 0;
      model.setCurrentSegmentIndex(current - 1);
    },
  });

  originalAddCommand(CommandIDs.storyNext, {
    label: trans.__('Next Story Segment'),
    isEnabled: () => {
      const model = tracker.currentWidget?.model;
      const storySegments = model?.getSelectedStory().story?.storySegments;

      if (
        !model ||
        model.jgisSettings.storyMapsDisabled ||
        !storySegments ||
        storySegments.length < 1
      ) {
        return false;
      }

      if (!model.isStoryPresentationActive()) {
        return false;
      }

      if (
        isVerticalScrollPresentation(
          getStoryPresentationMode(model.getSelectedStory().story?.storyType),
        )
      ) {
        return false;
      }

      const current = model.getCurrentSegmentIndex() ?? 0;

      return current < storySegments.length - 1;
    },
    execute: () => {
      const model = tracker.currentWidget?.model;
      if (!model) {
        return;
      }
      const current = model.getCurrentSegmentIndex() ?? 0;
      model.setCurrentSegmentIndex(current + 1);
    },
  });

  const notifyStoryPresentationCommandsChanged = () => {
    commands.notifyCommandChanged(CommandIDs.openStoryEditor);
    commands.notifyCommandChanged(CommandIDs.storyPrev);
    commands.notifyCommandChanged(CommandIDs.storyNext);
  };

  const notifyCommandsChanged = () => {
    for (const command of Object.values(CommandIDs)) {
      try {
        commands.notifyCommandChanged(command);
      } catch {
        // Do Continue if command is not registered
      }
    }
  };

  let cleanup: (() => void) | null = null;

  tracker.currentChanged.connect(() => {
    cleanup?.();
    cleanup = null;

    const model = tracker.currentWidget?.model;
    model?.selectedChanged.connect(notifyCommandsChanged);
    model?.storyPreviewActiveChanged.connect(
      notifyStoryPresentationCommandsChanged,
    );

    cleanup = () => {
      model?.selectedChanged.disconnect(notifyCommandsChanged);
      model?.storyPreviewActiveChanged.disconnect(
        notifyStoryPresentationCommandsChanged,
      );
    };

    notifyCommandsChanged();
  });

  loadKeybindings(commands, keybindings);
}

namespace Private {
  export async function createStoryEditor(
    model: IJupyterGISModel,
    commands: CommandRegistry,
    formSchemaRegistry: IJGISFormSchemaRegistry,
    tracker: JupyterGISTracker,
    editorServices: IEditorServices,
    rendermime: IRenderMimeRegistry,
    urlResolverFactory?: IUrlResolverFactory,
  ): Promise<void> {
    await StoryEditorSession.getInstance().openEditor(
      model,
      commands,
      formSchemaRegistry,
      tracker,
      editorServices,
      rendermime,
      urlResolverFactory,
    );
  }

  /**
   * Return the selected layer id when that layer can be drawn on.
   */
  export function selectedDrawLayerId(
    model: IJupyterGISModel,
    tracker: JupyterGISTracker,
  ): string | undefined {
    const selectedLayer = getSingleSelectedLayer(tracker);
    const selected = model.localState?.selected?.value;
    const selectedLayerId =
      selected && Object.keys(selected).length === 1
        ? Object.keys(selected)[0]
        : undefined;

    if (
      selectedLayer &&
      selectedLayerId &&
      model.checkIfIsADrawVectorLayer(selectedLayer)
    ) {
      return selectedLayerId;
    }

    return undefined;
  }

  /**
   * Create an empty inline GeoJSON layer and select it for drawing.
   */
  export function createDrawLayer(model: IJupyterGISModel): string {
    const sourceId = UUID.uuid4();
    const layerId = UUID.uuid4();
    const useFeatureStore = isFeatureStoreAvailable();

    let sourceModel: IJGISSource;
    //! TODO: This is a bad idea. Layer type should be user choice
    if (useFeatureStore) {
      const storeId = UUID.uuid4();
      sourceModel = {
        type: 'FeatureStoreSource',
        name: 'Draw Layer Source',
        parameters: {
          storeId,
          tileUrlTemplate: buildFeatureStoreTileUrlTemplate(storeId, 0),
          baselineVersion: 0,
        } satisfies IFeatureStoreSource,
      };
    } else {
      sourceModel = {
        type: 'GeoJSONSource',
        name: 'Draw Layer Source',
        parameters: {
          data: {
            type: 'FeatureCollection',
            features: [],
          },
        },
      };
    }

    const layerModel: IJGISLayer = {
      type: 'VectorLayer',
      name: 'Draw Layer',
      visible: true,
      parameters: useFeatureStore
        ? {
            source: sourceId,
            opacity: 1.0,
          }
        : {
            source: sourceId,
            opacity: 1.0,
            symbologyState: { layers: [] },
          },
    };

    model.sharedModel.addSource(sourceId, sourceModel);
    model.addLayer(layerId, layerModel);
    model.syncSelected(
      { [layerId]: { type: 'layer' } },
      model.getClientId().toString(),
    );

    return layerId;
  }

  export function createLayerBrowser(
    tracker: JupyterGISTracker,
    layerBrowserRegistry: IJGISLayerBrowserRegistry,
    formSchemaRegistry: IJGISFormSchemaRegistry,
  ) {
    return async () => {
      const current = tracker.currentWidget;

      if (!current) {
        return;
      }

      const dialog = new LayerBrowserWidget({
        model: current.model,
        registry: layerBrowserRegistry.getRegistryLayers(),
        formSchemaRegistry,
      });
      await launchFollowable(current.model, { kind: 'layerBrowser' }, dialog);
    };
  }

  export function createSymbologyDialog(
    tracker: JupyterGISTracker,
    state: IStateDB,
  ) {
    return async () => {
      const current = tracker.currentWidget;

      if (!current) {
        return;
      }

      const layerId = Object.keys(
        current.model.localState?.selected?.value ?? {},
      )[0];
      const dialog = new SymbologyWidget({
        model: current.model,
        state,
      });
      await launchFollowable(
        current.model,
        { kind: 'symbology', params: { layerId } },
        dialog,
      );
    };
  }

  export function createEntry({
    tracker,
    formSchemaRegistry,
    title,
    createLayer,
    createSource,
    sourceData,
    layerData,
    sourceType,
    layerType,
  }: ICreateEntry) {
    return async () => {
      const current = tracker.currentWidget;

      if (!current) {
        return;
      }

      const dialog = new LayerCreationFormDialog({
        model: current.model,
        title,
        createLayer,
        createSource,
        sourceData,
        sourceType,
        layerData,
        layerType,
        formSchemaRegistry,
      });
      await launchFollowable(
        current.model,
        {
          kind: 'layerCreation',
          params: {
            title,
            createLayer,
            createSource,
            sourceData,
            layerData,
            sourceType,
            layerType,
          },
        },
        dialog,
      );
    };
  }

  export function removeSelectedItems(model: IJupyterGISModel | undefined) {
    const selected = model?.localState?.selected?.value;

    if (!selected || !model) {
      console.error('Failed to remove selected item -- nothing selected');
      return;
    }

    for (const id of Object.keys(selected)) {
      const item = selected[id];

      switch (item.type) {
        case 'layer':
          model.removeLayer(id);
          break;
        case 'group':
          model.removeLayerGroup(id);
          break;
      }
    }
  }

  /** The single layer selected in the layer tree. If multiple are selected, returns `undefined`. */
  export function getSelectedLayerId(
    model: IJupyterGISModel | undefined,
  ): string | undefined {
    const selected = model?.localState?.selected?.value;
    const ids = selected ? Object.keys(selected) : [];

    return ids.length === 1 && selected?.[ids[0]].type === 'layer'
      ? ids[0]
      : undefined;
  }

  export function isSelectedLayerCompared(tracker: JupyterGISTracker): boolean {
    const model = tracker.currentWidget?.model;
    const layerId = getSelectedLayerId(model);
    const current = model?.getComparison()?.layers;

    return !!layerId && !!current && current.includes(layerId);
  }

  /** The given or selected layer, when its type has a `declutter` parameter. */
  export function getDeclutterLayer(
    tracker: JupyterGISTracker,
    formSchemaRegistry: IJGISFormSchemaRegistry,
    args: { filePath?: string; layerId?: string },
  ): { model: IJupyterGISModel; id: string; layer: IJGISLayer } | undefined {
    const model = args.filePath
      ? tracker.find((w) => w.model.filePath === args.filePath)?.model
      : tracker.currentWidget?.model;
    const id = args.layerId ?? getSelectedLayerId(model);
    const layer = id ? model?.getLayer(id) : undefined;
    const schema = layer && formSchemaRegistry.getSchemas().get(layer.type);

    return model && id && layer && schema?.properties?.declutter
      ? { model, id, layer }
      : undefined;
  }

  export async function renameSelectedItem(
    model: IJupyterGISModel | undefined,
  ) {
    const selectedItems = model?.localState?.selected?.value;

    if (!selectedItems || !model) {
      console.error('No item selected');
      return;
    }

    const ids = Object.keys(selectedItems);
    if (ids.length === 0) {
      return;
    }

    const itemId = ids[0];
    const item = selectedItems[itemId];

    if (!item.type) {
      return;
    }

    model.setEditingItem(item.type, itemId);
  }

  export function executeConsole(tracker: JupyterGISTracker): void {
    const current = tracker.currentWidget;
    if (!current || !(current instanceof JupyterGISDocumentWidget)) {
      return;
    }
    current.content.executeConsole();
  }

  export function removeConsole(tracker: JupyterGISTracker): void {
    const current = tracker.currentWidget;

    if (!current || !(current instanceof JupyterGISDocumentWidget)) {
      return;
    }
    current.content.removeConsole();
  }

  export async function toggleConsole(
    tracker: JupyterGISTracker,
  ): Promise<void> {
    const current = tracker.currentWidget;

    if (!current || !(current instanceof JupyterGISDocumentWidget)) {
      return;
    }

    await current.content.toggleConsole(current.model.filePath);
  }

  export function generateCopyName(
    baseName: string,
    model: IJupyterGISModel,
  ): string {
    const layers = model.getLayers();
    const existingNames = Object.values(layers).map((l) => l.name);

    const copyRegex = /(.*?)( Copy(_\d+)?)?$/;
    const match = baseName.match(copyRegex);
    const cleanBase = match ? match[1].trim() : baseName;

    const firstCopyName = `${cleanBase} Copy`;
    if (!existingNames.includes(firstCopyName)) {
      return firstCopyName;
    }

    const pattern = new RegExp(`^${cleanBase} Copy_(\\d+)$`);
    const numbers = existingNames
      .map((name) => {
        const m = name.match(pattern);
        return m ? parseInt(m[1], 10) : null;
      })
      .filter((n): n is number => n !== null);

    const nextNumber = numbers.length > 0 ? Math.max(...numbers) + 1 : 1;

    return `${cleanBase} Copy_${nextNumber}`;
  }
}
