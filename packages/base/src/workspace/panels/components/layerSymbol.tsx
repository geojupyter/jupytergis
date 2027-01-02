import React from 'react';

import { DEFAULT_FLAT_STYLE } from '@/src/features/layers/symbology/styleBuilder';

import { ISymbologyColors } from './legendItem';

const DEFAULT_COLOR = DEFAULT_FLAT_STYLE['stroke-color'] as string;

const middle = (colors: string[]): string | undefined =>
  colors[Math.floor(colors.length / 2)];

/**
 * Small drawing of a layer: a dot, a line or an area, in the layer's colors.
 */
export const LayerSymbol: React.FC<{
  geometryType?: string;
  colors: ISymbologyColors;
  className?: string;
}> = ({ geometryType, colors: { fill, stroke }, className }) => {
  let shape: React.ReactNode;

  if (geometryType?.includes('Point')) {
    shape = (
      <circle
        cx="10"
        cy="10"
        r="5.5"
        fill={middle(fill) ?? middle(stroke) ?? DEFAULT_COLOR}
        stroke={middle(stroke) ?? '#fff'}
        strokeWidth="1.5"
      />
    );
  } else if (geometryType?.includes('Line')) {
    shape = (
      <path
        d="M2 15C7 15 8 5 18 5"
        fill="none"
        stroke={middle(stroke) ?? middle(fill) ?? DEFAULT_COLOR}
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    );
  } else if (fill.length > 1) {
    shape = [fill[0], middle(fill), fill[fill.length - 1]].map((color, i) => (
      <rect
        key={i}
        x={2 + i * 5.4}
        y="3.5"
        width="5.4"
        height="13"
        fill={color}
      />
    ));
  } else if (fill.length) {
    shape = (
      <rect
        x="2.5"
        y="3.5"
        width="15"
        height="13"
        rx="2.5"
        fill={fill[0]}
        stroke="rgba(0, 0, 0, 0.35)"
      />
    );
  } else {
    shape = (
      <rect
        x="3"
        y="4"
        width="14"
        height="12"
        rx="2"
        fill="none"
        stroke={middle(stroke) ?? DEFAULT_COLOR}
        strokeWidth="1.8"
        strokeDasharray="3.5 2"
      />
    );
  }

  return (
    <span className={className}>
      <svg
        viewBox="0 0 20 20"
        aria-hidden="true"
      >
        {shape}
      </svg>
    </span>
  );
};
