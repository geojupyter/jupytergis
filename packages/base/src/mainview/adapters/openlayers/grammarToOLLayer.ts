/**
 * Grammar → OL layer compiler.
 *
 * grammarToOLLayer compiles an IGrammarSymbologyState into a single OL layer:
 *
 *   • one non-KDE grammar layer  → VectorImageLayer (over a Cluster
 *     source when the layer carries a cluster transform)
 *   • one KDE grammar layer      → HeatmapLayer
 *   • multiple grammar layers    → LayerGroup containing the above
 *
 * All multi-layer and transform decisions are encapsulated here; callers
 * treat the result as an opaque OL Layer.
 */

import {
  IGrammarLayer,
  IGrammarSymbologyState,
  IJGISLayer,
  IKDETransform,
} from '@jupytergis/schema';
import Feature, { FeatureLike } from 'ol/Feature';
import type Point from 'ol/geom/Point';
import {
  Heatmap as HeatmapLayer,
  Layer,
  VectorImage as VectorImageLayer,
  WebGLTile as WebGLTileLayer,
} from 'ol/layer';
import LayerGroup from 'ol/layer/Group';
import { Vector as VectorSource } from 'ol/source';
import ClusterSource from 'ol/source/Cluster';
import DataTileSource from 'ol/source/DataTile';
import { Rule } from 'ol/style/flat';

import { findTransform } from '@/src/features/layers/symbology/clusterFields';
import {
  DEFAULT_HEATMAP_GRADIENT,
  extractHeatmapGradient,
} from '@/src/features/layers/symbology/heatmapGradient';
import { DEFAULT_FLAT_STYLE } from '@/src/features/layers/symbology/styleBuilder';
import {
  compileLayerFilters,
  LayerFilterExpression,
} from '@/src/mainview/utils/layerFilters';

import { grammarToOLStyle } from './grammarToOLStyle';

type RasterTileSource = DataTileSource & { bandCount?: number };

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Compile a Grammar symbology state into a single OL layer.
 *
 * Raster layers (GeoTiff/GeoZarr): each grammar layer → WebGLTile (pixel-color
 *   encoding → color style), band_N fields → ['band', N] expressions.
 * Any other layer: KDE → HeatmapLayer, cluster → VectorImageLayer over a
 * Cluster source, anything else → VectorImageLayer over the base source.
 *
 * When the state contains multiple grammar layers a LayerGroup is returned;
 * otherwise the appropriate single layer type is returned directly.
 *
 * `layerId` is the OL declutter group every compiled sub-layer joins when the
 * layer has declutter on. OL reads any truthy value as a group *name*, hence
 * the layer id rather than `true`, which would pool every decluttered layer in
 * the map into one group and make them hide each other's symbols.
 */
// ---------------------------------------------------------------------------
// Clustering
// ---------------------------------------------------------------------------

/** MapLibre-style count abbreviation: 999 → '999', 1500 → '1.5k'. */
export function abbreviateClusterCount(clusterCount: number): string {
  if (clusterCount < 1000) {
    return `${clusterCount}`;
  }
  if (clusterCount < 1000000) {
    return `${Number((clusterCount / 1000).toFixed(1))}k`;
  }
  return `${Number((clusterCount / 1000000).toFixed(1))}M`;
}

/**
 * Build the render feature for one cluster. Lone points keep their source
 * properties (matching MapLibre, where unclustered points pass through), and
 * count properties are set only on multi-feature clusters so `['has',
 * 'point_count']` guards and missing-value fallbacks behave as they do
 * under MapLibre.
 */
export function createClusterFeature(
  clusterPoint: Point,
  clusterFeatures: FeatureLike[],
): Feature {
  const clusterFeature = new Feature({ geometry: clusterPoint });
  const [onlyFeature] = clusterFeatures;
  if (clusterFeatures.length === 1 && onlyFeature) {
    const { geometry: _memberGeometry, ...memberProperties } =
      onlyFeature.getProperties();
    for (const [propertyName, propertyValue] of Object.entries(
      memberProperties,
    )) {
      clusterFeature.set(propertyName, propertyValue);
    }
  }
  clusterFeature.set('features', clusterFeatures);

  if (clusterFeatures.length > 1) {
    clusterFeature.set('point_count', clusterFeatures.length);
    clusterFeature.set(
      'point_count_abbreviated',
      abbreviateClusterCount(clusterFeatures.length),
    );
  }

  return clusterFeature;
}

/** Points-only clustering: other geometries are not considered for clustering. */
function clusterGeometryFunction(feature: FeatureLike): Point | null {
  const geometry = feature.getGeometry();

  return geometry?.getType() === 'Point' ? (geometry as Point) : null;
}

/**
 * One Cluster source per (base source, radius), cached for the base source's
 * lifetime. Grammar layers are recompiled on every symbology change, and an
 * uncached Cluster would leak a change listener on the shared base source.
 */
const clusterSourceCache = new WeakMap<
  VectorSource,
  Map<number, ClusterSource>
>();

function clusterSourceFor(
  source: VectorSource,
  clusterRadius: number,
): ClusterSource {
  let sourcesByRadius = clusterSourceCache.get(source);

  if (!sourcesByRadius) {
    sourcesByRadius = new Map();
    clusterSourceCache.set(source, sourcesByRadius);
  }
  let clusterSource = sourcesByRadius.get(clusterRadius);

  if (!clusterSource) {
    clusterSource = new ClusterSource({
      source,
      distance: clusterRadius,
      geometryFunction: clusterGeometryFunction,
      createCluster: createClusterFeature,
    });
    sourcesByRadius.set(clusterRadius, clusterSource);
  }

  return clusterSource;
}

export function grammarToOLLayer({
  layer,
  layerId,
  source,
  featureValues = [],
  className,
  resolutionForZoom,
}: {
  layer: IJGISLayer;
  layerId: string;
  source: VectorSource | RasterTileSource;
  featureValues?: unknown[];
  className?: string;
  resolutionForZoom?: (zoom: number) => number;
}): Layer | LayerGroup {
  const parameters = layer.parameters ?? {};
  const state = (parameters.symbologyState ?? {}) as IGrammarSymbologyState;
  const opacity = parameters.opacity ?? 1;
  const visible = layer.visible ?? true;
  const isRaster =
    layer.type === 'GeoTiffLayer' ||
    layer.type === 'GeoZarrLayer' ||
    layer.type === 'OpenEOTileLayer';
  const declutter = parameters.declutter ? layerId : false;
  const grammarLayers = state.layers ?? [];
  const filter = compileLayerFilters(layer.filters);

  if (isRaster) {
    const subLayers = grammarLayers.map((grammarLayer) =>
      compileRasterLayer(
        grammarLayer,
        source as RasterTileSource,
        opacity,
        visible,
        featureValues,
        className,
      ),
    );
    if (subLayers.length === 1) {
      return subLayers[0];
    }
    // Empty or multi-layer: wrap in a group (empty group renders nothing).
    // OL renders the last array entry on top, but the UI lists grammar
    // layers top-to-bottom with "top of the list" meaning "on top of the
    // map" (matching the regular layer panel), so reverse before grouping.
    return new LayerGroup({
      opacity,
      visible,
      layers: [...subLayers].reverse(),
    });
  }

  if (grammarLayers.length === 0) {
    // No grammar layers defined yet — return an empty vector layer so the map
    // has a valid layer object to call setVisible/setOpacity on.
    return new VectorImageLayer({
      opacity,
      visible,
      source: source as VectorSource,
      className,
      ...(filter ? { style: [{ style: DEFAULT_FLAT_STYLE, filter }] } : {}),
    });
  }

  const subLayers = grammarLayers.map((grammarLayer) =>
    compileGrammarLayer(
      grammarLayer,
      source as VectorSource,
      opacity,
      visible,
      featureValues,
      className,
      declutter,
      resolutionForZoom,
      filter,
    ),
  );

  if (subLayers.length === 1) {
    return subLayers[0];
  }

  // OL renders the last array entry on top, but the UI lists grammar layers
  // top-to-bottom with "top of the list" meaning "on top of the map"
  // (matching the regular layer panel), so reverse before grouping.
  return new LayerGroup({ opacity, visible, layers: [...subLayers].reverse() });
}

// ---------------------------------------------------------------------------
// Per grammar-layer compilation
// ---------------------------------------------------------------------------

function compileGrammarLayer(
  grammarLayer: IGrammarLayer,
  source: VectorSource,
  opacity: number,
  visible: boolean,
  featureValues: unknown[],
  className: string | undefined,
  declutter: string | false,
  resolutionForZoom?: (zoom: number) => number,
  filter?: LayerFilterExpression,
): VectorImageLayer | HeatmapLayer {
  const kdeTransform = findTransform(grammarLayer.preprocess, 'kde');

  if (kdeTransform) {
    return compileKDELayer(
      grammarLayer,
      kdeTransform,
      source,
      opacity,
      visible,
      className,
      filter,
    );
  }

  const clusterTransform = findTransform(grammarLayer.preprocess, 'cluster');

  // Clustering wraps the base source in an OL Cluster source; wrapping a
  // non-vector source is not possible, so those stay unclustered (as in
  // the MapLibre adapter's vector-tile fallback).
  const effectiveSource =
    clusterTransform && source instanceof VectorSource
      ? clusterSourceFor(source, clusterTransform.radius)
      : source;

  return compileVectorLayer(
    grammarLayer,
    effectiveSource,
    opacity,
    visible,
    featureValues,
    className,
    declutter,
    resolutionForZoom,
    filter,
  );
}

// ---------------------------------------------------------------------------
// Raster → WebGLTileLayer
// ---------------------------------------------------------------------------

/**
 * Compile a single Grammar layer to an OL WebGLTile layer.
 * The pixel-color encoding of the compiled style becomes the WebGL tile
 * `color` expression. band_N fields compile to ['band', N] in the style
 * compiler; normalized GeoTIFF bands cover [0, 1] so featureValues [0, 1]
 * produces sensible colorRamp stops by default.
 */
function compileRasterLayer(
  grammarLayer: IGrammarLayer,
  source: RasterTileSource,
  opacity: number,
  visible: boolean,
  featureValues: unknown[],
  className?: string,
): WebGLTileLayer {
  const singleLayerState: IGrammarSymbologyState = {
    layers: [grammarLayer],
  };
  // Use [0, 1] as fallback values so colorRamp stops span the normalized
  // band range when no explicit featureValues are provided.
  const values = featureValues.length > 0 ? featureValues : [0, 1];
  const flatStyle = grammarToOLStyle(singleLayerState, values);
  const colorExpr = flatStyle['pixel-color'];
  const bandCount = source.bandCount;

  if (!Array.isArray(colorExpr)) {
    // No symbology → return raw raster layer (no style)
    return new WebGLTileLayer({
      opacity,
      visible,
      source,
      className,
    });
  }

  // Apply alpha masking to the raster
  const finalExpr = [
    'case',
    ['==', ['band', bandCount], 0],
    ['color', 0, 0, 0, 0],
    colorExpr,
  ];

  return new WebGLTileLayer({
    opacity,
    visible,
    source,
    style: { color: finalExpr },
    className,
  });
}

// ---------------------------------------------------------------------------
// KDE → HeatmapLayer
// ---------------------------------------------------------------------------

function compileKDELayer(
  grammarLayer: IGrammarLayer,
  kdeTransform: IKDETransform,
  source: VectorSource,
  opacity: number,
  visible: boolean,
  className?: string,
  filter?: LayerFilterExpression,
): HeatmapLayer {
  const gradient =
    extractHeatmapGradient(grammarLayer.rules) ?? DEFAULT_HEATMAP_GRADIENT;
  const { weightField } = kdeTransform;

  return new HeatmapLayer({
    opacity,
    visible,
    source,
    className,
    blur: kdeTransform.blur ?? 15,
    radius: kdeTransform.radius ?? 10,
    gradient,
    // OL compiles this filter to GLSL float32, so epoch-ms values
    // (~1.7e12) lose about two minutes of precision at the window edges.
    ...(filter ? { filter } : {}),
    ...(weightField
      ? {
          weight: (feature: any) => {
            const val = feature.get(weightField);
            return typeof val === 'number' && isFinite(val) ? val : 1;
          },
        }
      : {}),
  });
}

// ---------------------------------------------------------------------------
// Non-KDE → VectorImageLayer
// ---------------------------------------------------------------------------

function compileVectorLayer(
  grammarLayer: IGrammarLayer,
  source: VectorSource,
  opacity: number,
  visible: boolean,
  featureValues: unknown[],
  className: string | undefined,
  declutter: string | false,
  resolutionForZoom?: (zoom: number) => number,
  filter?: LayerFilterExpression,
): VectorImageLayer {
  const singleLayerState: IGrammarSymbologyState = {
    layers: [grammarLayer],
  };
  const flatStyle = grammarToOLStyle(
    singleLayerState,
    featureValues,
    resolutionForZoom,
  );
  // If no rules produced output (e.g. empty rules list or all expressions dropped),
  // fall back to the default style so the layer is visible rather than invisible.
  const style =
    Object.keys(flatStyle).length === 0 ? DEFAULT_FLAT_STYLE : flatStyle;
  const rule: Rule = filter ? { style, filter } : { style };

  return new VectorImageLayer({
    opacity,
    visible,
    source,
    style: [rule],
    declutter,
    className,
  });
}
