"""LTKF pradžios piešinys: tušo originalas (kumite-originalas.webp) -> permatomas public_html/ltkf/img/kumite.webp.

Baltas popierius iškerpamas (taip pat, kaip kalvos fone), tuščia kairė pusė nukerpama.
Paleisti iš projekto šaknies:  python tools/fonas/kumite.py      (reikia Pillow ir numpy)
"""
import os
import numpy as np
from PIL import Image
from kalva import HERE, hexrgb, layers

OUT = os.path.join(HERE, '..', '..', 'public_html', 'ltkf', 'img')
INK, RED = '#13202C', '#B3202E'

k, r = layers(Image.open(os.path.join(HERE, 'kumite-originalas.webp')))
tot = np.clip(k + r, 1e-6, None)
col = (k[..., None] * hexrgb(INK) + r[..., None] * hexrgb(RED)) / tot[..., None]
alpha = np.clip(k + r, 0, 1)
col[alpha == 0] = hexrgb(INK)
im = Image.fromarray(np.dstack([col, alpha * 255]).round().astype('uint8'), 'RGBA')
ys, xs = np.where(alpha > 0.15)
im = im.crop((max(0, xs.min() - 12), max(0, ys.min() - 12), min(im.width, xs.max() + 12), min(im.height, ys.max() + 14)))
os.makedirs(OUT, exist_ok=True)
path = os.path.join(OUT, 'kumite.webp')
im.save(path, quality=60, alpha_quality=60, method=6)
print(im.size, round(os.path.getsize(path) / 1024), 'KB')
