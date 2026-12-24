#!/usr/bin/env python3
"""Копии крупных кадров под телефон: img/x.webp шире 1900 px → img/m/x.webp шириной 1200.
Нужен Pillow (pip install Pillow). Запуск из корня: python3 scripts/img-phone.py, затем node scripts/build.mjs —
он соберёт список копий в js/imgset.js, и сайт сам отдаст телефону лёгкий кадр. Нет копии — отдаётся обычный."""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent / 'img'
SKIP = {'t', 'm', 'w', 'posters'}
for f in sorted(ROOT.rglob('*.webp')):
    rel = f.relative_to(ROOT)
    out = ROOT / 'm' / rel
    if rel.parts[0] in SKIP or (out.exists() and out.stat().st_mtime >= f.stat().st_mtime):
        continue
    im = Image.open(f)
    if im.width < 1900:
        continue
    im = im.convert('RGBA' if 'A' in im.getbands() else 'RGB').resize((1200, round(im.height * 1200 / im.width)), Image.LANCZOS)
    out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out, 'WEBP', quality=82, method=6)
    if out.stat().st_size > f.stat().st_size * 0.8:
        out.unlink()  # выигрыша почти нет
    else:
        print(rel, f.stat().st_size // 1024, '→', out.stat().st_size // 1024, 'КБ')
