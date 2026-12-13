// Focused final-battle recovery test. Seed only a disposable test profile with a pre-battle save.
// See campaign-full.cjs for the separate full run starting with an empty profile.
const { chromium } = require(process.env.MOONDEATH_PLAYWRIGHT_PATH || 'playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const channel = process.env.MOONDEATH_CHANNEL || 'chrome';

async function beforeKane() {
  const { newProgress, advance, finish, choices, goal } = await import('../../src/story/progress.ts');
  const { parseSave } = await import('../../src/save.ts');
  const run = newProgress();
  for (let i = 0; i < 80 && goal(run) !== 'kane'; i++) {
    const id = goal(run);
    if (id) {
      finish(run, id, choices(run, id).find(o => !o.ally));
      assert.notEqual(goal(run), id);
    } else assert.ok(advance(run));
  }
  assert.equal(goal(run), 'kane');
  assert.equal(run.lastMatch, true);
  assert.deepEqual(run.allies, []);
  const map = JSON.parse(readFileSync('public/assets/maps/death.tmj', 'utf8'));
  const trigger = map.layers.flatMap(l => l.objects || []).find(o => o.name === 'kane');
  run.position = { x: trigger.x + trigger.width / 2, y: trigger.y + trigger.height / 2 };
  run.learned=['rhyme'];
  run.flags.push('guard-3');
  const data = JSON.stringify(run);
  assert.deepEqual(parseSave(data), run);
  return data;
}

async function run() {
  const { preview } = await import('vite');
  const save = await beforeKane();
  const server = await preview({
    build: { outDir: process.env.MOONDEATH_DIST || 'dist' },
    preview: { host: '127.0.0.1', port: 5293, strictPort: false },
  });
  let browser;
  try {
    const url = server.resolvedUrls.local[0];
    browser = await chromium.launch({ channel, headless: true, args: ['--enable-unsafe-swiftshader'] });
    console.log(channel, browser.version());
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce',
      storageState: { cookies: [], origins: [
        { origin: new URL(url).origin, localStorage: [{ name: 'moondeath.garden', value: save }] },
      ] },
    });
    const errors = [];
    page.setDefaultTimeout(12000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text().split('\n')[0]); });
    page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
    const el = s => page.locator(s);
    const click = s => el(s).click();
    const ready = () => el('.battle-result:visible, [data-action="defend"]:enabled:visible').first().waitFor();
    async function dialogue() {
      await el('#conversation[open]').waitFor();
      const lines = [];
      while (await el('#conversation[open]').count()) {
        lines.push(await el('#words').textContent());
        await click('#advance-text');
      }
      return lines.join('');
    }
    async function load(slot) {
      await el(slot).filter({ hasText: '死亡' }).click();
      await el('#hud:visible').waitFor();
      await click('#open-menu');
      assert.match(await el('#keys').textContent(), /最后一根火柴 · 未点燃/);
      await click('#close-journal');
      assert.deepEqual(errors, []);
    }
    async function enter() {
      // The guardian of this arena initiates contact.
      assert.match(await dialogue(), /我要回家/);
    }
    async function ignite(keyboard) {
      await el('[data-encounter="kane"]').waitFor();
      await ready();
      const match = el('[data-action="ignite"]');
      assert.ok(!await match.isVisible());
      await page.keyboard.press('f');
      assert.ok(!await el('.soul-scene').count());
      for (let i = 0; i < 6 && !await match.isVisible(); i++) {
        await click('[data-action="skills"]');
        await click('[data-skill-id="rhyme"]');
        await ready();
      }
      assert.ok(await match.isVisible());
      if (keyboard) await page.keyboard.press('f');
      else await match.click();
      await el('.soul-scene').waitFor({ state: 'attached' });
    }
    try {
      await page.goto(url);
      await load('#continue-game');
      await enter();
      await ignite(true);
      await page.reload();
      await load('#resume-auto');
      console.log('Recovered pre-battle save after refreshing during ignition.');
      await enter();
      await ignite(false);
      await ready();
      for (let turn = 0; turn < 30 && !await el('.battle-result:visible').count(); turn++) {
        assert.ok(!await el('[data-action="ignite"]').isVisible());
        await click('[data-action="defend"]');
        await ready();
      }
      assert.equal(await el('.battle-result h2').innerText(), '失败');
      await click('#return-garden');
      await el('#answer-0').filter({ hasText: '从战前重试' }).click();
      await ignite(true);
      console.log('Restored the story match after defeat and retry.');
      await ready();
      let usedApple = false;
      for (let turn = 0; turn < 25 && !await el('.battle-result:visible').count(); turn++) {
        assert.ok(!await el('[data-action="ignite"]').isVisible());
        const hp = parseInt(await el('.player-card .hp-label').textContent(), 10);
        if (hp <= 35 && !usedApple) {
          await click('[data-action="items"]');
          await click('[data-item-id="gold-apple"]');
          usedApple = true;
        } else {
          await click('[data-action="skills"]');
          const rhyme = el('[data-skill-id="rhyme"]');
          if (await rhyme.isEnabled()) await rhyme.click();
          else {
            await page.keyboard.press('Escape');
            await click('[data-action="attack"]');
          }
        }
        await ready();
      }
      assert.equal(await el('.battle-result h2').innerText(), '胜利');
      await click('#return-garden');
      assert.match(await dialogue(), /癌症已经治愈/);
      await el('#ending:visible').waitFor();
      await click('#end-home');
      await el('#resume-auto').filter({ hasText: '结局' }).click();
      await el('#ending:visible').waitFor();
      assert.match(await el('#ending').innerText(), /归途/);
      await click('#end-home');
      await load('#continue-game');
      console.log('Ending autosave and independent pre-battle manual save both load correctly.');
      assert.deepEqual(errors, []);
    } catch (error) {
      console.error(errors, await el('body').innerText());
      throw error;
    }
  } finally {
    await browser?.close();
    await server.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
