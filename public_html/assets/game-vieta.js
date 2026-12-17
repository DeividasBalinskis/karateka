/* Dojo vieta gyvai: viena tyli drobė už kovotojų. Kiekviena iš 13 temų turi savo gyvenimą (LIFE): ugnikalnis rūksta, lapai krinta į gylį, horizontu praskrenda paukščiai,
   pieva turi boružę, miškas - laumžirgį, krantas - krabą, rudens terasa - voverę, kalnai - dirižablį. Viskas lėta, reta ir be trūkčiojimų.
   Kovoje: kairėje - tavo vieta, dešinėje - priešininko (įslenka iš dešinės), tarp jų - šviesos siūlė. Kai vieta ta pati, siūlė prasiveria ir vaizdas lieka vientisas,
   o abu kovotojus lydi tos vietos šviesa (tik grožis: nei taškų, nei galios). Kalnuose priešininkas stovi už skardžio - ant balto debesies.
   Matai: GameArt.kadras (game-ink.js A.scena), įvykis „dojo-vieta“. Gyviai: img/zaidimas/gyva.webp (4 x 3), pjauna tests/e2e/07zz4. Vietos - piešinio dalimis (u, v nuo 0 iki 1).
   Sumažinto judesio režime - vienas ramus kadras. Paslėptoje kortelėje nieko neskaičiuoja; silpname telefone pati sumažina raišką. */
(function () {
  'use strict';
  var A = window.GameArt; if (!A || !A.ink || !A.scena) return;
  var still = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches), sin = Math.sin, cos = Math.cos, PI = Math.PI, abs = Math.abs;
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; }, mix = function (a, b, k) { return a + (b - a) * k; }, io = function (u) { u = clamp(u); return u * u * (3 - 2 * u); }, out = function (u) { return 1 - Math.pow(1 - clamp(u), 3); };
  var rnd = function (a, b) { return a + Math.random() * (b - a); }, cat = function () { return (window.GAME && GAME.catalog) || {}; };
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; }
  var cv = null, c = null, back = null, D = 1, W = 0, H = 0, me = null, foe = null, vs = 0, t0 = 0, born = 0, cost = 0, count = 0, seamAt = -1, aura = null, auraT = 0;

  // ---------- Piešiniai ----------
  var SHEET = new Image(), MIP = {}, SH = {}, I = { boruze: 0, drugys: 1, drugysS: 2, krabas: 3, kregzdeA: 4, kregzdeB: 5, laumzirgis: 6, vovere: 7, dirizablis: 8, laivas: 9, klevas: 10, debesis: 11 };
  SHEET.src = (cat().inkImg || '/img/zaidimas/') + 'gyva.webp?v=' + (cat().inkV || 1); if (still) SHEET.onload = function () { if (cv) frame(performance.now()); };
  function spr(i, px, tint) {   // sumažinta iš anksto per pusę, todėl kraštai lygūs; tint - kitos spalvos lapas
    if (!SHEET.complete || !SHEET.naturalWidth) return null; var b = Math.max(16, Math.min(320, Math.ceil(px * D / 16) * 16)), k = i + '/' + b + (tint || ''); if (MIP[k]) return MIP[k];
    var w = SHEET.naturalWidth / 4, s = 320, cur = canvas(s), x = cur.getContext('2d'), n; x.drawImage(SHEET, (i % 4) * w, Math.floor(i / 4) * w, w, w, 0, 0, s, s);
    if (tint) { n = canvas(s); var q = n.getContext('2d'); q.drawImage(cur, 0, 0); x.globalCompositeOperation = 'color'; x.globalAlpha = .75; x.fillStyle = tint; x.fillRect(0, 0, s, s); x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; x.drawImage(n, 0, 0); }
    while (s > b) { var to = Math.max(b, s / 2); n = canvas(Math.round(to)); x = n.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(cur, 0, 0, n.width, n.width); cur = n; s = n.width; }
    return (MIP[k] = cur);
  }
  function shape(kind) {   // maži lapeliai: forma, perėjimas, plona pieštuko linija
    if (SH[kind]) return SH[kind]; var k = canvas(96), x = k.getContext('2d'), g, i; x.translate(48, 48); x.lineJoin = x.lineCap = 'round';
    if (kind === 'ziedas') {
      g = x.createLinearGradient(0, 36, 0, -34); g.addColorStop(0, '#EE7BA6'); g.addColorStop(.5, '#FFC0D7'); g.addColorStop(1, '#FFECF3'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 38); x.bezierCurveTo(-36, 14, -30, -30, -8, -36); x.quadraticCurveTo(-2, -28, 0, -24); x.quadraticCurveTo(2, -28, 8, -36); x.bezierCurveTo(30, -30, 36, 14, 0, 38); x.fill();
      x.strokeStyle = 'rgba(160, 52, 102, .45)'; x.lineWidth = 2; x.stroke(); x.lineWidth = 1.2; for (i = -1; i < 2; i++) { x.beginPath(); x.moveTo(0, 32); x.quadraticCurveTo(i * 9, 4, i * 12, -20); x.stroke(); }
    } else {
      var slim = kind === 'bambukas', a = slim ? '#A8D8C4' : '#B9DB6A', b = slim ? '#2F7A70' : '#4E8E34', r = slim ? 9 : 24; g = x.createLinearGradient(-r, 0, r, 0); g.addColorStop(0, a); g.addColorStop(.5, a); g.addColorStop(.52, b); g.addColorStop(1, b); x.fillStyle = g;
      x.beginPath(); x.moveTo(0, -42); x.bezierCurveTo(r * 1.3, -14, r * 1.2, 22, 0, 36); x.bezierCurveTo(-r * 1.2, 22, -r * 1.3, -14, 0, -42); x.fill(); x.strokeStyle = 'rgba(20, 50, 24, .55)'; x.lineWidth = 2; x.stroke(); x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, -38); x.lineTo(0, 44); x.stroke();
      if (!slim) for (i = -2; i < 3; i++) { x.lineWidth = 1; x.beginPath(); x.moveTo(0, i * 12 + 6); x.lineTo(15, i * 12 - 5); x.moveTo(0, i * 12 + 6); x.lineTo(-15, i * 12 - 5); x.stroke(); }
    }
    return (SH[kind] = k);
  }
  function glow(col, core) {   // minkštas švytintis taškas
    var key = 'g' + col + (core || ''); if (SH[key]) return SH[key]; var k = canvas(64), x = k.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, core || '#FFFFFF'); g.addColorStop(.16, col); g.addColorStop(.45, col + '55'); g.addColorStop(1, col + '00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (SH[key] = k);
  }
  function curl(seed, cols) {   // vienas dūmų ar rūko kamuolys: persidengiantys apskritimai, šviesa iš apačios kairėje
    var key = 'c' + seed + cols[0]; if (SH[key]) return SH[key]; var n = 220, k = canvas(n), x = k.getContext('2d'), i, r = function (j) { var v = sin((seed * 13.7 + i) * 78.233 + j * 37.719) * 43758.5453; return v - Math.floor(v); };
    for (i = 0; i < 24; i++) {
      var a = r(1) * 6.283, q = Math.sqrt(r(2)), px = n * (.5 + .29 * cos(a) * q), py = n * (.5 + .25 * sin(a) * q), R = n * (.15 + .11 * r(3)), g = x.createRadialGradient(px - R * .28, py + R * .34, 0, px, py, R);
      g.addColorStop(0, cols[1] + 'B8'); g.addColorStop(.5, cols[2] + '9C'); g.addColorStop(1, cols[2] + '00');   /* be kieto krašto, kad neatrodytų kaip burbulai */ x.fillStyle = g; x.beginPath(); x.arc(px, py, R, 0, 7); x.fill();
    }
    g = x.createRadialGradient(n * .36, n * .66, 0, n * .42, n * .58, n * .46); g.addColorStop(0, cols[0] + 'A8'); g.addColorStop(.55, cols[1] + '58'); g.addColorStop(1, cols[1] + '00'); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, 0, n, n);   // viena šviesa visam kamuoliui, ne po dėmę kiekviename apskritime
    g = x.createRadialGradient(n / 2, n / 2, n * .20, n / 2, n / 2, n * .48); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalCompositeOperation = 'destination-in'; x.fillStyle = g; x.fillRect(0, 0, n, n); return (SH[key] = k);
  }
  function put(im, x, y, w, al, rot, sx, sy) { if (!im || al <= .01) return; c.save(); c.globalAlpha = Math.min(1, al); c.translate(x, y); if (rot) c.rotate(rot); if (sx != null || sy != null) c.scale(sx == null ? 1 : sx, sy == null ? 1 : sy); c.drawImage(im, -w / 2, -w / 2, w, w); c.restore(); }
  function light(col, x, y, r, al, core) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.max(0, Math.min(1, al)); c.drawImage(glow(col, core), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }

  // ---------- Kas gali gyventi vietoje. Kiekvienas grąžina f(t, R, s): R - piešinio kraštinės lange, s - jo aukštis tūkstančiais px ----------
  /** Lapai ir žiedlapiai: artimi didesni ir greitesni, leidžiasi arčiau; nukritę paguli ir išblunka. o: u [nuo, iki], v nuo, y žemė, wind */
  function leaves(kind, n, o) {
    var l = [], i, tints = ['', '#F2A12C', '#D8482A']; for (i = 0; i < n; i++) { var z = n > 1 ? i / (n - 1) : .5; l.push({ z: z, u: rnd(o.u[0], o.u[1]), L: mix(40, 25, z) * rnd(.9, 1.15), p: (i * .618 + rnd(0, .12)) % 1, a: rnd(0, 6), w: rnd(.7, 1.3), t: tints[i % 3] }); }
    return function (t, R, s) {
      l.forEach(function (q) {
        var p = (t / 1000 / q.L + q.p) % 1, f = Math.min(1, p / .90), land = io((f - .94) / .06), size = mix(15, 38, q.z) * s * (o.k || 1), turn = q.a + f * q.L * .95, u = q.u + (o.wind || .16) * q.w * f + .024 * sin(f * 15 + q.a) * (1 - f * .4) + .008 * sin(f * 41 + q.a), v = mix(o.v, o.y + .02 + q.z * .13, Math.pow(f, 1.08));
        if (o.shared && window.KaratekaLiving) u += .023 * window.KaratekaLiving.wind(t / 1000 - q.z * .16, -1.1667) * (1 - land);
        var sx = cos(turn), im = kind === 'klevas' ? spr(I.klevas, size, q.t) : shape(kind); if (abs(sx) < .24) sx = sx < 0 ? -.24 : .24; put(im, R.x + u * R.w, R.y + v * R.h, size, Math.min(1, p / .05, (1 - p) / .06) * mix(.62, 1, q.z), q.a + .8 * sin(turn * .55), mix(sx, .95, land), mix(1, .42, land));
      });
    };
  }
  function snow(n, o) {   // sniegas per tris gylius
    var l = [], i; for (i = 0; i < n; i++) l.push({ z: rnd(0, 1), u: rnd(-.05, 1.05), p: rnd(0, 1), a: rnd(0, 6) }); o = o || {};
    return function (t, R, s) { l.forEach(function (q) { var L = mix(64, 26, q.z), p = (t / 1000 / L + q.p) % 1, r = mix(2.2, 7.5, q.z * q.z) * s; c.globalAlpha = mix(.45, .95, q.z) * Math.min(1, p / .04, (1 - p) / .08) * (o.al || 1); c.drawImage(glow('#EAF2FF'), R.x + (q.u + (o.wind || .05) * p + .016 * sin(p * 17 + q.a)) * R.w - r, R.y + mix(-.03, .98, p) * R.h - r, r * 2, r * 2); }); c.globalAlpha = 1; };
  }
  /** Žvaigždės, jonvabaliai, žiedadulkės: švytintys taškai, kurie įsižiebia ir užgęsta. o.go - kiek klajoja */
  function motes(n, box, col, o) {
    var l = [], i; o = o || {}; for (i = 0; i < n; i++) l.push({ u: rnd(box[0], box[1]), v: rnd(box[2], box[3]), a: rnd(0, 6.3), w: rnd(.7, 1.35), r: rnd(.7, 1.3) });
    return function (t, R, s) { l.forEach(function (q) { var k = Math.pow(.5 + .5 * sin(t / (o.ms || 1700) * q.w + q.a), o.pow || 2.4), g = o.go || 0; light(col, R.x + (q.u + g * sin(t / 5200 * q.w + q.a)) * R.w, R.y + (q.v + g * .9 * cos(t / 6100 * q.w + q.a * 2)) * R.h, (o.r || 8) * s * q.r * (.7 + .3 * k), ((o.min || 0) + (1 - (o.min || 0)) * k) * (o.al || .9)); }); };
  }
  function lamp(u, v, r, col, al, ms) { var a = rnd(0, 6); return function (t, R, s) { var k = .74 + .16 * sin(t / (ms || 900) + a) + .10 * sin(t / (ms || 900) * 2.7 + a * 2); light(col, R.x + u * R.w, R.y + v * R.h, r * R.h, al * k, col); }; }   // žibintas, krateris, kristalas
  function flow(pts, col, r) { return function (t, R, s) { pts.forEach(function (p, i) { light(col, R.x + p[0] * R.w, R.y + p[1] * R.h, r * s * 2, .16 + .62 * Math.pow(.5 + .5 * sin(t / 1100 - i * .95), 3), '#FFD9A0'); }); }; }   // lava teka: šviesa bėga žemyn
  /** Kelios tolimos kregždės lėtai kerta visą horizontą, tada ilga pauzė; mosuoja ir sklendžia pakaitomis */
  function birds(o) {
    var off = rnd(.1, .4) * (o.dur || 34);
    return function (t, R, s) {
      var T = t / 1000 + off, ev = o.every || 58, k = Math.floor(T / ev), p = (T - k * ev) / (o.dur || 34), n = 3 + k % 3, i, d = k % 2 ? -1 : 1; if (p > 1) return; c.save(); c.strokeStyle = o.col; c.lineCap = c.lineJoin = 'round';
      for (i = 0; i < n; i++) {
        var z = (o.size || 13) * s * (1 - i * .08), u = mix(-.08, 1.10, d > 0 ? p : 1 - p) - d * (.020 * i + .010 * (i % 2)), v = o.v + .035 * sin(p * 4.4 + k) + .013 * (i % 2 ? 1 : -1) * (1 + i * .3) + .004 * sin(t / 1300 + i * 2), flap = io(.5 + 1.3 * sin(t / 2300 + i * .9)), w = mix(.30, .34 + .52 * sin(t / 175 + i * 1.3), flap) * z, x = R.x + u * R.w, y = R.y + v * R.h;
        c.globalAlpha = .82 * Math.min(1, p / .05, (1 - p) / .05); c.lineWidth = Math.max(1.1, z * .15); c.beginPath(); c.moveTo(x - z, y - w); c.quadraticCurveTo(x - z * .42, y - w * .9 - z * .24, x, y); c.quadraticCurveTo(x + z * .42, y - w * .9 - z * .24, x + z, y - w); c.stroke();
      }
      c.restore();
    };
  }
  function cross(i, o) {   // dirižablis ar laivas: vienas lėtas kelias per vaizdą, kraštuose ištirpsta
    var off = rnd(.18, .42) * o.dur; return function (t, R, s) { var p = ((t / 1000 + off) % (o.dur + (o.rest || 12))) / o.dur, z = o.size * R.h; if (p >= 1) return; put(spr(i, z), R.x + mix(o.u[0], o.u[1], p) * R.w, R.y + (o.v + (o.bob || .005) * sin(t / 2700)) * R.h, z, Math.min(1, p / .07, (1 - p) / .07) * (o.al || 1), .016 * sin(t / 3400)); };
  }
  function walker(i, o) {   // boružė ar krabas: keli žingsneliai, pauzė; gale ramiai apsisuka
    var off = rnd(0, o.dur); return function (t, R, s) {
      var T = (t / 1000 + off) % (o.dur * 2), fwd = T < o.dur, p = fwd ? T / o.dur : 2 - T / o.dur, q = p * o.steps, m = Math.min(o.steps - 1, Math.floor(q)), fr = q - m, u = mix(o.u[0], o.u[1], (m + io(fr / .6)) / o.steps), go = fr > 0 && fr < .6 ? sin(fr / .6 * PI) : 0, z = o.size * s, f = 1;
      if (o.turn) { f = (fwd ? 1 : -1) * mix(-1, 1, io((T % o.dur) / .9)); if (abs(f) < .3) f = f < 0 ? -.3 : .3; }
      var b = abs(sin(t / 92)) * go; c.fillStyle = 'rgba(16, 12, 26, .28)'; c.beginPath(); c.ellipse(R.x + u * R.w, R.y + o.v * R.h, z * .42, z * .06, 0, 0, 7); c.fill(); put(spr(i, z), R.x + u * R.w, R.y + o.v * R.h - z * (o.foot || .27) - b * z * .03, z, 1, (o.turn ? .02 : .05) * sin(t / 118) * go, f, 1 + .03 * b);
    };
  }
  function butterfly(o) {   // tupi ant žiedo, paplasnoja iki kito
    var a = rnd(0, 20); return function (t, R, s) {
      var T = t / 1000 + a, n = o.at.length, k = Math.floor(T / 11), p = T / 11 - k, A0 = o.at[k % n], B = o.at[(k + 1) % n], g = io((p - .38) / .62), air = sin(g * PI), z = o.size * s, x = R.x + (mix(A0[0], B[0], g) + .016 * sin(g * 17)) * R.w, y = R.y + (mix(A0[1], B[1], g) - .075 * air + .012 * sin(g * 29)) * R.h, fly = io((p - .36) / .05) * (1 - io((p - .965) / .035));
      put(spr(I.drugysS, z), x, y - z * .35, z, 1 - fly, 0, 1 - .05 * (.5 + .5 * sin(t / 620)), 1); put(spr(I.drugys, z), x, y - z * .35, z * 1.12, fly, .30 * sin(g * 11), .26 + .74 * abs(cos(t / 112)), 1);
    };
  }
  function dragonfly(o) {   // kybo virš vandens, staiga perskrenda kitur; sparnai mirga
    var a = rnd(0, 20); return function (t, R, s) {
      var T = t / 1000 + a, n = o.at.length, k = Math.floor(T / 7), p = T / 7 - k, A0 = o.at[k % n], B = o.at[(k + 1) % n], g = io((p - .76) / .24), z = o.size * s, d = B[0] >= A0[0] ? 1 : -1, d0 = A0[0] >= o.at[(k + n - 1) % n][0] ? 1 : -1, f = mix(d0, d, io((p - .62) / .12)); if (abs(f) < .25) f = f < 0 ? -.25 : .25;
      var x = R.x + (mix(A0[0], B[0], g) + .006 * sin(t / 1500)) * R.w, y = R.y + (mix(A0[1], B[1], g) + .008 * sin(t / 830) - .03 * sin(g * PI)) * R.h, im = spr(I.laumzirgis, z), w = .5 + .5 * sin(t / 26); put(im, x, y, z, 1 - .35 * w, .05 * sin(t / 1100) - .10 * sin(g * PI), f, 1); put(im, x, y - z * .012, z, .35 * w, .05 * sin(t / 1100) - .10 * sin(g * PI), f, .90);
    };
  }
  function squirrel(o) {   // sėdi, uodega linguoja; retkarčiais dviem šuoliukais persikelia
    var a = rnd(0, 10); return function (t, R, s) {
      var T = t / 1000 + a, k = Math.floor(T / 13), p = T / 13 - k, A0 = o.at[k % 2], B = o.at[(k + 1) % 2], g = clamp((p - .88) / .12), h = abs(sin(g * PI * 2)), z = o.size * R.h, d = B[0] > A0[0] ? 1 : -1, f = mix(-d, d, io((p - .80) / .06)), x = R.x + mix(A0[0], B[0], io(g)) * R.w, y = R.y + mix(A0[1], B[1], g) * R.h, im = spr(I.vovere, z); if (abs(f) < .3) f = f < 0 ? -.3 : .3; if (!im) return;
      c.fillStyle = 'rgba(30, 12, 10, .30)'; c.beginPath(); c.ellipse(x, y, z * .30 * (1 - h * .3), z * .045, 0, 0, 7); c.fill();
      c.save(); c.translate(x, y - h * z * .30); c.scale(f, 1 + .012 * sin(t / 640) - .10 * h * (g > 0 ? .4 : 0)); c.transform(1, 0, .035 * sin(t / 760) + .015 * sin(t / 310), 1, 0, 0); c.drawImage(im, -z / 2, -z * .97, z, z); c.restore();
    };
  }
  /** Ugnikalnio dūmai: kamuoliai vienas po kito kyla iš kraterio, auga, vėsta ir nusidriekia. o: u, v - krateris, lean - kur vėjas */
  function smoke(o) {
    var N = 17, L = 21, hot = ['#FFC07A', '#E4684A', '#7C2F4A'], cool = ['#D6766E', '#7E4464', '#40284E'];
    return function (t, R, s) {
      for (var i = 0; i < N; i++) {
        var p = (t / 1000 / L + i / N) % 1, a = sin(i * 12.9), q = Math.pow(p, .86), x = R.x + (o.u + (o.lean * (.10 * p + .95 * p * p) + .012 * sin(p * 7 + i * 2.1) + .010 * a * p) * (o.k || 1)) * R.w, y = R.y + (o.v - .015 - o.up * q) * R.h, w = mix(.045, .30, Math.pow(p, .8)) * R.h * (1 + .12 * a) * (o.k2 || 1), al = Math.min(1, p / .07) * (1 - io((p - .52) / .48)) * .92, h = 1 - io(p / .34), rot = (.35 * a) * p + .10 * sin(t / 4300 + i);
        if (h < 1) put(curl(i % 3, cool), x, y, w, al * (1 - h * .85), rot); if (h > 0) put(curl(i % 3, hot), x, y, w, al * h, rot);
      }
    };
  }
  function sparks(o) { var n = 11; return function (t, R, s) { for (var i = 0; i < n; i++) { var L = 5 + (i % 4), p = (t / 1000 / L + i * .37) % 1, a = sin(i * 7.7); light('#FF9A4A', R.x + (o.u + (o.lean * .14 * p + .035 * a) * p + .004 * sin(p * 19 + i)) * R.w, R.y + (o.v - (.07 + .13 * abs(a)) * Math.sin(p * PI * .62)) * R.h, mix(4.6, 2.2, p) * s, (1 - p) * Math.min(1, p / .08), '#FFE7B8'); } }; }
  function mist(n, box, al, cols) {   // rūko kamuoliai slenka vos pastebimai
    var l = [], i; cols = cols || ['#FFFFFF', '#E9E2F6', '#C9C2E4']; for (i = 0; i < n; i++) l.push({ v: rnd(box[2], box[3]), p: (i + rnd(0, .5)) / n, z: rnd(.8, 1.25), k: i % 3 });
    return function (t, R, s) { l.forEach(function (q) { var p = (t / 1000 / 95 + q.p) % 1, w = .34 * R.h * q.z; put(curl(q.k, cols), R.x + mix(box[0] - .08, box[1] + .08, p) * R.w, R.y + (q.v + .006 * sin(t / 5200 + q.p * 9)) * R.h, w, al * sin(p * PI), 0, 1.7, .62); }); };
  }
  function falls(o) {   // krioklys: ploni balti siūlai bėga žemyn. o.a - viršus [u0, u1, v], o.b - apačia
    var n = o.n || 22, l = [], i; for (i = 0; i < n; i++) l.push([rnd(0, 1), rnd(0, 1), rnd(.8, 1.3)]);
    return function (t, R, s) { c.save(); c.strokeStyle = '#FFFFFF'; c.lineCap = 'round'; l.forEach(function (q) { var p = (t / 1000 / 1.9 * q[2] + q[1]) % 1, e = Math.min(1, p + .13), X = function (k) { return R.x + mix(mix(o.a[0], o.a[1], q[0]), mix(o.b[0], o.b[1], q[0]), k) * R.w; }, Y = function (k) { return R.y + mix(o.a[2], o.b[2], k) * R.h; }; c.globalAlpha = .34 * sin(p * PI); c.lineWidth = Math.max(.8, 1.7 * s * q[2]); c.beginPath(); c.moveTo(X(p), Y(p)); c.lineTo(X(e), Y(e)); c.stroke(); }); c.restore(); };
  }
  function glints(n, box, col) {   // atspindžiai vandenyje, ant šlapio smėlio ar lako
    var l = [], i; for (i = 0; i < n; i++) l.push({ u: rnd(box[0], box[1]), v: rnd(box[2], box[3]), a: rnd(0, 6.3), w: rnd(.7, 1.3) });
    return function (t, R, s) { c.save(); c.strokeStyle = col; c.lineCap = 'round'; l.forEach(function (q) { var k = Math.pow(.5 + .5 * sin(t / 1500 * q.w + q.a), 3), d = (10 + 30 * (q.v - box[2]) / Math.max(.01, box[3] - box[2])) * s * (.5 + .5 * k), x = R.x + (q.u + .004 * sin(t / 2600 + q.a)) * R.w, y = R.y + q.v * R.h; c.globalAlpha = .55 * k; c.lineWidth = Math.max(.8, 1.6 * s); c.beginPath(); c.moveTo(x - d, y); c.quadraticCurveTo(x, y - 1.4 * s, x + d, y); c.stroke(); }); c.restore(); };
  }
  function streaks(n, box, col, o) {   // vėjo nešamas smėlis ar sniego dulkės: po tris trumpus smailius sūkurėlius ir kelias dulkes. Niekada ne ilga linija - ji atrodytų kaip įbrėžimas per kovotojo kojas
    var l = [], i; o = o || {}; for (i = 0; i < n; i++) l.push({ u: rnd(box[0] - .1, box[1]), v: rnd(box[2], box[3]), p: rnd(0, 1), L: rnd(6, 11), d: rnd(.75, 1.15), a: rnd(0, 6) });
    return function (t, R, s) {
      c.save(); c.fillStyle = col; l.forEach(function (q) {
        var p = (t / 1000 / q.L + q.p) % 1, k = sin(p * PI), x = R.x + (q.u + (o.go || .26) * p) * R.w, y = R.y + (q.v + (o.lift || 0) * p + .004 * sin(p * 9 + q.u * 20)) * R.h, j, d, h, X, Y;
        for (j = 0; j < 3; j++) { d = (17 - 3.5 * j) * s * q.d * (.35 + .65 * k); h = (2.0 - .4 * j) * s; X = x - j * 19 * s * q.d + 3 * s * sin(q.a + j * 4); Y = y + (j - 1) * 6 * s + 2.4 * s * sin(p * 12 + j * 2 + q.a); c.globalAlpha = (o.al || .5) * k * (1 - .2 * j); c.beginPath(); c.moveTo(X - d, Y + h * .6); c.quadraticCurveTo(X, Y - h * 2.4, X + d, Y - h * .8); c.quadraticCurveTo(X + d * .1, Y - h * .2, X - d, Y + h * .6); c.fill(); }
        for (j = 0; j < 5; j++) { c.globalAlpha = (o.al || .5) * k * .8; c.beginPath(); c.arc(x + (22 - 17 * j + 6 * sin(p * 8 + j * 3)) * s * q.d, y + (7 * sin(q.a + j * 2.4) - 7 * k * (j % 2)) * s, Math.max(.6, (1.5 - .2 * j) * s), 0, 7); c.fill(); }
      }); c.restore();
    };
  }
  function surf(v) {   // bangos kraštas lėtai užlipa ant smėlio ir grįžta
    return function (t, R, s) {
      var u = t / 9000 % 1, up = u < .42 ? out(u / .42) : 1 - io((u - .42) / .58), al = u < .42 ? 1 : 1 - io((u - .55) / .45), Y = function (k) { return R.y + (v + up * (.034 + .012 * sin(k * 9 + 1) + .007 * sin(k * 23))) * R.h; }, N = 40, i; c.save(); c.beginPath(); c.moveTo(R.x, R.y + v * R.h); for (i = 0; i <= N; i++) c.lineTo(R.x + R.w * i / N, Y(i / N)); c.lineTo(R.x + R.w, R.y + v * R.h); c.closePath();
      var g = c.createLinearGradient(0, R.y + v * R.h, 0, R.y + (v + .05) * R.h); g.addColorStop(0, 'rgba(255, 255, 255, .34)'); g.addColorStop(1, 'rgba(214, 240, 246, .30)'); c.globalAlpha = al; c.fillStyle = g; c.fill(); c.beginPath(); for (i = 0; i <= N; i++) c[i ? 'lineTo' : 'moveTo'](R.x + R.w * i / N, Y(i / N)); c.strokeStyle = '#FFFFFF'; c.globalAlpha = .85 * al; c.lineWidth = 2.4 * s; c.stroke(); c.restore();
    };
  }
  function rays(src, to, col, al) {   // šviesos pluoštai pro lapus kvėpuoja
    return function (t, R) { c.save(); c.globalCompositeOperation = 'lighter'; to.forEach(function (q, i) { var x0 = R.x + src[0] * R.w, y0 = R.y + src[1] * R.h, x1 = R.x + q[0] * R.w, x2 = R.x + q[1] * R.w, y1 = R.y + q[2] * R.h, g = c.createLinearGradient(x0, y0, (x1 + x2) / 2, y1); g.addColorStop(0, col + 'AA'); g.addColorStop(1, col + '00'); c.globalAlpha = al * (.45 + .55 * sin(t / 3100 + i * 1.9)); if (c.globalAlpha <= 0 || al * (.45 + .55 * sin(t / 3100 + i * 1.9)) <= 0) return; c.fillStyle = g; c.beginPath(); c.moveTo(x0 - 4, y0); c.lineTo(x0 + 4, y0); c.lineTo(x2, y1); c.lineTo(x1, y1); c.closePath(); c.fill(); }); c.restore(); };
  }
  function curtain(pts) {   // pašvaistė: šviesos juostelės banguoja palei nupieštą kreivę
    var P = [], i, j, strip = null; for (i = 0; i < pts.length - 1; i++) for (j = 0; j < 6; j++) P.push([mix(pts[i][0], pts[i + 1][0], j / 6), mix(pts[i][1], pts[i + 1][1], j / 6)]);
    return function (t, R, s) {
      if (!strip) { strip = canvas(32, 128); var x = strip.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128), m = x.createLinearGradient(0, 0, 32, 0); g.addColorStop(0, 'rgba(40, 160, 200, 0)'); g.addColorStop(.62, 'rgba(46, 224, 150, .55)'); g.addColorStop(.93, 'rgba(170, 255, 150, .95)'); g.addColorStop(1, 'rgba(120, 255, 170, 0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 128); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(.5, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); x.globalCompositeOperation = 'destination-in'; x.fillStyle = m; x.fillRect(0, 0, 32, 128); }
      c.save(); c.globalCompositeOperation = 'lighter'; P.forEach(function (p, i) { var k = (.5 + .5 * sin(t / 1900 - i * .42)) * (.5 + .5 * sin(t / 3300 + i * .27)), h = (.13 + .07 * sin(t / 2700 + i * .5)) * R.h, w = .05 * R.h; c.globalAlpha = .07 + .42 * k; c.drawImage(strip, R.x + (p[0] + .004 * sin(t / 2400 + i * .6)) * R.w - w / 2, R.y + p[1] * R.h - h + .012 * R.h, w, h); }); c.restore();
    };
  }
  function shooting(box) { var off = rnd(0, 8); return function (t, R, s) { var T = t / 1000 + off, k = Math.floor(T / 17), p = (T - k * 17) / 1.5; if (p > 1) return; var r = abs(sin(k * 91.7)), q = abs(sin(k * 47.3)), x = R.x + (mix(box[0], box[1], r) - .16 * out(p)) * R.w, y = R.y + (mix(box[2], box[3], q) + .13 * out(p)) * R.h, d = .10 * R.w * sin(p * PI), g = c.createLinearGradient(x, y, x + d, y - d * .42); g.addColorStop(0, 'rgba(255, 255, 255, .95)'); g.addColorStop(1, 'rgba(190, 205, 255, 0)'); c.save(); c.globalAlpha = sin(p * PI); c.strokeStyle = g; c.lineWidth = 2 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + d, y - d * .42); c.stroke(); c.restore(); }; }

  // ---------- 13 vietų: kas kurioje gyvena. T - telefonas (kitas piešinys, todėl kitos vietos) ----------
  var LIFE = {
    volcano: function (T) { var q = T ? { u: .785, v: .412, lean: -.30, up: .36, k: .95, k2: .86 } : { u: .822, v: .380, lean: -.24, up: .36 }; return [smoke(q), lamp(q.u, q.v, .085, '#FF8A3C', .60, 420), sparks(q), flow(T ? [[.45, .575], [.39, .600], [.33, .612], [.26, .620], [.20, .640]] : [[.505, .520], [.478, .550], [.512, .572], [.476, .600], [.405, .617], [.350, .632], [.297, .652]], '#FF7A30', T ? 12 : 15), glints(T ? 8 : 15, [.05, .95, .77, .93], '#FFB27A'), birds({ v: .30, col: '#2A1430', size: 12, every: 74, dur: 40 }), motes(T ? 5 : 9, [.02, .98, .30, .85], '#FF9A5C', { r: 5, go: .03, ms: 1500, al: .7 })]; },
    light: function (T) { return [birds({ v: .26, col: '#3F5C8A', size: 12 }), leaves('berzas', T ? 5 : 8, { u: T ? [.60, 1] : [.62, 1], v: .20, y: .82, wind: -.20, k: .80 }), butterfly({ at: T ? [[.10, .665], [.27, .68], [.17, .715]] : [[.095, .70], [.215, .665], [.345, .690], [.160, .745]], size: T ? 38 : 34 }), walker(I.boruze, { u: T ? [.70, .95] : [.06, .22], v: T ? .850 : .905, size: T ? 34 : 38, dur: 34, steps: 9, turn: 1, foot: .26 }), motes(T ? 5 : 9, [.02, .60, .50, .72], '#FFF6D0', { r: 5, go: .02, ms: 2300, al: .8 })]; },
    nature: function (T) { return [falls(T ? { a: [.020, .062, .27], b: [.090, .160, .595], n: 13 } : { a: [.064, .098, .06], b: [.108, .158, .600] }), mist(T ? 2 : 3, T ? [.05, .32, .56, .60] : [.08, .26, .56, .60], .30), rays(T ? [.92, .05] : [.90, .0], T ? [[.52, .66, .60], [.70, .82, .62]] : [[.60, .68, .60], [.72, .79, .62], [.82, .87, .58]], '#FFE39A', .30), motes(T ? 9 : 18, T ? [.35, .95, .25, .60] : [.45, .95, .18, .58], '#FFE27A', { r: 6, go: .03, ms: 2100 }), glints(T ? 5 : 10, [.25, .95, .60, .74], '#FFE9A8'), leaves('berzas', T ? 4 : 6, { u: [.25, .85], v: .10, y: .815, wind: .12, k: .72 }), dragonfly({ at: T ? [[.46, .60], [.64, .53], [.36, .55]] : [[.41, .60], [.56, .52], [.64, .63], [.50, .56]], size: T ? 66 : 74 })]; },
    mountains: function (T) { return [birds({ v: .35, col: '#2C2A66', size: 11, every: 64 }), cross(I.dirizablis, { u: T ? [.02, 1.15] : [-.12, 1.12], v: T ? .20 : .215, size: T ? .125 : .135, dur: 120 }), mist(T ? 4 : 6, T ? [.45, 1.05, .62, .90] : [.55, 1.05, .56, .92], .42, ['#FFF3EE', '#E7D3F2', '#B9A8DE']), streaks(5, T ? [.12, .22, .262, .272] : [.15, .20, .175, .190], '#FFFFFF', { go: .10, lift: .012, al: .55 }), streaks(T ? 3 : 5, [.02, .55, .80, .93], '#F4E6FF', { al: .28 }), motes(T ? 5 : 8, [.2, 1, .02, .16], '#FFFFFF', { r: 6, al: .7 })]; },
    sea: function (T) { return [birds({ v: .24, col: '#FFFFFF', size: 14, every: 46 }), cross(I.laivas, { u: T ? [.20, .40] : [.19, .53], v: T ? .498 : .496, size: T ? .062 : .066, dur: 150, rest: 6, bob: .0016 }), glints(T ? 9 : 18, [.02, .98, .535, .68], '#FFFFFF'), surf(.735), glints(T ? 5 : 9, [.05, .95, .80, .95], '#FFF4DC'), walker(I.krabas, { u: T ? [.72, .95] : [.05, .20], v: T ? .852 : .900, size: T ? 50 : 56, dur: 26, steps: 6, foot: .20 })]; },
    dunes: function (T) { return [rays([1, 0], T ? [[.42, .60, .62], [.72, .86, .58]] : [[.50, .60, .60], [.68, .76, .58], [.86, .92, .50]], '#FFE3A0', .26), birds({ v: .34, col: '#7A5238', size: 12, every: 66 }), streaks(T ? 6 : 11, [.0, .9, .765, .95], '#FFE2B4', { al: .62 }), streaks(4, T ? [.60, .75, .376, .385] : [.68, .80, .290, .300], '#FFF0CE', { go: .14, lift: -.01, al: .7 }), motes(T ? 8 : 15, [.05, .98, .20, .80], '#FFE0A0', { r: 5, go: .035, ms: 2300, al: .75 })]; },
    sakura: function (T) { return [motes(T ? 8 : 16, T ? [.45, 1, .0, .22] : [.42, 1, .0, .22], '#DDE6FF', { r: 7, ms: 1900 }), birds({ v: .40, col: '#4A2E72', size: 11, every: 62 }), glints(T ? 8 : 16, [.10, .98, .635, .73], '#FFD9B8'), motes(T ? 3 : 6, T ? [.80, .98, .58, .60] : [.86, .99, .575, .595], '#FFC27A', { r: 11, ms: 1200, min: .45, al: .8 }), leaves('ziedas', T ? 9 : 17, { u: T ? [-.05, .60] : [-.02, .42], v: .12, y: .805, wind: T ? .34 : .40, k: .74 })]; },
    autumn: function (T) { return [birds({ v: .33, col: '#4A3A52', size: 12, every: 52 }), leaves('klevas', T ? 6 : 10, { u: T ? [.45, 1] : [.52, 1], v: .16, y: .80, wind: T ? -.34 : -.36, k: 1.08 }), squirrel({ at: T ? [[.945, .768], [1.07, .756]] : [[.055, .835], [.135, .800]], size: T ? .080 : .125 }), motes(T ? 4 : 8, [.1, .9, .40, .78], '#FFD08A', { r: 5, go: .03, ms: 2400, al: .7 })]; },
    winter: function (T) { return [motes(T ? 7 : 16, [.0, 1, .0, .20], '#E4ECFF', { r: 7, ms: 1800 }), snow(T ? 24 : 44, { wind: .07 }), streaks(T ? 4 : 8, T ? [.0, .9, .79, .95] : [.0, .9, .85, .96], '#F1F5FF', { al: .42 }), glints(T ? 6 : 12, [.05, .95, .64, .80], '#FFE3D0')]; },
    dojo: function (T) { return [motes(T ? 6 : 13, T ? [.30, .80, .02, .22] : [.26, .60, .02, .22], '#DDE6FF', { r: 6, ms: 1900 }), falls(T ? { a: [.605, .665, .385], b: [.600, .680, .475], n: 8 } : { a: [.694, .722, .295], b: [.684, .724, .445], n: 14 }), falls(T ? { a: [.49, .62, .50], b: [.36, .50, .60], n: 9 } : { a: [.610, .668, .475], b: [.545, .625, .640], n: 14 }), mist(2, T ? [.2, .75, .56, .62] : [.28, .68, .56, .64], .20, ['#E6E9FF', '#B9BEE8', '#8E93CC']), lamp(T ? .230 : .160, T ? .282 : .278, T ? .13 : .16, '#FFB45E', .34, 780), motes(T ? 4 : 7, T ? [.15, .85, .48, .74] : [.26, .70, .50, .74], '#FFE08A', { r: 8, go: .03, ms: 1500 }), leaves('klevas', T ? 4 : 7, { u: T ? [.45, .95] : [.42, .88], v: .34, y: .80, wind: -.14, k: .66 }), glints(T ? 5 : 9, [.08, .95, .78, .94], '#FFC79A')]; },
    dark: function (T) { return [rays(T ? [.90, .10] : [.86, .08], T ? [[.45, .60, .66], [.66, .80, .62]] : [[.54, .62, .66], [.66, .74, .64], [.78, .84, .60]], '#BBD8FF', .26), mist(T ? 3 : 4, T ? [.1, .8, .58, .68] : [.12, .72, .56, .68], .18, ['#CFE0FF', '#8FB0E6', '#5577B8']), glints(T ? 6 : 12, T ? [.25, .75, .60, .70] : [.18, .64, .57, .70], '#DDEBFF'), lamp(T ? .085 : .066, T ? .660 : .603, .055, '#FFD27A', .55, 900), motes(T ? 9 : 17, [.08, .92, .42, .80], '#D8F07A', { r: 10, go: .045, ms: 1400, pow: 3 }), leaves('bambukas', T ? 4 : 7, { u: [.45, 1], v: .12, y: .79, wind: -.18, k: .74 })]; },
    aurora: function (T) { return [motes(T ? 10 : 22, T ? [.0, .22, .08, .48] : [.0, .36, .06, .46], '#DDEBFF', { r: 7, ms: 1700 }), curtain(T ? [[.03, .0], [.24, .09], [.44, .19], [.66, .23], [.79, .27], [.77, .34], [.57, .39], [.37, .43], [.35, .485], [.48, .515]] : [[.02, .0], [.215, .05], [.315, .14], [.425, .195], [.545, .208], [.615, .252], [.695, .278], [.708, .334], [.630, .390], [.545, .416], [.518, .467], [.577, .523]]), shooting(T ? [.1, .4, .05, .25] : [.08, .34, .05, .25]), snow(T ? 12 : 22, { wind: .06, al: .8 }), streaks(T ? 3 : 6, [.0, .9, .80, .95], '#CFE2FF', { al: .40 })]; },
    space: function (T) { return [motes(T ? 14 : 30, T ? [.40, 1, .10, .52] : [.42, 1, .02, .52], '#E9EDFF', { r: 8, ms: 1600 }), shooting(T ? [.55, 1, .10, .30] : [.62, 1, .05, .30]), lamp(T ? .880 : .930, .870, T ? .085 : .10, '#A45CFF', .50, 1600), motes(T ? 5 : 8, T ? [.60, .98, .74, .92] : [.80, .99, .74, .92], '#C79BFF', { r: 6, go: .015, ms: 1700 }), motes(T ? 5 : 9, [.02, .95, .55, .90], '#FFD9A8', { r: 4.5, go: .03, ms: 2600, al: .7 })]; }
  };

  // ---------- Vaizdas: sava vieta, o kovoje dar ir priešininko ----------
  // Kvadratinių vietų dangus užima tik viršutinį trečdalį, o dvikovų vaizdas turi savo matmenis.
  function homeLife(F) {
    switch (F.th) {
      case 'autumn': return [leaves('klevas', 7, { u: [.16, .55], v: .045, y: .36, wind: -.11, k: .61, shared: true }), birds({ v: .17, col: '#4A3A52', size: 7, every: 54 })];
      case 'nature': return [rays([.74, .03], [[.44, .54, .33], [.59, .66, .35]], '#FFE39A', .14), mist(2, [.52, .78, .29, .41], .20)];
      case 'sea': return [birds({ v: .14, col: '#FFFFFF', size: 8, every: 56 }), glints(10, [.48, .82, .25, .284], '#FFFFEE')];
      case 'aurora': return [motes(18, [.18, .66, .05, .26], '#DDEBFF', { r: 3, ms: 2400 })];
      case 'volcano': return [motes(17, [.19, .79, .015, .18], '#F6DDFF', { r: 3, ms: 2600 }), lamp(.16, .18, .038, '#FFBA6C', .44, 520)];
      default: return [];
    }
  }
  function side(F) { return { th: F.th, tall: F.tall, from: F, to: F, t: 0, draw: F.v225 ? [] : F.chest ? homeLife(F) : LIFE[F.th](F.tall) }; }   // v2.25 vietos - ramus paveikslėlis, be senų gyvių
  function rect(V, t) { var k = out((t - V.t) / 500), a = V.from, b = V.to; return k >= 1 ? b : { x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), w: mix(a.w, b.w, k), h: mix(a.h, b.h, k) }; }   // fonas pasislenka per 0,5 s (themes.css) - gyvoji dalis kartu
  function keep(V, F, t) { if (!V || V.th !== F.th || V.tall !== F.tall || !!V.to.chest !== !!F.chest || (V.to.v225 || '') !== (F.v225 || '')) return side(F); var b = V.to; if (b.x !== F.x || b.y !== F.y || b.w !== F.w || b.h !== F.h) { V.from = rect(V, t); V.to = F; V.t = t; } return V; }
  function paint(V, t) { var R = rect(V, t), s = R.h / 1000; V.draw.forEach(function (f) { f(t, R, s); }); c.globalAlpha = 1; }
  function seam(x) { var p = [], i; for (i = 0; i <= 18; i++) p.push([x + 8 * sin(i * 1.9 + .6) + 5 * sin(i * 4.3), H * i / 18]); return p; }
  function cut(p) { back.style.clipPath = 'polygon(' + p.map(function (q) { return Math.round(q[0] * 10) / 10 + 'px ' + Math.round(q[1]) + 'px'; }).join(',') + ',' + (W + 60) + 'px ' + H + 'px,' + (W + 60) + 'px 0)'; }
  function line(p) { c.beginPath(); p.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); }
  function tear(p, t) {   // šviesos siūlė: plona balta gija, aplink ją - švytėjimas, per ją lėtai bėga šviesa ir kyla kelios kibirkštys
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineJoin = c.lineCap = 'round'; [[46, .035], [26, .06], [13, .11], [6, .24], [2, .95]].forEach(function (w) { c.strokeStyle = 'rgba(255, 243, 220, ' + w[1] + ')'; c.lineWidth = w[0]; line(p); c.stroke(); }); c.restore();
    var at = function (y) { var i = Math.min(17, Math.max(0, Math.floor(y / H * 18))), k = y / H * 18 - i; return mix(p[i][0], p[i + 1][0], k); }, i, v, y;
    for (i = 0; i < 3; i++) { v = still ? .2 + i * .3 : (t / 7000 + i / 3) % 1; y = H * (1 - v); light('#FFE6B4', at(y), y, 46, .42 * sin(v * PI)); }
    for (i = 0; i < 14; i++) { v = still ? .5 : (t / 1000 / (5 + i % 4) + i * .29) % 1; y = H * (.98 - (.12 + .75 * abs(sin(i * 5.1))) * v - .1 * (i % 3)); if (y < 0) continue; light(i % 2 ? '#FFD9A0' : '#CFE0FF', at(Math.min(H - 1, y)) + (i % 2 ? 1 : -1) * (6 + 40 * v * abs(sin(i * 3.3))), y, 4.5, .9 * sin(v * PI)); }
  }
  /** Ta pati vieta: gija įsižiebia nuo žemės, prasiveria į šalis, žeme nubėga šviesos ratas ir pasklinda tos vietos kibirkštys */
  function merge(t, y) {
    var u = (t - t0) / 2600, col = (A.SVIESA[me.th] || ['#FFF1C9'])[0], i; if (still || u >= 1) return; var a = out(u / .26), b = io((u - .26) / .50), g = clamp((u - .28) / .72), x = W / 2; c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    [-1, 1].forEach(function (d) { var X = x + d * (W / 2 + 60) * b; [[30, .06], [12, .16], [3, .9]].forEach(function (w) { c.strokeStyle = col; c.globalAlpha = w[1] * (1 - b) * Math.min(1, a * 1.4); c.lineWidth = w[0]; c.beginPath(); c.moveTo(X, y - y * a); c.lineTo(X, y + (H - y) * a); c.stroke(); }); });
    if (b > 0 && b < 1) { var w = (W / 2 + 60) * b, q = c.createLinearGradient(x - w, 0, x + w, 0); q.addColorStop(0, col + '00'); q.addColorStop(.06, col); q.addColorStop(.5, col + '00'); q.addColorStop(.94, col); q.addColorStop(1, col + '00'); c.globalAlpha = .20 * (1 - b); c.fillStyle = q; c.fillRect(x - w, 0, w * 2, H); }
    if (g > 0) { c.strokeStyle = col; c.globalAlpha = .75 * (1 - g); c.lineWidth = mix(7, 1, g); c.beginPath(); c.ellipse(x, y, W * .55 * out(g), W * .085 * out(g), 0, 0, 7); c.stroke(); } c.restore();
    for (i = 0; i < 30; i++) { var v = clamp((g - (i % 5) * .02) / .9), an = i * 2.399, r = (.10 + .34 * abs(sin(i * 7.1))) * Math.min(W, 1100) * out(v); if (v > 0 && v < 1) light(col, x + cos(an) * r, y - Math.min(H * .30, 240) * (.4 + .6 * abs(sin(i * 3.7))) * sin(v * PI) - 10 + sin(an) * r * .16, 7, (1 - v) * .95); }
  }
  function fighters(t) {   // kur dabar stovi abu: klausiame tik kelis kartus per sekundę
    if (t - auraT < 200) return aura; auraT = t; aura = ['my', 'op'].map(function (k) { var e = document.querySelector('.dl-game .gl-f.' + k + ' .gl-h'), r = e && e.getBoundingClientRect(); return r && r.width > 20 ? { x: r.left + r.width * (k === 'my' ? .45 : .55), y: r.top + r.height * .95, k: r.width } : null; }); return aura;
  }
  function frame(t) {
    var K = A.kadras; if (!K || !me) return; c.setTransform(D, 0, 0, D, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H); c.imageSmoothingQuality = 'high'; var p = null, x;
    if (foe) {
      x = still ? W / 2 : mix(W + 50, W / 2, out((t - t0 - 180) / 1150)); p = seam(x); if (Math.round(x) !== seamAt) { seamAt = Math.round(x); cut(p); }
      c.save(); line(p); c.lineTo(0, H); c.lineTo(0, 0); c.closePath(); c.clip(); paint(me, t); c.restore(); c.save(); line(p); c.lineTo(W + 60, H); c.lineTo(W + 60, 0); c.closePath(); c.clip(); paint(foe, t); c.restore();
    } else paint(me, t);
    if (vs) {
      var f = fighters(t), o = f && f[1]; if (o && (foe ? foe.th : me.th) === 'mountains') { var z = o.k * 1.02; put(spr(I.debesis, z), o.x, o.y + z * .045 + (still ? 0 : 1.6 * sin(t / 1500)), z, 1, 0, 1 + (still ? 0 : .012 * sin(t / 2300)), 1); }
      if (K.same) { merge(t, K.y); var col = (A.SVIESA[me.th] || ['#FFF1C9'])[0], on = still ? 1 : io((t - t0 - 1500) / 1200); if (f) f.forEach(function (q, j) { if (!q) return; c.save(); c.translate(q.x, q.y); c.scale(1, .16); light(col, 0, 0, q.k * .52, .42 * on * (.8 + .2 * sin(t / 1400))); c.restore(); for (var i = 0; i < 7; i++) { var an = t / 3400 * (j ? -1 : 1) + i * .9, up = (t / 1000 / 7 + i / 7) % 1; light(col, q.x + cos(an) * q.k * .40, q.y - up * q.k * .80 + sin(an) * q.k * .05, 6, .85 * on * sin(up * PI)); } }); }
    }
    if (p) tear(p, t);
    if (!still && t - born < 900) { c.globalCompositeOperation = 'destination-in'; c.globalAlpha = io((t - born) / 900); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }   // atsiranda švelniai
  }
  function fit() { W = innerWidth; H = innerHeight; var d = Math.min(W < 800 ? 2 : 1.5, window.devicePixelRatio || 1) * quality; D = Math.min(d, Math.sqrt(2.6e6 / (W * H))); cv.width = Math.round(W * D); cv.height = Math.round(H * D); MIP = {}; seamAt = -1; }
  var quality = 1;
  function loop(t) {
    requestAnimationFrame(loop); if (document.hidden) return; var a = performance.now(); frame(t); cost += performance.now() - a;
    if (++count >= 90) { if (cost / count > 8 && quality > .55) { quality *= .75; fit(); } cost = count = 0; }   // silpnas įrenginys - mažesnė raiška, o ne trūkčiojimas
  }
  document.addEventListener('dojo-vieta', function () {
    var K = A.kadras, t = performance.now(), was = vs; if (!cv) {
      cv = document.createElement('canvas'); cv.className = 'vieta-gyva'; cv.setAttribute('aria-hidden', 'true'); c = cv.getContext('2d'); back = document.createElement('div'); back.className = 'vieta-b'; back.hidden = true; back.setAttribute('aria-hidden', 'true'); back.appendChild(document.createElement('i')); document.body.appendChild(back); document.body.appendChild(cv); born = t; fit(); if (!still) requestAnimationFrame(loop);
    } else if (W !== innerWidth || H !== innerHeight) fit();
    me = keep(me, K.me, t); vs = K.vs ? 1 : 0; var start = vs && !was || vs && !!K.foe !== !!foe; if (start) t0 = t; if (!vs) aura = null;
    if (K.foe) { foe = keep(foe, K.foe, t); var i = back.firstChild; back.dataset.theme = foe.th; back.hidden = false; back.classList.toggle('juda', !start); i.style.cssText = 'width:' + K.foe.w + 'px;height:' + K.foe.h + 'px;transform:translate(' + K.foe.x + 'px,' + K.foe.y + 'px)'; if (start) { seamAt = -1; cut(seam(still ? W / 2 : W + 50)); } } else { foe = null; back.hidden = true; }
    if (still) frame(t);
  });
  /** Testams ir derinimui: kas dabar rodoma */
  A.gyva = function () { return { me: me && me.th, foe: foe && foe.th, vs: !!vs, same: !!(A.kadras && A.kadras.same), seam: seamAt, dpr: D, ms: count ? cost / count : 0 }; };
})();
