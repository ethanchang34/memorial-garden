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

  test('the skip link shows above the header when focused', async ({ page }) => {
    await page.goto(`/m/${SLUG}`);
    await expect(page.locator('[data-garden]')).toBeVisible();
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    const box = (await skip.boundingBox())!;
    const onTop = await page.evaluate(
      ([x, y]) => document.elementFromPoint(x!, y!)?.closest('.skip-link') !== null,
      [box.x + box.width / 2, box.y + box.height / 2],
    );
    expect(onTop).toBe(true);
  });

  test('on wide screens the bar reaches the same edges as the keepsakes', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto(`/m/${SLUG}`);
    await expect(page.locator('[data-garden]')).toBeVisible();
    const brand = (await page
      .getByRole('banner')
      .getByRole('link', { name: 'Memorial Garden' })
      .boundingBox())!;
    const signIn = (await page
      .getByRole('banner')
      .getByRole('button', { name: 'Sign in' })
      .boundingBox())!;
    const photos = (await page.locator('[data-object="photos"]').boundingBox())!;
    const notes = (await page.locator('[data-object="notes"]').boundingBox())!;
    expect(Math.abs(brand.x - photos.x)).toBeLessThan(32);
    expect(Math.abs(signIn.x + signIn.width - (notes.x + notes.width))).toBeLessThan(32);
    await page.goto('/');
    const homeBrand = (await page
      .getByRole('banner')
      .getByRole('link', { name: 'Memorial Garden' })
      .boundingBox())!;
    expect(homeBrand.x).toBeGreaterThan(300);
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
