import type { Page } from '@playwright/test';
import { expect, memorialRow, test } from './fixtures';
import { expectResponsiveLayout } from './responsive';

const SLUG = 'rosa-martinez-2024';

test.use({ reducedMotion: 'reduce' });

async function openComposer(page: Page) {
  await page
    .getByRole('button', { name: /^Notes( \(\d+\))?$/ })
    .filter({ visible: true })
    .click();
  await page
    .getByRole('dialog', { name: 'Notes' })
    .getByRole('button', { name: 'Write a note' })
    .click();
  const composer = page.getByRole('dialog', { name: 'Write a note' });
  await expect(composer).toBeVisible();
  return composer;
}

test.describe('memory prompts', () => {
  test.beforeEach(async ({ page, supabase }) => {
    supabase.memorials.push(
      memorialRow({ slug: SLUG, full_name: 'Rosa Martínez', died_date: '2024-07-19' }),
    );
    await page.addInitScript(() => {
      Math.random = () => 0;
    });
    await supabase.signIn();
  });

  test('a gentle idea helps start a note, using their first name', async ({ page }) => {
    await page.goto(`/m/${SLUG}`);
    const composer = await openComposer(page);
    const prompt = composer.locator('[data-memory-prompt]');
    await expect(prompt).toContainText('Need a place to start?');
    await expect(prompt).toContainText('What would you tell Rosa today?');

    await prompt.getByRole('button', { name: 'Another idea' }).click();
    await expect(prompt).toContainText('Share a favorite meal you had together.');
    await expect(prompt).toHaveAttribute('data-memory-prompt', 'p02');

    await prompt.getByRole('button', { name: 'Use this' }).click();
    const field = composer.getByLabel('Your note');
    await expect(field).toHaveValue('I still think about the time we ate ');
    await expect(field).toBeFocused();
    await expect(prompt).toHaveCount(0);
    await expectResponsiveLayout(page);
  });

  test('the idea goes away once you type, and comes back if you clear it', async ({ page }) => {
    await page.goto(`/m/${SLUG}`);
    const composer = await openComposer(page);
    const field = composer.getByLabel('Your note');
    await field.fill('Hello');
    await expect(composer.locator('[data-memory-prompt]')).toHaveCount(0);
    await field.fill('');
    await expect(composer.locator('[data-memory-prompt]')).toBeVisible();
  });

  test('hiding the ideas is remembered, and they can be turned back on', async ({ page }) => {
    await page.goto(`/m/${SLUG}`);
    let composer = await openComposer(page);
    await composer.getByRole('button', { name: 'Hide writing ideas' }).click();
    await expect(composer.locator('[data-memory-prompt]')).toHaveCount(0);
    await expect(composer.getByLabel('Your note')).toBeFocused();

    await page.reload();
    composer = await openComposer(page);
    await expect(composer.locator('[data-memory-prompt]')).toHaveCount(0);
    await composer.getByRole('button', { name: 'Writing ideas' }).click();
    await expect(composer.locator('[data-memory-prompt]')).toBeVisible();
  });

  test('the voice memo recorder shows the same ideas, without filling anything in', async ({
    page,
  }) => {
    await page.goto(`/m/${SLUG}`);
    await page
      .getByRole('button', { name: /^Voice memos( \(\d+\))?$/ })
      .filter({ visible: true })
      .click();
    await page
      .getByRole('dialog', { name: 'Voice memos' })
      .getByRole('button', { name: 'Record a memo' })
      .click();
    const recorder = page.getByRole('dialog', { name: 'Record a memo' });
    const prompt = recorder.locator('[data-memory-prompt]');
    await expect(prompt).toContainText('What would you tell Rosa today?');
    await expect(prompt.getByRole('button', { name: 'Use this' })).toHaveCount(0);
    await prompt.getByRole('button', { name: 'Hide writing ideas' }).click();
    await expect(prompt).toHaveCount(0);
    await expect(recorder.getByRole('button', { name: 'Writing ideas' })).toBeVisible();
    await expectResponsiveLayout(page);
  });
});
