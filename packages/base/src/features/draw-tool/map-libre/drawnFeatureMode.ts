export type DrawnMode = 'point' | 'linestring' | 'polygon';

export function drawnFeatureMode(
  geometryOrLabel: string | undefined,
): DrawnMode | undefined {
  if (geometryOrLabel === 'Point') {
    return 'point';
  }

  if (geometryOrLabel === 'LineString') {
    return 'linestring';
  }

  if (geometryOrLabel === 'Polygon') {
    return 'polygon';
  }

  return undefined;
}
