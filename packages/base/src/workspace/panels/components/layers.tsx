import {
  faEllipsisVertical,
  faGripVertical,
  faPalette,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  IJGISLayerGroup,
  IJGISLayerItem,
  IJGISLayerTree,
  IJupyterGISModel,
  ISelection,
  JupyterGISModel,
  ProcessingMerge,
  SelectionType,
} from '@jupytergis/schema';
import { DOMUtils } from '@jupyterlab/apputils';
import { IStateDB } from '@jupyterlab/statedb';
import { ITranslator, nullTranslator } from '@jupyterlab/translation';
import {
  Button,
  CommandToolbarButtonComponent,
  ContextMenuSvg,
  LabIcon,
  caretDownIcon,
} from '@jupyterlab/ui-components';
import { CommandRegistry } from '@lumino/commands';
import { ReadonlyPartialJSONObject } from '@lumino/coreutils';
import { ContextMenu, Menu } from '@lumino/widgets';
import React, {
  MouseEvent as ReactMouseEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { CommandIDs, icons } from '@/src/constants';
import { useGetSymbology } from '@/src/features/layers/symbology/hooks/useGetSymbology';
import { useLayerGeometryType } from '@/src/mainview/layerGeometryRegistry';
import { useLayerError } from '@/src/mainview/layersErrorRegistry';
import { Button as OutlineButton } from '@/src/shared/components/Button';
import {
  Collapsible,
  CollapsibleContent,
} from '@/src/shared/components/Collapsible';
import { ErrorTip } from '@/src/shared/components/ErrorTip';
import { InfoTip } from '@/src/shared/components/InfoTip';
import { Slider } from '@/src/shared/components/Slider';
import {
  columns2Icon,
  nonVisibilityIcon,
  targetWithCenterIcon,
  visibilityIcon,
} from '@/src/shared/icons';
import { SYMBOLOGY_VALID_LAYER_TYPES } from '@/src/types';
import { ILeftPanelClickHandlerParams } from '@/src/workspace/panels/leftpanel';

import { rasterSubMenu, vectorSubMenu } from '../../menus';
import { LayerDropTarget, startLayerDrag } from '../layerTreeDrag';
import { LayerSymbol } from './layerSymbol';
import { getSymbologyColors, LegendItem } from './legendItem';

const LAYER_GROUP_CLASS = 'jp-gis-layerGroup';
const LAYER_GROUP_HEADER_CLASS = 'jp-gis-layerGroupHeader';
const LAYER_GROUP_COLLAPSER_CLASS = 'jp-gis-layerGroupCollapser';
const LAYER_GROUP_CHILDREN_CLASS = 'jp-gis-layerGroupChildren';
const LAYER_GROUP_COUNT_CLASS = 'jp-gis-layerGroupCount';
const LAYER_ITEM_CLASS = 'jp-gis-layerItem';
const LAYER_CLASS = 'jp-gis-layer';
const LAYER_TITLE_CLASS = 'jp-gis-layerTitle';
const LAYER_ICON_CLASS = 'jp-gis-layerIcon';
const LAYER_TEXT_CLASS = 'jp-gis-layerText';
const LAYER_SLIDE_NUMBER_CLASS = 'jp-gis-layerSlideNumber';
const LAYER_OPACITY_SLIDER_CLASS = 'jp-gis-layerOpacitySlider';
const LAYER_DETAILS_CLASS = 'jp-gis-layerDetails';
const LAYER_ACTIONS_CLASS = 'jp-gis-layerActions';
const LAYER_DRAG_HANDLE_CLASS = 'jp-gis-layerDragHandle';

interface IBodyProps {
  model: IJupyterGISModel;
  commands: CommandRegistry;
  state: IStateDB;
  layerTree: IJGISLayerTree;
}

function createContextMenu(
  commands: CommandRegistry,
  model: IJupyterGISModel,
  translator?: ITranslator,
) {
  translator = translator ?? nullTranslator;

  const GIS_LAYER_ITEM = '.jp-gis-layerItem:not(.jp-gis-layerGroup)';

  const gisContextMenu = new ContextMenuSvg({ commands });

  // LAYERS and LAYER GROUPS context menu
  gisContextMenu.addItem({
    command: CommandIDs.showLayerPropertiesDialog,
    selector: GIS_LAYER_ITEM,
    rank: 0,
  });

  gisContextMenu.addItem({
    command: CommandIDs.symbology,
    selector: GIS_LAYER_ITEM,
    rank: 1,
  });

  gisContextMenu.addItem({
    command: CommandIDs.toggleDeclutter,
    selector: GIS_LAYER_ITEM,
    rank: 1.2,
  });

  // Separator
  gisContextMenu.addItem({
    type: 'separator',
    selector: GIS_LAYER_ITEM,
    rank: 1.5,
  });

  gisContextMenu.addItem({
    command: CommandIDs.removeSelected,
    selector: GIS_LAYER_ITEM,
    rank: 3,
  });
  gisContextMenu.addItem({
    command: CommandIDs.removeSelected,
    selector: '.jp-gis-layerGroupHeader',
    rank: 3,
  });

  gisContextMenu.addItem({
    command: CommandIDs.renameSelected,
    selector: GIS_LAYER_ITEM,
    rank: 4,
  });
  gisContextMenu.addItem({
    command: CommandIDs.renameSelected,
    selector: '.jp-gis-layerGroupHeader',
    rank: 4,
  });

  gisContextMenu.addItem({
    command: CommandIDs.duplicateSelected,
    selector: GIS_LAYER_ITEM,
    rank: 5,
  });

  const compareSubmenu = new Menu({ commands });
  compareSubmenu.title.label = translator.load('jupyterlab').__('Compare With');
  compareSubmenu.id = 'jp-gis-contextmenu-compare';

  gisContextMenu.addItem({
    type: 'submenu',
    selector: GIS_LAYER_ITEM,
    rank: 5.1,
    submenu: compareSubmenu,
  });

  gisContextMenu.addItem({
    command: CommandIDs.stopComparing,
    selector: GIS_LAYER_ITEM,
    rank: 5.2,
  });

  gisContextMenu.opened.connect(() => buildCompareMenu(gisContextMenu, model));

  gisContextMenu.addItem({
    command: CommandIDs.zoomToLayer,
    selector: GIS_LAYER_ITEM,
    rank: 6,
  });

  gisContextMenu.addItem({
    command: CommandIDs.showLayerMetadata,
    selector: GIS_LAYER_ITEM,
    rank: 6.5,
  });

  for (const selector of [GIS_LAYER_ITEM, '.jp-gis-layerGroupHeader']) {
    gisContextMenu.addItem({
      command: CommandIDs.moveSelectedUp,
      selector,
      rank: 6.8,
    });
    gisContextMenu.addItem({
      command: CommandIDs.moveSelectedDown,
      selector,
      rank: 6.9,
    });
  }

  const moveSelectedSubmenu = new Menu({ commands });
  moveSelectedSubmenu.title.label = translator
    .load('jupyterlab')
    .__('Move Selection to Group');
  moveSelectedSubmenu.id = 'jp-gis-contextmenu-movelayer';

  gisContextMenu.addItem({
    type: 'submenu',
    selector: GIS_LAYER_ITEM,
    rank: 7,
    submenu: moveSelectedSubmenu,
  });

  gisContextMenu.opened.connect(() => buildGroupsMenu(gisContextMenu, model));

  gisContextMenu.addItem({
    command: CommandIDs.drawFeaturesOnSelectedLayer,
    selector: GIS_LAYER_ITEM,
    rank: 8,
  });

  // Separator
  gisContextMenu.addItem({
    type: 'separator',
    selector: GIS_LAYER_ITEM,
    rank: 8.5,
  });

  gisContextMenu.addItem({
    command: CommandIDs.exportGeoJSON,
    selector: GIS_LAYER_ITEM,
    rank: 9,
  });

  // Create the Processing submenu
  const processingSubmenu = new Menu({ commands });
  processingSubmenu.title.label = translator
    .load('jupyterlab')
    .__('Processing');
  processingSubmenu.id = 'jp-gis-contextmenu-processing';

  // Clip sub-submenu — groups all clipping operations
  const clipSubmenu = new Menu({ commands });
  clipSubmenu.title.label = translator.load('jupyterlab').__('Clip By');
  clipSubmenu.id = 'jp-gis-contextmenu-clip';

  for (const processingElement of ProcessingMerge) {
    if (processingElement.type === 'clip') {
      clipSubmenu.addItem({
        command: `jupytergis:${processingElement.name}`,
      });
    } else {
      processingSubmenu.addItem({
        command: `jupytergis:${processingElement.name}`,
      });
    }
  }

  processingSubmenu.addItem({ type: 'separator' });
  processingSubmenu.addItem({ type: 'submenu', submenu: clipSubmenu });

  gisContextMenu.addItem({
    type: 'submenu',
    selector: GIS_LAYER_ITEM,
    rank: 10,
    submenu: processingSubmenu,
  });

  const newLayerSubMenu = new Menu({ commands });
  newLayerSubMenu.title.label = translator.load('jupyterlab').__('Add Layer');
  newLayerSubMenu.id = 'jp-gis-contextmenu-addLayer';

  newLayerSubMenu.addItem({
    type: 'submenu',
    submenu: rasterSubMenu(commands),
  });
  newLayerSubMenu.addItem({
    type: 'submenu',
    submenu: vectorSubMenu(commands),
  });
  newLayerSubMenu.addItem({
    type: 'command',
    command: CommandIDs.toggleStacBrowser,
  });

  // Separator
  gisContextMenu.addItem({
    type: 'separator',
    selector: GIS_LAYER_ITEM,
    rank: 10.5,
  });

  gisContextMenu.addItem({
    type: 'submenu',
    selector: GIS_LAYER_ITEM,
    rank: 11,
    submenu: newLayerSubMenu,
  });

  return gisContextMenu;
}

/**
 * Populate the "Compare With" submenu with every other layer in the document.
 */
function buildCompareMenu(contextMenu: ContextMenu, model: IJupyterGISModel) {
  const submenu =
    contextMenu.menu.items.find(
      (item) =>
        item.type === 'submenu' &&
        item.submenu?.id === 'jp-gis-contextmenu-compare',
    )?.submenu ?? null;

  if (!submenu) {
    return;
  }

  submenu.clearItems();

  const selected = model.localState?.selected?.value ?? {};
  const selectedIds = Object.keys(selected);
  const layerId =
    selectedIds.length === 1 && selected[selectedIds[0]].type === 'layer'
      ? selectedIds[0]
      : undefined;

  if (!layerId) {
    return;
  }

  for (const otherLayerId of JupyterGISModel.getOrderedLayerIds(model)) {
    const layer = model.getLayer(otherLayerId);

    if (!layer || otherLayerId === layerId) {
      continue;
    }

    submenu.addItem({
      command: CommandIDs.compareLayers,
      args: {
        layerIdLeft: layerId,
        layerIdRight: otherLayerId,
        label: layer.name,
      },
    });
  }
}

/**
 * Populate submenu with current group names
 */
function buildGroupsMenu(contextMenu: ContextMenu, model: IJupyterGISModel) {
  const submenu =
    contextMenu.menu.items.find(
      (item) =>
        item.type === 'submenu' &&
        item.submenu?.id === 'jp-gis-contextmenu-movelayer',
    )?.submenu ?? null;

  // Bail early if the submenu isn't found
  if (!submenu) {
    return;
  }

  submenu.clearItems();

  // need a list of group name
  const layerTree = model.getLayerTree();
  const groupNames = getLayerGroupNames(layerTree);

  function getLayerGroupNames(layerTree: IJGISLayerItem[]): string[] {
    const result: string[] = [];

    for (const item of layerTree) {
      // Skip if the item is a layer id
      if (typeof item === 'string') {
        continue;
      }

      // Process group items
      if (item.layers) {
        result.push(item.name);

        // Recursively process the layers of the current item
        const nestedResults = getLayerGroupNames(item.layers);
        // Append the results of the recursive call to the main result array
        result.push(...nestedResults);
      }
    }

    return result;
  }

  submenu.addItem({
    command: CommandIDs.moveSelectedToGroup,
    args: { label: '' },
  });

  groupNames.forEach((name) => {
    submenu.addItem({
      command: CommandIDs.moveSelectedToGroup,
      args: { label: name },
    });
  });

  submenu.addItem({
    command: CommandIDs.moveSelectedToNewGroup,
  });
}

export const LayersBodyComponent: React.FC<IBodyProps> = (props) => {
  const model = props.model;
  const commands = props.commands;

  const layerContextMenu = createContextMenu(commands, model);

  const [layerTree, setLayerTree] = useState<IJGISLayerTree>(
    props.layerTree || [],
  );
  const [openLayerId, setOpenLayerId] = useState<string>();
  const treeRef = useRef<HTMLDivElement>(null);

  const notifyCommands = () => {
    // Notify commands that need updating
    commands.notifyCommandChanged(CommandIDs.identify);
    commands.notifyCommandChanged(CommandIDs.temporalController);
  };

  const _onContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    layerContextMenu.open(e.nativeEvent);
  };

  const onLayerDrop = (itemId: string, target: LayerDropTarget) => {
    if ('group' in target) {
      model.moveItemsToGroup([itemId], target.group);
    } else {
      model.moveItemRelatedTo(itemId, target.relativeTo, target.above);
    }
  };

  const onSelect = ({ type, item, event }: ILeftPanelClickHandlerParams) => {
    if (!props.model) {
      return;
    }

    const selectedValue = props.model.selected;

    // Don't want to reset selected if right clicking a selected item
    if (
      selectedValue &&
      !event.ctrlKey &&
      event.button === 2 &&
      item in selectedValue
    ) {
      return;
    }

    // Calculate the new selection value
    let newSelection: { [key: string]: ISelection };

    // Early return if no selection exists - single selection
    if (!selectedValue) {
      newSelection = {
        [item]: {
          type,
        },
      };
    } else if (!event.ctrlKey) {
      // Reset selection for normal left click - single selection
      newSelection = {
        [item]: {
          type,
        },
      };
    } else {
      // Check if new selection is the same type as previous selections
      const isSelectedSameType = Object.values(selectedValue).some(
        (selection) => selection.type === type,
      );

      if (!isSelectedSameType) {
        // Selecting a new type, so reset selected - single selection
        newSelection = {
          [item]: {
            type,
          },
        };
      } else {
        // If types are the same modify the selection (either add or remove to multi-selection)
        if (item in selectedValue) {
          const { [item]: _, ...rest } = selectedValue;
          newSelection = rest;
        } else {
          newSelection = {
            ...selectedValue,
            [item]: { type },
          };
        }
      }
    }

    // Set the selection
    props.model.selected = newSelection;
    notifyCommands();
  };

  /**
   * Propagate the layer selection.
   */
  const onItemClick = ({ type, item, event }: ILeftPanelClickHandlerParams) => {
    onSelect({ type, item, event });
  };

  const onToggle = (layerId: string) => {
    setOpenLayerId((open) => (open === layerId ? undefined : layerId));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (
      (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') ||
      e.ctrlKey ||
      e.metaKey ||
      e.shiftKey ||
      e.altKey ||
      e.target instanceof HTMLInputElement
    ) {
      return;
    }
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });

    const items = Array.from(
      e.currentTarget.querySelectorAll<HTMLElement>(`.${LAYER_ITEM_CLASS}`),
    );
    const index = items.findIndex((item) =>
      isSelected(item.dataset.id ?? '', model),
    );
    const next = items[e.key === 'ArrowUp' ? index - 1 : index + 1];
    if (!next?.dataset.id) {
      return;
    }

    const type = next.classList.contains(LAYER_GROUP_CLASS) ? 'group' : 'layer';
    model.selected = { [next.dataset.id]: { type } };
    notifyCommands();
    next.firstElementChild?.scrollIntoView({ block: 'nearest' });
  };

  // Update layerTree when prop changes
  useEffect(() => {
    if (props.layerTree) {
      setLayerTree(props.layerTree);
    }
  }, [props.layerTree]);

  // Keep the selected row in view when the keyboard moves it
  useEffect(() => {
    if (treeRef.current === document.activeElement) {
      treeRef.current
        ?.querySelector('.jp-mod-selected')
        ?.scrollIntoView({ block: 'nearest' });
    }
  }, [layerTree]);

  return (
    <div
      ref={treeRef}
      id="jp-gis-layer-tree"
      className="data-jgis-keybinding"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onPointerDown={(e) =>
        startLayerDrag(e.nativeEvent, e.currentTarget, onLayerDrop)
      }
      onContextMenu={_onContextMenu}
    >
      {layerTree.map((layer) =>
        typeof layer === 'string' ? (
          <LayerComponent
            key={layer}
            gisModel={model}
            commands={commands}
            layerId={layer}
            openLayerId={openLayerId}
            onToggle={onToggle}
            onClick={onItemClick}
          />
        ) : (
          <LayerGroupComponent
            key={layer.name}
            gisModel={model}
            commands={commands}
            group={layer}
            openLayerId={openLayerId}
            onToggle={onToggle}
            onClick={onItemClick}
            state={props.state}
          />
        ),
      )}
    </div>
  );
};

const DragHandle: React.FC = () => (
  <span
    className={LAYER_DRAG_HANDLE_CLASS}
    title="Drag to reorder"
    onClick={(e) => e.stopPropagation()}
  >
    <FontAwesomeIcon icon={faGripVertical} />
  </span>
);

function getGroupLayerIds(group: IJGISLayerGroup): string[] {
  return group.layers.flatMap((item) =>
    typeof item === 'string' ? [item] : getGroupLayerIds(item),
  );
}

/**
 * Properties of the layer group component.
 */
interface ILayerGroupProps {
  gisModel: IJupyterGISModel | undefined;
  commands: CommandRegistry;
  group: IJGISLayerGroup | undefined;
  state: IStateDB;
  openLayerId: string | undefined;
  onToggle: (layerId: string) => void;
  onClick: ({ type, item }: ILeftPanelClickHandlerParams) => void;
}

/**
 * The component to handle group of layers.
 */
const LayerGroupComponent: React.FC<ILayerGroupProps> = (props) => {
  const { group, gisModel, commands, openLayerId, onToggle, onClick, state } =
    props;

  if (group === undefined) {
    return <></>;
  }

  const [id, setId] = useState('');
  const [open, setOpen] = useState<boolean>(false);
  const name = group?.name ?? 'Undefined group';
  const layers = group?.layers ?? [];
  const [selected, setSelected] = useState<boolean>(
    // TODO Support multi-selection as `model?.jGISModel?.localState?.selected.value` does
    isSelected(group.name, gisModel),
  );
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState('');

  useEffect(() => {
    setId(DOMUtils.createDomID());
    const getExpandedState = async () => {
      const groupState = await state.fetch(`jupytergis:${group.name}`);

      setOpen(
        ((groupState as ReadonlyPartialJSONObject)?.expanded as boolean) ??
          false,
      );
    };

    void getExpandedState();
  }, []);

  /**
   * Listen to the changes on the current layer.
   */
  useEffect(() => {
    const handleSelectedChanged = () => {
      // TODO Support follow mode and remoteUser state
      setSelected(isSelected(group.name, gisModel));
    };
    gisModel?.selectedChanged.connect(handleSelectedChanged);
    handleSelectedChanged();

    return () => {
      gisModel?.selectedChanged.disconnect(handleSelectedChanged);
    };
  }, [gisModel, group.name]);

  /**
   * Listen to editing state changes.
   */
  useEffect(() => {
    const onEditingChanged = (
      sender: IJupyterGISModel,
      editing: { type: SelectionType; itemId: string } | null,
    ) => {
      if (editing?.type === 'group' && editing.itemId === name) {
        setIsEditing(true);
        setEditValue(name);
      } else {
        setIsEditing(false);
      }
    };

    // Check initial editing state
    const editing = gisModel?.editing;
    if (editing?.type === 'group' && editing.itemId === name) {
      setIsEditing(true);
      setEditValue(name);
    }

    gisModel?.editingChanged.connect(onEditingChanged);

    return () => {
      gisModel?.editingChanged.disconnect(onEditingChanged);
    };
  }, [gisModel, name]);

  const handleRightClick = (event: ReactMouseEvent<HTMLElement>) => {
    onClick({ type: 'group', item: name, event });
  };

  const handleGroupMoreClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    onClick({
      type: 'group',
      item: name,
      event: e as unknown as ReactMouseEvent<HTMLElement>,
    });
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.dispatchEvent(
      new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        clientX: rect.left,
        clientY: rect.bottom,
      }),
    );
  };

  const layerIds = getGroupLayerIds(group);
  const visible = layerIds.some(
    (layerId) => gisModel?.getLayer(layerId)?.visible,
  );

  const toggleVisibility = (e: React.MouseEvent) => {
    e.stopPropagation();
    gisModel?.sharedModel.transact(() => {
      for (const layerId of layerIds) {
        const layer = gisModel.getLayer(layerId);
        if (layer) {
          gisModel.sharedModel.updateLayer(layerId, {
            ...layer,
            visible: !visible,
          });
        }
      }
    });
  };

  const handleExpand = async () => {
    void state.save(`jupytergis:${group.name}`, { expanded: !open });
    setOpen(!open);
  };

  const handleRenameSave = () => {
    const newName = editValue.trim();
    if (newName && newName !== name && gisModel) {
      gisModel.renameLayerGroup(name, newName);
    }
    gisModel?.clearEditingItem();
  };

  const handleRenameCancel = () => {
    setEditValue(name);
    gisModel?.clearEditingItem();
  };

  const handleRenameKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleRenameSave();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      handleRenameCancel();
    }
  };

  return (
    <Collapsible
      open={open}
      className={`${LAYER_ITEM_CLASS} ${LAYER_GROUP_CLASS}${visible ? '' : ' jp-gis-mod-hidden'}`}
      data-id={name}
    >
      <div
        onClick={handleExpand}
        onContextMenu={handleRightClick}
        className={`${LAYER_GROUP_HEADER_CLASS}${selected ? ' jp-mod-selected' : ''}`}
      >
        <DragHandle />
        {LabIcon.resolveReact({
          icon: caretDownIcon,
          className: `${LAYER_GROUP_COLLAPSER_CLASS}${open ? ' jp-mod-expanded' : ''}`,
          tag: 'span',
        })}
        {isEditing ? (
          <input
            type="text"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onKeyDown={handleRenameKeyDown}
            onBlur={handleRenameSave}
            className={LAYER_TEXT_CLASS}
            data-lm-suppress-shortcuts="true"
            style={{
              flex: 1,
              border: '1px solid var(--jp-border-color1)',
              borderRadius: '2px',
              padding: '2px 4px',
              fontSize: 'inherit',
              fontFamily: 'inherit',
            }}
            autoFocus
          />
        ) : (
          <span
            id={id}
            className={LAYER_TEXT_CLASS}
          >
            {name}
          </span>
        )}
        <span className={LAYER_GROUP_COUNT_CLASS}>{layers.length}</span>
        <Button
          className="jp-gis-layer-more-btn"
          minimal
          onClick={handleGroupMoreClick}
          title="More options"
        >
          <FontAwesomeIcon icon={faEllipsisVertical} />
        </Button>
        <Button
          title={visible ? 'Hide group' : 'Show group'}
          onClick={toggleVisibility}
          minimal
        >
          {LabIcon.resolveReact({
            icon: visible ? visibilityIcon : nonVisibilityIcon,
            className: LAYER_ICON_CLASS,
            tag: 'span',
          })}
        </Button>
      </div>
      <CollapsibleContent className={LAYER_GROUP_CHILDREN_CLASS}>
        {layers
          .slice()
          .reverse()
          .map((layer) =>
            typeof layer === 'string' ? (
              <LayerComponent
                key={layer}
                gisModel={gisModel}
                commands={commands}
                layerId={layer}
                openLayerId={openLayerId}
                onToggle={onToggle}
                onClick={onClick}
              />
            ) : (
              <LayerGroupComponent
                key={layer.name}
                gisModel={gisModel}
                commands={commands}
                group={layer}
                openLayerId={openLayerId}
                onToggle={onToggle}
                onClick={onClick}
                state={props.state}
              />
            ),
          )}
      </CollapsibleContent>
    </Collapsible>
  );
};

/**
 * Properties of the layer component.
 */
interface ILayerProps {
  // ! todo this should never be undefined, like it's not possible in the parent, it will never be undef here
  gisModel: IJupyterGISModel | undefined;
  commands: CommandRegistry;
  layerId: string;
  openLayerId: string | undefined;
  onToggle: (layerId: string) => void;
  onClick: ({ type, item }: ILeftPanelClickHandlerParams) => void;
}

type ComparedSide = 'left' | 'right' | null;

function getComparedSide(
  layerId: string,
  model: IJupyterGISModel | undefined,
): ComparedSide {
  const layers = model?.getComparison()?.layers;

  if (!layers) {
    return null;
  }

  if (layers[0] === layerId) {
    return 'left';
  } else if (layers[1] === layerId) {
    return 'right';
  } else {
    return null;
  }
}

function isSelected(layerId: string, model: IJupyterGISModel | undefined) {
  return (
    (model?.localState?.selected?.value &&
      Object.keys(model?.localState?.selected?.value).includes(layerId)) ||
    false
  );
}

/**
 * The component to display a single layer.
 */
const LayerComponent: React.FC<ILayerProps> = (props) => {
  const { layerId, gisModel, commands, openLayerId, onToggle, onClick } = props;
  const layer = gisModel?.getLayer(layerId);
  if (layer === undefined) {
    return <></>;
  }

  const [id, setId] = useState('');
  const [selected, setSelected] = useState<boolean>(
    // TODO Support multi-selection as `model?.jGISModel?.localState?.selected.value` does
    isSelected(layerId, gisModel),
  );
  const [comparedSide, setComparedSide] = useState<ComparedSide>(
    getComparedSide(layerId, gisModel),
  );
  // Set when the active map could not render this layer (unsupported type,
  // failed source, unsupported projection, ...). The layer stays in the
  // document and in the panel; it just can't be shown on this map.
  const layerError = useLayerError(gisModel, layerId);
  const loadError =
    layerError?.level === 'error' ? layerError.message : undefined;
  const showVisible = layer.visible && !loadError;
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState('');
  const [opacity, setOpacity] = useState<number>(
    layer.parameters?.opacity ?? 1,
  );

  const { symbology } = useGetSymbology({
    layerId,
    model: gisModel as IJupyterGISModel,
  });

  const symbologyState = symbology?.symbologyState;
  const symbologyColors = useMemo(
    () => getSymbologyColors(symbologyState),
    [symbologyState],
  );
  const geometryType = useLayerGeometryType(gisModel, layerId);

  const isStorySegmentLayer = layer.type === 'StorySegmentLayer';

  // Every layer type applies opacity on the map except story segments, which
  // have no associated OpenLayers layer.
  const supportsOpacity = !isStorySegmentLayer;

  const declutterArgs = gisModel && { filePath: gisModel.filePath, layerId };

  const sourceId = layer.parameters?.source as string | undefined;
  const source = sourceId ? gisModel?.getSource(sourceId) : undefined;
  const sourceType = source?.type;
  // Feature store layers are VectorLayers; use the source icon so they don't
  // look like ordinary vector layers in the tree.
  const iconKey = sourceType === 'FeatureStoreSource' ? sourceType : layer.type;

  const name = layer.name;

  useEffect(() => {
    setId(DOMUtils.createDomID());
  }, []);

  /**
   * Listen to the changes on the current layer.
   */
  useEffect(() => {
    const handleSelectedChanged = () => {
      // TODO Support follow mode and remoteUser state
      setSelected(isSelected(layerId, gisModel));
    };
    gisModel?.selectedChanged.connect(handleSelectedChanged);
    handleSelectedChanged();

    return () => {
      gisModel?.selectedChanged.disconnect(handleSelectedChanged);
    };
  }, [gisModel, layerId]);

  /**
   * Listen to the layers being compared in the map view.
   */
  useEffect(() => {
    const handleComparisonChanged = () => {
      setComparedSide(getComparedSide(layerId, gisModel));
    };
    gisModel?.sharedOptionsChanged.connect(handleComparisonChanged);
    handleComparisonChanged();

    return () => {
      gisModel?.sharedOptionsChanged.disconnect(handleComparisonChanged);
    };
  }, [gisModel, layerId]);

  /**
   * Listen to editing state changes.
   */
  useEffect(() => {
    const onEditingChanged = (
      sender: IJupyterGISModel,
      editing: { type: SelectionType; itemId: string } | null,
    ) => {
      if (editing?.type === 'layer' && editing.itemId === layerId) {
        setIsEditing(true);
        setEditValue(name);
      } else {
        setIsEditing(false);
      }
    };

    // Check initial editing state
    const editing = gisModel?.editing;
    if (editing?.type === 'layer' && editing.itemId === layerId) {
      setIsEditing(true);
      setEditValue(name);
    }

    gisModel?.editingChanged.connect(onEditingChanged);

    return () => {
      gisModel?.editingChanged.disconnect(onEditingChanged);
    };
  }, [gisModel, layerId, name]);

  /**
   * Toggle layer visibility.
   */
  const toggleVisibility = (e: React.MouseEvent) => {
    e.stopPropagation();
    layer.visible = !layer.visible;
    gisModel?.sharedModel?.updateLayer(layerId, layer);
  };

  /**
   * Keep the local opacity in sync when the layer parameters change elsewhere
   * (e.g. a collaborator, or a round-trip through the model).
   */
  useEffect(() => {
    setOpacity(layer.parameters?.opacity ?? 1);
  }, [layer.parameters?.opacity]);

  /**
   * Update the layer opacity from the inline slider.
   *
   * @param value - the new opacity, in the 0–1 range.
   */
  const handleOpacityChange = (value: number) => {
    setOpacity(value);
    gisModel?.sharedModel.updateObjectParameters(layerId, { opacity: value });
  };

  const setSelection = (event: ReactMouseEvent<HTMLElement>) => {
    onClick({
      type: 'layer',
      item: layerId,
      event,
    });
  };

  const handleClick = (event: ReactMouseEvent<HTMLElement>) => {
    setSelection(event);
    if (!event.ctrlKey) {
      onToggle(layerId);
    }
  };

  const handleLayerMoreClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    onClick({
      type: 'layer',
      item: layerId,
      event: e as unknown as ReactMouseEvent<HTMLElement>,
    });
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.dispatchEvent(
      new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        clientX: rect.left,
        clientY: rect.bottom,
      }),
    );
  };

  const handleRenameSave = () => {
    const newName = editValue.trim();
    if (newName && newName !== name && gisModel) {
      const updatedLayer = { ...layer, name: newName };
      gisModel.sharedModel.updateLayer(layerId, updatedLayer);
    }
    gisModel?.clearEditingItem();
  };

  const handleRenameCancel = () => {
    setEditValue(name);
    gisModel?.clearEditingItem();
  };

  const handleRenameKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleRenameSave();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      handleRenameCancel();
    }
  };

  /**
   * Set layer to current map view.
   */
  const moveToExtent = () => {
    gisModel?.centerOnPosition(layerId);
  };

  const getSlideNumber = () => {
    if (!gisModel) {
      return;
    }

    const { story } = gisModel.getSelectedStory();

    if (!story?.storySegments) {
      return;
    }

    const slideNum = story.storySegments.indexOf(layerId) + 1;

    return slideNum;
  };

  return (
    <Collapsible
      open={openLayerId === layerId}
      className={`${LAYER_ITEM_CLASS} ${LAYER_CLASS}${selected ? ' jp-mod-selected' : ''}${showVisible ? '' : ' jp-gis-mod-hidden'}`}
      data-id={layerId}
    >
      <div
        className={LAYER_TITLE_CLASS}
        onClick={handleClick}
        onContextMenu={setSelection}
        style={loadError ? { opacity: 0.5 } : undefined}
        title={loadError ? `Not shown on this map. ${loadError}` : undefined}
      >
        <DragHandle />

        {icons.has(iconKey) && symbologyColors.fill.length < 2 ? (
          LabIcon.resolveReact({
            ...icons.get(iconKey),
            className: LAYER_ICON_CLASS,
          })
        ) : (
          <LayerSymbol
            className={LAYER_ICON_CLASS}
            geometryType={geometryType}
            colors={symbologyColors}
          />
        )}

        {comparedSide &&
          LabIcon.resolveReact({
            icon: columns2Icon,
            className: LAYER_ICON_CLASS,
            tag: 'span',
            title:
              comparedSide === 'left'
                ? 'Comparing, shown left of the swipe divider'
                : 'Comparing, shown right of the swipe divider',
          })}

        {isEditing ? (
          <input
            type="text"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onKeyDown={handleRenameKeyDown}
            onBlur={handleRenameSave}
            className={LAYER_TEXT_CLASS}
            data-lm-suppress-shortcuts="true"
            style={{
              flex: 1,
              border: '1px solid var(--jp-border-color1)',
              borderRadius: '2px',
              padding: '2px 4px',
              fontSize: 'inherit',
              fontFamily: 'inherit',
            }}
            autoFocus
          />
        ) : (
          <span
            id={id}
            className={LAYER_TEXT_CLASS}
          >
            {name}
          </span>
        )}

        {source?.parameters?.ephemeral && (
          <InfoTip text="This layer is served by the Python kernel. It stops loading when the kernel restarts." />
        )}

        {layerError?.level === 'warning' && (
          <ErrorTip
            text={layerError.message}
            triggerLabel="Layer data failed to load"
          />
        )}

        {/* Visibility toggle for normal layers, Slide number for story segments */}
        {isStorySegmentLayer ? (
          <span
            className={LAYER_SLIDE_NUMBER_CLASS}
            title="Slide number"
          >
            {getSlideNumber()}
          </span>
        ) : (
          <Button
            title={
              loadError
                ? 'This layer cannot be shown on this map'
                : layer.visible
                  ? 'Hide layer'
                  : 'Show layer'
            }
            onClick={toggleVisibility}
            disabled={!!loadError}
            minimal
          >
            {LabIcon.resolveReact({
              icon: showVisible ? visibilityIcon : nonVisibilityIcon,
              className: LAYER_ICON_CLASS,
              tag: 'span',
            })}
          </Button>
        )}
      </div>

      <CollapsibleContent className={LAYER_DETAILS_CLASS}>
        <LegendItem symbologyState={symbologyState} />

        {supportsOpacity && (
          <div className={LAYER_OPACITY_SLIDER_CLASS}>
            Opacity
            <Slider
              min={0}
              max={100}
              step={1}
              value={[Math.round(opacity * 100)]}
              aria-label="Layer opacity"
              thumbAlignment="center"
              onValueChange={(value) => {
                const next = Array.isArray(value) ? value[0] : value;
                handleOpacityChange(next / 100);
              }}
              disabled={!!loadError}
            />
            <output>{Math.round(opacity * 100)}%</output>
          </div>
        )}

        <div className={LAYER_ACTIONS_CLASS}>
          <OutlineButton
            variant="outline"
            size="xs"
            title="Move map to the extent of the layer"
            onClick={moveToExtent}
            disabled={!!loadError}
          >
            {LabIcon.resolveReact({
              icon: targetWithCenterIcon,
              className: LAYER_ICON_CLASS,
              tag: 'span',
            })}
            Zoom
          </OutlineButton>
          {SYMBOLOGY_VALID_LAYER_TYPES.includes(layer.type) && (
            <OutlineButton
              variant="outline"
              size="xs"
              title="Edit symbology"
              onClick={(event) => {
                setSelection(event);
                void commands.execute(CommandIDs.symbology);
              }}
            >
              <FontAwesomeIcon icon={faPalette} />
              Style
            </OutlineButton>
          )}
          {declutterArgs &&
            commands.isVisible(CommandIDs.toggleDeclutter, declutterArgs) && (
              <CommandToolbarButtonComponent
                commands={commands}
                id={CommandIDs.toggleDeclutter}
                args={declutterArgs}
                label=""
              />
            )}
          <Button
            className="jp-gis-layer-more-btn"
            minimal
            onClick={handleLayerMoreClick}
            title="More options"
          >
            <FontAwesomeIcon icon={faEllipsisVertical} />
          </Button>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
};
