import type { ColormapArray } from '@carbonplan/zarr-layer';

import { getColorMap } from '@/src/features/layers/symbology/colorRampUtils';

const RAMP_SAMPLE_COUNT = 9;

type RgbColor = [number, number, number];

function parseRgbaString(color: string): RgbColor | undefined {
  const match = /rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/.exec(color);
  if (!match) {
    return undefined;
  }
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

/** Samples a named color ramp into a zarr-layer colormap, or undefined for unknown names. */
export function colormapForRampName(name: string): ColormapArray | undefined {
  const ramp = getColorMap(name as never);
  if (!ramp || ramp.colors.length === 0) {
    return undefined;
  }

  const sampled: RgbColor[] = [];
  for (let sampleIndex = 0; sampleIndex < RAMP_SAMPLE_COUNT; sampleIndex++) {
    const colorIndex = Math.round(
      (sampleIndex * (ramp.colors.length - 1)) / (RAMP_SAMPLE_COUNT - 1),
    );
    const rgb = parseRgbaString(ramp.colors[colorIndex]);
    if (rgb) {
      sampled.push(rgb);
    }
  }
  return sampled.length > 0 ? sampled : undefined;
}
