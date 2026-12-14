import { IJGISLayer, IJupyterGISModel } from '@jupytergis/schema';
import { fromArrayBuffer } from 'geotiff';
import { useEffect, useState } from 'react';

import { openEOTileUrl } from '@/src/features/layers/openeo/connection';
import { readBands } from '@/src/features/metadata/providers/geoTiffProvider';
import { openGeoTiff } from '@/src/shared/geotiff';

import { getBandInfoFromZarr } from '../zarrBandDiscovery';

export interface IBandRow {
  band: number;
  name: string;
  colorInterpretation?: string;
  stats: {
    minimum: number;
    maximum: number;
  };
}

/** Range used for bands whose range is neither stored nor estimated. */
const DEFAULT_RANGE = { minimum: 0, maximum: 100 };

const useGetBandInfo = (
  model: IJupyterGISModel,
  layer: IJGISLayer | null | undefined,
) => {
  const [bandRows, setBandRows] = useState<IBandRow[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  // Why some band ranges are estimates or defaults, to show to the user.
  const [note, setNote] = useState<string | null>(null);

  const fetchBandInfo = async () => {
    setLoading(true);
    setError(null);
    setNote(null);

    try {
      const source = model.getSource(layer?.parameters?.source);

      if (layer?.type === 'GeoZarrLayer') {
        try {
          const zarrUrl =
            source?.parameters?.url || source?.parameters?.urls?.[0]?.url;

          if (!zarrUrl) {
            throw new Error('No Zarr URL found.');
          }

          const bands = await getBandInfoFromZarr(zarrUrl);

          const bandsArr: IBandRow[] = bands.map((b) => ({
            band: b.band,
            name: b.name,
            colorInterpretation: b.colorInterpretation,
            stats: {
              minimum: b.stats.minimum,
              maximum: b.stats.maximum,
            },
          }));

          setBandRows(bandsArr);
        } catch (err: any) {
          console.error('Zarr band fetch failed:', err);
          setError(`Zarr error: ${err.message}`);
        } finally {
          setLoading(false);
        }

        return;
      }

      let tiff;

      if (layer?.type === 'OpenEOTileLayer') {
        const tileServiceURL = source?.parameters?.tileServiceURL;

        if (!tileServiceURL) {
          setError('No OpenEO tile service URL found.');
          return;
        }

        const { longitude = 0, latitude = 0, zoom = 0 } = model.getOptions();
        const z = Math.max(0, Math.round(zoom));
        const n = 2 ** z;
        const latRad = (latitude * Math.PI) / 180;
        const x = Math.floor(((longitude + 180) / 360) * n);
        const y = Math.floor(
          ((1 - Math.asinh(Math.tan(latRad)) / Math.PI) / 2) * n,
        );

        const res = await fetch(openEOTileUrl(tileServiceURL, z, x, y));

        if (!res.ok) {
          throw new Error(`HTTP ${res.status} from OpenEO tile service`);
        }

        if (!res.headers.get('Content-Type')?.includes('tiff')) {
          setBandRows(
            [1, 2, 3, 4].map((band) => ({
              band,
              name: `Band ${band}`,
              stats: { minimum: 0, maximum: 1 },
            })),
          );
          return;
        }

        tiff = await fromArrayBuffer(await res.arrayBuffer());
      } else {
        const sourceInfo = source?.parameters?.urls[0];

        if (!sourceInfo?.url) {
          setError('No source URL found.');
          setLoading(false);
          return;
        }

        tiff = await openGeoTiff(
          sourceInfo.url,
          model,
          source?.parameters?.httpHeaders,
        );
      }

      const { bands, statsNote } = await readBands(
        tiff,
        await tiff.getImage(0),
      );

      const missingRange = bands.some(
        (b) => b.minimum === undefined || b.maximum === undefined,
      );
      if (missingRange) {
        setNote(
          `${statsNote ?? 'Some bands have no statistics.'} Bands without a known range use ${DEFAULT_RANGE.minimum}–${DEFAULT_RANGE.maximum}.`,
        );
      } else if (statsNote) {
        setNote(statsNote);
      }

      const bandsArr: IBandRow[] = bands.map((b) => ({
        band: b.band,
        name: b.name,
        colorInterpretation: b.colorInterpretation,
        stats:
          b.minimum === undefined || b.maximum === undefined
            ? { ...DEFAULT_RANGE }
            : { minimum: b.minimum, maximum: b.maximum },
      }));

      setBandRows(bandsArr);
    } catch (err: any) {
      setError(`Error fetching band info: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchBandInfo();
  }, []);

  return { bandRows, setBandRows, loading, error, note };
};

export default useGetBandInfo;
