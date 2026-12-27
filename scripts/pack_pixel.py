"""Combine the classic export and the pixel game for the flat, versioned COS release."""
import base64
import json
import re
import shutil

ASSETS = ["fusion.woff2", "menu.mp3"] + ["fighter%d.png" % i for i in range(5)] + [
    name + ".webp" for name in ("stagecast", "portraits", "roof", "club", "cafe")
] + ["track%d.mp3" % i for i in range(3)]
SCRIPT = re.compile(r'<script src="(src/[a-z-]+\.js)"></script>')
SWITCH_STYLE = """
<style>
#edition-pixel {
  flex:0 0 auto; box-sizing:border-box; min-height:44px; border-radius:8px;
  border:1px solid #ffacda; background:#462244; color:#fff1c9; cursor:pointer;
  font:600 14px/1.3 system-ui,sans-serif; padding:6px 11px; touch-action:manipulation;
}
#edition-pixel:focus-visible {outline:2px solid #ffe273;outline-offset:2px}
#game-shell[data-page-rotated="true"] #edition-pixel,
#game-shell:fullscreen #edition-pixel,
#game-shell:-webkit-full-screen #edition-pixel {display:none}
@media(max-width:410px) {
  #display-toolbar {gap:4px}
  #display-toolbar button {min-width:0; padding:6px; font-size:13px}
}
</style>
"""
# Only the selected template becomes active. Don't fetch the other game's engine or textures.
LOADER = r"""
<script>
// Resolve against the page, never the separate asset origin supplied by the release script.
window.EDITION_PICKER = edition => {
  const url = new URL(location.href);
  url.searchParams.set('edition', edition);
  return url.href;
};
(async () => {
  const classic = new URLSearchParams(location.search).get('edition') === 'classic';
  const fragment = document.getElementById(classic ? 'classic' : 'pixel').content;
  const scripts = Array.from(fragment.querySelectorAll('script'));
  scripts.forEach(s => s.remove());
  document.body.replaceChildren(fragment);
  if (classic) {
    document.title = '决战日不落之巅 2.0 · 经典 3D 版';
    document.getElementById('edition-pixel').onclick = () => location.assign(window.EDITION_PICKER('pixel'));
  }
  for (const item of scripts) {
    const tag = document.createElement('script');
    if (item.id) tag.id = item.id;
    if (item.hasAttribute('src')) {
      await new Promise((resolve, reject) => {
        tag.onload = resolve;
        tag.onerror = reject;
        tag.async = false;
        tag.src = item.getAttribute('src');
        document.body.appendChild(tag);
      });
    } else {
      tag.textContent = item.textContent;
      document.body.appendChild(tag);
    }
  }
})().catch(() => {
  const msg = document.createElement('p');
  msg.style.cssText = 'padding:24px;line-height:2;color:#ffe6f4;font:18px/2 system-ui';
  msg.textContent = '游戏资源加载失败，请检查网络后重试。';
  for (const [title, query] of [['重新加载',location.href],['像素版',window.EDITION_PICKER('pixel')],['经典 3D 版',window.EDITION_PICKER('classic')]]) {
    const link = document.createElement('a');
    link.href = query;
    link.textContent = title;
    link.style.cssText = 'margin:10px;color:#ffda80;display:inline-block';
    msg.appendChild(link);
  }
  document.body.replaceChildren(msg);
});
</script>
"""


def fragment(source):
    head = source.split("</head>", 1)[0]
    styles = "\n".join(re.findall(r"<style\b[^>]*>.*?</style>", head, re.S))
    body = source.split("<body>", 1)[1].rsplit("</body>", 1)[0]
    if not styles or "</template>" in body:
        raise ValueError("Unexpected game HTML structure")
    return styles + "\n" + body.strip()


def mobile_launch(pixel, out):
    """The entry runs on the website. The manifest and its icons live on the versioned CDN."""
    game_url = "https://mirugumi.space/minigame/duel/"
    for size in (180, 192, 512):
        name = "icon%d.png" % size
        shutil.copyfile(pixel / "assets" / name, out / name)
    manifest = {
        "id": game_url, "scope": game_url, "start_url": game_url,
        "name": "决战日不落之巅 2.0 · 像素安可", "short_name": "日不落之巅",
        "display": "fullscreen", "orientation": "landscape", "lang": "zh-Hans",
        "theme_color": "#180f2f", "background_color": "#120c26",
        "icons": [{"src": "icon%d.png" % size, "sizes": "%dx%d" % (size, size),
                   "type": "image/png"} for size in (192, 512)],
    }
    (out / "duel-manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
                                             encoding="utf-8")
    return """<link rel="manifest" href="duel-manifest.json" crossorigin="anonymous">
<link rel="apple-touch-icon" sizes="180x180" href="icon180.png">
<link rel="icon" type="image/png" sizes="192x192" href="icon192.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="日不落之巅">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
"""


def integrate_pixel(pixel, out):
    entry = out / "index.html"
    classic = fragment(entry.read_text(encoding="utf-8"))
    anchor = '<button id="page-landscape-button"'
    if classic.count(anchor) != 1 or '<script src="index.js">' not in classic:
        raise ValueError("Classic web shell has changed")
    # Install the iOS audio handler before Godot starts its web audio driver.
    ios = (pixel / "src/playback.js").read_text(encoding="utf-8")
    if "</script" in ios.lower():
        raise ValueError("Unsafe inline script terminator")
    playback = "<script>\n" + ios + "\nGamePlayback.bindClassic();\n</script>\n"
    classic = SWITCH_STYLE + playback + classic.replace(
        anchor, '<button id="edition-pixel" type="button">像素版</button>\n    ' + anchor, 1
    )
    source = (pixel / "index.html").read_text(encoding="utf-8")
    files = SCRIPT.findall(source)
    if not files or files[-1] != "src/game.js" or len(set(files)) != len(files):
        raise ValueError("Pixel script order is invalid")
    names = {}
    for name in ASSETS:
        target = "px-" + name
        names[name.split(".")[0]] = target
        shutil.copyfile(pixel / "assets" / name, out / target)
    # Bundle short, time-critical cues to avoid a network stall on the first round.
    for key in ("meow", "gong"):
        cue = (pixel / ("assets/" + key + ".wav")).read_bytes()
        names[key] = "data:audio/wav;base64," + base64.b64encode(cue).decode("ascii")
    js = ["'use strict'", "window.BUNDLE=" + json.dumps(names)]
    js.extend((pixel / name).read_text(encoding="utf-8") for name in files)
    (out / "pixel.js").write_text("\n;\n".join(js) + "\n", encoding="utf-8")
    game = fragment(SCRIPT.sub("", source)).replace("<!--PACK-->", '<script src="pixel.js"></script>')
    if game.count('src="pixel.js"') != 1 or '<script src="src/' in game:
        raise ValueError("Unpacked or missing pixel entry")
    credits = out / "CREDITS.txt"
    with credits.open("a", encoding="utf-8") as stream:
        stream.write("\n\n像素安可 · Fusion Pixel Font\n")
        for path in sorted((pixel / "licenses").rglob("*.txt")):
            stream.write("\n" + path.relative_to(pixel).as_posix() + "\n")
            stream.write(path.read_text(encoding="utf-8") + "\n")
    head = source.split("<style>", 1)[0] + mobile_launch(pixel, out)
    result = (head + '<link rel="license" href="CREDITS.txt">\n'
              '<style>html{background:#120c26;color:#fff1df}</style>\n</head>\n<body>\n'
              '<noscript>请开启 JavaScript 后进入游戏。</noscript>\n'
              '<template id="pixel">\n' + game + '\n</template>\n'
              '<template id="classic">\n' + classic + '\n</template>\n'
              + LOADER + '</body>\n</html>\n')
    if "<base " in result or result.count("<head>") != 1:
        raise ValueError("The release script must own the versioned base URL")
    entry.write_text(result, encoding="utf-8")
    print("pixel:", len(files), "scripts,", len(names), "assets, classic available via ?edition=classic")
