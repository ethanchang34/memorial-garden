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
    const box = page.getByRole('combobox', { name: 'Search for a garden by name' });
    await expect(box).toBeFocused();
    await box.fill('martinez');
    await expect(page.getByRole('option')).toHaveCount(1);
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

  test('the home page suggests gardens under the box while you type', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Find someone' }).click();
    const box = page.getByRole('combobox', { name: 'Search for a garden by name' });
    await expect(box).toHaveAttribute('aria-expanded', 'false');
    await box.pressSequentially('ro', { delay: 40 });
    const list = page.getByRole('listbox', { name: 'Matching gardens' });
    await expect(list.getByRole('option')).toHaveCount(1);
    await expect(list.getByRole('option')).toContainText('Rosa Martínez');
    await expect(box).toHaveAttribute('aria-expanded', 'true');
    await expect(page).toHaveURL('/');
    await expect(box).toBeFocused();

    await box.press('ArrowDown');
    await expect(list.getByRole('option').first()).toHaveAttribute('aria-selected', 'true');
    await box.press('Escape');
    await expect(list).toBeHidden();
    await box.press('ArrowDown');
    await expect(list).toBeVisible();
    await box.press('Enter');
    await expect(page).toHaveURL(/\/m\/rosa-martinez-2024$/);
    await expect(page.getByRole('heading', { name: 'Rosa Martínez', level: 1 })).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL('/');
    await page.getByRole('button', { name: 'Find someone' }).click();
    const again = page.getByRole('combobox', { name: 'Search for a garden by name' });
    await again.fill('ro');
    await page.getByRole('option', { name: /Rosa Martínez/ }).click();
    await expect(page).toHaveURL(/\/m\/rosa-martinez-2024$/);
  });

  test('the home page shows at most five suggestions', async ({ page, supabase }) => {
    for (let index = 0; index < 7; index += 1)
      supabase.memorials.push(
        memorialRow({ slug: `rosa-${index}`, full_name: `Rosa ${index}`, died_date: '2020-01-01' }),
      );
    await page.goto('/');
    await page.getByRole('button', { name: 'Find someone' }).click();
    await page.getByRole('combobox', { name: 'Search for a garden by name' }).fill('rosa');
    await expect(page.getByRole('option')).toHaveCount(5);
  });

  test('results show as you type, without pressing Search', async ({ page, supabase }) => {
    await page.goto('/browse');
    const box = page.getByRole('searchbox', { name: 'Search for a garden by name' });
    await expect(box).toBeFocused();
    await box.pressSequentially('ro', { delay: 40 });
    await expect(page).toHaveURL(/\/browse\?q=ro$/);
    await expect(box).toBeFocused();
    await expect(box).toHaveValue('ro');
    await expect(page.locator('[data-memorial-card]')).toHaveCount(1);

    await box.pressSequentially('sa m', { delay: 40 });
    await expect(page).toHaveURL(/\/browse\?q=rosa(\+|%20)m$/);
    await expect(page.getByRole('heading', { name: 'Gardens matching “rosa m”' })).toBeVisible();
    await expect(box).toBeFocused();
    await expect(box).toHaveValue('rosa m');

    const before = supabase.calls.filter((c) => c.path === '/rest/v1/rpc/search_memorials').length;
    await box.fill('joe');
    await expect(page.locator('[data-memorial-card]')).toContainText('Joe Grey');
    const searches = supabase.calls.filter((c) => c.path === '/rest/v1/rpc/search_memorials');
    expect(searches.length - before).toBe(1);

    await box.fill('');
    await expect(page).toHaveURL(/\/browse$/);
    await expect(page.locator('[data-memorial-card]')).toHaveCount(0);
  });

  test('search results show a small drawing of each garden\u2019s stone', async ({
    page,
    supabase,
  }) => {
    supabase.memorials[1]!.stone_shape = 'stele';
    supabase.memorials[1]!.stone_carving = 'lotus';
    await page.goto('/browse?q=joe');
    const card = page.locator('[data-memorial-card]');
    await expect(card).toContainText('Joe Grey');
    await expect(card.locator('[data-stone-thumb="stele"]')).toHaveCount(1);
    await expect(card.locator('[data-stone-thumb-carving="lotus"]')).toHaveCount(1);
  });

  test('search results show the garden\u2019s photo, or its stone when there is none', async ({
    page,
    supabase,
  }) => {
    const photoId = '00000000-0000-4000-8000-0000000000f1';
    supabase.photos.push({
      id: photoId,
      memorial_id: supabase.memorials[0]!.id,
      caption: null,
      width: 4,
      height: 3,
      status: 'visible',
      created_at: '2026-11-01T12:00:00Z',
    });
    supabase.memorials[0]!.stone_photo_id = photoId;
    supabase.memorials.push(
      memorialRow({
        slug: 'rosa-grey-2010',
        full_name: 'Rosa Grey',
        died_date: '2010-01-01',
        stone_photo_id: '00000000-0000-4000-8000-0000000000f2',
      }),
    );
    await page.goto('/browse?q=rosa');
    const withPhoto = page.locator('[data-memorial-card]').filter({ hasText: 'Rosa Martínez' });
    const photo = withPhoto.locator(`[data-card-photo="${photoId}"]`);
    await expect(photo).toBeVisible();
    await expect(photo).toHaveAttribute('src', `/api/photos/${photoId}?size=thumb`);
    await expect(photo).toHaveJSProperty('complete', true);
    await expect(withPhoto.locator('[data-stone-thumb]')).toHaveCount(0);

    const hidden = page.locator('[data-memorial-card]').filter({ hasText: 'Rosa Grey' });
    await expect(hidden.locator('[data-stone-thumb="arch"]')).toBeVisible();
    await expect(hidden.locator('[data-card-photo]')).toHaveCount(0);
  });

  test('explains short searches and empty results, and never shows drafts', async ({ page }) => {
    await page.goto('/browse?q=r');
    await expect(page.getByText('Type at least 2 letters of their name.')).toBeVisible();
    await page.goto('/browse?q=draft');
    await expect(page.getByText('No shared gardens match “draft”.')).toBeVisible();
  });

  test('the home page no longer lists the newest gardens', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('region', { name: 'How it works' })).toContainText(
      'Visit and write',
    );
    await expect(page.locator('[data-memorial-card]')).toHaveCount(0);
  });

  test('the home page has no Recently tended row', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('region', { name: 'How it works' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Recently tended' })).toHaveCount(0);
  });

  test('home section headings are larger than body text', async ({ page }) => {
    await page.goto('/');
    const size = await page
      .getByRole('heading', { name: 'How it works' })
      .evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
    expect(size).toBeGreaterThanOrEqual(30);
  });

  test('quiet gardens show in a side-scrolling row, and the row hides when there are none', async ({
    page,
    supabase,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('region', { name: 'How it works' })).toBeVisible();
    await expect(
      page.getByRole('region', { name: 'These gardens would love a visit' }),
    ).toHaveCount(0);

    const extra = Array.from({ length: 8 }, (_, index) =>
      memorialRow({
        slug: `quiet-${index}-2010`,
        full_name: `Quiet Person ${index}`,
        died_date: '2010-01-01',
      }),
    );
    supabase.memorials.push(...extra);
    supabase.needingLove = [supabase.memorials[1]!.id, ...extra.map((row) => row.id)];
    await page.goto('/');
    const love = page.getByRole('region', { name: 'These gardens would love a visit' });
    await expect(love.locator('[data-memorial-card]')).toHaveCount(9);
    await expect(love.locator('[data-memorial-card]').first()).toContainText('Joe Grey');
    const row = love.locator('[data-scroll-row]');
    const scrolls = await row.evaluate((element) => element.scrollWidth > element.clientWidth);
    expect(scrolls).toBe(true);
    const order = await page.locator('main h2').allTextContents();
    expect(order.indexOf('These gardens would love a visit')).toBeLessThan(
      order.indexOf('How it works'),
    );
  });

  test('favorite a garden and it shows on the home page', async ({ page, supabase }) => {
    await supabase.signIn();
    await page.goto('/m/joe-grey-2019');
    const heart = page.getByRole('button', { name: 'Favorite' });
    await expect(heart).toHaveAttribute('aria-pressed', 'false');
    await heart.click();
    await expect(heart).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Added to your favorites.', { exact: false })).toBeVisible();

    await page.goto('/');
    const favorites = page.getByRole('region', { name: 'Your favorites' });
    await expect(favorites.locator('[data-memorial-card]')).toHaveText([/Joe Grey/]);
    const order = await page.locator('main h2').allTextContents();
    expect(order[0]).toBe('Your favorites');

    await page.goto('/m/joe-grey-2019');
    await page.getByRole('button', { name: 'Favorite' }).click();
    await expect(page.getByRole('button', { name: 'Favorite' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await page.goto('/');
    await expect(page.getByRole('region', { name: 'How it works' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Your favorites' })).toHaveCount(0);
  });

  test('signed out, Favorite asks you to sign in', async ({ page, supabase }) => {
    await page.goto('/m/joe-grey-2019');
    await page.getByRole('button', { name: 'Favorite' }).click();
    await expect(
      page.getByText('Sign in to keep your favorite gardens on the home page.'),
    ).toBeVisible();
    expect(supabase.favorites).toEqual([]);
  });

  test('home and search fit on every screen', async ({ page, supabase }) => {
    test.slow();
    for (const viewport of TEST_VIEWPORTS) {
      await page.setViewportSize(viewport);
      await page.goto('/browse?q=rosa');
      await expect(page.locator('[data-memorial-card]')).toHaveCount(1);
      await expectResponsiveLayout(page);
      supabase.needingLove = [supabase.memorials[0]!.id, supabase.memorials[1]!.id];
      await page.goto('/');
      await expect(
        page.getByRole('region', { name: 'These gardens would love a visit' }),
      ).toBeVisible();
      await page.getByRole('button', { name: 'Find someone' }).click();
      await expect
        .poll(() =>
          page
            .locator('.hero-actions')
            .evaluate(
              (el) =>
                el.getAnimations().filter((animation) => animation.playState === 'running').length,
            ),
        )
        .toBe(0);
      const boxes = await page.evaluate(() =>
        [
          document.querySelector('.hero-actions a[href="/memorials/new"]')!,
          document.querySelector('.hero-actions [role="search"]')!,
        ].map((element) => {
          const box = element.getBoundingClientRect();
          return { x: box.x, y: box.y, width: box.width, height: box.height };
        }),
      );
      const create = boxes[0]!;
      const search = boxes[1]!;
      const apart =
        search.y >= create.y + create.height ||
        search.x >= create.x + create.width ||
        search.x + search.width <= create.x;
      expect(apart, `${viewport.name}: search overlaps Create a memorial`).toBe(true);
      await expectResponsiveLayout(page);
    }
  });
});
