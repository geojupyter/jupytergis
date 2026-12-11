/**
 * A layer with two or more grammar layers compiles to an OL LayerGroup, which
 * has no source of its own, so the temporal slider's `<field>ms` values have
 * to be written to the source found through the document (issue #2025).
 */

jest.mock('@jupytergis/schema', () => ({}));
jest.mock('geotiff', () => ({ Pool: class {}, fromUrl: jest.fn() }));
jest.mock('@/src/tools', () => ({ objectEntries: Object.entries }));

import { IJGISLayer } from '@jupytergis/schema';
import Feature from 'ol/Feature';
import { Point } from 'ol/geom';
import LayerGroup from 'ol/layer/Group';
import VectorSource from 'ol/source/Vector';

import { grammarToOLLayer } from '@/src/mainview/adapters/openlayers/grammarToOLLayer';
import { setFeatureTimeMs } from '@/src/mainview/utils/featureTimeMs';

const grammarLayer = (id: string) => ({
  id,
  rules: [
    {
      id: `${id}-rule`,
      mappings: [
        {
          scale: { scheme: 'constant_rgba', params: { value: [255, 0, 0, 1] } },
          encodings: ['fill-color'],
        },
      ],
    },
  ],
});

it('sets <field>ms on the source of a layer drawn as a LayerGroup', () => {
  const layer = {
    type: 'VectorLayer',
    visible: true,
    parameters: {
      source: 'source-1',
      symbologyState: { layers: [grammarLayer('a'), grammarLayer('b')] },
    },
  } as unknown as IJGISLayer;
  const source = new VectorSource({
    features: [
      new Feature({ geometry: new Point([0, 0]), time: '2024-01-01' }),
      new Feature({ geometry: new Point([1, 1]), time: 1717200000000 }),
      new Feature({ geometry: new Point([2, 2]) }),
    ],
  });
  expect(grammarToOLLayer({ layer, layerId: 'l', source })).toBeInstanceOf(
    LayerGroup,
  );

  setFeatureTimeMs(layer, new Map([['source-1', source]]), 'time');

  expect(source.getFeatures().map((f) => f.get('timems'))).toEqual([
    Date.parse('2024-01-01'),
    1717200000000,
    undefined,
  ]);
});
