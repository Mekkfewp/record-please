// Run against a local preview: E2E_URL=http://127.0.0.1:4173 node e2e/soft-cell.mjs
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = process.env.E2E_URL || 'http://127.0.0.1:4173/';
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const [city, route] of [['tokyo','dave'], ['tokyo','gloria'], ['new-york','dave'], ['new-york','gloria'], ['stockholm','dave'], ['stockholm','gloria']]) {
    const page = await browser.newPage({ viewport: route === 'dave' ? { width: 1280, height: 800 } : { width: 390, height: 844 }, timezoneId: 'Asia/Shanghai' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const click = name => page.getByRole('button', { name, exact: true }).click();
    await page.goto(new URL('?softcell', base).href, { waitUntil: 'domcontentloaded' });
    assert.equal(await page.locator('.sc-shop').getAttribute('data-city'), 'tokyo');
    if (city !== 'tokyo') await page.getByRole('navigation', { name: '选择唱片店' }).getByRole('button', { name: city === 'stockholm' ? /斯德哥尔摩/ : /纽约/ }).click();
    await page.locator('.sc-drawing').evaluate(img => img.decode());
    assert.ok((await page.locator('.sc-drawing').getAttribute('src')).endsWith('/' + city + '.webp'));
    await click('落针，听 Tainted Love');
    await click('收进唱片袋');
    if (route === 'dave') {
      await click('翻封套，看谁在弹合成器');
      assert.equal(await page.locator('h1').innerText(), 'Dave Ball');
      await click('跟着 Dave Ball，听那张 EP');
      assert.equal(await page.locator('h1').innerText(), 'Metro Mr. X');
      await click('沿着制作署名，听 Memorabilia');
    } else {
      await click('请店员放 Gloria Jones 的原版');
      assert.match(await page.locator('.sc-edition').innerText(), /1964/);
      await click('收进唱片袋');
      await click('再听 Gloria 唱一首别的');
      await click('把 1976 重录版放上唱机');
      assert.match(await page.locator('.sc-edition').innerText(), /1976/);
    }
    await click('收进唱片袋');
    await click('带上唱片袋，离店');
    await page.reload({ waitUntil: 'domcontentloaded' });
    assert.equal(await page.locator('h1').innerText(), '你的唱片袋');
    assert.equal(await page.locator('.sc-shop').getAttribute('data-city'), city);
    const links = await page.locator('.sc-list a').evaluateAll(items => items.map(a => a.href));
    const ids = route === 'dave' ? [1440517679,1421042053] : [1440517679,1443920218,690630720];
    assert.deepEqual(links.map(url => Number(new URL(url).pathname.split('/').pop())), ids);
    assert.ok(links.every(url => url.startsWith('https://music.apple.com/cn/song/')));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await click('再进店，走另一条路');
    assert.ok(await page.getByRole('button', { name: '落针，听 Tainted Love' }).isVisible());
    assert.deepEqual(errors, []);
    await page.close();
    console.log(city + ' ' + route + ' route, keep/skip, receipt, refresh and restart passed');
  }
} finally { await browser.close(); }
