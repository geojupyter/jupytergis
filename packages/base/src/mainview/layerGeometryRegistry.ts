import type { IJupyterGISModel } from '@jupytergis/schema';
import { Signal } from '@lumino/signaling';
import { useEffect, useState } from 'react';

const registry = new WeakMap<IJupyterGISModel, Map<string, string>>();

const geometryTypeChanged = new Signal<object, IJupyterGISModel>({});

export function setLayerGeometryType(
  model: IJupyterGISModel,
  layerId: string,
  geometryType: string,
): void {
  const geometryTypes = registry.get(model) ?? new Map<string, string>();
  geometryTypes.set(layerId, geometryType);
  registry.set(model, geometryTypes);
  geometryTypeChanged.emit(model);
}

/** The GeoJSON geometry type of a layer, once the map has loaded its data. */
export function useLayerGeometryType(
  model: IJupyterGISModel | undefined,
  layerId: string,
): string | undefined {
  const getGeometryType = () => model && registry.get(model)?.get(layerId);
  const [geometryType, setGeometryType] = useState(getGeometryType);

  useEffect(() => {
    const update = () => setGeometryType(getGeometryType());
    geometryTypeChanged.connect(update);
    update();
    return () => {
      geometryTypeChanged.disconnect(update);
    };
  }, [model, layerId]);

  return geometryType;
}
