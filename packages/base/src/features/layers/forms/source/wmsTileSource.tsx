import { IDict } from '@jupytergis/schema';
import { UiSchema } from '@rjsf/utils';
import React, { ReactElement, useEffect, useMemo, useState } from 'react';

import { WmsTileSourceUrlInput } from '@/src/shared/formbuilder/objectform/components/WmsTileSourceUrlInput';
import { SchemaForm } from '@/src/shared/formbuilder/objectform/SchemaForm';
import {
  processBaseSchema,
  removeFormEntry,
} from '@/src/shared/formbuilder/objectform/schemaUtils';
import { useSchemaFormState } from '@/src/shared/formbuilder/objectform/useSchemaFormState';
import { GlobalStateDbManager } from '@/src/shared/store';
import { deepCopy } from '@/src/tools';
import { IWmsLayerInfo } from '@/src/types';

import type { ISourceFormProps } from './sourceform';

export const WMS_AVAILABLE_LAYERS_CACHE = 'jgis:wmsTileSource:availableLayers';

export function WmsTileSourceForm(
  props: ISourceFormProps,
): ReactElement | null {
  const {
    schema: schemaProp,
    sourceData,
    syncData,
    model,
    filePath,
    formContext,
    dialogOptions,
    cancel,
    formErrorSignal,
    suggestLayerName,
  } = props;

  const {
    formData,
    schema,
    formContextValue,
    hasSchema,
    handleChangeBase,
    handleSubmitBase,
  } = useSchemaFormState({
    sourceData,
    schemaProp,
    model,
    syncData,
    cancel,
    onAfterChange: dialogOptions
      ? (data: IDict) => {
          dialogOptions.sourceData = { ...data };
        }
      : undefined,
  });

  const [wmsAvailableLayers, setWmsAvailableLayers] = useState<IWmsLayerInfo[]>(
    [],
  );

  const stateDb = GlobalStateDbManager.getInstance().getStateDb();

  // Rehydrate available WMS layers from StateDB to avoid having to refetch on remount.
  useEffect(() => {
    const wmsUrl = formData?.url;

    if (!stateDb || !wmsUrl) {
      return;
    }

    const db = stateDb;
    const cacheKey = `${WMS_AVAILABLE_LAYERS_CACHE}:${wmsUrl}`;

    async function loadLayersFromCache() {
      const cached = (await db.fetch(cacheKey)) as IWmsLayerInfo[] | undefined;

      if (cached && cached.length > 0) {
        setWmsAvailableLayers(cached);
      } else {
        setWmsAvailableLayers([]);
        handleChangeBase({
          ...formData,
          params: {
            ...((formData?.params ?? {}) as IDict | {}),
            layers: undefined,
          },
        });
      }
    }

    void loadLayersFromCache();
  }, [stateDb, formData?.url]);

  // Forget the fetched layers so the next Connect runs a fresh GetCapabilities.
  const disconnectWms = async () => {
    const wmsUrl = formData?.url;
    if (stateDb && wmsUrl) {
      await stateDb.remove(`${WMS_AVAILABLE_LAYERS_CACHE}:${wmsUrl}`);
    }
    setWmsAvailableLayers([]);
    handleChangeBase({
      ...formData,
      params: {
        ...((formData?.params ?? {}) as IDict),
        layers: undefined,
      },
    });
  };

  const handleChange = (data: IDict) => {
    handleChangeBase(data);
    const layer = wmsAvailableLayers.find(
      ({ name }) => name === data.params?.layers,
    );
    if (layer) {
      suggestLayerName?.(layer.title);
    }
  };

  const uiSchema = useMemo(() => {
    const builtUiSchema: UiSchema = {};
    const dataCopy = deepCopy(formData);

    processBaseSchema(
      dataCopy,
      schema,
      builtUiSchema,
      formContext,
      removeFormEntry,
    );

    const layerNames = wmsAvailableLayers
      .map((layer) => layer.name)
      .filter((name) => name !== '');
    const hasAvailableLayers = layerNames.length > 0;

    // Populate schema enum dynamically so RJSF renders a select for params.layers
    const params = (schema.properties?.params ?? {}) as IDict;
    const paramsProperties = (params.properties ?? {}) as IDict;
    if (paramsProperties.layers) {
      // Keep select options in sync with the cached/available layers list.
      if (hasAvailableLayers) {
        paramsProperties.layers.enum = layerNames;
      } else {
        // Avoid invalid schema (`enum` must be a non-empty array).
        delete (paramsProperties.layers as IDict).enum;
      }
    }

    // A layer can only be picked once the server has been contacted, so don't
    // report it as missing before then; the disabled dropdown says what to do.
    const requiredParams = ((params.required ?? []) as string[]).filter(
      (key) => key !== 'layers',
    );
    params.required = hasAvailableLayers
      ? [...requiredParams, 'layers']
      : requiredParams;

    builtUiSchema.url = {
      'ui:widget': WmsTileSourceUrlInput,
    };

    builtUiSchema.params = {
      ...(builtUiSchema.params as IDict),
      'ui:title': false,
      layers: {
        ...(builtUiSchema.params as IDict)?.layers,
        'ui:widget': 'select',
        // Without a connection the list is empty, so make it clear that
        // connecting is the prerequisite rather than offering an empty select.
        'ui:disabled': !hasAvailableLayers,
        'ui:placeholder': hasAvailableLayers
          ? 'Select a layer'
          : 'Connect to the WMS server first',
        'ui:description': hasAvailableLayers
          ? undefined
          : 'Connect to the WMS server to get the list of available layers.',
        'ui:enumNames': wmsAvailableLayers.map((layer) => layer.title),
      },
    };

    return builtUiSchema;
  }, [schema, formData, formContext, wmsAvailableLayers]);

  if (!hasSchema) {
    return null;
  }

  return (
    <SchemaForm
      schema={schema}
      formData={formData}
      onChange={handleChange}
      onSubmit={handleSubmitBase}
      formContext={{
        ...formContextValue,
        wmsAvailableLayers,
        setWmsAvailableLayers,
        disconnectWms,
      }}
      filePath={filePath}
      uiSchema={uiSchema}
      formErrorSignal={formErrorSignal}
    />
  );
}
