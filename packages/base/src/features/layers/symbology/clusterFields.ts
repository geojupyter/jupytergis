/**
 * MapLibre adds 'point_count', 'point_count_abbreviated' and 'cluster_id' to
 * clustered features at render time, and since they are not in the source rows
 * the panel enumerates, clustered grammar layers list them explicitly,
 * following KDE's '$density'.
 */

import type { ITransform } from '@jupytergis/schema';

export interface IEncodingFieldOption {
  value: string;
  label: string;
}

const CLUSTER_COUNT_FIELD_OPTIONS: IEncodingFieldOption[] = [
  { value: 'point_count', label: 'Point Count' },
  { value: 'point_count_abbreviated', label: 'Cluster count (abbreviated)' },
];

/**
 * Seed values for scale-domain auto-fill, the panel derives domains from
 * `featureValues`, which has no 'point_count' entry, so without a seed a
 * count-driven scale gets an empty domain.
 */
const CLUSTER_POINT_COUNT_SEED_VALUES = [1, 10, 100, 1000];

/** Every transform of the given type in `transforms`. */
export function transformsOfType<TransformType extends ITransform['type']>(
  transforms: readonly ITransform[] | undefined,
  transformType: TransformType,
): Extract<ITransform, { type: TransformType }>[] {
  return (transforms ?? []).filter(
    (transform): transform is Extract<ITransform, { type: TransformType }> =>
      transform.type === transformType,
  );
}

/** The first transform of the given type in `transforms`, if any. */
export function findTransform<TransformType extends ITransform['type']>(
  transforms: readonly ITransform[] | undefined,
  transformType: TransformType,
): Extract<ITransform, { type: TransformType }> | undefined {
  return transformsOfType(transforms, transformType)[0];
}

export function hasClusterTransform(
  transforms: readonly ITransform[] | undefined,
): boolean {
  return findTransform(transforms, 'cluster') !== undefined;
}

/**
 * Fields a mapping row may read for one grammar layer: KDE layers expose
 * only '$density'; cluster layers expose the count fields on top of the
 * source fields (lone points keep their original properties), de-duplicated
 * against a source that already has a field of the same name.
 */
export function encodingFieldOptions(
  availableFields: IEncodingFieldOption[],
  transforms: readonly ITransform[],
): IEncodingFieldOption[] {
  if (findTransform(transforms, 'kde')) {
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

/** Adds a seeded 'point_count' entry to `featureValues` for cluster layers. */
export function featureValuesForEncoding(
  featureValues: Record<string, Set<any>>,
  transforms: readonly ITransform[],
): Record<string, Set<any>> {
  if (!hasClusterTransform(transforms) || 'point_count' in featureValues) {
    return featureValues;
  }

  return {
    ...featureValues,
    point_count: new Set<any>(CLUSTER_POINT_COUNT_SEED_VALUES),
  };
}
