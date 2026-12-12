#!/usr/bin/env python3
"""ドット絵化したスプライトを 320x180 の仮バトル画面に置いて、大きさと見え方を確認する。

使い方: preview_battle.py ENEMY_FRONT.png PLAYER_BACK.png OUT.png [--scale 4]
"""
import argparse

from PIL import Image, ImageDraw

W, H = 320, 180


def ellipse(d: ImageDraw.ImageDraw, cx: int, cy: int, rx: int, ry: int, fill, edge) -> None:
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=fill, outline=edge)


def compose(enemy: Image.Image, player: Image.Image) -> Image.Image:
    im = Image.new("RGBA", (W, H))
    d = ImageDraw.Draw(im)
    # 空と草原の仮背景
    for y in range(H):
        t = y / H
        d.line([(0, y), (W, y)], fill=(int(170 + 60 * t), int(220 + 20 * t), 248))
    d.rectangle([0, 70, W, H], fill=(200, 232, 160))
    ellipse(d, 244, 100, 52, 12, (150, 200, 110), (110, 160, 80))  # 相手の足場
    ellipse(d, 84, 138, 60, 13, (150, 200, 110), (110, 160, 80))   # 自分の足場
    # スプライト（足元を足場の中心に合わせる）
    im.alpha_composite(enemy, (244 - enemy.width // 2, 104 - enemy.height))
    im.alpha_composite(player, (84 - player.width // 2, 142 - player.height + 10))
    # HP 表示の仮枠
    d.rectangle([12, 10, 128, 36], fill=(248, 248, 232), outline=(40, 48, 56))
    d.rectangle([192, 106, 308, 132], fill=(248, 248, 232), outline=(40, 48, 56))
    for x0, y0 in ((50, 26), (230, 122)):
        d.rectangle([x0, y0, x0 + 70, y0 + 4], fill=(40, 48, 56))
        d.rectangle([x0 + 1, y0 + 1, x0 + 50, y0 + 3], fill=(88, 208, 104))
    # テキストボックス
    d.rectangle([0, 140, W - 1, H - 1], fill=(40, 48, 72))
    d.rectangle([4, 144, W - 5, H - 5], fill=(248, 248, 240), outline=(96, 112, 160))
    return im


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("enemy")
    ap.add_argument("player")
    ap.add_argument("out")
    ap.add_argument("--scale", type=int, default=4)
    a = ap.parse_args()
    im = compose(Image.open(a.enemy).convert("RGBA"), Image.open(a.player).convert("RGBA"))
    im.resize((W * a.scale, H * a.scale), Image.NEAREST).save(a.out)


if __name__ == "__main__":
    main()
