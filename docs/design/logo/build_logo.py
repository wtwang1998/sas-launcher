"""SAS Launcher — logo build.

One geometry spec, two renderers:
  * SVG  -- glyphs converted to paths (fonttools), so the files are portable
            and do not depend on the reader having Segoe UI installed.
  * PNG  -- every glyph is placed by hand at the advance width we computed, at
            the same coordinates the SVG uses, so both outputs are the same art.

Writes docs/design/logo/svg/ only; rasters come from src-tauri/icons/generate.py.
"""

from __future__ import annotations

from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[3]      # .../sas-launcher
OUT = ROOT / "docs" / "design" / "logo"

BOLD_PATH = "C:/Windows/Fonts/segoeuib.ttf"
REG_PATH = "C:/Windows/Fonts/segoeui.ttf"

# ---------------------------------------------------------------- palette
INK = "#14181c"
INK_2 = "#2a3036"
BLUE = "#006dcf"
LIFT = "#57a8f2"
DARK_2 = "#d6dbe0"
CHAR = (18, 22, 26, 255)

VARIANTS = {
    "standard": dict(back=INK, front=BLUE, sas=INK, lau=INK_2),
    "reverse": dict(back="#ffffff", front=LIFT, sas="#ffffff", lau=DARK_2),
    "mono": dict(back=INK, front=INK, sas=INK, lau=INK),
}

# ------------------------------------------------------------- the mark
# local units, bbox 90 x 76
M_W, M_H = 90.0, 76.0
WIN_W, WIN_H, WIN_R = 60.0, 46.0, 8.5
STEP, GAP = 15.0, 3.5


def win(i: int):
    """i = 2 back, 1 middle, 0 front."""
    return (i * STEP, (2 - i) * STEP, WIN_W, WIN_H)


class F:
    def __init__(self, path):
        self.path = path
        self.tt = TTFont(path, fontNumber=0)
        self.upm = self.tt["head"].unitsPerEm
        self.cap = self.tt["OS/2"].sCapHeight / self.upm
        self.gs = self.tt.getGlyphSet()
        self.cmap = self.tt.getBestCmap()
        self.hmtx = self.tt["hmtx"]

    def name(self, ch):
        return self.cmap[ord(ch)]

    def adv(self, ch):
        return self.hmtx[self.name(ch)][0] / self.upm

    def bbox(self, ch):
        p = BoundsPen(self.gs)
        self.gs[self.name(ch)].draw(p)
        return p.bounds or (0, 0, 0, 0)

    def d(self, ch):
        pen = SVGPathPen(self.gs, ntos=lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
        self.gs[self.name(ch)].draw(pen)
        return pen.getCommands()


B = F(BOLD_PATH)
R = F(REG_PATH)

TK_SAS = 0.014      # em, between S-A-S: bold caps need a hair of air
TK_LAU = -0.008     # em, Launcher runs wide, close it a touch


def run(s, font, fs, track):
    """-> (width, [(dx, ch)]) ; dx measured from the start of the run"""
    x, out = 0.0, []
    for k, ch in enumerate(s):
        out.append((x, ch))
        x += font.adv(ch) * fs
        if k != len(s) - 1:
            x += track * fs
    return x, out


def wordmark(fs):
    w1, g1 = run("SAS", B, fs, TK_SAS)
    sp = R.adv(" ") * fs
    w2, g2 = run("Launcher", R, fs, TK_LAU)
    pl = [(dx, ch, B, fs, "sas") for dx, ch in g1]
    pl += [(w1 + sp + dx, ch, R, fs, "lau") for dx, ch in g2]
    return w1 + sp + w2, pl


def ink_extent(pl, base):
    top, bot = 1e9, -1e9
    for dx, ch, font, fs, _ in pl:
        x0, y0, x1, y1 = font.bbox(ch)
        s = fs / font.upm
        top = min(top, base - y1 * s)
        bot = max(bot, base - y0 * s)
    return top, bot


def place(pl, x_off, base):
    return [("glyph", ch, font, fs, x_off + dx, base, role) for dx, ch, font, fs, role in pl]


def layout_horizontal(fs, mark_factor=1.12, gap_factor=0.30):
    cap = B.cap * fs
    mh = mark_factor * fs
    mw = mh * M_W / M_H
    tw, pl = wordmark(fs)
    base = mh / 2 + cap / 2
    W = mw + gap_factor * fs + tw
    _, bot = ink_extent(pl, base)
    H = max(mh, bot)
    return dict(W=W, H=H,
                shapes=[("mark", 0.0, 0.0, mh)] + place(pl, mw + gap_factor * fs, base))


def layout_vertical(fs, mark_factor=1.12, gap_factor=0.24):
    cap = B.cap * fs
    mh = mark_factor * fs
    mw = mh * M_W / M_H
    tw, pl = wordmark(fs)
    W = max(mw, tw)
    base = mh + gap_factor * fs + cap
    _, bot = ink_extent(pl, base)
    H = max(base, bot)
    return dict(W=W, H=H,
                shapes=[("mark", (W - mw) / 2, 0.0, mh)] + place(pl, (W - tw) / 2, base))


def layout_square(canvas=512.0, pad=0.135):
    lay = layout_vertical(100.0)
    inner = canvas * (1 - 2 * pad)
    fs = 100.0 * min(inner / lay["W"], inner / lay["H"])
    lay = layout_vertical(fs)
    dx, dy = (canvas - lay["W"]) / 2, (canvas - lay["H"]) / 2
    shapes = []
    for s in lay["shapes"]:
        if s[0] == "mark":
            shapes.append(("mark", s[1] + dx, s[2] + dy, s[3]))
        else:
            shapes.append(("glyph", s[1], s[2], s[3], s[4] + dx, s[5] + dy, s[6]))
    return dict(W=canvas, H=canvas, shapes=shapes)


def layout_icon(canvas=100.0, pad=0.055):
    inner = canvas * (1 - 2 * pad)
    k = min(inner / M_W, inner / M_H)
    mw, mh = M_W * k, M_H * k
    return dict(W=canvas, H=canvas,
                shapes=[("mark", (canvas - mw) / 2, (canvas - mh) / 2, mh)])


# ------------------------------------------------------------------ svg
def svg(spec, variant):
    v = VARIANTS[variant]
    W, H = spec["W"], spec["H"]
    marks = [s for s in spec["shapes"] if s[0] == "mark"]

    defs = []
    for n, (_, x, y, h) in enumerate(marks):
        k = h / M_H
        parts = [f'  <mask id="knock{n}" maskUnits="userSpaceOnUse" x="0" y="0" '
                 f'width="{W:.2f}" height="{H:.2f}">',
                 f'    <rect width="{W:.2f}" height="{H:.2f}" fill="#fff"/>']
        # blacken the seam around a window, then restore the window itself
        for i in (1, 0):
            wx, wy, ww, wh = win(i)
            parts.append(
                f'    <rect x="{x + (wx - GAP) * k:.2f}" y="{y + (wy - GAP) * k:.2f}" '
                f'width="{(ww + 2 * GAP) * k:.2f}" height="{(wh + 2 * GAP) * k:.2f}" '
                f'rx="{(WIN_R + GAP) * k:.2f}" fill="#000"/>')
            parts.append(
                f'    <rect x="{x + wx * k:.2f}" y="{y + wy * k:.2f}" '
                f'width="{ww * k:.2f}" height="{wh * k:.2f}" '
                f'rx="{WIN_R * k:.2f}" fill="#fff"/>')
        parts.append("  </mask>")
        defs.append("\n".join(parts))

    body, mi = [], 0
    for s in spec["shapes"]:
        if s[0] == "mark":
            _, x, y, h = s
            k = h / M_H
            body.append(f'  <g mask="url(#knock{mi})">')
            for i, col in ((2, v["back"]), (1, v["back"]), (0, v["front"])):
                wx, wy, ww, wh = win(i)
                body.append(
                    f'    <rect x="{x + wx * k:.2f}" y="{y + wy * k:.2f}" width="{ww * k:.2f}" '
                    f'height="{wh * k:.2f}" rx="{WIN_R * k:.2f}" fill="{col}"/>')
            body.append("  </g>")
            mi += 1
        else:
            _, ch, font, fs, gx, base, role = s
            tf = (f"translate({gx:.2f} {base:.2f}) "
                  f"scale({fs / font.upm:.5f} {-fs / font.upm:.5f})")
            body.append(f'  <path transform="{tf}" d="{font.d(ch)}" fill="{v[role]}"/>')

    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.2f} {H:.2f}" '
            f'width="{W:.0f}" height="{H:.0f}" role="img">\n'
            f'  <title>SAS Launcher</title>\n'
            f'  <desc>Several SAS sessions on one machine; the front window is active.</desc>\n'
            f'  <defs>\n' + "\n".join(defs) + "\n  </defs>\n" + "\n".join(body) + "\n</svg>\n")


# ------------------------------------------------------------------ run
def main():
    (OUT / "svg").mkdir(parents=True, exist_ok=True)

    fs = 64.0
    L = {
        "horizontal": layout_horizontal(fs),
        "vertical": layout_vertical(fs),
        "square": layout_square(512.0),
        "icon": layout_icon(100.0),
    }

    for name, spec in L.items():
        variants = ["standard", "reverse", "mono"] if name in ("icon", "horizontal") else ["standard", "reverse"]
        for var in variants:
            suffix = "" if var == "standard" else f"-{var}"
            (OUT / "svg" / f"sas-launcher-{name}{suffix}.svg").write_text(svg(spec, var), encoding="utf-8")

    # PNG and .ico are not written here: src-tauri/icons/generate.py owns every
    # raster the app ships, so there is exactly one producer per artifact.
    for p in sorted((OUT / "svg").iterdir()):
        print(f"  {p.relative_to(ROOT)}  {p.stat().st_size / 1024:.1f} KB")


if __name__ == "__main__":
    main()
