import {defineConfig} from '@playwright/test';
import {fileURLToPath} from 'node:url';
const url='http://127.0.0.1:4199';
export default defineConfig({testDir:'.',testMatch:'mandato.lab.mjs',workers:1,timeout:30000,
  use:{baseURL:url,launchOptions:{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined}},
  webServer:{url,command:'node origen.mjs',cwd:fileURLToPath(new URL('.',import.meta.url)),reuseExistingServer:false}});
