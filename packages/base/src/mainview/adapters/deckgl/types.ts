import type { Table } from 'apache-arrow';

export type GeoArrowGeometry =
  | 'point'
  | 'linestring'
  | 'polygon'
  | 'multipoint'
  | 'multilinestring'
  | 'multipolygon';

export interface INativeParquetSource {
  table: Table;
  geometryColumn: string;
  geometryType: GeoArrowGeometry;
  bbox?: number[];
}
