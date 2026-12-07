import { expect, memorialRow, noteRow, TEST_USER_ID, test } from './fixtures';
import { expectResponsiveLayout } from './responsive';
import { TEST_VIEWPORTS } from './viewports';

const OTHER = '00000000-0000-0000-0000-0000000000b2';

test.describe('deleting your account', () => {
  test.beforeEach(async ({ supabase }) => {
    await supabase.signIn();
  });

  test('removes the account after a confirmation and signs you out', async ({ page, supabase }) => {
    const shared = memorialRow({
      slug: 'rosa-2024',
      owner_id: TEST_USER_ID,
      status: 'published',
      full_name: 'Rosa',
      died_date: '2024-01-01',
    });
    supabase.memorials.push(
      shared,
      memorialRow({
        slug: 'draft-2024',
        owner_id: TEST_USER_ID,
        status: 'draft',
        full_name: 'Draft',
        died_date: '2024-01-01',
      }),
    );
    supabase.notes.push(noteRow({ memorial_id: shared.id, author_id: TEST_USER_ID, body: 'Mine' }));
    supabase.notes.push(noteRow({ memorial_id: shared.id, author_id: OTHER, body: 'Theirs' }));

    await page.goto('/settings/profile');
    const section = page.getByRole('region', { name: 'Delete your account' });
    await expect(section).toContainText('Gardens you shared stay up for visitors');
    await section.getByRole('button', { name: 'Delete my account' }).click();

    const dialog = page.getByRole('dialog', { name: 'Delete your account?' });
    await expect(dialog).toContainText('This can’t be undone.');
    await dialog.getByRole('button', { name: 'Delete my account' }).click();

    await expect(page.getByText('Your account was deleted.')).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('banner').getByRole('button', { name: 'Sign in' })).toBeVisible();
    expect(supabase.calls.map((call) => call.path)).toContain('/rest/v1/rpc/delete_my_account');
    expect(supabase.memorials.map((item) => [item.slug, item.owner_id])).toEqual([
      ['rosa-2024', null],
    ]);
    expect(supabase.notes.map((note) => note.body)).toEqual(['Theirs']);
  });

  test('keeping the account closes the dialog without deleting anything', async ({
    page,
    supabase,
  }) => {
    await page.goto('/settings/profile');
    await page.getByRole('button', { name: 'Delete my account' }).click();
    await page.getByRole('button', { name: 'Keep my account' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(supabase.calls.map((call) => call.path)).not.toContain('/rest/v1/rpc/delete_my_account');
  });

  test('an admin is told to remove the admin role first', async ({ page, supabase }) => {
    supabase.isAdmin = true;
    await page.goto('/settings/profile');
    await page.getByRole('button', { name: 'Delete my account' }).click();
    await page
      .getByRole('dialog', { name: 'Delete your account?' })
      .getByRole('button', { name: 'Delete my account' })
      .click();
    await expect(
      page.getByText('Admin accounts can’t be deleted here. Remove your admin role first.'),
    ).toBeVisible();
  });

  test('the section fits on every screen', async ({ page }) => {
    test.slow();
    for (const viewport of TEST_VIEWPORTS) {
      await page.setViewportSize(viewport);
      await page.goto('/settings/profile');
      await expect(page.getByRole('button', { name: 'Delete my account' })).toBeVisible();
      await expectResponsiveLayout(page);
    }
  });
});
