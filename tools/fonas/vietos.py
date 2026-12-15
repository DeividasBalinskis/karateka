# Temų vietos (fonas svetainei, Budo ir Dojo): originalai → public_html/img/temos/
#   python tools/fonas/vietos.py <originalų aplankas> [temos…]
#   b-<tema>.png  gulsčias 3:2, vieta stovėti - viduryje, jos viršus ties 0,75 aukščio (pėdos - 0,80)   → vieta-<tema>.webp ir mažas vieta-<tema>-m.webp (temos pasirinkimui)
#   p-<tema>.png  stačias 2:3 telefonui, viršus ties 0,63 (pėdos - 0,67)                                → vieta-<tema>-s.webp; kol jo nėra - gulsčio vidurys
import os
import sys
import glob
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public_html', 'img', 'temos')
SRC, ONLY = sys.argv[1], sys.argv[2:]
for p in sorted(glob.glob(os.path.join(SRC, 'b-*.png'))):
    t = os.path.basename(p)[2:-4]
    if ONLY and t not in ONLY:
        continue
    w = Image.open(p).convert('RGB')
    w.save(os.path.join(OUT, f'vieta-{t}.webp'), quality=76, method=6)
    w.resize((240, 160), Image.LANCZOS).save(os.path.join(OUT, f'vieta-{t}-m.webp'), quality=80, method=6)
    s = os.path.join(SRC, f'p-{t}.png')
    if os.path.exists(s):
        s = Image.open(s).convert('RGB')
    else:
        h = w.height
        x = (w.width - h * 2 // 3) // 2
        s = w.crop((x, 0, x + h * 2 // 3, h)).resize((1024, 1536), Image.LANCZOS)
    s.save(os.path.join(OUT, f'vieta-{t}-s.webp'), quality=72, method=6)
    print(t, *[os.path.getsize(os.path.join(OUT, f'vieta-{t}{x}.webp')) // 1024 for x in ('', '-s', '-m')], 'KB')
