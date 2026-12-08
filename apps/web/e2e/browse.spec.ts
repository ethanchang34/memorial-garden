import { expect, memorialRow, test } from './fixtures';
import { expectResponsiveLayout } from './responsive';
import { TEST_VIEWPORTS } from './viewports';

test.describe('finding a garden', () => {
  test.beforeEach(({ supabase }) => {
    supabase.memorials.push(
      memorialRow({
        slug: 'rosa-martinez-2024',
        full_name: 'Rosa Martínez',
        died_date: '2024-07-19',
        epitaph: 'She made every garden feel like home.',
      }),
      memorialRow({ slug: 'joe-grey-2019', full_name: 'Joe Grey', died_date: '2019-01-01' }),
      memorialRow({
        slug: 'draft-rosa-2020',
        full_name: 'Rosa Draft',
        died_date: '2020-01-01',
        status: 'draft',
      }),
    );
  });

  test('Find someone on the home page searches by name, ignoring accents', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Find someone' }).click();
    const box = page.getByRole('searchbox', { name: 'Search for a garden by name' });
    await expect(box).toBeFocused();
    await box.fill('martinez');
    await box.press('Enter');

    await expect(page).toHaveURL(/\/browse\?q=martinez$/);
    await expect(page.getByRole('heading', { name: 'Gardens matching “martinez”' })).toBeVisible();
    const cards = page.locator('[data-memorial-card]');
    await expect(cards).toHaveCount(1);
    await expect(cards).toContainText('Rosa Martínez');
    await expect(cards).toContainText('2024');
    await cards.click();
    await expect(page).toHaveURL(/\/m\/rosa-martinez-2024$/);
  });

  test('explains short searches and empty results, and never shows drafts', async ({ page }) => {
    await page.goto('/browse?q=r');
    await expect(page.getByText('Type at least 2 letters of their name.')).toBeVisible();
    await page.goto('/browse?q=draft');
    await expect(page.getByText('No shared gardens match “draft”.')).toBeVisible();
  });

  test('the home page shows the newest shared gardens', async ({ page }) => {
    await page.goto('/');
    const section = page.getByRole('region', { name: 'New gardens' });
    await expect(section.locator('[data-memorial-card]')).toHaveText([/Joe Grey/, /Rosa Martínez/]);
    await expect(page.getByRole('region', { name: 'How it works' })).toContainText(
      'Visit and write',
    );
  });

  test('the home page shows gardens tended this week, first', async ({ page, supabase }) => {
    supabase.tended = [supabase.memorials[1]!.id];
    await page.goto('/');
    const tended = page.getByRole('region', { name: 'Recently tended' });
    await expect(tended.locator('[data-memorial-card]')).toHaveText([/Joe Grey/]);
    const order = await page.locator('main h2').allTextContents();
    expect(order.indexOf('Recently tended')).toBeLessThan(order.indexOf('New gardens'));
  });

  test('with nothing tended this week the row stays hidden', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('region', { name: 'New gardens' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Recently tended' })).toHaveCount(0);
  });

  test('home and search fit on every screen', async ({ page }) => {
    test.slow();
    for (const viewport of TEST_VIEWPORTS) {
      await page.setViewportSize(viewport);
      await page.goto('/browse?q=rosa');
      await expect(page.locator('[data-memorial-card]')).toHaveCount(1);
      await expectResponsiveLayout(page);
      await page.goto('/');
      await page.getByRole('button', { name: 'Find someone' }).click();
      const create = (await page.getByRole('link', { name: 'Create a memorial' }).boundingBox())!;
      const search = (await page.getByRole('search').boundingBox())!;
      const apart =
        search.y >= create.y + create.height ||
        search.x >= create.x + create.width ||
        search.x + search.width <= create.x;
      expect(apart, `${viewport.name}: search overlaps Create a memorial`).toBe(true);
      await expectResponsiveLayout(page);
    }
  });
});
