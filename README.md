# MoonDeath

一款原创黑暗童话风格俯视角 2D RPG。当前采用 **PC 优先** 的开发策略，主要目标平台为 Windows 电脑浏览器，优先保证 Chrome、Edge 等现代浏览器上的画面、操作和性能。已有移动端输入代码继续保留，为后续适配留出空间。

**当前阶段：M1.2 月光花园最终验证与收尾。**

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
npm test            # Node 内置测试：输入方向、摇杆死区和速度上限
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

现有 M0 场景中，花坛、长椅、树干、井和围墙有基础碰撞，对角移动不会加速。返回标题后再次进入会回到初始位置。

从 M1 开始，阶段验收优先覆盖 PC 浏览器。移动端代码不会主动删除，但手机触屏优化与真机验证暂不作为 M1 的验收条件。核心移动、碰撞和交互逻辑应继续保持输入设备无关。

## 技术与目录

- **Phaser 4.2.1**：游戏场景、Arcade Physics、摄像机和 Tiled 地图加载。
- **TypeScript 5.9.3 / Vite 8.4.2**：类型检查、开发与构建。依赖版本由 `package-lock.json` 锁定。
- **Tiled**：月光花园使用占位 JSON 瓦片地图和对象图层。
- 原生 DOM/CSS：标题、手记、提示与现有触屏控件。
- M0 使用原创程序生成的占位图形，不包含外部图片、字体、音频或运行时网络请求。

M0 的 `src/data/moonlight-garden.json` 保留为旧测试地图数据，标题界面继续使用程序绘制的花园背景。M1.2 已接入 `public/assets/maps/moonlit-garden.json` 和临时程序占位图集，游玩场景通过 Phaser Tilemap 加载瓦片层与对象层。地图碰撞来自 `Collision` 矩形对象。玩家已有四方向占位行走帧和朝向待机帧，旧井、西侧石碑、匿名 NPC 和南北出入口已有临时交互反馈。M1.2 仍处于最终验证阶段，完整碰撞、树木遮挡和交互路线验收尚未完成，详见 [开发路线](docs/ROADMAP.md)。

M1.1 地图规格与布局审查已通过，制作依据见 [正式地图规格](docs/M1.1-MAP-SPEC.md)。最终图集数量、角色动画帧数与帧率、大型装饰物尺寸仍待美术样稿确认。

```text
src/
  main.ts                       游戏入口
  scenes/                       TitleScene / GardenScene
  world/garden.ts               花园图形、碰撞体和角色纹理
  character/Player.ts           角色、键盘和速度
  input/                        摇杆生命周期、输入数学
  ui/GardenUI.ts                手记、暂停与环境交互
  data/moonlight-garden.json    Tiled 对象图层数据
  style.css                     响应式界面
tests/                          无额外测试依赖的输入测试
docs/ROADMAP.md                 阶段范围和进度
docs/M0-VERIFICATION.md         验证方式、结果及限制
```

未来 World、Character、Combat、Story、Inventory、Save 保持各自模块边界。M1.1 不开发战斗、背包、存档或复杂剧情。

## PC 优先策略

M1 起主要验收平台为 Windows 电脑浏览器，重点检查 WASD / 方向键移动、E 键交互、地图加载、角色动画、碰撞、摄像机跟随以及场景重复进入后的事件清理。Chrome、Edge 等现代桌面浏览器作为主要运行目标。

手机适配暂缓。已有虚拟摇杆代码继续保留，未来恢复移动端开发时再进行触屏布局和真机验证。

## 发布与限制

`vite.config.ts` 使用 `base: './'`，构建资源可用于后续 GitHub Pages 部署。当前阶段不配置 Pages 或自动发布。

M0 的具体测试记录见 [M0 验证记录](docs/M0-VERIFICATION.md)。其中用户已手动确认电脑端运行正常，但没有形成 Chrome/Edge 多浏览器兼容性或性能基准测试。Android / iOS 真机测试暂缓，未标记为通过。

美术只参考黑暗童话的整体氛围，不复制其他作品的角色、剧情、地图、台词或素材。正式素材必须原创或具有明确可用许可。
