import { build } from 'vite';
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const {output} = await build({
  configFile:false, base:'./',
  build:{write:false,copyPublicDir:false, modulePreload:false,rolldownOptions:{output:{codeSplitting:false}}},
});
const chunks = output.filter(o=>o.type==='chunk');
assert.equal(chunks.length,1);
const styles = output.filter(o=>o.fileName.endsWith('.css')).map(o=>o.source).join('\n');
const game = chunks[0].code.replace(/<\/script/ig,'<\\/script');
const data = {};
for (const file of readdirSync('public/assets',{recursive:true})) {
  const id = 'assets/'+file.replaceAll('\\','/');
  if (id.endsWith('.tmj')) data[id] = JSON.stringify(JSON.parse(readFileSync('public/'+id,'utf8')));
  if (id.endsWith('.png')) data[id] = 'data:image/png;base64,'+readFileSync('public/'+id,'base64');
}
const assets = JSON.stringify(data).replaceAll('<','\\u003c');
const licenses = readFileSync('public/THIRD_PARTY.txt','utf8');
const html = readFileSync('index.html','utf8')
  .replace('</head>',()=>'<style>'+styles+'</style></head>')
  .replace(/<script type="module".*?<\/script>/,()=>'<script id="moondeath-assets" type="application/json">'+assets+
    '</script>\n<script type="module">'+game+'\n</script>\n<!--\n'+licenses+'\n-->');
assert.ok(!html.includes('/src/main.ts') && html.includes('moondeath-assets'));
mkdirSync('dist',{recursive:true});
writeFileSync('dist/MoonDeath.html',html);
console.log('dist/MoonDeath.html',Object.keys(data).length,'embedded files,',Buffer.byteLength(html),'bytes');
