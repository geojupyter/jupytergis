import type { GeoPackageTileRetriever } from '@ngageoint/geopackage';
import type { GetResourceResponse, RequestParameters } from 'maplibre-gl';

const PROTOCOL = 'gpkg://';

const retrievers = new Map<string, GeoPackageTileRetriever>();

/** The MapLibre tiles url of a GeoPackage tile table. */
export function geoPackageTilesUrl(
  sourceId: string,
  retriever: GeoPackageTileRetriever,
): string {
  retrievers.set(sourceId, retriever);
  return `${PROTOCOL}${encodeURIComponent(sourceId)}/{z}/{x}/{y}`;
}

export function removeGeoPackageTiles(sourceId: string): void {
  retrievers.delete(sourceId);
}

export async function geoPackageProtocol(
  params: RequestParameters,
): Promise<GetResourceResponse<HTMLImageElement | ArrayBuffer>> {
  const [encodedId, z, x, y] = params.url.slice(PROTOCOL.length).split('/');
  const sourceId = decodeURIComponent(encodedId);
  const retriever = retrievers.get(sourceId);
  if (!retriever) {
    throw new Error(`No GeoPackage tiles for source "${sourceId}".`);
  }

  const dataUrl: string | null = await retriever.getTile(+x, +y, +z);
  if (!dataUrl) {
    return { data: new ArrayBuffer(0) };
  }

  const image = new Image();
  image.src = dataUrl;
  await image.decode();
  return { data: image };
}
