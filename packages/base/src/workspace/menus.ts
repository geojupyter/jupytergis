import { MenuSvg } from '@jupyterlab/ui-components';
import { CommandRegistry } from '@lumino/commands';
import { Menu } from '@lumino/widgets';

import { CommandIDs } from '../constants';
import { rasterIcon } from '../shared/icons';

export const vectorSubMenu = (commands: CommandRegistry) => {
  const subMenu = new Menu({ commands });

  subMenu.title.label = 'Add Vector Layer';
  subMenu.title.iconClass = 'fa fa-vector-square';
  subMenu.id = 'jp-gis-toolbar-vector-menu';

  subMenu.addItem({
    type: 'command',
    command: CommandIDs.openNewVectorTileDialog,
  });

  subMenu.addItem({
    type: 'command',
    command: CommandIDs.openNewGeoJSONDialog,
  });

  subMenu.addItem({
    type: 'command',
    command: CommandIDs.openNewPolygonDialog,
  });

  subMenu.addItem({
    type: 'command',
    command: CommandIDs.openNewGeoJsonLayerDialog,
  });

  subMenu.addItem({
    type: 'command',
    command: CommandIDs.openNewShapefileDialog,
  });

  subMenu.addItem({
    type: 'command',
    command: CommandIDs.openNewGeoParquetDialog,
  });

  subMenu.addItem({
    type: 'command',
    command: CommandIDs.openNewFeatureStoreDialog,
  });

  subMenu.addItem({
    type: 'command',
    command: CommandIDs.newGeoPackageVectorEntry,
  });

  return subMenu;
};

export const rasterSubMenu = (commands: CommandRegistry) => {
  const subMenu = new Menu({ commands });

  subMenu.title.label = 'Add Raster Layer';
  subMenu.title.icon = rasterIcon;
  subMenu.id = 'jp-gis-toolbar-raster-menu';

  subMenu.addItem({
    type: 'command',
    command: CommandIDs.openNewRasterDialog,
  });

  subMenu.addItem({
    type: 'command',
    command: CommandIDs.openNewWmsDialog,
  });

  subMenu.addItem({
    type: 'command',
    command: CommandIDs.openNewHillshadeDialog,
  });

  subMenu.addItem({
    type: 'command',
    command: CommandIDs.openNewTerrainDialog,
  });

  subMenu.addItem({
    type: 'command',
    command: CommandIDs.openNewImageDialog,
  });

  subMenu.addItem({
    type: 'command',
    command: CommandIDs.openNewGeoTiffDialog,
  });

  subMenu.addItem({
    type: 'command',
    command: CommandIDs.openNewGeoZarrDialog,
  });

  subMenu.addItem({
    type: 'command',
    command: CommandIDs.newGeoPackageRasterEntry,
  });

  subMenu.addItem({
    type: 'command',
    command: CommandIDs.openNewOpenEODialog,
  });

  return subMenu;
};

export const addLayerItems = (menu: Menu, commands: CommandRegistry): void => {
  const otherSubMenu = new Menu({ commands });
  otherSubMenu.title.label = 'Other Formats';
  otherSubMenu.addItem({ type: 'submenu', submenu: rasterSubMenu(commands) });
  otherSubMenu.addItem({ type: 'submenu', submenu: vectorSubMenu(commands) });
  otherSubMenu.addItem({ command: CommandIDs.toggleStacBrowser });

  menu.addItem({ command: CommandIDs.addLayerFromUrl });
  menu.addItem({ command: CommandIDs.addLayerFromUpload });
  menu.addItem({ command: CommandIDs.addLayerFromJupyterFiles });
  menu.addItem({ type: 'submenu', submenu: otherSubMenu });
};

export const drawFeaturesMenu = (commands: CommandRegistry) => {
  const menu = new MenuSvg({ commands });

  menu.addItem({
    type: 'command',
    command: CommandIDs.drawFeaturesOnSelectedLayer,
  });

  menu.addItem({
    type: 'command',
    command: CommandIDs.drawFeaturesOnNewLayer,
  });

  return menu;
};
