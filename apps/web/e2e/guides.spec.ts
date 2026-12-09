import { expect, test } from './fixtures';
import { expectResponsiveLayout } from './responsive';
import { TEST_VIEWPORTS } from './viewports';

test.describe('guides', () => {
  test('the footer leads to the guides, and each guide ends with a soft invitation', async ({
    page,
  }) => {
    await page.goto('/');
    await page
      .getByRole('navigation', { name: 'Site' })
      .getByRole('link', { name: 'Guides' })
      .click();
    await expect(page).toHaveURL(/\/guides$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Guides' })).toBeVisible();
    await expect(page.locator('[data-guide]')).toHaveCount(6);

    await page.getByRole('link', { name: /How to write a eulogy/ }).click();
    await expect(page).toHaveURL(/\/guides\/how-to-write-a-eulogy$/);
    await expect(page).toHaveTitle('How to write a eulogy · Memorial Garden');
    await expect(
      page.getByRole('heading', { level: 2, name: 'Keep it short and spoken' }),
    ).toBeVisible();
    await expect(page.getByRole('link', { name: 'Create a memorial' }).last()).toHaveAttribute(
      'href',
      '/memorials/new',
    );
    await page.getByRole('link', { name: 'All guides' }).click();
    await expect(page).toHaveURL(/\/guides$/);
  });

  test('an unknown guide shows the not-found page', async ({ page }) => {
    await page.goto('/guides/not-a-guide');
    await expect(page.getByRole('heading', { name: 'This path leads nowhere' })).toBeVisible();
  });

  test('the help page links to the guides', async ({ page }) => {
    await page.goto('/help');
    await page.getByRole('link', { name: 'Read the guides' }).click();
    await expect(page).toHaveURL(/\/guides$/);
  });

  test('guides fit every screen', async ({ page }) => {
    test.slow();
    for (const viewport of TEST_VIEWPORTS) {
      await page.setViewportSize(viewport);
      await page.goto('/guides');
      await expect(page.locator('[data-guide]')).toHaveCount(6);
      await expectResponsiveLayout(page);
      await page.goto('/guides/talking-to-children-about-loss');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectResponsiveLayout(page);
    }
  });
});
