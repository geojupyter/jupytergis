import { IJupyterGISModel } from '@jupytergis/schema';
import { CommandRegistry } from '@lumino/commands';
import { LocateFixedIcon } from 'lucide-react';
import React from 'react';

import { CommandIDs } from '@/src/constants';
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
    <button
      type="button"
      aria-label="Center on my location"
      title="Center on my location"
      className="absolute right-2 bottom-24 z-10 flex size-9 items-center justify-center rounded-full border bg-popover text-popover-foreground shadow-md hover:bg-accent"
      onClick={() =>
        void commands.execute(CommandIDs.getGeolocation, {
          filePath: model.filePath,
        })
      }
    >
      <LocateFixedIcon className="size-5" />
    </button>
  );
}
