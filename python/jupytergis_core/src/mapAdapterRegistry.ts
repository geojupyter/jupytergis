import { IMapAdapterRegistration, IMapAdapterRegistry } from '@jupytergis/base';
import { IMapAdapterType } from '@jupytergis/schema';

export class JupyterGISMapAdapterRegistry implements IMapAdapterRegistry {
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
