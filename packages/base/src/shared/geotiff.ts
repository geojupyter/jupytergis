import { IJupyterGISModel } from '@jupytergis/schema';
import { fromBlob, fromUrl, GeoTIFF } from 'geotiff';

import { getRangeReadableFileUrl } from '@/src/shared/filesEndpoint';
import { maybeProxied } from '@/src/shared/proxy';
import { loadFile } from '@/src/tools';

/**
 * Where a GeoTIFF's bytes come from: a URL that can be read with range
 * requests, or the whole file in memory.
 */
export type GeoTiffSource = { url: string } | { blob: Blob };

/**
 * Work out how to read the GeoTIFF of a GeoTiffSource URL. This is the one
 * place that decides it, for the map and for everything reading band info or
 * metadata:
 *
 * - remote URLs are read with range requests, through the proxy if needed;
 * - data: URLs are decoded in memory;
 * - local files are read with range requests on `/files/` when the server
 *   supports them, otherwise downloaded whole through the contents API.
 */
export async function resolveGeoTiffSource(
  url: string,
  model: IJupyterGISModel,
  httpHeaders?: string,
): Promise<GeoTiffSource> {
  if (url.startsWith('http://') || url.startsWith('https://')) {
    const proxied = await maybeProxied(url, model, httpHeaders);
    return { url: new URL(proxied, window.location.href).href };
  }

  if (url.startsWith('data:')) {
    return { blob: await (await fetch(url)).blob() };
  }

  const filesUrl = await getRangeReadableFileUrl(url, model);
  if (filesUrl) {
    return { url: filesUrl };
  }

  const loaded = await loadFile({
    filepath: url,
    type: 'GeoTiffSource',
    model,
  });
  if (!loaded?.file) {
    throw new Error(`Failed to load GeoTIFF: ${url}`);
  }
  return { blob: loaded.file };
}

/**
 * Open the GeoTIFF of a GeoTiffSource URL with geotiff.js, reading it the same
 * way the map does (see `resolveGeoTiffSource`).
 */
export async function openGeoTiff(
  url: string,
  model: IJupyterGISModel,
  httpHeaders?: string,
): Promise<GeoTIFF> {
  const source = await resolveGeoTiffSource(url, model, httpHeaders);
  // Jupyter answers with the full file when the range covers all of it.
  const allowFullFile = !/^https?:/.test(url);
  return 'url' in source
    ? await fromUrl(source.url, { allowFullFile })
    : await fromBlob(source.blob);
}
