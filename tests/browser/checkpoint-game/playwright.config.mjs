import {defineConfig} from '@playwright/test';
import {fileURLToPath} from 'node:url';
const port=4201,url='http://127.0.0.1:'+port;
export default defineConfig({testDir:'.',testMatch:['checkpoint.lab.mjs','coste.lab.mjs','recibos.lab.mjs','canal.lab.mjs'],workers:1,timeout:30000,
  use:{baseURL:url,launchOptions:{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined}},
  webServer:{url:url+'/tests/browser/checkpoint-game/',cwd:fileURLToPath(new URL('../../../',import.meta.url)),
    command:'node node_modules/vite/bin/vite.js --host 127.0.0.1 --port '+port+' --strictPort',
    env:{VITE_SUPABASE_URL:'',VITE_SUPABASE_ANON_KEY:''},reuseExistingServer:false}});
