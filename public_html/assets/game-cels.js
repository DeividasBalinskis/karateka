// Vienuolikos kovotojų judesiai (2026-12-18): smūgis, spyris, blokas, gautas smūgis ir glostymas - piešti kadrai (2D), o plaukai, uodegos ir diržo galai - gyvi.
// Lapai: img/zaidimas/ink-shadow/actions/cels/Kxx-strike|kick|calm.webp (4 × 2 kadrai), taškai - motion.json (kiekvienam kadrui: centras, žemė, galva, diržas, klubai, pėdos).
// Kadruose plaukų ir uodegų nėra: juos piešia tas pats gyvų plaukų variklis kaip namie (KaratekaLiving.Strands), perkelti nuo kovotojo gyvų duomenų (assets/Kxx-idle.json)
// ir prisegti prie galvos, klubų ir diržo kiekviename kadre. Gyvūnėlio čia nėra - jį valdo žaidimas.
// load(nr, lapai, gyvi) - tik reikiamam kovotojui; keep({nr: 1}) - kitus atiduoda. Be WebGL ar trūkstant failo - būsena 3: žaidimas rodo seną judesį.
// draw(ctx, o) piešia sceną W × H (scenos px): pėdos ties (PX, FLOOR), o.k - drobės px vienam scenos px, o.facing - kryptis. Grąžina rodomo kadro vardą arba false.
(function () {
  'use strict';
  var W = 824, H = 502, FLOOR = 459, PX = 397, CELL = 444, T0 = performance.now() / 1000;
  var clamp = function (v, n) { return Math.max(-n, Math.min(n, v)); }, sat = function (x) { return Math.min(1, Math.max(0, x)); }, smooth = function (x) { x = sat(x); return x * x * (3 - 2 * x); };
  // [ūgis scenoje, plaukų, uodegos ir diržo centrai gyvuose duomenyse, uodegos mostas, gyvumas, gyvi duomenys žiūri į kairę]
  var PRE = {
    K02: [345, [751, 575], [716, 592], [573, 675], 0, .55, 1],
    K05: [318, [365, 303], [306, 396], [399, 460], 0, .55],
    K12: [350, [348, 261], [272, 490], [405, 410], .32, .68],
    K13: [359, [410, 320], [363, 491], [448, 449], .59, .94],
    K15: [337, [481, 476], [444, 648], [617, 616], 0, .55],
    K34: [355, [368, 327], [376, 480], [518, 465], 0, .51],
    K01: [361, [549, 434], [483, 654], [622, 647], 0, .78],
    K14: [345, [386, 257], [398, 365], [383, 386], 0, .83, 1],
    K22: [347, [632, 398], [555, 483], [606, 671], 0, .62],
    K27: [369, [391, 266], [358, 452], [430, 436], .35, .86],
    K32: [357, [364, 250], [427, 431], [348, 397], .60, .92, 1]
  };
  // Pirštų galai glostant (scenos px nuo pėdų: į priekį, aukštyn) - c3 ir c4
  var TIPS = { K13: [[138, 70], [140, 58]], K02: [[174, 79], [171, 46]], K05: [[147, 50], [163, 39]], K12: [[173, 65], [178, 39]], K15: [[165, 90], [165, 47]], K34: [[180, 86], [175, 38]],
    K01: [[162, 90], [160, 39]], K14: [[175, 53], [185, 39]], K22: [[155, 79], [153, 50]], K27: [[152, 120], [147, 70]], K32: [[182, 101], [171, 60]] };
  var CALM = { K14: .94, K22: 1.03, K27: 1.03, K32: 1.02 };   // sėdinčiųjų lapo mastelis
  // Kadrų eilė judesiui: [kadras, nuo kurios fazės]. Smūgis ir spyris pataiko ties .4 (žaidimas tą akimirką sulygina - A.land). Glostymas - visa seka 2730 ms, ranka paliečia ties 760 ms
  var SEQ = {
    punch: [['s0', 0], ['s1', .08], ['s2', .31], ['s3', .40], ['s2', .64], ['s4', .70], ['s0', .80]],
    kick: [['k0', 0], ['k1', .05], ['k2', .14], ['k3', .22], ['k4', .34], ['k5', .40], ['k4', .62], ['k6', .67], ['k2', .74], ['k1', .80], ['k7', .86], ['s0', .93]],
    block: [['s5', 0], ['s6', .20], ['s5', .80], ['s0', .90]],
    hit: [['s7', 0], ['s1', .64], ['s0', .82]],
    pet: [['c0', 0], ['c1', .0586], ['c2', .1209], ['c3', .2784], ['c4', .3736], ['c3', .4487], ['c4', .5293], ['c3', .6062], ['c2', .6722], ['c1', .8791], ['c0', .9414]]
  };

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
  function inkClass() {   // tas pats variklis, tik uodega mosuoja ir niekas nelenda po žeme
    if (Ink) return Ink; var L = window.KaratekaLiving; if (!L || !L.Strands || !L.KIND) throw Error('Strands unavailable');
    var wind = L.wind;
    Ink = class extends L.Strands {
      chain(s, t, at, power) {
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
  var MODEL = {};
  function motion(base) {
    var u = url(base, 'motion.json'); if (MODEL[u]) return MODEL[u];
    return (MODEL[u] = fetch(u).then(function (r) { if (!r.ok) throw Error('motion unavailable'); return r.json(); }).catch(function (e) { delete MODEL[u]; throw e; }));
  }
  var nap = function () { return new Promise(function (r) { setTimeout(r, 0); }); };

  /** Vienas kadras 444 × 444: kraštų šydas nuvalomas (kaip studijoje), išmatuojamas tvirtai nupieštas aukštis */
  function measure(im, i) {
    var w = im.width / 4, h = im.height / 2, out = document.createElement('canvas'); out.width = out.height = CELL;
    var p = out.getContext('2d', { willReadFrequently: true }); p.drawImage(im, (i % 4) * w, Math.floor(i / 4) * h, w, h, 0, 0, CELL, CELL);
    var a = p.getImageData(0, 0, CELL, CELL), d = a.data, min = CELL, max = 0, mx = 0;
    for (var j = 3; j < d.length; j += 4) { var A = d[j]; if (A >= 128) { var y = (j / (CELL * 4)) | 0, x = (j >> 2) % CELL; if (y < min) min = y; if (y > max) max = y; if (x > mx) mx = x; } if (A < 74) d[j] = 0; else if (A < 160) d[j] = Math.round(A * (A - 74) / 86); }
    p.putImageData(a, 0, 0); return { out: out, min: min, max: max, mx: mx };
  }
  function bitmap(c) { return window.createImageBitmap ? createImageBitmap(c).catch(function () { return c; }) : Promise.resolve(c); }

  /** 24 kadrai scenoje: smūgio ir spyrio - priekinė (atraminė) pėda vietoje, sėdintys - per vidurį, visi ant žemės */
  async function cells(A, sheets, act) {
    var an = act.anchors, cfg = A.cfg, out = {}, e0 = measure(sheets[0], 0), unit = cfg.height / (e0.max - e0.min + 1) * CELL, support = PX + (an.strike[0][9] - an.strike[0][0]) * unit, e1 = measure(sheets[1], 0);
    for (var n = 0; n < 3; n++) {
      var a = an[['strike', 'kick', 'calm'][n]], ratio = n === 1 ? (e0.max - e0.min + 1) / (e1.max - e1.min + 1) : n === 2 ? CALM[A.nr] || 1 : 1, f = unit * ratio;
      for (var i = 0; i < 8; i++) {
        if (A.dead) return null;
        var m = !i && n < 2 ? [e0, e1][n] : measure(sheets[n], i), r = a[i], id = 'skc'[n] + i, dx = n === 2 ? PX - r[0] * f : support - r[9] * f, dy = FLOOR - (m.max + 1) * f / CELL, sock = act.trunk && act.trunk[id];
        if (id === 's3' || id === 'k5' || id === 'k4') A.reach = Math.max(A.reach || 0, dx + (m.mx + 1) * f / CELL - PX);   // kiek toli priekyje siekia kumštis ir pėda
        var arm = act.arm && act.arm[['strike', 'kick', 'calm'][n]] && act.arm[['strike', 'kick', 'calm'][n]][i];
        out[id] = { img: await bitmap(m.out), dx: dx, dy: dy, f: f, head: [dx + f * r[2], dy + f * r[3]], belt: [dx + f * r[4], dy + f * r[5]], hip: [dx + f * r[6], dy + f * r[7]], face: sock ? [dx + sock[0] * f, dy + sock[1] * f] : [dx + f * r[2], dy + f * r[3]],
          arm: arm ? [dx + arm[0] * f, dy + arm[1] * f] : [dx + f * r[2], dy + f * r[3]], torso: [dx + f * (r[2] * .45 + r[6] * .55), dy + f * (r[3] * .45 + r[7] * .55)] };
        await nap();
      }
    }
    out.k0 = out.k7 = out.s0;   // spyrio pradžia ir pabaiga - ta pati stovėsena kaip smūgio (pėdos nešokinėja)
    return out;
  }

  /** Gyvi plaukai, uodegos ir diržo galai nuo stovinčio kovotojo duomenų - prie galvos, klubų ir diržo (studijoje patikrintos taisyklės) */
  function retarget(id, cfg, d, model) {
    var KIND = window.KaratekaLiving.KIND, scale = cfg.height / d.box[3], dir = cfg.mirror ? -1 : 1, parts = [];
    d.full.forEach(function (s, i) {
      if ((id === 'K34' && (i >= 7 || i === 3 || i === 4)) || (id === 'K14' && i >= 4 && i < 7) || (id === 'K27' && (i === 5 || i === 8)) || (id === 'K32' && (i === 8 || i === 9))) return;
      if (id === 'K15' && s.layer === 'cord') return;
      if ((id === 'K13' && i === 6) || (id === 'K12' && i === 3)) return;
      var parent = s.layer;
      if (id !== 'K02' && s.layer === 'hair' && s.pts[0][1] > cfg.centers.cord[1] - 15) parent = 'tail';
      if (id === 'K22') parent = i < 7 ? 'hair' : 'cord';
      if (id === 'K27') parent = i === 7 ? 'tail' : i < 6 ? 'hair' : parent;
      var center = cfg.centers[parent], anchor = id === 'K22' && i === 6 ? 'face' : { hair: 'head', tail: 'hip', cord: 'belt' }[parent];
      if (!center || !anchor || !KIND[s.kind]) return;
      var bx = s.pts[0][0], by = s.pts[0][1], rx = (bx - center[0]) * scale * dir, ry = (by - center[1]) * scale;
      if (parent === 'hair') { rx = clamp(rx * .46, 21); ry = clamp(ry * .51, 30); }
      else if (parent === 'tail') { rx = clamp(rx * .24, 17) + 10; ry = clamp(ry * .24, 21) - 4; }
      else { rx = clamp(rx, 5); ry = 0; }
      if (id === 'K05' && i < 7) { var qu = [[16, -44], [-5, -32], [-28, -22], [-38, -1], [-32, -11], [13, -14], [-36, 12]][i]; rx = qu[0]; ry = qu[1]; }   // spygliai prie galvos ir nugaros
      if (id === 'K34') { anchor = 'arm'; rx = i >= 5 ? 0 : -7; ry = i >= 5 ? 0 : [-13, 1, 16][i]; }   // raiščiai prie rankos
      if (id === 'K15') { anchor = 'torso'; rx = [-25, -43, -34, 18][i]; ry = [-30, 10, 22, 10][i]; }
      if ((id === 'K12' && i === 3) || (id === 'K13' && (i === 1 || i === 6)) || (id === 'K05' && (i === 4 || i === 6))) { anchor = 'torso'; rx = -20; ry = -13; }
      var master = model.locks.filter(function (e) { return e.kind === s.kind; }), m = master[i % master.length] || KIND[s.kind], factor = scale * (parent === 'cord' ? .81 : parent === 'hair' ? .93 : 1);
      if (anchor === 'face') { rx = 0; ry = -5; }
      if (id === 'K02' && i === 0) { rx = -43; ry = 63; }
      var pts = s.pts.map(function (q) { return [(q[0] - bx) * factor * dir + rx, (q[1] - by) * factor + ry]; });
      if ((id === 'K12' || id === 'K32') && s.kind === 'snake') {   // dryžuota uodega - lanku už nugaros, ne per liemenį
        var last = pts.length - 1, seg = s.len * factor / last;
        for (var j = 1; j <= last; j++) { var fr = (j - .5) / last, ang = id === 'K12' ? Math.PI - .29 + .85 * fr + 2.56 * smooth((fr - .44) / .56) : Math.PI - .27 + 2.06 * fr * fr; pts[j] = [pts[j - 1][0] + Math.cos(ang) * seg, pts[j - 1][1] + Math.sin(ang) * seg]; }
      }
      var part = Object.assign({}, KIND[s.kind], s, { anchor: anchor, pts: pts, w0: s.w0 * scale, w1: s.w1 * scale, len: s.len * factor, drag: .00054, amp: m.amp * cfg.energy, pace: m.pace, lag: m.lag, flipV: cfg.mirror });
      if (s.kind === 'flame') Object.assign(part, { flow: m.flow, lick: m.lick * .74, burn: .84, wisps: 1 });
      if (s.kind === 'snake' && parent === 'tail') Object.assign(part, { transfer: cfg.swish, flow: model.t.flow * .68, burn: .40, lick: .06 });
      if (anchor === 'arm' && i >= 5) part.front = true;
      if (s.kind === 'cloth') Object.assign(part, { weight: .25, wind: .18, amp: .17 });
      if (anchor === 'face') Object.assign(part, { wind: .022, weight: .045, amp: .17, drag: .00031, lag: .28 });
      if (id === 'K22' && anchor === 'head') Object.assign(part, { amp: .18, flow: .055, lick: .115, burn: .45, wisps: 0 });
      parts.push(part);
    });
    return parts;
  }

  var ACT = {};
  function cfgFor(nr) { var p = PRE[nr]; return { height: p[0], centers: { hair: p[1], tail: p[2], cord: p[3] }, swish: p[4], energy: p[5], mirror: !!p[6] }; }
  /** Įkelia vieno kovotojo lapus ir gyvus duomenis. base - lapų aplankas (…/actions/cels/?v=), live - gyvų duomenų (…/assets/?v=). Pažadas: true - paruošta */
  function load(nr, base, live) {
    if (!PRE[nr]) return Promise.resolve(false);
    var A = ACT[nr]; if (A) return A.promise;
    A = ACT[nr] = { nr: nr, state: 1, cfg: cfgFor(nr) };
    A.promise = (async function () {
      try {
        var M = await motion(base), act = M.actors && M.actors[nr];
        if (!act || !act.anchors || !M.model || !M.model.locks) throw Error('anchors unavailable');
        var got = await Promise.all([fetch(url(live, nr + '-idle.json')).then(function (r) { if (!r.ok) throw Error('rig unavailable'); return r.json(); }), img(url(live, nr + '-idle-atlas.webp')),
          img(url(base, nr + '-strike.webp')), img(url(base, nr + '-kick.webp')), img(url(base, nr + '-calm.webp'))]);
        if (A.dead) return false;
        var g = ensureGL(), parts = retarget(nr, A.cfg, got[0], M.model); if (!parts.length) throw Error('no strands');
        var c = await cells(A, got.slice(2), act); if (!c || A.dead) return false;
        A.cells = c; A.engine = new (inkClass())(g, got[1], parts); A.gl = g; A.state = 2; return true;
      } catch (e) { A.state = 3; A.error = e && e.message || String(e); return false; }
    })();
    return A.promise;
  }
  function release(nr) {
    var A = ACT[nr]; if (!A) return; delete ACT[nr]; A.dead = 1;
    if (A.engine && A.gl === gl && gl && !gl.isContextLost()) { try { gl.deleteTexture(A.engine.tex); gl.deleteBuffer(A.engine.buf); gl.deleteProgram(A.engine.p); } catch (e) { } }
    if (A.cells) Object.keys(A.cells).forEach(function (id) { var b = A.cells[id].img; if (b && b.close) b.close(); });
    A.cells = A.engine = null; if (!Object.keys(ACT).length && glc) glc.width = glc.height = 1;
  }
  /** Palieka tik nurodytus (dar besikraunantys nepaliečiami) */
  function keep(set) { Object.keys(ACT).forEach(function (nr) { if (!(set && set[nr]) && ACT[nr].state !== 1) release(nr); }); }

  /** o: {nr, seq: punch|kick|block|hit|pet, phase(s) → 0..1, time, t0 (s), k, facing, reduced, memo - kiekvienai drobei savas {}} */
  function draw(ctx, o) {
    var A = ACT[o.nr], S = SEQ[o.seq]; if (!A || A.state !== 2 || !S || A.gl !== gl || !gl || gl.isContextLost()) return false;
    var t = o.time - T0, t0 = (o.t0 || o.time) - T0, start = o.seq === 'pet' ? 'c0' : 's0';
    var key = function (q) { if (q < t0) return start; var p = o.phase(q + T0), id = S[0][0]; for (var i = 1; i < S.length && S[i][1] <= p; i++) id = S[i][0]; return id; };
    var name = key(t), cell = A.cells[name]; if (!cell) return false;
    var m = o.memo || {}; if (m.name !== name) { m.name = name; m.since = t; }
    var k = o.k, f = o.facing < 0 ? -1 : 1, w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k)), red = !!o.reduced, tt = red ? t0 + (t - t0) * .4 : t, wind = -.7 + .23 * Math.sin(tt * 1.52);
    if (glc.width < w) glc.width = w; if (glc.height < h) glc.height = h;
    var pass = function (front) {
      var y0 = glc.height - h; gl.viewport(0, y0, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST);
      ['head', 'hip', 'belt', 'face', 'arm', 'torso'].forEach(function (an) {
        if (an === 'belt' && name === 's3' && o.nr === 'K34') return;
        var x = cell[an], at = red ? function () { return { x: x[0], y: x[1], r: 0 }; } : function (q) {
          if (q >= t) return { x: x[0], y: x[1], r: 0 }; var p = A.cells[key(q)][an], b = A.cells[key(q - .07)][an];   // šaknis vėluoja paskui ankstesnius kadrus - plaukai atsilieka
          return { x: x[0] + clamp((p[0] - x[0]) * .72 + (b[0] - x[0]) * .28, 50), y: x[1] + clamp((p[1] - x[1]) * .72 + (b[1] - x[1]) * .28, 50), r: 0 };
        };
        A.engine.draw(tt, at, { wind: wind, view: [W, H], only: function (s) { return s.anchor === an && !!s.front === front; } });
      });
      ctx.drawImage(glc, 0, 0, w, h, 0, 0, W, H);   // GL apačioje-kairėje (0, y0) = drobės viršus
    };
    ctx.save(); ctx.setTransform(f * k, 0, 0, k, f > 0 ? 0 : w, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    pass(false);
    if (!red && (name === 's3' || name === 'k5') && t - m.since < .105) {   // smūgio akimirka: du blankūs ankstesni kadrai už nugaros
      for (var j = 2; j > 0; j--) { var e = A.cells[key(m.since - j * .047)]; if (!e || e === cell) continue; ctx.globalAlpha = (1 - (t - m.since) / .105) * .16 / j; ctx.drawImage(e.img, e.dx - 4 * j, e.dy, e.f, e.f); }
      ctx.globalAlpha = 1;
    }
    ctx.drawImage(cell.img, cell.dx, cell.dy, cell.f, cell.f);
    pass(true);
    ctx.restore();
    return name;
  }
  window.KaratekaCels = Object.freeze({
    ids: Object.keys(PRE), load: load, draw: draw, keep: keep, release: release,
    state: function (nr) { return ACT[nr] ? ACT[nr].state : 0; }, error: function (nr) { return ACT[nr] && ACT[nr].error || ''; },
    count: function () { return Object.keys(ACT).length; }, tip: function (nr) { return TIPS[nr] || null; }, reach: function (nr) { return ACT[nr] && ACT[nr].reach || 0; }, stage: function (nr) { return PRE[nr] ? { W: W, H: H, PX: PX, FLOOR: FLOOR, height: PRE[nr][0] } : null; }
  });
})();
