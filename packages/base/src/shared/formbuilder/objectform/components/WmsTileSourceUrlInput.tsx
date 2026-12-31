import { WidgetProps } from '@rjsf/utils';
import React, { ChangeEvent, useEffect, useState } from 'react';

import { WMS_AVAILABLE_LAYERS_CACHE } from '@/src/features/layers/forms/source';
import { Button } from '@/src/shared/components/Button';
import { Input } from '@/src/shared/components/Input';
import { GlobalStateDbManager } from '@/src/shared/store';
import { fetchWithProxies } from '@/src/tools';
import type { IJupyterGISFormContext, IWmsLayerInfo } from '@/src/types';

import { wmsConnectUrls } from './wmsConnectUrls';

export function WmsTileSourceUrlInput(
  props: WidgetProps<string>,
): React.ReactElement {
  const {
    value,
    formContext,
    onChange,
    id,
    name,
    onBlur,
    onFocus,
    disabled,
    readonly,
  } = props;
  const context = formContext as IJupyterGISFormContext | undefined;
  const model = context?.model;
  const layers = context?.wmsAvailableLayers ?? [];
  const setWmsAvailableLayers = context?.setWmsAvailableLayers;
  const disconnectWms = context?.disconnectWms;
  const stateDb = GlobalStateDbManager.getInstance().getStateDb();
  const text = !value ? '' : String(value);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const namedLayerCount = layers.filter((layer) => layer.name !== '').length;
  // handleConnect sets the layers before its cache save resolves, so wait for
  // isLoading to clear; a Disconnect in that window would be undone by the save.
  const isConnected = namedLayerCount > 0 && !isLoading;

  const handleDisconnect = async () => {
    setError(undefined);
    try {
      await disconnectWms?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange(event.target.value);
  };

  const handleConnect = async () => {
    if (!model || !setWmsAvailableLayers) {
      return null;
    }

    setIsLoading(true);
    setError(undefined);

    try {
      if (stateDb) {
        const cacheKey = `${WMS_AVAILABLE_LAYERS_CACHE}:${text}`;
        const cached = (await stateDb.fetch(cacheKey)) as
          | IWmsLayerInfo[]
          | undefined;

        if (cached && cached.length > 0) {
          setWmsAvailableLayers(cached);
          return;
        }
      }

      const xmlText = await fetchWithProxies(
        wmsConnectUrls(text).capabilitiesUrl,
        model,
        (response: Response) => response.text(),
      );
      const xml = typeof xmlText === 'string' ? xmlText : '';
      const doc = new DOMParser().parseFromString(xml, 'text/xml');
      const hasParseError = Boolean(doc.querySelector('parsererror'));
      const serviceException = doc.querySelector('ServiceExceptionReport');

      if (hasParseError || serviceException) {
        setError(
          serviceException?.textContent?.trim() ??
            'Failed to parse WMS GetCapabilities XML.',
        );
        return;
      }

      const rootLayer = doc.querySelector('Capability > Layer');
      const layerEls = Array.from(
        rootLayer?.querySelectorAll(':scope > Layer') ?? [],
      );

      const parsed = layerEls
        .map((layerEl) => {
          const name = layerEl.querySelector('Name')?.textContent?.trim() ?? '';
          const title =
            layerEl.querySelector('Title')?.textContent?.trim() ?? name;

          return { name, title };
        })
        .filter((layer) => layer.name !== '' || layer.title !== '');

      setWmsAvailableLayers(parsed);

      if (stateDb) {
        const cacheKey = `${WMS_AVAILABLE_LAYERS_CACHE}:${text}`;
        await stateDb.save(cacheKey, parsed);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setIsLoading(false);
    }
  };

  // The form opens with a URL when the server is already known.
  useEffect(() => {
    if (text) {
      void handleConnect();
    }
  }, []);

  return (
    <>
      <div
        style={{
          display: 'flex',
          gap: '0.5rem',
          alignItems: 'center',
          margin: '0 7px',
        }}
      >
        <Input
          id={id}
          name={name}
          type="text"
          value={text}
          onChange={handleChange}
          onBlur={(e) => onBlur(id, e.target.value)}
          onFocus={(e) => onFocus(id, e.target.value)}
          disabled={disabled}
          readOnly={readonly}
          placeholder="Enter WMS URL"
          style={{ flexGrow: 1 }}
        />
        {isConnected ? (
          <>
            <span
              role="status"
              style={{ whiteSpace: 'nowrap' }}
            >
              {`Connected (${namedLayerCount} layer${
                namedLayerCount === 1 ? '' : 's'
              })`}
            </span>
            <Button
              variant="outline"
              size="sm"
              type="button"
              onClick={handleDisconnect}
            >
              Disconnect
            </Button>
          </>
        ) : (
          <Button
            variant="outline"
            size="sm"
            type="button"
            onClick={handleConnect}
            disabled={isLoading}
          >
            {isLoading ? 'Connecting…' : 'Connect'}
          </Button>
        )}
      </div>
      {error && (
        <div style={{ marginTop: '0.5rem', color: 'var(--jp-error-color1)' }}>
          {error}
        </div>
      )}
    </>
  );
}
