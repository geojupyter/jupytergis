import type { Geometry, Position } from 'geojson';
import { LngLat, Marker, type Map as MlMap } from 'maplibre-gl';

export function pathLength(positions: readonly Position[]): number {
  let meters = 0;

  for (let i = 1; i < positions.length; i += 1) {
    const [fromLng, fromLat] = positions[i - 1];
    const [toLng, toLat] = positions[i];

    meters += new LngLat(fromLng, fromLat).distanceTo(new LngLat(toLng, toLat));
  }

  return meters;
}

export function formatDistance(meters: number): string {
  return meters < 1000
    ? `${meters.toFixed(1)} m`
    : `${(meters / 1000).toFixed(2)} km`;
}

export function formatCoordinate(position: Position): string {
  return `${position[1].toFixed(5)}, ${position[0].toFixed(5)}`;
}

/** A floating label with the length of a line, or the perimeter of a polygon. */
export class MeasurementLabel {
  private _marker: Marker | undefined;
  private _featureId: string | number | undefined;

  get featureId(): string | number | undefined {
    return this._featureId;
  }

  show(map: MlMap, id: string | number, geometry: Geometry): void {
    if (
      (geometry.type === 'LineString' && geometry.coordinates.length < 2) ||
      (geometry.type === 'Polygon' &&
        (geometry.coordinates[0]?.length ?? 0) < 2)
    ) {
      this.hide();
      return;
    }

    let positions: Position[];
    let anchor: Position | undefined;
    let lines: string[];

    if (geometry.type === 'LineString') {
      positions = geometry.coordinates;
      anchor = positions[positions.length - 1];
      lines = [
        `Length: ${formatDistance(pathLength(positions))}`,
        `Start: ${formatCoordinate(positions[0])}`,
        `End: ${formatCoordinate(anchor)}`,
      ];
    } else if (geometry.type === 'Polygon') {
      positions = geometry.coordinates[0];
      anchor = positions[positions.length - 2];
      lines = [
        `Perimeter: ${formatDistance(pathLength(positions))}`,
        `Lat/Lon: ${formatCoordinate(anchor)}`,
      ];
    } else {
      this.hide();
      return;
    }

    if (!anchor) {
      this.hide();
      return;
    }

    if (!this._marker) {
      const element = document.createElement('div');
      element.style.cssText =
        'background:#fff;color:#222;padding:2px 6px;border-radius:4px;' +
        'font-size:12px;box-shadow:0 1px 4px rgba(0,0,0,.3);' +
        'pointer-events:none;white-space:nowrap;';
      this._marker = new Marker({
        element,
        anchor: 'bottom',
        offset: [0, -12],
      });
    }

    this._featureId = id;
    this._marker.getElement().textContent = lines.join('\n');
    this._marker.setLngLat([anchor[0], anchor[1]]).addTo(map);
  }

  hide(): void {
    this._marker?.remove();
    this._featureId = undefined;
  }
}
