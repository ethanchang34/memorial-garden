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
  await dialog.getByRole('button', { name: 'Copy link' }).click();
  const button = dialog.getByRole('button', { name: 'Copied' });
  await expect(button.locator('.ui-swap-out')).toHaveText('Copy link');
  await expect(button.locator('.ui-swap-in')).toHaveText('Copied');
  await expect(button.locator('.ui-swap-out')).toHaveCount(0);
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
  await expect(string.locator('li[data-landing]')).toHaveCount(0, { timeout: 4000 });
});

test('saving your name shows a check on the button for a moment', async ({ page, supabase }) => {
  await supabase.signIn();
  await page.goto('/settings/profile');
  await page.getByLabel('Display name').fill('Rosa M.');
  await page.getByRole('button', { name: 'Save' }).click();
  const button = page.locator('button[data-save]');
  await expect(button).toContainText('Saved');
  await expect(button.locator('svg.ui-tick')).toBeVisible();
  await expect(button).toHaveText('Save', { timeout: 4000 });
});
