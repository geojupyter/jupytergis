import { UsersItem, DefaultIconRenderer } from '@jupyter/collaboration';
import {
  IUserData,
  IJGISExternalCommand,
  JupyterGISModel,
} from '@jupytergis/schema';
import { CommandToolbarButton } from '@jupyterlab/apputils';
import {
  MenuSvg,
  ReactWidget,
  ReactiveToolbar,
  Toolbar,
  ToolbarButton,
  addIcon,
} from '@jupyterlab/ui-components';
import { CommandRegistry } from '@lumino/commands';
import { Menu, Widget } from '@lumino/widgets';
import * as React from 'react';

import { CommandIDs } from '@/src/constants';
import {
  helpIcon,
  pencilSolidIcon,
  targetWithCenterIcon,
  terminalToolbarIcon,
} from '@/src/shared/icons';
import {
  drawFeaturesMenu,
  rasterSubMenu,
  vectorSubMenu,
} from '@/src/workspace/menus';

export const TOOLBAR_SEPARATOR_CLASS = 'jGIS-Toolbar-Separator';
export const TOOLBAR_GROUPNAME_CLASS = 'jGIS-Toolbar-GroupName';

export class Separator extends Widget {
  /**
   * Construct a new separator widget.
   */
  constructor() {
    super();
    this.addClass(TOOLBAR_SEPARATOR_CLASS);
  }
}

function createUserIconRenderer(model: JupyterGISModel) {
  let selectedUserId: number | undefined;

  return (props: { user: IUserData }): JSX.Element => {
    const { user } = props;
    const isSelected = user.userId === selectedUserId;
    const className = isSelected ? 'selected' : '';

    const onClick = () => {
      if (user.userId === selectedUserId) {
        selectedUserId = undefined;
        model.setUserToFollow(undefined);
      } else {
        selectedUserId = user.userId;
        model.setUserToFollow(user.userId);
      }
    };

    return (
      <DefaultIconRenderer
        user={user}
        onClick={onClick}
        className={className}
      />
    );
  };
}

export class ToolbarWidget extends ReactiveToolbar {
  private _model: JupyterGISModel;
  private _newSubMenu: MenuSvg | null = null;
  private _hasSetSpectaVisibility = false;
  private _togglePanelButton: CommandToolbarButton | null = null;
  private _drawFeaturesButton: ToolbarButton | null = null;
  private _drawFeaturesMenu: Menu | null = null;

  constructor(options: ToolbarWidget.IOptions) {
    super();

    this._model = options.model;

    this.node.classList.add('jGIS-toolbar-widget', 'data-jgis-keybinding');

    // Listen for settings changes
    this._model.settingsChanged.connect(this._onSettingsChanged, this);
    this._model.modeChanged.connect(this._onDrawModeChanged, this);

    // Listen for options change because it's the dependable signal
    // Update Specta mode visibility
    this._model.sharedModel.optionsChanged.connect(
      this._onSpectaModeChanged,
      this,
    );

    if (options.commands) {
      const openLayersBrowserButton = new CommandToolbarButton({
        id: CommandIDs.openLayerBrowser,
        label: '',
        commands: options.commands,
      });

      this.addItem('openLayerBrowser', openLayersBrowserButton);
      openLayersBrowserButton.node.dataset.testid = 'open-layers-browser';

      const NewSubMenu = new MenuSvg({ commands: options.commands });
      NewSubMenu.title.label = 'Add Layer';
      this._newSubMenu = NewSubMenu;

      NewSubMenu.addItem({
        type: 'submenu',
        submenu: rasterSubMenu(options.commands),
      });
      NewSubMenu.addItem({
        type: 'submenu',
        submenu: vectorSubMenu(options.commands),
      });
      NewSubMenu.addItem({
        type: 'command',
        command: CommandIDs.toggleStacBrowser,
      });

      this._updateStorySegmentMenuItem();

      const NewEntryButton = new ToolbarButton({
        icon: addIcon,
        noFocusOnClick: false,
        tooltip: 'Add Layer',
        onClick: () => {
          if (!options.commands) {
            return;
          }

          const bbox = NewEntryButton.node.getBoundingClientRect();

          NewSubMenu.open(bbox.x, bbox.bottom);
        },
      });

      NewSubMenu.aboutToClose.connect(() => {
        NewEntryButton.pressed = false;
      });

      this.addItem('New', NewEntryButton);
      NewEntryButton.node.dataset.testid = 'new-entry-button';

      this.addItem('separator1', new Separator());

      const geolocationDropdownMenu = new MenuSvg({
        commands: options.commands,
      });
      geolocationDropdownMenu.addItem({
        type: 'command',
        command: CommandIDs.getGeolocation,
      });
      geolocationDropdownMenu.addItem({
        type: 'command',
        command: CommandIDs.toggleLocationIndicator,
      });

      const geolocationDropdownButton = new ToolbarButton({
        icon: targetWithCenterIcon,
        noFocusOnClick: false,
        onClick: () => {
          const bbox = geolocationDropdownButton.node.getBoundingClientRect();
          geolocationDropdownMenu.open(bbox.x, bbox.bottom);
        },
      });

      geolocationDropdownMenu.aboutToClose.connect(() => {
        geolocationDropdownButton.pressed = false;
      });

      this.addItem('Geolocation', geolocationDropdownButton);
      geolocationDropdownButton.node.dataset.testid = 'geolocation-button';

      const placeSearchButton = new CommandToolbarButton({
        id: CommandIDs.togglePlaceSearch,
        label: '',
        commands: options.commands,
      });

      this.addItem('placeSearch', placeSearchButton);
      placeSearchButton.node.dataset.testid = 'place-search-button';

      const identifyButton = new CommandToolbarButton({
        id: CommandIDs.identify,
        label: '',
        commands: options.commands,
      });

      this.addItem('identify', identifyButton);
      identifyButton.node.dataset.testid = 'identify-button';

      const temporalControllerButton = new CommandToolbarButton({
        id: CommandIDs.temporalController,
        label: '',
        commands: options.commands,
      });

      this.addItem('temporalController', temporalControllerButton);
      temporalControllerButton.node.dataset.testid =
        'temporal-controller-button';

      const addMarkerButton = new CommandToolbarButton({
        id: CommandIDs.addMarker,
        label: '',
        commands: options.commands,
      });

      this.addItem('addMarker', addMarkerButton);
      addMarkerButton.node.dataset.testid = 'add-marker-controller-button';

      this._drawFeaturesMenu = drawFeaturesMenu(options.commands);

      const toggleDrawFeaturesButton = new ToolbarButton({
        icon: pencilSolidIcon,
        noFocusOnClick: false,
        tooltip: 'Draw features',
        pressed: this._model.currentMode === 'drawing',
        onClick: () => {
          if (this._model.currentMode === 'drawing') {
            this._model.currentMode = 'panning';
            return;
          }

          const bbox = toggleDrawFeaturesButton.node.getBoundingClientRect();
          this._drawFeaturesMenu?.open(bbox.x, bbox.bottom);
        },
      });
      this._drawFeaturesButton = toggleDrawFeaturesButton;

      this._drawFeaturesMenu.aboutToClose.connect(this._onDrawMenuClosed, this);

      this.addItem('toggleDrawFeatures', toggleDrawFeaturesButton);
      toggleDrawFeaturesButton.node.dataset.testid =
        'toggle-draw-features-button';

      const foldFeatureStoreButton = new CommandToolbarButton({
        id: CommandIDs.foldFeatureStore,
        label: '',
        commands: options.commands,
      });

      this.addItem('foldFeatureStore', foldFeatureStoreButton);
      foldFeatureStoreButton.node.dataset.testid = 'fold-feature-store-button';

      const openStoryEditorButton = new CommandToolbarButton({
        id: CommandIDs.openStoryEditor,
        label: '',
        commands: options.commands,
      });

      this.addItem('openStoryEditor', openStoryEditorButton);
      openStoryEditorButton.node.dataset.testid = 'open-story-editor-button';

      this._togglePanelButton = new CommandToolbarButton({
        id: CommandIDs.togglePanel,
        label: '',
        commands: options.commands,
      });
      this.addItem('togglePanel', this._togglePanelButton);
      this._togglePanelButton.node.dataset.testid = 'toggle-panel-button';
      void options.model.settingsReady.then(() =>
        this._updateTogglePanelVisibility(),
      );

      this.addItem('separator2', new Separator());

      const toggleConsoleButton = new CommandToolbarButton({
        id: CommandIDs.toggleConsole,
        commands: options.commands,
        label: '',
        icon: terminalToolbarIcon,
      });
      this.addItem('Toggle console', toggleConsoleButton);
      toggleConsoleButton.node.dataset.testid = 'toggle-console-button';

      this.addItem('separator3', new Separator());

      const launchTourButton = new CommandToolbarButton({
        id: CommandIDs.launchFeatureTour,
        commands: options.commands,
        label: '',
        icon: helpIcon,
      });
      this.addItem('Launch feature tour', launchTourButton);
      launchTourButton.node.dataset.testid = 'launch-tour-button';

      const spacer = ReactiveToolbar.createSpacerItem();
      spacer.node.tabIndex = -1;
      this.addItem('spacer', spacer);

      // Users
      const iconRenderer = createUserIconRenderer(this._model);
      this.addItem(
        'users',
        ReactWidget.create(
          <UsersItem
            model={this._model}
            iconRenderer={iconRenderer}
          />,
        ),
      );
    }
  }

  /**
   * Updates the story segment menu item based on settings
   */
  private _updateStorySegmentMenuItem(): void {
    if (!this._newSubMenu) {
      return;
    }

    const shouldShow = !this._model.jgisSettings.storyMapsDisabled;

    // Find if the item already exists by checking menu items
    let itemIndex: number | null = null;
    for (let i = 0; i < this._newSubMenu.items.length; i++) {
      const item = this._newSubMenu.items[i];
      if (
        item.type === 'command' &&
        item.command === CommandIDs.addStorySegment
      ) {
        itemIndex = i;
        break;
      }
    }

    const isCurrentlyAdded = itemIndex !== null;

    if (shouldShow && !isCurrentlyAdded) {
      this._newSubMenu.addItem({
        command: CommandIDs.addStorySegment,
      });
    } else if (!shouldShow && isCurrentlyAdded) {
      if (itemIndex !== null) {
        this._newSubMenu.removeItemAt(itemIndex);
      }
    }
  }

  /**
   * Handles settings changes
   */
  private _updateTogglePanelVisibility(): void {
    if (!this._togglePanelButton) {
      return;
    }
    const { leftPanelDisabled, rightPanelDisabled } = this._model.jgisSettings;
    this._togglePanelButton.node.style.display =
      leftPanelDisabled && rightPanelDisabled ? 'none' : '';
  }

  private _onDrawModeChanged = (): void => {
    if (!this._drawFeaturesButton) {
      return;
    }

    this._drawFeaturesButton.pressed = this._model.currentMode === 'drawing';
  };

  private _onDrawMenuClosed = (): void => {
    if (!this._drawFeaturesButton) {
      return;
    }

    this._drawFeaturesButton.pressed = this._model.currentMode === 'drawing';
  };

  private _onSettingsChanged = (sender: JupyterGISModel, key: string): void => {
    if (key === 'storyMapsDisabled') {
      this._updateStorySegmentMenuItem();
    }
    if (key === 'leftPanelDisabled' || key === 'rightPanelDisabled') {
      this._updateTogglePanelVisibility();
    }
  };

  /**
   * Handles story changes to update Specta mode visibility
   */
  private _onSpectaModeChanged = (): void => {
    if (!this._hasSetSpectaVisibility) {
      this.setHidden(this._model.isSpectaMode());
      this._hasSetSpectaVisibility = true;
    }
  };

  dispose(): void {
    if (this._drawFeaturesMenu) {
      this._drawFeaturesMenu.aboutToClose.disconnect(
        this._onDrawMenuClosed,
        this,
      );
      this._drawFeaturesMenu.dispose();
      this._drawFeaturesMenu = null;
    }

    if (this._model) {
      this._model.settingsChanged.disconnect(this._onSettingsChanged, this);
      this._model.modeChanged.disconnect(this._onDrawModeChanged, this);
      this._model.sharedModel.storyMapsChanged.disconnect(
        this._onSpectaModeChanged,
        this,
      );
    }
    super.dispose();
  }
}

export namespace ToolbarWidget {
  export interface IOptions extends Toolbar.IOptions {
    commands?: CommandRegistry;
    model: JupyterGISModel;
    externalCommands: IJGISExternalCommand[];
  }
}
