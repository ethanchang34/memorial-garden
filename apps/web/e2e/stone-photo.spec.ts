import type { Page } from '@playwright/test';
import { expect, memorialRow, TEST_USER_ID, test, type PhotoRow } from './fixtures';
import { expectResponsiveLayout } from './responsive';
import { TEST_VIEWPORTS } from './viewports';

const SLUG = 'rosa-martinez-2024';
const FIRST = '00000000-0000-4000-8000-0000000000aa';
const SECOND = '00000000-0000-4000-8000-0000000000bb';

test.use({ reducedMotion: 'reduce' });

function photoRow(memorialId: string, overrides: Partial<PhotoRow> = {}): PhotoRow {
  return {
    id: FIRST,
    memorial_id: memorialId,
    caption: 'Summer at the lake',
    width: 4,
    height: 3,
    status: 'visible',
    created_at: '2026-12-01T10:00:00Z',
    ...overrides,
  };
}

async function openPhoto(page: Page, caption: string) {
  await page
    .getByRole('button', { name: /^Photos( \(\d+\))?$/ })
    .filter({ visible: true })
    .click();
  await page
    .getByRole('dialog', { name: 'Photos' })
    .getByRole('button', { name: `Photo: ${caption}` })
    .click();
  const viewer = page.getByRole('dialog', { name: caption });
  await expect(viewer.getByRole('img')).toBeVisible();
  return viewer;
}

test.describe('photo by the stone', () => {
  test('the owner places a photo, opens it from the garden and takes it back', async ({
    page,
    supabase,
  }) => {
    const memorial = memorialRow({
      slug: SLUG,
      owner_id: TEST_USER_ID,
      full_name: 'Rosa Martínez',
      died_date: '2024-07-19',
    });
    supabase.memorials.push(memorial);
    supabase.photos.push(photoRow(memorial.id));
    await supabase.signIn();
    await page.goto(`/m/${SLUG}`);
    await expect(page.locator('[data-stone-photo]')).toHaveCount(0);

    const viewer = await openPhoto(page, 'Summer at the lake');
    await viewer.getByRole('button', { name: 'Place by the stone' }).click();
    await expect(page.getByText('The photo is by the stone.')).toBeVisible();
    expect(memorial.stone_photo_id).toBe(FIRST);
    await expect(viewer.getByRole('button', { name: 'Take back from the stone' })).toBeVisible();
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');

    await expect(page.locator('[data-stone-photo]')).toHaveCount(1);
    await page.getByRole('button', { name: 'Photo by the stone: Summer at the lake' }).click();
    const fromGarden = page.getByRole('dialog', { name: 'Summer at the lake' });
    await expect(fromGarden.getByRole('img')).toBeVisible();
    await fromGarden.getByRole('button', { name: 'Take back from the stone' }).click();
    await expect(page.getByText('The photo is back in Photos.')).toBeVisible();
    expect(memorial.stone_photo_id).toBeNull();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-stone-photo]')).toHaveCount(0);
  });

  test('placing another photo swaps it out', async ({ page, supabase }) => {
    const memorial = memorialRow({
      slug: SLUG,
      owner_id: TEST_USER_ID,
      full_name: 'Rosa Martínez',
      died_date: '2024-07-19',
      stone_photo_id: FIRST,
    });
    supabase.memorials.push(memorial);
    supabase.photos.push(
      photoRow(memorial.id),
      photoRow(memorial.id, { id: SECOND, caption: 'Her garden', width: 3, height: 4 }),
    );
    await supabase.signIn();
    await page.goto(`/m/${SLUG}`);
    await expect(
      page.getByRole('button', { name: 'Photo by the stone: Summer at the lake' }),
    ).toBeVisible();
    const viewer = await openPhoto(page, 'Her garden');
    await viewer.getByRole('button', { name: 'Place by the stone' }).click();
    await expect(page.getByText('The photo is by the stone.')).toBeVisible();
    expect(memorial.stone_photo_id).toBe(SECOND);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await expect(
      page.getByRole('button', { name: 'Photo by the stone: Her garden' }),
    ).toBeVisible();
    await expect(page.locator('[data-stone-photo]')).toHaveCount(1);
  });

  test('visitors open the photo from the garden but cannot move it', async ({ page, supabase }) => {
    const memorial = memorialRow({
      slug: SLUG,
      full_name: 'Rosa Martínez',
      died_date: '2024-07-19',
      stone_photo_id: FIRST,
    });
    supabase.memorials.push(memorial);
    supabase.photos.push(photoRow(memorial.id));
    await page.goto(`/m/${SLUG}`);
    await page.getByRole('button', { name: 'Photo by the stone: Summer at the lake' }).click();
    const viewer = page.getByRole('dialog', { name: 'Summer at the lake' });
    await expect(viewer.getByRole('img')).toBeVisible();
    await expect(viewer.getByRole('button', { name: 'Report' })).toBeVisible();
    await expect(viewer.getByRole('button', { name: /stone/ })).toHaveCount(0);
  });

  test('a hidden photo leaves the stone', async ({ page, supabase }) => {
    const memorial = memorialRow({
      slug: SLUG,
      full_name: 'Rosa Martínez',
      died_date: '2024-07-19',
      stone_photo_id: FIRST,
    });
    supabase.memorials.push(memorial);
    supabase.photos.push(photoRow(memorial.id, { status: 'hidden' }));
    await page.goto(`/m/${SLUG}`);
    await expect(page.getByRole('heading', { level: 1, name: 'Rosa Martínez' })).toBeVisible();
    await expect(page.locator('[data-stone-photo]')).toHaveCount(0);
  });

  test('the card sits on the platform, clear of the name and the other objects', async ({
    page,
    supabase,
  }) => {
    test.slow();
    const memorial = memorialRow({
      slug: SLUG,
      full_name: 'Rosa Martínez',
      died_date: '2024-07-19',
      stone_photo_id: FIRST,
    });
    supabase.memorials.push(memorial);
    supabase.photos.push(photoRow(memorial.id));
    supabase.incense = { lit: 2, litToday: false };
    supabase.candles = { lit: 6, litToday: false };
    for (const viewport of TEST_VIEWPORTS) {
      await page.setViewportSize(viewport);
      await page.goto(`/m/${SLUG}`);
      const card = (await page.locator('[data-stone-photo]').boundingBox())!;
      const dates = (await page.locator('[data-slot="stone"] text').last().boundingBox())!;
      const incense = (await page.locator('[data-slot="incense"] > path').first().boundingBox())!;
      expect(card.y, `${viewport.name}: card below the dates`).toBeGreaterThan(
        dates.y + dates.height,
      );
      expect(card.x + card.width, `${viewport.name}: card left of incense`).toBeLessThanOrEqual(
        incense.x + 2,
      );
      await expectResponsiveLayout(page);
    }
  });
});
