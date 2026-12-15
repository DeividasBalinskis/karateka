# Sudeda tušo kovotojus į vieną svetainės failą: drakonas-kaulai.js + tusas.js + tusas-gyvunai.js -> public_html/assets/game-tusas.js
# Prideda TUSAS.sprite() - kovotojas be popieriaus fono (stovi ant svetainės kalvos), su tikro diržo spalva. Paleisti: python tools/zaidimo-stilius/i-svetaine.py
import io, os, re
A = os.path.dirname(os.path.abspath(__file__))
rd = lambda n: io.open(os.path.join(A, n), encoding='utf-8').read()
kaulai, tusas, gyv = rd('drakonas-kaulai.js'), rd('tusas.js'), rd('tusas-gyvunai.js')

def vienas(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:80])
    return s.replace(a, b)

# Diržas: tikra nario diržo spalva (g.belt); šviesiam diržui - tušo kontūras, kad matytųsi ant popieriaus
tusas = vienas(tusas, "o = { col: g.p.red, light: D.shade(g.p.red, g.p.red[1] > '8' ? .18 : .1), dry: .05, seed: 91 };",
               "R = g.belt || g.p.red, o = { col: R, light: D.shade(R, R[1] > '8' ? .18 : .1), dry: .05, seed: 91 };")
tusas = vienas(tusas, "stroke(c, [b, a], flat(10), o); var k0 = mix(a, b, .15);",
               "if (g.belt) { c.save(); c.lineJoin = c.lineCap = 'round'; D.line(c, [b, a], 16, g.edge || g.p.ink); var q0 = mix(a, b, .15); D.line(c, cr([q0, [q0[0] + 8 + sw * .5, q0[1] + 17], [q0[0] + 4 + sw, q0[1] + 40]], 8), 11, g.edge || g.p.ink); D.line(c, cr([q0, [q0[0] + 19 + sw * .6, q0[1] + 13], [q0[0] + 27 + sw * 1.2, q0[1] + 32]], 8), 11, g.edge || g.p.ink); c.restore(); } stroke(c, [b, a], flat(10), o); var k0 = mix(a, b, .15);")
tusas = vienas(tusas, "D.dot(c, k0, 6, g.p.red);", "D.dot(c, k0, 6, R);")

SPRITE = r"""
  T.get = function (id) { return T.list.filter(function (x) { return x.id === id; })[0]; };
  /** Kovotojas be fono. k: 0 - stovi, 1 - technika. o: belt - diržo spalva, night - tamsi tema (šviesus tušas), splash 0..1 - raudona dėmė prie smūgio, ground - potėpis po kojomis. */
  T.sprite = function (cv, id, t, k, o) {
    o = o || {}; var it = T.get(id); if (!it) return; var px = cv.width, s = px / W, c = cv.getContext('2d'), g = build(it, t, k);
    if (o.night && !it.pal.night) { var q = {}, n; for (n in it.pal) q[n] = it.pal[n]; if (q.ink === BASE.ink) { q.ink = '#ECE6DA'; q.light = '#9E978A'; q.eye = '#15171C'; } g.p = q; }
    if (!o.night && it.pal.night) { var z = {}, m; for (m in it.pal) z[m] = it.pal[m]; z.ink = '#1D2A4D'; z.light = '#60709C'; z.eye = '#F2EADA'; g.p = z; }   // nakties drakonas šviesiame popieriuje - tamsiai mėlynas
    g.belt = o.belt || ''; if (g.belt) { var bl = D.rgb(g.belt); g.edge = bl[0] * .3 + bl[1] * .59 + bl[2] * .11 < 60 ? BASE.paper : BASE.ink; }
    var fg = layer[px] || (layer[px] = document.createElement('canvas')); if (fg.width !== px) fg.width = fg.height = px;
    var x = fg.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, px, px); x.setTransform(s, 0, 0, s, 0, 0); x.globalAlpha = 1; figure(x, g);
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, px, px); c.setTransform(s, 0, 0, s, 0, 0); c.globalAlpha = 1;
    var e = it.hitAt ? it.hitAt(g) : dist(g.J.lf, [g.J.lf[0], GROUND]) > 60 ? g.J.lf : g.J.lh;
    if (o.splash > 0) { c.save(); c.globalAlpha = 1; wash(c, Math.min(e[0] + 8, 322), e[1], 48 + 12 * o.splash, o.col || BASE.sun, 3, .13 * o.splash); c.restore(); }
    if (o.ground !== false) { c.globalAlpha = .85; stroke(c, [[66, 358], [150, 355], [250, 359], [338, 356]], press(1, 5, .5), { col: g.p.ink, light: g.p.light, seed: 90, dry: .9 }); c.globalAlpha = 1; }
    if (it.ghost) it.ghost(c, g, fg); c.drawImage(fg, 0, 0, W, W);
    if (k > .05) for (var i = 0; i < 24; i++) D.dot(c, [e[0] + 16 + rnd(i) * 52 * k, e[1] + (rnd(i + 20) - .5) * 60], k * (.6 + Math.pow(rnd(i + 40), 2) * 3.6), g.p.ink);
  };
})();"""
i = tusas.rindex('})();')
tusas = tusas[:i].rstrip('\n') + SPRITE + '\n'
out = ("/* Tušo kovotojai (20). Failas sudedamas automatiškai: tools/zaidimo-stilius/i-svetaine.py - čia ranka nekeisti. */\n"
       + kaulai.strip() + '\n' + tusas.strip() + '\n' + gyv.strip() + '\n')
p = os.path.join(A, '..', '..', 'public_html', 'assets', 'game-tusas.js')
io.open(p, 'w', encoding='utf-8', newline='\n').write(out)
print('game-tusas.js', len(out) // 1024, 'KB')
