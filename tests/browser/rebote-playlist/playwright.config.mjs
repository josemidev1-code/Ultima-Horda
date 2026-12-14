import {defineConfig} from '@playwright/test';
import base from '../../../playwright.config.mjs';
import {fileURLToPath} from 'node:url';
const port=4202,url='http://127.0.0.1:'+port;
export default defineConfig({...base,testDir:'.',testMatch:'*.lab.mjs',timeout:120_000,expect:{timeout:25000},use:{...base.use,baseURL:url,viewport:{width:1050,height:800}},
  webServer:{...base.webServer,cwd:fileURLToPath(new URL('../../../',import.meta.url)),url,
    command:'npm run dev -- --host 127.0.0.1 --port '+port+' --strictPort'}});
