// Run against a local build with an external Playwright installation.
const { chromium } = require(process.env.MOONDEATH_PLAYWRIGHT_PATH || 'playwright');
const assert = require('node:assert/strict');
const { readFileSync, readdirSync } = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../../public/assets');
const base = process.env.MOONDEATH_TEST_URL || 'http://127.0.0.1:4173/';
const channel = process.env.MOONDEATH_CHANNEL || 'chrome';
const files = readdirSync(root,{recursive:true})
  .filter(name => /\.(png|tmj)$/.test(name) && !name.endsWith('-placeholder.png'))
  .map(name => name.replaceAll('\\','/'));
const art = files.filter(name => name.endsWith('.png'));

async function audit() {
  const browser = await chromium.launch({channel,headless:true,args:['--enable-unsafe-swiftshader']});
  const page = await browser.newPage({viewport:{width:1280,height:800}});
  const errors = [];
  const loaded = new Set();
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (!response.ok()) errors.push(response.url() + ' ' + response.status());
    const pathname = new URL(response.url()).pathname;
    if (pathname.endsWith('.png')) loaded.add(pathname);
  });
  try {
    await page.goto(base);
    await page.locator('#start-game').click();
    await page.locator('#conversation[open]').waitFor();
    await page.locator('#answers button').first().click();
    await page.locator('#portrait').waitFor();
    await page.locator('#portrait').evaluate(image => image.decode());
    assert.ok([...loaded].some(file => file.endsWith('/actors/traveller-female-still.png')));
    assert.ok([...loaded].some(file => file.endsWith('/actors/traveller-female.png')));
    assert.ok([...loaded].some(file => file.endsWith('/maps/moonlit-garden.png')));
    assert.ok([...loaded].some(file => file.endsWith('/portraits/traveller.png')));
    const firstArt = loaded.size;
    const bytes = [];
    for (const file of files) {
      const response = await page.request.get(new URL('assets/' + file, base).href);
      const body = await response.body();
      assert.equal(response.status(),200,file);
      assert.ok(readFileSync(path.join(root,file)).equals(body),'different file in dist: ' + file);
      bytes.push(body.byteLength);
    }
    const decoding = await page.evaluate(async assets => {
      const start = performance.now();
      let pixels = 0;
      for (const asset of assets) {
        const image = new Image();
        image.src = 'assets/' + asset;
        await image.decode();
        pixels += image.naturalWidth * image.naturalHeight;
      }
      return {pixels, sequentialDecodeMs:Math.round(performance.now()-start)};
    },art);
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({
      channel,version:browser.version(),firstArt,decoded:art.length,
      maps:files.length-art.length,bytes:bytes.reduce((a,b)=>a+b,0),...decoding,errors,
    }));
  } finally {
    await browser.close();
  }
}

audit().catch(error=>{console.error(error);process.exitCode=1;});
