"""Draws docs/preview.jpg and docs/icon.png with headless Chrome from the tiles that count.py made."""
import json, math, os, subprocess, sys, tempfile
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "docs")
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
P = {p["key"]: p for p in json.load(open(os.path.join(ROOT, "data.json")))}
SIDE = 560
K = SIDE / math.sqrt(P["linux"]["lines"])


def box(key):
    px = math.sqrt(P[key]["lines"]) * K
    return '<figure><figcaption>%s</figcaption><img src="file://%s/tiles/%s-square.webp" style="width:%.1fpx;height:%.1fpx"></figure>' % (P[key]["name"], ROOT, key, px, px)


html = """<meta charset="utf-8"><style>@font-face{font-family:G;src:url(file://%s/geist.woff2);font-weight:100 900}
*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;background:#0a0a09;color:#ededea;font-family:G;position:relative;overflow:hidden}
h1{position:absolute;left:44px;top:44px;font-size:71px;line-height:.98;letter-spacing:-.05em;font-weight:500}
.s{position:absolute;left:48px;bottom:35px;display:flex;align-items:flex-end;gap:24px}figcaption{font-size:19px;color:#b3b2ad;margin-bottom:8px}img{display:block}
.l{position:absolute;right:35px;top:35px}.l img{width:%dpx;height:%dpx}.l b{position:absolute;left:18px;bottom:18px;background:#0a0a09;font-weight:500;font-size:25px;letter-spacing:-.02em;padding:10px 14px}</style>
<h1>One pixel.<br>One line<br>of code.</h1><div class="s">%s</div><div class="l"><img src="file://%s/tiles/linux-square.webp"><b>Linux, %s lines</b></div>""" % (
    ROOT, SIDE, SIDE, "".join(box(k) for k in ("doom", "apollo", "git", "postgres")), ROOT, format(P["linux"]["lines"], ","))

with tempfile.TemporaryDirectory() as tmp:
    page, png = os.path.join(tmp, "p.html"), os.path.join(tmp, "p.png")
    open(page, "w").write(html)
    try:
        subprocess.run([CHROME, "--headless=new", "--allow-file-access-from-files", "--user-data-dir=" + tmp + "/c", "--hide-scrollbars", "--window-size=1200,630",
                        "--force-device-scale-factor=2", "--screenshot=" + png, "file://" + page], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=15)
    except subprocess.TimeoutExpired:
        pass
    Image.open(png).convert("RGB").resize((1200, 630), Image.LANCZOS).save(os.path.join(ROOT, "preview.jpg"), quality=90)
Image.open(os.path.join(ROOT, "tiles/apollo-square.webp")).resize((64, 64), Image.NEAREST).save(os.path.join(ROOT, "icon.png"), optimize=True)
