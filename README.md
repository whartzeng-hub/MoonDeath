# MoonDeath · 月下童话

一个在月光花园醒来的旅人，答应陪一个孩子走完回家的路。八章中文短篇 RPG，面向 Windows 桌面 Chrome 和 Edge。

[冬夜与断链版本说明及验收记录](docs/FOLIO.md) 包含当前地图、技能书、剧情差异与已知限制。

## 开始游戏

拿到发行包后，直接用 Chrome 或 Edge 打开 **MoonDeath.html**，选择银发或黑发旅人，点「新游戏」。单文件离线版不依赖 Node 或网络。网页发行包则要连同 assets 目录通过静态服务器提供，不能只双击 index.html。

| 操作 | 按键或入口 |
| --- | --- |
| 移动 | WASD、方向键或点击地面 |
| 调查或对话 | 靠近物件后按 E，对话用 E、空格或「继续」，分支点选答案 |
| 背包 | B 开关，查看装备、技能书和补给 |
| 手记 | Esc 或 M。可休整、切换装备、查看认知线索和支路，手动保存，设置音量和动态效果 |
| 战斗 | 数字 1 至 4 依次选择普攻、防御、技能和道具。Esc 关闭子菜单。也可以用鼠标 |
| 看不清路时 | 留意战斗中央的敌方意图与阶段提示 |

场景中没有任务标记。请观察环境、倾听声音，主动调查。主地图出口为单向通行，跨章前可以手动保存。正式旅程从零技能起步，书页和本章拾取的补给在跨章时结算。

**存档**　剧情节点与战斗前自动保存。标题的「继续旅程」读自动档，「读取存档」读独立的手动档。各有一个槽位，开始新旅程后会更新自动档。浏览器本地存储随浏览器、用户配置和站点地址隔离。离线版请保持文件路径不变。隐私模式、禁用存储、清站点数据或更换端口都可能导致找不到存档。

## 从源码运行

需要 Node.js 22.18+ 与 npm。项目保留 Phaser 4.2.1、TypeScript 5.9.3 和 Vite 8.4.2。先进入含 package.json 的目录。

```powershell
npm.cmd install
npm.cmd run dev
```

开发地址默认是 http://localhost:5173 。正式包按下列顺序构建。build 会刷新 dist，单文件打包要放在它之后。

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run offline
npm.cmd run preview -- --host 127.0.0.1
```

## 编辑入口

- [地图与层约定](art/maps/README.md)　Tiled 直接编辑 public/assets/maps 下的 TMJ，图集与地图同名。历史占位稿已移入 art/maps/legacy，发行版不加载。
- [角色、动画和立绘](art/characters/README.md) 与 [图标源稿](art/icons/README.md)　替换对应 PNG 后重新构建。角色文件与动画、战斗锚点、地图路径分别在 src/data/actors.ts、combat-art.ts、map-assets.ts。
- [剧情与关卡设计，含剧透](docs/CREATIVE-DECISIONS.md)　脚本在 src/data/tales.ts，推进和物品状态在 src/story/progress.ts，存档入口为 src/save.ts。
- [战斗规则](docs/CAMPAIGN-COMBAT.md)　行动数据在 src/data/fairy-combat.json 与 campaign-combat.ts，物品在 src/combat/items.ts。音乐、音效与音量在 src/audio.ts。
- [当前验收与浏览器回归](docs/FOLIO.md) · [1.0 历史记录](docs/ACCEPTANCE.md) · [运行库许可](public/THIRD_PARTY.txt)
