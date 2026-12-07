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

async function waitForEffects(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          performance
            .getEntriesByType('resource')
            .filter((entry) => /\/sounds\/(?!music)/.test(entry.name)).length,
      ),
    )
    .toBe(6);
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

  test('turning sound off silences the garden and is remembered', async ({ page }) => {
    await page.goto(`/m/${SLUG}`);
    const toggle = page.getByRole('banner').getByRole('button', { name: 'Sound and music' });
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await hold(page, page.getByRole('button', { name: 'Light a candle' }), 1500);
    await expect(page.locator('[data-slot="candle"]')).toHaveAttribute('data-candles', '1');
    expect(await played(page)).toEqual([]);

    await page.reload();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await page.getByRole('button', { name: 'Place a flower' }).click();
    await page.keyboard.press('Escape');
    expect(await played(page)).toEqual([]);

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => played(page)).toEqual(['music.mp3']);
  });

  test('the sound button only shows in a garden', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Sound and music' })).toHaveCount(0);
    await page.goto(`/m/${SLUG}`);
    await expect(page.getByRole('button', { name: 'Sound and music' })).toBeVisible();
  });

  test('the header fits with the sound button on every screen', async ({ page }) => {
    test.slow();
    for (const viewport of TEST_VIEWPORTS) {
      await page.setViewportSize(viewport);
      await page.goto(`/m/${SLUG}`);
      await expect(page.getByRole('button', { name: 'Sound and music' })).toBeVisible();
      await expectResponsiveLayout(page);
    }
  });
});
