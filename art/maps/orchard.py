from marks import *

MOSS = colors('0c1822 112736 1e4346 306158 589272 9fc48c')
RED = colors('1c1220 40182a 742034 ae3440 e45a44 f49558')
TEAL = colors('0c1822 112838 1b3845 2c5558 458272 84c395')
ROCK = colors('142130 263340 435663 688883 9db8a4 d3e3bc')


def leaves(palette, seed, width=64, height=45):
    img = paper(width,height)
    d = ImageDraw.Draw(img)
    rng = Random(seed)
    a,b,c,f,g,h = palette
    for row in range(4):
        for i in range(4):
            cx = int(width*(i+1)/5 + rng.randint(-3,3))
            cy = int(height*(4-row)/5 + rng.randint(-2,2) + (2 if i in (0,3) else -1))
            radius = rng.randrange(7,13)
            rect = (cx-radius, cy-radius+3, cx+radius, cy+radius-2)
            d.ellipse(rect, fill=a if row==0 else b)
            for _ in range(18):
                angle = rng.random()*2*pi
                x = int(cx+cos(angle)*radius*.8)
                y = int(cy+sin(angle)*(radius-3))
                d.ellipse((x-3,y-2,x+2,y+2), fill=a if y>cy else b)
            for _ in range(38):
                x = rng.randint(cx-radius+2, cx+radius-2)
                y = rng.randint(cy-radius+4,cy+1)
                tone = rng.choice([b,c,c,f]) if row<2 else rng.choice([c,c,f,f,g])
                d.line((x,y,x+2,y-1), fill=tone)
                if rng.random()<.5:
                    d.line((x+1,y+1,x+2,y), fill=c)
                if y<cy-4 and rng.random()<.1:
                    d.point((x+1,y-1),fill=h)
    return img


def tree(m, x, y, palette, seed, block=True):
    s = paper(72,78)
    d = ImageDraw.Draw(s)
    a,b,c,f,g,h = palette
    d.ellipse((4,61,68,76), fill=rgba(DARK,115))
    d.line((37,66,35,48,38,24),fill=DARK,width=10)
    for x1,y1 in ((11,38),(17,32),(63,22),(51,17),(31,19)):
        d.line((35,53,x1, y1+8,x1-2,y1),fill=DARK,width=4)
        d.line((35,53,x1,y1+8),fill=b)
    for end in (17,24,32,43,51):
        d.line((36,52,35+(end-35)*.4,65,end,70),fill=DARK,width=4)
        d.line((37,53,35+(end-35)*.4,65,end,70),fill=c)
    m.stamp(s,x,y+.46)
    m.stamp(leaves(palette,seed),x,y-1.45, True)
    if block:
        m.block(x-.36,y-.3,.72,.6)


def forest(m, palette, gap):
    rng = m.rng
    for x in range(0, m.w+2, 2):
        if gap is None or abs(x-gap-.5)>2:
            m.stamp(leaves(palette,rng.randrange(100)),x,1.75+rng.random()*.6,True)
        m.stamp(leaves(palette,rng.randrange(100)),x,m.h+1.9+rng.random()*.8,True)
    for x in (-.4,m.w+.4):
        for y in range(1,m.h+4,2):
            m.stamp(leaves(palette,rng.randrange(100),57,48),x,y,True)


def flowers(m, x, y, width, height, palette, tints, density=25):
    rng = m.rng
    w,h = int(width*TILE),int(height*TILE)
    img = paper(w,h)
    d = ImageDraw.Draw(img)
    for y1 in sorted(rng.randint(3,h-1) for i in range(int(density*width*height))):
        x1 = rng.randint(1,w-1)
        col = rng.choice(palette[2:5])
        d.line((x1,y1,x1+1,y1-2), fill=col)
        d.point((x1-1,y1-1),fill=palette[3])
        if rng.random() < .18:
            color = rng.choice(tints)
            d.line((x1-1,y1-3,x1+1,y1-3),fill=color)
            d.line((x1, y1-4, x1, y1-2),fill=color)
            d.point((x1,y1-3), fill=GOLD)
    m.stamp(img,x,y)


def basin(m,x,y):
    s = paper(57,60)
    d = ImageDraw.Draw(s)
    a,b,c,f,g,h = ROCK
    d.ellipse((1,43,55,57),fill=rgba(a,160))
    for k in range(45,28,-1):
        d.ellipse((7,k-9,49,k+9),fill=(b if k%5==0 else c))
    for k in range(3):
        for j in range(7):
            u = 28+int(21*cos((j+k%2*.5)*pi/6))
            v = 31+k*5+int(9*sin(j*pi/6))
            d.line((u,v,u,v+3),fill=b)
    d.ellipse((4,19,52,40),fill=g,outline=a)
    d.ellipse((6,19,50,37),fill=f,outline=h)
    d.ellipse((11,22,45,34),fill=a,outline=c)
    d.ellipse((25,25,31,30),fill='#b4ebdf')
    d.line((23,28,33,28),fill='#5fb2c8')
    for j in (8,46):
        d.rectangle((j-1,4,j+2,32),fill=b,outline=a)
        d.line((j,6,j,31),fill=f)
    d.rectangle((6,4,50,7),fill=b,outline=a)
    d.line((5,4,51,4),fill=g)
    d.line((32,7,32,22),fill=g)
    d.rectangle((29,6,35,10),fill=WOOD[2])
    d.ellipse((27,21,37,26), fill=WOOD[2], outline=a)
    for k in range(10):
        d.line((7+k*3,34+k%3,8+k*3,33+k%3),fill=MOSS[3])
    m.stamp(s,x,y+.4)
    m.glow(x,y-1.45,2.4,'#92f8d6',93)


def grave(m,x,y):
    s = paper(25,26)
    d = ImageDraw.Draw(s)
    a,b,c,f,g,h = ROCK
    d.ellipse((0,18,24,25),fill=a)
    d.ellipse((4,0,20,17),fill=f,outline=b)
    d.rectangle((4,9,20,22), fill=c,outline=b)
    d.rectangle((6,8,17,19),fill=f)
    d.line((12,4,9,10,12,8,15,10,12,4),fill=g)
    d.line((12,9,12,17),fill=b)
    d.rectangle((2,19,22,22),fill=c,outline=a)
    d.line((3,19,21,19),fill=g)
    m.stamp(s,x,y)


def garden():
    m = Board('moonlit-garden',40,30,'102331 153041 183845 2a4f53 497865',
              '263841 354d54 3c565c 4d6b6f 7aa499',61)
    m.base()
    m.spawn(20,26)
    m.add('Exits','next','exit',19,0,3,2,destination='winter')
    m.add('Exits','south-entry','entry',19,28,3,2)
    for rect in ((0,0,1,30),(39,0,1,30),(1,0,18,1),(22,0,17,1),(1,29,18,1),(22,29,17,1),
                 (14,14,3,5),(26,14,4,5),(19,14,2,2)):
        m.block(*rect)
    m.add('Interactions','old-well','story',19,16,2,2)
    m.add('Interactions','west-marker','story',11,17,2,2)
    m.add('Interactions','test-npc','story',8,22,3,3)
    m.event('rest',26,22)
    m.roadline([(20,30),(20,21),(19,17),(19,12),(20,9),(20,0)],1.55)
    m.roadline([(19,20),(15,21),(9,23),(6,22),(6,18),(12,17),(12,13),(19,12)],.86)
    m.roadline([(19,20),(26,22),(31,21),(32,18),(32,12),(24,10),(20,10)],1)
    for side in (10,30):
        m.roadline([(20,9),(side,8),(side,5)],.76)
    m.finish_road()
    for x,y,w in ((15.5,19,3),(28,19,4)):
        base = paper(w*TILE,82)
        d = ImageDraw.Draw(base)
        d.rounded_rectangle((0,0,w*TILE-1,81),radius=4,fill=ROCK[2],outline=ROCK[0])
        d.rounded_rectangle((2,2,w*TILE-3,75),radius=3,fill=ROCK[1],outline=ROCK[4])
        m.stamp(base,x,y)
        flowers(m,x,y-.4,w-.5,4.35,MOSS,colors('98cad8 bbadd3 e9e1ca 9fcaba'),24)
    for x,y,w,h in ((4,13,3,3),(34,17,3,2),(23,15,2,1),(15,25,3,1),(26,8,2,2),
                    (14.5,8,4,1),(10,26,3,1),(30,25,3,2),(5,19,2,1),(17,10,2,1),
                    (25,27,2,1),(36,9,3,2),(6,6,4,3),(32,7,2,1),(7,15,3,1)):
        flowers(m,x,y,w,h,MOSS,colors('b9dccc 98c8c8 d4ceba'),9)
    for x,y in ((4,8),(8,8),(14,6),(15,12),(24,7),(30,5),(34,9),(37,11),(4,17),
                (9.5,15.5),(9.5,19.5),(35,19),(10,28),(4,24),(33,27),(36,25)):
        tree(m,x,y,TEAL,int(x*4+y),False)
        m.add('Collision','trunk-'+str(x)+'-'+str(y),'trunk',x-.29,y-.45,.58,.5)
    for x,y in ((17.3,25),(23.5,25),(17,12),(23.5,12),(17,6),(23.5,6),(8,24),(33,14),(6,10)):
        lantern(m,x,y,'#fcd896')
    for x,y in ((11,6),(31,6),(12,26),(31,20),(23,21),(10.5,18.5)):
        grave(m,x,y)
    basin(m,20,16)
    bench(m,26.5,22.1)
    arch(m,20.5,4.3,ROCK)
    forest(m,TEAL,20)
    m.export()


if __name__=='__main__':
    garden()
