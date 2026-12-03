"""Draws Calculator's link-preview image and app icons into the given folder.

Run from the project folder:
    uv run --with pillow python -I tools/make_images.py public
"""
import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

BG = (11, 13, 26)
BG2 = (25, 28, 62)
RING = (150, 160, 255)
EQ = (66, 226, 184)
OP = (124, 108, 255)
CLEAR = (255, 93, 115)
INK = (238, 240, 255)
MUTED = (154, 160, 199)
KEY = (38, 42, 78)

FONT_BOLD = "/usr/share/fonts/truetype/ubuntu/Ubuntu-B.ttf"
FONT_REG = "/usr/share/fonts/truetype/ubuntu/Ubuntu-R.ttf"
FONT_LIGHT = "/usr/share/fonts/truetype/ubuntu/Ubuntu-L.ttf"
FALLBACK = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def font(path, size):
    for p in (path, FALLBACK):
        try:
            return ImageFont.truetype(p, size)
        except OSError:
            continue
    return ImageFont.load_default()


def background(w, h, cx, cy):
    """Dark radial gradient, drawn small and scaled up (smooth and fast)."""
    sw, sh = max(1, w // 8), max(1, h // 8)
    img = Image.new("RGB", (sw, sh), BG)
    px = img.load()
    scx, scy = cx / 8, cy / 8
    maxd = math.hypot(max(scx, sw - scx), max(scy, sh - scy))
    for y in range(sh):
        for x in range(sw):
            t = min(1.0, math.hypot(x - scx, y - scy) / (maxd * 0.75))
            px[x, y] = tuple(int(BG2[i] * (1 - t) + BG[i] * t) for i in range(3))
    return img.resize((w, h), Image.BICUBIC)


def symbol(d, glow, cx, cy, r, scale):
    """Plus over equals inside a ring: the app mark."""
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=OP + (255,), width=max(3, int(10 * scale)))
    glow.ellipse([cx - r, cy - r, cx + r, cy + r], outline=OP + (160,), width=max(6, int(26 * scale)))
    w = max(4, int(14 * scale))
    a = r * 0.42
    py = cy - r * 0.2
    d.line([cx - a, py, cx + a, py], fill=EQ + (255,), width=w)
    d.line([cx, py - a, cx, py + a], fill=EQ + (255,), width=w)
    ey = cy + r * 0.42
    d.line([cx - a * 0.75, ey - r * 0.08, cx + a * 0.75, ey - r * 0.08], fill=INK + (255,), width=max(3, int(9 * scale)))
    d.line([cx - a * 0.75, ey + r * 0.08, cx + a * 0.75, ey + r * 0.08], fill=INK + (255,), width=max(3, int(9 * scale)))


def mark(w, h, cx, cy, r, scale):
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    glow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d, g = ImageDraw.Draw(layer), ImageDraw.Draw(glow)
    for k, rr in enumerate([r * 1.32, r * 1.62]):
        d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=RING + (70 - 25 * k,), width=max(2, int(4 * scale)))
    symbol(d, g, cx, cy, r, scale)
    glow = glow.filter(ImageFilter.GaussianBlur(16 * scale))
    return Image.alpha_composite(glow, layer)


def og_image(out: Path):
    w, h = 1200, 630
    img = background(w, h, 900, 315).convert("RGBA")
    # A small keypad on the right
    d = ImageDraw.Draw(img)
    kx, ky, ks, gap = 700, 150, 92, 14
    labels = ["AC", "±", "%", "÷", "7", "8", "9", "×", "4", "5", "6", "−", "1", "2", "3", "+"]
    kf = font(FONT_REG, 38)
    d.text((kx + 4 * ks + 3 * gap, ky - 30), "12 × 7 = 84", font=font(FONT_LIGHT, 52), fill=INK, anchor="rb")
    for i, lab in enumerate(labels):
        c, r = i % 4, i // 4
        x0, y0 = kx + c * (ks + gap), ky + r * (ks * 0.82 + gap)
        box = [x0, y0, x0 + ks, y0 + ks * 0.82]
        fill = (44, 40, 96) if c == 3 else KEY
        d.rounded_rectangle(box, radius=20, fill=fill)
        col = OP if c == 3 else CLEAR if lab == "AC" else MUTED if r == 0 else INK
        d.text(((box[0] + box[2]) / 2, (box[1] + box[3]) / 2), lab, font=kf, fill=col, anchor="mm")
    x = 70
    title = font(FONT_BOLD, 100)
    d.text((x, 150), "Calc", font=title, fill=INK)
    d.text((x + d.textlength("Calc", font=title), 150), "ulator", font=title, fill=OP)
    d.text((x + 4, 285), "Fast. Simple. Offline.", font=font(FONT_BOLD, 40), fill=INK)
    d.text((x + 4, 345), "History · keyboard · installs to your phone", font=font(FONT_REG, 28), fill=MUTED)
    pf = font(FONT_BOLD, 30)
    label = "Free in your browser"
    tw = d.textlength(label, font=pf)
    d.rounded_rectangle([x, 430, x + tw + 56, 494], radius=32, fill=EQ)
    d.text((x + 28, 446), label, font=pf, fill=BG)
    img.convert("RGB").save(out / "og.png", optimize=True)


def icon(size: int, path: Path, maskable_pad=0.0):
    """Square icon. maskable_pad shrinks the art into the safe zone for adaptive icons."""
    big = size * 4  # draw large, then downscale for smooth edges
    c = big / 2
    inner = big * (1 - maskable_pad * 2)
    img = background(big, big, c, c).convert("RGBA")
    img = Image.alpha_composite(img, mark(big, big, c, c, inner * 0.27, big / 512 * 1.6))
    img.resize((size, size), Image.LANCZOS).convert("RGB").save(path, optimize=True)


def main():
    out = Path(sys.argv[1] if len(sys.argv) > 1 else "public")
    out.mkdir(parents=True, exist_ok=True)
    og_image(out)
    icon(512, out / "icon-512.png")
    icon(192, out / "icon-192.png")
    icon(512, out / "icon-maskable-512.png", maskable_pad=0.1)
    icon(180, out / "apple-touch-icon.png")
    print("wrote og.png, icon-512.png, icon-192.png, icon-maskable-512.png, apple-touch-icon.png to", out)


if __name__ == "__main__":
    main()
