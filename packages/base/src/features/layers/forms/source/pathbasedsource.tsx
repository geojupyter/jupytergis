import { IDict } from '@jupytergis/schema';
import { showErrorMessage } from '@jupyterlab/apputils';
import { RJSFSchema, UiSchema } from '@rjsf/utils';
import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { FileSelectorWidget } from '@/src/shared/formbuilder/objectform/fileselectorwidget';
import { createLatestValidation } from '@/src/shared/formbuilder/objectform/latestValidation';
import { SchemaForm } from '@/src/shared/formbuilder/objectform/SchemaForm';
import {
  processBaseSchema,
  removeFormEntry,
} from '@/src/shared/formbuilder/objectform/schemaUtils';
import { useSchemaFormState } from '@/src/shared/formbuilder/objectform/useSchemaFormState';
import { deepCopy, loadFile } from '@/src/tools';

import type { ISourceFormProps } from './sourceform';

export function PathBasedSourcePropertiesForm(
  props: ISourceFormProps,
): React.ReactElement | null {
  const {
    schema: schemaProp,
    sourceData,
    syncData,
    model,
    filePath,
    formContext,
    sourceType,
    dialogOptions,
    formErrorSignal,
    formSchemaRegistry,
    cancel,
  } = props;

  const {
    formData,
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
  const [extraErrors, setExtraErrors] = useState<IDict>({});

  const validatePath = useCallback(
    async (path: string, isCurrent: () => boolean) => {
      const nextErrors: IDict = {};
      let valid = true;
      let error = '';

      if (!path) {
        valid = false;
        error = 'Path is required';
      } else {
        try {
          await loadFile({
            filepath: path,
            type: sourceType,
            model,
          });
        } catch {
          valid = false;
          error = `"${path}" is not a valid ${sourceType} file.`;
        }
      }

      if (!valid) {
        nextErrors.path = { __errors: [error] };
      } else {
        nextErrors.path = { __errors: [] };
      }

      if (isCurrent()) {
        setExtraErrors(nextErrors);
        formErrorSignal?.emit(!valid);
      }
    },
    [model, sourceType, formErrorSignal],
  );
  const pathValidation = useMemo(
    () => createLatestValidation(validatePath),
    [validatePath],
  );
  useEffect(() => pathValidation.cancel, [pathValidation]);

  const schema = useMemo(() => {
    const schemaCopy = deepCopy(schemaProp ?? {}) as RJSFSchema;

    if (schemaCopy.properties) {
      delete (schemaCopy.properties as IDict).valid;
    }

    return schemaCopy;
  }, [schemaProp]);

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

    const docManager = formSchemaRegistry?.getDocManager();

    if (schema.properties?.path && docManager) {
      builtUiSchema.path = {
        'ui:widget': FileSelectorWidget,
        'ui:options': {
          docManager,
          formOptions: props,
        },
      };
    }

    return builtUiSchema;
  }, [schema, formData, formContext, formSchemaRegistry, props]);

  const handleChange = useCallback(
    (data: IDict) => {
      handleChangeBase(data);

      if (data.path !== undefined) {
        // Block dialog confirmation while debounced validation is pending.
        formErrorSignal?.emit(true);
        pathValidation.schedule(data.path);
      }
    },
    [handleChangeBase, pathValidation, formErrorSignal],
  );

  const handleSubmit = useCallback(
    (data: IDict) => {
      if (extraErrors?.path?.__errors?.length >= 1) {
        void showErrorMessage('Invalid file', extraErrors.path.__errors[0]);

        return;
      }

      handleSubmitBase(data);
    },
    [extraErrors, handleSubmitBase],
  );

  useEffect(() => {
    void pathValidation.run(formData?.path ?? '');
  }, []);

  if (!hasSchema) {
    return null;
  }

  return (
    <SchemaForm
      schema={schema}
      formData={formData}
      onChange={handleChange}
      onSubmit={handleSubmit}
      formContext={formContextValue}
      filePath={filePath}
      uiSchema={uiSchema}
      extraErrors={extraErrors}
      formErrorSignal={formErrorSignal}
    />
  );
}
