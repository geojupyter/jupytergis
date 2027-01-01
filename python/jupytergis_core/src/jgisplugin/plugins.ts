import { ICollaborativeContentProvider } from '@jupyter/collaborative-drive';
import {
  CommandIDs,
  IJupyterGISMapAdapterRegistry,
  checkFeatureStoreAvailability,
  checkServerAvailability,
  isJupyterLite,
  logoIcon,
  logoMiniIcon,
  resetServerAvailabilityCache,
  setFeatureStoreAvailable,
  setOpenEOTokensProvider,
  setServerProcessingEnabled,
  showAboutDialog,
} from '@jupytergis/base';
import {
  IAnnotationModel,
  IAnnotationToken,
  DEFAULT_JGIS_DOCUMENT_CONTENT,
  IJGISExternalCommandRegistry,
  IJGISExternalCommandRegistryToken,
  IJupyterGISDocTracker,
  IJupyterGISWidget,
  JupyterGISDoc,
  ProcessingMerge,
  IJGISFormSchemaRegistry,
  IJGISFormSchemaRegistryToken,
  IOpenEOTokensProvider,
  IOpenEOTokensProviderToken,
} from '@jupytergis/schema';
import {
  JupyterFrontEnd,
  JupyterFrontEndPlugin,
} from '@jupyterlab/application';
import {
  ICommandPalette,
  IThemeManager,
  WidgetTracker,
  showErrorMessage,
} from '@jupyterlab/apputils';
import { IEditorServices } from '@jupyterlab/codeeditor';
import { ConsolePanel, IConsoleTracker } from '@jupyterlab/console';
import { PageConfig } from '@jupyterlab/coreutils';
import { MimeDocumentFactory } from '@jupyterlab/docregistry';
import { IFileBrowserFactory } from '@jupyterlab/filebrowser';
import { ILauncher } from '@jupyterlab/launcher';
import { ILoggerRegistry } from '@jupyterlab/logconsole';
import {
  IRenderMimeRegistry,
  IUrlResolverFactory,
} from '@jupyterlab/rendermime';
import { SharedDocumentFactory } from '@jupyterlab/services';
import { ISettingRegistry } from '@jupyterlab/settingregistry';
import { IStateDB } from '@jupyterlab/statedb';
import { ITranslator, nullTranslator } from '@jupyterlab/translation';

import { JupyterGISDocumentWidgetFactory } from '../factory';
import { JupyterGISModelFactory } from './modelfactory';

const FACTORY = 'JupyterGIS .jgis Viewer';
const CONTENT_TYPE = 'jgis';
const PALETTE_CATEGORY = 'JupyterGIS';
const MODEL_NAME = 'jupytergis-jgismodel';
const SETTINGS_ID = '@jupytergis/jupytergis-core:jupytergis-settings';

/**
 * Load the server-GDAL setting and keep the processing toggle in sync with it.
 */
async function setupGdalAvailability(
  settingRegistry: ISettingRegistry,
): Promise<void> {
  try {
    const setting = await settingRegistry.load(SETTINGS_ID);

    // null  → auto-detect (probe the server endpoint, enable if reachable)
    // true  → user explicitly enabled
    // false → user explicitly disabled
    const getExplicitSetting = (): boolean | null => {
      const v = setting.composite['useServerGdalProcessing'];
      if (v === true || v === false) {
        return v;
      }
      return null;
    };

    // On initial load: silently apply without any dialogs.
    // Respects an explicit user choice; falls back to auto-detect when null.
    const applyInitialServerGdalSetting = async () => {
      if (isJupyterLite()) {
        setServerProcessingEnabled(false);
        return;
      }

      const explicit = getExplicitSetting();
      if (explicit === false) {
        setServerProcessingEnabled(false);
        return;
      }
      if (explicit === true) {
        // User previously enabled it — verify the endpoint is still reachable.
        resetServerAvailabilityCache();
        setServerProcessingEnabled(await checkServerAvailability());
        return;
      }
      // null: auto-detect silently.
      resetServerAvailabilityCache();
      setServerProcessingEnabled(await checkServerAvailability());
    };

    // On explicit user change: honour the new value but validate and revert
    // with an error dialog when the environment does not support the feature.
    const applyUserChangedServerGdalSetting = async () => {
      const requested = setting.composite['useServerGdalProcessing'];

      if (requested === false || requested === null) {
        setServerProcessingEnabled(false);
        return;
      }

      if (isJupyterLite()) {
        setServerProcessingEnabled(false);
        await showErrorMessage(
          'Server-side GDAL is not available',
          'Server-side GDAL processing requires a Jupyter Server and cannot be ' +
            'used in JupyterLite. Reverting the setting to disabled.',
        );
        await setting.set('useServerGdalProcessing', false);
        return;
      }

      resetServerAvailabilityCache();
      const available = await checkServerAvailability();
      if (!available) {
        setServerProcessingEnabled(false);
        await showErrorMessage(
          'Server-side GDAL is not available',
          'The Jupyter Server does not expose a GDAL endpoint. Install GDAL ' +
            'in your environment (e.g. conda install -c conda-forge gdal) and ' +
            'restart JupyterLab. Reverting the setting to disabled.',
        );
        await setting.set('useServerGdalProcessing', false);
        return;
      }

      setServerProcessingEnabled(true);
    };

    await applyInitialServerGdalSetting();
    setting.changed.connect(() => {
      void applyUserChangedServerGdalSetting();
    });
  } catch (error) {
    console.warn(`Failed to load settings for ${SETTINGS_ID}`, error);
  }
}

/**
 * Check whether PostGIS and tipg are configured, then refresh feature-store commands.
 */
async function setupFeatureStoreAvailability(
  app: JupyterFrontEnd,
): Promise<void> {
  if (isJupyterLite()) {
    setFeatureStoreAvailable(false);
  } else {
    await checkFeatureStoreAvailability();
  }
  app.commands.notifyCommandChanged(CommandIDs.foldFeatureStore);
  app.commands.notifyCommandChanged(CommandIDs.openNewFeatureStoreDialog);
}

const activate = async (
  app: JupyterFrontEnd,
  tracker: WidgetTracker<IJupyterGISWidget>,
  themeManager: IThemeManager,
  browserFactory: IFileBrowserFactory,
  externalCommandRegistry: IJGISExternalCommandRegistry,
  contentFactory: ConsolePanel.IContentFactory,
  editorServices: IEditorServices,
  rendermime: IRenderMimeRegistry,
  consoleTracker: IConsoleTracker,
  annotationModel: IAnnotationModel,
  settingRegistry: ISettingRegistry,
  formSchemaRegistry: IJGISFormSchemaRegistry,
  state: IStateDB,
  openEOTokens: IOpenEOTokensProvider,
  mapAdapterRegistry: IJupyterGISMapAdapterRegistry,
  launcher: ILauncher | null,
  palette: ICommandPalette | null,
  collaborativeContentProvider: ICollaborativeContentProvider | null,
  loggerRegistry: ILoggerRegistry | null,
  urlResolverFactory: IUrlResolverFactory | null,
  translator: ITranslator | null,
): Promise<void> => {
  const trans = (translator ?? nullTranslator).load('jupyterlab');

  setOpenEOTokensProvider(openEOTokens);

  if (PageConfig.getOption('jgis_expose_maps')) {
    window.jupytergisMaps = {};
  }

  await setupGdalAvailability(settingRegistry);
  await setupFeatureStoreAvailability(app);

  const widgetFactory = new JupyterGISDocumentWidgetFactory({
    name: FACTORY,
    modelName: MODEL_NAME,
    fileTypes: [CONTENT_TYPE],
    defaultFor: [CONTENT_TYPE],
    tracker,
    commands: app.commands,
    externalCommandRegistry,
    manager: app.serviceManager,
    contentFactory,
    rendermime,
    urlResolverFactory: urlResolverFactory ?? undefined,
    mimeTypeService: editorServices.mimeTypeService,
    formSchemaRegistry: formSchemaRegistry,
    mapAdapterRegistry,
    consoleTracker,
    state: state,
    annotationModel: annotationModel,
    loggerRegistry: loggerRegistry ?? undefined,
  });

  // Registering the widget factory
  app.docRegistry.addWidgetFactory(widgetFactory);

  const mimeDocumentFactory = new MimeDocumentFactory({
    dataType: 'json',
    rendermime,
    modelName: MODEL_NAME,
    name: 'JSON Editor',
    primaryFileType: app.docRegistry.getFileType('json'),
    fileTypes: [CONTENT_TYPE],
  });
  app.docRegistry.addWidgetFactory(mimeDocumentFactory);

  // Creating and registering the model factory for our custom DocumentModel
  const modelFactory = new JupyterGISModelFactory({
    annotationModel,
    settingRegistry,
  });
  app.docRegistry.addModelFactory(modelFactory);

  // register the filetype
  app.docRegistry.addFileType({
    name: CONTENT_TYPE,
    displayName: 'JGIS',
    mimeTypes: ['text/json'],
    extensions: ['.jgis', '.JGIS'],
    fileFormat: 'text',
    icon: logoMiniIcon,
  });

  const jGISSharedModelFactory: SharedDocumentFactory = () => {
    return new JupyterGISDoc();
  };

  if (collaborativeContentProvider) {
    collaborativeContentProvider.sharedModelFactory.registerDocumentFactory(
      CONTENT_TYPE,
      jGISSharedModelFactory,
    );
  }

  widgetFactory.widgetCreated.connect((sender, widget) => {
    widget.title.icon = logoIcon;
    widget.context.pathChanged.connect(() => {
      void tracker.save(widget);
    });
    themeManager.themeChanged.connect((_, changes) =>
      widget.model.themeChanged.emit(changes),
    );
    app.shell.activateById('jupytergis::leftControlPanel');
    app.shell.activateById('jupytergis::rightControlPanel');
    tracker
      .add(widget)
      .then(() => {
        Object.values(CommandIDs).forEach((id) => {
          if (app.commands.hasCommand(id)) {
            app.commands.notifyCommandChanged(id);
          }
        });
      })
      .catch((e) => {
        console.error('Cannot update JupyterGIS commands', e);
      });
  });

  app.commands.addCommand(CommandIDs.createNew, {
    label: (args) => (args['label'] as string) ?? 'GIS Project',
    describedBy: {
      args: {
        type: 'object',
        properties: {
          label: {
            type: 'string',
            description: 'The label for the file creation command',
          },
          cwd: {
            type: 'string',
            description:
              'The current working directory where the file should be created',
          },
        },
      },
    },
    caption: 'Create a new JGIS Editor',
    icon: () => logoIcon,
    execute: async (args) => {
      // Get the directory in which the JGIS file must be created;
      // otherwise take the current filebrowser directory
      const cwd = (args['cwd'] ||
        browserFactory.tracker.currentWidget?.model.path) as string;

      // Create a new untitled GIS file
      let model = await app.serviceManager.contents.newUntitled({
        path: cwd,
        type: 'file',
        ext: '.jGIS',
      });

      model = await app.serviceManager.contents.save(model.path, {
        ...model,
        format: 'text',
        size: undefined,
        content: DEFAULT_JGIS_DOCUMENT_CONTENT,
      });

      // Open the newly created file with the 'Editor'
      return app.commands.execute('docmanager:open', {
        path: model.path,
        factory: FACTORY,
      });
    },
  });

  app.commands.addCommand(CommandIDs.about, {
    label: trans.__('About JupyterGIS'),
    execute: () => showAboutDialog(trans),
  });

  // Add the command to the launcher
  if (launcher) {
    launcher.add({
      command: CommandIDs.createNew,
      category: 'Other',
      rank: 1,
    });
  }

  // Add the command to the palette
  if (palette) {
    palette.addItem({
      command: CommandIDs.createNew,
      args: { isPalette: true },
      category: PALETTE_CATEGORY,
    });

    palette.addItem({
      command: CommandIDs.about,
      category: trans.__('Help'),
    });

    palette.addItem({
      command: CommandIDs.openLayerBrowser,
      category: 'JupyterGIS',
    });

    // Layers and Sources
    palette.addItem({
      command: CommandIDs.openNewRasterDialog,
      category: 'JupyterGIS',
    });

    palette.addItem({
      command: CommandIDs.openNewVectorTileDialog,
      category: 'JupyterGIS',
    });

    palette.addItem({
      command: CommandIDs.openNewGeoJSONDialog,
      category: 'JupyterGIS',
    });

    palette.addItem({
      command: CommandIDs.openNewPolygonDialog,
      category: 'JupyterGIS',
    });

    palette.addItem({
      command: CommandIDs.openNewGeoJsonLayerDialog,
      category: 'JupyterGIS',
    });

    palette.addItem({
      command: CommandIDs.openNewModelDialog,
      category: 'JupyterGIS',
    });

    palette.addItem({
      command: CommandIDs.openNewHillshadeDialog,
      category: 'JupyterGIS',
    });

    palette.addItem({
      command: CommandIDs.openNewTerrainDialog,
      category: 'JupyterGIS',
    });

    palette.addItem({
      command: CommandIDs.openNewOpenEODialog,
      category: 'JupyterGIS',
    });

    // Panel toggles
    palette.addItem({
      command: CommandIDs.togglePanel,
      category: 'JupyterGIS',
    });
    palette.addItem({
      command: CommandIDs.toggleLeftPanel,
      category: 'JupyterGIS',
    });
    palette.addItem({
      command: CommandIDs.toggleRightPanel,
      category: 'JupyterGIS',
    });

    // Layer and group actions
    palette.addItem({
      command: CommandIDs.moveSelectedToNewGroup,
      category: 'JupyterGIS',
    });

    for (const processingElement of ProcessingMerge) {
      palette.addItem({
        command: processingElement.name,
        category: 'JupyterGIS',
      });
    }
  }

  // Inject “New JupyterGIS file” into the File Browser context menu
  app.contextMenu.addItem({
    command: CommandIDs.createNew,
    selector: '.jp-DirListing',
    rank: 55,
    args: { label: 'New JupyterGIS Project' },
  });
};

const jGISPlugin: JupyterFrontEndPlugin<void> = {
  id: 'jupyterGIS:jGISplugin',
  requires: [
    IJupyterGISDocTracker,
    IThemeManager,
    IFileBrowserFactory,
    IJGISExternalCommandRegistryToken,
    ConsolePanel.IContentFactory,
    IEditorServices,
    IRenderMimeRegistry,
    IConsoleTracker,
    IAnnotationToken,
    ISettingRegistry,
    IJGISFormSchemaRegistryToken,
    IStateDB,
    IOpenEOTokensProviderToken,
    IJupyterGISMapAdapterRegistry,
  ],
  optional: [
    ILauncher,
    ICommandPalette,
    ICollaborativeContentProvider,
    ILoggerRegistry,
    IUrlResolverFactory,
    ITranslator,
  ],
  autoStart: true,
  activate,
};

export default jGISPlugin;
