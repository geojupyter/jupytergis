import type { LayerType } from '@jupytergis/schema';
import { Dialog, ReactWidget } from '@jupyterlab/apputils';
import * as React from 'react';

import type { IMapAdapterFeatures } from '@/src/mainview/mapAdapterFeatures';
import { errorMessage } from '@/src/tools';

import type { IAddLayerContext } from './addLayer';
import {
  detectLayerType,
  IDetectedLayer,
  isRasterTileUrl,
} from './detectLayerType';

export interface IAddFromUrl {
  url: string;
  layers: IDetectedLayer[];
}

const ELEVATION_LAYERS: [LayerType, string][] = [
  ['HillshadeLayer', 'Hillshade (Terrarium elevation tiles)'],
  ['TerrainLayer', '3D terrain (Terrarium elevation tiles)'],
];

class AddFromUrlBody
  extends ReactWidget
  implements Dialog.IBodyWidget<IAddFromUrl>
{
  private _url = '';
  /** How to draw elevation tiles, which look the same as image tiles. */
  private _elevationLayer?: LayerType;
  private _layers: IDetectedLayer[] = [];
  private _checking = false;
  private _error?: string;

  constructor(
    private _context: IAddLayerContext,
    private _features?: IMapAdapterFeatures,
  ) {
    super();
  }

  getValue(): IAddFromUrl {
    return { url: this._url, layers: this._layers };
  }

  /**
   * Work out what the URL holds, and tell whether it can be added.
   */
  async check(): Promise<boolean> {
    if (this._checking || !this.node.querySelector('input')?.reportValidity()) {
      return false;
    }

    this._checking = true;
    this._error = undefined;
    this.update();

    try {
      this._layers =
        this._elevationLayer && isRasterTileUrl(this._url)
          ? [
              {
                sourceType: 'RasterDemSource',
                layerType: this._elevationLayer,
                sourceData: { url: this._url },
              },
            ]
          : await detectLayerType(this._url, this._context.model);
      this._layers.forEach(this._context.assertSupported);
    } catch (error) {
      this._error = errorMessage(error);
    }

    this._checking = false;
    if (this.isDisposed) {
      return false;
    }
    this.update();
    return !this._error;
  }

  protected render(): JSX.Element {
    return (
      <div style={{ width: 'min(480px, 80vw)' }}>
        <label>
          URL of a file, a tile server, a WMS server or a GeoZarr store
          <input
            type="url"
            required
            className="jp-mod-styled"
            style={{ width: '100%' }}
            placeholder="https://"
            readOnly={this._checking}
            onChange={(e) => {
              this._url = e.target.value;
              this._error = undefined;
              this.update();
            }}
          />
        </label>
        {isRasterTileUrl(this._url) && (
          <label style={{ display: 'block', marginTop: 12 }}>
            Show as
            <select
              className="jp-mod-styled"
              style={{ width: '100%' }}
              defaultValue={this._elevationLayer}
              onChange={(e) => {
                this._elevationLayer = (e.target.value || undefined) as
                  | LayerType
                  | undefined;
                this.update();
              }}
            >
              <option value="">Image tiles</option>
              {ELEVATION_LAYERS.filter(
                ([type]) => this._features?.layers[type] ?? true,
              ).map(([type, label]) => (
                <option
                  key={type}
                  value={type}
                >
                  {label}
                </option>
              ))}
            </select>
          </label>
        )}
        {this._checking && (
          <div
            role="status"
            style={{ marginTop: 12 }}
          >
            Checking…
          </div>
        )}
        {this._error && (
          <div
            role="alert"
            style={{
              marginTop: 12,
              color: 'var(--jp-error-color1)',
              overflowWrap: 'anywhere',
            }}
          >
            {this._error}
          </div>
        )}
      </div>
    );
  }
}

/**
 * Stays open until the URL is known to work, so a typo can be fixed in place.
 */
class AddFromUrlDialog extends Dialog<IAddFromUrl> {
  constructor(private _urlBody: AddFromUrlBody) {
    super({
      title: 'Add layer from URL',
      body: _urlBody,
      buttons: [Dialog.cancelButton(), Dialog.okButton({ label: 'Add' })],
      focusNodeSelector: 'input',
    });
  }

  resolve(index?: number): void {
    if (index === 0) {
      super.resolve(index);
      return;
    }
    void this._urlBody.check().then((canAdd) => {
      if (canAdd) {
        super.resolve(index);
      }
    });
  }
}

export async function showAddFromUrlDialog(
  context: IAddLayerContext,
  features?: IMapAdapterFeatures,
): Promise<IAddFromUrl | null> {
  const dialog = new AddFromUrlDialog(new AddFromUrlBody(context, features));
  return (await dialog.launch()).value;
}
