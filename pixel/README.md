# 决战日不落之巅 2.0 · 像素安可

[像素版](https://mirugumi.space/minigame/duel/) · [经典 3D 版](https://mirugumi.space/minigame/duel/?edition=classic)

五位成员在日不落天台、奶油海岸和午夜返场三个舞台对战。支持单人、巡演、本地双人、练习和同一局域网内的双设备对战。两个版本可以在选角页与经典版顶部的工具栏之间切换。

单人对战每局开始时，从三个舞台中等概率抽取一个。平局加赛、决胜局和再战都会重新抽取，允许连续抽中同一舞台。默认配乐跟随本局舞台，固定曲目后不会随舞台改变。巡演按站次换舞台，本地双人和练习可手选，联机沿用房主选择。

## 快速上手

- 用 A、D 切换角色，Tab 切换选人一侧，W、S 切换模式，Q、E 切换可选舞台，T 调难度或陪练。回车开赛，H 查看操作，G 打开图鉴，N 进入联机大厅。
- 点选自己或对手的「皮肤」，也可以按 C 打开。左右切换默认和 01、02、03，上下预览动作，回车确定，Esc 取消。每人单独保存。参见[皮肤操作和微博造型参考](SKINS.md)。
- 1P 和联机双方使用 A、D 移动，U、W 或空格跳跃，S 下蹲，Shift 冲刺。J、K、L、I、O 分别是连拳、飞踢、重拳、回旋踢和专属技。按住后退防御，蹲防挡扫腿。近身可以试试 J、J、L。
- 同机 2P 用方向键与数字 1、2、3、4、5、0，对应以上五种攻击与冲刺。支持数字区及主键盘数字行。↑ 可连按两次起跳。
- 触屏左侧控制左右、蹲下、上推起跳和冲刺。右侧上排从左到右为拳、重拳、跳，下排为踢、回旋、专属。两边的跳可以交替使用。横屏右侧的跳键在空中变成金色的「二段跳」，用完变暗，落地恢复。
- Esc 暂停或返回，M 切换全部声音，V 打开对战唱片，F 全屏。练习模式中 B 显示碰撞框，R 重置。
- 小七的心动投需要面对地面上的对手。心形闭合后近距离判定，命中后依次魅惑、倒地、扣血和起身。可以在闭合前打断，或起跳、退远躲开。其他角色的专属技依次为小因的喵波、小鱼的爱心波、小桃的桃子波和小哈的蛋糕召唤。

## 换边与战斗提示

- 贴墙时向对手的方向斜上推，或按住前进同时点右手的「跳」。继续往前就能越过站立对手。空中松方向会减速，反推能折返。第一次跳起后还可以在空中另跳一次。摇杆需要回落再上推，按键要松开再按。受击和出招时仍有硬直。
- 每局开始，小狐狸在第 55 帧敲锣，原来的第 85 帧开始战斗。联机按照房主的回合时钟播放。锣声由 Sound 生成并调音，和喵声一同打包，跟随游戏的静音设置。
- 蓝色盾面代表成功防御。精准防御额外显示反弹环，碎片代表破防。二段跳脚下出现羽翼，落地有烟尘。开启减少动态效果后保留主要提示，镜头固定，关闭震动和命中闪光。

操作设计参考[空中跳跃与回场](https://www.smashbros.com/wii/en_us/howto/basic/basic03.html)、[空中加速和制动](https://www.ssbwiki.com/Air_acceleration)和[格斗摇杆的拳脚布局讨论](https://www.reddit.com/r/StreetFighter/comments/1b55amx/)。特效节奏参考[樱井政博的动作停顿讲解](https://www.youtube.com/watch?v=OdVkEOzdCPw)和 [Riot 的特效课程](https://www.riotgames.com/en/artedu/visual-effects)。角色、锣、投射物和特效使用本项目的像素风格绘制。

## 舞台景深与双人镜头

贴身时镜头推近，拉开距离时镜头后退。单人高跳时，地面上的对手仍在画面内。两人一起跳，镜头会跟着较低的一位向上移动。血条、计时器和按键位置保持固定。想固定全景，可以在暂停菜单开启「减少动态效果」。

一段跳的速度和重力保持原值。快速连按可以提早在空中转向，等到第一次跳跃接近最高点再按一次能跳得更高。以脚底离地高度计算，五人在起跳约 0.38 秒后接二段跳可到约 456～517 个单位。小哈的蛋糕从最高点上方落下，击中地面站立对手的时机保持不变。

- 日不落天台的夕阳、云、城市、江面、游船和栏杆依次向前铺开。
- 奶油海岸的帆船经过灯塔，窗框、棕榈树和甜品柜各有遮挡关系。
- 午夜返场的灯墙、翼心灯牌、灯球、追光和音箱分层移动。

`src/camera.js` 在固定的 60 Hz 模拟步或房主快照上推进镜头。联机仍传原有位置与速度，镜头不会改动碰撞坐标。`src/stages.js` 在进入舞台时缓存景层，更换舞台或回到选角时释放。舞台地板、角色、判定框和技能共用一个变换。如果连续掉帧，背景会以两格为一个像素合成。角色、特效、文字与触控仍按原精度绘制。

镜头设计参考 [Unity 的多目标取景](https://docs.unity3d.com/Packages/com.unity.cinemachine@3.1/manual/CinemachineGroupFraming.html)与 [Godot 的 2D 视差说明](https://docs.godotengine.org/en/stable/tutorials/2d/2d_parallax.html)，在现有 Canvas 2D 渲染器中实现。

## 对战唱片

[直接试听](https://mirugumi.space/minigame/duel/?music=1) · [曲目表、混音与循环说明](MUSIC.md)

日不落天台播放《落日跳跳糖》，奶油海岸播放《蓝莓汽水拳》，午夜返场播放《午夜星糖雨》。选角时点击右上角音符或在暂停菜单打开「对战唱片」。选择曲目试听，点进度条可跳转。上下键换曲，回车暂停或继续，左右键调音乐音量，T 固定或取消固定，Esc 返回。将音乐调至 0 仍保留音效。联机时每台设备独立设置。

### iPhone 与招式音效

第一次点选游戏后，支持 Audio Session API 的 iPhone、iPad 会申请媒体播放模式。铃声静音时，对战音乐和音效使用手机当前的媒体音量。设备媒体音量为零、游戏「全部静音」时仍然安静。媒体播放可能暂停其他 App 的音乐。离开页面或关掉游戏声音会释放播放模式。返回游戏后若系统仍中断声音，点选一次游戏控件或切换一次游戏静音键。老版本 iOS 使用本地的无声 WAV 协助切换媒体模式，实际效果受浏览器限制。

小因的喵波在猫爪飞出时播放一次经典版的猫叫，音乐会短暂降低。浏览器打包时将约 46 KB 的原音嵌进脚本，首次操作时解码。静音、起手被打断、冷却和联机重复帧不会触发额外的叫声。

技术依据见 [WebKit 对静音开关的说明](https://bugs.webkit.org/show_bug.cgi?id=251532) 和 [MDN 的 AudioSession.type 文档](https://developer.mozilla.org/en-US/docs/Web/API/AudioSession/type)。

## 手机全屏

- 手机默认横向显示游戏。系统锁竖屏时，游戏在页面内旋转一次。横持设备后会自动恢复到正常方向。画面适应长屏，触控位置与舞台一起调整。大厅表单跟随设备实际方向，方便打字。
- 第一次点模式、选角色、打开皮肤或唱片、开始游戏时，支持的触屏浏览器会尝试进入系统全屏并锁定横向。手动退出后不会反复请求，可以点右上角全屏键再次进入。浏览器限制系统全屏时，页面仍可横屏游玩。
- 在选角或暂停界面点「切换竖屏」即可恢复竖屏按键，也可直接打开[跟随设备方向的页面](https://mirugumi.space/minigame/duel/?layout=portrait)。再次选择「切换横屏」恢复横屏。
- 手机浏览器支持时，可以把游戏添加到主屏幕。iPhone 用 Safari 的「共享 → 添加到主屏幕」，并启用「作为网页 App 打开」。实际系统全屏和方向锁定取决于浏览器。桌面图标仍需联网加载游戏。

## 局域网对战

两台设备连同一个可上网且允许设备互访的 Wi-Fi，或一起连第三台设备开的热点。两边打开同一版本，用不同的游戏昵称登录。房主创建房间，另一方从列表加入。先点下排切换皮肤，再点上排选择角色。双方选定不同角色后自动开赛。两边都同意才会再战。

沿用仓库的 `server/lan_signal_server.js` 与 `wss://mirugumi.space/duel-signal`。两版共用账号和战绩，像素房间使用 `[像素1] ` 前缀，分别显示各自兼容的房间。大厅需要联网，战斗数据经局域网 WebRTC 直连，未配置 STUN 或 TURN。房主按每秒 60 步结算，向客机发送每秒约 30 次快照及关键事件。信令短断最多自动重连三次。直连仍在、信令彻底断开时可继续本局，离线对局不保证计分。

## 构建与测试

下列命令在本目录运行。静态游戏和素材生成器只需 Node.js 22 或更新版本。浏览器访问本机端口 8784，动作查看器位于 `/gallery.html`。

```sh
node tools/serve.mjs 8784
node tools/build.mjs dist
node tests/combat.cjs
node tests/air.cjs dist/SunsetSummitPixel.html
node tests/camera.cjs
node tests/modes.cjs dist/SunsetSummitPixel.html
node tests/display.cjs dist/SunsetSummitPixel.html
node tests/skins.cjs dist/SunsetSummitPixel.html
node tests/music.cjs
node tests/sim.cjs 60
```

测试联机或渲染离线唱片页需先安装开发依赖。从 pixel 目录运行以下命令，在 pixel 与 server 的共同上级安装依赖。测试只使用临时账号库和回环地址。只运行一个测试进程占用 18891 端口，或设置 TEST_SIGNAL_PORT。手工测试时，仅在 localhost 与 127.0.0.1 下可通过 `?signal=ws://127.0.0.1:8899` 指向本机原版大厅。

```sh
npm install --prefix .. --no-save --no-package-lock ws@8.23.4 @roamhq/wrtc@0.10.0 @napi-rs/canvas@0.1.100
node tests/music.cjs dist/SunsetSummitPixel.html
node tests/effects.cjs dist/SunsetSummitPixel.html
node tests/camera.cjs dist/SunsetSummitPixel.html --paint
node tests/skins.cjs dist/SunsetSummitPixel.html --paint
node tests/lan.cjs ../server/lan_signal_server.js
node tests/duo.cjs ../server/lan_signal_server.js dist/SunsetSummitPixel.html
```

如需重绘像素角色，在本目录运行 `node tools/sprites.mjs`。单帧 160 × 136，脚底锚点 (72, 122)。动作索引在 `src/atlas.js`。全套字体许可位于 `licenses/`，发布后也嵌入离线 HTML 和站点 CREDITS.txt。

## 网站发布

原项目的 `scripts/pack_web.py` 完成 Godot 打包后调用 `scripts/pack_pixel.py`。新的入口按选择加载一个版本，资源继续复用原有的带版本号目录，入口页最后上传。目录中的 `.gdignore` 避免经典版重复打包像素资源。像素客户端无需更改信令服务，也不需要在发布机额外安装 Node.js。
