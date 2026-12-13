"""Paint independent second acts and pixel backdrops, keeping original images untouched."""
from PIL import Image, ImageDraw, ImageOps, ImageEnhance
from pathlib import Path
from math import cos,sin,pi
import numpy as np
from random import Random
root=Path(__file__).resolve().parents[2]/'public/assets'
colours={
 'winter':('#101832','#a1d7f1','#4082a1','#f2fafa'),
 'wolf':('#1b1422','#ad534a','#65323e','#efbe91'),
 'greed':('#1f1430','#b69977','#653557','#ffe0a3'),
 'mermaid':('#021626','#40afa6','#0e4359','#b4fff1'),
 'hunter':('#190f20','#d47e40','#64213c','#ffd387'),
 'faceless':('#151431','#e6accd','#64497c','#b0eafd'),
 'kane':('#070512','#735582','#291c42','#f0c8a9'),
 'dawn':('#211a39','#ffbe87','#8e4567','#ffefca'),
 'wick':('#171524','#9f6e52','#512947','#e6d9ad')}
def rgb(color):
    return tuple(bytes.fromhex(color[1:]))
def plate(name):
    return Image.open(root/'battle'/(name+'.png')).convert('RGBA')
def save(im,p):
    im.quantize(256,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE).save(root/p,optimize=True)

def form(name):
    rng=Random(name)
    c,g,m,l=colours[name]
    im=Image.new('RGBA',(840,840))
    d=ImageDraw.Draw(im)
    def line(points,col,w=3):d.line(points,col,w,joint='curve')
    def shard(x,y,u,v,w,fill=m):
        a,b=u-x,v-y
        h=max(1,(a*a+b*b)**.5)
        side=[x+b*w/h,y-a*w/h]
        d.polygon([(x,y),tuple(side),(u,v),(int(x-b*w/h),int(y+a*w/h))],fill,outline=c,width=3)
        line([(int((side[0]+x)*.5),int((side[1]+y)*.5)),(u,v)],g,3)
    def eye(x,y,r):
        d.ellipse((x-r,y-r*.65,x+r,y+r*.65),c,l,2)
        d.ellipse((x-r*.35,y-r*.55,x+r*.35,y+r*.55),g)
        d.ellipse((x-r*.13,y-r*.53,x+r*.13,y+r*.53),c)
        d.ellipse((x-2,y-8,x+6,y),l)
    def arc(x,y,r,col=l,n=3):
        d.ellipse((x-r,y-r,x+r,y+r),outline=col,width=n)
    def cut(x,y,size,box=None,angle=0):
        a=plate('kane' if name=='dawn' else name)
        if box:a=a.crop(box)
        a=ImageOps.contain(a,size,Image.Resampling.LANCZOS).rotate(angle,Image.Resampling.BICUBIC,expand=True)
        im.alpha_composite(a,(x-a.width//2,y-a.height//2))
    if name=='winter':
        for i in range(32):
            a=i*pi/16
            r=380 if i%2 else 291
            shard(420+170*cos(a),416+170*sin(a),420+r*cos(a),416+r*sin(a),34)
        for i in range(6):
            a=pi*i/3
            cut(int(420+213*cos(a)),int(416+213*sin(a)),(205,280),(0,250,170,622),90-60*i)
        arc(420,416,214,l,5)
        cut(420,390,(360,468),(78,0,534,512))
        for j in range(6):
            shard(350+j*27,530,335+j*33,rng.randint(623,746),18,c)
        eye(420,438,64)
    if name=='greed':
        for j in range(24):
            a=j*pi/12
            x,y=int(420+294*cos(a)),int(482+251*sin(a))
            r=rng.randint(27,83)
            d.ellipse((x-r,y-r,x+r,y+r),m,c,6)
            arc(x,y,r-9,g)
            if j%3:eye(x,y,r*.6)
        cut(420,239,(471,437),(40,25,538,390))
        d.ellipse((142,254,698,760),c,m,22)
        for i in range(49):
            a=i*pi/24.5
            x,y=420+265*cos(a),507+238*sin(a)
            h=rng.randint(94,178)
            shard(x,y,420+h*cos(a),507+h*sin(a),22,l)
        for j in range(5):arc(420,510,28+13*j,m,6)
        eye(420,506,57)
    if name=='mermaid':
        for sign in [-1,1]:
            for k in range(7):
                pts=[(420+sign*(111+24*k+int(100*sin(i*.082+k*.28))),743-i*6) for i in range(106)]
                line(pts,c,32)
                line(pts,g if k%2 else m,20)
                line(pts,l,3)
                for j in range(6,98,12):
                    x,y=pts[j]
                    shard(x,y,x+sign*60,y-50,15)
            for j in range(7):
                shard(420+sign*51,342,420+sign*(108+j*46),40+j*66,42,g)
        cut(420,457,(493,666),angle=-17)
        for j in range(5):
            x=350+j*36
            shard(x,254,x+(j-2)*31,54+abs(j-2)*40,24,c)
        for j in range(5):eye(344+j*38,282-abs(j-2)*10,16)
    if name=='hunter':
        for sign in [-1,1]:
            for k in range(8):
                pts=[(420+sign*(95+39*k),770),(420+sign*107,492),(420+sign*(186+20*k),290),(420+sign*(258+21*k),160+k*13)]
                line(pts,c,34)
                line(pts,m,14)
                line(pts,g,3)
                x=420+sign*(171+29*k)
                shard(x,303,x-sign*41,112+k*9,24,c)
                shard(x,628,x+sign*49,766,16,c)
            for k in range(4):
                x=420+sign*(223+k*36)
                line([(x,206),(x,409+k*31)],g,3)
                arc(x,451+k*31,42,g,6)
        cut(420,420,(425,599))
        for i in range(8):
            x=300+i*35
            shard(x,325,x+(i-4)*11,475-abs(i-4)*19,19,c)
        eye(420,311,79)
    if name=='faceless':
        for j in range(22):
            a=2*pi*j/22
            r=rng.randint(247,401)
            shard(420+196*cos(a),414+196*sin(a),420+r*cos(a),414+r*sin(a),rng.randint(11,58),g if j%3 else m)
        for j in range(3):
            x=190+j*230
            cut(x,412,(305,514),(42,0,546,675),angle=(1-j)*27)
        for j in range(6):
            x=238+73*j
            shard(x,360,x-110,613+rng.randint(-50,105),27,l)
        cut(420,248,(269,320),(135,22,458,399))
        line([(407,154),(371,212),(466,251),(392,282),(440,337)],c,13)
    if name in ('kane','dawn','wick'):
        for sign in [-1,1]:
            for k in range(11):
                x=420+sign*(392-k*13)
                y=72+k*64
                shard(420+sign*73,330+k*18,x,y,52,c if k%2 else m)
                if k%2:eye(x-sign*71,y*.75+110,24)
        if name=='dawn':
            for j in range(34):
                a=j*pi/17
                shard(420+214*cos(a),418+214*sin(a),420+376*cos(a),418+376*sin(a),5,l)
            cut(420,484,(411,636))
            line([(412,188),(378,320),(453,414),(391,550),(446,729)],l,19)
        else:
            cut(420,335,(472,480),(0,0,600,496))
            for i in range(18):
                x=224+i*23
                shard(x,435,x+rng.randint(-80,80),rng.randint(569,777),23,c)
            d.ellipse((265,327,575,637),c,g,11)
            for i in range(60):
                a=i*pi/30
                r=113 if i%5 else 91
                line([(420+135*cos(a),482+135*sin(a)),(420+r*cos(a),482+r*sin(a))],l,4)
            line([(338,401),(420,482),(494,391)],g,9)
            eye(420,482,63)
    # Dry ink grain with a pale rim against the dark stages.
    z=np.asarray(im).astype(float)
    z[:,:,:3]+=np.random.default_rng(18).normal(0,10,z.shape[:2])[:,:,None]
    result=Image.fromarray(z.clip(0,255).astype('uint8'))
    save(result.resize((720,760),Image.Resampling.LANCZOS),'battle/'+('kane-3' if name=='dawn' else name+'-2')+'.png')

def stage(name):
    rng=Random(name)
    c,g,m,l=colours[name]
    canvas=Image.new('RGB',(640,360),c)
    d=ImageDraw.Draw(canvas)
    def ramp(a,b,t):
        return tuple(int(u+(v-u)*t) for u,v in zip(rgb(a),rgb(b)))
    for j in range(360):
        t=min(1,abs(176-j)/177)
        d.line((0,j,640,j),ramp(g,c,t**.73))
    for i in range(420):
        x,y=rng.randrange(640),rng.randrange(215)
        d.point((x,y),l)
    if name in ('kane','dawn','wick'):
        for r in [128,126,87,82,63]:
            d.ellipse((320-r,137-r,320+r,137+r),outline=g if name!='dawn' else l,width=1)
        for i in range(120):
            a=i*pi/60
            r=100 if i%5 else 88
            d.line((320+124*cos(a),137+124*sin(a),320+r*cos(a),137+r*sin(a)),l)
        d.ellipse((243,60,397,214),c if name!='dawn' else l,outline=l,width=2)
        for j in range(34):
            x,y=rng.randrange(640),rng.randrange(186)
            d.polygon([(x,y),(x+15,y-31),(x+5,y+16),(x-6,y+11)],c,outline=m)
    if name in ('wolf','hunter'):
        d.ellipse((228,34,412,218),g,outline=l)
        for k in range(2):
            for i in range(22):
                x=rng.randrange(640)
                if abs(x-320)<96:continue
                w=rng.randint(3,23)
                col=m if not k else c
                d.polygon([(x-w,220),(x,65),(x-w,0),(x+w,0),(x+6,98),(x+w,220)],col)
                for j in range(6):
                    t=rng.randint(60,195)
                    d.line((x,t,x+44-j*14,t-42,x+34-j*15,t-73),col,4)
        for j in range(4):
            for i in range(68):
                x=10*i
                y=round(28+37*sin(i*.1+j*1.62)+j*16)
                if name=='wolf':d.ellipse((x,y,x+14,y+7),outline=c,width=3)
                else:d.line((x,y,x+10,y+3),l,1)
    if name in ('winter','faceless'):
        for k in range(3):
            for j in range(26):
                x=rng.randrange(640)
                y=rng.randint(-60,135)+k*32
                if name=='faceless':
                    w=rng.randint(8,46)
                    d.polygon([(x,220),(x+w,y+16),(x+2*w,y),(x+w,220)],m if k%2 else c,l)
                    d.line((x+5,201,x+w+3,y+25),g)
                else:
                    col=ramp(m,c,.42*k)
                    d.polygon([(x,215),(x-31,216),(x+3,y),(x+25,215)],col,outline=g)
                    d.polygon([(x+4,y+6),(x+16,198),(x-2,174)],ramp(g,l,.22))
        for j in range(12):
            x=rng.randint(0,640)
            d.polygon([(x-15,0),(x+13,0),(x+15,rng.randint(43,128))],c)
    if name in ('greed','mermaid'):
        for j in range(16):
            x=rng.randrange(640)
            if name=='mermaid':
                d.polygon([(x,0),(x+6,0),(x-61,136),(x-89,148)],ramp(g,c,.47))
            for i in range(4):
                y=rng.randint(32,195)
                r=rng.randint(2,15)
                d.ellipse((x-r,y-r,x+r,y+r),outline=g)
        for j in range(3):
            pts=[(x,int(151+24*j+23*sin(x/42+j)+10*cos(x/16))) for x in range(641)]
            d.polygon(pts+[(640,258),(0,258)],ramp(m,c,j*.33))
            d.line(pts,g,3)
            d.line([(x,y-4) for x,y in pts],l)
        if name=='greed':
            for x in range(0,640,31):
                d.polygon([(x,222),(x+12,rng.randint(152,211)),(x+28,222)],c,g)
    d.rectangle((0,224,640,360),c)
    for i in range(1500):
        x,y=rng.randrange(640),rng.randrange(219,352)
        d.line((x,y,x+rng.randrange(3,26),y),ramp(m,c,rng.random()))
    for x in (156,484):
        for r in (101,90,86):
            d.ellipse((x-r,232-r//6,x+r,232+r//6),fill=c,outline=g if r!=90 else l)
        for j in range(20):
            a=rng.random()*pi
            d.line((x+int(82*cos(a)),232+int(14*sin(a)),x+int(106*cos(a)),232+int(21*sin(a))),m)
    canvas.save(root/'folio'/('arena-'+name+'.png'),optimize=True)
for key in colours:
    if key!='wolf':form(key)
    stage(key)
for key in ('wanderer','puppet','hound','hare','seamstress','shadow'):
    src=plate(key)
    src=src.crop(src.getbbox())
    save(ImageOps.contain(src,(76,89),Image.Resampling.LANCZOS),'folio/'+key+'.png')
