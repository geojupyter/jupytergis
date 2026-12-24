import path from 'path';

import { expect, galata, test } from '@jupyterlab/galata';

import { getTileLoadStats, mapKeyForFile } from './utils/map';
import { serveOpenStreetMapTiles } from './utils/tiles';

test.use({ autoGoto: false });

test.describe('UI Test', () => {
  const fileList = ['test.jGIS', 'buildings.qgz', 'shapefile-test.jGIS'];

  test.describe('File operations', () => {
    test.beforeAll(async ({ request }) => {
      const content = galata.newContentsHelper(request);
      await content.deleteDirectory('/testDir');
      await content.uploadDirectory(
        path.resolve(__dirname, './gis-files'),
        '/testDir',
      );
    });
    for (const file of fileList) {
      test(`Should be able to render ${file} without error`, async ({
        page,
      }) => {
        const isBuildingsProject = file === 'buildings.qgz';
        const errors: string[] = [];
        await page.setViewportSize({ width: 1920, height: 1080 });
        page.on('console', (message) => {
          const text = message.text();
          if (
            message.type() === 'error' &&
            !text.includes(
              "@jupyter-widgets/base doesn't exist in shared scope default",
            ) &&
            (isBuildingsProject ||
              !text.includes(
                'Failed to load resource: the server responded with a status of 404 ()',
              ))
          ) {
            errors.push(text);
          }
        });

        if (isBuildingsProject) {
          await serveOpenStreetMapTiles(page);
          // Mapbox vector tile v2 with one synthetic building polygon.
          const buildingTile = Buffer.from(
            'Gih4AgoJYnVpbGRpbmdzKIAgEhYSABgDIhAJgBiAGBqAEAAAgBD/DwAP',
            'base64',
          );
          await page.route(
            'https://planetarycomputer.microsoft.com/api/data/v1/vector/collections/ms-buildings/tilesets/global-footprints/tiles/**',
            (route) =>
              route.fulfill({
                body: buildingTile,
                contentType: 'application/vnd.mapbox-vector-tile',
                headers: { 'Access-Control-Allow-Origin': '*' },
              }),
          );
        }

        await page.goto();
        const fullPath = `testDir/${file}`;
        await page.notebook.openByPath(fullPath);
        await page.notebook.activate(fullPath);

        if (isBuildingsProject) {
          const map = await mapKeyForFile(page, file);
          const tiles = await getTileLoadStats(page, map);
          expect(tiles).toHaveLength(2);
          for (const source of tiles) {
            expect(
              source.loaded,
              `tiles loaded for layer ${source.id}`,
            ).toBeGreaterThan(0);
            expect(source.errors, `tile errors for layer ${source.id}`).toBe(0);
          }
          expect(errors).toEqual([]);
          return;
        }

        await page.locator('div.jGIS-Spinner').waitFor({ state: 'hidden' });
        await page.waitForTimeout(1000);
        if (
          await page
            .getByRole('button', {
              name: 'Ok',
            })
            .isVisible()
        ) {
          await page
            .getByRole('button', {
              name: 'Ok',
            })
            .click();
        }
        await page.waitForTimeout(1000);
        expect(errors).toEqual([]);

        await expect(page.locator('.ol-unselectable').first()).toBeAttached();
      });
    }
  });
});
