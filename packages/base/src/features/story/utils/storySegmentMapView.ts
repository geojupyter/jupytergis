import type { IJupyterGISModel } from '@jupytergis/schema';

export function updateSegmentMapView(
  model: IJupyterGISModel,
  segmentId: string,
): boolean {
  const layer = model.getLayer(segmentId);

  if (!layer || layer.type !== 'StorySegmentLayer') {
    return false;
  }

  const { latitude, longitude, zoom, pitch, bearing } = model.getOptions();

  if (zoom === undefined || latitude === undefined || longitude === undefined) {
    return false;
  }

  model.sharedModel.updateLayer(segmentId, {
    ...layer,
    parameters: {
      ...layer.parameters,
      latitude,
      longitude,
      zoom,
      pitch,
      bearing,
    },
  });

  return true;
}
