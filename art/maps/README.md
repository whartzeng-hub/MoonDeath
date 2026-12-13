# MoonDeath 地图绘制源稿

本目录保存八章地图的程序化像素画源稿。每张地图包含独立的场景、地点和障碍设计，关卡对象也分别放在可修改的 Tiled 图层中。

## 冬夜与断链

本轮共有九张运行地图。八张主地图另有 Enemies 与 Hazards 图层，分别声明敌人身份、移动策略和地形触发范围。ecology.py 负责这些数据与独立旧屋 hearth 的生成。用与下文相同的导出目录额外运行 `python -B art/maps/ecology.py work/redraw`。区域变化和重复导出都要重新执行地图与 folio 测试。

## 绘制来源

- `orchard.py` 绘制月光花园
- `winter.py` 绘制冬夜小镇
- `woods.py` 绘制狼之森林与赤色森林
- `flood.py` 绘制精卫之海与沉没王国
- `midnight.py` 绘制镜中世界与终章
- `marks.py` 保存林木、房屋、灯笼、拱门、长凳等公用像素画部件
- `paint.py` 保存 16 像素原稿绘制和 Tiled 图块图集导出逻辑

所有房屋、植物、室内陈设、海底墙壁、珊瑚、遗迹和光效都从独立素材图层组合。原稿经过最近邻放大，成品瓦片为 48 × 48 像素。大型图案刻意跨越多个瓦片，但落点、深度排序和碰撞仍由地图数据管理。

## 重绘

地图原稿基于 Python 3 与 Pillow。以下命令把新版本写到预览目录，便于和编辑器里的现有地图对照。

```powershell
python -B art/maps/orchard.py work/redraw
python -B art/maps/winter.py work/redraw
python -B art/maps/woods.py work/redraw
python -B art/maps/flood.py work/redraw
python -B art/maps/midnight.py work/redraw
```

这些命令会将原稿导出为独立的 `<地图 ID>.png` 与 `<地图 ID>.tmj`。若要另外生成整图预览，可在命令末尾追加目录名，例如 `python -B art/maps/winter.py work/redraw work/maps`。

单独调整位置和关卡时，直接在 Tiled 编辑 `public/assets/maps` 下对应的 TMJ 并保存。重新绘制整张图时，脚本会按内容分配新的瓦片序号，请将待保留的手工修改合并进新图，再成对替换 TMJ 和 PNG。在仓库根目录运行 `node --test tests/maps.test.mjs`，检查图集尺寸、交互点通路与章节出口。

## 地图约定

每张地图使用 48 像素正方形图块和一份独立图集：

- `Ground` 放置地面纹理
- `Paths` 放置主要路线
- `GroundDetails` 放置细节、足迹、阴影与低矮环境效果
- `Foreground` 放置高于角色的树冠等遮挡
- `Decor` 留作大尺寸对象，坐标按对象根部排序
- `Collision` 定义不可通行区域
- `Interactions` 使用稳定剧情事件名标识事件位置
- `Exits` 的 `next` 区域声明下一地图 ID
- `Spawns` 中的 `player` 指定新区域的出生位置

水域、悬崖和宫墙直接进入碰撞图层。互动区域保持可步行。正式图使用 Tiled 1.12.2 JSON 导出，自动化地图测试检查对象出口、地图序列、图层和碰撞后的事件可达性。

月光花园的运行入口采用 `moonlit-garden.tmj`，旧井、石碑和西侧人影沿用原坐标。

## 秘密区域

两条支路的交互对象类型为 `secret`，地面提示来自 `GroundDetails`。重绘暗道时，`platform` 的 `hidden` 参数声明可走的矩形范围，按 48 像素瓦片计量。支路都可双向通过。

- 精卫之海。沿精卫面前的堤岸北行，第一个岔口向西。两格暗礁处的白色浪沫绕过石堆后转往北方，穿过珊瑚抵达西北潮池。封蜡漂流瓶 `drift` 中心为 (168, 264)。回程沿浪沫向南再向东。
- 镜中世界。绕过左侧月镜的西缘，沿反光条纹向北。透过前景碎镜可看见银阶，登上悬空茶盘后调查倒置茶杯 `reflection`，中心为 (264, 168)。回程沿左侧银阶向南。

## 画面预览

`work/maps/` 的预览用统一的最近邻方式放大，便于审查整体路线和地标。最终运行图集仍是 48 像素逐格瓦片。
