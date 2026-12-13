"""Pixel art masters. The characters in each row are single-pixel colour indices."""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public' / 'assets' / 'actors'
OUT.mkdir(parents=True, exist_ok=True)
PALETTE = dict(zip(
    'xdsmtlcygwehofakrijbvuqnpz',
    ('131828', '1b2943', '273f63', '365c82', '518cb1', '7ec2d8',
     'bce7e7', 'ffedaa', 'e7a74c', 'fff3db', '90aabd', 'c0c4c7',
     'e0ded3', 'ffebce', 'f7d3b1', 'b66c65', 'd03847', 'efa27b',
     '592f42', 'be6b48', '904269', '67456e', '775647', '426d64',
     '85ae80', '4b3a37')
))


def ink(image, lines, x=0, y=0, colours=None):
    palette = {**PALETTE, **(colours or {})}
    for j, row in enumerate(lines.strip('\n').splitlines()):
        for i, ch in enumerate(row):
            if ch == '.':
                continue
            if ch == '-':
                image.putpixel((x+i, y+j), (0, 0, 0, 0))
                continue
            value = bytes.fromhex(palette[ch])
            image.putpixel((x+i, y+j), (*value, 255))


front = """
........xxxxxx
......xxtlllltxx
.....xtlcttttttmx
....xtltmtxxxxstmx
...xtltmxehwwwoxsmx
...xltmxehhowwwoxtx
...xtmxhohofhhhoemx
...xmsxhoawhahahexmx
..xmtxeoaakaaakahxmx
..xmsxehaxaaaaxahxmx
..xsdxeoaxaaaaxaoxtx
..xsdxekiaaaaaihexmx
...xsdxekaaaaakexsx
....xssdxkkkkkxdmx
....xmtllmxxxmttsx
...xslcttlcgyyttmsx
...xsttmssgyxdgmsdx
...xtltmsdxygysmtmx
..xtltmsdxogxismtmx
..xltmsdsxogxksdtmtx
..xttmsdxeogexsdxsmx
.xmtsdsxxeeheexsxxstx
.xtmmddxoowhohxssxmsx
xltmsdsxoholhexssdxmtx
xtlltmxheyhehhyxstlltx
.xmyggxxssssssxxgggmx
..xxxx..xxxxxx..xxxx
"""

profile = """
.......xxxxxx
.....xxtlllltxx
....xtlcttttttmx
...xtltmssmttttmx
...xlmxeeexsmttmx
..xtmxhwwhoexsmtsx
..xtxohhhohhemstmx
..xsxohhaaohhxstmx
...xehakaaaohxstmxx
...xeaaxaaahhxstmmx
..xaaaaxaahexsmtmsx
...xkaaaahhexsttmsx
....xkaahexdsmtmsx
.....xxhexdtltmsx
....xmtltllcmtmsdx
....xsgyttmstmmsdx
....xygxltttmssmsx
....xgxmlltmssmtmx
....xxmtltmssdmttmx
...xesmtmsdsmxstmmsx
...xsmtsmxsdmxdsmtmsx
..xgggmsxdsmmsxdsmsdx
..xaaakxssmsdmtxdsmmx
...xxxxxmsdtlsmssddsmx
....xexmmtttmsttlmssmx
....xxxgygggmmmyggggx
.......xxxxxxxxxxxxx
"""

back = """
........xxxxxx
......xxtlllltxx
.....xtlcttttttmx
....xtltmtttttttmx
...xtltmmmttttttmmx
...xltmmmmmmtttmtmx
...xtmssmmmmmmmtmmx
...xmsmsmmmmmmsmmsx
..xmtmsmsmmmmsmmsmmx
..xmsmssmsmsmmssmmsx
..xsdmmsmsmsmsmmsdsx
..xsdmmssssssmmssdsx
...xssmmsdssmmsddsx
....xssmmsdsmsdsdx
....xmtlldsdmtltmx
...xslcttssssmttmsx
...xsttmsddddssmsdx
...xtltmsmmssmmmstx
..xtltmssmgymmmtstmx
..xltmssmgmmgmmssmtx
..xttmsmmyssgmmxmmsx
.xmtsdsmmsyyymmssxstx
.xtmmdmtmssmssmtmsmsx
xltmsdmtmssmmsmtmssmtx
xtlltmttmstmtmmttmtltx
.xmyggygmggmgyyggygmx
..xxxxxxxyxxxxxxxxxx
"""


def traveller():
    atlas = Image.new('RGBA', (72, 128))
    for direction, cape in enumerate((front, profile, profile, back)):
        for frame in range(3):
            moving = frame != 1
            image = Image.new('RGBA', (24, 32))
            if direction in (0, 3):
                for side in range(2):
                    sole = 30 if moving and frame == side * 2 else 28 if moving else 29
                    ink(image, 'xxxx\nxqqx\nxzzx\nxqzx\nxxxx', 7 + 5*side, sole-4)
                ink(image, cape, 1, 2-moving)
            else:
                for foot in (0, 1):
                    step = (frame-1)*(1 if foot else -1)
                    ink(image, '.xxxx\n.xqqx\n.xzzx\nxqqzx\nxxxxx', 9+step*4, 25+step)
                ink(image, cape, 0, 2-moving)
                if direction == 2:
                    image = image.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            atlas.paste(image, (frame*24, direction*32))
    atlas.save(OUT / 'traveller.png')
    # The figure across the garden is loaded as a single sprite.
    atlas.crop((24,96,48,128)).save(OUT / 'traveller-still.png')


traveller()


def actor(name, drawing, **colours):
    image = Image.new('RGBA', (24, 32))
    lines = drawing.strip().splitlines()
    width = max(map(len, lines))
    ink(image, drawing, (24-width)//2, 30-len(lines), colours)
    image.save(OUT / f'{name}.png')


actor('girl', """
......xxxxxxx
....xxikyygiix
...xiggiyyygikx
..xigkikiggiyikx
..xikzzzkkiqziix
.xikzqqbqiqbqxikx
.xigqqaaqqaaqqikx
.xirgakaaakaabrix
.xgqkaxaaaaxakqix
.xiqbaxaaaaxabkix
.xgkqikaaaakqkkgx
.xidxqkaaaakqxjix
..xkjjkkkkkjjkix
...xkrrriirrrkx
...xkkkrrrjjkjx
..xqxbxxjkxkqxqx
..xqzqsryryjsqqx
..xqjqggggggxkqx
..xkafaggygbafkx
...xkaaggggaakx
...xqxxbbqqxxxqx
..xqbijbqzqkbbqx
..xjbiqjijjqqjkx
.xqzqjzjbjbbqzzqx
.xbxoyhyohyoexxbx
..xxxaaaaxaaaxxx
.....xaaxxaax
.....xkkxxkkx
.....xxxxxxxx
""")


actor('greed', """
.......xxxxxxx
.....xxuvvvuuux
....xvuuujuujuux
...xvujjjzjjjjjux
..xuvjjanffjjjjuux
..xujjaafjfjajjujx
.xuujjaakaaaafajujx
.xjjjaaxjxaaxjxajuux
.xujjafiraaaairajjsx
.xjjaakaaaaaaaakjjux
xujjakkkryyyrrkkjjux
xjujjakrkkjjkkakjjjux
xjjvujakkrrrrkajjjvjx
xjujvjjkkaaaakjjjjjjx
xuvjjjqrgggyggqrjjvux
xjjjirqgqqgyggqgrjjjx
xjuirqggxqgxggggqriuux
xjjjjkgyggxgyxgyqjjjjx
xjvukiryrqgiyyjjgkjvjx
xjjjiirkygggykjjgijjjx
xjujikkaakggkakkkjjvux
xjvjxjxxjjggjjxkjjjjjx
xujkxqjggqjjggjjjqkjx
.xjxiujgqjjggqjjvkkjx
.xjxvjggqjkkjjjjqvkjx
..xxkjqjjjrirrjjjkjx
..xriirrkkrrriirrikx
...xxkjjxkjjkxxxkjx
.....xjx...xx...xx
""")

actor('mermaid', """
..y........c........g
..gx..c...cyc...c..yx
..xcygxyxylylyxyxgcgx
...xcygyyytgyyygygcx
...xltgtygygygygtcnx
..xltlcnpntttmtmtttnx
.xlntleayyaattttmtmnx
.xntmeafyaaaflatttnnx
.xttleakaaaatkatntntnx
xctlnaatxaaaatxamtnltx
xtltneacxaaaatxamlcllx
xlcntekiaaaaaaimtctnlx
xtntleakaaaaaaktmcnntx
xntltmtekkaaakmtllcntx
xtnltmmtmxaaxmmctclnxx
xtnltmapybyybypaalctnx
xtnlmaltcelgectmamtllx
xlnmnatsccltlctsamtllx
xllmtaamnlayaltmakltmx
xtlmkaamtcygylmtakmtex
xxtmxaxmtllclltmxntexx
..xx.xxxmmltlmlttlxx
.........xmsmtctmmx
......gcxxmmtmllclx
.....xlytxxxmsttlsx
....xtclttlxmmstllx
...xltttlclnttlcmx
..xllcxttmtttttxx
..xlx.xllx.xlxx
""")

actor('hunter', """
......xxxxxxxx
.....xnbppppppx...ix
....xnnpnnnppnnx.ix
....xnnnsnnnpnngix
...xqqqqqqgyggqqx
.xxxnnnnsnnnnsnnxxx
xnnpppnssssssnnnppnx
.xxxxxqiqkkiqqqqxxx
.....xkaxaaaaxakx
....xqqkaakaakkqqx
....xqhhhqhhqqhqqx
.....xqhqkhkkhhqx
....xkxqeqqqqeqxkx
...xikrxqqhhqqxrkkx
..xrrknnxeeexnnnrrkx
.xnnppnnqqeqnnnnqnnnx
.xnnsnnpqgynppnssppnx
.xnpsxnpbqpnppnsxsnnx
.xnsxqppqgnnppsqnxnnx
.xkqxnnqgppnpnpnnxkqx
.xqqxxqqqqgygqqqxxqqx
.xqqxnnnpnpqnnppnxqqx
.xxxsnppnnnqppnnnsxxx
..xnppnpppnqpnnnpsx
..xnnssppnnqnssppnx
..xxxqqqxxxxxxqqqxx
....xzzzx....xzzzx
....xqzzx....xzzqx
...xqqzzx....xzzqqx
...xxxxxx....xxxxxx
""", p='334237', n='697054')

actor('red', """
...........xx
.........xxirx
.......xxirrrrx
.....xxiirrkrrkx
....xiiirkrkrrrkx
...xiirrkjjjkrrikx
...xirrkjqzzjkrirkx
..xirkkzqbqbzjkrrkx
..xrrjzqaqaqbzjkrrx
.xrrkzkaaaaqakzjkrrx
.xrrjzaxaaaaxaqjkrkx
.xkrjkaxaaaaxakjrrkx
.xrkjkqkaaaakqqjkrkx
.xkkjzqkaaaakqzjjkkx
..xkjzzkiakkiqzjjkx
...xirrkzzzzzkrrkx
..xiiirrryygirrrkx
..xirrrrkygkirrrrkx
.xirrkrkjiqijrkrrkx
.xrrkkkxbiiibxkkrrx
.xrkkrxqbbgbbqxkrkx
xrkkkxkaakqkaakxkkkx
xrkxqxikkkggkkixqxkx
xrkxqjbbbbbbbbjqxxxkx
xkxrrjqqbbbbqqjrrkxkx
.xxkqohoyyoyyohqkkxx
..xxhheheeheeheehxx
....xxkxxxxxxkxxx
.....xqx....xqx
....xxxx....xxxx
""")

actor('alice', """
....xxxx.....xxxx
...xssssxx.xxssssx
...xsssddxxxddsssx
....xsdxgggggxdsx
....xxiyywwyygxx
...xiyyywwwwyygix
..xgyywwyywwgyygix
..xywwgaaygyaagigx
.xgyygaaaagaaakiygx
.xygyakskkaaaskaygx
.xyyiascxaaaasxaiyx
.xgyiacmxaaanmxaiyx
.xyygiaakaaaakaigyix
.xiyyyakaaaaaakigyix
.xgygiyikkaaakiyyggx
.xgyiygceoaaoecgiygx
.xiygxllcwsswcllxiyx
.xgyxelllscdslllexgx
.xiyxlctxossoxtclxix
..xikaaxoiiioxaakix
..xgkaaxowowozaakgx
..xgyxxxooooxxxiygx
...xgxlmohwhomtxgx
...xxclfowwwofltxx
...xltlohowoholtlsx
..xcmtsheooohecmtlx
..xwmttctctctcttwcx
...xxxeexxxxeeexxx
.....xsxx..xxssx
.....xxxx..xxxxx
""")

actor('faceless', """
.......xxtttxx
.....xtclllllcxx
...xmtllchhholtlx
..xmtlchgggggoltmx
..xtlhgyccllcyghlx
.xtlogyccllhhcygolx
.xtlogclllmmlllcghx
.xtogclhlllmmlclghx
xtlogclllcmmlcclgolx
xthogcclmlclmlccgolx
xtlogcllmlllmllcgolx
xslogccmlcclmmlcgolx
xsmeoglccclolclgolex
xmsmeogcllolccgohsex
.xmssmogcccccgomssx
..xsmemgggggggemsx
..xmmsstmlgylmssmmx
.xlstssmmllcmmssmslx
.xlmssmttllcttmsmslx
xctmsmmtlclctltmmstcx
xtmssmmltmlctctmmsmtx
xtsssmmtmlcllllmmsstx
xtmssdmmddllmsdmmsmtx
xmmssdmmsdlmmssmmssmx
xmsmmsdlmslssmmdmssmx
xsdlmsdmmsssmdmdmmdsx
xsmmsdxmxsdsmxxmsdmsx
xmdxx..x.xsxx..xmxsmx
xx.......xx.....x..xx
""")

actor('kane', """
...lx.....yg.....xl
...elx.g..yy..g.xle
...xcltxggyyggxtlcx
...xlhcxycyyclychlx
....xolyehhhylyclx
....xxemsssssssmlx
...xemddxxxxxxddmex
..xmedxxxhhhhhxxdmex
..xmddxxhoooohhxxsmx
..xedxxhohhhhhohxdex
.xmdxxhhdxxxhxxhxxemx
.xexxxehxrrxhxrehxdex
.xddxxxeexxhdxxhxdsdx
.xdeexxhhheadhehdxsex
xesmexxxehhhhhxxmesmsx
xemosmmxeehhhexmeohssx
xhoehhmexhxhhxseheohhx
xhycohemxexxhemhohcyhx
.xhheghemyyyyeheghex
.xeemdmegymmygemdmeex
.xsmmdmdgmccmgdmdmmsx
xssdsmmmdgmmgdmmmsdssx
xssdmdmmddggddmmdmdssx
xmdsmdddddyydddddmsdmx
xmdmmsmdddyydmmsmmsdmx
xmsmmsdddgxxgdddsmmssx
xmmmsmdggddddggdmsmmmx
xsmsmdgdsdddsddgdmsmsx
xssxmgdxxsdsdsxxdgmxsx
xx..xx...xdsdx..xx..xx
""")

actor('guardian', """
.........xxx
......xxxeccxx
.....xecllhhhex
....xelhoowwhhx
.....xeowwwoxx
....xxhwoohhhexx
...xchwwhhehwwhhx
..xeowhhesseehwhex
..xewohssssssshewx
.xehoessdddddsseohx
.xeheddyydsdyyddhex
..xeeddggdddggddsx
...xesdddddddddsx
..xxeessssdsseesxx
..xelohhhhhecchhex
.xmetlhcchoohhlmesx
xcltsccddyeeedsmtlcx
xlmsxlemgggmmmtxstlx
xmmxxmhsmysmsmexxsmx
xsmxxlemsssssmlxxtmx
xsxxlcstsssssmllxxsx
xmxetsmsmsddssmssexmx
xmmsssmmsdddsdsmssmmx
xxdssmmdssddsddssmddx
xdsmmmssdddssdddsmmsx
xssmmssddssdsddsssmssx
.xsdsxssssdssxdsxdsx
..xdd.xssx.ss.xd.xs
..x....xx..dx.....x
""")

actor('winter', """
.x.........c........x
.xl...c...xlx..c...lx
..xlx.lx..xtx.xl.xlx
...xtlxllxttxlltltx
....xcttecccetttcx
.....xlctmmmmtlcx
......xmssdddsmx
.....xtlsxdddslmx
.....xtlsdddddsmx
....xetmdcdddcdmtx
....xclmdldddldtlx
....xlmtsdddddsmlx
...xlmtmssdddsmtmlx
..xlmtmsdmssmsdsmmlx
.xllttmtssclcsmtmtlx
xlctmtlmsmdldmtmttlcx
xltmmtlcdmmcdmctmmmlx
.xlmmsllcemcmeclmmmx
.xmmmsmlmmcclmlmsmmx
..xsddmmdmlcmtmddsx
.xsmmssmmsmtmmsmmsmx
.xmlssdmmdddmdsssmmlx
xsmssdmmsdddsmmdssmmx
xxssdmmsdddddsmmdssxx
xmmdmmssdddddssmmdmmx
xx.mmmsdmssdsmsmmm.xx
...xmx..xmsmsx..xmx
...xl....xmx.....lx
....x.....x......x
""")

actor('pigs', """
.xxx..........xxx
xikix........xikix
xiaakxxxxxxxxkaaiix
.xfaaiiiffaaaaaakx
.xfaiiaaaaixaakakx
.xakaxaaaaisaaaakx
.xaiiaakkiiakkiiix
.xaiaabbbaaabbbiax
.xkaakkikiaaakkikx
.xsxxkakaakaaaxxqx
xltsxixxxxxxixqzqbx
xmtxxaakkkkaaxxqbqx
.xsxaaffffaaaaxxqxx
.xxaiafaafafaiixxx
.xxxakaakaakaakxx
...xaaxaaaaxaakx
...xkixiaaixikix
....xiikbbbkikx
...xksibxbxbisjx
...xrxxiikkixxrx
..xrrrqxqqqxjrrkx
..xrrxiqwwoqixrkx
..xriixaoyohxiirx
...xxxqiayaiqxxx
....xrrqrgrqrrx
...xrrrkryrkrkrx
...xkyyyggyyygkx
....xxzxxxxxzxx
.....xxx...xxx
""")

actor('jingwei', """
.............x
............xrx...x
..........xxrrxx.xkx
.........xikriirrrx
........xigarriiix
.....xxxihwyygxkkx
....xigyhwoowhhrx
....xkiyowexxehokx
....xyioowlcxehochx
...xgxxhwwoehhyiex
..xgx..xowooehyrx
..xx...xlhhhoehgx
......xttohhecyikx
.....xtmclchehrrkx
.....xslcccohyrrix
....xsxtlctshhrykx
....xttslttmheyigx
...xltmslmmmheeigx
..xmsmmsmtmsheigx
.xmmsmmttssdehix
xsmsmtltmssdygx
xmmtlmttsdsgxgxx
xtttmltmsdky.yggx
xtlmltmsdx.xggxgx
xtmtlsdsx...xxx.x
xlmlmsxx
xtllsx
xlmsx
xmsx
""")

actor('wolf', """
..xx..............xx
..xexx..........xxex
..xehexx......xxehsx
..xheeeexxxxxxeehex
..xeessleelllssesex
..xmssmmhelllmmsmmx
.xmsdsddseeeesddsmmx
.xmsmkkxddmmdxxkmsmx
xmsseyyyxsmmxyyyesmmx
xxmssdxsehhhesssdmmxx
.xmsdxehhhehehhexsmx
xmsdxyheexxxxehhyxdmx
xssdxohhhxxxxhhhohxsx
xssdxywoxxrrxxowyxdsx
xsdxxswhhywwyhhwsxxsx
xxsx.sohhhhhhhhos.xsx
.xdxrxeehhhhheeexrxdx
.xkkrrxeeeeeeeexrrkkx
xqqkxrrikkekkirrrxkqqx
xmsmsxkrrkykrrrkxsmsmx
xsmessxrriyrirrxsseemsx
xsmmsxsggggggggsxsmmsx
xsmmsxseeehhheesxsmmsx
xhhhexsehhhhhhesxehhhx
.oxoxssddexeddssxoxo
....xmsmsxdxsmmsx
....xsmmsx.xsmmsx
...xehhhex.xehhhex
...xoxoxxx.xxxoxox
""")
