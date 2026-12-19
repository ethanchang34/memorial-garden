import base from './playwright.config';

process.env['GOOGLE_BUTTON_E2E'] = '1';
const port = 4180;
export default {
  ...base,
  testMatch: ['**/google-button.spec.ts'],
  use: { ...base.use, baseURL: `http://localhost:${port}` },
  webServer: {
    ...base.webServer,
    command: `VITE_GOOGLE_CLIENT_ID=test-client.apps.googleusercontent.com VITE_UI_PREVIEW=true VITE_SUPABASE_URL=https://test-project.supabase.co VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_test pnpm build && pnpm exec vite preview --port ${port} --strictPort --outDir dist`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
  },
};
