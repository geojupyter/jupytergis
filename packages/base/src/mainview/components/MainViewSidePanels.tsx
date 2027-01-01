import {
  IAnnotationModel,
  IJGISFormSchemaRegistry,
  IJupyterGISModel,
  IJupyterGISSettings,
} from '@jupytergis/schema';
import { IStateDB } from '@jupyterlab/statedb';
import { CommandRegistry } from '@lumino/commands';
import React from 'react';

import { LocateButton } from '@/src/features/geolocation/LocateButton';
import type { PatchGeoJSONFeatureAttributes } from '@/src/mainview/geoJsonFeaturePatch';
import {
  AnnotationsRightPanel,
  FloatingPanelDock,
  IdentifyRightPanel,
  LeftPanel,
  MergedPanel,
  StacRightPanel,
} from '@/src/workspace/panels';

export interface IMainViewSidePanelsProps {
  model: IJupyterGISModel;
  commands: CommandRegistry;
  settings: IJupyterGISSettings;
  showMergedMobilePanel: boolean;
  state?: IStateDB;
  formSchemaRegistry?: IJGISFormSchemaRegistry;
  annotationModel?: IAnnotationModel;
  patchGeoJSONFeatureAttributes: PatchGeoJSONFeatureAttributes;
}

export function MainViewSidePanels({
  model,
  commands,
  settings,
  showMergedMobilePanel,
  state,
  formSchemaRegistry,
  annotationModel,
  patchGeoJSONFeatureAttributes,
}: IMainViewSidePanelsProps): JSX.Element {
  if (showMergedMobilePanel) {
    return (
      <MergedPanel
        model={model}
        commands={commands}
        state={state!}
        settings={settings}
        formSchemaRegistry={formSchemaRegistry!}
        annotationModel={annotationModel!}
      />
    );
  }

  return (
    <>
      {state ? (
        <LeftPanel
          model={model}
          commands={commands}
          state={state}
          settings={settings}
        />
      ) : null}
      <FloatingPanelDock>
        <LocateButton
          model={model}
          commands={commands}
        />
        {annotationModel ? (
          <AnnotationsRightPanel
            model={model}
            annotationModel={annotationModel}
            settings={settings}
          />
        ) : null}
        <StacRightPanel
          model={model}
          settings={settings}
        />
        <IdentifyRightPanel
          model={model}
          settings={settings}
          patchGeoJSONFeatureAttributes={patchGeoJSONFeatureAttributes}
        />
      </FloatingPanelDock>
    </>
  );
}
