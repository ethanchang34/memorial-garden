import type { Page } from '@playwright/test';
import { expect, memorialRow, test } from './fixtures';

const SLUG = 'rosa-martinez-2024';

async function comeBack(page: Page) {
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

test.describe('a newer version of the site', () => {
  test.beforeEach(({ supabase }) => {
    supabase.memorials.push(
      memorialRow({ slug: SLUG, full_name: 'Rosa Martínez', died_date: '2024-07-19' }),
    );
  });

  test('reloads a garden left open in a background tab', async ({ page }) => {
    await page.goto(`/m/${SLUG}`);
    await expect(page.getByRole('heading', { level: 1, name: 'Rosa Martínez' })).toBeVisible();
    await page.evaluate(() => ((window as unknown as { marker: boolean }).marker = true));

    await comeBack(page);
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => (window as unknown as { marker?: boolean }).marker)).toBe(
      true,
    );

    await page.route('**/version.json', (route) =>
      route.fulfill({ contentType: 'application/json', body: JSON.stringify({ id: 'newer' }) }),
    );
    const reloaded = page.waitForEvent('load');
    await comeBack(page);
    await reloaded;
    await expect(page.getByRole('heading', { level: 1, name: 'Rosa Martínez' })).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { marker?: boolean }).marker)).toBe(
      undefined,
    );
  });

  test('waits while someone is typing, then updates on the next page', async ({ page }) => {
    await page.goto('/contact');
    await page.evaluate(() => ((window as unknown as { marker: boolean }).marker = true));
    await page.route('**/version.json', (route) =>
      route.fulfill({ contentType: 'application/json', body: JSON.stringify({ id: 'newer' }) }),
    );
    await comeBack(page);
    await page.waitForTimeout(800);
    expect(await page.evaluate(() => (window as unknown as { marker?: boolean }).marker)).toBe(
      true,
    );

    const reloaded = page.waitForEvent('load');
    await page.getByRole('contentinfo').getByRole('link', { name: 'Help' }).click();
    await reloaded;
    await expect(page).toHaveURL('/help');
    expect(await page.evaluate(() => (window as unknown as { marker?: boolean }).marker)).toBe(
      undefined,
    );
  });
});
