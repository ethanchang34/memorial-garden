import type { Page } from '@playwright/test';
import { expect, memorialRow, TEST_USER_ID, test, type MemoRow } from './fixtures';
import { expectResponsiveLayout } from './responsive';
import { TEST_VIEWPORTS } from './viewports';

const SLUG = 'rosa-martinez-2024';
const OTHER = '00000000-0000-0000-0000-0000000000b2';

test.use({
  reducedMotion: 'reduce',
  permissions: ['microphone'],
  launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] },
});

function memoRow(memorialId: string, overrides: Partial<MemoRow> = {}): MemoRow {
  return {
    id: '00000000-0000-4000-9000-0000000000aa',
    memorial_id: memorialId,
    author_id: OTHER,
    content_type: 'audio/webm',
    duration_ms: 23_000,
    status: 'visible',
    created_at: '2026-12-01T10:00:00Z',
    ...overrides,
  };
}

async function openMemos(page: Page) {
  await page
    .getByRole('button', { name: /^Voice memos( \(\d+\))?$/ })
    .filter({ visible: true })
    .click();
  const string = page.getByRole('dialog', { name: 'Voice memos' });
  await expect(string).toBeVisible();
  return string;
}

test.describe('voice memos', () => {
  test('a signed-in visitor records, listens back and adds a memo', async ({ page, supabase }) => {
    const memorial = memorialRow({
      slug: SLUG,
      full_name: 'Rosa Martínez',
      died_date: '2024-07-19',
    });
    supabase.memorials.push(memorial);
    supabase.displayNames[TEST_USER_ID] = 'Alex C.';
    await supabase.signIn();
    await page.goto(`/m/${SLUG}`);
    const string = await openMemos(page);
    await string.getByRole('button', { name: 'Record a memo' }).click();

    const sheet = page.getByRole('dialog', { name: 'Record a memo' });
    await expect(sheet).toContainText('Say something to Rosa Martínez, up to a minute.');
    await expect(sheet).toContainText('You can leave 3 more memos here.');
    await sheet.getByRole('button', { name: 'Start recording' }).click();
    await expect(sheet.getByRole('status')).toContainText('Recording… 0:0');
    await page.waitForTimeout(1500);
    await sheet.getByRole('button', { name: 'Stop' }).click();
    await expect(sheet.locator('audio')).toBeVisible();
    await sheet.getByRole('button', { name: 'Add memo' }).click();

    await expect(page.getByText('Your memo is on the string.')).toBeVisible();
    expect(supabase.memoUploads).toHaveLength(1);
    const upload = supabase.memoUploads[0]!;
    expect(upload.memorial).toBe(memorial.id);
    expect(upload.type).toMatch(/^audio\/(webm|mp4)$/);
    expect(upload.bytes).toBeGreaterThan(100);
    expect(upload.duration).toBeGreaterThan(1000);
    expect(upload.duration).toBeLessThan(10_000);
    expect(upload.waveform).toHaveLength(48);
    expect(upload.waveform!.every((bar) => bar >= 0 && bar <= 100)).toBe(true);
    await expect(string.locator('[data-memo]')).toHaveCount(1);
    await expect(string.locator('[data-memo]')).toContainText('From You');
    await expect(string.getByRole('link', { name: 'Download' })).toBeVisible();
  });

  test('signed-out visitors can listen and are asked to sign in to record', async ({
    page,
    supabase,
  }) => {
    const memorial = memorialRow({
      slug: SLUG,
      full_name: 'Rosa Martínez',
      died_date: '2024-07-19',
    });
    supabase.memorials.push(memorial);
    supabase.memos.push(memoRow(memorial.id));
    supabase.displayNames[OTHER] = 'Sam';
    await page.goto(`/m/${SLUG}`);
    const string = await openMemos(page);
    const memo = string.locator('[data-memo]');
    await expect(memo).toContainText('From Sam');
    await expect(memo).toContainText('0:23');
    await expect(memo.getByRole('button', { name: 'Play the memo from Sam' })).toBeVisible();
    await expect(memo.locator('[data-waveform]')).toBeVisible();
    await expect(memo.locator('[data-memo-player]')).toContainText('0:23');
    await expect(memo.getByRole('link', { name: 'Download' })).toHaveCount(0);
    await string.getByRole('button', { name: 'Record a memo' }).click();
    await expect(page.getByRole('dialog', { name: 'Record a memo' })).toContainText(
      'Sign in to record a voice memo',
    );
  });

  test('the garden owner hides and deletes a memo', async ({ page, supabase }) => {
    const memorial = memorialRow({
      slug: SLUG,
      owner_id: TEST_USER_ID,
      full_name: 'Rosa Martínez',
      died_date: '2024-07-19',
    });
    supabase.memorials.push(memorial);
    supabase.memos.push(memoRow(memorial.id));
    await supabase.signIn();
    await page.goto(`/m/${SLUG}`);
    const string = await openMemos(page);
    const memo = string.locator('[data-memo]');
    await memo.getByRole('button', { name: 'Hide' }).click();
    await expect(page.getByText('The memo is hidden from visitors.')).toBeVisible();
    await expect(memo).toContainText('Hidden');
    expect(supabase.memos[0]!.status).toBe('hidden_by_owner');
    await memo.getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByText('Memo deleted.')).toBeVisible();
    expect(supabase.memos).toEqual([]);
  });

  test('after three memos the recorder says so', async ({ page, supabase }) => {
    const memorial = memorialRow({
      slug: SLUG,
      full_name: 'Rosa Martínez',
      died_date: '2024-07-19',
    });
    supabase.memorials.push(memorial);
    for (const n of [1, 2, 3])
      supabase.memos.push(
        memoRow(memorial.id, {
          id: `00000000-0000-4000-9000-00000000000${n}`,
          author_id: TEST_USER_ID,
        }),
      );
    await supabase.signIn();
    await page.goto(`/m/${SLUG}`);
    const string = await openMemos(page);
    await string.getByRole('button', { name: 'Record a memo' }).click();
    await expect(page.getByRole('dialog', { name: 'Record a memo' })).toContainText(
      'You’ve left 3 memos here, the most for one person.',
    );
  });

  test('the memo string fits on every screen', async ({ page, supabase }) => {
    test.slow();
    const memorial = memorialRow({
      slug: SLUG,
      full_name: 'Rosa Martínez',
      died_date: '2024-07-19',
    });
    supabase.memorials.push(memorial);
    supabase.memos.push(memoRow(memorial.id));
    for (const viewport of TEST_VIEWPORTS) {
      await page.setViewportSize(viewport);
      await page.goto(`/m/${SLUG}`);
      await openMemos(page);
      await expectResponsiveLayout(page);
    }
  });
});
