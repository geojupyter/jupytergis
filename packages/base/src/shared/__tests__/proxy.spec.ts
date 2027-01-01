/**
 * @jest-environment jsdom
 */

import type { IJupyterGISModel } from '@jupytergis/schema';
import { Dialog, Notification, showDialog } from '@jupyterlab/apputils';

import { requestAPI } from '@/src/tools';

import { INTERNAL_PROXY_BASE, maybeProxied } from '../proxy';

jest.mock('@/src/tools', () => ({
  isJupyterLite: () => false,
  requestAPI: jest.fn(),
}));

jest.mock('@jupyterlab/apputils', () => ({
  Dialog: {
    cancelButton: jest.fn(),
    okButton: jest.fn(),
    tracker: { size: 0 },
  },
  Notification: {
    manager: { changed: { connect: jest.fn(), disconnect: jest.fn() } },
    warning: jest.fn(),
  },
  showDialog: jest.fn(),
}));

const PROXY = 'https://proxy.test';
const CDSE = 'https://identity.dataspace.copernicus.eu/auth/realms/CDSE';

const model = {
  jgisSettings: { proxyUrl: PROXY },
} as unknown as IJupyterGISModel;

function mockFetch(corsAllowed: (url: string) => boolean, reachable = true) {
  global.fetch = jest.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.href
            : input.url;
      const ok = init?.mode === 'no-cors' ? reachable : corsAllowed(url);
      if (!ok) {
        throw new TypeError('Failed to fetch');
      }
      return {} as Response;
    },
  );
}

describe('maybeProxied', () => {
  it('proxies only the CDSE URLs that CORS blocks', async () => {
    mockFetch((url) => url.includes('/.well-known/'));
    const wellKnown = `${CDSE}/.well-known/openid-configuration`;
    const device = `${CDSE}/protocol/openid-connect/auth/device`;

    expect(await maybeProxied(wellKnown, model)).toBe(wellKnown);
    expect(await maybeProxied(device, model)).toBe(
      `${PROXY}/?url=${encodeURIComponent(device)}`,
    );
  });

  it('does not proxy a server that cannot be reached, and checks it again next time', async () => {
    mockFetch(() => false, false);
    const url = 'https://unreachable.test/data.tif';

    expect(await maybeProxied(url, model)).toBe(url);
    expect(await maybeProxied(url, model)).toBe(url);
    expect(global.fetch).toHaveBeenCalledTimes(4);
  });
});

describe('maybeProxied through our own proxy', () => {
  const request = requestAPI as jest.Mock;
  const dialog = showDialog as jest.Mock;

  function mockServer(allowed: boolean) {
    request.mockImplementation(async (endpoint: string, init?: RequestInit) => {
      const url = new URL(endpoint, 'http://jupyter.test').searchParams.get(
        'url',
      )!;
      return {
        host: new URL(url).hostname,
        allowed: allowed || init?.method === 'POST',
      };
    });
  }

  const posts = () =>
    request.mock.calls.filter(([, init]) => init?.method === 'POST');

  beforeEach(() => {
    jest.clearAllMocks();
    (Dialog.tracker as any).size = 0;
    mockFetch(() => false);
  });

  it('does not ask for a server that is already allowed', async () => {
    mockServer(true);
    const url = 'https://known.test/data.json';

    expect(await maybeProxied(url)).toContain(
      `${INTERNAL_PROXY_BASE}?url=${encodeURIComponent(url)}`,
    );
    expect(dialog).not.toHaveBeenCalled();
    expect(posts()).toHaveLength(0);
  });

  it('asks once per server and saves the answer', async () => {
    mockServer(false);
    dialog.mockResolvedValue({ button: { accept: true } });

    await Promise.all([
      maybeProxied('https://new.test/a.json'),
      maybeProxied('https://new.test/b.json'),
    ]);

    expect(dialog).toHaveBeenCalledTimes(1);
    expect(posts()).toHaveLength(1);
  });

  it('says which server was blocked, and does not ask again', async () => {
    mockServer(false);
    dialog.mockResolvedValue({ button: { accept: false } });

    await expect(maybeProxied('https://bad.test/a.json')).rejects.toThrow(
      'You blocked bad.test',
    );
    await expect(maybeProxied('https://bad.test/b.json')).rejects.toThrow(
      'You blocked bad.test',
    );
    expect(dialog).toHaveBeenCalledTimes(1);
    expect(posts()).toHaveLength(0);
  });

  it('asks in a notification when a dialog is already open', async () => {
    mockServer(false);
    (Dialog.tracker as any).size = 1;
    (Notification.warning as jest.Mock).mockImplementation((_, options) => {
      setTimeout(() => options.actions[1].callback());
      return 'id';
    });

    expect(await maybeProxied('https://nested.test/a.json')).toContain(
      INTERNAL_PROXY_BASE,
    );
    expect(dialog).not.toHaveBeenCalled();
    expect(posts()).toHaveLength(1);
  });

  it('blocks the server when the notification is dismissed', async () => {
    mockServer(false);
    (Dialog.tracker as any).size = 1;
    (Notification.warning as jest.Mock).mockReturnValue('id');
    (Notification.manager.changed.connect as jest.Mock).mockImplementation(
      (onChanged) => {
        setTimeout(() =>
          onChanged({}, { type: 'removed', notification: { id: 'id' } }),
        );
      },
    );

    await expect(maybeProxied('https://dismissed.test/a.json')).rejects.toThrow(
      'You blocked dismissed.test',
    );
    expect(posts()).toHaveLength(0);
  });

  it('checks the server again after a failed check', async () => {
    request.mockRejectedValueOnce(new Error('Jupyter is down'));
    const url = 'https://retry.test/a.json';

    await expect(maybeProxied(url)).rejects.toThrow('Jupyter is down');
    mockServer(true);
    expect(await maybeProxied(url)).toContain(INTERNAL_PROXY_BASE);
  });
});
