import type { Page } from '@playwright/test';
import { expect, memorialRow, test, type SupabaseMock } from './fixtures';

const SLUG = 'rosa-martinez-2024';

test.skip(
  !process.env['GOOGLE_BUTTON_E2E'],
  'needs the build with Google’s button (pnpm exec playwright test -c playwright.google.config.ts)',
);

async function fakeGoogle(page: Page) {
  await page.route('https://accounts.google.com/gsi/client', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `
        window.gsiInits = [];
        window.google = { accounts: { id: {
          initialize(options) { window.gsiInits.push(options); window.gsiOptions = options; },
          renderButton(parent, options) {
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = options.text === 'signin' ? 'Google: Sign in' : 'Google: Sign in with Google';
            button.dataset.shape = options.shape;
            button.style.minHeight = '44px';
            button.style.minWidth = '44px';
            button.onclick = () => window.gsiOptions.callback({ credential: 'fake.google.id-token' });
            parent.replaceChildren(button);
          },
        } } };
      `,
    }),
  );
}

async function sha256Hex(page: Page, value: string) {
  return page.evaluate(async (raw) => {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }, value);
}

test('the header shows Google’s Sign in pill and signs in with its credential', async ({
  page,
  supabase,
}) => {
  await fakeGoogle(page);
  const grants: { body: Record<string, unknown>; auth: string }[] = [];
  await page.route('**/auth/v1/token?grant_type=id_token', async (route) => {
    grants.push({
      body: route.request().postDataJSON() as Record<string, unknown>,
      auth: route.request().headers()['authorization'] ?? '',
    });
    supabase.signedIn = true;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(fakeUserSession()),
    });
  });
  await page.goto('/');
  const header = page.locator('header [data-google-button] button');
  await expect(header).toHaveText('Google: Sign in');
  await expect(header).toHaveAttribute('data-shape', 'pill');
  await header.click();
  await expect.poll(() => grants.length).toBe(1);
  expect(grants[0]!.body).toMatchObject({ provider: 'google', id_token: 'fake.google.id-token' });
  expect(grants[0]!.body['link_identity']).toBeUndefined();
  const sentNonce = String(grants[0]!.body['nonce']);
  const hashed = await page.evaluate(
    () => (window as unknown as { gsiOptions: { nonce: string } }).gsiOptions.nonce,
  );
  expect(await sha256Hex(page, sentNonce)).toBe(hashed);
  await expect(page.getByRole('button', { name: 'Alex C.' })).toBeVisible();
});

test('panels use the full “Sign in with Google” pill', async ({ page }) => {
  await fakeGoogle(page);
  await page.goto('/memorials');
  await expect(page.locator('main [data-google-button] button')).toHaveText(
    'Google: Sign in with Google',
  );
});

test('a visitor’s Google sign-in links to their visitor account', async ({ page, supabase }) => {
  supabase.memorials.push(
    memorialRow({ slug: SLUG, full_name: 'Rosa Martínez', died_date: '2024-07-19' }),
  );
  await fakeGoogle(page);
  const grants: { body: Record<string, unknown>; auth: string }[] = [];
  await page.route('**/auth/v1/token?grant_type=id_token', async (route) => {
    grants.push({
      body: route.request().postDataJSON() as Record<string, unknown>,
      auth: route.request().headers()['authorization'] ?? '',
    });
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(fakeUserSession()),
    });
  });
  await page.goto(`/m/${SLUG}`);
  const light = page.getByRole('button', { name: 'Light a candle' });
  const box = (await light.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(1500);
  await page.mouse.up();
  await expect.poll(() => supabase.visitor).toBe(true);
  await page.locator('header [data-google-button] button').click();
  await expect.poll(() => grants.length).toBe(1);
  expect(grants[0]!.body).toMatchObject({
    provider: 'google',
    id_token: 'fake.google.id-token',
    link_identity: true,
  });
  const visitorToken = grants[0]!.auth.replace(/^Bearer /, '');
  const claims = JSON.parse(Buffer.from(visitorToken.split('.')[1]!, 'base64url').toString()) as {
    is_anonymous: boolean;
  };
  expect(claims.is_anonymous).toBe(true);
});

test('if Google’s script can’t load, our own Sign in button appears', async ({ page }) => {
  await page.route('https://accounts.google.com/gsi/client', (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('header').getByRole('button', { name: 'Sign in' })).toBeVisible();
});

function fakeUserSession() {
  const now = Math.floor(Date.now() / 1000);
  const b64 = (v: unknown) =>
    Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');
  const id = '00000000-0000-4000-8000-000000000001';
  return {
    access_token: [
      b64({ alg: 'HS256', typ: 'JWT' }),
      b64({
        sub: id,
        aud: 'authenticated',
        role: 'authenticated',
        is_anonymous: false,
        exp: now + 3600,
        iat: now,
      }),
      b64('signature'),
    ].join('.'),
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: now + 3600,
    refresh_token: 'test-refresh-token',
    user: {
      id,
      aud: 'authenticated',
      role: 'authenticated',
      is_anonymous: false,
      email: 'alex@example.com',
      app_metadata: { provider: 'google', providers: ['google'] },
      user_metadata: {},
      created_at: new Date(now * 1000).toISOString(),
    },
  };
}

async function signInByToken(page: Page, supabase: SupabaseMock) {
  await page.route('**/auth/v1/token?grant_type=id_token', async (route) => {
    supabase.signedIn = true;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(fakeUserSession()),
    });
  });
}

test('writing a note asks to sign in with Google’s button', async ({ page, supabase }) => {
  supabase.memorials.push(
    memorialRow({ slug: SLUG, full_name: 'Rosa Martínez', died_date: '2024-07-19' }),
  );
  await fakeGoogle(page);
  await page.goto(`/m/${SLUG}`);
  await page
    .getByRole('button', { name: /^Notes( \(\d+\))?$/ })
    .filter({ visible: true })
    .click();
  const string = page.getByRole('dialog', { name: 'Notes' });
  await string.getByRole('button', { name: 'Write a note' }).click();
  const prompt = page.getByRole('dialog', { name: 'Write a note' });
  await expect(prompt.locator('[data-google-button] button')).toHaveText(
    'Google: Sign in with Google',
  );
});

test('Favorite asks to sign in, then saves the favorite', async ({ page, supabase }) => {
  const memorial = memorialRow({
    slug: SLUG,
    full_name: 'Rosa Martínez',
    died_date: '2024-07-19',
  });
  supabase.memorials.push(memorial);
  await fakeGoogle(page);
  await signInByToken(page, supabase);
  await page.goto(`/m/${SLUG}`);
  await page.getByRole('button', { name: 'Favorite' }).click();
  const ask = page.getByRole('dialog', { name: 'Favorite' });
  await expect(ask).toBeVisible();
  await ask.locator('[data-google-button] button').click();
  await expect(ask).toHaveCount(0);
  await expect.poll(() => supabase.favorites).toEqual([memorial.id]);
  await expect(page.getByRole('button', { name: 'Favorite' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});
