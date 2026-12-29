# -*- coding: utf-8 -*-
"""从 avatar/主推_朱印灵签_512.png 生成安卓启动图标（传统方形 + Android 8+ 自适应图标）。"""
import os
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, "avatar", "主推_朱印灵签_512.png")
RES = os.path.join(HERE, "app", "src", "main", "res")

DENSITIES = {"mdpi": 1.0, "hdpi": 1.5, "xhdpi": 2.0, "xxhdpi": 3.0, "xxxhdpi": 4.0}
PAPER = (0xf3, 0xea, 0xd6)


def legacy_icon(src, size):
    return src.resize((size, size), Image.LANCZOS).convert("RGBA")


def adaptive_foreground(src, canvas):
    """108dp 画布：纸色满版 + 居中的原图（四周纸色羽化融合）。
    系统按中心约 72dp 的圆/圆角矩形裁切，朱印完整落在安全区内且无可见接缝。"""
    base = Image.new("RGBA", (512, 512), PAPER + (255,))
    inner = int(round(512 * 0.68))
    art = src.resize((inner, inner), Image.LANCZOS).convert("RGBA")
    m = Image.new("L", (inner, inner), 0)
    ImageDraw.Draw(m).rectangle((26, 26, inner - 26, inner - 26), fill=255)
    m = m.filter(ImageFilter.GaussianBlur(22))
    base.paste(art, ((512 - inner) // 2, (512 - inner) // 2), m)
    return base.resize((canvas, canvas), Image.LANCZOS)


def main():
    src = Image.open(SRC).convert("RGBA")
    for name, scale in DENSITIES.items():
        d = os.path.join(RES, "mipmap-" + name)
        os.makedirs(d, exist_ok=True)
        legacy_icon(src, int(round(48 * scale))).save(os.path.join(d, "ic_launcher.png"), optimize=True)
        adaptive_foreground(src, int(round(108 * scale))).save(os.path.join(d, "ic_launcher_fg.png"), optimize=True)
    print("icons generated")


if __name__ == "__main__":
    main()
