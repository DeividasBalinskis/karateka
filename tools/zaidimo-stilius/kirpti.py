# Dojo paveikslėliai: veikėjai (3 pozos), gyvūnėliai ir kortos iš originalų → public_html/img/zaidimas/
#   python tools/zaidimo-stilius/kirpti.py <originalų aplankas> [tik šie: v-kitsune g-crab k-ugnis …]
# Originalai (PNG):  v-<raktas>-1|2|3.png  veikėjas: stovi, smūgiuoja, spiria (fonas grynai žalias arba mėlynas, diržas - ryškiai rožinis)
#                    g-<raktas>.png        gyvūnėlis (skarelė - ryškiai rožinė)
#                    k-<tipas>-<1..5>.png  lapas su keturiomis kortomis 2 x 2
# Rožinė dalis (diržas, skarelė) išsaugoma atskirai pilka - „<vardas>-d.webp“, svetainė ją nudažo vaiko diržo ar tipo spalva.
import os
import sys
import glob
import numpy as np
from PIL import Image, ImageFilter

SRC = sys.argv[1]
ONLY = sys.argv[2:]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public_html', 'img', 'zaidimas')
SIZE = {'v': 720, 'g': 420}


def cut(path):
    """Fonas → skaidrus, be spalvoto krašto; diržas → atskiras pilkas sluoksnis"""
    im = np.asarray(Image.open(path).convert('RGB')).astype(float)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    corner = im[:12, :12].reshape(-1, 3).mean(0)
    green = corner[1] > corner[2]
    key = (g - np.maximum(r, b)) if green else (b - np.maximum(r, g))      # kiek pikselis yra fono spalvos
    full = np.percentile(key[:30], 50)
    a = np.clip(1 - (key - full * .16) / (full * .62), 0, 1)
    a[key > full * .78] = 0
    # fono spalvos atspindys kraštuose
    spill = np.clip(key, 0, None)
    im2 = im.copy()
    ch = 1 if green else 2
    im2[..., ch] = im[..., ch] - spill
    # pusiau skaidrūs krašto taškai: grąžinama tikroji spalva (fonas atimamas)
    bgc = corner
    m = (a > .02) & (a < .98)
    for c in range(3):
        x = im[..., c]
        im2[..., c][m] = np.clip((x[m] - bgc[c] * (1 - a[m])) / a[m], 0, 255)
    k2 = (im2[..., 1] - np.maximum(im2[..., 0], im2[..., 2])) if green else (im2[..., 2] - np.maximum(im2[..., 0], im2[..., 1]))
    lim = 0 if green else 26                                                # mėlynas fonas: šalti šešėliai ant kimono lieka
    edge = np.asarray(Image.fromarray((a * 255).astype('uint8')).filter(ImageFilter.MinFilter(7))).astype(float) / 255 < .98
    fix = (k2 > lim) & (edge | green)
    im2[..., ch][fix] -= (k2 - lim)[fix]
    # diržas: raudona ir mėlyna daug stipresnės už žalią
    r, g, b = im2[..., 0], im2[..., 1], im2[..., 2]
    ex = (np.minimum(r, b) - g) * (a > .1)
    strong = (ex > 70) & (np.abs(r - b) < 120)
    near = np.asarray(Image.fromarray((strong * 255).astype('uint8')).resize((strong.shape[1] // 4, strong.shape[0] // 4)).filter(ImageFilter.MaxFilter(21)).resize((strong.shape[1], strong.shape[0]))) > 60
    mg = np.clip((ex - 14) / 34, 0, 1) * (np.abs(r - b) < 120) * near         # tik ten, kur tikrai yra diržas: ir išblukę potėpio galai
    lum = np.maximum(r, b) / 255 * .72 + g / 255 * .28
    solid = mg > .9
    top = np.percentile(lum[solid], 80) if solid.any() else 1
    lum = np.clip(lum / top, 0, 1) * 235
    tint = near & (mg < 1) & (ex > 4)                                      # rožinis atspindys ant kimono šalia diržo
    for c in (0, 2):
        im2[..., c][tint] -= (ex - 4)[tint] * .9
    base = im2.copy()
    grey = im2.mean(2)
    for c in range(3):                                                      # po diržu - neutrali spalva, kad krašte nesimatytų rožinės
        base[..., c] = np.where(mg > 0, grey * mg + im2[..., c] * (1 - mg), im2[..., c])
    return np.dstack([base.clip(0, 255), a * 255]).astype('uint8'), np.dstack([lum, lum, lum, a * mg * 255]).clip(0, 255).astype('uint8')


def box(a):
    ys, xs = np.where(a[..., 3] > 40)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def place(layers, size, ref=None):
    """Visos pozos - to paties dydžio drobėje: pėdos ant tos pačios linijos, mastelis pagal stovėseną"""
    out = []
    bs = [box(a) for a, _ in layers]
    ref = ref or max(max(b[2] - b[0], b[3] - b[1]) for b in bs)
    n = int(ref * 1.05)
    anchor = bs[0][0] + (bs[0][2] - bs[0][0]) // 2
    for (a, d), b in zip(layers, bs):
        pair = []
        for x in (a, d):
            im = Image.fromarray(x, 'RGBA')
            o = Image.new('RGBA', (n, n), (0, 0, 0, 0))
            left = min(max(anchor - n // 2, b[2] - n), b[0]) if b[2] - b[0] <= n else b[0]
            o.paste(im.crop((left, b[3] + int(n * .01) - n, left + n, b[3] + int(n * .01))), (0, 0))
            pair.append(o.resize((size, size), Image.LANCZOS))
        out.append(pair)
    return out


def save(im, name, q=84):
    p = os.path.join(OUT, name + '.webp')
    os.makedirs(os.path.dirname(p), exist_ok=True)
    im.save(p, quality=q, method=6)


def cards(path, typ, sheet):
    im = np.asarray(Image.open(path).convert('RGB')).astype(int)
    white = im.min(2) > 244
    H, W = white.shape

    def span(v, lo, hi):                                                    # vidurinis baltas tarpas
        i = [k for k in range(lo, hi) if v[k] > .9]
        return min(i), max(i)
    cx, cy = span(white.mean(0), int(W * .44), int(W * .56)), span(white.mean(1), int(H * .44), int(H * .56))
    for k in range(4):
        x0, x1 = ((0, cx[0]), (cx[1] + 1, W))[k % 2]
        y0, y1 = ((0, cy[0]), (cy[1] + 1, H))[k // 2]
        w = white[y0:y1, x0:x1]
        xs, ys = np.where(w.mean(0) < .85)[0], np.where(w.mean(1) < .85)[0]
        c = Image.fromarray(im[y0 + ys.min() + 4:y0 + ys.max() - 3, x0 + xs.min() + 4:x0 + xs.max() - 3].astype('uint8'))
        n = min(c.size)                                                     # kvadratas iš vidurio
        c = c.crop(((c.width - n) // 2, (c.height - n) // 2, (c.width - n) // 2 + n, (c.height - n) // 2 + n))
        save(c.resize((400, 400), Image.LANCZOS), f'kortos/{typ}-{(sheet - 1) * 4 + k + 1}', 78)


def files(mask):
    fs = sorted(glob.glob(os.path.join(SRC, mask)))
    return [f for f in fs if not ONLY or any(os.path.basename(f).startswith(o) for o in ONLY)]


if __name__ == '__main__':
    n = 0
    for p in files('v-*-1.png'):
        key = os.path.basename(p)[2:-6]
        for pose, (a, d) in enumerate(place([cut(p[:-5] + f'{i}.png') for i in (1, 2, 3)], SIZE['v']), 1):
            save(a, f'veikejai/{key}-{pose}')
            save(d, f'veikejai/{key}-{pose}-d')
            if pose == 1:                                                   # mažas - sąrašams ir knygai
                save(a.resize((260, 260), Image.LANCZOS), f'veikejai/{key}-m')
                save(d.resize((260, 260), Image.LANCZOS), f'veikejai/{key}-m-d')
        n += 1
    for p in files('g-*.png'):
        key = os.path.basename(p)[2:-4]
        (a, d), = place([cut(p)], SIZE['g'])
        save(a, f'gyvuneliai/{key}')
        save(d, f'gyvuneliai/{key}-d')
        n += 1
    for p in files('k-*.png'):
        _, typ, sh = os.path.basename(p)[:-4].split('-')
        cards(p, typ, int(sh))
        n += 1
    print(n)
