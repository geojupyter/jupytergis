/**
 * @jest-environment jsdom
 */

import { PromiseDelegate } from '@lumino/coreutils';
import { Signal } from '@lumino/signaling';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';

import { openEOEvents } from '@/src/features/layers/openeo/connection';

import { MainView } from '../mainView';

// Keep MainView's lifecycle and Lumino signals real, without loading JupyterLab
// or a map engine into jsdom.
jest.mock('@jupytergis/schema', () => ({
  JupyterGISModel: { getOrderedLayerIds: () => ['layer'] },
}));
jest.mock('@jupyterlab/apputils', () => ({}));
jest.mock('@lumino/widgets', () => ({ ContextMenu: jest.fn() }));
jest.mock('@/src/constants', () => ({}));
jest.mock('@/src/tools', () => ({ isLightTheme: () => true }));
jest.mock('@/src/features/follow', () => ({
  FollowDialogMirror: jest.fn(() => ({ dispose: jest.fn() })),
}));
jest.mock('@/src/features/layers/openeo/connection', () => ({
  openEOEvents: { connected: new Signal({}) },
}));
jest.mock(
  '@/src/features/annotations/components/AnnotationFloater',
  () => ({}),
);
jest.mock(
  '@/src/features/draw-tool/components/EditFeatureAttributesDialog',
  () => ({}),
);
jest.mock('@/src/features/identify/components/FeatureFloater', () => ({}));
jest.mock('@/src/features/place-search/PlaceSearch', () => ({
  PlaceSearch: () => null,
}));
jest.mock('@/src/workspace/statusbar/StatusBar', () => () => null);
jest.mock('../TemporalSlider', () => ({}));
jest.mock('../components/MainViewSidePanels', () => ({
  MainViewSidePanels: () => null,
}));
jest.mock('../components/MainViewOverlayLayer', () => ({
  MainViewOverlayLayer: () => null,
}));
jest.mock('../components/MainViewMapSurface', () => ({
  MainViewMapSurface: ({ children }: React.PropsWithChildren) => children,
}));
jest.mock('../components/MainViewStoryStage', () => ({
  MainViewStoryStage: ({
    stageRef,
  }: {
    stageRef: React.RefObject<HTMLDivElement>;
  }) => React.createElement('div', { ref: stageRef }),
}));

function setup() {
  const signal = () => new Signal<object, void>({});
  const model = {
    themeChanged: signal(),
    sharedOptionsChanged: signal(),
    temporalControllerActiveChanged: signal(),
    remoteUserChanged: signal(),
    viewportStateChanged: signal(),
    pointerChanged: signal(),
    selectedChanged: signal(),
    sharedLayersChanged: signal(),
    sharedLayerTreeChanged: signal(),
    sharedSourcesChanged: signal(),
    sharedAnnotationsChanged: signal(),
    featureStoresChanged: signal(),
    identifiedFeaturesChanged: signal(),
    settingsChanged: signal(),
    updateLayerSignal: signal(),
    storyPreviewActiveChanged: signal(),
    modeChanged: signal(),
    geolocationChanged: signal(),
    flyToGeometrySignal: signal(),
    projectionChangedSignal: signal(),
    deleteDrawSelection: signal(),
    uiStateChanged: signal(),
    highlightFeatureSignal: signal(),
    zoomToPositionSignal: new Signal<object, string>({}),
    addFeatureAsMsSignal: signal(),
    sharedModel: {
      changed: new Signal<object, object>({}),
      getAnnotations: () => ({}),
      getState: jest.fn(),
      awareness: { getStates: () => new Map() },
    },
    jgisSettings: {},
    isStoryPresentationActive: () => false,
    isSpectaMode: () => false,
    getSelectedStory: () => ({}),
    getOptions: () => ({}),
    getLayers: () => ({ layer: { type: 'VectorLayer' } }),
    getComparison: jest.fn(),
  };
  const viewModel = {
    jGISModel: model,
    viewSettingChanged: signal(),
    initSignal: jest.fn(),
    dispose: jest.fn(),
  };
  const ready = new PromiseDelegate<void>();
  const adapter = {
    initialize: jest.fn(() => ready.promise),
    updateLayers: jest.fn(async () => {}),
    applyOptions: jest.fn(),
    getProjection: jest.fn(() => ({ code: 'EPSG:3857', units: 'm' })),
    onFeatureStoresChanged: jest.fn(),
    onZoomToPosition: jest.fn(),
    unregisterMap: jest.fn(),
    stopLocationIndicator: jest.fn(),
    destroy: jest.fn(),
  };
  const createAdapter = jest.fn(() => adapter);
  const load = async () => createAdapter;
  const props = {
    viewModel,
    mapAdapterRegistry: { get: () => ({ load }) },
    isMobile: false,
    containerRef: React.createRef<HTMLDivElement>(),
  } as unknown as React.ComponentProps<typeof MainView>;
  const root = createRoot(document.createElement('div'));
  return {
    model,
    viewModel,
    adapter,
    createAdapter,
    ready,
    mount: () => root.render(React.createElement(MainView, props)),
    unmount: () => root.unmount(),
  };
}

describe('MainView signal lifecycle', () => {
  beforeAll(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('disconnects every slot with the same receiver it connected with', async () => {
    const { model, viewModel, ready, mount, unmount } = setup();
    const signals = [
      ...Object.values(model).filter((value) => value instanceof Signal),
      model.sharedModel.changed,
      viewModel.viewSettingChanged,
      openEOEvents.connected,
    ];
    const subscriptions = signals.map((signal) => ({
      signal,
      connect: jest.spyOn(signal, 'connect'),
      disconnect: jest.spyOn(signal, 'disconnect'),
    }));
    const count = () =>
      subscriptions.reduce(
        (sum, { connect }) => sum + connect.mock.calls.length,
        0,
      );

    await act(async () => mount());
    expect(count()).toBe(21);
    await act(async () => ready.resolve());
    expect(count()).toBe(29);
    act(unmount);
    for (const { signal, connect, disconnect } of subscriptions) {
      expect(connect).toHaveBeenCalledTimes(
        signal === model.selectedChanged ? 2 : 1,
      );
      expect(disconnect.mock.calls).toEqual(connect.mock.calls);
    }
  });

  it('connects map signals only after initialization and disconnects both phases on unmount', async () => {
    const { model, viewModel, adapter, ready, mount, unmount } = setup();
    const emit = () => {
      model.featureStoresChanged.emit();
      model.sharedModel.changed.emit({ stateChange: [{ name: 'path' }] });
      model.zoomToPositionSignal.emit('layer');
    };
    await act(async () => mount());
    emit();
    expect(adapter.onFeatureStoresChanged).toHaveBeenCalledTimes(1);
    expect(model.sharedModel.getState).toHaveBeenCalledTimes(1);
    expect(adapter.onZoomToPosition).not.toHaveBeenCalled();

    await act(async () => ready.resolve());
    emit();
    expect(adapter.onZoomToPosition).toHaveBeenCalledWith('layer');
    expect(viewModel.initSignal).toHaveBeenCalledTimes(1);

    act(unmount);
    emit();
    expect(adapter.onFeatureStoresChanged).toHaveBeenCalledTimes(2);
    expect(model.sharedModel.getState).toHaveBeenCalledTimes(2);
    expect(adapter.onZoomToPosition).toHaveBeenCalledTimes(1);
    expect(viewModel.dispose).toHaveBeenCalledTimes(1);
  });

  it('does not resume mount after unmount during initialization', async () => {
    const { model, viewModel, adapter, ready, mount, unmount } = setup();
    await act(async () => mount());
    expect(adapter.initialize).toHaveBeenCalledTimes(1);
    act(unmount);
    await act(async () => ready.resolve());
    model.zoomToPositionSignal.emit('layer');
    expect(adapter.destroy).toHaveBeenCalledTimes(1);
    expect(adapter.getProjection).not.toHaveBeenCalled();
    expect(adapter.onZoomToPosition).not.toHaveBeenCalled();
    expect(model.getComparison).not.toHaveBeenCalled();
    expect(viewModel.initSignal).not.toHaveBeenCalled();
  });

  it('neither initializes nor destroys an adapter that loads after unmount', async () => {
    const { viewModel, adapter, createAdapter, ready, mount, unmount } =
      setup();
    act(mount);
    act(unmount);
    expect(createAdapter).not.toHaveBeenCalled();
    await act(async () => ready.resolve());
    expect(createAdapter).toHaveBeenCalledTimes(1);
    expect(adapter.initialize).not.toHaveBeenCalled();
    expect(adapter.destroy).not.toHaveBeenCalled();
    expect(viewModel.initSignal).not.toHaveBeenCalled();
  });

  it('does not use a destroyed adapter when the initial layers finish loading', async () => {
    const { viewModel, adapter, ready, mount, unmount } = setup();
    const layers = new PromiseDelegate<void>();
    adapter.updateLayers.mockReturnValueOnce(layers.promise);
    ready.resolve();
    await act(async () => mount());
    expect(adapter.updateLayers).toHaveBeenCalledTimes(1);
    act(unmount);
    await act(async () => layers.resolve());
    expect(adapter.applyOptions).not.toHaveBeenCalled();
    expect(adapter.getProjection).not.toHaveBeenCalled();
    expect(viewModel.initSignal).not.toHaveBeenCalled();
  });
});
