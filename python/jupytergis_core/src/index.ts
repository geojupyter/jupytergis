import jgisPlugin from './jgisplugin/plugins';
import {
  externalCommandRegistryPlugin,
  formSchemaRegistryPlugin,
  layerBrowserRegistryPlugin,
  mapAdapterRegistryPlugin,
  maplibreMapAdapterPlugin,
  openlayersMapAdapterPlugin,
  trackerPlugin,
  annotationPlugin,
  openEOTokensPlugin,
} from './plugin';
import skillPlugin from './skill';
import tourPlugin from './tour';

export * from './factory';
export default [
  trackerPlugin,
  jgisPlugin,
  formSchemaRegistryPlugin,
  externalCommandRegistryPlugin,
  layerBrowserRegistryPlugin,
  mapAdapterRegistryPlugin,
  openlayersMapAdapterPlugin,
  maplibreMapAdapterPlugin,
  annotationPlugin,
  openEOTokensPlugin,
  tourPlugin,
  skillPlugin,
];
