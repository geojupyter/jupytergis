import { PromiseDelegate } from '@lumino/coreutils';
import { Process } from '@openeo/js-client';
import DataTileSource, {
  Loader,
  Options as DataTileOptions,
} from 'ol/source/DataTile';

import {
  IOpenEOTileServiceOptions,
  loadOpenEOTile,
  openEOTileServiceUrl,
  openEOTileUrl,
} from '@/src/features/layers/openeo/OpenEOTileLayer';

export interface IOpenEOTileSourceOptions
  extends DataTileOptions, IOpenEOTileServiceOptions {}

export class OpenEOTileSource extends DataTileSource {
  constructor(options: IOpenEOTileSourceOptions) {
    const tileLoadFunction: Loader = async (z, x, y) => {
      await this._connected.promise;

      const url = this._url;

      if (!url) {
        throw new Error('XYZ URL undefined');
      }

      return loadOpenEOTile(openEOTileUrl(url, z, x, y));
    };

    super({
      ...options,
      loader: tileLoadFunction,
      wrapX: true,
    });

    this.serverUrl = options.serverUrl;

    this._initializeTileServiceURL(options).catch((error) => {
      this._connected.reject(error);
      throw error;
    });
  }

  private async _initializeTileServiceURL(options: IOpenEOTileSourceOptions) {
    this._url = await openEOTileServiceUrl(options);

    this._connected.resolve();

    this.refresh();
  }

  private _url: string | null = null;

  private _connected: PromiseDelegate<void> = new PromiseDelegate();

  processGraph: Process;

  serverUrl: string;
}
