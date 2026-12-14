'''MoonDeath protagonists. Each character is one pixel at the game's native size.

Run python art/traveller/walk.py [output-directory] using Pillow.
Directions: down, left, right, up. Walk cycle: left foot, idle, right foot, idle.
The still for the garden uses the exact same back-facing idle as the player.
'''
from pathlib import Path
import sys
from PIL import Image


def colors(keys, values):
    return dict(zip(keys, [(*bytes.fromhex(c),255) for c in values.split()], strict=True))


base = {
    **colors('xdsmtbl', '120f20 191931 252643 353957 495475 697fa3 95b5d1'),  # midnight wool
    **colors('oijrw', '815056 ca7b69 eaab88 ffdbad fff1cf'),  # warm skin
    **colors('egn', 'fff3ae f2c076 a26552'),  # brass
    **colors('qza', '4a2732 744032 bb7751'),  # boot leather
    **colors('yuv', '433244 6d5052 a17964'),  # trimmings
}

female = {**base,
          **colors('12345', '392d4a 594866 806c91 a58fae d7c3d2')}
male = {**base,
        **colors('12345', '151320 221c30 362940 51405a 73617a')}


def ink(image, palette, block, x, y, mirror=False):
    rows = block.strip('\n').splitlines()
    width = max(map(len, rows))
    for v, row in enumerate(rows):
        for u, ch in enumerate(row):
            if ch == '.':
                continue
            p = x + (width-1-u if mirror else u)
            assert 0 <= p < 24 and 0 <= y+v < 32
            image.putpixel((p,y+v), palette[ch])


# Face layers are 18 by 14. Profile follows the left-facing drawing.
girl_front = '''
........xx
......xx32xxx
....xx3444433xx
...x34445443332x
..x3455343454322x
..x4433433443342x
.x343344334334332x
.x333434233j33332x
.x3323jj32jrj2322x
.x322rxxjrrxxr323x
x321jr1wrrr1wrj22x
.x21ji33rrr33ij32x
.x3xxjrrrjrrrjx2x
..x..xxjjjjjxx.x
'''
girl_side = '''
........xx
......xx32xxx
....xx3444433xx
...x34445443332x
..x3455343454322x
..x4433433443342x
.x343344334334332x
.x333434223232332x
.x32j3jj32jj22322x
.x2jrxxr23joj2323x
.x1rr1wr232j23322x
.xjri33rj31123232x
..xjrrrr32jj12xx2x
...xxjjjxxxjx...x
'''
girl_back = '''
.......xx
.....xx23xxx
...xx3344443xx
..x23334454443x
.x2234543345543x
.x2433444344334x
x233333433433433x
x234323334332333x
x232233234233323x
x323232332322322x
x221322322331232x
x223223112322232x
.x3221x222x1223x
..x1x..x1x..x1x
'''
boy_front = '''
.....xxx
.......2xxx.xx
....xxx3323xxx
...x2333433322xx
.xx3344334333231x
..x332333233322xx
.x323322332332321x
x222233223323222x
.x2322jj22j2j2231x
xx222rxxj2rxxr222x
.x12jr1wrrr1wrj21x
..x1ji33rrr33ij1x
...xxjrrrjrrrjxx
.....xxjjjjjxx
'''
boy_side = '''
.....xxx
.......2xxx.xx
....xxx3323xxx
...x2333433322xx
.xx3344334333231x
..x332333233322xx
.x323322332332321x
x222233223323222x
.x2322jj22jj22231x
xx22rxxr22joj2222x
.x1rr1wr222jj2221x
.xjri33rj2112222x
..xjrrrr22jj121x
...xxjjjxxxjxx
'''
boy_back = '''
..........xxx
....xx.xxx2
....xxx3233xxx
..xx2233343332x
.x1323334334433xx
.xx223332333233x
x123233233223323x
.x222323322332222x
x132223232232232x
x222222232222322xx
x122212222221221x
.x1122212212221x
...x1112112111x
....xx11xx11xx
'''
# A crescent on her left temple, bows tucked against both ears.
moon = '''
.ge
eg.
ge..g
.geg
'''
bow = '''
x..xx
tmxtmx
xmtsx
.xdmsx
..xxtx
.....x
'''

cloak = '''
.....xxxxxxxxxx
....xtmdssssdmtx
...xtmttmggmmtmsx
...xmmsdgeegdsmmx
..xtmsngdwwdgnsmtx
..xmsnsdrvrjdgnsmx
.xtmnsdrwvwrjdsnmstx
.xsnsdxozgeazzxdsnsx
xmsdsxxxvvvvuuuxxdsx
xmdsxxssssssssssxdmx
xssdxssssssssssxdsmx
xsdxssssssssssssxdsx
.xx..xxxxxxxxxx..xx
'''
skirt = '''
....xxxx
..x434334x
..x334332x
.x33233422x
.x243rjr32x
xwjrwwrrrwjx
.xvxxjjxxvx
'''
shorts = '''
..xxxxxxxx
.xuvuyuuuyx
.xuyuyxyuyx
.xuyuyxyuyx
.xvvvx.xvvx
..xxx...xx
'''
hood = '''
....xxxxxxxxxxxx
...xttmsssssmmmtx
...xmmtttmmttmmmx
..xtmsmmttttmmssmx
..xmsdssmmmmmssdsx
.xtmsmdssssssdmsmtx
.xmssmmdssssdmmssmx
xtmsdmmdmssmdmmdsmtx
xmsdsmtmdddmmtmsdsmx
xsmdmstmdssdmtsmdmsx
xmdsmtmsdssdsmtmsdmx
xsmtnmtmmmmmtmntmsmx
.xmnmmmyymymmmmnsmx
..xxx.xx.xxxx.xxx
'''
back_bow = '''
.xx......xx
xttmx..xmtmx
xmsmtegbmsmx
xmsmdngdmsmx
.xxxsddsxxx
...xmdsdx
..xtsxxtsx
..xxs..xx
'''
side_cloak = '''
...xxxxxxxxxx
..xmsxmmssmstxx
.xngxttmmtmmmssx
.xdxmmmttmmssmsx
.xwxnssmmmmdsssmx
.xrnxmmsdddmmsdmx
xgwxmmmdsmtmsmdsmx
xsvxssdsmtmmdsmdsx
xsyxxsdsmmmdsmtmdsx
xssxdssmtmdsmtdmssx
xsxdssmmsdsmmmdmtsmx
.xdsdmsdsmmtmdsmdssx
..xx.xx.xxx.xx.xxxx
'''
side_skirt = '''
..xxxx
.x4342x
.x33342x
x342342x
xrjrwrrjx
.xjjvxx
'''
side_shorts = '''
.xvvux
.xuyuyx
xuuuyyux
xvuvvvvx
.xx.xxx
'''
arm = '''
..xx
.xtmx
.xmsx
xtmsx
xmngx
xjjix
.xxx
'''
boot = '''
xjjx
xjjx
xvvx
xuyx
xuqx
xxxx
'''
boot_left = '''
..xjjx
..xjjx
..xvvx
..xuyx
.xuvux
.xxxxx
'''


def hem(image, palette, cloth, x, y, drift):
    for row, line in enumerate(cloth.strip('\n').splitlines()):
        ink(image,palette,line,x + (drift if row > 8 else 0),y+row)


def pose(girl, direction, step):
    frame = Image.new('RGBA',(24,32))
    p = female if girl else male
    stride = abs(step)
    lift = 2-stride
    if direction in ('left','right'):
        shade = {**p, **colors('jvuy','b77667 745556 523945 34263a')}
        for layer, bias in ((shade, -1),(p, 1)):
            delta = step*bias
            ink(frame,layer,boot_left,8+bias+3*delta,24-delta)
        hem(frame,p,side_cloak,3,lift+11,stride)
        ink(frame,p,side_skirt if girl else side_shorts,5,lift+18)
        ink(frame,p,arm,8-step*2,lift+15)
        ink(frame,p,girl_side if girl else boy_side,2,lift)
        if girl:
            ink(frame,p,bow,15,lift+7)
            if direction=='right':
                ink(frame,p,moon,12,lift+4)
        ink(frame,p,'..e.\n.eg.\negg.\n.eg.\n..e.',10,lift+14)
        if direction=='right':
            frame=frame.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        return frame
    back = direction=='up'
    for side in (-1,1):
        advance = step*side*(-1 if back else 1)
        ink(frame,p,boot,10+3*side,24+advance)
    if back:
        hem(frame,p,hood,2,lift+11,step)
        if girl:
            ink(frame,p,back_bow,6,lift+12)
        ink(frame,p,girl_back if girl else boy_back,3,lift)
    else:
        hem(frame,p,cloak,2,lift+11,step)
        ink(frame,p,skirt if girl else shorts,6,lift+18)
        for side in (-1,1):
            ink(frame,p,arm,9+side*7,lift+15-side*step,side==1)
        ink(frame,p,girl_front if girl else boy_front,3,lift)
        ink(frame,p,'..e.\n.eg.\negg.\n.eg.\n..e.',11,lift+14)
    if girl:
        ink(frame,p,bow,0,lift+7,True)
        ink(frame,p,bow,18,lift+7)
        if not back:
            ink(frame,p,moon,15,lift+4)
    return frame


def build(out):
    out.mkdir(parents=True,exist_ok=True)
    for sex in ('male','female'):
        sheet=Image.new('RGBA',(72,128))
        for row, direction in enumerate(['down','left','right','up']):
            for col, step in enumerate([-1,0,1]):
                sprite=pose(sex=='female',direction,step)
                sheet.paste(sprite,(24*col,32*row))
        sheet.save(out / f'traveller-{sex}.png', optimize=True)
        sheet.crop((24,96,48,128)).save(out / f'traveller-{sex}-still.png', optimize=True)


if __name__=='__main__':
    build(Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[2]/'public/assets/actors')
