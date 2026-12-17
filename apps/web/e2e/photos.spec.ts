import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';
import { expect, memorialRow, TEST_USER_ID, test, type PhotoRow } from './fixtures';
import { expectResponsiveLayout } from './responsive';
import { TEST_VIEWPORTS } from './viewports';

const SLUG = 'rosa-martinez-2024';
const PHOTO = path.join(path.dirname(fileURLToPath(import.meta.url)), 'assets/garden-photo.jpg');

test.use({ reducedMotion: 'reduce' });

function photoRow(memorialId: string, overrides: Partial<PhotoRow> = {}): PhotoRow {
  return {
    id: '00000000-0000-4000-8000-0000000000aa',
    memorial_id: memorialId,
    caption: 'Summer at the lake',
    width: 4,
    height: 3,
    status: 'visible',
    created_at: '2026-12-01T10:00:00Z',
    ...overrides,
  };
}

async function openPhotos(page: Page) {
  await page
    .getByRole('button', { name: /^Photos( \(\d+\))?$/ })
    .filter({ visible: true })
    .click();
  const string = page.getByRole('dialog', { name: 'Photos' });
  await expect(string).toBeVisible();
  return string;
}

test.describe('photos', () => {
  test('the owner adds a photo with a caption', async ({ page, supabase }) => {
    const memorial = memorialRow({
      slug: SLUG,
      owner_id: TEST_USER_ID,
      full_name: 'Rosa Martínez',
      died_date: '2024-07-19',
    });
    supabase.memorials.push(memorial);
    await supabase.signIn();
    await page.goto(`/m/${SLUG}`);
    const string = await openPhotos(page);
    await expect(string).toContainText('No photos yet. Add the first one.');

    await string.locator('[data-photo-picker]').setInputFiles(PHOTO);
    const sheet = page.getByRole('dialog', { name: 'Add a photo' });
    await expect(sheet.getByRole('img', { name: 'The photo you chose' })).toBeVisible();
    await sheet.getByLabel('Caption (optional)').fill('  Summer   at the lake ');
    await sheet.getByRole('button', { name: 'Add photo' }).click();

    await expect(page.getByText('Photo added.')).toBeVisible();
    expect(supabase.uploads).toEqual([
      expect.objectContaining({
        memorial: memorial.id,
        caption: 'Summer at the lake',
        type: expect.stringMatching(/^multipart\/form-data/),
      }),
    ]);
    expect(supabase.uploads[0]!.bytes).toBeGreaterThan(1000);
    await expect(string.getByRole('button', { name: 'Photo: Summer at the lake' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(
      page.getByRole('button', { name: 'Photos (1)' }).filter({ visible: true }),
    ).toBeVisible();
  });

  test('visitors see shared photos but cannot add, hide or delete', async ({ page, supabase }) => {
    const memorial = memorialRow({
      slug: SLUG,
      full_name: 'Rosa Martínez',
      died_date: '2024-07-19',
    });
    supabase.memorials.push(memorial);
    supabase.photos.push(
      photoRow(memorial.id),
      photoRow(memorial.id, { id: '00000000-0000-4000-8000-0000000000bb', status: 'hidden' }),
    );
    await page.goto(`/m/${SLUG}`);
    const string = await openPhotos(page);
    await expect(string.locator('[data-photo]')).toHaveCount(1);
    await expect(string.getByRole('button', { name: 'Add a photo' })).toHaveCount(0);
    await string.getByRole('button', { name: 'Photo: Summer at the lake' }).click();
    const viewer = page.getByRole('dialog', { name: 'Summer at the lake' });
    await expect(viewer.getByRole('img')).toBeVisible();
    await expect(viewer.getByRole('button', { name: 'Delete' })).toHaveCount(0);
  });

  test('the owner hides a photo, then deletes it', async ({ page, supabase }) => {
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
    const string = await openPhotos(page);
    await string.getByRole('button', { name: 'Photo: Summer at the lake' }).click();
    const viewer = page.getByRole('dialog', { name: 'Summer at the lake' });

    await viewer.getByRole('button', { name: 'Hide' }).click();
    await expect(page.getByText('The photo is hidden from visitors.')).toBeVisible();
    await expect(viewer.getByRole('button', { name: 'Show' })).toBeVisible();
    expect(supabase.photos[0]!.status).toBe('hidden');

    await viewer.getByRole('button', { name: 'Delete' }).click();
    await expect(viewer).toContainText('Delete this photo for good?');
    await viewer.getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByText('Photo deleted.')).toBeVisible();
    expect(supabase.photos).toEqual([]);
    expect(supabase.calls.map((call) => `${call.method} ${call.path}`)).toContain(
      'DELETE /api/photos/00000000-0000-4000-8000-0000000000aa',
    );
  });

  test('a full storage pauses uploads with a calm message', async ({ page, supabase }) => {
    supabase.memorials.push(
      memorialRow({
        slug: SLUG,
        owner_id: TEST_USER_ID,
        full_name: 'Rosa',
        died_date: '2024-07-19',
      }),
    );
    supabase.photoFailNext = 'storage_full';
    await supabase.signIn();
    await page.goto(`/m/${SLUG}`);
    const string = await openPhotos(page);
    await string.locator('[data-photo-picker]').setInputFiles(PHOTO);
    await page
      .getByRole('dialog', { name: 'Add a photo' })
      .getByRole('button', { name: 'Add photo' })
      .click();
    await expect(
      page.getByText('Adding photos is paused for now. Your other photos are safe.'),
    ).toBeVisible();
  });

  test('a tall photo scrolls inside the frame of the viewer', async ({ page, supabase }) => {
    await page.setViewportSize({ width: 390, height: 664 });
    const memorial = memorialRow({
      slug: SLUG,
      full_name: 'Rosa Martínez',
      died_date: '2024-07-19',
    });
    supabase.memorials.push(memorial);
    supabase.photos.push(photoRow(memorial.id, { width: 3, height: 4, caption: 'A tall one' }));
    await page.goto(`/m/${SLUG}`);
    const string = await openPhotos(page);
    await string.getByRole('button', { name: 'Photo: A tall one' }).click();
    const viewer = page.getByRole('dialog', { name: 'A tall one' });
    await expect(viewer.getByRole('img')).toBeVisible();

    const frame = (await viewer.boundingBox())!;
    const body = (await viewer.locator('[data-sheet-body]').boundingBox())!;
    const inset = 8;
    expect(body.x).toBeGreaterThanOrEqual(frame.x + inset);
    expect(body.x + body.width).toBeLessThanOrEqual(frame.x + frame.width - inset);
    expect(body.y).toBeGreaterThanOrEqual(frame.y + inset);
    expect(body.y + body.height).toBeLessThanOrEqual(frame.y + frame.height - inset);
    expect(await viewer.evaluate((el) => getComputedStyle(el).overflowY)).toBe('hidden');
  });

  test('the photo string fits on every screen', async ({ page, supabase }) => {
    test.slow();
    const memorial = memorialRow({
      slug: SLUG,
      owner_id: TEST_USER_ID,
      full_name: 'Rosa Martínez',
      died_date: '2024-07-19',
    });
    supabase.memorials.push(memorial);
    supabase.photos.push(photoRow(memorial.id));
    await supabase.signIn();
    for (const viewport of TEST_VIEWPORTS) {
      await page.setViewportSize(viewport);
      await page.goto(`/m/${SLUG}`);
      await openPhotos(page);
      await expectResponsiveLayout(page);
    }
  });
});
