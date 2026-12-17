import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';
import { expect, memorialRow, noteRow, TEST_USER_ID, test } from './fixtures';

const SLUG = 'rosa-martinez-2024';
const OTHER = '00000000-0000-4000-8000-0000000000b1';
const PHOTO = path.join(path.dirname(fileURLToPath(import.meta.url)), 'assets/garden-photo.jpg');

async function openString(page: Page, name: string) {
  await page
    .getByRole('button', { name: new RegExp(`^${name}( \\(\\d+\\))?$`) })
    .filter({ visible: true })
    .click();
  const string = page.getByRole('dialog', { name });
  await expect(string).toBeVisible();
  return string;
}

test('Copy link and Copied overlap while they swap', async ({
  page,
  context,
  supabase,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'clipboard permissions are Chromium-only');
  supabase.memorials.push(
    memorialRow({ slug: SLUG, full_name: 'Rosa Martínez', died_date: '2024-07-19' }),
  );
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
  });
  await page.goto(`/m/${SLUG}`);
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Share this garden' });
  const copy = dialog.getByRole('button', { name: 'Copy link' });
  await expect(copy).toBeVisible();
  await dialog.evaluate(async (el) => {
    await document.fonts.ready;
    await Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished));
  });
  const width = (await copy.boundingBox())!.width;
  await copy.click();
  const button = dialog.getByRole('button', { name: 'Copied' });
  await expect(button.locator('.ui-swap-out')).toHaveText('Copy link');
  await expect(button.locator('.ui-swap-in')).toHaveText('Copied');
  await expect(button.locator('.ui-swap-out')).toHaveCount(0);
  expect((await button.boundingBox())!.width).toBeCloseTo(width, 0);
});

test('a switch knob stretches only after it has been tapped', async ({ page, supabase }) => {
  await supabase.signIn();
  await page.goto('/settings/profile');
  const control = page.locator('.ui-switch').first();
  await expect(control).toBeVisible();
  await expect(control).not.toHaveAttribute('data-moved');
  const before = await control.getAttribute('data-on');
  await page.getByRole('switch').first().click({ force: true });
  await expect(control).toHaveAttribute('data-moved');
  await expect.poll(() => control.getAttribute('data-on')).not.toBe(before);
});

test('Help answers open smoothly and the arrow turns', async ({ page }) => {
  await page.goto('/help');
  const question = page.locator('details.help-answer').first();
  const arrow = question.locator('summary svg');
  await expect(arrow).toHaveCSS('rotate', 'none');
  await question.locator('summary').click();
  await expect(question).toHaveAttribute('open', '');
  await expect(question.locator('p')).toBeVisible();
  await expect.poll(() => arrow.evaluate((el) => getComputedStyle(el).rotate)).toBe('180deg');
});

test('a note grows out of its card and goes back to it', async ({ page, supabase }) => {
  const memorial = memorialRow({ slug: SLUG, full_name: 'Rosa Martínez', died_date: '2024-07-19' });
  supabase.memorials.push(memorial);
  supabase.displayNames[OTHER] = 'Maria L.';
  supabase.notes.push(
    noteRow({ memorial_id: memorial.id, author_id: OTHER, body: 'She taught me to bake.' }),
  );
  await page.goto(`/m/${SLUG}`);
  const string = await openString(page, 'Notes');
  const card = string.locator('[data-note]').first();
  await expect(card).toBeInViewport();
  await string.evaluate((el) =>
    Promise.all(
      el
        .getAnimations({ subtree: true })
        .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
        .map((animation) => animation.finished.catch(() => undefined)),
    ),
  );
  await card.click({ force: true });
  const reader = page.getByRole('dialog', { name: 'A note from Maria L.' });
  await expect(reader).toHaveAttribute('data-grow', '');
  await expect(card).toHaveCSS('visibility', 'hidden');
  await page.keyboard.press('Escape');
  await expect(reader).toBeHidden();
  await expect(card).toHaveCSS('visibility', 'visible');
  await expect(string).toBeVisible();
});

test('a closing window fades out as a copy and lets the next tap through', async ({
  page,
  supabase,
}) => {
  supabase.memorials.push(
    memorialRow({ slug: SLUG, full_name: 'Rosa Martínez', died_date: '2024-07-19' }),
  );
  await page.goto(`/m/${SLUG}`);
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Share this garden' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  const ghost = page.locator('[data-sheet][data-ghost]');
  await expect(ghost).toHaveAttribute('aria-hidden', 'true');
  await expect(ghost).toHaveCSS('pointer-events', 'none');
  await expect(ghost).toHaveCount(0);
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  await expect(dialog).toBeVisible();
});

test('a new photo lands on the string', async ({ page, supabase }) => {
  supabase.memorials.push(
    memorialRow({
      slug: SLUG,
      owner_id: TEST_USER_ID,
      full_name: 'Rosa Martínez',
      died_date: '2024-07-19',
    }),
  );
  await supabase.signIn();
  await page.goto(`/m/${SLUG}`);
  const string = await openString(page, 'Photos');
  await string.locator('[data-photo-picker]').setInputFiles(PHOTO);
  const sheet = page.getByRole('dialog', { name: 'Add a photo' });
  await sheet.getByRole('button', { name: 'Add photo' }).click();
  await expect(string.locator('li[data-landing]')).toHaveCount(1);
  await expect(string.locator('li[data-landing] [data-photo]')).toBeVisible();
  const cell = string
    .locator('li')
    .filter({ has: page.locator('[data-photo]') })
    .last();
  await expect(string.locator('li[data-landing]')).toHaveCount(0, { timeout: 4000 });
  await expect(cell).not.toHaveClass(/keepsake-follow/);
  expect(await cell.evaluate((el) => el.getAnimations().length)).toBe(0);
});

test('saving your name shows a check without changing the button size, and Save waits for a change', async ({
  page,
  supabase,
}) => {
  await supabase.signIn();
  await page.goto('/settings/profile');
  const button = page.locator('button[data-save]');
  await expect(button).toBeDisabled();
  const size = (await button.boundingBox())!;
  await page.getByLabel('Display name').fill('Rosa M.');
  await expect(button).toBeEnabled();
  await button.click();
  await expect(button).toHaveAccessibleName('Saved');
  await expect(button.locator('.ui-swap-in svg.ui-tick')).toBeVisible();
  const during = (await button.boundingBox())!;
  expect(during.height).toBeCloseTo(size.height, 0);
  expect(during.width).toBeCloseTo(size.width, 0);
  await expect(button).toBeDisabled();
  await expect(page.getByText('Profile saved')).toHaveCount(1);
  await expect(button).toHaveAccessibleName('Save', { timeout: 4000 });
  await expect(button).toBeDisabled();
});

test('the life story fades out when it closes', async ({ page, supabase }) => {
  supabase.memorials.push(
    memorialRow({ slug: SLUG, full_name: 'Rosa Martínez', died_date: '2024-07-19' }),
  );
  await page.goto(`/m/${SLUG}`);
  await page
    .getByRole('button', { name: 'Life story', exact: true })
    .filter({ visible: true })
    .click();
  const story = page.getByRole('dialog', { name: 'Life story' });
  await expect(story).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(story).toHaveCount(0);
  await expect(page.locator('[data-side][data-ghost]')).toHaveCount(1);
  await expect(page.locator('[data-side][data-ghost]')).toHaveCount(0);
});

async function countGhosts(page: Page) {
  await page.addInitScript(() => {
    const seen = { count: 0 };
    Object.assign(window, { ghostsSeen: seen });
    new MutationObserver((records) => {
      for (const record of records)
        record.addedNodes.forEach((node) => {
          if (node instanceof HTMLElement && node.hasAttribute('data-ghost')) seen.count += 1;
        });
    }).observe(document, { childList: true, subtree: true });
  });
  return () =>
    page.evaluate(() => (window as unknown as { ghostsSeen: { count: number } }).ghostsSeen.count);
}

test('a slow garden fades from its loading shape into the garden', async ({ page, supabase }) => {
  supabase.memorials.push(
    memorialRow({ slug: SLUG, full_name: 'Rosa Martínez', died_date: '2024-07-19' }),
  );
  const ghosts = await countGhosts(page);
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/rest/v1/memorials?*slug=*', async (route) => {
    await held;
    await route.fallback();
  });
  await page.goto(`/m/${SLUG}`);
  await expect(page.locator('[data-garden-loading]')).toBeVisible();
  release();
  await expect(page.getByRole('heading', { level: 1, name: 'Rosa Martínez' })).toBeVisible();
  await expect.poll(ghosts).toBe(1);
  await expect(page.locator('[data-ghost]')).toHaveCount(0);
});

test('a quick list of your gardens skips the fade', async ({ page, supabase }) => {
  await supabase.signIn();
  supabase.memorials.push(
    memorialRow({
      slug: SLUG,
      full_name: 'Rosa Martínez',
      died_date: '2024-07-19',
      owner_id: TEST_USER_ID,
    }),
  );
  const ghosts = await countGhosts(page);
  await page.goto('/memorials');
  await expect(page.getByText('Rosa Martínez')).toBeVisible();
  expect(await ghosts()).toBe(0);
});

test('a keepsake count rolls up when a note is added, and not on load', async ({
  page,
  supabase,
}) => {
  const memorial = memorialRow({ slug: SLUG, full_name: 'Rosa Martínez', died_date: '2024-07-19' });
  supabase.memorials.push(memorial);
  supabase.notes.push(noteRow({ memorial_id: memorial.id, author_id: OTHER, body: 'Miss you.' }));
  await supabase.signIn();
  await page.goto(`/m/${SLUG}`);
  const count = page
    .locator('[data-object="notes"], [data-toolbar="notes"]')
    .filter({ visible: true })
    .locator('[data-pop]');
  await expect(
    page.getByRole('button', { name: 'Notes (1)', exact: true }).filter({ visible: true }),
  ).toBeVisible();
  await expect(count).toHaveCount(0);
  const string = await openString(page, 'Notes');
  await string.getByRole('button', { name: 'Write a note' }).click();
  const composer = page.getByRole('dialog', { name: 'Write a note' });
  await composer.getByLabel('Your note').fill('Every Sunday.');
  await composer.getByRole('button', { name: 'Post note' }).click();
  await expect(count).toHaveAttribute('data-pop', 'up');
  await expect(count).toHaveText('2');
});
