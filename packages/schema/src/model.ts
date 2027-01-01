import { MapChange } from '@jupyter/ydoc';
import { IChangedArgs } from '@jupyterlab/coreutils';
import { DocumentRegistry } from '@jupyterlab/docregistry';
import { Contents } from '@jupyterlab/services';
import { ISettingRegistry } from '@jupyterlab/settingregistry';
import { PartialJSONObject, UUID } from '@lumino/coreutils';
import { ISignal, Signal } from '@lumino/signaling';
import Ajv from 'ajv';
import { FeatureLike } from 'ol/Feature';

import {
  IJGISComparison,
  IJGISContent,
  IJGISLayer,
  IJGISLayerGroup,
  IJGISLayerItem,
  IJGISLayerTree,
  IJGISLayers,
  IJGISOptions,
  IJGISSource,
  IJGISSources,
  IJGISStoryMap,
  SourceType,
} from './_interface/project/jgis';
import { IStorySegmentLayer } from './_interface/project/layers/storySegmentLayer';
import {
  DEFAULT_PROJECTION,
  DEFAULT_WORLD_EXTENT_3857,
  JupyterGISDoc,
} from './doc';
import { isOverlayNearSoftLimit } from './featureStores';
import {
  AWARENESS_FIELD_KEYS,
  AWARENESS_STATE_FIELDS,
  AwarenessFieldKey,
  IAwarenessFieldChange,
  IAnnotationModel,
  IDict,
  IIdentifiedFeatures,
  IDrawCustomAttribute,
  IDrawCustomAttributePresets,
  IDrawCustomAttributesByLayer,
  IDrawCustomAttributesLayerState,
  IDrawSessionState,
  IJGISLayerDocChange,
  IJGISLayerTreeDocChange,
  IJGISSourceDocChange,
  IJGISUIState,
  IJupyterGISClientState,
  IJupyterGISDoc,
  IDialogViewState,
  IJupyterGISModel,
  IOpenDialogState,
  ISelection,
  IStorySegmentRef,
  IUserData,
  IViewPortState,
  JgisCoordinates,
  Pointer,
  IJupyterGISSettings,
  SelectionType,
} from './interfaces';
import { migrateDocument } from './migrations';
import jgisSchema from './schema/project/jgis.json';
import type {
  IFeatureStoreFeature,
  IFeatureStoreGeometry,
  IFeatureStore,
  IFeatureStoreMeta,
  FeatureStoreAddBlockReason,
  IViewState,
  Modes,
} from './types';

const SETTINGS_ID = '@jupytergis/jupytergis-core:jupytergis-settings';

const SPECTA_STORY_TYPES: IJGISStoryMap['storyType'][] = [
  'guided',
  'Vertical Scroll',
];

const DEFAULT_SETTINGS: IJupyterGISSettings = {
  proxyUrl: '',
  leftPanelDisabled: false,
  rightPanelDisabled: false,
  layersDisabled: false,
  stacBrowserDisabled: false,
  annotationsDisabled: false,
  identifyDisabled: false,
  storyMapsDisabled: false,
  zoomButtonsEnabled: false,
  zoomToLayer: false,
  useServerGdalProcessing: null,
};

// Tiles cover the world, and images and markers are placed in the current view.
const NO_ZOOM_SOURCES: SourceType[] = [
  'RasterSource',
  'RasterDemSource',
  'VectorTileSource',
  'WmsTileSource',
  'OpenEOTileSource',
  'ImageSource',
  'MarkerSource',
];

export class JupyterGISModel implements IJupyterGISModel {
  constructor(options: JupyterGISModel.IOptions) {
    const { annotationModel, sharedModel, settingRegistry } = options;

    if (sharedModel) {
      this._sharedModel = sharedModel;
    } else {
      this._sharedModel = JupyterGISDoc.create();
      this._sharedModel.changed.connect(this._onSharedModelChanged);
    }
    this.sharedModel.awareness.on('change', this._onClientStateChanged);
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', this._onPageExit);
      window.addEventListener('pagehide', this._onPageExit);
    }
    this._sharedModel.metadataChanged.connect(this._metadataChangedHandler);
    this._sharedModel.annotationsChanged.connect(
      this._annotationsChangedHandler,
    );
    this._sharedModel.presetsChanged.connect(this._presetsChangedHandler);
    this._sharedModel.featureStoresChanged.connect(
      this._featureStoresChangedHandler,
    );
    this.annotationModel = annotationModel;
    this.settingRegistry = settingRegistry;
    this._pathChanged = new Signal<JupyterGISModel, string>(this);
    this._settingsChanged = new Signal<JupyterGISModel, string>(this);

    this._jgisSettings = { ...DEFAULT_SETTINGS };

    this._viewState = {};

    this.settingsReady = new Promise((resolve) => {
      this._settingsReadyResolve = resolve;
    });

    void this.initSettings();
  }

  /**
   * Initialize custom settings for JupyterLab.
   */
  async initSettings() {
    if (this.settingRegistry) {
      try {
        const setting = await this.settingRegistry.load(SETTINGS_ID);
        this._settings = setting;

        this._updateLocalSettings();
        this._settingsReadyResolve();

        setting.changed.connect(() => {
          const oldSettings = { ...this._jgisSettings };
          this._updateLocalSettings();
          const newSettings = this._jgisSettings;

          const keys = Object.keys(
            DEFAULT_SETTINGS,
          ) as (keyof IJupyterGISSettings)[];

          keys.forEach((key) => {
            if (oldSettings[key] !== newSettings[key]) {
              this._settingsChanged.emit(key);
            }
          });
        });
      } catch (error) {
        console.error(`Failed to load settings for ${SETTINGS_ID}:`, error);
        this._jgisSettings = { ...DEFAULT_SETTINGS };
        this._settingsReadyResolve();
      }
    } else {
      this._settingsReadyResolve();
    }
  }

  private _updateLocalSettings(): void {
    const composite = this._settings.composite;

    this._jgisSettings = Object.entries(DEFAULT_SETTINGS).reduce(
      (acc, [key, defaultValue]) => {
        const typedKey = key as keyof IJupyterGISSettings;
        const compositeValue = composite[typedKey];
        (acc as any)[typedKey] = compositeValue ?? defaultValue;
        return acc;
      },
      {} as typeof DEFAULT_SETTINGS,
    );
  }

  get jgisSettings(): IJupyterGISSettings {
    return this._jgisSettings;
  }

  /**
   * Expose the settingsChanged signal for external use.
   */
  get settingsChanged(): ISignal<JupyterGISModel, string> {
    return this._settingsChanged;
  }

  /**
   * Return stored settings.
   */
  async getSettings(): Promise<ISettingRegistry.ISettings> {
    return this._settings;
  }

  getFeaturesForCurrentTile({ sourceId }: { sourceId: string }): FeatureLike[] {
    return Array.from(this._tileFeatureCache.get(sourceId) ?? []);
  }

  get tileFeaturesChanged(): ISignal<this, string> {
    return this._tileFeaturesChanged;
  }

  syncTileFeatures({
    sourceId,
    features,
  }: {
    sourceId: string;
    features: FeatureLike[];
  }): void {
    let featureSet = this._tileFeatureCache.get(sourceId);

    if (!featureSet) {
      featureSet = new Set();
      this._tileFeatureCache.set(sourceId, featureSet);
    }
    const before = featureSet.size;
    features.forEach((feature) => featureSet.add(feature));
    if (featureSet.size > before) {
      this._tileFeaturesChanged.emit(sourceId);
    }
  }

  replaceTileFeatures({
    sourceId,
    features,
  }: {
    sourceId: string;
    features: Map<string, FeatureLike>;
  }): void {
    const nextKeys = new Set(features.keys());
    const previousKeys = this._tileFeatureCacheKeys.get(sourceId);

    const keysUnchanged =
      previousKeys !== undefined &&
      previousKeys.size === nextKeys.size &&
      [...previousKeys].every((key) => nextKeys.has(key));

    this._tileFeatureCache.set(sourceId, new Set(features.values()));
    this._tileFeatureCacheKeys.set(sourceId, nextKeys);

    if (!keysUnchanged) {
      this._tileFeaturesChanged.emit(sourceId);
    }
  }

  clearTileFeatures(sourceId: string): void {
    const hadFeatures = this._tileFeatureCache.delete(sourceId);
    this._tileFeatureCacheKeys.delete(sourceId);

    if (hadFeatures) {
      this._tileFeaturesChanged.emit(sourceId);
    }
  }

  private _onSharedModelChanged = (sender: any, changes: any): void => {
    if (changes && changes?.objectChange?.length) {
      this._contentChanged.emit(void 0);
      this.dirty = true;
    }
  };

  readonly collaborative =
    document.querySelectorAll('[data-jupyter-lite-root]')[0] === undefined;

  get sharedModel(): IJupyterGISDoc {
    return this._sharedModel;
  }

  get isDisposed(): boolean {
    return this._isDisposed;
  }

  get contentChanged(): ISignal<this, void> {
    return this._contentChanged;
  }

  get stateChanged(): ISignal<this, IChangedArgs<any, any, string>> {
    return this._stateChanged;
  }

  get pathChanged(): ISignal<IJupyterGISModel, string> {
    return this._pathChanged;
  }

  get themeChanged(): Signal<
    this,
    IChangedArgs<string, string | null, string>
  > {
    return this._themeChanged;
  }

  get currentUserId(): number | undefined {
    return this.sharedModel?.awareness.clientID;
  }

  get users(): IUserData[] {
    this._usersMap = this._sharedModel?.awareness.getStates();
    const users: IUserData[] = [];
    if (this._usersMap) {
      this._usersMap.forEach((val, key) => {
        users.push({ userId: key, userData: val.user });
      });
    }
    return users;
  }

  get userChanged(): ISignal<this, IUserData[]> {
    return this._userChanged;
  }

  get dirty(): boolean {
    return this._dirty;
  }

  set dirty(value: boolean) {
    this._dirty = value;
  }

  get readOnly(): boolean {
    return this._readOnly;
  }
  set readOnly(value: boolean) {
    this._readOnly = value;
  }

  get localState(): IJupyterGISClientState | null {
    return this.sharedModel.awareness.getLocalState() as IJupyterGISClientState | null;
  }

  get selectedChanged(): ISignal<
    this,
    IAwarenessFieldChange<IJupyterGISClientState['selected']>
  > {
    return this._selectedChanged;
  }

  get pointerChanged(): ISignal<
    this,
    IAwarenessFieldChange<IJupyterGISClientState['pointer']>
  > {
    return this._pointerChanged;
  }

  get viewportStateChanged(): ISignal<
    this,
    IAwarenessFieldChange<IJupyterGISClientState['viewportState']>
  > {
    return this._viewportStateChanged;
  }

  get identifiedFeaturesChanged(): ISignal<
    this,
    IAwarenessFieldChange<IJupyterGISClientState['identifiedFeatures']>
  > {
    return this._identifiedFeaturesChanged;
  }

  get drawCustomAttributesChanged(): ISignal<
    this,
    IAwarenessFieldChange<IJupyterGISClientState['drawCustomAttributes']>
  > {
    return this._drawCustomAttributesChanged;
  }

  get drawSessionChanged(): ISignal<
    this,
    IAwarenessFieldChange<IJupyterGISClientState['drawSession']>
  > {
    return this._drawSessionChanged;
  }

  get openDialogChanged(): ISignal<
    this,
    IAwarenessFieldChange<IJupyterGISClientState['openDialog']>
  > {
    return this._openDialogChanged;
  }

  get dialogStateChanged(): ISignal<
    this,
    IAwarenessFieldChange<IJupyterGISClientState['dialogState']>
  > {
    return this._dialogStateChanged;
  }

  get dialogViewChanged(): ISignal<
    this,
    IAwarenessFieldChange<IJupyterGISClientState['dialogView']>
  > {
    return this._dialogViewChanged;
  }

  get remoteUserChanged(): ISignal<
    this,
    IAwarenessFieldChange<IJupyterGISClientState['remoteUser']>
  > {
    return this._remoteUserChanged;
  }

  get temporalControllerActiveChanged(): ISignal<
    this,
    IAwarenessFieldChange<IJupyterGISClientState['isTemporalControllerActive']>
  > {
    return this._temporalControllerActiveChanged;
  }

  get sharedOptionsChanged(): ISignal<IJupyterGISDoc, MapChange> {
    return this.sharedModel.optionsChanged;
  }

  get sharedLayersChanged(): ISignal<IJupyterGISDoc, IJGISLayerDocChange> {
    return this.sharedModel.layersChanged;
  }

  get sharedLayerTreeChanged(): ISignal<
    IJupyterGISDoc,
    IJGISLayerTreeDocChange
  > {
    return this.sharedModel.layerTreeChanged;
  }

  get sharedSourcesChanged(): ISignal<IJupyterGISDoc, IJGISSourceDocChange> {
    return this.sharedModel.sourcesChanged;
  }

  get disposed(): ISignal<JupyterGISModel, void> {
    return this._disposed;
  }

  get sharedMetadataChanged(): ISignal<this, MapChange> {
    return this._sharedMetadataChanged;
  }

  get sharedAnnotationsChanged(): ISignal<this, MapChange> {
    return this._sharedAnnotationsChanged;
  }

  get sharedPresetsChanged(): ISignal<this, MapChange> {
    return this._sharedPresetsChanged;
  }

  get zoomToPositionSignal(): ISignal<this, string> {
    return this._zoomToPositionSignal;
  }

  set isTemporalControllerActive(isActive: boolean) {
    this._isTemporalControllerActive = isActive;
  }

  get isTemporalControllerActive(): boolean {
    return this._isTemporalControllerActive;
  }

  centerOnPosition(id: string) {
    this._zoomToPositionSignal.emit(id);
  }

  dispose(): void {
    this._storyPreviewActive = false;
    if (this._isDisposed) {
      return;
    }
    this._isDisposed = true;
    if (typeof window !== 'undefined') {
      window.removeEventListener('beforeunload', this._onPageExit);
      window.removeEventListener('pagehide', this._onPageExit);
    }
    this._sharedModel.dispose();
    this._disposed.emit();
    Signal.clearData(this);
  }

  toString(): string {
    // Trailing newline for POSIX compliance (e.g. end-of-file-fixer pre-commit hook)
    return JSON.stringify(this.getContent(), null, 2) + '\n';
  }

  fromString(data: string): void {
    const jsonData: IJGISContent = migrateDocument(
      JSON.parse(data),
    ) as IJGISContent;
    const ajv = new Ajv();
    const validate = ajv.compile(jgisSchema);
    const valid = validate(jsonData);

    if (!valid) {
      let errorMsg = 'JupyterGIS format errors:\n';
      for (const error of validate.errors || []) {
        errorMsg = `${errorMsg}- ${error.instancePath} ${error.message}\n`;
      }
      console.warn(errorMsg);
    }

    this.sharedModel.transact(() => {
      this.sharedModel.sources = jsonData.sources ?? {};
      this.sharedModel.layers = jsonData.layers ?? {};
      this.sharedModel.layerTree = jsonData.layerTree ?? [];
      this.sharedModel.stories = jsonData.stories ?? {};
      this.sharedModel.options = jsonData.options ?? {
        latitude: 0,
        longitude: 0,
        zoom: 0,
        bearing: 0,
        pitch: 0,
        projection: DEFAULT_PROJECTION,
        extent: [...DEFAULT_WORLD_EXTENT_3857],
      };
      this.sharedModel.annotations = jsonData.annotations ?? {};
      this.sharedModel.presets = jsonData.presets ?? {};
      this.sharedModel.featureStores = {};
      this.sharedModel.metadata = jsonData.metadata ?? {};
    });
    this.dirty = true;
  }

  toJSON(): PartialJSONObject {
    return JSON.parse(this.toString());
  }

  fromJSON(_data: PartialJSONObject): void {
    // nothing to do
  }

  initialize(): void {
    //
  }

  getWorker(): Worker {
    return JupyterGISModel.worker;
  }

  readonly flyToGeometrySignal = new Signal<this, any>(this);
  readonly deleteDrawSelection = new Signal<this, { deleted: boolean }>(this);
  readonly highlightFeatureSignal = new Signal<this, any>(this);
  readonly updateBboxSignal = new Signal<this, any>(this);
  readonly projectionChangedSignal = new Signal<this, string>(this);
  readonly modeChanged = new Signal<this, Modes>(this);

  getContent(): IJGISContent {
    return {
      sources: this.sharedModel.sources,
      layers: this.sharedModel.layers,
      layerTree: this.sharedModel.layerTree,
      options: this.sharedModel.options,
      stories: this.sharedModel.stories,
      annotations: this.sharedModel.annotations,
      presets: this.sharedModel.presets,
      metadata: this.sharedModel.metadata,
    };
  }

  getViewState(): IViewState {
    return this._viewState;
  }

  /**
   * Getter for the contents manager.
   */
  get contentsManager(): Contents.IManager | undefined {
    return this._contentsManager;
  }

  /**
   * Setter for the contents manager.
   * Also updates the file path.
   */
  set contentsManager(manager: Contents.IManager | undefined) {
    this._contentsManager = manager;
  }

  /**
   * Getter for the file path associated with the contents manager.
   */
  get filePath(): string {
    return this._filePath;
  }

  /**
   * Setter for the file path associated with the contents manager.
   */
  set filePath(path: string) {
    this._filePath = path;
    this._pathChanged.emit(path);
  }

  /**
   * Whether the document is backed by a QGIS file (`.qgs`/`.qgz`).
   */
  get isQgisDocument(): boolean {
    const path = this._filePath?.toLowerCase() ?? '';
    return path.endsWith('.qgs') || path.endsWith('.qgz');
  }

  getLayers(): IJGISLayers {
    return this.sharedModel.layers;
  }

  getSources(): IJGISSources {
    return this.sharedModel.sources;
  }

  getLayerTree(): IJGISLayerTree {
    return this.sharedModel.layerTree;
  }

  getLayer(id: string): IJGISLayer | undefined {
    return this.sharedModel.getLayer(id);
  }

  getExtent(id: string): number[] | undefined {
    return this._viewState[id]?.extent;
  }

  getLayerOrSource(id: string): IJGISLayer | IJGISSource | undefined {
    return this.sharedModel.getLayer(id) ?? this.sharedModel.getLayerSource(id);
  }

  getSource(id: string): IJGISSource | undefined {
    return this.sharedModel.getLayerSource(id);
  }

  /**
   * Get a {[key: id]: name} dictionary of sources for a given source type
   * @param type The required source type
   */
  getSourcesByType(type: string): { [key: string]: string } {
    const sources: { [key: string]: string } = {};
    for (const sourceId of Object.keys(this.getSources() || {})) {
      const source = this.getSource(sourceId);
      if (source?.type === type) {
        sources[sourceId] = source.name;
      }
    }
    return sources;
  }

  /**
   * Add a layer group in the layer tree.
   *
   * @param name - the name of the group.
   * @param groupName - (optional) the name of the parent group in which to include the
   *   new group.
   * @param position - (optional) the index of the new group in its parent group or
   *   from root of layer tree.
   */
  addGroup(name: string, groupName?: string, position?: number): void {
    const indexesPath = Private.findItemPath(this.getLayerTree(), name);
    if (indexesPath.length) {
      console.warn(`The group "${groupName}" already exist in the layer tree`);
      return;
    }
    const item: IJGISLayerGroup = {
      name,
      layers: [],
    };
    this._addLayerTreeItem(item, groupName, position);
  }

  /**
   * Add a layer in the layer tree and the layers list.
   *
   * @param id - the ID of the layer.
   * @param layer - the layer object.
   * @param groupName - (optional) the name of the group in which to include the new
   *   layer.
   * @param position - (optional) the index of the new layer in its parent group or
   *   from root of layer tree.
   */
  addLayer(
    id: string,
    layer: IJGISLayer,
    groupName?: string,
    position?: number,
  ): void {
    if (!this.getLayer(id)) {
      this.sharedModel.addLayer(id, layer);
      this.syncLastAddedLayer(id);

      const source = this.getSource(layer.parameters?.source);
      if (
        this._jgisSettings.zoomToLayer &&
        source &&
        !NO_ZOOM_SOURCES.includes(source.type)
      ) {
        this.centerOnPosition(id);
      }
    }

    this._addLayerTreeItem(id, groupName, position);
  }

  /**
   * Update layer's extent and zoom in model's view state
   */
  updateLayerViewState(id: string, view: IViewState[string]): void {
    const layer = this.getLayer(id);
    this._viewState[id] = {
      ...this._viewState[id],
      ...view,
      layerId: id,
      layerName: layer?.name,
    };
  }

  removeLayer(layer_id: string) {
    const layer = this._sharedModel.getLayer(layer_id);
    const source_id = layer?.parameters?.source;

    this.clearDrawCustomAttributesForLayer(layer_id);
    this._removeLayerTreeLayer(this.getLayerTree(), layer_id);
    this.sharedModel.removeLayer(layer_id);

    if (layer?.type === 'StorySegmentLayer') {
      // remove this layer id from story maps
      Object.entries(this.sharedModel.stories).forEach(
        ([storyMapId, storyMap]) => {
          if (storyMap.storySegments?.includes(layer_id)) {
            const updatedStorySegments = storyMap.storySegments.filter(
              (id) => id !== layer_id,
            );
            this.sharedModel.updateStoryMap(storyMapId, {
              ...storyMap,
              storySegments: updatedStorySegments,
            });
          }
        },
      );
    } else {
      if (source_id) {
        this.removeSource(source_id);
      }
    }
  }

  removeSource(sourceId: string): void {
    this.sharedModel.removeSource(sourceId);
  }

  setOptions(value: IJGISOptions) {
    this._sharedModel.options = value;
  }

  getOptions(): IJGISOptions {
    return this._sharedModel.options;
  }

  syncViewport(viewport?: IViewPortState, emitter?: string): void {
    this.sharedModel.awareness.setLocalStateField(
      AWARENESS_STATE_FIELDS.viewportState,
      {
        value: viewport,
        emitter,
      },
    );
  }

  syncPointer(pointer?: Pointer, emitter?: string): void {
    this.sharedModel.awareness.setLocalStateField(
      AWARENESS_STATE_FIELDS.pointer,
      {
        value: pointer,
        emitter,
      },
    );
  }

  syncSelected(value: { [key: string]: ISelection }, emitter?: string): void {
    this.sharedModel.awareness.setLocalStateField(
      AWARENESS_STATE_FIELDS.selected,
      {
        value,
        emitter,
      },
    );
  }

  syncLastAddedLayer(layerId: string): void {
    this.sharedModel.awareness.setLocalStateField(
      AWARENESS_STATE_FIELDS.lastAddedLayer,
      {
        layerId,
      },
    );
  }
  get selected(): { [key: string]: ISelection } | undefined {
    return this.localState?.selected?.value;
  }

  set selected(value: { [key: string]: ISelection } | undefined) {
    this.syncSelected(value || {}, this.getClientId().toString());
  }

  syncIdentifiedFeatures(
    features: IIdentifiedFeatures,
    emitter?: string,
  ): void {
    this.sharedModel.awareness.setLocalStateField(
      AWARENESS_STATE_FIELDS.identifiedFeatures,
      {
        value: features,
        emitter,
      },
    );
  }

  syncDrawCustomAttributes(
    attributesByLayer: IDrawCustomAttributesByLayer,
    emitter?: string,
  ): void {
    this.sharedModel.awareness.setLocalStateField(
      AWARENESS_STATE_FIELDS.drawCustomAttributes,
      {
        value: attributesByLayer,
        emitter,
      },
    );
  }

  getDrawCustomAttributes(layerId: string): IDrawCustomAttribute[] {
    let winner: IDrawCustomAttributesLayerState | undefined;
    let winnerClientId: number | undefined;

    for (const [clientId, state] of this.sharedModel.awareness.getStates()) {
      const layerState = (state as IJupyterGISClientState | null)
        ?.drawCustomAttributes?.value?.[layerId];

      if (!layerState) {
        continue;
      }

      if (
        !winner ||
        layerState.updatedAt > winner.updatedAt ||
        (layerState.updatedAt === winner.updatedAt &&
          clientId > (winnerClientId ?? -1))
      ) {
        winner = layerState;
        winnerClientId = clientId;
      }
    }

    return winner?.attributes ?? [];
  }

  setDrawCustomAttributesForLayer(
    layerId: string,
    attributes: IDrawCustomAttribute[],
    emitter?: string,
  ): void {
    const current = {
      ...this.localState?.drawCustomAttributes?.value,
    };

    current[layerId] = {
      updatedAt: Date.now(),
      attributes,
    };

    this.syncDrawCustomAttributes(current, emitter);
  }

  clearDrawCustomAttributesForLayer(layerId: string, emitter?: string): void {
    const current = this.localState?.drawCustomAttributes?.value;
    if (!current || !(layerId in current)) {
      return;
    }

    const next = { ...current };
    next[layerId] = {
      updatedAt: Date.now(),
      attributes: [],
    };

    this.syncDrawCustomAttributes(next, emitter);
  }

  getDrawCustomAttributePresets(): IDrawCustomAttributePresets {
    return this.sharedModel.getPresets();
  }

  setDrawCustomAttributePreset(
    name: string,
    attributes: IDrawCustomAttribute[],
  ): void {
    this.sharedModel.setPreset(name, attributes);
  }

  syncDrawSession(session: IDrawSessionState | null, emitter?: string): void {
    this.sharedModel.awareness.setLocalStateField(
      AWARENESS_STATE_FIELDS.drawSession,
      {
        value: session,
        emitter,
      },
    );
  }

  syncOpenDialog(dialog: IOpenDialogState | null, emitter?: string): void {
    this.sharedModel.awareness.setLocalStateField(
      AWARENESS_STATE_FIELDS.openDialog,
      {
        value: dialog,
        emitter,
      },
    );
  }

  syncDialogState(state: IDict | null, emitter?: string): void {
    this.sharedModel.awareness.setLocalStateField(
      AWARENESS_STATE_FIELDS.dialogState,
      {
        value: state,
        emitter,
      },
    );
  }

  setDialogStateKey(key: string, value: unknown, emitter?: string): void {
    this.syncDialogState(
      {
        ...this.localState?.dialogState?.value,
        [key]: value,
      },
      emitter,
    );
  }

  syncDialogView(view: IDialogViewState | null, emitter?: string): void {
    this.sharedModel.awareness.setLocalStateField(
      AWARENESS_STATE_FIELDS.dialogView,
      {
        value: view,
        emitter,
      },
    );
  }

  updateDialogView(patch: Partial<IDialogViewState>, emitter?: string): void {
    const current = this.localState?.dialogView?.value;
    if (!current) {
      return;
    }
    this.syncDialogView({ ...current, ...patch }, emitter);
  }

  getFeatureStore(storeId: string): IFeatureStore | undefined {
    return this.sharedModel.getFeatureStore(storeId);
  }

  getFeatureStoreFeatures(
    storeId: string,
  ): Record<string, IFeatureStoreFeature> {
    return this.sharedModel.getFeatureStoreFeatures(storeId);
  }

  setFeatureStoreFeature(
    storeId: string,
    feature: IFeatureStoreFeature,
  ): { ok: true } | { ok: false; reason: FeatureStoreAddBlockReason } {
    return this.sharedModel.setFeatureStoreFeature(storeId, feature);
  }

  addFeatureStoreFeature(args: {
    storeId: string;
    geometry: IFeatureStoreGeometry;
    props?: IFeatureStoreFeature['props'];
    id?: string;
  }):
    | { ok: true; nearSoftLimit: boolean; feature: IFeatureStoreFeature }
    | { ok: false; reason: FeatureStoreAddBlockReason } {
    const feature: IFeatureStoreFeature = {
      id: args.id ?? UUID.uuid4(),
      geometry: args.geometry,
      props: args.props ?? {},
      updatedAt: new Date().toISOString(),
      updatedBy: this.getClientId().toString(),
    };

    const result = this.setFeatureStoreFeature(args.storeId, feature);
    if (!result.ok) {
      return result;
    }

    const store = this.getFeatureStore(args.storeId);
    return {
      ok: true,
      feature,
      nearSoftLimit: store ? isOverlayNearSoftLimit(store) : false,
    };
  }

  removeFeatureStoreFeature(
    storeId: string,
    featureId: string,
    options: { tombstone?: boolean } = {},
  ): void {
    this.sharedModel.removeFeatureStoreFeature(storeId, featureId, {
      tombstone: options.tombstone,
      updatedBy: this.getClientId().toString(),
    });
  }

  clearFeatureStoreOverlay(storeId: string): void {
    this.sharedModel.clearFeatureStoreOverlay(storeId);
  }

  updateFeatureStoreMeta(
    storeId: string,
    meta: Partial<IFeatureStoreMeta>,
  ): void {
    this.sharedModel.updateFeatureStoreMeta(storeId, meta);
  }

  get featureStoresChanged(): ISignal<IJupyterGISModel, MapChange> {
    return this._featureStoresChanged;
  }

  setUserToFollow(userId?: number): void {
    if (this._sharedModel) {
      this._sharedModel.awareness.setLocalStateField(
        AWARENESS_STATE_FIELDS.remoteUser,
        userId,
      );
    }
  }

  setEditingItem(type: SelectionType, itemId: string): void {
    this._editing = { type, itemId };
    this._editingChanged.emit(this._editing);
  }

  clearEditingItem(): void {
    this._editing = null;
    this._editingChanged.emit(null);
  }

  get editing(): { type: SelectionType; itemId: string } | null {
    return this._editing;
  }

  get editingChanged(): ISignal<
    this,
    { type: SelectionType; itemId: string } | null
  > {
    return this._editingChanged;
  }

  getClientId(): number {
    return this.sharedModel.awareness.clientID;
  }

  /**
   * Check if the application is running in Specta mode.
   * Specta mode is enabled when the URL contains 'specta' AND the model has stories.
   *
   * @returns True if running in Specta mode
   */
  isSpectaMode(): boolean {
    const hasStories = Object.keys(this.sharedModel.stories).length > 0;
    const isSpecta = !!document.querySelector('meta[name="specta-config"]');
    const storyType = this.getSelectedStory().story?.storyType;
    const isModeForSpecta =
      storyType !== undefined && SPECTA_STORY_TYPES.includes(storyType);

    return isSpecta && hasStories && isModeForSpecta;
  }

  /**
   * Whether the in-lab story presentation preview is active (session-only).
   */
  isStoryPreviewActive(): boolean {
    return this._storyPreviewActive;
  }

  /**
   * Whether the story viewer presentation UI should be shown (Specta or
   * in-lab preview).
   */
  isStoryPresentationActive(): boolean {
    return this.isSpectaMode() || this._storyPreviewActive;
  }

  /**
   * Whether the current story supports presentation preview.
   */
  canUseStoryPreview(): boolean {
    const storySegments = this.getSelectedStory().story?.storySegments;
    return (
      !this.jgisSettings.storyMapsDisabled &&
      !!storySegments &&
      storySegments.length >= 1 &&
      this._isStoryTypeSupportedForPresentation(
        this.getSelectedStory().story?.storyType,
      )
    );
  }

  setStoryPreviewActive(active: boolean): void {
    if (active && !this.canUseStoryPreview()) {
      return;
    }

    if (this._storyPreviewActive === active) {
      return;
    }

    this._storyPreviewActive = active;
    this._storyPreviewActiveChanged.emit(active);
  }

  get storyPreviewActiveChanged(): ISignal<this, boolean> {
    return this._storyPreviewActiveChanged;
  }

  private _isStoryTypeSupportedForPresentation(
    storyType: IJGISStoryMap['storyType'] | undefined,
  ): boolean {
    return storyType !== undefined && SPECTA_STORY_TYPES.includes(storyType);
  }

  /**
   * Placeholder in case we eventually want to support multiple stories
   * @returns First/only story
   */
  getSelectedStory(): {
    storyId: string;
    story: IJGISStoryMap | undefined;
  } {
    const stories = this.sharedModel.stories;
    const storyId = Object.keys(stories)[0];

    return {
      storyId: storyId,
      story: this.sharedModel.getStoryMap(storyId),
    };
  }

  /**
   * Current slide index for the selected story (0-based).
   */
  getCurrentSegmentIndex(): number {
    return this._currentSegmentIndex;
  }

  /**
   * Set current slide index for the selected story.
   */
  setCurrentSegmentIndex(index: number): void {
    this._currentSegmentIndex = index;
    this._currentSegmentIndexChanged.emit(index);
  }

  get currentSegmentIndexChanged(): ISignal<this, number> {
    return this._currentSegmentIndexChanged;
  }

  getSelectedStorySegmentId(): string | null {
    const { story } = this.getSelectedStory();
    const segmentIds = story?.storySegments;
    if (!segmentIds?.length) {
      return null;
    }

    const index = this.getCurrentSegmentIndex() ?? 0;
    return segmentIds[index] ?? segmentIds[0] ?? null;
  }

  canRemoveStorySegment(): boolean {
    const { story } = this.getSelectedStory();
    return (story?.storySegments?.length ?? 0) > 1;
  }

  /**
   * Remove a story segment layer and clamp the current index.
   * Returns false when the segment is missing or it is the last remaining one.
   */
  removeStorySegment(segmentId: string): boolean {
    const { story } = this.getSelectedStory();
    if (!story?.storySegments || story.storySegments.length <= 1) {
      return false;
    }

    if (!story.storySegments.includes(segmentId)) {
      return false;
    }

    const currentIndex = this.getCurrentSegmentIndex();
    this.sharedModel.transact(() => {
      this.removeLayer(segmentId);
    });

    const remainingCount =
      this.getSelectedStory().story?.storySegments?.length ?? 0;

    this.setCurrentSegmentIndex(
      remainingCount === 0 ? 0 : Math.min(currentIndex, remainingCount - 1),
    );

    return true;
  }

  /**
   * Adds a story segment from the current map view
   * @returns Object with storySegmentId and storyMapId, or null if no center/zoom found
   */
  addStorySegment(): IStorySegmentRef | null {
    const { latitude, longitude, zoom, pitch, bearing } = this.getOptions();
    const { storyId } = this.getSelectedStory();

    if (
      zoom === undefined ||
      latitude === undefined ||
      longitude === undefined
    ) {
      console.warn('No center or zoom found');
      return null;
    }

    const newStorySegmentId = UUID.uuid4();

    const layerParams: IStorySegmentLayer = {
      latitude,
      longitude,
      zoom,
      pitch,
      bearing,
      enableIdentify: false,
      transition: { type: 'linear', time: 1 },
      layerOverride: [],
      content: {
        contentMode: 'map',
        imageCaption: '',
        image: '',
        panelWidth: '25%',
      },
    };
    const layerModel: IJGISLayer = {
      type: 'StorySegmentLayer',
      visible: true,
      name: this._generateStorySegmentName(),
      parameters: layerParams,
    };

    this.addLayer(newStorySegmentId, layerModel);

    // if story doesn't exist then add one
    if (!storyId) {
      const storyId = UUID.uuid4();

      const title = 'New Story';
      const storyType = 'guided';
      const storySegments = [newStorySegmentId];

      const storyMap: IJGISStoryMap = {
        title,
        storyType,
        storySegments,
        overlayContentWidth: '100%',
      };

      this.sharedModel.addStoryMap(storyId, storyMap);
      this._segmentAdded.emit({
        storySegmentId: newStorySegmentId,
        storyId,
      });
      return { storySegmentId: newStorySegmentId, storyId };
    } else {
      // else need to update story
      const { story } = this.getSelectedStory();
      if (!story) {
        console.warn('No story found, something went wrong');
        return null;
      }
      const newStory: IJGISStoryMap = {
        ...story,
        storySegments: [...(story.storySegments ?? []), newStorySegmentId],
      };

      this.sharedModel.updateStoryMap(storyId, newStory);
      this._segmentAdded.emit({
        storySegmentId: newStorySegmentId,
        storyId,
      });
      return { storySegmentId: newStorySegmentId, storyId };
    }
  }

  /**
   * Generates a name for the next story segment based on the number of existing segments in the current story.
   */
  private _generateStorySegmentName(): string {
    const { story } = this.getSelectedStory();
    const count = story?.storySegments?.length ?? 0;

    return count === 0 ? 'Story Segment' : `Story Segment ${count}`;
  }

  get segmentAdded(): ISignal<this, IStorySegmentRef> {
    return this._segmentAdded;
  }

  /**
   * Add an item in the layer tree.
   *
   * @param item - the item to add.
   * @param groupName - (optional) the name of the parent group in which to include the
   *   new item.
   * @param index - (optional) the index of the new item in its parent group or
   *   from root of layer tree.
   */
  private _addLayerTreeItem(
    item: IJGISLayerItem,
    groupName?: string,
    index?: number,
  ): void {
    if (groupName) {
      const layerTreeInfo = this._getLayerTreeInfo(groupName);

      if (layerTreeInfo) {
        layerTreeInfo.workingGroup.layers.splice(
          index ?? layerTreeInfo.workingGroup.layers.length,
          0,
          item,
        );

        this._sharedModel.updateLayerTreeItem(
          layerTreeInfo.mainGroupIndex,
          layerTreeInfo.mainGroup,
        );
      }
    } else {
      this.sharedModel.addLayerTreeItem(
        index ?? this.getLayerTree().length,
        item,
      );
    }
  }

  moveItemsToGroup(items: string[], groupName: string, index?: number) {
    const layerTree = this.getLayerTree();
    for (const item of items) {
      if (this.getLayer(item)) {
        // the item is a layer, remove and add it at the correct position.
        this._removeLayerTreeLayer(layerTree, item);
        this._addLayerTreeItem(item, groupName, index);
      } else {
        // the item is a group, let's copy it before removing it.
        const treeInfo = this._getLayerTreeInfo(item);
        if (treeInfo === undefined) {
          continue;
        }
        const group = { ...treeInfo.workingGroup };
        this._removeLayerTreeGroup(layerTree, item);
        this._addLayerTreeItem(group, groupName, index);
      }
    }
  }

  moveItemRelatedTo(item: string, relativeItem: string, after: boolean) {
    const layerTree = this.getLayerTree();
    let insertedItem: string | IJGISLayerGroup;
    if (this.getLayer(item)) {
      this._removeLayerTreeLayer(layerTree, item);
      insertedItem = item;
    } else {
      const treeInfo = this._getLayerTreeInfo(item);
      if (treeInfo === undefined) {
        return;
      }
      insertedItem = { ...treeInfo.workingGroup };
      this._removeLayerTreeGroup(layerTree, item);
    }
    const indexesPath = Private.findItemPath(layerTree, relativeItem);
    const insertedIndex = (indexesPath.pop() ?? 0) + (after ? 1 : 0);
    let parentGroupName = '';
    let workingGroupId = indexesPath.shift();
    if (workingGroupId !== undefined) {
      let workingGroup = layerTree[workingGroupId] as IJGISLayerGroup;
      while (indexesPath.length) {
        workingGroupId = indexesPath.shift();
        if (workingGroupId === undefined) {
          break;
        }
        workingGroup = workingGroup.layers[workingGroupId] as IJGISLayerGroup;
      }
      parentGroupName = workingGroup.name;
    }
    this._addLayerTreeItem(insertedItem, parentGroupName, insertedIndex);
  }

  addNewLayerGroup(
    selected: { [key: string]: ISelection },
    group: IJGISLayerGroup,
  ) {
    const layerTree = this.getLayerTree();
    for (const item in selected) {
      this._removeLayerTreeLayer(layerTree, item);
    }

    this._addLayerTreeItem(group);
  }

  private _removeLayerTreeLayer(
    layerTree: IJGISLayerItem[],
    layerIdToRemove: string,
  ) {
    this._removeLayerTreeItem(layerTree, layerIdToRemove, true);
    this.sharedModel.layerTree = layerTree;
  }

  private _removeLayerTreeGroup(
    layerTree: IJGISLayerItem[],
    groupName: string,
  ) {
    this._removeLayerTreeItem(layerTree, groupName, false);
    this.sharedModel.layerTree = layerTree;
  }

  private _removeLayerTreeItem(
    layerTree: IJGISLayerItem[],
    target: string,
    isLayer: boolean,
  ) {
    // Iterate over each item in the layerTree
    for (let i = 0; i < layerTree.length; i++) {
      const currentItem = layerTree[i];
      const matches = isLayer
        ? typeof currentItem === 'string' && currentItem === target
        : typeof currentItem !== 'string' && currentItem.name === target;

      // Check if the current item is a string and matches the target
      if (matches) {
        // Remove the item from the array
        layerTree.splice(i, 1);
        // Decrement i to ensure the next iteration processes the remaining items correctly
        i--;
      } else if (typeof currentItem !== 'string' && 'layers' in currentItem) {
        // If the current item is a group, recursively call the function on its layers
        this._removeLayerTreeItem(currentItem.layers, target, isLayer);
      }
    }
  }

  renameLayerGroup(groupName: string, newName: string): void {
    const layerTreeInfo = this._getLayerTreeInfo(groupName);

    if (layerTreeInfo) {
      layerTreeInfo.workingGroup.name = newName;
      this._sharedModel.updateLayerTreeItem(
        layerTreeInfo.mainGroupIndex,
        layerTreeInfo.mainGroup,
      );
    } else {
      console.error('Layer group rename failed -- could not get layer tree.');
    }
  }

  getComparison(): IJGISComparison | undefined {
    return this.getOptions().comparison ?? undefined;
  }

  /** Compare two layers in the map view, or stop comparing with `undefined`. */
  setComparison(comparison: IJGISComparison | undefined): void {
    if (comparison) {
      this._sharedModel.setOption('comparison', comparison as IDict);
    } else {
      this._sharedModel.removeOption('comparison');
    }
  }

  removeLayerGroup(groupName: string) {
    const layerTree = this.getLayerTree();
    const layerTreeInfo = this._getLayerTreeInfo(groupName);
    const updatedLayerTree = removeLayerGroupEntry(layerTree, groupName);

    function removeLayerGroupEntry(
      layerTree: IJGISLayerItem[],
      groupName: string,
    ): IJGISLayerItem[] {
      const result: IJGISLayerItem[] = [];

      for (const item of layerTree) {
        if (typeof item === 'string') {
          result.push(item); // Push layer IDs directly
        } else if (item.name !== groupName) {
          const filteredLayers = removeLayerGroupEntry(item.layers, groupName);
          result.push({ ...item, layers: filteredLayers }); // Update layers with filtered list
        }
      }

      return result;
    }

    if (layerTreeInfo) {
      this._sharedModel.updateLayerTreeItem(
        layerTreeInfo.mainGroupIndex,
        updatedLayerTree[layerTreeInfo.mainGroupIndex],
      );
    }
  }

  /**
   * Toggle a map interaction mode on or off.
   * Toggling off sets the mode to 'panning'.
   * Modes are exclusive, entering one leaves any other.
   * @param mode The mode to be toggled
   */
  toggleMode(mode: Modes) {
    this.currentMode = this._currentMode === mode ? 'panning' : mode;
  }

  get currentMode(): Modes {
    return this._currentMode;
  }

  set currentMode(value: Modes) {
    if (this._currentMode === value) {
      return;
    }

    const previousMode = this._currentMode;
    this._currentMode = value;

    if (previousMode === 'identifying' && value !== 'identifying') {
      this.syncIdentifiedFeatures([], this.getClientId().toString());
    }

    this.modeChanged.emit(value);
  }

  setUIState(value: Partial<IJGISUIState>): void {
    this._localUIState = { ...this._localUIState, ...value };
    this._uiStateChanged.emit(this._localUIState as IJGISUIState);
  }

  getUIState(): IJGISUIState {
    return this._localUIState as IJGISUIState;
  }

  get uiStateChanged(): ISignal<this, IJGISUIState> {
    return this._uiStateChanged;
  }

  toggleTemporalController() {
    this._isTemporalControllerActive = !this._isTemporalControllerActive;

    this.sharedModel.awareness.setLocalStateField(
      AWARENESS_STATE_FIELDS.isTemporalControllerActive,
      this._isTemporalControllerActive,
    );
  }

  private _getLayerTreeInfo(groupName: string):
    | {
        mainGroup: IJGISLayerGroup;
        workingGroup: IJGISLayerGroup;
        mainGroupIndex: number;
      }
    | undefined {
    const layerTree = this.getLayerTree();
    const indexesPath = Private.findItemPath(layerTree, groupName);
    if (!indexesPath.length) {
      console.warn(`The group "${groupName}" does not exist in the layer tree`);
      return;
    }

    const mainGroupIndex = indexesPath.shift();
    if (mainGroupIndex === undefined) {
      return;
    }
    const mainGroup = layerTree[mainGroupIndex] as IJGISLayerGroup;
    let workingGroup = mainGroup;
    while (indexesPath.length) {
      const groupIndex = indexesPath.shift();
      if (groupIndex === undefined) {
        break;
      }
      workingGroup = workingGroup.layers[groupIndex] as IJGISLayerGroup;
    }

    return {
      mainGroup,
      workingGroup,
      mainGroupIndex,
    };
  }

  private _onPageExit = (): void => {
    this._sharedModel?.awareness.setLocalState(null);
  };

  private _onClientStateChanged = (changed: any) => {
    const clients = this.sharedModel.awareness.getStates() as Map<
      number,
      IJupyterGISClientState
    >;
    this._unfollowIfUserLeft(changed.removed);
    this._emitAwarenessFieldDeltas(changed, clients);
    this._previousClientStates = new Map(clients);
  };

  /**
   * Stop following a user once they leave
   */
  private _unfollowIfUserLeft(removed?: number[]): void {
    const followedClientId = this.localState?.remoteUser;

    if (followedClientId !== undefined && removed?.includes(followedClientId)) {
      this.setUserToFollow(undefined);
    }
  }

  private _emitAwarenessFieldDeltas(
    changed: {
      added?: number[];
      updated?: number[];
      removed?: number[];
    },
    clients: Map<number, IJupyterGISClientState>,
  ): void {
    const changedClientIds = new Set<number>([
      ...(changed.added ?? []),
      ...(changed.updated ?? []),
      ...(changed.removed ?? []),
    ]);

    if (!changedClientIds.size) {
      return;
    }

    const fields: readonly AwarenessFieldKey[] = AWARENESS_FIELD_KEYS;
    const localClientId = this.getClientId();

    changedClientIds.forEach((clientId) => {
      const previousState = this._previousClientStates.get(clientId);
      const currentState = clients.get(clientId);

      fields.forEach((field) => {
        const previousValue = previousState?.[field];
        const currentValue = currentState?.[field];

        if (previousValue === currentValue) {
          return;
        }

        const payload: IAwarenessFieldChange = {
          clientId,
          field,
          previousValue,
          currentValue,
          fullState: currentState,
          isLocalClient: clientId === localClientId,
        };

        switch (field) {
          case AWARENESS_STATE_FIELDS.selected:
            this._selectedChanged.emit(
              payload as IAwarenessFieldChange<
                IJupyterGISClientState['selected']
              >,
            );
            break;
          case AWARENESS_STATE_FIELDS.pointer:
            this._pointerChanged.emit(
              payload as IAwarenessFieldChange<
                IJupyterGISClientState['pointer']
              >,
            );
            break;
          case AWARENESS_STATE_FIELDS.viewportState:
            this._viewportStateChanged.emit(
              payload as IAwarenessFieldChange<
                IJupyterGISClientState['viewportState']
              >,
            );
            break;
          case AWARENESS_STATE_FIELDS.identifiedFeatures:
            this._identifiedFeaturesChanged.emit(
              payload as IAwarenessFieldChange<
                IJupyterGISClientState['identifiedFeatures']
              >,
            );
            break;
          case AWARENESS_STATE_FIELDS.drawCustomAttributes:
            this._drawCustomAttributesChanged.emit(
              payload as IAwarenessFieldChange<
                IJupyterGISClientState['drawCustomAttributes']
              >,
            );
            break;
          case AWARENESS_STATE_FIELDS.drawSession:
            this._drawSessionChanged.emit(
              payload as IAwarenessFieldChange<
                IJupyterGISClientState['drawSession']
              >,
            );
            break;
          case AWARENESS_STATE_FIELDS.openDialog:
            this._openDialogChanged.emit(
              payload as IAwarenessFieldChange<
                IJupyterGISClientState['openDialog']
              >,
            );
            break;
          case AWARENESS_STATE_FIELDS.dialogState:
            this._dialogStateChanged.emit(
              payload as IAwarenessFieldChange<
                IJupyterGISClientState['dialogState']
              >,
            );
            break;
          case AWARENESS_STATE_FIELDS.dialogView:
            this._dialogViewChanged.emit(
              payload as IAwarenessFieldChange<
                IJupyterGISClientState['dialogView']
              >,
            );
            break;
          case AWARENESS_STATE_FIELDS.remoteUser:
            this._remoteUserChanged.emit(
              payload as IAwarenessFieldChange<
                IJupyterGISClientState['remoteUser']
              >,
            );
            break;
          case AWARENESS_STATE_FIELDS.isTemporalControllerActive:
            this._temporalControllerActiveChanged.emit(
              payload as IAwarenessFieldChange<
                IJupyterGISClientState['isTemporalControllerActive']
              >,
            );
            break;
        }
      });
    });
  }

  addFeatureAsMs = (id: string, selectedFeature: string) => {
    this.addFeatureAsMsSignal.emit(JSON.stringify({ id, selectedFeature }));
  };

  get addFeatureAsMsSignal() {
    return this._addFeatureAsMsSignal;
  }

  get updateLayerSignal() {
    return this._updateLayerSignal;
  }

  triggerLayerUpdate = (layerId: string, layer: IJGISLayer | IJGISSource) => {
    this.updateLayerSignal.emit(JSON.stringify({ layerId, layer }));
  };

  checkIfIsADrawVectorLayer(layer: IJGISLayer): boolean {
    const selectedSource = this.getSource(layer.parameters?.source);
    if (!selectedSource) {
      return false;
    }

    if (selectedSource.type === 'FeatureStoreSource') {
      return true;
    }

    return (
      selectedSource.type === 'GeoJSONSource' &&
      selectedSource.parameters?.data?.type === 'FeatureCollection'
    );
  }

  get geolocation(): JgisCoordinates {
    return this._geolocation;
  }

  set geolocation(geolocation: JgisCoordinates) {
    this._geolocation = geolocation;
    this.geolocationChanged.emit(this.geolocation);
  }

  get geolocationChanged() {
    return this._geolocationChanged;
  }

  readonly defaultKernelName: string = '';
  readonly defaultKernelLanguage: string = '';
  readonly annotationModel?: IAnnotationModel;
  readonly settingRegistry?: ISettingRegistry;

  settingsReady: Promise<void>;
  private _settingsReadyResolve: () => void;
  private _settings: ISettingRegistry.ISettings;
  private _settingsChanged: Signal<JupyterGISModel, string>;
  private _jgisSettings: IJupyterGISSettings;

  private _currentMode: Modes = 'panning';

  private _sharedModel: IJupyterGISDoc;
  private _filePath: string;
  private _contentsManager?: Contents.IManager;
  private _dirty = false;
  private _readOnly = false;
  private _isDisposed = false;

  private _userChanged = new Signal<this, IUserData[]>(this);
  private _usersMap?: Map<number, any>;

  private _pathChanged: Signal<IJupyterGISModel, string>;

  private _viewState: IViewState;
  private _disposed = new Signal<this, void>(this);
  private _contentChanged = new Signal<this, void>(this);
  private _stateChanged = new Signal<this, IChangedArgs<any>>(this);
  private _themeChanged = new Signal<this, IChangedArgs<any>>(this);
  private _selectedChanged = new Signal<
    this,
    IAwarenessFieldChange<IJupyterGISClientState['selected']>
  >(this);
  private _pointerChanged = new Signal<
    this,
    IAwarenessFieldChange<IJupyterGISClientState['pointer']>
  >(this);
  private _viewportStateChanged = new Signal<
    this,
    IAwarenessFieldChange<IJupyterGISClientState['viewportState']>
  >(this);
  private _identifiedFeaturesChanged = new Signal<
    this,
    IAwarenessFieldChange<IJupyterGISClientState['identifiedFeatures']>
  >(this);
  private _drawCustomAttributesChanged = new Signal<
    this,
    IAwarenessFieldChange<IJupyterGISClientState['drawCustomAttributes']>
  >(this);
  private _drawSessionChanged = new Signal<
    this,
    IAwarenessFieldChange<IJupyterGISClientState['drawSession']>
  >(this);
  private _openDialogChanged = new Signal<
    this,
    IAwarenessFieldChange<IJupyterGISClientState['openDialog']>
  >(this);
  private _dialogStateChanged = new Signal<
    this,
    IAwarenessFieldChange<IJupyterGISClientState['dialogState']>
  >(this);
  private _dialogViewChanged = new Signal<
    this,
    IAwarenessFieldChange<IJupyterGISClientState['dialogView']>
  >(this);
  private _remoteUserChanged = new Signal<
    this,
    IAwarenessFieldChange<IJupyterGISClientState['remoteUser']>
  >(this);
  private _temporalControllerActiveChanged = new Signal<
    this,
    IAwarenessFieldChange<IJupyterGISClientState['isTemporalControllerActive']>
  >(this);
  private _previousClientStates = new Map<number, IJupyterGISClientState>();
  private _sharedMetadataChanged = new Signal<this, MapChange>(this);
  private _sharedAnnotationsChanged = new Signal<this, MapChange>(this);
  private _sharedPresetsChanged = new Signal<this, MapChange>(this);
  private _featureStoresChanged = new Signal<this, MapChange>(this);
  private readonly _metadataChangedHandler = (
    _: IJupyterGISDoc,
    args: MapChange,
  ) => {
    this._sharedMetadataChanged.emit(args);
  };
  private readonly _annotationsChangedHandler = (
    _: IJupyterGISDoc,
    args: MapChange,
  ) => {
    this._sharedAnnotationsChanged.emit(args);
  };
  private readonly _presetsChangedHandler = (
    _: IJupyterGISDoc,
    args: MapChange,
  ) => {
    this._sharedPresetsChanged.emit(args);
  };
  private readonly _featureStoresChangedHandler = (
    _: IJupyterGISDoc,
    args: MapChange,
  ) => {
    this._featureStoresChanged.emit(args);
  };
  private _zoomToPositionSignal = new Signal<this, string>(this);

  private _addFeatureAsMsSignal = new Signal<this, string>(this);

  private _segmentAdded = new Signal<this, IStorySegmentRef>(this);

  private _updateLayerSignal = new Signal<this, string>(this);

  private _isTemporalControllerActive = false;

  private _editing: { type: SelectionType; itemId: string } | null = null;
  private _editingChanged = new Signal<
    this,
    { type: SelectionType; itemId: string } | null
  >(this);

  static worker: Worker;

  private _geolocation: JgisCoordinates;
  private _geolocationChanged = new Signal<this, JgisCoordinates>(this);
  private _tileFeatureCache: Map<string, Set<FeatureLike>> = new Map();
  private _tileFeatureCacheKeys: Map<string, Set<string>> = new Map();
  private _currentSegmentIndex: number;
  private _currentSegmentIndexChanged = new Signal<this, number>(this);
  private _storyPreviewActive = false;
  private _storyPreviewActiveChanged = new Signal<this, boolean>(this);
  stories: Map<string, IJGISStoryMap> = new Map();

  private _localUIState: Partial<IJGISUIState> = {};
  private _uiStateChanged = new Signal<this, IJGISUIState>(this);
  private _tileFeaturesChanged = new Signal<this, string>(this);
}

export namespace JupyterGISModel {
  /**
   * Function to get the ordered list of layers according to the tree.
   */
  export function getOrderedLayerIds(model: IJupyterGISModel): string[] {
    return Private.layerTreeRecursion(model.sharedModel.layerTree);
  }

  export interface IOptions extends DocumentRegistry.IModelOptions<IJupyterGISDoc> {
    annotationModel?: IAnnotationModel;
    settingRegistry?: ISettingRegistry;
  }
}

namespace Private {
  /**
   * Recursive function through the layer tree to retrieve the flattened layers order.
   *
   * @param items - the items list being scanned.
   * @param current - the current flattened layers.
   */
  export function layerTreeRecursion(
    items: IJGISLayerItem[],
    current: string[] = [],
  ): string[] {
    for (const layer of items) {
      if (typeof layer === 'string') {
        current.push(layer);
      } else {
        current.push(...layerTreeRecursion(layer.layers));
      }
    }
    return current;
  }

  /**
   * Recursive function through the layer tree to retrieve the indexes path to a group
   * or a layer.
   *
   * @param items - the items list being scanned.
   * @param itemId - the target group name or layer ID.
   * @param indexes - the current indexes path to the group
   */
  export function findItemPath(
    items: IJGISLayerItem[],
    itemId: string,
    indexes: number[] = [],
  ): number[] {
    for (let index = 0; index < items.length; index++) {
      const item = items[index];
      if (typeof item === 'string') {
        if (item === itemId) {
          const workingIndexes = [...indexes];
          workingIndexes.push(index);
          return workingIndexes;
        }
      } else {
        const workingIndexes = [...indexes];
        workingIndexes.push(index);
        if (item.name === itemId) {
          return workingIndexes;
        }
        const foundIndexes = findItemPath(item.layers, itemId, workingIndexes);
        if (foundIndexes.length > workingIndexes.length) {
          return foundIndexes;
        }
      }
    }
    return indexes;
  }
}
