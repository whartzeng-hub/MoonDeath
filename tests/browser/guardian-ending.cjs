// Guardian defeat and recovery on the production build. Start with low HP to shorten the guard loop.
const { chromium } = require(process.env.MOONDEATH_PLAYWRIGHT_PATH || 'playwright');
const { readFileSync } = require('node:fs');
const assert = require('node:assert/strict');

async function run() {
  const { newProgress, advance, finish, goal } = await import('../../src/story/progress.ts');
  const { parseSave } = await import('../../src/save.ts');
  const { preview } = await import('vite');
  const progress = newProgress();
  finish(progress, 'old-well');
  assert.ok(advance(progress));
  finish(progress, 'bakery');
  assert.equal(goal(progress), 'guardian');
  const map = JSON.parse(readFileSync('dist/assets/maps/winter.tmj', 'utf8'));
  const area = map.layers.flatMap(l => l.objects || []).find(o => o.name === 'guardian');
  progress.position = { x: area.x + area.width / 2, y: area.y + area.height / 2 };
  progress.journey.hp = 6;
  const value = JSON.stringify(progress);
  assert.deepEqual(parseSave(value), progress);
  const channel = process.env.MOONDEATH_CHANNEL || 'chrome';
  const server = await preview({ preview: { host:'127.0.0.1', port:5294, strictPort:false } });
  let browser;
  try {
    const url = server.resolvedUrls.local[0];
    browser = await chromium.launch({ channel, headless:true, args:['--enable-unsafe-swiftshader'] });
    console.log(channel, browser.version());
    const page = await browser.newPage({
      viewport:{width:1280, height:800}, reducedMotion:'reduce',
      storageState:{cookies:[], origins:[{origin:new URL(url).origin, localStorage:[{name:'moondeath.garden', value}]}]},
    });
    const errors = [];
    page.setDefaultTimeout(10000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
    const el = s => page.locator(s);
    const click = s => el(s).click();
    const ready = () => el('.battle-result:visible, [data-action="defend"]:enabled:visible').first().waitFor();
    const result = el('.battle-result:visible h2');
    async function readLines() {
      await el('#conversation[open]').waitFor();
      const lines = [];
      while (await el('#conversation[open]').count()) {
        lines.push(await el('#words').innerText());
        await click('#advance-text');
      }
      return lines.join('');
    }
    async function enter() {
      await el('#objective[data-goal="guardian"]').waitFor();
      await click('#interaction-prompt[data-event="guardian"]');
      assert.match(await readLines(), /别再走近/);
      await el('[data-encounter="guardian"]').waitFor();
      await ready();
      assert.equal(await el('.enemy-card .hp-label').textContent(), '68 / 68 HP');
    }
    try {
      await page.goto(url);
      await click('#continue-game');
      await enter();
      let turns = 0;
      while (!await result.count() && turns < 20) {
        await click('[data-action="defend"]');
        await ready();
        turns++;
      }
      assert.equal(await result.innerText(), '失败');
      assert.equal(await el('.enemy-card .hp-label').textContent(), '68 / 68 HP');
      await click('#return-garden');
      await el('#answer-1').waitFor();
      assert.match(await el('#words').innerText(), /坏结局 · 雪下的脚印/);
      console.log(turns, 'defenses, guardian bad ending');
      await el('#answer-1').filter({hasText:'回到探索'}).click();
      await click('#open-menu');
      assert.match(await el('#journal').innerText(), /独自旅行/);
      await click('#close-journal');
      await enter();
      assert.equal(await el('.player-card .hp-label').textContent(), '72 / 72 HP');
      for (let i = 0; i < 4 && !await result.count(); i++) {
        await click('[data-action="skills"]');
        await click('[data-skill-id="rhyme"]');
        await ready();
      }
      assert.equal(await result.innerText(), '围巾垂落');
      assert.equal(await el('.enemy-card .hp-label').textContent(), '34 / 68 HP');
      await click('#return-garden');
      assert.match(await readLines(), /我可以牵一下你的手吗/);
      await el('#objective[data-goal="lamp"]').waitFor();
      assert.match(await el('#vitals').textContent(), /火柴 Ⅰ{4}/);
      await click('#open-menu');
      assert.match(await el('#journal').innerText(), /同行\s+卖火柴的小女孩/);
      assert.deepEqual(errors, []);
      console.log('Returned to exploration, won truce at 34/68 HP and recruited the girl.');
    } catch (e) {
      console.error(errors, await el('body').innerText());
      throw e;
    }
  } finally {
    await browser?.close();
    await server.close();
  }
}

run().catch(e => { console.error(e); process.exitCode = 1; });
