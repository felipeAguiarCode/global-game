"""Recorta o spritesheet da Teacher Dede (6x6, fundo magenta) em WebPs transparentes.

Uso (na raiz do projeto):  python tools/cut_sprites.py [previa.png]
Requer: pip install pillow numpy
"""
import sys, pathlib
import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
PREVIEW = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
SRC = ROOT / 'assets/character/dede.png'
OUT = ROOT / 'assets/character/sprites'
OUT.mkdir(parents=True, exist_ok=True)

NAMES = [
    ['idle', 'wave', 'thumbs-up', 'peace', 'idea', 'present'],
    ['laugh', 'wink', 'smile', 'kiss', 'heart', 'excited'],
    ['think', 'shrug', 'surprised', 'confused', 'lean', 'hi'],
    ['serious', 'angry', 'whistle', 'sad', 'cry', 'sleepy'],
    ['walk', 'run', 'jump', 'dance', 'sit', 'kneel'],
    ['confident', 'cheer', 'shy', 'watch', 'point', 'fist'],
]

im = np.asarray(Image.open(SRC).convert('RGB')).astype(np.float32)
M = np.array([250, 3, 242], dtype=np.float32)  # cor de fundo medida

# alpha pela "magentice": min(R,B) - G (alto no fundo, ~0 no branco/pele/preto)
k = np.minimum(im[..., 0], im[..., 2]) - im[..., 1]
alpha = 1.0 - np.clip((k - 40.0) / 160.0, 0.0, 1.0)

# remove o reflexo magenta das bordas: P = a*F + (1-a)*M  ->  F = (P - (1-a)*M) / a
a3 = alpha[..., None]
fg = np.where(a3 > 0.02, (im - (1 - a3) * M) / np.maximum(a3, 1e-3), 0)
fg = np.clip(fg, 0, 255)
rgba = np.dstack([fg, alpha * 255]).astype(np.uint8)

CELL = 209
# caixa comum a todas as células (mesmo enquadramento para todas as poses)
x0 = y0 = CELL
x1 = y1 = 0
for r in range(6):
    for c in range(6):
        cell = rgba[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL, 3]
        ys, xs = np.nonzero(cell > 24)
        x0, x1 = min(x0, xs.min()), max(x1, xs.max())
        y0, y1 = min(y0, ys.min()), max(y1, ys.max())
pad = 2
x0, y0 = max(0, x0 - pad), max(0, y0 - pad)
x1, y1 = min(CELL, x1 + pad + 1), min(CELL, y1 + pad + 1)
print('caixa comum:', x0, y0, x1, y1, '->', x1 - x0, 'x', y1 - y0)

total = 0
sprites = {}
for r in range(6):
    for c in range(6):
        name = NAMES[r][c]
        tile = rgba[r * CELL + y0:r * CELL + y1, c * CELL + x0:c * CELL + x1].copy()
        tile[tile[..., 3] < 8] = 0  # limpa ruído quase transparente
        img = Image.fromarray(tile, 'RGBA')
        sprites[name] = img
        path = OUT / f'{name}.webp'
        img.save(path, 'WEBP', quality=92, method=6)
        total += path.stat().st_size
print(f'{len(sprites)} sprites, {total / 1024:.0f} KB no total')

# favicon: rosto da pose "idle"
idle = sprites['idle']
w, h = idle.size
face = idle.crop((int(w * 0.12), 0, int(w * 0.88), int(w * 0.76)))
fav = Image.new('RGBA', face.size, (0, 0, 0, 0))
fav.alpha_composite(face)
fav.resize((64, 64), Image.LANCZOS).save(ROOT / 'assets/favicon.png')
fav.resize((180, 180), Image.LANCZOS).save(ROOT / 'assets/apple-touch-icon.png')

# prévia opcional: todas as poses sobre o fundo escuro do app
if PREVIEW:
    bw, bh = x1 - x0, y1 - y0
    sheet = Image.new('RGBA', (bw * 6 + 70, bh * 6 + 70), (21, 22, 27, 255))
    for r in range(6):
        for c in range(6):
            sheet.alpha_composite(sprites[NAMES[r][c]], (10 + c * (bw + 10), 10 + r * (bh + 10)))
    sheet.convert('RGB').save(PREVIEW)
