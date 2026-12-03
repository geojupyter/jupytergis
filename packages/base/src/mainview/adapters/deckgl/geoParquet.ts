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

let parquetReady: Promise<void> | undefined;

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

/**
 * Load a WKB GeoParquet file the way loadFile always did.
 * Native GeoArrow files throw so OpenLayers does not try to read them.
 */
export async function loadGeoParquetFeatureCollection(
  bytes: ArrayBuffer,
): Promise<{
  type: 'FeatureCollection';
  features: {
    type: 'Feature';
    geometry: unknown;
    properties: Record<string, unknown>;
  }[];
}> {
  const kind = await classifyGeoParquetBytes(bytes);
  if (kind.kind === 'native') {
    throw new Error(NATIVE_GEOPARQUET_ERROR);
  }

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
    bbox:
      kind.bbox ??
      extentFromNativeParquet({
        table,
        geometryColumn: kind.geometryColumn,
        geometryType: kind.geometryType,
      }),
  };
}

/** Footer bbox, or min/max of geometry coordinates. */
export function extentFromNativeParquet(
  source: INativeParquetSource,
): number[] | undefined {
  if (isExtent(source.bbox)) {
    return source.bbox.slice(0, 4);
  }

  const vector = source.table.getChild(source.geometryColumn);
  if (!vector) {
    return undefined;
  }

  let bounds: number[] | undefined;
  for (const chunk of vector.data) {
    bounds = mergeBounds(bounds, boundsFromData(chunk as IArrowData));
  }

  return isExtent(bounds) ? bounds : undefined;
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
  if (Array.isArray(bbox) && isExtent(bbox)) {
    return bbox.slice(0, 4);
  }

  return undefined;
}

function isExtent(values: unknown[] | undefined): values is number[] {
  return (
    !!values &&
    values.length >= 4 &&
    values
      .slice(0, 4)
      .every((value) => typeof value === 'number' && Number.isFinite(value))
  );
}

interface IArrowData {
  type?: {
    children?: { name: string }[];
    listSize?: number;
  };
  children?: IArrowData[];
  values?: ArrayLike<number>;
  length?: number;
  offset?: number;
}

function boundsFromData(data: IArrowData): number[] | undefined {
  const names = data.type?.children?.map((child) => child.name) ?? [];
  if (names.includes('x') && names.includes('y')) {
    return pairBounds(childData(data, 'x'), childData(data, 'y'));
  }

  const listSize = data.type?.listSize;
  const values = data.children?.[0];
  if (typeof listSize === 'number' && listSize >= 2 && values?.values) {
    return interleavedBounds(values, listSize);
  }

  if (data.children?.length) {
    return boundsFromData(data.children[0]);
  }

  return undefined;
}

function childData(data: IArrowData, name: string): IArrowData | undefined {
  const index =
    data.type?.children?.findIndex((child) => child.name === name) ?? -1;

  return index < 0 ? undefined : data.children?.[index];
}

function pairBounds(
  x: IArrowData | undefined,
  y: IArrowData | undefined,
): number[] | undefined {
  const xs = scan(x);
  const ys = scan(y);
  if (!xs || !ys) {
    return undefined;
  }

  return [xs.min, ys.min, xs.max, ys.max];
}

function interleavedBounds(
  data: IArrowData,
  listSize: number,
): number[] | undefined {
  const values = data.values;
  if (!values) {
    return undefined;
  }

  const offset = data.offset ?? 0;
  const length = data.length ?? values.length;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let seen = false;
  const count = Math.floor(length / listSize);
  for (let index = 0; index < count; index++) {
    const x = values[offset + index * listSize];
    const y = values[offset + index * listSize + 1];
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      continue;
    }

    seen = true;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }

  return seen ? [minX, minY, maxX, maxY] : undefined;
}

function scan(
  data: IArrowData | undefined,
): { min: number; max: number } | undefined {
  const values = data?.values;
  if (!values) {
    return undefined;
  }

  const offset = data.offset ?? 0;
  const length = data.length ?? values.length;
  let min = Infinity;
  let max = -Infinity;
  let seen = false;
  for (let index = 0; index < length; index++) {
    const value = values[offset + index];
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      continue;
    }

    seen = true;
    min = Math.min(min, value);
    max = Math.max(max, value);
  }

  return seen ? { min, max } : undefined;
}

function mergeBounds(
  left: number[] | undefined,
  right: number[] | undefined,
): number[] | undefined {
  if (!left) {
    return right;
  }

  if (!right) {
    return left;
  }

  return [
    Math.min(left[0], right[0]),
    Math.min(left[1], right[1]),
    Math.max(left[2], right[2]),
    Math.max(left[3], right[3]),
  ];
}

async function readParquetTable(bytes: ArrayBuffer): Promise<Table> {
  const parquet = await import('parquet-wasm/esm');
  if (!parquetReady) {
    const wasmFile = await import('parquet-wasm/esm/parquet_wasm_bg.wasm');
    parquetReady = parquet
      .default(wasmFile.default)
      .then(() => undefined)
      .catch((error: unknown) => {
        parquetReady = undefined;
        throw error;
      });
  }

  await parquetReady;
  const wasmTable = parquet.readParquet(new Uint8Array(bytes));

  return tableFromIPC(wasmTable.intoIPCStream());
}
