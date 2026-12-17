import type { Locator } from '@playwright/test';
import { expect, memorialRow, TEST_USER_ID, test } from './fixtures';

const SLUG = 'rosa-martinez-2024';

function animationName(locator: Locator) {
  return locator.evaluate((element) => getComputedStyle(element).animationName);
}

test.beforeEach(({ supabase }) => {
  supabase.memorials.push(
    memorialRow({ slug: SLUG, full_name: 'Rosa Martínez', died_date: '2024-07-19' }),
  );
});

test('copying the link sends up petals once, and reopening Share does not replay them', async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'clipboard permissions are Chromium-only');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
  });
  await page.goto(`/m/${SLUG}`);
  const share = page.getByRole('button', { name: 'Share', exact: true });
  await share.click();
  const dialog = page.getByRole('dialog', { name: 'Share this garden' });
  await expect(dialog.locator('[data-petals]')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Copy link' }).click();
  await expect(dialog.locator('[data-petals] .ui-petal')).toHaveCount(9);
  expect(await animationName(dialog.locator('.ui-petal').first())).toBe('ui-petal-rise');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await share.click();
  await expect(page.getByRole('dialog', { name: 'Share this garden' })).toBeVisible();
  await expect(page.locator('[data-petals]')).toHaveCount(0);
});

test('sharing a draft opens the share window with petals along the bottom', async ({
  page,
  supabase,
}) => {
  await supabase.signIn();
  supabase.isAdmin = true;
  supabase.memorials.push(
    memorialRow({
      slug: 'rosa-2024',
      owner_id: TEST_USER_ID,
      status: 'draft',
      full_name: 'Rosa',
      died_date: '2024-01-01',
    }),
  );
  await page.goto('/m/rosa-2024');
  await page.getByRole('button', { name: 'Share this garden' }).click();
  const shared = page.getByRole('dialog', { name: 'Your garden is shared' });
  await expect(shared.locator('[data-petals] .ui-petal')).toHaveCount(16);
});

test('with reduced motion, petals never show', async ({ page, supabase }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await supabase.signIn();
  supabase.isAdmin = true;
  supabase.memorials.push(
    memorialRow({
      slug: 'rosa-2024',
      owner_id: TEST_USER_ID,
      status: 'draft',
      full_name: 'Rosa',
      died_date: '2024-01-01',
    }),
  );
  await page.goto('/m/rosa-2024');
  await page.getByRole('button', { name: 'Share this garden' }).click();
  const shared = page.getByRole('dialog', { name: 'Your garden is shared' });
  await expect(shared).toBeVisible();
  await expect(shared.locator('.ui-petal').first()).toBeHidden();
});

test('the favorite heart pops when filled and the button stays solid while saving', async ({
  page,
  supabase,
}) => {
  await supabase.signIn();
  await page.goto(`/m/${SLUG}`);
  const favorite = page.getByRole('button', { name: 'Favorite' });
  await favorite.click();
  await expect(favorite).toHaveAttribute('aria-pressed', 'true');
  await expect(favorite).toBeEnabled();
  expect(await animationName(favorite.locator('[data-heart-on]'))).toContain('ui-heart-pop');
});

test('menus grow out of their button and their rows arrive one after another', async ({
  page,
  supabase,
}) => {
  await supabase.signIn();
  await page.goto(`/m/${SLUG}`);
  await page.locator('button[data-sound-toggle]').click();
  const menu = page.getByRole('menu');
  await expect(menu).toHaveAttribute('data-side', 'bottom');
  await expect(menu).toHaveAttribute('data-align', 'end');
  expect(await animationName(menu)).toBe('ui-menu-morph-in');
  const rows = menu.getByRole('menuitemcheckbox');
  const delays = await rows.evaluateAll((items) =>
    items.map((item) => getComputedStyle(item).animationDelay),
  );
  expect(delays).toEqual(['0.1s', '0.13s']);
});

test('turning music on or off swaps the icon', async ({ page }) => {
  await page.goto(`/m/${SLUG}`);
  const toggle = page.locator('button[data-sound-toggle]');
  await expect(toggle.locator('[data-music-icon] .ui-swap-in')).toHaveCount(0);
  await toggle.click();
  await page.getByRole('menuitemcheckbox', { name: 'Music' }).click();
  await expect(toggle.locator('[data-music-icon] .ui-swap-in')).toHaveCount(1);
});

test('clearing the search dissolves the words and keeps focus in the box', async ({ page }) => {
  await page.goto('/browse');
  const box = page.getByRole('searchbox');
  await expect(page.getByRole('button', { name: 'Clear search' })).toHaveCount(0);
  await box.fill('rosa martinez');
  const clear = page.getByRole('button', { name: 'Clear search' });
  await expect(clear).toBeVisible();
  const size = await clear.boundingBox();
  expect(size!.width).toBeGreaterThanOrEqual(44);
  expect(size!.height).toBeGreaterThanOrEqual(44);
  await clear.click();
  await expect(box).toHaveValue('');
  await expect(box).toBeFocused();
  await expect(page.locator('[data-dissolve] .ui-dissolve')).toHaveCount(2);
  await expect(page.locator('[data-dissolve]')).toHaveCount(0);
  await expect(clear).toHaveCount(0);
});

test('with reduced motion, clearing the search empties it at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/browse');
  const box = page.getByRole('searchbox');
  await box.fill('rosa');
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(box).toHaveValue('');
  await expect(page.locator('[data-dissolve]')).toHaveCount(0);
});

test('titles rise in line by line, and not with reduced motion', async ({ page }) => {
  await page.goto(`/m/${SLUG}`);
  const heading = page.locator('[data-memorial-heading]');
  const lines = heading.locator(':scope > *');
  expect(await animationName(lines.first())).toBe('ui-text-rise');
  expect(await lines.nth(1).evaluate((line) => getComputedStyle(line).animationDelay)).toBe(
    '0.08s',
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await animationName(lines.first())).toBe('none');
});

test('opening a menu never picks the row that grows out under your finger', async ({ page }) => {
  await page.goto(`/m/${SLUG}`);
  const toggle = page.locator('button[data-sound-toggle]');
  const box = (await toggle.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(40);
  await page.mouse.up();
  await expect(page.getByRole('menuitemcheckbox', { name: 'Music' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await expect(toggle).toHaveAttribute('data-music', 'on');
});

test('opening a menu leaves the page scrollbar alone', async ({ page, supabase }) => {
  await supabase.signIn();
  await page.goto(`/m/${SLUG}`);
  const before = await page.evaluate(() => document.documentElement.clientWidth);
  await page.getByRole('button', { name: /Alex/ }).click();
  await expect(page.getByRole('menu')).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).not.toBe('hidden');
  expect(await page.evaluate(() => document.documentElement.clientWidth)).toBe(before);
});

test('closing a menu by tapping its button again changes nothing in it', async ({ page }) => {
  await page.goto(`/m/${SLUG}`);
  const toggle = page.locator('button[data-sound-toggle]');
  await toggle.click();
  await expect(page.getByRole('menu')).toBeVisible();
  await toggle.click();
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(toggle).toHaveAttribute('data-music', 'on');
  await toggle.click();
  await expect(page.getByRole('menuitemcheckbox', { name: 'Music' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
});

test('every failed save nudges the field again', async ({ page, supabase }) => {
  await supabase.signIn();
  await page.goto('/settings/profile');
  const input = page.getByLabel('Display name');
  const nudges = () =>
    input.evaluate(
      (element) =>
        element.getAnimations().filter((animation) => animation.id === 'ui-nudge').length,
    );
  await input.fill('Free $$$');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await expect.poll(nudges).toBe(1);
  await expect.poll(nudges).toBe(0);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect.poll(nudges).toBe(1);
  await expect.poll(nudges).toBe(0);
  await input.fill('Free @@@');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect.poll(nudges).toBe(1);
});

test('home sections below the hero rise in as they come into view', async ({ page }) => {
  await page.goto('/');
  const how = page.locator('section[aria-labelledby="how-heading"]');
  await how.scrollIntoViewIfNeeded();
  await expect(how).toHaveAttribute('data-shown', '');
  await expect.poll(() => how.evaluate((element) => getComputedStyle(element).opacity)).toBe('1');
});

test('My gardens only shows loading boxes when loading is slow', async ({ page, supabase }) => {
  await supabase.signIn();
  await page.route('**/rest/v1/memorials*', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.fallback();
  });
  await page.goto('/memorials');
  const loading = page.locator('[data-loading]');
  await expect(loading).toHaveCount(1);
  expect(
    await loading.evaluate((element) => Number(getComputedStyle(element).opacity)),
  ).toBeLessThan(0.5);
  await expect
    .poll(() => loading.evaluate((element) => getComputedStyle(element).opacity))
    .toBe('1');
});
