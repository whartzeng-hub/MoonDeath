// Desktop movement, options, save slots and rendering sample (isolated profile).
const {chromium} = require(process.env.MOONDEATH_PLAYWRIGHT_PATH || 'playwright');
const assert = require('node:assert/strict');
const url = process.env.MOONDEATH_TEST_URL || 'http://127.0.0.1:4173';
const channel = process.env.MOONDEATH_CHANNEL || 'chrome';
async function desktop() {
  const browser = await chromium.launch({channel,headless:true,args:['--enable-unsafe-swiftshader']});
  try {
    const p = await browser.newPage({viewport:{width:1366,height:768}});
    const errors = [];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.status()>=400) errors.push(r.status()+":"+r.url());});
    p.setDefaultTimeout(9000);
    const click = id => p.locator('#'+id).click();
    await p.goto(url);
    await click('show-controls');
    await p.locator('#music').press('Home');
    await p.locator('#motion').uncheck();
    await click('settings-close');
    await p.reload();
    await click('show-controls');
    assert.equal(await p.locator('#music').inputValue(),'0');
    assert.ok(!await p.locator('#motion').isChecked());
    await p.locator('#motion').check();
    await click('settings-close');
    const start = Date.now();
    await click('start-game');
    await p.locator('#conversation[open]').waitFor();
    const toIntroMs = Date.now()-start;
    while(await p.locator('#conversation[open]').count()) await p.keyboard.press('e');
    await p.locator('#vitals:visible').waitFor();
    const frameSample = await p.evaluate(()=>new Promise(resolve=>{
      const start=performance.now();
      let n=0;
      function tick(t) {
        n++;
        if(t-start>=2000)resolve(Math.round(n*1000/(t-start)));
        else requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }));
    const manual = async () => {
      await p.keyboard.press('Escape');
      await click('save-game');
      const save = await p.evaluate(()=>JSON.parse(localStorage.getItem('moondeath.garden')));
      await click('close-journal');
      return save;
    };
    const before = await manual();
    await p.keyboard.down('ArrowUp');
    await p.waitForTimeout(380);
    await p.keyboard.up('ArrowUp');
    const after = await manual();
    assert.ok(after.position.y<before.position.y-8,'keyboard movement');
    await p.keyboard.down('w');
    await p.waitForTimeout(270);
    await p.keyboard.up('w');
    const moved = await manual();
    assert.ok(moved.position.y<after.position.y-8,'W key movement');
    await p.keyboard.down('ArrowUp');
    await p.waitForTimeout(2400);
    await p.keyboard.up('ArrowUp');
    await p.waitForTimeout(200);
    await p.keyboard.press('e');
    await p.locator('#conversation[open]').waitFor();
    while(await p.locator('#conversation[open]').count()) await p.keyboard.press('Space');
    await p.waitForFunction(()=>JSON.parse(localStorage.getItem('moondeath.garden.auto')).flags.includes('old-well'));
    await click('open-menu');
    await click('return-title');
    await click('continue-game');
    await p.locator('#hud:visible').waitFor();
    assert.deepEqual((await manual()).position,moved.position);
    assert.deepEqual(errors,[]);
    console.log({channel,toIntroMs,frameSample,from:before.position,to:moved.position,errors});
  } finally { await browser.close(); }
}
desktop().catch(e=>{console.error(e);process.exitCode=1;});
