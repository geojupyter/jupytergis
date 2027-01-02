/*
 * Copyright (c) Jupyter Development Team.
 * Distributed under the terms of the Modified BSD License.
 */

// This file is based on iconimports.ts in @jupyterlab/ui-components, but is manually generated.

import { faCrosshairs } from '@fortawesome/free-solid-svg-icons';
import { LabIcon } from '@jupyterlab/ui-components';

import bookOpenSvgStr from '../../style/icons/book_open.svg';
import clockSvgStr from '../../style/icons/clock-solid.svg';
import columns2SvgStr from '../../style/icons/columns_2.svg';
import dbSvgStr from '../../style/icons/db.svg';
import geoJsonSvgStr from '../../style/icons/geojson.svg';
import geolocationSvgStr from '../../style/icons/geolocation.svg';
import geoPackageSvgStr from '../../style/icons/geopackage.svg';
import helpSvgStr from '../../style/icons/help.svg';
import infoSvgStr from '../../style/icons/info-solid.svg';
import layerBasemapSvgStr from '../../style/icons/layer_basemap.svg';
import layerImageSvgStr from '../../style/icons/layer_image.svg';
import layerTerrainSvgStr from '../../style/icons/layer_terrain.svg';
import logoSvgStr from '../../style/icons/logo.svg';
import logoMiniSvgStr from '../../style/icons/logo_mini.svg';
import logoMiniAlternativeSvgStr from '../../style/icons/logo_mini_alternative.svg';
import logoMiniQGZ from '../../style/icons/logo_mini_qgz.svg';
import markerSvgStr from '../../style/icons/marker.svg';
import moundSvgStr from '../../style/icons/mound.svg';
import nonVisibilitySvgStr from '../../style/icons/nonvisibility.svg';
import pencilSolidSvgStr from '../../style/icons/pencil_solid.svg';
import rasterSvgStr from '../../style/icons/raster.svg';
import scrollSvgStr from '../../style/icons/scroll.svg';
import targetWithCenterSvgStr from '../../style/icons/target_with_center.svg';
import targetWithoutCenterSvgStr from '../../style/icons/target_without_center.svg';
import terminalToolbarSvgStr from '../../style/icons/terminal_toolbar.svg';
import ungroupSvgStr from '../../style/icons/ungroup.svg';
import vectorSquareSvgStr from '../../style/icons/vector_square.svg';
import visibilitySvgStr from '../../style/icons/visibility.svg';

export const logoIcon = new LabIcon({
  name: 'jupytergis::logo',
  svgstr: logoSvgStr,
});

export const logoMiniIcon = new LabIcon({
  name: 'jupytergis::logoMini',
  svgstr: logoMiniSvgStr,
});

export const logoMiniAlternativeIcon = new LabIcon({
  name: 'jupytergis::logoMiniAlternative',
  svgstr: logoMiniAlternativeSvgStr,
});

export const rasterIcon = new LabIcon({
  name: 'jupytergis::raster',
  svgstr: rasterSvgStr,
});

export const layerBasemapIcon = new LabIcon({
  name: 'jupytergis::layerBasemap',
  svgstr: layerBasemapSvgStr,
});

export const layerTerrainIcon = new LabIcon({
  name: 'jupytergis::layerTerrain',
  svgstr: layerTerrainSvgStr,
});

export const layerImageIcon = new LabIcon({
  name: 'jupytergis::layerImage',
  svgstr: layerImageSvgStr,
});

export const visibilityIcon = new LabIcon({
  name: 'jupytergis::visibility',
  svgstr: visibilitySvgStr,
});

export const nonVisibilityIcon = new LabIcon({
  name: 'jupytergis::nonVisibility',
  svgstr: nonVisibilitySvgStr,
});

export const geoJSONIcon = new LabIcon({
  name: 'jupytergis::geoJSON',
  svgstr: geoJsonSvgStr,
});

export const moundIcon = new LabIcon({
  name: 'jupytergis::mound',
  svgstr: moundSvgStr,
});

export const logoMiniIconQGZ = new LabIcon({
  name: 'jupytergis::logoQGZ',
  svgstr: logoMiniQGZ,
});

export const bookOpenIcon = new LabIcon({
  name: 'jupytergis::bookOpen',
  svgstr: bookOpenSvgStr,
});

export const vectorSquareIcon = new LabIcon({
  name: 'jupytergis::vectorSquare',
  svgstr: vectorSquareSvgStr,
});

export const infoIcon = new LabIcon({
  name: 'jupytergis::info',
  svgstr: infoSvgStr,
});

export const clockIcon = new LabIcon({
  name: 'jupytergis::clock',
  svgstr: clockSvgStr,
});

export const dbIcon = new LabIcon({
  name: 'jupytergis::db',
  svgstr: dbSvgStr,
});

export const columns2Icon = new LabIcon({
  name: 'jupytergis::columns2',
  svgstr: columns2SvgStr,
});

export const terminalToolbarIcon = new LabIcon({
  name: 'jupytergis::terminalToolbar',
  svgstr: terminalToolbarSvgStr,
});

export const geolocationIcon = new LabIcon({
  name: 'jupytergis::geolocation',
  svgstr: geolocationSvgStr,
});

export const targetWithoutCenterIcon = new LabIcon({
  name: 'jupytergis::targetWithCenter',
  svgstr: targetWithCenterSvgStr,
});

export const targetWithCenterIcon = new LabIcon({
  name: 'jupytergis::targetWithoutCenter',
  svgstr: targetWithoutCenterSvgStr,
});

export const geoPackageIcon = new LabIcon({
  name: 'jupytergis::geoPackage',
  svgstr: geoPackageSvgStr,
});

export const markerIcon = new LabIcon({
  name: 'jupytergis::marker',
  svgstr: markerSvgStr,
});

export const pencilSolidIcon = new LabIcon({
  name: 'jupytergis::pencilSolid',
  svgstr: pencilSolidSvgStr,
});

export const scrollIcon = new LabIcon({
  name: 'jupytergis::scroll',
  svgstr: scrollSvgStr,
});

export const helpIcon = new LabIcon({
  name: 'jupytergis::help',
  svgstr: helpSvgStr,
});

export const ungroupIcon = new LabIcon({
  name: 'jupytergis::ungroup',
  svgstr: ungroupSvgStr,
});

/**
 * Built as an inline SVG rather than via OL's Icon `color` option as this icon needs a
 * contrasting white stroke and the OL API does not support that in a single icon.
 */
const [crosshairsWidth, crosshairsHeight, , , crosshairsPathData] =
  faCrosshairs.icon;
const crosshairsPath = Array.isArray(crosshairsPathData)
  ? crosshairsPathData.join(' ')
  : crosshairsPathData;
export const locationIndicatorSrc = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  `<svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 ${crosshairsWidth} ${crosshairsHeight}"
  >
    <path
      d="${crosshairsPath}"
      fill="blue"
      stroke="white"
      stroke-width="40"
      paint-order="stroke"
      stroke-linejoin="round"
    />
  </svg>`,
)}`;
