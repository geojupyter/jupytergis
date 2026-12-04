import type { IJupyterGISModel, IMapAdapterType } from '@jupytergis/schema';
import { Token } from '@lumino/coreutils';

import type { IMapAdapter } from './mapAdapter';
import type { IMapAdapterFeatures } from './mapAdapterFeatures';

export interface IMapAdapterRegistration {
  features: IMapAdapterFeatures;
  /** Loads the adapter class the first time a document uses it. */
  load: () => Promise<new (model: IJupyterGISModel) => IMapAdapter>;
}

export interface IMapAdapterRegistry {
  register(type: IMapAdapterType, registration: IMapAdapterRegistration): void;
  get(type: IMapAdapterType): IMapAdapterRegistration | undefined;
  types(): IMapAdapterType[];
}

class MapAdapterRegistry implements IMapAdapterRegistry {
  register(type: IMapAdapterType, registration: IMapAdapterRegistration): void {
    this._registrations.set(type, registration);
  }

  get(type: IMapAdapterType): IMapAdapterRegistration | undefined {
    return this._registrations.get(type);
  }

  types(): IMapAdapterType[] {
    return [...this._registrations.keys()];
  }

  private _registrations = new Map<IMapAdapterType, IMapAdapterRegistration>();
}

export const IMapAdapterRegistryToken = new Token<IMapAdapterRegistry>(
  'jupytergisMapAdapterRegistry',
);

export const mapAdapterRegistry: IMapAdapterRegistry = new MapAdapterRegistry();
