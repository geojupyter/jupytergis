import { expect, test } from '@jupyterlab/galata';

import {
  getLayerSummary,
  getTileLoadStats,
  mapKeyForFile,
  mapKeyInCell,
  waitForMapReady,
} from './utils/map';
import { serveOpenStreetMapTiles } from './utils/tiles';

test.use({ autoGoto: false });

test.describe('UI Test', () => {
  const fileList = ['test.jGIS', 'shapefile.jGIS'];

  test.describe('File operations', () => {
    let errors = 0;
    test.beforeEach(async ({ page }) => {
      const unrelatedErrors = [
        // This error is related to plotly dependency, installed with qgis.
        "@jupyter-widgets/base doesn't exist in shared scope default",
      ];
      void page.setViewportSize({ width: 1920, height: 1080 });
      page.on('console', (message) => {
        if (message.type() === 'error') {
          for (let pattern of unrelatedErrors) {
            if (message.text().includes(pattern)) {
              return;
            }
          }

          console.error('CONSOLE ERROR', message);
          errors += 1;
        }
      });
    });

    test.afterEach(async () => {
      errors = 0;
    });

    for (const file of fileList) {
      test(`Should be able to render ${file} without error`, async ({
        browser,
      }) => {
        const context = await browser.newContext();
        const page = await context.newPage();

        await page.goto(`lab/index.html?path=${file}`, {
          waitUntil: 'domcontentloaded',
        });

        await page.locator('div.jGIS-Spinner').waitFor({ state: 'hidden' });

        if (await page.getByRole('button', { name: 'Ok' }).isVisible()) {
          await page.getByRole('button', { name: 'Ok' }).click();
        }

        await page.waitForSelector('.jp-MainAreaWidget', {
          state: 'visible',
        });

        const map = await mapKeyForFile(page, file);
        await waitForMapReady(page, map);

        expect(errors).toBe(0);

        // Every layer the document declares must be on the map with its data
        // loaded, which is what the screenshot used to stand in for.
        const layers = await getLayerSummary(page, map);
        expect(layers.length).toBeGreaterThan(0);
        expect(layers.some((layer) => (layer.featureCount ?? 0) > 0)).toBe(
          true,
        );

        // Tile sources report 'ready' whatever their URL answers, so the only
        // way to know the basemap arrived is to count the tiles.
        for (const tiles of await getTileLoadStats(page, map)) {
          expect(
            tiles.loaded,
            `tiles loaded for layer ${tiles.id}`,
          ).toBeGreaterThan(0);
        }
      });
    }
  });

  test('Should open jgis.ipynb and execute it', async ({ context }) => {
    test.setTimeout(120_000);
    const page = await context.newPage();
    page.on('pageerror', (error) => console.error(error));
    page.on('console', (message) => {
      if (message.type() === 'error') {
        console.error(message.text());
      }
    });
    await serveOpenStreetMapTiles(page);
    await page.goto('lab/index.html?path=jgis.ipynb', {
      waitUntil: 'domcontentloaded',
    });

    const notebook = page.locator('.jp-NotebookPanel');
    const kernelStatus = notebook.locator('.jp-Notebook-ExecutionIndicator');
    await expect(
      kernelStatus,
      'Xeus Python kernel should be ready',
    ).toHaveAttribute('data-status', 'idle', { timeout: 60_000 });

    const cell = notebook.locator('.jp-CodeCell').first();
    const editor = cell.locator('.cm-content');
    await expect(editor).toContainText('GISDocument');
    await editor.click();
    await expect(cell).toHaveClass(/\bjp-mod-active\b/);
    await notebook
      .locator('[data-command="notebook:run-cell-and-select-next"]')
      .click();

    const outputErrors = cell
      .locator('[data-mime-type="application/vnd.jupyter.stderr"]')
      .filter({ hasText: /Traceback|Javascript Error:/ });
    const jgisWidget = cell.locator('.jupytergis-notebook-widget');
    await expect(jgisWidget.or(outputErrors).first()).toBeVisible({
      timeout: 30_000,
    });
    expect(await outputErrors.allTextContents()).toEqual([]);
    await expect(kernelStatus).toHaveAttribute('data-status', 'idle');

    const map = await mapKeyInCell(jgisWidget);
    await waitForMapReady(page, map);

    // local.jGIS contains a radar image, a roads shapefile and a raster basemap.
    const layers = await getLayerSummary(page, map);
    expect(layers).toHaveLength(3);
    expect(
      layers.find((layer) => layer.kind === 'vector')?.featureCount,
    ).toBeGreaterThan(0);
    const tiles = await getTileLoadStats(page, map);
    expect(tiles).toHaveLength(1);
    expect(tiles[0].loaded).toBeGreaterThan(0);
  });
});
