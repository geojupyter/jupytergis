import {
  collectArrowFeatureProperties,
  extentFromNativeParquet,
} from '../adapters/deckgl/geoParquet';

describe('collectArrowFeatureProperties', () => {
  it('reads scalar columns and skips geometry', () => {
    const name = ['Paris', 'London', 'Paris'];
    const pop = [1, 2, 3];
    const table = {
      schema: {
        fields: [{ name: 'name' }, { name: 'pop' }, { name: 'geometry' }],
      },
      getChild(column: string) {
        const values = column === 'name' ? name : column === 'pop' ? pop : null;
        if (!values) {
          return null;
        }

        return {
          length: values.length,
          get: (index: number) => values[index],
        };
      },
    };

    const properties = collectArrowFeatureProperties({
      table: table as never,
      geometryColumn: 'geometry',
      geometryType: 'point',
    });

    expect([...properties.name!]).toEqual(['Paris', 'London']);
    expect([...properties.pop!]).toEqual([1, 2, 3]);
    expect(properties.geometry).toBeUndefined();
  });
});

describe('extentFromNativeParquet', () => {
  it('prefers a footer bbox', () => {
    expect(
      extentFromNativeParquet({
        table: { getChild: () => null } as never,
        geometryColumn: 'geometry',
        geometryType: 'point',
        bbox: [0, 1, 2, 3],
      }),
    ).toEqual([0, 1, 2, 3]);
  });

  it('scans struct x/y children', () => {
    const geometry = {
      data: [
        {
          type: { children: [{ name: 'x' }, { name: 'y' }] },
          children: [
            { values: [10, 0], length: 2 },
            { values: [5, 1], length: 2 },
          ],
        },
      ],
    };

    expect(
      extentFromNativeParquet({
        table: {
          getChild: (name: string) => (name === 'geometry' ? geometry : null),
        } as never,
        geometryColumn: 'geometry',
        geometryType: 'point',
      }),
    ).toEqual([0, 1, 10, 5]);
  });
});
