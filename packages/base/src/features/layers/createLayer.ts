import {
  IDict,
  IJGISLayer,
  IJGISSource,
  IJupyterGISModel,
  LayerType,
  SourceType,
} from '@jupytergis/schema';
import { showErrorMessage } from '@jupyterlab/apputils';
import { UUID } from '@lumino/coreutils';

import { paletteSymbology } from '@/src/features/layers/symbology/paletteSymbology';
import { openGeoTiff } from '@/src/shared/geotiff';
import { getGeoPackageTableNames } from '@/src/tools';

export interface ICreateLayerOptions {
  createSource: boolean;
  createLayer: boolean;
  sourceId: string;
  sourceType: SourceType;
  layerType?: LayerType;
  sourceData: IDict;
  layerData: IDict;
}

/**
 * Add a source, a layer or both to the document.
 */
export async function createSourceAndLayer(
  model: IJupyterGISModel,
  options: ICreateLayerOptions,
): Promise<void> {
  const { createSource, createLayer, sourceId, sourceType, layerType } =
    options;
  let { sourceData, layerData } = options;

  if (
    createSource &&
    sourceType === 'GeoJSONSource' &&
    !sourceData.path &&
    !sourceData.data
  ) {
    sourceData = {
      ...sourceData,
      data: {
        type: 'FeatureCollection',
        features: [],
      },
    };
  }

  if (
    sourceType === 'GeoPackageVectorSource' ||
    sourceType === 'GeoPackageRasterSource'
  ) {
    if (!createSource) {
      console.error('GeoPackage handling requires source creation');
      return;
    }

    const { name: sourceName, ...sourceParams } = sourceData;

    const allTables = await getGeoPackageTableNames(
      sourceParams.path,
      sourceType,
      model,
    );

    let tableNames: string[];

    if (sourceParams.tables) {
      const requested = sourceParams.tables
        .split(',')
        .map((s: string) => s.trim())
        .filter(Boolean);

      const invalid = requested.filter((t: string) => !allTables.includes(t));

      if (invalid.length) {
        void showErrorMessage(
          'Invalid GeoPackage Tables',
          `Invalid: ${invalid.join(', ')}. Available: ${allTables.join(', ')}`,
        );
      }

      tableNames = requested.filter((t: string) => allTables.includes(t));

      if (!tableNames.length) {
        console.warn('No valid tables. Aborting.');
        return;
      }
    } else {
      tableNames = allTables;
    }

    for (const tableName of tableNames) {
      const childId = `${sourceId}/${tableName}`;

      const sourceModel: IJGISSource = {
        type: sourceType,
        name: `${sourceName ?? 'Source'} ${tableName} Source`,
        parameters: {
          ...sourceParams,
          tables: tableName,
        },
      };

      model.sharedModel.addSource(childId, sourceModel);

      if (createLayer) {
        const layerModel: IJGISLayer = {
          type:
            layerType ||
            (sourceType === 'GeoPackageVectorSource'
              ? 'VectorLayer'
              : 'RasterLayer'),
          parameters: { source: childId },
          visible: true,
          name: `${sourceName ?? 'Layer'} ${tableName} Layer`,
        };

        model.addLayer(UUID.uuid4(), layerModel);
      }
    }

    return;
  }

  if (createSource && createLayer && sourceType === 'GeoTiffSource') {
    const tiff = await openGeoTiff(
      sourceData.urls[0].url,
      model,
      sourceData.httpHeaders,
    ).catch(() => undefined);
    const symbologyState = tiff && paletteSymbology(await tiff.getImage());
    if (symbologyState) {
      sourceData = { ...sourceData, normalize: false };
      layerData = { ...layerData, symbologyState };
    }
  }

  if (createSource) {
    const { name, ...sourceParams } = sourceData;

    const actualName =
      name || (createLayer && layerData.name ? `${layerData.name} Source` : '');

    const sourceModel: IJGISSource = {
      type: sourceType || 'RasterSource',
      name: actualName,
      parameters: sourceParams,
    };

    model.sharedModel.addSource(sourceId, sourceModel);
  }

  if (createLayer) {
    const { name, ...layerParams } = layerData;

    const actualName = name || `${layerData.name ?? 'Layer'} Layer`;

    const layerModel: IJGISLayer = {
      type: layerType || 'RasterLayer',
      parameters: layerParams,
      visible: true,
      name: actualName,
    };

    model.addLayer(UUID.uuid4(), layerModel);
  }
}
