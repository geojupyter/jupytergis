import jgisPlugin from './jgisplugin/plugins';
import {
  externalCommandRegistryPlugin,
  formSchemaRegistryPlugin,
  layerBrowserRegistryPlugin,
  mapAdapterRegistryPlugin,
  trackerPlugin,
  annotationPlugin,
  openEOTokensPlugin,
} from './plugin';
import tourPlugin from './tour';

export * from './factory';
export default [
  trackerPlugin,
  jgisPlugin,
  formSchemaRegistryPlugin,
  externalCommandRegistryPlugin,
  layerBrowserRegistryPlugin,
  mapAdapterRegistryPlugin,
  annotationPlugin,
  openEOTokensPlugin,
  tourPlugin,
];
