import type { IJupyterGISModel } from '@jupytergis/schema';

import type { DeckOverlayHost } from './adapters/deckgl/deckOverlayHost';

const registry = new WeakMap<IJupyterGISModel, DeckOverlayHost>();

export function setDeckOverlayHost(
  model: IJupyterGISModel,
  host: DeckOverlayHost | undefined,
): void {
  if (host) {
    registry.set(model, host);
  } else {
    registry.delete(model);
  }
}

export function getDeckOverlayHost(
  model?: IJupyterGISModel,
): DeckOverlayHost | undefined {
  return model ? registry.get(model) : undefined;
}
