/**
 * Unit tests for clusterFields — the synthetic count fields a cluster
 * grammar layer exposes in the symbology panel.
 */

import type { ITransform } from '@jupytergis/schema';

import {
  encodingFieldOptions,
  featureValuesForEncoding,
  findTransform,
  hasClusterTransform,
  transformsOfType,
} from '../clusterFields';

const sourceFields = [
  { value: 'mag', label: 'mag' },
  { value: 'place', label: 'place' },
];
const clusterTransform: ITransform = { type: 'cluster', radius: 40 };
const kdeTransform: ITransform = { type: 'kde', radius: 10, blur: 15 };

describe('encodingFieldOptions', () => {
  it('prepends the count fields for a cluster layer, keeping source fields', () => {
    expect(
      encodingFieldOptions(sourceFields, [clusterTransform]).map(
        (fieldOption) => fieldOption.value,
      ),
    ).toEqual(['point_count', 'point_count_abbreviated', 'mag', 'place']);
  });

  it('leaves a plain layer on the source fields', () => {
    expect(encodingFieldOptions(sourceFields, [])).toBe(sourceFields);
  });

  it('keeps KDE layers on $density only', () => {
    expect(encodingFieldOptions(sourceFields, [kdeTransform])).toEqual([
      { value: '$density', label: '$density' },
    ]);
  });

  it('does not duplicate a count field the source already has', () => {
    const fieldsWithCount = [
      ...sourceFields,
      { value: 'point_count', label: 'point_count' },
    ];
    const values = encodingFieldOptions(fieldsWithCount, [
      clusterTransform,
    ]).map((fieldOption) => fieldOption.value);

    expect(values.filter((value) => value === 'point_count')).toHaveLength(1);
    expect(values).toEqual([
      'point_count',
      'point_count_abbreviated',
      'mag',
      'place',
    ]);
  });
});

describe('featureValuesForEncoding', () => {
  it('seeds point_count values for a cluster layer', () => {
    const featureValues = { mag: new Set([1, 2]) };

    const seeded = featureValuesForEncoding(featureValues, [clusterTransform]);

    expect([...seeded.point_count]).toEqual([1, 10, 100, 1000]);
    expect(seeded.mag).toBe(featureValues.mag);
  });

  it('does not overwrite point_count values the source already has', () => {
    const featureValues = { point_count: new Set([3, 4]) };

    expect(featureValuesForEncoding(featureValues, [clusterTransform])).toBe(
      featureValues,
    );
  });

  it('leaves plain layers untouched', () => {
    const featureValues = { mag: new Set([1]) };

    expect(featureValuesForEncoding(featureValues, [])).toBe(featureValues);
  });
});

describe('findTransform / transformsOfType', () => {
  it('returns the first matching transform, or undefined', () => {
    expect(findTransform([kdeTransform, clusterTransform], 'cluster')).toBe(
      clusterTransform,
    );
    expect(findTransform([clusterTransform, kdeTransform], 'kde')).toBe(
      kdeTransform,
    );
    expect(findTransform([kdeTransform], 'cluster')).toBeUndefined();
    expect(findTransform([clusterTransform], 'kde')).toBeUndefined();
    expect(findTransform(undefined, 'cluster')).toBeUndefined();
  });

  it('returns every matching transform', () => {
    const otherClusterTransform: ITransform = {
      type: 'cluster',
      radius: 80,
    };

    expect(
      transformsOfType(
        [clusterTransform, kdeTransform, otherClusterTransform],
        'cluster',
      ),
    ).toEqual([clusterTransform, otherClusterTransform]);
    expect(transformsOfType(undefined, 'kde')).toEqual([]);
  });
});

describe('hasClusterTransform', () => {
  it('detects the cluster transform among others', () => {
    expect(hasClusterTransform([clusterTransform])).toBe(true);
    expect(hasClusterTransform([kdeTransform])).toBe(false);
    expect(hasClusterTransform([])).toBe(false);
  });
});
