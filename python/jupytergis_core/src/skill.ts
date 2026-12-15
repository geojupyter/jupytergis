import { ISkillRegistry } from '@jupyter-ai/agent-lite';
import {
  JupyterFrontEnd,
  JupyterFrontEndPlugin,
} from '@jupyterlab/application';

import instructions from '../skills/jupytergis.md';

const skillPlugin: JupyterFrontEndPlugin<void> = {
  id: 'jupytergis:core:skill',
  description: 'Teach the AI chat how to build JupyterGIS maps.',
  autoStart: true,
  requires: [ISkillRegistry],
  activate: (app: JupyterFrontEnd, skillRegistry: ISkillRegistry) => {
    skillRegistry.registerSkill({
      name: 'jupytergis',
      description:
        'Create and change JupyterGIS maps (.jGIS files): add a basemap, add data from GeoJSON, Shapefile, GeoParquet, GeoTIFF, vector tiles or images, colour it by a field, zoom to it, add story stops, and undo a change.',
      instructions,
      resources: [],
    });
  },
};

export default skillPlugin;
