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
inline mark in ``src/App.tsx``. All three have to agree, or the start menu and
the sidebar show two different logos, one of them mirrored.

Windows taskbar and Explorer draw 16, 24, 32, 48 and 256 px from the same .ico,
and a 125% or 150% display asks for 20, 40 or 60 as well. Frames at 24 px and
below get a gap thinner than one pixel (0.56 px at 16), so the three windows
fuse into a blob; those frames are drawn straight onto the pixel grid instead of
resampled from the master: integer edges, a gap of exactly one pixel, and no
anti-aliasing to eat it. 32 px is left to the resampler -- snapping it made the
windows read as one smeared block, which is worse than soft edges. That is the
move Octicons makes by shipping a separate 16 px set rather than shrinking 24.

Run: python src-tauri/icons/generate.py         # writes icon.ico only
     python src-tauri/icons/generate.py --png   # also drops inspection copies
"""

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
# frame centres that box and scales it to FILL of the canvas -- 90% of the side,
# measured on the longer axis, which is as far as it goes without losing the
# margin Windows keeps around a taskbar icon.
INK_BOX = (6, 20, 96, 96)
FILL = 0.90

SIZES = [16, 20, 24, 32, 40, 48, 64, 96, 128, 256]

# Native-pixel frames: (origin, (window width, height, step, radius)). Windows
# are whole pixels wide, sit one pixel apart, and the whole mark stays on the
# grid, so nothing is left for the resampler to blur away.
PIXEL_LAYOUTS = {
    16: ((1, 2), (8, 6, 3, 2)),
    20: ((0, 2), (12, 9, 4, 3)),
    24: ((2, 3), (12, 9, 4, 3)),
}
PIXEL_GAP = 1


def rgb(value: str) -> tuple[int, int, int]:
    return tuple(int(value[index:index + 2], 16) for index in (1, 3, 5))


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


def pixel_icon(size: int) -> Image.Image:
    """One frame drawn on the pixel grid, for the sizes below 40 px."""
    (left, top), (width, height, step, radius) = PIXEL_LAYOUTS[size]
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)

    windows = [(left + 2 * step, top, BACK),
               (left + step, top + step, BACK),
               (left, top + 2 * step, FRONT)]

    for x, y, _ in windows:
        draw.rounded_rectangle(
            (x - PIXEL_GAP, y - PIXEL_GAP,
             x + width + PIXEL_GAP - 1, y + height + PIXEL_GAP - 1),
            radius=radius + PIXEL_GAP,
            fill=(0, 0, 0, 0),
        )
    for x, y, colour in windows:
        draw.rounded_rectangle(
            (x, y, x + width - 1, y + height - 1),
            radius=radius,
            fill=rgb(colour) + (255,),
        )
    return image


_master: list[Image.Image] = []


def icon(size: int) -> Image.Image:
    if size in PIXEL_LAYOUTS:
        return pixel_icon(size)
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
