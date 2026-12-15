import { IJupyterGISModel } from '@jupytergis/schema';
import { PathExt } from '@jupyterlab/coreutils';

/**
 * A URL for a local (contents) file that geotiff.js can read with HTTP range
 * requests, so a Cloud-Optimized GeoTIFF is fetched chunk by chunk instead of
 * being downloaded whole through the contents API.
 *
 * Resolves to `null` when the `/files/` endpoint is missing or does not honour
 * range requests (e.g. JupyterLite), in which case the caller should fall back
 * to `loadFile`, which reads the file through the contents API.
 *
 * @param filepath path of the file, relative to the .jGIS document.
 */
export async function getRangeReadableFileUrl(
  filepath: string,
  model: IJupyterGISModel,
): Promise<string | null> {
  if (!model.contentsManager || !model.filePath) {
    return null;
  }

  const absolutePath = PathExt.resolve(
    PathExt.dirname(model.filePath),
    filepath,
  );

  let url: string;
  try {
    url = new URL(
      await model.contentsManager.getDownloadUrl(absolutePath),
      window.location.href,
    ).href;
  } catch {
    return null;
  }

  // Probe with a one-byte range request. Only a 206 proves the endpoint
  // serves partial content: geotiff.js refuses a full-file 200 answer.
  const controller = new AbortController();
  try {
    const response = await fetch(url, {
      headers: { Range: 'bytes=0-0' },
      signal: controller.signal,
    });
    return response.status === 206 ? url : null;
  } catch {
    return null;
  } finally {
    // Don't download the body if the server ignored the Range header.
    controller.abort();
  }
}
