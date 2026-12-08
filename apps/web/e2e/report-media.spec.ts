import { expect, memorialRow, test } from './fixtures';

const SLUG = 'rosa-martinez-2024';
const OTHER = '00000000-0000-0000-0000-0000000000b2';
const PHOTO_ID = '00000000-0000-4000-8000-0000000000aa';
const MEMO_ID = '00000000-0000-4000-9000-0000000000aa';

test.use({ reducedMotion: 'reduce' });

test.describe('reporting photos and memos', () => {
  test.beforeEach(({ supabase }) => {
    const memorial = memorialRow({
      slug: SLUG,
      owner_id: OTHER,
      full_name: 'Rosa Martínez',
      died_date: '2024-07-19',
    });
    supabase.memorials.push(memorial);
    supabase.photos.push({
      id: PHOTO_ID,
      memorial_id: memorial.id,
      caption: 'At the lake',
      width: 4,
      height: 3,
      status: 'visible',
      created_at: '2026-12-01T10:00:00Z',
    });
    supabase.memos.push({
      id: MEMO_ID,
      memorial_id: memorial.id,
      author_id: OTHER,
      content_type: 'audio/webm',
      duration_ms: 12_000,
      status: 'visible',
      created_at: '2026-12-01T10:00:00Z',
    });
  });

  test('a signed-in visitor reports a photo and a voice memo', async ({ page, supabase }) => {
    await supabase.signIn();
    await page.goto(`/m/${SLUG}`);

    await page
      .getByRole('button', { name: /^Photos/ })
      .filter({ visible: true })
      .click();
    await page.getByRole('button', { name: 'Photo: At the lake' }).click();
    const viewer = page.getByRole('dialog', { name: 'At the lake' });
    await viewer.getByRole('button', { name: 'Report' }).click();
    await viewer.getByText('Shares someone’s private information').click();
    await viewer
      .getByLabel('Anything else we should know? (optional)')
      .fill('Shows a home address');
    await viewer.getByRole('button', { name: 'Send report' }).click();
    await expect(page.getByText('Thank you. We’ll take a look.')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');

    await page
      .getByRole('button', { name: /^Voice memos/ })
      .filter({ visible: true })
      .click();
    const memo = page.getByRole('dialog', { name: 'Voice memos' }).locator('[data-memo]');
    await memo.getByRole('button', { name: 'Report' }).click();
    const form = page.getByRole('dialog', { name: 'Report this voice memo' });
    await form.getByText('Hurtful, hateful or harassing').click();
    await form.getByRole('button', { name: 'Send report' }).click();
    await expect(page.getByText('Thank you. We’ll take a look.').last()).toBeVisible();

    expect(supabase.reports).toEqual([
      {
        target_type: 'photo',
        target_id: PHOTO_ID,
        reason: 'private',
        details: 'Shows a home address',
      },
      { target_type: 'voice_memo', target_id: MEMO_ID, reason: 'hurtful', details: null },
    ]);
  });

  test('signed out, reporting asks you to sign in', async ({ page }) => {
    await page.goto(`/m/${SLUG}`);
    await page
      .getByRole('button', { name: /^Photos/ })
      .filter({ visible: true })
      .click();
    await page.getByRole('button', { name: 'Photo: At the lake' }).click();
    const viewer = page.getByRole('dialog', { name: 'At the lake' });
    await viewer.getByRole('button', { name: 'Report' }).click();
    await expect(viewer.getByText('Sign in to report a photo')).toBeVisible();
  });

  test('the admin reviews a reported memo and removes it', async ({ page, supabase }) => {
    supabase.isAdmin = true;
    supabase.mediaReportQueue.push({
      target_type: 'voice_memo',
      target_id: MEMO_ID,
      status: 'visible',
      caption: null,
      duration_ms: 12_000,
      created_at: '2026-12-01T10:00:00Z',
      author_id: OTHER,
      author_name: 'Sam',
      author_status: 'active',
      memorial_slug: SLUG,
      memorial_name: 'Rosa Martínez',
      report_count: 2,
      reasons: ['hurtful'],
      details: ['Shouting'],
      first_reported_at: '2026-12-02T10:00:00Z',
    });
    await supabase.signIn();
    await page.goto('/admin/reports');
    const section = page.getByRole('region', { name: 'Reported photos and voice memos' });
    const card = section.locator('[data-media-report]');
    await expect(card).toContainText('2 reports');
    await expect(card).toContainText('Voice memo');
    await expect(card).toContainText('Added by Sam');
    await expect(card).toContainText('“Shouting”');
    await expect(card.locator('audio')).toBeVisible();

    await card.getByText('Remove it', { exact: true }).click();
    await card.getByLabel('Why? (kept in the audit log)').fill('Abusive');
    await card.getByRole('button', { name: 'Save decision' }).click();
    await expect(page.getByText('Removed.', { exact: true })).toBeVisible();
    expect(supabase.mediaDecisions).toEqual([
      { kind: 'voice_memo', target: MEMO_ID, decision: 'remove', reason: 'Abusive' },
    ]);
    await expect(section).toContainText('No reported photos or memos.');
  });
});
