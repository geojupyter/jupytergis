import {
  IDict,
  IJGISFormSchemaRegistry,
  IJupyterGISModel,
  SourceType,
} from '@jupytergis/schema';
import { Dialog, Notification, showDialog } from '@jupyterlab/apputils';
import { PathExt } from '@jupyterlab/coreutils';
import { FileBrowserModel, FileDialog } from '@jupyterlab/filebrowser';
import { UUID } from '@lumino/coreutils';
import { fromLonLat, transformExtent } from 'ol/proj';
import * as React from 'react';

import { errorMessage, readBinarySource } from '@/src/tools';

import { createSourceAndLayer } from './createLayer';
import { detectLayerType, IDetectedLayer, isTileUrl } from './detectLayerType';

/** The files on the Jupyter server that can be added as a layer. */
export const LAYER_FILE =
  /\.((geo)?json|tiff?|gpkg|shp|zip|(geo)?parquet|png|jpe?g|gif|webp)$/i;

// What JupyterLab throws when the user cancels an upload.
const CANCELLED = ['File not uploaded', 'Cancelled large file upload'];

const WORLD_HALF_WIDTH = 20037508;

// Tiles cover the world, and images are placed in the current view.
const NO_EXTENT: SourceType[] = [
  'RasterSource',
  'RasterDemSource',
  'VectorTileSource',
  'WmsTileSource',
  'ImageSource',
];

// Parts of a tile URL that say nothing about its content.
const GENERIC_PATH = /^(tiles?|mapserver|\d+)$/i;

export interface IAddLayerContext {
  model: IJupyterGISModel;
  formSchemaRegistry: IJGISFormSchemaRegistry;
  /** Throws when the renderer or the file format cannot hold this layer. */
  assertSupported: (layer: IDetectedLayer) => void;
  openWmsDialog: (url: string) => Promise<void>;
}

interface IAddedLayers {
  message: string;
  /** The layer to zoom to, for layers that have a place on the map. */
  zoomTo?: string;
}

/** Corners of the current map view, which is where a new image is placed. */
function viewCorners(model: IJupyterGISModel): number[][] {
  const { extent, projection, longitude, latitude, zoom } = model.getOptions();
  let bounds = extent;
  if (!bounds) {
    // OpenLayers saves no extent until the map is moved.
    const [x, y] = fromLonLat([longitude ?? 0, latitude ?? 0]);
    const half = WORLD_HALF_WIDTH / 2 ** (zoom ?? 0);
    bounds = [x - half, y - half, x + half, y + half];
  }
  const [west, south, east, north] = transformExtent(
    bounds,
    (extent && projection) || 'EPSG:3857',
    'EPSG:4326',
  );
  return [
    [west, north],
    [east, north],
    [east, south],
    [west, south],
  ];
}

function layerName(location: string): string {
  if (isTileUrl(location)) {
    const { hostname, pathname } = new URL(location);
    const names = pathname
      .split('/')
      .filter(
        (part) => part && !part.includes('%7B') && !GENERIC_PATH.test(part),
      );
    return names.pop() ?? hostname;
  }
  const fileName = PathExt.basename(location.split(/[?#]/)[0]);
  return PathExt.basename(fileName, PathExt.extname(fileName));
}

async function createLayers(
  location: string,
  layers: IDetectedLayer[],
  { model, formSchemaRegistry }: IAddLayerContext,
): Promise<IAddedLayers> {
  const name = layers[0].sourceData.params?.layers ?? layerName(location);

  const withDefaults = (type: string, data: IDict): IDict => {
    const properties = formSchemaRegistry.getSchemas().get(type)?.properties;
    const defaults = Object.entries<IDict>(properties ?? {}).flatMap(
      ([key, property]) =>
        'default' in property && property.type !== 'object'
          ? [[key, property.default]]
          : [],
    );
    return { ...Object.fromEntries(defaults), ...data };
  };

  const layerIds: string[] = [];
  for (const { sourceType, layerType, sourceData } of layers) {
    const sourceId = UUID.uuid4();
    layerIds.push(
      ...(await createSourceAndLayer(model, {
        createSource: true,
        createLayer: true,
        sourceId,
        sourceType,
        layerType,
        sourceData: withDefaults(sourceType, {
          ...sourceData,
          name,
          ...(sourceType === 'ImageSource'
            ? { coordinates: viewCorners(model) }
            : {}),
        }),
        layerData: withDefaults(layerType, { name, source: sourceId }),
      })),
    );
  }
  if (layerIds.length === 0) {
    throw new Error(`${location} has no layers to add.`);
  }

  const { sourceType } = layers[0];
  const zoomTo = NO_EXTENT.includes(sourceType) ? undefined : layerIds[0];

  if (sourceType === 'ImageSource') {
    return {
      message: `Added ${name} over the current view. Edit its corners in the layer properties.`,
    };
  }
  if (/\.shp$/i.test(location)) {
    const hasProjection = await readBinarySource(
      location.replace(/shp$/i, 'prj'),
      model,
    ).then(
      () => true,
      () => false,
    );
    if (!hasProjection) {
      return {
        message: `Added ${name}. It has no .prj file, so it may be in the wrong place.`,
        zoomTo,
      };
    }
  }
  return { message: `Added ${name}.`, zoomTo };
}

/**
 * Show one notification for everything that is added together, and zoom to the
 * layer when there is only one thing to look at.
 */
async function report(
  names: string[],
  tasks: Promise<IAddedLayers>[],
  model: IJupyterGISModel,
): Promise<void> {
  if (names.length === 0) {
    return;
  }

  // Notification.promise loses the result if the task ends before its pending
  // message is drawn.
  const pending = Notification.emit(
    `Adding ${names.length === 1 ? names[0] : `${names.length} files`}…`,
    'in-progress',
    { autoClose: false },
  );

  const results = (await Promise.allSettled(tasks)).filter(
    (result) =>
      result.status === 'fulfilled' || !CANCELLED.includes(result.reason),
  );
  Notification.dismiss(pending);
  if (results.length === 0) {
    return;
  }

  const failures: string[] = [];
  const successes: string[] = [];
  for (const result of results) {
    if (result.status === 'fulfilled') {
      successes.push(result.value.message);
    } else {
      failures.push(errorMessage(result.reason));
    }
  }
  const messages = [...failures, ...successes];
  const type = failures.length ? 'error' : 'success';
  const autoClose = failures.length ? 10000 : 5000;

  if (results.length === 1) {
    Notification.emit(messages[0], type, { autoClose });
    const [result] = results;
    if (result.status === 'fulfilled' && result.value.zoomTo) {
      model.centerOnPosition(result.value.zoomTo);
    }
    return;
  }

  const summary = `Added ${successes.length} of ${results.length} files`;
  Notification.emit(`${summary}.`, type, {
    autoClose,
    actions: [
      {
        label: 'Details',
        callback: () => {
          void showDialog({
            title: summary,
            body: (
              <ul>
                {messages.map((message, index) => (
                  <li key={index}>{message}</li>
                ))}
              </ul>
            ),
            buttons: [Dialog.okButton()],
          });
        },
      },
    ],
  });
}

export function addLayerFromUrl(
  url: string,
  layers: IDetectedLayer[],
  context: IAddLayerContext,
): void {
  const [{ sourceType, sourceData }] = layers;
  if (sourceType === 'WmsTileSource' && !sourceData.params) {
    void context.openWmsDialog(sourceData.url);
    return;
  }
  void report([url], [createLayers(url, layers, context)], context.model);
}

/**
 * Add layers from files that are already on the Jupyter server.
 */
export function addLayersFromPaths(
  paths: string[],
  context: IAddLayerContext,
): void {
  const { model, assertSupported } = context;
  const directory = PathExt.dirname(model.filePath);

  const add = async (path: string) => {
    const relativePath = PathExt.relative(directory, path);
    const layers = await detectLayerType(relativePath, model);
    layers.forEach(assertSupported);
    return createLayers(relativePath, layers, context);
  };

  void report(
    paths.map((path) => PathExt.basename(path)),
    paths.map(add),
    model,
  );
}

/**
 * Upload files next to the document and add a layer for each of them.
 */
export function addLayersFromFiles(
  files: File[],
  context: IAddLayerContext,
): void {
  const { model, formSchemaRegistry, assertSupported } = context;
  const browser = new FileBrowserModel({
    manager: formSchemaRegistry.getDocManager(),
  });
  const ready = browser.cd(PathExt.dirname(model.filePath));

  const shapefileOf = (part: File) =>
    files.find(
      ({ name }) =>
        /\.shp$/i.test(name) &&
        name !== part.name &&
        part.name.startsWith(name.slice(0, -3)),
    );

  const add = async (file: File) => {
    const layers = await detectLayerType(file.name, model, file);
    layers.forEach(assertSupported);
    await ready;
    await Promise.all(
      files
        .filter((other) => other === file || shapefileOf(other) === file)
        .map((other) => browser.upload(other)),
    );
    return createLayers(file.name, layers, context);
  };

  const main = files.filter((file) => !shapefileOf(file));
  void report(
    main.map(({ name }) => name),
    main.map(add),
    model,
  ).then(() => browser.dispose());
}

export function pickFilesToUpload(): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.addEventListener('change', () => resolve([...(input.files ?? [])]));
    input.addEventListener('cancel', () => resolve([]));
    input.click();
  });
}

export async function pickJupyterFiles({
  model,
  formSchemaRegistry,
}: IAddLayerContext): Promise<string[]> {
  const { value } = await FileDialog.getOpenFiles({
    title: 'Select the files to add',
    manager: formSchemaRegistry.getDocManager(),
    defaultPath: PathExt.dirname(model.filePath),
    filter: ({ type, name }) =>
      type === 'directory' || LAYER_FILE.test(name) ? {} : null,
  });
  return (value ?? [])
    .filter(({ type }) => type !== 'directory')
    .map(({ path }) => path);
}
