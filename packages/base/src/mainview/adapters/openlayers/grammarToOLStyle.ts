/**
 * Grammar → OL FlatStyle compiler.
 *
 * grammarToOLStyle(state) compiles an IGrammarSymbologyState into an OL
 * FlatStyle object ready to be applied to a VectorLayer or VectorTileLayer.
 *
 * Compilation steps:
 *   1. Expand rules into per-encoding entries (guard + expression).
 *   2. Build a case expression per encoding (top wins: conditional entries
 *      in listed order, the first unconditional entry as the else branch).
 *   3. Assemble sub-encodings (fill-red/green/blue/alpha) into a composite
 *      fill-color ['array', r, g, b, a] expression.
 */

import {
  ICategoricalScale,
  IColorMapScale,
  IMapping,
  IScalarScale,
  IGrammarSymbologyState,
  IPredicate,
  Encoding,
  RGBA,
  UInt8Encoding,
  UNormEncoding,
} from '@jupytergis/schema';
import { ExpressionValue } from 'ol/expr/expression';
import { py2vega } from 'py2vega-ts';
import { vega2ol } from 'vega2ol';

import {
  computeCategorizedColorStops,
  computeGraduatedColorStops,
  DEFAULT_CIRCLE_RADIUS,
  DEFAULT_FLAT_STYLE,
  STOP_NULL,
  STOP_UNDEFINED,
  SymbologyState,
} from '@/src/features/layers/symbology/styleBuilder';

// '$density' is the pseudo-field produced by a kde transform (KDE density raster).
// Encoding rules referencing it are compiled only when a kde transform is present;
// the actual OL HeatmapLayer instantiation happens outside this compiler.
export const DENSITY_FIELD = '$density';

// ---------------------------------------------------------------------------
// Field expression helpers
// ---------------------------------------------------------------------------

/**
 * Convert a field name to an OL expression.
 * band_N (raster pseudo-fields) → ['band', N]
 * everything else → ['get', field]
 */
function fieldExpr(field: string): ExpressionValue {
  const m = field.match(/^band_(\d+)$/);
  if (m) {
    return ['band', parseInt(m[1], 10)] as ExpressionValue;
  }
  return ['get', field];
}

/**
 * Read a feature property as a string, whatever type it is stored as.
 *
 * Missing and null values coalesce to the empty string, so they render no
 * label rather than break the style.
 */
function stringFieldExpr(field: string): ExpressionValue {
  return ['to-string', ['coalesce', fieldExpr(field), '']] as ExpressionValue;
}

/**
 * Metres per pixel at a web-map zoom level in Web Mercator (EPSG:3857, 256px
 * tiles), for callers that have no map view to ask.
 */
export function webMercatorResolutionForZoom(zoom: number): number {
  return 156543.03392804097 / Math.pow(2, zoom);
}

/** Band pseudo-fields always exist; vector feature properties may not. */
function fieldAlwaysPresent(field: string): boolean {
  return /^band_\d+$/.test(field) || field === DENSITY_FIELD;
}

function normalizeRasterBandFields(
  expression: ExpressionValue,
): ExpressionValue {
  if (!Array.isArray(expression)) {
    return expression;
  }

  if (expression[0] === 'get' && typeof expression[1] === 'string') {
    const match = expression[1].match(/^band_(\d+)$/);

    if (match) {
      return ['band', Number(match[1])] as ExpressionValue;
    }
  }

  return expression.map((value) =>
    Array.isArray(value)
      ? normalizeRasterBandFields(value as ExpressionValue)
      : value,
  ) as ExpressionValue;
}

// ---------------------------------------------------------------------------
// Types used internally during compilation
// ---------------------------------------------------------------------------

interface IEncodingEntry {
  guard?: ExpressionValue; // undefined = unconditional
  expr: ExpressionValue;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Compile a Grammar symbology state to an OL FlatStyle object.
 * Sub-encodings (fill-red/green/blue/alpha) are assembled into fill-color.
 *
 * @param featureValues  Feature attribute values for the rule field(s).
 *   Required for categorical and colorRamp scales so the compiler can
 *   enumerate unique values / compute classification breaks at render time,
 *   mirroring how buildVectorFlatStyle works.
 * @param resolutionForZoom  Turns a zoom guard into the view resolution it
 *   compares against. Pass the map view's getResolutionForZoom so the guard
 *   follows the document's projection.
 */
export function grammarToOLStyle(
  state: IGrammarSymbologyState,
  featureValues: unknown[] = [],
  resolutionForZoom: (zoom: number) => number = webMercatorResolutionForZoom,
): Record<string, ExpressionValue> {
  // Accumulate per-encoding entries from all layers and their rules.
  // Layers with a kde/cluster preprocess are handled at the renderer level;
  // this compiler only produces the flat-style for the vector portion.
  const accumulator = new Map<Encoding, IEncodingEntry[]>();

  // Guard: state.layers may be absent on legacy Grammar states that predate
  // the layers nesting (e.g. stored as { rules: [...] } without a layers wrapper).
  for (const layer of state.layers ?? []) {
    if (layer.preprocess?.some((t) => t.type === 'kde')) {
      // KDE layers are compiled separately by the renderer (HeatmapLayer).
      // Skip flat-style compilation for this layer.
      continue;
    }

    // Layer-level guard: compiled separately then AND-ed with the rule guard.
    const layerGuard =
      layer.when && layer.when.length > 0
        ? compileGuard(layer.when, layer.whenOp ?? 'all', resolutionForZoom)
        : undefined;

    for (const rule of layer.rules) {
      // Rule-level default; a mapping may name its own input instead, so that
      // channels of one rule can read different columns.
      const ruleField = rule.fields?.[0];
      const ruleGuard =
        rule.when && rule.when.length > 0
          ? compileGuard(rule.when, rule.whenOp ?? 'all', resolutionForZoom)
          : undefined;
      const guard =
        layerGuard && ruleGuard
          ? ['all', layerGuard, ruleGuard]
          : (layerGuard ?? ruleGuard);

      for (const mapping of rule.mappings) {
        // For now use the first field; multi-field assembly is handled via
        // sub-encoding mappings (pixel-red/green/blue) or expression scales.
        const field = mapping.fields?.[0] ?? ruleField;
        for (const encoding of mapping.encodings) {
          if (encoding === 'pixel-rgb') {
            // Virtual encoding: fan out to pixel-red/green/blue so assembleStyle
            // can compose them into ['color', r, g, b, a] with a separate alpha.
            for (const sub of [
              'pixel-red',
              'pixel-green',
              'pixel-blue',
            ] as Encoding[]) {
              const expr = compileMapping(field, mapping, featureValues, sub);
              const entries = accumulator.get(sub) ?? [];
              entries.push({ guard, expr });
              accumulator.set(sub, entries);
            }
          } else {
            // Compile per-encoding so sub-encodings (pixel-red/green/blue) can each
            // extract the correct component from a colorRamp or other color scale.
            const expr = compileMapping(
              field,
              mapping,
              featureValues,
              encoding,
            );
            const entries = accumulator.get(encoding) ?? [];
            entries.push({ guard, expr });
            accumulator.set(encoding, entries);
          }
        }
      }
    }
  }

  // Build per-encoding OL expressions.
  const encodingExprs = new Map<Encoding, ExpressionValue>();
  for (const [encoding, entries] of accumulator) {
    encodingExprs.set(encoding, buildEncodingExpr(entries, encoding));
  }

  // Assemble into the final style object, handling sub-encoding composition.
  return assembleStyle(encodingExprs);
}

// ---------------------------------------------------------------------------
// Feature-value extraction helper
// ---------------------------------------------------------------------------

/**
 * Extract the encoding field column from feature property rows.
 * colorMap and categorical scales take a single input field; this returns
 * all values for that field so the compiler can compute classification breaks.
 */
export function extractEncodingFieldValues(
  state: IGrammarSymbologyState,
  rows: Record<string, unknown>[],
): unknown[] {
  let field: string | undefined;
  for (const gl of state.layers ?? []) {
    for (const rule of gl.rules ?? []) {
      const f = rule.fields?.[0];
      if (f && !f.startsWith('$')) {
        field = f;
        break;
      }
    }
    if (field) {
      break;
    }
  }

  if (!field) {
    console.debug(
      'extractEncodingFieldValues: no encoding field found in Grammar state',
    );
    return [];
  }
  return rows.map((r) => r[field]).filter((v) => v !== null && v !== undefined);
}

// ---------------------------------------------------------------------------
// Encoding expression builder
// ---------------------------------------------------------------------------

/**
 * Merge a list of EncodingEntries into a single OL expression.
 *
 * Entries arrive in the order the symbology menu lists them, and that menu
 * means "top wins" throughout (issue #1477): for one encoding, the first
 * rule that applies decides it. An unconditional entry always applies, so it
 * ends the chain and anything listed below it cannot affect that encoding.
 * Conditional entries above it become case branches in listed order, since
 * OL evaluates a case expression top to bottom and takes the first match.
 */
function buildEncodingExpr(
  entries: IEncodingEntry[],
  encoding: Encoding,
): ExpressionValue {
  const firstUnconditional = entries.findIndex((e) => e.guard === undefined);
  const reachable =
    firstUnconditional === -1
      ? entries
      : entries.slice(0, firstUnconditional + 1);

  const elseExpr: ExpressionValue =
    firstUnconditional === -1
      ? encodingZero(encoding)
      : entries[firstUnconditional].expr;

  const conditional = reachable.filter((e) => e.guard !== undefined);

  if (conditional.length === 0) {
    return elseExpr;
  }

  const caseExpr: ExpressionValue[] = ['case'];
  for (const { guard, expr } of conditional) {
    caseExpr.push(guard as ExpressionValue, expr);
  }
  caseExpr.push(elseExpr);
  return caseExpr;
}

/** Typed zero for encodings with no unconditional rule. */
function encodingZero(encoding: Encoding): ExpressionValue {
  if (RGBA_ENCODINGS.has(encoding)) {
    return 'rgba(0,0,0,0)';
  }
  // A text encoding with nothing to say must produce the empty string; a
  // numeric zero would render the label "0" on every feature.
  if (STRING_ENCODINGS.has(encoding)) {
    return '';
  }
  return 0;
}

// ---------------------------------------------------------------------------
// Sub-encoding assembly
// ---------------------------------------------------------------------------

/** Encodings whose value is a colour. */
const RGBA_ENCODINGS = new Set<Encoding>([
  'fill-color',
  'stroke-color',
  'circle-fill-color',
  'circle-stroke-color',
  'pixel-color',
  'text-fill-color',
  'text-stroke-color',
]);

/** Encodings whose value is a string. */
const STRING_ENCODINGS = new Set<Encoding>([
  'text-value',
  'text-font',
  'text-font-family',
  'text-placement',
  'text-align',
  'text-baseline',
]);

/** Encodings composed into the `text-font` CSS shorthand. */
const FONT_SUB: Encoding[] = ['text-font-size', 'text-font-family'];

/** OL's own text-font default, used when only one half of it is mapped. */
const DEFAULT_FONT_SIZE = 10;
const DEFAULT_FONT_FAMILY = 'sans-serif';

/** Halo drawn behind label text when the user has not styled one. */
const DEFAULT_HALO_COLOR = 'rgba(255,255,255,1)';
const DEFAULT_HALO_WIDTH = 3;

const FILL_SUB: UInt8Encoding[] = ['fill-red', 'fill-green', 'fill-blue'];
const FILL_ALPHA_SUB: UNormEncoding[] = ['fill-alpha'];
const PIXEL_SUB: UInt8Encoding[] = ['pixel-red', 'pixel-green', 'pixel-blue'];
const PIXEL_ALPHA_SUB: UNormEncoding[] = ['pixel-alpha'];

/**
 * Assemble the final style object.
 * Sub-encodings (fill-red/green/blue/alpha, pixel-red/green/blue/alpha) are
 * combined into a ['color', r, g, b, a] expression on the parent encoding.
 * Virtual encodings (pixel-rgb) are already fanned out before this runs.
 */
function assembleStyle(
  encodingExprs: Map<Encoding, ExpressionValue>,
): Record<string, ExpressionValue> {
  const style: Record<string, ExpressionValue> = {};

  // Collect named encodings directly.
  const skip = new Set<Encoding>([
    ...FILL_SUB,
    ...FILL_ALPHA_SUB,
    ...PIXEL_SUB,
    ...PIXEL_ALPHA_SUB,
    ...FONT_SUB,
    'elevation',
  ]);

  for (const [encoding, expr] of encodingExprs) {
    if (!skip.has(encoding)) {
      style[encoding] = expr;
    }
  }

  // Assemble text-font from its parts. Either part on its own wins over a
  // whole-shorthand rule, falling back to OL's own default for the other half.
  if (FONT_SUB.some((c) => encodingExprs.has(c))) {
    const size = encodingExprs.get('text-font-size') ?? DEFAULT_FONT_SIZE;
    const family = encodingExprs.get('text-font-family') ?? DEFAULT_FONT_FAMILY;
    style['text-font'] = [
      'concat',
      ['to-string', size],
      'px ',
      family,
    ] as ExpressionValue;
  }

  // A label with no halo rules is unreadable over an aerial or a dark basemap,
  // so give it a white one until the user says otherwise.
  if (encodingExprs.has('text-value')) {
    if (!encodingExprs.has('text-stroke-color')) {
      style['text-stroke-color'] = DEFAULT_HALO_COLOR;
    }
    if (!encodingExprs.has('text-stroke-width')) {
      style['text-stroke-width'] = DEFAULT_HALO_WIDTH;
    }
  }

  // Assemble fill-color from sub-encodings if any fill-* sub-encoding is present.
  // ['color', r, g, b, a] is the OL operator that produces ColorType (r/g/b 0-255, a 0-1).
  if (
    FILL_SUB.some((c) => encodingExprs.has(c)) ||
    FILL_ALPHA_SUB.some((c) => encodingExprs.has(c))
  ) {
    const r = encodingExprs.get('fill-red') ?? 0;
    const g = encodingExprs.get('fill-green') ?? 0;
    const b = encodingExprs.get('fill-blue') ?? 0;
    const a = encodingExprs.get('fill-alpha') ?? 1;
    style['fill-color'] = ['color', r, g, b, a] as ExpressionValue;
  }

  // Assemble pixel-color from sub-encodings when pixel-R/G/B are present.
  // pixel-alpha alone does NOT overwrite a direct pixel-color mapping.
  if (PIXEL_SUB.some((c) => encodingExprs.has(c))) {
    const r = encodingExprs.get('pixel-red') ?? 0;
    const g = encodingExprs.get('pixel-green') ?? 0;
    const b = encodingExprs.get('pixel-blue') ?? 0;
    const a = encodingExprs.get('pixel-alpha') ?? 1;
    style['pixel-color'] = ['color', r, g, b, a] as ExpressionValue;
  } else if (
    PIXEL_ALPHA_SUB.some((c) => encodingExprs.has(c)) &&
    !encodingExprs.has('pixel-color')
  ) {
    // Alpha-only with no direct pixel-color: compose with black.
    const a = encodingExprs.get('pixel-alpha') ?? 1;
    style['pixel-color'] = ['color', 0, 0, 0, a] as ExpressionValue;
  }

  // Add the default radius and fill when a mapping leaves them out, OL
  // draws nothing without them.
  const hasCircleEncoding = [...encodingExprs.keys()].some((encodingName) =>
    encodingName.startsWith('circle-'),
  );

  if (hasCircleEncoding && !('circle-radius' in style)) {
    style['circle-radius'] = DEFAULT_CIRCLE_RADIUS;
  }

  if (
    'circle-radius' in style &&
    !('circle-fill-color' in style) &&
    !('circle-stroke-color' in style)
  ) {
    style['circle-fill-color'] = DEFAULT_FLAT_STYLE[
      'circle-fill-color'
    ] as ExpressionValue;
  }

  return style;
}

// ---------------------------------------------------------------------------
// Guard compilation
// ---------------------------------------------------------------------------

function compileGuard(
  predicates: IPredicate[],
  op: 'all' | 'any',
  resolutionForZoom: (zoom: number) => number,
): ExpressionValue {
  const conditions = predicates.map((p) =>
    compilePredicate(p, resolutionForZoom),
  );
  return conditions.length === 1 ? conditions[0] : [op, ...conditions];
}

function compilePredicate(
  predicate: IPredicate,
  resolutionForZoom: (zoom: number) => number,
): ExpressionValue {
  switch (predicate.type) {
    case 'geometryType':
      return ['==', ['geometry-type'], predicate.value];
    case 'hasField':
      // Band pseudo-fields always exist; for vector features use ['has'].
      return fieldAlwaysPresent(predicate.field)
        ? true
        : ['has', predicate.field];
    case 'fieldEquals':
      return ['==', fieldExpr(predicate.field), predicate.value];
    case 'fieldCompare':
      return [predicate.op, fieldExpr(predicate.field), predicate.value];
    case 'between':
      return [
        'all',
        ['>=', fieldExpr(predicate.field), predicate.min],
        ['<=', fieldExpr(predicate.field), predicate.max],
      ];
    case 'zoomRange': {
      // ['zoom'] is WebGL-only, so vector styles have to compare resolutions.
      // Resolution shrinks as zoom grows, hence the flipped comparisons.
      const bounds: ExpressionValue[] = [];
      if (predicate.minZoom !== undefined) {
        bounds.push([
          '<=',
          ['resolution'],
          resolutionForZoom(predicate.minZoom),
        ]);
      }
      if (predicate.maxZoom !== undefined) {
        bounds.push([
          '>=',
          ['resolution'],
          resolutionForZoom(predicate.maxZoom),
        ]);
      }
      if (bounds.length === 0) {
        return true;
      }
      return bounds.length === 1
        ? bounds[0]
        : (['all', ...bounds] as ExpressionValue);
    }
    default:
      throw new Error(`Invalid predicate type ${JSON.stringify(predicate)}`);
  }
}

// ---------------------------------------------------------------------------
// Mapping compilation — dispatches by scale scheme
// ---------------------------------------------------------------------------

/**
 * Return the RGBA array index for a sub-encoding, or undefined for full-color
 * encodings.  Used to decompose a colorRamp into a single numeric component.
 */
function colorComponentIndex(encoding: Encoding): number | undefined {
  switch (encoding) {
    case 'fill-red':
    case 'pixel-red':
      return 0;
    case 'fill-green':
    case 'pixel-green':
      return 1;
    case 'fill-blue':
    case 'pixel-blue':
      return 2;
    case 'fill-alpha':
    case 'pixel-alpha':
      return 3;
    default:
      return undefined;
  }
}

function compileMapping(
  field: string | undefined,
  mapping: IMapping,
  featureValues: unknown[],
  encoding: Encoding,
): ExpressionValue {
  const { scale } = mapping;
  switch (scale.scheme) {
    case 'colorMap':
      return field
        ? compileColorMap(field, scale, featureValues, encoding)
        : scale.params.fallback;
    case 'categorical':
      return field
        ? compileCategorical(field, scale, featureValues)
        : scale.params.fallback;
    case 'expression':
      if (!scale.params.expr) {
        return scale.params.fallback;
      }
      try {
        const vegaExpr =
          scale.params.language === 'python'
            ? py2vega(scale.params.expr)
            : scale.params.expr;
        const olExpr = vega2ol(vegaExpr as string);
        return normalizeRasterBandFields(olExpr) ?? scale.params.fallback;
      } catch (err) {
        console.debug(
          `grammarToOLStyle: failed to compile ${scale.params.language ?? 'vega'} expression`,
          err,
        );
        return scale.params.fallback;
      }
    case 'constant_rgba':
    case 'constant_num':
    case 'constant_str':
      return scale.params.value as ExpressionValue;
    case 'scalar':
      return field ? compileScalar(field, scale) : scale.params.fallback;
    case 'identity': {
      if (!field) {
        return encodingZero(mapping.encodings[0]);
      }
      // Text encodings need a string, and the attribute driving a label is
      // just as often numeric as textual, so coerce rather than assume.
      if (STRING_ENCODINGS.has(encoding)) {
        return stringFieldExpr(field);
      }
      // Wrap with coalesce so OL's expression type system infers the correct
      // output type (color vs number). Bare ['get', field] has type 'any'
      // which OL rejects for typed encodings like fill-color.
      const isColorEncoding = (mapping.encodings as string[]).some((ch) =>
        [
          'fill-color',
          'stroke-color',
          'circle-fill-color',
          'circle-stroke-color',
          'pixel-color',
        ].includes(ch),
      );
      const typedFallback: ExpressionValue = isColorEncoding
        ? ([0, 0, 0, 0] as ExpressionValue)
        : 0;
      if (fieldAlwaysPresent(field)) {
        return fieldExpr(field);
      }
      return ['coalesce', fieldExpr(field), typedFallback] as ExpressionValue;
    }
    default:
      throw new Error(`Invalid scale scheme ${JSON.stringify(scale)}`);
  }
}

// ---------------------------------------------------------------------------
// Scale compilers
// ---------------------------------------------------------------------------

/**
 * colorMap: numeric field → RGBA color via a named palette + classification.
 *
 * Output:
 *   ['case', ['has', field],
 *     ['interpolate', ['linear'], ['get', field], stop0, color0, ...],
 *     fallback]
 */
function compileColorMap(
  field: string,
  scale: IColorMapScale,
  featureValues: unknown[],
  encoding?: Encoding,
): ExpressionValue {
  const stops = resolveColorStops(scale, featureValues);

  // Guard: interpolate requires at least 2 stop pairs. Return fallback when
  // the source is not yet loaded and no explicit domain/colorStops are set.
  if (stops.length < 2) {
    const componentIdx =
      encoding !== undefined ? colorComponentIndex(encoding) : undefined;
    return componentIdx !== undefined ? 0 : scale.params.fallback;
  }

  const componentIdx =
    encoding !== undefined ? colorComponentIndex(encoding) : undefined;

  const interpolateExpr: ExpressionValue[] = [
    'interpolate',
    ['linear'],
    fieldExpr(field),
  ];

  if (componentIdx !== undefined) {
    // Sub-encoding scalar interpolation for one color component (R=0,G=1,B=2,A=3).
    // colormap stops carry [r, g, b, a] with r/g/b in 0-255 and a in 0-1.
    // Values are passed as-is since assembleStyle uses ['color', r, g, b, a]
    // which takes r/g/b in 0-255.
    for (const { stop, color } of stops) {
      interpolateExpr.push(stop, (color as number[])[componentIdx]);
    }
    if (fieldAlwaysPresent(field)) {
      return interpolateExpr;
    }
    return ['case', ['has', field], interpolateExpr, 0];
  }

  // Full color encoding: emit the usual RGBA interpolation.
  for (const { stop, color } of stops) {
    interpolateExpr.push(stop, color as ExpressionValue);
  }
  if (fieldAlwaysPresent(field)) {
    return interpolateExpr;
  }
  return ['case', ['has', field], interpolateExpr, scale.params.fallback];
}

/**
 * Resolve color stops for a colorRamp scale.
 * Explicit colorStops (user overrides) take precedence; otherwise classification
 * breaks are computed from featureValues using computeGraduatedColorStops.
 */
function resolveColorStops(
  scale: IColorMapScale,
  featureValues: unknown[],
): Array<{ stop: number; color: RGBA }> {
  if (scale.params.colorStops && scale.params.colorStops.length >= 2) {
    return scale.params.colorStops;
  }

  const numericValues = featureValues.filter(Number.isFinite) as number[];
  const syntheticState = {
    nClasses: scale.params.nShades,
    mode: scale.params.mode,
    colorRamp: scale.params.name,
    reverseRamp: scale.params.reverse,
    vmin: scale.params.domain?.[0],
    vmax: scale.params.domain?.[1],
  } as unknown as SymbologyState;

  const computed = computeGraduatedColorStops(syntheticState, numericValues);
  return computed.map((s) => ({
    stop: s.value as number,
    color: s.color as RGBA,
  }));
}

/**
 * categorical: nominal field → RGBA color via a named palette.
 * Unique field values are enumerated from featureValues at render time,
 * mirroring buildCategorized.
 *
 * Output:
 *   ['case',
 *     ['==', ['get', field], val0], color0,
 *     ...,
 *     fallback]
 */
function compileCategorical(
  field: string,
  scale: ICategoricalScale,
  featureValues: unknown[],
): ExpressionValue {
  let stops: Array<{ value: unknown; color: unknown }>;

  if (scale.params.colorStops && scale.params.colorStops.length > 0) {
    stops = scale.params.colorStops.map((s) => ({
      value: s.stop,
      color: s.color,
    }));
  } else {
    const syntheticState = {
      colorRamp: scale.params.colorRamp,
      reverseRamp: scale.params.reverse ?? false,
    } as unknown as SymbologyState;
    stops = computeCategorizedColorStops(syntheticState, featureValues);
  }

  // Guard: a OL case expression requires at least one condition+value pair
  // before the else branch. Return fallback directly when stops is empty.
  if (stops.length === 0) {
    return scale.params.fallback;
  }

  const caseExpr: ExpressionValue[] = ['case'];
  for (const stop of stops) {
    let condition: ExpressionValue;
    if (stop.value === STOP_UNDEFINED) {
      // Property missing entirely
      condition = ['!', ['has', field]] as ExpressionValue;
    } else if (stop.value === STOP_NULL) {
      // Property exists but value is null
      condition = [
        'all',
        ['has', field],
        ['==', ['coalesce', fieldExpr(field), '__jgis_ns__'], '__jgis_ns__'],
      ] as ExpressionValue;
    } else {
      condition = [
        '==',
        fieldExpr(field),
        stop.value as ExpressionValue,
      ] as ExpressionValue;
    }
    caseExpr.push(condition, stop.color as ExpressionValue);
  }
  caseExpr.push(scale.params.fallback);
  return caseExpr;
}

/**
 * scalar: numeric field → numeric output (radius, width, sub-encoding value).
 *
 * Output:
 *   ['case', ['has', field],
 *     ['interpolate', ['linear'], ['get', field], stop0, out0, ...],
 *     fallback]
 */
function compileScalar(field: string, scale: IScalarScale): ExpressionValue {
  const interpolateExpr: ExpressionValue[] = [
    'interpolate',
    ['linear'],
    fieldExpr(field),
  ];

  if (scale.params.scalarStops && scale.params.scalarStops.length >= 2) {
    for (const { stop, output } of scale.params.scalarStops) {
      interpolateExpr.push(stop, output);
    }
  } else {
    interpolateExpr.push(
      scale.params.domain[0],
      scale.params.range[0],
      scale.params.domain[1],
      scale.params.range[1],
    );
  }

  if (fieldAlwaysPresent(field)) {
    return interpolateExpr;
  }
  return ['case', ['has', field], interpolateExpr, scale.params.fallback];
}
