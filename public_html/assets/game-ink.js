/* Dojo išvaizda (nustatymas game_style = tusas): kovotojai ir gyvūnėliai - tušo piešiniai iš img/zaidimas/, ikonos - linijinės, vieta - temos piešinys.
   Pakeičia GameArt.hero / pet / icon / sceneUrl, todėl veikia visuose žaidimo puslapiuose. Čia gyvena ir visas judėjimas:
     A.hero(cfg, o), A.pet(rūšis, spalva)      piešiniai (canvas); ramiai juda patys
     A.state(elementas, būsena)                '' | eina | treniruote | meditacija | sit | miegas - visiems kovotojams ir gyvūnėliams viduje
     A.act(elementas, judesys, {to, hold})     punch | mawashi | yoko | sweep | block | hit | dodge | win → {hit, end} ms: kada smūgis pasiekia ir kada viskas baigta
     A.mark(elementas, vieta, 'hit'|'block')   paryškina kūno vietą: galva | krutine | pilvas | kojos
     A.petAct(elementas, judesys)              hop | cast | strike | hurt | cheer | guard → {hit, end}
     A.petSize(rūšis)                          kiek kartų didesnio piešinio reikia (skraidantiems - oras po jais)
     A.friends(kovotojas, gyvūnėlis)           trumpas bendras džiaugsmas: abu pašoka, tarp jų pakyla širdelės
     A.scena({y, bottom})                      pastumia foną taip, kad kalva būtų y aukštyje (px nuo lango viršaus); grąžina tikrą y
   Kovotojo lapas: 8 pozos (4 x 2), diržas - atskiras sluoksnis „-d“, nudažomas vaiko tikro diržo spalva. Nauji: tools/zaidimo-stilius/lapai.py.
   Sėdinčių ir miegančių piešinių nėra: jie sudedami iš pirmos pozos dalių (sitParts, asleep). */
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
  function canvas(n) { var c = document.createElement('canvas'); c.width = c.height = n; return c; }
  // Vietos šviesa ant kimono: plonas šviesus kraštas iš tos pusės, kur piešinyje šviečia. [spalva, pusė, iš viršaus]
  var LIGHT = A.SVIESA = { light: ['#FFF1C9', 1], nature: ['#FFE08A', 1], mountains: ['#E6CBFF', -1], sea: ['#FFFFFF', 1], dunes: ['#FFE0A0', 1], sakura: ['#FFB4D0', -1], autumn: ['#FFCB80', 1], winter: ['#FFC4A3', 1], dojo: ['#FFB088', -1], dark: ['#BFE0FF', 1], aurora: ['#7DF5C0', 1], space: ['#FFC27A', -1], volcano: ['#FF9A5C', 1] }, lit = '';
  function rim(cv, th) {
    var L = LIGHT[th]; if (!L) return; var w = cv.width, h = cv.height, q = w / 2400, t = document.createElement('canvas'), x; t.width = w; t.height = h; x = t.getContext('2d'); x.drawImage(cv, 0, 0);
    x.globalCompositeOperation = 'destination-out'; [[5, .42], [11, .45], [19, .5], [28, 1]].forEach(function (s) { x.globalAlpha = s[1]; x.drawImage(cv, -L[1] * s[0] * q, s[0] * q * .65); });   // kuo giliau, tuo silpniau
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-in'; x.fillStyle = L[0]; x.fillRect(0, 0, w, h); var c = cv.getContext('2d'); c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = .62; c.drawImage(t, 0, 0); c.restore();
  }
  function fig(name, col, at) {   // piešinys + nudažyta dalis; at - kieno vietos šviesa (be jos - savo)
    var mine = document.body.dataset.theme; if (lit !== mine) { lit = mine; FIG = {}; PART = {}; PN = 0; }
    var glow = /^veikejai\/[a-z0-9]+(-[rg])?$/.test(name) ? at || mine : '', key = name + col + glow; if (FIG[key]) return FIG[key];
    var a = img(name), d = img(name + '-d'); if (!a || !d) return null;
    var w = a.naturalWidth, h = a.naturalHeight, cv = document.createElement('canvas'), t = document.createElement('canvas'); cv.width = t.width = w; cv.height = t.height = h;
    var x = t.getContext('2d'); x.drawImage(d, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = col; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-in'; x.drawImage(d, 0, 0);
    var c = cv.getContext('2d'); c.drawImage(a, 0, 0); c.drawImage(t, 0, 0); FIG[name + col + '|d'] = t; cv._id = name.split('/')[1]; if (glow) rim(cv, glow);
    return (FIG[key] = cv);
  }
  // Kovotojai su visais lapais: be kovos dar „-r“ (1 medituoja, 2 miega, 3-4 žingsniai) ir „-g“ (1 iš priekio, 2 tiesia ranką, 3 priklaupęs, 4 glosto). Sąrašą duoda serveris
  var full = function (cv) { return !!(cat().inkFull || {})[cv.dataset.ink]; };
  var sheet = function (cv, s) { return fig('veikejai/' + cv.dataset.ink + s, cv.dataset.belt, cv.dataset.viesa); };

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
  var FOOT = .95, HIP = .43, STOP = 70;   // STOP - akimirka, kai pataikius viskas sustingsta (ms)
  var POSE = { punch: 2, mawashi: 4, yoko: 5, sweep: 6, block: 7, hit: 8, win: 7, lose: 1 }, ALIAS = { guard: 'block', hurt: 'hit' };
  var WAIST = { 1: .60, 2: .60, 6: .655, 7: .605, 8: .53 };   // diržo apačia: virš jos kūnas juda atskirai nuo kojų
  var WAISTS = { icedragon: { 1: .625, 2: .625, 6: .69, 7: .65, 8: .585 }, icepanda: { 1: .60, 2: .60, 6: .665, 7: .60, 8: .52 }, 'icedragon-r': { 3: .595, 4: .595 }, 'icepanda-r': { 3: .548, 4: .548 }, 'icedragon-g': {}, 'icepanda-g': {},
    kitsune: { 1: .603, 2: .603, 6: .668, 7: .635, 8: .555 }, 'kitsune-r': { 3: .60, 4: .595 }, 'kitsune-g': {} };
  var waist = function (f, p) { var w = WAISTS[f._id]; return w ? w[p] : WAIST[p]; };
  var HITS = { icedragon: { punch: .437, mawashi: .265, yoko: .565, sweep: .892 }, icepanda: { punch: .351, mawashi: .174, yoko: .455, sweep: .878 }, kitsune: { punch: .416, mawashi: .248, yoko: .554, sweep: .889 } };   // kur atsiduria kumštis ar pėda
  // Klūpančio kovotojo ranka, kai jo lape ji per aukštai: dilbis su plaštaka (px lape) sukamas apie rankovės galą tiek, kad plaštaka atsigultų ant gyvūnėlio. o - ašis, t - pirštų galai
  var ARM = { kitsune: { p: [[346, 304], [372, 282], [392, 258], [438, 250], [438, 290], [414, 316], [394, 334], [366, 354], [357, 346], [355, 316]], o: [348, 330], t: [430, 272] } };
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
  var sin = Math.sin, PI = Math.PI;
  var T_UP = 240, T_GO = 130, T_BACK = 320;   // užsimojimas, smūgis, grįžimas
  // Drakonų ragai lape suvalgo ūgį, todėl jie piešiami stambiau; kai kurios pozos lape stovi ne per vidurį - pastumiamos atgal (langelio dalimis)
  var BIG = { gdragon: 1.10, wdragon: 1.10, tree: 1.10, moonwolf: 1.08, shark: 1.08, lava: 1.08, kitsune9: 1.08, ram: 1.06 }, OFF = { moonwolf: { 3: -.035, 4: -.20, 5: -.15, 7: -.045, 8: -.245 }, gdragon: { 8: .04 }, wdragon: { 8: .045 }, tree: { 8: .03 }, shark: { 8: .02 }, lava: { 8: .02 }, kitsune9: { 8: .02 }, ram: { 8: .02 } };
  var big = function (f) { return BIG[f._id] || 1; }, off = function (f, p) { var o = OFF[f._id]; return o && o[p] || 0; };
  function cvOf(host, cls) { return !host ? null : host.matches && host.matches('canvas') ? host : host.querySelector(cls); }
  function reach(cv, pose) {   // kiek toli į dešinę siekia poza (langelio dalimi) - iš paties piešinio
    var f = sheet(cv, ''), k = cv.dataset.ink + pose; if (!f) return .78; if (REACH[k]) return REACH[k];
    var c = document.createElement('canvas'), n = c.width = c.height = 100, x = c.getContext('2d', { willReadFrequently: true }), w = f.width / 4, i = pose - 1, m = 0; x.drawImage(f, (i % 4) * w, (i >> 2) * w, w, w, 0, 0, n, n);
    var d = x.getImageData(0, 0, n, n).data; for (var p = 3; p < d.length; p += 4) if (d[p] > 120) m = Math.max(m, (p >> 2) % n); return (REACH[k] = HIP + ((m + 1) / n + off(f, pose) - HIP) * big(f));
  }
  var REACH = {};
  function tipOf(f, pose) {   // ištiestos rankos galas langelyje [x, y] - iš paties piešinio
    var k = f._id + '#' + pose; if (REACH[k]) return REACH[k]; var n = 150, c = document.createElement('canvas'); c.width = c.height = n; var x = c.getContext('2d', { willReadFrequently: true }), w = f.width / 4, i = pose - 1, m = 0, sy = 0, sn = 0, X, Y; x.drawImage(f, (i % 4) * w, (i >> 2) * w, w, w, 0, 0, n, n);
    var d = x.getImageData(0, 0, n, n).data; for (Y = 0; Y < n * .84; Y++) for (X = n - 1; X > m; X--) if (d[(Y * n + X) * 4 + 3] > 120) { m = X; break; }
    for (Y = 0; Y < n * .84; Y++) for (X = m - 4; X <= m; X++) if (d[(Y * n + X) * 4 + 3] > 120) { sy += Y; sn++; }
    return (REACH[k] = [(m + 1) / n, (sn ? sy / sn : n * .6) / n]);
  }

  // ---------- Būsenos ----------
  var ST = { '': 1, eina: 1, treniruote: 1, meditacija: 1, sit: 1, miegas: 1 };
  var seated = function (s) { return s === 'sit' || s === 'meditacija'; };
  /** Piešinio būsena: sava arba artimiausio elemento, kuriam ji paskirta (naujai įdėtas piešinys ją perima) */
  function stOf(cv) { if (cv._st == null) { cv._st = ''; for (var p = cv.parentElement; p; p = p.parentElement) if (p._ink != null) { cv._st = p._ink; break; } } return cv._st; }
  A.state = function (host, name) {
    if (!host) return; name = ST[name] ? name : ''; host._ink = name;
    (host.matches('canvas') ? [host] : [].slice.call(host.querySelectorAll('canvas.ink-hero, canvas.ink-pet'))).forEach(function (cv) {
      var was = cv._st; if (was === name) return;
      cv._was = was || ''; cv._st = name; cv._fade = still || was == null ? 0 : now(); cv._act = cv._walk = null; cv._next = 0; cv._st0 = now(); cv._done = false;
    });
  };

  A.act = function (host, name, o) {
    var cv = cvOf(host, 'canvas.ink-hero'); o = o || {}; name = ALIAS[name] || name; if (!cv || !POSE[name] && name !== 'dodge') return { hit: 0, end: 0 };
    var st = stOf(cv), sit = seated(st) || st === 'miegas', strike = !!HITY[name], hold = o.hold == null ? (sit ? 420 : 700) : o.hold, step = 0;
    var up = sit ? (name === 'hit' ? 40 : 200) : strike ? T_UP : name === 'win' ? 160 : name === 'lose' ? 260 : 0, go = sit ? 140 : strike ? T_GO : name === 'hit' ? STOP : name === 'dodge' ? 150 : 90;
    if (strike && o.to && !sit) {   // prieina tiek, kad smūgis pasiektų priešininką
      var a = cv.getBoundingClientRect(), tc = cvOf(o.to, 'canvas.ink-hero') || o.to, b = tc.getBoundingClientRect(), right = b.left + b.width / 2 > a.left + a.width / 2;
      var far = reach(cv, POSE[name]), z = ZONE[1][GOAL[name]], goal = z[0] + (name === 'sweep' ? .16 : z[2] * .55), tip = right ? a.left + far * a.width : a.right - far * a.width, aim = right ? b.right - goal * b.width : b.left + goal * b.width;
      step = Math.max(0, right ? aim - tip : tip - aim) * (right ? 1 : -1);
    }
    cv._act = { n: name, t0: now(), up: up, go: go, hold: hold, back: T_BACK, step: step, strike: strike, sit: sit }; cv._walk = null; cv._done = false;
    if (still) { cv._act.up = 0; cv._act.go = 1; cv._act.back = 1; }
    return { hit: cv._act.up + cv._act.go, end: cv._act.up + cv._act.go + hold + cv._act.back };
  };
  A.mark = function (host, zone, kind, ms) { var cv = cvOf(host, 'canvas.ink-hero'); if (cv) { cv._mark = { z: zone, k: kind || 'hit', t0: now(), ms: ms || 1100 }; cv._done = false; } };
  var PMS = { hop: [620, 150], cast: [900, 450], strike: [560, 210], hurt: [600, 60], cheer: [980, 200], guard: [760, 200], way: [2000, 400], round: [2800, 1400] };   // gyvūnėlio judesiai: trukmė ir kada „pataiko“; way - savas būdas (WAY), round - apskrenda kovotoją
  A.petAct = function (host, name) {
    var cv = cvOf(host, 'canvas.ink-pet'), m = PMS[name] ? name : 'hop'; if (!cv) return { hit: 0, end: 0 }; if (cv._act && cv._act.n === 'pat') return { hit: 0, end: 0 };
    var w = WAY[cv.dataset.petPic], ms = m === 'way' && w ? w[0] : PMS[m][0]; cv._act = { n: m === 'way' && !w ? 'hop' : m, t0: now(), ms: ms }; cv._walk = null; cv._done = false; return { hit: PMS[m][1], end: ms };
  };
  /** Kovotojas ir jo mėgstamas gyvūnėlis: abu pašoka, tarp jų pakyla dvi trys tušo širdelės */
  A.friends = function (heroHost, petHost) {
    var h = cvOf(heroHost, 'canvas.ink-hero'), p = cvOf(petHost, 'canvas.ink-pet'); if (!h || h._pat) return { hit: 0, end: 0 };
    var a = h.getBoundingClientRect(), b = p && p.getBoundingClientRect(), left = !b || (b.left + b.width / 2 < a.left + a.width * .5), s = stOf(h), glide = p && !still && s === '' && (GLIDE[p.dataset.petPic] || flies(p.dataset.petPic));
    if (dirOf(h) < 0) left = !left; h._hearts = { t0: now() + (glide ? 1500 : 0), x: left ? .13 : .80, y: s === 'miegas' ? .74 : .50 }; h._done = false;   // miegančių galvos žemai - ir širdelės žemiau
    if (glide) { p._act = { n: 'round', t0: now(), ms: PMS.round[0], cx: (a.left + a.width * .5 - b.left - b.width * .5) / (b.width || 1) + (p._tx || 0) / (p._w || 1), r: a.width / (b.width || 1) }; p._walk = null; p._done = false; setTimeout(function () { if (!h._act && !h._pat && stOf(h) === '') A.act(h, 'win', { hold: 560 }); }, 1500); return { hit: 1500, end: 3000 }; }
    if (s !== 'miegas' && !h._act) { if (seated(s)) A.act(h, 'block', { hold: 500 }); else A.act(h, 'win', { hold: 560 }); }
    if (p) A.petAct(p, 'cheer'); return { hit: 250, end: 1500 };
  };

  var COL = { hit: '#D4232B', crit: '#D4232B', block: '#0E8F86', dodge: '#3F6FA8' };
  var tmp = document.createElement('canvas');
  function cell(c, f, pose, n, al) { var w = f.width / 4, i = pose - 1; if (al <= 0) return; c.globalAlpha = al; c.drawImage(f, (i % 4) * w, (i >> 2) * w, w, w, off(f, pose) * n, 0, n, n); c.globalAlpha = 1; }
  function burst(c, n, x, y, k, col, seed) {   // smūgio vieta: tušo potėpiai į šalis
    c.save(); c.translate(x, y); c.globalAlpha = Math.min(1, k * 1.2); c.fillStyle = col;
    for (var i = 0; i < 13; i++) {
      var v = Math.abs(Math.sin(i * 12.9 + seed * 3.7)), a = i / 13 * 6.283 + v * .3, r0 = n * (.018 + .010 * v), r1 = n * (.055 + .065 * v) * (.45 + .55 * k), w = .09 + .10 * v;
      c.beginPath(); c.moveTo(Math.cos(a - w) * r0, Math.sin(a - w) * r0); c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); c.lineTo(Math.cos(a + w) * r0, Math.sin(a + w) * r0); c.fill();
      if (i % 3 === 0) { c.beginPath(); c.arc(Math.cos(a) * (r1 + n * .014), Math.sin(a) * (r1 + n * .014), n * .005, 0, 7); c.fill(); }
    }
    c.restore();
  }
  /** Judesio pėdsakas: tušo ir spalvotų pieštukų potėpis (pedsakai.webp) už kūno. Atsilieka 60 ms, išblunka per 180 ms. u - ms nuo smūgio pradžios, tip - kumščio ar pėdos vieta */
  var TRAIL = { punch: [0, .52, .15, -.62], mawashi: [1, .58, .58, -.08], yoko: [1, .64, .26, -.36], sweep: [1, .68, .15, -.74] };   // eilutė lape, plotis, aukštis, kiek pakelta
  function trail(c, n, name, u, tip, tail) {
    var im = img('pedsakai'), b = TRAIL[name], v = u - 60; if (!im || !b || still || v <= 0 || v > 330) return;
    var g = out3(clamp(v / 110)), al = 1 - clamp((v - 150) / 180), W = im.naturalWidth / 2, H = im.naturalHeight / 3, wd = b[1] * n * (.35 + .65 * g), h = b[2] * n;
    c.save(); c.globalCompositeOperation = 'destination-over'; c.globalAlpha = .92 * al; c.drawImage(im, W * (name === 'yoko' || name === 'sweep' ? 1 : 0), H * b[0], W, H, tip[0] * n - wd, tip[1] * n + b[3] * h, wd, h);
    if (tail) { c.globalAlpha = .55 * al; c.drawImage(im, W, H * 2, W, H, 0, .58 * n, .30 * n * (.5 + .5 * g), .20 * n); }
    c.restore();
  }

  // ---------- Uodega, karčiai, sparnai ir čiuptuvai: lankstūs, atsilieka nuo kūno ir nusiramina kaip spyruoklė ----------
  // x - iki kur nuo kairio krašto lankstoma, ky / kv - aukščiai ir kiek ten juda, a / w - ramus bangavimas (dydis, greitis)
  var SOFT = {
    uodega: { x: .36, ky: [0, .10, .40, .50, .60, .76, .88], kv: [1.6, 2.2, 1.8, .5, 1, 1, 0], a: .015, w: 640, fl: 1 },
    tail: { x: .40, ky: [0, .25, .70, .90], kv: [1, 1, .7, 0], a: .019, w: 500, fl: 1 },
    ears: { x: .52, ky: [0, .45, .58], kv: [1, 1, 0], a: .016, w: 680 },
    wing: { x: .46, ky: [0, .50, .70, .90], kv: [1, 1, .35, 0], a: .050, w: 96 }
  };
  var HTAIL = { icedragon: 1, kitsune: 1, kitsune9: 1, swolf: 1, moonwolf: 1, scat: 1, gdragon: 1, wdragon: 1, weasel: 1, phoenix: 1 }, PSOFT = { dragonling: 'wing', bat: 'wing', owlet: 'wing', phoenix: 'wing', foxcub: 'tail', clouddragon: 'tail', kitten: 'tail', puppy: 'tail', squirrel: 'tail', axolotl: 'tail', tanuki: 'tail', bunny: 'ears', jellyfish: 'arms', octopus: 'arms' };
  var BEND = document.createElement('canvas');
  var wave = function (m, u, t, s, k2) { return s * .12 * Math.pow(u, 1.4) + m.a * (k2 == null ? 1 : k2) * (u * sin(t / m.w - u * 2.6) + (m.fl ? .62 * u * u * sin(t / (m.w * .44) - u * 5.2 + 1.3) + .34 * u * u * u * sin(t / (m.w * .23) - u * 9) : 0)); };   // kiek pakilusi minkšta dalis; u: 0 - prie kūno, 1 - galiukas

  // ---------- Apsisukant uodega seka paskui kūną: šaknis pasuka pirma, galiukas - 230 ms vėliau, tada užsiriečia ir minkštai nurimsta ----------
  // cut - kur kūno piešinyje uodega (langelio px): kol ji sukasi, kūnas piešiamas be jos; line - uodegos vidurio linija nuo šaknies iki galo
  var TAILS = {
    kitsune: { w: .060, col: ['#14121A', '#F4EBDD', '#D8342B', '#B9A7E6'], line: [[215, 384], [180, 387], [145, 393], [110, 398], [78, 395], [55, 376], [50, 350], [62, 328], [85, 314], [112, 309]], cut: {
      kitsune1: [[8, 285], [125, 285], [150, 340], [205, 358], [203, 368], [178, 394], [150, 427], [134, 446], [100, 466], [8, 466]], 'kitsune-r3': [[10, 295], [145, 295], [160, 384], [200, 385], [190, 410], [171, 438], [150, 464], [120, 480], [10, 480]],
      'kitsune-r4': [[25, 332], [128, 332], [143, 352], [146, 374], [190, 376], [203, 396], [198, 410], [186, 438], [158, 482], [130, 502], [25, 502]], 'kitsune-g1': [[40, 285], [156, 285], [156, 335], [163, 345], [163, 395], [175, 404], [190, 406], [186, 425], [176, 452], [150, 472], [40, 472]] } },
    icedragon: { w: .036, col: ['#14121A', '#F1E6D4', '#B9A7E6', '#9CCBEF'], line: [[203, 382], [172, 407], [140, 430], [110, 438], [80, 428], [60, 405], [55, 378], [68, 355], [95, 345], [145, 354]], cut: {
      icedragon1: [[15, 318], [150, 318], [160, 370], [208, 360], [205, 378], [188, 402], [158, 428], [132, 458], [100, 480], [15, 480]], 'icedragon-r3': [[2, 298], [145, 298], [155, 380], [198, 381], [188, 402], [165, 425], [146, 442], [126, 470], [90, 484], [2, 484]],
      'icedragon-r4': [[10, 333], [115, 333], [124, 364], [150, 364], [165, 385], [182, 400], [176, 420], [152, 456], [132, 488], [100, 502], [10, 502]], 'icedragon-g1': [[10, 272], [140, 272], [150, 308], [160, 335], [160, 390], [178, 398], [186, 400], [178, 440], [172, 468], [140, 496], [10, 496]] } }
  }, LAG = 200, TN = 18, BOX = 132;
  var TLINE = { hero: [[.36, .64], [.31, .655], [.26, .665], [.21, .665], [.16, .65], [.12, .62], [.09, .58], [.07, .53]], pet: [[.34, .66], [.29, .655], [.24, .64], [.19, .61], [.15, .57], [.11, .51], [.08, .44], [.06, .37]] };   // kitų uodegos - tik šereliai ir šešėlis
  var route = function (c, p) { c.beginPath(); p.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); c.closePath(); };
  function spine(d) {   // vidurio linija: suapvalinta ir padalyta po lygiai (langelio dalimis)
    if (d.P) return d.P; var p = d.line, i, j, q, L = [0], o = []; for (j = 0; j < 2; j++) { q = [p[0]]; for (i = 0; i < p.length - 1; i++) { var a = p[i], b = p[i + 1]; q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } q.push(p[p.length - 1]); p = q; }
    for (i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    for (i = 0, j = 1; i <= TN; i++) { var s = L[L.length - 1] * i / TN; while (j < L.length - 1 && L[j] < s) j++; q = clamp((s - L[j - 1]) / (L[j] - L[j - 1])); o.push([(p[j - 1][0] + (p[j][0] - p[j - 1][0]) * q) / 600, (p[j - 1][1] + (p[j][1] - p[j - 1][1]) * q) / 600]); }
    return (d.P = o);
  }
  function bare(f, p, d) {   // kūnas be uodegos
    var k = d.cut[f._id + p]; if (!k) return null; var B = f._bare || (f._bare = {}); if (B[p]) return B[p]; var w = f.width / 4, c = canvas(600), x = c.getContext('2d'); x.drawImage(f, ((p - 1) % 4) * w, ((p - 1) >> 2) * w, w, w, 0, 0, 600, 600); x.globalCompositeOperation = 'destination-out'; route(x, k); x.fill(); return (B[p] = c);
  }
  function pieces(f, d) {   // uodega iš pirmos pozos, padalyta į gabaliukus pagal artimiausią vidurio linijos vietą; gaubia vienas kitą, kad lenkiant neliktų tarpų
    if (f._pc) return f._pc; var w = f.width / 4, P = spine(d), x = canvas(600).getContext('2d', { willReadFrequently: true }), W = 232, H = 240, Y0 = 270, g = 4, gw = W / g, gh = H / g, U = new Float32Array(gw * gh), out = [], i, j, k;
    route(x, d.cut[f._id + 1]); x.clip(); x.drawImage(f, 0, 0, w, w, 0, 0, 600, 600); var p = x.getImageData(0, Y0, W, H).data;
    for (j = 0; j < gh; j++) for (i = 0; i < gw; i++) { var X = (i + .5) * g / 600, Y = (Y0 + (j + .5) * g) / 600, best = 9; for (k = 0; k < TN; k++) { var a = P[k], dx = P[k + 1][0] - a[0], dy = P[k + 1][1] - a[1], q = clamp(((X - a[0]) * dx + (Y - a[1]) * dy) / (dx * dx + dy * dy)), l = Math.hypot(X - a[0] - dx * q, Y - a[1] - dy * q); if (l < best) { best = l; U[j * gw + i] = k + q; } } }
    for (k = 0; k < TN; k++) {
      var mx = Math.round((P[k][0] + P[k + 1][0]) * 300), my = Math.round((P[k][1] + P[k + 1][1]) * 300), o = canvas(BOX), y = o.getContext('2d'), I = y.createImageData(BOX, BOX), z = I.data;
      for (j = 0; j < BOX; j++) for (i = 0; i < BOX; i++) { var sx = mx - BOX / 2 + i, sy = my - BOX / 2 + j - Y0; if (sx < 0 || sy < 0 || sx >= W || sy >= H || Math.abs(U[(sy / g | 0) * gw + (sx / g | 0)] - k - .5) > 1.15) continue; var s4 = (sy * W + sx) * 4, t4 = (j * BOX + i) * 4; z[t4] = p[s4]; z[t4 + 1] = p[s4 + 1]; z[t4 + 2] = p[s4 + 2]; z[t4 + 3] = p[s4 + 3]; }
      y.putImageData(I, 0, 0); out.push(o);
    }
    return (f._pc = out);
  }
  /** Įsimena, kur kūnas žiūrėjo (v: 1 - dešinėn, -1 - kairėn); grąžina uodegos judėjimą, kol ji nenurimo. at(ms) - kur kūnas žiūrėjo prieš tiek ms, x - užsirietimas (spyruoklė), k - šerelių ryškumas */
  function follow(cv, v, t) {
    var T = cv._tw, l, dt; if (!T || t - T.t > 400) T = cv._tw = { h: [[t - 1, v]], x: 0, s: 0, t: t, on: -1e9, t0: t, k: 0, at: function (d) { var h = this.h, q = this.t - d, i = h.length - 1, a, b; while (i > 0 && h[i][0] > q) i--; a = h[i]; b = h[i + 1]; return !b || q <= a[0] ? a[1] : a[1] + (b[1] - a[1]) * (q - a[0]) / (b[0] - a[0]); } };
    l = T.h[T.h.length - 1]; dt = Math.max(.001, Math.min(.05, (t - T.t) / 1000)); if (Math.abs(v) < .995) { if (t - T.on > LAG + 700) T.t0 = t; T.on = t; }
    T.s += (-T.x * 105 - T.s * 6.4) * dt + (v - l[1]) * 7.5; T.x = Math.max(-1.1, Math.min(1.1, T.x + T.s * dt)); T.t = t; T.h.push([t, v]); while (T.h.length > 2 && T.h[1][0] < t - 700) T.h.shift();
    T.k = clamp((t - T.t0) / 90) * (1 - clamp((t - T.on - 330) / 330)); return t - T.on < LAG + 700 ? T : (cv._tw = null);
  }
  function curve(P, T, t, s, back, more, piv) {   // linija dabar: užsirietusi, banguojanti ir pasisukusi tiek, kiek kūnas buvo pasisukęs prieš back + 30 + LAG * u ms; more - žingsniai už galo (šereliams)
    var o = [], N = P.length - 1, x = P[0][0], y = P[0][1], dx = 0, dy = 0, i, u, a;
    for (i = 0; i <= N + (more || 0); i++) {
      u = i / N; if (i) { if (i <= N) { dx = P[i][0] - P[i - 1][0]; dy = P[i][1] - P[i - 1][1]; } a = T.x * .80 * Math.pow(Math.min(1.3, u), 1.3) + Math.max(0, i - N) * .12; x += dx * Math.cos(a) - dy * sin(a); y += dx * sin(a) + dy * Math.cos(a); }
      o.push([piv + (x - piv) * T.at(back + 30 + LAG * u), y + wave(SOFT.uodega, clamp(1 - P[Math.min(i, N)][0] / SOFT.uodega.x), t - back, s)]);
    }
    return o;
  }
  function stroke(c, n, o, i0, i1, w, off, col, al) {   // potėpis išilgai linijos: w(u) - pusė pločio, off(u) - kiek į šalį; galas visada smailas
    var L = [], R = [], k, a, b, l, u, q, e, nx, ny; for (k = i0; k <= i1; k++) { a = o[Math.max(0, k - 1)]; b = o[Math.min(o.length - 1, k + 1)]; l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; nx = -(b[1] - a[1]) / l; ny = (b[0] - a[0]) / l; u = (k - i0) / (i1 - i0); q = w(u); e = off ? off(u) : 0; L.push([(o[k][0] + nx * (e + q)) * n, (o[k][1] + ny * (e + q)) * n]); R.push([(o[k][0] + nx * (e - q)) * n, (o[k][1] + ny * (e - q)) * n]); }
    c.globalAlpha = al; c.fillStyle = col; route(c, L.concat(R.reverse())); c.fill();
  }
  var taper = function (u) { return Math.pow(Math.max(0, sin(PI * Math.min(1, .05 + u * .95))), .8); };   // tušo plaukas: smailas pradžioje ir gale
  /** Viskas, kas lieka paskui kūną: pieštuko ir tušo šešėliai, šereliai, uodega (own - kai kūnas dabar nupieštas be jos), karčių ir plaukų galiukai */
  function trailing(c, cv, f, n, t, T, own, pet) {
    var d = !pet && TAILS[id(cv)], has = pet || HTAIL[id(cv)], P = d ? spine(d) : TLINE[pet ? 'pet' : 'hero'], N = P.length - 1, s = cv._sp ? cv._sp.x : 0, piv = pet ? .5 : HIP, col = d ? d.col : ['#14121A', '#F4EBDD', '#B9A7E6', '#9CCBEF'], wd = d ? d.w : .020, i; c.save();
    if (has && T.k > .01) {
      [[175, col[3], .20], [110, col[2], .22], [55, '#14121A', .20]].forEach(function (g) { stroke(c, n, curve(P, T, t, s, g[0], 0, piv), 0, N, function (u) { return wd * Math.min(1, u * 4) * Math.pow(1 - u, .6) * (.8 + .5 * u); }, null, g[1], g[2] * T.k); });
      for (i = 0; i < 7; i++) { var a = Math.round(N * (.34 + .09 * i)), M = Math.round(N * .38), sd = i % 2 ? 1 : -1, o = curve(P, T, t, s, 12 * i, M, piv); stroke(c, n, o, Math.min(a, N), Math.min(N + M, a + M), function (u) { return .0046 * taper(u); }, function (u) { return sd * wd * (.50 + .09 * i) * (1 - .5 * u); }, col[i % col.length], .75 * T.k); }
    }
    if (own && d) {
      var pc = pieces(f, d), q = curve(P, T, t, s, 0, 0, piv), K = n / 600; c.globalAlpha = 1;
      for (i = 0; i < TN; i++) {   // kiekvienas gabaliukas pasisuka pagal savo linijos atkarpą; kitoje kūno pusėje - veidrodinis
        var A = Math.atan2(P[i + 1][1] - P[i][1], P[i + 1][0] - P[i][0]), B = Math.atan2(q[i + 1][1] - q[i][1], q[i + 1][0] - q[i][0]), l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]), z0 = Math.hypot(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]) / l, z = Math.max(.55, Math.min(2.2, z0)), g = T.at(30 + LAG * (i + .5) / TN) < 0 ? -1 : 1, ca = Math.cos(A), sa = sin(A), cb = Math.cos(B), sb = sin(B);
        if (z0 < .10) continue; c.globalAlpha = Math.min(1, (z0 - .10) / .22);   // už kūno pasislėpusi atkarpa nepalieka trupinių
        c.save(); c.transform((z * cb * ca + g * sb * sa) * K, (z * sb * ca - g * cb * sa) * K, (z * cb * sa - g * sb * ca) * K, (z * sb * sa + g * cb * ca) * K, (q[i][0] + q[i + 1][0]) / 2 * n, (q[i][1] + q[i + 1][1]) / 2 * n); c.drawImage(pc[i], -BOX / 2, -BOX / 2); c.restore();
      }
    }
    if (!pet && T.k > .01) for (i = 0; i < 4; i++) {   // plaukai sprando link: trumpi, nusvirę, skirtingo ilgio, abu galai smailūs
      var y = .235 + .036 * i, r = .9 - .14 * (i * 3 % 4), h = curve([[.350, y], [.350 - .030 * r, y + .004], [.350 - .058 * r, y + .013], [.350 - .082 * r, y + .027], [.350 - .101 * r, y + .046], [.350 - .113 * r, y + .068], [.350 - .118 * r, y + .090]], T, t, s * .5, 14 * i, 0, piv); stroke(c, n, h, 0, 6, function (u) { return .0056 * taper(u); }, null, col[i % col.length], .62 * T.k);
    }
    c.restore(); c.globalAlpha = 1;
  }
  function bend(src, X, Y, w, n, m, t, s, k2) {   // langelis su palenkta minkšta dalimi; s - spyruoklė, k2 - kiek stipriau banguoja
    if (BEND.width !== n) BEND.width = BEND.height = n; var c = BEND.getContext('2d'), k = w / n, px = Math.round(m.x * n), N = Math.max(8, Math.round(px / 6)), i, j, a0, a1, u, d, y0, y1, q0, q1, L = m.ky.length;
    c.clearRect(0, 0, n, n); c.imageSmoothingQuality = 'high'; c.drawImage(src, X + px * k, Y, w - px * k, w, px, 0, n - px, n);
    // Kaip žvakės liepsna: prie kūno ramu, galiukas virpa smulkiau ir dažniau
    var D = function (x) { return wave(m, 1 - x / px, t, s, k2) * n; }, e, w0, w1;
    if (m.fl) {   // šešėlinė uodega: tas pats judesys 170 ms vėliau, be svorio, vos matoma
      var t1 = t, s1 = s, M = Math.max(5, Math.round(N / 2)); t = t1 - 170; s = s1 * 1.7; c.globalAlpha = .20;
      for (i = 0; i < M; i++) { a0 = Math.round(px * i / M); a1 = Math.round(px * (i + 1) / M); d = D(a0) * 1.5; e = D(a1) * 1.5 - d; for (j = 0; j < L; j++) { w0 = m.kv[j]; if (w0 < .8) continue; y0 = m.ky[j] * n; y1 = (j + 1 < L ? m.ky[j + 1] : 1) * n; c.setTransform(1, e * w0 / (a1 - a0), 0, 1, a0, y0 + d * w0 - .006 * n); c.drawImage(src, X + a0 * k, Y + y0 * k, (a1 - a0 + .6) * k, (y1 - y0) * k, 0, 0, a1 - a0 + .6, y1 - y0); } }
      t = t1; s = s1; c.globalAlpha = 1; c.setTransform(1, 0, 0, 1, 0, 0);
    }
    for (i = 0; i < N; i++) {   // kiekvienas stulpelis dar ir palenkiamas, todėl kraštas lieka lygus, be laiptelių
      a0 = Math.round(px * i / N); a1 = Math.round(px * (i + 1) / N); d = D(a0); e = D(a1) - d;
      for (j = 0; j < L; j++) {
        y0 = m.ky[j] * n; y1 = (j + 1 < L ? m.ky[j + 1] : 1) * n; w0 = m.kv[j]; w1 = j + 1 < L ? m.kv[j + 1] : 0; q0 = y0 + d * w0; q1 = y1 + d * w1; if (q1 - q0 < .5) continue;
        c.setTransform(1, e * (w0 + w1) / 2 / (a1 - a0), 0, (q1 - q0) / (y1 - y0), a0, q0); c.drawImage(src, X + a0 * k, Y + y0 * k, (a1 - a0 + .6) * k, (y1 - y0 + .6) * k, 0, 0, a1 - a0 + .6, y1 - y0 + .6);
      }
    }
    c.setTransform(1, 0, 0, 1, 0, 0); return BEND;
  }
  function sway(src, X, Y, w, n, t, s, k2) {   // čiuptuvai: eilutės žemiau kepurės siūbuoja į šonus, galai - labiausiai
    if (BEND.width !== n) BEND.width = BEND.height = n; var c = BEND.getContext('2d'), k = w / n, y0 = Math.round(.42 * n), y, v, h = 5; c.clearRect(0, 0, n, n); c.imageSmoothingQuality = 'high'; c.drawImage(src, X, Y, w, y0 * k, 0, 0, n, y0);
    var D = function (y) { v = (y - y0) / (.55 * n); return (.020 * k2 * Math.pow(v, 1.2) * sin(t / 430 - v * 3.4) - s * .10 * v) * n; }, d;
    for (y = y0; y < n; y += h) { d = D(y); c.setTransform(1, 0, (D(y + h) - d) / h, 1, d, y); c.drawImage(src, X, Y + y * k, w, Math.min(h + .6, n - y) * k, 0, 0, n, Math.min(h + .6, n - y)); }
    c.setTransform(1, 0, 0, 1, 0, 0); return BEND;
  }
  function spring(cv, pos, t) {   // pos - kūno vieta (dydžio dalimis); grąžina, kiek minkšta dalis atsilikusi (-1..1)
    var s = cv._sp || (cv._sp = { x: 0, v: 0, p: pos, t: t }), dt = Math.max(.001, Math.min(.05, (t - s.t) / 1000)), go = Math.max(-6, Math.min(6, (pos - s.p) / dt)); s.p = pos; s.t = t;
    s.v += (-s.x * 150 - s.v * 10 + go * 5) * dt; s.x = Math.max(-1, Math.min(1, s.x + s.v * dt)); return s.x;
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
    if (k <= 0) return;
    c.save(); c.translate(x * n, (FOOT + .004) * n); c.scale(1, .13); var g = c.createRadialGradient(0, 0, 0, 0, 0, w * n); g.addColorStop(0, 'rgba(18,16,28,' + .46 * k + ')'); g.addColorStop(.55, 'rgba(18,16,28,' + .26 * k + ')'); g.addColorStop(1, 'rgba(18,16,28,0)');
    c.fillStyle = g; c.fillRect(-n, -n * 4, n * 2, n * 8); c.restore();
  }

  // ---------- Smulkmenos: temos spalvos, širdelės, garas, „z“ ----------
  var PAL = { key: null };
  function pal() {   // antklodė ir pagalvė - temos spalvos; naršyklės klausiame tik pasikeitus temai
    var b = document.body, key = (b.dataset.theme || '') + b.className; if (PAL.key === key) return PAL;
    var s = getComputedStyle(b), v = function (k, d) { return (s.getPropertyValue(k) || '').trim() || d; };
    PAL = { key: key, accent: v('--p-accent', '#B23A48'), card: v('--p-card', '#FFF8EE'), ink: night() ? '#F3ECDD' : '#1B1722' }; return PAL;
  }
  function heart(c, x, y, s, rot) { c.save(); c.translate(x, y); c.rotate(rot); c.beginPath(); c.moveTo(0, s * .9); c.bezierCurveTo(-s * 1.5, -s * .15, -s * .85, -s * 1.15, 0, -s * .38); c.bezierCurveTo(s * .85, -s * 1.15, s * 1.5, -s * .15, 0, s * .9); c.fill(); c.restore(); }
  function hearts(c, n, cv, t) {
    var h = cv._hearts; if (!h) return; var u = (t - h.t0) / 1500; if (u >= 1) { cv._hearts = null; return; } if (u < 0) u = 0;
    for (var i = 0; i < 3; i++) { var v = clamp((u - i * .13) / .72); if (v <= 0 || v >= 1) continue; c.globalAlpha = Math.min(1, v * 6) * (1 - Math.pow(v, 3)); var x = (h.x + [0, .055, -.045][i] + .018 * sin(v * 7 + i)) * n, y = ((h.y || .50) - .34 * out3(v)) * n, s = n * [.034, .025, .020][i] * (.6 + .4 * Math.min(1, v * 5)); c.fillStyle = '#1B1722'; heart(c, x, y, s * 1.28, sin(v * 5 + i) * .16); c.fillStyle = COL.hit; heart(c, x, y - s * .02, s, sin(v * 5 + i) * .16); }
    c.globalAlpha = 1;
  }
  function puff(c, n, x, y, u, dir) {   // iškvėpimas: trys debesėliai į priekį
    if (u <= 0 || u >= 1) return; c.save(); c.fillStyle = '#FFFFFF'; for (var i = 0; i < 3; i++) { c.globalAlpha = .75 * (1 - u) * (1 - i * .22); c.beginPath(); c.arc((x + dir * (.02 + (.05 + i * .035) * out3(u))) * n, (y + .008 * (i % 2 ? 1 : -1) - .02 * u) * n, n * (.010 + .012 * u) * (1 - i * .18), 0, 7); c.fill(); } c.restore();
  }
  function zed(c, x, y, s, col) { c.save(); c.translate(x, y); c.rotate(-.12); c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.lineWidth = s * .22; c.beginPath(); c.moveTo(-s * .5, -s * .5); c.lineTo(s * .5, -s * .5); c.stroke(); c.lineWidth = s * .15; c.beginPath(); c.moveTo(s * .5, -s * .5); c.lineTo(-s * .5, s * .5); c.stroke(); c.lineWidth = s * .24; c.beginPath(); c.moveTo(-s * .5, s * .5); c.lineTo(s * .55, s * .46); c.stroke(); c.restore(); }
  function zzz(c, n, x, y, t, k) {
    for (var i = 0; i < 3; i++) { var u = still ? .25 + i * .25 : (t / 4200 + i / 3) % 1, s = n * k * (.030 + .034 * u); c.globalAlpha = still ? .8 : Math.min(1, u * 5) * (1 - Math.pow(u, 4)); zed(c, x * n + n * k * (.05 + .16 * u + .012 * sin(u * 9)), y * n - n * k * .34 * u, s * 1.25, night() ? '#15121C' : '#FFFFFF'); zed(c, x * n + n * k * (.05 + .16 * u + .012 * sin(u * 9)), y * n - n * k * .34 * u, s, pal().ink); } c.globalAlpha = 1;
  }

  // ---------- Kūnas dviem dalimis ties diržu: kojos stovi, viršus kvėpuoja, linksta, klubai perkelia svorį ----------
  // o: hx, hy - klubų poslinkis, ln - viršaus pasvirimas į priekį, br - krūtinės aukštis, lg - kiek suglausti kojas (žingsnis)
  function figure(c, f, p, n, al, o, cv, t) {   // cv, t - jei duoti, uodega ir karčiai lankstosi
    if (al <= 0) return; var w = f.width / 4, X = ((p - 1) % 4) * w, Y = ((p - 1) >> 2) * w, b = waist(f, p), nude = cv && cv._bt && bare(f, p, TAILS[id(cv)]); c.globalAlpha = al; c.save(); c.translate(off(f, p) * n, 0); if (nude) { f = nude; X = Y = 0; w = 600; }
    if (cv && !still && !nude && HTAIL[cv.dataset.ink]) { f = bend(f, X, Y, w, n, SOFT.uodega, t, cv._sp ? cv._sp.x : 0); X = Y = 0; w = n; }
    if (!b) { c.transform(1, 0, -o.ln * .6, 1 - o.hy * .6, (HIP + o.hx) * n, FOOT * n); c.drawImage(f, X, Y, w, w, -HIP * n, -FOOT * n, n, n); c.restore(); c.globalAlpha = 1; return; }
    var L = FOOT - b, k = (L - o.hy) / L, e = .006, i, N = Math.max(18, Math.round(n / 5));   // plonos juostelės - einančio pėdos kraštas lygus, be laiptelių
    if (o.lg > .01) for (i = 0; i < N; i++) {   // žingsnis: kojos trumpam suglaudžiamos
      var y0 = b - e + (1 - b + e) * i / N, h = (1 - b + e) / N, v = clamp((y0 - b) / L), s = 1 - o.lg * Math.pow(v, 1.15); c.drawImage(f, X, Y + y0 * w, w, h * w + 1, (HIP + o.hx * (1 - v) - HIP * s) * n, (FOOT + (y0 - FOOT) * k) * n, n * s, h * k * n + 1);
    } else { c.save(); c.transform(1, 0, -o.hx / L, k, o.hx * FOOT / L * n, FOOT * (1 - k) * n); c.drawImage(f, X, Y + (b - e) * w, w, (1 - b + e) * w, 0, (b - e) * n, n, (1 - b + e) * n); c.restore(); }
    c.transform(1, 0, -o.ln, o.br, (o.hx + o.ln * b) * n, (b + o.hy - b * o.br) * n); c.drawImage(f, X, Y, w, (b + e) * w, 0, 0, n, (b + e) * n); c.restore(); c.globalAlpha = 1;
  }
  var dirOf = function (cv) { return +(cv._dir || (cv._dir = getComputedStyle(cv).transform.indexOf('matrix(-1') === 0 ? -1 : 1)); };
  function shift(cv, x, z, y) { x = Math.round(x * 4) / 4; y = Math.round((y || 0) * 4) / 4; if (cv._tx !== x || (cv._ty || 0) !== y) { cv._tx = x; cv._ty = y; cv.style.translate = x || y ? x + 'px ' + y + 'px' : ''; } z = z || ''; if (cv._z !== z) { cv._z = z; cv.style.zIndex = z; } }

  // Pasivaikščiojimas: keli minkšti žingsniai į šoną, pauzė, apsisukimas ir atgal lygiai į tą pačią vietą
  var STEP = 400, TURN = 240;
  function walk(cv, t) {   // → {x: dalis dydžio, face, s: žingsnio eiga, turn}
    var w = cv._walk, T = w.n * STEP, d = w.d < 0 ? -1 : 1, U = full(cv) ? 340 : TURN, t0 = d < 0 ? U : 0, u = t - w.t0, x = 0, f = 1, s = 0, m = -1, k;
    if (u < 0) u = 0;
    if (u < t0) f = Math.cos(u / U * PI);
    else if ((u -= t0) < T) { k = u / STEP; m = Math.floor(k); s = k - m; x = w.d * (m + io(s)) / w.n; f = d; }
    else if ((u -= T) < w.rest) { x = w.d; f = d; }
    else if ((u -= w.rest) < U) { x = w.d; f = d * Math.cos(u / U * PI); }
    else if ((u -= U) < T) { k = u / STEP; m = Math.floor(k); s = k - m; x = w.d * (1 - (m + io(s)) / w.n); f = -d; }
    else if (d > 0 && (u -= T) < U) f = -Math.cos(u / U * PI);
    else { cv._walk = null; return { x: 0, f: 1, s: 0, m: -1, n: 1 }; }
    return { x: x, f: f, s: s, m: m, n: w.n };
  }
  var mirror = function (c, n, k) { c.translate(HIP * n * (1 - k), 0); c.scale(k, 1); }, FLAT = { hx: 0, hy: 0, ln: 0, br: 1, lg: 0 };
  /** Apsisukimas be savo piešinių: figūra susiaurėja tik iki pusės, o viena pusė persilieja į kitą - niekada netampa plonu lapeliu. draw(plotis su ženklu, ryškumas) */
  function flip(v, draw) { var q = Math.abs(v), w = .46 + .54 * q * q * (3 - 2 * q), m = clamp(.5 + v * 5); if (m < 1) draw(-w, Math.min(1, 2 * (1 - m))); if (m > 0) draw(w, Math.min(1, 2 * m)); }
  /** Apsisukimas per priekį: šonas susiaurėja, trumpam matosi veidas, tada kitas šonas. v - nuo 1 (dešinėn) iki -1 (kairėn) */
  function around(c, cv, f, G, n, t, v) {
    var q = Math.abs(v), kf = clamp((.64 - q) / .14);
    if (kf < 1) { c.save(); mirror(c, n, (v < 0 ? -1 : 1) * (.64 + .36 * clamp((q - .5) / .5))); figure(c, f, 1, n, 1 - kf * kf, FLAT, cv, t); c.restore(); }
    if (kf > 0) { c.save(); mirror(c, n, .82 + .18 * (1 - q / .64)); figure(c, G, 1, n, Math.min(1, kf * 1.7), FLAT, cv, t); c.restore(); }
  }
  /** Žingsnis: du žingsnio piešiniai pasikeičia, kai kojos arčiausiai viena kitos - todėl nečiuožia */
  function stride(c, cv, f, R, n, t, k, al) {
    var sn = sin(k.s * PI), p = (k.m + (k.s > .5 ? 1 : 0)) % 2 ? 4 : 3, edge = k.m === 0 ? clamp(k.s / .22) : k.m === k.n - 1 ? clamp((1 - k.s) / .22) : 1, o = { hx: 0, hy: 0, ln: .02, br: 1, lg: .50 * sn };
    if (edge < 1) figure(c, f, 1, n, (1 - edge * edge) * al, { hx: 0, hy: 0, ln: 0, br: 1, lg: .3 * edge }, cv, t); figure(c, R, p, n, Math.min(1, edge * 1.6) * al, o, cv, t);
  }

  // Treniruotės ritmas: tas pats laikrodis kovotojui ir gyvūnėliui
  var BEAT = 1180, DRILL = ['punch', 'punch', 'block', 'mawashi', '', ''];
  function beat(cv, t) { var k = Math.floor(t / BEAT); if (cv._beat === k) return null; var first = cv._beat == null; cv._beat = k; return first ? null : DRILL[k % DRILL.length]; }

  // ---------- Stovi, vaikšto, kovoja ----------
  function stance(c, cv, f, n, size, t, st) {
    var a = cv._act, from = 1, to = 1, mix = 0, go = 0, dx = 0, dy = 0, sw = 0, sx = 1, ghost = 0, air = 0, turn = 1, ph = cv._ph || (cv._ph = Math.random() * 6), o = { hx: 0, hy: 0, ln: 0, br: 1, lg: 0 };
    if (a && (a.sit && a.n !== 'win')) a = null;
    if (a) {
      var u = t - a.t0, e1 = a.up, e2 = e1 + a.go, e3 = e2 + a.hold, e4 = e3 + a.back, p = POSE[a.n] || 1, kick = p === 4 || p === 5, h = u - e2, r = clamp((u - e3) / a.back), w, v, q; if (u < 0) u = 0;
      if (u >= e4) { cv._act = a = null; }
      else if (a.strike) {
        if (u < e1) { w = sin(clamp(u / Math.max(1, e1)) * PI / 2); go = -.10 * w; to = kick ? 3 : 1; mix = kick ? clamp((u / e1 - .42) / .16) : 0; o.ln = -.09 * w; o.hy = .030 * w; o.hx = -.018 * w; }   // atsitraukia ir pritupia
        else if (u < e2) { v = clamp((u - e1) / a.go); from = kick ? 3 : 1; to = p; mix = clamp(v / .3); go = -.10 + 1.10 * out3(v); o.ln = -.09 + .15 * out3(v); o.hy = .030 * (1 - v); o.hx = .02 * v; sw = v; }
        else if (u < e3) { h = Math.max(0, h - STOP); from = to = p; go = 1; sw = clamp(1 - h / 420); o.ln = .06 * Math.exp(-h / 170); o.hx = .02 * Math.exp(-h / 240); sx = 1 + .045 * clamp(1 - h / 130); o.hy = .006 * sin(h / 300); }   // akimirka sustingsta, tada atsileidžia
        else { from = p; to = kick && r < .5 ? 3 : 1; if (kick && r >= .5) { from = 3; mix = clamp((r - .5) / .13); } else mix = clamp(r / .13); go = 1 - io(r); o.hy = .018 * sin(r * PI); }
      } else if (a.n === 'hit') {
        from = to = 8; if (u < e2) { dx = -.014 + .007 * sin(u / 6); sx = .97; o.hy = .012; }   // smūgio akimirka
        else if (u < e3) { dx = -.014 - .075 * out3(clamp(h / 190)) + .022 * io(clamp((h - 210) / 420)); o.ln = -.10 * sin(clamp(h / 420) * PI) * (1 - .4 * clamp(h / 420)); o.hy = .020 * sin(clamp(h / 300) * PI); o.hx = -.012 * sin(clamp(h / 360) * PI); }
        else { from = 8; to = 1; mix = clamp(r / .22); dx = -.067 * (1 - io(r)); o.hy = .020 * sin(r * PI); }
      } else if (a.n === 'block') {
        if (u < e2) { v = clamp(u / Math.max(1, a.go)); to = 7; mix = clamp(v / .5); o.hy = .020 * v; o.ln = .03 * v; }
        else if (u < e3) { from = to = 7; h = Math.max(0, h - STOP * .6); dx = -.040 * out3(clamp(h / 130)) + .022 * io(clamp((h - 160) / 360)); o.ln = .03 - .07 * sin(clamp(h / 260) * PI); o.hy = .020 + .014 * sin(clamp(h / 260) * PI) - .016 * io(clamp((h - 200) / 300)); }   // atlaiko ir truputį atstumiamas
        else { from = 7; to = 1; mix = clamp(r / .25); dx = -.018 * (1 - io(r)); }
      } else if (a.n === 'dodge') {
        q = u < e2 ? out3(u / e2) : u < e3 ? 1 : 1 - io(r); dx = -.17 * q; o.ln = -.15 * q + (u >= e2 && u < e3 ? .035 * sin(clamp(h / 420) * PI) : 0); o.hy = .055 * q; o.hx = -.03 * q; ghost = clamp(1 - u / 420) * clamp(u / 40); if (u >= e3) dy = -.02 * sin(r * PI);
      } else if (a.n === 'lose') {   // pralaimėjęs pagarbiai nusilenkia
        q = u < e2 ? io(clamp(u / e2)) : u < e3 ? 1 : 1 - io(r); o.ln = .30 * q; o.hy = .035 * q; o.hx = -.030 * q; o.br = 1 - .07 * q;
      } else {   // win: pritupia ir šokinėja iškėlęs kumštį
        if (u < e1) { w = clamp(u / Math.max(1, e1)); o.hy = .045 * sin(w * PI / 2); o.ln = .03 * w; }
        else if (u < e2) { v = clamp((u - e1) / a.go); to = 7; mix = clamp(v / .4); o.hy = .045 * (1 - v); }
        else if (u < e3) { from = to = 7; q = Math.abs(sin(h / 190)); air = .10 * q * clamp(1.15 - h / Math.max(300, a.hold)); dy = -air; o.hy = .030 * Math.pow(1 - q, 4); o.br = 1 + .02 * q; }
        else { from = 7; to = 1; mix = clamp(r / .3); o.hy = .012 * sin(r * PI); }
      }
    }
    var live = !a && !still, K2 = null; cv._ln = o.ln + o.hx - dy * .5;
    if (live) {   // ramybėje kvėpuoja ir perkelia svorį
      var br = sin(t / 560 + ph), wt = sin(t / 1270 + ph); o.br = 1 + br * .010; o.hx = wt * .010; o.hy = .004 + .003 * br; o.ln = -wt * .012 + br * .003;
      if (cv._walk) { var k = walk(cv, t), sn = sin(k.s * PI); turn = k.f; dx = k.x; dy = -.013 * sn; o.lg = .46 * sn; o.ln += k.s ? .035 : 0; o.hx = 0; if (cv._walk && full(cv) && sheet(cv, '-r') && sheet(cv, '-g')) K2 = k; }
    }
    shift(cv, a ? (a.step ? a.step * clamp(go) - Math.sign(a.step) * (go < 0 ? -go : 0) * size * .25 : 0) + dx * size * dirOf(cv) : live && dx ? dx * size * dirOf(cv) : cv._tx && Math.abs(cv._tx) > 1 && !a && !still ? cv._tx * .8 : 0, a && a.strike ? 2 : '');
    shade(c, n, HIP + .02, .34 - (from === 4 || from === 5 || from === 3 ? .08 : 0) - .10 * o.lg - air * .9, 1 - air * 4);
    if (ghost > 0) for (var g = 2; g > 0; g--) { c.save(); c.translate(-dx * n * g * .5, 0); figure(c, f, 1, n, ghost * (.34 - g * .10), o); c.restore(); }   // išsisukus lieka tušo atspindys
    var fv = K2 ? K2.f : turn, T = live && st !== 'miegas' && (Math.abs(fv) < .995 || cv._tw) ? follow(cv, fv, t) : cv._tw = null; cv._bt = !!(T && TAILS[id(cv)] && from === 1 && to === 1);
    if (T) { ['hx', 'hy', 'ln'].forEach(function (q) { o[q] *= 1 - T.k; }); c.save(); c.translate(0, dy * n); trailing(c, cv, f, n, t, T, cv._bt); c.restore(); }   // uodega, šereliai ir šešėliai seka paskui pasisukusį kūną
    if (K2 && (K2.s > 0 || Math.abs(K2.f) < .995)) {   // eina ir apsisuka savais piešiniais
      c.save(); c.translate(0, dy * n); if (K2.s > 0) { mirror(c, n, K2.f < 0 ? -1 : 1); stride(c, cv, f, sheet(cv, '-r'), n, t, K2, 1); } else around(c, cv, f, sheet(cv, '-g'), n, t, K2.f); c.restore(); return;
    }
    var K = big(f); if (Math.abs(turn) < .995) { flip(turn, function (v, al) { c.save(); c.transform(v * K, 0, 0, K, HIP * n * (1 - v * K), (dy + FOOT * (1 - K)) * n); figure(c, f, 1, n, al, o, cv, t); c.restore(); }); return; }
    c.save(); c.transform(sx * turn * K, 0, 0, K, HIP * n * (1 - sx * turn * K), (dy + FOOT * (1 - K)) * n);
    if (from === to || mix <= 0) figure(c, f, from, n, 1, o, cv, t); else if (mix >= 1) figure(c, f, to, n, 1, o, cv, t); else { figure(c, f, from, n, 1 - mix * mix, o, cv, t); figure(c, f, to, n, Math.min(1, mix * 1.6), o, cv, t); }
    var mk = cv._mark, pose = mix > .5 ? to : from;
    if (mk) { var mu = (t - mk.t0) / mk.ms; if (mu >= 1) cv._mark = null; else if (mu >= 0) { var mp = mu < .08 ? mu / .08 : mu > .8 ? (1 - mu) / .2 : 1; tint(c, f, pose, n, mk, mp); if ((mk.k === 'hit' || mk.k === 'crit') && mu < .55) { var zz = (ZONE[pose] || ZONE[1])[mk.z]; if (zz) burst(c, n * (mk.k === 'crit' ? 1.5 : 1.1), (zz[0] + zz[2] * .8) * n, zz[1] * n, clamp(mu / .05) * (1 - mu / .55), COL.hit, id(cv).length); } } }
    c.restore();
    if (a && a.strike && sw > 0) trail(c, n, a.n, t - a.t0 - a.up, [reach(cv, POSE[a.n]), (HITS[id(cv)] || HITY)[a.n]], HTAIL[id(cv)]);
    if (st === 'treniruote' && a && a.strike) puff(c, n, .56, a.n === 'mawashi' ? .30 : .33, (t - a.t0 - a.up - 40) / 620, 1);
  }
  var id = function (cv) { return cv.dataset.ink; };

  // ---------- Sėdi: galva, liemuo ir uodega - iš piešinio, sukryžiuotos kojos - tušu to paties kimono spalvomis ----------
  var INK = '#14121A', DOWN = .165, TIE = .55;   // DOWN - kiek nuleistas liemuo, TIE - kiek sutrumpėja ant kelių gulintys diržo galai
  var PART = {}, PN = 0;
  function part(cv, f, key, make) { var k = id(cv) + cv.dataset.belt + key; if (PART[k]) return PART[k]; if (++PN > 20) { PART = {}; PN = 1; } var p = canvas(600); make(p.getContext('2d'), f.width / 4); return (PART[k] = p); }
  function poly(c, p) { c.beginPath(); p.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0] * 600, q[1] * 600); }); c.closePath(); c.clip(); }
  function tones(f) {   // kelnių ir jų krašto spalvos - iš paties piešinio
    if (f._t) return f._t; var x = canvas(100).getContext('2d', { willReadFrequently: true }), w = f.width / 4; x.drawImage(f, 0, 0, w, w, 0, 0, 100, 100);
    var avg = function (x0, y0, x1, y1, ok, d) { var p = x.getImageData(x0, y0, x1 - x0, y1 - y0).data, r = 0, g = 0, b = 0, n = 0; for (var i = 0; i < p.length; i += 4) if (p[i + 3] > 200 && ok(Math.max(p[i], p[i + 1], p[i + 2]), Math.min(p[i], p[i + 1], p[i + 2]))) { r += p[i]; g += p[i + 1]; b += p[i + 2]; n++; } return n > 3 ? 'rgb(' + Math.round(r / n) + ',' + Math.round(g / n) + ',' + Math.round(b / n) + ')' : d; };
    return (f._t = { cloth: avg(48, 62, 68, 80, function (hi) { return hi > 205; }, '#FBFAF7'), hem: avg(55, 80, 70, 86, function (hi, lo) { return hi > 80 && hi - lo > 50; }, '') });
  }
  function slash(c, x1, y1, x2, y2, w, k) {   // tušo klostė: stora pradžia, smailas galas
    var dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, mx = (x1 + x2) / 2 + nx * (k || 0), my = (y1 + y2) / 2 + ny * (k || 0);
    c.beginPath(); c.moveTo(x1 + nx * w / 2, y1 + ny * w / 2); c.quadraticCurveTo(mx + nx * w * .34, my + ny * w * .34, x2, y2); c.quadraticCurveTo(mx - nx * w * .34, my - ny * w * .34, x1 - nx * w / 2, y1 - ny * w / 2); c.closePath(); c.fill();
  }
  function lap(c, f, w) {   // sukryžiuotos kojos plačiomis kelnėmis; priekyje matosi viena pėda
    var q = tones(f), leg = function () { c.beginPath(); c.moveTo(.53, .765); c.bezierCurveTo(.605, .775, .69, .800, .750, .842); c.bezierCurveTo(.805, .880, .800, .936, .735, .944); c.bezierCurveTo(.62, .955, .47, .946, .335, .936); c.quadraticCurveTo(.305, .905, .318, .862); c.bezierCurveTo(.40, .868, .50, .862, .585, .836); };
    c.scale(600, 600); c.translate(.44, -.022); c.scale(.90, 1); c.translate(-.44, 0); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = .0125;
    c.fillStyle = q.cloth; c.beginPath(); c.moveTo(.385, .765); c.bezierCurveTo(.30, .775, .21, .800, .150, .842); c.bezierCurveTo(.095, .880, .100, .936, .165, .944); c.bezierCurveTo(.25, .950, .36, .925, .52, .905); c.lineTo(.54, .775); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = INK; slash(c, .122, .888, .215, .850, .028, .008); slash(c, .136, .918, .245, .893, .018, -.006); slash(c, .30, .786, .235, .836, .020, .006); slash(c, .39, .80, .31, .850, .024, .006);
    c.save(); c.translate(.325, .862); c.scale(-1.08, 1); c.translate(-.615, -.862); c.beginPath(); c.moveTo(.555, .864); c.lineTo(.70, .864); c.lineTo(.78, .90); c.lineTo(.78, .958); c.lineTo(.555, .958); c.closePath(); c.clip(); c.drawImage(f, 0, 0, w, w, 0, 0, 1, 1); c.restore();
    c.fillStyle = q.cloth; leg(); c.lineTo(.53, .765); c.closePath(); c.fill();
    c.save(); c.clip(); if (q.hem) { c.fillStyle = q.hem; c.beginPath(); c.moveTo(.29, .84); c.lineTo(.372, .84); [.868, .886, .904, .922, .95].forEach(function (y, i) { c.lineTo(i % 2 ? .362 : .392, y - .010); c.lineTo(i % 2 ? .384 : .366, y); }); c.lineTo(.29, .96); c.closePath(); c.fill(); }
    c.fillStyle = INK; slash(c, .785, .888, .680, .850, .030, -.008); slash(c, .772, .922, .645, .896, .022, .008); slash(c, .60, .784, .665, .832, .020, -.006); slash(c, .66, .950, .55, .922, .018, .004); slash(c, .505, .80, .60, .822, .020, .004); slash(c, .60, .834, .515, .878, .016, -.008); c.restore();
    c.lineWidth = .0135; leg(); c.stroke(); c.fillStyle = INK; slash(c, .575, .840, .665, .862, .013, .004);
  }
  // Kur pirmos pozos akis (lapo px): medituojant ir miegant ji užmerkiama. Nakties drakono akis ir taip - siauras plyšys
  var EYE = { kitsune: [285, 181], swolf: [283, 184], scat: [278, 150], ghost: [274, 157], tree: [281, 182], shark: [274, 188], lava: [284, 183], stone: [296, 150], turtle: [290, 130], frog: [274, 156], deer: [280, 187], wdragon: [304, 181], ram: [298, 179], weasel: [291, 211], crane: [265, 132], oni: [275, 170], phoenix: [288, 181], moth: [287, 190, 21], kitsune9: [283, 174], gdragon: [272, 178] };
  /** Užmerkia akį: voko spalva - iš vietos po akimi, ant jos - tušo lankelis. e: x, y, pusplotis (piešinio px) */
  function shut(c, f, e, u) {
    var x = canvas(9).getContext('2d', { willReadFrequently: true }), r = 0, g = 0, b = 0, n = 0, i, W = (e[2] || 16) * u, H = (e[3] || 10) * u; x.drawImage(f, e[0] - 7 * u, e[1] + H + 1, 10 * u, 5 * u, 0, 0, 9, 9);
    var d = x.getImageData(0, 0, 9, 9).data; for (i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i] + d[i + 1] + d[i + 2] > 170) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
    c.save(); c.translate(e[0], e[1]); c.rotate(.18); c.fillStyle = n ? 'rgb(' + Math.round(r / n) + ',' + Math.round(g / n) + ',' + Math.round(b / n) + ')' : '#FFFFFF'; c.beginPath(); c.ellipse(0, u, W, H, 0, 0, 7); if (e[4]) c.fillStyle = e[4]; c.fill();
    c.strokeStyle = e[5] || INK; c.lineWidth = 4.6 * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(-W * .86, -H * .15); c.quadraticCurveTo(0, H * 1.15, W * .86, 0); c.stroke(); c.restore();
  }
  function sitParts(cv, f, pose, calm) {
    return {
      back: part(cv, f, 'back', function (c, w) { poly(c, [[0, .40], [.34, .40], [.34, .62], [.30, .655], [.23, .735], [.12, .775], [0, .775]]); c.drawImage(f, 0, 0, w, w, 0, 0, 600, 600); }),   // uodega - už kojų
      up: part(cv, f, 'up' + pose + (calm ? 'z' : ''), function (c, w) {
        var hem = function () { c.moveTo(.588 * 600, .632 * 600); c.quadraticCurveTo(.44 * 600, .690 * 600, .305 * 600, .640 * 600); };
        c.save(); c.beginPath(); c.moveTo(0, 0); c.lineTo(600, 0); c.lineTo(600, 360); c.lineTo(.60 * 600, 360); c.lineTo(.588 * 600, .632 * 600); c.quadraticCurveTo(.44 * 600, .690 * 600, .305 * 600, .640 * 600); c.lineTo(.29 * 600, 357); c.lineTo(0, 357); c.closePath(); c.clip(); c.drawImage(f, (pose - 1) * w, 0, w, w, 0, 0, 600, 600); c.restore(); if (calm && EYE[id(cv)]) shut(c, f, EYE[id(cv)], w / 600);
        c.beginPath(); hem(); c.strokeStyle = INK; c.lineWidth = 7; c.lineCap = 'round'; c.stroke();
      }),
      lap: part(cv, f, 'lap', function (c, w) { lap(c, f, w); }),
      tie: part(cv, f, 'tie', function (c, w) {   // diržo galai guli ant kelių
        var b = FIG['veikejai/' + id(cv) + cv.dataset.belt + '|d'], m = canvas(600), x = m.getContext('2d'); if (!b) return; x.drawImage(b, 0, .605 * w, w, .24 * w, 0, (.605 + DOWN) * 600, 600, .24 * TIE * 600);
        x.globalCompositeOperation = 'source-in'; x.fillStyle = INK; x.fillRect(0, 0, 600, 600); for (var i = 0; i < 12; i++) c.drawImage(m, Math.cos(i * .5236) * 5, Math.sin(i * .5236) * 5); c.drawImage(b, 0, .605 * w, w, .24 * w, 0, (.605 + DOWN) * 600, 600, .24 * TIE * 600);
      })
    };
  }
  function zafu(c, n) {   // apvali šiaudinė pagalvė
    var x = HIP * n, y = .922 * n, rx = .27 * n, ry = .050 * n; c.save(); c.lineWidth = n * .008; c.strokeStyle = '#1B1722'; c.fillStyle = '#D9B36A';
    c.beginPath(); c.moveTo(x - rx, y - ry * .5); c.bezierCurveTo(x - rx * 1.04, y + ry * 1.1, x + rx * 1.04, y + ry * 1.1, x + rx, y - ry * .5); c.bezierCurveTo(x + rx * .9, y - ry * 1.5, x - rx * .9, y - ry * 1.5, x - rx, y - ry * .5); c.fill(); c.stroke();
    c.lineWidth = n * .0035; c.globalAlpha = .65; for (var i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(x + i * rx * .17, y - ry * .55 + Math.abs(i) * ry * .03); c.lineTo(x + i * rx * .18 + (i % 2) * n * .004, y + ry * (.68 - Math.abs(i) * .035)); c.stroke(); } c.restore();
  }
  function enso(c, n, t) {   // tušo ratas, lėtai nupiešiantis save
    var T = 15000, u = still ? .62 : (t % T) / T, k = clamp(u / .55), al = u < .82 ? 1 : 1 - (u - .82) / .18; if (k < .02) return;
    c.save(); c.translate(.44 * n, .50 * n); c.globalAlpha = .55 * al; c.fillStyle = pal().ink; brush(c, .375 * n, .375 * n, -1.1, 5.9 * io(k), n * .020); c.restore();
    c.save(); c.fillStyle = pal().accent; for (var i = 0; i < 6; i++) { var v = still ? .5 : (t / 6800 + i * .171) % 1; c.globalAlpha = .8 * sin(v * PI); c.beginPath(); c.arc((.16 + .115 * i + .02 * sin(v * 5 + i)) * n, (.86 - .62 * v) * n, n * (.0045 + .0025 * (i % 3)), 0, 7); c.fill(); } c.restore();
  }
  function sitting(c, cv, f, n, t, st, hug) {   // hug: {k, rot, ln} - atsisėdęs apkabina gyvūnėlį (kovotojai be glostymo lapo)
    var a = hug ? null : cv._act, med = st === 'meditacija', u = a ? t - a.t0 : 0, k = 0, pose = hug && hug.k > .3 ? 2 : 1, ln = hug ? hug.ln : 0, dy = 0, ph = cv._ph || (cv._ph = Math.random() * 6), T = med ? 1500 : 900, br = still ? 0 : sin(t / T + ph);
    if (a) {
      var e1 = a.up, e2 = e1 + a.go, e3 = e2 + a.hold, e4 = e3 + a.back; if (u >= e4) cv._act = a = null;
      else { k = u < e1 ? -.25 * sin(clamp(u / Math.max(1, e1)) * PI) : u < e2 ? out3(clamp((u - e1) / a.go)) : u < e3 ? 1 : 1 - io((u - e3) / a.back); if (a.strike) { ln = .16 * k; pose = k > .35 ? 2 : 1; } else if (a.n === 'hit' || a.n === 'dodge') ln = -.17 * Math.max(0, k); else if (a.n === 'block') { ln = .05 * k; dy = .012 * Math.max(0, k); } else if (a.n === 'lose') { ln = .20 * Math.max(0, k); dy = .014 * Math.max(0, k); } }
    }
    var lift = med && !still ? .012 + .010 * sin(t / 2100 + ph) : 0, R = full(cv) && sheet(cv, '-r');
    if (R) {   // savas sėdėjimo piešinys: sukryžiuotos kojos, rankos ant kelių
      if (med) enso(c, n, t); shade(c, n, HIP, .40, 1 - lift * 6); c.save(); c.translate(0, (dy - lift) * n); c.transform(1, 0, -ln, 1 + br * .009, ln * FOOT * n, -br * .009 * FOOT * n); figure(c, R, 1, n, 1, FLAT, cv, t); c.restore(); return;
    }
    var p = sitParts(cv, f, pose, (med || hug) && pose === 1), b = .60 + DOWN, body = function () { if (hug && hug.rot) { c.translate(HIP * n, b * n); c.rotate(hug.rot); c.translate(-HIP * n, -b * n); } c.transform(1, 0, -ln, 1 + br * .008, ln * b * n, b * n * (-br * .008) + dy * n); };
    if (med) enso(c, n, t);
    if (!hug) { shade(c, n, HIP, .37, 1 - lift * 6); zafu(c, n); }
    var K = big(f); c.save(); c.transform(K, 0, 0, K, HIP * (1 - K) * n, (.93 * (1 - K) - lift) * n);
    c.save(); body(); c.drawImage(p.back, 0, DOWN * n, n, n); c.restore(); c.drawImage(p.lap, 0, 0, n, n);
    c.save(); body(); c.drawImage(p.up, 0, DOWN * n, n, n); c.restore(); c.drawImage(p.tie, 0, 0, n, n); c.restore();
  }

  // ---------- Miega: galva ant pagalvės, nuo krūtinės žemyn - antklodė (po ja kojų nesimato) ----------
  function asleep(c, cv, f, n, t) {
    var P = pal(), ph = cv._ph || (cv._ph = Math.random() * 6), br = still ? 0 : sin(t / 1250 + ph), L = function (x, y) { return [x * n, y * n]; };
    var a = cv._act; if (a) { var u = (t - a.t0) / (a.up + a.go + a.hold + a.back); if (u >= 1) cv._act = null; else br += .8 * sin(u * PI * 3) * (1 - u); }   // paliestas tik sukrebžda
    var R = full(cv) && sheet(cv, '-r');
    if (R) {   // savas miego piešinys: guli ant žemės, galva ant rankų
      shade(c, n, .50, .50, 1); c.save(); c.transform(1, 0, 0, 1 + br * .016, 0, -br * .016 * FOOT * n); figure(c, R, 2, n, 1, FLAT, null, t); c.restore(); zzz(c, n, .80, .58, t, .9); return;
    }
    shade(c, n, .42, .39, 1);
    c.save(); c.transform(.82, 0, 0, .82, .045 * .18 * n, FOOT * .18 * n); c.translate(n, 0); c.scale(-1, 1); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#1B1722'; c.lineWidth = n * .009;   // galva - į kitą pusę nuo gyvūnėlio
    // čiužinys
    c.fillStyle = P.card; c.beginPath(); c.moveTo(.05 * n, .955 * n); c.bezierCurveTo(.03 * n, .90 * n, .07 * n, .893 * n, .12 * n, .895 * n); c.lineTo(.92 * n, .895 * n); c.bezierCurveTo(.97 * n, .895 * n, .975 * n, .93 * n, .955 * n, .955 * n); c.closePath(); c.fill(); c.stroke();
    // pagalvė
    c.fillStyle = '#FFFDF7'; c.beginPath(); c.moveTo(.085 * n, .895 * n); c.bezierCurveTo(.05 * n, .83 * n, .10 * n, .805 * n, .20 * n, .818 * n); c.bezierCurveTo(.31 * n, .805 * n, .36 * n, .83 * n, .345 * n, .895 * n); c.bezierCurveTo(.26 * n, .915 * n, .15 * n, .915 * n, .085 * n, .895 * n); c.closePath(); c.fill(); c.stroke();
    // galva
    var head = part(cv, f, 'head', function (x, w) { poly(x, [[.10, 0], [.80, 0], [.80, .36], [.56, .385], [.52, .44], [.24, .44], [.24, .36], [.10, .34]]); x.drawImage(f, 0, 0, w, w, 0, 0, 600, 600); if (EYE[id(cv)]) shut(x, f, EYE[id(cv)], w / 600); });
    c.save(); c.translate(.355 * n, (.80 - .002 * br) * n); c.rotate(-1.42); c.scale(.92, .92); c.drawImage(head, -.41 * n, -.40 * n, n, n); c.restore();
    // antklodė
    var up = .012 * br, top = [L(.335, .94), L(.325, .80), L(.36, .705 - up * .6), L(.47, .695 - up), L(.60, .70 - up), L(.72, .745 - up * .5), L(.82, .765), L(.885, .735), L(.93, .78), L(.955, .94)];
    c.fillStyle = P.accent; c.beginPath(); c.moveTo(top[0][0], top[0][1]); for (var i = 1; i < top.length - 1; i++) c.quadraticCurveTo(top[i][0], top[i][1], (top[i][0] + top[i + 1][0]) / 2, (top[i][1] + top[i + 1][1]) / 2); c.lineTo(top[9][0], top[9][1]); c.closePath(); c.fill(); c.lineWidth = n * .011; c.stroke();
    c.save(); c.clip(); c.fillStyle = P.card; c.beginPath(); c.moveTo(.30 * n, .96 * n); c.lineTo(.30 * n, .66 * n); c.lineTo(.40 * n, .66 * n); c.bezierCurveTo(.375 * n, .74 * n, .41 * n, .86 * n, .395 * n, .96 * n); c.closePath(); c.fill(); c.lineWidth = n * .008; c.stroke();   // atverstas kraštas
    c.globalAlpha = .75; c.lineWidth = n * .006; [[.50, .72, .47, .93], [.62, .74, .63, .90], [.74, .79, .70, .93], [.86, .78, .83, .92]].forEach(function (q, i) { c.beginPath(); c.moveTo(q[0] * n, (q[1] - up) * n); c.quadraticCurveTo((q[0] + .03) * n, (q[1] + q[3]) / 2 * n, q[2] * n, q[3] * n); c.stroke(); }); c.restore();
    c.restore(); zzz(c, n, .60, .65, t, .9);
  }

  // ---------- Glostymas: apsisuka per priekį, prieina, priklaupia, du kartus švelniai perbraukia per galvą, gyvūnėlis glaudžiasi prie rankos; tada kovotojas grįžta į savo vietą ----------
  var HEAD = {   // kur glostyti: vieta ketvirtame gyvūnėlio langelyje (glostomas)
    dragonling: [.70, .31], foxcub: [.78, .28], clouddragon: [.84, .33], bat: [.70, .41], owlet: [.74, .20], phoenix: [.78, .33], kitten: [.77, .27], puppy: [.74, .285], bunny: [.74, .30], axolotl: [.79, .36], turtle: [.75, .39], crab: [.86, .39],
    hedgehog: [.80, .40], squirrel: [.80, .365], pandacub: [.74, .31], tanuki: [.79, .325], octopus: [.68, .35], jellyfish: [.74, .21]
  }, PAT = 950;   // vienas perbraukimas, ms
  A.pat = function (heroHost, petHost) {
    var h = cvOf(heroHost, 'canvas.ink-hero'), p = cvOf(petHost, 'canvas.ink-pet'), none = { hit: 0, end: 0 }; if (!h || !p || !h._w || !p._w) return none; if (h._pat) return { hit: 0, end: 0, busy: 1 };
    var st = stOf(h), t0 = now(), f = sheet(h, ''), G = full(h) && sheet(h, '-g'), R = full(h) && sheet(h, '-r'); p._done = h._done = false; p._walk = null;
    if (still || st === 'miegas' || !f || full(h) && !(G && R)) { p._act = { n: 'pat', t0: t0, ms: 1500, c0: 0, c1: 1500, side: 1, sy: 1 }; if (!still) h._hearts = { t0: t0 + 200, x: .16, y: .74 }; return { hit: 200, end: 1700 }; }   // miegančių nežadina; kol lapai dar kraunasi, džiaugiasi tik gyvūnėlis
    h._walk = h._act = null;
    var a = h.getBoundingClientRect(), b = p.getBoundingClientRect(), z = a.width / h._w || 1, S = a.width, s = b.width, ax = a.left - (h._tx || 0) * z, bx = b.left - (p._tx || 0) * z, by = b.top - (p._ty || 0) * z;
    var q = HEAD[p.dataset.petPic] || [.74, .30], k = petK(p), face = dirOf(h), hip = ax + S * (face > 0 ? HIP : 1 - HIP), headX = bx + s * (.5 + dirOf(p) * (q[0] - .5) * k), headH = a.top + S * FOOT - (by + s * FOOT - (FOOT - q[1]) * k * s), side = headX < hip ? -1 : 1;
    var pose = 2, tip = [reach(h, 2) + .05, .55], rot = 0, best = 1e9, M = G && ARM[id(h)], arm = null; if (G && !M) [2, 3, 4].forEach(function (i) { var g = tipOf(G, i), d = Math.abs((FOOT - g[1]) * S - headH); if (d < best) { best = d; pose = i; tip = g; } });   // ta poza, kurios ranka arčiausiai galvos aukščio
    var hx = tip[0] - HIP, hy = tip[1] - FOOT, r = headH + hy * S, over = .03;
    if (M) {   // klūpo: kūnas truputį palinksta, o dilbis pasisuka tiek, kad pirštai atsidurtų kaip tik ant galvos
      var hh = headH / S, ox = M.o[0] / 600 - HIP, oy = FOOT - M.o[1] / 600, len = Math.hypot(M.t[0] - M.o[0], M.t[1] - M.o[1]) / 600, a0 = Math.atan2(M.o[1] - M.t[1], M.t[0] - M.o[0]); pose = 3; rot = -Math.min(.10, Math.max(0, (.38 - hh) * 1.2));
      var qx = ox * Math.cos(rot) - oy * sin(rot), qy = oy * Math.cos(rot) + ox * sin(rot), an = Math.asin(Math.max(-.85, Math.min(.60, (hh - qy) / len))); arm = an - rot - a0; hx = qx + len * Math.cos(an); r = (hh - qy - len * sin(an)) * S; over = .04;
    } else if (G) { rot = Math.max(-.11, Math.min(.11, r / (hx * S))); r -= rot * hx * S; hx = hx * Math.cos(rot) + hy * sin(rot); }
    else {   // kiti kovotojai atsisėda šalia ir apkabina: ranka lieka už gyvūnėlio, todėl kumščio nesimato
      var B = big(f), w0 = .60 + DOWN, up = w0 - (.42 + DOWN), low = ((.93 - w0 + up) * B + .02) * S - headH * .70; hx = reach(h, 2) - HIP; rot = Math.max(.04, Math.min(.42, low / (hx * S))); hx = hx * Math.cos(rot) + up * B * sin(rot); over = .045;
    }
    var D = headX + side * over * S - hip - side * hx * S, N = Math.abs(D) < .03 * S ? 0 : Math.max(1, Math.min(4, Math.round(Math.abs(D) / (.16 * S)))), home = D > 0 ? -1 : 1, Q = [], ms = 0;
    var add = function (n, m, o) { o.n = n; o.ms = m; o.at = ms; ms += m; Q.push(o); return o.at; }; if (!N) D = 0;
    if (side !== face) add('turn', 340, { a: face, b: side, x: 0 }); if (N) add('go', N * 340, { x0: 0, x1: D, N: N, f: side });
    add('reach', G ? 240 : 660, { x: D, f: side }); if (pose > 2) add('kneel', 320, { x: D, f: side }); var c0 = add('pat', PAT * 2, { x: D, f: side }); if (pose > 2) add('rise', 280, { x: D, f: side }); add('up', G ? 160 : 460, { x: D, f: side });
    if (N) { if (home !== side) add('turn', 340, { a: side, b: home, x: D }); add('go', N * 340, { x0: D, x1: 0, N: N, f: home }); if (home !== face) add('turn', 340, { a: home, b: face, x: 0 }); } else if (side !== face) add('turn', 340, { a: side, b: face, x: 0 });
    add('up', 160, { x: 0, f: face });
    h._pat = { t0: t0, q: Q, face: face, z: z, G: G, R: R, pose: pose, rot: rot, arm: arm, box: h.closest('.dl-fig'), i: -1, s: t0, at: [c0, c0 + PAT * 2] };
    p._act = { n: 'pat', t0: t0, ms: c0 + PAT * 2 + 560, c0: c0, c1: c0 + PAT * 2, side: (G ? side : -side * 1.5) * dirOf(p), sy: G ? Math.max(.92, Math.min(1.08, 1 - r / headH)) : 1 };   // apkabintas glaudžiasi prie kovotojo
    var lx = (headX - ax - D) / S; h._hearts = { t0: t0 + c0 + PAT, x: Math.max(.08, Math.min(.92, face > 0 ? lx : 1 - lx)), y: Math.max(.36, FOOT - headH / S - .04) };
    return { hit: c0, end: ms };
  };
  function limb(f, M) {   // trečia glostymo poza dviem sluoksniais: dilbis su plaštaka ir kūnas be jų
    if (f._limb) return f._limb; var w = f.width / 4, a = canvas(600), b = canvas(600), x = a.getContext('2d'), y = b.getContext('2d'); x.save(); route(x, M.p); x.clip(); x.drawImage(f, 2 * w, 0, w, w, 0, 0, 600, 600); x.restore();
    y.drawImage(f, 2 * w, 0, w, w, 0, 0, 600, 600); y.globalCompositeOperation = 'destination-out'; route(y, M.p); y.fill(); return (f._limb = [a, b]);
  }
  function pic(c, cv, f, p, n, al, L, rot, ln, t, arm) {
    c.save(); c.translate(HIP * n, FOOT * n); c.scale(L, 1); c.rotate(-rot); c.transform(1, 0, -ln, 1, 0, 0); c.translate(-HIP * n, -FOOT * n); var M = p === 3 && arm != null && ARM[id(cv)];
    if (M) { var q = limb(f, M), x = M.o[0] / 600 * n, y = M.o[1] / 600 * n; c.globalAlpha = al; c.save(); c.translate(x, y); c.rotate(-arm); c.translate(-x, -y); c.drawImage(q[0], 0, 0, n, n); c.restore(); var B = still || !HTAIL[id(cv)] ? null : bend(q[1], 0, 0, 600, n, SOFT.uodega, t, cv._sp ? cv._sp.x : 0); c.drawImage(B || q[1], 0, 0, n, n); c.globalAlpha = 1; }
    else figure(c, f, p, n, al, FLAT, cv, t); c.restore();
  }
  function patHero(cv, f, n, size, t) {   // vienas glostymo kadras; false - viskas baigta
    var P = cv._pat, u = t - P.t0, e = null, i; for (i = 0; i < P.q.length; i++) if (u < P.q[i].at + P.q[i].ms) { e = P.q[i]; break; }
    if (!e) { cv._pat = null; cv._next = 0; if (P.box) P.box.classList.remove('glosto'); shift(cv, 0); return false; }
    var sn = cv._snap || (cv._snap = document.createElement('canvas')), x = e.x || 0, v = clamp((u - e.at) / e.ms), c = cv.getContext('2d'), d = 0, seat = false;
    if (!P.G && (e.n === 'pat' || e.n === 'reach' || e.n === 'up' && i < P.q.length - 1)) { d = e.n === 'pat' ? 1 : e.n === 'reach' ? io(clamp((v - .42) / .58)) : 1 - io(clamp(v / .42)); seat = e.n === 'pat' || (e.n === 'reach' ? v > .28 : v < .58); }
    var key = i + (seat ? d > .3 ? 'h' : 's' : '');
    if (P.i !== key) { if (sn.width !== n) sn.width = sn.height = n; var y = sn.getContext('2d'); y.clearRect(0, 0, n, n); if (cv.width === n) y.drawImage(cv, 0, 0); P.i = key; P.s = t; if (P.box) P.box.classList.toggle('glosto', !!P.G && /reach|kneel|pat|rise/.test(e.n)); }   // kita poza įsilieja per 130 ms; tiesiama ranka - virš gyvūnėlio, o uodega apsisukant (ir apkabinanti ranka) - už jo
    if (cv.width !== n) cv.width = cv.height = n; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, n, n); c.imageSmoothingQuality = 'high'; shade(c, n, HIP + .02, .35, 1);
    var k = clamp((t - P.s) / 130), al = k < 1 ? Math.min(1, .15 + k * 1.5) : 1, L = (e.f || 1) * P.face, G = P.G, W = e.n === 'pat' ? (u - e.at) / PAT % 1 : 0; if (k < 1) { c.globalAlpha = 1 - k * k; c.drawImage(sn, 0, 0); c.globalAlpha = 1; }
    var tv = e.n === 'turn' ? e.a * P.face * Math.cos(v * PI) : L, own = /turn|go|up/.test(e.n) && !seat, T = Math.abs(tv) < .995 || cv._tw ? follow(cv, tv, t) : null; cv._bt = !!(T && own && G && TAILS[id(cv)]); if (T) { c.save(); if (e.n === 'go') c.translate(0, -.013 * sin(v * e.N % 1 * PI) * n); trailing(c, cv, f, n, t, T, cv._bt); c.restore(); }
    if (e.n === 'turn') { if (G) around(c, cv, f, G, n, t, tv); else flip(tv, function (w, a) { c.save(); mirror(c, n, w); figure(c, f, 1, n, al * a, FLAT, cv, t); c.restore(); }); }
    else if (e.n === 'go') {
      var kk = v * e.N, m = Math.min(e.N - 1, Math.floor(kk)), s = kk - m, bob = sin(s * PI); x = e.x0 + (e.x1 - e.x0) * (m + io(s)) / e.N; c.save(); c.translate(0, -.013 * bob * n); mirror(c, n, L);
      if (P.R) stride(c, cv, f, P.R, n, t, { s: s, m: m, n: e.N }, 1); else figure(c, f, 1, n, 1, { hx: 0, hy: 0, ln: .035, br: 1, lg: .46 * bob }, cv, t); c.restore();
    } else if (G) {
      var rot = 0, ln = 0, p = 1, bow = null, lift = W < .18 ? 1 - W / .18 : W > .80 ? (W - .80) / .20 : 0;
      if (e.n === 'reach') { p = 2; rot = P.pose === 2 ? (P.rot + .07) * io(v) : 0; } else if (e.n === 'kneel') { p = P.pose === 4 && v > .5 ? 4 : 3; rot = (P.rot + (P.arm == null ? .07 : 0)) * io(v); if (P.arm != null) bow = (P.arm + .30) * io(v); } else if (e.n === 'pat') { p = P.pose; rot = P.rot + (P.arm == null ? .07 * io(lift) : 0); if (P.arm != null) bow = P.arm + .30 * io(lift); ln = .075 * Math.cos(clamp((W - .18) / .62) * PI) * (1 - lift * .4); } else if (e.n === 'rise') p = 2;
      if (p === 1) { c.save(); mirror(c, n, L); figure(c, f, 1, n, al, FLAT, cv, t); c.restore(); } else pic(c, cv, G, p, n, al, L, rot, ln, t, bow);
    } else {   // kiti kovotojai: atsisėda šalia, apkabina ir du kartus priglaudžia
      var w2 = e.n === 'pat' ? sin(W * PI) : 0; c.save(); mirror(c, n, L);
      if (seat) { var l = lay(3, n); sitting(l, cv, f, n, t, 'sit', { k: d, rot: P.rot * d + .03 * w2, ln: .04 * d - .05 * w2 }); c.globalAlpha = al; c.drawImage(l.canvas, 0, 0); }
      else figure(c, f, 1, n, al, { hx: 0, hy: e.n === 'reach' ? .10 * io(clamp(v / .28)) : i < P.q.length - 1 ? .10 * (1 - io(clamp((v - .58) / .42))) : 0, ln: 0, br: 1, lg: 0 }, cv, t);
      c.restore();
    }
    shift(cv, x / P.z, 3); return true;
  }

  // Būsenos keičiasi švelniai: 260 ms senas vaizdas išblunka, naujas atsiranda
  var LAY = [];
  function lay(i, n) { var l = LAY[i] || (LAY[i] = document.createElement('canvas')); if (l.width !== n) l.width = l.height = n; var c = l.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, n, n); c.imageSmoothingQuality = 'high'; return c; }
  function show(cv, n, t, paint) {
    if (cv.width !== n) cv.width = cv.height = n; var c = cv.getContext('2d'), k = cv._fade ? clamp((t - cv._fade) / 260) : 1; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, n, n); c.imageSmoothingQuality = 'high';
    if (k >= 1) { cv._fade = 0; paint(c, cv._st); return; }
    var a = lay(0, n), b = lay(1, n); paint(a, cv._was || ''); paint(b, cv._st); c.globalAlpha = Math.min(1, 2 - 2 * k); c.drawImage(a.canvas, 0, 0); c.globalAlpha = Math.min(1, 2 * k); c.drawImage(b.canvas, 0, 0); c.globalAlpha = 1;
  }
  function drawHero(cv, t) {
    var size = cv._w; if (!size) return;
    var st = stOf(cv), small = size < 130 && !st && !cv._act && !cv._fade, belt = cv.dataset.belt, want = Math.min(900, Math.round(size * Math.min(2, window.devicePixelRatio || 1))), c;
    if (small) {
      var m = fig('veikejai/' + id(cv) + '-m', belt); if (!m) return; if (cv.width !== want) cv.width = cv.height = want; shift(cv, 0);
      c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, want, want); c.imageSmoothingQuality = 'high'; c.drawImage(m, 0, 0, want, want); cv._done = true; return;
    }
    var f = fig('veikejai/' + id(cv), belt, cv.dataset.viesa); if (!f) return;
    var cls = cv.closest('.lunge, .hero-jump');   // senesni žaidimo puslapiai judesį paleidžia klase
    if (cls) { if (!cv._cls) { cv._cls = 1; A.act(cv, cls.classList.contains('kick') ? 'yoko' : cls.classList.contains('lunge') ? 'punch' : (cv._n = ((cv._n || 0) + 1) % 3) === 1 ? 'mawashi' : cv._n === 2 ? 'yoko' : 'punch', { hold: 420 }); } } else cv._cls = 0;
    if (cv._home == null) cv._home = !!cv.closest('[data-gyvas]');
    if (cv._home && full(cv)) { sheet(cv, '-r'); sheet(cv, '-g'); }   // žingsniai ir glostymas - paruošti iš anksto
    if (!still && HTAIL[id(cv)]) spring(cv, (cv._tx || 0) / size * dirOf(cv) + (cv._ln || 0) * .8, t);
    if (cv._pat && patHero(cv, f, want, size, t)) { if (cv._hearts) hearts(cv.getContext('2d'), want, cv, t); return; }
    if (!cv._act && !still) {
      if (st === 'treniruote') { var d = beat(cv, t); if (d) A.act(cv, d, { hold: d === 'block' ? 420 : 260 }); }
      else if ((st === '' && cv._home || st === 'eina') && !cv._walk) {   // namie: kvėpuoja, kartais pasivaikšto, retkarčiais padaro judesį
        var busy = st === 'eina'; if (!cv._next) cv._next = t + (busy ? 300 : 2600 + 1500 * Math.random());
        if (t > cv._next) { cv._n = (cv._n || 0) + 1; cv._next = 0; if (!busy && cv._n % 4 === 0) A.act(cv, ['mawashi', 'punch', 'yoko', 'block'][(cv._n >> 2) % 4], { hold: 520 }); else cv._walk = { t0: t, d: [.11, .07, -.06, .10][cv._n % 4], n: [3, 2, 2, 3][cv._n % 4], rest: busy ? 420 : 900 }; }
      }
    }
    show(cv, want, t, function (c, s) {
      if (s === 'miegas') return asleep(c, cv, f, want, t);
      if (!seated(s)) return stance(c, cv, f, want, size, t, s);
      var a = cv._act, u = a && t - a.t0, k = a && a.n === 'win' ? (u < a.up ? clamp(u / a.up) : u < a.up + a.go + a.hold ? 1 : 1 - clamp((u - a.up - a.go - a.hold) / a.back)) : 0;   // laimėjęs atsistoja ir pašoka
      if (k <= 0) return sitting(c, cv, f, want, t, s);
      var l = lay(2, want); stance(l, cv, f, want, size, t, s); if (k < 1) { var q = lay(3, want); sitting(q, cv, f, want, t, s); c.globalAlpha = 1 - k * k; c.drawImage(q.canvas, 0, 0); } c.globalAlpha = Math.min(1, k * 1.5); c.drawImage(l.canvas, 0, 0); c.globalAlpha = 1;
    });
    if (cv._st === 'miegas' || seated(cv._st)) shift(cv, 0);
    if (cv._hearts) hearts(cv.getContext('2d'), want, cv, t);
    cv._done = still && !cv._act && !cv._mark && !cv._hearts;
  }

  // ---------- Gyvūnėliai. Skraidantys kybo ore: reikia didesnio piešinio, šešėlis lieka ant žemės ----------
  // Lapas: 4 langeliai - 0 ramus, 1 veikia (šuolis, skrydis), 2 miega, 3 glostomas
  var AIR = { owlet: [1.3, .78], phoenix: [1.35, .80], bat: [1.35, .84], dragonling: [1.5, .86], clouddragon: [1.25, .90], jellyfish: [1.25, .82], octopus: [1.2, .84] };   // [piešinio daugiklis, kūno dydis piešinyje]
  var FLYER = { owlet: 1, phoenix: 1, bat: 1, dragonling: 2 }, GLIDE = { clouddragon: 1 };   // 1 - tai tupi, tai skrenda, 2 - visada ore; GLIDE - kartais pasklendžia
  var flies = function (sp) { var l = window.GAME && GAME.gt && GAME.gt.fly; return !!AIR[sp] && !GLIDE[sp] && (!l || l.indexOf(sp) >= 0); };
  // Kiekvieno gyvūnėlio matomas plotis ir aukštis langelyje bei daugiklis, kad ekrane visi atrodytų vienodai dideli (lapiukas = 1; drakonai tyčia truputį didesni)
  var SEEN = { dragonling: [.842, .716, 1.18], foxcub: [.768, .736, 1], clouddragon: [.876, .667, 1.155], bat: [.836, .702, 1.12], owlet: [.752, .775, 1.03], phoenix: [.846, .694, 1.19], kitten: [.778, .703, 1.05], puppy: [.736, .668, 1.10], bunny: [.744, .716, 1.03],
    axolotl: [.924, .618, 1], turtle: [.798, .531, 1.15], crab: [.85, .522, 1.08], hedgehog: [.882, .686, 1.04], squirrel: [.808, .727, 1.01], pandacub: [.798, .64, 1.15], tanuki: [.82, .665, 1.11], octopus: [.81, .62, 1.217], jellyfish: [.78, .766, 1.054] };
  A.petSize = function (sp, home) { var s = SEEN[sp] ? SEEN[sp][2] : 1; return home && (flies(sp) || GLIDE[sp]) ? Math.max(s, AIR[sp][0]) : s; };   // namie skraidančiam reikia daugiau vietos ore
  A.petBox = function (sp) { var s = SEEN[sp] || [.8, .7], k = AIR[sp] ? AIR[sp][1] : .90; return [(FLYER[sp] === 1 ? 1 : s[0]) * k, s[1] * k]; };   // matoma dalis piešinio dydžio; skrendančio sparnai išskleisti per visą langelį
  /** Kur prasideda kovotojo užpakalinė pėda (piešinio dalimi) - kad gyvūnėlis jai nelįstų po kojomis */
  A.heel = function (host) {
    var cv = cvOf(host, 'canvas.ink-hero'), f = cv && sheet(cv, ''), k = cv && cv.dataset.ink + '_'; if (!f) return 0; if (REACH[k]) return REACH[k];   // 0 - piešinys dar kraunasi
    var n = 150, x = canvas(n).getContext('2d', { willReadFrequently: true }), w = f.width / 4, m = n; x.drawImage(f, 0, 0, w, w, 0, 0, n, n); var d = x.getImageData(0, Math.round(n * .80), n, Math.round(n * .16)).data; for (var p = 3; p < d.length; p += 4) if (d[p] > 120) m = Math.min(m, (p >> 2) % n);
    return (REACH[k] = Math.max(.02, HIP + (m / n + off(f, 1) - HIP) * big(f)));
  };
  var petK = function (cv) { var m = AIR[cv.dataset.petPic]; return m ? (cv._wide === false ? .88 : m[1]) : .90; };
  var seg = function (u, a, b) { return clamp((u - a) / (b - a)); }, hump = function (u) { return sin(clamp(u) * PI); };
  // Kiekvieno būdas - ką jis daro, kai niekas jo neliečia: [trukmė ms, judesys(u 0..1, q poza, fx dalelės)]
  var WAY = {
    dragonling: [2600, function (u, q, fx) { q.up += .09 * hump(u); q.rot -= .12 * hump(seg(u, .08, .46)) - .09 * hump(seg(u, .42, .95)); if (u > .40) { q.cell = u < .88 ? 1 : 0; fx('ember', seg(u, .42, .98), .86, .40); } q.flex = 1.5; }],   // pakyla, įkvepia ir išpučia žiežirbų
    clouddragon: [3200, function (u, q, fx) { var v = seg(u, .10, .88); q.cell = v > 0 && v < 1 ? 1 : 0; q.up += .17 * hump(v); q.rot -= .13 * Math.cos(v * PI) * hump(v * 1.2); q.off += .10 * sin(v * PI * 2); q.sy *= 1 - .08 * hump(seg(u, 0, .10)) - .07 * hump(seg(u, .88, 1)); fx('puff', v, .16, .62); q.flex = 2.2; }],   // pasklendžia lanku, uodega palieka debesėlių
    foxcub: [2200, function (u, q) { var s = hump(seg(u, 0, .58)); q.rot += .14 * s; q.sx *= 1 + .08 * s; q.sy *= 1 - .08 * s; var h = seg(u, .62, 1); q.rot += .035 * sin(h * 44) * (1 - h); q.flex = 1 + 2 * s; }],   // pasirąžo ir pasipurto
    bat: [2400, function (u, q) { q.cell = 1; q.up += .14 * hump(u); q.off += .13 * sin(u * PI * 4) * hump(u); q.rot += .10 * Math.cos(u * PI * 4) * hump(u); q.flex = 1.5; }],   // staigus zigzagas
    owlet: [2600, function (u, q) { q.rot += -.13 * hump(seg(u, .02, .36)) + .13 * hump(seg(u, .36, .70)); var h = seg(u, .74, 1); q.sx *= 1 + .07 * hump(h) + .02 * sin(h * 60) * (1 - h); q.cell = 0; }],   // pakreipia galvą į vieną, į kitą pusę ir pasipurena
    phoenix: [2800, function (u, q, fx) { q.cell = u > .14 && u < .86 ? 1 : 0; q.up += .13 * hump(seg(u, .10, .92)); q.flex = 1.6; fx('ember', seg(u, .25, 1), .34, .58); }],   // išskleidžia sparnus, krinta kibirkštys
    kitten: [1900, function (u, q) { var l = seg(u, .50, .80); q.sy *= 1 - .13 * hump(seg(u, 0, .98) < .5 ? seg(u, 0, .5) * .5 : 1); q.rot += u < .48 ? .05 + .014 * sin(u * 90) : -.08 * Math.cos(l * PI) * hump(l); q.jump = hump(l); q.y -= .13 * hump(l); q.off += .10 * hump(seg(u, .50, 1)); q.flex = u < .5 ? 2.6 : 1.2; }],   // prisiplojęs kruta, tada strykt
    puppy: [2000, function (u, q) { q.rot += .022 * sin(u * 76) * (1 - seg(u, .85, 1)); q.flex = 4; var h = seg(u, .42, .92) * 2 % 1; if (u > .42 && u < .92) { q.jump = hump(h) * .9; q.y -= .075 * hump(h); } }],   // vizgina uodegą ir du kartus pašoka
    bunny: [1500, function (u, q) { var h = u * 2 % 1; if (u < .98) { q.jump = hump(h); q.y -= (u < .5 ? .16 : .10) * hump(h); q.sy *= h < .14 ? .88 : 1 + .05 * hump(h); } q.flex = 3; }],   // du aukšti šuoliai, ausys atsilieka
    axolotl: [3000, function (u, q, fx) { q.cell = u > .08 && u < .92 ? 1 : 0; q.up += .12 * hump(u); q.rot += .06 * sin(u * PI * 4); q.off += .07 * sin(u * PI * 2); q.flex = 2.4; fx('bubble', u, .82, .40); }],   // nuplaukia lyg vandenyje
    turtle: [3400, function (u, q) { q.cell = u > .12 && u < .62 ? 2 : 0; q.sy *= 1 - .07 * hump(seg(u, .06, .20)) - .05 * hump(seg(u, .56, .72)); q.rot -= .05 * hump(seg(u, .66, 1)); }],   // įtraukia galvą, palaukia ir lėtai išlenda
    crab: [2400, function (u, q) { var v = seg(u, 0, .62); q.off += .15 * sin(v * PI * 2); q.y -= .022 * Math.abs(sin(v * PI * 9)); if (u > .64) q.cell = Math.floor(seg(u, .64, 1) * 4) % 2 ? 0 : 3; }],   // bėga šonu ir dukart sumojuoja žnyplėmis
    hedgehog: [2600, function (u, q) { var v = seg(u, .12, .88); if (u > .08 && u < .92) { q.cell = 2; q.mid = .36; q.rot += 1.0 * sin(v * PI * 2); q.off += .24 * sin(v * PI * 2); } q.sy *= 1 - .08 * hump(seg(u, 0, .12)) - .08 * hump(seg(u, .90, 1)); }],   // susisuka ir pasiridena ten ir atgal
    squirrel: [1700, function (u, q) { var h = seg(u, 0, .34); q.jump = hump(h); q.y -= .10 * hump(h); if (u > .40) { q.rot += .016 * sin(u * 110) * (1 - seg(u, .9, 1)); q.sy *= 1 + .012 * sin(u * 110); } q.flex = 2.4; }],   // strykt ir greitai greitai graužia
    pandacub: [3000, function (u, q) { var v = seg(u, .12, .86); if (u > .08 && u < .90) { q.cell = 2; q.mid = .30; q.rot += .34 * sin(v * PI * 4) * (1 - v * .4); } q.sy *= 1 + .04 * hump(seg(u, .90, 1)) - .07 * hump(seg(u, 0, .12)); }],   // verčiasi ir supasi ant nugaros
    tanuki: [2200, function (u, q) { var v = seg(u, .08, .92); q.cell = 3; q.sy *= 1 - .055 * Math.pow(Math.abs(sin(v * PI * 4)), 3); q.sx *= 1 + .03 * Math.pow(Math.abs(sin(v * PI * 4)), 3); q.flex = 1.6; }],   // muša pilvą kaip būgną
    octopus: [2800, function (u, q, fx) { q.cell = u > .30 && u < .82 ? 1 : 0; q.sy *= 1 - .10 * hump(seg(u, 0, .30)); q.up += .12 * hump(seg(u, .25, 1)); q.off += .08 * hump(seg(u, .28, 1)); fx('ink', seg(u, .28, .95), .22, .74); q.flex = 2; }],   // susitraukia, šauna pirmyn ir palieka rašalo debesėlį
    jellyfish: [3600, function (u, q, fx) { var p = hump(u * 3 % 1); q.sy *= 1 + .07 * p; q.sx *= 1 - .05 * p; q.up += .13 * hump(u); q.flex = 1.8; fx('glow', u, .55, .50); }]   // tris kartus susitraukia kupolas, kyla ir švyti
  };
  var BITS = { ember: ['#E8562E', '#F5A13B', '#FFD28A'], puff: ['#FFFFFF', '#DCE6FA', '#F6DCE8'], bubble: ['#7FC4E6', '#A9D8EE', '#C7B4F0'], ink: ['#6E56A8', '#8E79C8', '#4B3F7C'], glow: ['#8FE3E0', '#C6A8F0', '#F9C9A8'] };
  function bits(c, n, kind, u, x, y) {   // kelios dalelės: žiežirbos, debesėliai, burbuliukai, rašalas, švytėjimas
    for (var i = 0, v, a, b, X, Y, r; i < 8; i++) {
      v = clamp(u * 1.5 - i * .065); if (v <= 0 || v >= 1) continue; a = Math.abs(sin(i * 12.9 + 4)); b = Math.abs(sin(i * 7.3 + 1)); c.globalAlpha = Math.min(1, v * 6) * (1 - v * v) * .9; c.fillStyle = c.strokeStyle = BITS[kind][i % 3];
      X = x + (kind === 'ember' ? .05 + .10 * a * v : kind === 'puff' || kind === 'ink' ? -.10 * a * v : .30 * (a - .5)); Y = y + (kind === 'ember' ? -.06 * b * v + .10 * v * v : kind === 'bubble' ? -.34 * v : kind === 'glow' ? -.22 * v + .2 * (b - .5) : -.05 * v * b); r = n * (kind === 'puff' || kind === 'ink' ? .014 + .026 * v * (.5 + b) : .006 + .008 * b);
      c.beginPath(); if (kind === 'ember') c.ellipse(X * n, Y * n, r * 1.8, r * .7, -.5 + a, 0, 7); else c.arc(X * n, Y * n, r, 0, 7); if (kind === 'bubble') { c.lineWidth = n * .005; c.stroke(); } else c.fill();
    }
    c.globalAlpha = 1;
  }
  function petFace(cv) {   // į kurią pusę žiūri jo kovotojas
    if (cv._face) return cv._face; var h = cv.closest('.gl-f, .dl-fig, [data-gyvas]'); h = h && h.querySelector('canvas.ink-hero'); return (cv._face = dirOf(h || cv));
  }
  function drawPet(cv, t) {
    var size = cv._w; if (!size) return; var sp = cv.dataset.petPic, f = fig('gyvuneliai/' + sp, cv.dataset.col); if (!f) return;
    var st = stOf(cv), big = size >= 84 || !!st || !!cv._act, n = Math.min(640, Math.round(size * Math.min(2, window.devicePixelRatio || 1))), w = f.height;
    if (!big) { if (cv.width !== n) cv.width = cv.height = n; var c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, n, n); c.imageSmoothingQuality = 'high'; c.drawImage(f, 0, 0, w, w, 0, 0, n, n); cv._done = true; return; }
    if (cv._home == null) { cv._home = !!cv.closest('[data-gyvas], .dl-pet'); cv._wide = !!cv.closest('[data-gyvas], .dl-pet, .gl-p, [data-oras]'); }
    if (!cv._act && !still) {
      if (st === 'treniruote') { var d = beat(cv, t); if (d) { A.petAct(cv, 'hop'); cv._act.t0 = t + 180; } }
      else if ((st === 'eina' || st === '' && cv._home) && !cv._walk) { var busy = st === 'eina'; if (!cv._next) cv._next = t + (busy ? 500 : 3200 + 3600 * Math.random()); if (t > cv._next) { cv._next = 0; cv._n = (cv._n || 0) + 1; if (!busy && cv._n % 3) A.petAct(cv, 'way'); else cv._walk = { t0: t, d: cv._n % 2 ? -.13 : -.09, n: cv._n % 2 ? 3 : 2, rest: 500 }; } }
      else if (st === '' && !cv._home) { if (!cv._next) cv._next = t + 2500 + 4000 * Math.random(); if (t > cv._next) { cv._next = t + 6500 + 6000 * Math.random(); A.petAct(cv, 'way'); } }
    }
    if (!still) spring(cv, (cv._tx || 0) / size - (cv._up || 0), t);
    var q = null;
    show(cv, n, t, function (c, s) { q = petPose(c, cv, f, n, t, s, flies(sp)); });
    var fly = (q.Y || 0) < -.05; if (!!cv._kyla !== fly) { cv._kyla = fly; cv.classList.toggle('kyla', fly); }   // pakilusio atspindys neturi užkristi ant kovotojo veido
    cv._up = q.up - q.y; shift(cv, q.off * size * petFace(cv) + (q.X || 0) * size, '', (q.Y || 0) * size); cv._done = still && !cv._act;
  }
  /** Viena gyvūnėlio poza; grąžina ją: off - kiek pasislinkęs į priekį (dalis dydžio), X, Y - kai skrenda aplink kovotoją */
  function petPose(c, cv, f, n, t, st, fly) {
    var sp = cv.dataset.petPic, a = cv._act, w = f.height, ph = cv._ph || (cv._ph = Math.random() * 6), sleep = st === 'miegas', calm = seated(st), K = petK(cv), wing = FLYER[sp], hang = sleep && sp === 'bat', T = sleep ? 1400 : calm ? 900 : 470, br = still ? 0 : sin(t / T + ph), fx = [], u, v, e, i;
    var q = { y: 0, sx: 1, sy: 1 + br * (sleep ? .020 : .012), rot: still || sleep ? 0 : sin(t / 1600 + ph) * .014, off: 0, up: 0, cell: 0, turn: 1, jump: 0, flex: 1, mid: 0 };
    // ore: pelėda, feniksas ir šikšniukas tai tupi, tai paskrenda; medūza, aštuonkojis ir drakoniukas plūduriuoja visada
    var want = sleep || !fly ? 0 : calm ? .35 : a && a.n === 'pat' ? 0 : wing === 1 && cv._home && !a ? (Math.floor((t / 1000 + ph * 4) / 7) % 2 ? 1 : 0) : 1, air = cv._air = cv._air == null || still ? want : cv._air + (want - cv._air) * .07;
    if (fly && !sleep) q.up = air * ((cv._wide ? .105 : .035) + (still ? 0 : (cv._wide ? .030 : .012) * sin(t / (calm ? 1300 : 820) + ph)));
    if (sleep) q.cell = 2; else if (wing === 1 && air > .3) q.cell = 1; else if (st === 'meditacija') q.cell = 3;   // medituoja užsimerkęs
    if (cv._walk && !a && !still) { var k = walk(cv, t), sn = sin(k.s * PI); q.turn = k.f; q.off = k.x; if (!fly) { q.jump = sn * .7; q.y = -.055 * sn; q.sy *= 1 + .04 * sn; } else q.rot += .06 * (k.s ? 1 : 0); }
    if (a) {
      u = (t - a.t0) / a.ms; if (u >= 1) cv._act = a = null; else if (sleep) { if (u >= 0) q.sy *= 1 + .03 * sin(u * PI * 2); } else if (u >= 0) {
        if (a.n === 'way') WAY[sp][1](u, q, function (kind, v, x, y) { fx.push([kind, v, x, y]); });
        else if (a.n === 'pat') {   // laukia, per perbraukimą glaudžiasi prie rankos, pabaigoje pašoka iš džiaugsmo
          e = t - a.t0; v = (e - a.c0) / PAT % 1; var on = e > a.c0 - 90 && e < a.c1 + 120, ct = on ? hump(seg(v, .06, .86)) : 0; if (on) { q.cell = 3; q.rot = a.side * .055 * ct; q.off = a.side * .022 * ct; q.sy *= a.sy * (1 + .022 * ct); if (a.lift) { q.y = -a.lift * Math.pow(ct, .7); q.jump = 0; } q.flex = 2; }
          else if (e > a.c1) { v = seg(e, a.c1 + 120, a.ms); q.jump = hump(v); q.y = -.10 * hump(v); q.cell = 0; } else q.rot -= a.side * .03 * hump(seg(e, 0, 500));
        } else if (a.n === 'round') {   // mėgstamas skraidantis draugas pirma pakyla, tada nuskrenda virš kovotojo galvos, apsisuka ir grįžta tuo pačiu lanku - per veidą neskrenda
          var D = a.cx < 0 ? -1 : 1, tn = function (m) { return io(clamp((u - m) / .09 + .5)); }; q.X = a.cx * 1.05 * (io(seg(u, .10, .50)) - io(seg(u, .52, .92))); q.Y = -a.r * .85 * io(seg(u, 0, .34)) * io(seg(1 - u, 0, .34));
          q.turn = D > 0 ? 1 - 2 * tn(.51) + 2 * tn(.95) : 1 - 2 * tn(.05) + 2 * tn(.51); q.cell = 1; q.rot = D * (-.16 * hump(seg(u, 0, .32)) - .13 * hump(seg(u, .66, .96))); q.flex = 2.4; fx.push([sp === 'dragonling' || sp === 'phoenix' ? 'ember' : 'puff', u * 4 % 1, .14, .62]);
        }
        else if (a.n === 'hop' || a.n === 'cast') { v = a.n === 'cast' ? u : u * 2 % 1; q.jump = hump(v); q.y = -q.jump * (a.n === 'cast' ? .13 : u < .5 ? .10 : .05); q.sy *= v < .14 ? 1 - .10 * sin(v / .14 * PI) : 1 + .05 * q.jump; if (a.n === 'cast') { K *= 1 + .055 * q.jump; q.rot = -.05 * q.jump; } }
        else if (a.n === 'strike') { e = u < .22 ? -.10 * sin(u / .22 * PI / 2) : u < .42 ? -.10 + 1.10 * out3((u - .22) / .20) : u < .55 ? 1 : 1 - io((u - .55) / .45); q.off = .34 * e; q.jump = clamp(e * 1.2); q.y = -.06 * hump((u - .18) / .5); q.rot = .10 * e; q.sx *= 1 + .06 * clamp(e); q.sy *= u < .22 ? .94 : 1; }
        else if (a.n === 'hurt') { e = sin(clamp(u * 1.6) * PI * .5) * (1 - io(clamp((u - .45) / .55))); q.off = -.09 * e + .012 * sin(u * 44) * (1 - u); q.rot = -.13 * e; q.sy *= 1 - .07 * e; }
        else if (a.n === 'cheer') { v = u * 2 % 1; q.jump = hump(v); q.y = -.12 * q.jump; q.rot = .07 * sin(u * PI * 4); q.sy *= v < .16 ? 1 - .12 * sin(v / .16 * PI) : 1 + .05 * q.jump; }
        else if (a.n === 'guard') { e = u < .25 ? out3(u / .25) : u < .6 ? 1 : 1 - io((u - .6) / .4); if (sp === 'turtle' || sp === 'hedgehog') { if (e > .5) q.cell = 2; e *= .4; } q.sy *= 1 - .20 * e + (u > .75 ? .06 * sin((u - .75) / .25 * PI) : 0); q.sx *= 1 + .07 * e; }
      }
    }
    if (!sleep && q.cell === 0 && q.jump > .30) q.cell = 1;
    var lift = q.up - q.y - (q.Y || 0) * .4; if (!hang) shade(c, n, .5, (fly && !sleep ? .30 : .33) * (sleep ? 1.12 : 1) * (1 - Math.min(.5, lift * 1.6)), q.Y ? 0 : 1 - Math.min(.65, lift * 2.6));
    if (a && a.n === 'cast' && !sleep) { var uu = (t - a.t0) / a.ms; c.save(); c.globalAlpha = .55 * q.jump; c.fillStyle = cv.dataset.col; for (i = 0; i < 9; i++) { var g = i / 9 * 6.283 + uu, r = n * (.36 + .10 * uu); c.beginPath(); c.ellipse(n * .5 + Math.cos(g) * r, n * .52 + Math.sin(g) * r * .85, n * .012, n * .045 * q.jump + 1, g + 1.57, 0, 7); c.fill(); } c.restore(); }
    if (hang) { c.save(); c.fillStyle = pal().ink; slash(c, .20 * n, (FOOT - .772 * K) * n, .80 * n, (FOOT - .752 * K) * n, .030 * n, -.02 * n); slash(c, .62 * n, (FOOT - .758 * K) * n, .73 * n, (FOOT - .83 * K) * n, .014 * n, 0); c.restore(); }   // šakelė, ant kurios kabo
    fx.forEach(function (b) { if (b[0] === 'puff' || b[0] === 'ink') bits(c, n, b[0], b[1], b[2], b[3] - q.up + q.y); });
    // langelis keičiasi per 110 ms; uodega, ausys, sparnai ir čiuptuvai lankstosi
    if (cv._cell == null || cv._fade) { cv._cell = q.cell; cv._cellT = 0; } else if (cv._cell !== q.cell) { cv._cellP = cv._cell; cv._cell = q.cell; cv._cellT = t; }
    var mix = still || !cv._cellT ? 1 : clamp((t - cv._cellT) / 110), py = hang ? .754 * K : q.mid * K, soft = PSOFT[sp], put = function (cell, al) {
      var X = cell * w, src = f, sw = w, s = cv._sp ? cv._sp.x : 0; if (!still && soft && cell !== 2) { src = soft === 'arms' ? sway(f, X, 0, w, n, t + ph * 300, s, q.flex) : bend(f, X, 0, w, n, SOFT[soft === 'wing' && (air < .3 || cell === 3) ? 'tail' : soft], t + ph * 300, s, q.flex); X = 0; sw = n; }
      var one = function (v, a) { c.save(); c.globalAlpha = al * a; c.translate(n * .5, (FOOT - q.up + q.y - py) * n); c.rotate(hang && !still ? .045 * sin(t / 1500 + ph) : q.rot); c.translate(0, py * n); c.scale(K * q.sx * (2 - q.sy) * v, K * q.sy); c.drawImage(src, X, 0, sw, sw, -n * .5, -n * FOOT, n, n); c.restore(); };
      if (Math.abs(q.turn) < .995) flip(q.turn, one); else one(q.turn, 1);
    };
    if (!still && !sleep && (soft === 'tail' || sp === 'dragonling') && (Math.abs(q.turn) < .995 || cv._tw)) {   // ir jo uodegos galiukas apsisukant atsilieka: šereliai ir šešėliai
      var tw = follow(cv, Math.max(-1, Math.min(1, q.turn)), t); if (tw) { c.save(); c.translate(n * .5, (FOOT - q.up + q.y) * n); c.scale(K, K); c.translate(-n * .5, -FOOT * n); trailing(c, cv, f, n, t, tw, false, true); c.restore(); }
    }
    if (mix < 1) put(cv._cellP, 1 - mix * mix); put(q.cell, mix < 1 ? Math.min(1, .2 + mix * 1.4) : 1);
    fx.forEach(function (b) { if (b[0] !== 'puff' && b[0] !== 'ink') bits(c, n, b[0], b[1], b[2], b[3] - q.up + q.y); });
    if (sleep) zzz(c, n, hang ? .66 : .66, hang ? .70 : .52, t + 900, .9);
    return q;
  }

  // ---------- Kadrai: ramybėje užtenka 30, judesys - visu greičiu; dydžio ir matomumo klausiame tik jiems pasikeitus ----------
  var RO = window.ResizeObserver && new ResizeObserver(function (l) { l.forEach(function (e) { var c = e.target, w = Math.round(e.contentRect.width); if (w !== c._w) { c._w = w; c._done = false; } }); });
  var IO = window.IntersectionObserver && new IntersectionObserver(function (l) { l.forEach(function (e) { e.target._see = e.isIntersecting; }); }, { rootMargin: '300px' });
  function watch(cv) { cv._w = cv.clientWidth; cv._see = true; if (cv._kind) return; cv._kind = cv.classList.contains('ink-hero') ? 1 : cv.classList.contains('ink-pet') ? 2 : 3; if (cv._kind > 2) return; if (RO) RO.observe(cv); if (IO) IO.observe(cv); }
  var last = 0, live = document.getElementsByTagName('canvas');
  function loop(t) {
    requestAnimationFrame(loop);
    if (document.hidden) return;
    var calm = t - last < 31; if (!calm) last = t;
    for (var i = 0; i < live.length; i++) {
      var cv = live[i]; if (!cv._kind || !RO && !cv._done) watch(cv); if (cv._kind > 2 || !cv._see) continue;
      if (cv._done && !cv.closest('.lunge, .hero-jump')) continue; if (calm && !cv._act && !cv._mark && !cv._walk && !cv._fade && !cv._hearts && !cv._pat) continue;
      if (cv._kind === 2) drawPet(cv, t); else drawHero(cv, t);
    }
  }
  requestAnimationFrame(loop);
  addEventListener('resize', function () { document.querySelectorAll('canvas.ink-hero, canvas.ink-pet').forEach(function (c) { c._done = false; }); if (scene) A.scena(scene); });

  // ---------- Vieta: tas pats temos piešinys, kaip visoje svetainėje. Kalvos viršus piešinyje: gulsčiame - .80, stačiame (telefonui) - .67 aukščio ----------
  var scene = null;
  var born = 0;
  /** Kiekvienos vietos piešinio matai: plačiame - plotis su aukščiu ir kur stovima, tada tas pats telefono piešiniui; kalnuose telefone dar priartinama ir laikomasi kairio krašto, kad po kojomis būtų uola */
  var PLACE = {
    light: [1.890, .820, .599, .820], nature: [1.912, .815, .575, .815], mountains: [1.888, .775, .600, .785, 1.14, 0], sea: [1.905, .800, .583, .800], dunes: [1.899, .815, .589, .815], sakura: [1.910, .805, .577, .805], autumn: [1.873, .805, .615, .805],
    winter: [2, .800, .526, .735], dojo: [1.890, .800, .598, .800], dark: [1.893, .785, .595, .790], aurora: [1.918, .830, .570, .830], space: [1.869, .840, .619, .840], volcano: [1.871, .795, .617, .795]
  }, HOME_AX = { volcano: 0 };   // plačiame Dojo lange skydelis uždengtų kraterį, todėl vaizdas laikosi kairio krašto, o ugnikalnis pasislenka į dešinę
  A.vieta = function (th) { var tall = innerWidth <= innerHeight, id = PLACE[th] ? th : PLACE[document.body.dataset.theme] ? document.body.dataset.theme : 'light', p = PLACE[id]; return { th: id, tall: tall, ratio: p[tall ? 2 : 0], crest: p[tall ? 3 : 1], zoom: tall && p[4] || 1, ax: tall && p[5] != null ? p[5] : .5 }; };
  function frameOf(th, y, end, home) {   // kur lange atsiduria piešinys, kad žemė būtų y aukštyje; telefone žemiau jo tęsiasi žemės spalva (themes.css)
    var W = innerWidth, p = A.vieta(th), h = Math.ceil(Math.max(y / p.crest, p.tall ? 0 : (end - y) / (1 - p.crest), W / p.ratio) * p.zoom), w = Math.ceil(h * p.ratio), ax = home && !p.tall && HOME_AX[p.th] != null ? HOME_AX[p.th] : p.ax; return { th: p.th, tall: p.tall, w: w, h: h, x: Math.round((W - w) * ax), y: Math.round(y - p.crest * h) };
  }
  /** o: y - žemės aukštis, bottom - kur baigiasi laukas, foe - priešininko vieta (kovoje). A.kadras - matai gyvai aplinkai (game-vieta.js) */
  A.scena = function (o) {
    scene = o; var b = document.body, st = b.style; if (!o) { b.classList.remove('scena', 'scena-juda'); return 0; }
    if (!born) born = performance.now(); b.classList.toggle('scena-juda', performance.now() - born > 800);   // pirmą kartą - iškart į vietą
    var y = Math.round(o.y), end = o.bottom || innerHeight, me = frameOf('', y, end, !o.foe);
    st.setProperty('--sc-h', me.h + 'px'); st.setProperty('--sc-w', me.w + 'px'); st.setProperty('--sc-y', me.y + 'px'); st.setProperty('--sc-x', Math.round(me.x - (innerWidth - me.w) / 2) + 'px'); st.setProperty('--zeme', y + 'px'); b.classList.add('scena');
    A.kadras = { y: y, me: me, vs: !!o.foe, same: !!o.foe && o.foe === me.th, foe: o.foe && o.foe !== me.th && PLACE[o.foe] ? frameOf(o.foe, y, end) : null }; document.dispatchEvent(new Event('dojo-vieta')); return y;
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
