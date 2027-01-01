import {
  IJGISLayerItem,
  IJGISLayerTree,
  IJupyterGISModel,
} from '@jupytergis/schema';

/**
 * The layer tree without the story segments, and without the groups that only
 * hold story segments.
 */
export function getDisplayedLayerTree(
  model: IJupyterGISModel,
  layerTree: IJGISLayerTree = model.getLayerTree(),
): IJGISLayerTree {
  return layerTree.flatMap((item): IJGISLayerItem[] => {
    if (typeof item === 'string') {
      return model.getLayer(item)?.type === 'StorySegmentLayer' ? [] : [item];
    }
    const layers = getDisplayedLayerTree(model, item.layers);
    return layers.length ? [{ ...item, layers }] : [];
  });
}

/**
 * The item to move a layer or group next to, to shift it by one place in the
 * panel. The first and last items of a group move out of it.
 */
export function getMoveTarget(
  model: IJupyterGISModel,
  itemId: string,
  direction: 'up' | 'down',
): string | undefined {
  return findMoveTarget(getDisplayedLayerTree(model), itemId, direction);
}

export function moveItem(
  model: IJupyterGISModel,
  itemId: string,
  direction: 'up' | 'down',
): void {
  const target = getMoveTarget(model, itemId, direction);
  if (target) {
    model.moveItemRelatedTo(itemId, target, direction === 'up');
  }
}

function findMoveTarget(
  layerTree: IJGISLayerTree,
  itemId: string,
  direction: 'up' | 'down',
  parentId?: string,
): string | undefined {
  const ids = layerTree.map((item) =>
    typeof item === 'string' ? item : item.name,
  );
  const index = ids.indexOf(itemId);
  if (index !== -1) {
    return ids[direction === 'up' ? index + 1 : index - 1] ?? parentId;
  }

  for (const item of layerTree) {
    if (typeof item !== 'string') {
      const target = findMoveTarget(item.layers, itemId, direction, item.name);
      if (target) {
        return target;
      }
    }
  }
}
