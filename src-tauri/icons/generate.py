"""Generate the launcher icon with Pillow.

One mark carries the product idea: three stacked windows, the front one active.
That is what the launcher offers -- several SAS sessions on one machine, each in
its own window -- and it is a fact about the product, not a decoration.

No plate. The mark is drawn on transparency, so Windows paints it on whatever
taskbar the user runs. That is why the two rear windows are a mid grey
``#8B949E`` instead of a dark one: dark rear windows vanish on a dark taskbar
(1.3:1), pale rear windows vanish on a light one, and a single .ico cannot know
which it is on. Mid grey clears 3:1 both ways. The front window keeps SAS blue
``#006DCF``, which is 5.1:1 on white and 3.2:1 on a dark taskbar.

The front window sits bottom-left and is drawn last, so it covers the other two
-- the same stacking as ``docs/design/logo/svg/sas-launcher-icon.svg`` and the
inline mark the sidebar draws (``src/components/AppMark.tsx``). All three have to
agree, or the start menu and the sidebar show two different logos, one of them
mirrored.

Sizes. The shell reads the icon at 24 DIP times the display scale -- 24 px at
100% up to 72 px at 300% -- and draws the nearest frame in the .ico, stretching
it when that size is absent. Every one of those therefore has to be a real
frame, drawn straight onto the pixel grid instead of resampled from the master:
at 48 px the mark's 3.5-unit gap is 1.68 px, and anti-aliasing turns it into a
grey smear that reads as a single blob in the taskbar. Snapping gives integer
edges, a gap of exactly two pixels, and nothing for the resampler to eat. 64 px
and above stay resampled, where the gap is wide enough to survive.

Run: python src-tauri/icons/generate.py         # writes icon.ico only
     python src-tauri/icons/generate.py --png   # also drops inspection copies
"""

from math import floor
from pathlib import Path

from PIL import Image, ImageDraw

SUPERSAMPLE = 2048

BACK = "#8b949e"
FRONT = "#006dcf"

# Window geometry on a 0..100 grid: three 60x46 windows stepping up and right,
# 3.5 units apart -- the gap docs/design/logo/README.md fixes for the mark.
# Back to front, so the last one covers the others.
WINDOWS = [(36, 20), (21, 35), (6, 50)]
WINDOW_W, WINDOW_H, RADIUS = 60, 46, 8.5
GAP = 3.5

# The mark's ink covers x 6..96 and y 20..96, so its centre is (51, 58). Every
# resampled frame centres that box and scales it to FILL of the canvas -- 90% of
# the side, measured on the longer axis, which is as far as it goes without
# losing the margin Windows keeps around a taskbar icon.
INK_BOX = (6, 20, 96, 96)
FILL = 0.90

SIZES = [16, 20, 24, 30, 32, 36, 40, 42, 48, 60, 64, 72, 96, 128, 256]

# A taskbar is 24 DIP: one frame per display scale Windows can run.
GRID_SIZES = [16, 20, 24, 30, 32, 36, 40, 42, 48, 60, 72]

# The window icon. The shell halves it for a 200% taskbar, so it is the 48 px
# frame doubled rather than a drawing of its own: a 2:1 resample of an identical
# raster is the one scale that changes nothing.
RUNTIME = 96

# Hand-placed frames as (origin, (window width, height, step, radius)). A one
# pixel gap only fits below 30 px, so these windows are whole pixels square on.
HAND_DRAWN = {
    16: ((1, 2), (8, 6, 3, 2)),
    20: ((0, 2), (12, 9, 4, 3)),
    24: ((2, 3), (12, 9, 4, 3)),
}

# Every other grid frame keeps the vector mark's 60x46/15 proportions in whole
# pixels: 0.60 of the frame wide, 0.46 high, 0.15 stepping, 0.085 corner.
GRID_GAP = 2


def rgb(value: str) -> tuple[int, int, int]:
    return tuple(int(value[index:index + 2], 16) for index in (1, 3, 5))


def nearest(value: float) -> int:
    """Round half up, so the proportions land on the same side at every size."""
    return floor(value + 0.5)


def scale(size: int) -> float:
    """Units of the 0..100 grid to pixels, for a canvas of ``size``."""
    x1, y1, x2, y2 = INK_BOX
    return FILL * size / max(x2 - x1, y2 - y1)


def place(value: float, size: int, axis: str) -> float:
    """Map one grid coordinate onto the centred canvas."""
    x1, y1, x2, y2 = INK_BOX
    centre = (x1 + x2) / 2 if axis == "x" else (y1 + y2) / 2
    return size / 2 + (value - centre) * scale(size)


def draw_mark(size: int) -> Image.Image:
    """The three windows on transparency, centred and fitted to ``FILL``."""
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    u = scale(size)

    def px(value: float, axis: str) -> float:
        return place(value, size, axis)

    for index, (x, y) in enumerate(WINDOWS):
        front = index == len(WINDOWS) - 1
        colour = FRONT if front else BACK

        # The gap is punched out, not painted: the window underneath has to
        # lose the pixels this one needs, or the two fuse into one shape.
        draw.rounded_rectangle(
            (px(x - GAP, "x"), px(y - GAP, "y"),
             px(x + WINDOW_W + GAP, "x"), px(y + WINDOW_H + GAP, "y")),
            radius=(RADIUS + GAP) * u,
            fill=(0, 0, 0, 0),
        )
        draw.rounded_rectangle(
            (px(x, "x"), px(y, "y"),
             px(x + WINDOW_W, "x"), px(y + WINDOW_H, "y")),
            radius=RADIUS * u,
            fill=rgb(colour) + (255,),
        )

    return image


def pixel_icon(size: int, origin: tuple[int, int],
               layout: tuple[int, int, int, int], gap: int) -> Image.Image:
    """Three windows drawn on the pixel grid, ``gap`` pixels apart."""
    left, top = origin
    width, height, step, radius = layout
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)

    windows = [(left + 2 * step, top, BACK),
               (left + step, top + step, BACK),
               (left, top + 2 * step, FRONT)]

    for x, y, colour in windows:
        # Each window clears its own halo and then lands on top. Erasing all
        # three first would let the panes touch wherever a later window is
        # painted over the gap of an earlier one.
        draw.rounded_rectangle(
            (x - gap, y - gap, x + width + gap - 1, y + height + gap - 1),
            radius=radius + gap,
            fill=(0, 0, 0, 0),
        )
        draw.rounded_rectangle(
            (x, y, x + width - 1, y + height - 1),
            radius=radius,
            fill=rgb(colour) + (255,),
        )
    return image


def grid_icon(size: int) -> Image.Image:
    """The mark at ``size`` with every edge on a pixel, centred."""
    width = nearest(0.60 * size)
    height = nearest(0.46 * size)
    step = nearest(0.15 * size)
    radius = nearest(0.085 * size)
    left = (size - (width + 2 * step)) // 2
    top = (size - (height + 2 * step)) // 2
    return pixel_icon(size, (left, top), (width, height, step, radius), GRID_GAP)


_master: list[Image.Image] = []


def icon(size: int) -> Image.Image:
    if size in HAND_DRAWN:
        origin, layout = HAND_DRAWN[size]
        return pixel_icon(size, origin, layout, 1)
    if size in GRID_SIZES:
        return grid_icon(size)
    if size == RUNTIME:
        return icon(48).resize((RUNTIME, RUNTIME), Image.NEAREST)
    if not _master:
        _master.append(draw_mark(SUPERSAMPLE))
    return _master[0].resize((size, size), Image.LANCZOS)


def write_ico(path: Path, frames: list[tuple[int, Image.Image]]) -> None:
    """Pack the per-size frames as PNG-compressed ICO entries.

    Pillow's ICO writer resamples one image into every size, which would throw
    away the pixel-grid frames; writing the container by hand keeps each frame
    exactly as rendered.
    """
    import io
    import struct

    payloads = []
    for size, frame in frames:
        buffer = io.BytesIO()
        frame.save(buffer, format="PNG")
        payloads.append((size, buffer.getvalue()))

    header = struct.pack("<HHH", 0, 1, len(payloads))
    offset = len(header) + 16 * len(payloads)
    entries = b""
    for size, payload in payloads:
        side = 0 if size >= 256 else size
        entries += struct.pack("<BBBBHHII", side, side, 0, 0, 1, 32, len(payload), offset)
        offset += len(payload)
    path.write_bytes(header + entries + b"".join(payload for _, payload in payloads))


def main() -> None:
    import sys

    folder = Path(__file__).parent
    frames = [(size, icon(size)) for size in SIZES]
    if "--png" in sys.argv[1:]:
        # Inspection copies only; the bundle references icon.ico alone, and the
        # .ico frames are already the exact per-size rasters.
        for size, frame in frames:
            frame.save(folder / f"icon-{size}.png")
    write_ico(folder / "icon.ico", frames)
    print("wrote", sorted(path.name for path in folder.glob("icon*")))


if __name__ == "__main__":
    main()
