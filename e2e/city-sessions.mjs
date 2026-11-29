// E2E_URL=http://127.0.0.1:4194 node e2e/city-sessions.mjs
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';

const catalog = JSON.parse(readFileSync(new URL('../src/shop/city-recordings.json',import.meta.url)));
const browser = await chromium.launch({channel:'chrome'});
const base = process.env.E2E_URL || 'http://127.0.0.1:4173/';
try {
  for (const path of ['ozawa','oyamada','new-york','stockholm']) {
    const city = ['ozawa','oyamada'].includes(path) ? 'tokyo' : path;
    const page = await browser.newPage({timezoneId:'Asia/Shanghai',viewport:path==='oyamada'||city==='stockholm'?{width:390,height:844}:{width:1280,height:800}});
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    const btn = name=>page.getByRole('button',{name,exact:true}).click();
    const spot = name=>page.locator('[data-spot='+name+']').click();
    const keep = ()=>btn('收进唱片袋');
    const expected = [];
    await page.goto(new URL('?shop='+city,base).href);
    if (city==='tokyo') {
      await btn('试听《Camera Talk》');await keep();expected.push('camera');
      await btn('翻 CD 内页');
      await page.getByRole('button',{name:path==='ozawa'?/小泽健二/:/小山田圭吾/}).click();
      const songs=path==='ozawa'?['lovely','vocal','rap','summer']:['zoom','remix','rap','premier','cracker'];
      for (const [index,song] of songs.entries()) {
        if (index) await spot('clerk');
        if (song==='rap'||song==='cracker') {
          const slots=page.getByRole('group',{name:'双碟试听台'}).getByRole('button');
          await slots.first().click();
          assert.equal(await slots.first().getAttribute('aria-pressed'),'true');
          await slots.last().click();
        }
        await keep();expected.push(song);
      }
      await btn('结账离店');
    } else if (city==='new-york') {
      await btn('蹲下翻箱');await btn('把这张推后');await btn('抽出来，递给店员放');await keep();
      expected.push('creeps');
      await btn('翻到下一张');await btn('抽出来，递给店员放');await keep();
      expected.push('brains');await btn('去门口结账');
    } else {
      await btn('接过顾客的耳机');assert.match(await page.locator('h1').innerText(),/匿名/);
      await btn('请对方揭晓唱片');await keep();expected.push('love');
      await btn('只跟着节拍走');assert.match(await page.locator('h1').innerText(),/匿名/);
      await btn('请对方揭晓唱片');await keep();expected.push('heart');await btn('带走交换歌单');
    }
    await page.reload();
    await page.locator('.sc-receipt').waitFor();
    assert.deepEqual(await page.locator('.sc-list a').evaluateAll(as=>as.map(a=>a.href)),expected.map(id=>catalog[id].cnUrl));
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);
    await page.close();console.log(path,expected.join(' → '),'passed');
  }
} finally {await browser.close();}
