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
    // R10: sėdintis namie (SIT_HOME ir kiti, kurie ilsisi sėdėdami) glosto nuo c2 iki c2 - neatsistoja; prisilietimai (c3 760 ms, c4) - tie patys
    petsit: [['c2', 0], ['c3', .2784], ['c4', .3736], ['c3', .4487], ['c4', .5293], ['c3', .6062], ['c2', .6722]],
    rest: [['s0', 0]], calm: [['c0', 0]], med: [['c2', 0]], sleep: [['c7', 0]]   // ramybė tarp judesių: kovoje ir treniruojantis - kovos stovėsena, namie (kuriems nurodyta) - ramus kadras
  };
  // R9: spyris su tarpiniais kadrais b1-b4 (tarp stovėsenos ir k1) - ir keliant koją, ir grįžtant. Tik kovotojams, kurie turi RIG (žemiau); smūgis - vis tiek ties .4 (k5)
  var KICK9 = [['k0', 0], ['b1', .022], ['b2', .046], ['b3', .071], ['b4', .094], ['k1', .115], ['k2', .17], ['k3', .239], ['k4', .34], ['k5', .4], ['k4', .62], ['k6', .67],
    ['k2', .73], ['k1', .788], ['b4', .82], ['b3', .85], ['b2', .877], ['b1', .903], ['k7', .93], ['s0', .965]];
  var seqOf = function (A, s) { return A.seq && A.seq[s] || (s === 'kick' && A.kick9 ? A.kick9 : SEQ[s]); };   // ta pati eilė ir dabartiniam, ir ankstesniam judesiui; A.seq - savos (R12: K06 glostymas)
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
        // R15c: prisegta sruoga (motion.json parts[].bind = [tėvo id, vieta 0..1]) - šaknis ten, kur tą akimirką yra judančios tėvo sruogos taškas, kryptis - kaip tėvo ten
        var on = s.bind && !s.transfer ? this.bound(s, t, at, power) : null;
        var fix = !on && this.adj && s._i != null && this.adj[s._i];   // šio kadro pataisa (motion.json frames[].adjustments): visas taškas pastumiamas prieš skaičiuojant
        if (on) at = on;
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
      // R15c: prisegtos sruogos šaknis. Tėvas skaičiuojamas tuo pačiu laiku ir tuo pačiu tvirtinimo tašku (su savo pataisa), todėl galas niekada neatitrūksta nuo judančios ausies.
      // Posūkis - kiek tėvo grandis toje vietoje pasisuko nuo ramios formos (galvos posūkis ir siūbavimas). Praeities taškai (atsilikimui) - kaip tvirtinimo taško, tik pastumti.
      // Tėvo nėra - null: sruoga piešiama nuo savo ramios šaknies (motion.json pts[0] - jau ant tėvo)
      bound(s, t, at, power) {
        var P = s._up;
        if (P === undefined) { var id = s.bind[0]; P = s._up = (this.list || []).find(function (q) { return q.id === id && q !== s && !q.bind; }) || null; }
        if (!P || !Array.isArray(P.pts) || P.pts.length < 2 || !Array.isArray(s.pts) || !s.pts.length) return null;
        var c = this.chain(P, t, at, power), n = c.length - 1, u = sat(+s.bind[1] || 0) * n, i = Math.min(n - 1, Math.floor(u)), f = u - i, R = P.pts;
        if (n < 1 || !R[i + 1]) return null;
        var x = c[i][0] + (c[i + 1][0] - c[i][0]) * f, y = c[i][1] + (c[i + 1][1] - c[i][1]) * f;
        var a = Math.atan2(c[i + 1][1] - c[i][1], c[i + 1][0] - c[i][0]) - Math.atan2(R[i + 1][1] - R[i][1], R[i + 1][0] - R[i][0]);
        var p = s.pts[0], cs = Math.cos(a), sn = Math.sin(a), ox = x - (p[0] * cs - p[1] * sn), oy = y - (p[0] * sn + p[1] * cs), now = at(t), dx = ox - now.x, dy = oy - now.y;
        return function (q) { if (q >= t) return { x: ox, y: oy, r: a }; var v = at(q); return { x: v.x + dx, y: v.y + dy, r: a }; };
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
    for (var j = 3; j < d.length; j += 4) { var A = d[j]; if (A >= thr) { var y = (j / (CELL * 4)) | 0, x = (j >> 2) % CELL; if (y < min) min = y; if (y > max) max = y; if (x > mx) mx = x; }
      // K24 diržo šešėliai ir blizgesys išlieka, keičiasi tik senas melsvas dažas.
      if (nr === 'K24' && A >= cut && d[j-1] > d[j-3]+19 && d[j-2] > d[j-3]+17) {
        const value = Math.max(d[j-2],d[j-1]), shadow = d[j-3];
        d[j-3] = value * .97;
        d[j-2] = shadow + (value-shadow) * .46;
        d[j-1] = shadow + (value-shadow) * .1;
      }
      if (A < cut) d[j] = 0; else if (A < top) d[j] = Math.round(A * (A - cut) / (top - cut)); }
    p.putImageData(a, 0, 0); return { out: out, min: min, max: max, mx: mx };
  }
  function bitmap(c) { return window.createImageBitmap ? createImageBitmap(c).catch(function () { return c; }) : Promise.resolve(c); }
  /** Tik nupiešta drobės dalis (x, y, w, h) - atskiras paveikslėlis, ne ištemptas */
  function cut(c, x, y, w, h) {
    var copy = function () { var v = document.createElement('canvas'); v.width = w; v.height = h; v.getContext('2d').drawImage(c, x, y, w, h, 0, 0, w, h); return v; };
    return window.createImageBitmap ? createImageBitmap(c, x, y, w, h).catch(copy) : Promise.resolve(copy());
  }

  // ---------- R9: spyrio pradžia ir grįžimas, tas pats veidas visame spyryje. Visi taškai - scenos px (824 × 502, kaip cells()) ----------
  // RIG[nr] = [liemens x, siūlė po švarko kraštu [[x, y]…], vienos pėdos kulnas x, y, kitos pėdos x, y, tarpkojis y, pėdos posūkis iki k1, (kelis x, y, sulenkimas)]
  var RIG = {
    K06: [390, [[293, 314], [321, 311], [354, 321], [380, 334], [395, 309], [410, 334], [445, 312], [477, 310], [500, 320]], 273, 428, 515, 427, 356],
    K17: [402, [[335, 336], [350, 340], [379, 347], [401, 349], [445, 341], [480, 335]], 317, 429, 478, 436, 360, -1.18],
    K09: [396, [[336, 312], [368, 305], [400, 315], [439, 305], [450, 307]], 301, 427, 486, 436, 353, -1.1],
    K03: [395, [[329, 319], [345, 314], [397, 323], [435, 313], [449, 314]], 297, 429, 490, 437, 359, -1.13, [313, 376, -0.55]],
    K07: [382, [[325, 307], [359, 320], [390, 324], [419, 318], [433, 311]], 295, 411, 437, 415, 347, 0.52],
    K18: [398, [[328, 322], [368, 315], [406, 322], [428, 310], [467, 318]], 319, 435, 465, 434, 355, 0.66],
    K26: [391, [[330, 325], [360, 329], [398, 345], [420, 341], [451, 323]], 315, 435, 459, 435, 362, -0.25, [320, 382, -0.53]],
    K37: [396, [[340, 318], [360, 315], [404, 326], [445, 316], [455, 318]], 302, 428, 491, 436, 356, -1.18],
    K11: [395, [[344, 321], [365, 315], [406, 329], [439, 319], [455, 320]], 310, 427, 482, 436, 364, -1.13],
    K01: [392, [[275, 345], [295, 361], [314, 339], [340, 336], [383, 348], [411, 350], [432, 346], [473, 326], [479, 321]], 302, 433, 473, 432, 364, -0.27],
    K02: [393, [[299, 331], [326, 323], [348, 331], [376, 352], [398, 356], [419, 352], [457, 324], [463, 319]], 303, 417, 487, 430, 364, -0.41],
    K04: [386, [[280, 325], [313, 314], [336, 317], [377, 343], [402, 347], [428, 341], [467, 317], [473, 312]], 304, 420, 472, 430, 360, -0.35],
    K05: [388, [[334, 329], [358, 323], [386, 327], [410, 326], [437, 323], [449, 333]], 326, 428, 451, 428, 366, -0.4],
    K08: [395, [[317, 323], [337, 330], [355, 350], [391, 364], [420, 359], [430, 348], [434, 336]], 330, 403, 458, 404, 376, 0],
    K12: [381, [[302, 317], [343, 305], [375, 313], [403, 318], [429, 306], [469, 317]], 318, 428, 456, 426, 346, -0.26],
    K13: [395, [[315, 341], [341, 339], [359, 342], [404, 358], [413, 365], [449, 342], [473, 333], [479, 328]], 309, 437, 469, 435, 360, -0.37],
    K27: [389, [[317, 336], [340, 341], [375, 351], [392, 355], [395, 369], [424, 362], [455, 346], [493, 329]], 297, 437, 475, 439, 356, 0.95, [337, 368, -0.54]],
    K28: [395, [[314, 317], [338, 317], [374, 332], [404, 338], [431, 333], [464, 318], [480, 317]], 307, 426, 486, 426, 357, -0.55],
    K30: [387, [[314, 321], [336, 319], [370, 332], [393, 336], [407, 335], [440, 319], [463, 321]], 308, 425, 457, 425, 347, 0.58],
    K32: [387, [[319, 315], [344, 314], [373, 327], [393, 337], [406, 338], [437, 325], [456, 316], [471, 317]], 309, 423, 469, 423, 352, -0.22],
    K34: [388, [[276, 325], [326, 320], [377, 325], [402, 341], [425, 343], [433, 338], [453, 313]], 295, 424, 485, 434, 367, -0.4],
    K35: [394, [[308, 304], [336, 302], [371, 303], [399, 295], [414, 298], [444, 322], [465, 308], [486, 308]], 308, 420, 476, 420, 341, 0.43, [322, 361, -0.52]],
    K36: [395, [[263, 348], [296, 354], [324, 360], [354, 371], [392, 368], [425, 351], [462, 333], [487, 330]], 308, 429, 462, 427, 367, 0.71],
    K14: [391, [[306, 317], [343, 313], [362, 309], [394, 323], [420, 318], [453, 326], [492, 333]], 322, 422, 472, 422, 350, -0.87],
    K15: [394, [[280, 336], [326, 334], [345, 339], [379, 357], [405, 365], [430, 363], [473, 345], [503, 343]], 310, 427, 474, 439, 372, -0.5],
    K16: [388, [[309, 337], [341, 333], [367, 323], [392, 341], [409, 347], [437, 344], [454, 338], [478, 337]], 331, 419, 459, 431, 366, -0.45],
    K19: [380, [[283, 317], [321, 312], [356, 305], [382, 304], [405, 320], [428, 322], [446, 323], [453, 317]], 310, 432, 463, 432, 355, 0.58],
    K21: [397, [[283, 318], [339, 303], [361, 304], [389, 320], [411, 328], [431, 324], [464, 309], [489, 312]], 288, 426, 502, 426, 336, -0.82],
    K22: [391, [[313, 328], [341, 327], [363, 333], [385, 346], [408, 360], [438, 335], [454, 329], [477, 331]], 323, 427, 469, 439, 368, -0.63],
    K23: [396, [[305, 331], [341, 316], [360, 319], [391, 336], [409, 341], [429, 336], [462, 321], [485, 324]], 305, 430, 487, 430, 355, -1.3, [320, 370, -0.57]],
    K24: [397, [[262, 358], [294, 353], [314, 358], [350, 375], [377, 378], [416, 370], [452, 359], [469, 345], [493, 348], [510, 356]], 312, 432, 462, 432, 380, 0.55]
  };
  var HEEL = { K06: 22, K11: 8, K17: 9, K09: 4, K03: 3, K14: 6, K16: 6, K21: 6, K22: 6, K23: 7 };   // kiek atraminis kulnas pakyla tarpiniuose kadruose
  // FACES[nr] = [veido sritis (iš s0), poslinkiai k1..k6 [x, y], (trinama k1..k6 sritis), (trinama k5 sritis)] - kad kiekviename spyrio kadre būtų tas pats veidas ir ragai
  var FACES = {
    K04: [[[300, 75], [483, 75], [483, 194], [455, 196], [439, 201], [430, 205], [420, 209], [412, 207], [397, 201], [379, 186], [362, 172], [347, 166], [311, 177]],
      [[54, 3], [78, -5], [80, -5], [92, -4], [71, -3], [91, -5]],
      [[292, 70], [486, 70], [486, 147], [478, 154], [478, 182], [455, 191], [435, 191], [394, 192], [356, 160], [340, 158], [318, 171], [292, 171]]],
    K17: [[[321, 73], [457, 73], [457, 213], [321, 213]],
      [[49, -4], [67, -7], [83, -7], [89, -7], [72, -6], [84, -7]]],
    K24: [[[267, 65], [461, 65], [461, 201], [417, 201], [411, 191], [408, 194], [406, 202], [405, 213], [400, 209], [395, 204], [380, 200], [366, 192], [350, 188], [324, 183], [267, 183]],
      [[55, -7], [71, -9], [87, -11], [81, -11], [64, -11], [78, -11]],
      [[327, 97], [461, 97], [461, 201], [415, 201], [415, 190], [390, 188], [350, 184], [327, 186]]],
    K32: [[[318, 90], [465, 90], [465, 202], [421, 202], [415, 204], [407, 216], [398, 212], [386, 202], [370, 193], [360, 198], [340, 199], [318, 198]],
      [[55, -2], [67, -4], [86, -3], [87, -4], [65, -3], [84, -6]],
      [[310, 90], [465, 90], [465, 202], [426, 202], [419, 197], [403, 212], [386, 201], [370, 191], [358, 197], [340, 198], [310, 198]]],
    K06: [[[325, 92], [448, 92], [448, 186], [401, 186], [401, 182], [325, 182]],
      [[109, -5], [153, -10], [152, -19], [150, -18], [140, -12], [147, -11]]],
    K09: [[[325, 93], [455, 93], [455, 193], [422, 193], [422, 188], [325, 188]],
      [[64, -3], [87, -8], [104, -17], [122, -10], [102, -4], [121, -5]]],
    K03: [[[340, 96], [463, 96], [463, 203], [419, 203], [419, 196], [375, 196], [361, 195], [340, 195]],
      [[88, 3], [101, 0], [107, -2], [109, -5], [82, -7], [114, -3]]],
    K07: [[[275, 74], [434, 74], [434, 188], [397, 188], [397, 183], [361, 183], [348, 180], [275, 180]],
      [[48, 5], [73, 3], [89, 3], [92, 1], [97, 4], [102, 3]]],
    K18: [[[330, 70], [472, 70], [472, 170], [455, 170], [455, 164], [432, 164], [410, 151], [330, 151]],
      [[53, 1], [78, 2], [94, 0], [112, -5], [115, 1], [103, 1]]],
    K29: [[[275, 168], [458, 168], [458, 274], [434, 274], [424, 278], [417, 278], [403, 274], [396, 269], [383, 268], [371, 267], [362, 271], [348, 278], [341, 284], [275, 284]],
      [[-3, 5], [-5, 5], [-3, 5], [-10, 5], [-43, 9], [-10, 5]],
      [[272, 160], [458, 160], [458, 273], [439, 280], [421, 280], [405, 273], [397, 266], [383, 265], [368, 265], [358, 271], [343, 278], [332, 286], [272, 286]],
      [[268, 160], [458, 160], [458, 262], [447, 270], [405, 265], [387, 263], [368, 265], [353, 274], [340, 284], [327, 296], [268, 296]]],
    K26: [[[314, 109], [478, 109], [478, 222], [473, 227], [437, 227], [403, 217], [314, 217]],
      [[59, -2], [71, -3], [77, -4], [82, -3], [62, 1], [77, -3]]],
    K11: [[[325, 94], [471, 94], [471, 191], [439, 191], [426, 188], [325, 188]],
      [[55, -1], [85, -2], [88, -10], [88, -10], [79, -5], [97, -6]]],
    K21: [[[331, 80], [462, 80], [462, 175], [419, 175], [411, 169], [331, 169]],
      [[63, -6], [81, -9], [108, -8], [133, -13], [142, -12], [141, -14]]],
    K23: [[[330, 92], [471, 92], [471, 191], [433, 191], [415, 190], [379, 184], [330, 184]],
      [[55, 13], [81, 10], [97, 9], [95, 8], [84, 14], [100, 6]]],
    K27: [[[313, 73], [462, 73], [462, 184], [433, 184], [424, 178], [313, 178]],
      [[39, 6], [59, 5], [79, 6], [86, 5], [74, 4], [87, 5]]],
    K37: [[[293, 91], [460, 91], [460, 177], [449, 185], [449, 197], [414, 197], [403, 194], [293, 194]],
      [[60, 9], [89, 8], [114, 7], [114, 4], [103, 6], [111, 4]]],
    K01: [[[313, 85], [476, 85], [476, 190], [430, 190], [416, 197], [395, 182], [368, 169], [351, 166], [337, 171], [313, 169]],
      [[52, -7], [77, -10], [87, -10], [90, -10], [86, 1], [87, -11]],
      [[307, 85], [478, 85], [478, 176], [470, 197], [441, 198], [432, 195], [420, 192], [389, 179], [365, 165], [351, 161], [333, 166], [307, 167]]],
    K02: [[[325, 100], [468, 100], [468, 211], [424, 210], [412, 216], [381, 203], [355, 190], [349, 184], [345, 174], [325, 170]],
      [[48, -4], [80, -8], [93, -8], [100, -9], [86, -11], [98, -10]],
      [[318, 100], [469, 100], [469, 208], [428, 207], [412, 211], [380, 200], [355, 184], [350, 179], [345, 172], [318, 167]]],
    K08: [[[331, 160], [470, 160], [470, 239], [331, 239]],
      [[39, -5], [52, -11], [76, -15], [78, -10], [74, -8], [83, -9]]],
    K13: [[[330, 84], [466, 84], [466, 208], [439, 209], [428, 205], [420, 205], [384, 198], [330, 198]],
      [[46, -8], [66, -9], [82, -9], [77, -17], [50, -9], [64, -10]]],
    K20: [[[330, 92], [475, 92], [475, 199], [434, 199], [421, 198], [330, 198]],
      [[39, 2], [77, 0], [90, 1], [111, 1], [108, 3], [106, 2]]],
    K30: [[[328, 88], [468, 88], [468, 201], [430, 201], [416, 197], [328, 197]],
      [[29, -6], [49, -12], [61, -11], [69, -11], [51, -3], [78, -11]]],
    K19: [[[342, 83], [447, 83], [447, 184], [408, 184], [398, 177], [388, 163], [374, 160], [342, 163]],
      [[45, -2], [67, -10], [76, -10], [79, -9], [40, -4], [78, -7]],
      [[339, 83], [447, 83], [447, 180], [411, 180], [397, 168], [379, 158], [374, 158], [372, 173], [339, 173]]],
    K05: [[[287, 134], [450, 134], [450, 249], [425, 247], [405, 245], [388, 238], [367, 240], [349, 245], [336, 248], [287, 248]],
      [[44, -11], [53, -15], [72, -19], [71, -22], [61, -14], [71, -18]],
      [[279, 115], [451, 115], [451, 245], [426, 250], [413, 246], [406, 243], [390, 234], [366, 236], [348, 242], [330, 249], [279, 249]]],
    K16: [[[329, 118], [449, 118], [449, 221], [420, 220], [409, 221], [402, 226], [388, 221], [366, 210], [329, 212]],
      [[46, 11], [60, 10], [73, 10], [72, 6], [57, 8], [66, 5]],
      [[319, 112], [449, 112], [449, 220], [420, 220], [409, 219], [397, 222], [383, 216], [365, 209], [319, 209]]],
    K14: [[[320, 96], [476, 96], [476, 198], [468, 198], [468, 202], [450, 202], [450, 198], [436, 198], [436, 193], [357, 193], [357, 192], [320, 192]],
      [[39, 1], [61, -3], [76, -6], [82, -2], [52, 8], [77, 0]]],
    K15: [[[350, 104], [470, 104], [470, 173], [350, 173]],
      [[65, 2], [76, -3], [94, -5], [77, -5], [45, -1], [84, -5]]],
    K28: [[[308, 82], [478, 82], [478, 193], [440, 193], [440, 192], [437, 192], [437, 189], [420, 185], [386, 181], [367, 182], [351, 188], [345, 188], [341, 183], [308, 183]],
      [[54, 1], [67, -1], [78, -3], [81, -3], [66, 0], [69, -5]]],
    K35: [[[330, 70], [470, 70], [470, 166], [428, 166], [428, 163], [330, 163]],
      [[59, -3], [84, -3], [87, -5], [95, -6], [99, -6], [99, -6]]],
    K36: [[[328, 58], [559, 58], [559, 157], [470, 157], [460, 178], [429, 179], [418, 185], [406, 202], [382, 197], [355, 182], [351, 172], [353, 159], [328, 159]],
      [[35, -3], [48, -8], [70, -16], [89, -13], [94, -9], [87, -15]],
      [[328, 58], [559, 58], [559, 157], [470, 157], [460, 180], [430, 180], [422, 180], [417, 183], [406, 200], [382, 195], [357, 180], [355, 172], [355, 159], [328, 159]]]
  };
  // R11: K12 (tigras) - visi šeši spyrio veidai iš s0 su visu žandikauliu. Apačia - balti kailio plaukai tiesiai po žandikauliu (ne kimono kraštas ir ne dryžiai),
  // dešinė - iki x 453 (kumščiai lieka savi); kadro galva nutrinama 2 px aukščiau - ties kaklu lieka 2 px persidengimas. l1 - iš k1. Atskiras įrašas: pašalinus grįžta ankstesnis
  // Trinama sritis - ta pati 2 px aukščiau, tik po smakru (x 411-448) - iki y 186: ten ore nelieka senojo žandikaulio brūkšnio
  FACES.K12 = [[[330, 100], [453, 100], [453, 183], [448, 183], [409, 183], [404, 191], [393, 188], [380, 183], [367, 180], [354, 177], [338, 177], [330, 177]],
    [[29, 4], [57, 4], [90, 4], [79, 3], [54, 11], [79, 3]],
    [[330, 98], [453, 98], [453, 181], [448, 181], [448, 186], [411, 186], [411, 181], [409, 181], [404, 189], [393, 186], [380, 181], [367, 178], [354, 175], [338, 175], [330, 175]]];
  var K26_K5 = [[314, 109], [472, 109], [472, 227], [437, 227], [403, 217], [314, 217]];   // K26 k5 - siauresnė veido sritis, delnas lieka matomas
  function shape(g, pts) { g.beginPath(); for (var i = 0; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); }
  /** Tarpinis kadras tarp s0 (a) ir k1 (b), u = 0..1: kojos po švarko kraštu sukamos kaip standžios dalys, atraminis kulnas ir pirštai vietoje, liemuo pasislenka (dx, dy).
      src - s0 arba K06 sulenktos kojos kadras k1 scenoje (824 × 502), g - išvalyta scenos drobė. Grąžina [dx, dy] - liemens poslinkį */
  function breakdown(id, a, b, u, src, g, lifted) {
    var rig = RIG[id], cx = rig[0], seam = rig[1], lx = rig[2], ly = rig[3], rx = rig[4], ry = rig[5], crotch = rig[6], tilt = rig[7], knee = rig[8];
    var dx = Math.round((b.belt[0] - a.belt[0]) * u), dy = Math.round((b.belt[1] - a.belt[1]) * u - 4 * Math.sin(Math.PI * u));
    var y = seam[0][1], last = seam[seam.length - 1], end = last[1];
    var part = function (pts, ox, oy, r, px, py) { g.save(); g.translate(px, py); g.rotate(r); g.translate(-ox, -oy); shape(g, pts); g.clip(); g.drawImage(src, 0, 0); g.restore(); };
    var hipX = cx + 19, hipY = Math.min(crotch - 18, y + 13);
    var r = (id === 'K08' ? .38 : 1) * (Math.atan2(hipY + dy - ry, hipX + dx - rx) - Math.atan2(hipY - ry, hipX - rx));
    var heelY = ly - Math.round((id === 'K07' ? 27 : id === 'K08' ? 6 : 20) * u + (HEEL[id] || 0) * Math.sin(Math.PI * u)), heelX = lx + dx + Math.round((cx - lx) * .105 * u);
    var l = Math.atan2(hipY + dy - heelY, cx - 18 + dx - heelX) - Math.atan2(hipY - ly, cx - 18 - lx), turn = l;
    if (id === 'K06') {
      // Paskutinėje perkėlimo pozoje sulenktas kelis eina pirma pėdos.
      // Sulenkta koja imama iš k1. Atraminę pėdą ir galvos sruogas paliekame jų vietose.
      if (lifted) {
        part([[476,288],[573,282],[610,403],[537,430],[506,433],[503,401],[500,387],[512,369],[511,350],[502,328]],524,427,-.16,524,427);
        part([[506,426],[521,421],[542,427],[583,449],[580,470],[482,470]],0,0,0,0,0);
        part([[306,297],[475,295],[503,333],[501,366],[480,396],[446,409],[440,464],[308,474]],462,300,.065,439,298);
        part([[210,0],[763,0],[763,310],[551,310],[511,302],[461,307],[434,312],[210,310]],0,0,0,-23,-2);
        return [-23,-2];
      }
      var swing = -.05 * u, hip = cx - 23;
      var jointX = hip + dx + (lx - hip) * Math.cos(swing) - (ly - hipY) * Math.sin(swing);
      var jointY = hipY + dy + (ly - hipY) * Math.cos(swing) + (lx - hip) * Math.sin(swing);
      part([[70,y-2],[cx+6,y-19],[cx+4,crotch],[352,414],[308,413],[lx+9,ly+4],[lx-10,ly],[224,405],[70,404]], hip, hipY, swing, hip + dx, hipY + dy);
      part([[220,423],[lx-9,ly-4],[lx+8,ly-3],[lx+17,ly+13],[300,476],[212,476]], lx, ly, -.39*u, jointX, jointY);
    } else if (knee) {
      var kx = knee[0], ky = knee[1], hx = cx - 26, hy = a.belt[1] + 24, t = knee[2] * u * u * 1.22;
      var nx = hx + dx + Math.cos(t) * (kx - hx) - Math.sin(t) * (ky - hy), ny = hy + dy + Math.sin(t) * (kx - hx) + Math.cos(t) * (ky - hy);
      var sh = Math.atan2(ny - heelY, nx - heelX) - Math.atan2(ky - ly, kx - lx);
      turn += .5 * (sh - l);
      part([[70, y - 2], [cx + 6, y - 19], [cx + 4, crotch], [kx + 28, ky + 6], [kx + 16, ky + 14], [kx - 16, ky + 12], [kx - 40, ky - 1], [70, ky - 6]], hx, hy, t, hx + dx, hy + dy);
      part([[70, ky + 7], [kx - 26, ky + 1], [kx - 11, ky - 9], [kx + 9, ky - 10], [kx + 25, ky - 3], [kx + 24, ky + 12], [lx + 11, ly - 3], [lx, ly + 7], [lx - 11, ly - 3], [70, ly - 12]], lx, ly, sh, heelX, heelY);
    } else part([[70, y - 2], [cx + 6, y - 19], [cx + 4, crotch], [cx, ly], [lx + 10, ly], [lx, ly + 7], [lx - 10, ly], [70, ly]], lx, ly, l, heelX, heelY);
    if (id !== 'K06') part([[70, ly - 3], [cx, ly - 3], [cx, 488], [70, 488]], lx, ly, turn + (tilt || 0) * u, heelX, heelY);
    if (id === 'K24') {
      // Svorį perkeliant kelis seka klubą. Po juo blauzda lieka sujungta su čiurna.
      var leg = [[391,348],[418,341],[448,335],[467,327],[483,328],[519,338],[515,362],[503,374],[496,382],[493,391],[488,398],[479,404],[465,406],[455,405],[439,406],[426,398],[421,390],[410,383],[393,374]];
      part([[418,352],[469,358],[496,377],[493,389],[489,398],[485,406],[480,423],[476,431],[465,437],[444,434],[436,415],[420,379]],rx,ry,.62*u,rx,ry);
      part([[439,374],[486,373],[485,392],[480,405],[473,417],[461,420],[446,409]],469,416,.58*u,469+dx*.53,416+dy*.56);
      part(leg,432,355,0,432+dx,355+dy-1);
    } else {
      part([[cx - 7, y - 14],[608, end - 19],[680, ry - 8],[rx + 15, ry - 2],[rx, ry + 5],[rx - 15, ry - 2],[cx, ry - 12],[cx - 4, crotch]], rx, ry, r, rx, ry);
    }
    if (id === 'K06') {
      part([[506,430],[513,426],[520,423],[529,425],[542,433],[588,434],[588,470],[475,470],[493,442]],0,0,0,0,0);
    } else part([[cx, ry - 4], [610, ry - 4], [610, 492], [cx, 492]], 0, 0, 0, 0, 0);
    part([[0, 0], [0, y - 18], [seam[0][0] - 1, y - 18]].concat(seam, [[last[0] + 1, end - 18], [825, end - 18], [825, 0]]), 0, 0, 0, dx, dy);
    return [dx, dy];
  }
  /** Spyrio kadre j (k1..k6) veidas - iš s0 (src), pastumtas per poslinkį; po juo kadro galva nutrinama. dst - kadras scenoje, g - išvalyta scenos drobė. Grąžina poslinkį arba null */
  function lockFace(id, j, src, dst, g) {
    var rec = FACES[id]; if (!rec || !/^k[1-6]$/.test(j)) return null;
    var s = rec[0], erase = rec[2], o = rec[1][+j.slice(1) - 1];
    if (j === 'k5') { if (rec[3]) erase = rec[3]; if (id === 'K26') s = K26_K5; }
    if (!o) return null;
    g.save(); g.drawImage(dst, 0, 0); g.translate(o[0], o[1]);
    g.save(); if (!erase) g.translate(0, -2); shape(g, erase || s); g.clip(); g.clearRect(0, 0, W, H); g.restore();
    shape(g, s); g.clip(); g.drawImage(src, 0, 0); g.restore();
    return o;
  }
  // R9.1: kelio pakėlimas l1 (iš k1). LIFT[nr] = [šlaunies viršus x, y, kelis x, y, atraminė pėda x, y, švarko kraštas [[x, y]…], liemens dx, dy, šlaunies posūkis, blauzdos posūkis]
  var LIFT = {
    K06: [467, 314, 460, 360, 529, 431, [[428, 324], [445, 304], [490, 313], [499, 299], [531, 314], [545, 312]], 22, -9, -0.6, 0.19],
    K17: [432, 336, 429, 375, 483, 431, [[389, 339], [410, 326], [445, 337], [463, 340], [502, 337]], 10, -6, -0.54, 0.18],
    K07: [398, 319, 396, 368, 453, 409, [[351, 319], [375, 316], [405, 320], [430, 317], [464, 308], [470, 312]], 13, -7, -0.54, 0.18],
    K09: [436, 315, 441, 362, 489, 430, [[403, 317], [438, 305], [466, 308], [502, 311], [516, 316]], 12, -5, -0.51, 0.18],
    K12: [398, 313, 394, 371, 457, 424, [[363, 323], [399, 309], [432, 304], [465, 317]], 13, -6, -0.48, 0.16],
    K08: [419, 338, 391, 379, 469, 414, [[347, 371], [392, 355], [421, 347], [459, 352], [502, 350]], 10, -7, -0.18, 0.36]
  };
  // R9.1: grįžtant k6 → k3 → k2 (k3 ties .701) - šiems kovotojams tai artimesnis tiltas (palyginta kadrų siluetais)
  var RET3 = { K02: 1, K03: 1, K06: 1, K07: 1, K08: 1, K09: 1, K11: 1, K14: 1, K15: 1, K17: 1, K18: 1, K19: 1, K21: 1, K23: 1, K26: 1, K27: 1, K30: 1, K34: 1, K35: 1, K36: 1 };
  /** l1 iš k1 scenoje (src): atraminė koja pasisuka apie pėdą, spiriančios šlaunis ir blauzda pakyla, liemuo pasislenka. g - išvalyta scenos drobė. Grąžina [dx, dy] */
  function chamber(id, src, g) {
    var L = LIFT[id], x = L[0], y = L[1], kx = L[2], ky = L[3], ax = L[4], ay = L[5], edge = L[6], dx = L[7], dy = L[8], a = L[9], b = L[10], last = edge[edge.length - 1];
    var draw = function (pts, cx, cy, r, nx, ny) { g.save(); g.translate(nx, ny); g.rotate(r); g.translate(-cx, -cy); shape(g, pts); g.clip(); g.drawImage(src, 0, 0); g.restore(); };
    var swing = Math.atan2(y + dy - ay, x + dx - ax) - Math.atan2(y - ay, x - ax);
    var nx = x + dx + (kx - x) * Math.cos(a) - (ky - y) * Math.sin(a), ny = y + dy + (kx - x) * Math.sin(a) + (ky - y) * Math.cos(a);
    // atraminė pėda vietoje, šlaunis pasisuka
    var trim = { K06: [-18, -16], K07: [-4, -16], K17: [-3, -16] }[id] || [-17, -19];
    draw([[x + 14, y + trim[1]], [702, y + trim[1]], [702, ay + 4], [ax + 12, ay + 7], [ax - 11, ay + 7], [x - 11, ay + 4], [x + 23, y + 39]], ax, ay, swing, ax, ay + ({ K17: -6, K07: -6, K06: -3 }[id] || 0));
    draw([[x - 6, ay - 4], [700, ay - 4], [700, 490], [x - 6, 490]], 0, 0, 0, 0, 0);
    // spiriančios kojos blauzda ir šlaunis
    draw([[100, ky - 8], [kx - 14, ky - 18], [kx + 14, ky - 18], [kx + 24, ky - 2], [kx + 11, ky + 47], [kx + 4, 491], [100, 491]], kx, ky, b, nx, ny);
    if (id === 'K07' || id === 'K17') draw([[x - 47, y + 7], [x + 10, y + 6], [x + 7, y + 24], [x - 29, y + 26]], x, y, 0, x + dx + 2, y + dy - 12);
    draw([[x - 55, y + trim[0] + 9], [x - 24, y + trim[0]], [x + 29, y + trim[0]], [x + 22, y + 33], [kx + 20, ky + 6], [kx + 6, ky + 19], [kx - 16, ky + 15], [kx - 41, ky + 2], [190, ky]], x, y, a, x + dx, y + dy);
    draw([[0, 0], [0, y - 18], [edge[0][0] - 2, y - 18]].concat(edge, [[last[0] + 3, y - 17], [824, y - 17], [824, 0]]), 0, 0, 0, dx, dy);
    return [dx, dy];
  }

  /** 24 kadrai scenoje: smūgio ir spyrio - priekinė (atraminė) pėda vietoje, sėdintys - per vidurį, visi ant žemės. Tvirtinimo taškai - iš motion.json (frames) */
  // K06: petys, pirmasis sąnarys, antrasis sąnarys, ašmenų galas.
  // Kiekvienoje pozoje po dvi baltas grandis ir žalią geležtę, kaip inventoriuje.
  // Kaklas, juosmens vidurys, kelnių kraštas bei taškai nuo peties link ašmenų.
  const mantisStrike=[
   [211,156,218,241, 'M87 244 L163 244 L192 237 L243 238 L280 244 H358', [181,183,161,219,140,159,71,249], [242,182,278,217,308,148,375,242]],
   [189,159,188,244, 'M80 239 L145 237 L162 240 L217 242 L243 249 H326', [157,187,133,218,119,164,50,253], [214,184,244,217,271,158,337,247]],
   [192,160,197,241, 'M111 241 L165 240 L222 239 L288 244 H350', [160,187,135,210,131,157,72,245], [221,186,253,195,299,158,389,194]],
   [208,162,200,242, '', [179,180,146,209,127,162,67,245], [202,184,252,174,303,179,401,172]],
   [194,162,199,244, 'M100 257 L173 246 H228 L297 244 H333', [164,188,145,219,140,163,225,199], [225,185,252,215,295,172,271,258]],
   [193,161,195,244, 'M97 242 L173 238 L222 240 L294 242 H336', [164,188,143,214,159,142,250,195], [222,185,257,209,274,144,228,229]],
   [184,161,196,243, 'M113 245 L169 238 L223 240 H336', [155,187,134,215,146,140,250,167], [214,186,247,205,269,133,223,222]],
   [162,164,208,239, 'M54 240 L132 240 L171 236 L232 230 H389', [147,194,108,236,63,218,8,296], [206,180,246,197,290,173,365,221]]
  ];
  const mantisKick=[
   null,
   [221,140,218,221, 'M116 226 L193 217 L246 219 L304 227 H380', [194,164,172,203,149,147,76,237], [248,162,284,197,311,132,378,230]],
   [224,138,220,221, 'M112 224 L195 218 L246 219 L279 224 H368', [197,163,169,196,144,139,70,227], [250,162,285,188,309,128,379,216]],
   [220,130,227,204, 'M112 210 L204 206 L235 197 L256 184 L324 180 L367 111', [196,154,168,193,142,136,68,227], [246,152,281,185,311,123,378,205]],
   [185,132,195,211, 'M91 216 L168 215 L213 207 L243 179 L334 171 L369 114', [161,159,135,194,107,137,37,220], [213,153,242,180,278,126,351,185]],
   [138,134,166,213, 'M44 218 L142 216 L179 202 L207 178 L262 139 L284 111', [121,162,99,199,65,154,10,233], [173,150,199,183,227,128,290,173]],
   [157,132,169,211, 'M64 218 L151 213 L190 203 L229 177 L278 153 L300 110', [135,157,113,193,83,140,17,224], [187,152,210,182,242,128,304,189]]
  ];
  function mantis(t,n,i,cold,strike){
    const pose=(n?mantisKick:mantisStrike)[i];
    if(!pose)return;
    const [neck,top,belt,bottom,hem,left,right]=pose;
    const clip=(s)=>t.clip(new Path2D(s));
    const erase=(s)=>{t.save();clip(s);t.clearRect(0,0,444,444);t.restore()};
    // Imame tik pirmą ramybės kadrą, o ne gretimas atlaso pozas.
    const backdrop=(s)=>{t.save();clip(s);t.drawImage(cold,0,0,444,444,0,0,444,444);t.restore()};
    // Ištiesto smūgio priekyje atsiduria priešinga ranka, matyti pasukta originali liemenė.
    const over=!n&&i===3;
    if(over){
      erase('M90 140 H166 L165 167 L174 168 Q169 200 173 226 H90Z');
      erase('M224 166 H425 V212 H233 L227 190 H224Z');
    }else{
      const b=!n&&i===7, raised=!n&&(i===6||i===5);
      erase(hem+' L396 80 L'+(neck+52)+' 93 L'+(neck+52)+' '+top+' L'+(neck-21)+' '+top+' L'+(neck-66)+' 168 L28 168 V228 Z');
      if(raised){
        // Dviejuose blokuose senieji ašmenys kirto akis. Tas pats neuždengtas veidas iš s4.
        const offset=i===5?0:-9;
        erase('M95 80 H312 V161 H95Z');
        t.save();t.translate(offset,0);clip('M117 84 H269 V162 H125Z');
        t.drawImage(strike,0,444,444,444,0,0,444,444);t.restore();
      }
      if(!n&&(b||i===1)){
        // Ties juosmeniu anksčiau buvusią geležtę pakeičia stovėsenos klostė.
        erase(b?'M76 220 L126 222 L250 228 L395 300 H77Z':'M67 205 L124 209 L230 243 L246 265 L148 277 H77Z');
        t.clearRect(0,249,444,195);
        t.save();t.translate(b?-9:-16,0);
        clip('M70 248 L176 245 L194 243 L219 239 L255 244 L308 248 H440 V444 H0 V250Z');
        t.drawImage(strike,0,0,444,444,0,0,444,444);t.restore();
        if(b) erase('M263 178 H396 V248 H308Z');
      }
      t.save();
      // Vienas kimono piešinys nuo kaklo iki to paties kadro diržo.
      const length=Math.hypot(bottom-top,belt-neck);
      t.translate(neck,top);t.rotate(Math.atan2(neck-belt,bottom-top));t.scale(1,length/85);t.translate(-206,-150);
      backdrop('M166 177 L183 160 L195 145 H220 L242 164 Q237 184 232 202 L229 229 L232 249 L171 249 L176 229 L175 203Z');
      t.restore();
    }
    const link=(x,y,j,k,u,v,a,b,s)=>{
      t.save();t.translate(x,y);
      t.rotate(Math.atan2(k-y,j-x));
      const r=Math.hypot(j-x,k-y)/Math.hypot(b-v,a-u);
      t.scale(r,Math.min(1.05,Math.max(.83,r)));t.rotate(-Math.atan2(b-v,a-u));t.translate(-u,-v);backdrop(s);t.restore();
    };
    function arm([x,y,a,b,j,k,tx,ty]){
      const white='M153 167 Q176 161 182 175 Q187 185 178 198 L155 226 Q147 234 138 224 L132 210Z';
      link(x,y,a,b,175,177,147,222,white);
      link(a,b,j,k,175,177,147,222,white);

      link(j,k,tx,ty,259,225,357,336,'M248 229 Q259 215 268 222 L291 232 L370 335 L357 349 L283 268Z');
      t.save();t.beginPath();t.arc(j,k,6.3,0,2*Math.PI);t.fillStyle='#efeae3';t.fill();
      t.strokeStyle='rgba(28,20,30,.8)';t.lineWidth=1.6;
      const bearing=Math.atan2(k-b,j-a);
      t.beginPath();t.arc(j,k,6.5,bearing-1,bearing+1.12);t.stroke();t.restore();
    }
    t.save();if(n||(i!==5&&i!==6))t.globalCompositeOperation='destination-over';arm(over?left:right);t.restore();
    arm(over?right:left);
  }

  // K37: tikrieji du delnai iš inventoriaus piešinio. Pirštai susigniaužia rengiantis
  // smūgiui ir po jo atsiveria. Spiriant delnas lieka virš pakelto kelio.
  const palmStrike=[
    [289,174,0,152,211,0],
    [253,176,-.04,114,224,.18],
    null, null,
    [266,172,-.15],
    [244,183,-.25],
    [245,182,-.22],
    null
  ];
  const palmKick=[null,[254,180,0,128,220,-.13],[254,171,0,138,213,-.12],[252,170,-.05,140,214,-.4],
    [246,175,-.06,139,220,-.53],[214,183,-.09,117,218,-.55],[232,168,-.1,128,216,-.5]];
  // Skirtingose pozose kinta nosies vieta ir galvos pasvirimas. Išlaikome
  // vientisą snukio liniją iš kortelės, be tik judesiuose atsirandančių ūsų.
  const muzzle37=[
    [[259,112],[230,112],[233,115],[267,115],[260,115],[229,115],[228,115],[184,103,-.42]],
    [null,[234,115],[236,113],[235,113],[227,113],[193,113],[208,113]],
    [[284,126],[289,158],[266,202],[279,203],[269,205],[289,204],[321,234],[386,312,.11]]
  ];
  function hands37(t,n,i,art){
    const [nx,ny,tilt]=muzzle37[n][i];
    t.save();t.translate(nx,ny);t.rotate(tilt||0);
    t.globalCompositeOperation='destination-out';
    const sleeping=n===2&&i===7;
    t.fill(new Path2D(sleeping?
      'M0 -2 Q2 12 -28 15 L-28 18 L19 20 L28 -16 L-3 -14Z':
      'M0 -3 Q2 12 -28 15 L-28 33 L13 33 L30 14 L30 -16 L-4 -14Z'));
    t.globalCompositeOperation='source-over';
    t.fillStyle='#efeae3';
    t.fill(new Path2D('M-34 7 Q-18 9 -5 5 Q-11 13 -34 15Z'));
    t.strokeStyle='#211f20';t.lineWidth=1.6;
    t.beginPath();t.moveTo(-31,15);t.quadraticCurveTo(3,12,0,-2);t.stroke();
    t.restore();
    if(n===2||!art)return;
    const row=(n?palmKick:palmStrike)[i];
    if(!row)return;
    const [x,y,r,a,b,d]=row;
    const part=(path,tx,ty,ang,u,v,scale)=>{
      t.save();t.translate(tx,ty);t.rotate(ang);t.scale(scale,scale);t.translate(-u,-v);
      t.clip(new Path2D(path));t.drawImage(art,0,0);t.restore();
    };
    t.save();
    t.beginPath();t.moveTo(x-6,y-11);t.lineTo(x+44,y+2);t.lineTo(x+59,y-74);t.lineTo(x+5,y-74);t.closePath();
    t.clip();t.clearRect(0,0,444,444);t.restore();
    part('M652 394 L675 360 L761 315 L781 378 L709 381 L663 427 L649 409Z',x,y,r,668,398,.66);
    if(a){
      // Uždengtą audinio raukšlę atkuria šešėlis po plaštaka.
      t.save();t.translate(a,b);t.rotate(d);
      const fold=t.createLinearGradient(22,-22,35,13);
      fold.addColorStop(0,'#1b1b20');fold.addColorStop(.5,'#393739');fold.addColorStop(1,'#0e0e14');
      t.fillStyle=fold;
      t.globalCompositeOperation='source-atop';
      t.fill(new Path2D('M4 -7 L21 -20 Q53 -43 58 -4 L56 15 L5 16Z'));
      t.restore();
      part('M594 548 Q608 525 624 532 L640 533 L680 498 L713 511 L735 512 L736 561 L614 571 L593 565Z',a,b,d,604,547,.76);
    }
  }

  // K24. Tas pats kailis ir varinis diržas kovojant, ilsintis ir inventoriuje.
  // Snukio galas ir posūkis. Spyrio veidą iš s0 perkelia lockFace.
  const wolfFace=[
    [[282,133],[248,134],[282,141],[325,149],[278,141],[265,140],[255,149],[194,120,-.61]],
    [],
    [[312,129],[314,167],[289,218],[292,221],[293,227],[315,236],[365,269],[402,347,.21]]
  ];
  // Ant viršutinės rankovės kartojame patį inventoriaus ženklą, su jo tušo kraštu.
  // Pora po jo nurodo kelio klostę. Užstotas kelias žymimas be koordinačių.
  const wolfCloth=[
    [[172,159,131,321,295,316],[144,167,119,322,290,320],[194,164,125,325,290,319],[260,167,143,319,308,321],
      [185,169,126,322,288,318],[169,170,123,322,285,320],[166,174,122,321,284,321],[136,189,125,327,286,321]],
    [null,[183,142,171,318,258,319],[185,140,225,309],[187,139,220,308],
      [146,142,191,316],[106,146,159,315],[131,143,167,317],null],
    [[181,156,135,326,288,320],[182,196,134,340,289,342],[161,251,133,381,287,381],[160,251,133,381,287,381],
      [163,246,128,379,282,379],[183,244,99,373],[229,275,93,331],[263,298,111,338]]
  ];
  function wolfTrim(t,n,i,coat){
    const [x,y,l,h,r,v]=wolfCloth[n][i];
    t.save();
    t.globalCompositeOperation='source-atop';
    t.translate(x,y);
    t.rotate(n===0&&i===3 ? .48 : n===2&&i===7 ? .65 : -.12);
    t.scale(-1,1);
    // Viršutinė dalis telpa po apykakle ir neliečia kailio.
    t.clip(new Path2D('M-28 15 L-11 -7 L-4 -14 L4 -13 L29 17 L14 16 L0 10 L-22 20Z'));
    t.drawImage(coat,372,346,66,42,-30,-16,60,37);
    t.restore();
    // Atspindžiai ties kelių klostėmis. Šviesa lieka audinio viduje.
    function fold(cx,cy,side){
      t.save();t.translate(cx,cy);t.scale(side,1);
      t.globalCompositeOperation='source-atop';
      const edge=t.createLinearGradient(-26,0,29,0);
      edge.addColorStop(0,'rgba(226,157,92,0)');
      edge.addColorStop(.63,'rgba(232,157,91,.56)');
      edge.addColorStop(1,'rgba(255,244,224,.8)');
      t.fillStyle=edge;
      t.fill(new Path2D('M-26 -8 Q-1 -5 26 -6 Q8 -4 5 -1 L13 -1 L-3 3 Q-9 -2 -26 -8 M-22 12 Q-8 7 11 2 L4 6Z'));
      t.restore();
    }
    fold(l,h,-1);
    if(r)fold(r,v,1);
  }

  function wolf24(t,n,i,coat,asleep){
    const nose=wolfFace[n][i];
    if(!nose||!coat||(n===2&&i===7&&!asleep))return;
    wolfTrim(t,n,i,coat);
    const [x,y,a=-.08]=nose;
    t.save();
    t.translate(x,y);t.rotate(a);
    t.globalCompositeOperation='destination-out';
    const sleep=n===2&&i===7;
    t.fill(new Path2D(sleep?
      'M-160 -170 H21 V0 L-12 8 L-19 -8 L-91 -48 L-135 -105Z':
      'M-156 -136 H23 L13 -14 L4 5 L-25 7 L-50 -4 L-98 -23 L-147 -24Z'));
    t.globalCompositeOperation='source-over';
    t.scale(-.84,.84);t.translate(-255,-378);
    t.clip(new Path2D('M238 220 H482 L474 362 L413 332 L422 351 L392 334 L403 347 L382 353 L395 361 L371 358 L376 371 L354 365 L362 375 L349 370 L342 377 L322 373 L310 376 L288 381 L264 392 L234 390Z'));
    t.drawImage(coat,0,0);
    if(n===2&&(i===2||i===7)&&asleep){
      // Uždengia tik atmerktą akį po antakiu.
      t.clip(new Path2D('M277 357 Q284 339 309 345 L312 359 L283 369Z'));
      t.drawImage(asleep,-11,34);
    }
    t.restore();
  }

  async function cells(A, sheets, act, detail, sleeping) {
    var an = act.anchors, fr = act.frames, nr = A.nr, out = {}, e0 = measure(sheets[0], 0, nr, 0), unit = A.cfg[0] / (e0.max - e0.min + 1) * CELL, support = PX + (an.strike[0][9] - an.strike[0][0]) * unit, e1 = measure(sheets[1], 0, nr, 1);
    for (var n = 0; n < 3; n++) {
      var a = an[['strike', 'kick', 'calm'][n]], ratio = n === 1 ? (e0.max - e0.min + 1) / (e1.max - e1.min + 1) : n === 2 ? A.cfg[2] : 1, f = unit * ratio;
      for (var i = 0; i < 8; i++) {
        if (A.dead) return null;
        var id = 'skc'[n] + i; if (n === 1 && (i === 0 || i === 7)) continue;   // spyrio pradžia ir pabaiga - smūgio stovėsena (žemiau)
        var F = fr[id]; if (!F || !F.head || !F.belt || !F.hip) throw Error('frame unavailable');
        var m = !i && !n ? e0 : measure(sheets[n], i, nr, n), r = a[i], dx = n === 2 ? PX - r[0] * f : support - r[9] * f, dy = FLOOR - (m.max + 1) * f / CELL;
        if (n === 1 && nr === 'K14') dx -= 6;
        if (nr === 'K06' && n < 2) mantis(m.out.getContext('2d'), n, i, sheets[2], sheets[0]);
        if (nr === 'K37') hands37(m.out.getContext('2d'), n, i, detail);
        if (nr === 'K24') wolf24(m.out.getContext('2d'), n, i, detail, sleeping);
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

  /** R9, vieną kartą įkeliant: k1..k6 su s0 veidu (FACES) ir tarpiniai b1..b4 (RIG). Paruošiama scenos drobėse, laikoma tik nupiešta dalis.
      Galva ir veidas (sruogų šaknys, posūkis, pataisos) - kaip s0 + poslinkis; kiti taškai lieka ant spiriančio kūno. Pakeisti paveikslėliai atiduodami (close) */
  async function rig9(A, c, parts) {
    var nr = A.nr, R = RIG[nr], F = FACES[nr]; if (!R && !F) return true;
    var board = function () { var v = document.createElement('canvas'); v.width = W; v.height = H; return v; }, S = board(), D = board(), O = board();
    var gS = S.getContext('2d', { willReadFrequently: true }), gD = D.getContext('2d', { willReadFrequently: true }), gO = O.getContext('2d', { willReadFrequently: true }), s0 = c.s0;
    var stage = function (g, cell) { g.clearRect(0, 0, W, H); g.drawImage(cell.img, cell.dx, cell.dy, cell.f, cell.h || cell.f); };
    var fresh = function () { gO.setTransform(1, 0, 0, 1, 0, 0); gO.clearRect(0, 0, W, H); return gO; };
    var move = function (p, o) { return [p[0] + o[0], p[1] + o[1]]; };
    var drop = function () { Object.keys(c).forEach(function (id) { var b = c[id].img; if (b && b.close) b.close(); }); };
    var put = async function (cell) {   // nupiešta O dalis - atskiras paveikslėlis savo dydžio (piešiant - be ištempimo)
      var d = gO.getImageData(0, 0, W, H).data, x0 = W, y0 = H, x1 = -1, y1 = -1;
      for (var y = 0, i = 3; y < H; y++) for (var x = 0; x < W; x++, i += 4) if (d[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
      if (x1 < 0) throw Error('empty frame');
      var w = x1 - x0 + 1, h = y1 - y0 + 1;
      return Object.assign(cell, { img: await cut(O, x0, y0, w, h), dx: x0, dy: y0, f: w, h: h });
    };
    try {
      stage(gS, s0);
      // galvos ir veido sruogų pataisos - iš s0, kitų - iš paties kadro
      var adj = function (cell) { return parts.map(function (s, i) { var q = s.anchor === 'head' || s.anchor === 'face' ? s0.adj : cell.adj; return q && q[i] || null; }); };
      if (F) for (var j = 1; j <= 6; j++) {
        var id = 'k' + j, cell = c[id]; if (!cell) continue;
        if (A.dead) { drop(); return false; }
        stage(gD, cell); var off = lockFace(nr, id, S, D, fresh()); if (!off) continue;
        var old = cell.img;
        c[id] = await put(Object.assign({}, cell, { head: move(s0.head, off), face: move(s0.face, off), hrot: s0.rot || 0, adj: adj(cell) }));
        if (old && old.close) old.close();
        await nap();
      }
      if (R) {
        for (var b = 1; b <= 4; b++) {
          if (A.dead) { drop(); return false; }
          var bent = nr === 'K06' && b === 4, from = bent ? c.k1 : s0;
          if (bent) stage(gD, from);
          var progress = nr === 'K06' && b === 3 ? .63 : b / 5;
          var sh = breakdown(nr, s0, c.k1, progress, bent ? D : S, fresh(), bent);
          var q = { rot: from.rot, adj: from.adj };
          if (bent) q.hrot = from.hrot;
          ['head', 'belt', 'hip', 'face', 'arm', 'torso'].forEach(function (an) { q[an] = move(from[an], sh); });
          c['b' + b] = await put(q);
          await nap();
        }
        // R9.1: l1 - kelias pakeliamas tarp k1 ir k2 (tik LIFT kovotojams); šaltinis - jau sudėtas k1 (su s0 veidu) savo vietoje scenoje
        var seq = KICK9.slice();
        if (LIFT[nr]) {
          if (A.dead) { drop(); return false; }
          var k1 = c.k1; stage(gD, k1); var ls = chamber(nr, D, fresh()), l = { rot: k1.rot, hrot: k1.hrot, adj: k1.adj };
          ['head', 'belt', 'hip', 'face', 'arm', 'torso'].forEach(function (an) { l[an] = move(k1[an], ls); });
          c.l1 = await put(l);
          seq.push(['l1', .142], ['l1', .761]);
          await nap();
        }
        if (RET3[nr]) seq.push(['k3', .701]);   // grįžtant k6 → k3 → k2 (išrinkta palyginus kadrų siluetus)
        A.kick9 = seq.sort(function (x, y) { return x[1] - y[1]; });   // vieną kartą įkeliant: ir dabartiniam, ir ankstesniam judesiui
      }
      if (A.dead) { drop(); return false; }
      return true;
    } catch (e) { drop(); throw e; }   // laikini paveikslėliai atiduodami, toliau - senas judesys (load catch)
    finally { S.width = S.height = D.width = D.height = O.width = O.height = 1; }
  }

  // R11: K26 s1 (smūgis ir gautas smūgis) - rankovėje dingsta juodas peties žiedas. Įkeliant vieną kartą: tamsus s0 žiedo tušas (tik žiedo kontūro viduje)
  // perkeliamas ant tos pačios rankovės s1 (vidurys 356,245 → 347,249, mastelis .9) ir padauginamas (multiply) tik ant nepermatomos, ne juodos s1 rankovės:
  // raukšlės matosi pro tušą, kontūras ir atlapas (juodi) nekeičiami. s1 dydis, vieta ir taškai - tie patys. Nepavyko - lieka originalus s1
  var RING26 = { at: [356, 245], to: [347, 249], k: .9,
    pts: [[338, 242], [340, 238], [345, 234], [351, 231], [359, 230], [365, 232], [370, 236], [373, 242], [373, 247], [371, 252], [367, 257], [361, 260], [354, 258], [345, 254], [339, 249]] };
  async function ring26(c) {
    var s0 = c.s0, s1 = c.s1; if (!s0 || !s0.img || !s1 || !s1.img) return;
    var R = RING26, mk = function (w, h) { var v = document.createElement('canvas'); v.width = w; v.height = h; return v; };
    var S = mk(W, H), g = S.getContext('2d', { willReadFrequently: true });
    g.drawImage(s0.img, s0.dx, s0.dy, s0.f, s0.h || s0.f);
    g.globalCompositeOperation = 'destination-in'; shape(g, R.pts); g.fill(); g.globalCompositeOperation = 'source-over';   // tik žiedo kontūro vidus
    var a = g.getImageData(0, 0, W, H), d = a.data, i;
    for (i = 0; i < d.length; i += 4) { var lum = .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]; d[i + 3] = Math.round(d[i + 3] * smooth((150 - lum) / 90)); }   // tik tamsus tušas
    g.putImageData(a, 0, 0);
    var im = s1.img, iw = im.width, ih = im.height, kx = iw / s1.f, ky = ih / (s1.h || s1.f);
    var T = mk(iw, ih), t = T.getContext('2d', { willReadFrequently: true }), M = mk(iw, ih), m = M.getContext('2d', { willReadFrequently: true });
    m.setTransform(kx * R.k, 0, 0, ky * R.k, kx * (R.to[0] - R.k * R.at[0] - s1.dx), ky * (R.to[1] - R.k * R.at[1] - s1.dy)); m.drawImage(S, 0, 0); m.setTransform(1, 0, 0, 1, 0, 0);
    t.drawImage(im, 0, 0);
    var bb = t.getImageData(0, 0, iw, ih), b = bb.data, q = m.getImageData(0, 0, iw, ih).data, any = 0;
    // tik nepermatoma ir ne juoda s1 vieta (kontūras, atlapas - juodi - lieka kaip buvo). Patamsinamos tik spalvos (kaip multiply), permatomumas - baitas į baitą tas pats
    for (i = 0; i < q.length; i += 4) {
      var qa = q[i + 3] / 255; if (!qa || b[i + 3] < 250 || .299 * b[i] + .587 * b[i + 1] + .114 * b[i + 2] < 60) continue;
      for (var ch = 0; ch < 3; ch++) b[i + ch] = Math.round(b[i + ch] * ((1 - qa) + qa * q[i + ch] / 255));
      any = 1;
    }
    if (!any) return;
    t.putImageData(bb, 0, 0);
    var out = await bitmap(T), old = s1.img;
    c.s1 = Object.assign({}, s1, { img: out }); if (old && old !== out && old.close) old.close();
    S.width = S.height = M.width = M.height = 1;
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
    put();
  }

  // R12: glostymas viena ranka (K06, K16, K17). c3 ↔ c4 keitė ir laisvą ranką, veidą, kimono (šuolis 4 kartus per glostymą). Dabar visą glostymą - c3 kūnas ir ta pati laisva ranka,
  // o siekiančios rankos dilbis tik standžiai pasisuka per alkūnę (ne tempimas): from - c3 (K17 pakelta, kad ranka nelįstų į gyvūnėlį), to - c4, tarp jų c3a, c3b, c3c (1/4, 2/4, 3/4).
  // K06: c3 galas 615,344 → ~609,376 (+.22 rad - glosto už ausų, ne pilvą). at - alkūnė, ax - dilbio ašis; dilbis - c3 taškai juostoje išilgai ašies: nuo s0 px (pjūvis tamsiame
  // rankogalyje) iki s1, up px aukštyn, down px žemyn; kūnas - visa kita, 2 px užeina po dilbiu (be siūlės). Alkūnės tarpas užpildomas tuo pačiu dilbio pradžios ruožu (root px),
  // pasuktu mažais žingsniais. join - tik su dilbiu sujungti taškai (kelis lieka kūne). Kas nors nepavyko - lieka c3 ↔ c4
  var BLADE = {
    K06: { at: [468, 333], ax: .0747, from: 0, to: .22, s0: 9, root: 10, s1: 178, up: 17, down: 14, soft: 3 },
    K16: { at: [492, 345], ax: 0, from: 0, to: .31, s0: 3, root: 9, s1: 104, up: 36, down: 17, soft: 2 },
    K17: { at: [474, 366], ax: .218, from: -.16, to: .06, s0: 5, root: 8, s1: 88, up: 14, down: 14, join: 1 }
  }, BID = ['c3a', 'c3b', 'c3c', 'c4'];
  /** Glostymo eilė su tarpinėmis ekspozicijomis: c3 → c4 ir atgal antroje intervalo pusėje (pirma pusė laikoma, kaip piešta), c4 ir prisilietimai - tie patys */
  function strokes(L) {
    var o = [];
    for (var i = 0; i < L.length; i++) {
      o.push(L[i]); var a = L[i][0], b = L[i + 1] && L[i + 1][0], dt = b ? L[i + 1][1] - L[i][1] : 0;
      if (a === 'c3' && b === 'c4' || a === 'c4' && b === 'c3') for (var j = 0; j < 3; j++) o.push([BID[a === 'c3' ? j : 2 - j], L[i][1] + dt * (.55 + .15 * j)]);
    }
    return o;
  }
  /** Scenos taškas p, pasuktas apie alkūnę B.at kampu a */
  function spin(B, p, a) { var x = p[0] - B.at[0], y = p[1] - B.at[1], c = Math.cos(a), s = Math.sin(a); return [B.at[0] + x * c - y * s, B.at[1] + x * s + y * c]; }
  async function blade(A, c, B) {
    var c3 = c.c3; if (!c3 || !c3.img || !c.c4) return false;
    var mk = function () { var v = document.createElement('canvas'); v.width = W; v.height = H; return v; }, keep = [], made = {};
    var S = mk(); keep.push(S);
    try {
      var g = S.getContext('2d', { willReadFrequently: true }); g.drawImage(c3.img, c3.dx, c3.dy, c3.f, c3.h || c3.f);
      var d = g.getImageData(0, 0, W, H).data, N = W * H, band = new Uint8Array(N), cx = B.at[0], cy = B.at[1], ux = Math.cos(B.ax), uy = Math.sin(B.ax), x, y, i, j, s, p;
      for (y = 0, i = 0; y < H; y++) for (x = 0; x < W; x++, i++) {
        if (!d[i * 4 + 3]) continue;
        s = (x - cx) * ux + (y - cy) * uy; p = (y - cy) * ux - (x - cx) * uy;
        if (s >= B.s0 && s <= B.s1 && p >= -B.up && p <= B.down) band[i] = 1;
      }
      var arm = band;
      if (B.join) {   // nuo ašies vidurio per nepermatomus taškus (8 kaimynai), paskui 2 px kraštas - be šešėlio buvusioje vietoje; nesujungtas kelis lieka kūne
        arm = new Uint8Array(N); var Q = new Int32Array(N), q0 = 0, q1 = 0, mid = (B.s0 + B.s1) / 2, seed = -1;
        for (j = 0; j <= Math.max(B.up, B.down) && seed < 0; j++) for (var sg = -1; sg <= 1 && seed < 0; sg += 2) { var sx = Math.round(cx + mid * ux - j * sg * uy), sy = Math.round(cy + mid * uy + j * sg * ux), sk = sy * W + sx; if (band[sk] && d[sk * 4 + 3] > 16) seed = sk; }
        if (seed < 0) return false;
        arm[seed] = 1; Q[q1++] = seed;
        while (q0 < q1) {
          var k = Q[q0++], kx = k % W, ky = (k - kx) / W;
          for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var nx = kx + dx, ny = ky + dy, nk = ny * W + nx; if (nx < 0 || ny < 0 || nx >= W || ny >= H || arm[nk] || !band[nk] || d[nk * 4 + 3] <= 16) continue; arm[nk] = 1; Q[q1++] = nk; }
        }
        for (var r = 0; r < 2; r++) { var add = []; for (i = 0; i < N; i++) if (band[i] && !arm[i]) { x = i % W; if (x > 0 && arm[i - 1] || x < W - 1 && arm[i + 1] || i >= W && arm[i - W] || i + W < N && arm[i + W]) add.push(i); } add.forEach(function (z) { arm[z] = 1; }); }
      }
      var base = g.createImageData(W, H), am = g.createImageData(W, H), rt = g.createImageData(W, H), n = 0;
      for (y = 0, i = 0; y < H; y++) for (x = 0; x < W; x++, i++) {
        var o4 = i * 4; if (!d[o4 + 3]) continue;
        s = (x - cx) * ux + (y - cy) * uy;
        if (B.soft) {   // R13: pjūvis - ne kieta linija: kūnas išnyksta, dilbis atsiranda per soft px, niekur nepiešiama dvigubai
          var w = 0;
          if (arm[i]) w = Math.max(0, Math.min(1, (s - B.s0) / B.soft));
          for (j = 0; j < 3; j++) base.data[o4 + j] = d[o4 + j]; base.data[o4 + 3] = Math.round(d[o4 + 3] * (1 - w));
          if (arm[i]) {
            n++; for (j = 0; j < 3; j++) am.data[o4 + j] = rt.data[o4 + j] = d[o4 + j]; am.data[o4 + 3] = Math.round(d[o4 + 3] * w);
            if (s < B.s0 + B.root) rt.data[o4 + 3] = Math.round(d[o4 + 3] * Math.max(0, Math.min(1, (B.s0 + B.root - s) / 3)));   // šaknies galas - švelnus, ne tamsi juostelė
          }
          continue;
        }
        if (!arm[i] || s < B.s0 + 2) for (j = 0; j < 4; j++) base.data[o4 + j] = d[o4 + j];
        if (arm[i]) { n++; for (j = 0; j < 4; j++) am.data[o4 + j] = d[o4 + j]; if (s < B.s0 + B.root) for (j = 0; j < 4; j++) rt.data[o4 + j] = d[o4 + j]; }
      }
      if (n < 400) return false;   // dilbio nerasta
      var put = function (im) { var v = mk(); keep.push(v); v.getContext('2d').putImageData(im, 0, 0); return v; }, Bs = put(base), As = put(am), Rs = put(rt), O = mk(), o = O.getContext('2d', { willReadFrequently: true }); keep.push(O);
      var turn = function (img, a) { o.save(); o.translate(cx, cy); o.rotate(a); o.translate(-cx, -cy); o.drawImage(img, 0, 0); o.restore(); };
      var list = (B.from ? [['c3', B.from]] : []).concat(BID.map(function (id, e) { return [id, B.from + (B.to - B.from) * (e + 1) / 4]; }));
      for (var e = 0; e < list.length; e++) {
        if (A.dead) return false;
        var th = list[e][1], m = Math.ceil(Math.abs(th) / .035), q;
        o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, W, H);
        if (B.soft) {   // R13: alkūnės tarpas - viena šaknies kopija kiekviename taške (didžiausias permatomumas, ne sluoksnių suma - be tamsaus pleišto), po kūnu
          // šaknies taškai - ne toliau kaip R nuo alkūnės (posūkis atstumo nekeičia): skaičiuojama tik kvadrate aplink ją, ne visoje scenoje
          var R = Math.ceil(Math.sqrt((B.s0 + B.root) * (B.s0 + B.root) + Math.max(B.up, B.down) * Math.max(B.up, B.down)) + 3);
          var bx = Math.max(0, Math.floor(cx - R)), by = Math.max(0, Math.floor(cy - R)), bw = Math.min(W, Math.ceil(cx + R)) - bx, bh = Math.min(H, Math.ceil(cy + R)) - by;
          var U = o.createImageData(bw, bh), u = U.data;
          for (q = 0; q < m; q++) {
            o.clearRect(bx, by, bw, bh); turn(Rs, th * q / m);
            var rq = o.getImageData(bx, by, bw, bh).data; for (i = 3; i < rq.length; i += 4) if (rq[i] > u[i]) { u[i - 3] = rq[i - 3]; u[i - 2] = rq[i - 2]; u[i - 1] = rq[i - 1]; u[i] = rq[i]; }
          }
          o.clearRect(bx, by, bw, bh); o.putImageData(U, bx, by); o.drawImage(Bs, 0, 0);
        } else { o.drawImage(Bs, 0, 0); for (q = 0; q < m; q++) turn(Rs, th * q / m); }
        turn(As, th);
        var px = o.getImageData(0, 0, W, H).data, x0 = W, y0 = H, x1 = -1, y1 = -1;
        for (y = 0, i = 3; y < H; y++) for (x = 0; x < W; x++, i += 4) if (px[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
        if (x1 < 0) return false;
        made[list[e][0]] = Object.assign({}, c3, { img: await cut(O, x0, y0, x1 - x0 + 1, y1 - y0 + 1), dx: x0, dy: y0, f: x1 - x0 + 1, h: y1 - y0 + 1 });   // taškai (galva, diržas, …) - c3: kūnas tas pats
        await nap();
      }
      if (A.dead) return false;
      var gone = [c.c4.img]; if (made.c3) gone.push(c.c3.img);
      Object.keys(made).forEach(function (id) { c[id] = made[id]; }); made = {}; gone.forEach(function (b) { if (b && b.close) b.close(); });
      // gyvūnėlio kakta - tarp c3 ir c4 pirštų, c4 aukštyje (game-ink.js petRoom): CFG taškai pasukti kartu su dilbiu
      var tp = CFG[A.nr] && CFG[A.nr][1], tipAt = function (a) { var z = spin(B, [PX + tp[0][0], FLOOR - tp[0][1]], a); return [Math.round(z[0] - PX), Math.round(FLOOR - z[1])]; };
      if (tp) A.tip = [tipAt(B.from), tipAt(B.to)];
      A.seq = { pet: strokes(SEQ.pet), petsit: strokes(SEQ.petsit) };
      return true;
    } finally {
      Object.keys(made).forEach(function (id) { var b = made[id].img; if (b && b.close) b.close(); });   // nepavyko - laikini paveikslėliai atiduodami
      keep.forEach(function (v) { v.width = v.height = 1; });
    }
  }

  // R13: vieno kadro pataisa iš to paties kovotojo piešinio (vieną kartą įkeliant). edit(g, stage) piešia scenoje; nauja - tik nupiešta dalis, taškai - tie patys.
  // Nepavyko arba nieko nepakeista - lieka originalas; laikina drobė sumažinama, senas paveikslėlis atiduodamas (close)
  async function mend(c, id, edit) {
    var cell = c[id]; if (!cell || !cell.img) return;
    var mk = function () { var v = document.createElement('canvas'); v.width = W; v.height = H; return v; }, keep = [], S = mk(); keep.push(S);
    var stage = function (cl) { var v = mk(); keep.push(v); v.getContext('2d').drawImage(cl.img, cl.dx, cl.dy, cl.f, cl.h || cl.f); return v; };
    try {
      var g = S.getContext('2d', { willReadFrequently: true }); g.drawImage(cell.img, cell.dx, cell.dy, cell.f, cell.h || cell.f);
      if (!edit(g, stage)) return;
      var px = g.getImageData(0, 0, W, H).data, x0 = W, y0 = H, x1 = -1, y1 = -1;
      for (var y = 0, i = 3; y < H; y++) for (var x = 0; x < W; x++, i += 4) if (px[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
      if (x1 < 0) return;
      var img = await cut(S, x0, y0, x1 - x0 + 1, y1 - y0 + 1), old = cell.img;
      c[id] = Object.assign({}, cell, { img: img, dx: x0, dy: y0, f: x1 - x0 + 1, h: y1 - y0 + 1 });
      if (old && old !== img && old.close) old.close();
    } finally { keep.forEach(function (v) { v.width = v.height = 1; }); }
  }
  var MEND = {
    // K08 s4: ištiestoje rankoje 3 pirštų galai (s1 - 4). Nykštys su jungtimi prie delno - iš paties s1 (pagalvėlė 477,235 → 459,259, poslinkis -18,+24),
    // tik daugiakampio viduje (be žandikaulio), piešiamas UŽ s4 delnu (destination-over): s4 kontūras ir pirštai lieka viršuje, penkto piršto nėra.
    // R14: +5,+8 nuo R13 - nykštys nebe smiliaus aukštyje (neatrodo kaip ketvirtas pirštas), tarpas iki smiliaus artimesnis s0/s1; jungtis dar giliau po delnu ir riešu
    K08: function (c) {
      return mend(c, 's4', function (g, stage) {
        if (!c.s1 || !c.s1.img) return false;
        var T = stage(c.s1), t = T.getContext('2d');
        t.globalCompositeOperation = 'destination-in'; shape(t, [[467, 225], [478, 222], [487, 228], [492, 238], [492, 250], [485, 255], [476, 249], [467, 242]]); t.fill();
        g.save(); g.globalCompositeOperation = 'destination-over'; g.drawImage(T, -18, 24); g.restore(); return true;
      });
    },
    // K13 s1: galinė (atraminė) pėda nuslysta 10-14 px į dešinę ir grįžta. Žemiau y 420, x 278-357 - s0 galinė kulkšnis ir pėda; y 420-425 - švelnus perėjimas
    // (kontūrai ten jau sutampa: s1 x 294-330, s0 x 297-332). Kelis, kita koja, galva ir taškai nekeičiami
    K13: function (c) {
      return mend(c, 's1', function (g, stage) {
        if (!c.s0 || !c.s0.img) return false;
        var X0 = 278, X1 = 358, Y0 = 420, F = 5, w = X1 - X0, h = H - Y0, a = g.getImageData(X0, Y0, w, h), b = stage(c.s0).getContext('2d').getImageData(X0, Y0, w, h), p = a.data, q = b.data;
        for (var y = 0, i = 0; y < h; y++) {
          var k = Math.min(1, y / F);
          for (var x = 0; x < w; x++, i += 4) {
            var aa = p[i + 3] * (1 - k), bb = q[i + 3] * k, al = aa + bb;
            if (al < .5) { p[i + 3] = 0; continue; }
            for (var j = 0; j < 3; j++) p[i + j] = Math.round((p[i + j] * aa + q[i + j] * bb) / al);
            p[i + 3] = Math.round(al);
          }
        }
        g.putImageData(a, X0, Y0); return true;
      });
    }
  };

  var ACT = {};
  /** Įkelia vieno kovotojo lapus ir sruogų tekstūrą. base - lapų aplankas (…/actions/cels/?v=), live - gyvų duomenų (…/assets/?v=). Pažadas: true - paruošta */
  function load(nr, base, live) {
    if (!CFG[nr]) return Promise.resolve(false);
    var A = ACT[nr]; if (A) return A.promise;
    A = ACT[nr] = { nr: nr, state: 1, cfg: CFG[nr] };
    A.promise = (async function () {
      try {
        var M = await motion(base), act = M.actors && M.actors[nr];
        if (!act || !act.anchors || !act.frames || !Array.isArray(act.parts)) throw Error('anchors unavailable');
        var got = await Promise.all([img(url(live, nr + '-idle-atlas.webp')), img(url(base, nr + '-strike.webp')), img(url(base, nr + '-kick.webp')), img(url(base, nr + '-calm.webp')),
          nr === 'K20' ? json(url(live, nr + '-idle.json'), 'rig') : null,
          nr === 'K37' ? img(url(live, 'K37-idle-still.webp')).catch(() => null) :
            nr === 'K24' ? img(url(live, 'K24-idle-body.webp')).catch(() => null) : null,
          nr === 'K24' ? img(url(live, 'K24-meditate-body.webp')).catch(() => null) : null]);
        if (A.dead) return false;
        if (nr === 'K20') { var full = got[4] && got[4].full; if (!full || full.length < 12) throw Error('tails unavailable'); A.fan = full; }
        var g = ensureGL(), parts = act.parts.map(function (s, i) { return flame(Object.assign({}, s, { _i: i }), FLAME[nr]); });   // kopijos: taškų masyvas pakeičiamas nauju, ne perrašomas
        if (!parts.length && !A.fan) throw Error('no strands');
        var c = await cells(A, got.slice(1, 4), act, got[5], got[6]); if (!c || A.dead) return false;
        if (nr === 'K26') { try { await ring26(c); } catch (e) { /* lieka originalus s1 */ } }   // R11: peties žiedas s1 kadre
        if (MEND[nr]) { try { await MEND[nr](c); } catch (e) { /* lieka originalus kadras */ } }   // R13: K08 nykštys s4, K13 galinė pėda s1
        if (BLADE[nr] && !parts.some(function (s) { return s.anchor === 'arm'; })) { try { await blade(A, c, BLADE[nr]); } catch (e) { /* lieka c3 ↔ c4 */ } }   // R12: glosto viena ranka (K06, K16, K17)
        if (!(await rig9(A, c, parts))) return false;   // R9: tas pats veidas spyryje ir tarpiniai kadrai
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
    var A = ACT[o.nr], S = A && seqOf(A, o.seq); if (!A || A.state !== 2 || !S || A.gl !== gl || !gl || gl.isContextLost()) return false;
    var t = o.time - T0, t0 = (o.t0 || o.time) - T0, pv = o.prev && seqOf(A, o.prev.seq) && typeof o.prev.phase === 'function' ? o.prev : null;
    var rotOf = function (e, an) { return an === 'head' && e.hrot != null ? e.hrot : (e.rot || 0); };   // R9: spyryje galva sukasi kaip s0 veidas, liemuo - kaip kūnas
    var base = function (seq) { return seq === 'med' || seq === 'petsit' ? 'c2' : seq === 'sleep' ? 'c7' : seq === 'pet' || seq === 'calm' ? 'c0' : 's0'; };
    var pick = function (L, ph, q) { var p = ph(q + T0), id = L[0][0]; for (var i = 1; i < L.length && L[i][1] <= p; i++) id = L[i][0]; return id; };
    // iki šios sekos - ankstesnė (jos gale ramus kadras): sruogos atsilieka tolygiai ir pasibaigus judesiui, ir prasidedant kitam
    var key = function (q) { if (q >= t0) return pick(S, o.phase, q); if (!pv) return base(o.seq); return q < pv.t0 - T0 ? base(pv.seq) : pick(seqOf(A, pv.seq), pv.phase, q); };
    var name = key(t), cell = A.cells[name]; if (!cell) return false;
    // sruogų laikrodis vienas visam laikui (ne nuo judesio pradžios) - tarp judesių ir ramybėje nešokinėja; sumažinus judesį - lėtesnis
    var k = o.k, f = o.facing < 0 ? -1 : 1, w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k)), red = !!o.reduced, tt = red ? t * .4 : t, wind = -.7 + .23 * Math.sin(tt * 1.52);
    if (glc.width < w) glc.width = w; if (glc.height < h) glc.height = h;
    var clearGL = function () { var y0 = glc.height - h; gl.viewport(0, y0, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST); };
    var put = function () { ctx.drawImage(glc, 0, 0, w, h, 0, 0, W, H); };   // GL apačioje-kairėje (0, y0) = drobės viršus
    // Šaknys kaip K25 (game-k25.js dynamics): 7 laiko taškai ±111 ms (svoriai 1,3,6,8,6,3,1), tik praeitis (iki t). Šaknis prie nupiešto taško - ne toliau nei 7/4 px
    // (plaukai), 17/14 (klubai - uodega), diržas - prisegtas; atsilikimas × .38 / .31. Posūkis tolygus tuo pačiu vidurkiu. Skaičiuojama vieną kartą kiekvienam laiko taškui
    var W7 = [1, 3, 6, 8, 6, 3, 1], memo = {}, avg = function (q, an) {
      var mk = an + Math.round(q * 1e4), v = memo[mk]; if (v) return v; var sx = 0, sy = 0, sr = 0;
      for (var j = -3; j <= 3; j++) { var e = A.cells[key(Math.min(q + j * .037, t))], p = e[an], w = W7[j + 3] / 28; sx += w * p[0]; sy += w * p[1]; sr += w * rotOf(e, an); }
      return (memo[mk] = [sx, sy, sr]);
    };
    var pass = function (front) {
      clearGL(); A.engine.adj = cell.adj;
      ['head', 'hip', 'belt', 'face', 'arm', 'torso'].forEach(function (an) {
        if (!A.has[an + (front ? 1 : 0)]) return;
        if (an === 'belt' && (/^c[5-7]$/.test(name) || (name === 'k3' && o.nr === 'K12'))) return;   // diržo galai paslėpti ten pat, kur studijoje
        var x = cell[an], rk = an === 'head' ? 1 : an === 'torso' ? .58 : 0, lx = an === 'hip' ? 17 : an === 'belt' ? 0 : 7, ly = an === 'hip' ? 14 : an === 'belt' ? 0 : 4, at;   // galva ir veidas - v2.26 švelnus atsilikimas (≤ 7/4 px; visiškai prisegus spyrių siluetai išsiskyrė labiau)
        if (red) { var r0 = rk * rotOf(cell, an); at = function () { return { x: x[0], y: x[1], r: r0 }; }; }
        else {
          // šaknies posūkis - lygiai nupieštos galvos (neatitrūksta); galai seka tolygų posūkių vidurkį
          var p0 = avg(t, an), rx = x[0] + clamp(p0[0] - x[0], lx), ry = x[1] + clamp(p0[1] - x[1], ly), r1 = rk * rotOf(cell, an);
          at = function (q) { if (q >= t) return { x: rx, y: ry, r: r1 }; var v = avg(q, an); return { x: rx + .38 * (v[0] - p0[0]), y: ry + .31 * (v[1] - p0[1]), r: r1 + rk * (v[2] - p0[2]) }; };
        }
        A.engine.draw(tt, at, { wind: wind, view: [W, H], only: function (s) { return s.anchor === an && !!s.front === front; } });
      });
      put();
    };
    ctx.save(); ctx.setTransform(f * k, 0, 0, k, f > 0 ? 0 : w, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    if (A.fan) {   // glostant: sklandžiai suglaudžiama įeinant į c2 ir išskleidžiama grįžtant į c1 (pagal glostymo fazę); kovoje ir ramiai - kaip buvo
      var pt = o.seq === 'pet' || o.seq === 'petsit', pp = pt ? o.phase(t + T0) : 0, fold = pt ? smooth((pp - .06) / .09) * (1 - smooth((pp - .80) / .10)) : 0;
      fan(ctx, A, cell, tt, name, wind, clearGL, put, fold);
    }
    pass(false);
    ctx.drawImage(cell.img, cell.dx, cell.dy, cell.f, cell.h || cell.f);   // R9 kadrai - savo pločio ir aukščio (h), kiti kvadratiniai; vienas kūnas: smūgio akimirką be blankių ankstesnių kadrų (jie rodė antrą galvą ir kūną)
    pass(true);
    ctx.restore();
    return name;
  }
  window.KaratekaCels = Object.freeze({
    ids: Object.keys(CFG), load: load, draw: draw, keep: keep, release: release,
    state: function (nr) { return ACT[nr] ? ACT[nr].state : 0; }, error: function (nr) { return ACT[nr] && ACT[nr].error || ''; },
    count: function () { return Object.keys(ACT).length; }, tip: function (nr) { return ACT[nr] && ACT[nr].tip || (CFG[nr] ? CFG[nr][1] : null); }, reach: function (nr) { return ACT[nr] && ACT[nr].reach || 0; },
    stage: function (nr) { return CFG[nr] ? { W: W, H: H, PX: PX, FLOOR: FLOOR, height: CFG[nr][0] } : null; }
  });
})();
