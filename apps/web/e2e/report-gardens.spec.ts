import { expect, memorialRow, TEST_USER_ID, test } from './fixtures';
import { expectResponsiveLayout } from './responsive';
import { TEST_VIEWPORTS } from './viewports';

const SLUG = 'rosa-martinez-2024';
const OTHER = '00000000-0000-4000-8000-0000000000b1';

test.use({ reducedMotion: 'reduce' });

test('a member reports a whole garden', async ({ page, supabase }) => {
  const memorial = memorialRow({
    slug: SLUG,
    full_name: 'Rosa Martínez',
    died_date: '2024-07-19',
    owner_id: OTHER,
  });
  supabase.memorials.push(memorial);
  await supabase.signIn();
  await page.goto(`/m/${SLUG}`);
  await page.getByRole('button', { name: 'Report this garden' }).click();
  const dialog = page.getByRole('dialog', { name: 'Report this garden' });
  await expect(dialog.getByText('Not about this person', { exact: true })).toHaveCount(0);
  await expect(dialog.getByText('What would you like to report?')).toHaveCount(0);
  await dialog
    .getByText('Fake, a joke, or about someone who is still alive', { exact: true })
    .click();
  await dialog.getByLabel('Anything else we should know? (optional)').fill('She is my neighbour.');
  await dialog.getByRole('button', { name: 'Send report' }).click();
  await expect(page.getByText('Thank you. We’ll take a look.')).toBeVisible();
  await expect(dialog).toBeHidden();
  expect(supabase.reports).toEqual([
    {
      target_type: 'memorial',
      target_id: memorial.id,
      reason: 'fake',
      details: 'She is my neighbour.',
    },
  ]);
});

test('visitors are asked to sign in to report a garden, and owners cannot report their own', async ({
  page,
  supabase,
}) => {
  supabase.memorials.push(
    memorialRow({
      slug: SLUG,
      full_name: 'Rosa Martínez',
      died_date: '2024-07-19',
      owner_id: OTHER,
    }),
  );
  await page.goto(`/m/${SLUG}`);
  await page.getByRole('button', { name: 'Report this garden' }).click();
  await expect(page.getByText('Sign in to report a garden', { exact: false })).toBeVisible();

  supabase.memorials[0]!.owner_id = TEST_USER_ID;
  await supabase.signIn();
  await page.goto(`/m/${SLUG}`);
  await expect(page.getByRole('heading', { level: 1, name: 'Rosa Martínez' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Report this garden' })).toHaveCount(0);
});

test('the owner of a taken-down garden is told why and how to get in touch', async ({
  page,
  supabase,
}) => {
  supabase.memorials.push(
    memorialRow({
      slug: SLUG,
      full_name: 'Rosa Martínez',
      died_date: '2024-07-19',
      owner_id: TEST_USER_ID,
      status: 'removed',
    }),
  );
  await supabase.signIn();
  await page.goto(`/m/${SLUG}`);
  const notice = page.locator('[data-removed-notice]');
  await expect(notice).toContainText('This garden was taken down after a report');
  await expect(notice.getByRole('link', { name: 'Contact us' })).toHaveAttribute(
    'href',
    '/contact',
  );
  await expect(page.getByRole('link', { name: 'Edit' })).toHaveCount(0);
});

test('the admin takes down a reported garden and resets a reported name', async ({
  page,
  supabase,
}, testInfo) => {
  supabase.isAdmin = true;
  supabase.memorialReportQueue = [
    {
      memorial_id: '00000000-0000-4000-a000-00000000cc01',
      memorial_slug: SLUG,
      memorial_name: 'Rosa Martínez',
      epitaph: 'Forever in our hearts',
      status: 'published',
      created_at: '2026-11-10T12:00:00Z',
      owner_id: OTHER,
      owner_name: 'Wren W.',
      owner_status: 'active',
      report_count: 2,
      reasons: ['fake'],
      details: ['She is alive.'],
      first_reported_at: '2026-11-11T12:00:00Z',
    },
  ];
  supabase.nameReportQueue = [
    {
      profile_id: OTHER,
      display_name: 'Rude Name',
      status: 'active',
      report_count: 1,
      reasons: ['hurtful'],
      details: [],
      first_reported_at: '2026-11-11T12:00:00Z',
    },
  ];
  await supabase.signIn();
  await page.goto('/admin/reports');

  const garden = page.locator('[data-memorial-report="00000000-0000-4000-a000-00000000cc01"]');
  await expect(garden).toContainText('2 reports');
  await expect(garden).toContainText('Made by Wren W.');
  await expect(garden).toContainText('Forever in our hearts');
  await expect(garden).toContainText('Fake, a joke, or about someone who is still alive');
  await expect(garden).toContainText('“She is alive.”');
  await expect(garden.getByRole('link', { name: 'Open Rosa Martínez’s garden' })).toHaveAttribute(
    'href',
    `/m/${SLUG}`,
  );

  const name = page.locator(`[data-name-report="${OTHER}"]`);
  await expect(name).toContainText('Rude Name');
  await expect(name).toContainText('Hurtful, hateful or harassing');
  if (process.env['GARDEN_SHOTS'])
    await page.screenshot({ path: testInfo.outputPath('admin-gardens-names.png'), fullPage: true });

  await garden.getByText('Take the garden down', { exact: true }).click();
  await garden.getByLabel('Why? (kept in the audit log)').fill('Fake garden');
  await garden.getByRole('button', { name: 'Save decision' }).click();
  await expect(page.getByText('Garden taken down.')).toBeVisible();
  await expect(garden).toHaveCount(0);
  await expect(page.getByText('No reported gardens.')).toBeVisible();

  await name.getByText('Reset the name to “Member”', { exact: true }).click();
  await name.getByLabel('Why? (kept in the audit log)').fill('Slur');
  await name.getByRole('button', { name: 'Save decision' }).click();
  await expect(page.getByText('Name reset to “Member”.')).toBeVisible();
  await expect(page.getByText('No reported names.')).toBeVisible();

  expect(supabase.otherDecisions).toEqual([
    {
      rpc: 'admin_resolve_memorial_reports',
      target: '00000000-0000-4000-a000-00000000cc01',
      decision: 'remove',
      reason: 'Fake garden',
    },
    { rpc: 'admin_resolve_name_reports', target: OTHER, decision: 'remove', reason: 'Slur' },
  ]);
});

for (const viewport of TEST_VIEWPORTS) {
  test(`the garden report dialog fits at ${viewport.name}`, async ({ page, supabase }) => {
    supabase.memorials.push(
      memorialRow({
        slug: SLUG,
        full_name: 'Rosa Martínez',
        died_date: '2024-07-19',
        owner_id: OTHER,
      }),
    );
    await supabase.signIn();
    await page.setViewportSize(viewport);
    await page.goto(`/m/${SLUG}`);
    await page.getByRole('button', { name: 'Report this garden' }).click();
    await expect(page.getByRole('dialog', { name: 'Report this garden' })).toBeVisible();
    await expectResponsiveLayout(page);
  });
}
