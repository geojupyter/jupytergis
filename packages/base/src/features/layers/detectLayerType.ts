import {
  IDict,
  IJupyterGISModel,
  LayerType,
  SourceType,
} from '@jupytergis/schema';

import { analyzeZarrStore } from '@/src/features/layers/symbology/zarrBandDiscovery';
import { detectVectorTileLayers } from '@/src/shared/detectVectorTileLayers';
import { getRangeReadableFileUrl } from '@/src/shared/filesEndpoint';
import { wmsConnectUrls } from '@/src/shared/formbuilder/objectform/components/wmsConnectUrls';
import { maybeProxied } from '@/src/shared/proxy';
import { readBinarySource } from '@/src/tools';

export interface IDetectedLayer {
  sourceType: SourceType;
  layerType: LayerType;
  sourceData: IDict;
}

interface IFormat {
  /** Checks the first bytes, given as one character per byte. */
  matches: (head: string) => boolean;
  layers: [SourceType, LayerType][];
  sourceData: (location: string) => IDict;
  remoteOnly?: boolean;
}

const HEAD_SIZE = 4096;

const asPath = (path: string) => ({ path });
const asUrl = (url: string) => ({ url });

const startsWith =
  (...prefixes: string[]) =>
  (head: string) =>
    prefixes.some((prefix) => head.startsWith(prefix));

const FORMATS: IFormat[] = [
  {
    matches: startsWith('II*\0', 'II+\0', 'MM\0*', 'MM\0+'),
    layers: [['GeoTiffSource', 'GeoTiffLayer']],
    sourceData: (url) => ({ urls: [{ url }] }),
  },
  {
    matches: startsWith('PAR1'),
    layers: [['GeoParquetSource', 'VectorLayer']],
    sourceData: asPath,
  },
  {
    // The SQLite application id is GPKG, or GP10 and GP11 in older files.
    matches: (head) =>
      head.startsWith('SQLite format 3\0') && head.startsWith('GP', 68),
    layers: [
      ['GeoPackageVectorSource', 'VectorLayer'],
      ['GeoPackageRasterSource', 'RasterLayer'],
    ],
    sourceData: asPath,
  },
  {
    matches: (head) =>
      head.startsWith("\0\0'\n") ||
      (head.startsWith('PK\x03\x04') && /\.(shp|shx|dbf|prj|cpg)/i.test(head)),
    layers: [['ShapefileSource', 'VectorLayer']],
    sourceData: asPath,
  },
  {
    // Byte 99 is the tile type, 1 for vector tiles.
    matches: (head) => head.startsWith('PMTiles') && head[99] === '\x01',
    layers: [['VectorTileSource', 'VectorTileLayer']],
    sourceData: asUrl,
    remoteOnly: true,
  },
  {
    matches: startsWith('PMTiles'),
    layers: [['RasterSource', 'RasterLayer']],
    sourceData: asUrl,
    remoteOnly: true,
  },
  {
    matches: (head) =>
      startsWith('\x89PNG', '\xff\xd8\xff', 'GIF8')(head) ||
      (head.startsWith('RIFF') && head.startsWith('WEBP', 8)),
    layers: [['ImageSource', 'ImageLayer']],
    sourceData: asPath,
  },
  {
    matches: (head) =>
      /^(\xef\xbb\xbf)?\s*\{/.test(head) &&
      /"type"\s*:\s*"(Feature|FeatureCollection|GeometryCollection|(Multi)?(Point|LineString|Polygon))"/.test(
        head,
      ),
    layers: [['GeoJSONSource', 'VectorLayer']],
    sourceData: asPath,
  },
];

export const isTileUrl = (url: string): boolean => /\{-?[zxy]\}/.test(url);
const isVectorTileUrl = (url: string) => /\.(mvt|pbf)\b/i.test(url);

export const isRasterTileUrl = (url: string): boolean =>
  isTileUrl(url) && !isVectorTileUrl(url);

const isRemote = (location: string) => /^https?:\/\//i.test(location);

/**
 * Read the first bytes of a response and drop the rest of the download.
 */
async function readStart(response: Response): Promise<string> {
  const reader = response.body?.getReader();
  let head = '';
  while (reader && head.length < HEAD_SIZE) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    head += String.fromCharCode(...value.subarray(0, HEAD_SIZE));
  }
  await reader?.cancel();
  return head;
}

async function readLocalHead(
  path: string,
  model: IJupyterGISModel,
): Promise<string> {
  const url = await getRangeReadableFileUrl(path, model);
  if (url) {
    return readStart(
      await fetch(url, {
        headers: { Range: `bytes=0-${HEAD_SIZE - 1}` },
      }),
    );
  }
  return readStart(new Response(await readBinarySource(path, model)));
}

async function detectTiles(
  url: string,
  model: IJupyterGISModel,
): Promise<IDetectedLayer> {
  const raster: IDetectedLayer = {
    sourceType: 'RasterSource',
    layerType: 'RasterLayer',
    sourceData: { url },
  };
  const vector: IDetectedLayer = {
    sourceType: 'VectorTileSource',
    layerType: 'VectorTileLayer',
    sourceData: { url },
  };

  if (/\.(png|jpe?g|webp)\b/i.test(url)) {
    return raster;
  }
  if (isVectorTileUrl(url)) {
    return vector;
  }

  let servesImages = false;
  const { longitude, latitude, zoom } = model.getOptions();
  try {
    await detectVectorTileLayers({
      url,
      view:
        longitude !== undefined && latitude !== undefined && zoom !== undefined
          ? { longitude, latitude, zoom }
          : undefined,
      fetchTile: async (tileUrl) => {
        const response = await fetch(await maybeProxied(tileUrl, model));
        servesImages ||= !!response.headers
          .get('Content-Type')
          ?.startsWith('image/');
        return response;
      },
    });
    return vector;
  } catch (error) {
    if (servesImages) {
      return raster;
    }
    throw error;
  }
}

/** The layers a WMS GetMap URL asks for. */
function getMapLayers(url: string): string | undefined {
  const params = new Map(
    [...new URL(url).searchParams].map(([key, value]) => [
      key.toLowerCase(),
      value,
    ]),
  );
  return params.get('request')?.toLowerCase() === 'getmap'
    ? params.get('layers')
    : undefined;
}

async function isWms(
  capabilitiesUrl: string,
  model: IJupyterGISModel,
): Promise<boolean> {
  const response = await fetch(await maybeProxied(capabilitiesUrl, model));
  return /<(WMS_Capabilities|WMT_MS_Capabilities)/.test(
    await readStart(response),
  );
}

/**
 * Work out which layers a URL, or a file path relative to the document, holds.
 *
 * @param file - the content of the file, when it is not uploaded yet.
 */
export async function detectLayerType(
  location: string,
  model: IJupyterGISModel,
  file?: File,
): Promise<IDetectedLayer[]> {
  if (isTileUrl(location)) {
    return [await detectTiles(location, model)];
  }

  const remote = isRemote(location);
  const wmsLayers = remote && getMapLayers(location);
  if (wmsLayers) {
    return [
      {
        sourceType: 'WmsTileSource',
        layerType: 'RasterLayer',
        sourceData: {
          url: wmsConnectUrls(location).root,
          params: { layers: wmsLayers },
        },
      },
    ];
  }

  let status = 200;
  let head: string;
  if (remote) {
    const response = await fetch(await maybeProxied(location, model)).catch(
      () => {
        throw new Error(
          'Could not reach this URL. The site may be down, or it may not let other sites read it.',
        );
      },
    );
    status = response.status;
    head = response.ok ? await readStart(response) : '';
  } else if (file) {
    head = await readStart(new Response(file.slice(0, HEAD_SIZE)));
  } else {
    head = await readLocalHead(location, model);
  }

  const format = FORMATS.find(({ matches }) => matches(head));
  if (format) {
    if (format.remoteOnly && !remote) {
      throw new Error('PMTiles can only be added from a URL.');
    }
    return format.layers.map(([sourceType, layerType]) => ({
      sourceType,
      layerType,
      sourceData: format.sourceData(location),
    }));
  }

  if (remote) {
    const { root, capabilitiesUrl } = wmsConnectUrls(location);
    const [zarr, wms] = await Promise.all([
      analyzeZarrStore(location).then(
        () => true,
        () => false,
      ),
      isWms(capabilitiesUrl, model).catch(() => false),
    ]);

    if (zarr) {
      return [
        {
          sourceType: 'GeoZarrSource',
          layerType: 'GeoZarrLayer',
          sourceData: { url: location, bands: [] },
        },
      ];
    }
    if (wms) {
      return [
        {
          sourceType: 'WmsTileSource',
          layerType: 'RasterLayer',
          sourceData: { url: root },
        },
      ];
    }
    if (status === 401 || status === 403) {
      throw new Error(
        `The server answered ${status}. The site or the CORS proxy needs a login.`,
      );
    }
    if (status !== 200) {
      throw new Error(`The server answered ${status} for this URL.`);
    }
    throw new Error('No map data found at this URL.');
  }

  throw new Error(`JupyterGIS cannot read ${location}.`);
}
