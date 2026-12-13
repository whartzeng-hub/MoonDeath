# MoonDeath 1.0 最终验收报告

2026-12-13 · Windows 桌面浏览器 · 发行代码 fb9951e

## 启动与结果

推荐用 Chrome 或 Edge 直接打开 MoonDeath.html，点击「新游戏」。先到井边按 E，再走北门。WASD 或方向键移动，左上金色目标可自动寻路，Esc 打开手记。手记内可以查看线索、装备、休息和另存进度。出口单向通行。网页包解压后需静态 HTTP 服务，源码运行与编辑入口见 README.md。

新建独立浏览器环境，从标题进入八章，解开三座房屋的机关，完成八场主线遭遇，在凯恩第二阶段点燃唯一保留的火柴，观看女孩灵体显现，完成最终阶段，读到复查治愈对白，进入《归途》。标题可再读结局。完整路线使用浏览器内的按钮、行走、键盘及正常存档，没有跳关、注入测试存档或修改角色数值。

| Windows 浏览器 | 正式网页 | 单文件 HTML | 通过的分支 |
| --- | --- | --- | --- |
| Chrome 158.0.8127.108 | 通过 | 通过，动态效果开启 | 三姐妹同行，留地图给小红帽，留住雪夜，认知 20 |
| Edge 159.0.4402.55 | 通过 | 通过 | 木偶战，三姐妹留守，暗沟取石，解丝带，小红帽同行，询问镜像，认知 22 |

Chrome 路线推进 130 条对话，Edge 路线 137 条。Edge 在第二章手动保存、换装，第四章刷新读自动档，通关后仍可读回第二章的霜晶杖与未点燃火柴。两条路线的尾声均与选择一致。界面回归采用外部 Playwright 驱动已安装浏览器的无头模式，视口 1280 × 800。各次完整通关没有页面异常或 HTTP 资源错误。

## 实际内容

- 月光花园、冬夜小镇、狼之森林、精卫之海、沉没王国、赤色森林、镜中世界、死亡。八张地图各有独立 TMJ 与图集，包含 28 个必经事件和 13 个额外剧情调查点，另设六处可选遭遇、休息点和地图出口。
- 剧情含同伴去留、认知线索、分支尾声与祖母战坏结局。狼林有相邻门闩、假路、追逐。海岸和镜城有可折返的隐藏通路。补写的生死时点、人物动机细节与结局衔接见 docs/CREATIVE-DECISIONS.md。
- 祖母守护者半血停战。冬夜、大灰狼、裂口女、美人鱼、猎人和无面镜像各两阶段。凯恩三阶段。支持回合意图、技能、补给、装备、同伴跟随与参战，中毒、恐惧、冻结等状态。手记内含背包、休整、独立手动档、设置。音乐与音效由本地 Web Audio 合成。
- 正式包有 97 张 PNG，包括 8 张图集、15 张探索角色图、14 张对话画、17 张战斗画、41 张图标和两张封面及结局插画。立绘采用原创矢量线稿和数字水彩纹理。31 份 SVG、像素绘制源稿及导出工具随源码保留。Tiled 1.12.2 校验导出，碰撞、事件、前景、出生点、出口独立分层。旧占位图仅存入历史目录。

## 专项检查

| 检查 | 实际结果 |
| --- | --- |
| npm 离线安装、类型检查、正式构建、单文件打包 | 均通过，未新增游戏依赖 |
| Node 自动化 | 211 项全部通过，包含 12 组剧情选择的状态回归、非法存档、物品、战斗、地图和美术 |
| 地图 | 570 组有向地标寻路与碰撞检查，八章出口和事件可达。修正海岸拐角和长直路停步 |
| 双浏览器专项 | 生成独立临时存档后，验证两个暗道的奖励、重读、不可重复领取和回到主线 |
| 祖母战 | 从 6 HP 专项存档防御至坏结局，回探索重试，在 34/68 HP 停战，女孩加入并显示四根火柴 |
| 凯恩战 | 独立战前存档验证点火时刷新、点火后败北、重试恢复火柴、胜利读档、手动档保留 |
| 画面与操作 | 1366 × 768 验证音量与动态效果持久化、上方向键与 W 移动、E 调查、空格推进、手动档位置恢复。已修正关闭手记后吞输入和关闭动态效果时短暂遮挡对白 |
| 资源 | 两浏览器逐文件比对 97 张 PNG 与 8 份 TMJ，合计 7,387,238 字节。35,579,168 像素全部解码。一次热缓存串行解码 Chrome 933 ms，Edge 887 ms |
| 性能抽样 | 本机预览点击新游戏到第一段对话 Chrome 188 ms，Edge 202 ms。两秒采样每秒约 166 和 165 次浏览器画面回调。该值不代表游戏实际渲染帧率 |
| Git | 本地 main，保留原三个提交，新增工作按里程碑提交。git diff --check 与 git fsck 通过。远端地址与分支未变 |

## 复验

源码目录先运行 npm.cmd install、npm.cmd run typecheck、npm.cmd test、npm.cmd run build 和 npm.cmd run offline。浏览器脚本依赖测试环境另备的 Playwright，可通过 MOONDEATH_PLAYWRIGHT_PATH 指定其模块目录。启动 npm.cmd run preview 后，另开终端运行以下命令。

```powershell
$env:MOONDEATH_TEST_URL='http://127.0.0.1:4173/'
$env:MOONDEATH_CHANNEL='chrome'
node tests/browser/campaign-full.cjs
node tests/browser/desktop.cjs
node tests/browser/art-check.cjs
node tests/browser/hidden-paths.cjs
node tests/browser/guardian-ending.cjs
node tests/browser/campaign-combat.cjs
node tests/browser/combat-resume.cjs
$env:MOONDEATH_CHANNEL='msedge'
$env:MOONDEATH_EXPLORE='1'
node tests/browser/campaign-full.cjs
$env:MOONDEATH_TEST_URL=([Uri](Resolve-Path dist/MoonDeath.html).Path).AbsoluteUri
node tests/browser/campaign-full.cjs
```

## 已知限制

GitHub 443 端口连接超时，无法核实远端状态与认证，未推送。已保留本地 main 历史。存档位于浏览器本地，换浏览器、网址、端口或离线文件路径可能读不到原档。避免清理站点数据与使用隐私窗口。未做手机真机、长时间内存测试或独立人工全程试玩。以短篇单向章节设计交付，每章一张主地图。角色采用数字绘制，点火为分层动画，配乐为合成音序。未支付任何外部素材或服务费用。
