import type { Locator, Page } from '@playwright/test';
import { expect, memorialRow, noteRow, test } from './fixtures';

const SLUG = 'rosa-martinez-2024';
const OTHER = '00000000-0000-4000-8000-0000000000b1';

async function pressOn(page: Page, target: Locator) {
  await target.scrollIntoViewIfNeeded();
  const box = (await target.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
}

function dashOffset(ring: Locator) {
  return ring.evaluate((el) => Number.parseFloat(getComputedStyle(el).strokeDashoffset));
}

function scaleOf(locator: Locator) {
  return locator.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);
}

test.describe('tactile feedback', () => {
  test.beforeEach(({ supabase }) => {
    supabase.memorials.push(
      memorialRow({ slug: SLUG, full_name: 'Rosa Martínez', died_date: '2024-07-19' }),
    );
    supabase.displayNames[OTHER] = 'Maria L.';
  });

  test('the candle sinks while held, and the ring drains back if you let go early', async ({
    page,
  }) => {
    await page.goto(`/m/${SLUG}`);
    const button = page.getByRole('button', { name: 'Light a candle' });
    const ring = button.locator('.candle-hold-ring');
    const candle = page.locator('[data-slot="candle"]');

    await pressOn(page, button);
    await expect(button).toHaveAttribute('data-holding', 'true');
    await expect.poll(() => scaleOf(candle)).toBeLessThan(1);
    await page.waitForTimeout(600);
    await page.mouse.up();

    const justAfter = await dashOffset(ring);
    expect(justAfter).toBeLessThan(0.9);
    await expect.poll(() => dashOffset(ring)).toBeGreaterThan(0.99);
    await expect(candle).toHaveAttribute('data-candles', '0');
  });

  test('a completed hold swells the ring away, and the flame lands with sparks', async ({
    page,
  }) => {
    await page.goto(`/m/${SLUG}`);
    const button = page.getByRole('button', { name: 'Light a candle' });
    await pressOn(page, button);
    await expect(button).toHaveAttribute('data-hold-done', 'true', { timeout: 3000 });
    await page.mouse.up();
    await expect(button.locator('.candle-hold-ring')).toHaveCSS(
      'animation-name',
      'candle-hold-done',
    );
    await expect(page.locator('.garden-flame-new')).toHaveCount(1);
    await expect(page.locator('[data-sparks] .garden-spark')).toHaveCount(4);
    await expect(button).not.toHaveAttribute('data-hold-done');
  });

  test('tapping a gesture already done today makes it glow', async ({ page, supabase }) => {
    supabase.candles = { lit: 1, litToday: true };
    await page.goto(`/m/${SLUG}`);
    const button = page.getByRole('button', { name: 'Light a candle' });
    await pressOn(page, button);
    await page.mouse.up();
    await expect(button).toHaveAttribute('data-ack', 'true');
    await expect(page.locator('[data-slot="candle"]')).toHaveCSS('animation-name', 'garden-ack');
  });

  test('new incense gives a puff of smoke', async ({ page }) => {
    await page.goto(`/m/${SLUG}`);
    const button = page.getByRole('button', { name: 'Light incense' });
    await pressOn(page, button);
    await expect(page.locator('[data-slot="incense"]')).toHaveAttribute('data-incense', '1', {
      timeout: 3000,
    });
    await page.mouse.up();
    await expect(page.locator('[data-puff]')).toHaveCount(1);
  });

  test('a flower drops in with a wobble, and Undo lifts it back out', async ({ page }) => {
    await page.goto(`/m/${SLUG}`);
    await page.getByRole('button', { name: 'Place a flower' }).click();
    await page
      .getByRole('dialog', { name: 'Place a flower' })
      .getByRole('button', { name: 'Place flower' })
      .click();
    await expect(page.locator('.garden-flower-new')).toHaveCount(1);
    await expect(page.locator('.garden-vase-wobble')).toHaveCount(1);

    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.locator('[data-slot="vase"]')).toHaveAttribute('data-flowers', '0');
    await expect(page.locator('[data-leaving]')).toHaveCount(1);
    await expect(page.locator('.garden-vase-wobble-out')).toHaveCount(1);
    await expect(page.locator('[data-leaving]')).toHaveCount(0);
  });

  test('a gleam crosses the stone after cleaning', async ({ page, supabase }) => {
    supabase.stone = {
      dirtySince: new Date(Date.now() - 20 * 86_400_000).toISOString(),
      cleanedToday: false,
    };
    await page.goto(`/m/${SLUG}`);
    await page.getByRole('button', { name: 'Clean the stone' }).click();
    await page
      .getByRole('dialog', { name: 'Clean the stone?' })
      .getByRole('button', { name: 'Clean the stone' })
      .click();
    await expect(page.locator('[data-gleam]')).toHaveCount(1);
    await expect(page.locator('[data-gleam]')).toHaveCount(0, { timeout: 4000 });
  });

  test('buttons dip while pressed', async ({ page }) => {
    await page.goto(`/m/${SLUG}`);
    const share = page.getByRole('button', { name: 'Share' });
    await pressOn(page, share);
    await expect(share).toHaveCSS('scale', '0.95');
    await page.mouse.up();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(share).not.toHaveCSS('scale', '0.95');
  });

  test.describe('on the string', () => {
    async function openNotes(page: Page) {
      await page
        .getByRole('button', { name: /^Notes( \(\d+\))?$/ })
        .filter({ visible: true })
        .click();
      const string = page.getByRole('dialog', { name: 'Notes' });
      await expect(string).toBeVisible();
      await page.waitForTimeout(900);
      return string;
    }

    test('notes swing as the string moves, then settle', async ({ page, supabase }) => {
      const memorial = supabase.memorials[0]!;
      supabase.notes.push(
        ...Array.from({ length: 8 }, (_, index) =>
          noteRow({ memorial_id: memorial.id, author_id: OTHER, body: `Note ${index + 1}` }),
        ),
      );
      await page.goto(`/m/${SLUG}`);
      const string = await openNotes(page);
      const track = string.locator('[data-string-track]');
      const swing = () => track.evaluate((el) => el.style.getPropertyValue('--swing'));

      await page.keyboard.press('ArrowRight');
      await expect.poll(swing).toMatch(/^-\d/);
      await expect.poll(swing).toBe('0deg');
    });

    test('the string stretches at its ends instead of doing nothing', async ({
      page,
      supabase,
    }) => {
      const memorial = supabase.memorials[0]!;
      supabase.notes.push(
        ...Array.from({ length: 8 }, (_, index) =>
          noteRow({ memorial_id: memorial.id, author_id: OTHER, body: `Note ${index + 1}` }),
        ),
      );
      await page.goto(`/m/${SLUG}`);
      const string = await openNotes(page);
      const track = string.locator('[data-string-track]');
      const stretching = () =>
        track.evaluate((el) =>
          el.getAnimations().some((animation) => animation.playState === 'running'),
        );

      await page.keyboard.press('ArrowLeft');
      await expect.poll(stretching).toBe(true);
      expect(await track.evaluate((el) => el.scrollLeft)).toBe(0);
    });

    test('tapping a note wiggles its clothespin', async ({ page, supabase }) => {
      const memorial = supabase.memorials[0]!;
      supabase.notes.push(noteRow({ memorial_id: memorial.id, author_id: OTHER, body: 'Hello.' }));
      await page.goto(`/m/${SLUG}`);
      const string = await openNotes(page);
      await string.locator('[data-note]').click({ force: true });
      const cell = string.locator('li[data-tugged]');
      await expect(cell).toHaveCount(1);
      await expect(cell.locator('[data-clothespin]')).toHaveCSS(
        'animation-name',
        'keepsake-pin-wiggle',
      );
    });

    test('a posted note flies onto the string and is clipped on', async ({ page, supabase }) => {
      await supabase.signIn();
      await page.goto(`/m/${SLUG}`);
      const string = await openNotes(page);
      await string.getByRole('button', { name: 'Write a note' }).click();
      const composer = page.getByRole('dialog', { name: 'Write a note' });
      await composer.getByLabel('Your note').fill('We miss you.');
      await composer.getByRole('button', { name: 'Post note' }).click();

      const arriving = string.locator('li[data-arriving]');
      await expect(arriving).toHaveCount(1);
      await expect(arriving.locator('.keepsake-arrive')).toContainText('We miss you.');
      await expect(arriving.locator('[data-clothespin]')).toHaveCSS(
        'animation-name',
        'keepsake-pin-clip',
      );
    });
  });

  test.describe('with reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });

    test('presses brighten instead of moving, and strings hold still', async ({
      page,
      supabase,
    }) => {
      const memorial = supabase.memorials[0]!;
      supabase.notes.push(
        ...Array.from({ length: 8 }, (_, index) =>
          noteRow({ memorial_id: memorial.id, author_id: OTHER, body: `Note ${index + 1}` }),
        ),
      );
      await page.goto(`/m/${SLUG}`);
      const button = page.getByRole('button', { name: 'Light a candle' });
      const candle = page.locator('[data-slot="candle"]');
      await pressOn(page, button);
      await expect(button).toHaveAttribute('data-holding', 'true');
      await expect(candle).toHaveCSS('filter', 'brightness(0.92)');
      expect(await scaleOf(candle)).toBe(1);
      await page.mouse.up();

      await page
        .getByRole('button', { name: /^Notes( \(\d+\))?$/ })
        .filter({ visible: true })
        .click();
      const string = page.getByRole('dialog', { name: 'Notes' });
      await expect(string.locator('.keepsake-swing').first()).toHaveCSS('rotate', 'none');
      await page.keyboard.press('ArrowLeft');
      const track = string.locator('[data-string-track]');
      expect(await track.evaluate((el) => el.getAnimations().length)).toBe(0);
    });
  });
});
