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
    await page.mouse.up();
    await expect(button).not.toHaveAttribute('data-holding');

    const partial = await button.evaluate(async (el) => {
      const ringEl = el.querySelector('.candle-hold-ring')!;
      el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
      await new Promise((resolve) => setTimeout(resolve, 500));
      const offset = Number.parseFloat(getComputedStyle(ringEl).strokeDashoffset);
      el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0 }));
      return offset;
    });
    expect(partial).toBeLessThan(0.9);
    await expect(button).not.toHaveAttribute('data-holding');
    const drain = await ring.evaluate((el) => {
      const style = getComputedStyle(el);
      const properties = style.transitionProperty.split(', ');
      const durations = style.transitionDuration.split(', ');
      return durations[properties.indexOf('stroke-dashoffset')];
    });
    expect(drain).toBe('0.36s');
    await expect.poll(() => dashOffset(ring)).toBeGreaterThan(0.99);
    await expect(candle).toHaveAttribute('data-candles', '0');
  });

  test('a completed hold swells the ring away, and the flame lands with sparks', async ({
    page,
  }) => {
    await page.goto(`/m/${SLUG}`);
    const button = page.getByRole('button', { name: 'Light a candle' });
    await button.evaluate((el) => {
      const target = window as unknown as { swell?: string };
      new MutationObserver((_, observer) => {
        if (!el.hasAttribute('data-hold-done')) return;
        observer.disconnect();
        target.swell = getComputedStyle(el.querySelector('.candle-hold-ring')!).animationName;
      }).observe(el, { attributes: true, attributeFilter: ['data-hold-done'] });
    });
    await pressOn(page, button);
    await expect
      .poll(() => page.evaluate(() => (window as unknown as { swell?: string }).swell), {
        timeout: 4000,
      })
      .toBe('candle-hold-done');
    await page.mouse.up();
    await expect(page.locator('.garden-flame-new')).toHaveCount(1);
    await expect(page.locator('[data-sparks] .garden-spark')).toHaveCount(4);
    await expect(button).not.toHaveAttribute('data-hold-done');
  });

  test('the flame catches slowly while held and wanes if you let go', async ({ page }) => {
    await page.goto(`/m/${SLUG}`);
    const button = page.getByRole('button', { name: 'Light a candle' });
    const flame = page.locator('[data-catch-flame]');
    expect(await scaleOf(flame)).toBeLessThan(0.1);

    await pressOn(page, button);
    await page.waitForTimeout(250);
    const early = await scaleOf(flame);
    await page.waitForTimeout(350);
    const later = await scaleOf(flame);
    await page.mouse.up();
    expect(early).toBeLessThan(later);
    expect(later).toBeGreaterThan(0.15);
    await expect.poll(() => scaleOf(flame), { timeout: 1000 }).toBeLessThan(0.1);
    await expect(page.locator('[data-slot="candle"]')).toHaveAttribute('data-candles', '0');
  });

  test('finishing the hold shows no ghost of the next candle', async ({ page, supabase }) => {
    supabase.candles = { lit: 2, litToday: false };
    await page.goto(`/m/${SLUG}`);
    await page.evaluate(() => {
      const seen = { max: 0 };
      (window as unknown as { ghost: typeof seen }).ghost = seen;
      const watch = () => {
        const cluster = document.querySelector('[data-slot="candle"]');
        if (cluster?.getAttribute('data-candles') === '3') {
          for (const next of document.querySelectorAll('[data-next-candle]'))
            seen.max = Math.max(seen.max, Number(getComputedStyle(next).opacity));
        }
        requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
    });
    await pressOn(page, page.getByRole('button', { name: 'Light a candle' }));
    await expect(page.locator('[data-slot="candle"]')).toHaveAttribute('data-candles', '3', {
      timeout: 4000,
    });
    await page.mouse.up();
    await page.waitForTimeout(1200);
    expect(
      await page.evaluate(() => (window as unknown as { ghost: { max: number } }).ghost.max),
    ).toBeLessThan(0.05);
  });

  test('a lit candle sinks when tapped and its own glow swells, then wanes', async ({
    page,
    supabase,
  }) => {
    supabase.candles = { lit: 1, litToday: true };
    await page.goto(`/m/${SLUG}`);
    const button = page.getByRole('button', { name: 'Light a candle' });
    await pressOn(page, button);
    await expect.poll(() => scaleOf(page.locator('[data-slot="candle"]'))).toBeLessThan(1);
    await page.mouse.up();
    await page.mouse.move(2, 2);
    await expect(button).toHaveAttribute('data-ack', 'true');
    await expect(page.locator('[data-glow] > circle')).toHaveCSS(
      'animation-name',
      'garden-glow-ack',
    );
    await expect(page.locator('[data-slot="candle"]')).toHaveCSS('filter', 'none');
  });

  test('lit incense brightens its ember when tapped again, without a halo', async ({
    page,
    supabase,
  }) => {
    supabase.incense = { lit: 1, litToday: true };
    await page.goto(`/m/${SLUG}`);
    const button = page.getByRole('button', { name: 'Light incense' });
    await pressOn(page, button);
    await page.mouse.up();
    await page.mouse.move(2, 2);
    await expect(button).toHaveAttribute('data-ack', 'true');
    await expect(page.locator('[data-slot="incense"] .garden-ember').first()).toHaveCSS(
      'animation-name',
      'garden-ember, garden-ember-ack',
    );
    await expect(page.locator('[data-slot="incense"]')).toHaveCSS('filter', 'none');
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
    const button = page.getByRole('button', { name: 'Clean the stone' });
    const moss = page.locator('.garden-moss-layer');
    await pressOn(page, button);
    await page.waitForTimeout(700);
    expect(Number(await moss.evaluate((el) => getComputedStyle(el).opacity))).toBeLessThan(0.8);
    await expect(page.locator('[data-gleam]')).toHaveCount(1, { timeout: 3000 });
    await page.mouse.up();
    await expect(page.locator('[data-gleam]')).toHaveCount(0, { timeout: 4000 });
  });

  test('buttons dip while pressed', async ({ page }) => {
    await page.goto(`/m/${SLUG}`);
    const share = page.getByRole('button', { name: 'Share' });
    await pressOn(page, share);
    await expect(share).toHaveCSS('scale', '0.97');
    await page.mouse.up();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(share).not.toHaveCSS('scale', '0.97');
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
      await track.evaluate((el) => {
        const seen: string[] = [];
        (window as unknown as { swings: string[] }).swings = seen;
        new MutationObserver(() => seen.push(el.style.getPropertyValue('--swing'))).observe(el, {
          attributes: true,
          attributeFilter: ['style'],
        });
      });
      const swings = () => page.evaluate(() => (window as unknown as { swings: string[] }).swings);

      await page.keyboard.press('ArrowRight');
      await expect
        .poll(async () => (await swings()).some((value) => /^-\d/.test(value)))
        .toBe(true);
      await expect
        .poll(() => track.evaluate((el) => el.style.getPropertyValue('--swing')))
        .toBe('0deg');
    });

    test('notes swing as the string pulls out and back in', async ({ page, supabase }) => {
      const memorial = supabase.memorials[0]!;
      supabase.notes.push(noteRow({ memorial_id: memorial.id, author_id: OTHER, body: 'Hi.' }));
      await page.goto(`/m/${SLUG}`);
      await page
        .getByRole('button', { name: /^Notes( \(\d+\))?$/ })
        .filter({ visible: true })
        .click();
      const string = page.getByRole('dialog', { name: 'Notes' });
      const swingEl = string.locator('.keepsake-swing').first();
      await expect(swingEl).toHaveCSS('animation-name', 'keepsake-swing-in');
      await page.waitForTimeout(1400);
      await string.getByRole('button', { name: 'Close' }).click();
      await expect(swingEl).toHaveCSS('animation-name', 'keepsake-swing-out');
    });

    test('the counter goes straight to the next note while the string slides', async ({
      page,
      supabase,
    }) => {
      const memorial = supabase.memorials[0]!;
      supabase.notes.push(
        ...Array.from({ length: 6 }, (_, index) =>
          noteRow({ memorial_id: memorial.id, author_id: OTHER, body: `Note ${index + 1}` }),
        ),
      );
      await page.goto(`/m/${SLUG}`);
      const string = await openNotes(page);
      const label = string.locator('nav p');
      const before = await label.innerText();
      await label.evaluate((el) => {
        const seen: string[] = [];
        (window as unknown as { seen: string[] }).seen = seen;
        new MutationObserver(() => seen.push(el.textContent ?? '')).observe(el, {
          childList: true,
          characterData: true,
          subtree: true,
        });
      });
      await string.getByRole('button', { name: 'Next page' }).click();
      await page.waitForTimeout(900);
      const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
      expect(seen.length).toBeGreaterThan(0);
      expect(seen.filter((text) => text === before)).toHaveLength(0);
      expect(new Set(seen).size).toBe(1);
    });

    test('turning the wheel around right after a step goes straight back', async ({
      page,
      supabase,
    }) => {
      const memorial = supabase.memorials[0]!;
      supabase.notes.push(
        ...Array.from({ length: 12 }, (_, index) =>
          noteRow({ memorial_id: memorial.id, author_id: OTHER, body: `Note ${index + 1}` }),
        ),
      );
      await page.goto(`/m/${SLUG}`);
      const string = await openNotes(page);
      const track = string.locator('[data-string-track]');
      await track.evaluate(async (el) => {
        const wheel = (deltaY: number) =>
          el.dispatchEvent(new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true }));
        wheel(120);
        await new Promise((resolve) => setTimeout(resolve, 80));
        wheel(-120);
      });
      await expect
        .poll(() => track.evaluate((el) => el.scrollLeft), { timeout: 3000 })
        .toBeLessThan(5);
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
      const paper = arriving.locator('[data-arrive]');
      await expect(paper).toContainText('We miss you.');
      await expect.poll(() => paper.evaluate((el) => el.getAnimations().length)).toBeGreaterThan(0);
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
