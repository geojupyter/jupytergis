import { Table, tableFromIPC } from 'apache-arrow';

export const NATIVE_GEOPARQUET_ERROR =
  'Native GeoArrow Parquet is only rendered in the MapLibre view.';

export type GeoArrowGeometry =
  | 'point'
  | 'linestring'
  | 'polygon'
  | 'multipoint'
  | 'multilinestring'
  | 'multipolygon';

export type GeoArrowFamily = 'point' | 'line' | 'polygon';

export type GeoParquetKind =
  | { kind: 'wkb'; geometryColumn: string }
  | {
      kind: 'native';
      geometryColumn: string;
      geometryType: GeoArrowGeometry;
      bbox?: number[];
    };

export interface INativeParquetSource {
  table: Table;
  geometryColumn: string;
  geometryType: GeoArrowGeometry;
  bbox?: number[];
}

const NATIVE_ENCODINGS = new Set<string>([
  'point',
  'linestring',
  'polygon',
  'multipoint',
  'multilinestring',
  'multipolygon',
]);

/** Scatter / path / polygon layer for a native GeoArrow type. */
export function geometryFamily(geometryType: GeoArrowGeometry): GeoArrowFamily {
  if (geometryType === 'point' || geometryType === 'multipoint') {
    return 'point';
  }

  if (geometryType === 'linestring' || geometryType === 'multilinestring') {
    return 'line';
  }

  return 'polygon';
}

/**
 * Native when GeoParquet `encoding` is a GeoArrow geometry name.
 * Everything else uses the existing hyparquet GeoJSON path.
 */
export function classifyGeoParquet(metadata: {
  key_value_metadata?: { key: string; value?: string }[];
}): GeoParquetKind {
  const geo = readGeoMetadata(metadata.key_value_metadata);
  const geometryColumn = geo?.primary_column || 'geometry';
  const column = geo?.columns?.[geometryColumn];
  const encoding = column?.encoding;

  if (encoding && NATIVE_ENCODINGS.has(encoding)) {
    return {
      kind: 'native',
      geometryColumn,
      geometryType: encoding as GeoArrowGeometry,
      bbox: readBbox(column?.bbox),
    };
  }

  return { kind: 'wkb', geometryColumn };
}

export async function classifyGeoParquetBytes(
  bytes: ArrayBuffer | Uint8Array,
): Promise<GeoParquetKind> {
  const { parquetMetadata } = await import('hyparquet');

  return classifyGeoParquet(parquetMetadata(bytes));
}

type FeatureCollection = {
  type: 'FeatureCollection';
  features: {
    type: 'Feature';
    geometry: unknown;
    properties: Record<string, unknown>;
  }[];
};

/** hyparquet → GeoJSON. Caller must already know the file is WKB. */
export async function readWkbParquetFeatureCollection(
  bytes: ArrayBuffer,
): Promise<FeatureCollection> {
  const [{ parquetReadObjects }, { compressors }] = await Promise.all([
    import('hyparquet'),
    import('hyparquet-compressors'),
  ]);
  const rows = await parquetReadObjects({ file: bytes, compressors });

  return {
    type: 'FeatureCollection',
    features: rows.map(({ geometry, ...properties }) => ({
      type: 'Feature',
      geometry,
      properties,
    })),
  };
}

/**
 * Load a WKB GeoParquet file the way loadFile always did.
 * Native GeoArrow files throw so OpenLayers does not try to read them.
 */
export async function loadGeoParquetFeatureCollection(
  bytes: ArrayBuffer,
): Promise<FeatureCollection> {
  const kind = await classifyGeoParquetBytes(bytes);
  if (kind.kind === 'native') {
    throw new Error(NATIVE_GEOPARQUET_ERROR);
  }

  return readWkbParquetFeatureCollection(bytes);
}

/** Attribute columns for symbology: scalars from every non-geometry field. */
export function collectArrowFeatureProperties(
  source: INativeParquetSource,
): Record<string, Set<unknown>> {
  const result: Record<string, Set<unknown>> = {};

  for (const field of source.table.schema.fields) {
    if (field.name === source.geometryColumn) {
      continue;
    }

    const column = source.table.getChild(field.name);
    if (!column) {
      continue;
    }

    const values = new Set<unknown>();
    for (let index = 0; index < column.length; index++) {
      const value = column.get(index);
      if (value === null || value === undefined) {
        continue;
      }

      if (typeof value === 'bigint') {
        values.add(Number(value));
      } else if (
        typeof value === 'string' ||
        typeof value === 'number' ||
        typeof value === 'boolean'
      ) {
        values.add(value);
      }
    }

    if (values.size > 0) {
      result[field.name] = values;
    }
  }

  return result;
}

/** Read a native GeoParquet file into an Arrow table. */
export async function loadNativeParquet(
  bytes: ArrayBuffer,
  kind: Extract<GeoParquetKind, { kind: 'native' }>,
): Promise<INativeParquetSource> {
  const table = await readParquetTable(bytes);

  return {
    table,
    geometryColumn: kind.geometryColumn,
    geometryType: kind.geometryType,
    bbox: kind.bbox,
  };
}

/** GeoParquet footer bbox when present; no coordinate scan fallback. */
export function extentFromNativeParquet(
  source: INativeParquetSource,
): number[] | undefined {
  return source.bbox;
}

function readGeoMetadata(pairs: { key: string; value?: string }[] | undefined):
  | {
      primary_column?: string;
      columns?: Record<string, { encoding?: string; bbox?: unknown }>;
    }
  | undefined {
  const raw = pairs?.find((pair) => pair.key === 'geo')?.value;
  if (!raw) {
    return undefined;
  }

  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

function readBbox(bbox: unknown): number[] | undefined {
  if (
    Array.isArray(bbox) &&
    bbox.length >= 4 &&
    bbox
      .slice(0, 4)
      .every((value) => typeof value === 'number' && Number.isFinite(value))
  ) {
    return bbox.slice(0, 4);
  }

  return undefined;
}

async function readParquetTable(bytes: ArrayBuffer): Promise<Table> {
  const { readParquet } = await import('parquet-wasm/bundler');
  const wasmTable = readParquet(new Uint8Array(bytes));

  return tableFromIPC(wasmTable.intoIPCStream());
}
