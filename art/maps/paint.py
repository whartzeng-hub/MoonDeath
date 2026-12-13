"""MoonDeath's 16-pixel tile artwork. Exported PNG sheets use 3× nearest neighbour.

Run from the repository with Python 3.11+ and Pillow. Source TMJs remain
independently editable. Export to a separate directory to compare revisions.
"""
from pathlib import Path
from math import sin, cos, pi, ceil
from random import Random
import json
import sys

from PIL import Image, ImageDraw, ImageColor

OUTPUT = Path(sys.argv[1])
OUTPUT.mkdir(exist_ok=True, parents=True)
TILE = 16
SCALE = 3
BASE = TILE * SCALE
DARK = '#101425'
GOLD = '#f6bd6b'
LIGHT = '#ffefd2'


def colors(palette):
    return ['#' + value for value in palette.split()]


def rgba(value, alpha):
    return (*ImageColor.getrgb(value), alpha)


def paper(w, h):
    return Image.new('RGBA', (w, h))


def property_text(name, value):
    return dict(name=name, value=value, type='string')


class Board:
    """Paint registered tiles, paths and independent, layered pixel-art stamps."""

    def __init__(self, name, width, height, palette, road, seed):
        self.name = name
        self.w, self.h = width, height
        self.rng = Random(seed)
        self.ground = colors(palette)
        self.road = colors(road)
        self.layers = {key: paper(width * TILE, height * TILE)
                       for key in ('Ground', 'Paths', 'GroundDetails', 'Foreground')}
        self.objects = {key: [] for key in ('Collision', 'Decor', 'Spawns', 'Interactions', 'Exits')}
        self.serial = 0
        self.road_mask = Image.new('L', self.layers['Paths'].size)

    def base(self, style='grass'):
        a, b, c, d, e = self.ground
        rand = self.rng
        for y in range(self.h):
            for x in range(self.w):
                tile = paper(TILE, TILE)
                # Discrete local variants preserve reuse across the tilemap.
                rnd = Random(rand.randrange(12))
                brush = ImageDraw.Draw(tile)
                brush.rectangle((0, 0, 15, 15), fill=b)
                for i in range(10):
                    u, v = rnd.randrange(TILE), rnd.randrange(TILE)
                    color = rnd.choice((a, c, c, c, b))
                    brush.line((u, v, u + rnd.randrange(1, 5), v), fill=color)
                    if i % 2:
                        brush.line((u + 1, v - 1, u + 2, v - 1), fill=color)
                if style == 'grass':
                    for _ in range(4):
                        u, v = rnd.randrange(TILE), rnd.randrange(TILE)
                        brush.line((u, v, u - 1, v - 2), fill=c)
                        brush.line((u + 1, v, u + 2, v - 1), fill=d)
                if style == 'snow' and rnd.randrange(3) == 0:
                    brush.point((9, 9), fill=e)
                    brush.line((3, 4, 5, 4), fill=d)
                if style == 'water':
                    for _ in range(2):
                        u, v = rnd.randrange(TILE), rnd.randrange(TILE)
                        brush.line((u, v, u + 4, v), fill=d)
                        brush.point((u + 6, v), fill=e)
                if style == 'stone':
                    brush.line((0, 0, 15, 0, 15, 15), fill=a)
                    brush.line((1, 1, 13, 1), fill=c)
                    brush.line((14, 7, 11, 10, 10, 10), fill=a)
                self.layers['Ground'].paste(tile, (x * TILE, y * TILE))

    def roadline(self, points, radius=1.15):
        d = ImageDraw.Draw(self.road_mask)
        pts = [(round((x + .5) * TILE), round((y + .5) * TILE)) for x, y in points]
        r = int(radius * TILE)
        d.line(pts, fill=255, width=2 * r, joint='curve')
        for x, y in pts:
            d.ellipse((x - r, y - r, x + r, y + r), fill=255)

    def finish_road(self, style='stone'):
        a, b, c, d, e = self.road
        im = self.layers['Paths']
        width, height = im.size
        brush = ImageDraw.Draw(im)
        m = self.road_mask
        rng = self.rng
        for y in range(0, height, 4):
            for x in range(-4 if y % 8 else 0, width, 8):
                if not m.getpixel((min(width - 1, x + 4), y)):
                    continue
                if style == 'stone':
                    brush.rectangle((x, y, x+7, y+3), a)
                    brush.rectangle((x, y, x+6, y+2), rng.choice([b,b,c,b]))
                    brush.line((x+1, y, x+rng.randrange(2,7), y), fill=rng.choice([c,d]))
                    if rng.randrange(9) == 0:
                        brush.point((x+2, y+2), fill=e)
                else:
                    brush.rectangle((x, y, x+7, y+3), b)
                    brush.line((x+1, y, x+rng.randrange(2,7), y), fill=rng.choice([a,c,c,b]))
                    brush.point((x+rng.randrange(7), y+2), fill=d)
        for y in range(2, height - 2, 2):
            for x in range(3, width - 3, 2):
                if m.getpixel((x,y)) and not all(m.getpixel(p) for p in
                        ((x-3,y), (x+3,y), (x,y-2), (x,y+2))):
                    brush.rectangle((x-1, y-1, x+rng.randint(0,3), y), rng.choice([c,d,a]))
                    if rng.random() < .5:
                        brush.rectangle((x-2, y, x+1, y+1), (0,0,0,0))

    def stamp(self, image, x, y, top=False):
        """Place a stamp by its baseline center in tile units."""
        target = self.layers['Foreground' if top else 'GroundDetails']
        target.alpha_composite(image, (round(x*TILE-image.width/2), round(y*TILE-image.height)))

    def glow(self, x, y, r=2, light=GOLD, power=75):
        radius = round(r*TILE)
        image = paper(2*radius+1, 2*radius+1)
        d = ImageDraw.Draw(image)
        for k in range(radius, 0, -1):
            d.ellipse((radius-k,radius-k,radius+k,radius+k), fill=rgba(light, round(power*(1-k/radius)**2)))
        self.stamp(image, x, y+r, True)

    def add(self, layer, name, typ, x, y, w, h, **props):
        self.serial += 1
        obj = dict(id=self.serial, name=name, type=typ, x=round(BASE*x), y=round(BASE*y),
                   width=round(BASE*w), height=round(BASE*h), visible=True, rotation=0)
        if props:
            obj['properties'] = [property_text(k, v) for k,v in props.items()]
        if not w and not h:
            obj['point'] = True
        self.objects[layer].append(obj)

    def event(self, name, x, y, size=2):
        self.add('Interactions', name, 'story', x+.5-size/2, y+.5-size/2, size, size)

    def spawn(self, x, y):
        self.add('Spawns','player','spawn',x+.5,y+.5,0,0)

    def block(self, x, y, w, h):
        self.add('Collision',f'boundary-{self.serial+1}', 'solid', x, y, w, h)

    def border(self, destination=None, gate_x=None):
        self.block(0, 0, 1, self.h)
        self.block(self.w-1, 0, 1, self.h)
        self.block(1, self.h-1, self.w-2, 1)
        if destination:
            self.block(1,0,gate_x-2,1)
            self.block(gate_x+2,0,self.w-gate_x-3,1)
            self.add('Exits','next','exit',gate_x-1,0,3,2,destination=destination)
        else:
            self.block(1,0,self.w-2,1)

    def export(self):
        from ecology import furnish
        furnish(self)
        atlas = {}
        layers = []
        composite = paper(self.w*TILE, self.h*TILE)
        for key, image in self.layers.items():
            composite.alpha_composite(image)
            data = []
            for y in range(self.h):
                for x in range(self.w):
                    tile = image.crop((x*TILE, y*TILE, (x+1)*TILE, (y+1)*TILE))
                    gid = atlas.setdefault(tile.tobytes(), len(atlas)+1) if tile.getbbox() else 0
                    data.append(gid)
            layers.append(dict(id=len(layers)+1, type='tilelayer', name=key, width=self.w,
                               height=self.h, x=0, y=0, visible=True, opacity=1, data=data))
        for key, objects in self.objects.items():
            layers.append(dict(id=len(layers)+1, type='objectgroup', name=key, x=0, y=0,
                               draworder='topdown', opacity=1, visible=True, objects=objects))
        ncol = 32
        nrow = ceil(len(atlas) / ncol)
        sheet = paper(ncol * TILE, nrow * TILE)
        for bits, gid in atlas.items():
            tile = Image.frombytes('RGBA', (TILE, TILE), bits)
            sheet.paste(tile, (((gid-1) % ncol) * TILE, ((gid-1) // ncol)*TILE))
        export = sheet.resize((sheet.width*SCALE, sheet.height*SCALE), Image.Resampling.NEAREST)
        export.save(OUTPUT / f'{self.name}.png')
        tileset = dict(firstgid=1, name=self.name, tilewidth=BASE, tileheight=BASE,
                       tilecount=ncol*nrow, columns=ncol, spacing=0, margin=0,
                       image=f'{self.name}.png', imagewidth=export.width, imageheight=export.height)
        data = dict(type='map', version='1.10', tiledversion='1.12.2', orientation='orthogonal',
                    renderorder='right-down', infinite=False, width=self.w, height=self.h,
                    tilewidth=BASE, tileheight=BASE, nextlayerid=len(layers)+1,
                    nextobjectid=self.serial+1, tilesets=[tileset], layers=layers)
        (OUTPUT / f'{self.name}.tmj').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
        if len(sys.argv) > 2:
            target = Path(sys.argv[2])
            target.mkdir(exist_ok=True, parents=True)
            composite.resize((composite.width*2,composite.height*2),Image.Resampling.NEAREST).save(target/f'{self.name}.png')
        print(self.name, len(atlas), 'tiles')
