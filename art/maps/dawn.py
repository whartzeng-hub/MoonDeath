"""归途 • independent, native 720 × 405 pixel plate for the closing pages.

Run 'python art/maps/dawn.py [output.png]' using Pillow. Stage functions are
ordered from the sky to the dune. All coordinates are painted at native size.
"""
from functools import lru_cache
from math import cos, sin, hypot
from pathlib import Path
from random import Random
import sys
from PIL import Image, ImageDraw

rng = Random(73)
rand, pick = rng.randint, rng.choice
W, H = 720, 405
SUN, SKYLINE = 466, 161
plate = Image.new('RGB', (W, H))
draw = ImageDraw.Draw(plate)
pixel = plate.load()


@lru_cache(None)
def rgb(color):
    if isinstance(color, tuple):
        return color
    return tuple(bytes.fromhex(color))


def mix(a, b, amount):
    amount = min(1, max(0, amount))
    return tuple(round(x + (y - x) * amount) for x, y in zip(rgb(a), rgb(b)))


def gradient(y, stops):
    for (a, top), (b, bottom) in zip(stops, stops[1:]):
        if y <= b:
            return mix(top, bottom, (y - a) / (b - a))
    return rgb(stops[-1][1])


def shape(c, *coords):
    draw.polygon(coords, fill=rgb(c))


def stroke(c, *coords, width=1):
    draw.line(coords, fill=rgb(c), width=width)


def oval(c, x, y, rx, ry):
    draw.ellipse((x-rx, y-ry, x+rx, y+ry), fill=rgb(c))


def star(x, y, size=3):
    stroke('fffadf', x-size, y, x+size, y)
    stroke('fffadf', x, y-size-1, x, y+size+1)
    oval('fffff0', x, y, 1, 1)


def sky():
    colors = [(0, '5278a2'), (49, '96abc2'), (99, 'f8baaf'),
              (128, 'ffd9ad'), (161, 'fff4bb')]
    for y in range(SKYLINE):
        tone = gradient(y//3*3, colors)
        for x in range(W):
            radius = hypot(x-SUN, (y-131)*1.25)
            haze = .85 * max(0, 1-radius/245)**1.7
            pixel[x,y] = mix(tone, 'fff8c9', round(haze*40)/40)
    for r, c in [(65, 'ffe5a9'), (59, 'ffecae'), (54, 'fff3b8'),
                 (51, 'fff8c5'), (49, 'fffcd9'), (47, 'fffee4')]:
        oval(c, SUN, 132, r, r)
    # Narrow bands of illuminated vapour across the rising sun.
    for x, y, w in [(377,105,93), (387,107,44), (457,142,114), (485,144,79),
                    (410,153,75), (434,136,27), (486,117,41), (510,120,64)]:
        stroke('ffe8b7', x, y, x+w, y)
        stroke('fffbd2', x+8, y-1, x+w-21, y-1)
    for x,y,w,h,top,base in [
            (178,66,258,34,'8f9bbe','d8afbe'),
            (680,54,238,52,'8691b6','dfaabc'),
            (631,89,183,24,'bf9eb5','f3b6b0'),
            (307,119,181,22,'d498a9','f8c4ae'),
            (71,120,250,64,'9996b3','e3a9b1'),
            (522,76,97,12,'f2c1b6','f8cbb3'),
            (568,125,110,11,'f0b8ac','ffceac'),
            (363,39,113,12,'98abc4','dbb8c1')]:
        puffs = [(x + rand(-w//2,w//2), rand(3,h+2)) for _ in range(w//9)]
        for t in range(h,-1,-1):
            c = mix(base, top, round(t/h*7)/7)
            for u, r in puffs:
                if t >= r:
                    continue
                s = round((r*r-t*t)**.5 * 1.45)
                stroke(c, u-s, y-t, u+s, y-t)
        for _ in range(25):
            u = x+rand(-w//2,w//2)
            v = y+rand(-4,5)
            stroke(pick((base,'ffd3b2','f9bba8')), u, v, u+rand(5,46), v)
    for x,y,s in [(330,85,8),(363,80,5),(380,92,4),(578,62,6),(591,57,4)]:
        stroke('78577a', x-2*s, y-s//2, x-s, y-s//2+1, x,y+2,
               x+s, y-s//2, x+2*s,y-s//2-1)


def cape():
    shape('c198a9', 0,131,81,119,147,133,201,114,265,134,293,128,332,145,
          343,142,353,144,369,140,394,152,408,153,422,161,0,162)
    shape('ab8196', 0,148,120,135,206,147,265,139,293,152,310,150,
          318,152,342,151,367,161,0,161)
    shape('b9899c', 532,161,565,150,574,151,604,139,627,147,720,106,720,161)
    shape('805f83', 559,162,586,157,603,149,611,141,633,135,650,136,
          664,131,677,134,681,138,720,149,720,165)
    shape('715675', 591,162,618,145,634,139,627,154,651,140,
          667,140,693,152,701,156,720,158,720,166)
    shape('675371', 617,156,637,155,656,144,677,147,709,160,720,165,661,165)
    for x,y,w in [(608,150,6),(620,142,7),(646,139,5),(661,139,7),(677,145,4)]:
        shape('e9a086', x-w,y, x-w,y-6, x-2,y-11, x+w,y-5,x+w,y)
        shape('905c69', x,y, x,y-6, x+w,y-6,x+w,y)
        stroke('ffd296', x-w-1,y-6,x-2,y-11,x+w+1,y-6)
        stroke('805f83', x-3,y-4,x-3,y-2)
    # A second, tiny lantern at the end of the headland.
    shape('785673', 624,138,628,94,637,94,641,138)
    shape('ffdaa2', 625,136,629,94,632,94,630,134)
    shape('d98075', 626,117,639,117,639,123,626,123)
    stroke('785673',622,98,642,98,width=2)
    stroke('795579',628,90,628,97,637,97,637,90,628,90,width=2)
    shape('9c5762',624,90,632,82,640,90)
    stroke('795579',632,79,632,85)
    star(632,94,2)
    for _ in range(165):
        x, y = rand(602,719), rand(135,163)
        if pixel[x,y] in (rgb('715675'),rgb('675371'),rgb('805f83')):
            h = rand(3,9)
            shape(pick(['5c5170','785572','855974']), x-2,y,x,y-h,x+2,y)


def shore(x):
    return round(314 - (x-390)*.256 + 13*sin(x/63) + 4*cos(x/19) + 1.5*sin(x/9))


def ocean():
    colors = [(161,'dd9ca1'),(172,'a988a3'),(182,'7e7792'),(208,'5e83a4'),
              (229,'90b0b5'),(269,'c4979f'),(303,'8980a0'),(335,'aca0a7'),(405,'607493')]
    sand = [(230,'efb891'), (273,'f5c895'), (339,'d89580'), (405,'b07482')]
    for y in range(SKYLINE,H):
        c = gradient(y//3*3, colors)
        d = gradient(y//3*3, sand)
        for x in range(W):
            wet = y - shore(x)
            strength = round(max(0, 1-abs(x-SUN)/(133+.36*(y-SKYLINE)))**2*20)/20
            if wet < 0:
                tint = mix(c, 'fff8bc', strength*.85)
            elif wet < 17 + 5*cos(x/35):
                tint = mix('bd8892','ffd79d', strength)
            else:
                tint = mix(d,'fff3bd', strength*.69)
            pixel[x,y] = tint
    for _ in range(5200):
        x,y = rand(0,W-1), rand(SKYLINE,404)
        if y > shore(x):
            if rand(0,2) == 0:
                c = mix(pixel[x,y],pick(('fff5ca','905371')), .4)
                stroke(c, x,y,x+rand(0,4),y)
            continue
        width = rand(2,19)
        lit = abs(x-SUN) < rand(32,134)
        c = pick(('fffacc','fffdd1','ffd899','f99a76')) if lit else pick(('bdc9c3','517190','e7a897','f2d9b6'))
        c = mix(pixel[x,y], c, rand(15,82)/100)
        stroke(c, x, y, x+width, y)
    for _ in range(390):
        y = rand(SKYLINE,317)
        x = SUN + round(rng.gauss(0,22 + (y-161)*.24))
        if y >= shore(x) + 13:
            continue
        stroke(pick(('ffffe8','fffac7','ffefaf')), x-4, y, x+rand(2,21), y)
    for index in [3,2,1,0]:
        prev = None
        drift = 0
        for x in range(W):
            b = .5**index
            drift = max(-4, min(4, drift+pick((0,0,0,0,0,1,-1))))
            y = round((shore(x)-SKYLINE)*(.55**index)+SKYLINE +
                      4*sin(x/13+index*9)*b + 2*cos(x/7)*b + drift*b*.8)
            if prev is None:
                prev = y
            light = abs(x-SUN)<rand(18,131)
            if index == 0 or rand(0,5) > index:
                c = 'f7c490' if light else '79a2b1'
                h = round(b * (7 + 3*sin(x/7) + 1.2*cos(x/3) + rand(-1,1)))
                stroke(c, x,y-1,x,y-h)
            if index == 0:
                stroke('956e87',x-1,prev+3,x,y+3,width=2)
            if index == 0 or sin(x/(15+index*12)) > -.41:
                c = 'fffbd3' if light else 'ffe6cf' if index == 0 else 'b8ced0'
                stroke(c, x-1, prev, x, y, width=1+round(2*b))
                if rand(1,5) == 2:
                    stroke(c,x,y-3,x+rand(0,6),y-rand(3,4))
                if rand(0,2) == 1:
                    u = y-rand(1,round(b*15)+1)
                    stroke(c,x,u,x+rand(0,5),u)
                if index == 0 and rand(1,6) == 6:
                    u = y-rand(5,11)
                    stroke('fffbd3', x-3,u,x+3,u-1,x+6,u+1)
            prev = y
    for x,y,n in [(419,171,3),(447,205,4),(485,217,2),(396,235,2),
                  (461,263,3),(424,280,4),(605,199,2),(362,215,2),(571,180,2)]:
        star(x,y,n)


def beach():
    for i in range(8):
        x = 530 + 9*i + (-1)**i*9
        y = 337 + 13*i
        oval('ad7377', x, y, 3,3)
        oval('ad7377', x-2,y-4, 4,3)
        stroke('f6bb90',x-3,y+3,x+1,y+4,x+4,y+2)
        for j in range(3):
            stroke('995b69',x-6+j*3,y-6,x-5+j*3,y-7)
    for x,y,n in [(401,363,6),(669,309,7),(633,353,4),(451,332,4),(478,374,8),(581,291,3)]:
        oval('ae6973',x+2,y+1,n+1,2)
        oval('f8bc9a',x,y-n//2,n,n//2+1)
        for angle in range(-60,70,30):
            u,v = round(sin(angle/57)*n),round(cos(angle/57)*n)
            stroke('fff9c4',x,y,x+u,y-v)
            stroke('dc8b7c',x+1,y,x+u+1,y-v)
        stroke('ffdda6',x-2,y,x+2,y)


def dune():
    for _ in range(280):
        x = pick([rand(0,375), rand(612,750)])
        y = rand(375,440) - max(0, x-641)//2
        tip, h = x+rand(-16,13), rand(7,35)
        c = pick(('78586a','554763','435361','546566','85676a','aa7769'))
        shape(c,x-2,y, x-2,y-h//2, tip,y-h, x+2,y-h//3,x+3,y)
        stroke('d89576',x-2,y-h//2,tip,y-h)
    for x,y in [(650,368),(674,350),(395,390),(378,371),(690,384),(614,396),(258,351)]:
        stroke('63576b',x+5,y+29,x,y+3,width=2)
        for i in range(5):
            a = i*1.257
            u, v = round(sin(a)*8), round(cos(a)*7)
            shape('ffd09f',x,y,x+u//2-v//3,y+v//2+u//3,x+u,y+v,
                  x+u//2+v//3,y+v//2-u//3)
            stroke('fff5b9',x,y,x+u,y+v)
        oval('ea8758',x,y,2,2)


def seabird():
    # Jingwei's two ribbon feathers and the small blue stone.
    shape('75415c', 491,101,510,92,531,90,524,93,508,96,502,100,519,98,536,101,
          511,102,500,106,488,109,474,108,467,103,474,98,487,98)
    shape('b64f52', 477,100,491,96,507,87,521,85,503,91,496,97)
    shape('e79368', 471,104,482,103,498,99,489,107,482,108)
    shape('a54c5e', 477,100,462,89,449,85,458,92,462,99)
    shape('82405e', 480,101,476,82,463,65,481,72,494,81,496,97)
    shape('d05f56', 481,96,477,82,468,69,481,74,492,83,495,97)
    for i in range(3):
        stroke('ffb773',472+i*4,72+i*2,481+i*4,84+i*2,483+i*4,93+i)
    oval('6f3858',469,101,7,6)
    stroke('f7c38a',465,103,475,105,482,108)
    oval('ffe2a0',467,100,1,1)
    shape('6d3651',463,99,455,104,465,104)
    oval('547591',458,106,3,3)
    stroke('cdeddf',455,105,458,104)


def kitten():
    oval('96576d',606,322,26,4)
    ink = '282742'
    for tail in [(600,317,615,316,624,310,627,303,634,299,641,300,645,304),
                 (595,319,623,320,634,317,642,318,649,322,657,321,661,317)]:
        stroke(ink,*tail,width=6)
        stroke('514765',*tail,width=2)
        stroke('efd4b4',*tail[-4:],width=5)
    shape(ink, 582,318,581,297,577,291,581,281,580,269,589,275,
          597,275,606,269,606,282,609,290,604,294,603,301,610,310,
          612,319,607,322,580,322,578,319)
    shape('49405c', 585,280,593,278,603,280,604,286,597,293,589,292)
    shape('463959', 585,298,596,296,600,301,596,313,591,318,588,312)
    stroke('ea835b',583,294,595,296,602,293,width=2)
    stroke('ffd494',582,279,581,271,588,276,598,276,605,270)
    stroke('ffd494',582,318,582,299,578,291,580,284)
    stroke('715165',577,285,568,281)
    stroke('715165',578,287,570,287)
    stroke('715165',606,287,614,284)


def child():
    # Bare feet, cuffed trousers, traveller's blue sailor collar.
    ink, skin = '34304c', 'd48773'
    oval('a55e6b',535,324,42,4)
    oval('c47d76',552,328,23,2)
    for x in (513,539):
        shape('764d63',x,282,x+14,282,x+12,315,x+15,320,x+14,324,x+2,324,
              x-2,322,x,315)
        shape(skin,x+1,291,x+12,293,x+10,315,x+13,321,x+2,321,x+3,315)
        stroke('ffd895',x+2,291,x+2,313,x,319,width=2)
        stroke('eba077',x+2,321,x+7,322,x+12,321)
    shape(ink,509,266,553,267,557,293,552,300,536,299,531,286,528,299,
          508,297,506,292)
    shape('455277',510,273,528,279,523,297,510,294)
    shape('384665',540,275,551,273,553,295,539,295)
    for x in (508,536):
        stroke('8296a5',x,292,x+17,294,width=4)
        stroke('adafae',x,290,x+15,292)
    # The sketchbook, open on the page of the seas.
    shape('884558',496,261,474,255,479,218,495,224,514,221,514,263)
    shape('fff1bf',494,256,476,252,479,217,495,222,514,217,513,255)
    stroke('cca992',495,222,494,255)
    stroke('b57770',481,234,486,230,491,235,484,233,489,239,487,236)
    stroke('a16b78',477,245,485,243,489,246,493,244)
    stroke('e3b784',476,249,485,247,491,250)
    shape('794559',510,240,490,250,480,245,476,249,480,258,495,265,514,254)
    shape(skin,511,241,491,254,479,248,481,256,495,262,513,252)
    stroke('ffe0a6',506,244,490,252,482,248,479,244,477,245,width=2)
    shape('4c405b',521,213,508,218,501,227,497,245,509,254,505,273,528,277,
          542,275,556,277,553,248,565,242,559,223,544,213)
    shape('e1bbb0',510,221,519,216,540,216,555,222,563,241,551,245,554,275,
          538,273,528,275,507,271,511,253,499,244,503,228)
    shape('fbe6bc',510,221,519,216,537,216,529,255,516,260,509,270,512,248,
          500,245,505,227)
    stroke('fff5cf',499,243,504,226,509,221,width=2)
    shape('a1798d',539,270,548,252,548,268,553,273)
    stroke('b88c93',510,269,520,260,535,259)
    shape('8c526d',553,247,564,242,567,253,565,264,568,273,563,277,558,276,558,263)
    shape('dc8f77',554,247,562,245,565,253,563,264,566,272,562,275,560,272,559,260)
    stroke('f6b37e',563,247,566,254,565,263,567,270,width=2)
    stroke('ffda92',556,252,565,249,width=2)
    stroke('4b4563',555,250,564,247,width=2)
    stroke('a25152',549,283,561,270,573,259,width=2)
    stroke('ffd172',548,284,550,281)
    stroke('ffbb8c',560,269,563,272,566,271,width=2)
    # A scarf once fastened with a golden crescent.
    shape('273653',509,215,541,210,552,226,580,223,596,226,611,217,
          605,231,588,238,566,237,555,249,538,257,511,238)
    shape('305885',510,215,541,214,550,225,551,245,538,254,514,238)
    shape('527fa0',547,223,567,226,581,224,596,227,608,220,594,232,
          584,230,557,237)
    stroke('f2b16e',513,228,517,236,537,251,551,242)
    stroke('f1bd7d',556,230,575,228,590,232,598,230)
    oval('ffca79',535,236,6,6)
    oval('305885',538,234,5,5)
    star(540,234,1)
    # Short silver hair blown to the right by the sea breeze.
    shape('966281',510,211,501,193,504,177,514,167,526,163,545,166,556,177,
          559,192,565,200,557,198,557,206,551,214,542,212,535,220,517,215)
    shape('df937a',500,193,504,186,520,203,520,214,513,216,505,213,
          503,205,499,202)
    shape('d6babe',503,189,505,177,514,168,528,164,545,167,555,177,
          557,192,563,199,551,193,557,205,540,209,532,217,519,208,519,214,510,200)
    shape('ffe9ca',503,189,505,176,515,167,532,165,550,170,561,170,
          551,176,554,180,542,176,547,183,534,179,527,187,517,183,511,196,509,187)
    shape('b68ea6',517,191,521,203,527,207,527,198,534,209,541,207,
          538,194,546,201,553,201,558,207,539,213,535,217,519,209)
    stroke('fffbd9',500,193,504,180,514,169,529,165,548,169,561,168,width=2)
    stroke('fffbd9',510,174,516,162,522,161,529,166)
    stroke('fffbd9',522,172,541,162,550,163)
    stroke('f7d4b7',542,181,554,189,566,189)
    stroke('ffe9bc',500,196,499,202,503,204,505,212,510,215)
    stroke('764661',504,197,506,199,width=2)


def margins():
    # Quieter left page for text, with the moonlit palette under the dawn.
    for x in range(420):
        k = min(1, (420-x)/235)
        for y in range(H):
            t = (.69+.19*k) * k*k*(3-2*k)
            pixel[x,y] = mix(pixel[x,y], '293654', t)


if __name__ == '__main__':
    sky()
    ocean()
    cape()
    beach()
    dune()
    seabird()
    kitten()
    child()
    margins()
    file = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[2] / 'public/assets/dawn.png'
    plate.save(file, optimize=True)
