from orchard import *


def snare(board, x, y, color):
    s = paper(30,20)
    d = ImageDraw.Draw(s)
    d.ellipse((2,5,27,17),fill='#271a27',outline=color)
    for k in range(12):
        angle = pi*k/6
        u = round(15+11*cos(angle))
        v = round(10+5*sin(angle))
        d.polygon([(u-2,v),(u,v-4),(u+1,v+1)], fill=color)
    board.stamp(s,x,y)


def stump(board,x,y):
    s = paper(24,22)
    d = ImageDraw.Draw(s)
    a,b,c,f,g,h = WOOD
    d.ellipse((0,13,23,21), fill=rgba(DARK,140))
    d.polygon([(4,4),(19,4),(18,14),(22,18),(2,18),(5,14)],fill=b,outline=a)
    for u in (7,11,14,17):
        d.line((u,5,u-2,14),fill=c)
    d.ellipse((4,1,19,9),fill=g,outline=a)
    d.ellipse((7,3,16,7),fill=f,outline=b)
    d.point((11,5),fill=g)
    board.stamp(s,x,y)


def linked(board,x,y):
    s = paper(47,24)
    d = ImageDraw.Draw(s)
    for i in range(8):
        left=4*i+(8 if i>3 else 0)
        t=round(sin(i*1.2)*3)+10
        d.ellipse((left,t,left+7,t+4),outline=DARK,width=2)
        d.arc((left,t-1,left+7,t+3),120,380,fill=ROCK[4])
    d.rectangle((34,7,43,15),fill=WOOD[3],outline=WOOD[0])
    d.arc((35,3,41,11),180,330,fill=GOLD)
    d.line((39,10,39,13),fill=DARK,width=2)
    board.stamp(s,x,y)


def lumber(board,x,y):
    s = paper(36,23)
    d = ImageDraw.Draw(s)
    for j in range(3):
        for i in range(4-j):
            u = 8*i+4*j
            v = 15-6*j
            d.ellipse((u,v,u+8,v+7),fill=WOOD[4],outline=WOOD[0])
            d.ellipse((u+2,v+2,u+6,v+5),outline=WOOD[2])
    board.stamp(s,x,y)


def wolves():
    m = Board('wolf',41,29,'142322 1b2a24 20382d 354e38 657455','463731 514138 655243 84704e 9e9064',18)
    m.base()
    m.border('sea',29)
    m.spawn(7,25)
    m.roadline([(7,27),(6,21),(7,19),(17,19),(19,21),(30,21),(33,17),(33,13),
                (25,13),(23,11),(26,8),(29,7),(29,0)],1.2)
    m.roadline([(13,19),(12,10),(6,8),(4,5)],.73)
    m.roadline([(27,21),(26,26),(21,26)],.63)
    m.finish_road('dirt')
    for x,y,kind in ((7.5,19,'straw'),(19.5,21,'wood'),(33.5,13,'brick')):
        add_house(m,x,y,kind,5,False)
        snare(m,x-1.6,y+1.5,WOOD[3])
    for x,y in [(3.5,18),(4,18.5),(5,18),(26.5,19),(25.5,18),(29.5,24),(36,8)]:
        stump(m,x,y)
    lumber(m,16,21)
    lumber(m,15,21.8)
    linked(m,4.5,5.6)
    for x,y in [(1,16),(3,23),(15,23),(19,25),(27,18),(31,17),(37,17),(36,20),
                (33,25),(10,7),(13,5),(20,6),(23,9),(6,14),(36,6),(36,24)]:
        tree(m,x,y,MOSS,x+y)
    for x,y,w in ((1,11,9),(9,23,4),(14,14,5),(16,8,3),(21,16,7),(26,24,8),
                  (31,8,9),(25,10,3)):
        rail(m,x,y,w)
    for x,y in ((10,18),(15,15),(21,24),(27,19),(31,16),(29,12),(26,6),(31,6)):
        lantern(m,x,y,'#e8824b')
    for x,y in ((10,19),(16,8),(7,10),(15,24),(11,26),(24,6),(24,19),(34,22),(36,15),(6,14)):
        flowers(m,x,y,4,2,MOSS,colors('ae7d58 928967 845246'),10)
    bench(m,24.5,22.9)
    forest(m,MOSS,29)
    # Two turrets and a crenellated curtain wall around the open arch.
    for x in (25.8,33.2):
        tower=paper(72,99)
        d=ImageDraw.Draw(tower)
        d.rectangle((6,37,65,98),fill=ROCK[1],outline=ROCK[0])
        d.polygon([(1,41),(36,3),(70,41)],fill='#63192b',outline=GOLD)
        for y in (49,73):
            for a in (15,32,49):
                d.rectangle((a,y,a+5,y+16),fill=ROCK[0],outline=ROCK[3])
                d.line((a+2,y+3,a+2,y+12),fill='#d77949')
        m.stamp(tower,x,5.4)
        m.block(x-1.75,1,3.5,4.15)
    arch(m,29.5,4.5,WOOD)
    for event,x,y in (('straw',7,19),('wood',19,21),('brick',33,13),('wolf',29,6),
                      ('chain',4,5),('rest',24,22),('foe',18,12)):
        m.event(event,x,y)
    m.export()


def banner(m,x,y):
    s = paper(32,42)
    d = ImageDraw.Draw(s)
    d.line((8,3,8,41),fill=DARK,width=3)
    d.rectangle((8,5,24,32),fill='#6d2235',outline=DARK)
    d.rectangle((10,5,20,32),fill='#aa3843')
    d.line((8,3,26,3),fill=GOLD)
    d.line((10,28,22,28),fill=GOLD)
    d.polygon([(16,10),(21,17),(16,24),(11,17)],fill=RED[1],outline=GOLD)
    d.line((16,14,16,21),fill=GOLD)
    m.stamp(s,x,y)


def red():
    m = Board('red',36,31,'270f20 321729 442033 5e2836 843946','4a2632 63313a 823f42 a34a45 cf684a',14)
    m.base()
    m.border('mirror',10)
    m.spawn(18,27)
    m.roadline([(18,30),(18,22),(7,22),(7,17),(26,17),(26,10),(18,10),(18,6),
                (10,6),(10,0)],1.35)
    m.roadline([(18,6),(30,6),(30,3)],.9)
    m.roadline([(18,22),(28,22),(30,26)],.85)
    m.roadline([(7,17),(7,9),(11,9),(11,10)],.72)
    m.finish_road('dirt')
    for x,y,w in ((2,14,11),(16,14,8),(11,20,21),(1,24,15),(21,24,6),
                  (13,9,3),(12,4,16),(21,8,6),(2,27,10),(30,16,5)):
        rail(m,x,y,w)
    for x,y in ((2,22),(13,27),(21,28),(25,28),(28,28),(3,14),(28,19),(32,24),(34,16),
                (18,16),(4,6),(11,12),(14,8),(32,10),(14,4),(22,5),(26,4)):
        tree(m,x,y,RED,x+2*y)
    for x,y in ((16,24),(21,24),(5,20),(9,18),(24,14),(29,14),(15,6),(22,6)):
        banner(m,x,y)
    for x,y in ((5,25),(24,27),(10,14),(16,12),(30,16),(6,7),(30,9)):
        flowers(m,x,y,4,1.5,RED,colors('da633c ea8b62 fbc783'),13)
    for x,y in ((12,13),(17,18),(27,12),(19,8),(16,10),(23,16),(22,11)):
        snare(m,x,y,WOOD[4])
    for x,y in ((8,26),(14,22),(23,21),(31,22),(3,19),(10,19),(17,19),(24,10),(11,6),(8,6)):
        lantern(m,x,y,'#feb959')
    ribbon = paper(36,30)
    d = ImageDraw.Draw(ribbon)
    for path in [[(5,3),(25,12),(8,19),(12,28)],[(20,2),(9,11),(29,18),(26,24)]]:
        d.line(path,fill=DARK,width=5)
        d.line(path,fill='#ed403c',width=3)
        d.line(path,fill='#ffc086')
    m.stamp(ribbon,30.5,26.6)
    basket = paper(28,23)
    d = ImageDraw.Draw(basket)
    d.arc((3,1,24,22),180,360,fill=WOOD[5],width=3)
    d.polygon([(2,9),(25,9),(21,21),(6,21)], fill=WOOD[3], outline=DARK)
    for y in range(10,19,3):
        d.line((6,y,21,y),fill=WOOD[4])
    d.line((4,9,13,9,9,16,4,9),fill=RED[4],width=2)
    m.stamp(basket,10.5,10.5)
    bench(m,20.5,18.7)
    forest(m,RED,10)
    arch(m,10.5,4.5,WOOD)
    for event,x,y in (('red',18,22),('ribbon',30,26),('fence',13,17),('hunter',26,10),
                      ('choice',18,6),('basket',10,10),('rest',20,18),('foe',30,4)):
        m.event(event,x,y)
    m.export()


if __name__=='__main__':
    wolves()
    red()
