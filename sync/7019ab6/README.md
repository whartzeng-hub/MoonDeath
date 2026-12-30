# MoonDeath · 手记、存档、战斗反馈与地图动作合并版

此分支是可还原的增量归档，**不是直接部署的版本**。项目根目录仍为 `7019ab6`。还原后包含本轮 48 个文件的变化：27 份文本、19 张动作图、2 份 WOFF2 字体。`app.ed`、`docs.ed`、`tests.ed` 按文件分组存储 `diff -e` 行差异，不要单独交给 shell 执行。地图动作图由原始素材和本轮的 `map-motion.py` 生成；字体取自固定并校验的 Fontsource 6.0.1 包。字体许可在还原后的 `public/THIRD_PARTY.txt`。

## 还原到一个新目录

需要包含 `7019ab6` 的 Git 克隆（不是 GitHub ZIP）、Python 3.12、Pillow 13.0.0 和可访问 npm registry 的网络。可用 Python 虚拟环境安装 Pillow。在本分支仓库根目录运行：

```sh
python3 sync/7019ab6/restore.py ../MoonDeath-restored
cd ../MoonDeath-restored
git diff --cached --stat
git write-tree
```

脚本不更改当前工作树，不推送，也不会覆盖已有目录。它只在新副本中暂存文件，且仅在 Git 树完全匹配 `ce131fed1ae16869d628365b153bb61a33f5a5a1` 时才交付。PNG 压缩库版本差异也会造成校验失败。原始测试环境：Linux ARM64、Python 3.12、Pillow 13、Node 22.18.0。核对通过后可在新副本执行 `npm ci`、`npm test`、`npm run build` 和 `npm run offline`。

归档分支无需合入主线。要发布，请先评审还原后的实际文件，勿直接部署此目录。
