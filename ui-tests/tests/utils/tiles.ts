import path from 'path';

import type { Page } from '@playwright/test';

export async function serveOpenStreetMapTiles(page: Page): Promise<void> {
  await page.route('https://tile.openstreetmap.org/**', (route) =>
    route.fulfill({
      path: path.resolve(__dirname, '../../../packages/base/custom_raster.png'),
      headers: { 'Access-Control-Allow-Origin': '*' },
    }),
  );
}
