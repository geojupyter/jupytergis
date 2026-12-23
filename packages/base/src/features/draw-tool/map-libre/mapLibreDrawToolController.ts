import type {
  IDict,
  IFeatureStoreFeature,
  IFeatureStoreGeometry,
  IFeatureStoreSource,
  IJGISSource,
  IJupyterGISModel,
  FeatureStoreAddBlockReason,
} from '@jupytergis/schema';
import { showErrorMessage } from '@jupyterlab/apputils';
import { UUID } from '@lumino/coreutils';
import type { FeatureCollection } from 'geojson';
import type { GeoJSONSource, Map as MlMap, MapMouseEvent } from 'maplibre-gl';
import {
  TerraDraw,
  TerraDrawCircleMode,
  TerraDrawFreehandMode,
  TerraDrawLineStringMode,
  TerraDrawPointMode,
  TerraDrawPolygonMode,
  TerraDrawRectangleMode,
  TerraDrawSelectMode,
  type GeoJSONStoreFeatures,
} from 'terra-draw';
import { TerraDrawMapLibreGLAdapter } from 'terra-draw-maplibre-gl-adapter';

import { featureStoreToCollection } from '@/src/shared/featureStoreUtils';

import type {
  IDrawFeatureAttributes,
  IDrawToolAdapter,
} from '../drawToolAdapter';
import { MeasurementLabel } from './measurement';
import {
  appendDrawnPolygon,
  drawnFeatureIds,
  drawnFeatureMode,
  drawnFeatureStamp,
  isDrawnMode,
  mergeAttributeUpdates,
  pickDrawnFeature,
  polygonsForTerraDraw,
  prepareDrawnFeature,
  removeDrawnPolygons,
  replaceDrawnPolygon,
} from './utils';
import type { DrawnMode, IDrawnFeatureMetadata } from './utils';

/** TerraDraw's property value type, derived from its own API. */
type TerraDrawProperties = Parameters<TerraDraw['updateFeatureProperties']>[1];

export interface IMapLibreDrawHost {
  getMap(): MlMap | undefined;
  getModel(): IJupyterGISModel;
  log(
    level: 'debug' | 'info' | 'warning' | 'error' | 'critical',
    message: string,
  ): void;
  onDrawLayerIdChange(layerId: string | undefined): void;
  onDrawGeometryLabelChange(label: string): void;
}

export class MapLibreDrawToolController implements IDrawToolAdapter {
  private _draw: TerraDraw | undefined;
  private _currentDrawLayerId: string | undefined;
  private _currentDrawSourceId: string | undefined;
  private _geometryLabel = '';
  private _deleting = false;
  private _loadedLayerId: string | undefined;
  private _hiddenLayerId: string | undefined;
  private _hiddenSourceId: string | undefined;
  private _shouldNotDeleteFromFile = false;
  // TerraDraw session id -> feature store feature id.
  private _featureStoreIds = new Map<string, string>();

  private _measurement = new MeasurementLabel();

  constructor(private readonly _host: IMapLibreDrawHost) {}

  get currentDrawLayerId(): string | undefined {
    return this._currentDrawLayerId;
  }

  get currentDrawSourceId(): string | undefined {
    return this._currentDrawSourceId;
  }

  start(): void {
    const map = this._host.getMap();

    if (!map || this._draw) {
      return;
    }

    const draw = new TerraDraw({
      adapter: new TerraDrawMapLibreGLAdapter({ map }),
      modes: [
        new TerraDrawPointMode(),
        new TerraDrawLineStringMode(),
        new TerraDrawPolygonMode(),
        new TerraDrawCircleMode(),
        new TerraDrawRectangleMode(),
        new TerraDrawFreehandMode(),
        new TerraDrawSelectMode({
          flags: {
            point: {
              feature: {
                draggable: true,
              },
            },
            linestring: {
              feature: {
                draggable: true,
                coordinates: {
                  midpoints: true,
                  draggable: true,
                  deletable: true,
                },
              },
            },
            polygon: {
              feature: {
                draggable: true,
                coordinates: {
                  midpoints: true,
                  draggable: true,
                  deletable: true,
                },
              },
            },
            rectangle: {
              feature: {
                draggable: true,
                coordinates: {
                  midpoints: true,
                  draggable: true,
                  deletable: true,
                },
              },
            },
            circle: {
              feature: {
                draggable: true,
              },
            },
            freehand: {
              feature: {
                draggable: true,
              },
            },
          },
          keyEvents: {
            deselect: 'Escape',
            delete: 'Delete',
            rotate: null,
            scale: null,
          },
        }),
      ],
    });

    draw.start();
    draw.on('finish', this._onFinish);
    draw.on('change', this._onChange);
    draw.on('select', this._measure);
    draw.on('deselect', this._hideMeasurement);
    map.on('idle', this._onMapIdle);

    this._draw = draw;
    this._setMode(
      !this._deleting
        ? (drawnFeatureMode(this._geometryLabel) ?? 'static')
        : 'static',
    );
  }

  stop(): void {
    this._showHiddenSource();
    this._setDeleting(false);
    this._geometryLabel = '';
    this._host.getMap()?.off('idle', this._onMapIdle);
    this._measurement.hide();
    this._draw?.stop();
    this._draw = undefined;
  }

  handleGeometryTypeChange(drawGeometryLabel: string): void {
    this._setDeleting(false);

    if (!drawGeometryLabel || this._geometryLabel === drawGeometryLabel) {
      this._geometryLabel = '';
      this._setMode('select');
      this._host.onDrawGeometryLabelChange('');

      return;
    }

    this._geometryLabel = drawGeometryLabel;
    this._setMode(drawnFeatureMode(drawGeometryLabel) ?? 'static');
    this._host.onDrawGeometryLabelChange(drawGeometryLabel);
  }

  toggleDeleteMode(): void {
    const deleting = !this._deleting;

    this._geometryLabel = '';
    this._setDeleting(deleting);

    if (!deleting) {
      this._setMode('select');
    }

    this._host.onDrawGeometryLabelChange(deleting ? 'delete' : '');
  }

  enterLayer(): void {
    this._bindSelectedLayer();

    if (
      this._hiddenLayerId &&
      this._hiddenLayerId !== this._currentDrawLayerId
    ) {
      this._showHiddenSource();
    }

    const collection = this._drawCollection();

    if (!collection) {
      return;
    }

    this._loadPolygons(collection);

    if (this._deleting) {
      this._setMode('static');
    } else if (this._geometryLabel === '') {
      this._setMode('select');
    }

    this._hideCurrentSource();
  }

  leaveDrawMode(): void {
    this._setDeleting(false);
    this._geometryLabel = '';
    this._setMode('static');
    this._clearDraw();
    this._showHiddenSource();
    this._currentDrawLayerId = undefined;
    this._currentDrawSourceId = undefined;
    this._loadedLayerId = undefined;
    this._host.onDrawLayerIdChange(undefined);
    this._host.onDrawGeometryLabelChange('');
  }

  deleteAtCoordinate(coordinate: number[]): boolean {
    const draw = this._draw;

    if (!draw || !this._currentDrawLayerId) {
      return false;
    }

    const ids = drawnFeatureIds(
      draw.getFeaturesAtLngLat({ lng: coordinate[0], lat: coordinate[1] }),
    );

    if (ids.length === 0) {
      return this._deleteBaselineFeatureAt({
        lng: coordinate[0],
        lat: coordinate[1],
      });
    }

    // The change handler removes the same ids from the source data.
    draw.removeFeatures(ids);

    return true;
  }

  deleteSelectedFeatures(): boolean {
    const draw = this._draw;

    if (!draw) {
      return false;
    }

    const ids = draw
      .getSnapshot()
      .filter(
        (feature) =>
          feature.properties.selected === true &&
          isDrawnMode(feature.properties.mode),
      )
      .map((feature) => feature.id)
      .filter((id): id is string | number => id !== undefined);

    if (ids.length === 0) {
      return false;
    }

    draw.removeFeatures(ids);

    return true;
  }

  getFeatureAtCoordinate(
    coordinate: number[],
  ): IDrawFeatureAttributes | undefined {
    const hit = this._getFeatureAt(coordinate);

    if (!hit) {
      return undefined;
    }

    return { featureId: String(hit.id), attributes: { ...hit.properties } };
  }

  updateFeatureAttributes(featureId: string, attributes: IDict<any>): boolean {
    const current = this._currentSource();

    if (!current) {
      return false;
    }

    const { sourceId, source } = current;

    if (source.type === 'FeatureStoreSource') {
      return this._updateFeatureStoreAttributes(source, featureId, attributes);
    }

    const collection = featureCollectionData(source);

    if (!collection) {
      return false;
    }

    const index = collection.features.findIndex(
      (feature) =>
        (feature.id !== undefined && String(feature.id) === featureId) ||
        String(feature.properties?._id) === featureId,
    );

    if (index === -1) {
      return false;
    }

    const updatedFeature = {
      ...collection.features[index],
      properties: mergeAttributeUpdates(
        collection.features[index].properties,
        attributes,
      ),
    };
    const features = collection.features.slice();
    features[index] = updatedFeature;

    this._writeSourceData(sourceId, source, {
      type: 'FeatureCollection',
      features,
    });

    // The delta only ever contains user keys, so it can go
    // straight to the shallow update.
    this._draw?.updateFeatureProperties(
      featureId,
      attributes as TerraDrawProperties,
    );

    return true;
  }

  hasFeatureAtCoordinate(coordinate: number[]): boolean {
    return this._getFeatureAt(coordinate) !== undefined;
  }

  private _getFeatureAt(
    coordinate: number[],
  ): GeoJSONStoreFeatures | undefined {
    const draw = this._draw;

    if (!draw || !this._currentDrawLayerId) {
      return undefined;
    }

    const hits = draw.getFeaturesAtLngLat({
      lng: coordinate[0],
      lat: coordinate[1],
    });

    return pickDrawnFeature(hits);
  }

  setDrawLayerId(layerId: string): void {
    this._currentDrawLayerId = layerId;
    this._host.onDrawLayerIdChange(layerId);
  }

  handleViewProjectionChanged(): void {
    // MapLibre data stays in longitude/latitude.
  }

  private _onFinish = (
    id: string | number,
    context: { action: string },
  ): void => {
    const feature = this._draw?.getSnapshotFeature(id);

    if (!feature) {
      return;
    }

    if (context.action === 'draw') {
      this._commit(feature);

      return;
    }

    this._update(feature);
  };

  private _commit(feature: GeoJSONStoreFeatures): void {
    const current = this._currentSource();

    if (!current) {
      return;
    }

    const { sourceId, source } = current;
    const model = this._host.getModel();

    const layerId = this._currentDrawLayerId;
    const metadata = {
      createdAt: new Date().toISOString(),
      creatorClientId: model.getClientId().toString(),
      customAttributes: layerId ? model.getDrawCustomAttributes(layerId) : [],
    };

    if (source.type === 'FeatureStoreSource') {
      this._addFeatureStoreFeature(feature, metadata, source);
      return;
    }

    const collection = featureCollectionData(source);

    if (!collection) {
      return;
    }

    const stamped = prepareDrawnFeature(feature, metadata);

    if (feature.id !== undefined) {
      this._draw?.updateFeatureProperties(
        feature.id,
        drawnFeatureStamp(feature.id, metadata) as TerraDrawProperties,
      );
    }

    this._writeSourceData(
      sourceId,
      source,
      appendDrawnPolygon(collection, stamped),
    );
  }

  private _update(feature: GeoJSONStoreFeatures): void {
    const current = this._currentSource();

    if (!current) {
      return;
    }

    const { sourceId, source } = current;

    if (source.type === 'FeatureStoreSource') {
      this._updateFeatureStoreFeature(feature, source);
      return;
    }

    const collection = featureCollectionData(source);

    if (!collection) {
      return;
    }

    const updatedCollection = replaceDrawnPolygon(collection, feature);

    if (updatedCollection === collection) {
      return;
    }

    this._writeSourceData(sourceId, source, updatedCollection);
  }

  private _onChange = (ids: Array<string | number>, type: string): void => {
    this._updateMeasurement(ids, type);

    if (type !== 'delete' || this._shouldNotDeleteFromFile) {
      return;
    }

    this._removeFromSource(ids);
  };

  /** Measures live while drawing, and while editing a selected shape. */
  private _updateMeasurement(ids: Array<string | number>, type: string): void {
    const labelled = this._measurement.featureId;

    if (type === 'delete') {
      if (labelled !== undefined && ids.includes(labelled)) {
        this._measurement.hide();
      }

      return;
    }

    if (type !== 'create' && type !== 'update') {
      return;
    }

    const mode = this._draw?.getMode();

    if (isDrawnMode(mode)) {
      ids.forEach(this._measure);
    } else if (labelled !== undefined && ids.includes(labelled)) {
      this._measure(labelled);
    }
  }

  private _measure = (id: string | number): void => {
    const map = this._host.getMap();
    const feature = this._draw?.getSnapshotFeature(id);
    const mode = feature?.properties.mode;

    if (!map || !feature) {
      return;
    }

    // Vertex and midpoint helpers can share the mode of the shape they edit.
    if (
      !isDrawnMode(mode) ||
      (mode === 'point') !== (feature.geometry.type === 'Point')
    ) {
      return;
    }

    this._measurement.show(map, id, feature.geometry, mode);
  };

  private _hideMeasurement = (): void => {
    this._measurement.hide();
  };

  private _onDeleteClick = (event: MapMouseEvent): void => {
    const draw = this._draw;

    if (!this._deleting || !draw) {
      return;
    }

    const ids = draw
      .getFeaturesAtLngLat(event.lngLat)
      .filter((feature) => isDrawnMode(feature.properties.mode))
      .map((feature) => feature.id)
      .filter((id) => id !== undefined);

    if (ids.length === 0) {
      this._deleteBaselineFeatureAt(event.lngLat);
      return;
    }

    draw.removeFeatures(ids);
  };

  private _setDeleting(deleting: boolean): void {
    if (this._deleting === deleting) {
      return;
    }

    this._deleting = deleting;
    const map = this._host.getMap();

    if (deleting) {
      map?.on('click', this._onDeleteClick);
      this._setMode('static');

      return;
    }

    map?.off('click', this._onDeleteClick);
  }

  private _clearDraw(): void {
    this._measurement.hide();
    this._shouldNotDeleteFromFile = true;
    this._featureStoreIds.clear();

    try {
      this._draw?.clear();
    } finally {
      this._shouldNotDeleteFromFile = false;
    }
  }

  private _removeFromSource(ids: Array<string | number>): void {
    const current = this._currentSource();

    if (!current) {
      return;
    }

    const { sourceId, source } = current;

    if (source.type === 'FeatureStoreSource') {
      this._removeFeatureStoreFeatures(source, ids);
      return;
    }

    const collection = featureCollectionData(source);

    if (!collection) {
      return;
    }

    const updatedCollection = removeDrawnPolygons(collection, ids);

    if (updatedCollection === collection) {
      return;
    }

    this._writeSourceData(sourceId, source, updatedCollection);
  }

  private _writeSourceData(
    sourceId: string,
    source: IJGISSource,
    data: FeatureCollection,
  ): void {
    const updated: IJGISSource = {
      name: source.name,
      type: source.type,
      parameters: {
        ...source.parameters,
        data,
      },
    };

    this._host.getModel().sharedModel.updateSource(sourceId, updated);
    this._setMapSourceData(sourceId, data);
  }

  /**
   * updateSource rebuilds this source's style layers, so
   * the layer shows again. This keeps it hidden while drawing.
   */
  private _setMapSourceData(sourceId: string, data: FeatureCollection): void {
    const mapSource = this._host.getMap()?.getSource(sourceId);

    if (mapSource?.type !== 'geojson') {
      return;
    }

    void (mapSource as GeoJSONSource).setData(data);
  }

  private _bindSelectedLayer(): void {
    const selected = this._host.getModel().sharedModel.awareness.getLocalState()
      ?.selected?.value;

    if (!selected) {
      return;
    }

    const layerId = Object.keys(selected)[0];

    if (!layerId) {
      return;
    }

    this._currentDrawLayerId = layerId;
    this._host.onDrawLayerIdChange(layerId);

    const sourceId = this._host.getModel().getLayer(layerId)
      ?.parameters?.source;

    this._currentDrawSourceId =
      typeof sourceId === 'string' ? sourceId : undefined;
  }

  private _loadPolygons(collection: FeatureCollection): void {
    const layerId = this._currentDrawLayerId;
    const draw = this._draw;

    if (!layerId || !draw || layerId === this._loadedLayerId) {
      return;
    }

    if (this._loadedLayerId !== undefined) {
      this._clearDraw();
    }

    draw.addFeatures(
      polygonsForTerraDraw(collection) as GeoJSONStoreFeatures[],
    );
    this._loadedLayerId = layerId;
    // Loading saved features fires 'change' too; don't label those.
    this._measurement.hide();
  }

  private _drawCollection(): FeatureCollection | undefined {
    const current = this._currentSource();

    if (!current) {
      return undefined;
    }

    const { source } = current;

    if (source.type === 'FeatureStoreSource') {
      const storeId = this._featureStoreSourceId(source);

      return storeId
        ? featureStoreToCollection(
            this._host.getModel().getFeatureStoreFeatures(storeId),
          )
        : undefined;
    }

    return featureCollectionData(source);
  }

  private _onMapIdle = (): void => {
    if (!this._hiddenSourceId) {
      return;
    }

    // A source write rebuilds the style layers from layer.visible.
    this._applySourceVisibility(this._hiddenSourceId, 'none');
  };

  private _hideCurrentSource(): void {
    const sourceId = this._currentDrawSourceId;
    const layerId = this._currentDrawLayerId;

    if (!sourceId || !layerId) {
      return;
    }

    this._hiddenLayerId = layerId;
    this._hiddenSourceId = sourceId;
    this._applySourceVisibility(sourceId, 'none');
  }

  private _showHiddenSource(): void {
    const sourceId = this._hiddenSourceId;
    const layerId = this._hiddenLayerId;

    if (!sourceId) {
      return;
    }

    const layer = layerId ? this._host.getModel().getLayer(layerId) : undefined;

    this._applySourceVisibility(
      sourceId,
      (layer?.visible ?? true) ? 'visible' : 'none',
    );
    this._hiddenSourceId = undefined;
    this._hiddenLayerId = undefined;
  }

  private _applySourceVisibility(
    sourceId: string,
    visibility: 'visible' | 'none',
  ): void {
    const map = this._host.getMap();
    const layers = map?.getStyle()?.layers;

    if (!map || !layers) {
      return;
    }

    for (const layer of layers) {
      if (!('source' in layer) || layer.source !== sourceId) {
        continue;
      }

      if (map.getLayoutProperty(layer.id, 'visibility') === visibility) {
        continue;
      }

      map.setLayoutProperty(layer.id, 'visibility', visibility);
    }
  }

  private _setMode(mode: DrawnMode | 'select' | 'static'): void {
    if (!this._draw) {
      return;
    }

    this._draw.setMode(mode);
  }

  private _addFeatureStoreFeature(
    feature: GeoJSONStoreFeatures,
    metadata: IDrawnFeatureMetadata,
    source: IJGISSource,
  ): void {
    const model = this._host.getModel();
    const storeId = this._featureStoreSourceId(source);

    if (!storeId || !feature.geometry) {
      return;
    }

    const featureId = UUID.uuid4();
    const props = Object.fromEntries(
      metadata.customAttributes.map((attribute) => [
        attribute.key,
        attribute.value,
      ]),
    );
    const mode = feature.properties?.mode;

    if (isDrawnMode(mode)) {
      props.mode = mode;
    }

    const result = model.addFeatureStoreFeature({
      storeId,
      id: featureId,
      geometry: feature.geometry as IFeatureStoreGeometry,
      props,
    });

    if (!result.ok) {
      this._featureStoreAddError(result.reason);
      return;
    }

    if (feature.id !== undefined) {
      this._featureStoreIds.set(String(feature.id), featureId);
      this._draw?.updateFeatureProperties(feature.id, {
        ...drawnFeatureStamp(feature.id, metadata),
        _id: featureId,
      } as TerraDrawProperties);
    }

    if (result.nearSoftLimit) {
      this._host.log(
        'warning',
        'Feature store overlay is near its soft limit; fold soon.',
      );
    }
  }

  private _updateFeatureStoreFeature(
    feature: GeoJSONStoreFeatures,
    source: IJGISSource,
  ): void {
    const model = this._host.getModel();
    const storeId = this._featureStoreSourceId(source);
    const existing = this._liveStoreFeature(
      storeId,
      this._featureStoreFeatureId(feature.id),
    );

    if (!storeId || !existing || !feature.geometry) {
      return;
    }

    const result = model.setFeatureStoreFeature(storeId, {
      ...existing,
      geometry: feature.geometry as IFeatureStoreGeometry,
      updatedAt: new Date().toISOString(),
      updatedBy: model.getClientId().toString(),
    });

    if (!result.ok) {
      this._featureStoreAddError(result.reason);
    }
  }

  private _updateFeatureStoreAttributes(
    source: IJGISSource,
    featureId: string,
    attributes: IDict<any>,
  ): boolean {
    const model = this._host.getModel();
    const storeId = this._featureStoreSourceId(source);
    const existing = this._liveStoreFeature(
      storeId,
      this._featureStoreFeatureId(featureId),
    );

    if (!storeId || !existing) {
      return false;
    }

    const result = model.setFeatureStoreFeature(storeId, {
      ...existing,
      props: mergeAttributeUpdates(
        existing.props,
        attributes,
      ) as IFeatureStoreFeature['props'],
      updatedAt: new Date().toISOString(),
      updatedBy: model.getClientId().toString(),
    });

    if (!result.ok) {
      return false;
    }

    this._draw?.updateFeatureProperties(
      featureId,
      attributes as TerraDrawProperties,
    );

    return true;
  }

  private _removeFeatureStoreFeatures(
    source: IJGISSource,
    ids: Array<string | number>,
  ): void {
    const model = this._host.getModel();
    const storeId = this._featureStoreSourceId(source);

    if (!storeId) {
      return;
    }

    for (const id of ids) {
      const featureId = this._featureStoreFeatureId(id);

      if (featureId) {
        model.removeFeatureStoreFeature(storeId, featureId, {
          tombstone: true,
        });
      }
    }
  }

  private _deleteBaselineFeatureAt(lngLat: {
    lng: number;
    lat: number;
  }): boolean {
    const map = this._host.getMap();
    const current = this._currentSource();

    if (!map || !current || current.source.type !== 'FeatureStoreSource') {
      return false;
    }

    const baselineSourceId = `${current.sourceId}-baseline`;

    if (!map.getSource(baselineSourceId)) {
      return false;
    }

    const layerIds = (map.getStyle()?.layers ?? [])
      .filter((layer) => 'source' in layer && layer.source === baselineSourceId)
      .map((layer) => layer.id)
      .filter((id) => map.getLayer(id));

    if (layerIds.length === 0) {
      return false;
    }

    const point = map.project(lngLat);
    const hits = map.queryRenderedFeatures(point, { layers: layerIds });

    const ids = [
      ...new Set(
        hits.flatMap((hit) => {
          const id = hit.id ?? hit.properties?.id;

          return id !== undefined && id !== null ? [String(id)] : [];
        }),
      ),
    ];

    if (ids.length === 0) {
      return false;
    }

    this._removeFeatureStoreFeatures(current.source, ids);

    return true;
  }

  /** The bound draw source and its id, or undefined if nothing is bound. */
  private _currentSource():
    | { sourceId: string; source: IJGISSource }
    | undefined {
    const sourceId = this._currentDrawSourceId;
    const source = sourceId
      ? this._host.getModel().getSource(sourceId)
      : undefined;

    return sourceId && source ? { sourceId, source } : undefined;
  }

  private _featureStoreSourceId(source: IJGISSource): string | undefined {
    return (source.parameters as IFeatureStoreSource | undefined)?.storeId;
  }

  /** non-tombstoned store feature with that id. */
  private _liveStoreFeature(
    storeId: string | undefined,
    featureId: string | undefined,
  ): IFeatureStoreFeature | undefined {
    if (!storeId || !featureId) {
      return undefined;
    }

    const existing = this._host.getModel().getFeatureStoreFeatures(storeId)[
      featureId
    ];

    return existing && !existing.deleted ? existing : undefined;
  }

  private _featureStoreFeatureId(
    id: string | number | undefined,
  ): string | undefined {
    if (id === undefined) {
      return undefined;
    }

    // Features loaded from the overlay use their store id as TerraDraw id.
    return this._featureStoreIds.get(String(id)) ?? String(id);
  }

  private _featureStoreAddError(reason: FeatureStoreAddBlockReason): void {
    const messages: Record<string, string> = {
      compacting: 'Cannot add features while folding into baseline.',
      missingStore: 'Feature store overlay is missing for this layer.',
      hardLimit:
        'Overlay hard limit reached. Fold edits into the baseline before adding more.',
    };

    void showErrorMessage(
      'Feature store',
      messages[reason] ?? messages.hardLimit,
    );
  }
}

function featureCollectionData(
  source: IJGISSource,
): FeatureCollection | undefined {
  if (source.type !== 'GeoJSONSource') {
    return undefined;
  }

  const data = (source.parameters as { data?: FeatureCollection } | undefined)
    ?.data;

  if (data?.type !== 'FeatureCollection') {
    return undefined;
  }

  return data;
}
