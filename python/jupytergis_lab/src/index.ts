import {
  CommandIDs,
  GlobalStateDbManager,
  IMapAdapterRegistry,
  IMapAdapterRegistryToken,
  addCommands,
  createDefaultLayerRegistry,
  rasterSubMenu,
  vectorSubMenu,
} from '@jupytergis/base';
import {
  IJGISFormSchemaRegistry,
  IJGISFormSchemaRegistryToken,
  IJGISLayerBrowserRegistry,
  IJGISLayerBrowserRegistryToken,
  IJupyterGISDocTracker,
  IJupyterGISWidget,
} from '@jupytergis/schema';
import {
  JupyterFrontEnd,
  JupyterFrontEndPlugin,
} from '@jupyterlab/application';
import { WidgetTracker } from '@jupyterlab/apputils';
import { IEditorServices } from '@jupyterlab/codeeditor';
import { ICompletionProviderManager } from '@jupyterlab/completer';
import { IMainMenu } from '@jupyterlab/mainmenu';
import {
  IRenderMimeRegistry,
  IUrlResolverFactory,
} from '@jupyterlab/rendermime';
import { IStateDB } from '@jupyterlab/statedb';
import { ITranslator, nullTranslator } from '@jupyterlab/translation';
import { RankedMenu } from '@jupyterlab/ui-components';
import { Menu } from '@lumino/widgets';

import { notebookRendererPlugin } from './notebookrenderer';

const plugin: JupyterFrontEndPlugin<void> = {
  id: 'jupytergis:lab:main-menu',
  autoStart: true,
  requires: [
    IJupyterGISDocTracker,
    IJGISFormSchemaRegistryToken,
    IJGISLayerBrowserRegistryToken,
    IMapAdapterRegistryToken,
    IStateDB,
    IEditorServices,
    IRenderMimeRegistry,
  ],
  optional: [
    IMainMenu,
    ITranslator,
    ICompletionProviderManager,
    IUrlResolverFactory,
  ],
  activate: (
    app: JupyterFrontEnd,
    tracker: WidgetTracker<IJupyterGISWidget>,
    formSchemaRegistry: IJGISFormSchemaRegistry,
    layerBrowserRegistry: IJGISLayerBrowserRegistry,
    mapAdapterRegistry: IMapAdapterRegistry,
    state: IStateDB,
    editorServices: IEditorServices,
    rendermime: IRenderMimeRegistry,
    mainMenu?: IMainMenu,
    translator?: ITranslator,
    completionProviderManager?: ICompletionProviderManager,
    urlResolverFactory?: IUrlResolverFactory,
  ): void => {
    console.debug('jupytergis:lab:main-menu is activated!');
    translator = translator ?? nullTranslator;
    const isEnabled = (): boolean => {
      return (
        tracker.currentWidget !== null &&
        tracker.currentWidget === app.shell.currentWidget
      );
    };

    const newLayerSubMenu = new Menu({ commands: app.commands });
    newLayerSubMenu.title.label = translator.load('jupyterlab').__('Add Layer');
    newLayerSubMenu.id = 'jp-gis-contextmenu-addLayer';

    newLayerSubMenu.addItem({
      type: 'submenu',
      submenu: rasterSubMenu(app.commands),
    });
    newLayerSubMenu.addItem({
      type: 'submenu',
      submenu: vectorSubMenu(app.commands),
    });

    app.contextMenu.addItem({
      type: 'submenu',
      selector: '.jp-gis-layerPanel',
      rank: 0,
      submenu: newLayerSubMenu,
    });

    createDefaultLayerRegistry(layerBrowserRegistry);
    const stateDbManager = GlobalStateDbManager.getInstance();
    stateDbManager.initialize(state);

    addCommands(
      app,
      tracker,
      translator,
      formSchemaRegistry,
      layerBrowserRegistry,
      mapAdapterRegistry,
      state,
      editorServices,
      rendermime,
      urlResolverFactory,
      completionProviderManager,
    );

    if (mainMenu) {
      populateMenus(mainMenu, isEnabled);
    }
  },
};

/**
 * Populates the application menus for the notebook.
 */
function populateMenus(mainMenu: IMainMenu, isEnabled: () => boolean): void {
  // Add undo/redo hooks to the edit menu.
  mainMenu.editMenu.undoers.redo.add({
    id: CommandIDs.redo,
    isEnabled,
  });
  mainMenu.editMenu.undoers.undo.add({
    id: CommandIDs.undo,
    isEnabled,
  });

  // Place next to About JupyterLab item on the help menu.
  const help = mainMenu.helpMenu as unknown as RankedMenu;
  const labAboutIdx = help.items.findIndex(
    (item) => item.command === 'help:about',
  );
  help.insertItem(labAboutIdx >= 0 ? labAboutIdx + 1 : 0, {
    command: CommandIDs.about,
    rank: 0,
  });
}

export default [plugin, notebookRendererPlugin];
