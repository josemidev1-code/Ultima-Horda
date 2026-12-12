import { defineConfig } from '@playwright/test';

const url='http://127.0.0.1:4175';
export default defineConfig({
  testDir:'./e2e',
  testMatch:'**/*.e2e.mjs',
  workers:1,
  timeout:75_000,
  use:{
    baseURL:url,
    browserName:'chromium',
    viewport:{width:760,height:570},
    launchOptions:{
      executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
      args:['--use-angle=swiftshader','--enable-unsafe-swiftshader',
        '--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'],
    },
  },
  webServer:{
    command:'npm run build && npm run preview -- --host 127.0.0.1 --port 4175 --strictPort',
    url,
    reuseExistingServer:false,
    env:{VITE_SUPABASE_URL:'',VITE_SUPABASE_ANON_KEY:''},
  },
});
