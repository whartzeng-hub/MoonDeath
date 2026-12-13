from marks import *

REEF = colors('10152b 152442 22445a 2d6c80 69a9b4 b6d5ce')
AZURE = '#7de4e9'


def platform(m, rectangles, palace=False, hidden=()):
    land = set()
    for x,y,w,h in rectangles:
        land.update((u,v) for u in range(x,x+w) for v in range(y,y+h))
    # Hidden ledges use hand-painted hints in place of the regular stone floor.
    walkable = land.copy()
    for x, y, w, h in hidden:
        walkable.update((u, v) for u in range(x, x+w) for v in range(y, y+h))
    # Water collisions follow the contour of the stone, not its highlights.
    for y in range(m.h):
        start = None
        for x in range(m.w+1):
            if (x,y) in walkable or x==m.w:
                if start is not None:
                    m.block(start,y,x-start,1)
                    start = None
            elif start is None:
                start = x
    a,b,c,f,g = m.road
    for u,v in sorted(land):
        rng = Random(m.rng.randrange(18))
        s = paper(16,16)
        d = ImageDraw.Draw(s)
        if palace:
            d.rectangle((0,0,15,15), fill=c if (u+v)%2 else b, outline=a)
            d.line((1,14,1,1,14,1), fill=f)
            d.line((3,6,6,3),fill=c)
            d.line((11,13,13,11),fill=b)
            if not rng.randrange(5):
                d.line((15,7,11,11,7,10,5,15),fill=a)
        else:
            d.rectangle((0,0,15,15),fill=b)
            for k in range(11):
                x,y = rng.randrange(15),rng.randrange(15)
                d.line((x,y,x+rng.randrange(5),y),fill=rng.choice([a,c,c]))
                d.point((x+1,y-1),fill=f if not k%4 else c)
        if (u,v+1) not in land:
            d.rectangle((0,9,15,15),fill=a)
            d.line((0,9,15,9),fill=f)
            for j in (0,4,10):
                d.rectangle((j,10,j+2,13),fill=c)
            d.line((0,15,15,15),fill=REEF[4])
        if (u-1,v) not in land:
            d.line((0,0,0,14),fill=g)
            d.line((1,1,1,13),fill=f)
        if (u+1,v) not in land:
            d.line((15,0,15,14),fill=f)
        if (u,v-1) not in land:
            d.line((0,0,15,0),fill=g)
            d.line((2,1,13,1),fill=f)
        m.layers['Paths'].paste(s,(u*16,v*16))
    # Low waves, tiny foam rings and two-pixel flecks.
    d = ImageDraw.Draw(m.layers['GroundDetails'])
    for i in range(240):
        x,y=m.rng.randrange(m.w),m.rng.randrange(m.h)
        if (x,y) in land: continue
        x,y=x*TILE+m.rng.randint(1,7), y*TILE+m.rng.randint(0,13)
        if i%4:
            d.arc((x-3,y-2,x+5,y+2),15,155,fill=REEF[3])
            d.point((x+8,y+1),fill=REEF[4])
        else:
            d.line((x-2,y,x+3,y),fill=REEF[4])
            d.line((x,y-2,x,y+2),fill=REEF[3])


def coral(m,x,y,size=1):
    s = paper(39,50)
    d = ImageDraw.Draw(s)
    hues = colors('38253e 764661 ce7270 f0aa87') if size==1 else colors('16344c 23607a 52aec3 a5e1cf')
    rng = m.rng
    for k in range(9):
        u = rng.randint(2,36)
        v = rng.randint(5,30)
        path = [(20,46),(20,33),(u,v+8),(u,v)]
        for width,col in [(5,hues[0]),(3,hues[1]),(1,hues[2])]:
            d.line(path,fill=col,width=width)
        d.ellipse((u-1,v-1,u+1,v+1),fill=hues[3])
    m.stamp(s,x,y)


def stones(m,x,y):
    s = paper(41,24)
    d = ImageDraw.Draw(s)
    for u,v in ((12,5),(21,8),(6,10),(26,12),(18,15),(29,17),(0,15),(10,17)):
        d.ellipse((u,v,u+11,v+6), fill=REEF[2], outline=REEF[0])
        d.line((u+2,v+2,u+4,v+1,u+9,v+1),fill=REEF[5])
        d.line((u+5,v+3,u+9,v+3),fill=REEF[3])
    m.stamp(s,x,y)


def tidal_pass(m):
    # Two submerged tiles lead west from the first fork, then north to the cove.
    d = ImageDraw.Draw(m.layers['GroundDetails'])
    for x, y in ((87,246),(77,243),(68,247),(58,242),(56,232),(53,222),(55,211)):
        d.ellipse((x-4,y-2,x+3,y+1), fill=REEF[2])
        d.arc((x-4,y-3,x+3,y), 0, 170, fill=REEF[5])
        d.point((x+4,y-3), fill=AZURE)
    for x, y in ((46,226),(67,235),(75,254),(43,249)):
        d.arc((x-7,y-4,x+7,y+1), 5, 155, fill=REEF[4])
    bottle = paper(24,32)
    d = ImageDraw.Draw(bottle)
    d.polygon([(14,8),(20,11),(17,16),(18,21),(12,29),(4,24),(9,15),(12,14)],
              fill='#1b6f75', outline='#a6e8dc')
    d.line((8,22,13,16,15,18,10,25),fill=LIGHT,width=2)
    d.line((14,9,20,13),fill='#d75342',width=4)
    d.line((18,8,21,10),fill='#f89765',width=2)
    m.stamp(bottle,3.5,6.05)
    m.add('Interactions','drift','secret',2.5,4.5,2,2)


def sea():
    m = Board('sea',43,32,'0e1c34 102944 133350 1b4862 28677d','484152 645463 7c6d70 a88c7e d5bd94',41)
    m.base('water')
    m.spawn(5,28)
    m.add('Exits','next','exit',32,0,3,2,destination='palace')
    platform(m,[(2,23,11,7),(5,14,3,9),(5,14,12,3),(2,4,3,10),(5,8,5,3),
                (11,4,3,10),(11,4,13,3),(21,7,3,6),(17,10,4,3),(14,17,3,7),
                (14,23,10,3),(21,20,3,3),(21,20,10,3),(28,10,3,10),(28,15,8,3),
                (19,15,9,3),(28,7,7,4),(30,4,8,5),(32,0,3,4),(38,5,3,19),
                (34,20,4,3),(27,25,10,3),(34,22,3,4),(16,28,14,2),
                (26,23,2,5),(35,13,3,3),(9,10,2,4),(7,10,3,1),
                (16,11,3,5),(23,9,3,7),(26,9,2,2),(31,18,7,2),(18,25,2,4),
                (8,18,4,2),(10,20,2,4),(19,18,2,2),(33,11,2,4)], hidden=[(3,14,2,2)])
    # Landmarks and chalk arrows encode a more direct route.
    for x,y in ((4,22),(11,26),(4,10),(18,23),(25,21),(27,15),(39,19),(8,6),(16,11)):
        coral(m,x,y,int(x)%2)
    for x,y in ((4,16),(10,19),(1,28),(25,28),(33,12),(37,22),(21,9),(40,27),
                (21,28),(3,6),(11,9),(38,6),(14,26),(27,7),(16,5)):
        stones(m,x,y)
    stones(m,15.5,17.4)
    stones(m,16.5,17.9)
    for x,y in ((8,24),(14.5,16.5),(17,24),(28.5,22),(30.5,11),(33.5,8)):
        lantern(m,x,y,'#efc781')
    nest = paper(40,28)
    d = ImageDraw.Draw(nest)
    d.ellipse((0,5,39,24), fill=WOOD[1], outline=WOOD[4])
    for i in range(23):
        x,y=m.rng.randint(4,34),m.rng.randint(6,19)
        d.line((x-4,y+1,x+4,y-2),fill=m.rng.choice(WOOD[2:5]))
    d.ellipse((15,6,21,15),fill=REEF[5])
    d.ellipse((23,6,29,15),fill=REEF[4])
    m.stamp(nest,21.5,5.9)
    bench(m,22,25)
    arch(m,33.5,4.5,REEF)
    tidal_pass(m)
    for event,x,y in (('jingwei',6,24),('stones',15,18),('greed',33,6),('nest',21,5),
                      ('rest',22,24),('foe',29,15)):
        m.event(event,x,y)
    m.export()


def column(m,x,y,height=4,palette=REEF):
    a,b,c,f,g,h=palette
    tall=int(height*16)
    s = paper(36,tall)
    d = ImageDraw.Draw(s)
    d.ellipse((0,tall-9,35,tall-1), fill=rgba(DARK,140))
    d.rectangle((8,4,27,tall-6), fill=b,outline=a)
    for j in range(11,26,4):
        d.line((j,6,j,tall-7),fill=c,width=3)
        d.line((j-1,6,j-1,tall-7),fill=f)
    for v in (3,tall-10):
        d.rectangle((5,v,30,v+5), fill=c,outline=b)
        d.line((6,v,29,v),fill=g)
        for j in (10,17,24):
            d.point((j,v+2),fill=g)
    d.ellipse((3,0,32,7),fill=f,outline=g)
    d.line((4,3,19,5,22,12,15,20),fill=b)
    m.stamp(s,x,y)
    m.block(x-.72,y-.62,1.44,.54)


def prince(m,x,y):
    s = paper(70,100)
    d = ImageDraw.Draw(s)
    a,b,c,f,g,h = REEF
    d.ellipse((0,83,69,99),fill=a)
    for i in range(3):
        d.rectangle((6+i*5,84-i*6,63-i*5,90-i*6),fill=c,outline=a)
        d.line((7+i*5,84-i*6,62-i*5,84-i*6),fill=f)
    d.polygon([(25,24),(18,28),(15,50),(5,66),(24,63),(20,71),(55,71),(44,27)],fill=b,outline=a)
    d.polygon([(31,25),(21,31),(27,44),(24,70),(42,70),(39,46),(44,37),(44,27)],fill=f)
    d.polygon([(40,26),(39,49),(42,70),(46,70),(44,28)],fill=c)
    d.line((24,27,27,40,42,44,50,35),fill=g,width=4)
    d.line((38,65,33,46,38,38),fill=c,width=2)
    d.polygon([(24,11),(31,5),(39,6),(44,12),(42,22),(37,26),(28,23)],fill=g,outline=c)
    d.line((40,15,36,16),fill=c)
    d.polygon([(28,8),(22,13),(23,27),(28,25),(33,13)],fill=f)
    d.polygon([(23,3),(29,6),(33,1),(37,5),(43,3),(41,10),(25,10)],fill=WOOD[4], outline=WOOD[2])
    d.line((22,4,31,19,26,30,40,40,40,60,46,69),fill=b)
    m.stamp(s,x,y)
    m.block(x-1.6,y-4.8,3.2,4.3)


def chest(m,x,y):
    s=paper(33,24)
    d=ImageDraw.Draw(s)
    d.rounded_rectangle((1,0,31,22),radius=4,fill=WOOD[2],outline=WOOD[0],width=2)
    for i in (3,10,16):
        d.line((3,i,29,i),fill=WOOD[3])
    for u in (5,25):
        d.rectangle((u,2,u+2,20),fill=GOLD)
    d.rectangle((2,10,30,12),fill=WOOD[5])
    d.rectangle((13,9,19,15),fill=GOLD,outline=WOOD[1])
    d.line((16,11,16,13),fill=WOOD[1])
    m.stamp(s,x,y)


def palace():
    m = Board('palace',39,30,'091833 0a2037 112946 183954 25647a','142d48 1a4056 245168 347082 59a2a2',57)
    m.base('water')
    m.spawn(19,26)
    m.add('Exits','next','exit',18,0,3,2,destination='red')
    platform(m,[(13,21,13,8),(8,18,6,6),(3,9,11,11),(6,5,6,4),
                (14,11,11,6),(16,17,7,4),(25,8,10,13),(25,18,6,6),
                (14,3,12,8),(18,0,3,3),(27,21,3,6),(29,25,7,3)],True)
    for x,y,h in ((14,26,3),(25,26,2),(9,21,3),(12,21,2),(28,15,4),(32,15,2),
                  (5,14,4),(12,14,3),(15,9,4),(24,9,4),(16,6,2),(23,6,4)):
        column(m,x,y,h)
    for x,y in ((14,26),(24,28),(5,14),(7,16),(29,12),(32,13),(12,12),
                (22,9),(16,7),(35,27),(8,8),(5,21),(36,18),(25,23),(31,26)):
        coral(m,x,y,x%2)
    for x,y in ((13,24),(24,24),(13,16),(26,16),(15,12),(24,12),(17,6),(22,6)):
        lantern(m,x,y,AZURE)
    prince(m,8.5,13.8)
    letter = paper(25,18)
    d = ImageDraw.Draw(letter)
    d.rectangle((1,1,23,16),fill='#c7c6ad',outline=REEF[0])
    d.line((1,2,12,11,23,2),fill=WOOD[3])
    d.ellipse((9,6,15,12),fill='#b45456')
    m.stamp(letter,16.5,23.6)
    d = ImageDraw.Draw(m.layers['GroundDetails'])
    d.ellipse((545,417,559,431), fill='#cbaec7',outline='#fffccf')
    d.ellipse((549,418,555,424),fill='#fff6dd')
    bench(m,26.5,20.7)
    chest(m,30.5,10.8)
    arch(m,19.5,4.3,REEF)
    for x in (3,14,25,32):
        im = paper(122,230)
        d = ImageDraw.Draw(im)
        for i in range(5):
            u = m.rng.randrange(62)
            d.polygon([(u,0),(u+14,0),(u+60,220),(u+36,210)],fill=rgba(AZURE,14))
        m.stamp(im,x,14,True)
    for event,x,y in (('letter',16,23),('statue',8,14),('mermaid',19,10),('chest',30,10),
                      ('pearl',34,26),('rest',26,20),('foe',9,18)):
        m.event(event,x,y)
    m.export()


if __name__=='__main__':
    sea()
    palace()
