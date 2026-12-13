from flood import *

MAUVE = colors('110f26 251c3b 403158 694e77 b48a9a f4d49c')
SKY = colors('0a0d19 1d2437 303f54 536479 8baaaf d1dbca')


def stars(m, count):
    img = m.layers['Ground']
    d = ImageDraw.Draw(img)
    for _ in range(count):
        x = m.rng.randrange(img.width)
        y = m.rng.randrange(img.height)
        d.point((x,y),fill=m.rng.choice(MAUVE[2:]))
        if not m.rng.randrange(17):
            d.line((x-1,y,x+1,y),fill=MAUVE[4])
            d.line((x,y-2,x,y+2),fill=MAUVE[4])
            d.point((x,y),fill=LIGHT)


def dial(m, x, y, radius):
    s = paper(radius*2+2,radius*2+2)
    d = ImageDraw.Draw(s)
    for idx in (0,2,6,18,23,27):
        d.ellipse((idx,idx,2*radius-idx,2*radius-idx), outline=MAUVE[3+idx%2])
    for k in range(60):
        angle = pi*k/30
        def pt(rad):
            return (round(radius+cos(angle)*rad),round(radius+sin(angle)*rad))
        scale = 10 if k%5==0 else 4
        d.line((pt(radius-7),pt(radius-7-scale)),fill=MAUVE[4 if scale==10 else 3])
        if k%5==0:
            d.line((pt(radius-24),pt(4)),fill=MAUVE[2])
            u,v = pt(radius-39)
            d.polygon([(u-3,v),(u,v-6),(u+3,v),(u,v+6)],fill=MAUVE[3],outline=MAUVE[4])
    d.ellipse((radius-9,radius-9,radius+9,radius+9),fill=MAUVE[2],outline=MAUVE[4])
    d.line((radius-44,radius-28,radius,radius,radius+12,radius-50),fill=MAUVE[4],width=2)
    m.stamp(s,x,y+radius/16)


def mirror_frame(m,x,y,rising):
    trim = MAUVE[4] if rising else '#83b6ca'
    s = paper(69,103)
    d = ImageDraw.Draw(s)
    d.ellipse((3,88,65,102),fill=rgba(DARK,147))
    for i in (7,51):
        d.rectangle((i,45,i+9,95),fill=MAUVE[1],outline=trim)
        d.ellipse((i-2,38,i+11,51),fill=MAUVE[2],outline=MAUVE[5])
    for j in range(5):
        d.ellipse((5+j*2,4+j*2,63-j*2,87-j*2),fill=[DARK,trim,MAUVE[1],MAUVE[3],trim][j])
    d.ellipse((14,14,54,77),fill=MAUVE[1])
    for j in range(22,62,4):
        u = 18+(j%3)
        d.line((u,j,47,j-6),fill=MAUVE[2])
    if rising:
        d.ellipse((24,25,44,45),fill='#e9a882')
        d.ellipse((25,26,41,42),fill='#f8d29b')
        for j in range(45,64,3):
            d.line((24,j,43,j),fill='#ba8586')
    else:
        d.ellipse((22,25,44,47),fill='#8cbad8')
        d.ellipse((23,22,39,44),fill=MAUVE[2])
        d.line((36,15,31,42,37,51,28,75),fill=SKY[4])
        d.line((31,42,21,39),fill=SKY[4])
    for i in (0,1):
        d.arc((4,8+i*10,64,84),123,213,fill=MAUVE[5])
    d.polygon([(34,0),(39,6),(34,13),(29,6)],fill=trim,outline=MAUVE[5])
    m.stamp(s,x,y)
    m.glow(x,y-3.7,2,trim,60)
    m.block(x-1.62,y-4.9,3.24,4.35)


def tea(m,x,y):
    s=paper(62,48)
    d=ImageDraw.Draw(s)
    d.ellipse((1,33,60,47), fill=MAUVE[1])
    for u in (8,49):
        d.rectangle((u,17,u+3,41),fill=WOOD[2],outline=WOOD[0])
    d.rectangle((1,17,60,32),fill=MAUVE[3],outline=MAUVE[1])
    for i in range(2,54,9):
        d.polygon([(i,29),(i+8,29),(i+4,36)],fill=MAUVE[4],outline=MAUVE[1])
    d.ellipse((0,8,61,26),fill='#a57a8a',outline=MAUVE[1])
    for u in (10,44):
        d.ellipse((u,15,u+10,18),fill=MAUVE[2])
        d.rectangle((u+2,10,u+8,16),fill=LIGHT,outline=MAUVE[2])
    d.ellipse((22,6,36,19),fill='#e7cad0',outline=MAUVE[2])
    d.line((24,14,19,7),fill=LIGHT,width=3)
    d.rectangle((24,4,34,6),fill=GOLD)
    d.ellipse((28,1,31,5),fill=MAUVE[3])
    m.stamp(s,x,y)


def looking_glass(m):
    # A silver stair emerges from the western edge of the moon mirror.
    d = ImageDraw.Draw(m.layers['GroundDetails'])
    for i in range(9):
        y = 136 - 7*i
        x = 65 + i%2*3
        d.line((x,y,x+18,y), fill=MAUVE[2], width=3)
        d.line((x+1,y-1,x+7,y-1), fill='#9aaecb')
        d.line((x+9,y-1,x+17,y-1), fill=MAUVE[3])
        d.point((x+21,y), fill=LIGHT)
    for i in range(3):
        d.ellipse((47+i*3,33+i*3,128-i*3,79-i*3),
                  fill=MAUVE[1],outline=[MAUVE[3],MAUVE[2],MAUVE[4]][i])
    for x in range(61,120,12):
        d.line((x,54,x+5,48), fill=MAUVE[2])
    d.ellipse((90,50,100,59), outline=GOLD, width=2)
    d.polygon([(76,61),(80,47),(92,47),(96,61)],fill='#b7b4ce',outline=MAUVE[5])
    d.line((82,49,79,58),fill=LIGHT, width=2)
    d.line((75,61,97,61),fill=GOLD, width=2)
    d.line((79,45,93,45),fill=LIGHT)
    d.line((80,66,89,69,99,66),fill=MAUVE[4])
    m.glow(5.5,3.5,1.9,'#a8c7ff',79)
    # Faint mirrored bars across the stair partially veil the path.
    d = ImageDraw.Draw(m.layers['Foreground'])
    for x,y in ((63,93),(73,81),(79,122),(85,98)):
        d.polygon([(x,y),(x+5,y-3),(x+12,y+18),(x+11,y+23)],fill=rgba('#b6d7ff',76))
        d.line((x,y,x+8,y+19),fill=rgba('#e1f2ff',117))
    m.add('Interactions','reflection','secret',4.5,2.5,2,2)


def mirror():
    m = Board('mirror',41,29,'100f21 131127 17132c 37203e 57406a','251934 342544 3e3053 594069 9c6695',93)
    m.base('stone')
    stars(m,1300)
    m.spawn(20,25)
    m.add('Exits','next','exit',19,0,3,2,destination='death')
    platform(m,[(17,0,7,27),(14,20,13,5),(12,11,17,9),(4,8,8,9),(29,8,8,9),
                (4,17,4,6),(8,20,6,3),(33,17,4,6),(27,20,6,3),(14,4,13,7)],
             True, hidden=[(4,5,2,3),(3,2,5,3)])
    dial(m,20.5,15.5,118)
    for x in (7.5,33.5):
        mirror_frame(m,x,13.2,x>20)
    for x in (13,28):
        for y in (10,18,22):
            column(m,x,y,2,MAUVE)
    for x,y in ((5,19),(10,16),(12,13),(15,8),(18,25),(23,25),(26,8),(29,13),(31,16),(35,19)):
        lantern(m,x,y,'#a7b3f3')
    tea(m,6.5,22.4)
    bench(m,34.5,22.4)
    arch(m,20.5,4.35,MAUVE)
    looking_glass(m)
    for event,x,y in (('alice',20,20),('past',7,14),('future',33,14),('faceless',20,7),
                      ('tea',6,22),('rest',34,22),('foe',20,15)):
        m.event(event,x,y)
    m.export()


def ward(m,x,y):
    s=paper(102,74)
    d=ImageDraw.Draw(s)
    a,b,c,f,g,h=SKY
    d.ellipse((0,52,101,72),fill=a)
    for u in (4,78):
        for v in (25,59):
            d.rectangle((u,v-5,u+5,v+4),fill=f,outline=a)
            d.ellipse((u-1,v+4,u+6,v+8),fill=b,outline=g)
    d.polygon([(5,27),(84,27),(84,56),(5,56)],fill=g,outline=a)
    d.rectangle((7,28,83,32),fill=h)
    d.rounded_rectangle((7,28,24,49),radius=5,fill=h,outline=f)
    d.rectangle((28,25,85,57),fill=f,outline=b)
    for u in (34,52,59,74):
        d.line((u+4,25,u,32,u,48,u-6,54),fill=c)
        d.line((u+5,25,u+1,32,u+1,48),fill=g)
    for u in (3,82):
        d.rectangle((u,21,u+3,62),fill=c,outline=a)
        d.line((u+1,22,u+1,54),fill=h)
    d.line((3,57,84,57),fill=b,width=3)
    d.line((3,57,84,57),fill=g)
    d.rectangle((89,18,101,55),fill=b,outline=a)
    d.rectangle((90,20,100,30),fill=a,outline=g)
    d.line((91,25,93,25,95,22,96,28,97,25,99,25),fill=AZURE)
    d.line((95,55,95,62),fill=f,width=2)
    m.stamp(s,x,y)
    m.block(x-3,y-2.5,6,2.1)


def stained_window(m,x,y):
    s = paper(66,86)
    d = ImageDraw.Draw(s)
    a,b,c,f,g,h=SKY
    d.ellipse((3,0,62,61),fill=c,outline=g)
    d.rectangle((3,28,62,82),fill=c,outline=g)
    for u in (8,25,42):
        d.ellipse((u,16,u+14,35), fill=g,outline=b)
        d.rectangle((u,27,u+14,78), fill=g,outline=b)
        for y1 in range(34,76,11):
            d.polygon([(u+1,y1),(u+7,y1-5),(u+13,y1),(u+7,y1+5)],fill=f,outline=h)
    d.ellipse((26,4,39,16),fill=h,outline=b)
    d.rectangle((0,79,65,85),fill=f,outline=b)
    m.stamp(s,x,y)
    m.glow(x,y-2,4,'#c4fff8',98)
    m.block(x-1.8,y-4.7,3.6,4.5)


def moon(m,x,y):
    r=68
    s=paper(155,155)
    d=ImageDraw.Draw(s)
    for k in range(9):
        d.ellipse((k,k,154-k,154-k),fill=rgba(SKY[4],2+5*k))
    d.ellipse((9,9,145,145), fill=SKY[5])
    for _ in range(82):
        u,v=m.rng.randint(9,145),m.rng.randint(9,145)
        r1=m.rng.randint(1,10)
        if (u-77)**2+(v-77)**2<(r-r1)**2:
            d.ellipse((u-r1,v-r1,u+r1,v+r1),fill='#bdcdc4')
    d.ellipse((32,19,144,131),fill=SKY[0],outline=SKY[3],width=2)
    for k in range(7):
        v=m.rng.randint(44,136)
        d.line((5,v,136,v),fill=SKY[1],width=2)
    m.stamp(s,x,y)
    m.glow(x,y-4,7,'#badbde',48)


def death():
    m=Board('death',37,34,'080b15 090d19 0d1020 1d2436 37364e','22273a 2e374c 394459 526278 8594a2',112)
    m.base()
    stars(m,2300)
    m.spawn(18,30)
    platform(m,[(13,26,12,7),(5,21,27,7),(5,16,9,5),(23,16,9,5),
                (16,10,5,11),(12,5,13,7),(10,7,17,4)],True)
    moon(m,18.5,8)
    for x,y in ((8,22),(28,22)):
        ward(m,x+.5,y)
    stained_window(m,12,21)
    for x in (13,24):
        column(m,x,11,4,SKY)
    for x in (16,21):
        lantern(m,x,16,'#ceddda')
        lantern(m,x,23,'#f4b177')
    arch(m,18.5,18.7,SKY)
    d=ImageDraw.Draw(m.layers['GroundDetails'])
    d.ellipse((290,243,301,254),outline=GOLD,width=2)
    d.rectangle((288,251,303,262),fill=WOOD[3],outline=WOOD[0])
    d.line((296,254,296,259),fill=DARK,width=2)
    d.rectangle((434,369,450,389),fill=SKY[4],outline=SKY[0])
    d.rectangle((436,371,448,387),fill=SKY[5])
    for y in (374,377,380):
        d.line((438,y,445,y),fill=SKY[2])
    d.rectangle((439,368,445,372),fill=SKY[3])
    d.arc((249,454,267,468),40,335,fill=SKY[5],width=3)
    d.rectangle((252,458,261,464),fill=SKY[5],outline=SKY[1])
    d.line((254,461,259,461),fill=SKY[1])
    bench(m,20.5,21.7)
    for event,x,y in (('wrist',16,28),('record',27,23),('lock',18,16),('kane',18,8),
                      ('window',11,22),('rest',20,21)):
        m.event(event,x,y)
    m.export()


if __name__=='__main__':
    mirror()
    death()
