"""Usage sheet for the logo package: layouts, clear space, minimum sizes, misuse.

Reads what build_logo.py defines; run build_logo.py first (it writes the assets).
Board coordinate system is 1600x1200 "points"; everything is drawn at S=2.
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

import build_logo as B

HERE = Path(__file__).resolve().parent
S = 2
W, H = 1600, 1200

PAPER = "#ffffff"
HAIR = "#e6e6e2"
INK = "#14181c"
MUTED = "#71777d"
FAINT = "#b4b8bc"
BAD = "#b4483c"
CHAR = "#12161a"

F = Path("C:/Windows/Fonts")
CN, CN_B = str(F / "msyh.ttc"), str(F / "msyhbd.ttc")
EN_R = str(F / "segoeui.ttf")


def L(v):
    return v * S


def fnt(path, size):
    return ImageFont.truetype(path, max(1, round(size * S)))


def text(d, x, y, s, f, fill, track=0.0, anchor="ls"):
    wd = sum(d.textlength(c, font=f) for c in s) + track * S * (len(s) - 1)
    x = L(x) - (wd / 2 if anchor == "ms" else wd if anchor == "rs" else 0)
    y = L(y)
    for ch in s:
        d.text((x, y), ch, font=f, fill=fill, anchor="ls")
        x += d.textlength(ch, font=f) + track * S


def dashed(d, box, color, width=1, dash=6, gap=5):
    x0, y0, x1, y1 = [int(L(v)) for v in box]
    for x in range(x0, x1, dash + gap):
        d.line([(x, y0), (min(x + dash, x1), y0)], fill=color, width=width * S)
        d.line([(x, y1), (min(x + dash, x1), y1)], fill=color, width=width * S)
    for y in range(y0, y1, dash + gap):
        d.line([(x0, y), (x0, min(y + dash, y1))], fill=color, width=width * S)
        d.line([(x1, y), (x1, min(y + dash, y1))], fill=color, width=width * S)


# ---------------------------------------------------------------- assets
SPECS = {
    "horizontal": B.layout_horizontal(64.0),
    "vertical": B.layout_vertical(64.0),
    "square": B.layout_square(512.0),
    "icon": B.layout_icon(100.0),
}


def art(name, w_pt, variant="standard", floor=None):
    """Raster of a layout that occupies w_pt board points, tight-cropped."""
    spec = SPECS[name]
    img = B.png(spec, variant, w_pt * S / spec["W"], floor)
    box = img.getbbox()
    return img.crop(box) if box else img


def fit(a, max_w, max_h):
    if max_w and a.width / S > max_w:
        k = max_w / (a.width / S)
        a = a.resize((round(a.width * k), round(a.height * k)), Image.LANCZOS)
    if max_h and a.height / S > max_h:
        k = max_h / (a.height / S)
        a = a.resize((round(a.width * k), round(a.height * k)), Image.LANCZOS)
    return a


def stamp(imgobj, cx, cy, max_w=None, max_h=None):
    a = fit(imgobj, max_w, max_h)
    img.paste(a, (round(L(cx) - a.width / 2), round(L(cy) - a.height / 2)), a)
    return a


def stamp_left(imgobj, x, cy, max_w=None, max_h=None):
    a = fit(imgobj, max_w, max_h)
    img.paste(a, (round(L(x)), round(L(cy) - a.height / 2)), a)
    return a


img = Image.new("RGB", (W * S, H * S), PAPER)
d = ImageDraw.Draw(img)

# --------------------------------------------------------------- header
text(d, 96, 54, "SAS LAUNCHER", fnt(EN_R, 13), FAINT, 2.4)
text(d, 238, 54, "LOGO SYSTEM", fnt(EN_R, 13), FAINT, 2.4)
text(d, W - 96, 54, "三个窗口，一台机器；最前面那个是你在操作的会话",
     fnt(CN, 12), FAINT, 0, "rs")
d.line([L(96), L(74), L(W - 96), L(74)], fill=HAIR, width=S)

# ------------------------------------------------------------- 1 layouts
text(d, 96, 112, "四套版式", fnt(CN_B, 12), INK)
tiles = [("horizontal", "横版 · 主标识", 96, 254),
         ("vertical", "竖版 · 上下关系", 150, 250),
         ("square", "方形 · 应用内 / 社交", 168, 250),
         ("icon", "纯图标 · 图标位", 150, 250)]
x = 96.0
for name, cap, mh, cy in tiles:
    bw = 330.0
    d.rounded_rectangle([L(x), L(136), L(x + bw), L(384)], radius=L(4),
                        outline=HAIR, width=S)
    stamp(art(name, 300), x + bw / 2, cy, max_w=bw - 60, max_h=mh)
    text(d, x + bw / 2, 366, cap, fnt(CN, 11.5), MUTED, 0, "ms")
    x += bw + 20

# ---------------------------------------------------------- 2 clear space
text(d, 96, 428, "留白", fnt(CN_B, 12), INK)
lock = art("horizontal", 290)
lw, lh = lock.width / S, lock.height / S
ox, oy = 140.0, 486.0
x_gap = lh * 0.30
stamp(lock, ox + lw / 2, oy + lh / 2)
dashed(d, (ox - x_gap, oy - x_gap, ox + lw + x_gap, oy + lh + x_gap), FAINT)
dashed(d, (ox, oy, ox + lw, oy + lh), "#cbcfd2")
d.line([L(ox - x_gap), L(oy - x_gap - 9), L(ox), L(oy - x_gap - 9)], fill=BAD, width=S)
for xx in (ox - x_gap, ox):
    d.line([L(xx), L(oy - x_gap - 13), L(xx), L(oy - x_gap - 5)], fill=BAD, width=S)
text(d, ox - x_gap / 2, oy - x_gap - 16, "x", fnt(CN, 10.5), BAD, 0, "ms")
text(d, 96, 664, "四周留白不少于 x ＝ 标志高度的 0.3 倍。", fnt(CN, 11), MUTED)
text(d, 96, 686, "标志外侧不放文字、边框、其他图形。", fnt(CN, 11), MUTED)

# ------------------------------------------------------- 3 minimum sizes
text(d, 520, 428, "最小尺寸", fnt(CN_B, 12), INK)
row = [("horizontal", 170, 84, "横版 ≥ 180pt"), ("vertical", 90, 62, "竖版 ≥ 90pt"),
       ("icon", 40, 40, "图标 ≥ 16pt")]
yy = 500.0
for name, wpt, mh, cap in row:
    stamp_left(art(name, wpt), 520, yy, max_w=170, max_h=mh)
    text(d, 760, yy + 4, cap, fnt(CN, 10.5), MUTED)
    yy += 66
text(d, 520, 664, "再小就换成纯图标，", fnt(CN, 11), MUTED)
text(d, 520, 686, "不要继续缩横版。", fnt(CN, 11), MUTED)

# -------------------------------------------------------- 4 colourways
text(d, 1000, 428, "配色", fnt(CN_B, 12), INK)
cw = [("standard", "标准 · 白底", None), ("mono", "单色 · 单色印刷", None),
      ("reverse", "反白 · 深底", CHAR)]
cx = 1040.0
for var, cap, bg in cw:
    if bg:
        d.rounded_rectangle([L(cx - 44), L(462), L(cx + 44), L(542)], radius=L(6), fill=bg)
    sw = art("icon", 44, var)
    stamp(sw, cx, 502)
    text(d, cx, 574, cap, fnt(CN, 10.5), MUTED, 0, "ms")
    cx += 180
text(d, 1000, 664, "深底一律用反白版；", fnt(CN, 11), MUTED)
text(d, 1000, 686, "只有一个蓝，不另配颜色。", fnt(CN, 11), MUTED)

# ------------------------------------------------------------- 5 misuse
d.line([L(96), L(720), L(W - 96), L(720)], fill=HAIR, width=S)
text(d, 96, 760, "错误用法", fnt(CN_B, 12), INK)

icon = B.png(SPECS["icon"], "standard", 4.0)
V = dict(B.VARIANTS)
V["bad_green"] = dict(back="#2f4a2c", front="#79b96a", sas="#2f4a2c", lau="#2f4a2c")
V["swap"] = dict(back="#006dcf", front="#14181c", sas="#14181c", lau="#2a3036")
B.VARIANTS.update(V)

sh = Image.new("RGBA", icon.size, (0, 0, 0, 0))
sh.paste((0, 0, 0, 105), (0, 0), icon.split()[-1].filter(ImageFilter.GaussianBlur(36)))
comp = Image.new("RGBA", (icon.width + 110, icon.height + 110), (0, 0, 0, 0))
comp.alpha_composite(sh, (60, 66))
comp.alpha_composite(icon, (0, 0))

bad = [
    ("拉伸变形", icon.resize((icon.width, round(icon.height * 0.60)), Image.LANCZOS)),
    ("换色", B.png(SPECS["icon"], "bad_green", 4.0)),
    ("旋转", icon.rotate(-14, expand=True, resample=Image.BICUBIC)),
    ("加投影", comp),
    ("蓝窗换了位置", B.png(SPECS["icon"], "swap", 4.0)),
]
bx = 96.0
for cap, a in bad:
    box = 200.0
    d.rounded_rectangle([L(bx), L(780), L(bx + box), L(940)], radius=L(4),
                        outline=HAIR, width=S)
    a = a.crop(a.getbbox()) if a.getbbox() else a
    k = min((box - 70) / a.width, 120 / a.height, 0.55)
    a2 = a.resize((max(1, round(a.width * k)), max(1, round(a.height * k))), Image.LANCZOS)
    img.paste(a2, (round(L(bx + box / 2) - a2.width / 2),
                   round(L(860) - a2.height / 2)), a2)
    d.line([L(bx + box - 38), L(780 + 38), L(bx + box - 18), L(780 + 18)], fill=BAD, width=3 * S)
    text(d, bx + box / 2, 968, cap, fnt(CN, 11), MUTED, 0, "ms")
    bx += box + 24

text(d, 96, 1016, "标志的形状、角度、间距、配色都不改；", fnt(CN, 11.5), MUTED)
text(d, 96, 1038, "要强调就换版面、换尺寸，不动图形本身。", fnt(CN, 11.5), MUTED)

# --------------------------------------------------------------- footer
d.line([L(96), L(1072), L(W - 96), L(1072)], fill=HAIR, width=S)
text(d, 96, 1112, "svg/", fnt(EN_R, 12), INK)
text(d, 96, 1134, "四套版式 × 标准 / 反白，横版与图标另有单色；字形已转路径，不依赖本机字体。",
     fnt(CN, 11), MUTED)
text(d, 900, 1112, "png/", fnt(EN_R, 12), INK)
text(d, 900, 1134, "图标 16–512、横竖版与方形 @1x/2x/3x、反白版，另附 favicon。",
     fnt(CN, 11), MUTED)
text(d, W - 96, 1134, "svg-logo-designer · system sheet", fnt(EN_R, 10), "#cdd0d3", 0.6, "rs")

img.resize((W, H), Image.LANCZOS).save(HERE / "preview.png")
print("wrote", HERE / "preview.png")
