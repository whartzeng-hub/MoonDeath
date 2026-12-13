/** Common inks, transparent glazes, and botanical ornament for the original plates. */
const palettes = {
  skin: ['fff6dc','f7d5bc','d18a79','764052'],
  milk: ['fffbe9','d4e4e0','9bafbe','43516d'],
  gold: ['fff4bd','ffd278','bc753f','723a37'],
  night: ['69798e','35435e','1c2339','100e22'],
  lapis: ['9ccadc','4a87ac','294e76','191f42'],
  cherry: ['ffab86','dc4853','81283e','311931'],
  coal: ['666380','3a354b','221c31','120f21'],
  bark: ['e6a578','9e5b40','562d32','2c1b27'],
  straw: ['fff5bd','e8b96c','b96e45','653541'],
  blush: ['ffdfbb','f2b795','cc716b','6c3944'],
  lake: ['b4f5e1','50b9bb','276777','1b2f4c'],
  jade: ['adc491','607f62','384850','272536'],
  wine: ['cd93bc','8f4b73','532d51','231531'],
  frost: ['efffea','98e2ee','659ac0','374268'],
  plum: ['bcacd7','797ca3','474260','27253b'],
  wood: ['b59571','86614f','523a37','302334'],
}
const ink = '#251e32'
function colour(value) {
  if (value === 'none' || value.startsWith('#')) return value
  if (value in palettes || ['shine','bloom','mist','fire','aura','rouge'].includes(value)) return 'url(#' + value + ')'
  return '#' + value
}

function path(d, fill='none', stroke=ink, width=2, opacity=1) {
  return '<path d="' + d + '" fill="' + colour(fill) + '" stroke="' + colour(stroke) +
    '" stroke-width="' + width + '" opacity="' + opacity + '"/>'
}

function line(d, stroke=ink, width=2, opacity=1) {
  return path(d, 'none', stroke, width, opacity)
}

function wash(d, fill, opacity=1) {
  return path(d, fill, 'none', 0, opacity)
}

function dot(x,y,r,fill,ry=r,opacity=1,stroke='none',width=2) {
  return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r + '" ry="' + ry +
    '" fill="' + colour(fill) + '" opacity="' + opacity +
    '" stroke="' + colour(stroke) + '" stroke-width="' + width + '"/>'
}

function group(transform, svg, opacity=1) {
  return '<g transform="' + transform + '" opacity="' + opacity + '">' + svg + '</g>'
}

function place(x, y, scale, rotation, svg) {
  return group('translate('+x+' '+y+') rotate('+rotation+') scale('+scale+')', svg)
}

function opposite(svg) { return group('translate(600 0) scale(-1 1)',svg) }
function pair(svg) { return svg + opposite(svg) }

function definitions() {
  let svg = '<defs>'
  for (const [name,values] of Object.entries(palettes)) {
    svg += '<radialGradient id="'+name+'" cx="29%" cy="18%" r="90%" fx="30%" fy="15%">'
    svg += values.map((colour,i)=>'<stop offset="'+[0,.39,.72,1][i]+'" stop-color="#'+colour+'"/>').join('')
    svg += '</radialGradient>'
  }
  for (const [name,values] of Object.entries({
    shine:['fffdeb','ffffda'], bloom:['fff3bc','ffca72'], mist:['ebebcc','83d3df'],
    aura:['b9eceb','54789b'], fire:['ffad77','f75d51'],rouge:['da5e57','ee8887'],
  })) {
    svg += '<radialGradient id="'+name+'"><stop stop-color="#'+values[0]+'"/><stop offset="1" stop-color="#'+values[1]+'" stop-opacity="0"/></radialGradient>'
  }
  return svg+'</defs>'
}

function seedStream(seed) {
  let value = 758
  for (const c of seed) value = (Math.imul(value,31)+c.charCodeAt(0)) >>> 0
  return () => {
    value ^= value << 13
    value ^= value >>> 17
    value ^= value << 5
    return (value >>> 0) / 4294967296
  }
}

function star(x,y,size=1,fill='fff3b1') {
  return place(x,y,size,0,wash('M0 -18 Q1 -1 11 0 Q1 1 0 18 Q-1 1 -11 0 Q-1 -1 0 -18',fill))
}

function flower(x,y,size=1,rotation=0,fill='milk') {
  let petals = ''
  for (let i=0;i<5;i++) petals += group('rotate('+(72*i)+')',path('M0 0 C-10 -15 -20 -26 -4 -32 Q1 -33 1 -27 C11 -36 15 -16 0 0',fill,'4a3442',1.5) + line('M0 0 L-1 -19 M-1 -4 L-7 -17','856b63',1))
  return place(x,y,size,rotation,petals+dot(0,0,8,'gold')+dot(-2,-3,3,'fff3bb'))
}

function crescent(x,y,size=1,rotation=0) {
  return place(x,y,size,rotation,
    path('M5 -45 C-36 -22 -16 36 36 23 A45 45 0 1 1 5 -45Z','gold','412437',2.4) +
    line('M-9 -36 Q-58 -8 -23 27','fff6c4',2.7)+star(14,-8,1.45))
}

function frond(x,y,size=1,rotation=0,fill='jade') {
  let sprig = line('M0 0 Q-8 -80 43 -158','d4a062',3)
  for (let i=0;i<7;i++) {
    const side = i%2 === 0 ? -1 : 1
    sprig += group('translate('+(i*(i-1)*.8)+' '+(-25-i*18)+') scale('+side+' 1) rotate('+(i*3)+')',
      path('M0 0 Q3 -30 36 -38 Q25 -4 0 0',fill,'463a44',1.5) +
      line('M1 -2 L27 -30','fff0b6',1.2))
  }
  return place(x,y,size,rotation,sprig)
}

function spray(key,hue='b6d2d5') {
  const random=seedStream(key)
  let pigment=''
  for(let i=0;i<150;i++) {
    const a = random()*Math.PI*2
    const r = .66+random()*.38
    const x = 300 + Math.sin(a)*265*r
    const y = 398 + Math.cos(a)*342*r
    const s = random()
    pigment += dot(x,y,1+s*s*10,i%3===1 ? 'fff0b7' : hue,1+s*s*9,.15+random()*.5)
    if (i%18===0) pigment += star(x,y,.7+random())
  }
  return pigment
}

function halo(radius=201,hue='b6d2d5',cy=302) {
  let ring = dot(300,cy,radius+53,'aura',radius+59,.53)
  for (const r of [radius-6,radius,radius+12]) ring += dot(300,cy,r,'none',r,.65,hue,r===radius?2:1)
  for(let i=0;i<48;i++) {
    const x = 300 + Math.sin(i*Math.PI/24)*radius
    const y = cy - Math.cos(i*Math.PI/24)*radius
    ring += i%6===0 ? star(x,y,1.2) : dot(x,y,2.4,hue)
  }
  return ring
}

module.exports = {colour,path,line,wash,dot,group,place,pair,opposite,definitions,seedStream,star,flower,crescent,frond,spray,halo}
