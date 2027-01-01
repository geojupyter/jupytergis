// import { GeoJSONFeature } from 'geojson';

import {
  GeoJSONFeature1,
  IJupyterGISModel,
  SourceType,
} from '@jupytergis/schema';
import { useEffect, useState } from 'react';

import { collectArrowFeatureProperties } from '@/src/mainview/adapters/deckgl/geoParquet';
import { getDeckOverlayHost } from '@/src/mainview/deckOverlayRegistry';
import { loadFile } from '@/src/tools';

interface IUseGetPropertiesProps {
  layerId?: string;
  model: IJupyterGISModel;
}

interface IUseGetPropertiesResult {
  featureProperties: Record<string, Set<any>>;
  featureCount: number;
  isLoading: boolean;
  error?: Error;
}

interface ICollectedProperties {
  propertiesByField: Record<string, Set<any>>;
  featureCount: number;
}

function propertiesFromFeatureCollection(data: {
  features?: GeoJSONFeature1[];
}): ICollectedProperties {
  const result: Record<string, Set<any>> = {};

  data.features?.forEach((feature: GeoJSONFeature1) => {
    if (feature.properties) {
      for (const [key, value] of Object.entries(feature.properties)) {
        if (!result[key]) {
          result[key] = new Set();
        }
        result[key].add(value);
      }
    }
  });

  return {
    propertiesByField: result,
    featureCount: data.features?.length ?? 0,
  };
}

async function getGeoJsonProperties({
  source,
  model,
  sourceType,
}: {
  source: any;
  model: IJupyterGISModel;
  sourceType: SourceType;
}): Promise<ICollectedProperties> {
  const data = await (async () => {
    if (source.parameters.path) {
      return await loadFile({
        filepath: source.parameters.path,
        type: sourceType,
        model,
      });
    } else if (source.parameters.data) {
      return source.parameters.data;
    }
  })();

  if (!data) {
    throw new Error('Failed to read GeoJSON data');
  }

  return propertiesFromFeatureCollection(data);
}

/**
 * Prefer the MapLibre overlay cache.
 * Fall back to loadFile for OpenLayers WKB.
 */
async function getGeoParquetProperties({
  source,
  sourceId,
  model,
  sourceType,
}: {
  source: any;
  sourceId: string;
  model: IJupyterGISModel;
  sourceType: SourceType;
}): Promise<ICollectedProperties> {
  const host = getDeckOverlayHost(model);
  const native = host?.getNativeParquet(sourceId);
  if (native) {
    return {
      propertiesByField: collectArrowFeatureProperties(native),
      featureCount: native.table.numRows,
    };
  }

  const geojson = host?.getGeoJsonData(sourceId);
  if (geojson && typeof geojson === 'object') {
    return propertiesFromFeatureCollection(
      geojson as { features?: GeoJSONFeature1[] },
    );
  }

  return getGeoJsonProperties({ source, model, sourceType });
}

async function getRecordProperties({
  source,
  model,
  sourceType,
}: {
  source: any;
  model: IJupyterGISModel;
  sourceType: SourceType;
}): Promise<ICollectedProperties> {
  const result: Record<string, Set<any>> = {};
  let featureCount = 0;
  const inline = source.parameters.data;
  const data =
    Array.isArray(inline) && inline.length > 0
      ? inline
      : await loadFile({
          filepath: source.parameters.path,
          type: sourceType,
          model,
        });

  if (!Array.isArray(data)) {
    throw new Error('Failed to read JSON records');
  }

  for (const record of data) {
    if (!record || typeof record !== 'object' || Array.isArray(record)) {
      continue;
    }
    featureCount += 1;

    for (const [key, value] of Object.entries(record)) {
      if (!result[key]) {
        result[key] = new Set();
      }
      if (
        value === null ||
        typeof value === 'string' ||
        typeof value === 'number' ||
        typeof value === 'boolean'
      ) {
        result[key].add(value);
      }
    }
  }

  return { propertiesByField: result, featureCount };
}

function getVectorTileProperties({
  model,
  sourceId,
}: {
  model: IJupyterGISModel;
  sourceId: string;
}): ICollectedProperties {
  const result: Record<string, Set<any>> = {};
  const features = model.getFeaturesForCurrentTile({ sourceId });

  features.forEach((feature) => {
    const props = feature.getProperties?.();
    if (props) {
      for (const [key, value] of Object.entries(props)) {
        if (!result[key]) {
          result[key] = new Set();
        }
        result[key].add(value);
      }
    }
  });

  return { propertiesByField: result, featureCount: features.length };
}

export const useGetProperties = ({
  layerId,
  model,
}: IUseGetPropertiesProps): IUseGetPropertiesResult => {
  const [featureProperties, setFeatureProperties] = useState<
    Record<string, Set<any>>
  >({});
  const [featureCount, setFeatureCount] = useState(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | undefined>();

  const getProperties = async () => {
    if (!layerId) {
      return;
    }

    try {
      const sourceId = model.getLayer(layerId)?.parameters?.source;
      const source = sourceId ? model.getSource(sourceId) : undefined;
      if (!sourceId || !source) {
        throw new Error('Source not found');
      }

      const sourceType = source.type;
      let collected: ICollectedProperties;

      switch (sourceType) {
        case 'GeoParquetSource':
          collected = await getGeoParquetProperties({
            source,
            sourceId,
            model,
            sourceType,
          });
          break;
        case 'GeoJSONSource':
        case 'ShapefileSource':
          collected = await getGeoJsonProperties({
            source,
            model,
            sourceType,
          });
          break;
        case 'PolygonSource':
          collected = await getRecordProperties({
            source,
            model,
            sourceType,
          });
          break;
        case 'VectorTileSource':
          collected = getVectorTileProperties({ model, sourceId });
          break;
        default:
          throw new Error(`Unsupported source type: ${sourceType}`);
      }

      setFeatureProperties(collected.propertiesByField);
      setFeatureCount(collected.featureCount);
    } catch (err) {
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void getProperties();
  }, [model, layerId]);

  useEffect(() => {
    if (!layerId) {
      return;
    }
    const sourceId = model.getLayer(layerId)?.parameters?.source;
    if (!sourceId) {
      return;
    }
    const handler = (_: IJupyterGISModel, changed: string) => {
      if (changed === sourceId) {
        void getProperties();
      }
    };
    model.tileFeaturesChanged.connect(handler);
    return () => {
      model.tileFeaturesChanged.disconnect(handler);
    };
  }, [model, layerId]);

  return { featureProperties, featureCount, isLoading, error };
};
