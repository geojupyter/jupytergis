/**
 * @jest-environment jsdom
 */

import type { IJupyterGISModel } from '@jupytergis/schema';

import { getRangeReadableFileUrl } from '@/src/shared/filesEndpoint';

const FILES_URL = 'http://localhost:8888/files/data/cog.tif';

const getDownloadUrl = jest.fn();

function makeModel(
  overrides: Partial<IJupyterGISModel> = {},
): IJupyterGISModel {
  return {
    filePath: 'data/map.jGIS',
    contentsManager: { getDownloadUrl },
    ...overrides,
  } as unknown as IJupyterGISModel;
}

describe('getRangeReadableFileUrl', () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    getDownloadUrl.mockReset().mockResolvedValue(FILES_URL);
    (globalThis as any).fetch = fetchMock;
  });

  it('returns the /files/ URL when the server answers 206', async () => {
    fetchMock.mockResolvedValue({ status: 206 });

    await expect(getRangeReadableFileUrl('cog.tif', makeModel())).resolves.toBe(
      FILES_URL,
    );
    // Resolved next to the .jGIS document (prefixed by the cwd under node).
    expect(getDownloadUrl).toHaveBeenCalledWith(
      expect.stringMatching(/(^|\/)data\/cog\.tif$/),
    );
    expect(fetchMock.mock.calls[0][1].headers).toEqual({ Range: 'bytes=0-0' });
  });

  it('falls back when the server ignores the Range header', async () => {
    fetchMock.mockResolvedValue({ status: 200 });

    await expect(
      getRangeReadableFileUrl('cog.tif', makeModel()),
    ).resolves.toBeNull();
  });

  it('falls back when the /files/ endpoint is missing', async () => {
    fetchMock.mockResolvedValue({ status: 404 });

    await expect(
      getRangeReadableFileUrl('cog.tif', makeModel()),
    ).resolves.toBeNull();
  });

  it('falls back when the request fails', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(
      getRangeReadableFileUrl('cog.tif', makeModel()),
    ).resolves.toBeNull();
  });

  it('falls back without a contents manager', async () => {
    await expect(
      getRangeReadableFileUrl(
        'cog.tif',
        makeModel({ contentsManager: undefined }),
      ),
    ).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
