import { IJGISLayer, IJupyterGISModel } from '@jupytergis/schema';
import { fromArrayBuffer, fromUrl } from 'geotiff';
import { useEffect, useState } from 'react';

import { openEOTileUrl } from '@/src/features/layers/openeo/connection';
import { sampleBandRanges } from '@/src/shared/geotiffSampling';
import { resolveGeoTiffUrl } from '@/src/tools';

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

const useGetBandInfo = (
  model: IJupyterGISModel,
  layer: IJGISLayer | null | undefined,
) => {
  const [bandRows, setBandRows] = useState<IBandRow[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchBandInfo = async () => {
    setLoading(true);
    setError(null);

    // Set when the GeoTIFF had to be read whole into an object URL.
    let objectUrl: string | undefined;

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

        const resolved = await resolveGeoTiffUrl(
          sourceInfo.url,
          model,
          source?.parameters?.httpHeaders,
        );
        if (resolved.isObjectUrl) {
          objectUrl = resolved.url;
        }

        tiff = await fromUrl(resolved.url);
      }

      // Band statistics live in the full resolution image's GDAL metadata.
      const image = await tiff.getImage(0);
      const numberOfBands = image.getSamplesPerPixel();

      // Pixel ranges, sampled from a small overview only when some band has
      // no stored statistics. `undefined` when no overview is small enough:
      // the file is then not read for pixels at all.
      let sampled: { minimum: number; maximum: number }[] | undefined;
      let sampledOnce = false;

      const bandsArr: IBandRow[] = [];

      for (let i = 0; i < numberOfBands; i++) {
        const metadata = image.getGDALMetadata(i) ?? {};
        let min = parseFloat(metadata['STATISTICS_MINIMUM']);
        let max = parseFloat(metadata['STATISTICS_MAXIMUM']);

        if (!Number.isFinite(min) || !Number.isFinite(max)) {
          if (!sampledOnce) {
            sampledOnce = true;
            sampled = await sampleBandRanges(tiff);
            if (!sampled) {
              console.warn(
                'No band statistics in this GeoTIFF and no overview small enough to sample. Fallback to default min/max.',
              );
            }
          }
          min = sampled?.[i]?.minimum ?? NaN;
          max = sampled?.[i]?.maximum ?? NaN;
        }

        // fallback
        if (!Number.isFinite(min) || !Number.isFinite(max)) {
          min = 0;
          max = 100;
        }

        bandsArr.push({
          band: i + 1,
          name: `Band ${i + 1}`,
          stats: {
            minimum: min,
            maximum: max,
          },
        });
      }

      setBandRows(bandsArr);
    } catch (err: any) {
      setError(`Error fetching band info: ${err.message}`);
    } finally {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchBandInfo();
  }, []);

  return { bandRows, setBandRows, loading, error };
};

export default useGetBandInfo;
