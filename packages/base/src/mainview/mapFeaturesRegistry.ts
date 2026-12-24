import type { IJupyterGISModel } from '@jupytergis/schema';
import { Signal } from '@lumino/signaling';

import type { IMapAdapter } from './mapAdapter';
import type { IMapAdapterFeatures } from './mapAdapterFeatures';

const registry = new WeakMap<IJupyterGISModel, IMapAdapter>();

export const mapFeaturesChanged = new Signal<object, IJupyterGISModel>({});
export const layerZoomEligibilityChanged = new Signal<object, IJupyterGISModel>(
  {},
);

export function setMapAdapter(
  model: IJupyterGISModel,
  adapter: IMapAdapter | undefined,
): void {
  if (adapter) {
    registry.set(model, adapter);
  } else {
    registry.delete(model);
  }
  mapFeaturesChanged.emit(model);
}

/** `undefined` means no adapter yet: callers should not restrict anything. */
export function getMapFeatures(
  model?: IJupyterGISModel,
): IMapAdapterFeatures | undefined {
  return model ? registry.get(model)?.supportedFeatures : undefined;
}

export function getLayerZoomEligibility(
  model: IJupyterGISModel,
  id: string,
): boolean | undefined {
  return registry.get(model)?.canZoomToLayer?.(id);
}
