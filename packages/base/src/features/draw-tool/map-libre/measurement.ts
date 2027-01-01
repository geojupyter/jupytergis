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

export function circleFromRing(ring: readonly Position[]): {
  center: Position;
  radius: number;
} {
  const vertices = ring.slice(0, -1);
  const lngs = vertices.map((p) => p[0]);
  const mercatorY = (lat: number) =>
    Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
  const ys = vertices.map((p) => mercatorY(p[1]));

  const midY = (Math.min(...ys) + Math.max(...ys)) / 2;
  const center: Position = [
    (Math.min(...lngs) + Math.max(...lngs)) / 2,
    ((2 * Math.atan(Math.exp(midY)) - Math.PI / 2) * 180) / Math.PI,
  ];
  const centerLngLat = new LngLat(center[0], center[1]);
  const total = vertices.reduce(
    (sum, p) => sum + centerLngLat.distanceTo(new LngLat(p[0], p[1])),
    0,
  );

  return { center, radius: total / vertices.length };
}

export function formatArea(squareMeters: number): string {
  return squareMeters < 1_000_000
    ? `${squareMeters.toFixed(1)} m²`
    : `${(squareMeters / 1_000_000).toFixed(2)} km²`;
}

export function formatCoordinate(position: Position): string {
  return `${position[1].toFixed(5)}, ${position[0].toFixed(5)}`;
}

/** A floating label with the length of a line, the perimeter of a polygon, the radius of a circle, or the location of a point. */
export class MeasurementLabel {
  private _marker: Marker | undefined;
  private _featureId: string | number | undefined;

  get featureId(): string | number | undefined {
    return this._featureId;
  }

  show(
    map: MlMap,
    id: string | number,
    geometry: Geometry,
    mode: string | undefined,
  ): void {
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
    } else if (geometry.type === 'Polygon' && mode === 'circle') {
      positions = geometry.coordinates[0];

      if (positions.length < 4) {
        this.hide();
        return;
      }

      const { center, radius } = circleFromRing(positions);

      anchor = center;
      lines = [
        `Radius: ${formatDistance(radius)}`,
        `Center: ${formatCoordinate(center)}`,
        `Area: ${formatArea(Math.PI * radius * radius)}`,
      ];
    } else if (geometry.type === 'Polygon') {
      positions = geometry.coordinates[0];
      anchor = positions[positions.length - 2];
      lines = [
        `Perimeter: ${formatDistance(pathLength(positions))}`,
        `Lat/Lon: ${formatCoordinate(anchor)}`,
      ];
    } else if (geometry.type === 'Point') {
      anchor = geometry.coordinates;
      lines = [`Lat/Lon: ${formatCoordinate(anchor)}`];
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
      element.className = 'jgis-measurement-label';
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
