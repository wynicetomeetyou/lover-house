# Lover House · 雪夜微缩屋

这是一栋可以在浏览器里走进去看的 3D 小屋。它有三层和一个阁楼，正面像打开的娃娃屋，能一眼看到不同颜色的房间。你还可以把它放进水晶球，看挂着彩灯的松树、白色栅栏和雪地上闪闪发光的「Lover」。

小屋根据参考图搭建。照片里看不清的背面、侧窗和部分家具由项目补全。

**[在线打开小屋](https://wynicetomeetyou.github.io/lover-house/)**

## 第一次打开

1. 如果拿到的是 ZIP 压缩包，先把整个文件夹解压。
2. 在文件夹里找到 [index.html](index.html)，用 Chrome 或 Edge 打开。页面已经包含整个 3D 场景，有浏览器就能离线看。
3. 点击画面底部的 **导览**。约 2 分 24 秒，从球外看小屋在雪中生长，跟着镜头从红门进入、逛完八个房间，最后在晨光里回到球外。

控制栏默认在底部，完整显示 10 秒后会朝屏幕边缘收起，留一小截把手。鼠标移到把手上或轻触即可展开。拖动控制栏左端的六个小点可以移动它，靠近任一屏幕边缘就会自动吸附。放在屏幕中间时，控制栏会保持展开。

点底部的 **全屏展示**可以收起全部控件，再按 `T` 开始导览。播放时按空格暂停或继续，拖动画面或滚动滚轮可以接管镜头。按 `Esc` 退出全屏。

背景音乐是 *Lover (Remix)*，由 Taylor Swift 和 Shawn Mendes 演唱。歌曲会循环播放。浏览器拦截自动播放时，点击画面或底部喇叭即可开始。再次点喇叭可暂停音乐。

![雪夜中的水晶球，里面有彩色房间和挂着小灯的松树](previews/globe-night.jpg)

## 自己动手逛

点底部的 **场景设置**图标可以调雪量、切换白天、进入水晶球或选择房间。雪量默认是原版的 120%，可以调到 160%，设为 0% 就会停止落雪。点画面或按 `Esc` 可收起面板。

- **从外面看**时，左键拖动旋转，右键拖动平移，滚轮或双指缩放。点「四视图同屏」可同时看正面、两个斜前方和背面。在设置里选一个房间即可直接看陈设。
- **进入水晶球**时，先点「水晶球」，再把画面持续放大，镜头会沿着当前方向穿过玻璃。缩小可退回球外。
- 想**走进屋里**，到球内后点「步行漫游」或按 `Enter`。用 `W`、`A`、`S`、`D` 或方向键走路，左键拖动环顾，右键拖动可沿地面移动。触屏可以用步行界面上的方向按钮。

可以从红门走进走廊，再通过门洞进房间。走到屋内会看到完整的墙和不同方向的窗外雪景。想看小细节，可以去三楼鱼缸房，那里有游动的小鱼、缓缓上浮的气泡和轻摆的水草。

## 常用快捷键

先点一下画面，再按键。

| 想做什么 | 按什么 |
| --- | --- |
| 开始或退出自动导览 | `T` |
| 暂停或继续导览 | 导览中按空格 |
| 看小屋化成星尘再长出来 | 自由观看时按空格 |
| 直接到一楼、二楼、三楼、阁楼 | 水晶球模式下按 `1`、`2`、`3`、`4`，键盘上排和小键盘都可以 |
| 使用楼梯 | 走到楼梯旁按 `E`，或点出现的上楼或下楼按钮 |
| 原地升高或降低视角 | 按住主键盘的 `=` 或 `-`。也支持小键盘的 `+`、`-` 和 `Page Up`、`Page Down` |
| 全屏时切换白天与夜晚 | `L` |
| 播放或暂停背景音乐 | `M` |
| 退出全屏 | `Esc` |

步行时，升降可以穿过楼板。想回到正常走路的高度，按对应楼层的数字键即可。

## 图片预览

页面打不开或只想看看效果时，可以直接打开图片。

- [四视图合图](previews/four-views.jpg)
- [夜晚水晶球](previews/globe-night.jpg)和[白天水晶球](previews/globe-day.jpg)

<details>
<summary>上传到 GitHub 和分享网页</summary>

上传项目时，让 `index.html`、`README.md`、`audio/` 和 `previews/` 保持原来的位置。`node_modules/` 和 `.audit/` 已在 `.gitignore` 中排除。

想发给别人一个可直接打开的网页链接，可以启用 GitHub Pages。进入仓库的 **Settings → Pages**，选择 **Deploy from a branch**，选中存放项目的分支及 **/(root)**，再保存。网页已经构建好，可以直接发布。 [GitHub Pages 官方步骤](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

</details>

<details>
<summary>修改模型或重新打包</summary>

- `src/layout.mjs` 定义房屋尺寸、四个视角和房间索引。
- `src/architecture.mjs`、`src/rooms.mjs`、`src/props.mjs` 定义房屋、楼梯和陈设。
- `src/winter.mjs` 和 `src/globe.mjs` 定义雪景和水晶球。
- `src/tour.mjs` 定义自动导览路线，`src/main.mjs` 连接页面和交互。
- `src/page.html` 和 `src/style.css` 控制页面布局和样式。

重建项目时使用 Node.js 22 或更高版本。

```shell
npm ci
npm run build
npm test
npm run verify
npm run verify:growth
```

`npm run build` 会生成离线页面 `index.html`。`npm run previews` 会重拍静态预览。浏览器验证使用 Chrome，也可通过 `CHROME_PATH` 指定兼容的 Chromium。

项目使用 Three.js 显示 3D 场景。房屋的形状和表面材质由项目代码生成。 [第三方许可证](THIRD-PARTY-LICENSE.txt)

</details>
