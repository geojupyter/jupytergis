import { RecordBatch, Schema, Table, tableFromIPC } from 'apache-arrow';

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
    };

export interface INativeParquetSource {
  table: Table;
  geometryColumn: string;
  geometryType: GeoArrowGeometry;
}

const NATIVE_ENCODINGS = new Set<string>([
  'point',
  'linestring',
  'polygon',
  'multipoint',
  'multilinestring',
  'multipolygon',
]);

const GEOARROW_EXTENSION: Record<GeoArrowGeometry, string> = {
  point: 'geoarrow.point',
  linestring: 'geoarrow.linestring',
  polygon: 'geoarrow.polygon',
  multipoint: 'geoarrow.multipoint',
  multilinestring: 'geoarrow.multilinestring',
  multipolygon: 'geoarrow.multipolygon',
};

const EXTENSION_KEY = 'ARROW:extension:name';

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
  const encoding = geo?.columns?.[geometryColumn]?.encoding;

  if (encoding && NATIVE_ENCODINGS.has(encoding)) {
    return {
      kind: 'native',
      geometryColumn,
      geometryType: encoding as GeoArrowGeometry,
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

/** Read a native GeoParquet file and stamp the GeoArrow extension if needed. */
export async function loadNativeParquet(
  bytes: ArrayBuffer,
  kind: Extract<GeoParquetKind, { kind: 'native' }>,
): Promise<INativeParquetSource> {
  const table = await readParquetTable(bytes);

  return {
    table: stampExtension(
      table,
      kind.geometryColumn,
      GEOARROW_EXTENSION[kind.geometryType],
    ),
    geometryColumn: kind.geometryColumn,
    geometryType: kind.geometryType,
  };
}

function readGeoMetadata(pairs: { key: string; value?: string }[] | undefined):
  | {
      primary_column?: string;
      columns?: Record<string, { encoding?: string }>;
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

function stampExtension(
  table: Table,
  column: string,
  extension: string,
): Table {
  const index = table.schema.fields.findIndex((field) => field.name === column);
  if (index < 0) {
    return table;
  }

  const field = table.schema.fields[index];
  if (field.metadata.get(EXTENSION_KEY)) {
    return table;
  }

  const metadata = new Map(field.metadata);
  metadata.set(EXTENSION_KEY, extension);
  const fields = table.schema.fields.map((item, fieldIndex) =>
    fieldIndex === index ? item.clone({ metadata }) : item,
  );
  const schema = new Schema(fields, table.schema.metadata);
  const batches = table.batches.map(
    (batch) => new RecordBatch(schema, batch.data),
  );

  return new Table(batches);
}
