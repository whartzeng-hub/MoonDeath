# MoonDeath 角色画与标题画

当前旅人、三姐妹、爱丽丝、大灰狼采用 art/folio 原图和裁切，其他首领变形由 nightmares.py 生成。先运行 `python art/folio/cut.py` 再运行 `python art/folio/nightmares.py`。旅人四方向角色由已有行走稿导出，源码发行包附导出脚本。请避免用旧画稿批量覆盖新图。完整差异见 [版本说明](../../docs/FOLIO.md)。

## 1.0 原稿与规格

角色使用三套图像。探索时以脚底为锚点。对话用半身构图，战斗用独立的全身构图。金色弦月扣、银色刘海、蓝色带帽斗篷贯穿旅人的三种形象。小女孩在小镇里抱着火柴盒，终章出现在火光中的灵体改穿白色披风。

## 文件和规格

| 位置 | 数量与规格 | 用途 |
| --- | --- | --- |
| `public/assets/actors/` | 15 个透明 PNG，单帧 24 × 32 | 旅人图集、远处的背影与其他 13 组场景人物 |
| `public/assets/portraits/` | 14 个 600 × 800 透明索引 PNG | 角色对话 |
| `public/assets/battle/` | 17 个 600 × 800 透明索引 PNG | 战场和火柴显灵演出 |
| `public/assets/title.png` | 720 × 405 RGB 像素插画 | 标题场景 |
| `art/characters/plates/` | 31 个 600 × 800 可编辑 SVG | 对话及战斗原稿，按用途和角色 ID 命名 |

`traveller.png` 行走图为 72 × 128，3 列 4 行。第 1 到 4 行依次朝下、左、右、上，列顺序为迈步 A、站立、迈步 B。站立帧索引为 1。行走按 0、1、2、1 循环。所有像素图的脚底锚点均为 (0.5, 0.9375)。尺寸、动画、朝向和比例在 `src/data/actors.ts` 中设置，战斗显示高度和锚点在 `src/data/combat-art.ts` 中设置。

### 图名与角色

| 图名 | 角色 | 探索 | 绘本 | 战斗 |
| --- | --- | --- | --- | --- |
| traveller | 银发蓝斗篷旅人 | 行走图集和独立的 traveller-still 背影 | 有 | 有 |
| girl | 卖火柴的小女孩 | 有 | 有 | 终章灵体 |
| pigs | 三只小猪姐妹 | 有 | 有 | 参战时用伙伴头像 |
| jingwei | 精卫 | 有 | 有 | — |
| wolf | 大灰狼 | 有 | 有 | 有 |
| greed | 贪婪的裂口女 | 有 | 有 | 有 |
| mermaid | 美人鱼 | 有 | 有 | 有 |
| hunter | 猎人 | 有 | 有 | 有 |
| red | 小红帽 | 有 | 有 | 参战时用伙伴头像 |
| alice | 爱丽丝 | 有 | 有 | 参战时用伙伴头像 |
| faceless | 无面镜像 | 有 | 有 | 有 |
| kane | 死神凯恩 | 有 | 有 | 有 |
| guardian | 祖母形象守护者 | 有 | 有 | 有 |
| winter | 冬夜 | 有 | 有 | 有 |
| wanderer、puppet、hare、hound、shadow、seamstress、wick | 森林迷途者、破碎木偶、失眠兔子、糖果猎犬、镜中影子、缝声鸦、失灯裁缝 | — | — | 有 |

## 修改或重新导出

直接替换对应 PNG 即可更新游戏。若需保留原画，可单独编辑 `plates/portraits/traveller.svg`，再从项目根目录运行下面的命令。命令的参数为用途和图名。离线制图工具使用 Node.js 与 Sharp，游戏本身只读取 PNG。

```sh
node art/characters/paint.cjs --svg portraits/traveller
```

也可以从源代码重新生成某个角色的 SVG 原稿和 PNG。此命令会重写该角色同名的 SVG，手工修改过的文件需要先备份。图稿使用原创贝塞尔曲线与渐变，输出阶段加入透明水色、纸张颗粒和边缘渗色。

```sh
node art/characters/paint.cjs traveller
```

`ink.cjs` 存放调色和装饰物，`faces.cjs` 与 `masks.cjs` 存放跨场景的外观细节，`portraits.cjs`、`battles.cjs` 和 `beasts.cjs` 负责各图稿的构图。省略上面命令的角色名会重新生成所有原稿。

`pixels.py` 保留逐像素图案与角色调色表，`title.py` 保留夜空、远山、尖塔、湖面、树枝、石径、旅人和提灯各层画稿。用安装了 Pillow 的 Python 从项目根目录分别导出。

```sh
python art/characters/pixels.py
python art/characters/title.py
```
