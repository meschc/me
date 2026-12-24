# Режет рендер разворота (book.py) на половины. Крышка становится полупрозрачной тенью: цвет книги даёт страница.
# python3 cut.py <папка с f*.png> <куда> .63 .69 …
import sys, numpy as np
from PIL import Image
SRC, OUT = sys.argv[1:3]; H, PAD, SQ = 640, .12, .013
for a in sys.argv[3:]:
    A = float(a); read = lambda f: np.asarray(Image.open(f'{SRC}/{f}.png').convert('RGBA')).astype(float) / 255
    i, m = read('f' + a), read(f'f{a}_m'); cm = np.clip(m[..., 0] * m[..., 3], 0, 1); rgb = i[..., :3]; g = rgb.mean(2)
    ref = np.percentile(g[cm > .98], 80); top = np.percentile(rgb[(cm < .02) & (i[..., 3] > .98)], 99.5, axis=0)
    paper = np.clip(rgb * (np.array([.988, .974, .944]) / top), 0, 1)
    al = 1 - cm * np.clip(g / ref, 0, 1); col = paper * ((1 - cm) / np.maximum(al, 1e-4))[..., None]; al = np.where(i[..., 3] < .02, 0, al)
    o = (np.clip(np.dstack([col, al]), 0, 1) * 255).round().astype('uint8'); c = g.shape[1] / 2; d = (A + SQ) * H
    y0, y1 = round(PAD * H), round((PAD + 1 + 2 * SQ) * H)
    for s, x0, x1 in (('l', c - d, c), ('r', c, c + d)):
        q = Image.fromarray(o[y0:y1, round(x0):round(x1)]); q.save(f'{OUT}/{s}{round(A * 100)}.webp', quality=88, method=6); print(s, a, q.size)
