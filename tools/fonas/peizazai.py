"""Kitų temų fonai: kalnai, jūra, kopos, dojo salė, pašvaistė, kosmosas, vulkanas - tas pats tušas ir ta pati ranka kaip „Kalva“.

Iš lygaus popieriaus iškerpamas tušas ir raudoni dažai (kalva.py), tamsioms temoms tušas tampa balta kreida.
Paleisti iš projekto šaknies:  python tools/fonas/peizazai.py      (originalai - peizazai/<vardas>.webp)
"""
import os
import numpy as np
from PIL import Image
from kalva import HERE, OUT, layers, hexrgb

# vardas: (tušas, dažai)
SCENES = {
    'kalnai':    ('#16202B', '#C2483A'),
    'jura':      ('#12303F', '#D2603A'),
    'kopos':     ('#2A1E12', '#D07A2C'),
    'dojo':      ('#1C1510', '#C8402F'),
    'pasvaiste': ('#DCE9E6', '#4FC79B'),
    'kosmosas':  ('#E4E2F2', '#F2A541'),
    'vulkanas':  ('#EFE2DA', '#F0603A'),
}

if __name__ == '__main__':
    for name, (ink, paint) in SCENES.items():
        k, r = layers(Image.open(os.path.join(HERE, 'peizazai', name + '.webp')))
        tot = np.clip(k + r, 1e-6, None)
        alpha = np.clip(k + r, 0, 1)
        col = (k[..., None] * hexrgb(ink) + r[..., None] * hexrgb(paint)) / tot[..., None]
        col[alpha == 0] = hexrgb(ink)
        path = os.path.join(OUT, f'tusas-{name}.webp')
        Image.fromarray(np.dstack([col, alpha * 255]).round().astype('uint8'), 'RGBA').save(path, quality=40, alpha_quality=34, method=6)
        print(f'{name:10} {os.path.getsize(path) / 1024:5.0f} KB')
