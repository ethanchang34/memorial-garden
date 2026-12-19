import { expect, memorialRow, test } from './fixtures';
import { expectResponsiveLayout } from './responsive';
import { TEST_VIEWPORTS } from './viewports';

test.describe('home page', () => {
  test('shows the welcome heading and actions', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle('Emberly Grove');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Create a memorial' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Find someone' })).toBeVisible();
  });

  test('the hero shows a real garden, and the page says what makes it gentle', async ({ page }) => {
    await page.goto('/');
    const hero = page.locator('[data-hero-garden]');
    await expect(hero.locator('[data-slot="stone"]')).toBeVisible();
    await expect(hero.locator('[data-slot="candle"]')).toBeVisible();
    await expect(hero).toHaveAttribute('aria-hidden', 'true');
    const promise = page.getByRole('region', { name: 'A gentle place' });
    await expect(promise).toContainText('Always free to visit');
    await expect(promise).toContainText('No ads, ever');
  });

  test('skip link moves focus to the main content', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard navigation is a desktop concern');
    await page.goto('/');

    await page.keyboard.press('Tab');
    const skipLink = page.getByRole('link', { name: 'Skip to content' });
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeInViewport();

    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main-content$/);
  });
});

test.describe('responsive layout', () => {
  test.skip(({ isMobile }) => isMobile, 'viewports are set explicitly, so run once');

  for (const viewport of TEST_VIEWPORTS) {
    test(`${viewport.name} ${viewport.width}x${viewport.height}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto('/');
      await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
      await expectResponsiveLayout(page);
    });
  }
});

test('a garden shows a calm placeholder while it loads', async ({ page, supabase }) => {
  supabase.memorials.push(
    memorialRow({ slug: 'slow-garden-2020', full_name: 'Slow Garden', died_date: '2020-01-01' }),
  );
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/rest/v1/memorials?*slug=*', async (route) => {
    await held;
    await route.fallback();
  });
  await page.goto('/m/slow-garden-2020');
  await expect(page.locator('[data-garden-loading]')).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Loading' })).toHaveCount(1);
  release();
  await expect(page.locator('[data-garden-loading]')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1, name: 'Slow Garden' })).toBeVisible();
});

test('the site has a tab icon and a home-screen icon', async ({ page, request }) => {
  await page.goto('/');
  for (const [selector, path, type] of [
    ['link[rel="icon"][type="image/svg+xml"]', '/favicon.svg', 'image/svg+xml'],
    ['link[rel="icon"][sizes="32x32"]', '/favicon.ico', 'image/'],
    ['link[rel="apple-touch-icon"]', '/apple-touch-icon.png', 'image/png'],
  ] as const) {
    await expect(page.locator(selector)).toHaveAttribute('href', path);
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(response.headers()['content-type'], path).toContain(type);
  }
});
