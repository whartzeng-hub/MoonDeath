"""Extra editable Tiled object layers. All positions use 48-pixel tiles."""
from paint import *
# Patrol origin, guard origin, guard species, patrol species
routes={
    'moonlit-garden':(30,14,11,10,'puppet','hare'),
    'winter':(10,12,29,21,'hound','puppet'),
    'wolf':(18,12,6,5,'hound','wanderer'),
    'sea':(29,15,39,11,'seamstress','seamstress'),
    'palace':(9,18,32,26,'hare','shadow'),
    'red':(30,4,11,10,'seamstress','hound'),
    'mirror':(20,15,10,16,'shadow','hare'),
    'death':(7,25,27,18,'shadow','puppet')}
zones={
 'winter':[('cold',32,8,6,2),('cold',18,14,2,3)],
 'wolf':[('snare',26,24,1,1),('snare',31,15,1,1)],
 'sea':[('venom',12,5,1,2),('ice',14,20,2,2),('venom',24,21,3,1),
        ('tide',28,12,2,2),('tide',38,16,2,2),('ice',32,10,2,1),
        ('venom',17,24,2,1),('ice',20,15,2,2),('tide',6,18,2,2),('venom',39,8,1,3)],
 'palace':[('tide',17,18,4,2),('ice',24,12,3,2),('tide',28,16,2,3),('ice',8,16,2,2)],
 'red':[('snare',x-.65,y-.85,1.3,.74) for x,y in ((12,13),(17,18),(27,12),(19,8),(16,10),(23,16),(22,11))],
 'mirror':[('reverse',12,15,2,2),('reverse',27,13,2,2)],
 'death':[('venom',17,12,2,1)]}
def furnish(m):
    if m.name not in routes:return
    m.objects.update(Enemies=[],Hazards=[])
    x,y,u,v,kind,patrol=routes[m.name]
    if m.name in ('moonlit-garden','death'):m.event('foe',x,y)
    m.add('Enemies','foe',patrol,x,y,1,1,mode='roam' if m.name in ('moonlit-garden','palace','mirror') else 'patrol')
    m.add('Enemies','guard-'+str(list(routes).index(m.name)),kind,u,v,1,1,mode='ambush' if m.name in ('red','sea') else 'guard')
    for ob in m.objects['Interactions']:
        if ob['name'] in ('winter','guardian','wolf','greed','mermaid','hunter','faceless','kane'):
            m.add('Enemies',ob['name'],ob['name'],ob['x']/48+.5,ob['y']/48+.5,1,1,mode='boss')
    for i,(kind,x,y,w,h) in enumerate(zones.get(m.name,())):
        m.add('Hazards',m.name+'-'+str(i),kind,x,y,w,h)
        if kind=='snare' and m.name=='red':continue
        col={'venom':'#acc480','tide':'#89c4d4','ice':'#cdeaf3','cold':'#dfe6f8','reverse':'#eca8d5','snare':'#b39366'}[kind]
        d=ImageDraw.Draw(m.layers['GroundDetails'])
        for j in range(round(w*h*7)):
            a,b=int(x*16+m.rng.random()*w*16),int(y*16+m.rng.random()*h*16)
            if kind=='venom':d.ellipse((a-2,b-2,a+2,b+1),fill='#435653',outline=col)
            elif kind=='tide':d.arc((a-6,b-3,a+5,b+4),12,185,col)
            else:d.line((a-3,b+2,a+1,b-2,a+6,b),fill=col)
    if m.name=='sea':
        for key,x,y in [('shell',12,4),('tidebell',35,26)]:
            m.event(key,x,y)
            d=ImageDraw.Draw(m.layers['GroundDetails'])
            a,b=x*16+8,y*16+5
            d.ellipse((a-10,b-9,a+10,b+8),fill=DARK,outline=GOLD,width=2)
            for i in range(-3,4):d.line((a,b+7,a+i*2,b-5),fill='#cef5de')

def room():
    m=Board('hearth',24,16,'111729 101423 0b0f1e 202a46 3a4264','2d2530 413445 4d4051 5b4b56 8d746b',137)
    m.base('stone')
    m.roadline([(7,8),(16,8)],4.7)
    m.finish_road('dirt')
    m.spawn(11,11)
    for rect in [(0,0,24,6),(0,6,5,9),(19,6,5,9),(0,13,24,3),(5,11.5,2,1),(14.8,8,2.5,1.4)]:
        m.block(*rect)
    d=ImageDraw.Draw(m.layers['GroundDetails'])
    d.rectangle((0,0,384,255),fill='#101423')
    for y in range(96,208,6):
        for x in range(80,304,32):
            d.rectangle((x,y,x+30,y+4),fill=m.rng.choice(m.road[1:4]))
            d.point((x+2,y+2),fill=m.road[4])
    for x in range(80,304,8):
        d.rectangle((x,34,x+7,96),fill=m.rng.choice(m.road[:3]),outline=m.road[0])
    d.rectangle((78,32,305,39),fill='#271f2e')
    d.rectangle((91,44,136,82),fill='#1d2437',outline='#90796d',width=2)
    for x in (95,115):
        for y in (49,65):d.rectangle((x,y,x+16,y+12),fill='#7491ad')
    d.polygon([(115,49),(122,59),(119,69),(130,58),(131,49)],fill='#202337')
    d.line((86,71,139,53),fill='#59423f',width=4)
    for y in range(37,103,6):
        for x in range(157,224,11):
            d.rectangle((x+y%4,y,x+9+y%4,y+4),fill=m.rng.choice(['#604f56','#73616a','#524457']))
    d.rectangle((151,55,230,61),fill='#958379',outline=DARK)
    d.rectangle((169,75,216,104),fill='#171722')
    d.pieslice((169,61,216,92),180,360,fill='#171722')
    d.ellipse((161,96,222,107),fill='#625965',outline='#353346')
    for i in range(26):
        x,y=m.rng.randrange(173,207),m.rng.randrange(98,104)
        d.line((x,y,x+4,y-1),fill='#9b9092')
    for a,b in [(175,97),(187,95)]:
        d.line((a,b,a+15,b-6),fill='#704d40',width=5)
        d.ellipse((a-2,b-2,a+2,b+2),fill='#b59871',outline='#291c28')
    for x,y in [(142,116),(264,142)]:
        d.rectangle((x-8,y-18,x+6,y+3),fill='#4a3035',outline='#845a42')
        d.rectangle((x-9,y-6,x+8,y-2),fill='#a27d58')
    d.rectangle((233,123,277,144),fill='#845d4d',outline='#271e28',width=3)
    for x in (243,262):d.ellipse((x,127,x+9,135),fill='#b9a696',outline='#ddd0b6')
    d.rectangle((85,169,111,185),fill='#613f42',outline='#d1a56d')
    d.rectangle((171,197,211,212),fill='#876959',outline='#503453')
    m.event('door',11.5,7)
    m.event('bowl',15.5,9.8)
    m.event('quilt',6,10)
    m.event('window-rag',6,6)
    m.event('chair',8.5,7)
    m.event('outside',11.5,12)
    m.export()
if __name__=='__main__':room()
