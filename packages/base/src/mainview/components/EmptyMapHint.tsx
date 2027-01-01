import { IJupyterGISModel } from '@jupytergis/schema';
import { CommandRegistry } from '@lumino/commands';
import React, { useEffect, useState } from 'react';

import { CommandIDs } from '@/src/constants';
import { Button } from '@/src/shared/components/Button';

interface IEmptyMapHintProps {
  model: IJupyterGISModel;
  commands: CommandRegistry;
}

/** Tells how to add a first layer, as long as the map has none. */
export function EmptyMapHint({
  model,
  commands,
}: IEmptyMapHintProps): JSX.Element | null {
  const [isEmpty, setIsEmpty] = useState(false);

  useEffect(() => {
    const update = () =>
      setIsEmpty(
        model.sharedModel.editable &&
          Object.keys(model.getLayers()).length === 0,
      );
    update();
    model.sharedLayersChanged.connect(update);
    return () => {
      model.sharedLayersChanged.disconnect(update);
    };
  }, [model]);

  if (!isEmpty) {
    return null;
  }

  return (
    <div className="pointer-events-none absolute inset-x-0 top-1/4 z-10 flex justify-center px-3">
      <div className="pointer-events-auto flex flex-col items-center gap-3 rounded-xl border bg-popover p-4 text-sm text-popover-foreground shadow-lg">
        Drop a file here to add a layer
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void commands.execute(CommandIDs.addLayerFromUrl)}
          >
            From URL…
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void commands.execute(CommandIDs.addLayerFromUpload)}
          >
            Upload Files…
          </Button>
        </div>
      </div>
    </div>
  );
}
