import {defineConfig} from '@playwright/test';
import base from '../../../playwright.config.mjs';
import {fileURLToPath} from 'node:url';
const port=4197,url='http://127.0.0.1:'+port;
export default defineConfig({...base,testDir:'.',testMatch:'rebote.lab.mjs',timeout:120_000,
  use:{...base.use,baseURL:url,viewport:{width:560,height:420}},
  webServer:{...base.webServer,cwd:fileURLToPath(new URL('../../../',import.meta.url)),url,
    command:'npm run build && npm run preview -- --host 127.0.0.1 --port '+port+' --strictPort'}});
