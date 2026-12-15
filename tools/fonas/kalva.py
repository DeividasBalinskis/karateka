"""Svetainės fonas „Kalva“: vienas tušo piešinys (kalva-originalas.webp) -> ta pati kalva skirtingais metų laikais ir naktį.

Iš lygaus popieriaus iškerpamas tušas (juoda) ir dažai (raudona), todėl spalvas galima keisti, o piešinys lieka tas pats.
Rezultatas: public_html/img/temos/kalva-<variantas>.webp (permatomas, po 64-85 KB; naršyklė parsisiunčia tik pasirinktą).
Paleisti iš projekto šaknies:  python tools/fonas/kalva.py      (reikia Pillow ir numpy)
"""
import os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'public_html', 'img', 'temos')
hexrgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)

# variantas: (tušas, žiedai / lapai, saulė ar mėnulis, kiek žiedų lieka 0..1)
VARIANTS = {
    'pavasaris': ('#17130F', '#D2483A', '#D2483A', 1.0),   # numatytasis „Šviesi“: tušas ir viena raudona
    'sakura':    ('#2A1A20', '#D4547F', '#D2483A', 1.0),
    'vasara':    ('#16190F', '#5C8A3A', '#D08A24', 1.0),
    'ruduo':     ('#1E140C', '#C2541A', '#B8401C', 1.0),
    'ziema':     ('#1C2730', '#9DB4C4', '#8FA6B6', 0.35),
    'naktis':    ('#E9E4D8', '#D9604F', '#D9A93F', 1.0),   # balta kreida ant tamsaus popieriaus, auksinis mėnulis
}


def layers(im):
    """Kiek kiekviename taške juodo tušo (k) ir raudonų dažų (r): popierius - k*(popierius-juoda) - r*(popierius-raudona)"""
    px = np.asarray(im.convert('RGB'), float)
    paper = np.median(px.reshape(-1, 3), axis=0)
    a, b = paper - hexrgb('#14110E'), paper - hexrgb('#D8503F')
    d = paper - px
    aa, bb, ab = a @ a, b @ b, a @ b
    da, db = d @ a, d @ b
    det = aa * bb - ab * ab
    k, r = (da * bb - db * ab) / det, (db * aa - da * ab) / det
    k, r = np.where(r < 0, da / aa, k), np.where(k < 0, db / bb, r)
    cut = lambda v: np.clip((np.clip(v, 0, 1) - 0.035) / 0.93, 0, 1)   # popieriaus grūdėtumas - lauk
    return cut(k), cut(r)


def main():
    im = Image.open(os.path.join(HERE, 'kalva-originalas.webp'))
    k, r = layers(im)
    h, w = k.shape
    x = np.arange(w)[None, :] / w
    sun = np.broadcast_to(x > 0.78, k.shape)
    rng = np.random.default_rng(7)
    for name, (ink, leaf, orb, keep) in VARIANTS.items():
        rr = r.copy()
        if keep < 1:   # žiema: lieka tik dalis - dėmėmis, ne pilka migla
            spots = np.asarray(Image.fromarray((rng.random((h // 7, w // 7)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC), float) / 255
            rr = np.where(sun, rr * 0.8, rr * (spots < keep))
        tot = np.clip(k + rr, 1e-6, None)
        col = (k[..., None] * hexrgb(ink) + rr[..., None] * np.where(sun[..., None], hexrgb(orb), hexrgb(leaf))) / tot[..., None]
        alpha = np.clip(k + rr, 0, 1)
        col[alpha == 0] = hexrgb(ink)
        rgba = np.dstack([col, alpha * 255]).round().astype('uint8')
        path = os.path.join(OUT, f'kalva-{name}.webp')
        Image.fromarray(rgba, 'RGBA').save(path, quality=40, alpha_quality=34, method=6)
        print(f'{name:10} {os.path.getsize(path) / 1024:5.0f} KB')


if __name__ == '__main__':
    main()
