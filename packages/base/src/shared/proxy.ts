import type { IJupyterGISModel } from '@jupytergis/schema';
import { Dialog, Notification, showDialog } from '@jupyterlab/apputils';
import { PageConfig, URLExt } from '@jupyterlab/coreutils';

import { isJupyterLite, requestAPI } from '@/src/tools';

export const INTERNAL_PROXY_BASE = '/jupytergis_core/proxy';

/**
 * The CORS proxy requests should go through, or null when there is none.
 *
 * The proxy setting wins when it is set. Otherwise JupyterLab goes through
 * the proxy served by the server extension, and JupyterLite has nothing to
 * fall back on.
 *
 * @param model - the JupyterGIS model, when one is available to read the
 *   setting from.
 */
export function getProxyEndpoint(model?: IJupyterGISModel): string | null {
  const settingUrl = model?.jgisSettings?.proxyUrl?.trim();
  if (settingUrl) {
    return `${settingUrl.replace(/\/+$/, '')}/`;
  }

  if (isJupyterLite()) {
    return null;
  }

  return URLExt.join(PageConfig.getBaseUrl(), INTERNAL_PROXY_BASE);
}

type CorsMode = 'direct' | 'proxy';

const CORS_DB_NAME = 'JupyterGISCorsCache';
const CORS_STORE_NAME = 'origins';

const corsModes = new Map<string, Promise<CorsMode>>();

function openCorsDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(CORS_DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(CORS_STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readCorsMode(origin: string): Promise<CorsMode | undefined> {
  const db = await openCorsDatabase();
  return new Promise((resolve, reject) => {
    const request = db
      .transaction(CORS_STORE_NAME, 'readonly')
      .objectStore(CORS_STORE_NAME)
      .get(origin);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function writeCorsMode(origin: string, mode: CorsMode): Promise<void> {
  const db = await openCorsDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(CORS_STORE_NAME, 'readwrite');
    transaction.objectStore(CORS_STORE_NAME).put(mode, origin);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
}

async function probeCorsMode(url: string): Promise<CorsMode | undefined> {
  // Servers answer a placeholder like {z} with an error, so ask for a real URL.
  const probeUrl = url.replace(/\{[\w-]+\}/g, '0');
  const controller = new AbortController();
  try {
    await fetch(probeUrl, { signal: controller.signal });
    controller.abort();
    return 'direct';
  } catch {
    // Could be CORS or the network, the request below tells which.
  }

  // An opaque response means the server is reachable and only CORS blocked
  // the direct attempt.
  try {
    await fetch(probeUrl, {
      method: 'HEAD',
      mode: 'no-cors',
      credentials: 'omit',
      cache: 'no-store',
    });
    return 'proxy';
  } catch {
    return undefined;
  }
}

interface IProxyHost {
  host: string;
  allowed: boolean;
}

const proxyHosts = new Map<string, Promise<IProxyHost>>();

async function askToAllowHost(host: string): Promise<boolean> {
  const message = `JupyterGIS needs to load data from ${host} through your Jupyter server. Only allow sites you trust.`;

  // JupyterLab shows one dialog at a time: a second one would wait for the
  // open one to close, which may itself be waiting for this answer.
  if (Dialog.tracker.size > 0) {
    return new Promise((resolve) => {
      const id = Notification.warning(message, {
        autoClose: false,
        actions: [
          { label: 'Block', callback: () => resolve(false) },
          {
            label: 'Allow',
            callback: () => resolve(true),
            displayType: 'accent',
          },
        ],
      });
      const onChanged = (
        _: unknown,
        { type, notification }: Notification.IChange,
      ) => {
        if (type === 'removed' && notification.id === id) {
          Notification.manager.changed.disconnect(onChanged);
          resolve(false);
        }
      };
      Notification.manager.changed.connect(onChanged);
    });
  }

  const result = await showDialog({
    title: `Allow ${host}?`,
    body: message,
    buttons: [
      Dialog.cancelButton({ label: 'Block' }),
      Dialog.okButton({ label: 'Allow' }),
    ],
  });
  return result.button.accept;
}

async function checkProxyHost(url: string): Promise<IProxyHost> {
  const endpoint = `${INTERNAL_PROXY_BASE}/host?url=${encodeURIComponent(url)}`;
  const { host, allowed } = await requestAPI<IProxyHost>(endpoint);
  if (allowed || !(await askToAllowHost(host))) {
    return { host, allowed };
  }
  return requestAPI<IProxyHost>(endpoint, { method: 'POST' });
}

/**
 * Makes sure our own proxy can reach the server of a URL, asking the user once
 * per server when it is not allowed yet. Throws when the user blocks it.
 */
async function ensureProxyHost(url: string, origin: string): Promise<void> {
  let check = proxyHosts.get(origin);
  if (!check) {
    check = checkProxyHost(url);
    proxyHosts.set(origin, check);
    check.catch(() => proxyHosts.delete(origin));
  }

  const { host, allowed } = await check;
  if (!allowed) {
    throw new Error(
      `You blocked ${host}, so its data cannot be loaded. Reload the page to be asked again.`,
    );
  }
}

/**
 * Builds the URL a request should go to, through the CORS proxy or not.
 *
 * With no proxy available, the URL is returned as is. Otherwise the first
 * request to a domain sends a GET to it: if the browser lets it through, the
 * domain is CORS friendly and is fetched directly from then on. If CORS blocks
 * it, it goes through the proxy. The answer is kept in IndexedDB per domain.
 * Requests that carry HTTP headers always use the proxy, since only the proxy
 * forwards them.
 *
 * Throws when the request needs our own proxy and the user blocked the server.
 *
 * @param url - the URL about to be requested.
 * @param model - the JupyterGIS model, to read the proxy setting from.
 * @param httpHeaders - HTTP headers to pass to the proxy.
 */
export async function maybeProxied(
  url: string,
  model?: IJupyterGISModel,
  httpHeaders?: string,
): Promise<string> {
  const proxyBase = getProxyEndpoint(model);
  if (!proxyBase) {
    return url;
  }

  const hasHeaders = !!httpHeaders && Object.keys(httpHeaders).length > 0;

  let origin: string;
  try {
    const parsed = new URL(url, window.location.href);
    if (!parsed.protocol.startsWith('http')) {
      return url;
    }
    origin = parsed.origin;
  } catch {
    return url;
  }

  if (origin === window.location.origin) {
    return url;
  }

  if (!hasHeaders) {
    let mode = corsModes.get(url);
    if (!mode) {
      mode = (async () => {
        const stored = await readCorsMode(url).catch(() => undefined);
        if (stored) {
          return stored;
        }
        const probed = await probeCorsMode(url);
        if (!probed) {
          corsModes.delete(url);
          return 'direct';
        }
        await writeCorsMode(origin, probed).catch(() => undefined);
        return probed;
      })();
      corsModes.set(url, mode);
    }

    if ((await mode) === 'direct') {
      return url;
    }
  }

  if (proxyBase.endsWith(INTERNAL_PROXY_BASE)) {
    await ensureProxyHost(url, origin);
  }

  const headersParam = hasHeaders
    ? `&headers=${encodeURIComponent(JSON.stringify(httpHeaders))}`
    : '';

  // Leave tile placeholders like {z} or {bbox-epsg-3857} for the map to fill in.
  const target = encodeURIComponent(url).replace(/%7B([\w-]+)%7D/g, '{$1}');

  return `${proxyBase}?url=${target}${headersParam}`;
}
