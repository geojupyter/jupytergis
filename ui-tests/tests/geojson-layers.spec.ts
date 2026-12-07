import path from 'path';

import {
  IJupyterLabPageFixture,
  expect,
  galata,
  test,
} from '@jupyterlab/galata';
import { Locator } from '@playwright/test';

import { getLayerSummary, mapKeyForFile, waitForMapReady } from './utils/map';

const FILENAME = 'empty-france.jGIS';

const openGIS = async (
  page: IJupyterLabPageFixture,
  tmpPath: string,
  filename: string,
): Promise<Locator> => {
  const panel = await page.activity.getPanelLocator(filename);
  if (panel !== null && (await panel.count())) {
    return panel;
  }

  await page.filebrowser.open(`/${tmpPath}/${filename}`);
  await page.waitForCondition(
    async () => await page.activity.isTabActive(filename),
  );
  return (await page.activity.getPanelLocator(filename)) as Locator;
};

test.describe('#geoJSONLayer', () => {
  test.beforeEach(async ({ request, tmpPath }) => {
    const content = galata.newContentsHelper(request);
    await content.uploadFile(
      path.resolve(__dirname, `./gis-files/${FILENAME}`),
      `/${tmpPath}/${FILENAME}`,
    );
    await content.uploadFile(
      path.resolve(__dirname, `./gis-files/france_regions.geojson`),
      `/${tmpPath}/france_regions.geojson`,
    );
  });

  test.afterEach(async ({ page }) => {
    await page.activity.closeAll();
    if (await page.filebrowser.contents.fileExists(FILENAME)) {
      await page.filebrowser.contents.deleteFile(FILENAME);
    }
  });

  test('Add layer dialog shows the layer name first and focuses it', async ({
    page,
    tmpPath,
  }) => {
    await openGIS(page, tmpPath, FILENAME);

    await page.getByTestId('new-entry-button').click();
    await page.getByText('Add Vector Layer').hover();
    await page
      .locator('#jp-gis-toolbar-vector-menu')
      .getByText('GeoJSON', { exact: true })
      .click();

    const dialog = page.locator('.jp-Dialog-content');
    await expect(dialog).toBeAttached();

    // Form fields also render as h3, so match only the section headings.
    await expect(
      dialog.locator('h3', { hasText: /^(Layer|Source) Properties$/ }),
    ).toHaveText(['Layer Properties', 'Source Properties']);
    await expect(dialog.locator('input#root_name')).toBeFocused();

    await dialog.getByText('Cancel', { exact: true }).first().click();
    await expect(dialog).not.toBeAttached();
  });

  test('Add a GeoJSON layer', async ({ page, tmpPath }) => {
    await openGIS(page, tmpPath, FILENAME);

    const map = await mapKeyForFile(page, FILENAME);
    await waitForMapReady(page, map);
    expect(await getLayerSummary(page, map)).toHaveLength(0);

    await page.getByTestId('new-entry-button').click();
    await page.getByText('Add Vector Layer').hover();
    await page
      .locator('#jp-gis-toolbar-vector-menu')
      .getByText('GeoJSON', { exact: true })
      .click();

    const dialog = page.locator('.jp-Dialog-content');
    await expect(dialog).toBeAttached();

    const fileInput = dialog.locator('input#root_path');
    await fileInput.fill('france_regions.geojson');
    await fileInput.blur();

    await dialog.getByText('Ok', { exact: true }).first().click();

    await expect(dialog).not.toBeAttached();

    await expect
      .poll(async () => (await getLayerSummary(page, map)).length)
      .toBe(1);

    await waitForMapReady(page, map);

    const [added] = await getLayerSummary(page, map);
    expect(added.id).toBeTruthy();
    expect(added.visible).toBe(true);
    expect(added.kind).toBe('vector');
    expect(added.featureCount).toBe(13);
  });
});
