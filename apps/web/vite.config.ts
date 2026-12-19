import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const BUILD_ID = process.env['CF_PAGES_COMMIT_SHA'] ?? String(Date.now());
const GOOGLE_BUTTON_SPIKE =
  process.env['CF_PAGES_BRANCH'] === 'spike/google-button'
    ? '720227041626-2vslgepig0o4nop0khek812r5j5cf77r.apps.googleusercontent.com'
    : process.env['VITE_GOOGLE_CLIENT_ID'];

function versionFile(): Plugin {
  return {
    name: 'version-file',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ id: BUILD_ID }),
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), versionFile()],
  define: {
    __BUILD_ID__: JSON.stringify(BUILD_ID),
    ...(GOOGLE_BUTTON_SPIKE
      ? { 'import.meta.env.VITE_GOOGLE_CLIENT_ID': JSON.stringify(GOOGLE_BUTTON_SPIKE) }
      : {}),
  },
  resolve: { tsconfigPaths: true },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react',
              test: /node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/,
            },
            { name: 'vendor', test: /node_modules[\\/]/ },
          ],
        },
      },
    },
  },
});
