import { expect, memorialRow, TEST_USER_ID, test } from './fixtures';
import { expectResponsiveLayout } from './responsive';
import { TEST_VIEWPORTS } from './viewports';

const SLUG = 'rosa-martinez-2024';

test.describe('garden page header', () => {
  test.beforeEach(({ supabase }) => {
    supabase.memorials.push(
      memorialRow({ slug: SLUG, full_name: 'Rosa Martínez', died_date: '2024-07-19' }),
    );
  });

  test('floats clear over the garden and turns solid after scrolling', async ({ page }) => {
    await page.goto(`/m/${SLUG}`);
    const header = page.getByRole('banner');
    await expect(page.locator('[data-garden]')).toBeVisible();
    await expect(header).toHaveCSS('position', 'fixed');
    await expect(header).toHaveAttribute('data-over-garden', '');
    expect(
      await page.locator('[data-garden]').evaluate((el) => el.getBoundingClientRect().top),
    ).toBe(0);

    await page.mouse.wheel(0, 300);
    await expect(header).not.toHaveAttribute('data-over-garden');
    await page.mouse.wheel(0, -4000);
    await expect(header).toHaveAttribute('data-over-garden', '');
  });

  test('stays solid above the draft notice so Share is reachable', async ({ page, supabase }) => {
    supabase.memorials.push(
      memorialRow({
        slug: 'rosa-draft',
        owner_id: TEST_USER_ID,
        status: 'draft',
        full_name: 'Rosa',
        died_date: '2024-01-01',
      }),
    );
    await supabase.signIn();
    await page.goto('/m/rosa-draft');
    const header = page.getByRole('banner');
    const notice = page.getByRole('status').filter({ hasText: 'This is a draft' });
    await expect(notice).toBeVisible();
    await expect(header).not.toHaveAttribute('data-over-garden');
    const bar = (await header.boundingBox())!;
    expect((await notice.boundingBox())!.y).toBeGreaterThanOrEqual(bar.y + bar.height);
  });

  test('stays a normal bar on pages without a garden', async ({ page }) => {
    await page.goto('/');
    const header = page.getByRole('banner');
    await expect(header).toHaveCSS('position', 'static');
    await expect(header).not.toHaveAttribute('data-over-garden');
  });

  test('the name card never covers the phone toolbar', async ({ page }) => {
    test.slow();
    for (const viewport of TEST_VIEWPORTS) {
      await page.setViewportSize(viewport);
      await page.goto(`/m/${SLUG}`);
      const card = page.locator('[data-memorial-heading]');
      await expect(card).toBeVisible();
      const toolbar = page.getByRole('navigation', { name: 'Memories' });
      if (await toolbar.isVisible()) {
        const bar = (await toolbar.boundingBox())!;
        const box = (await card.boundingBox())!;
        expect(box.y).toBeGreaterThanOrEqual(bar.y + bar.height);
      }
      await expectResponsiveLayout(page);
    }
  });
});
