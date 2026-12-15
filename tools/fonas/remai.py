# Gamtos rėmai Dojo meniu: vienas lapas kiekvienai temai (e-<tema>.png) → img/temos/remas-, vainikas-, dalele-<tema>.webp
#   python tools/fonas/remai.py <originalų aplankas> [temos…]
# Lape: viršuje - ilgas ovalus vainikas, apačioje kairėje - apvalus, dešinėje - 6 atskiros dalelės. Fonas - grynai mėlynas arba žalias.
import os
import sys
import glob
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public_html', 'img', 'temos')


def clear(path):
    """Fonas → skaidrus; kraštams grąžinama tikroji spalva, kad neliktų mėlyno ar žalio apvado"""
    im = Image.open(path).convert('RGB')
    im = np.asarray(im.resize((im.width * 2, im.height * 2), Image.LANCZOS)).astype(float)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    corner = im[:14, :14].reshape(-1, 3).mean(0)
    ch = 1 if corner[1] > corner[2] else 2
    oth = np.maximum(r, b) if ch == 1 else np.maximum(r, g)
    key = im[..., ch] - oth
    full = corner[ch] - max(corner[(ch + 1) % 3], corner[(ch + 2) % 3])
    a = np.clip(1 - (key - full * .30) / (full * .55), 0, 1)
    out = im.copy()
    m = (a > .02) & (a < .99)
    for c in range(3):
        out[..., c][m] = np.clip((im[..., c][m] - corner[c] * (1 - a[m])) / np.maximum(a[m], .25), 0, 255)
    lim = np.maximum(out[..., (ch + 1) % 3], out[..., (ch + 2) % 3])
    spill = (a < .999) & (out[..., ch] > lim)
    out[..., ch][spill] = lim[spill]
    return np.dstack([out.clip(0, 255), a * 255]).astype('uint8')


def box(a):
    s = a[..., 3] > 70
    ys, xs = np.where(s.sum(1) > 2)[0], np.where(s.sum(0) > 2)[0]
    return xs[0], ys[0], xs[-1] + 1, ys[-1] + 1


def split(v, mid, reach):
    """Tuščiausia vieta netoli tikėtinos ribos"""
    w = v[int(mid - reach):int(mid + reach)]
    low = np.where(w <= w.min() + .5)[0]
    return int(mid - reach) + int(np.median(low))


def save(a, b, size, name, q=82):
    p = Image.fromarray(a[b[1]:b[3], b[0]:b[2]], 'RGBA').convert('RGBa').resize(size, Image.LANCZOS).convert('RGBA')
    p.save(os.path.join(OUT, name + '.webp'), quality=q, method=6, alpha_quality=85)
    return p


for f in sorted(glob.glob(os.path.join(sys.argv[1], 'e-*.png'))):
    t = os.path.basename(f)[2:-4]
    if sys.argv[2:] and t not in sys.argv[2:]:
        continue
    a = clear(f)
    H, W = a.shape[:2]
    solid = a[..., 3] > 60
    y = split(solid.sum(1), H * .46, H * .09)
    x = split(solid[y:].sum(0), W * .38, W * .07)
    top, low, small = a[:y], a[y:, :x], a[y:, x:]
    save(top, box(top), (960, 270), 'remas-' + t)
    b = box(low)
    side = max(b[2] - b[0], b[3] - b[1])
    cx, cy = (b[0] + b[2]) // 2, (b[1] + b[3]) // 2
    sq = np.zeros((side, side, 4), 'uint8')
    w, h = b[2] - b[0], b[3] - b[1]
    sq[(side - h) // 2:(side - h) // 2 + h, (side - w) // 2:(side - w) // 2 + w] = low[b[1]:b[3], b[0]:b[2]]
    save(sq, (0, 0, side, side), (320, 320), 'vainikas-' + t)
    s2 = small[..., 3] > 60
    h2, w2 = s2.shape
    my = split(s2.sum(1), h2 * .5, h2 * .12)
    strip = Image.new('RGBA', (576, 96))
    for j, (y0, y1) in enumerate(((0, my), (my, h2))):
        col = s2[y0:y1].sum(0)
        bb = box(small[y0:y1])
        ww = bb[2] - bb[0]
        xs = [0, split(col, bb[0] + ww * .34, ww * .13), split(col, bb[0] + ww * .67, ww * .13), w2]
        for i in range(3):
            part = small[y0:y1, xs[i]:xs[i + 1]]
            c = box(part)
            p = Image.fromarray(part[c[1]:c[3], c[0]:c[2]], 'RGBA').convert('RGBa')
            k = 88 / max(p.size)
            p = p.resize((max(1, round(p.width * k)), max(1, round(p.height * k))), Image.LANCZOS).convert('RGBA')
            strip.paste(p, ((j * 3 + i) * 96 + (96 - p.width) // 2, (96 - p.height) // 2))
    strip.save(os.path.join(OUT, 'dalele-' + t + '.webp'), quality=84, method=6, alpha_quality=90)
    print(t, *(os.path.getsize(os.path.join(OUT, n + '-' + t + '.webp')) // 1024 for n in ('remas', 'vainikas', 'dalele')), 'KB')
