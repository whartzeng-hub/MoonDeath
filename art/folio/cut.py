"""Run with Pillow and numpy. Source coordinates belong to the five supplied sheets."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageOps, ImageEnhance
import numpy as np

here=Path(__file__).resolve().parent
dest=here.parents[1]/'public/assets'
images={p.stem: Image.open(p).convert('RGB') for p in here.glob('*.png')}
def cut(src,rect,shape=None,fade=0):
    im=images[src].crop(rect)
    x,y,r,b=rect
    # Build a paper matte from the outside. Preserve enclosed pale details (linen and eyes).
    l=im.convert('L').filter(ImageFilter.GaussianBlur(1))
    a=np.asarray(l).astype(float)
    mm=Image.new('L',im.size,255)
    if shape:
        mm=Image.new('L',im.size)
        ImageDraw.Draw(mm).polygon([(u-x,v-y) for u,v in shape],fill=255)
    edges=Image.fromarray(((a>184)|(np.array(mm)==0)).astype('uint8')*255)
    frame=ImageOps.expand(edges,1,255)
    ImageDraw.floodfill(frame,(0,0),100)
    outside=np.array(frame)[1:-1,1:-1]==100
    close=np.asarray(Image.fromarray(outside.astype('uint8')*255).filter(ImageFilter.MaxFilter(9)))>0
    mask=np.minimum(np.array(mm),np.where(outside|close,(191-a)*6,255))
    if src=='wolf' and b==968:
        mask*=np.clip((169-a)/40,0,1)
    if src=='wolf' and b==1208:
        mask*=np.clip((176-a)/42,0,1)
    if src=='wolf' and b==475:
        mask*=np.clip((np.arange(r-x)+2)/85,0,1)
    if src=='sisters' and b==576:
        mask*=np.clip((np.arange(r-x)+2)/145,0,1)
    if fade: mask*=np.clip(np.arange(b-y,0,-1)/fade,0,1)[:,None]
    im=ImageEnhance.Contrast(im).enhance(1.12).convert('RGBA')
    im.putalpha(Image.fromarray(np.clip(mask,0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8)))
    return im.crop(im.getbbox())

def export(im,key,size=(600,800),floor=1,margin=0):
    canvas=Image.new('RGBA',size)
    w,h=size
    im=ImageOps.contain(im,(w-margin*2,int(h*floor)-margin),Image.Resampling.LANCZOS)
    canvas.alpha_composite(im,((w-im.width)//2,int(h*floor)-im.height))
    file=dest/(key+'.png')
    file.parent.mkdir(exist_ok=True)
    canvas.quantize(256,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE).save(file,optimize=True)

for name,rect,poly in [
('male',(12,12,624,1216),[(236,118),(252,71),(299,36),(399,17),(453,65),(460,180),(502,201),(520,354),(620,540),(610,702),(618,938),(522,867),(570,1203),(480,1210),(444,1000),(400,842),(380,939),(378,1135),(223,1154),(221,1117),(303,1054),(314,883),(274,957),(205,918),(99,963),(65,967),(17,1033),(34,948),(61,865),(13,847),(48,731),(113,588),(242,370),(270,236),(241,97)]),
('female',(5,12,637,1238),[(246,161),(266,95),(299,49),(355,22),(426,53),(482,95),(502,185),(474,209),(519,249),(539,381),(620,603),(635,853),(609,1016),(554,1035),(480,876),(421,918),(461,1044),(412,1232),(317,1236),(279,1196),(340,1097),(302,918),(209,1000),(107,904),(24,1108),(35,956),(10,780),(90,587),(103,484),(219,409),(264,292),(295,224),(250,197)])]:
    key='traveller' if name=='female' else 'boy'
    full=cut(name,rect,poly)
    export(full.transpose(Image.Transpose.FLIP_LEFT_RIGHT),'battle/'+key,floor=.95)
    bust=full.crop((0,0,full.width,565))
    export(bust.crop((103,0,578,565)),'portraits/'+key)
    for expression,box in zip(['quiet','startled'],([(616,375,910,733),(918,370,1244,733)] if name=='male' else [(614,378,929,771),(937,399,1242,774)])):
        export(cut(name,box,fade=44),'folio/'+key+'-'+expression)

export(cut('alice',(509,4,958,601),[(518,15),(909,1),(932,186),(955,398),(885,605),(567,598),(522,474),(564,367),(517,246)],66),'portraits/alice')
export(cut('alice',(898,299,1240,588),[(899,519),(996,410),(998,377),(1047,299),(1212,304),(1239,587),(896,587)],59),'folio/alice-smile')
export(cut('sisters',(11,5,813,576),[(10,411),(50,323),(133,234),(145,47),(226,6),(304,9),(358,57),(461,38),(537,97),(575,37),(662,12),(735,59),(722,200),(813,471),(728,561),(465,577),(180,513),(59,522)],113),'portraits/pigs')
export(cut('sisters',(611,582,968,1212),[(614,716),(659,630),(778,583),(969,1101),(919,1212),(714,1218),(700,1134),(650,996),(612,852)]),'battle/wolf',floor=.95)
export(cut('wolf',(1,10,783,968),[(2,941),(8,692),(36,563),(95,470),(185,420),(245,338),(186,277),(205,203),(185,146),(302,45),(640,9),(766,539),(779,961)]),'battle/wolf-2',(760,800),.95)
export(cut('wolf',(675,0,1247,475),[(677,2),(1245,0),(1247,377),(1110,388),(1080,478),(959,429),(688,405)],65).transpose(Image.Transpose.FLIP_LEFT_RIGHT),'portraits/wolf')
for name,src,box in [('alice','alice',(550,951,687,1210)),('wolf','wolf',(639,997,841,1208)),('pigs','sisters',(829,296,1231,487))]:
    export(cut(src,box),'folio/'+name,(132 if name=='pigs' else 78,84),.94,1)
