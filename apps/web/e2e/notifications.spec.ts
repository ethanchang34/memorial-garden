import { expect, memorialRow, TEST_USER_ID, test, type NotificationRow } from './fixtures';
import { expectResponsiveLayout } from './responsive';

function notification(overrides: Partial<NotificationRow>): NotificationRow {
  return {
    id: crypto.randomUUID(),
    kind: 'note',
    memorial_slug: 'rosa-martinez-2024',
    memorial_name: 'Rosa Martínez',
    actor_name: 'Maria L.',
    counts: null,
    created_at: '2026-12-09T18:00:00Z',
    read_at: null,
    ...overrides,
  };
}

test.describe('owner notifications', () => {
  test.beforeEach(({ supabase }) => {
    supabase.memorials.push(
      memorialRow({
        slug: 'rosa-martinez-2024',
        owner_id: TEST_USER_ID,
        full_name: 'Rosa Martínez',
        died_date: '2024-07-19',
      }),
    );
  });

  test('a dot on the account menu leads to the list, which marks them read', async ({
    page,
    supabase,
  }) => {
    supabase.notifications = [
      notification({}),
      notification({ kind: 'voice_memo', actor_name: null }),
      notification({ kind: 'flower_message', actor_name: 'Sam P.' }),
      notification({
        kind: 'daily_summary',
        actor_name: null,
        counts: { candles: 3, flowers: 1, incense: 0, cleanings: 1 },
        read_at: '2026-12-09T19:00:00Z',
      }),
    ];
    await supabase.signIn();
    await page.goto('/');
    await expect(page.locator('[data-unread-dot]')).toBeVisible();
    await page.getByRole('button', { name: /Alex C\./ }).click();
    const item = page.getByRole('menuitem', { name: /Notifications/ });
    await expect(item).toContainText('3');
    await item.click();

    await expect(page).toHaveURL(/\/notifications$/);
    const rows = page.locator('[data-notification]');
    await expect(rows).toHaveCount(4);
    await expect(rows.nth(0)).toContainText('Maria L. left a note in Rosa Martínez’s garden');
    await expect(rows.nth(1)).toContainText('Someone left a voice memo in Rosa Martínez’s garden');
    await expect(rows.nth(2)).toContainText(
      'Sam P. placed a flower with a message for Rosa Martínez',
    );
    await expect(rows.nth(3)).toContainText(
      'Today in Rosa Martínez’s garden: 3 candles, 1 flower, the stone was cleaned',
    );
    await expect.poll(() => supabase.notifications.every((row) => row.read_at)).toBe(true);
    await expect(page.locator('[data-unread-dot]')).toHaveCount(0);
    await expectResponsiveLayout(page);

    await rows.nth(0).click();
    await expect(page).toHaveURL(/\/m\/rosa-martinez-2024$/);
  });

  test('with nothing new there is no dot and a calm empty list', async ({ page, supabase }) => {
    await supabase.signIn();
    await page.goto('/notifications');
    await expect(page.getByText('Nothing new yet.', { exact: false })).toBeVisible();
    await expect(page.locator('[data-unread-dot]')).toHaveCount(0);
  });

  test('each kind can be turned on or off in Profile settings', async ({ page, supabase }) => {
    await supabase.signIn();
    await page.goto('/notifications');
    await page.getByRole('link', { name: 'Notification settings' }).click();
    await expect(page).toHaveURL(/\/settings\/profile#notifications$/);
    const notes = page.getByRole('switch', { name: /New notes/ });
    const summary = page.getByRole('switch', { name: /Daily summary/ });
    await expect(notes).toBeChecked();
    await expect(summary).not.toBeChecked();
    await page.getByText('New notes', { exact: true }).click();
    await expect(notes).not.toBeChecked();
    await page.getByText('Daily summary', { exact: true }).click();
    await expect(summary).toBeChecked();
    expect(supabase.profile.notify_notes).toBe(false);
    expect(supabase.profile.notify_daily_summary).toBe(true);
    await expectResponsiveLayout(page);
  });
});
