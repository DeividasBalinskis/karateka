/* Dojo išvaizda (nustatymas game_style = tusas): kovotojai ir gyvūnėliai - tušo piešiniai iš img/zaidimas/, ikonos - linijinės, vieta - temos piešinys.
   Pakeičia GameArt.hero / pet / icon / sceneUrl, todėl veikia visuose žaidimo puslapiuose. Čia gyvena ir visas judėjimas:
     A.hero(cfg, o), A.pet(rūšis, spalva)      piešiniai (canvas); ramiai juda patys
     A.act(elementas, judesys, {to, hold})     punch | mawashi | yoko | sweep | block | hit | dodge | win → {hit, end} ms: kada smūgis pasiekia ir kada viskas baigta
     A.mark(elementas, vieta, 'hit'|'block')   paryškina kūno vietą: galva | krutine | pilvas | kojos
     A.petAct(elementas, 'hop' | 'cast')       gyvūnėlio šuolis arba galia
     A.scena({y, bottom})                      pastumia foną taip, kad kalva būtų y aukštyje (px nuo lango viršaus); grąžina tikrą y
   Kovotojo lapas: 8 pozos (4 x 2), diržas - atskiras sluoksnis „-d“, nudažomas vaiko tikro diržo spalva. Nauji: tools/zaidimo-stilius/lapai.py. */
(function () {
  'use strict';
  var A = window.GameArt;
  if (!A) return;
  var px = { hero: A.hero, pet: A.pet, icon: A.icon, scene: A.sceneUrl, face: A.face };
  var cat = function () { return (window.GAME && GAME.catalog) || {}; };
  var night = function () { return document.body.classList.contains('theme-dark'); };
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var inkId = function (sp) { return (cat().ink || {})[sp] ? sp : ''; };
  function beltHex(n) { var b = (cat().belts || {})[n] || (cat().belts || {})[String(n)]; return b ? b[2] : '#F2EFE6'; }
  A.inkId = inkId;

  // ---------- Piešiniai: paimami, kai jų prireikia; nudažyta dalis (diržas, skarelė) uždedama vieną kartą ----------
  var IMG = {}, FIG = {};
  function img(name) {
    var i = IMG[name]; if (!i) { i = IMG[name] = new Image(); i.onload = function () { i.ok = 1; }; i.src = (cat().inkImg || '/img/zaidimas/') + name + '.webp?v=' + (cat().inkV || 1); }
    return i.ok ? i : null;
  }
  function fig(name, col) {   // piešinys + nudažyta dalis
    var key = name + col; if (FIG[key]) return FIG[key];
    var a = img(name), d = img(name + '-d'); if (!a || !d) return null;
    var w = a.naturalWidth, h = a.naturalHeight, cv = document.createElement('canvas'), t = document.createElement('canvas'); cv.width = t.width = w; cv.height = t.height = h;
    var x = t.getContext('2d'); x.drawImage(d, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = col; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-in'; x.drawImage(d, 0, 0);
    var c = cv.getContext('2d'); c.drawImage(a, 0, 0); c.drawImage(t, 0, 0);
    return (FIG[key] = cv);
  }

  A.hero = function (cfg, o) {
    cfg = cfg || {}; o = o || {};
    return '<canvas class="ink-hero ga-hero' + (o.cls ? ' ' + o.cls : '') + '" data-ink="' + (inkId(cfg.species) || 'kitsune') + '" data-belt="' + beltHex(cfg.belt) + '" data-face="r" width="200" height="200" role="img"></canvas>';
  };
  A.face = function () { return 'r'; };
  // Gyvūnėlis: skarelė - jo tipo spalvos
  var SCARF = { ugnis: '#C23A2B', zeme: '#9A6432', vanduo: '#2C73AE', vejas: '#3A8A6C', zaibas: '#D9A514' };
  A.pet = function (sp, color) {
    var t = window.GAME && GAME.gt && GAME.gt.pets && GAME.gt.pets[sp];
    return '<canvas class="ink-pet" data-pet-pic="' + sp + '" data-col="' + (SCARF[t] || color || '#B22A22') + '" width="200" height="200" role="img"></canvas>';
  };

  // ---------- Judesiai ----------
  // Langelis: pėdos ant FOOT, diržo mazgas ant HIP (lapai.py). Pozos: 1 stovi, 2 smūgis ranka, 3 pakeltas kelis, 4 mawashi, 5 yoko, 6 barai, 7 blokas, 8 gavo.
  var FOOT = .95, HIP = .43;
  var POSE = { punch: 2, mawashi: 4, yoko: 5, sweep: 6, block: 7, hit: 8, win: 2 };
  var HITY = { punch: .42, mawashi: .26, yoko: .46, sweep: .88 }, GOAL = { punch: 'krutine', mawashi: 'galva', yoko: 'pilvas', sweep: 'kojos' };   // smūgio aukštis ir vieta, į kurią jis taikomas
  var ZONE = {   // kur stovinčio, blokuojančio ir gavusio kūno vieta: centras ir spinduliai (langelio dalimis)
    1: { galva: [.41, .24, .13, .10], krutine: [.43, .42, .13, .09], pilvas: [.43, .56, .12, .08], kojos: [.44, .78, .24, .15] },
    8: { galva: [.19, .25, .13, .10], krutine: [.33, .42, .14, .09], pilvas: [.42, .55, .12, .08], kojos: [.45, .78, .22, .15] }
  };
  ZONE[7] = ZONE[1];
  var ATT = A.ATT = { kizami: 'mawashi', gyaku: 'punch', maegeri: 'yoko', barai: 'sweep' };   // kovos smūgis → judesys
  A.attMove = function (k) { return ATT[k] || 'punch'; };
  var now = function () { return performance.now(); };
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; }, out3 = function (u) { return 1 - Math.pow(1 - u, 3); }, io = function (u) { return u < .5 ? 2 * u * u : 1 - Math.pow(2 - 2 * u, 2) / 2; };
  var T_UP = 240, T_GO = 130, T_BACK = 320;   // užsimojimas, smūgis, grįžimas
  function cvOf(host, cls) { return !host ? null : host.matches && host.matches('canvas') ? host : host.querySelector(cls); }
  function reach(cv, pose) {   // kiek toli į dešinę siekia poza (langelio dalimi) - iš paties piešinio
    var f = fig('veikejai/' + cv.dataset.ink, cv.dataset.belt), k = cv.dataset.ink + pose; if (!f) return .78; if (REACH[k]) return REACH[k];
    var c = document.createElement('canvas'), n = c.width = c.height = 100, x = c.getContext('2d', { willReadFrequently: true }), w = f.width / 4, i = pose - 1, m = 0; x.drawImage(f, (i % 4) * w, (i >> 2) * w, w, w, 0, 0, n, n);
    var d = x.getImageData(0, 0, n, n).data; for (var p = 3; p < d.length; p += 4) if (d[p] > 120) m = Math.max(m, (p >> 2) % n); return (REACH[k] = (m + 1) / n);
  }
  var REACH = {};
  A.act = function (host, name, o) {
    var cv = cvOf(host, 'canvas.ink-hero'); o = o || {}; if (!cv || !POSE[name] && name !== 'dodge') return { hit: 0, end: 0 };
    var hold = o.hold == null ? 700 : o.hold, strike = !!HITY[name], up = strike ? T_UP : name === 'win' ? 160 : 60, step = 0;
    if (strike && o.to) {   // prieina tiek, kad smūgis pasiektų priešininką
      var a = cv.getBoundingClientRect(), tc = cvOf(o.to, 'canvas.ink-hero') || o.to, b = tc.getBoundingClientRect(), right = b.left + b.width / 2 > a.left + a.width / 2;
      var far = reach(cv, POSE[name]), z = ZONE[1][GOAL[name]], goal = z[0] + (name === 'sweep' ? .16 : z[2] * .55), tip = right ? a.left + far * a.width : a.right - far * a.width, aim = right ? b.right - goal * b.width : b.left + goal * b.width;
      step = Math.max(0, right ? aim - tip : tip - aim) * (right ? 1 : -1);
    }
    cv._act = { n: name, t0: now(), up: up, go: strike ? T_GO : 90, hold: hold, back: T_BACK, step: step, strike: strike }; cv._done = false;
    if (still) { cv._act.up = 0; cv._act.go = 1; cv._act.back = 1; }
    return { hit: cv._act.up + cv._act.go, end: cv._act.up + cv._act.go + hold + cv._act.back };
  };
  A.mark = function (host, zone, kind, ms) { var cv = cvOf(host, 'canvas.ink-hero'); if (cv) { cv._mark = { z: zone, k: kind || 'hit', t0: now(), ms: ms || 1100 }; cv._done = false; } };
  A.petAct = function (host, name) { var cv = cvOf(host, 'canvas.ink-pet'); if (cv) { cv._act = { n: name || 'hop', t0: now(), ms: name === 'cast' ? 900 : 620 }; cv._done = false; } };

  var COL = { hit: '#D4232B', crit: '#D4232B', block: '#0E8F86', dodge: '#3F6FA8' };
  var tmp = document.createElement('canvas');
  function cell(c, f, pose, n, al) { var w = f.width / 4, i = pose - 1; if (al <= 0) return; c.globalAlpha = al; c.drawImage(f, (i % 4) * w, (i >> 2) * w, w, w, 0, 0, n, n); c.globalAlpha = 1; }
  function burst(c, n, x, y, k, col, seed) {   // smūgio vieta: tušo potėpiai į šalis
    c.save(); c.translate(x, y); c.globalAlpha = Math.min(1, k * 1.2); c.fillStyle = col;
    for (var i = 0; i < 13; i++) {
      var v = Math.abs(Math.sin(i * 12.9 + seed * 3.7)), a = i / 13 * 6.283 + v * .3, r0 = n * (.018 + .010 * v), r1 = n * (.055 + .065 * v) * (.45 + .55 * k), w = .09 + .10 * v;
      c.beginPath(); c.moveTo(Math.cos(a - w) * r0, Math.sin(a - w) * r0); c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); c.lineTo(Math.cos(a + w) * r0, Math.sin(a + w) * r0); c.fill();
      if (i % 3 === 0) { c.beginPath(); c.arc(Math.cos(a) * (r1 + n * .014), Math.sin(a) * (r1 + n * .014), n * .005, 0, 7); c.fill(); }
    }
    c.restore();
  }
  function swoosh(c, n, name, k, far) {   // judesio pėdsakas: platėjantis sauso teptuko lankas
    if (k <= 0 || !HITY[name]) return; var r = [far, HITY[name]], hx = HIP * n, hy = (name === 'punch' ? .44 : .60) * n, R = Math.hypot(r[0] * n - hx, r[1] * n - hy), a1 = Math.atan2(r[1] * n - hy, r[0] * n - hx), from = name === 'punch' ? 0 : name === 'sweep' ? .6 : .8;
    c.save(); c.globalCompositeOperation = 'destination-over'; c.lineCap = 'round'; c.strokeStyle = '#FFFFFF';
    for (var i = 0; i < 7; i++) {
      c.globalAlpha = k * (.85 - i * .10); c.lineWidth = n * (.020 - i * .0022); c.beginPath();
      if (from) c.arc(hx, hy, R * (1 - i * .035), a1 + .10 + i * .03, a1 + from - i * .10); else { var y = r[1] * n + (i - 3) * n * .012; c.moveTo(n * (.50 + i * .012), y); c.lineTo(n * (r[0] - .10), y); }
      c.stroke();
    }
    c.restore();
  }
  function tint(c, f, pose, n, m, k, draw) {   // pataikyta vieta nusidažo, aplink ją - potėpio žiedas
    var z = (ZONE[pose] || ZONE[1])[m.z]; if (!z) return; if (tmp.width !== n) tmp.width = tmp.height = n;
    var t = tmp.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, n, n); cell(t, f, pose, n, 1); t.globalCompositeOperation = 'source-atop';
    var x = z[0] * n, y = z[1] * n, g = t.createRadialGradient(0, 0, 0, 0, 0, 1), col = COL[m.k] || COL.hit; g.addColorStop(0, col); g.addColorStop(.62, col); g.addColorStop(1, col + '00');
    t.globalCompositeOperation = 'source-in'; t.save(); t.translate(x, y); t.scale(z[2] * 1.35 * n, z[3] * 1.35 * n); t.fillStyle = g; t.fillRect(-9, -9, 18, 18); t.restore();
    c.save(); c.globalAlpha = .62 * k; c.globalCompositeOperation = 'multiply'; c.drawImage(tmp, 0, 0); c.restore();
    c.save(); c.globalAlpha = k; c.fillStyle = col; c.translate(x, y);
    var rx = z[2] * n * 1.2, ry = z[3] * n * 1.28;
    if (m.k === 'block') { brush(c, Math.max(rx, ry) * .98, Math.max(rx, ry) * 1.02, -1.25, 2.5, n * .026); brush(c, Math.max(rx, ry) * 1.16, Math.max(rx, ry) * 1.2, -.8, 1.6, n * .011); }   // blokas - skydas iš tos pusės, iš kurios smūgis
    else brush(c, rx, ry, .55, 5.6, n * .02);
    c.restore();
  }
  // Teptuko brūkšnys lanku: prasideda storas, baigiasi sausais šereliais (ne lygus ovalas)
  function brush(c, rx, ry, from, span, w) {
    var N = 44, o = [], q = [], i, u, a, h, r;
    for (i = 0; i <= N; i++) { u = i / N; a = from + span * u; h = w * (u < .08 ? .45 + u * 7 : 1.05 - .8 * u) * (1 + .22 * Math.sin(u * 23) * Math.sin(u * 9 + 1)); r = 1 + .05 * u + .012 * Math.sin(u * 14); o.push([Math.cos(a) * (rx * r + h), Math.sin(a) * (ry * r + h)]); q.push([Math.cos(a) * (rx * r - h * .8), Math.sin(a) * (ry * r - h * .8)]); }
    c.beginPath(); o.concat(q.reverse()).forEach(function (p, j) { c[j ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.closePath(); c.fill();
    c.save(); c.strokeStyle = c.fillStyle; c.lineCap = 'round';
    for (i = 0; i < 4; i++) { c.lineWidth = w * (.22 - i * .03); c.beginPath(); c.ellipse(0, 0, rx * 1.05 + (i - 1.5) * w * .62, ry * 1.05 + (i - 1.5) * w * .62, 0, from + span * (.82 + i * .03), from + span * (1.03 + ((i * 7) % 3) * .025)); c.stroke(); }
    c.restore();
  }
  function shade(c, n, x, w, k) {   // šešėlis po kojomis - kad stovėtų ant žemės, o ne kabotų
    c.save(); c.translate(x * n, (FOOT + .004) * n); c.scale(1, .13); var g = c.createRadialGradient(0, 0, 0, 0, 0, w * n); g.addColorStop(0, 'rgba(18,16,28,' + .46 * k + ')'); g.addColorStop(.55, 'rgba(18,16,28,' + .26 * k + ')'); g.addColorStop(1, 'rgba(18,16,28,0)');
    c.fillStyle = g; c.fillRect(-n, -n * 4, n * 2, n * 8); c.restore();
  }
  function drawHero(cv, t) {
    var size = Math.round(Math.min(cv.clientWidth, cv.clientHeight) || cv.clientWidth); if (!size) return;
    var small = size < 130, id = cv.dataset.ink, belt = cv.dataset.belt, want = Math.min(900, Math.round(size * Math.min(2, window.devicePixelRatio || 1))), c;
    if (small) {
      var m = fig('veikejai/' + id + '-m', belt); if (!m) return; if (cv.width !== want) cv.width = cv.height = want;
      c = cv.getContext('2d'); c.clearRect(0, 0, want, want); c.imageSmoothingQuality = 'high'; c.drawImage(m, 0, 0, want, want); cv._done = true; return;
    }
    var f = fig('veikejai/' + id, belt); if (!f) return;
    var cls = cv.closest('.lunge, .hero-jump');   // senesni žaidimo puslapiai judesį paleidžia klase
    if (cls) { if (!cv._cls) { cv._cls = 1; A.act(cv, cls.classList.contains('kick') ? 'yoko' : cls.classList.contains('lunge') ? 'punch' : (cv._n = ((cv._n || 0) + 1) % 3) === 1 ? 'mawashi' : cv._n === 2 ? 'yoko' : 'punch', { hold: 420 }); } } else cv._cls = 0;
    if (!cv._act && !still && cv.closest('[data-gyvas]')) { if (!cv._next) cv._next = t + 4200; if (t > cv._next) { cv._next = t + 8200 + 2600 * Math.random(); A.act(cv, ['mawashi', 'punch', 'yoko', 'block'][(cv._n = (cv._n || 0) + 1) % 4], { hold: 520 }); } }
    if (cv.width !== want) cv.width = cv.height = want;
    c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, want, want); c.imageSmoothingQuality = 'high';
    var n = want, a = cv._act, from = 1, to = 1, mix = 0, go = 0, lean = 0, dy = 0, sx = 1, sy = 1, dx = 0, sw = 0, ph = cv._ph || (cv._ph = Math.random() * 6), held = 0;
    // ramybėje: kvėpuoja, perkelia svorį, lengvai spyruokliuoja keliais
    var calm = still ? 0 : 1, br = Math.sin(t / 560 + ph), wt = Math.sin(t / 1270 + ph);
    if (a) {
      var u = t - a.t0, e1 = a.up, e2 = e1 + a.go, e3 = e2 + a.hold, e4 = e3 + a.back, p = POSE[a.n] || 1, kick = p === 4 || p === 5; calm = 0;
      if (u >= e4) { cv._act = a = null; calm = still ? 0 : 1; }
      else if (a.n === 'dodge') { var q = u < e2 ? out3(u / e2) : u < e3 ? 1 : 1 - io((u - e3) / a.back); dx = -.16 * q; lean = -.10 * q; sw = 0; held = q; }
      else if (u < e1) { var w = clamp(u / Math.max(1, e1)); go = -.10 * Math.sin(w * Math.PI / 2); if (a.strike) { to = kick ? 3 : 1; mix = kick ? clamp((w - .42) / .16) : 0; lean = -.05 * w; sy = 1 - .025 * w; sx = 1 + .015 * w; } }
      else if (u < e2) { var v = clamp((u - e1) / a.go); from = kick ? 3 : 1; to = p; mix = clamp(v / .3); go = -.10 + 1.10 * out3(v); lean = -.05 + .05 * v; sw = v; if (a.n === 'hit') dx = -.05 * out3(v); }
      else if (u < e3) { var h = u - e2; from = to = p; go = 1; sw = clamp(1 - h / 420); held = 1; if (a.n === 'hit') { dx = -.05 - .012 * Math.sin(h / 26) * clamp(1 - h / 260); } else if (a.n === 'block') dx = -.018 * clamp(1 - h / 200) * Math.cos(h / 22); else sx = 1 + .03 * clamp(1 - h / 120); if (a.n === 'win') dy = -.09 * Math.abs(Math.sin(h / 190)) * clamp(1 - h / a.hold); }
      else { var r = clamp((u - e3) / a.back); from = p; to = kick && r < .5 ? 3 : 1; if (kick && r >= .5) { from = 3; mix = clamp((r - .5) / .13); } else mix = clamp(r / .13); go = 1 - io(r); if (a.n === 'hit') dx = -.05 * (1 - r); }
      var face = cv.dataset.dir || (cv.dataset.dir = getComputedStyle(cv).transform.indexOf('matrix(-1') === 0 ? '-1' : '1'); cv.style.translate = a ? Math.round((a.step ? a.step * clamp(go) - Math.sign(a.step) * (go < 0 ? -go : 0) * size * .25 : 0) + dx * size * +face) + 'px' : ''; dx = 0; cv.style.zIndex = a && a.strike ? 2 : '';
    } else if (cv.style.translate) { cv.style.translate = ''; cv.style.zIndex = ''; }
    if (calm) { sy = 1 + br * .0075; sx = 1 - br * .004; lean = wt * .010; dy = Math.abs(br) * -.002; }
    shade(c, n, HIP + dx + .02, .34 + (from === 4 || from === 5 || from === 3 ? -.08 : 0), 1 + dy * 4);
    c.save(); c.transform(sx, 0, -lean, sy, (HIP + dx) * n, (FOOT + dy) * n); c.translate(-HIP * n, -FOOT * n);
    if (from === to || mix <= 0) cell(c, f, from, n, 1); else if (mix >= 1) cell(c, f, to, n, 1); else { cell(c, f, from, n, 1 - mix * mix); cell(c, f, to, n, Math.min(1, mix * 1.6)); }
    var mk = cv._mark, pose = mix > .5 ? to : from;
    if (mk) { var mu = (t - mk.t0) / mk.ms; if (mu >= 1) cv._mark = null; else if (mu >= 0) { var mp = mu < .08 ? mu / .08 : mu > .8 ? (1 - mu) / .2 : 1; tint(c, f, pose, n, mk, mp); if ((mk.k === 'hit' || mk.k === 'crit') && mu < .55) { var zz = (ZONE[pose] || ZONE[1])[mk.z]; if (zz) burst(c, n * (mk.k === 'crit' ? 1.5 : 1.1), (zz[0] + zz[2] * .8) * n, zz[1] * n, clamp(mu / .05) * (1 - mu / .55), COL.hit, id.length); } } }
    c.restore();
    if (a && a.strike && sw > 0) swoosh(c, n, a.n, sw * .9, reach(cv, POSE[a.n]));
    cv._done = still && !a && !mk;
  }
  function drawPet(cv, t) {
    var size = cv.clientWidth; if (!size) return; var f = fig('gyvuneliai/' + cv.dataset.petPic, cv.dataset.col); if (!f) return;
    var big = size >= 84, n = Math.min(480, Math.round(size * Math.min(2, window.devicePixelRatio || 1))), c = cv.getContext('2d'); if (cv.width !== n) cv.width = cv.height = n;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, n, n); c.imageSmoothingQuality = 'high';
    var w = f.height; if (!big) { c.drawImage(f, 0, 0, w, w, 0, 0, n, n); cv._done = true; return; }
    // didesnis - gyvas: kvėpuoja, pašoka (antras lapo langelis), viršuje palikta vietos šuoliui
    var a = cv._act, ph = cv._ph || (cv._ph = Math.random() * 6), y = 0, sy = 1 + (still ? 0 : Math.sin(t / 470 + ph) * .014), rot = still ? 0 : Math.sin(t / 1600 + ph) * .018, s = .90, hop = 0;
    if (!a && !still) { if (!cv._next) cv._next = t + 2500 + 4000 * Math.random(); if (t > cv._next) { cv._next = t + 6500 + 6000 * Math.random(); A.petAct(cv, 'hop'); a = cv._act; } }
    if (a) { var u = (t - a.t0) / a.ms; if (u >= 1) cv._act = null; else { var v = a.n === 'cast' ? u : u * 2 % 1; hop = Math.sin(v * Math.PI); y = -hop * (a.n === 'cast' ? .13 : u < .5 ? .10 : .05); sy *= v < .14 ? 1 - .10 * Math.sin(v / .14 * Math.PI) : 1 + .05 * hop; if (a.n === 'cast') { s = .90 + .05 * hop; rot = -.05 * hop; } } }
    shade(c, n, .5, .33 * (1 - hop * .35), 1 - hop * .4);
    if (a && a.n === 'cast') { c.save(); c.globalAlpha = .55 * hop; c.fillStyle = cv.dataset.col; for (var i = 0; i < 9; i++) { var an = i / 9 * 6.283 + u, r = n * (.36 + .10 * u); c.beginPath(); c.ellipse(n * .5 + Math.cos(an) * r, n * .52 + Math.sin(an) * r * .85, n * .012, n * .045 * hop + 1, an + 1.57, 0, 7); c.fill(); } c.restore(); }
    c.save(); c.translate(n * .5, (FOOT + y) * n); c.rotate(rot); c.scale(s * (2 - sy), s * sy); c.drawImage(f, a && hop > .22 ? w : 0, 0, w, w, -n * .5, -n * FOOT, n, n); c.restore();
    cv._done = still && !cv._act;
  }
  var last = 0;
  function loop(t) {
    requestAnimationFrame(loop);
    if (document.hidden) return;
    var list = document.querySelectorAll('canvas.ink-hero, canvas.ink-pet'), h = innerHeight, calm = t - last < 33;   // ramybėje užtenka 30 kadrų, judesys - visu greičiu
    if (!calm) last = t;
    for (var i = 0; i < list.length; i++) {
      var cv = list[i]; if (cv._done && !cv.closest('.lunge, .hero-jump')) continue; if (calm && !cv._act && !cv._mark) continue;
      var r = cv.getBoundingClientRect(); if (!r.width || r.bottom < -200 || r.top > h + 400) continue;
      if (cv.dataset.petPic) drawPet(cv, t); else drawHero(cv, t);
    }
  }
  requestAnimationFrame(loop);
  addEventListener('resize', function () { document.querySelectorAll('canvas.ink-hero, canvas.ink-pet').forEach(function (c) { c._done = false; }); if (scene) A.scena(scene); });

  // ---------- Vieta: tas pats temos piešinys, kaip visoje svetainėje. Kalvos viršus piešinyje: gulsčiame - .80, stačiame (telefonui) - .67 aukščio ----------
  var scene = null;
  var born = 0;
  A.scena = function (o) {
    scene = o; var b = document.body, st = b.style; if (!o) { b.classList.remove('scena', 'scena-juda'); return 0; }
    if (!born) born = performance.now(); b.classList.toggle('scena-juda', performance.now() - born > 800);   // pirmą kartą - iškart į vietą
    var W = innerWidth, H = innerHeight, tall = W <= H, ratio = tall ? 2 / 3 : 3 / 2, crest = tall ? (b.dataset.theme === 'dunes' ? .735 : .67) : .80, y = Math.round(o.y), end = o.bottom || H;
    var h = Math.ceil(Math.max(y / crest, tall ? 0 : (end - y) / (1 - crest), W / ratio));   // telefone žemiau piešinio tęsiasi žemės spalva (themes.css)
    st.setProperty('--sc-h', h + 'px'); st.setProperty('--sc-w', Math.ceil(h * ratio) + 'px'); st.setProperty('--sc-y', Math.round(y - crest * h) + 'px'); st.setProperty('--zeme', y + 'px'); b.classList.add('scena');
    return y;
  };

  // ---------- Ikonos: tos pačios linijinės, kaip svetainėje (app/icons.php) ----------
  var IC = {
    kortos: '<rect x="8" y="4" width="11" height="16" rx="1.500" transform="rotate(9 13 12)"/><path d="M7.500 6.500 4 7.500 7 20l2.500-.6M12.500 9.500l2.500 2.500-2 3-2.500-2.500z"/>',
    kimono: '<path d="M8 3 3 7l2 5 3-1.500V21h8V10.500L19 12l2-5-5-4M8 3l4 7 4-7M8 15h8M11 15l-1.500 5M13 15l1.500 5"/>',
    dovana: '<path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13"/><path d="M12 7c-2-4-6-4-6-1.500S9 7 12 7zm0 0c2-4 6-4 6-1.500S15 7 12 7z"/>',
    teptukas: '<path d="m14 4 6 6-8 8-5-5z"/><path d="M7 13c-3 1-2 5-4 7 3 1 8 0 9-2"/>',
    kuprine: '<path d="M6 10a6 6 0 0 1 12 0v10H6z"/><path d="M9 4.500V3h6v1.500M6 14h12M10 14v3h4v-3"/>',
    letena: '<path d="M12 13c-3 0-5 2.500-5 4.500S9 20 12 20s5-.5 5-2.500-2-4.500-5-4.500z"/><circle cx="6" cy="11" r="1.600"/><circle cx="10" cy="7" r="1.600"/><circle cx="14" cy="7" r="1.600"/><circle cx="18" cy="11" r="1.600"/>',
    aplinka: '<path d="m3 19 6-10 4 6 2-3 6 7z"/><circle cx="17" cy="6" r="2"/>',
    knyga: '<path d="M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14"/>',
    kolba: '<path d="M10 3v6l-5 9c-.6 1.400.2 3 2 3h10c1.800 0 2.600-1.600 2-3l-5-9V3M8 3h8M8 15h8"/>',
    sirdis: '<path d="M12 20s-8-5-8-10.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8 2.500C20 15 12 20 12 20z"/>',
    smugis: '<path d="M4 13V9a2 2 0 0 1 4 0V7a2 2 0 0 1 4 0v0a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v5c0 4-3 7-7 7h-2c-4 0-7-3-7-7z"/><path d="M8 9v3M12 8v4M16 8v4"/>',
    blokas: '<path d="M12 3 5 6v6c0 4.500 3 7.500 7 9 4-1.500 7-4.500 7-9V6z"/>',
    savybes: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
    kova: '<path d="M4 4l12 12M20 4 8 16M13 19l6-6M5 13l6 6M16 16l4 4M8 16l-4 4"/>',
    greita: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
    keturi: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.800"/><circle cx="16" cy="9" r="1.800"/><circle cx="8" cy="15" r="1.800"/><circle cx="16" cy="15" r="1.800"/>',
    taikinys: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4"/><path d="M12 12 20 4M17 4h3v3"/>',
    jodan: '<circle cx="12" cy="5.500" r="3" fill="currentColor"/><path d="M12 9v7M7 12h10M12 16l-4 5M12 16l4 5"/>',
    chudan: '<circle cx="12" cy="5.500" r="3"/><path d="M12 8.500V10M7 12h10M12 16l-4 5M12 16l4 5"/><rect x="9.500" y="10" width="5" height="6" rx="1" fill="currentColor"/>',
    gedan: '<circle cx="12" cy="5.500" r="3"/><path d="M12 8.500V15M7 12h10"/><path d="M12 15l-4 6M12 15l4 6" stroke-width="4"/>',
    sabaki: '<circle cx="9" cy="5.500" r="3"/><path d="M9 8.500V15M5 12h8M9 15l-3 6M9 15l4 6M16 8c3 2 3 6 0 8M16 16l-.5-3M16 16l3-.5"/>',
    kiai: '<path d="M4 10v4h4l5 4V6l-5 4zM16 9c1.500 1.800 1.500 4.200 0 6M19 6.500c3 3.200 3 7.800 0 11"/>',
    zanshin: '<path d="M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    kime: '<path d="M12 2v6M12 16v6M2 12h6M16 12h6M5 5l4 4M15 15l4 4M19 5l-4 4M9 15l-4 4"/>',
    ritmas: '<ellipse cx="12" cy="9" rx="8" ry="3.500"/><path d="M4 9v8c0 2 3.600 3.500 8 3.500s8-1.500 8-3.500V9M7 12v7M17 12v7M12 12.500v8"/>'
  };
  A.icon = function (name, cls) {
    return IC[name] ? '<svg class="px-ic ink-ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">' + IC[name] + '</svg>' : px.icon(name, cls);
  };

  // Vietos paveikslas kortelėms ir senesniems puslapiams; kitos aplinkos - temų vietos
  var SC = A.INK_SCENES = { dojo: '', sakura: 'sakura', gamta: 'nature', ruduo: 'autumn', ziema: 'winter' };
  A.sceneUrl = function (sc) { return (cat().scenes || '/img/temos/') + 'vieta-' + ((!night() && SC[sc]) || document.body.dataset.theme || 'light') + '.webp'; };
  A.ink = true; A.inkId = inkId;
})();
