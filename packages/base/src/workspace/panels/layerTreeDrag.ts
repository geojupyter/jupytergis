const ITEM = '.jp-gis-layerItem';
const ROW = '.jp-gis-layerTitle, .jp-gis-layerGroupHeader';
const GROUP_CHILDREN = '.jp-gis-layerGroupChildren';

const DRAG_THRESHOLD = 4;
const SCROLL_MARGIN = 40;
const ANIMATION_MS = 150;

/**
 * Extra distance to travel to leave an open group, to tell "last in the group"
 * from "just below the group".
 */
const GROUP_EXIT_DISTANCE = 20;

export type LayerDropTarget =
  | { group: string }
  | { relativeTo: string; above: boolean };

/**
 * A place where the dragged item can land, next to another item.
 */
interface ISlot {
  neighbour: HTMLElement;
  above: boolean;
  y: number;
}

/**
 * Start dragging the layer or group under the pointer. Uses pointer events, as
 * native drag and drop does not work with touch.
 */
export function startLayerDrag(
  event: PointerEvent,
  tree: HTMLElement,
  onDrop: (itemId: string, target: LayerDropTarget) => void,
): void {
  const target = event.target as HTMLElement;
  const row = target.closest(ROW);
  const item = row?.closest<HTMLElement>(ITEM);
  // Touching the row itself scrolls the panel, so only the handle drags.
  const canDrag =
    !!target.closest('.jp-gis-layerDragHandle') ||
    (event.pointerType === 'mouse' && !target.closest('button, input'));

  if (!row || !item || !canDrag || event.button !== 0) {
    return;
  }

  const grabOffset = event.clientY - row.getBoundingClientRect().top;
  const listeners = new AbortController();
  let drag: LayerDrag | undefined;

  const stop = (drop: boolean) => {
    listeners.abort();
    const dropTarget = drag?.stop();
    if (drop && dropTarget && item.dataset.id) {
      onDrop(item.dataset.id, dropTarget);
    }
  };

  const options = { signal: listeners.signal };
  document.addEventListener(
    'pointermove',
    (e) => {
      if (!drag && Math.abs(e.clientY - event.clientY) > DRAG_THRESHOLD) {
        drag = new LayerDrag(tree, item, grabOffset);
      }
      drag?.moveTo(e.clientY);
    },
    options,
  );
  document.addEventListener('pointerup', () => stop(true), options);
  document.addEventListener('pointercancel', () => stop(false), options);
  document.addEventListener(
    'keydown',
    (e) => {
      if (drag && e.key === 'Escape') {
        e.stopPropagation();
        stop(false);
      }
    },
    { ...options, capture: true },
  );
}

class LayerDrag {
  constructor(tree: HTMLElement, item: HTMLElement, grabOffset: number) {
    this._tree = tree;
    this._item = item;
    this._grabOffset = grabOffset;
    this._scroller = getScrollParent(tree);

    item.dataset.dragging = '';
    this._slots = getSlots(tree, item, tree.getBoundingClientRect().top);
    this._closedGroups = Array.from(
      tree.querySelectorAll<HTMLElement>('.jp-gis-layerGroup'),
    ).filter(
      (group) =>
        !item.contains(group) &&
        !group.querySelector(`:scope > ${GROUP_CHILDREN}`),
    );

    const next = item.nextElementSibling;
    const previous = item.previousElementSibling;
    this._start = this._slots.find(
      ({ neighbour, above }) =>
        neighbour === item ||
        (next?.matches(ITEM)
          ? neighbour === next && above
          : neighbour === previous && !above),
    );
    this._slot = this._start;

    this._placeholder = document.createElement('div');
    this._placeholder.className = 'jp-gis-layerDropPlaceholder';
    this._placeholder.style.height = `${item.offsetHeight}px`;
    item.before(this._placeholder);

    this._frame = requestAnimationFrame(this._autoScroll);
  }

  moveTo(pointerY: number): void {
    this._pointerY = pointerY;
    const y = pointerY - this._tree.getBoundingClientRect().top;
    const top = y - this._grabOffset;

    const group = this._closedGroups.find((closedGroup) => {
      const rect = closedGroup.getBoundingClientRect();
      return Math.abs(pointerY - rect.top - rect.height / 2) < rect.height / 4;
    });
    if (group !== this._group) {
      delete this._group?.dataset.dropTarget;
      this._group = group;
    }
    if (group) {
      group.dataset.dropTarget = '';
      this._item.style.top = `${group.offsetTop + group.offsetHeight - 5}px`;
      this._item.dataset.dragging = 'into';
      return;
    }

    this._item.dataset.dragging = '';
    const lowest = this._tree.offsetHeight - this._item.offsetHeight;
    this._item.style.top = `${Math.max(0, Math.min(top, lowest))}px`;
    this._moveToSlot(this._findSlot(top));
  }

  /**
   * Clean up, and return where the item was dropped if it moved.
   */
  stop(): LayerDropTarget | undefined {
    cancelAnimationFrame(this._frame);
    this._placeholder.remove();
    this._item.style.top = '';
    delete this._item.dataset.dragging;
    delete this._group?.dataset.dropTarget;

    if (this._group?.dataset.id) {
      return { group: this._group.dataset.id };
    }
    const relativeTo = this._slot?.neighbour.dataset.id;
    if (this._slot && this._slot !== this._start && relativeTo) {
      return { relativeTo, above: this._slot.above };
    }
  }

  private _findSlot(top: number): ISlot | undefined {
    const current = this._slot;
    const distance = (slot: ISlot) => Math.abs(slot.y - top);
    const nearest = this._slots.reduce((best, slot) =>
      distance(slot) < distance(best) ? slot : best,
    );
    if (!current || nearest === current) {
      return nearest;
    }

    // Stay until clearly closer to the next slot, to not flicker between two.
    const margin = Math.min(10, Math.abs(nearest.y - current.y) / 4);
    if (distance(nearest) + margin > distance(current)) {
      return current;
    }

    // Moving past a closed group shifts it, so wait for the pointer to be past
    // it. Otherwise it would move away when trying to drop into it.
    const isDown = nearest.y > current.y;
    const isBlocked = this._closedGroups.some((group) => {
      const slot = this._slots.find((s) => s.above && s.neighbour === group);
      if (
        !slot ||
        slot.y < Math.min(nearest.y, current.y) ||
        slot.y >= Math.max(nearest.y, current.y)
      ) {
        return false;
      }
      const rect = group.getBoundingClientRect();
      return isDown
        ? this._pointerY < rect.bottom - rect.height / 4
        : this._pointerY > rect.top + rect.height / 4;
    });
    return isBlocked ? current : nearest;
  }

  private _moveToSlot(slot: ISlot | undefined): void {
    if (!slot || slot === this._slot) {
      return;
    }
    this._slot = slot;

    const items = Array.from(
      this._tree.querySelectorAll<HTMLElement>(ITEM),
    ).filter((el) => !this._item.contains(el));
    const tops = new Map(
      items.map((el) => [el, el.getBoundingClientRect().top]),
    );

    if (slot.above) {
      slot.neighbour.before(this._placeholder);
    } else {
      slot.neighbour.after(this._placeholder);
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const shifts = new Map(
      items.map((el) => [
        el,
        (tops.get(el) ?? 0) - el.getBoundingClientRect().top,
      ]),
    );
    for (const [el, shift] of shifts) {
      const parent = el.parentElement?.closest<HTMLElement>(ITEM);
      const ownShift = shift - ((parent && shifts.get(parent)) ?? 0);
      if (ownShift) {
        el.animate(
          [
            { transform: `translateY(${ownShift}px)` },
            { transform: 'translateY(0)' },
          ],
          { duration: ANIMATION_MS, easing: 'ease-out' },
        );
      }
    }
  }

  private _autoScroll = (): void => {
    if (this._scroller) {
      const { top, bottom } = this._scroller.getBoundingClientRect();
      const before = Math.min(0, this._pointerY - top - SCROLL_MARGIN);
      const after = Math.max(0, this._pointerY - bottom + SCROLL_MARGIN);
      if (before || after) {
        this._scroller.scrollTop += (before + after) / 4;
        this.moveTo(this._pointerY);
      }
    }
    this._frame = requestAnimationFrame(this._autoScroll);
  };

  private _tree: HTMLElement;
  private _item: HTMLElement;
  private _grabOffset: number;
  private _scroller: HTMLElement | null;
  private _slots: ISlot[];
  private _closedGroups: HTMLElement[];
  private _start: ISlot | undefined;
  private _slot: ISlot | undefined;
  private _group: HTMLElement | undefined;
  private _placeholder: HTMLElement;
  private _pointerY = 0;
  private _frame: number;
}

function getSlots(
  list: HTMLElement,
  item: HTMLElement,
  treeTop: number,
): ISlot[] {
  const neighbours = Array.from(list.children).filter(
    (el): el is HTMLElement => el !== item && el.matches(ITEM),
  );
  if (!neighbours.length) {
    const y = list.getBoundingClientRect().top - treeTop;
    return [{ neighbour: item, above: true, y }];
  }

  const slots: ISlot[] = [];
  let exitDistance = 0;
  for (const neighbour of neighbours) {
    const rect = neighbour.getBoundingClientRect();
    const y = rect.top - treeTop + exitDistance;
    slots.push({ neighbour, above: true, y });

    const children = neighbour.querySelector<HTMLElement>(
      `:scope > ${GROUP_CHILDREN}`,
    );
    if (children) {
      slots.push(...getSlots(children, item, treeTop));
    }
    exitDistance = children ? GROUP_EXIT_DISTANCE : 0;
  }

  const last = neighbours[neighbours.length - 1];
  const y = last.getBoundingClientRect().bottom - treeTop + exitDistance;
  slots.push({ neighbour: last, above: false, y });
  return slots;
}

function getScrollParent(element: HTMLElement): HTMLElement | null {
  const parent = element.parentElement;
  if (!parent || getComputedStyle(parent).overflowY === 'auto') {
    return parent;
  }
  return getScrollParent(parent);
}
