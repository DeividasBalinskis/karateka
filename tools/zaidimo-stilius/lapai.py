# Dojo kovotojai: vienas originalas su 8 pozomis (4 x 2) → svetainės lapas public_html/img/zaidimas/veikejai/<raktas>.webp
#   python tools/zaidimo-stilius/lapai.py <originalų aplankas> [raktai…]      originalas: v-<raktas>.png
#                                                                             g-<n>.png - gyvūnėliai (vardai PETS): viršuje ramūs, apačioje šoka
# Pozos iš eilės: 1 stovi, 2 gyaku zuki, 3 pakeltas kelis, 4 mawashi geri, 5 yoko geri, 6 ashi barai, 7 blokas, 8 gavo smūgį.
# Originalo fonas - grynai žalias arba mėlynas, diržas - ryškiai rožinis (jį svetainė nudažo tikra vaiko diržo spalva: sluoksnis „-d“).
# Visuose langeliuose tas pats mastelis: stovinčio ūgis 0,78 langelio, pėdos ant 0,95, diržo mazgas ant 0,43 - todėl pozos keičiasi nešokinėdamos.
import os
import sys
import glob
import numpy as np
from PIL import Image, ImageFilter

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public_html', 'img', 'zaidimas', 'veikejai')
CELL, TALL, FOOT, HIP, ZOOM = 600, .78, .95, .43, 3


def cut(im):
    """Fonas → skaidrus be spalvoto krašto, diržas → atskiras pilkas sluoksnis (dirbama padidintame vaizde, kad tušo kraštas liktų lygus)"""
    im = np.asarray(im).astype(float)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    corner = im[:14, :14].reshape(-1, 3).mean(0)
    green = corner[1] > corner[2]
    key = (g - np.maximum(r, b)) if green else (b - np.maximum(r, g))
    full = max(60, (corner[1] - max(corner[0], corner[2])) if green else (corner[2] - max(corner[0], corner[1])))
    a = np.clip(1 - (key - full * .22) / (full * .5), 0, 1)
    ch = 1 if green else 2
    out = im.copy()
    m = (a > .02) & (a < .99)
    for c in range(3):                                                      # pusiau skaidriam kraštui grąžinama tikroji spalva
        x = im[..., c]
        out[..., c][m] = np.clip((x[m] - corner[c] * (1 - a[m])) / np.maximum(a[m], .2), 0, 255)
    rest = out[..., ch] - np.maximum(out[..., (ch + 1) % 3], out[..., (ch + 2) % 3])
    near = np.asarray(Image.fromarray((a * 255).astype('uint8')).filter(ImageFilter.MinFilter(9))) < 250
    fix = (rest > 0) & near                                                 # fono atspindys tik prie krašto - žalias ar mėlynas kailis viduje lieka
    out[..., ch][fix] -= rest[fix]
    r, g, b = out[..., 0], out[..., 1], out[..., 2]
    ex = (np.minimum(r, b) - g) * (a > .1)
    strong = (ex > 88) & (g < 70) & (np.abs(r - b) < 175)                 # tik ryški diržo spalva, ne rožinis kailis
    w = Image.fromarray((strong * 255).astype('uint8'))
    close = np.asarray(w.resize((w.width // 6, w.height // 6)).filter(ImageFilter.MaxFilter(13)).resize(w.size)) > 70
    mg = np.clip((ex - 16) / 40, 0, 1) * close
    lum = np.maximum(r, b) / 255 * .72 + g / 255 * .28
    solid = mg > .9
    top = np.percentile(lum[solid], 75) if solid.any() else 1
    lum = np.clip(lum / top, 0, 1) * 238
    grey = out.mean(2)
    tint = close & (ex > 4) & (mg < 1)
    for c in (0, 2):
        out[..., c][tint] -= (ex - 4)[tint] * .9
    base = out.copy()
    for c in range(3):
        base[..., c] = np.where(mg > 0, grey * mg + out[..., c] * (1 - mg), out[..., c])
    return (np.dstack([base.clip(0, 255), a * 255]).astype('uint8'), np.dstack([lum, lum, lum, a * mg * 255]).clip(0, 255).astype('uint8'))


def parts(a, cols=4, rows=2):
    """Kiekvienos pozos kontūras: lapas dalijamas ten, kur tarp figūrų tikrai tuščia"""
    solid = a[..., 3] > 60
    H, W = solid.shape

    def gap(v, mid, reach):
        lo, hi = int(mid - reach), int(mid + reach)
        w = v[lo:hi]
        low = np.where(w <= w.min() + .5)[0]
        runs = np.split(low, np.where(np.diff(low) > 1)[0] + 1)
        best = max(runs, key=lambda r: len(r) - abs((r[0] + r[-1]) / 2 - reach) * .15)
        return lo + int(best[0] + best[-1]) // 2
    ys = [0] + [gap(solid.sum(1), H * i / rows, H * .09) for i in range(1, rows)] + [H]
    out = []
    for j in range(rows):
        band = solid[ys[j]:ys[j + 1]]
        xs = [0] + [gap(band.sum(0), W * i / cols, W * .07) for i in range(1, cols)] + [W]
        out += [(xs[i], ys[j], xs[i + 1], ys[j + 1]) for i in range(cols)]
    return out


def bbox(a):
    s = a[..., 3] > 90
    ys, xs = np.where(s.sum(1) > 3)[0], np.where(s.sum(0) > 3)[0]
    return xs[0], ys[0], xs[-1] + 1, ys[-1] + 1


def sheet(path):
    im = Image.open(path).convert('RGB')
    im = im.resize((im.width * 2, im.height * 2), Image.LANCZOS)
    a, d = cut(im)
    cells = parts(a)
    boxes = [bbox(a[y0:y1, x0:x1]) for x0, y0, x1, y1 in cells]
    tall = np.median([boxes[i][3] - boxes[i][1] for i in (0, 1, 6)])
    k = CELL * TALL / tall
    A, D = Image.new('RGBA', (CELL * 4, CELL * 2)), Image.new('RGBA', (CELL * 4, CELL * 2))
    for i, ((x0, y0, x1, y1), b) in enumerate(zip(cells, boxes)):
        sub, belt = a[y0:y1, x0:x1], d[y0:y1, x0:x1]
        up = belt[..., 3].copy()
        ys, xs = np.where(up > 120)
        if len(xs):                                                         # diržo juosmuo (viršutinė jo dalis) - klubų vieta
            lim = ys.min() + (b[3] - b[1]) * .09
            hip = np.median(xs[ys < lim])
        else:
            hip = (b[0] + b[2]) / 2
        n = CELL / k
        left, topy = hip - HIP * n, b[3] - FOOT * n
        over = b[2] + n * .012 - (left + n)                                 # spyris ar uodega netelpa - langelis pastumiamas
        left += max(0, over)
        left -= max(0, left - (b[0] - n * .012))
        for src, dst in ((sub, A), (belt, D)):
            p = Image.fromarray(src, 'RGBA').convert('RGBa').transform((CELL, CELL), Image.AFFINE, (1 / k, 0, left, 0, 1 / k, topy), Image.BICUBIC).convert('RGBA')
            dst.paste(p, ((i % 4) * CELL, (i // 4) * CELL))
        if b[2] - b[0] > n:
            print('  per plati poza', os.path.basename(path), i + 1, round((b[2] - b[0]) / n, 2))
    return A, D


def save(im, name, q):
    im.save(os.path.join(OUT, name + '.webp'), quality=q, method=6, alpha_quality=90)


def write(key, A, D):
    save(A, key, 82)
    save(D, key + '-d', 70)
    small = (int(CELL * .02), int(CELL * .12), int(CELL * .88), int(CELL * .98))   # sąrašams: stovinti poza, apkirpta
    for im, s in ((A, '-m'), (D, '-m-d')):
        save(im.crop(small).resize((260, 260), Image.LANCZOS), key + s, 84)


PETS = {'1': ['foxcub', 'puppy', 'dragonling', 'phoenix'], '2': ['pandacub', 'kitten', 'owlet', 'tanuki'], '3': ['bunny', 'squirrel', 'hedgehog', 'bat'], '4': ['turtle', 'axolotl', 'crab']}
PC = 440


def pets(path, keys):
    """Gyvūnėlio lapas: 2 langeliai (ramus, šoka), skarelė - sluoksnis „-d“. Dydis suvienodinamas pagal ramią pozą, pėdos ant 0,95"""
    im = Image.open(path).convert('RGB')
    im = im.resize((im.width * 2, im.height * 2), Image.LANCZOS)
    a, d = cut(im)
    cells, c = parts(a, len(keys), 2), len(keys)
    for i, key in enumerate(keys):
        two = [cells[i], cells[i + c]]
        bs = [bbox(a[y0:y1, x0:x1]) for x0, y0, x1, y1 in two]
        w, h = bs[0][2] - bs[0][0], bs[0][3] - bs[0][1]
        k = PC * min(.92 / max(w, bs[1][2] - bs[1][0]), .88 / h, .84 / ((w * h) ** .5))
        A, D = Image.new('RGBA', (PC * 2, PC)), Image.new('RGBA', (PC * 2, PC))
        for j, ((x0, y0, x1, y1), b) in enumerate(zip(two, bs)):
            n = PC / k
            left, top = (b[0] + b[2]) / 2 - n / 2, b[3] - FOOT * n
            for src, dst in ((a, A), (d, D)):
                p = Image.fromarray(src[y0:y1, x0:x1], 'RGBA').convert('RGBa').transform((PC, PC), Image.AFFINE, (1 / k, 0, left, 0, 1 / k, top), Image.BICUBIC).convert('RGBA')
                dst.paste(p, (j * PC, 0))
        for im2, e in ((A, ''), (D, '-d')):
            im2.save(os.path.join(OUT, '..', 'gyvuneliai', key + e + '.webp'), quality=84, method=6, alpha_quality=90)
        print(key, end=' ')


if __name__ == '__main__':
    only = sys.argv[2:]
    for p in sorted(glob.glob(os.path.join(sys.argv[1], 'g-*.png'))):
        n = os.path.basename(p)[2:-4]
        if not only or 'g-' + n in only:
            pets(p, PETS[n])
    for p in sorted(glob.glob(os.path.join(sys.argv[1], 'v-*.png'))):
        key = os.path.basename(p)[2:-4]
        if not only or key in only:
            write(key, *sheet(p))
            print(key, os.path.getsize(os.path.join(OUT, key + '.webp')) // 1024, 'KB')
