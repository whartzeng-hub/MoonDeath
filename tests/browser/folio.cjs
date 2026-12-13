// Real mouse and keyboard actions on the packaged game. Never inject game state.
const {chromium}=require(process.env.MOONDEATH_PLAYWRIGHT_PATH||'playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {tales}=require('../../src/data/tales.ts');
const {regions}=require('../../src/data/map-assets.ts');
const channel=process.env.MOONDEATH_CHANNEL||'chrome', alt=channel==='msedge';
const dir=process.env.MOONDEATH_ARTIFACT_DIR||'dist/test';
const target=process.env.MOONDEATH_TEST_URL||pathToFileURL(path.resolve('dist/MoonDeath.html')).href;
const map=id=>JSON.parse(fs.readFileSync('public/assets/maps/'+id+'.tmj'));
const trials={straw:['left','right'],wood:['middle','left','right'],brick:['up','up','right','right','right','right','up','up']};
async function run(){
 const browser=await chromium.launch({channel,headless:true,args:['--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:alt?'reduce':'no-preference'});
 page.setDefaultTimeout(7000);
 const errors=[],wins=[],lines=[],stages=new Set();
 const el=s=>page.locator(s),click=s=>el(s).first().click(),key=k=>page.keyboard.press(k),sleep=t=>page.waitForTimeout(t);
 const shot=n=>page.screenshot({path:path.join(dir,channel+'-'+n+'.jpg'),quality:87});
 const data=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('moondeath.garden.auto')));
 const wait=()=>el('[data-action=defend]:enabled:visible,.battle-result:visible').first().waitFor({timeout:16000});
 let lit=0;
 async function talk(){
   while(await el('#conversation[open]').count()){
     const text=await el('#words').innerText();
     if(!lines.length||text!==lines.at(-1))lines.push(text);
     if(text.includes('歪星星')||text.includes('斗篷上的扣子')||text.includes('把最后一根没划')||text.includes('役契')||text.includes('走慢点。你刚才'))await shot('line-'+lines.length);
     if(await el('#answer-0').count()){
       const choice=el('#answers button').filter({hasText:alt?/留下钥匙|一起去看看|问问镜中的他/:/邀请三姐妹同行|把地图留给她|留住雪夜的记忆/});
       if(!await choice.count()) throw Error('unexpected choice '+text);
       await choice.first().click();
     }else await key('e');
     await sleep(32);
   }
 }
 async function combat(){
   const id=await el('.battle-ui').getAttribute('data-encounter');
   console.log('battle',id);
   await wait();
   for(let i=0;i<55&&!await el('.battle-result:visible').count();i++){
     const phase=await el('.battle-ui').getAttribute('data-phase'), label=id+'-'+phase;
     assert.equal(await el('.player-card .meter').count(),3);
     if(!stages.has(label)){stages.add(label);await shot(label);}
     const hp=parseInt(await el('.player-card .hp-label').textContent());
     const reflect=(await el('.enemy-card .status-list').textContent()).includes('反射');
     const locked=await el('[data-action=attack]').isDisabled();
     const intent=await el('.move-preview').textContent();
     let moved=false;
     if(await el('[data-action=ignite]:visible').count()){await key('f');lit++;moved=true;}
     if(!moved&&hp<=36){
       await key('4');
       const heal=el('[data-item-id=gold-apple]:enabled,[data-item-id=red-apple]:enabled,[data-item-id=cake]:enabled');
       if(await heal.count()){await heal.first().click();moved=true;}else await key('Escape');
     }
     if(!moved && id==='wolf'&&phase==='2'&&intent.includes('扑咬')){await key('2');moved=true;}
     if(!moved&&!reflect){
       await key('3');
       const spells=el('[data-skill-id=rhyme]:enabled,[data-skill-id=mirror]:enabled');
       if(await spells.count()){await spells.last().click();moved=true;}else await key('Escape');
     }
     if(!moved)await key(locked?'2':'1');
     await sleep(80);
     await wait();
   }
   assert.match(await el('.battle-result h2').innerText(),/围巾垂落|胜利/);
   wins.push(id);
   await click('#return-garden');await sleep(180);await talk();
 }
 page.on('pageerror',err=>{console.log(err.stack);errors.push(err.message);});
 page.on('console',msg=>{if(msg.type()==='error'){console.log(msg.text().slice(0,170));errors.push(msg.text().slice(0,170));}});
 async function size(m){
   await page.setViewportSize({width:m.width*48,height:m.height*48});await sleep(260);
 }
 async function rest(){
   await key('m');await click('#garden-rest');await click('#close-journal');await sleep(80);
 }
 async function go(m,id){
   console.log('event',id);
   const o=m.layers.flatMap(l=>l.objects??[]).find(o=>o.name===id);
   const target=[o.x+o.width/2,o.y+o.height/2];
   const initial=await data();
   const begin=Date.now();
   let last=-Infinity;
   while(Date.now()-begin<110000){
     if (errors.length)throw Error(errors[0]);
     if(await el('#ending:visible').count())return;
     if(await el('#conversation[open]').count()){
       if(id==='next' && await el('.location h2').innerText()!==regions[initial.chapter][1])return;
       await talk();await sleep(100);continue;}
     if(await el('.battle-ui').count()){await combat();await sleep(200);last=-Infinity;continue;}
     if(await el('#house-trial[open]').count()){
       for(const k of trials[id])await click('#house-trial [data-action="'+k+'"]');
       await sleep(80);await talk();continue;
     }
     const state=await data();
     if(state&&(state.chapter!==initial.chapter||!!initial.inside!==!!state.inside||state.flags.includes(id))){
       await sleep(170);return;
     }
     if(Date.now()-last>7000){
       await page.mouse.click(...target);last=Date.now();
     }
     if(id!=='next' && Date.now()-last>650)await key('e');await sleep(190);
   }
   throw Error('timeout '+id+' '+JSON.stringify(await data()));
 }
 try{
   console.log(channel,browser.version());
   await page.goto(target);await el('#start-game').waitFor();await sleep(300);
   if(alt)await click('[data-look=male]');
   await shot('title');await click('#start-game');
   for(let n=0;n<8;n++){
     await el('#conversation[open]').waitFor();await talk();
     const m=map(regions[n][0]);await size(m);await shot('map'+n);
     assert.equal((await data()).chapter,n);
     assert.equal(await el('#vitals .meter').count(),3);
     assert.equal(await el('#interaction-prompt,#objective').count(),0);
     if(n===0){
       assert.deepEqual((await data()).learned,[]);
       await key('b');await el('.inventory').waitFor();await key('b');await sleep(100);
       if(!alt)await go(m,'west-marker');
     }
     if(n>=2)assert.equal((await data()).lastMatch,true);
     if(n===2){
       await key('m');await click('#save-game');await click('#close-journal');await sleep(140);
     }
     if(n===4){
       await page.reload();await click('#resume-auto');await el('#hud:visible').waitFor();await sleep(400);
       assert.equal((await data()).lastMatch,true);
     }
     for(const id of tales[n].path){
       if(id==='winter'||id==='wolf'||id==='greed'||id==='mermaid'||id==='hunter'||id==='faceless'||id==='kane')await rest();
       if(id==='greed'&&!alt)await go(m,'shell');
       if(id==='fence'&&alt)await go(m,'ribbon');
       await go(m,id);
       if(id==='door'){
         const room=map('hearth');await size(room);await shot('hearth');
         await go(room,'chair');
         if(alt) {
           await page.reload();await click('#resume-auto');await el('#hud:visible').waitFor();await sleep(300);
           assert.ok((await data()).inside);
         }
         await go(room,'door');await size(m);
         assert.equal((await data()).lastMatch,true);
       }
     }
     if(n<7)await go(m,'next');
   }
   await el('#ending:visible').waitFor();
   assert.equal(lit,1);assert.ok(lines.some(line=>line.includes('癌症已经治愈')));
   await shot('end');await click('#end-home');await click('#resume-auto');
   await el('#ending:visible').waitFor();
   await click('#end-home');await click('#continue-game');await el('#hud:visible').waitFor();
   await sleep(300);assert.equal((await data()).chapter,2);assert.equal((await data()).lastMatch,true);
   assert.equal((await data()).look,alt?'male':'female');
   assert.deepEqual(errors,[]);
   console.log('COMPLETE',lines.length,wins.join(','),stages.size,lit);
 }catch(e){
   await shot('error');console.error((await el('body').innerText()).slice(-800),await data());throw e;
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1});
