import { IJupyterGISModel, IMapAdapterType } from '@jupytergis/schema';
import { Dialog, ReactWidget, showDialog } from '@jupyterlab/apputils';
import * as React from 'react';

import { DEFAULT_MAP_ADAPTER } from '@/src/mainview/mapAdapter';
import {
  getLayersUnsupportedBy,
  getSupportTable,
} from '@/src/mainview/mapAdapterFeatures';
import type { IJupyterGISMapAdapterRegistry } from '@/src/mainview/mapAdapterRegistry';

interface IMapRendererProps {
  model: IJupyterGISModel;
  registry: IJupyterGISMapAdapterRegistry;
  current: IMapAdapterType;
  selected: IMapAdapterType;
  onSelect: (type: IMapAdapterType) => void;
}

function MapRendererDialog(props: IMapRendererProps): JSX.Element {
  const { model, registry, current, selected, onSelect } = props;
  const table = React.useMemo(() => getSupportTable(registry), [registry]);
  const skipped = React.useMemo(
    () => getLayersUnsupportedBy(model, selected, registry),
    [model, selected, registry],
  );
  const renderers = registry.types();
  const name = (type: IMapAdapterType) =>
    registry.get(type)?.features.name ?? type;

  return (
    <div
      style={{
        width: 'min(680px, 80vw)',
        maxHeight: '60vh',
        overflowY: 'auto',
      }}
    >
      <div
        role="radiogroup"
        aria-label="Map renderer"
        style={{ marginBottom: 12 }}
      >
        {renderers.map((type) => (
          <label
            key={type}
            style={{ display: 'block', margin: '4px 0' }}
          >
            <input
              type="radio"
              name="jgis-map-renderer"
              checked={selected === type}
              onChange={() => onSelect(type)}
            />{' '}
            {name(type)}
            {type === current ? ' (current)' : ''}
          </label>
        ))}
      </div>

      {selected !== current && skipped.length > 0 && (
        <p style={{ color: 'var(--jp-warn-color1)' }}>
          Switching to {name(selected)} will skip {skipped.length} layer
          {skipped.length > 1 ? 's' : ''}:{' '}
          {skipped.map((s) => s.name).join(', ')}.
        </p>
      )}

      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th style={{ textAlign: 'left' }}>Feature</th>
            {renderers.map((type) => (
              <th key={type}>
                {name(type)}
                {type === 'openlayers' ? ' ' : ' (experimental)'}
              </th>
            ))}
          </tr>
        </thead>
        {table.map((group) => (
          <tbody key={group.title}>
            <tr>
              <th
                colSpan={renderers.length + 1}
                style={{ textAlign: 'left', paddingTop: 24, paddingBottom: 8 }}
              >
                {group.title}
              </th>
            </tr>
            {group.rows.map((r) => (
              <tr key={r.label}>
                <td>{r.label}</td>
                {renderers.map((type) => {
                  const supported = r.support[type];

                  return (
                    <td
                      key={type}
                      style={{ textAlign: 'center' }}
                    >
                      <span
                        aria-label={supported ? 'Supported' : 'Not supported'}
                        title={supported ? 'Supported' : 'Not supported'}
                        style={{
                          fontSize: '1.4rem',
                          fontWeight: 700,
                          color: supported
                            ? 'var(--jp-success-color1)'
                            : 'var(--jp-error-color1)',
                          lineHeight: 1,
                        }}
                      >
                        {supported ? '🗸' : '🗶'}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}

class MapRendererBody
  extends ReactWidget
  implements Dialog.IBodyWidget<IMapAdapterType>
{
  private _model: IJupyterGISModel;
  private _registry: IJupyterGISMapAdapterRegistry;
  private _current: IMapAdapterType;
  private _selected: IMapAdapterType;

  constructor(
    model: IJupyterGISModel,
    registry: IJupyterGISMapAdapterRegistry,
    current: IMapAdapterType,
  ) {
    super();
    this._model = model;
    this._registry = registry;
    this._current = current;
    this._selected = current;
  }

  getValue(): IMapAdapterType {
    return this._selected;
  }

  protected render(): JSX.Element {
    return (
      <MapRendererDialog
        model={this._model}
        registry={this._registry}
        current={this._current}
        selected={this._selected}
        onSelect={(type) => {
          this._selected = type;
          this.update();
        }}
      />
    );
  }
}

export async function showMapRendererDialog(
  model: IJupyterGISModel,
  registry: IJupyterGISMapAdapterRegistry,
): Promise<void> {
  const current = model.getOptions().mapAdapter ?? DEFAULT_MAP_ADAPTER;
  const body = new MapRendererBody(model, registry, current);
  const result = await showDialog({
    title: 'Select map renderer',
    body,
    buttons: [Dialog.cancelButton(), Dialog.okButton({ label: 'Apply' })],
  });

  if (!result.button.accept || !result.value || result.value === current) {
    return;
  }

  model.setOptions({
    ...model.getOptions(),
    mapAdapter: result.value,
    pitch: 0,
  });
}
