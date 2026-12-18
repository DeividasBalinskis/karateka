// Kovotojų judesiai (2026-12-18): smūgis, spyris, blokas, gautas smūgis ir glostymas - piešti kadrai (2D), o plaukai, uodegos ir diržo galai - gyvi.
// Lapai: img/zaidimas/ink-shadow/actions/cels/Kxx-strike|kick|calm.webp (4 × 2 kadrai). motion.json kiekvienam kovotojui: kadrų taškai (anchors),
// paruoštos gyvos sruogos (parts - jau perkeltos ir prisegtos) ir kiekvieno kadro tvirtinimo taškai scenoje (frames: galva, diržas, klubai, liemuo, ranka, veidas,
// galvos posūkis ir sruogų pataisos, kad šaknis liktų ant piešinio). Sruogas piešia tas pats gyvų plaukų variklis kaip namie (KaratekaLiving.Strands)
// su kovotojo gyvų duomenų tekstūra (assets/Kxx-idle-atlas.webp). K20 šešias uodegas piešia atskirai (fan) iš savo gyvų duomenų (assets/K20-idle.json).
// load(nr, lapai, gyvi) - tik reikiamam kovotojui; keep({nr: 1}) - kitus atiduoda. Be WebGL ar trūkstant failo - būsena 3: žaidimas rodo seną judesį.
// draw(ctx, o) piešia sceną W × H (scenos px): pėdos ties (PX, FLOOR), o.k - drobės px vienam scenos px, o.facing - kryptis. Grąžina rodomo kadro vardą arba false.
(function () {
  'use strict';
  var W = 824, H = 502, FLOOR = 459, PX = 397, CELL = 444, T0 = 0;   // tikros sekundės (performance.now() / 1000) - tas pats laikrodis, kaip gyvo sluoksnio sruogų
  var clamp = function (v, n) { return Math.max(-n, Math.min(n, v)); }, sat = function (x) { return Math.min(1, Math.max(0, x)); }, smooth = function (x) { x = sat(x); return x * x * (3 - 2 * x); };
  // [ūgis scenoje, pirštų galai glostant c3 ir c4 (scenos px nuo pėdų: į priekį, aukštyn), sėdinčiųjų lapo mastelis]
  var CFG = {
    K01: [361, [[162, 90], [160, 39]], 1], K02: [345, [[174, 79], [171, 46]], 1], K03: [346, [[166, 59], [152, 37]], 1], K04: [367, [[197, 101], [192, 44]], 1],
    K05: [318, [[147, 50], [163, 39]], 1], K06: [344, [[194, 115], [183, 49]], 1], K07: [373, [[144, 65], [142, 43]], 1], K08: [285, [[148, 106], [168, 38]], .97],
    K09: [350, [[144, 75], [143, 67]], 1], K11: [356, [[180, 95], [158, 62]], 1], K12: [350, [[173, 65], [178, 39]], 1], K13: [359, [[138, 70], [140, 58]], 1],
    K14: [345, [[175, 53], [185, 39]], .94], K15: [337, [[165, 90], [165, 47]], 1], K16: [329, [[179, 110], [187, 77]], 1], K17: [369, [[139, 74], [145, 52]], .94],
    K18: [374, [[167, 99], [166, 40]], 1], K19: [362, [[174, 61], [178, 42]], 1], K20: [347, [[133, 102], [161, 71]], .985], K21: [368, [[193, 100], [176, 41]], 1],
    K22: [347, [[155, 79], [153, 50]], 1.03], K23: [348, [[177, 93], [152, 54]], 1], K24: [350, [[180, 83], [176, 56]], 1], K26: [339, [[142, 80], [138, 55]], 1],
    K27: [369, [[152, 120], [147, 70]], 1.03], K28: [362, [[166, 95], [184, 74]], .92], K29: [283, [[167, 111], [169, 33]], 1.04], K30: [353, [[160, 86], [161, 62]], 1],
    K31: [308, [[147, 114], [149, 33]], .99], K32: [357, [[182, 101], [171, 60]], 1.02], K34: [355, [[180, 86], [175, 38]], 1], K35: [374, [[159, 100], [165, 63]], 1],
    K36: [366, [[181, 80], [188, 51]], 1], K37: [352, [[173, 77], [171, 63]], 1]
  };
  // Kadrų eilė judesiui: [kadras, nuo kurios fazės]. Smūgis ir spyris pataiko ties .4 (žaidimas tą akimirką sulygina - A.land). Glostymas - visa seka 2730 ms, ranka paliečia ties 760 ms
  var SEQ = {
    punch: [['s0', 0], ['s1', .08], ['s2', .31], ['s3', .40], ['s2', .64], ['s4', .70], ['s0', .80]],
    kick: [['k0', 0], ['k1', .05], ['k2', .14], ['k3', .22], ['k4', .34], ['k5', .40], ['k4', .62], ['k6', .67], ['k2', .74], ['k1', .80], ['k7', .86], ['s0', .93]],
    block: [['s5', 0], ['s6', .20], ['s5', .80], ['s0', .90]],
    hit: [['s7', 0], ['s1', .64], ['s0', .82]],
    pet: [['c0', 0], ['c1', .0586], ['c2', .1209], ['c3', .2784], ['c4', .3736], ['c3', .4487], ['c4', .5293], ['c3', .6062], ['c2', .6722], ['c1', .8791], ['c0', .9414]],
    rest: [['s0', 0]], calm: [['c0', 0]], med: [['c2', 0]], sleep: [['c7', 0]]   // ramybė tarp judesių: kovoje ir treniruojantis - kovos stovėsena, namie (kuriems nurodyta) - ramus kadras
  };
  // Galvos liepsnos sruogos (išmatuota, palyginus tikrus spyrius): [ilgis, plotis] - kiek kartų. Ilgis - nuo šaknies (šaknis lieka vietoje).
  // Taikoma vieną kartą įkeliant, tik šio kovotojo sruogų kopijoms (motion.json duomenys nekeičiami, todėl vėl įkėlus nesikaupia)
  var FLAME = {
    K01: [1.59, 2.1], K03: [1.12, 1.42], K04: [1.68, 2.38], K05: [1.28, 1.8], K11: [1.23, 1.62], K12: [1.43, 1.51], K13: [1.12, 1.38], K14: [1.16, 1.38], K16: [1.12, 1.25],
    K19: [1.32, 1.56], K21: [1.22, 1.42], K23: [1.24, 1.48], K24: [1.12, 1.34], K26: [1.15, 1.3], K27: [1.28, 1.68], K30: [1.3, 1.49], K32: [1.53, 1.87], K35: [1.16, 1.4]
  };
  function flame(s, fl) {
    if (!fl || s.anchor !== 'head' || s.kind !== 'flame' || !Array.isArray(s.pts) || !s.pts.length) return s;
    var x = s.pts[0][0], y = s.pts[0][1];
    s.pts = s.pts.map(function (p) { return [x + (p[0] - x) * fl[0], y + (p[1] - y) * fl[0]]; });
    s.len *= fl[0]; s.w0 *= fl[1]; s.w1 *= fl[1]; s.burn = .52; s.drag = .00037; return s;
  }
  // K24 sruogos perdažomos drobės filtru (kaip studijoje). Kur filtro nėra (senesnis Safari), K24 lieka senas judesys - ne kitos spalvos sruogos
  var HUE = 'hue-rotate(159deg) saturate(1.7)', FILTER = (function () { try { var c = document.createElement('canvas').getContext('2d'); if (!c || !('filter' in c)) return false; c.filter = HUE; return c.filter !== 'none' && c.filter !== ''; } catch (e) { return false; } })();

  // Uodegos mostas (kaip K25): iš anksto suskaičiuotos eilutės, tarp jų - tiesiškai
  var BANK = new Map();
  function swing(t, k) { var lag = t - k * .62, a = .21 + .55 * smooth(k * 2.35); return a * (.84 * Math.sin(2.42 * lag - 4.1 * k + .45) + .20 * Math.sin(3.2 * lag - 6.1 * k + 2.7)) + .14 * Math.sin(5.236 * lag - 1.2 * k) * (.9 - .42 * k); }
  function row(index) { var r = BANK.get(index); if (!r) { r = new Float32Array(43); for (var j = 0; j < 43; j++) r[j] = swing(index / 30, j / 42); BANK.set(index, r); if (BANK.size > 130) BANK.delete(BANK.keys().next().value); } return r; }
  function tick(t, i, n) {
    var frame = t * 30, b = Math.floor(frame), u = (i - .5) / n * 42, l = Math.floor(u);
    var read = function (x) { var r = row(x); return r[l] + (r[l + 1] - r[l]) * (u - l); }, a = read(b);
    return a + (read(b + 1) - a) * (frame - b);
  }

  var Ink = null;
  function inkClass() {   // tas pats variklis, tik uodega mosuoja, niekas nelenda po žeme, o šaknis kiekviename kadre pataisoma
    if (Ink) return Ink; var L = window.KaratekaLiving; if (!L || !L.Strands || !L.KIND) throw Error('Strands unavailable');
    var wind = L.wind;
    Ink = class extends L.Strands {
      chain(s, t, at, power) {
        var fix = this.adj && s._i != null && this.adj[s._i];   // šio kadro pataisa (motion.json frames[].adjustments): visas taškas pastumiamas prieš skaičiuojant
        if (fix) { var at0 = at; at = function (q) { var a = at0(q); return { x: a.x + fix[0], y: a.y + fix[1], r: a.r }; }; }
        if (!s.transfer) { var pts = super.chain(s, t, at, power); if (s.kind === 'cloth' || s.anchor === 'hip' || s.anchor === 'face') this.floor(pts); return pts; }
        var a = at(t), p = s.pts, n = p.length - 1, out = [[a.x + p[0][0], a.y + p[0][1]]], seg = s.len / n;
        for (var i = 1; i <= n; i++) {
          var k = (i - .5) / n, v = at(t - k * .54), u = at(t - k * .54 - .06), prev = out[out.length - 1];
          var ang = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]) + s.transfer * tick(t + s.phase * .44, i, n) + .18 * wind(t - .55 * k, power) * k + .00125 * clamp((v.y - u.y) / .06, 180) * k - .00036 * clamp((v.x - u.x) / .06, 280) * k;
          out.push([prev[0] + seg * Math.cos(ang), prev[1] + seg * Math.sin(ang)]);
        }
        this.floor(out); return out;
      }
      floor(q) {
        var ox = q[0][0], oy = q[0][1], dir = Math.sign(q[q.length - 1][0] - ox) || -1;
        for (var i = 1; i < q.length; i++) {
          var p = q[i], x = p[0], y = p[1], dx = x - ox, dy = y - oy, v = q[i - 1], len = Math.hypot(dx, dy), f = smooth((v[1] - FLOOR + 39) / 33);
          if (dy > 0 && f > 0) { var a = Math.atan2(dy, Math.abs(dx)); a = a * (1 - f) - f * .07; dx = dir * len * Math.cos(a); dy = len * Math.sin(a); }
          p[0] = v[0] + dx; p[1] = v[1] + dy; ox = x; oy = y;
        }
      }
      ribbon(pts, s, from, to, fade) {   // gyvi duomenys žiūri į kairę: juostos piešinys apverčiamas
        var v = super.ribbon(pts, s, from, to, fade); if (s.flipV) for (var i = 3; i < v.length; i += 5) v[i] = 1 - v[i]; return v;
      }
    };
    return Ink;
  }

  var glc = null, gl = null;
  function ensureGL() {
    if (gl && !gl.isContextLost()) return gl;
    glc = document.createElement('canvas'); glc.width = glc.height = 1;
    gl = glc.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, depth: false, stencil: false });
    if (!gl) { glc = null; throw Error('WebGL unavailable'); }
    return gl;
  }
  var url = function (base, file) { var p = String(base || './').split('?'); return p[0].replace(/\/?$/, '/') + file + (p[1] ? '?' + p[1] : ''); };
  function img(src) {
    return new Promise(function (ok, no) { var i = new Image(); i.crossOrigin = 'anonymous'; i.decoding = 'async'; i.onload = function () { ok(i); }; i.onerror = function () { no(Error('image unavailable')); }; i.src = src; });
  }
  var json = function (u, what) { return fetch(u).then(function (r) { if (!r.ok) throw Error(what + ' unavailable'); return r.json(); }); };
  var MODEL = {};
  function motion(base) {
    var u = url(base, 'motion.json'); if (MODEL[u]) return MODEL[u];
    return (MODEL[u] = json(u, 'motion').catch(function (e) { delete MODEL[u]; throw e; }));
  }
  var nap = function () { return new Promise(function (r) { setTimeout(r, 0); }); };

  /** Vienas kadras 444 × 444: kraštų šydas nuvalomas (kaip studijoje; K30 spyrio rūkas ir K29 kraštai - savo ribos), išmatuojamas tvirtai nupieštas aukštis */
  function measure(im, i, nr, n) {
    var w = im.width / 4, h = im.height / 2, out = document.createElement('canvas'); out.width = out.height = CELL;
    var haze = nr === 'K30' && n === 1, thr = haze ? 193 : 128, cut = haze ? 181 : nr === 'K29' ? 100 : 74, top = haze ? 226 : 160;
    var p = out.getContext('2d', { willReadFrequently: true }); p.drawImage(im, (i % 4) * w, Math.floor(i / 4) * h, w, h, 0, 0, CELL, CELL);
    var a = p.getImageData(0, 0, CELL, CELL), d = a.data, min = CELL, max = 0, mx = 0;
    for (var j = 3; j < d.length; j += 4) { var A = d[j]; if (A >= thr) { var y = (j / (CELL * 4)) | 0, x = (j >> 2) % CELL; if (y < min) min = y; if (y > max) max = y; if (x > mx) mx = x; } if (A < cut) d[j] = 0; else if (A < top) d[j] = Math.round(A * (A - cut) / (top - cut)); }
    p.putImageData(a, 0, 0); return { out: out, min: min, max: max, mx: mx };
  }
  function bitmap(c) { return window.createImageBitmap ? createImageBitmap(c).catch(function () { return c; }) : Promise.resolve(c); }

  /** 24 kadrai scenoje: smūgio ir spyrio - priekinė (atraminė) pėda vietoje, sėdintys - per vidurį, visi ant žemės. Tvirtinimo taškai - iš motion.json (frames) */
  async function cells(A, sheets, act) {
    var an = act.anchors, fr = act.frames, nr = A.nr, out = {}, e0 = measure(sheets[0], 0, nr, 0), unit = A.cfg[0] / (e0.max - e0.min + 1) * CELL, support = PX + (an.strike[0][9] - an.strike[0][0]) * unit, e1 = measure(sheets[1], 0, nr, 1);
    for (var n = 0; n < 3; n++) {
      var a = an[['strike', 'kick', 'calm'][n]], ratio = n === 1 ? (e0.max - e0.min + 1) / (e1.max - e1.min + 1) : n === 2 ? A.cfg[2] : 1, f = unit * ratio;
      for (var i = 0; i < 8; i++) {
        if (A.dead) return null;
        var id = 'skc'[n] + i; if (n === 1 && (i === 0 || i === 7)) continue;   // spyrio pradžia ir pabaiga - smūgio stovėsena (žemiau)
        var F = fr[id]; if (!F || !F.head || !F.belt || !F.hip) throw Error('frame unavailable');
        var m = !i && !n ? e0 : measure(sheets[n], i, nr, n), r = a[i], dx = n === 2 ? PX - r[0] * f : support - r[9] * f, dy = FLOOR - (m.max + 1) * f / CELL;
        if (n === 1 && nr === 'K14') dx -= 6;
        // taškai lieka priklijuoti prie nupiešto kadro: diržo taškas skaičiuojamas iš to paties kadro (sutampant su studija poslinkis 0)
        var ox = dx + f * r[4] - F.belt[0], oy = dy + f * r[5] - F.belt[1], P = function (q) { return [q[0] + ox, q[1] + oy]; };
        if (id === 's3' || id === 'k5' || id === 'k4') A.reach = Math.max(A.reach || 0, dx + (m.mx + 1) * f / CELL - PX);   // kiek toli priekyje siekia kumštis ir pėda
        out[id] = { img: await bitmap(m.out), dx: dx, dy: dy, f: f, rot: +F.rot || 0, adj: F.adjustments || null, head: P(F.head), belt: P(F.belt), hip: P(F.hip),
          face: P(F.face || F.head), arm: P(F.arm || F.head), torso: P(F.torso || [F.head[0] * .45 + F.hip[0] * .55, F.head[1] * .45 + F.hip[1] * .55]) };
        await nap();
      }
    }
    out.k0 = out.k7 = out.s0;   // spyrio pradžia ir pabaiga - ta pati stovėsena kaip smūgio (pėdos nešokinėja)
    return out;
  }

  /** K20: šešios uodegos vėduoklėje, kiekviena savo spalvų, su kabančiais raišteliais (kaip studijoje). Piešiama tik šiam kovotojui, prieš kitas sruogas */
  var FAN = ['#332535', '#6c556e', '#9e859c', '#bea7b8', '#dac7d2', '#f6ebea'];
  // fold 0..1 - glostant (ranka ištiesta c2-c4) vėduoklė suglaudžiama: šonai ~24 % arčiau, pusė prie gyvūnėlio aukščiau, kraštinė - dar aukščiau; ranka ir gyvūnėlio galva matosi
  var FOLD_UP = [0, 0, 0, -22, -60, -150];
  function fan(ctx, A, cell, t, name, wind, clearGL, put, fold) {
    var live = A.engine, K = window.KaratekaLiving.KIND, top = A.fan, sl = { c5: .23, c6: .62, c7: 1 }[name] || 0, rows = [];
    var x = cell.hip[0] * .37 + cell.belt[0] * .63 + 5 - sl * 7, y = cell.hip[1] * .45 + cell.belt[1] * .55 + 11 - sl * 8, scale = .478 - .08 * sl, power = .20 + .072 * Math.sin(t * .61);
    clearGL(); live.adj = null; live.draw(t, function () { return { x: 0, y: 0, r: 0 }; }, { wind: wind, view: [W, H], only: function () { return false; } });
    for (var i = 0; i < 6; i++) {
      var a = top[i], b = top[6 + i], side = i < 3 ? -1 : 1, r = [-226, -162, -104, 104, 162, 226][i] * scale * (1 - .24 * (fold || 0)), up = ([-44, -152, -237, -237, -152, -44][i] + FOLD_UP[i] * (fold || 0)) * scale;
      var bx = x + r, by = y + up - 6, sway = Math.sin(t * 1.72 - .43 * i) + .6 * Math.cos(t * 2.08 - 2.1 * i) + .8 * wind; bx += sway * 4; by += side * 2.9 * sway;
      var rot = sway * .044;
      if (fold && i < 3) { bx += fold * [39, 20, 7][i]; by -= fold * [13, 0, 0][i]; rot += fold * [.12, 0, 0][i]; }   // glostant kairė grupė pasislenka link galvos (telefone kraštinė uodega neišlenda už ekrano), dešinė - kaip buvo
      if (sl > 0) { var u = i % 3, ax = i < 3 ? [-204, -159, -70][u] : [-6, 98, 143][u], ay = i < 3 ? [-82, -174, -245][u] : [-238, -225, -145][u]; bx += sl * (x + ax * scale - bx); by += sl * (y + ay * scale - by); rot += sl * -.12; }
      var part = Object.assign({}, K.snake, a, { len: a.len * scale, w0: a.w0 * scale, w1: a.w1 * scale, pts: a.pts.map(function (q) { return [(q[0] - a.pts[0][0]) * scale, (q[1] - a.pts[0][1]) * scale]; }), drag: .00016, amp: .072, lag: .57, wind: .034, phase: i * 1.3, weight: .022, flipV: false });
      var ch = live.chain(part, t, function () { return { x: bx, y: by, r: rot }; }, power);
      var len = Math.hypot(bx - x, by - y) || 1, nx = (y - by) / len, ny = (bx - x) / len, c1x = x + r * .38 - 23 * side * sl, c1y = y + up * .12, c2x = bx - .35 * (ch[6][0] - bx), c2y = by - .35 * (ch[6][1] - by);
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (var j = 0; j < 6; j++) { var off = -2 * j; ctx.strokeStyle = FAN[j]; ctx.lineWidth = (part.w0 * 1.68 + 12) * (1 - j * .158); ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(c1x + off * nx, c1y + off * ny, c2x + off * nx, c2y + off * ny, bx + off * nx, by + off * ny); ctx.stroke(); }
      for (j = 0; j < 15; j++) { var o2 = part.w0 * (.79 * Math.sin(j * 2.633 + i * .02)), v = o2 * .93; ctx.strokeStyle = j % 3 === 0 ? '#28182d44' : '#fff6f455'; ctx.lineWidth = 1.1 + .6 * Math.sin(j); ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(c1x + o2 * nx, c1y + o2 * ny, c2x + v * nx, c2y + v * ny, bx + o2 * nx, by + o2 * ny); ctx.stroke(); }
      ctx.restore();
      live.mesh(live.ribbon(ch, part, 0, 1, function (q) { return smooth(q / .14); }), part, t, { burn: .055, alpha: 1 });
      var at = 0, best = Infinity; for (j = 0; j < ch.length; j++) { var dd = Math.hypot(a.pts[j][0] - b.pts[0][0], a.pts[j][1] - b.pts[0][1]); if (dd < best) { best = dd; at = j; } }   // raištelis kabo nuo artimiausio uodegos taško
      var px = ch[at][0] + (b.pts[0][0] - a.pts[at][0]) * scale, py = ch[at][1] + (b.pts[0][1] - a.pts[at][1]) * scale;
      var cord = Object.assign({}, K.cloth, b, { pts: b.pts.map(function (q) { return [(q[0] - b.pts[0][0]) * scale, (q[1] - b.pts[0][1]) * scale]; }), len: b.len * scale, w0: b.w0 * scale, w1: b.w1 * scale, wind: .16, weight: .23, amp: .14, lag: .27, flipV: false });
      rows.push([cord, live.chain(cord, t, function () { return { x: px, y: py, r: 0 }; }, wind)]);
    }
    rows.forEach(function (q) { live.mesh(live.ribbon(q[1], q[0]), q[0], t, { burn: .01, alpha: 1 }); });
    put(false);
  }

  var ACT = {};
  /** Įkelia vieno kovotojo lapus ir sruogų tekstūrą. base - lapų aplankas (…/actions/cels/?v=), live - gyvų duomenų (…/assets/?v=). Pažadas: true - paruošta */
  function load(nr, base, live) {
    if (!CFG[nr]) return Promise.resolve(false);
    var A = ACT[nr]; if (A) return A.promise;
    A = ACT[nr] = { nr: nr, state: 1, cfg: CFG[nr] };
    A.promise = (async function () {
      try {
        if (nr === 'K24' && !FILTER) throw Error('filter unavailable');
        var M = await motion(base), act = M.actors && M.actors[nr];
        if (!act || !act.anchors || !act.frames || !Array.isArray(act.parts)) throw Error('anchors unavailable');
        var got = await Promise.all([img(url(live, nr + '-idle-atlas.webp')), img(url(base, nr + '-strike.webp')), img(url(base, nr + '-kick.webp')), img(url(base, nr + '-calm.webp')),
          nr === 'K20' ? json(url(live, nr + '-idle.json'), 'rig') : null]);
        if (A.dead) return false;
        if (nr === 'K20') { var full = got[4] && got[4].full; if (!full || full.length < 12) throw Error('tails unavailable'); A.fan = full; }
        var g = ensureGL(), parts = act.parts.map(function (s, i) { return flame(Object.assign({}, s, { _i: i }), FLAME[nr]); });   // kopijos: taškų masyvas pakeičiamas nauju, ne perrašomas
        if (!parts.length && !A.fan) throw Error('no strands');
        var c = await cells(A, got.slice(1, 4), act); if (!c || A.dead) return false;
        A.has = {}; parts.forEach(function (s) { A.has[s.anchor + (s.front ? 1 : 0)] = 1; });
        A.cells = c; A.engine = new (inkClass())(g, got[0], parts); A.gl = g; A.state = 2; return true;
      } catch (e) { A.state = 3; A.error = e && e.message || String(e); return false; }
    })();
    return A.promise;
  }
  function release(nr) {
    var A = ACT[nr]; if (!A) return; delete ACT[nr]; A.dead = 1;
    if (A.engine && A.gl === gl && gl && !gl.isContextLost()) { try { gl.deleteTexture(A.engine.tex); gl.deleteBuffer(A.engine.buf); gl.deleteProgram(A.engine.p); } catch (e) { } }
    if (A.cells) Object.keys(A.cells).forEach(function (id) { var b = A.cells[id].img; if (b && b.close) b.close(); });
    A.cells = A.engine = A.fan = null; if (!Object.keys(ACT).length && glc) glc.width = glc.height = 1;
  }
  /** Palieka tik nurodytus (dar besikraunantys nepaliečiami) */
  function keep(set) { Object.keys(ACT).forEach(function (nr) { if (!(set && set[nr]) && ACT[nr].state !== 1) release(nr); }); }

  /** o: {nr, seq: punch|kick|block|hit|pet|rest|calm, phase(s) → 0..1, time, t0 (s), k, facing, reduced, prev - ankstesnė seka {seq, t0, phase} arba null} */
  function draw(ctx, o) {
    var A = ACT[o.nr], S = SEQ[o.seq]; if (!A || A.state !== 2 || !S || A.gl !== gl || !gl || gl.isContextLost()) return false;
    var t = o.time - T0, t0 = (o.t0 || o.time) - T0, pv = o.prev && SEQ[o.prev.seq] && typeof o.prev.phase === 'function' ? o.prev : null;
    var base = function (seq) { return seq === 'med' ? 'c2' : seq === 'sleep' ? 'c7' : seq === 'pet' || seq === 'calm' ? 'c0' : 's0'; };
    var pick = function (L, ph, q) { var p = ph(q + T0), id = L[0][0]; for (var i = 1; i < L.length && L[i][1] <= p; i++) id = L[i][0]; return id; };
    // iki šios sekos - ankstesnė (jos gale ramus kadras): sruogos atsilieka tolygiai ir pasibaigus judesiui, ir prasidedant kitam
    var key = function (q) { if (q >= t0) return pick(S, o.phase, q); if (!pv) return base(o.seq); return q < pv.t0 - T0 ? base(pv.seq) : pick(SEQ[pv.seq], pv.phase, q); };
    var name = key(t), cell = A.cells[name]; if (!cell) return false;
    // sruogų laikrodis vienas visam laikui (ne nuo judesio pradžios) - tarp judesių ir ramybėje nešokinėja; sumažinus judesį - lėtesnis
    var k = o.k, f = o.facing < 0 ? -1 : 1, w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k)), red = !!o.reduced, tt = red ? t * .4 : t, wind = -.7 + .23 * Math.sin(tt * 1.52);
    if (glc.width < w) glc.width = w; if (glc.height < h) glc.height = h;
    var clearGL = function () { var y0 = glc.height - h; gl.viewport(0, y0, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST); };
    var put = function (hue) { if (hue) { ctx.save(); ctx.filter = HUE; } ctx.drawImage(glc, 0, 0, w, h, 0, 0, W, H); if (hue) ctx.restore(); };   // GL apačioje-kairėje (0, y0) = drobės viršus
    // Šaknys kaip K25 (game-k25.js dynamics): 7 laiko taškai ±111 ms (svoriai 1,3,6,8,6,3,1), tik praeitis (iki t). Šaknis prie nupiešto taško - ne toliau nei 7/4 px
    // (plaukai), 17/14 (klubai - uodega), diržas - prisegtas; atsilikimas × .38 / .31. Posūkis tolygus tuo pačiu vidurkiu. Skaičiuojama vieną kartą kiekvienam laiko taškui
    var W7 = [1, 3, 6, 8, 6, 3, 1], memo = {}, avg = function (q, an) {
      var mk = an + Math.round(q * 1e4), v = memo[mk]; if (v) return v; var sx = 0, sy = 0, sr = 0;
      for (var j = -3; j <= 3; j++) { var e = A.cells[key(Math.min(q + j * .037, t))], p = e[an], w = W7[j + 3] / 28; sx += w * p[0]; sy += w * p[1]; sr += w * (e.rot || 0); }
      return (memo[mk] = [sx, sy, sr]);
    };
    var pass = function (front) {
      clearGL(); A.engine.adj = cell.adj;
      ['head', 'hip', 'belt', 'face', 'arm', 'torso'].forEach(function (an) {
        if (!A.has[an + (front ? 1 : 0)]) return;
        if (an === 'belt' && (/^c[5-7]$/.test(name) || (name === 'k3' && o.nr === 'K12'))) return;   // diržo galai paslėpti ten pat, kur studijoje
        var x = cell[an], rk = an === 'head' ? 1 : an === 'torso' ? .58 : 0, lx = an === 'hip' ? 17 : an === 'belt' ? 0 : 7, ly = an === 'hip' ? 14 : an === 'belt' ? 0 : 4, at;
        if (red) { var r0 = rk * (cell.rot || 0); at = function () { return { x: x[0], y: x[1], r: r0 }; }; }
        else {
          // šaknies posūkis - lygiai nupieštos galvos (neatitrūksta); galai seka tolygų posūkių vidurkį
          var p0 = avg(t, an), rx = x[0] + clamp(p0[0] - x[0], lx), ry = x[1] + clamp(p0[1] - x[1], ly), r1 = rk * (cell.rot || 0);
          at = function (q) { if (q >= t) return { x: rx, y: ry, r: r1 }; var v = avg(q, an); return { x: rx + .38 * (v[0] - p0[0]), y: ry + .31 * (v[1] - p0[1]), r: r1 + rk * (v[2] - p0[2]) }; };
        }
        A.engine.draw(tt, at, { wind: wind, view: [W, H], only: function (s) { return s.anchor === an && !!s.front === front; } });
      });
      put(o.nr === 'K24');
    };
    ctx.save(); ctx.setTransform(f * k, 0, 0, k, f > 0 ? 0 : w, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    if (A.fan) {   // glostant: sklandžiai suglaudžiama įeinant į c2 ir išskleidžiama grįžtant į c1 (pagal glostymo fazę); kovoje ir ramiai - kaip buvo
      var pp = o.seq === 'pet' ? o.phase(t + T0) : 0, fold = o.seq === 'pet' ? smooth((pp - .06) / .09) * (1 - smooth((pp - .80) / .10)) : 0;
      fan(ctx, A, cell, tt, name, wind, clearGL, put, fold);
    }
    pass(false);
    ctx.drawImage(cell.img, cell.dx, cell.dy, cell.f, cell.f);   // vienas kūnas: smūgio akimirką be blankių ankstesnių kadrų (jie rodė antrą galvą ir kūną)
    pass(true);
    ctx.restore();
    return name;
  }
  window.KaratekaCels = Object.freeze({
    ids: Object.keys(CFG), load: load, draw: draw, keep: keep, release: release,
    state: function (nr) { return ACT[nr] ? ACT[nr].state : 0; }, error: function (nr) { return ACT[nr] && ACT[nr].error || ''; },
    count: function () { return Object.keys(ACT).length; }, tip: function (nr) { return CFG[nr] ? CFG[nr][1] : null; }, reach: function (nr) { return ACT[nr] && ACT[nr].reach || 0; },
    stage: function (nr) { return CFG[nr] ? { W: W, H: H, PX: PX, FLOOR: FLOOR, height: CFG[nr][0] } : null; }
  });
})();
