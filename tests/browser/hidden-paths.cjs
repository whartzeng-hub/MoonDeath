// Start from the chapter spawn with a generated save. Walk by canvas clicks,
// inspect the secret, reload, check the reward and return to the chapter entrance.
const { chromium } = require(process.env.MOONDEATH_PLAYWRIGHT_PATH || 'playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { readFileSync } = require('node:fs');
const url = process.env.MOONDEATH_TEST_URL || 'http://127.0.0.1:4173';
const channel = process.env.MOONDEATH_CHANNEL || 'chrome';
const artifacts = process.env.MOONDEATH_ARTIFACT_DIR;

async function check(browser, chapter, id, reward) {
  const { newProgress, advance, goal, finish, choices } = await import('../../src/story/progress.ts');
  const { chapterMap } = await import('../../src/data/map-assets.ts');
  const map = JSON.parse(readFileSync(path.join(__dirname, '../../public', chapterMap(chapter).file)));
  const objects = name => map.layers.find(layer => layer.name === name).objects;
  const { x, y } = objects('Spawns')[0];
  const secret = objects('Interactions').find(object => object.name === id);
  const run = newProgress();
  while (run.chapter < chapter) {
    while (goal(run)) {
      const event = goal(run);
      finish(run, event, choices(run, event)[0]);
      assert.notEqual(goal(run), event);
    }
    assert.ok(advance(run));
  }
  run.flags.push('foe-'+chapter,'guard-'+chapter);
  run.position = { x, y };
  const page = await browser.newPage({
    viewport: { width: map.width * map.tilewidth, height: map.height * map.tileheight },
    reducedMotion: 'reduce',
  });
  const errors = [];
  page.setDefaultTimeout(30000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });
  const locate = selector => page.locator(selector);
  const shot = async name => {
    if (artifacts) await page.screenshot({ path: path.join(artifacts, channel + '-' + id + '-' + name + '.png') });
  };
  try {
    await page.addInitScript(save => localStorage.setItem('moondeath.garden', JSON.stringify(save)), run);
    await page.goto(url);
    await locate('#continue-game').click();
    await locate('#hud:visible').waitFor();
    await page.waitForTimeout(320);
    await page.mouse.click(secret.x + secret.width / 2, secret.y + secret.height / 2);
    await page.waitForTimeout(9500);
    await shot('discovery');
    await page.keyboard.press('e');
    await locate('#conversation[open]').waitFor();
    while (await locate('#conversation[open]').count()) await locate('#advance-text').click();
    const found = await page.evaluate(() => JSON.parse(localStorage.getItem('moondeath.garden.auto')));
    assert.equal(found.observations.length, run.observations.length + 1);
    assert.ok(found.flags.includes(id));
    assert.equal(found.journey.bag[reward], (run.journey.bag[reward] || 0) + 1);
    await page.reload();
    await locate('#resume-auto').click();
    await locate('#hud:visible').waitFor();
    await page.waitForTimeout(350);
    await page.keyboard.press('e');
    assert.match(await locate('#toast:visible').innerText(), /旧痕/);
    await page.mouse.click(x,y);
    await page.waitForTimeout(9500);
    await page.keyboard.press('m');
    await locate('#save-game').click();
    const back=await page.evaluate(()=>JSON.parse(localStorage.getItem('moondeath.garden')));
    assert.equal(back.journey.bag[reward],found.journey.bag[reward]);
    assert.ok(Math.hypot(back.position.x-x,back.position.y-y)<25,JSON.stringify(back.position));
    assert.deepEqual(errors, []);
    console.log(channel, browser.version(), id, reward, 'saved, restored, returned to spawn');
  } catch (error) {
    await shot('error');
    console.log(errors, await locate('body').innerText());
    throw error;
  } finally {
    await page.close();
  }
}

async function run() {
  const browser = await chromium.launch({ channel, headless: true, args: ['--enable-unsafe-swiftshader'] });
  try {
    await check(browser, 3, 'drift', 'hourglass');
    await check(browser, 6, 'reflection', 'mirror-shard');
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
