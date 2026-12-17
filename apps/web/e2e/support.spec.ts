import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { expectResponsiveLayout } from './responsive';
import { TEST_VIEWPORTS } from './viewports';

async function fillContact(page: Page, email: string) {
  await page.getByLabel('Your email').fill(email);
  await page
    .getByLabel('What is it about?')
    .selectOption({ label: 'A garden for my family member' });
  await page.getByLabel('Subject').fill('My grandmother');
  await page.getByLabel('Message').fill('Someone made a garden for her and I would like to help.');
  await page.getByLabel('Link to the garden (optional)').fill('https://example.com/m/rosa');
}

test.describe('contact form', () => {
  test('a visitor sends a message without an account', async ({ page, supabase }) => {
    await page.goto('/contact');
    await fillContact(page, ' rosa.family@example.com ');
    await page.getByRole('button', { name: 'Send message' }).click();

    await expect(page.getByRole('status')).toContainText(
      'We’ll reply to rosa.family@example.com within 2 business days.',
    );
    const paths = supabase.calls.map((call) => call.path);
    expect(paths.indexOf('/auth/v1/signup')).toBeLessThan(
      paths.indexOf('/rest/v1/rpc/submit_support_request'),
    );
    expect(paths).toContain('/auth/v1/signup');
    expect(
      supabase.calls.find((call) => call.path.endsWith('submit_support_request'))?.body,
    ).toEqual({
      email: 'rosa.family@example.com',
      category: 'ownership',
      subject: 'My grandmother',
      message: 'Someone made a garden for her and I would like to help.',
      memorial_link: 'https://example.com/m/rosa',
    });

    await page.getByRole('button', { name: 'Send another message' }).click();
    await expect(page.getByLabel('Subject')).toHaveValue('');
  });

  test('missing fields are explained and nothing is sent', async ({ page, supabase }) => {
    await page.goto('/contact');
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page.getByText('Enter an email address we can reply to.')).toBeVisible();
    await expect(page.getByText('Add a subject of up to 120 characters.')).toBeVisible();
    await expect(page.getByText('Write a message of up to 4000 characters.')).toBeVisible();
    await expect(page.getByLabel('Your email')).toBeFocused();
    await expect(page.getByLabel('Your email')).toHaveAttribute('aria-invalid', 'true');
    expect(supabase.calls.map((call) => call.path)).not.toContain(
      '/rest/v1/rpc/submit_support_request',
    );
  });

  test('a signed-in person starts with their email filled in', async ({ page, supabase }) => {
    await supabase.signIn();
    await page.goto('/contact');
    await expect(page.getByLabel('Your email')).toHaveValue('alex@example.com');
  });

  test('too many messages in an hour asks the person to wait', async ({ page, supabase }) => {
    supabase.supportFailNext = 'support_rate_limit';
    await page.goto('/contact');
    await fillContact(page, 'rosa@example.com');
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page.getByText('You’ve sent a few messages in the last hour.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Send message' })).toBeEnabled();
  });
});

test.describe('help page', () => {
  test('answers open on tap and lead to the contact form', async ({ page }) => {
    await page.goto('/');
    await page
      .getByRole('navigation', { name: 'Site' })
      .getByRole('link', { name: 'Help' })
      .click();
    await expect(page.getByRole('heading', { level: 1, name: 'Help' })).toBeVisible();

    const answer = page.getByText('Open Notes in the garden, tap your note');
    await expect(answer).toBeHidden();
    await page.getByText('How do I change or delete a note I wrote?').click();
    await expect(answer).toBeVisible();

    await page.getByText('Where do the garden sounds come from?').click();
    await expect(page.getByText(/Jonathon Jongsma.*CC BY-SA 4\.0/)).toBeVisible();

    await page.getByRole('main').getByRole('link', { name: 'Contact us' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Contact us' })).toBeVisible();
  });

  test('help and contact fit on every screen', async ({ page }) => {
    test.slow();
    for (const viewport of TEST_VIEWPORTS) {
      await page.setViewportSize(viewport);
      for (const path of ['/help', '/contact']) {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expectResponsiveLayout(page);
      }
    }
  });
});
