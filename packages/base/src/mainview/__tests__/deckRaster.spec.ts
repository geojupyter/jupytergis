import { imageBounds } from '../adapters/deckgl/rasterTiles';

describe('imageBounds', () => {
  it('returns the axis-aligned box of four corners', () => {
    expect(
      imageBounds([
        [2, 1],
        [0, 1],
        [0, 3],
        [2, 3],
      ]),
    ).toEqual([0, 1, 2, 3]);
    expect(imageBounds([[0, 0], [0, 0], [0, 0], [0, 0]])).toBeUndefined();
    expect(imageBounds([[0, 0]])).toBeUndefined();
  });
});
