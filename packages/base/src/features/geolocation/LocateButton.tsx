import { IJupyterGISModel } from '@jupytergis/schema';
import { CommandRegistry } from '@lumino/commands';
import { LocateFixedIcon } from 'lucide-react';
import React from 'react';

import { CommandIDs } from '@/src/constants';
import {
  AccordionItem,
  AccordionTrigger,
} from '@/src/shared/components/Accordion';
import { FloatingPanelId } from '@/src/workspace/panels/floatingPanelDock';
import { useUIState } from '@/src/workspace/panels/hooks/useUIState';

export function LocateButton({
  model,
  commands,
}: {
  model: IJupyterGISModel;
  commands: CommandRegistry;
}) {
  const [active] = useUIState('locationIndicatorActive', model);

  if (!active) {
    return null;
  }

  return (
    <AccordionItem
      value={FloatingPanelId.Locate}
      className="jgis-floating-right-panel border-none"
    >
      <div className="jgis-floating-right-panel-shell">
        <AccordionTrigger
          variant="plain"
          hideChevron
          className="jgis-floating-right-panel-header"
          aria-label="Center on my location"
          title="Center on my location"
          onClick={(event) => {
            event.preventBaseUIHandler();
            void commands.execute(CommandIDs.getGeolocation, {
              filePath: model.filePath,
            });
          }}
        >
          <LocateFixedIcon className="jgis-floating-right-panel-icon" />
        </AccordionTrigger>
      </div>
    </AccordionItem>
  );
}
