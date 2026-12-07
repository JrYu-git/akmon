#!/usr/bin/env python3
"""生成砺石 · AKMON 的图标：黄→蓝渐变底 + 白色大写 C。

用法：python3 assets/make-icon.py
产出：assets/icon.png (1024)、assets/icon.ico（多尺寸）、assets/icon.icns（仅 macOS）
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = Path(__file__).resolve().parent
S = 4096                     # 超采样画布
OUT = 1024                   # 最终边长
RADIUS = 180 * S // OUT      # 圆角
C1 = (255, 210, 74)          # 左上 黄
C2 = (47, 111, 160)          # 右下 蓝
FONT = "/System/Library/Fonts/Avenir Next.ttc"
FONT_INDEX = 8               # Avenir Next Heavy


def srgb_to_linear(c):
    c = c / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def linear_to_srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def gradient(w, h):
    ys, xs = np.mgrid[0:h, 0:w]
    t = (xs / (w - 1) + ys / (h - 1)) / 2.0          # 对角线 0→1
    # 黄和蓝在 RGB 里近乎互补，整片过渡会在中间混成土灰。
    # 所以把过渡压成一条窄缝：两边各保持饱和，接缝正好被字母 C 压住。
    t = np.clip((t - 0.37) / (0.63 - 0.37), 0, 1)
    t = t * t * (3 - 2 * t)
    a = srgb_to_linear(np.array(C1, dtype=float))
    b = srgb_to_linear(np.array(C2, dtype=float))
    mix = a[None, None, :] * (1 - t[..., None]) + b[None, None, :] * t[..., None]
    rgb = (linear_to_srgb(mix) * 255).astype(np.uint8)
    return Image.fromarray(rgb, "RGB")


def main():
    base = gradient(S, S).convert("RGBA")

    # 圆角
    mask = Image.new("L", (S, S), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=RADIUS, fill=255)
    base.putalpha(mask)

    # 字母 C
    size = int(S * 0.62)
    font = ImageFont.truetype(FONT, size, index=FONT_INDEX)
    ch = Image.new("L", (S, S), 0)
    d = ImageDraw.Draw(ch)
    bbox = d.textbbox((0, 0), "C", font=font)
    x = (S - (bbox[2] - bbox[0])) / 2 - bbox[0]
    y = (S - (bbox[3] - bbox[1])) / 2 - bbox[1] - S * 0.01
    d.text((x, y), "C", font=font, fill=255)

    # 柔和阴影
    shadow = ch.filter(ImageFilter.GaussianBlur(S * 0.016))
    shadow = shadow.point(lambda v: int(v * 0.32))
    sh = Image.new("RGBA", (S, S), (12, 24, 38, 0))
    sh.putalpha(shadow)
    shifted = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    shifted.paste(sh, (0, int(S * 0.006)))
    base = Image.alpha_composite(base, shifted)

    # 白色 C
    white = Image.new("RGBA", (S, S), (255, 255, 255, 0))
    white.putalpha(ch)
    base = Image.alpha_composite(base, white)

    icon = base.resize((OUT, OUT), Image.LANCZOS)
    icon.save(HERE / "icon.png")

    icon.save(HERE / "icon.ico",
              sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)])

    # macOS 的 icns
    try:
        import subprocess, tempfile, shutil
        with tempfile.TemporaryDirectory() as td:
            iconset = Path(td) / "icon.iconset"
            iconset.mkdir()
            for px in (16, 32, 128, 256, 512):
                icon.resize((px, px), Image.LANCZOS).save(iconset / f"icon_{px}x{px}.png")
                icon.resize((px * 2, px * 2), Image.LANCZOS).save(iconset / f"icon_{px}x{px}@2x.png")
            subprocess.run(["iconutil", "-c", "icns", str(iconset), "-o", str(HERE / "icon.icns")],
                           check=True)
    except Exception as e:
        print("跳过 icns（只在 macOS 上生成）:", e)

    print("生成完成:", ", ".join(p.name for p in sorted(HERE.glob("icon.*"))))


if __name__ == "__main__":
    main()
