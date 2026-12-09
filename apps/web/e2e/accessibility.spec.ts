import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, memorialRow, noteRow, test } from './fixtures';

const OTHER = '00000000-0000-0000-0000-0000000000b2';

test.use({ reducedMotion: 'reduce' });

async function violations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return results.violations.map((violation) => ({
    id: violation.id,
    help: violation.help,
    nodes: violation.nodes.map((node) => node.target.join(' ')).slice(0, 5),
  }));
}

test.describe('accessibility', () => {
  test.beforeEach(({ supabase }) => {
    const memorial = memorialRow({
      slug: 'rosa-martinez-2024',
      full_name: 'Rosa Martínez',
      died_date: '2024-07-19',
      epitaph: 'She made every garden feel like home.',
    });
    supabase.memorials.push(memorial);
    supabase.notes.push(noteRow({ memorial_id: memorial.id, author_id: OTHER, body: 'Hello.' }));
  });

  for (const [name, path] of [
    ['home', '/'],
    ['search', '/browse?q=rosa'],
    ['help', '/help'],
    ['contact', '/contact'],
    ['guides', '/guides'],
    ['guide', '/guides/how-to-write-a-eulogy'],
    ['a memorial', '/m/rosa-martinez-2024'],
    ['not found', '/nowhere'],
  ] as const) {
    test(`${name} has no WCAG A/AA problems`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
      expect(await violations(page)).toEqual([]);
    });
  }

  test('signed-in pages have no WCAG A/AA problems', async ({ page, supabase }) => {
    await supabase.signIn();
    for (const path of ['/settings/profile', '/memorials', '/memorials/new']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(await violations(page), path).toEqual([]);
    }
  });

  test('open keepsakes and dialogs have no WCAG A/AA problems', async ({ page }) => {
    await page.goto('/m/rosa-martinez-2024');
    await page
      .getByRole('button', { name: /^Notes( \(\d+\))?$/ })
      .filter({ visible: true })
      .click();
    await expect(page.getByRole('dialog', { name: 'Notes' })).toBeVisible();
    expect(await violations(page)).toEqual([]);
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Place a flower' }).click();
    await expect(page.getByRole('dialog', { name: 'Place a flower' })).toBeVisible();
    expect(await violations(page)).toEqual([]);
  });
});
