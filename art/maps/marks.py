"""Pixel inks and reusable 16 px scale stamps for the eight picture-book scenes."""
from paint import *

COLD = colors('101528 223254 3b5272 688bad b5d0df e4f2f9')
WOOD = colors('1c1422 442c3a 754447 a4674e d6915c f5c486')


def fir(palette, seed=0, snow=False):
    s = paper(55,79)
    d = ImageDraw.Draw(s)
    a,b,c,f,g,h = palette
    r = Random(seed)
    d.ellipse((4,63,52,78), fill=rgba(DARK,110))
    d.polygon([(23,52),(31,50),(30,69),(36,72),(20,72),(25,68)],fill=a)
    d.line((26,60,26,68,23,71),fill=c)
    for level in range(5,-1,-1):
        width = level*4+6
        y = 18+level*9
        for x in range(-width,width+1):
            pct = abs(x)/width
            base = int(y-5+pct*6+sin(x*1.1)*2+r.randrange(-1,2))
            top = int(y-17+13*pct)
            d.line((27+x,top,27+x,base), fill=a)
            d.line((27+x,top+1,27+x,base-r.randint(2,6)), fill=b)
            d.line((27+x,top,27+x,base-7), fill=c if x<0 else b)
            if snow:
                d.line((27+x,top,27+x,top+r.randint(2,6)),fill=f)
                d.line((27+x,top,27+x,top+r.randint(1,3)),fill=g if x<2 else f)
            elif r.randrange(3):
                d.line((27+x,top,27+x,top+r.randrange(1,4)),fill=f if x<0 else c)
            if x<2 and r.random()<.42:
                d.point((27+x,top), fill=h if snow else g)
    return s


def pine_edge(board, palette, gap, snow=False):
    """Stagger boughs along the side walls and across the foreground."""
    for i in range(-2, board.h+3, 2):
        for x in (board.rng.random()*.9-.3, board.w-board.rng.random()*.9+.3):
            board.stamp(fir(palette,i,snow),x,i+.5,True)
    for i in range(0,board.w+1,2):
        if gap is None or abs(i-gap-.5)>2:
            board.stamp(fir(palette,i,snow),i,1.6+board.rng.random(),True)
        board.stamp(fir(palette,i+30,snow),i,board.h+2.6+board.rng.random(),True)


def house(kind,seed=1,lit=True):
    r = Random(seed)
    s = paper(102,94)
    d = ImageDraw.Draw(s)
    snowy = kind in ('bakery','snow')
    wall = COLD if snowy else WOOD
    if kind == 'straw':
        wall = colors('211527 523636 885843 c3884c eab765 fce1a3')
    elif kind == 'brick':
        wall = colors('1c172b 462c40 743c49 a9584e c9776a e1a586')
    a,b,c,f,g,h = wall
    d.ellipse((5,75,97,93), fill=rgba(DARK,135))
    d.rectangle((9,41,92,86),fill=a)
    for y in range(44,82,5):
        for x in range(11+y%2*6,85,12):
            d.rectangle((x,y,min(x+10,89),y+3), fill=r.choice([b,c,c]))
            d.line((x,y,x+8,y), fill=f if r.randrange(3)==1 else c)
    for x in (9,34,64,90):
        d.rectangle((x,41,x+2,85),fill=a)
    d.rectangle((40,58,58,86),fill=a)
    d.ellipse((40,49,58,67),fill=a)
    d.ellipse((42,51,56,65),fill=b)
    d.rectangle((42,57,56,86),fill=b)
    for x in range(43,56,3):
        d.line((x,56,x,82),fill=c)
    d.rectangle((52,69,53,71),fill=GOLD)
    d.rectangle((36,85,62,88),fill=b,outline=a)
    for x in (16,70):
        d.rectangle((x-2,51,x+16,74),fill=a)
        for i in (0,8):
            for j in (0,9):
                d.rectangle((x+i,53+j,x+i+6,60+j),fill='#e2904f' if lit else c)
                d.rectangle((x+i+1,54+j,x+i+5,58+j),fill='#ffda8f' if lit else b)
                if not lit:
                    d.line((x+i,54+j,x+i+4,58+j),fill=c)
        d.line((x-3,72,x+17,72),fill=g if snowy else f,width=2)
    d.rectangle((69,10,80,35),fill=b,outline=a)
    for i in range(12,33,5):
        d.line((70,i,76,i),fill=c)
    d.rectangle((67,9,82,12),fill=c,outline=a)
    if snowy:
        d.line((67,8,82,8),fill=h,width=3)
    d.polygon([(0,47),(20,12),(80,12),(101,47),(97,51),(4,51)],fill=a)
    for y in range(13,47,4):
        k = int(20-(y-12)*.55)
        d.rectangle((k,y,101-k,y+3),fill=b if not snowy else f)
        for x in range(k+1,101-k,5):
            if kind=='straw':
                d.line((x,y,x-1,y+r.randrange(3,8)),fill=r.choice((c,f,g)))
            elif snowy:
                d.rectangle((x,y,min(x+4,100-k),y+3),fill=r.choice((g,g,g,g,f)))
            else:
                d.rectangle((x,y,min(x+3,100-k),y+2),fill=r.choice((c,c,f)))
    if snowy:
        d.line((19,12,81,12),fill=h,width=3)
        for x in range(3,98):
            d.line((x,44,x,46+r.randrange(0,4)),fill=g)
            if x%7==0:
                d.line((x,46,x,51+r.randrange(0,7)),fill=h)
    d.polygon([(23,44),(49,11),(75,44)],fill=b,outline=a)
    d.line((22,44,49,10,76,44), fill=a,width=4)
    d.line((22,42,49,8,76,42), fill=h if snowy else g,width=2)
    d.ellipse((41,24,57,40), fill=a,outline=f)
    d.ellipse((44,27,54,37),fill=GOLD if lit else c)
    d.line((43,32,55,32),fill=a)
    d.line((49,26,49,38),fill=a)
    if kind=='bakery':
        d.rectangle((10,46,37,57),fill='#571e36',outline=a)
        d.ellipse((15,48,32,54), fill=GOLD)
        for x in (19,23,27):
            d.line((x+1,48,x-1,51), fill=WOOD[2])
        for x in range(62,92,4):
            d.rectangle((x,48,x+3,54), fill='#b24355' if x%8 else LIGHT)
    return s


def add_house(board,x,y,kind,seed=0,lit=True):
    # x / y give the door ledge, one short step north of the event.
    board.stamp(house(kind,seed,lit),x,y)
    board.block(x-2.55,y-4.7,5.1,4.35)
    if lit:
        board.glow(x-1.8,y-2,1.8,power=105)
        board.glow(x+1.65,y-2,1.8,power=105)


def lantern(board,x,y,tint=GOLD):
    s = paper(18,42)
    d = ImageDraw.Draw(s)
    d.ellipse((0,36,17,41),fill=rgba(DARK,100))
    d.rectangle((7,13,9,37), fill=DARK)
    d.line((7,17,7,34), fill=COLD[2])
    for i in (17,33,37):
        d.rectangle((5,i,11,i+1),fill=DARK)
    d.rectangle((4,7,12,15),fill=tint,outline=DARK)
    d.line((7,8,7,13),fill=LIGHT,width=2)
    d.polygon([(2,7),(8,1),(14,7)],fill=DARK)
    d.line((2,6,8,1,14,6),fill=COLD[4])
    board.stamp(s,x,y)
    board.glow(x,y-1.95,2,tint,130)


def arch(board,x,y,stone=COLD):
    a,b,c,f,g,h = stone
    s = paper(89,68)
    d = ImageDraw.Draw(s)
    for outer in range(8):
        col = (a,b,c,f,b,c,b,a)[outer]
        d.arc((5+outer,4+outer,83-outer,82-outer),180,360,fill=col)
    for pos in (5,75):
        d.rectangle((pos,39,pos+8,67),fill=a)
        for k in range(40,66,6):
            d.rectangle((pos+1,k,pos+7,k+4),fill=c)
            d.line((pos+2,k,pos+2,k+4),fill=f)
        for k in (37,62):
            d.rectangle((pos-3,k,pos+11,k+4),fill=b,outline=a)
            d.line((pos-2,k,pos+10,k),fill=f)
        board.block(x+(pos-44)/16,y-1,9/16,1)
    for k in range(9):
        angle = pi*k/8
        u,v = round(44+35*cos(angle)),round(42-35*sin(angle))
        d.ellipse((u-2,v-2,u+2,v+2),fill=f,outline=a)
    d.polygon([(44,0),(50,8),(44,18),(38,8)],fill=g,outline=a)
    d.polygon([(44,4),(47,8),(44,13),(41,8)],fill=h)
    board.stamp(s,x,y,True)


def bench(board,x,y):
    s = paper(35,22)
    d = ImageDraw.Draw(s)
    d.ellipse((0,14,34,21),fill=rgba(DARK,90))
    for i in (4,27):
        d.rectangle((i,1,i+2,18),fill=WOOD[0])
    for i in (3,8,12):
        d.rectangle((1,i,32,i+3),fill=WOOD[2],outline=WOOD[0])
        d.line((2,i,31,i),fill=WOOD[4])
    board.stamp(s,x,y)
    lantern(board,x-1.45,y)


def rail(board,x,y,width,snow=False):
    s = paper(width*16,19)
    d = ImageDraw.Draw(s)
    for j in (6,12):
        d.rectangle((0,j,width*16-1,j+2),fill=WOOD[2],outline=WOOD[0])
        d.line((0,j,width*16,j),fill=COLD[4] if snow else WOOD[3])
    for i in range(0,width*16,9):
        d.rectangle((i,3,i+3,17),fill=WOOD[2],outline=WOOD[0])
        d.point((i+1,6),fill=GOLD)
        if snow:
            d.rectangle((i-1,2,i+4,4),fill=COLD[4])
    board.stamp(s,x+width/2,y)
    board.block(x,y-.5,width,.5)
