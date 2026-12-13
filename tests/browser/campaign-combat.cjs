// Independent BattleScene integration run. Uses the game's Vite server and external Playwright.
const { chromium } = require(process.env.MOONDEATH_PLAYWRIGHT_PATH || 'playwright');
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const path = require('node:path');

const channel = process.env.MOONDEATH_CHANNEL || 'chrome';
const artifacts = process.env.MOONDEATH_ARTIFACT_DIR;
const fixture = `
  import Phaser from 'phaser';
  import { BattleScene } from './scenes/BattleScene.ts';
  import { createCampaignBattle, heroStats } from './combat/campaign.ts';
  import { bosses } from './data/campaign-combat.ts';
  import './style.css';

  class Queue extends Phaser.Scene {
    constructor() { super('Garden'); }
    create() {
      let index = 0;
      const start = () => {
        if (index >= bosses.length) {
          document.querySelector('#app').setAttribute('data-complete', 'yes');
          return;
        }
        const { id } = bosses[index];
        const chapter = Math.max(1, index);
        const weapon = chapter >= 6 ? 'thorn' : chapter >= 5 ? 'coral' : chapter >= 2 ? 'frost' : 'twig';
        const charm = chapter === 7 ? 'glass' : chapter >= 4 ? 'feather' : 'bell';
        const { maxHp, maxMp } = heroStats(chapter, weapon, charm);
        const journey = { hp: maxHp, mp: maxMp, bag: { 'gold-apple': 1 } };
        const options = { chapter, weapon, charm, lastMatch: id === 'kane', allies: id === 'winter' ? ['girl'] : [], flags: [] };
        const battleState = createCampaignBattle(id, journey, options);
        index++;
        this.scene.launch('Battle', { battleState });
        this.scene.sleep();
      };
      this.events.on(Phaser.Scenes.Events.WAKE, start);
      start();
    }
  }
  new Phaser.Game({
    type: Phaser.AUTO, parent: 'game', pixelArt: true, scene: [Queue, BattleScene],
    scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
  });
`;

async function run() {
  const { createServer } = await import('vite');
  const server = await createServer({
    configFile: false, server: { host: '127.0.0.1', port: 5292, strictPort: false, hmr: false, watch: null },
    plugins: [{
      name: 'combat-fixture',
      enforce: 'pre',
      transform(_code, id) { if (id.endsWith('/src/main.ts')) return fixture; },
      transformIndexHtml() {
        return '<!doctype html><html lang="zh"><meta charset="utf-8"><link rel="icon" href="data:,"><main id="app"><div id="game"></div></main><script type="module" src="/src/main.ts"></script>';
      },
    }],
  });
  let browser;
  try {
    await server.listen();
    const origin = server.resolvedUrls.local[0];
    browser = await chromium.launch({ channel, headless: true, args: ['--enable-unsafe-swiftshader'] });
    console.log(channel, browser.version());
    const reducedMotion = process.env.MOONDEATH_MOTION === 'on' ? 'no-preference' : 'reduce';
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion });
    const errors = [];
    page.setDefaultTimeout(9000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text().split('\n')[0].replace(/\?[^ ]+/gu, ''));
    });
    page.on('response', response => { if (response.status() >= 400) errors.push(new URL(response.url()).pathname); });
    const shot = async name => {
      if (artifacts) {
        mkdirSync(artifacts, { recursive: true });
        await page.screenshot({ path: path.join(artifacts, channel + '-' + name + '.png') });
      }
    };
    const ready = () => page.locator('.battle-result:visible, [data-action="defend"]:enabled:visible').first().waitFor();
    try {
      await page.goto(origin);
      for (const id of ['guardian', 'winter', 'wolf', 'greed', 'mermaid', 'hunter', 'faceless', 'kane']) {
        await page.locator('[data-encounter="' + id + '"]').waitFor();
        await ready();
        assert.ok((await page.locator('.move-preview:visible').innerText()).includes('敌方意图'));
        await shot(id);
        assert.deepEqual(errors, []);
        let usedApple = false;
        let lit = 0;
        for (let turn = 1; turn < 35 && !await page.locator('.battle-result:visible').count(); turn++) {
          const hp = parseInt(await page.locator('.player-card .hp-label').textContent(), 10);
          const reflecting = (await page.locator('.enemy-card .status-list').textContent()).includes('反射');
          if (await page.locator('[data-action="ignite"]:visible').count()) {
            await shot('dark');
            await page.keyboard.press('f');
            await page.locator('.soul-scene').waitFor({ state: 'attached' });
            if (reducedMotion === 'no-preference') await page.waitForTimeout(2600);
            await shot('spirit');
            lit++;
          } else if (hp <= 35 && !usedApple) {
            await page.locator('[data-action="items"]').click();
            await page.locator('[data-item-id="gold-apple"]').click();
            usedApple = true;
          } else {
            const blocked = await page.locator('[data-action="attack"]').isDisabled();
            await page.locator('[data-action="skills"]').click();
            const rhyme = page.locator('[data-skill-id="rhyme"]');
            const mirror = page.locator('[data-skill-id="mirror"]');
            if (await rhyme.isEnabled() && !reflecting) await rhyme.click();
            else if (blocked && await mirror.isEnabled()) await mirror.click();
            else {
              await page.keyboard.press('Escape');
              await page.keyboard.press(blocked ? '2' : '1');
            }
          }
          await ready();
        }
        const result = await page.locator('.battle-result:visible h2').innerText();
        assert.equal(result, id === 'guardian' ? '围巾垂落' : '胜利');
        assert.equal(lit, id === 'kane' ? 1 : 0);
        console.log(id, result, await page.locator('.final-hp').innerText());
        await page.locator('#return-garden').click();
      }
      await page.locator('#app[data-complete="yes"]').waitFor();
      assert.deepEqual(errors, []);
    } catch (error) {
      await shot('failure');
      throw error;
    }
  } finally {
    await browser?.close();
    await server.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
