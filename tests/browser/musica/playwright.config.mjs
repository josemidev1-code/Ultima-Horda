import { defineConfig } from '@playwright/test';

const url = 'http://127.0.0.1:4307';
export default defineConfig({
  testDir: '.', testMatch: '**/*.lab.mjs', workers: 1, timeout: 45_000,
  use: {
    baseURL: url, viewport: { width: 760, height: 570 },
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    },
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4307 --strictPort',
    cwd: new URL('../../../', import.meta.url).pathname, url, reuseExistingServer: false,
    env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '' },
  },
});
