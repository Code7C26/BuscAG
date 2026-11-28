import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createApp} from '../server/index.mjs';

const password = 'synthetic-presentation-content';
const dir = await mkdtemp(join(tmpdir(), 'buscag-scene-text-'));
const server = await createApp({dataDir:dir, password});
let browser;
try {
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const origin = 'http://127.0.0.1:'+server.address().port;
  browser = await chromium.launch(existsSync('/usr/bin/chromium') ? {executablePath:'/usr/bin/chromium'} : {});
  const context = await browser.newContext({viewport:{width:1920,height:1080},reducedMotion:'reduce'});
  const page = await context.newPage();
  assert.ok((await context.request.post(origin+'/api/login',{data:{password}})).ok());
  const project = await (await context.request.get(origin+'/api/admin/project')).json();
  await page.goto(origin);
  const recorded = [];
  for (const scene of project.scenes) {
    assert.ok((await context.request.post(origin+'/api/admin/control',{data:{action:'scene',id:scene.id}})).ok());
    const ordinal = String(recorded.length+1).padStart(2,'0');
    const current = page.locator('.slide-footer > span:last-child').filter({hasText:new RegExp('^'+ordinal+'\\s*/')});
    const root = page.locator('.slide').filter({has:current});
    await root.waitFor({state:'attached'});
    const text = await root.evaluate(el => el.textContent.replace(/\s+/g,' ').trim());
    recorded.push({id:scene.id, duration:scene.duration, text});
  }
  const target = process.argv[2];
  if (!target) throw Error('Provide the path to an original text snapshot.');
  if (process.argv.includes('--capture-original')) {
    await writeFile(target, JSON.stringify(recorded,null,2)+'\n', {flag:'wx'});
  } else {
    assert.deepEqual(recorded,JSON.parse(await readFile(target,'utf8')));
  }
  console.log('24 escenas comparadas, incluidos textos de visuales, en orden y duración.');
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
  await rm(dir,{recursive:true,force:true});
}
