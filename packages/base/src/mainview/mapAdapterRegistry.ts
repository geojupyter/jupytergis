import type { IJupyterGISModel, IMapAdapterType } from '@jupytergis/schema';
import { Token } from '@lumino/coreutils';

import type { IMapAdapter } from './mapAdapter';
import type { IMapAdapterFeatures } from './mapAdapterFeatures';

export interface IMapAdapterRegistration {
  features: IMapAdapterFeatures;
  load: () => Promise<new (model: IJupyterGISModel) => IMapAdapter>;
}

export interface IJupyterGISMapAdapterRegistry {
  register(type: IMapAdapterType, registration: IMapAdapterRegistration): void;
  get(type: IMapAdapterType): IMapAdapterRegistration | undefined;
  types(): IMapAdapterType[];
}

export const IJupyterGISMapAdapterRegistry =
  new Token<IJupyterGISMapAdapterRegistry>('jupytergisMapAdapterRegistry');
