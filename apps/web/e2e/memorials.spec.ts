import { expect, memorialRow, TEST_USER_ID, test } from './fixtures';
import { expectResponsiveLayout } from './responsive';
import { TEST_VIEWPORTS } from './viewports';

test.describe('signed out', () => {
  test('home links to creating a memorial, which states the price and asks to sign in', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Create a memorial' }).click();
    await expect(page).toHaveURL('/memorials/new');
    await expect(
      page.getByText('Building a garden is free. Sharing it is a one-time $20'),
    ).toBeVisible();
    await expect(page.getByText('Sign in to start a garden')).toBeVisible();
  });

  test('visitors see a shared memorial without owner controls', async ({ page, supabase }) => {
    supabase.memorials.push(
      memorialRow({
        slug: 'rosa-martinez-2024',
        full_name: 'Rosa Martínez',
        died_date: '2024-07-19',
        epitaph: 'Always in our garden',
      }),
    );
    await page.goto('/m/rosa-martinez-2024');
    await expect(page.getByRole('heading', { level: 1, name: 'Rosa Martínez' })).toBeVisible();
    await expect(page.getByText('Always in our garden')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Share this garden' })).toHaveCount(0);
  });

  test('visitors see a resting garden as resting, not missing', async ({ page, supabase }) => {
    supabase.memorials.push(
      memorialRow({
        slug: 'rosa-2024',
        status: 'hidden',
        full_name: 'Rosa',
        died_date: '2024-01-01',
      }),
    );
    await page.goto('/m/rosa-2024');
    await expect(
      page.getByRole('heading', { level: 1, name: 'This garden is resting' }),
    ).toBeVisible();
    await expect(page.getByText('Rosa')).toHaveCount(0);
    await expectResponsiveLayout(page);
  });

  test('unknown memorials show the not-found page', async ({ page }) => {
    await page.goto('/m/nobody-1900');
    await expect(
      page.getByRole('heading', { level: 1, name: 'This path leads nowhere' }),
    ).toBeVisible();
  });
});

test.describe('signed in', () => {
  test.beforeEach(async ({ supabase }) => {
    await supabase.signIn();
  });

  test('creates a draft memorial and lands on its page', async ({ page, supabase }, testInfo) => {
    await page.goto('/memorials/new');
    await page.getByLabel('Their full name').fill('  Rosa   Martínez ');

    const born = page.getByRole('group', { name: 'Born' });
    await born.getByText('Year', { exact: true }).click();
    await born.getByRole('spinbutton').fill('1932');

    const died = page.getByRole('group', { name: 'Passed away' });
    await died.locator('input[type="date"]').fill('2024-07-19');
    await page.getByLabel('A short epitaph (optional)').fill('Always in our garden');
    await page.screenshot({ path: testInfo.outputPath('create-form.png'), fullPage: true });
    await page.getByRole('button', { name: 'Save draft' }).click();

    await expect(page).toHaveURL('/m/rosa-martinez-2024');
    await expect(page.getByText('Draft saved')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: 'Rosa Martínez' })).toBeVisible();
    await expect(
      page.getByRole('banner').or(page.locator('main header')).getByText('1932 – 2024'),
    ).toBeVisible();
    await expect(page.getByText('This is a draft. Only you can see it.')).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath('memorial-page.png'), fullPage: true });

    const insert = supabase.calls.find(
      (call) => call.method === 'POST' && call.path === '/rest/v1/memorials',
    );
    expect(insert?.body).toEqual({
      owner_id: TEST_USER_ID,
      full_name: 'Rosa Martínez',
      born_date: '1932-01-01',
      born_precision: 'year',
      died_date: '2024-07-19',
      died_precision: 'day',
      epitaph: 'Always in our garden',
    });
  });

  test('explains what is missing', async ({ page, supabase }) => {
    await page.goto('/memorials/new');
    await page.getByRole('button', { name: 'Save draft' }).click();
    await expect(page.getByText('Enter a complete date.')).toBeVisible();

    await page
      .getByRole('group', { name: 'Passed away' })
      .locator('input[type="date"]')
      .fill('2024-07-19');
    await page.getByRole('button', { name: 'Save draft' }).click();
    await expect(page.getByText('Enter their name.')).toBeVisible();
    await expect(page.getByLabel('Their full name')).toHaveAttribute('aria-invalid', 'true');
    expect(
      supabase.calls.some((call) => call.method === 'POST' && call.path === '/rest/v1/memorials'),
    ).toBe(false);
  });

  test('stops at two drafts', async ({ page, supabase }) => {
    supabase.memorials.push(
      memorialRow({
        owner_id: TEST_USER_ID,
        status: 'draft',
        full_name: 'One',
        died_date: '2020-01-01',
      }),
      memorialRow({
        owner_id: TEST_USER_ID,
        status: 'draft',
        full_name: 'Two',
        died_date: '2021-01-01',
      }),
    );
    await page.goto('/memorials/new');
    await page.getByLabel('Their full name').fill('Three');
    await page
      .getByRole('group', { name: 'Passed away' })
      .locator('input[type="date"]')
      .fill('2022-05-05');
    await page.getByRole('button', { name: 'Save draft' }).click();
    await expect(page.getByText('You already have 2 drafts.')).toBeVisible();
    await expect(page).toHaveURL('/memorials/new');
  });

  test('sharing waits for checkout, except for the admin test group', async ({
    page,
    supabase,
  }) => {
    supabase.memorials.push(
      memorialRow({
        slug: 'rosa-2024',
        owner_id: TEST_USER_ID,
        status: 'draft',
        full_name: 'Rosa',
        died_date: '2024-01-01',
      }),
    );
    await page.goto('/m/rosa-2024');
    await page.getByRole('button', { name: 'Share this garden' }).click();
    await expect(page.getByText('Sharing opens soon. Your draft is saved.')).toBeVisible();

    supabase.isAdmin = true;
    await page.getByRole('button', { name: 'Share this garden' }).click();
    const shared = page.getByRole('dialog', { name: 'Your garden is shared' });
    await expect(shared).toBeVisible();
    await expect(shared.getByLabel('Link to this garden')).toHaveValue(/\/m\/rosa-2024$/);
    await page.keyboard.press('Escape');
    await expect(page.getByText('This is a draft. Only you can see it.')).toHaveCount(0);
  });

  test('sharing a draft goes to Stripe Checkout and opens the share window after paying', async ({
    page,
    supabase,
  }) => {
    const draft = memorialRow({
      slug: 'rosa-2024',
      owner_id: TEST_USER_ID,
      status: 'draft',
      full_name: 'Rosa',
      died_date: '2024-01-01',
    });
    supabase.memorials.push(draft);
    supabase.shareCheckout = { url: 'https://checkout.stripe.com/c/pay/cs_test_1' };
    await page.route('https://checkout.stripe.com/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<title>Pay</title><h1>Stripe</h1>' }),
    );
    await page.goto('/m/rosa-2024');
    await page.getByRole('button', { name: 'Share this garden' }).click();
    await expect(page).toHaveURL('https://checkout.stripe.com/c/pay/cs_test_1');
    expect(supabase.calls.find((call) => call.path === '/api/share/checkout')?.body).toEqual({
      memorialId: draft.id,
    });
    expect(supabase.calls.some((call) => call.path === '/rest/v1/rpc/publish_memorial')).toBe(
      false,
    );

    await page.goto('/m/rosa-2024?shared=paid');
    await expect(page.getByText('Thank you. Sharing your garden…')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Share this garden' })).toHaveCount(0);
    draft.status = 'published';
    const shared = page.getByRole('dialog', { name: 'Your garden is shared' });
    await expect(shared).toBeVisible({ timeout: 10_000 });
    await expect(page).toHaveURL(/\/m\/rosa-2024$/);
  });

  test('coming back from checkout with the back button re-enables Share', async ({
    page,
    supabase,
  }) => {
    supabase.memorials.push(
      memorialRow({
        slug: 'rosa-2024',
        owner_id: TEST_USER_ID,
        status: 'draft',
        full_name: 'Rosa',
        died_date: '2024-01-01',
      }),
    );
    supabase.shareCheckout = { url: 'https://checkout.stripe.com/c/pay/cs_test_1' };
    await page.route('https://checkout.stripe.com/**', (route) => route.fulfill({ status: 204 }));
    await page.goto('/m/rosa-2024');
    const share = page.getByRole('button', { name: 'Share this garden' });
    await share.click();
    await expect(share).toBeDisabled();
    await page.evaluate(() =>
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })),
    );
    await expect(share).toBeEnabled();
  });

  test('a checkout link that is not Stripe is never followed', async ({ page, supabase }) => {
    supabase.memorials.push(
      memorialRow({
        slug: 'rosa-2024',
        owner_id: TEST_USER_ID,
        status: 'draft',
        full_name: 'Rosa',
        died_date: '2024-01-01',
      }),
    );
    supabase.shareCheckout = { url: 'https://example.com/pay' };
    await page.goto('/m/rosa-2024');
    await page.getByRole('button', { name: 'Share this garden' }).click();
    await expect(page.getByText('We couldn’t share the garden. Please try again.')).toBeVisible();
    await expect(page).toHaveURL(/\/m\/rosa-2024$/);
  });

  test('the owner unshares a garden and shares it again for free', async ({ page, supabase }) => {
    const garden = memorialRow({
      slug: 'rosa-2024',
      owner_id: TEST_USER_ID,
      status: 'published',
      full_name: 'Rosa',
      died_date: '2024-01-01',
    });
    supabase.memorials.push(garden);
    await page.goto('/m/rosa-2024/edit');
    await page.getByRole('button', { name: 'Unshare', exact: true }).click();
    const confirm = page.getByRole('dialog', { name: 'Unshare the garden for Rosa?' });
    await expect(confirm).toBeVisible();
    await confirm.getByRole('button', { name: 'Unshare', exact: true }).click();
    await expect(page.getByText('Your garden is resting.')).toBeVisible();
    expect(garden.status).toBe('hidden');
    await expect(page.getByRole('heading', { name: 'This garden is resting' })).toBeVisible();

    await page.goto('/m/rosa-2024');
    await expect(page.getByText('This garden is resting. Only you can see it.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Share', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Share again' }).click();
    await expect(page.getByText('Your garden is shared again.')).toBeVisible();
    expect(garden.status).toBe('published');
    expect(supabase.calls.some((call) => call.path === '/api/share/checkout')).toBe(false);
    await expect(page.getByText('This garden is resting. Only you can see it.')).toHaveCount(0);
  });

  test('the owner deletes a resting garden and can restore it for 30 days', async ({
    page,
    supabase,
  }) => {
    const garden = memorialRow({
      slug: 'rosa-2024',
      owner_id: TEST_USER_ID,
      status: 'hidden',
      full_name: 'Rosa Martínez',
      died_date: '2024-01-01',
    });
    supabase.memorials.push(garden);
    await page.goto('/m/rosa-2024/edit');
    await page.getByRole('button', { name: 'Delete garden' }).click();
    const confirm = page.getByRole('dialog', { name: 'Delete the garden for Rosa Martínez?' });
    const remove = confirm.getByRole('button', { name: 'Delete garden' });
    await expect(remove).toBeDisabled();
    await confirm.getByLabel('Type Rosa Martínez to confirm').fill('Rosa');
    await expect(remove).toBeDisabled();
    await confirm.getByLabel('Type Rosa Martínez to confirm').fill('Rosa Martínez');
    await remove.click();
    await expect(page).toHaveURL('/memorials');
    await expect(
      page.getByText('Garden deleted. You can restore it from Your gardens for 30 days.'),
    ).toBeVisible();
    expect(garden.status).toBe('deleted');

    const deleted = page.locator('[data-deleted-gardens]');
    await expect(deleted.getByRole('heading', { name: 'Recently deleted' })).toBeVisible();
    await expect(deleted.getByText('Rosa Martínez')).toBeVisible();
    await expect(deleted.getByText(/^Erased on /)).toBeVisible();
    await expect(page.getByText('You haven’t started a garden yet.')).toBeVisible();
    await expectResponsiveLayout(page);

    await deleted.getByRole('button', { name: 'Restore' }).click();
    await expect(
      page.getByText('Restored. The garden is resting; share it again when you’re ready.'),
    ).toBeVisible();
    expect(garden.status).toBe('hidden');
    await expect(page.locator('[data-deleted-gardens]')).toHaveCount(0);
    await expect(page.locator('[data-card-badge]')).toHaveText('Resting');
  });

  test('a deleted garden shows its erase date and a restore button to the owner', async ({
    page,
    supabase,
  }) => {
    const garden = memorialRow({
      slug: 'rosa-2024',
      owner_id: TEST_USER_ID,
      status: 'deleted',
      full_name: 'Rosa',
      died_date: '2024-01-01',
    });
    garden.deleted_at = new Date().toISOString();
    supabase.memorials.push(garden);
    await page.goto('/m/rosa-2024');
    await expect(page.getByText(/^This garden is deleted\. It will be erased on /)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Edit memorial' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Restore' }).click();
    await expect(page.getByText('This garden is resting. Only you can see it.')).toBeVisible();
  });

  test('your gardens marks a resting garden', async ({ page, supabase }) => {
    supabase.memorials.push(
      memorialRow({
        slug: 'rosa-2024',
        owner_id: TEST_USER_ID,
        status: 'hidden',
        full_name: 'Rosa',
        died_date: '2024-01-01',
      }),
    );
    await page.goto('/memorials');
    await expect(page.locator('[data-card-badge]')).toHaveText('Resting');
  });

  test('your gardens lists your memorials and is in the account menu', async ({
    page,
    supabase,
  }) => {
    supabase.memorials.push(
      memorialRow({
        slug: 'grandpa-joe-2019',
        owner_id: TEST_USER_ID,
        status: 'draft',
        full_name: 'Grandpa Joe',
        died_date: '2019-06-01',
        died_precision: 'month',
      }),
    );
    await page.goto('/');
    await page.getByRole('button', { name: 'Alex C.' }).click();
    await page.getByRole('menuitem', { name: 'Your gardens' }).click();
    await expect(page).toHaveURL('/memorials');
    await page.getByRole('link', { name: /Grandpa Joe/ }).click();
    await expect(page).toHaveURL('/m/grandpa-joe-2019');
  });
});

test.describe('memorial layouts', () => {
  test.skip(({ isMobile }) => isMobile, 'viewports are set explicitly, so run once');

  for (const viewport of TEST_VIEWPORTS) {
    test(`${viewport.name} ${viewport.width}x${viewport.height}`, async ({ page, supabase }) => {
      await supabase.signIn();
      supabase.memorials.push(
        memorialRow({
          slug: 'long-2024',
          owner_id: TEST_USER_ID,
          status: 'draft',
          full_name: 'Bartholomew Montgomery-Fitzwilliam the Third of Somewhere',
          died_date: '2024-01-01',
        }),
      );
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto('/memorials/new');
      await expect(page.getByLabel('Their full name')).toBeVisible();
      await expectResponsiveLayout(page);
      await page.goto('/m/long-2024');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectResponsiveLayout(page);
    });
  }
});

test.describe('garden scene', () => {
  test.beforeEach(({ supabase }) => {
    supabase.memorials.push(
      memorialRow({
        slug: 'rosa-martinez-2024',
        full_name: 'Rosa Martínez',
        born_date: '1932-01-01',
        born_precision: 'year',
        died_date: '2024-07-19',
      }),
    );
  });

  for (const [time, phase, fireflies] of [
    ['08:00', 'morning', [0, 0]],
    ['14:00', 'day', [0, 0]],
    ['18:30', 'golden', [0, 0]],
    ['21:00', 'evening', [5, 8]],
    ['02:00', 'night', [12, 16]],
  ] as const) {
    test(`follows the visitor's local time: ${phase}`, async ({ page }, testInfo) => {
      await page.clock.setFixedTime(new Date(`2026-11-10T${time}:00`));
      await page.goto('/m/rosa-martinez-2024');
      const scene = page.getByRole('img', { name: /The garden for Rosa Martínez/ });
      await expect(scene).toHaveAttribute('data-phase', phase);
      await expect(scene.getByText('Rosa Martínez')).toBeAttached();
      await expect(scene.getByText('1932 – 2024')).toBeAttached();
      const count = await page.locator('[data-garden] [data-firefly]').count();
      expect(count).toBeGreaterThanOrEqual(fireflies[0]);
      expect(count).toBeLessThanOrEqual(fireflies[1]);
      if (process.env['GARDEN_SHOTS']) {
        await page.screenshot({ path: testInfo.outputPath(`garden-${phase}.png`) });
      }
    });
  }

  test('fills the width and most of the screen height', async ({ page }) => {
    test.slow();
    await page.goto('/m/rosa-martinez-2024');
    await expect(page.getByRole('heading', { level: 1, name: 'Rosa Martínez' })).toBeVisible();
    for (const viewport of TEST_VIEWPORTS) {
      await page.setViewportSize(viewport);
      const box = await page.locator('[data-garden]').boundingBox();
      expect(box, viewport.name).not.toBeNull();
      expect(box!.x, viewport.name).toBe(0);
      expect(box!.width, viewport.name).toBe(viewport.width);
      expect(box!.height, viewport.name).toBeGreaterThanOrEqual(
        Math.max(288, viewport.height * 0.8) - 1,
      );
      await expectResponsiveLayout(page);
    }
  });

  test('fireflies hold still with a dim glow for reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.clock.setFixedTime(new Date('2026-11-10T02:00:00'));
    await page.goto('/m/rosa-martinez-2024');
    const firefly = page.locator('.garden-firefly').first();
    await expect(firefly).toBeAttached();
    expect(await firefly.evaluate((el) => el.getAnimations().length)).toBe(0);
    await expect(firefly).toHaveCSS('opacity', '0.45');
    await expect(page.locator('.garden-leaf-fall').first()).toHaveCSS('display', 'none');
  });

  test('a few leaves fall from the canopy', async ({ page }) => {
    await page.goto('/m/rosa-martinez-2024');
    const leaves = page.locator('[data-falling-leaf]');
    await expect(leaves.first()).toBeAttached();
    expect(await leaves.count()).toBeGreaterThanOrEqual(3);
    await expect
      .poll(() =>
        leaves
          .first()
          .evaluate(
            (el) =>
              el.getAnimations().filter((animation) => animation.playState === 'running').length,
          ),
      )
      .toBeGreaterThan(0);
  });
});

test.describe('memorial keepsakes', () => {
  test.beforeEach(({ supabase }) => {
    supabase.memorials.push(
      memorialRow({
        slug: 'rosa-martinez-2024',
        full_name: 'Rosa Martínez',
        died_date: '2024-07-19',
        epitaph: 'Always in our garden',
      }),
    );
  });

  test('photos, notes and memos pull out on a string; the life story opens a drawer', async ({
    page,
  }, testInfo) => {
    await page.goto('/m/rosa-martinez-2024');
    const desktop = testInfo.project.name === 'desktop';
    const scope = page.locator(desktop ? '[data-object]' : '[data-toolbar]');
    await expect(scope).toHaveCount(4);
    const hidden = page.locator(desktop ? '[data-toolbar]' : '[data-object]');
    await expect(hidden.first()).toBeHidden();

    for (const [name, empty] of [
      ['Photos', 'No photos yet.'],
      ['Notes', 'No notes yet.'],
      ['Voice memos', 'No voice memos yet.'],
    ] as const) {
      const trigger = page.getByRole('button', { name, exact: true });
      await trigger.click();
      const string = page.getByRole('dialog', { name });
      await expect(string).toBeVisible();
      await expect(string).toContainText(empty);
      await expect(string.locator('[data-string-track] li').first()).toBeInViewport();
      if (process.env['GARDEN_SHOTS'] && name === 'Photos') {
        await page.waitForTimeout(700);
        await page.screenshot({ path: testInfo.outputPath('photos-string.png') });
      }
      await page.keyboard.press('Escape');
      await expect(string).toBeHidden();
      await expect(trigger).toBeFocused();
    }

    await page.getByRole('button', { name: 'Life story', exact: true }).click();
    const story = page.getByRole('dialog', { name: 'Life story' });
    await expect(story).toContainText('Always in our garden');
    const box = await story.boundingBox();
    const viewport = page.viewportSize()!;
    if (desktop) expect(box!.width).toBeLessThanOrEqual(viewport.width * 0.41);
    else expect(box!.height).toBeLessThanOrEqual(viewport.height * 0.71);
    if (process.env['GARDEN_SHOTS']) {
      await story.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
      await page.screenshot({ path: testInfo.outputPath('story-open.png') });
    }
    await story.getByRole('button', { name: 'Close' }).click();
    await expect(story).toBeHidden();
    if (process.env['GARDEN_SHOTS']) {
      await page.screenshot({ path: testInfo.outputPath('objects.png') });
    }
  });
});
