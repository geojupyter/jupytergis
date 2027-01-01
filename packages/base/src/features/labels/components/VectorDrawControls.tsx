import type { IJupyterGISModel } from '@jupytergis/schema';
import {
  ChevronDown,
  Circle,
  MousePointer2,
  Pentagon,
  Spline,
  Trash2,
} from 'lucide-react';
import React from 'react';

import { DrawCustomAttributesDialog } from '@/src/features/labels/components/DrawCustomAttributesDialog';
import { DrawCustomAttributesPreview } from '@/src/features/labels/components/DrawCustomAttributesPreview';
import { Button } from '@/src/shared/components/Button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/src/shared/components/DropdownMenu';
import { cn } from '@/src/shared/components/utils';

const DRAW_GEOMETRIES = [
  { value: 'Point', label: 'Point', icon: Circle },
  { value: 'LineString', label: 'Line', icon: Spline },
  { value: 'Polygon', label: 'Polygon', icon: Pentagon },
  { value: 'Circle', label: 'Circle', icon: Circle },
] as const;

/** Empty string = select/edit mode (no draw tool armed). */
export const DRAW_SELECT_TOOL = '';

const DRAW_STATUS: Record<string, string> = {
  Point: 'Click to add a point.',
  LineString: 'Click to add vertices. Double-click to finish.',
  Polygon: 'Click to add vertices. Double-click to finish.',
  Circle: 'Click to set the center. Click again to set the radius.',
  delete: 'Click a feature to remove it. Click a marked one to keep it.',
};

export interface IVectorDrawControlsProps {
  drawGeometryLabel: string | undefined;
  onDrawGeometryTypeChange: (geometryType: string) => void;
  onToggleDeleteMode: () => void;
  model: IJupyterGISModel;
  drawLayerId?: string;
  /** Showing what a collaborator we follow is doing: look, do not touch. */
  readOnly?: boolean;
  /** The followed collaborator's colour, painted on the tool they have armed. */
  followColor?: string;
}

export function VectorDrawControls({
  drawGeometryLabel,
  onDrawGeometryTypeChange,
  onToggleDeleteMode,
  model,
  drawLayerId,
  readOnly = false,
  followColor,
}: IVectorDrawControlsProps): JSX.Element {
  const geometry = DRAW_GEOMETRIES.find(
    ({ value }) => value === drawGeometryLabel,
  );
  const drawLabel = geometry ? `Draw: ${geometry.label}` : 'Draw geometry';
  const status = drawGeometryLabel ? DRAW_STATUS[drawGeometryLabel] : undefined;

  return (
    <div
      className={cn(
        'jgis-vector-draw-controls',
        readOnly && 'jgis-follow-mirror',
      )}
      style={
        followColor
          ? ({ '--jgis-follow-color': followColor } as React.CSSProperties)
          : undefined
      }
    >
      <p
        className="jgis-vector-draw-controls-status"
        role="status"
      >
        {status}
      </p>
      <div
        className="jgis-vector-draw-controls-row"
        role="group"
        aria-label="Draw tools"
      >
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Modify"
          aria-pressed={!drawGeometryLabel}
          title="Modify"
          disabled={readOnly}
          onClick={() => onDrawGeometryTypeChange(DRAW_SELECT_TOOL)}
        >
          <MousePointer2 />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={drawLabel}
            title={drawLabel}
            data-drawing={geometry ? '' : undefined}
            render={
              <Button
                variant="outline"
                size="sm"
                className="jgis-draw-geometry-trigger"
                disabled={readOnly}
              />
            }
          >
            <span className="jgis-draw-geometry-label">
              {geometry?.label ?? 'Draw'}
            </span>
            <ChevronDown data-icon="inline-end" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side="top"
            className="jgis-draw-geometry-menu"
          >
            <DropdownMenuRadioGroup
              value={geometry?.value ?? DRAW_SELECT_TOOL}
              onValueChange={(value) => {
                if (value !== geometry?.value) {
                  onDrawGeometryTypeChange(value);
                }
              }}
            >
              {DRAW_GEOMETRIES.map(({ value, label, icon: Icon }) => (
                <DropdownMenuRadioItem
                  key={value}
                  value={value}
                  closeOnClick
                >
                  <Icon fill={value === 'Point' ? 'currentColor' : 'none'} />
                  {label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Delete"
          aria-pressed={drawGeometryLabel === 'delete'}
          title="Delete"
          disabled={readOnly}
          onClick={onToggleDeleteMode}
        >
          <Trash2 />
        </Button>
        {drawLayerId ? (
          <DrawCustomAttributesDialog
            model={model}
            drawLayerId={drawLayerId}
            disabled={readOnly}
          />
        ) : null}
      </div>
      {drawLayerId ? (
        <DrawCustomAttributesPreview
          model={model}
          drawLayerId={drawLayerId}
        />
      ) : null}
    </div>
  );
}
