import path from 'path';

import {
  IJupyterLabPageFixture,
  expect,
  galata,
  test,
} from '@jupyterlab/galata';
import { Locator } from '@playwright/test';

async function openLayerTree(page: IJupyterLabPageFixture): Promise<Locator> {
  const layerTree = page.locator('#jp-gis-layer-tree');
  expect(await layerTree.isVisible());
  return layerTree;
}

test.describe('#layerPanel', () => {
  test.describe('with GIS document', () => {
    test.beforeAll(async ({ request }) => {
      const content = galata.newContentsHelper(request);
      await content.deleteDirectory('/testDir');
      await content.uploadDirectory(
        path.resolve(__dirname, './gis-files'),
        '/testDir',
      );
    });
    test.beforeEach(async ({ page }) => {
      await page.filebrowser.open('testDir/panel-test.jGIS');
    });

    test.afterEach(async ({ page }) => {
      await page.activity.closeAll();
    });

    test('should have layer panel with content', async ({ page }) => {
      const layerTree = await openLayerTree(page);
      await expect(layerTree).not.toBeEmpty();
    });

    test('raster layer should have icons', async ({ page }) => {
      const layerTree = await openLayerTree(page);
      const layerIcons = layerTree.locator(
        '.jp-gis-layer .jp-gis-layerIcon svg',
      );
      const rasterIcon = layerIcons.nth(0);
      const visToggleIcon = layerIcons.nth(1);

      await expect(visToggleIcon).toHaveAttribute(
        'data-icon',
        'jupytergis::visibility',
      );
      await expect(rasterIcon).toHaveAttribute(
        'data-icon',
        'jupytergis::layerBasemap',
      );
    });

    test('should navigate in nested groups', async ({ page }) => {
      const layerTree = await openLayerTree(page);
      const layerEntries = layerTree.locator('.jp-gis-layerItem');
      const layerGroups = layerTree.locator('.jp-gis-layerGroup');

      await expect(layerEntries).toHaveCount(2);
      await expect(layerEntries.first()).toHaveClass(/jp-gis-layerGroup/);
      await expect(layerEntries.last()).toHaveClass(/jp-gis-layer/);

      // Open the first level group
      await layerGroups.first().click();
      await expect(layerEntries).toHaveCount(4);

      // Open the second level group
      await layerGroups.last().click();
      await expect(layerEntries).toHaveCount(5);
    });

    test('clicking a layer should select it', async ({ page }) => {
      const layerTree = await openLayerTree(page);
      const layerGroup = layerTree.locator('.jp-gis-layerGroup');
      const layer = layerTree.locator('.jp-gis-layer');

      // Open the first level group
      await layerGroup.last().click();
      await expect(layer.first()).not.toHaveClass(/jp-mod-selected/);

      await layer.first().click();
      await expect(layer.first()).toHaveClass(/jp-mod-selected/);

      await layer.last().click();
      await expect(layer.first()).not.toHaveClass(/jp-mod-selected/);
      await expect(layer.last()).toHaveClass(/jp-mod-selected/);
    });

    test('clicking an open layer should close it', async ({ page }) => {
      const layerTree = await openLayerTree(page);
      const title = layerTree.locator('.jp-gis-layerTitle').first();
      const details = layerTree.locator('.jp-gis-layerDetails');

      await expect(details).toHaveCount(0);
      await title.click();
      await expect(details).toHaveCount(1);
      await title.click();
      await expect(details).toHaveCount(0);
      await expect(layerTree.locator('.jp-gis-layer').first()).toHaveClass(
        /jp-mod-selected/,
      );
    });

    test('should have visibility icon', async ({ page }) => {
      const layerTree = await openLayerTree(page);
      const hideLayerButton = layerTree.getByTitle('Hide layer');
      const showLayerButton = layerTree.getByTitle('Show layer');

      await expect(hideLayerButton).toHaveCount(1);
      await expect(showLayerButton).toHaveCount(0);

      await hideLayerButton.click();
      await expect(hideLayerButton).toHaveCount(0);
      await expect(showLayerButton).toHaveCount(1);

      await showLayerButton.click();
      await expect(hideLayerButton).toHaveCount(1);
      await expect(showLayerButton).toHaveCount(0);
    });

    test('should have an inline opacity slider', async ({ page }) => {
      const layerTree = await openLayerTree(page);
      await layerTree.locator('.jp-gis-layer').first().click();

      // The selected raster layer exposes an opacity slider.
      const opacitySlider = layerTree.locator('.jp-gis-layerOpacitySlider');
      await expect(opacitySlider).toHaveCount(1);

      // Base UI exposes aria values on the thumb's input, not the thumb node.
      const thumbInput = opacitySlider.locator(
        '[data-slot="slider-thumb"] input',
      );

      // Defaults to fully opaque (100%).
      await expect(thumbInput).toHaveAttribute('aria-valuenow', '100');

      // Adjusting the slider updates its value without changing selection.
      await thumbInput.focus();
      await thumbInput.press('Home');
      await expect(thumbInput).toHaveAttribute('aria-valuenow', '0');

      // Restore.
      await thumbInput.press('End');
      await expect(thumbInput).toHaveAttribute('aria-valuenow', '100');
    });

    test('should toggle declutter from the vector layer row', async ({
      page,
    }) => {
      const layerTree = await openLayerTree(page);
      await layerTree.locator('.jp-gis-layerGroup').first().click();
      await layerTree.locator('.jp-gis-layerGroup').last().click();
      await layerTree.getByText('Regions France').click();

      // Only the vector layer has a declutter parameter.
      const toggle = layerTree.locator(
        '[data-command="jupytergis:toggleDeclutter"]:visible',
      );
      await expect(toggle).toHaveCount(1);

      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-pressed', 'true');

      // The row follows the document, so undo turns it back off.
      await layerTree.getByText('Regions France').focus();
      await page.keyboard.press('ControlOrMeta+z');
      await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    });

    test('should hide the last layer', async ({ page }) => {
      const layerTree = await openLayerTree(page);

      // Expand groups so all layers are visible
      const layerGroups = layerTree.locator('.jp-gis-layerGroup');
      await layerGroups.first().click();
      await layerGroups.last().click();

      // Wait for at least one "Hide layer" button to be visible
      const hideLayerButton = layerTree.getByTitle('Hide layer');
      await expect(hideLayerButton.first()).toBeVisible();

      const hideCountBefore = await hideLayerButton.count();
      expect(hideCountBefore).toBeGreaterThanOrEqual(1);

      // Hide the last layer
      await hideLayerButton.last().click();

      // That layer should now show "Show layer" instead of "Hide layer"
      const showLayerButton = layerTree.getByTitle('Show layer');
      await expect(showLayerButton.first()).toBeVisible();
      expect(await hideLayerButton.count()).toBe(hideCountBefore - 1);

      // Restore: click Show layer for the layer we hid
      await showLayerButton.last().click();

      // Back to initial state: no "Show layer" buttons, hide count restored
      await expect(showLayerButton).toHaveCount(0);
      await expect(hideLayerButton).toHaveCount(hideCountBefore);
    });
  });
});
