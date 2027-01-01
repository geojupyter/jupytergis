import { readFileSync } from 'fs';
import { join } from 'path';

import type { IJupyterGISModel } from '@jupytergis/schema';

import { detectLayerType } from '@/src/features/layers/detectLayerType';
import { analyzeZarrStore } from '@/src/features/layers/symbology/zarrBandDiscovery';
import { detectVectorTileLayers } from '@/src/shared/detectVectorTileLayers';
import { getRangeReadableFileUrl } from '@/src/shared/filesEndpoint';
import { readBinarySource } from '@/src/tools';

jest.mock('@/src/features/layers/symbology/zarrBandDiscovery', () => ({
  analyzeZarrStore: jest.fn(),
}));
jest.mock('@/src/shared/detectVectorTileLayers', () => ({
  detectVectorTileLayers: jest.fn(),
}));
jest.mock('@/src/shared/filesEndpoint', () => ({
  getRangeReadableFileUrl: jest.fn(),
}));
jest.mock('@/src/shared/proxy', () => ({
  maybeProxied: jest.fn(async (url: string) => url),
}));
jest.mock('@/src/tools', () => ({ readBinarySource: jest.fn() }));

const model = { getOptions: () => ({}) } as unknown as IJupyterGISModel;
const ROOT = join(__dirname, '../../../../../..');
const URL = 'https://example.com/data';

const fetchMock = jest.fn();

const bytes = (text: string) => Buffer.from(text, 'latin1');
const sqlite = (id: string) =>
  bytes(`SQLite format 3\0${'\x80'.repeat(52)}${id}`);
const pmtiles = (tileType: string) =>
  bytes(`PMTiles\x03${'\x80'.repeat(91)}${tileType}`);

async function detectedTypes(location: string) {
  const layers = await detectLayerType(location, model);
  return layers.map(({ sourceType, layerType }) => [sourceType, layerType]);
}

describe('detectLayerType', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    (globalThis as any).fetch = fetchMock;
    jest.mocked(analyzeZarrStore).mockReset().mockRejectedValue(new Error());
    jest.mocked(detectVectorTileLayers).mockReset();
    jest.mocked(getRangeReadableFileUrl).mockReset().mockResolvedValue(null);
    jest.mocked(readBinarySource).mockReset();
  });

  it.each([
    ['GeoTIFF', bytes('II*\0'), 'GeoTiffSource', 'GeoTiffLayer'],
    ['BigTIFF', bytes('MM\0+'), 'GeoTiffSource', 'GeoTiffLayer'],
    ['GeoParquet', bytes('PAR1'), 'GeoParquetSource', 'VectorLayer'],
    ['PNG', bytes('\x89PNG'), 'ImageSource', 'ImageLayer'],
    ['WebP', bytes('RIFF\x80\x80\x80\x80WEBP'), 'ImageSource', 'ImageLayer'],
    ['vector PMTiles', pmtiles('\x01'), 'VectorTileSource', 'VectorTileLayer'],
    ['raster PMTiles', pmtiles('\x02'), 'RasterSource', 'RasterLayer'],
    [
      'GeoJSON with a byte order mark',
      bytes('\xef\xbb\xbf{ "type": "Feature" }'),
      'GeoJSONSource',
      'VectorLayer',
    ],
  ])('recognises %s', async (_, head, sourceType, layerType) => {
    fetchMock.mockResolvedValue(new Response(head));

    expect(await detectedTypes(URL)).toEqual([[sourceType, layerType]]);
  });

  it.each([
    ['examples/data/eq.geojson', 'GeoJSONSource', 'VectorLayer'],
    ['examples/data/nyc/nyc.zip', 'ShapefileSource', 'VectorLayer'],
    ['examples/data/nyc/nyc_roads.shp', 'ShapefileSource', 'VectorLayer'],
    ['examples/data/radar.gif', 'ImageSource', 'ImageLayer'],
  ])('recognises the local file %s', async (path, sourceType, layerType) => {
    jest
      .mocked(readBinarySource)
      .mockResolvedValue(new Uint8Array(readFileSync(join(ROOT, path))).buffer);

    expect(await detectLayerType(path, model)).toEqual([
      { sourceType, layerType, sourceData: { path } },
    ]);
  });

  it('reads a file that is not uploaded yet', async () => {
    const file = new Blob([bytes('II*\0')]) as File;

    expect((await detectLayerType('a.tif', model, file))[0].layerType).toBe(
      'GeoTiffLayer',
    );
    expect(readBinarySource).not.toHaveBeenCalled();
  });

  it('returns both the vector and the raster side of a GeoPackage', async () => {
    fetchMock.mockResolvedValue(new Response(sqlite('GPKG')));

    expect(await detectedTypes(URL)).toEqual([
      ['GeoPackageVectorSource', 'VectorLayer'],
      ['GeoPackageRasterSource', 'RasterLayer'],
    ]);
  });

  it('gives a GeoTIFF source a list of URLs', async () => {
    fetchMock.mockResolvedValue(new Response(bytes('II*\0')));

    expect((await detectLayerType(URL, model))[0].sourceData).toEqual({
      urls: [{ url: URL }],
    });
  });

  it('stops downloading once it has the first bytes', async () => {
    const cancel = jest.fn();
    fetchMock.mockResolvedValue(
      new Response(
        new ReadableStream({
          pull: (controller) =>
            controller.enqueue(bytes('II*\0'.padEnd(4096, ' '))),
          cancel,
        }),
      ),
    );

    await detectLayerType(URL, model);
    expect(cancel).toHaveBeenCalled();
  });

  it('refuses a local PMTiles file', async () => {
    jest
      .mocked(readBinarySource)
      .mockResolvedValue(new Uint8Array(pmtiles('\x01')).buffer);

    await expect(detectLayerType('a.pmtiles', model)).rejects.toThrow(
      'PMTiles can only be added from a URL.',
    );
  });

  it('tells raster and vector tiles apart by extension', async () => {
    expect(await detectedTypes(`${URL}/{z}/{x}/{y}.png`)).toEqual([
      ['RasterSource', 'RasterLayer'],
    ]);
    expect(await detectedTypes(`${URL}/{z}/{x}/{y}.mvt`)).toEqual([
      ['VectorTileSource', 'VectorTileLayer'],
    ]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('downloads tiles when the URL has no extension', async () => {
    const url = `${URL}/{z}/{x}/{y}`;
    jest.mocked(detectVectorTileLayers).mockResolvedValueOnce(['units']);
    expect(await detectedTypes(url)).toEqual([
      ['VectorTileSource', 'VectorTileLayer'],
    ]);

    fetchMock.mockResolvedValue(
      new Response(null, { headers: { 'Content-Type': 'image/png' } }),
    );
    jest
      .mocked(detectVectorTileLayers)
      .mockImplementation(async ({ fetchTile }) => {
        await fetchTile?.(URL);
        throw new Error('The response was not a valid vector tile.');
      });
    expect(await detectedTypes(url)).toEqual([['RasterSource', 'RasterLayer']]);
  });

  it('recognises a GeoZarr store', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 403 }));
    jest.mocked(analyzeZarrStore).mockResolvedValue({} as any);

    expect(await detectedTypes(URL)).toEqual([
      ['GeoZarrSource', 'GeoZarrLayer'],
    ]);
  });

  it('recognises a WMS server from its bare URL', async () => {
    fetchMock.mockImplementation(async (url: string) =>
      url.includes('GetCapabilities')
        ? new Response('<?xml version="1.0"?><WMS_Capabilities>')
        : new Response(null, { status: 400 }),
    );

    expect(await detectLayerType(URL, model)).toEqual([
      {
        sourceType: 'WmsTileSource',
        layerType: 'RasterLayer',
        sourceData: { url: URL },
      },
    ]);
  });

  it('takes the layer from a WMS GetMap URL', async () => {
    expect(
      await detectLayerType(
        `${URL}?service=WMS&request=GetMap&LAYERS=a,b&bbox=0,0,1,1`,
        model,
      ),
    ).toEqual([
      {
        sourceType: 'WmsTileSource',
        layerType: 'RasterLayer',
        sourceData: { url: URL, params: { layers: 'a,b' } },
      },
    ]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    [401, 'answered 401. The site or the CORS proxy needs a login.'],
    [404, 'The server answered 404 for this URL.'],
    [200, 'No map data found at this URL.'],
  ])('explains a %i answer it cannot use', async (status, message) => {
    fetchMock.mockImplementation(
      async () => new Response('<html></html>', { status }),
    );

    await expect(detectLayerType(URL, model)).rejects.toThrow(message);
  });
});
