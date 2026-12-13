// Exercise the same user-facing controls as the shipped game. No injected state.
const { chromium } = require(process.env.MOONDEATH_PLAYWRIGHT_PATH || 'playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const url = process.env.MOONDEATH_TEST_URL || 'http://127.0.0.1:4173';
const channel = process.env.MOONDEATH_CHANNEL || 'chrome';
const explore = process.env.MOONDEATH_EXPLORE === '1';
const artifacts = process.env.MOONDEATH_ARTIFACT_DIR;
const regions = ['月光花园','冬夜小镇','狼之森林','精卫之海','沉没王国','赤色森林','镜中世界','死亡'];
const bosses = ['guardian','winter','wolf','greed','mermaid','hunter','faceless','kane'];
const trials = {straw:['left','right'],wood:['middle','left','right'],brick:['up','up','right','right','right','right','up','up']};

async function run() {
  const browser = await chromium.launch({channel,headless:true,args:['--enable-unsafe-swiftshader']});
  const page = await browser.newPage({viewport:{width:1280,height:800},reducedMotion:process.env.MOONDEATH_MOTION==='1'?'no-preference':'reduce'});
  const errors = [], lines = [], wins = [];
  const el = s=>page.locator(s);
  const click = s=>el(s).click();
  const shot = async name => {
    if (artifacts) await page.screenshot({path:path.join(artifacts,channel+'-story-'+name+'.png')});
  };
  page.setDefaultTimeout(24000);
  page.on('pageerror', error=>errors.push(error.message));
  page.on('console', m=>{if (m.type()==='error') errors.push(m.text().split('\n')[0]);});
  page.on('response', response=>{if(response.status()>=400)errors.push(response.url());});
  const ready = ()=>el('.battle-result:visible, [data-action="defend"]:enabled:visible').first().waitFor();
  async function dialogue() {
    while(await el('#conversation[open]').count()) {
      const text = await el('#words').innerText();
      lines.push(text);
      if (text.includes('我可以牵一下')) {
        await el('#portrait').evaluate(img=>img.decode());
        const imageBox = await el('#portrait').boundingBox(), scriptBox = await el('#words').boundingBox();
        assert.ok(scriptBox.x >= imageBox.x+imageBox.width, 'portrait covers the dialogue');
        await shot('girl');
      }
      const answers = el('#answers button');
      if (await answers.count()>1) {
        const choice = answers.filter({hasText:explore ? /留下钥匙|一起去看看|问问镜中的他/ : /邀请三姐妹同行|把地图留给她|留住雪夜的记忆/});
        await choice.first().click();
      } else await answers.first().click();
    }
  }
  async function fight(id) {
    await el('[data-encounter="'+id+'"]').waitFor();
    await ready();
    let lit = 0, used = false;
    for (let turn=0;turn<40 && !await el('.battle-result:visible').count();turn++) {
      const hp = parseInt(await el('.player-card .hp-label').textContent(),10);
      const reflecting = (await el('.enemy-card .status-list').textContent()).includes('反射');
      if (await el('[data-action="ignite"]:visible').count()) {
        await shot('dark');
        await page.keyboard.press('f');
        await el('.soul-scene').waitFor({state:'attached'});
        assert.ok(!await el('.battle-ui').isVisible());
        await shot('spirit');
        lit++;
      } else if (hp<=35 && !used) {
        await click('[data-action="items"]');
        await click('[data-item-id="gold-apple"]');
        used = true;
      } else {
        const blocked = await el('[data-action="attack"]').isDisabled();
        await click('[data-action="skills"]');
        const rhyme = el('[data-skill-id="rhyme"]'), mirror = el('[data-skill-id="mirror"]');
        if (await rhyme.isEnabled() && !reflecting) await rhyme.click();
        else if (blocked && await mirror.isEnabled()) await mirror.click();
        else {
          await page.keyboard.press('Escape');
          await page.keyboard.press(blocked ? '2' : '1');
        }
      }
      await ready();
    }
    const title = await el('.battle-result:visible h2').innerText();
    assert.equal(title,id==='guardian'?'围巾垂落':'胜利',id);
    assert.equal(lit,id==='kane'?1:0);
    wins.push(id);
    await click('#return-garden');
    await el('#conversation[open]').waitFor();
    await dialogue();
  }
  async function event(id) {
    console.log(id, await el('#vitals').textContent());
    if (explore && ['fence','greed','bakery'].includes(id)) {
      const extra = {fence:'ribbon',greed:'stones',bakery:'foe'}[id];
      await click('#open-menu');
      await click('#field-notes');
      await click('[data-destination="'+extra+'"]');
      await el('#interaction-prompt[data-event="'+extra+'"]:visible').waitFor();
      await page.keyboard.press('e');
      await el('#conversation[open]').waitFor();
      await dialogue();
      if(extra==='foe') {
        await fight('puppet');
        await click('#open-menu');
        await click('#garden-rest');
        await click('#close-journal');
      }
    }
    if (id==='winter') {
      await click('#open-menu');
      await click('#garden-rest');
      await click('#close-journal');
    }
    await click('#objective');
    await el('#interaction-prompt[data-event="'+id+'"]:visible').waitFor();
    await click('#interaction-prompt');
    await el('#conversation[open]').waitFor();
    await dialogue();
    if (trials[id]) {
      await el('#house-trial[open]').waitFor();
      for (const key of trials[id]) await click('#house-trial [data-action="'+key+'"]');
      await el('#conversation[open]').waitFor();
      await dialogue();
    } else if (bosses.includes(id)) await fight(id);
    if (id!=='kane') await el('#objective:not([data-goal="'+id+'"])').waitFor();
    assert.deepEqual(errors,[]);
  }
  try {
    console.log(channel, browser.version());
    await page.goto(url);
    await el('#start-game').waitFor();
    await shot('title');
    await click('#start-game');
    for (const [n,name] of regions.entries()) {
      await el('.location h2').filter({hasText:name}).waitFor();
      await el('#conversation[open]').waitFor();
      await dialogue();
      await shot(n);
      if(n>=2) assert.match(await el('#vitals').textContent(),/火柴 Ⅰ/);
      if(explore && n===2) {
        await click('#open-menu');
        await click('#inventory');
        await click('[data-equip="twig"]');
        await click('[data-equip="frost"]');
        await click('#back-journal');
        assert.match(await el('#loadout').innerText(),/霜晶杖/);
        await click('#save-game');
        assert.match(await el('#save-status').innerText(),/已保存/);
        await click('#close-journal');
      }
      if(explore && n===4) {
        await page.reload();
        await el('#resume-auto').filter({hasText:name}).click();
        await el('#objective[data-goal="letter"]').waitFor();
        assert.match(await el('#vitals').textContent(),/火柴 Ⅰ/);
      }
      if(n===7) assert.doesNotMatch(lines.join(''),/癌症|化疗/);
      for (let i=0;i<10;i++) {
        const id = await el('#objective').getAttribute('data-goal');
        if (id==='exit') break;
        await event(id);
      }
      if(n<7) await click('#objective');
    }
    await el('#ending:visible').waitFor();
    assert.match(lines.join(''),/癌症已经治愈/);
    assert.match(await el('#ending').innerText(),/归途/);
    assert.deepEqual(wins,explore ? ['puppet',...bosses] : bosses);
    if (explore) assert.match(await el('#afterword').innerText(),/小红帽/);
    await page.waitForLoadState('networkidle');
    await shot('end');
    await click('#end-home');
    await el('#resume-auto').filter({hasText:'结局'}).click();
    await el('#ending:visible').waitFor();
    assert.deepEqual(errors,[]);
    console.log('COMPLETED', lines.length, wins.join(' '),await el('#ending').innerText());
    if (explore) {
      await click('#end-home');
      await el('#continue-game').filter({hasText:'狼之森林'}).click();
      await el('#objective[data-goal="straw"]').waitFor();
      await click('#open-menu');
      assert.match(await el('#keys').innerText(),/最后一根火柴 · 未点燃/);
      assert.match(await el('#loadout').innerText(),/霜晶杖/);
      console.log('Manual slot survived, chapter 2 and equipment restored.');
    }
    assert.deepEqual(errors,[]);
  } catch (error) {
    await shot('error');
    console.log(errors,await page.locator('body').innerText());
    throw error;
  } finally {
    await browser.close();
  }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
