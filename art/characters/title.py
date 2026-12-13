"""Moonlit shore, original 720 × 405 title plate. Pillow only."""
from math import cos, sin, hypot
from pathlib import Path
from random import Random
from PIL import Image, ImageDraw

rng = Random(1793)
pick = rng.choice
rand = rng.randint
sky = Image.new('RGB', (720,405))
brush = ImageDraw.Draw(sky)
moon = (489,109)

def rgb(shade):
    return tuple(bytes.fromhex(shade)) if isinstance(shade,str) else shade


def mix(first, second, t):
    u = max(0,min(1,t))
    return tuple(round(a+u*(b-a)) for a,b in zip(rgb(first),rgb(second)))


def line(points,shade,size=1):
    brush.line(points,fill=rgb(shade),width=size)


def fill(points,shade):
    brush.polygon(points,fill=rgb(shade))


def circle(x,y,radius,shade):
    brush.ellipse((x-radius,y-radius,x+radius,y+radius),fill=rgb(shade))


def block(x,y,w,h,shade):
    brush.rectangle((x,y,x+w-1,y+h-1),fill=rgb(shade))


def spark(x,y,r,shade):
    line([(x-r,y),(x+r,y)],shade)
    line([(x,y-r-1),(x,y+r+1)],shade)
    if r>=3:
        block(x-1,y-1,3,3,shade)


def glow(x,y,r,shade,strength):
    for j in range(max(y-r,0),min(y+r,405)):
        for i in range(max(x-r,0),min(x+r,720)):
            falloff = max(0,1-hypot(x-i,y-j)/r)**2
            if falloff:
                sky.putpixel((i,j),mix(sky.getpixel((i,j)),shade,round(falloff*strength*32)/32))


def cloud(x,y,span,shade,tint):
    # Thin, uneven ribbons of vapour.
    for n in range(19):
        a=rand(-span,span)
        length=rand(8,span)
        offset=round(sin(a/28)*4+a*.05)+rand(-3,3)
        line([(x+a,y+offset),(x+a+length,y+offset)],pick((shade,shade,tint)))


def sky_layers():
    for y in range(245):
        for x in range(720):
            t=round((y/245)**1.6*22+rng.random()*.9)/22
            base=mix('0d1534','627c9a',t)
            distance=hypot(x-moon[0],y-moon[1])
            strength=max(0,1-distance/255)**2
            sky.putpixel((x,y),mix(base,'f1e5cc',round(strength*22)/22))
    for i in range(365):
        x,y=rand(10,710),rand(2,185)
        glow_colour=pick(('c2deec','fce6a2','7eb5c2','d7dde0'))
        if i%27==0 and x>302:
            glow(x,y,15,glow_colour,.5)
            spark(x,y,rand(1,3),'f6efbc')
        else:
            block(x,y,1,1,glow_colour)
    for x,y in [(291,86),(353,42),(619,52),(592,121),(406,89),(319,160)]:
        glow(x,y,11,'b5dbea',.5)
        spark(x,y,2,'e4f4ec')
    cx,cy=moon
    glow(cx,cy,200,'fcdf99',.89)
    for radius,shade in [(73,'f9e2ad'),(72,'ffefbe'),(70,'fff6d1'),(66,'fff8d7')]:
        circle(cx,cy,radius,shade)
    for i in range(620):
        x,y=rand(-63,63),rand(-63,63)
        if hypot(x,y)<65 and (x>35 or y>22 or x+y<-66):
            block(cx+x,cy+y,rand(1,5),rand(1,3),pick(('fff5cc','fcf0c6','ffefc0')))
    # Irregular clusters break up the round moon and guide the eye to the bell tower.
    cloud(355,127,51,'637a98','94a8b8')
    cloud(397,146,62,'95a4af','d9d6bb')
    cloud(540,155,44,'c6c7bc','f4e8bf')
    cloud(542,95,52,'9dabb6','dfddc7')
    cloud(610,75,33,'526c89','9fa9b3')
    cloud(311,81,38,'344967','75889f')
    for x,y in [(385,102),(392,108),(402,107),(398,98),(558,129),(567,125)]:
        line([(x-4,y-2),(x-1,y-1),(x,y+1),(x+1,y-1),(x+4,y-2)],'303750')


def peak(points,shadow,light):
    fill(points,shadow)
    for i in range(1,len(points)-2):
        if points[i-1][1] > points[i][1]:
            x,y=points[i]
            nx,ny=points[i+1]
            fill([(x,y),(x+8,y+14),(x+3,y+10),(x+6,y+21),(nx,ny)],light)


def pine(x,y,h,shade,tip):
    line([(x,y),(x,y-h)],shade,max(1,h//22))
    for k in range(3,h-2,2):
        r=1+int((k/h)**.78*h*rand(12,21)/100)
        py=y-h+k
        fill([(x,py-r//3),(x-r,py+2),(x-r//3,py+1),(x,py+4),(x+r//2,py+1),(x+r,py+3)],shade)
        if k%6==3:
            line([(x-r,py+1),(x-r//2,py-1)],tip)


def tower(x,y,w,h,roof,stone,edge,lit=True):
    # Ashlar courses, lancet windows, a bright west face and a metal finial.
    block(x-w,y-h,2*w+1,h,stone)
    block(x-w,y-h,3,h,edge)
    block(x+w-2,y-h,2,h,'1a283f')
    block(x-w-2,y-h,2*w+5,4,stone)
    block(x-w-2,y-h,2*w+5,1,edge)
    block(x-w-2,y-h+9,2*w+5,2,edge)
    for offset in range(16,h,17):
        for a in range(-w+3,w-2,5):
            colour=pick(('e8c886','eda96b','ffedaa','1a223b','121b30')) if lit else '263246'
            block(x+a,y-h+offset,2,6,'142039')
            block(x+a,y-h+offset+1,1,4,colour)
    fill([(x-w-3,y-h-1),(x-3,y-h-roof+11),(x,y-h-roof),
          (x+3,y-h-roof+11),(x+w+3,y-h-1)],'17233f')
    fill([(x-w-2,y-h-1),(x,y-h-roof),(x-2,y-h-6)],edge)
    line([(x-w-2,y-h-1),(x,y-h-roof)],'91a3a9')
    line([(x,y-h-roof-10),(x,y-h-roof+10)],stone)
    block(x-1,y-h-roof-6,3,2,'d8bc82')


def shore():
    peak([(0,175),(176,126),(230,137),(270,113),(343,169),(368,145),
          (385,151),(396,147),(426,170),(447,161),(471,185),(502,164),(535,175),
          (576,129),(645,113),(719,135),(719,255),(0,255)],'626f89','8596a5')
    peak([(0,157),(181,123),(229,138),(290,163),(334,149),(402,185),
          (420,174),(440,192),(472,199),(524,180),(572,166),(654,155),
          (719,120),(719,255),(0,255)],'435b75','5c7587')
    for x in range(0,720,4):
        y=190+int(sin(x/36)*6+sin(x/59)*9)
        pine(x,y+13,rand(13,27),'435b73','58758a')
    for y in range(195,231):
        line([(0,y),(719,y)],mix('435b73','839495',round((y-195)/4)/8))
    for i in range(260):
        x,y=rand(40,694),rand(199,226)
        line([(x,y),(x+rand(1,22),y)],pick(('6d8792','839498','84989d')))
    # The cathedral stands on the far ridge. Its towers have separate roofs and buttresses.
    for coords in [(568,212,7,60,35),(591,203,5,55,37),(628,209,8,60,33),(639,217,5,36,20)]:
        tower(*coords,'374660','667f90',False)
    tower(607,213,10,93,59,'263650','536b81')
    tower(582,212,9,68,36,'2d405a','607786')
    tower(619,218,7,67,40,'24374e','456174')
    block(566,175,67,44,'24374e')
    fill([(562,175),(584,151),(624,153),(636,175)],'1d2a44')
    for x in range(572,630,7):
        block(x,178,3,13,'131d32')
        block(x,180,2,10,pick(('a56b4d','c49457','1d283c')))
    for x in [566,583,600,617,632]:
        tower(x,216,4,44,19,'22344e','445b74')
    for x in [540,552,569,629,660]:
        pine(x,222,rand(24,50),'243650','355168')
    for x in range(540,664,4):
        pine(x,229,rand(15,33),'203754','3a576b')
    fill([(506,236),(521,224),(544,224),(547,217),(554,220),(564,210),(579,214),
          (604,200),(659,192),(719,169),(719,248),(516,245)],'20374c')
    for i in range(130):
        x=rand(547,659)
        y=rand(219,237)
        line([(x,y),(x+rand(1,4),y)],pick(('3c5360','506d76','304958')))
    for x in range(8,379,4):
        pine(x,228,rand(18,58),'24354f','38586c')
    fill([(0,236),(319,200),(344,208),(355,220),(380,222),(397,230),(415,235),(0,245)],'20374c')


def water():
    for y in range(233,405):
        for x in range(720):
            value=min(1,abs(x-488)/(65+(y-220)*.9))
            grad=mix('779496','172b41',round(value*12)/12)
            sky.putpixel((x,y),mix(grad,'14273b',round((y-233)/13)/12))
    for n in range(2250):
        x=rand(150,700)
        y=rand(233,360)
        half=rand(1,10)
        colour=pick(('20374b','305267','63828e','9db4ad')) if 346<x<592 else pick(('142a40','314657'))
        line([(x-half,y),(x+half,y)],colour)
    for y in range(235,346,2):
        r=(y-231)//3+14
        for n in range(4):
            x=489+rand(-r,r)
            offset=rand(2,9)
            line([(x-offset,y),(x+offset,y)],pick(('f7e2a6','ebd599','eedca4','d6cd9a','9cc2bc')))
    glow(491,259,82,'ffe5aa',.28)
    for x,y in [(462,242),(506,250),(492,264),(528,277),(411,269),(451,298)]:
        spark(x,y,2,'fff2bf')
    fill([(0,224),(108,211),(201,198),(262,211),(290,221),(328,224),(350,232),
          (415,239),(372,245),(332,246),(360,254),(307,257),(275,270),(0,280)],'14243a')
    fill([(537,234),(572,220),(610,208),(719,189),(719,302),(657,290),(661,277),
          (566,262),(601,256),(542,244),(510,242)],'1a3045')
    for x in range(0,318,7):
        pine(x,230,rand(25,87),'13253c','21394e')
    for x in range(615,720,6):
        pine(x,262,rand(43,130),'112237','294456')
    for x in range(255,349,7):
        pine(x,238,rand(20,45),'152b40','2a4653')
    for i in range(210):
        x,y=rand(349,667),rand(260,340)
        if x>545 and y<279:
            line([(x,y),(x+rand(3,18),y)],pick(('17354c','243c51','3a5a69')))


def branch(points,shade,width,edge):
    line(points,shade,width)
    for index,(ax,ay) in enumerate(points[:-1]):
        bx,by=points[index+1]
        line([(ax,ay-width//2),(bx,by-width//2)],edge,1)
        for count in range(10):
            fraction=rng.random()
            x=round(ax+(bx-ax)*fraction)
            y=round(ay+(by-ay)*fraction)
            facing=pick((-1,1))
            if rand(1,3)==1:
                line([(x,y),(x+facing*4,y-8),(x+facing*13,y-13)],shade,2)
                fill([(x+facing*4,y-8),(x+facing*4,y-15),(x+facing*8,y-10)],shade)
            for _ in range(rand(1,4)):
                a=x+rand(-10,10)
                b=y+rand(-8,10)
                side=rand(3,7)*facing
                colour=pick(('102439','0e1f32','152e3b','173541'))
                fill([(a,b),(a+side,b-2),(a+side+facing*2,b-6),
                      (a+facing,b-5),(a-2*facing,b-3)],colour)
                line([(a+side+facing*2,b-6),(a+facing,b-5)],pick(('32505a','345651','263946')))


def orchid(x,y,s):
    for index in range(5):
        theta=index*1.256637+.3
        ax=round(cos(theta)*s*.77)
        ay=round(sin(theta)*s*.77)
        b,c=round(-ay*.6),round(ax*.6)
        fill([(x,y),(x+ax+b,y+ay+c),(x+2*ax,y+2*ay),
              (x+ax-b,y+ay-c)],pick(('e1e6cc','b1cfd2','a4c6c6')))
        line([(x+ax,y+ay),(x+2*ax,y+2*ay)],'fff4dd')
    circle(x,y,max(1,s//3),'e8ad5c')
    block(x-1,y-1,1,1,'fff6bd')


def foreground():
    # A path made of old slate tablets; reeds break the stone borders.
    fill([(0,269),(253,264),(295,281),(349,293),(385,301),(415,299),(436,306),
          (477,317),(556,320),(594,298),(634,302),(676,282),(719,274),
          (719,405),(0,405)],'102337')
    for i in range(650):
        x=rand(10,715)
        y=rand(325,405)
        line([(x,y),(x+rand(3,32),y)],pick(('223547','193242','163042','253749')))
    for y in range(321,419,15):
        spread=(y-315)//2
        for x in range(395-spread,575+spread,47):
            x0=x+rand(-4,3)
            w=rand(34,58)
            fill([(x0+2,y),(x0+w,y),(x0+w-6,y+12),(x0-7,y+12)],pick(('304750','293c4f','324b58')))
            line([(x0-7,y+12),(x0+2,y),(x0+w,y)],pick(('4c6967','3d6068','70827b')))
            line([(x0+2,y+12),(x0+w-6,y+12)],'0a1a31',2)
            for _ in range(12):
                block(x0+rand(2,w-8),y+rand(2,10),rand(1,4),1,pick(('243748','55706f','243d47')))
    for i in range(900):
        x=rand(0,719)
        y=rand(302,400)
        if (365<x<590 and y>322) or (425<x<573 and y<320):
            continue
        h=rand(3,14)
        fill([(x,y),(x-3,y-h),(x+3,y-3)],pick(('274649','355752','142d37','1a3841')))
    # Close trees, limbs and hanging willow.
    fill([(0,0),(23,0),(82,119),(79,217),(133,301),(31,328),(0,307)],'0b1926')
    fill([(719,0),(668,0),(686,116),(666,172),(648,237),(571,311),(632,300),
          (572,338),(719,332)],'091924')
    for points in [[(711,19),(705,120),(664,232),(614,283)],[(697,89),(672,169),(670,200),(611,289)],
                   [(690,219),(676,236),(646,289),(612,311)],[(679,19),(691,112),(671,177)]]:
        line(points,'23343e',3)
    branch([(677,0),(632,20),(575,7),(523,4),(464,-6)],'0a1724',17,'1d3544')
    branch([(723,44),(687,72),(651,91),(627,101)],'0a1825',14,'294352')
    branch([(724,114),(693,164),(644,180),(626,218)],'0a1825',9,'28414e')
    branch([(698,70),(653,27),(591,24),(554,45)],'112335',6,'28404d')
    branch([(689,229),(662,247),(628,234),(595,240)],'102436',7,'2d4346')
    branch([(2,0),(151,27),(219,12),(341,-4)],'081829',24,'253d4d')
    branch([(16,44),(95,80),(127,72),(151,65)],'0a1824',12,'213342')
    branch([(12,187),(60,221),(73,269),(135,314)],'0a1825',15,'233845')
    for x,y in [(575,27),(599,31),(626,27),(655,78),(687,145),(123,15),(273,11),(379,4)]:
        for n in range(5):
            a=x+rand(-24,24)
            b=rand(22,58)
            line([(a,y),(a-3,y+b//2),(a+1,y+b)],'142c38')
            for i in range(4,b,4):
                z=a+rand(-6,1)
                colour=pick(('234042','122b38','37534f'))
                line([(a-1,y+i),(z+3,y+i+3),(z,y+i+7)],colour,2)
    for x,y in [(134,329),(232,367),(400,374),(580,381),(718,362),(661,323),(92,322)]:
        branch([(x-44,y+36),(x,y),(x+32,y-16)],'091c2b',6,'2f4549')
    for index in range(590):
        x=rand(0,721)
        y=rand(325,412)
        if (440<x<550 and y<383) or (370<x<605 and y<345):
            continue
        theta=rng.random()*6.28
        length=rand(8,25)
        a=round(cos(theta)*length)
        b=round(sin(theta)*length)
        c,e=round(-b*.3),round(a*.3)
        colour=pick(('1a373e','0e1e2f','112b35','284648','425e52'))
        fill([(x,y),(x+a//2+c,y+b//2+e),(x+a,y+b),
              (x+a//2-c,y+b//2-e)],colour)
        line([(x+a,y+b),(x+a//2+c,y+b//2+e)],pick(('415e59','294851','173a40')))
        line([(x+a,y+b),(x,y)],'223d42')
    for x,y,r in [(64,317,5),(82,351,6),(205,356,5),(298,367,5),(307,383,3),(316,370,2),
          (371,383,5),(360,379,3),(419,396,4),(565,376,5),(552,390,4),(619,334,6),
          (638,339,4),(650,373,4),(687,379,5),(568,326,3),(354,313,3),(146,325,4)]:
        orchid(x,y,r)
    for x,y in [(646,282),(650,295),(371,345),(345,365),(399,311),(606,329),(671,359),(300,320),(444,345)]:
        glow(x,y,11,'ffcb62',.4)
        block(x,y,2,2,'ffe8a3')
    for y in range(405):
        for x in range(449):
            strength=.75*max(0,min(1,(445-x)/179))*(.7+.3*sin(y/140))
            sky.putpixel((x,y),mix(sky.getpixel((x,y)),'081225',strength))


def pilgrim():
    # The figure is drawn at illustration scale, facing the moon.
    line([(454,342),(497,342),(511,341)],'0d1e2a',6)
    fill([(467,312),(478,314),(478,332),(476,337),(479,341),(465,341),
          (461,337),(465,332)],'342938')
    fill([(485,314),(496,307),(497,335),(502,338),(501,341),(485,341)],'271e2f')
    for x in (465,486):
        block(x,325,12,3,'805b49')
        block(x+1,328,9,2,'5f4140')
        block(x,330,1,7,'b7815a')
    fill([(468,260),(491,257),(503,265),(509,289),(523,312),(507,321),(506,314),
          (496,319),(490,328),(464,322),(451,324),(418,314),(425,304),(438,298),
          (451,281)],'0d192f')
    fill([(467,263),(493,261),(503,270),(503,286),(514,308),(486,322),(454,319),
          (423,312),(445,299),(453,284)],'26466a')
    fill([(472,268),(464,302),(442,317),(450,313),(453,313),(474,316),
          (466,309),(475,284),(484,315),(491,316),(485,279)],'152c4b')
    fill([(461,278),(444,303),(425,312),(437,312),(451,306),(464,289)],'527a90')
    fill([(485,269),(494,294),(497,315),(507,309),(501,291),(497,280)],'3c6284')
    line([(423,313),(452,321),(466,318),(487,324),(496,317),(507,315),(515,309)],'cfb16b',2)
    line([(427,311),(447,316),(461,316),(481,318)],'779ba1')
    fill([(462,273),(495,269),(503,258),(519,266),(515,279),(512,287),
          (502,289),(491,278)],'1b2d4a')
    line([(491,274),(504,268),(513,272)],'557484',3)
    fill([(512,269),(522,267),(526,266),(530,269),(525,278),(513,276)],'aa7b61')
    line([(515,269),(524,269),(527,272)],'f2cb90',2)
    # Hood and moon emblem.
    fill([(463,265),(451,252),(452,237),(460,225),(474,222),(494,227),(501,245),
          (499,259),(490,273),(481,280)],'132542')
    fill([(454,250),(453,237),(461,226),(472,225),(491,227),(494,238),(496,250),
          (489,258),(471,264)],'44688b')
    fill([(460,251),(464,246),(476,252),(487,247),(482,257),(493,254),
          (482,268),(470,266)],'27476d')
    line([(455,242),(457,235),(464,227),(480,225),(492,230),(497,238)],'abc6bb',2)
    line([(488,260),(497,253),(499,245),(498,239)],'90a790',2)
    fill([(457,255),(472,265),(490,265),(497,259),(493,273),(474,280),(459,273),
          (448,278),(449,267)],'365779')
    line([(449,269),(466,270),(481,275),(492,270)],'7292a3',2)
    circle(477,288,6,'cfab63')
    circle(480,286,5,'224063')
    spark(481,287,1,'f9d57e')
    # Lantern.
    line([(526,278),(531,284),(536,293),(524,292),(526,278)],'c2a46a')
    fill([(519,294),(521,308),(534,308),(538,294),(530,286)],'4b3442')
    block(522,294,13,13,'f2934c')
    block(525,295,6,10,'fff9bf')
    line([(518,293),(538,293),(539,295),(517,295)],'c38846')
    line([(523,295),(523,306),(534,306),(535,295)],'814d3a')
    block(520,307,17,3,'b27949')
    block(521,310,14,2,'54353a')
    glow(528,301,46,'ffa348',.68)
    glow(529,300,21,'fff49b',.62)
    glow(522,325,23,'ffab4b',.32)
    spark(529,300,4,'fffada')
    for x,y in [(536,279),(550,287),(553,310),(507,291),(547,316),(483,207)]:
        block(x,y,2,2,'fbe694')


sky_layers()
shore()
water()
foreground()
pilgrim()
sky.save(Path(__file__).resolve().parents[2]/'public/assets/title.png',optimize=True)
