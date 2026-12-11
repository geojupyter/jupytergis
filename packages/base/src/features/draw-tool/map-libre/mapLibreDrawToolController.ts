import type { IJupyterGISModel, IJGISSource } from '@jupytergis/schema';
import type { FeatureCollection } from 'geojson';
import type {
    GeoJSONSource,
    Map as MlMap,
    MapMouseEvent,
} from 'maplibre-gl';
import {
    TerraDraw,
    TerraDrawLineStringMode,
    TerraDrawPointMode,
    TerraDrawPolygonMode,
    TerraDrawSelectMode,
    type GeoJSONStoreFeatures,
} from 'terra-draw';
import { TerraDrawMapLibreGLAdapter } from 'terra-draw-maplibre-gl-adapter';

import type {
    IDrawFeatureAttributes,
    IDrawToolAdapter,
} from '../drawToolAdapter';
import { appendDrawnPolygon } from './appendDrawnPolygon';
import { drawnFeatureMode } from './drawnFeatureMode';
import { polygonsForTerraDraw } from './polygonsForTerraDraw';
import { removeDrawnPolygons } from './removeDrawnPolygons';
import { replaceDrawnPolygon } from './replaceDrawnPolygon';

export interface IMapLibreDrawHost {
    getMap(): MlMap | undefined;
    getModel(): IJupyterGISModel;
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

    constructor(private readonly _host: IMapLibreDrawHost) { }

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
        this._host.getMap()?.off('idle', this._onMapIdle);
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

        const collection = this._featureCollection();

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

    deleteAtCoordinate(): boolean {
        return false;
    }

    deleteSelectedFeatures(): boolean {
        return false;
    }

    getFeatureAtCoordinate(): IDrawFeatureAttributes | undefined {
        return undefined;
    }

    updateFeatureAttributes(): boolean {
        return false;
    }

    hasFeatureAtCoordinate(): boolean {
        return false;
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
        //todo not sure about this
        /**
         * so all of these excep draw triggers the update
         * FinishActions from terra-draw
         * readonly Draw: "draw";
         * readonly Edit: "edit";
         * readonly DeleteCoordinate: "deleteCoordinate";
         * readonly InsertMidpoint: "insertMidpoint";
         * readonly DragCoordinate: "dragCoordinate";
         * readonly DragFeature: "dragFeature";
        * readonly DragCoordinateResize: "dragCoordinateResize";
         */
        this._update(feature);
    };

    private _commit(feature: GeoJSONStoreFeatures): void {
        const sourceId = this._currentDrawSourceId;
        const source = sourceId
            ? this._host.getModel().getSource(sourceId)
            : undefined;
        //todo going to return undef?
        const collection = source ? featureCollectionData(source) : undefined;

        if (!sourceId || !source || !collection) {
            return;
        }

        console.log('updating', collection)
        const data = appendDrawnPolygon(collection, feature);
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

    private _update(feature: GeoJSONStoreFeatures): void {
        const sourceId = this._currentDrawSourceId;
        const source = sourceId
            ? this._host.getModel().getSource(sourceId)
            : undefined;
        const collection = source ? featureCollectionData(source) : undefined;

        if (!sourceId || !source || !collection) {
            return;
        }

        const updatedCollection = replaceDrawnPolygon(collection, feature);

        if (updatedCollection === collection) {
            return;
        }

        const updated: IJGISSource = {
            name: source.name,
            type: source.type,
            parameters: {
                ...source.parameters,
                data: updatedCollection,
            },
        };

        this._host.getModel().sharedModel.updateSource(sourceId, updated);
        this._setMapSourceData(sourceId, updatedCollection);
    }

    private _onChange = (
        ids: Array<string | number>,
        type: string,
    ): void => {
        if (type !== 'delete' || this._shouldNotDeleteFromFile) {
            return;
        }

        this._removeFromSource(ids);
    };

    private _onDeleteClick = (event: MapMouseEvent): void => {
        const draw = this._draw;

        if (!this._deleting || !draw) {
            return;
        }

        const ids = draw
            .getFeaturesAtLngLat(event.lngLat)
            .filter((feature) =>
                feature.properties.mode === 'point' ||
                feature.properties.mode === 'linestring' ||
                feature.properties.mode === 'polygon',
            )
            .map((feature) => feature.id)
            .filter((id) => id !== undefined);

        if (ids.length === 0) {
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
        this._shouldNotDeleteFromFile = true;

        try {
            this._draw?.clear();
        } finally {
            this._shouldNotDeleteFromFile = false;
        }
    }

    private _removeFromSource(ids: Array<string | number>): void {
        const sourceId = this._currentDrawSourceId;
        const source = sourceId
            ? this._host.getModel().getSource(sourceId)
            : undefined;
        const collection = source ? featureCollectionData(source) : undefined;

        if (!sourceId || !source || !collection) {
            return;
        }

        const updatedCollection = removeDrawnPolygons(collection, ids);

        if (updatedCollection === collection) {
            return;
        }

        const updated: IJGISSource = {
            name: source.name,
            type: source.type,
            parameters: {
                ...source.parameters,
                data: updatedCollection,
            },
        };

        this._host.getModel().sharedModel.updateSource(sourceId, updated);
        this._setMapSourceData(sourceId, updatedCollection);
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

        (mapSource as GeoJSONSource).setData(data);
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
    }

    private _featureCollection(): FeatureCollection | undefined {
        const sourceId = this._currentDrawSourceId;

        if (!sourceId) {
            return undefined;
        }

        const source = this._host.getModel().getSource(sourceId);

        if (!source) {
            return undefined;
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

        const layer = layerId
            ? this._host.getModel().getLayer(layerId)
            : undefined;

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

    private _setMode(
        mode: 'point' | 'linestring' | 'polygon' | 'select' | 'static',
    ): void {
        if (!this._draw) {
            return;
        }

        this._draw.setMode(mode);
    }
}

function featureCollectionData(
    source: IJGISSource,
): FeatureCollection | undefined {
    if (source.type !== 'GeoJSONSource') {
        console.log('data', undefined)

        return undefined;
    }

    const data = (source.parameters as { data?: FeatureCollection } | undefined)
        ?.data;

    if (data?.type !== 'FeatureCollection') {
        console.log('data', undefined)

        return undefined;
    }

    console.log('data', data)
    return data;
}
