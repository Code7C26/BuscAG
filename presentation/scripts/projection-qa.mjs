import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {mkdir, mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {PNG} from 'pngjs';
import jsQR from 'jsqr';
import {createApp} from '../server/index.mjs';
import {service} from '../tests/helpers/voting-fixture.mjs';

const dataDir = await mkdtemp(join(tmpdir(),'buscag-projection-'));
const out = resolve(process.env.BUSCAG_PROJECTION_QA || 'generated/projection');
await mkdir(out,{recursive:true});
const password = 'synthetic-projection-password';
const fixture = await service();
const server = await createApp({dataDir,password,votingTransport:fixture.transport});
const records = [], codes = [], failures = [];
let browser;

function readQR(bytes) {
  const img = PNG.sync.read(bytes);
  return jsQR(new Uint8ClampedArray(img.data),img.width,img.height)?.data;
}
try {
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const origin = 'http://127.0.0.1:'+server.address().port;
  browser = await chromium.launch(existsSync('/usr/bin/chromium') ? {executablePath:'/usr/bin/chromium'} : {});
  const admin = await browser.newContext();
  const context = await browser.newContext({viewport:{width:1920,height:1080}});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400 && /\/(assets|brand|film|captures|sounds)\//.test(r.url())) errors.push(r.url());});
  await context.route('**/*',route => new URL(route.request().url()).origin === origin || route.request().url().startsWith('data:')
    ? route.continue() : route.abort());
  assert.ok((await admin.request.post(origin+'/api/login',{data:{password}})).ok());
  const project = await (await admin.request.get(origin+'/api/admin/project')).json();
  const control = async data=>assert.ok((await admin.request.post(origin+'/api/admin/control',{data})).ok(),JSON.stringify(data));
  const select = async i=>{
    await control({action:'scene',id:project.scenes[i].id});
    const slide = page.locator(`.slide[data-scene-id="${project.scenes[i].id}"]`);
    await slide.waitFor({state:'attached'});
    await slide.locator('.slide-body').evaluate(el=>Promise.allSettled(el.getAnimations().map(a=>a.finished)));
    return slide;
  };
  await page.goto(origin);
  await page.getByRole('button',{name:'Entrar en presentación'}).click();
  await page.evaluate(()=>document.fullscreenElement && document.exitFullscreen());
  await page.evaluate(()=>document.fonts.ready);

  async function measure(slide, name, screenWidth) {
    const data = await slide.evaluate(root => {
      const stage = root.getBoundingClientRect();
      const body = root.querySelector('.slide-body').getBoundingClientRect();
      const tree = document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
      const outside = [], small = [];
      let n = 0;
      while (tree.nextNode()) {
        const node = tree.currentNode;
        const value = node.textContent.trim();
        const el = node.parentElement;
        if (!value || el.matches('script,style') || (el.checkVisibility && !el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))) continue;
        const range = new Range();
        range.selectNodeContents(node);
        const rect = range.getBoundingClientRect();
        if (!rect.width || !rect.height) continue;
        n++;
        const px = parseFloat(getComputedStyle(el).fontSize) * (el instanceof SVGElement ? Math.hypot(el.getScreenCTM().a,el.getScreenCTM().b) : 1);
        if (px * 1920 / stage.width < 35.8) small.push([value,Math.round(px*1920/stage.width)]);
        if (rect.left < stage.left+7 || rect.right > stage.right-7 || rect.top < stage.top+7 || rect.bottom > stage.bottom-7)
          outside.push([value,Math.round(rect.left),Math.round(rect.top),Math.round(rect.right),Math.round(rect.bottom)]);
      }
      const overlap = [];
      const intersect = (a,b)=>a && b && Math.min(a.right,b.right)-Math.max(a.left,b.left)>4 &&
        Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>4;
      for (const [a,b] of [
        ['.slide-copy','.qr'],['.poll-results','.qr'],['.slide-copy','.poll-results'],
        ['.capture-label','.slide-copy'],['.slide-copy','.finale-symbol']
      ]) if(intersect(root.querySelector(a)?.getBoundingClientRect(),root.querySelector(b)?.getBoundingClientRect())) overlap.push([a,b]);
      return {width:stage.width,height:stage.height,bodyHeight:body.height,visibleTextNodes:n,small,outside,overlap};
    });
    assert.equal(Math.round(data.width),screenWidth);
    const target = join(out,name+'.png');
    await page.screenshot({path:target,animations:'allow'});
    records.push({name,...data});
    if (data.outside.length || data.small.length || data.overlap.length) failures.push(name);
  }

  for (const [width,height] of [[1920,1080],[1280,720]]) {
    await page.setViewportSize({width,height});
    for (let i=0;i<project.scenes.length;i++) {
      const slide = await select(i);
      const settle = i===0 ? 1780 : width===1920 && [1,2,17,21,23].includes(i) ? 1480 : 770;
      await page.waitForTimeout(settle);
      await measure(slide,`${width}-${String(i+1).padStart(2,'0')}`,width);
    }
  }
  await page.setViewportSize({width:1920,height:1080});
  const setup = await admin.request.put(origin+'/api/admin/voting',{data:{origin:'https://votes.example.org',adminKey:'synthetic-worker-admin-key-32-characters-minimum'}});
  assert.ok(setup.ok());
  await control({action:'rehearsal',value:false});
  for (const [i,id] of [[3,'search'],[6,'object']]) {
    const slide = await select(i);
    const image = slide.locator('.poll-join .qr img');
    await image.waitFor();
    await page.waitForTimeout(650);
    await measure(slide,`1920-qr-${id}`,1920);
    const payload = readQR(await image.screenshot());
    assert.equal(payload,`https://votes.example.org/vote?poll=${id}`);
    const box = await image.boundingBox();
    assert.ok(box.height >= .72*1080 && box.height <= .80*1080);
    await page.waitForTimeout(400);
    assert.deepEqual(await image.boundingBox(),box);
    codes.push({id,payload,height:box.height,unchanged:true});
  }
  for (const [i,url] of [[20,project.links.web],[22,project.links.github],[23,null]]) {
    const slide = await select(i);
    const visible = slide.locator('.qr > img');
    assert.equal(await visible.count(),url ? 1 : 0);
    if (!url) continue;
    const before = await visible.boundingBox();
    assert.ok(before.height >= .72*1080 && before.height <= .80*1080);
    assert.equal(readQR(await visible.screenshot()),url);
    await page.waitForTimeout(350);
    assert.deepEqual(await visible.boundingBox(),before);
    codes.push({scene:i+1,payload:url,height:before.height,unchanged:true});
  }
  assert.equal(new Set(codes.map(({payload})=>payload)).size,codes.length);
  const devtools = await context.newCDPSession(page);
  await devtools.send('Emulation.setCPUThrottlingRate',{rate:3});
  await select(11);
  const throttled = await page.evaluate(() => new Promise(resolve => {
    const intervals = [];
    let last;
    const mark = now => {
      if (last !== undefined) intervals.push(now-last);
      last = now;
      if (intervals.length<60) requestAnimationFrame(mark);
      else resolve({cpuSlowdown:3,p95FrameMs:intervals.sort((a,b)=>a-b)[56]});
    };
    requestAnimationFrame(mark);
  }));
  assert.deepEqual(errors,[]);
  await writeFile(join(out,'projection-report.json'), JSON.stringify({records,codes,failures,throttled},null,2)+'\n');
  if (process.env.BUSCAG_ENFORCE_PROJECTION==='1') assert.deepEqual(failures,[]);
  console.log(`${records.length} encuadres, ${codes.length} QR, hallazgos: ${failures.join(', ')}`);
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
  fixture.close();
  await rm(dataDir,{recursive:true,force:true});
}
