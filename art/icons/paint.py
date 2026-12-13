"""MoonDeath inventory miniatures. Redraw into a chosen output folder with Pillow."""
import sys
from pathlib import Path
from math import cos, sin, pi
from PIL import Image, ImageDraw, ImageFilter

folder = Path(sys.argv[1])
folder.mkdir(parents=True, exist_ok=True)
ivory = '#fff1c8'
dark = '#151529'
wine = '#7d213d'
red = '#d33d47'
rose = '#ff8b78'
wood = '#925336'
oak = '#b87943'
gold = '#f2b756'
light = '#ffe299'
moon = '#98bad8'
ice = '#daf2ec'
blue = '#4f7799'
aqua = '#66b3bd'
teal = '#287284'
lavender = '#a694d3'
plum = '#674f89'
moss = '#509061'


def canvas():
    global tile, pen
    tile = Image.new('RGBA', (32,32))
    pen = ImageDraw.Draw(tile)


def save(name):
    backing = Image.new('RGBA', tile.size, dark)
    backing.putalpha(tile.getchannel('A').filter(ImageFilter.MaxFilter(3)))
    backing.alpha_composite(tile)
    backing.save(folder / (name + '.png'))


def shine(x,y,color=ivory):
    pen.line((x,y-2,x,y+2), fill=color)
    pen.line((x-1,y,x+1,y), fill=color)


for name, lo, mid, hi in [('red-apple',wine,red,rose),('gold-apple',wood,gold,light)]:
    canvas()
    pen.polygon([(4,13),(9,9),(16,11),(23,9),(27,13),(26,22),(21,28),(16,27),
                 (10,28),(5,22)],fill=lo)
    pen.ellipse((5,10,23,25),fill=mid)
    pen.ellipse((15,10,25,21),fill=mid)
    pen.ellipse((7,11,15,18),fill=hi)
    pen.line((16,13,16,8,19,4),fill=wood,width=2)
    pen.polygon([(15,9),(10,8),(6,3),(13,4)],fill=moss)
    pen.line((7,3,13,5),fill='#9bc683')
    shine(10,14)
    if name=='gold-apple':
        shine(24,7)
    save(name)

canvas()
pen.polygon([(12,15),(3,14),(5,19),(3,25),(8,25),(10,29),(15,20)],fill=rose)
pen.polygon([(18,12),(20,4),(24,6),(28,4),(28,14),(21,16)],fill=rose)
for x,y,u,v in ((4,22,12,18),(8,25,13,19),(24,6,19,13),(28,11,21,14)):
    pen.line((x,y,u,v),fill=red,width=2)
pen.ellipse((9,9,23,23),fill=light,outline=wine)
pen.line((11,12,17,12,23,17,19,22,13,21,12,17,16,15,18,18),fill=red,width=2)
shine(12,13)
save('candy')

for name,a,b,c in [('dew',teal,aqua,ice),('dream-water',plum,lavender,ice),('spring',blue,moon,ice)]:
    canvas()
    pen.rectangle((12,3,19,8),fill=oak,outline=wood)
    pen.rectangle((11,7,20,16),fill=blue,outline=moon)
    pen.rectangle((9,7,22,9),fill=ice,outline=blue)
    if name=='dew':
        pen.ellipse((5,12,26,28),fill=a,outline=moon)
        pen.ellipse((8,16,23,26),fill=b)
        pen.ellipse((11,18,20,21),fill=c)
    elif name=='spring':
        pen.polygon([(12,11),(19,11),(26,25),(25,28),(6,28),(5,25)],fill=a,outline=moon)
        pen.polygon([(10,17),(21,17),(24,26),(7,26)],fill=b)
        pen.line((10,17,21,17),fill=c,width=2)
    else:
        pen.rounded_rectangle((6,12,25,28),radius=5,fill=a,outline=moon)
        pen.rounded_rectangle((9,16,22,26),radius=3,fill=b)
        pen.line((8,15,17,18,24,15),fill=gold,width=2)
        pen.ellipse((14,18,18,22),fill=plum,outline=light)
    shine(10,17)
    save(name)

canvas()
pen.polygon([(5,13),(25,8),(28,24),(6,26)],fill=wood)
pen.polygon([(5,13),(25,7),(28,11),(6,16)],fill=light)
pen.polygon([(6,19),(27,15),(27,19),(6,22)],fill=rose)
pen.line((6,18,27,14),fill=ivory,width=2)
pen.line((6,23,27,21),fill=light)
for p in ((7,9,12,14),(12,7,18,12),(18,6,25,11)):
    pen.ellipse(p,fill=ivory)
pen.ellipse((13,3,19,9),fill=red,outline=wine)
pen.point((15,5),fill=ivory)
save('cake')

canvas()
pen.ellipse((5,22,26,28),fill=oak,outline=gold)
pen.rectangle((10,13,21,25),fill=light,outline=oak)
pen.rectangle((11,14,17,24),fill=ivory)
pen.line((19,15,19,21),fill=gold,width=2)
pen.ellipse((10,11,21,15),fill=ivory)
pen.polygon([(17,2),(11,9),(14,13),(18,13),(21,9)],fill='#e87436')
pen.polygon([(15,6),(14,11),(16,13),(18,10)],fill=ivory)
save('candle')

canvas()
pen.polygon([(16,3),(5,18),(6,24),(11,28),(20,28),(26,23),(26,17)],fill=blue,outline=ice)
pen.ellipse((8,13,23,25),fill=aqua)
pen.ellipse((10,13,20,23),fill=ivory)
pen.ellipse((13,11,22,21),fill=aqua)
shine(22,9)
save('moon-dew')

canvas()
pts=[]
for k in range(10):
    a=2*pi*k/10-pi/2
    r=13 if k%2==0 else 6
    pts.append((round(16+r*cos(a)),round(16+r*sin(a))))
pen.polygon(pts,fill=gold,outline=light)
for k in range(0,10,2):
    pen.polygon([(16,16),pts[k],pts[k+1]],fill=oak)
shine(13,14)
save('star-sugar')

for name,lo,mid,hi in [('silver-bell',blue,moon,ice),('silent-bell',plum,lavender,moon),('bell',wood,gold,ivory)]:
    canvas()
    pen.ellipse((12,2,19,11),outline=hi,width=2)
    pen.ellipse((13,22,19,28),fill=mid,outline=lo)
    pen.ellipse((7,7,24,22),fill=lo)
    pen.polygon([(7,15),(24,15),(26,21),(29,24),(3,24),(6,21)],fill=lo)
    pen.ellipse((8,8,20,21),fill=mid)
    pen.polygon([(8,15),(20,15),(23,22),(6,22)],fill=mid)
    pen.line((4,22,27,22),fill=hi,width=2)
    pen.line((11,12,10,16),fill=hi,width=2)
    if name=='silent-bell':
        pen.line((6,6,25,27),fill=red,width=2)
    if name=='bell':
        pen.polygon([(16,7),(7,4),(7,10),(15,8),(24,10),(24,4)],fill=red)
    save(name)

canvas()
pen.ellipse((3,23,29,28),fill=blue,outline=moon)
pen.ellipse((20,11,29,21),outline=gold,width=2)
pen.polygon([(4,12),(24,12),(22,21),(18,25),(10,25),(5,21)],fill=moon)
pen.line((7,16,22,16),fill=ivory)
pen.ellipse((4,9,24,15),fill=wood,outline=ivory,width=2)
pen.line((13,9,16,6,14,3),fill=ice)
save('tea')

canvas()
pen.line((5,26,24,7),fill=moon,width=2)
pen.line((8,22,23,7),fill=ice)
pen.ellipse((21,3,28,10),outline=ice,width=2)
pen.line((26,6,29,9,27,15,18,20,19,25,23,28),fill=red,width=2)
save('needle')

canvas()
pen.polygon([(3,14),(11,9),(16,12),(21,9),(28,14),(23,21),(16,24),(9,22)],fill=wine)
pen.polygon([(3,14),(11,9),(16,12),(21,9),(28,14),(17,16)],fill=rose)
pen.line((8,17,16,21,24,17),fill=red,width=3)
shine(23,7)
save('morning-kiss')

for name,base,paint,accent in [('dove',moon,ice,ivory),('feather',plum,lavender,rose),('plume',teal,aqua,gold)]:
    canvas()
    pen.polygon([(6,24),(7,15),(12,8),(20,4),(28,3),(27,13),(22,13),(26,15),
                 (21,20),(16,19),(17,22),(12,23)],fill=base)
    pen.polygon([(7,23),(7,15),(12,8),(20,4),(28,3)],fill=paint)
    for k in (0,4,8):
        pen.line((11+k,18-k,9+k,14-k),fill=base)
        pen.line((13+k,20-k,18+k,18-k),fill=paint)
    pen.line((4,28,11,19,24,7),fill=accent,width=2)
    if name=='plume':
        pen.ellipse((17,5,24,12),fill=plum,outline=gold)
        pen.ellipse((20,7,23,10),fill=ice)
    save(name)

canvas()
pen.ellipse((3,17,28,27),fill='#56536e',outline=moon)
for x,y in ((7,13),(11,19),(19,17),(14,11),(20,13),(5,20)):
    pen.ellipse((x,y,x+6,y+5),fill='#74697d',outline='#343046')
    pen.line((x+1,y+2,x+3,y+1),fill=rose)
pen.line((17,15,14,9,18,4),fill=moon)
pen.line((12,14,9,9,11,6),fill=blue)
save('ashes')

for name,col,hi,lo in [('gold-thread',gold,light,wood),('red-thread',red,rose,wine)]:
    canvas()
    pen.ellipse((5,4,25,24),fill=col,outline=hi)
    for k in (0,4,8):
        pen.line((8,11+k,17,6+k,22,11+k),fill=lo,width=2)
        pen.line((9,12+k,17,7+k,21,11+k),fill=hi)
    pen.line((18,6,9,21,14,24,22,23,24,26,28,28),fill=lo,width=3)
    pen.line((18,6,9,21,14,24,22,23,24,26,28,28),fill=hi)
    save(name)

canvas()
pen.polygon([(14,3),(20,4),(24,10),(22,15),(28,27),(16,24),(5,27),(10,12),(9,9)],fill=wine,outline=rose)
pen.ellipse((10,5,22,15),fill=red)
pen.ellipse((14,8,22,16),fill=dark)
pen.polygon([(12,14),(17,15),(11,24),(7,25)],fill=red)
pen.line((19,16,24,24),fill=red,width=2)
shine(16,16,gold)
save('cloak')

canvas()
pen.line((4,3,14,12,20,11,27,3),fill=oak,width=2)
pen.polygon([(11,10),(22,11),(24,18),(18,25),(9,28),(14,20)],fill=moon,outline=ice)
pen.polygon([(13,13),(19,12),(19,19),(12,25),(16,18)],fill=ivory)
pen.rectangle((11,10,22,13),fill=gold,outline=wood)
save('fang')

canvas()
pen.polygon([(4,6),(9,7),(14,18),(24,17),(29,21),(26,24),(15,24),(9,18),(7,27),(4,26)],fill=blue,outline=ice)
pen.polygon([(5,8),(15,19),(26,20),(24,22),(15,22),(7,15)],fill=aqua)
shine(20,17)
save('slipper')

canvas()
pen.polygon([(7,5),(18,8),(27,3),(24,17),(16,28),(13,16),(5,22)],fill=blue,outline=ice)
pen.polygon([(18,9),(26,5),(18,22),(13,14)],fill=moon)
pen.line((8,15,13,10),fill=ice)
shine(24,10)
save('mirror-shard')

canvas()
pen.polygon([(8,5),(23,5),(21,12),(17,16),(22,21),(24,26),(7,26),(10,20),(14,16),(9,11)],
            fill=blue,outline=ice)
pen.polygon([(11,10),(20,10),(16,15)],fill=gold)
pen.polygon([(9,25),(16,20),(22,25)],fill=gold)
pen.line((16,14,16,22),fill=light)
for y in (3,26):
    pen.rectangle((5,y,26,y+2),fill=gold,outline=wood)
save('hourglass')

for name,lo,mid,hi in [('straw-heart',wood,gold,light),('tin-heart',blue,moon,ice)]:
    canvas()
    pen.polygon([(4,11),(7,6),(12,6),(16,10),(20,6),(26,6),(28,12),(25,18),(16,27),(6,18)],fill=lo,outline=hi)
    pen.polygon([(6,12),(9,7),(15,11),(17,13),(24,8),(26,13),(16,24)],fill=mid)
    if name=='straw-heart':
        for j in range(4):
            pen.line((8+j,10+3*j,23-j,8+3*j),fill=lo)
        pen.line((10,5,20,24),fill=hi)
    else:
        pen.line((14,9,16,25),fill=lo,width=2)
        for y in (13,17,21):
            pen.point((15,y),fill=hi)
        shine(10,11)
    save(name)

canvas()
pen.polygon([(4,7),(11,4),(19,7),(27,4),(28,24),(19,27),(11,24),(4,27)],fill='#d6a266',outline=light)
pen.polygon([(11,5),(18,8),(18,25),(11,22)],fill=oak)
pen.line((6,21,12,18,17,19,19,15,24,14),fill=wood,width=2)
pen.line((18,8,24,14),fill=wine,width=2)
pen.line((18,14,24,8),fill=wine,width=2)
save('map')

canvas()
pen.polygon([(5,4),(23,4),(27,8),(27,28),(7,28),(4,25)],fill=wine,outline=oak)
pen.rectangle((6,5,24,24),fill='#783142',outline=gold)
pen.rectangle((8,24,26,27),fill=light)
pen.line((10,5,10,23),fill=oak)
pen.polygon([(18,8),(22,14),(18,20),(14,14)],fill=gold)
pen.line((21,4,16,12,19,15,16,23),fill=dark,width=2)
save('book')

canvas()
pen.polygon([(3,12),(20,5),(28,10),(28,19),(12,26),(3,21)],fill=wine,outline=rose)
pen.polygon([(3,12),(20,5),(28,10),(12,18)],fill='#cf6d55',outline='#e8976e')
pen.polygon([(4,13),(11,18),(11,24),(4,20)],fill='#ad4b42')
pen.line((14,19,25,14),fill=red)
save('brick')

canvas()
for k in range(3):
    x,y=3+7*k,17-7*k
    pen.ellipse((x,y,x+10,y+10),outline=blue,width=4)
    pen.arc((x,y,x+10,y+10),110,305,fill=ice,width=2)
    pen.arc((x+2,y+2,x+9,y+9),290,450,fill=moon)
save('chain')

for name,size in [('match',2),('last-match',3)]:
    canvas()
    pen.line((6,27,23,8),fill=oak,width=size+1)
    pen.line((6,26,23,7),fill=light,width=size-1)
    pen.ellipse((19,3,27,11),fill=wine,outline=rose)
    pen.ellipse((20,4,25,9),fill=red)
    pen.line((21,6,23,5),fill=rose)
    if name=='last-match':
        shine(10,9)
        shine(23,20,gold)
        pen.line((6,18,13,24),fill=red,width=2)
        pen.ellipse((8,18,13,23),outline=gold)
    save(name)

canvas()
pen.ellipse((15,3,28,16),outline=oak,width=5)
pen.ellipse((15,3,28,16),outline=light,width=2)
pen.line((5,26,18,13),fill=gold,width=4)
pen.line((9,22,13,26),fill=gold,width=3)
pen.line((5,26,19,12),fill=light)
shine(25,6)
save('key')

canvas()
pen.polygon([(5,24),(13,14),(12,8),(16,13),(24,4),(26,5),(19,15),(26,14),(14,19),(9,28)],
            fill=wood,outline='#d39558')
pen.line((8,24,15,16,23,8),fill=gold)
pen.polygon([(17,10),(10,6),(11,2),(17,5)],fill=moss,outline='#91c597')
save('twig')

canvas()
pen.polygon([(7,21),(21,5),(28,3),(25,10),(11,24)],fill=blue,outline=ice)
pen.polygon([(9,21),(22,6),(26,5),(15,18)],fill=moon)
pen.line((5,27,12,20),fill=oak,width=4)
pen.line((5,16,16,27),fill=ice,width=3)
pen.line((6,16,16,26),fill=aqua)
shine(21,7)
save('frost')

canvas()
for pts in [[(8,27),(15,16),(23,10),(23,4)],[(14,19),(23,19),(27,14)],[(12,21),(8,16),(8,9)],
            [(17,15),(14,10),(16,5)]]:
    pen.line(pts,fill=wine,width=5)
    pen.line(pts,fill=rose,width=3)
    pen.line(pts,fill=red)
    pen.ellipse(tuple(v-1 for v in pts[-1])+tuple(v+1 for v in pts[-1]),fill=ivory)
pen.ellipse((13,13,19,19),fill=aqua,outline=ivory)
save('coral')

canvas()
pen.polygon([(4,27),(10,15),(6,11),(12,13),(17,6),(21,7),(28,2),(25,11),(28,14),
             (21,13),(17,21),(11,21)],fill='#644051',outline='#ec8b6b')
pen.line((6,26,17,14,24,7),fill=red,width=2)
pen.line((7,19,14,27),fill=gold,width=2)
pen.ellipse((15,10,21,16),fill=red,outline=wine)
pen.ellipse((17,12,19,14),fill=rose)
save('thorn')

canvas()
pen.line((5,3,15,13,24,3),fill=gold,width=2)
pen.ellipse((8,9,23,28),fill=plum,outline=light,width=2)
pen.ellipse((11,11,20,25),fill=lavender)
pen.line((13,19,18,14),fill=ice,width=2)
pen.line((14,22,18,18),fill=moon)
shine(11,13)
save('glass')
