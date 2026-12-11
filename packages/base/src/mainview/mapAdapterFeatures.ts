import type {
  IJGISLayer,
  IJGISSource,
  IJupyterGISModel,
  LayerType,
  SourceType,
  IMapAdapterType,
  IVectorTileSource,
} from '@jupytergis/schema';

import type { IJupyterGISMapAdapterRegistry } from './mapAdapterRegistry';

export interface IMapAdapterFeatures {
  readonly name: string;
  readonly sources: Readonly<Record<SourceType, boolean>>;
  readonly layers: Readonly<Record<LayerType, boolean>>;
  readonly drawTool: boolean;
  readonly storyMaps: boolean;
  readonly geolocation: boolean;
  readonly layerComparison: boolean;
  readonly heatmapSymbology: boolean;
  readonly clusterSymbology: boolean;
  readonly zoomRangeSymbology: boolean;
  readonly customProjections: boolean;
  readonly requiresVectorTileSourceLayer: boolean;
}

export const MAPLIBRE_FEATURES: IMapAdapterFeatures = {
  name: 'MapLibre',
  sources: {
    RasterSource: true,
    RasterDemSource: true,
    VectorTileSource: true,
    GeoJSONSource: true,
    ImageSource: true,
    ShapefileSource: true,
    GeoTiffSource: true,
    GeoZarrSource: false,
    GeoPackageVectorSource: false,
    GeoPackageRasterSource: false,
    GeoParquetSource: true,
    MarkerSource: true,
    WmsTileSource: true,
    OpenEOTileSource: true,
    FeatureStoreSource: false,
    PolygonSource: true,
  },
  layers: {
    RasterLayer: true,
    VectorLayer: true,
    VectorTileLayer: true,
    HillshadeLayer: true,
    TerrainLayer: true,
    StorySegmentLayer: true,
    ImageLayer: true,
    GeoTiffLayer: true,
    GeoZarrLayer: false,
    OpenEOTileLayer: true,
    StacLayer: false,
    PolygonLayer: true,
    GeoJsonLayer: true,
    ModelLayer: true,
  },
  drawTool: false,
  storyMaps: true,
  geolocation: false,
  layerComparison: false,
  heatmapSymbology: true,
  clusterSymbology: false,
  zoomRangeSymbology: false,
  customProjections: false,
  requiresVectorTileSourceLayer: true,
};

export const OPENLAYERS_FEATURES: IMapAdapterFeatures = {
  name: 'OpenLayers',
  sources: {
    RasterSource: true,
    RasterDemSource: true,
    VectorTileSource: true,
    GeoJSONSource: true,
    ImageSource: true,
    ShapefileSource: true,
    GeoTiffSource: true,
    GeoZarrSource: true,
    GeoPackageVectorSource: true,
    GeoPackageRasterSource: true,
    GeoParquetSource: true,
    MarkerSource: true,
    WmsTileSource: true,
    OpenEOTileSource: true,
    FeatureStoreSource: true,
    PolygonSource: false,
  },
  layers: {
    RasterLayer: true,
    VectorLayer: true,
    VectorTileLayer: true,
    HillshadeLayer: true,
    TerrainLayer: false,
    StorySegmentLayer: true,
    ImageLayer: true,
    GeoTiffLayer: true,
    GeoZarrLayer: true,
    OpenEOTileLayer: true,
    StacLayer: true,
    PolygonLayer: false,
    GeoJsonLayer: false,
    ModelLayer: false,
  },
  drawTool: true,
  geolocation: true,
  storyMaps: true,
  layerComparison: true,
  heatmapSymbology: true,
  clusterSymbology: true,
  zoomRangeSymbology: true,
  customProjections: true,
  requiresVectorTileSourceLayer: false,
};

/**
 * Get the unsupported reason for a layer or source.
 */
export function getUnsupportedReason(
  features: IMapAdapterFeatures,
  layer: IJGISLayer,
  source?: IJGISSource,
): string | undefined {
  if (!features.layers[layer.type]) {
    return `${features.name} does not support ${layer.type} layers.`;
  }

  if (source && !features.sources[source.type]) {
    return `${features.name} does not support ${source.type} sources.`;
  }

  if (
    features.requiresVectorTileSourceLayer &&
    layer.type === 'VectorTileLayer' &&
    source?.type === 'VectorTileSource' &&
    !(source.parameters as IVectorTileSource)?.sourceLayer
  ) {
    return `${features.name} needs a source layer name to draw vector tiles. Set "Source layer" on the vector tile source.`;
  }

  return undefined;
}

interface ILayerEntry {
  label: string;
  layer: LayerType;
  /** Omitted for layers that have no source of their own (e.g. STAC). */
  source?: SourceType;
}

const LAYER_ENTRIES: ILayerEntry[] = [
  // Raster
  { label: 'Raster tiles', layer: 'RasterLayer', source: 'RasterSource' },
  { label: 'WMS', layer: 'RasterLayer', source: 'WmsTileSource' },
  { label: 'Hillshade', layer: 'HillshadeLayer', source: 'RasterDemSource' },
  { label: '3D terrain', layer: 'TerrainLayer', source: 'RasterDemSource' },
  { label: 'Image', layer: 'ImageLayer', source: 'ImageSource' },
  { label: 'GeoTIFF', layer: 'GeoTiffLayer', source: 'GeoTiffSource' },
  { label: 'GeoZarr', layer: 'GeoZarrLayer', source: 'GeoZarrSource' },
  {
    label: 'GeoPackage (raster)',
    layer: 'RasterLayer',
    source: 'GeoPackageRasterSource',
  },
  { label: 'OpenEO', layer: 'OpenEOTileLayer', source: 'OpenEOTileSource' },
  { label: 'STAC', layer: 'StacLayer' },
  // Vector
  {
    label: 'Vector tiles',
    layer: 'VectorTileLayer',
    source: 'VectorTileSource',
  },
  { label: 'GeoJSON', layer: 'VectorLayer', source: 'GeoJSONSource' },
  { label: 'Shapefile', layer: 'VectorLayer', source: 'ShapefileSource' },
  { label: 'GeoParquet', layer: 'VectorLayer', source: 'GeoParquetSource' },
  {
    label: 'GeoPackage (vector)',
    layer: 'VectorLayer',
    source: 'GeoPackageVectorSource',
  },
  {
    label: 'Feature store',
    layer: 'VectorLayer',
    source: 'FeatureStoreSource',
  },
  { label: 'Polygons', layer: 'PolygonLayer', source: 'PolygonSource' },
  {
    label: 'GeoJSON (Deck.gl)',
    layer: 'GeoJsonLayer',
    source: 'GeoJSONSource',
  },
  { label: '3D Model (glTF)', layer: 'ModelLayer', source: 'GeoJSONSource' },
];

type ToolKey =
  | 'drawTool'
  | 'storyMaps'
  | 'layerComparison'
  | 'geolocation'
  | 'customProjections';

const TOOL_LABELS: Record<ToolKey, string> = {
  drawTool: 'Drawing tools',
  storyMaps: 'Story maps',
  layerComparison: 'Layer swipe comparison',
  geolocation: 'Geolocation',
  customProjections: 'Custom projections',
} as const;

type SymbologyKey =
  | 'heatmapSymbology'
  | 'clusterSymbology'
  | 'zoomRangeSymbology';

const SYMBOLOGY_LABELS: Record<SymbologyKey, string> = {
  heatmapSymbology: 'Heatmap (KDE)',
  clusterSymbology: 'Point Clustring',
  zoomRangeSymbology: 'Zoom range conditions',
};

export interface ISupportRow {
  label: string;
  support: Record<IMapAdapterType, boolean>;
}

export interface ISupportGroup {
  title: string;
  rows: ISupportRow[];
}

/** Rows for the "compare renderers" table, built from the registered renderers. */
export function getSupportTable(
  registry: IJupyterGISMapAdapterRegistry,
): ISupportGroup[] {
  const renderers = registry.types().flatMap((type) => {
    const features = registry.get(type)?.features;
    return features ? [{ type, features }] : [];
  });

  const row = (
    label: string,
    pick: (features: IMapAdapterFeatures) => boolean,
  ): ISupportRow => ({
    label,
    support: Object.fromEntries(
      renderers.map(({ type, features }) => [type, pick(features)]),
    ) as Record<IMapAdapterType, boolean>,
  });

  return [
    {
      title: 'Layers',
      rows: LAYER_ENTRIES.map(({ label, layer, source }) =>
        row(
          label,
          (f) => f.layers[layer] && (source === undefined || f.sources[source]),
        ),
      ),
    },
    {
      title: 'Tools',
      rows: (Object.keys(TOOL_LABELS) as ToolKey[]).map((key) =>
        row(TOOL_LABELS[key], (f) => f[key]),
      ),
    },
    {
      title: 'Symbology',
      rows: (Object.keys(SYMBOLOGY_LABELS) as SymbologyKey[]).map((key) =>
        row(SYMBOLOGY_LABELS[key], (f) => f[key]),
      ),
    },
  ];
}

/** Layers in the document that `target` would not be able to render. */
export function getLayersUnsupportedBy(
  model: IJupyterGISModel,
  target: IMapAdapterType,
  registry: IJupyterGISMapAdapterRegistry,
): Array<{ id: string; name: string; reason: string }> {
  const features = registry.get(target)?.features;
  if (!features) {
    return [];
  }
  const skipped: Array<{ id: string; name: string; reason: string }> = [];

  for (const [id, layer] of Object.entries(model.getLayers())) {
    const sourceId = (layer.parameters as { source?: string } | undefined)
      ?.source;
    const source = sourceId ? model.getSource(sourceId) : undefined;
    const reason = getUnsupportedReason(features, layer, source);
    if (reason) {
      skipped.push({ id, name: layer.name, reason });
    }
  }

  return skipped;
}
