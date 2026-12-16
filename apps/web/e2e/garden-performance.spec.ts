import { expect, memorialRow, noteRow, test } from './fixtures';

const SLUG = 'rosa-martinez-2024';

test.beforeEach(({ supabase }) => {
  supabase.memorials.push(
    memorialRow({ slug: SLUG, full_name: 'Rosa Martínez', died_date: '2024-07-19' }),
  );
});

for (const name of ['Notes', 'Photos', 'Voice memos']) {
  test(`falling leaves keep moving while ${name} is open`, async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-11-10T22:30:00'));
    await page.goto(`/m/${SLUG}`);
    await page.getByRole('button', { name, exact: true }).click();
    await expect(page.getByRole('dialog', { name })).toBeVisible();
    const running = () =>
      page.evaluate(
        () =>
          document
            .getAnimations()
            .filter(
              (animation) =>
                animation.playState === 'running' &&
                animation.effect instanceof KeyframeEffect &&
                animation.effect.target instanceof Element &&
                animation.effect.target.closest('[data-layer="ambient"]'),
            ).length,
      );
    await expect.poll(running).toBeGreaterThan(0);
    const leaves = page.locator('[data-layer="ambient"] .garden-leaf-fall');
    await expect(leaves.first()).toBeAttached();
  });
}

test('only garden pages mark the page as a garden page', async ({ page }) => {
  await page.goto(`/m/${SLUG}`);
  await expect(page.locator('[data-garden]')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-garden-page', '');
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveAttribute('data-garden-page');
});

test('hovering or focusing a garden object marks it on the garden', async ({ page, isMobile }) => {
  test.skip(isMobile, 'hover is for computers');
  await page.goto(`/m/${SLUG}`);
  const garden = page.locator('[data-garden]');
  const candle = page.locator('[data-overlay="candle"] button');
  await candle.hover();
  await expect(garden).toHaveAttribute('data-hover', 'candle');
  await page.mouse.move(5, 5);
  await expect(garden).not.toHaveAttribute('data-hover');
  await page.keyboard.press('Tab');
  await candle.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(garden).toHaveAttribute('data-focus', /\w/);
});

test('a long string builds its first cards first and the rest once it has opened', async ({
  page,
  supabase,
}) => {
  const memorial = supabase.memorials[0]!;
  supabase.displayNames['00000000-0000-4000-8000-0000000000b1'] = 'Maria L.';
  supabase.notes.push(
    ...Array.from({ length: 10 }, (_, index) =>
      noteRow({
        memorial_id: memorial.id,
        author_id: '00000000-0000-4000-8000-0000000000b1',
        body: `Memory ${index + 1}`,
      }),
    ),
  );
  await page.goto(`/m/${SLUG}`);
  await page
    .getByRole('button', { name: /^Notes/ })
    .filter({ visible: true })
    .click();
  const string = page.getByRole('dialog', { name: 'Notes' });
  const track = string.locator('[data-string-track]');
  await expect(track.locator('li[data-pending]').first()).toBeAttached();
  await expect(track.locator('li[data-pending]')).toHaveCount(0);
  await expect(track.locator('[data-note]')).toHaveCount(10);
  await expect(string.locator(':focus')).toHaveCount(1);
});

test('the string sits right above its arrows, with no gap, as soon as it opens', async ({
  page,
  supabase,
}) => {
  const memorial = supabase.memorials[0]!;
  supabase.displayNames['00000000-0000-4000-8000-0000000000b1'] = 'Maria L.';
  supabase.notes.push(
    ...Array.from({ length: 6 }, (_, index) =>
      noteRow({
        memorial_id: memorial.id,
        author_id: '00000000-0000-4000-8000-0000000000b1',
        body: `Memory ${index + 1}`,
      }),
    ),
  );
  await page.goto(`/m/${SLUG}`);
  await page
    .getByRole('button', { name: /^Notes/ })
    .filter({ visible: true })
    .click();
  const string = page.getByRole('dialog', { name: 'Notes' });
  const gap = () =>
    string.evaluate((el) => {
      const track = el.querySelector('[data-string-track]')!.getBoundingClientRect();
      const slips = [...el.querySelectorAll('[data-string-track] [data-note]')].map(
        (slip) => slip.getBoundingClientRect().bottom,
      );
      return track.bottom - Math.max(...slips);
    });
  await expect(string.locator('[data-note]').first()).toBeVisible();
  for (let check = 0; check < 5; check += 1) {
    expect(await gap()).toBeLessThan(60);
    await page.waitForTimeout(150);
  }
});
