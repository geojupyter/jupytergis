/**
 * Synthetic fields a cluster transform exposes in the symbology panel.
 *
 * MapLibre adds 'point_count', 'point_count_abbreviated' and 'cluster_id' to
 * clustered features at render time; none of them exist in the source rows
 * the panel enumerates fields from, so a clustered grammar layer offers them
 * explicitly (the KDE '$density' precedent).
 */

export interface IEncodingFieldOption {
  value: string;
  label: string;
}

const CLUSTER_COUNT_FIELD_OPTIONS: IEncodingFieldOption[] = [
  { value: 'point_count', label: 'point_count' },
  { value: 'point_count_abbreviated', label: 'point_count_abbreviated' },
];

/**
 * Seed values for scale-domain auto-fill. The panel derives domains from
 * `featureValues`, which has no 'point_count' entry; without a seed a
 * count-driven scale gets an empty domain.
 */
const CLUSTER_POINT_COUNT_SEED_VALUES = [1, 10, 100, 1000];

interface ITransformLike {
  type: string;
}

export function hasClusterTransform(transforms: ITransformLike[]): boolean {
  return transforms.some((transform) => transform.type === 'cluster');
}

/**
 * Fields a mapping row may read for one grammar layer. KDE layers expose
 * only '$density'; cluster layers expose the count fields on top of the
 * source fields (lone points keep their original properties), de-duplicated
 * against a source that already has a field of the same name.
 */
export function encodingFieldOptions(
  availableFields: IEncodingFieldOption[],
  transforms: ITransformLike[],
): IEncodingFieldOption[] {
  if (transforms.some((transform) => transform.type === 'kde')) {
    return [{ value: '$density', label: '$density' }];
  }
  if (!hasClusterTransform(transforms)) {
    return availableFields;
  }
  const clusterFieldValues = new Set(
    CLUSTER_COUNT_FIELD_OPTIONS.map((fieldOption) => fieldOption.value),
  );
  return [
    ...CLUSTER_COUNT_FIELD_OPTIONS,
    ...availableFields.filter(
      (fieldOption) => !clusterFieldValues.has(fieldOption.value),
    ),
  ];
}

/** Feature values with a seeded 'point_count' entry for cluster layers. */
export function featureValuesForEncoding(
  featureValues: Record<string, Set<any>>,
  transforms: ITransformLike[],
): Record<string, Set<any>> {
  if (!hasClusterTransform(transforms) || 'point_count' in featureValues) {
    return featureValues;
  }
  return {
    ...featureValues,
    point_count: new Set<any>(CLUSTER_POINT_COUNT_SEED_VALUES),
  };
}
