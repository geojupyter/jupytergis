import { IJupyterGISModel } from '@jupytergis/schema';
import { LoaderCircleIcon, MapPinIcon, SearchIcon } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';

import {
  Combobox,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@/src/shared/components/Combobox';
import { InputGroupAddon } from '@/src/shared/components/InputGroup';
import { errorMessage } from '@/src/tools';
import { useUIState } from '@/src/workspace/panels/hooks/useUIState';

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';

interface INominatimPlace {
  place_id: number;
  name: string;
  display_name: string;
  boundingbox: [string, string, string, string];
}

function placeName(place: INominatimPlace): string {
  return place.name || place.display_name.split(', ')[0];
}

export function PlaceSearch({ model }: { model: IJupyterGISModel }) {
  const [open] = useUIState('placeSearchOpen', model);
  const [query, setQuery] = useState('');
  const [places, setPlaces] = useState<INominatimPlace[]>([]);
  const [status, setStatus] = useState<'typing' | 'searching' | 'done'>(
    'typing',
  );
  const [error, setError] = useState<string>();
  const [showResults, setShowResults] = useState(false);
  const abortRef = useRef<AbortController>();
  const highlightedRef = useRef<INominatimPlace>();
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const search = async () => {
    const q = query.trim();
    if (!q) {
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setStatus('searching');
    setError(undefined);
    setShowResults(true);
    const params = new URLSearchParams({ q, format: 'jsonv2', limit: '6' });
    try {
      const response = await fetch(`${NOMINATIM_URL}?${params}`, {
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error(`${response.status} ${response.statusText}`);
      }
      setPlaces(await response.json());
    } catch (e) {
      if (controller.signal.aborted) {
        return;
      }
      setError(`Place search failed: ${errorMessage(e)}`);
    }
    setStatus('done');
  };

  const flyToPlace = (place: INominatimPlace | null) => {
    if (!place) {
      return;
    }
    setQuery(placeName(place));
    setShowResults(false);
    const [south, north, west, east] = place.boundingbox.map(Number);
    model.flyToGeometrySignal.emit({
      type: 'Polygon',
      coordinates: [
        [
          [west, south],
          [east, south],
          [east, north],
          [west, north],
          [west, south],
        ],
      ],
    });
  };

  if (!open) {
    return null;
  }

  let message: React.ReactNode = null;
  if (error) {
    message = <span className="text-destructive">{error}</span>;
  } else if (status === 'searching') {
    message = 'Searching…';
  } else if (status === 'done' && places.length === 0) {
    message = `No places found for “${query.trim()}”`;
  } else if (status === 'typing' && query.trim()) {
    message = (
      <>
        Press
        <kbd className="rounded border bg-muted px-1.5 font-mono text-xs">
          Enter
        </kbd>
        to search
      </>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-x-0 top-3 z-40 flex justify-center px-3">
      <div
        ref={cardRef}
        className="pointer-events-auto w-md max-w-full animate-in overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-lg duration-150 fade-in-0 slide-in-from-top-2 focus-within:border-ring"
        data-lm-suppress-shortcuts
        onBlur={(e) => {
          if (!cardRef.current?.contains(e.relatedTarget)) {
            setShowResults(false);
          }
        }}
      >
        <Combobox
          inline
          open
          items={places}
          filter={null}
          autoHighlight
          itemToStringLabel={placeName}
          inputValue={query}
          onInputValueChange={(value) => {
            abortRef.current?.abort();
            setQuery(value);
            setPlaces([]);
            setError(undefined);
            setStatus('typing');
            setShowResults(true);
          }}
          onItemHighlighted={(place) => (highlightedRef.current = place)}
          onValueChange={flyToPlace}
        >
          <ComboboxInput
            autoFocus
            aria-label="Search places"
            placeholder="Search places…"
            className="h-11 rounded-none border-0 hover:bg-transparent has-[[data-slot=input-group-control]:focus-visible]:ring-0"
            showTrigger={false}
            showClear
            onClick={() => setShowResults(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !highlightedRef.current) {
                e.preventBaseUIHandler();
                void search();
              }
            }}
          >
            <InputGroupAddon className="pl-3">
              <SearchIcon />
            </InputGroupAddon>
            {status === 'searching' && (
              <InputGroupAddon align="inline-end">
                <LoaderCircleIcon className="animate-spin" />
              </InputGroupAddon>
            )}
          </ComboboxInput>
          {showResults && (message || places.length > 0) && (
            <div className="border-t">
              {message && (
                <div className="flex items-center gap-1.5 px-3 py-2.5 text-sm text-muted-foreground">
                  {message}
                </div>
              )}
              <ComboboxList>
                {(place: INominatimPlace) => (
                  <ComboboxItem
                    key={place.place_id}
                    value={place}
                    className="gap-3 rounded-lg px-2 py-1.5"
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                      <MapPinIcon />
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate font-medium">
                        {placeName(place)}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {place.display_name.split(', ').slice(1).join(', ')}
                      </span>
                    </span>
                  </ComboboxItem>
                )}
              </ComboboxList>
              {places.length > 0 && (
                <div className="border-t px-3 py-1.5 text-right text-[11px] text-muted-foreground">
                  Nominatim · © OpenStreetMap contributors
                </div>
              )}
            </div>
          )}
        </Combobox>
      </div>
    </div>
  );
}
