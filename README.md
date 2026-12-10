# MoonDeath

一款正在起步的原创黑暗童话风格俯视角 2D RPG，目标平台为 PC 和手机浏览器。

**当前阶段：M0 工程搭建。** 演示仅有标题界面、月光花园、角色移动与旧井交互，尚未制作完整游戏内容。

## 环境与运行

需要 **Node.js 22.18+**（推荐 Node.js 24 LTS）、npm 和支持 WebGL 的现代浏览器。

```bash
git clone https://github.com/whartzeng-hub/MoonDeath.git
cd MoonDeath
npm install
npm run dev
```

浏览器打开终端显示的地址，默认是 `http://localhost:5173`。

手机和电脑连接同一局域网后，在手机浏览器打开 `http://电脑的局域网IP:5173`。Vite 开发服务器已配置监听局域网；防火墙需要允许 Node.js 接收局域网连接。仅在可信局域网开发，不把开发服务器暴露到公网。

```bash
npm run typecheck   # TypeScript 严格类型检查
npm test            # Node 内置测试：输入方向、摇杆死区和速度上限
npm run build       # 类型检查 + 正式构建，输出 dist/
npm run preview     # 本地预览正式构建，默认端口 4173
```

Windows PowerShell 如果限制 `npm.ps1`，可使用 `npm.cmd install`、`npm.cmd run dev` 等等价命令。

## 操作

| 操作 | 电脑 | 手机 |
| --- | --- | --- |
| 移动 | WASD 或方向键 | 左下虚拟摇杆 |
| 与旧井交互 | 靠近后按 E | 靠近后点右下「交互」 |
| 打开手记 / 暂停 | 右上按钮或 Esc | 右上按钮 |
| 返回标题 | 手记内「返回标题」 | 同左 |

花坛、长椅、树干、井和围墙有基础碰撞；对角移动不会加速。触屏摇杆支持连续拖动和释放归零。横屏视野更大，竖屏也可操作。触屏布局在粗指针设备或宽度不超过 900px 时显示。

返回标题后再次进入会回到初始位置；M0 不包含存档。

## 技术与目录

- **Phaser 4.2.1**：游戏场景、Arcade Physics 碰撞、摄像机与程序图形。
- **TypeScript 5.9.3 / Vite 8.4.2**：类型检查、开发与构建。依赖版本由 package-lock.json 锁定。
- 原生 DOM/CSS：标题、手记、提示与触屏控件；无需额外 UI 框架或摇杆库。
- 全部图形均为原创程序占位素材，没有外部字体、图片、音频或运行时网络请求。
- 后续 JSON 管理游戏数据，LocalStorage 或 IndexedDB 保存本地进度；本阶段未实现存档。

```text
src/
  main.ts                       游戏入口
  scenes/                       TitleScene / GardenScene
  world/garden.ts               花园图形、碰撞体和角色纹理
  character/Player.ts           角色、键盘和速度
  input/                        摇杆生命周期、输入数学
  ui/GardenUI.ts                手记、暂停与环境交互
  data/moonlight-garden.json     Tiled 对象图层数据
  style.css                     响应式界面
tests/                          无额外测试依赖的输入测试
docs/ROADMAP.md                 阶段范围和进度
docs/M0-VERIFICATION.md          验证方式、结果及限制
```

花园 JSON 可以在 Tiled 中打开，包含 `Spawns`、`Obstacles` 和 `Interactions` 对象图层。它没有瓦片图集；地面和装饰由程序绘制。当前仅支持矩形碰撞对象，旋转、多边形和瓦片图层尚未接入。修改对象位置时保持矩形尺寸为正数；井和角色出生点通过名称所属图层读取。

未来 World、Character、Combat、Story、Inventory、Save 各自维护模块边界。当前仅建立实际需要的 World、Character、Input、UI，不提前实现其余系统。

## 发布与限制

`vite.config.ts` 使用 `base: './'`，构建资源可放在 GitHub Pages 的 `/MoonDeath/` 路径。**当前任务不配置 Pages 或自动发布**；后续发布静态 `dist/` 时再安排部署。

实际检查结果见 [M0 验证记录](docs/M0-VERIFICATION.md)。桌面浏览器和模拟手机尺寸的检查不能替代 Android/iOS 真机验证。

美术仅参考黑暗童话的整体情绪，不复制其他作品的角色、剧情、台词、地图或素材。Tiled、Krita、Audacity 是内容制作工具，不是运行时依赖。
