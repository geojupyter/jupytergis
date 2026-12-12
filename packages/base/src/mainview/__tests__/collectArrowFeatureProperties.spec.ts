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
  it('returns the footer bbox when present', () => {
    expect(
      extentFromNativeParquet({
        table: { getChild: () => null } as never,
        geometryColumn: 'geometry',
        geometryType: 'point',
        bbox: [0, 1, 2, 3],
      }),
    ).toEqual([0, 1, 2, 3]);
  });

  it('returns undefined without a footer bbox', () => {
    expect(
      extentFromNativeParquet({
        table: { getChild: () => null } as never,
        geometryColumn: 'geometry',
        geometryType: 'point',
      }),
    ).toBeUndefined();
  });
});
