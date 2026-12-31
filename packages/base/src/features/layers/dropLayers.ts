import { MimeData } from '@lumino/coreutils';

import {
  addLayersFromFiles,
  addLayersFromPaths,
  IAddLayerContext,
} from './addLayer';

const CONTENTS_MIME = 'application/x-jupyter-icontents';
const DROP_CLASS = 'jp-gis-dropTarget';

// Other files, like notebooks, still open next to the map when dropped on it.
const LAYER_FILE =
  /\.((geo)?json|tiff?|gpkg|shp|zip|(geo)?parquet|png|jpe?g|gif|webp)$/i;

type JupyterDragEvent = DragEvent & {
  mimeData: MimeData;
  dropAction: string;
  proposedAction: string;
};

/**
 * Add a layer for each file dropped on the map, from the computer or from the
 * Jupyter file browser.
 */
export function acceptDroppedLayers(
  node: HTMLElement,
  context: IAddLayerContext,
  isEditable: () => boolean,
): void {
  const highlight = (on: boolean) => node.classList.toggle(DROP_CLASS, on);

  node.addEventListener('dragover', (event) => {
    if (isEditable() && event.dataTransfer?.types.includes('Files')) {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
      highlight(true);
    }
  });
  node.addEventListener('dragleave', (event) => {
    if (!node.contains(event.relatedTarget as Node | null)) {
      highlight(false);
    }
  });
  node.addEventListener('drop', (event) => {
    highlight(false);
    const files = [...(event.dataTransfer?.files ?? [])];
    if (isEditable() && files.length > 0) {
      event.preventDefault();
      addLayersFromFiles(files, context);
    }
  });

  const layerPaths = (event: Event): string[] => {
    const paths: string[] =
      (event as JupyterDragEvent).mimeData.getData(CONTENTS_MIME) ?? [];
    return isEditable() ? paths.filter((path) => LAYER_FILE.test(path)) : [];
  };

  for (const type of ['lm-dragenter', 'lm-dragover', 'lm-drop']) {
    node.addEventListener(type, (event) => {
      const paths = layerPaths(event);
      if (paths.length === 0) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      const drag = event as JupyterDragEvent;
      drag.dropAction = drag.proposedAction;
      highlight(type !== 'lm-drop');
      if (type === 'lm-drop') {
        addLayersFromPaths(paths, context);
      }
    });
  }
  node.addEventListener('lm-dragleave', () => highlight(false));
}
