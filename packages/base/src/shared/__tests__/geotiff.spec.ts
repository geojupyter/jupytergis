/**
 * @jest-environment jsdom
 */

import type { IJupyterGISModel } from '@jupytergis/schema';

import { getRangeReadableFileUrl } from '@/src/shared/filesEndpoint';
import { resolveGeoTiffSource } from '@/src/shared/geotiff';
import { maybeProxied } from '@/src/shared/proxy';
import { loadFile } from '@/src/tools';

jest.mock('geotiff', () => ({ fromUrl: jest.fn(), fromBlob: jest.fn() }));
jest.mock('@/src/shared/filesEndpoint', () => ({
  getRangeReadableFileUrl: jest.fn(),
}));
jest.mock('@/src/shared/proxy', () => ({ maybeProxied: jest.fn() }));
jest.mock('@/src/tools', () => ({ loadFile: jest.fn() }));

const model = {} as IJupyterGISModel;

describe('resolveGeoTiffSource', () => {
  beforeEach(() => {
    jest.mocked(getRangeReadableFileUrl).mockReset();
    jest.mocked(maybeProxied).mockReset();
    jest.mocked(loadFile).mockReset();
  });

  it('passes the HTTP headers to the proxy for remote files', async () => {
    jest
      .mocked(maybeProxied)
      .mockResolvedValue('https://example.com/data/cog.tif');
    const headers = { Authorization: 'Bearer x' } as unknown as string;

    expect(
      await resolveGeoTiffSource(
        'https://example.com/data/cog.tif',
        model,
        headers,
      ),
    ).toEqual({ url: 'https://example.com/data/cog.tif' });
    expect(maybeProxied).toHaveBeenCalledWith(
      'https://example.com/data/cog.tif',
      model,
      headers,
    );
    expect(getRangeReadableFileUrl).not.toHaveBeenCalled();
  });

  it('reads local files with range requests on /files/ when possible', async () => {
    jest
      .mocked(getRangeReadableFileUrl)
      .mockResolvedValue('http://localhost/files/cog.tif');

    expect(await resolveGeoTiffSource('cog.tif', model)).toEqual({
      url: 'http://localhost/files/cog.tif',
    });
    expect(loadFile).not.toHaveBeenCalled();
  });

  it('reads local files whole when /files/ cannot serve ranges', async () => {
    const blob = new Blob(['tiff']);
    jest.mocked(getRangeReadableFileUrl).mockResolvedValue(null);
    jest.mocked(loadFile).mockResolvedValue({ file: blob });

    expect(await resolveGeoTiffSource('cog.tif', model)).toEqual({ blob });
    expect(getRangeReadableFileUrl).toHaveBeenCalledWith('cog.tif', model);
  });

  it('fails when the local file cannot be loaded', async () => {
    jest.mocked(getRangeReadableFileUrl).mockResolvedValue(null);
    jest.mocked(loadFile).mockResolvedValue(null);

    await expect(resolveGeoTiffSource('cog.tif', model)).rejects.toThrow(
      'Failed to load GeoTIFF: cog.tif',
    );
  });
});
