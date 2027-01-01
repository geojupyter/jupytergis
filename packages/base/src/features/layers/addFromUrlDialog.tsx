import type { LayerType } from '@jupytergis/schema';
import { Dialog, DOMUtils, ReactWidget } from '@jupyterlab/apputils';
import { caretDownEmptyIcon } from '@jupyterlab/ui-components';
import * as React from 'react';

import type { IMapAdapterFeatures } from '@/src/mainview/mapAdapterFeatures';
import { LoadingIcon } from '@/src/shared/components/loading';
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
  private _noteId = DOMUtils.createDomID();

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
    const input = this.node.querySelector('input');
    if (this._checking || !input) {
      return false;
    }

    const url = input.value.trim();
    this._url = !url || url.includes('://') ? url : `https://${url}`;
    input.value = this._url;
    input.focus();
    if (!input.reportValidity()) {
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
          URL
          <input
            type="text"
            inputMode="url"
            required
            className="jp-mod-styled"
            style={{ width: '100%' }}
            placeholder="https://"
            readOnly={this._checking}
            aria-invalid={!!this._error}
            aria-describedby={this._noteId}
            onChange={(e) => {
              this._url = e.target.value;
              this._error = undefined;
              this.update();
            }}
          />
        </label>
        <div
          id={this._noteId}
          style={{ minHeight: '3em', marginTop: 4, overflowWrap: 'anywhere' }}
        >
          {this._checking ? (
            <span role="status">
              <LoadingIcon
                size="sm"
                style={{ marginRight: 6 }}
              />
              Checking…
            </span>
          ) : this._error ? (
            <span
              role="alert"
              style={{ color: 'var(--jp-error-color1)' }}
            >
              {this._error}
            </span>
          ) : (
            <span style={{ color: 'var(--jp-ui-font-color2)' }}>
              GeoJSON, GeoTIFF, GeoParquet, GeoPackage, shapefile, GeoZarr,
              PMTiles, image, map tiles or WMS server
            </span>
          )}
        </div>
        {isRasterTileUrl(this._url) && (
          <label>
            Show as
            <div className="jp-select-wrapper">
              <select
                className="jp-mod-styled"
                disabled={this._checking}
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
              <caretDownEmptyIcon.react
                tag="span"
                stylesheet="select"
                right="8px"
                top="5px"
                width="18px"
              />
            </div>
          </label>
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
    const checked = this._urlBody.check();
    const button =
      this.node.querySelector<HTMLButtonElement>('.jp-mod-accept')!;
    button.disabled = true;
    void checked.then((canAdd) => {
      button.disabled = false;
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
