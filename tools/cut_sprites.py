"""Recorta os spritesheets da Teacher Dede (6x6, fundo magenta) em WebPs transparentes.

Uso (na raiz do projeto):  python tools/cut_sprites.py [previa.png]
Requer: pip install pillow numpy

Cada sprite é separado por "ilha" de pixels (componente conectado), então
braços que passam da borda da célula não são cortados nem invadem o vizinho.
Todas as poses (de todas as folhas) usam o mesmo enquadramento, para poderem
ser misturadas em animações quadro a quadro.
"""
import sys
import pathlib
import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
PREVIEW = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
OUT = ROOT / 'assets/character/sprites'
CELL = 209

SHEETS = [
    ('assets/character/dede.png', [
        ['idle', 'wave', 'thumbs-up', 'peace', 'idea', 'present'],
        ['laugh', 'wink', 'smile', 'kiss', 'heart', 'excited'],
        ['think', 'shrug', 'surprised', 'confused', 'lean', 'hi'],
        ['serious', 'angry', 'whistle', 'sad', 'cry', 'sleepy'],
        ['walk', 'run', 'jump', 'dance', 'sit', 'kneel'],
        ['confident', 'cheer', 'shy', 'watch', 'point', 'fist'],
    ]),
    ('assets/character/dede-2.png', [
        ['shush', 'ok', 'stop', 'offer', 'pray', 'no'],
        ['facepalm', 'sheepish', 'yuck', 'lol', 'headache', 'meh'],
        ['read', 'write', 'coffee', 'laptop', 'tablet', 'gamepad'],
        ['back', 'balance', 'crawl', 'push', 'sit-legs', 'squat'],
        ['hug-knees', 'meditate', 'plank', 'lie-dream', 'tie-shoe', 'proud'],
        ['dash', 'kneel-look', 'flex', 'lookout', 'ready', 'giggle'],
    ]),
    ('assets/character/dede-3.png', [
        ['magnify', 'binoculars', 'flashlight', 'key', 'measure', 'compass'],
        ['origami', 'sew', 'cut-star', 'paint', 'pottery', 'tangle'],
        ['icecream', 'lemon', 'soup', 'toast', 'noodles', 'orange-head'],
        ['yoyo', 'juggle', 'paper-plane', 'spin-top', 'bubbles', 'snowglobe'],
        ['harmonica', 'maracas', 'triangle', 'tambourine', 'sing', 'party-horn'],
        ['water-plant', 'sweep', 'box', 'cable', 'padlock', 'gift'],
    ]),
    ('assets/character/dede-4.png', [
        ['code-laptop', 'terminal', 'keyboard', 'code-scroll', 'semicolon', 'braces'],
        ['rubber-duck', 'debug', 'run-play', 'tests', 'diff', 'perf'],
        ['git-branch', 'merge-conflict', 'review-pen', 'approve', 'kanban', 'package'],
        ['database', 'api', 'auth', 'server-fix', 'blocks', 'secure-db'],
        ['design', 'responsive', 'wireframe', 'ui-tablet', 'a11y', 'component'],
        ['coffee-code', 'deploy', 'panic-button', 'monitoring', 'sleep-keyboard', 'hotfix'],
    ]),
]


def key_out(path):
    """RGBA float com fundo magenta removido (e reflexo rosa limpo das bordas)."""
    im = np.asarray(Image.open(ROOT / path).convert('RGB')).astype(np.float32)
    # cor de fundo: a mais comum nas bordas da imagem
    border = np.concatenate([im[0], im[-1], im[:, 0], im[:, -1]])
    bg = np.median(border, axis=0)
    k = np.minimum(im[..., 0], im[..., 2]) - im[..., 1]          # "magentice"
    alpha = 1.0 - np.clip((k - 40.0) / 160.0, 0.0, 1.0)
    a3 = alpha[..., None]
    fg = np.where(a3 > 0.02, (im - (1 - a3) * bg) / np.maximum(a3, 1e-3), 0)
    return np.clip(fg, 0, 255), alpha


def label(mask):
    """Rotula componentes 4-conectados (propagação de máximos com numpy)."""
    h, w = mask.shape
    lab = np.where(mask, np.arange(1, h * w + 1, dtype=np.int64).reshape(h, w), 0)
    while True:
        prev = lab
        nb = lab.copy()
        nb[1:, :] = np.maximum(nb[1:, :], lab[:-1, :])
        nb[:-1, :] = np.maximum(nb[:-1, :], lab[1:, :])
        nb[:, 1:] = np.maximum(nb[:, 1:], lab[:, :-1])
        nb[:, :-1] = np.maximum(nb[:, :-1], lab[:, 1:])
        lab = np.where(mask, nb, 0)
        if np.array_equal(lab, prev):
            return lab


def cells_of(alpha):
    """Máscara por célula (r, c) juntando as ilhas cujo centro cai nela."""
    mask = alpha > 0.1
    lab = label(mask)
    ids, inverse = np.unique(lab, return_inverse=True)
    inverse = inverse.reshape(lab.shape)
    ys, xs = np.indices(lab.shape)
    counts = np.bincount(inverse.ravel())
    cy = np.bincount(inverse.ravel(), ys.ravel()) / counts
    cx = np.bincount(inverse.ravel(), xs.ravel()) / counts
    cell_of_id = {}
    for i, lid in enumerate(ids):
        if lid == 0 or counts[i] < 20:   # fundo ou poeira
            continue
        cell_of_id[i] = (int(cy[i] // CELL), int(cx[i] // CELL))
    out = {}
    for i, rc in cell_of_id.items():
        out.setdefault(rc, np.zeros_like(mask))
        out[rc] |= inverse == i
    return out


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    data = []
    # 1) enquadramento comum (relativo à origem da célula) para todas as folhas
    x0 = y0 = 10 ** 9
    x1 = y1 = -(10 ** 9)
    for path, names in SHEETS:
        fg, alpha = key_out(path)
        masks = cells_of(alpha)
        for (r, c), m in masks.items():
            ys, xs = np.nonzero(m & (alpha > 0.1))
            x0, x1 = min(x0, xs.min() - c * CELL), max(x1, xs.max() - c * CELL)
            y0, y1 = min(y0, ys.min() - r * CELL), max(y1, ys.max() - r * CELL)
        data.append((path, names, fg, alpha, masks))
    pad = 2
    x0, y0, x1, y1 = x0 - pad, y0 - pad, x1 + pad + 1, y1 + pad + 1
    fw, fh = x1 - x0, y1 - y0
    print(f'enquadramento comum: x {x0}..{x1}, y {y0}..{y1} -> {fw}x{fh}')

    # 2) recorta cada pose nesse quadro
    sprites, total = {}, 0
    for path, names, fg, alpha, masks in data:
        H, W = alpha.shape
        for r in range(6):
            for c in range(6):
                name = names[r][c]
                m = masks.get((r, c))
                if m is None:
                    raise SystemExit(f'{path}: célula {r},{c} ({name}) vazia')
                tile = np.zeros((fh, fw, 4), dtype=np.float32)
                sx0, sy0 = c * CELL + x0, r * CELL + y0
                # interseção do quadro com a imagem
                ax0, ay0 = max(sx0, 0), max(sy0, 0)
                ax1, ay1 = min(sx0 + fw, W), min(sy0 + fh, H)
                region = (slice(ay0, ay1), slice(ax0, ax1))
                a = np.where(m[region], alpha[region], 0)
                tile[ay0 - sy0:ay1 - sy0, ax0 - sx0:ax1 - sx0, :3] = fg[region]
                tile[ay0 - sy0:ay1 - sy0, ax0 - sx0:ax1 - sx0, 3] = a * 255
                tile[tile[..., 3] < 8] = 0
                img = Image.fromarray(tile.astype(np.uint8), 'RGBA')
                sprites[name] = img
                dest = OUT / f'{name}.webp'
                img.save(dest, 'WEBP', quality=92, method=6)
                total += dest.stat().st_size
    print(f'{len(sprites)} sprites, {total / 1024:.0f} KB no total')

    # 3) favicon/ícone com o rosto da pose "idle"
    idle = sprites['idle']
    w, h = idle.size
    face = idle.crop((int(w * 0.14), int(h * 0.0), int(w * 0.86), int(w * 0.72)))
    face.resize((180, 180), Image.LANCZOS).save(ROOT / 'assets/apple-touch-icon.png')
    face.resize((64, 64), Image.LANCZOS).save(ROOT / 'assets/favicon.png')

    # 4) prévia opcional: todas as poses sobre o fundo escuro do app
    if PREVIEW:
        names = [n for _, grid in SHEETS for row in grid for n in row]
        cols = 12
        rows = -(-len(names) // cols)
        sheet = Image.new('RGBA', (cols * (fw + 8) + 8, rows * (fh + 8) + 8), (21, 22, 27, 255))
        for i, n in enumerate(names):
            sheet.alpha_composite(sprites[n], (8 + (i % cols) * (fw + 8), 8 + (i // cols) * (fh + 8)))
        sheet.convert('RGB').save(PREVIEW)


if __name__ == '__main__':
    main()
