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

  test('ideas stay hidden until asked for, then start the note', async ({ page }) => {
    await page.goto(`/m/${SLUG}`);
    const composer = await openComposer(page);
    const field = composer.getByLabel('Your note');
    await expect(field).toBeFocused();
    await expect(composer.locator('[data-memory-prompt]')).toHaveCount(0);

    await composer.getByRole('button', { name: 'Give me an idea' }).click();
    const prompt = composer.locator('[data-memory-prompt]');
    await expect(prompt).toContainText('What would you tell Rosa today?');
    await expect(field).toHaveValue('Rosa, today I wanted to tell you ');
    await expect(field).toBeFocused();
    await expect(composer.getByRole('button', { name: 'Give me an idea' })).toHaveCount(0);

    await prompt.getByRole('button', { name: 'Another idea' }).click();
    await expect(prompt).toContainText('Share a favorite meal you had together.');
    await expect(field).toHaveValue('I still think about the time we ate ');
    await expectResponsiveLayout(page);
  });

  test('after you write your own words, Another idea changes only the question', async ({
    page,
  }) => {
    await page.goto(`/m/${SLUG}`);
    const composer = await openComposer(page);
    await composer.getByRole('button', { name: 'Give me an idea' }).click();
    const field = composer.getByLabel('Your note');
    await field.pressSequentially('nothing but kindness.');
    const prompt = composer.locator('[data-memory-prompt]');
    await expect(prompt).toContainText('What would you tell Rosa today?');
    await prompt.getByRole('button', { name: 'Another idea' }).click();
    await expect(prompt).toContainText('Share a favorite meal you had together.');
    await expect(field).toHaveValue('Rosa, today I wanted to tell you nothing but kindness.');

    await prompt.getByRole('button', { name: 'Close the idea' }).click();
    await expect(prompt).toHaveCount(0);
    await expect(field).toHaveValue('Rosa, today I wanted to tell you nothing but kindness.');
    await expect(composer.getByRole('button', { name: 'Give me an idea' })).toBeVisible();
  });

  test('the note is posted without the question, and voice memos have no ideas', async ({
    page,
    supabase,
  }) => {
    await page.goto(`/m/${SLUG}`);
    const composer = await openComposer(page);
    await composer.getByRole('button', { name: 'Give me an idea' }).click();
    await composer.getByLabel('Your note').pressSequentially('how much I miss you.');
    await composer.getByRole('button', { name: 'Post note' }).click();
    await expect(page.getByText('Your note is in the garden.')).toBeVisible();
    const insert = supabase.calls.find(
      (call) => call.method === 'POST' && call.path === '/rest/v1/notes',
    );
    expect(insert?.body).toMatchObject({
      body: 'Rosa, today I wanted to tell you how much I miss you.',
    });
    await page.keyboard.press('Escape');

    await page
      .getByRole('button', { name: /^Voice memos( \(\d+\))?$/ })
      .filter({ visible: true })
      .click();
    await page
      .getByRole('dialog', { name: 'Voice memos' })
      .getByRole('button', { name: 'Record a memo' })
      .click();
    const recorder = page.getByRole('dialog', { name: 'Record a memo' });
    await expect(recorder.getByRole('button', { name: 'Start recording' })).toBeVisible();
    await expect(recorder.locator('[data-memory-prompt], [data-give-idea]')).toHaveCount(0);
  });
});
