import path from 'path';

import { expect, galata, test } from '@jupyterlab/galata';

import { getLayerSummary, getView, mapKeyForFile } from './utils/map';

test('Zoom to Layer is disabled for an empty GeoJSON layer', async ({
  page,
  request,
  tmpPath,
}) => {
  const filename = 'zoom-to-layer.jGIS';
  const documentPath = `/${tmpPath}/${filename}`;
  const layer = (name: string, source: string) => ({
    name,
    type: 'VectorLayer',
    visible: true,
    parameters: { source },
  });
  const source = (name: string, features: object[]) => ({
    name,
    type: 'GeoJSONSource',
    parameters: { data: { type: 'FeatureCollection', features } },
  });
  const doc = {
    schemaVersion: '0.5.0',
    layerTree: ['empty', 'populated'],
    layers: {
      empty: layer('Empty GeoJSON', 'empty-source'),
      populated: layer('Populated GeoJSON', 'populated-source'),
    },
    sources: {
      'empty-source': source('Empty source', []),
      'populated-source': source('Populated source', [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [12, 48] },
          properties: {},
        },
      ]),
    },
    metadata: {},
    options: { longitude: 0, latitude: 0, zoom: 1, projection: 'EPSG:3857' },
  };
  await galata
    .newContentsHelper(request)
    .uploadContent(JSON.stringify(doc), 'text', documentPath);
  await page.filebrowser.open(documentPath);

  const key = await mapKeyForFile(page, filename);
  await expect
    .poll(() => getLayerSummary(page, key))
    .toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: 'empty', featureCount: 0 }),
        expect.objectContaining({ id: 'populated', featureCount: 1 }),
      ]),
    );

  const layers = page.getByLabel('Layers', { exact: true });
  const zoom = page.getByRole('menuitem', {
    name: 'Zoom to Layer',
    exact: true,
  });

  await layers.getByText('Empty GeoJSON').click({ button: 'right' });
  await expect(zoom).toBeDisabled();
  await page.keyboard.press('Escape');

  await layers.getByText('Populated GeoJSON').click({ button: 'right' });
  await expect(zoom).toBeEnabled();
  await zoom.click();
  await expect
    .poll(() => getView(page, key))
    .toMatchObject({ longitude: 12, latitude: 48 });
});

test.describe('context menu', () => {
  test.beforeAll(async ({ request }) => {
    const content = galata.newContentsHelper(request);
    await content.deleteDirectory('/testDir');
    await content.uploadDirectory(
      path.resolve(__dirname, './gis-files'),
      '/testDir',
    );
  });

  test.beforeEach(async ({ page, request }) => {
    const content = galata.newContentsHelper(request);
    // Ensure clean state
    await content.deleteFile('/testDir/context-test.jGIS').catch(() => {});
    // Upload fresh copy for every test
    await content.uploadFile(
      path.resolve(__dirname, './gis-files/context-test.jGIS'),
      '/testDir/context-test.jGIS',
    );
    await page.filebrowser.open('testDir/context-test.jGIS');
  });

  test.afterEach(async ({ page }) => {
    await page.activity.closeAll();
  });

  test('right click on layer should open layer menu', async ({ page }) => {
    await page
      .getByLabel('Layers', { exact: true })
      .getByText('Open Topo Map')
      .click({ button: 'right' });

    const text = page.getByRole('menu').getByText('Remove');
    await expect(text).toBeVisible();
  });

  test('right click on group should open group menu', async ({ page }) => {
    await page.getByText('level 1 group').click({ button: 'right' });

    const text = page.getByRole('menu').getByText('Remove');
    await expect(text).toBeVisible();
  });

  test('hover should display submenu', async ({ page }) => {
    await page
      .getByLabel('Layers', { exact: true })
      .getByText('Open Topo Map')
      .click({ button: 'right' });

    await page.getByText('Move Selection to Group').hover();

    const submenu = page.locator('#jp-gis-contextmenu-movelayer');

    const firstItem = page.getByText('Move Selection to Root Group');
    await expect(firstItem).toBeVisible();
    await expect(submenu).toBeVisible();
  });

  test('move selection to new group', async ({ page }) => {
    const layer = page
      .getByLabel('Layers', { exact: true })
      .getByText('Open Topo Map');

    void layer.click({ button: 'right' });

    await page.getByText('Move Selection to Group').hover();
    await page
      .locator('#jp-gis-contextmenu-movelayer')
      .getByText('Move Selection to New Group')
      .click();
    await page
      .getByLabel('Layers', { exact: true })
      .getByRole('textbox')
      .fill('new group');
    await page
      .getByLabel('Layers', { exact: true })
      .getByRole('textbox')
      .press('Enter');

    await expect(page.getByText('new group', { exact: true })).toHaveCount(1);
  });

  test('clicking remove should remove the layer from the tree', async ({
    page,
  }) => {
    // Create new layer first
    await page.getByLabel('Layers', { exact: true }).click({
      button: 'right',
    });
    await page.getByText('Add Layer').hover();
    await page.getByText('Add Raster Layer', { exact: true }).hover();
    await page.getByText('Raster Tile', { exact: true }).click();

    await page
      .getByRole('dialog')
      .locator('input#root_url')
      .fill(
        'https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}.pbf',
      );

    await page.getByRole('dialog').getByRole('button', { name: 'Ok' }).click();

    const layerTitle = 'Custom Raster Tile Layer';
    const layerInTree = page.getByText(layerTitle, { exact: true });
    void expect(layerInTree).toBeVisible();

    await layerInTree.click({
      button: 'right',
    });

    await page.getByRole('menu').getByText('Remove').click();

    void expect(layerInTree).not.toBeVisible();
  });

  test('clicking remove should remove the group from the tree', async ({
    page,
  }) => {
    const firstItem = page
      .getByLabel('Layers', { exact: true })
      .getByText('level 1 group');

    await page
      .getByLabel('Layers', { exact: true })
      .getByText('level 1 group')
      .click({ button: 'right' });

    await page.getByRole('menu').getByText('Remove').click();
    await expect(firstItem).not.toBeVisible();
  });

  test('pressing F2 should start rename for layer', async ({ page }) => {
    const layersPanel = page.getByLabel('Layers', { exact: true });
    const layerName = 'Open Topo Map';
    const layerText = layersPanel.getByText(layerName);

    // Find the parent layer item container (which gets the selected class)
    // Structure: div.jp-gis-layerItem > div.jp-gis-layerTitle > span.jp-gis-layerText
    const layerItem = layerText.locator(
      'xpath=ancestor::div[contains(@class, "jp-gis-layerItem")]',
    );

    // Select the layer
    await layerText.click();
    await expect(layerItem).toHaveClass(/jp-mod-selected/);

    // Start rename with F2
    await layerText.press('F2');

    // Wait for the textbox to appear and be focused
    const textbox = layersPanel.getByRole('textbox');
    await expect(textbox).toBeVisible();
    await expect(textbox).toBeFocused();

    // Enter new name
    await textbox.fill('test name');
    await textbox.press('Enter');

    // Wait for rename to complete and verify new name appears
    await expect(layersPanel.getByText('test name')).toBeVisible();
    await expect(layersPanel.getByText(layerName)).not.toBeVisible();

    // Reset: rename back to original name
    const renamedText = layersPanel.getByText('test name');
    const renamedItem = renamedText.locator(
      'xpath=ancestor::div[contains(@class, "jp-gis-layerItem")]',
    );
    await renamedText.click();
    await page.waitForTimeout(1000);
    await expect(renamedItem).toHaveClass(/jp-mod-selected/);
    await renamedText.press('F2');

    // Wait for textbox again
    const resetTextbox = layersPanel.getByRole('textbox');
    await expect(resetTextbox).toBeVisible();
    await expect(resetTextbox).toBeFocused();

    // Enter original name
    await resetTextbox.fill(layerName);
    await resetTextbox.press('Enter');

    // Verify original name is restored
    await expect(layersPanel.getByText(layerName)).toBeVisible();
    await expect(layersPanel.getByText('test name')).not.toBeVisible();
  });

  test('pressing F2 should start rename for group', async ({ page }) => {
    await page
      .getByLabel('Layers', { exact: true })
      .getByText('level 1 group')
      .click({ button: 'right' });

    await page.keyboard.press('Escape');
    await page.getByText('level 1 group').press('F2');
    await page.getByRole('textbox').fill('test name');
    await page.getByRole('textbox').press('Enter');

    const newText = page.getByText('test name');

    await expect(newText).toBeVisible();

    await page
      .getByLabel('Layers', { exact: true })
      .getByText('test name')
      .click({ button: 'right' });

    await page.keyboard.press('Escape');
    await page.getByText('test name').press('F2');
    await page.getByRole('textbox').fill('level 1 group');
    await page.getByRole('textbox').press('Enter');

    const restoredText = page.getByText('level 1 group');

    await expect(restoredText).toBeVisible();
  });

  test('processing submenu should show on vector layer', async ({ page }) => {
    // Expand the group to see the vector layer
    await page.getByText('level 1 group').click();
    await page.getByText('level 2 group').click();

    // Right-click on the vector layer
    await page
      .getByLabel('Layers', { exact: true })
      .getByText('Regions France')
      .click({ button: 'right' });

    // Hover over Processing submenu
    await page.getByText('Processing').hover();

    // Verify Processing submenu appears with expected commands
    const processingMenu = page.locator('#jp-gis-contextmenu-processing');
    await expect(processingMenu).toBeVisible();

    // Verify at least one processing command is visible (Buffer is a common one)
    await expect(processingMenu.getByText('Buffer')).toBeVisible();
    await expect(processingMenu.getByText('Dissolve')).toBeVisible();
  });

  test('declutter can be toggled from the vector layer menu', async ({
    page,
  }) => {
    await page.getByText('level 1 group').click();
    await page.getByText('level 2 group').click();

    const layer = page
      .getByLabel('Layers', { exact: true })
      .getByText('Regions France');

    await layer.click({ button: 'right' });
    await page.getByRole('menuitem', { name: 'Declutter' }).click();

    await layer.click({ button: 'right' });
    await expect(
      page.getByRole('menuitemcheckbox', { name: 'Declutter', checked: true }),
    ).toBeVisible();
  });

  test('declutter is not offered on raster layers', async ({ page }) => {
    await page
      .getByLabel('Layers', { exact: true })
      .getByText('Open Topo Map')
      .click({ button: 'right' });

    await expect(page.getByRole('menu').getByText('Remove')).toBeVisible();
    await expect(page.getByRole('menu').getByText('Declutter')).toBeHidden();
  });

  test('move layer to group should move layer', async ({ page }) => {
    await page
      .getByLabel('Layers', { exact: true })
      .getByText('Open Topo Map')
      .click({ button: 'right' });

    await page.getByText('Move Selection to Group').hover();

    await page.getByText('level 2 group').click();
    await page.getByText('level 1 group').click();
    await page.getByText('level 2 group').click();

    const group = page.getByText('level 2 groupOpen Topo MapRegions France');

    await expect(group).toHaveCount(1);
  });
});
