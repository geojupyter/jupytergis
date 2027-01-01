import { IJupyterGISModel } from '@jupytergis/schema';
import { CommandRegistry } from '@lumino/commands';
import { BookOpenIcon, GlobeIcon, UploadIcon } from 'lucide-react';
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
    <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-3 pb-[12vh] in-[.jgis-narrow]:pb-[30vh] in-[.jp-gis-dropTarget]:invisible">
      <div className="pointer-events-auto flex flex-col items-center rounded-[8px] border border-dashed border-border bg-background p-5 text-center text-foreground">
        <span className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted">
          <UploadIcon className="size-5" />
        </span>
        <div className="text-lg font-semibold">Drop a file to add a layer</div>
        <div className="mt-1 text-xs text-muted-foreground">
          GeoJSON, GeoTIFF, GeoParquet, GeoPackage, shapefile or image
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Button
            size="sm"
            onClick={() => void commands.execute(CommandIDs.addLayerFromUpload)}
          >
            <UploadIcon />
            Upload Files…
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void commands.execute(CommandIDs.addLayerFromUrl)}
          >
            <GlobeIcon />
            From URL…
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void commands.execute(CommandIDs.openLayerBrowser)}
          >
            <BookOpenIcon />
            Browse Layers…
          </Button>
        </div>
      </div>
    </div>
  );
}
