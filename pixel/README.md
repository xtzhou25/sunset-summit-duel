# 决战日不落之巅 · 像素安可

[像素版](https://mirugumi.space/minigame/duel/) · [经典 3D 版](https://mirugumi.space/minigame/duel/?edition=classic)

五位成员在日不落天台、奶油海岸和午夜返场三个舞台对战。支持单人、巡演、本地双人、练习和同一局域网内的双设备对战。两个版本可以在选角页与经典版顶部的工具栏之间切换。

## 快速上手

- 用 A、D 切换角色，Tab 切换选人一侧，W、S 切换模式，Q、E 切换舞台，T 调难度或陪练。回车开赛，H 查看操作，G 打开图鉴，N 进入联机大厅。
- 1P 和联机双方使用 A、D 移动，W 或空格跳跃，S 下蹲，Shift 冲刺。J、K、L、I、O 分别是连拳、飞踢、重拳、回旋踢和专属技。按住后退防御，蹲防挡扫腿。近身可以试试 J、J、L。
- 同机 2P 用方向键与数字 1、2、3、4、5、0，对应以上五种攻击与冲刺。支持数字区及主键盘数字行。触屏推荐横屏，左侧滑动或上推，右侧按键出招。
- Esc 暂停或返回，M 切换音效，F 全屏。练习模式中 B 显示碰撞框，R 重置。
- 七的心动投需要面对地面上的对手。心形闭合后近距离判定，命中后依次魅惑、倒地、扣血和起身。可以在闭合前打断，或起跳、退远躲开。其他角色的专属技依次为世因的喵波、鱼籽的爱心波、小桃的桃子波和小哈的蛋糕召唤。

## 局域网对战

两台设备连同一个可上网且允许设备互访的 Wi-Fi，或一起连第三台设备开的热点。两边打开同一版本，用不同的游戏昵称登录。房主创建房间，另一方从列表加入。双方选定不同角色后自动开赛。两边都同意才会再战。

沿用仓库的 `server/lan_signal_server.js` 与 `wss://mirugumi.space/duel-signal`。两版共用账号和战绩，像素房间使用 `[像素1] ` 前缀，分别显示各自兼容的房间。大厅需要联网，战斗数据经局域网 WebRTC 直连，未配置 STUN 或 TURN。房主按每秒 60 步结算，向客机发送每秒约 30 次快照及关键事件。信令短断最多自动重连三次。直连仍在、信令彻底断开时可继续本局，离线对局不保证计分。

## 构建与测试

下列命令在本目录运行。静态游戏和素材生成器只需 Node.js 22 或更新版本。浏览器访问本机端口 8784，动作查看器位于 `/gallery.html`。

```sh
node tools/serve.mjs 8784
node tools/build.mjs dist
node tests/combat.cjs
node tests/modes.cjs dist/SunsetSummitPixel.html
node tests/sim.cjs 60
```

测试联机需先安装开发依赖。以下命令适用于仓库内的 pixel 目录，使用单独的临时账号库和回环地址。只运行一个测试进程占用 18891 端口，或设置 TEST_SIGNAL_PORT。手工测试时，仅在 localhost 与 127.0.0.1 下可通过 `?signal=ws://127.0.0.1:8899` 指向本机原版大厅。

```sh
npm install --no-save --no-package-lock ws@8.23.4 @roamhq/wrtc@0.10.0
node tests/lan.cjs ../server/lan_signal_server.js
node tests/duo.cjs ../server/lan_signal_server.js dist/SunsetSummitPixel.html
```

如需重绘像素角色，在本目录运行 `node tools/sprites.mjs`。单帧 160 × 136，脚底锚点 (72, 122)。动作索引在 `src/atlas.js`。全套字体许可位于 `licenses/`，发布后也嵌入离线 HTML 和站点 CREDITS.txt。

## 网站发布

原项目的 `scripts/pack_web.py` 完成 Godot 打包后调用 `scripts/pack_pixel.py`。新的入口按选择加载一个版本，资源继续复用原有的带版本号目录，入口页最后上传。目录中的 `.gdignore` 避免经典版重复打包像素资源。像素客户端无需更改信令服务，也不需要在发布机额外安装 Node.js。
