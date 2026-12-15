# Dojo daiktai: lapai su 5 piešiniais (ugnis, žemė, vanduo, vėjas, žaibas) → 20 atskirų paveikslėlių be fono.
# python tools/zaidimo-stilius/daiktai.py   (lapai: tools/zaidimo-stilius/daiktai/<vieta>.webp → public_html/img/zaidimas/daiktai/<vieta>-<tipas>.webp)
import os
import numpy as np
from PIL import Image


def spots(mask, step=6):
    """Sujungtos dažų dėmės ant retesnio tinklelio: numeris kiekvienam taškui ir kiekvienos dėmės centro x"""
    h, w = mask.shape; H, W = -(-h // step), -(-w // step)
    g = np.pad(mask, ((0, H * step - h), (0, W * step - w))).reshape(H, step, W, step).any(axis=(1, 3))
    lab = np.zeros((H, W), int); mid = []
    for y0, x0 in zip(*np.where(g)):
        if lab[y0, x0]:
            continue
        n = len(mid) + 1; lab[y0, x0] = n; todo = [(y0, x0)]; xs = []
        while todo:
            y, x = todo.pop(); xs.append(x)
            for j in range(max(0, y - 1), min(H, y + 2)):
                for i in range(max(0, x - 1), min(W, x + 2)):
                    if g[j, i] and not lab[j, i]:
                        lab[j, i] = n; todo.append((j, i))
        mid.append((np.mean(xs) + .5) * step)
    return np.kron(lab, np.ones((step, step), int))[:h, :w], mid


HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', '..', 'public_html', 'img', 'zaidimas', 'daiktai')
TYPES = ['ugnis', 'zeme', 'vanduo', 'vejas', 'zaibas']
for slot in ['ginklas', 'raistis', 'kimono', 'amuletas']:
    im = np.asarray(Image.open(os.path.join(HERE, 'daiktai', slot + '.webp')).convert('RGB')).astype(float)
    dark = im.min(axis=2) < 215
    cols = dark.sum(axis=0) > 0
    # ribos tarp piešinių: kur netoli kiekvieno penktadalio ribos mažiausiai dažų
    x0 = np.argmax(cols); x1 = len(cols) - np.argmax(cols[::-1]); w = (x1 - x0) / 5
    ink = np.convolve(dark.sum(axis=0), np.ones(25) / 25, 'same')
    cut = [x0]
    for k in range(1, 5):
        mid = x0 + w * k; xs_ = np.arange(int(mid - w * .42), int(mid + w * .42))
        cut.append(int(xs_[np.argmin(ink[xs_] + abs(xs_ - mid) * .004)]))
    cut.append(x1)
    # įstrižas daiktas (lazda) gali kyšoti į kaimyno plotą: kiekviena dažų dėmė priklauso tam penktadaliui, kuriame jos centras
    lab, mid = spots(dark)
    own = np.r_[-1, np.searchsorted(cut[1:5], mid)][lab]
    for i, t in enumerate(TYPES):
        part = np.where((own == i)[..., None], im, 255.); d = part.min(axis=2) < 215
        ys, xs = np.where(d); part = part[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        a = 1 - part.min(axis=2) / 255; a = np.clip((a - .03) / .97, 0, 1)   # baltas fonas - skaidrus, dažai lieka tokie patys
        col = np.where(a[..., None] > 0, (part - 255 * (1 - a[..., None])) / np.maximum(a[..., None], .01), 0).clip(0, 255)
        o = Image.fromarray(np.dstack([col, a * 255]).astype('uint8'), 'RGBA')
        n = max(o.size); sq = Image.new('RGBA', (n, n), (0, 0, 0, 0)); sq.paste(o, ((n - o.width) // 2, (n - o.height) // 2))
        sq.resize((320, 320), Image.LANCZOS).save(os.path.join(OUT, slot + '-' + t + '.webp'), quality=82, method=6)
print('20')
