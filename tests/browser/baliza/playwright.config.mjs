import {defineConfig} from '@playwright/test';
import base from '../../../playwright.config.mjs';
import {fileURLToPath} from 'node:url';
const port=4199,url='http://127.0.0.1:'+port;
export default defineConfig({...base,testDir:'.',testMatch:'baliza.lab.mjs',use:{...base.use,baseURL:url},
  webServer:{...base.webServer,cwd:fileURLToPath(new URL('../../../',import.meta.url)),url,
    command:'npm run dev -- --host 127.0.0.1 --port '+port+' --strictPort'}});
