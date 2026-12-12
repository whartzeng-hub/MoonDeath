// Run against npm run dev. Playwright may be supplied outside the game's dependencies.
const { chromium } = require(process.env.MOONDEATH_PLAYWRIGHT_PATH || 'playwright');
const assert = require('node:assert/strict');
const { mkdirSync, writeFileSync } = require('node:fs');
const path = require('node:path');

const url = process.env.MOONDEATH_TEST_URL || 'http://127.0.0.1:5193';
const artifactDir = process.env.MOONDEATH_ARTIFACT_DIR;
const results = [];
const record = result => { results.push(result); console.log('PASS', result.case); };

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.MOONDEATH_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--enable-webgl'],
  });
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(15000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  // Expose the scene for read-only position checks; all actions use game buttons/keys.
  await page.route('**/src/main.ts*', async route => {
    const response = await route.fetch();
    const body = await response.text();
    assert.ok(body.includes('const game = new'));
    await route.fulfill({ response, body: body.replace('const game = new', 'const game = window.observedGame = new') });
  });
  const click = selector => page.locator(selector).click();
  const logs = () => page.locator('.battle-log li').allTextContents();
  const ready = () => page.waitForFunction(() => !document.querySelector('.battle-result').hidden || !document.querySelector('[data-action=attack]').disabled);
  const resources = () => page.locator('#journey-resources').innerText();
  const position = () => page.evaluate(() => {
    const scene = window.observedGame.scene.getScene('Garden');
    return [scene.player.x, scene.player.y, scene.player.facing, scene.cameras.main.scrollX, scene.cameras.main.scrollY]
      .map(value => typeof value === 'number' ? Math.round(value) : value);
  });
  async function fresh() {
    await page.goto(url);
    await click('#start-game');
    await page.locator('#hud:visible').waitFor();
    await page.waitForFunction(() => Boolean(window.observedGame?.scene.getScene('Garden')?.player));
    await page.waitForTimeout(600);
    await click('#open-menu');
  }
  async function enter(id) {
    if (id === 'practice') await click('#start-battle');
    else { await page.selectOption('#encounter-choice', id); await click('#enter-encounter'); }
    await page.locator('#battle-ui').waitFor();
    await ready();
  }
  async function act(action, id) {
    if (action === 'skill' || action === 'item') {
      await click(`[data-action=${action === 'skill' ? 'skills' : 'items'}]`);
      await click(`[data-${action}-id=${id}]`);
    } else await click(`[data-action=${action}]`);
    await ready();
  }
  async function finish(strategy = 'attack') {
    for (let turn = 0; turn < 45 && !(await page.locator('.battle-result').isVisible()); turn++) await act(strategy);
    await page.locator('.battle-result:visible').waitFor();
  }
  async function returnToGarden(before) {
    await click('#return-garden');
    await page.locator('#hud:visible').waitFor();
    await page.waitForTimeout(200);
    assert.deepEqual(await position(), before);
    await click('#open-menu');
    assert.equal(await page.locator('#battle-ui').count(), 0);
  }
  async function screenshot(name) {
    if (artifactDir) {
      mkdirSync(artifactDir, { recursive: true });
      await page.screenshot({ path: path.join(artifactDir, name + '.png') });
    }
  }
  try {
    console.log('Chrome', browser.version());
    await fresh();
    const prayerPosition = await position();
    await enter('forest-path');
    await act('skill', 'prayer');
    assert.ok((await logs()).includes('月下祷告：0 MP（净变化，18 → 18）'));
    await act('skill', 'kiss');
    await act('skill', 'thread');
    assert.equal(await page.locator('.player-card .fighter-uses').innerText(), 'MP 8 / 18');
    // Capture every displayed MP event to verify the payment still precedes recovery.
    await page.evaluate(() => {
      window.mpFrames = [];
      const card = document.querySelector('.player-card .fighter-uses');
      window.mpObserver = new MutationObserver(() => window.mpFrames.push(card.textContent));
      window.mpObserver.observe(card, { childList: true, subtree: true, characterData: true });
    });
    await act('skill', 'prayer');
    const prayerLogs = await logs();
    assert.ok(prayerLogs.includes('旅人 MP 8 → 5'));
    assert.ok(prayerLogs.includes('旅人 MP 5 → 12'));
    assert.ok(prayerLogs.includes('月下祷告：+4 MP（净变化，8 → 12）'));
    const frames = await page.evaluate(() => { window.mpObserver.disconnect(); return window.mpFrames; });
    assert.ok(frames.includes('MP 5 / 18'));
    assert.ok(frames.includes('MP 12 / 18'));
    await screenshot('m35-prayer');
    await finish();
    assert.equal(await page.locator('.battle-result h2').innerText(), '胜利');
    await returnToGarden(prayerPosition);
    record({ case: 'prayer', net: [0, 4], orderedMp: [8, 5, 12], passed: true });

    for (const [item, expectedHp, protection] of [['tin-heart', 63, '减伤'], ['brick', 64, '砖墙'], ['mirror-shard', 64, '反射']]) {
      await fresh();
      await click('#collect-supplies');
      const before = await position();
      await enter('seamstress');
      await act('item', item);
      assert.match(await page.locator('.enemy-card .status-list').innerText(), /防御/);
      const previousLength = (await logs()).length;
      await act('attack');
      const newLogs = (await logs()).slice(previousLength);
      assert.ok(newLogs.includes('缝声鸦从翅下弹出一枚回针'));
      assert.equal(await page.locator('.player-card .hp-label').innerText(), `${expectedHp} / 64 HP`);
      if (item === 'tin-heart') assert.ok(newLogs.some(line => line.includes('旅人受到伤害，损失 1 HP')));
      else {
        assert.ok(newLogs.some(line => line.includes(protection)));
        assert.ok(!(await page.locator('.player-card .status-list').innerText()).includes(protection));
      }
      await screenshot('m35-counter-' + item);
      await finish();
      assert.equal(await page.locator('.battle-result h2').innerText(), '胜利');
      await returnToGarden(before);
      record({ case: 'counter-' + item, hpAfterCounter: expectedHp, passed: true });
    }

    await fresh();
    await click('#collect-supplies');
    for (const lit of [true, false]) {
      if (!lit) await click('#garden-rest');
      const before = await position();
      await enter('wick');
      let matchUsed = false;
      const turns = [];
      for (let turn = 0; turn < 30 && !(await page.locator('.battle-result').isVisible()); turn++) {
        const round = Number((await page.locator('.battle-turn').innerText()).match(/\d+/)[0]);
        const dark = await page.locator('.dark-stage').count();
        const illuminated = await page.locator('.match-lit').count();
        let action = 'attack';
        if (lit && dark && !matchUsed) { action = 'match'; matchUsed = true; }
        else if (dark && round % 3 && !illuminated) action = 'defend';
        turns.push([round, action]);
        await act(action === 'match' ? 'item' : action, 'match');
      }
      assert.equal(await page.locator('.battle-result h2').innerText(), '胜利');
      assert.equal(turns.at(-1)[0], lit ? 6 : 9);
      const battleLogs = await logs();
      assert.equal(battleLogs.filter(line => line.includes('火柴点燃')).length, lit ? 1 : 0);
      if (lit) assert.ok(battleLogs.some(line => line.includes('火柴熄灭')));
      const final = await page.locator('.final-hp').innerText();
      assert.match(final, lit ? /旅人 34 HP/ : /旅人 16 HP/);
      await screenshot(lit ? 'm35-boss-lit' : 'm35-boss-unlit');
      await returnToGarden(before);
      assert.match(await resources(), /火柴 0/);
      record({ case: lit ? 'boss-lit' : 'boss-zero-matches', turns, final, passed: true });
    }
    const inheritedPosition = await position();
    await enter('forest-path');
    assert.equal(await page.locator('.player-card .hp-label').innerText(), '16 / 64 HP');
    await act('skill', 'mirror');
    await finish();
    assert.equal(await page.locator('.battle-result h2').innerText(), '胜利');
    await returnToGarden(inheritedPosition);
    record({ case: 'journey-inheritance', passed: true });

    await click('#garden-rest');
    const lossPosition = await position();
    await enter('wick');
    await finish('defend');
    assert.equal(await page.locator('.battle-result h2').innerText(), '失败');
    assert.equal((await logs()).filter(line => line.includes('不灭的烛火 · 消耗 1')).length, 1);
    await returnToGarden(lossPosition);
    assert.ok(await page.locator('#enter-encounter').isDisabled());
    await click('#garden-rest');
    assert.ok(await page.locator('#enter-encounter').isEnabled());
    const rested = await resources();
    for (const strategy of ['attack', 'defend', 'skills']) {
      const before = await position();
      await enter('practice');
      for (let turn = 0; turn < 15 && !(await page.locator('.battle-result').isVisible()); turn++) {
        if (strategy === 'skills' && turn < 3) await act('skill', ['poison', 'fear', 'freeze'][turn]);
        else if (turn === 0) {
          await page.locator(`[data-action=${strategy}]`).focus();
          await page.keyboard.press('Enter');
          await ready();
        } else await act(strategy === 'defend' ? 'defend' : 'attack');
      }
      assert.equal(await page.locator('.battle-result h2').innerText(), strategy === 'defend' ? '失败' : '胜利');
      const round = Number((await page.locator('.battle-turn').innerText()).match(/\d+/)[0]);
      assert.equal(round, { attack: 5, defend: 10, skills: 6 }[strategy]);
      await returnToGarden(before);
      assert.equal(await resources(), rested);
      record({ case: 'm2-' + strategy, round, passed: true });
    }
    record({ case: 'candle-defeat-rest', passed: true });
    await click('#close-journal');
    // Let the dialog's queued close handler finish resetting keys before holding one.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const start = await position();
    await page.keyboard.down('ArrowLeft');
    await page.waitForTimeout(350);
    await page.keyboard.up('ArrowLeft');
    assert.notEqual((await position())[0], start[0]);
    await page.keyboard.press('Escape');
    assert.ok(await page.locator('#journal').isVisible());
    await page.keyboard.press('Escape');
    assert.ok(!(await page.locator('#journal').isVisible()));
    record({ case: 'garden-movement-and-journal', passed: true });
    assert.deepEqual(errors, []);
    const report = { browser: browser.version(), viewport: '1280x800 desktop', results, errors };
    if (artifactDir) writeFileSync(path.join(artifactDir, 'm35-browser-results.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
    console.log('BROWSER PASS');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
