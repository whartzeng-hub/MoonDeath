# MoonDeath

一款原创黑暗童话风格俯视角 2D RPG。当前采用 **PC 优先** 的开发策略，主要目标平台为 Windows 电脑浏览器，优先保证 Chrome、Edge 等现代浏览器上的画面、操作和性能。已有移动端输入代码继续保留，为后续适配留出空间。

**M1.2 月光花园已正式完成。** 用户亲自完成了七项人工验收，全部通过。[逐项验收记录](docs/ROADMAP.md#验收记录)

**M3 正式战斗已实现，M3.5 开发侧整合验收完成。** 花园手记可选择 5 种普通敌人、精英缝声鸦和两阶段 Boss 失灯裁缝；正式战斗继承 HP、MP 和背包。领取旅人包裹后可使用已有道具，花园休息恢复 HP/MP。12 个玩家技能按 MP 付费，32 种道具分为六类。143/143 自动化测试与 12 组桌面 Chrome 浏览器回归通过。[M3 实现与试玩记录](docs/M3-VERIFICATION.md) · [M3.5 最终回归与 Git 审查](docs/M3.5-VERIFICATION.md)

**M2 基础回合制演练保留为回归入口。** 从花园手记选择「战斗演练」，可普攻、防御、施毒、恐惧、冻结，获得胜负后原地返回探索。技能每战各一次，每场恢复 HP、次数并清空状态，演练不改正式旅程的资源。[M2 历史验证记录](docs/M2-VERIFICATION.md)

M2.1 已正式验收，其 46 项战斗回归测试全部保留。[M2.1 历史验证记录](docs/M2.1-VERIFICATION.md)

M0 已完成工程初始化、月光花园测试场景、玩家基础移动与碰撞、摄像机跟随、旧井交互、桌面端标题界面、手记和暂停功能。M0 提交 `e58226c` 已推送到 GitHub `main`，用户已手动确认电脑端运行正常。手机真机测试暂缓，不能视为已通过。

## 环境与运行

需要 **Node.js 22.18+**（推荐 Node.js 24 LTS）、npm 和支持 WebGL 的现代浏览器。

```bash
git clone https://github.com/whartzeng-hub/MoonDeath.git
cd MoonDeath
npm install
npm run dev
```

浏览器打开终端显示的地址，默认是 `http://localhost:5173`。

```bash
npm run typecheck   # TypeScript 严格类型检查
npm test            # Node 内置测试：输入数学与战斗规则
npm run build       # 类型检查 + 正式构建，输出 dist/
npm run preview     # 本地预览正式构建，默认端口 4173
```

Windows PowerShell 如果限制 `npm.ps1`，可使用 `npm.cmd install`、`npm.cmd run dev` 等价命令。

## 操作

| 操作 | PC | 已保留的移动端代码 |
| --- | --- | --- |
| 移动 | WASD 或方向键 | 左下虚拟摇杆 |
| 与旧井、石碑或 NPC 交互 | 靠近后按 E | 靠近后点右下「交互」 |
| 打开手记 / 暂停 | 右上按钮或 Esc | 右上按钮 |
| 返回标题 | 手记内「返回标题」 | 同左 |
| 进入演练 | 花园手记内「战斗演练」 | 同左，真机未验收 |
| 正式遭遇 | 手记内选择敌人，点击「迎战」 | 本轮未验收 |
| 战斗选择 | 鼠标点击；Tab 选择，Enter / 空格确认 | 原生按钮，真机未验收 |
| 返回行动菜单 | 技能菜单内 Esc 或返回按钮 | 返回按钮 |
| 返回探索 | 胜负页「返回花园」 | 同左 |

现有 M0 场景中，花坛、长椅、树干、井和围墙有基础碰撞，对角移动不会加速。返回标题后再次进入会回到初始位置。

从 M1 开始，阶段验收优先覆盖 PC 浏览器。移动端代码不会主动删除，但手机触屏优化与真机验证暂不作为 M1 的验收条件。核心移动、碰撞和交互逻辑应继续保持输入设备无关。

## 技术与目录

- **Phaser 4.2.1**：游戏场景、Arcade Physics、摄像机和 Tiled 地图加载。
- **TypeScript 5.9.3 / Vite 8.4.2**：类型检查、开发与构建。依赖版本由 `package-lock.json` 锁定。
- **Tiled**：月光花园使用占位 JSON 瓦片地图和对象图层。
- 原生 DOM/CSS：标题、手记、提示与现有触屏控件。
- M0 使用原创程序生成的占位图形，不包含外部图片、字体、音频或运行时网络请求。

M0 的 `src/data/moonlight-garden.json` 保留为旧测试地图数据，标题界面继续使用程序绘制的花园背景。M1.2 已接入 `public/assets/maps/moonlit-garden.json` 和临时程序占位图集，游玩场景通过 Phaser Tilemap 加载瓦片层与对象层。地图碰撞来自 `Collision` 矩形对象。玩家已有四方向占位行走帧和朝向待机帧，旧井、西侧石碑、匿名 NPC 和南北出入口已有临时交互反馈。

M1.1 地图规格与布局审查已通过，制作依据见 [正式地图规格](docs/M1.1-MAP-SPEC.md)。最终图集数量、角色动画帧数与帧率、大型装饰物尺寸仍待美术样稿确认。

```text
src/
  main.ts                       游戏入口
  scenes/                       TitleScene / GardenScene / BattleScene
  world/garden.ts               花园图形、碰撞体和角色纹理
  character/Player.ts           角色、键盘和速度
  input/                        摇杆生命周期、输入数学
  combat/                       战斗类型、配置校验、独立规则与道具目录
  ui/GardenUI.ts                手记、暂停与环境交互
  ui/BattleUI.ts                战斗菜单、事件播放和胜负结算
  ui/BattleEffects.ts           按事件顺序播放战斗演出
  ui/fairyFigure.ts             原创敌方占位剪影
  data/combat.json              正式施毒演练配置
  data/fairy-combat.json        M3 正式战斗、技能、状态与遭遇配置
  data/moonlight-garden.json    Tiled 对象图层数据
  style.css                     响应式界面
tests/                          无额外测试依赖的输入与战斗测试
tests/fixtures/combat-basic.json M2.1 无技能回归配置
tests/browser/m35-regression.cjs 桌面 Chrome 实际战斗回归（外部 Playwright）
docs/ROADMAP.md                 阶段范围和进度
docs/M0-VERIFICATION.md         验证方式、结果及限制
```

World、Character、Combat 保持各自模块边界；M3 背包与战斗规则在 `combat/` 内。M4、复杂剧情、任务与存档系统未开始，须另行明确任务。

## PC 优先策略

M1 起主要验收平台为 Windows 电脑浏览器，重点检查 WASD / 方向键移动、E 键交互、地图加载、角色动画、碰撞、摄像机跟随以及场景重复进入后的事件清理。Chrome、Edge 等现代桌面浏览器作为主要运行目标。

手机适配暂缓。已有虚拟摇杆代码继续保留，未来恢复移动端开发时再进行触屏布局和真机验证。

## 发布与限制

`vite.config.ts` 使用 `base: './'`，构建资源可用于后续 GitHub Pages 部署。当前阶段不配置 Pages 或自动发布。

M0 的具体测试记录见 [M0 验证记录](docs/M0-VERIFICATION.md)。其中用户已手动确认电脑端运行正常，但没有形成 Chrome/Edge 多浏览器兼容性或性能基准测试。Android / iOS 真机测试暂缓，未标记为通过。

美术只参考黑暗童话的整体氛围，不复制其他作品的角色、剧情、地图、台词或素材。正式素材必须原创或具有明确可用许可。
