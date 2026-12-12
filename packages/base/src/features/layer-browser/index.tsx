import { faCheck, faPlus } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  IDict,
  IJGISFormSchemaRegistry,
  IJGISLayer,
  IJGISSource,
  IJupyterGISModel,
  ILayerGalleryEntry,
} from '@jupytergis/schema';
import { Dialog } from '@jupyterlab/apputils';
import { PromiseDelegate, UUID } from '@lumino/coreutils';
import { Signal } from '@lumino/signaling';
import React, { ChangeEvent, MouseEvent, useEffect, useState } from 'react';

import {
  FollowMirrorContext,
  useFollowedState,
} from '@/src/features/follow/useFollowedState';
import { CreationFormWrapper } from '@/src/features/layers/layerCreationFormDialog';
import { getUnsupportedReason } from '@/src/mainview/mapAdapterFeatures';
import { getMapFeatures } from '@/src/mainview/mapFeaturesRegistry';

import CUSTOM_RASTER_IMAGE from '../../../custom_raster.png';

interface ILayerBrowserDialogProps {
  model: IJupyterGISModel;
  registry: ILayerGalleryEntry[];
  formSchemaRegistry: IJGISFormSchemaRegistry;
  okSignalPromise: PromiseDelegate<Signal<Dialog<any>, number>>;
  cancel: () => void;
  registerConfirmHandler?: (fn: () => void) => void;
}

export const LayerBrowserComponent: React.FC<ILayerBrowserDialogProps> = ({
  model,
  registry,
  formSchemaRegistry,
  okSignalPromise,
  cancel,
  registerConfirmHandler,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeLayers, setActiveLayers] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] =
    useState<HTMLElement | null>();
  const [creatingCustomRaster, setCreatingCustomRaster] = useState(false);

  const [galleryWithCategory, setGalleryWithCategory] =
    useState<ILayerGalleryEntry[]>(registry);

  useFollowedState(model, 'layerBrowser:search', searchTerm, setSearchTerm);
  useFollowedState(model, 'layerBrowser:active', activeLayers, setActiveLayers);
  useFollowedState(
    model,
    'layerBrowser:customRaster',
    creatingCustomRaster,
    setCreatingCustomRaster,
  );

  const providers = [...new Set(registry.map((item) => item.provider))];

  const filteredGallery = galleryWithCategory.filter((item) =>
    item.name.toLowerCase().includes(searchTerm),
  );

  const features = getMapFeatures(model);

  useEffect(() => {
    model.sharedModel.layersChanged.connect(handleLayerChange);

    return () => {
      model.sharedModel.layersChanged.disconnect(handleLayerChange);
    };
  }, []);

  /**
   * Track which layers are currently added to the map
   */
  const handleLayerChange = () => {
    // The split is to get rid of the 'Layer' part of the name to match the names in the gallery
    setActiveLayers(
      Object.values(model.sharedModel.layers).map(
        (layer) => layer.name.split(' ')[0],
      ),
    );
  };

  const handleSearchInput = (event: ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(event.target.value.toLowerCase());
  };

  const handleCategoryClick = (event: MouseEvent<HTMLSpanElement>) => {
    const categoryTab = event.target as HTMLElement;
    const sameAsOld = categoryTab.innerText === selectedCategory?.innerText;

    categoryTab.classList.toggle('jGIS-layer-browser-category-selected');
    selectedCategory?.classList.remove('jGIS-layer-browser-category-selected');

    const filteredGallery = sameAsOld
      ? registry
      : registry.filter((item) =>
          item.provider?.includes(categoryTab.innerText),
        );

    setGalleryWithCategory(filteredGallery);
    setSearchTerm('');
    setSelectedCategory(sameAsOld ? null : categoryTab);
  };

  const handleCustomTileClick = () => {
    setCreatingCustomRaster(true);
  };

  /**
   * Add tile layer and source to model
   * @param tile Tile to add
   */
  const handleTileClick = (tile: ILayerGalleryEntry) => {
    const sourceId = UUID.uuid4();

    const sourceModel: IJGISSource = {
      type: tile.sourceType,
      name: tile.name,
      parameters: tile.sourceParameters,
    };

    const layerModel: IJGISLayer = {
      type: tile.layerType,
      parameters: { ...tile.layerParameters, source: sourceId },
      visible: true,
      name: tile.name + ' Layer',
    };

    model.sharedModel.addSource(sourceId, sourceModel);
    model.addLayer(UUID.uuid4(), layerModel);
  };

  if (creatingCustomRaster) {
    // Disconnect any previous handler
    void okSignalPromise.promise.then((value) => {
      value.disconnect(cancel, this);
    });

    return (
      <div className="jGIS-customlayer-form">
        <CreationFormWrapper
          model={model}
          formSchemaRegistry={formSchemaRegistry}
          createLayer={true}
          createSource={true}
          layerType={'RasterLayer'}
          sourceType={'RasterSource'}
          layerData={{
            name: 'Custom Raster',
          }}
          sourceData={{
            url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
            maxZoom: 24,
            minZoom: 0,
            attribution: '(C) OpenStreetMap contributors',
          }}
          okSignalPromise={okSignalPromise}
          cancel={cancel}
          registerConfirmHandler={registerConfirmHandler}
        />
      </div>
    );
  }

  // Ok is like cancel in the case of gallery item selections
  void okSignalPromise.promise.then((value) => {
    value.connect(cancel, this);
  });

  return (
    <div className="jGIS-layer-browser-container">
      <div className="jGIS-layer-browser-header-container">
        <div className="jGIS-layer-browser-header">
          <h2 className="jGIS-layer-browser-header-text">Layer Browser</h2>
          <div className="jGIS-layer-browser-header-search-container">
            <input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={handleSearchInput}
              className="jGIS-layer-browser-header-search"
            />
          </div>
        </div>
        <div className="jGIS-layer-browser-categories">
          {providers.map((provider) => (
            <span
              className="jGIS-layer-browser-category"
              onClick={handleCategoryClick}
            >
              {provider}
            </span>
          ))}
        </div>
      </div>
      <div className="jGIS-layer-browser-grid">
        <div
          className="jGIS-layer-browser-tile jGIS-layer-browser-custom-tile"
          onClick={() => handleCustomTileClick()}
        >
          <div className="jGIS-layer-browser-tile-img-container">
            <img
              className="jGIS-layer-browser-img"
              src={CUSTOM_RASTER_IMAGE}
            />
            <div className="jGIS-layer-browser-icon">
              <FontAwesomeIcon
                style={{ height: 20 }}
                icon={faPlus}
              />
            </div>
          </div>
          <div className="jGIS-layer-browser-text-container">
            <div className="jGIS-layer-browser-text-info">
              <h3 className="jGIS-layer-browser-text-header jGIS-layer-browser-text-general">
                Custom Raster Layer
              </h3>
            </div>
            <p className="jGIS-layer-browser-text-general jGIS-layer-browser-text-source">
              Create A Custom Raster Layer
            </p>
          </div>
        </div>
        {filteredGallery.map((tile) => {
          const unsupportedReason =
            features &&
            getUnsupportedReason(
              features,
              {
                name: tile.name,
                type: tile.layerType,
                visible: true,
                parameters: tile.layerParameters,
              },
              {
                name: tile.name,
                type: tile.sourceType,
                parameters: tile.sourceParameters,
              },
            );

          return (
            <div
              className={
                unsupportedReason
                  ? 'jGIS-layer-browser-tile jGIS-layer-browser-tile-disabled'
                  : 'jGIS-layer-browser-tile'
              }
              onClick={
                unsupportedReason ? undefined : () => handleTileClick(tile)
              }
            >
              <div className="jGIS-layer-browser-tile-img-container">
                <img
                  className="jGIS-layer-browser-img"
                  src={tile.thumbnail}
                />
                {activeLayers.indexOf(tile.name) === -1 ? (
                  <div className="jGIS-layer-browser-icon">
                    <FontAwesomeIcon
                      style={{ height: 20 }}
                      icon={faPlus}
                    />
                  </div>
                ) : (
                  <div className="jGIS-layer-browser-icon jGIS-layer-browser-added">
                    <FontAwesomeIcon
                      style={{ height: 20 }}
                      icon={faCheck}
                    />
                    <p className="jGIS-layer-browser-text-general">Added!</p>
                  </div>
                )}
              </div>
              <div className="jGIS-layer-browser-text-container">
                <div className="jGIS-layer-browser-text-info">
                  <h3 className="jGIS-layer-browser-text-header jGIS-layer-browser-text-general">
                    {tile.name}
                  </h3>
                  {/* <p className="jGIS-layer-browser-text-general jGIS-layer-browser-text-description">
                    {tile.description}
                    placeholder
                  </p> */}
                </div>
                <div>{tile.sourceType}</div>
                <p className="jGIS-layer-browser-text-general jGIS-layer-browser-text-source">
                  {tile.description}
                </p>
                {unsupportedReason && (
                  <p className="jGIS-layer-browser-text-general jGIS-layer-browser-text-unsupported">
                    {unsupportedReason}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export interface ILayerBrowserOptions {
  model: IJupyterGISModel;
  registry: ILayerGalleryEntry[];
  formSchemaRegistry: IJGISFormSchemaRegistry;
  /**
   * Render as a read-only mirror of the collaborator we are following.
   */
  followMirror?: boolean;
}

export class LayerBrowserWidget extends Dialog<boolean> {
  constructor(options: ILayerBrowserOptions) {
    const cancelCallback = () => {
      this.resolve(0);
    };

    let confirmHandler: (() => void) | null = null;
    const registerConfirmHandler = (fn: () => void) => {
      confirmHandler = fn;
    };

    const okSignalPromise = new PromiseDelegate<
      Signal<Dialog<IDict>, number>
    >();

    const body = (
      <FollowMirrorContext.Provider value={!!options.followMirror}>
        <LayerBrowserComponent
          model={options.model}
          registry={options.registry}
          formSchemaRegistry={options.formSchemaRegistry}
          okSignalPromise={okSignalPromise}
          cancel={cancelCallback}
          registerConfirmHandler={registerConfirmHandler}
        />
      </FollowMirrorContext.Provider>
    );

    super({ body, buttons: [Dialog.cancelButton(), Dialog.okButton()] });

    this.id = 'jupytergis::layerBrowser';

    this._getConfirmHandler = () => confirmHandler;
    this.okSignal = new Signal(this);
    okSignalPromise.resolve(this.okSignal);

    // Override default dialog style
    this.addClass('jGIS-layerbrowser-FormDialog');
  }

  resolve(index?: number): void {
    if (index === 0) {
      super.resolve(index);
    }

    if (index === 1) {
      this._getConfirmHandler()?.();
      this.okSignal.emit(1);
      super.resolve(index);
    }
  }

  private _getConfirmHandler: () => (() => void) | null;
  private okSignal: Signal<Dialog<any>, number>;
}
