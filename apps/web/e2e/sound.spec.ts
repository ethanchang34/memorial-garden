import type { Locator, Page } from '@playwright/test';
import { expect, memorialRow, test } from './fixtures';
import { expectResponsiveLayout } from './responsive';
import { TEST_VIEWPORTS } from './viewports';

const SLUG = 'rosa-martinez-2024';
const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

declare global {
  interface Window {
    playedSounds: string[];
  }
}

async function recordSounds(page: Page) {
  await page.addInitScript(() => {
    window.playedSounds = [];
    const record = (url: string | undefined) => {
      if (url) window.playedSounds.push(url.split('/').pop() ?? url);
    };
    const fileOf = new WeakMap<ArrayBuffer, string>();
    const bufferFile = new WeakMap<AudioBuffer, string>();

    const open = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (this: XMLHttpRequest, ...args: unknown[]) {
      const url = String(args[1]);
      this.addEventListener('load', () => {
        if (this.response instanceof ArrayBuffer) fileOf.set(this.response, url);
      });
      return (open as (...rest: unknown[]) => void).apply(this, args);
    } as typeof XMLHttpRequest.prototype.open;

    const decode = BaseAudioContext.prototype.decodeAudioData;
    BaseAudioContext.prototype.decodeAudioData = function (
      this: BaseAudioContext,
      data: ArrayBuffer,
      success?: DecodeSuccessCallback | null,
      failure?: DecodeErrorCallback | null,
    ) {
      const url = fileOf.get(data);
      const remember = (buffer: AudioBuffer) => {
        if (url) bufferFile.set(buffer, url);
        return buffer;
      };
      return decode
        .call(this, data, (buffer) => success?.(remember(buffer)), failure)
        .then(remember);
    };

    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (
      this: AudioBufferSourceNode,
      when?: number,
      offset?: number,
      duration?: number,
    ) {
      if (this.buffer) record(bufferFile.get(this.buffer));
      if (duration === undefined) return start.call(this, when, offset);
      return start.call(this, when, offset, duration);
    };

    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      record(this.currentSrc || this.src);
      return play.call(this);
    };
  });
}

const played = (page: Page) => page.evaluate(() => window.playedSounds);

async function hold(page: Page, target: Locator, ms: number) {
  const box = (await target.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(ms);
  await page.mouse.up();
}

async function waitForEffects(page: Page, count = 7) {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          performance
            .getEntriesByType('resource')
            .filter((entry) => /\/sounds\/(?!music)/.test(entry.name)).length,
      ),
    )
    .toBe(count);
}

test.describe('garden sounds', () => {
  test.beforeEach(async ({ page, supabase }) => {
    supabase.memorials.push(
      memorialRow({ slug: SLUG, full_name: 'Rosa Martínez', died_date: '2024-07-19' }),
    );
    supabase.stone = { dirtySince: daysAgo(20), cleanedToday: false };
    await recordSounds(page);
  });

  test('each gesture plays its sound, and music starts with the first touch', async ({ page }) => {
    await page.goto(`/m/${SLUG}`);
    await waitForEffects(page);
    expect(await played(page)).toEqual([]);

    await hold(page, page.getByRole('button', { name: 'Light a candle' }), 1500);
    await expect.poll(() => played(page)).toContain('candle.mp3');
    await expect.poll(() => played(page)).toContain('music.mp3');

    await hold(page, page.getByRole('button', { name: 'Light incense' }), 1500);
    await expect.poll(() => played(page)).toContain('incense.mp3');

    await hold(page, page.getByRole('button', { name: 'Clean the stone' }), 1500);
    await expect.poll(() => played(page)).toContain('clean.mp3');

    await page.getByRole('button', { name: 'Place a flower' }).click();
    await page
      .getByRole('dialog', { name: 'Place a flower' })
      .getByRole('button', { name: 'Place flower' })
      .click();
    await expect.poll(() => played(page)).toContain('flower.mp3');

    await page
      .getByRole('button', { name: /^Photos( \(\d+\))?$/ })
      .filter({ visible: true })
      .click();
    await expect(page.getByRole('dialog', { name: 'Photos' })).toBeVisible();
    await expect.poll(() => played(page)).toContain('open.mp3');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Photos' })).toHaveCount(0);
    await expect.poll(() => played(page)).toContain('close.mp3');
    expect((await played(page)).filter((file) => file === 'music.mp3')).toHaveLength(1);
  });

  test('each companion makes its own sound when tapped, and the rabbit stays quiet', async ({
    page,
    supabase,
  }) => {
    const cases = [
      ['cat_tabby', 'Pet the cat', 'companion-cat.mp3'],
      ['bird_sparrow', 'Say hello to the bird', 'companion-sparrow.mp3'],
      ['bird_robin', 'Say hello to the bird', 'companion-robin.mp3'],
      ['bird_bluebird', 'Say hello to the bird', 'companion-bluebird.mp3'],
      ['dog_corgi_tricolor', 'Pet the dog', 'companion-corgi.mp3'],
      ['dog_beagle', 'Pet the dog', 'companion-corgi.mp3'],
    ] as const;
    for (const [companion, label, file] of cases) {
      supabase.memorials[0]!.companion = companion;
      await page.goto(`/m/${SLUG}`);
      await waitForEffects(page);
      await page.getByRole('button', { name: label }).click();
      await expect
        .poll(async () => (await played(page)).filter((name) => name !== 'music.mp3'))
        .toEqual([file]);
    }
    supabase.memorials[0]!.companion = 'rabbit_grey';
    await page.goto(`/m/${SLUG}`);
    await waitForEffects(page, 6);
    await page.getByRole('button', { name: 'Pet the rabbit' }).click();
    await expect(page.locator('[data-slot="companion"]')).toHaveAttribute('data-petting', 'true');
    await page.waitForTimeout(500);
    expect((await played(page)).filter((name) => name !== 'music.mp3')).toEqual([]);
  });

  test('music and sound effects turn off separately and are remembered', async ({ page }) => {
    await page.goto(`/m/${SLUG}`);
    const button = page.getByRole('banner').getByRole('button', { name: 'Music and sounds' });
    const music = page.getByRole('menuitemcheckbox', { name: 'Music' });
    const effects = page.getByRole('menuitemcheckbox', { name: 'Sound effects' });

    await button.click();
    await expect(music).toHaveAttribute('aria-checked', 'true');
    await expect(effects).toHaveAttribute('aria-checked', 'true');
    await music.click();
    await expect(music).toHaveAttribute('aria-checked', 'false');
    await expect(effects).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(button).toHaveAttribute('data-music', 'off');

    await hold(page, page.getByRole('button', { name: 'Light a candle' }), 1500);
    await expect.poll(() => played(page)).toContain('candle.mp3');
    expect(await played(page)).not.toContain('music.mp3');

    await page.reload();
    await button.click();
    await expect(music).toHaveAttribute('aria-checked', 'false');
    await effects.click();
    await expect(effects).toHaveAttribute('aria-checked', 'false');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Place a flower' }).click();
    await page
      .getByRole('dialog', { name: 'Place a flower' })
      .getByRole('button', { name: 'Place flower' })
      .click();
    await expect(page.locator('[data-slot="vase"]')).toHaveAttribute('data-flowers', '1');
    expect(await played(page)).toEqual([]);

    await button.click();
    await music.click();
    await expect.poll(() => played(page)).toEqual(['music.mp3']);
  });

  test('an earlier "all sound off" choice is kept', async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem('memorial-garden:sound', 'off'));
    await page.goto(`/m/${SLUG}`);
    await page.getByRole('button', { name: 'Music and sounds' }).click();
    await expect(page.getByRole('menuitemcheckbox', { name: 'Music' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    await expect(page.getByRole('menuitemcheckbox', { name: 'Sound effects' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
  });

  test('the sound button only shows in a garden', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Music and sounds' })).toHaveCount(0);
    await page.goto(`/m/${SLUG}`);
    await expect(page.getByRole('button', { name: 'Music and sounds' })).toBeVisible();
  });

  test('the header fits with the sound button on every screen', async ({ page }) => {
    test.slow();
    for (const viewport of TEST_VIEWPORTS) {
      await page.setViewportSize(viewport);
      await page.goto(`/m/${SLUG}`);
      await expect(page.getByRole('button', { name: 'Music and sounds' })).toBeVisible();
      await expectResponsiveLayout(page);
    }
  });
});
