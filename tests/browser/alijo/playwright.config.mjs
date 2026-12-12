import {defineConfig} from '@playwright/test';
import {fileURLToPath} from 'node:url';
const port=4337,url='http://127.0.0.1:'+port;
export default defineConfig({testDir:'.',testMatch:'alijo.lab.mjs',workers:1,timeout:60000,
  use:{baseURL:url,launchOptions:{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined}},
  webServer:{url:url+'/herramientas/laboratorio-recompensas/',cwd:fileURLToPath(new URL('../../../',import.meta.url)),
    command:'node node_modules/vite/bin/vite.js --host 127.0.0.1 --port '+port+' --strictPort',reuseExistingServer:false}});
