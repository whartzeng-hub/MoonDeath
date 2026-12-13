/**
 * Export the individual transparent plates. Sharp is only used for art production.
 * Repaint a saved SVG with node paint.cjs --svg portraits/traveller.
 */
const sharp = require('sharp')
const fs = require('node:fs')
const path = require('node:path')
const { definitions, seedStream } = require('./ink.cjs')

const width = 600
const height = 800
const source = path.join(__dirname,'plates')
const assets = path.resolve(__dirname,'../../public/assets')
const argv = process.argv.slice(2)
const useSaved = argv.includes('--svg')
const selected = argv.filter(arg=>arg!=='--svg')

// Smooth interpolation over several scales simulates pigment collecting in the grain.
function paper(seed) {
  const random = seedStream(seed)
  const field = new Float32Array(width*height)
  const levels = [[2,8],[4,6],[9,5],[22,7],[41,10],[79,13]]
  for (const [size,weight] of levels) {
    const stride = Math.ceil(width/size)+1
    const grid = Float32Array.from({length:stride*(Math.ceil(height/size)+1)},()=>2*random()-1)
    for(let y=0;y<height;y++) {
      const v = y/size % 1
      const base = Math.floor(y/size)*stride
      for(let x=0;x<width;x++) {
        const u = x/size%1
        const k = base + Math.floor(x/size)
        const a = (1-u)*grid[k]+u*grid[k+1]
        const b = (1-u)*grid[k+stride]+u*grid[k+stride+1]
        field[x+y*width] += ((1-v)*a+v*b)*weight
      }
    }
  }
  return field
}

function clip(t) { return Math.max(0,Math.min(255,Math.round(t))) }

async function render(key,body) {
  const file = path.join(source,key+'.svg')
  const output = path.join(assets,key+'.png')
  fs.mkdirSync(path.dirname(file),{recursive:true})
  fs.mkdirSync(path.dirname(output),{recursive:true})
  if(!useSaved) {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800" stroke-linecap="round" stroke-linejoin="round">\n'+definitions()+'\n'+body+'\n</svg>\n'
    fs.writeFileSync(file,svg.replaceAll('><','>\n<'))
  }
  const image = sharp(file,{density:144}).resize(width,height).ensureAlpha()
  const rgba = await image.clone().raw().toBuffer()
  const blur = await image.clone().blur(2.45).raw().toBuffer()
  const result = Buffer.alloc(rgba.length)
  const pigment = paper(key)
  const tide = paper('grain'+key)
  const random=seedStream(key)
  for(let y=0; y<height; y++) {
    for(let x=0;x<width;x++) {
      const i=x+y*width
      const px = i*4
      const dust = random()-.5
      const dx = Math.round(pigment[i]*.05+dust*.9)
      const dy = Math.round(tide[i]*.045+(random()-.5)*.9)
      const warped = 4*Math.max(0,Math.min(width*height-1,i+dx+dy*width))
      const alpha = .68*rgba[px+3]+.32*rgba[warped+3]
      const grain = dust*21 + pigment[i] - Math.abs(tide[i])*.43
      result[px+3] = clip(Math.max(alpha,blur[px+3]*.25))
      if(!result[px+3]) continue
      for(let c=0;c<3;c++) {
        const ink = .71*rgba[px+c]+.29*rgba[warped+c]
        const water = blur[px+c]
        const tone = alpha === 0 ? water : ink*.89+water*.11
        const light = c===0 ? tide[i]*.39 : c===2 ? -tide[i]*.26 : 0
        result[px+c] = clip(tone+grain*(.51+Math.sin(tone/83)*.53)+light)
      }
    }
  }
  // Indexed PNG keeps the paper grain while reducing file transfers.
  await sharp(result,{raw:{width,height,channels:4}})
    .png({palette:true,colours:256,dither:0.65,compressionLevel:9})
    .toFile(output)
  console.log(key)
}

async function main() {
  if(useSaved) {
    for(const key of selected) await render(key)
    return
  }
  for(const module of ['portraits','battles','beasts']) {
    if(!fs.existsSync(path.join(__dirname,module+'.cjs'))) continue
    const paintings=require('./'+module+'.cjs')
    for(const [name,paint] of Object.entries(paintings)) {
      const key=(module==='portraits'?'portraits/':'battle/')+name
      if(!selected.length || selected.includes(name) || selected.includes(key)) await render(key,paint())
    }
  }
}
main().catch(error=>{ console.error(error); process.exitCode=1 })
