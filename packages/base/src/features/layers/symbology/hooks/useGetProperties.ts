// import { GeoJSONFeature } from 'geojson';

import {
  GeoJSONFeature1,
  IJupyterGISModel,
  SourceType,
} from '@jupytergis/schema';
import { useEffect, useState } from 'react';

import {
  classifyGeoParquetBytes,
  collectArrowFeatureProperties,
  loadNativeParquet,
  NATIVE_GEOPARQUET_ERROR,
} from '@/src/mainview/adapters/deckgl/geoParquet';
import { getDeckOverlayHost } from '@/src/mainview/deckOverlayRegistry';
import { loadFile, readBinarySource } from '@/src/tools';

interface IUseGetPropertiesProps {
  layerId?: string;
  model: IJupyterGISModel;
}

interface IUseGetPropertiesResult {
  featureProperties: Record<string, Set<any>>;
  isLoading: boolean;
  error?: Error;
}

async function getGeoJsonProperties({
  source,
  model,
  sourceType,
}: {
  source: any;
  model: IJupyterGISModel;
  sourceType: SourceType;
}): Promise<Record<string, Set<any>>> {
  const result: Record<string, Set<any>> = {};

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

  data.features.forEach((feature: GeoJSONFeature1) => {
    if (feature.properties) {
      for (const [key, value] of Object.entries(feature.properties)) {
        if (!result[key]) {
          result[key] = new Set();
        }
        result[key].add(value);
      }
    }
  });

  return result;
}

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
}): Promise<Record<string, Set<any>>> {
  const native = getDeckOverlayHost(model)?.getNativeParquet(sourceId);
  if (native) {
    return collectArrowFeatureProperties(native);
  }

  try {
    return await getGeoJsonProperties({ source, model, sourceType });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (!message.includes(NATIVE_GEOPARQUET_ERROR)) {
      throw error;
    }

    const path = source.parameters?.path;
    if (!path) {
      throw error;
    }

    // Map has not cached the table yet; load once for the symbology panel.
    const bytes = await readBinarySource(path, model);
    const kind = await classifyGeoParquetBytes(bytes);
    if (kind.kind !== 'native') {
      throw error;
    }

    return collectArrowFeatureProperties(await loadNativeParquet(bytes, kind));
  }
}

async function getRecordProperties({
  source,
  model,
  sourceType,
}: {
  source: any;
  model: IJupyterGISModel;
  sourceType: SourceType;
}): Promise<Record<string, Set<any>>> {
  const result: Record<string, Set<any>> = {};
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

  return result;
}

function getVectorTileProperties({
  model,
  sourceId,
}: {
  model: IJupyterGISModel;
  sourceId: string;
}): Record<string, Set<any>> {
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

  return result;
}

export const useGetProperties = ({
  layerId,
  model,
}: IUseGetPropertiesProps): IUseGetPropertiesResult => {
  const [featureProperties, setFeatureProperties] = useState<
    Record<string, Set<any>>
  >({});
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | undefined>();

  const getProperties = async () => {
    if (!layerId) {
      return;
    }

    try {
      const layer = model.getLayer(layerId);
      const source = model.getSource(layer?.parameters?.source);

      if (!source) {
        throw new Error('Source not found');
      }

      const sourceType = source?.type;
      let result: Record<string, Set<any>> = {};

      if (sourceType === 'GeoParquetSource') {
        const sourceId = layer?.parameters?.source;
        if (!sourceId) {
          throw new Error('Source not found');
        }

        result = await getGeoParquetProperties({
          source,
          sourceId,
          model,
          sourceType,
        });
      } else if (['GeoJSONSource', 'ShapefileSource'].includes(sourceType)) {
        result = await getGeoJsonProperties({ source, model, sourceType });
      } else if (sourceType === 'PolygonSource') {
        result = await getRecordProperties({ source, model, sourceType });
      } else if (sourceType === 'VectorTileSource') {
        const sourceId = layer?.parameters?.source;
        result = getVectorTileProperties({ model, sourceId });
      } else {
        throw new Error(`Unsupported source type: ${sourceType}`);
      }

      setFeatureProperties(result);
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

  return { featureProperties, isLoading, error };
};
