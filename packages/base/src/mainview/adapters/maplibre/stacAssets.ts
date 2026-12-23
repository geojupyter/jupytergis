/**
 * Pure helpers for rendering the assets of a STAC item in the MapLibre adapter.
 *
 * A STAC item is a catalog entry, not a map format, so each asset has to be
 * classified by its media type before the adapter can pick a MapLibre source.
 * The media types mirror the ones ol-stac understands, so both renderers show
 * the same assets.
 */

export interface IStacAssetData {
  href: string;
  type?: string;
  roles?: string[];
  title?: string;
}

export interface IStacItemData {
  id?: string;
  bbox?: number[] | null;
  assets?: Record<string, IStacAssetData>;
}

export type StacAssetKind =
  | 'cog'
  | 'geojson'
  | 'image'
  | 'zarr'
  | 'unsupported';

/** [top left, top right, bottom right, bottom left] in lng/lat. */
export type StacImageCoordinates = [
  [number, number],
  [number, number],
  [number, number],
  [number, number],
];

const GEOTIFF_MEDIA_TYPES = new Set([
  'application/geotiff',
  'image/tiff; application=geotiff',
  'image/vnd.stac.geotiff',
  'image/tiff; application=geotiff; profile=cloud-optimized',
  'image/vnd.stac.geotiff; cloud-optimized=true',
]);

const GEOJSON_MEDIA_TYPES = new Set(['application/geo+json']);

const IMAGE_MEDIA_TYPES = new Set([
  'image/gif',
  'image/jpeg',
  'image/jpg',
  'image/apng',
  'image/png',
  'image/webp',
  'image/avif',
  'image/svg+xml',
]);

const ZARR_MEDIA_TYPE_PREFIXES = [
  'application/vnd.zarr',
  'application/vnd+zarr',
  'application/x-zarr',
];

function normalizeMediaType(mediaType?: string): string {
  return (mediaType ?? '').trim().toLowerCase();
}

/** Classifies a STAC asset by its media type. */
export function stacAssetKind(mediaType?: string): StacAssetKind {
  const normalized = normalizeMediaType(mediaType);

  if (GEOTIFF_MEDIA_TYPES.has(normalized)) {
    return 'cog';
  }
  if (GEOJSON_MEDIA_TYPES.has(normalized)) {
    return 'geojson';
  }
  if (IMAGE_MEDIA_TYPES.has(normalized)) {
    return 'image';
  }
  if (
    ZARR_MEDIA_TYPE_PREFIXES.some((prefix) => normalized.startsWith(prefix))
  ) {
    return 'zarr';
  }
  return 'unsupported';
}

/**
 * The item's assets as [key, asset] pairs, in the order they appear.
 *
 * The order matters: ol-stac stacks the asset layers in it, so the MapLibre
 * children follow it too (later assets draw on top).
 */
export function stacAssetEntries(
  item?: IStacItemData,
): Array<[string, IStacAssetData]> {
  return Object.entries(item?.assets ?? {}).filter(
    ([, asset]) => typeof asset?.href === 'string' && asset.href.length > 0,
  );
}

/** The MapLibre image-source coordinates for a STAC bbox, or undefined. */
export function stacImageCoordinates(
  bbox?: number[] | null,
): StacImageCoordinates | undefined {
  if (
    !Array.isArray(bbox) ||
    bbox.length !== 4 ||
    !bbox.every((value) => Number.isFinite(value))
  ) {
    return undefined;
  }

  const [west, south, east, north] = bbox;
  return [
    [west, north],
    [east, north],
    [east, south],
    [west, south],
  ];
}
