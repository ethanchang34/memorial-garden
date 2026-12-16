import type { Locator, Page } from '@playwright/test';
import { expect, memorialRow, test } from './fixtures';

const SLUG = 'rosa-martinez-2024';

test.beforeEach(({ supabase, isMobile }) => {
  test.skip(!isMobile, 'bottom sheets are a phone layout');
  supabase.memorials.push(
    memorialRow({ slug: SLUG, full_name: 'Rosa Martínez', died_date: '2024-07-19' }),
  );
});

async function openStory(page: Page) {
  await page.goto(`/m/${SLUG}`);
  await page
    .getByRole('button', { name: 'Life story', exact: true })
    .filter({ visible: true })
    .click();
  const story = page.getByRole('dialog', { name: 'Life story' });
  await expect(story).toBeVisible();
  await story.evaluate((el) =>
    Promise.all(el.getAnimations().map((animation) => animation.finished.catch(() => undefined))),
  );
  return story;
}

async function drag(page: Page, sheet: Locator, distance: number, steps: number, pause = 16) {
  const handle = sheet.locator('[data-sheet-handle]');
  const box = (await handle.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let step = 1; step <= steps; step += 1) {
    await page.mouse.move(x, y + (distance * step) / steps);
    if (pause > 0) await page.waitForTimeout(pause);
  }
  await page.mouse.up();
}

test('dragging the handle most of the way down closes the sheet', async ({ page }) => {
  const story = await openStory(page);
  const height = (await story.boundingBox())!.height;
  await drag(page, story, height * 0.6, 30);
  await expect(story).toHaveCount(0);
});

test('a quick flick closes the sheet even over a short distance', async ({ page }) => {
  const story = await openStory(page);
  await story.locator('[data-sheet-handle]').evaluate(async (handle) => {
    const box = handle.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const fire = (type: string, dy: number) =>
      handle.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          isPrimary: true,
          pointerId: 1,
          pointerType: 'touch',
          button: 0,
          clientX: x,
          clientY: y + dy,
        }),
      );
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    fire('pointerdown', 0);
    for (const dy of [20, 45, 70]) {
      await frame();
      fire('pointermove', dy);
    }
    fire('pointerup', 70);
  });
  await expect(story).toHaveCount(0);
});

test('a short slow drag springs back', async ({ page }) => {
  const story = await openStory(page);
  await drag(page, story, 60, 30);
  await expect(story).toBeVisible();
  await expect
    .poll(() => story.evaluate((el) => el.getAnimations().length + el.style.transform.length))
    .toBe(0);
});

test('dragging up only stretches a little and springs back', async ({ page }) => {
  const story = await openStory(page);
  const top = (await story.boundingBox())!.y;
  const handle = story.locator('[data-sheet-handle]');
  const box = (await handle.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y - 200, { steps: 10 });
  const stretched = (await story.boundingBox())!.y;
  expect(top - stretched).toBeGreaterThan(0);
  expect(top - stretched).toBeLessThanOrEqual(25);
  await page.mouse.up();
  await expect(story).toBeVisible();
  await expect.poll(async () => Math.round((await story.boundingBox())!.y)).toBe(Math.round(top));
});

test('the close button still works next to the handle', async ({ page }) => {
  const story = await openStory(page);
  await story.getByRole('button', { name: 'Close' }).click();
  await expect(story).toHaveCount(0);
});
