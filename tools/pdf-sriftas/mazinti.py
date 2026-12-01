"""Sąskaitų PDF šriftas (app/pdf.php): iš DejaVu Sans TTF paliekamos tik reikalingos raidės (lotynų, lietuvių ir kt. Latin Extended-A,
kirilica, €, kabutės, brūkšniai) - failas tampa ~10 kartų mažesnis. Šalia sukuriamas PHP failas su raidžių numeriais ir pločiais.
Paleidimas (be papildomų bibliotekų):  python tools/pdf-sriftas/mazinti.py C:/Windows/Fonts/DejaVuSans.ttf public_html/app/fonts/dejavu-sans
                                       python tools/pdf-sriftas/mazinti.py C:/Windows/Fonts/DejaVuSans-Bold.ttf public_html/app/fonts/dejavu-sans-bold
DejaVu šriftų licencija leidžia juos platinti ir keisti (pavadinime negali būti „Bitstream“ ar „Vera“) - tekstas: public_html/app/fonts/LICENSE-DejaVu.txt."""
import struct
import sys

CHARS = (list(range(0x20, 0x7F)) + list(range(0xA0, 0x180)) + list(range(0x400, 0x460))
         + [0x2013, 0x2014, 0x2018, 0x2019, 0x201A, 0x201C, 0x201D, 0x201E, 0x2022, 0x2026, 0x20AC, 0x2116, 0x2212, 0x2713, 0x00D7, 0x2192, 0x2190])
KEEP = ['head', 'hhea', 'maxp', 'OS/2', 'name', 'cvt ', 'fpgm', 'prep', 'gasp']


def u16(b, o): return struct.unpack_from('>H', b, o)[0]
def i16(b, o): return struct.unpack_from('>h', b, o)[0]
def u32(b, o): return struct.unpack_from('>I', b, o)[0]


def checksum(data):
    data += b'\0' * (-len(data) % 4)
    return sum(struct.unpack('>%dI' % (len(data) // 4), data)) & 0xFFFFFFFF


def read_tables(f):
    n = u16(f, 4)
    t = {}
    for i in range(n):
        tag, _, off, ln = struct.unpack_from('>4sIII', f, 12 + 16 * i)
        t[tag.decode('latin-1')] = f[off:off + ln]
    return t


def cmap_map(cmap):
    best = None
    for i in range(u16(cmap, 2)):
        pid, eid, off = struct.unpack_from('>HHI', cmap, 4 + 8 * i)
        fmt = u16(cmap, off)
        if pid == 3 and eid in (1, 10) and fmt in (4, 12):
            if best is None or fmt == 12:
                best = (fmt, off)
    fmt, off = best
    m = {}
    if fmt == 12:
        for g in range(u32(cmap, off + 12)):
            s, e, gid = struct.unpack_from('>III', cmap, off + 16 + 12 * g)
            for c in range(s, e + 1):
                m[c] = gid + c - s
        return m
    seg = u16(cmap, off + 6) // 2
    ends = off + 14
    starts = ends + 2 * seg + 2
    deltas = starts + 2 * seg
    ranges = deltas + 2 * seg
    for s in range(seg):
        e, st, d, ro = u16(cmap, ends + 2 * s), u16(cmap, starts + 2 * s), i16(cmap, deltas + 2 * s), u16(cmap, ranges + 2 * s)
        for c in range(st, e + 1):
            if c == 0xFFFF:
                continue
            if ro == 0:
                g = (c + d) & 0xFFFF
            else:
                g = u16(cmap, ranges + 2 * s + ro + 2 * (c - st))
                g = (g + d) & 0xFFFF if g else 0
            if g:
                m[c] = g
    return m


def glyph_data(t, gid, long_loca):
    loca, glyf = t['loca'], t['glyf']
    if long_loca:
        a, b = u32(loca, 4 * gid), u32(loca, 4 * gid + 4)
    else:
        a, b = 2 * u16(loca, 2 * gid), 2 * u16(loca, 2 * gid + 2)
    return glyf[a:b]


def components(g):
    """Sudėtinės raidės (pvz. ą = a + nosinė) dalys: [(baito vieta, glyph id)]"""
    out = []
    if len(g) < 10 or i16(g, 0) >= 0:
        return out
    o = 10
    while True:
        flags, gid = u16(g, o), u16(g, o + 2)
        out.append((o + 2, gid))
        o += 4 + (4 if flags & 1 else 2)
        o += 2 if flags & 8 else 4 if flags & 0x40 else 8 if flags & 0x80 else 0
        if not flags & 0x20:
            return out


def main(src, dst):
    f = open(src, 'rb').read()
    t = read_tables(f)
    upm = u16(t['head'], 18)
    long_loca = i16(t['head'], 50) == 1
    nmetrics = u16(t['hhea'], 34)
    hmtx = t['hmtx']

    def adv(g):
        return u16(hmtx, 4 * min(g, nmetrics - 1))

    def lsb(g):
        return i16(hmtx, 4 * g + 2) if g < nmetrics else i16(hmtx, 4 * nmetrics + 2 * (g - nmetrics))

    cm = cmap_map(t['cmap'])
    chars = [c for c in CHARS if c in cm]
    old = {0}
    todo = [cm[c] for c in chars]
    while todo:
        g = todo.pop()
        if g in old:
            continue
        old.add(g)
        todo += [x for _, x in components(glyph_data(t, g, long_loca))]
    order = sorted(old)
    new = {g: i for i, g in enumerate(order)}
    # glyf + loca (ilgas formatas)
    glyf, loca = b'', []
    for g in order:
        d = bytearray(glyph_data(t, g, long_loca))
        for pos, x in components(bytes(d)):
            struct.pack_into('>H', d, pos, new[x])
        loca.append(len(glyf))
        glyf += bytes(d) + b'\0' * (-len(d) % 4)
    loca.append(len(glyf))
    n = len(order)
    tables = {k: t[k] for k in KEEP if k in t}
    head = bytearray(t['head'])
    struct.pack_into('>I', head, 8, 0)
    struct.pack_into('>h', head, 50, 1)
    tables['head'] = bytes(head)
    hhea = bytearray(t['hhea'])
    struct.pack_into('>H', hhea, 34, n)
    tables['hhea'] = bytes(hhea)
    maxp = bytearray(t['maxp'])
    struct.pack_into('>H', maxp, 4, n)
    tables['maxp'] = bytes(maxp)
    tables['hmtx'] = b''.join(struct.pack('>Hh', adv(g), lsb(g)) for g in order)
    tables['loca'] = b''.join(struct.pack('>I', x) for x in loca)
    tables['glyf'] = glyf
    tables['post'] = struct.pack('>IIhhIIIII', 0x00030000, 0, -130, 90, 0, 0, 0, 0, 0)
    # cmap: 3,1 formatas 4 - kiekvienam simboliui atskiras segmentas (simbolių nedaug)
    segs = [(c, c, new[cm[c]]) for c in chars] + [(0xFFFF, 0xFFFF, None)]
    sc = len(segs)
    es = b''.join(struct.pack('>H', e) for _, e, _ in segs)
    ss = b''.join(struct.pack('>H', s) for s, _, _ in segs)
    ds = b''.join(struct.pack('>H', ((g - s) & 0xFFFF) if g is not None else 1) for s, _, g in segs)
    ros = b'\0\0' * sc
    sr = 2 * 2 ** (sc.bit_length() - 1)
    sub = struct.pack('>HHHHHHH', 4, 0, 0, 2 * sc, sr, sc.bit_length() - 1, 2 * sc - sr) + es + b'\0\0' + ss + ds + ros
    sub = sub[:2] + struct.pack('>H', len(sub)) + sub[4:]
    tables['cmap'] = struct.pack('>HHHHI', 0, 1, 3, 1, 12) + sub
    # Failas
    tags = sorted(tables)
    nt = len(tags)
    es_ = 2 ** (nt.bit_length() - 1)
    out = struct.pack('>IHHHH', 0x00010000, nt, es_ * 16, nt.bit_length() - 1, nt * 16 - es_ * 16)
    off = 12 + 16 * nt
    body = b''
    for tag in tags:
        d = tables[tag]
        out += struct.pack('>4sIII', tag.encode('latin-1'), checksum(d), off + len(body), len(d))
        body += d + b'\0' * (-len(d) % 4)
    font = bytearray(out + body)
    adj = (0xB1B0AFBA - checksum(bytes(font))) & 0xFFFFFFFF
    hoff = off + sum(len(tables[x]) + (-len(tables[x]) % 4) for x in tags[:tags.index('head')])
    struct.pack_into('>I', font, hoff + 8, adj)
    open(dst + '.ttf', 'wb').write(bytes(font))
    # PHP: simbolis => [glyph id, plotis tūkstantosiomis em], šrifto matmenys
    k = 1000 / upm
    h, os2 = t['head'], t.get('OS/2', b'')
    bbox = [round(i16(h, 36 + 2 * i) * k) for i in range(4)]
    asc, desc = round(i16(t['hhea'], 4) * k), round(i16(t['hhea'], 6) * k)
    cap = round(i16(os2, 88) * k) if len(os2) >= 90 else asc
    name = 'DejaVuSans-Bold' if 'Bold' in src else 'DejaVuSans'
    lines = ['<?php', '// Sugeneruota: tools/pdf-sriftas/mazinti.py (nekeisti ranka). Simbolis => [glyph id, plotis 1/1000 em].',
             "return ['name' => '%s', 'ascent' => %d, 'descent' => %d, 'cap' => %d, 'bbox' => [%s], 'missing' => %d," % (name, asc, desc, cap, ', '.join(map(str, bbox)), round(adv(0) * k)),
             "    'map' => ["]
    row = []
    for c in chars:
        row.append('%d => [%d, %d]' % (c, new[cm[c]], round(adv(cm[c]) * k)))
        if len(row) == 8:
            lines.append('        ' + ', '.join(row) + ',')
            row = []
    if row:
        lines.append('        ' + ', '.join(row) + ',')
    lines += ['    ],', '];', '']
    open(dst + '.php', 'w', encoding='utf-8', newline='\n').write('\n'.join(lines))
    print(dst, 'glyphs', n, 'chars', len(chars), 'bytes', len(font))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
