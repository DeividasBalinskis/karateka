/* Dojo išvaizda (nustatymas game_style = tusas): kovotojai ir gyvūnėliai - tušo piešiniai iš img/zaidimas/, ikonos - linijinės, vieta - temos piešinys.
   Pakeičia GameArt.hero / pet / icon / sceneUrl, todėl veikia visuose žaidimo puslapiuose. Čia gyvena ir visas judėjimas:
     A.hero(cfg, o), A.pet(rūšis, spalva)      piešiniai (canvas); ramiai juda patys
     A.state(elementas, būsena)                '' | eina | treniruote | meditacija | sit | miegas - visiems kovotojams ir gyvūnėliams viduje
     A.act(elementas, judesys, {to, hold, res})  punch | mawashi | yoko | sweep | block | hit | dodge | win → {hit, end, at}: kada smūgis pasiekia, kada viskas baigta (ms) ir smūgio vieta ginančio langelyje.
                                               Smūgis: staigus šuolis, akimirka įtampos, kirtis (A.SMUGIS - trukmės). res - tikras rezultatas (hit | crit | block | miss): nuo bloko puolantis atšoka, pro šalį - persveria
     A.land(elementas)                         smūgis pasiekia dabar (kad piešinys ir rezultatas niekada neišsiskirtų)
     A.mark(elementas, vieta, rezultatas, ms, at)  hit, crit - šiltas pliūpsnis ir paraudusi vieta (galva | krutine | pilvas | kojos); block - vėsus lankas prieš dilbį, kūnas nenudažomas
     A.zones(elementas)                        kur piešinyje yra kūno vietos: {galva: [x, y, rx, ry], …}
     A.petAct(elementas, judesys)              hop | cast | strike | hurt | cheer | guard → {hit, end}
     A.petSize(rūšis)                          kiek kartų didesnio piešinio reikia (skraidantiems - oras po jais)
     A.friends(kovotojas, gyvūnėlis)           trumpas bendras džiaugsmas: abu pašoka, tarp jų pakyla širdelės
     A.scena({y, bottom})                      pastumia foną taip, kad kalva būtų y aukštyje (px nuo lango viršaus); grąžina tikrą y
   Kovotojo lapas: 8 pozos (4 x 2), diržas - atskiras sluoksnis „-d“, nudažomas vaiko tikro diržo spalva. Poilsis ir žingsniai - „-r“, glostymas - „-g“. Nauji: tools/zaidimo-stilius/kirpti-narsykleje.js.
   Naujam kovotojui: vardas app/game.php GAME_INK, draugas GT_FAVORITE; čia - HTAIL (kas minkšta) ir, jei uodega ilga, TAILS (jos linija ir kirpimas). Diržo aukštis ir smūgio vieta randami iš piešinio. */
(function () {
  'use strict';
  var A = window.GameArt;
  if (!A) return;
  var px = { hero: A.hero, pet: A.pet, icon: A.icon, scene: A.sceneUrl, face: A.face };
  var cat = function () { return (window.GAME && GAME.catalog) || {}; };
  var night = function () { return document.body.classList.contains('theme-dark'); };
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Išimtas kovotojas (app/game.php GAME_INK_RETIRED, K10 Vabalas) piešiamas kaip pradinis - išsaugotas pasirinkimas nekeičiamas
  var inkId = function (sp) { return (cat().ink || {})[sp] ? sp : (cat().retired || {})[sp] || ''; };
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
  var RIM = {};   // kiek ta šviesa ryški: tamsiam kimono - visa, baltam - vos vos (ant storo juodo kontūro ji virstų rudomis dėmėmis)
  function rimOf(cv) {
    var sp = cv._id.split('-')[0]; if (RIM[sp]) return RIM[sp]; var x = canvas(40).getContext('2d', { willReadFrequently: true }), w = cv.width / 4, d, s = 0, m = 0, p; x.drawImage(cv, 0, 0, w, w, 0, 0, 40, 40); d = x.getImageData(12, 25, 15, 8).data;   // kelnių audinys žemiau diržo
    for (p = 0; p < d.length; p += 4) if (d[p + 3] > 200) { s += d[p] * .3 + d[p + 1] * .59 + d[p + 2] * .11; m++; } return (RIM[sp] = .06 + .56 * clamp((.46 - (m ? s / m / 255 : 1)) / .12));
  }
  function rim(cv, th) {
    var L = LIGHT[th]; if (!L) return; var w = cv.width, h = cv.height, q = w / 2400, t = document.createElement('canvas'), x; t.width = w; t.height = h; x = t.getContext('2d'); x.drawImage(cv, 0, 0);
    x.globalCompositeOperation = 'destination-out'; [[5, .42], [11, .45], [19, .5], [28, 1]].forEach(function (s) { x.globalAlpha = s[1]; x.drawImage(cv, -L[1] * s[0] * q, s[0] * q * .65); });   // kuo giliau, tuo silpniau
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-in'; x.fillStyle = L[0]; x.fillRect(0, 0, w, h); var c = cv.getContext('2d'); c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = rimOf(cv); c.drawImage(t, 0, 0); c.restore();
    var a = HAZE[th], s = w / 4, y, g; if (!a) return; c.save(); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = .10; c.fillStyle = a[0]; c.fillRect(0, 0, w, h); c.globalAlpha = 1;
    for (y = 0; y < h; y += s) { g = c.createLinearGradient(0, y + .52 * s, 0, y + .95 * s); g.addColorStop(0, a[1] + '00'); g.addColorStop(1, a[1] + '3D'); c.fillStyle = g; c.fillRect(0, y + .52 * s, w, .48 * s); } c.restore();
  }
  // Vietos oras: juodas kontūras ir balti audiniai truputį pakrypsta į piešinio šešėlių spalvą, prie kojų - į žemės. Taip kovotojas gyvena vietoje, o ne užklijuotas ant jos. [šešėlis, žemė]
  var HAZE = { light: ['#8E7F9E', '#C9A46A'], nature: ['#4F7A5A', '#6E8F4A'], mountains: ['#6A63A8', '#8E82C4'], sea: ['#3F7FA0', '#7FC4D0'], dunes: ['#A0603C', '#D89A58'], sakura: ['#8A5E9A', '#C58AA8'], autumn: ['#8A4E38', '#B9743E'], winter: ['#4B5C9E', '#7C86C4'], dojo: ['#5A2E38', '#7A4038'], dark: ['#27376A', '#3C4F84'], aurora: ['#1F5474', '#2F8A80'], space: ['#3B3484', '#5A4CA8'], volcano: ['#6A2C34', '#A8442C'] };
  function fig(name, col, at) {   // piešinys + nudažyta dalis; at - kieno vietos šviesa (be jos - savo)
    var mine = document.body.dataset.theme; if (lit !== mine) { lit = mine; FIG = {}; PART = {}; PN = 0; }
    var glow = /^veikejai\/[a-z0-9]+(-[rg])?$/.test(name) ? at || mine : '', key = name + col + glow; if (FIG[key]) return FIG[key];
    var a = img(name), d = img(name + '-d'); if (!a || !d) return null;
    var w = a.naturalWidth, h = a.naturalHeight, cv = document.createElement('canvas'), t = document.createElement('canvas'); cv.width = t.width = w; cv.height = t.height = h;
    var x = t.getContext('2d'); x.drawImage(d, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = col; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-in'; x.drawImage(d, 0, 0);
    var c = cv.getContext('2d'); c.drawImage(a, 0, 0); c.drawImage(t, 0, 0); FIG[name + col + '|d'] = t; cv._id = name.split('/')[1]; if (/^veikejai\/[a-z0-9]+(-[rg])?$/.test(name)) cv._tie = ties(d); if (glow) rim(cv, glow);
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
  var waist = function (f, p) { var w = WAISTS[f._id]; if (w) return w[p]; w = f._tie; return /-g$/.test(f._id) ? undefined : /-r$/.test(f._id) ? p > 2 && w ? w[p] : undefined : WAIST[p] && (w ? w[p] : WAIST[p]); };
  /** Diržo apačia kiekvienoje lapo pozoje - iš paties diržo sluoksnio, todėl naujam kovotojui nieko rašyti nereikia: juosta per liemenį plati, žemiau jos kabo tik siauri galai */
  function ties(d) {
    var m = 120, w = d.width / 4, x = canvas(m).getContext('2d', { willReadFrequently: true }), o = {}, p, i, j, n, q, top, most;
    for (p = 1; p <= d.height / w * 4; p++) {
      x.clearRect(0, 0, m, m); x.drawImage(d, ((p - 1) % 4) * w, ((p - 1) >> 2) * w, w, w, 0, 0, m, m); q = x.getImageData(0, 0, m, m).data; n = [];
      for (i = 0; i < m; i++) for (n[i] = j = 0; j < m; j++) if (q[(i * m + j) * 4 + 3] > 110) n[i]++;
      most = Math.max(1, Math.max.apply(null, n) * .45); for (top = 0; top < m - 1 && n[top] < most; top++); most = Math.max.apply(null, n.slice(top, top + 7)) * .6;
      for (i = top; i < top + 9 && (n[i] >= most || i < top + 4 && n[i + 1] >= most); i++); o[p] = i / m + .012;
      for (var sx = 0, sn = 0, y = top; y < i; y++) for (j = 0; j < m; j++) if (q[(y * m + j) * 4 + 3] > 110) { sx += j; sn++; } o['x' + p] = sn ? sx / sn / m : HIP;   // ir diržo vidurys
    }
    return o;
  }
  /** Kūno vietos konkretaus kovotojo pozoje [x, y, rx, ry] - išmatuotos iš piešinio: galva - viršutinė stora dalis (ragai, ausys ir ūsai nesiskaito), pilvas - ties diržu, krūtinė - tarp jų. Taip ženklas visada ant kūno, ne šalia */
  function zones(f, p) {
    var Z = f._zn || (f._zn = {}); if (Z[p]) return Z[p]; var m = 120, w = f.width / 4, x = canvas(m).getContext('2d', { willReadFrequently: true }), d, i, j, run, best, end = 0, top = -1, sx = 0, sy = 0, sn = 0, base = ZONE[p] || ZONE[1], T = f._tie || {}, b = T[p] || .60, bx = T['x' + p] || HIP;
    x.drawImage(f, ((p - 1) % 4) * w, ((p - 1) >> 2) * w, w, w, 0, 0, m, m); d = x.getImageData(0, 0, m, m).data;
    for (i = 0; i < m * .6 && (top < 0 || i < top + m * .15); i++) {
      for (run = best = j = 0; j <= m; j++) if (j < m && d[(i * m + j) * 4 + 3] > 150) run++; else { if (run > best) { best = run; end = j; } run = 0; }
      if (top < 0 && best >= m * .065) top = i; if (top >= 0) { sx += (end - best / 2) * best; sy += i * best; sn += best; }
    }
    var hx = sn ? sx / sn / m : base.galva[0], hy = sn ? sy / sn / m : base.galva[1];
    return (Z[p] = { galva: [hx, hy, .115, .095], krutine: [(hx + bx) / 2, hy + (b - hy) * .54, .125, .085], pilvas: [bx, b - .035, .115, .075], kojos: base.kojos });
  }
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
  // Smūgis: staigus šuolis prie pat priešininko, akimirka įtampos (beveik nejuda), kirtis, rezultatas, ramus grįžimas. Rezultatą (res) duoda serveris - nuo jo priklauso ir puolančio, ir ginančio kūnas
  var T_UP = 105, T_WAIT = 150, T_GO = 50, T_BACK = 230; A.SMUGIS = { up: T_UP, wait: T_WAIT, go: T_GO, hold: still ? 700 : 250, back: T_BACK };
  // Jei kurio lapo figūra per maža ar stovi ne per vidurį: BIG - kiek stambinti, OFF - pastumti (langelio dalimis). Nuo 2026-12-16 tai padaro kirptuvas, todėl tuščia
  var BIG = {}, OFF = {};
  var big = function (f) { return BIG[f._id] || 1; }, off = function (f, p) { var o = OFF[f._id]; return o && o[p] || 0; };
  function cvOf(host, cls) { return !host ? null : host.matches && host.matches('canvas') ? host : host.querySelector(cls); }
  function reach(cv, pose) {   // kiek toli į dešinę siekia poza (langelio dalimi) - iš paties piešinio
    var f = sheet(cv, ''), k = cv.dataset.ink + pose; if (!f) return .78; if (REACH[k]) return REACH[k];
    var c = document.createElement('canvas'), n = c.width = c.height = 100, x = c.getContext('2d', { willReadFrequently: true }), w = f.width / 4, i = pose - 1, m = 0; x.drawImage(f, (i % 4) * w, (i >> 2) * w, w, w, 0, 0, n, n);
    var d = x.getImageData(0, 0, n, n).data; for (var p = 3; p < d.length; p += 4) if (d[p] > 120) m = Math.max(m, (p >> 2) % n); return (REACH[k] = HIP + ((m + 1) / n + off(f, pose) - HIP) * big(f));
  }
  var REACH = {}, BANDS = { punch: [.26, .52], mawashi: [.08, .42], yoko: [.38, .64], sweep: [.80, .95] };
  /** Kur atsiduria kumštis ar pėda [x, y]: toliausiai siekiantis taškas to smūgio aukštyje - iš paties piešinio (priekinė koja ar kelis nesimaišo) */
  function spot(cv, name) {
    var f = sheet(cv, ''), k = cv.dataset.ink + '*' + name, b = BANDS[name]; if (!f) return [.78, HITY[name]]; if (REACH[k]) return REACH[k];
    var n = 150, x = canvas(n).getContext('2d', { willReadFrequently: true }), w = f.width / 4, i = POSE[name] - 1, m = 0, sy = 0, sn = 0, a = Math.round(b[0] * n), z = Math.round(b[1] * n), X, Y; x.drawImage(f, (i % 4) * w, (i >> 2) * w, w, w, 0, 0, n, n); var d = x.getImageData(0, 0, n, n).data;
    for (Y = a; Y < z; Y++) for (X = n - 1; X > m; X--) if (d[(Y * n + X) * 4 + 3] > 120) { m = X; break; }
    for (Y = a; Y < z; Y++) for (X = m - 4; X <= m; X++) if (d[(Y * n + X) * 4 + 3] > 120) { sy += Y; sn++; }
    return (REACH[k] = [(m + 1) / n, sn ? sy / sn / n : HITY[name]]);
  }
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
      var sat = unpet(cv);   // R12: tikras būsenos keitimas nutraukia glostymą; K25, nutrauktas sėdint, medituoti pradeda iškart nuo M (ne atsisėsdamas iš stovėsenos)
      cv._was = was || ''; cv._st = name; cv._fade = still || was == null ? 0 : now(); cv._act = cv._walk = null; cv._next = 0; cv._st0 = sat && (name === 'meditacija' || name === 'sit') ? 0 : now(); cv._done = false;
    });
    document.dispatchEvent(new Event('dojo-busena'));   // Dojo: miegoti - ant lovos, medituoti - ant pagalvės (layout())
  };

  A.act = function (host, name, o) {
    var cv = cvOf(host, 'canvas.ink-hero'); o = o || {}; name = ALIAS[name] || name; if (!cv || !POSE[name] && name !== 'dodge') return { hit: 0, end: 0 };
    unpet(cv);   // R12: rankinis smūgis ar kitas judesys svarbesnis už glostymą (treniruotės ritmas glostant nesmūgiuoja - rHero)
    var st = stOf(cv), sit = seated(st) || st === 'miegas', strike = !!HITY[name], hold = o.hold == null ? (sit ? 420 : 700) : o.hold, step = 0, at = null;
    // R12: o.quick - paspartinta kova: trumpesnė įtampa, judesys visas
    var up = sit ? (name === 'hit' ? 40 : 200) : strike ? T_UP : name === 'win' ? 160 : name === 'lose' ? 260 : 0, wait = strike && !sit ? (o.quick ? 40 : T_WAIT) : 0, go = sit ? 140 : strike ? T_GO : name === 'hit' ? 40 : name === 'dodge' ? 110 : 90;
    if (strike && o.to && !sit && A.spirits) {
      var target = cvOf(o.to, 'canvas.ink-hero') || o.to, fromBox = cv.getBoundingClientRect(), toBox = target.getBoundingClientRect();
      var distance = toBox.left + toBox.width / 2 - (target._tx || 0) - fromBox.left - fromBox.width / 2 + (cv._tx || 0);
      var gap = (innerWidth <= 600 ? .182 : .24) + (o.res === 'miss' ? .06 : 0);
      // A landed hit reaches the opponent's tunic. Blocks and misses
      // retain their extra clearance for raised hands and evasion.
      var clean = target.closest('.gl-f') && (o.res === 'hit' || o.res === 'crit');
      var edge = (target._spContact || .08) + (name === 'mawashi' ? .025 : 0);
      var spacing = clean ? A.spirits.reachZone() * fromBox.width + edge * toBox.width : gap * (toBox.width + fromBox.width);
      step = Math.sign(distance) * Math.max(0, Math.abs(distance) - spacing);
      at = [clean ? .5 + edge : .72, (A.spirits.zones[GOAL[name]] || A.spirits.zones.krutine)[1]];
    } else if (strike && o.to && !sit) {   // prieina tiek, kad smūgis pasiektų priešininką: kūną, o užblokuotas - pakeltą dilbį. Nebaigto judesio poslinkis neįskaitomas - matuojama nuo savos vietos
      var tc = cvOf(o.to, 'canvas.ink-hero') || o.to, home = function (q) { var r = q.getBoundingClientRect(), m = (q._tx || 0) * (q._w ? r.width / q._w : 1); return { left: r.left - m, right: r.right - m, width: r.width }; }, a = home(cv), b = home(tc), right = b.left + b.width / 2 > a.left + a.width / 2;
      var tR = isR(tc), rb = tR && rbox(tc), far = isR(cv) ? rspot(cv, name) : spot(cv, name), body = tR ? null : sheet(tc, ''), z = (tR ? rzones(tc) || ZONE[1] : body ? zones(body, 1) : ZONE[1])[GOAL[name]], low = name === 'sweep', kb = o.res === 'block';
      var goal = rb ? rb[2] + (kb ? .015 : o.res === 'miss' ? -.07 : -.035) : kb ? (low ? .70 : .585) : z[0] + (low ? .16 : z[2] * (o.res === 'miss' ? .95 : .55)), tip = right ? a.left + far[0] * a.width : a.right - far[0] * a.width, aim = right ? b.right - goal * b.width : b.left + goal * b.width;   // nauji piešiniai nesilieja: smūgis pasiekia priešininko priekį
      step = Math.max(0, right ? aim - tip : tip - aim) * (right ? 1 : -1); at = rb ? [kb ? rb[2] + .01 : Math.max(z[0], rb[2] - .06), z[1]] : [goal, kb ? (low ? .80 : Math.max(.34, Math.min(.46, far[1]))) : low ? far[1] : Math.max(z[1] - .05, Math.min(z[1] + .05, far[1]))];   // blokas sugauna ties dilbiu, pataikyta - prie tos kūno vietos, net jei priešininkas aukštesnis
    }
    cv._act = { n: name, t0: now(), up: up, wait: wait, go: go, hold: hold, back: T_BACK, step: step, strike: strike, sit: sit, res: o.res || '', x0: still ? 0 : cv._tx || 0 }; cv._walk = cv._mark = null; cv._done = false;
    if (still) { cv._act.up = cv._act.wait = 0; cv._act.go = 1; cv._act.back = 1; }
    var hit = cv._act.up + cv._act.wait + cv._act.go; return { hit: hit, end: hit + hold + cv._act.back, at: at };   // at - smūgio vieta ginančio langelyje (A.mark)
  };
  /** Smūgis pasiekia dabar: jei žiūrovas paspartino ar laikmatis suvėlavo, piešinys ir rezultatas vis tiek sutampa */
  A.land = function (host) { var cv = cvOf(host, 'canvas.ink-hero'), a = cv && cv._act; if (a && a.strike) {
    // Contact can run after the browser samples this frame's timestamp.
    a.landedAt = now();
    a.t0 = a.landedAt - (a.up + a.wait + a.go);
  } };
  A.mark = function (host, zone, kind, ms, at) { var cv = cvOf(host, 'canvas.ink-hero'); if (cv) { cv._mark = { z: zone, k: kind || 'hit', t0: now(), ms: ms || 1100, at: at || null }; cv._done = false; } };
  /** Kur piešinyje yra stovinčio kovotojo kūno vietos: {galva: [x, y, rx, ry], …} piešinio dalimis (kad nušviestų tai, ką dengia blokas). null - piešinys dar kraunasi */
  A.zones = function (host) { var cv = cvOf(host, 'canvas.ink-hero'), R = cv && rhero(cv); if (R === null) return null; if (R) return rzones(cv); var f = cv && sheet(cv, ''); return f ? zones(f, 1) : null; };
  /** Kur drobėje stovinčio kovotojo piešinys: [kairė, viršus, dešinė, apačia] drobės dalimis (tik naujiems piešiniams; null - kraunasi arba senas) */
  A.box = function (host) { var cv = cvOf(host, 'canvas.ink-hero'), R = cv && rhero(cv); return R ? rbox(cv) : null; };
  var PMS = { hop: [620, 150], cast: [900, 450], strike: [560, 210], hurt: [600, 60], cheer: [980, 200], guard: [760, 200], way: [2000, 400], round: [2800, 1400] };   // gyvūnėlio judesiai: trukmė ir kada „pataiko“; way - savas būdas (WAY), round - apskrenda kovotoją
  A.petAct = function (host, name) {
    var cv = cvOf(host, 'canvas.ink-pet'), m = PMS[name] ? name : 'hop'; if (!cv) return { hit: 0, end: 0 }; if (cv._act && cv._act.n === 'pat') return { hit: 0, end: 0 };
    if (!A.spirits && (m === 'way' || m === 'hop') && rigged(cv.dataset.petPic)) return { hit: 0, end: 0 };   // v2.25: tikri gyvūnėliai juda savo sąnariais - be bendrų šuoliukų ir WAY; kovos judesiai lieka
    var w = WAY[cv.dataset.petPic], ms = m === 'way' && w ? w[0] : PMS[m][0]; cv._act = { n: m === 'way' && !w ? 'hop' : m, t0: now(), ms: ms }; cv._walk = null; cv._done = false; return { hit: PMS[m][1], end: ms };
  };
  /** Kovotojas ir jo mėgstamas gyvūnėlis: abu pašoka, tarp jų pakyla dvi trys tušo širdelės */
  A.friends = function (heroHost, petHost) {
    var h = cvOf(heroHost, 'canvas.ink-hero'), p = cvOf(petHost, 'canvas.ink-pet'); if (!h || h._pat || h._rpat || h._cut && now() < h._cut) return { hit: 0, end: 0 };   // R12: nutrauktas glostymas - be vėlesnio bendro džiaugsmo
    var a = h.getBoundingClientRect(), b = p && p.getBoundingClientRect(), left = !b || (b.left + b.width / 2 < a.left + a.width * .5), s = stOf(h), glide = p && !still && s === '' && (GLIDE[p.dataset.petPic] || flies(p.dataset.petPic));
    if (dirOf(h) < 0) left = !left; h._hearts = { t0: now() + (glide ? 1500 : 0), x: left ? .13 : .80, y: s === 'miegas' ? .74 : .50 }; h._done = false;   // miegančių galvos žemai - ir širdelės žemiau
    // v2.25: namie kovotojas pats nepašoka ir nepakelia rankų - džiaugiasi gyvūnėlis, tarp jų - širdelės
    if (glide) { p._act = { n: 'round', t0: now(), ms: PMS.round[0], cx: (a.left + a.width * .5 - b.left - b.width * .5) / (b.width || 1) + (p._tx || 0) / (p._w || 1), r: a.width / (b.width || 1) }; p._walk = null; p._done = false; return { hit: 1500, end: 3000 }; }
    if (p) A.petAct(p, 'cheer'); return { hit: 250, end: 1500 };
  };

  var COL = { hit: '#D4232B' };
  var tmp = document.createElement('canvas');
  function cell(c, f, pose, n, al) { var w = f.width / 4, i = pose - 1; if (al <= 0) return; c.globalAlpha = al; c.drawImage(f, (i % 4) * w, (i >> 2) * w, w, w, off(f, pose) * n, 0, n, n); c.globalAlpha = 1; }
  /** Pataikė: trumpas šiltas teptuko pliūpsnis smūgio vietoje (apie 0,3 s) - dantytas tušo potėpis, raudona, oranžinė, įkaitęs vidurys ir keli lašai. s - dydis */
  function splash(c, n, x, y, e, s, seed) {
    var k = still ? .95 : e < 30 ? .6 + .4 * e / 30 : 1 - (e - 30) / 280, g = still ? 1 : .60 + .40 * out3(clamp(e / 80)), i; if (k <= 0) return;
    var star = function (R, col) { c.fillStyle = col; c.beginPath(); for (i = 0; i < 24; i++) { var v = Math.abs(sin(i * 5.3 + seed * 2.1)), a = i / 24 * 6.283 + .09 * sin(i * 3.1 + seed), r = n * s * R * g * (i % 2 ? .42 + .10 * v : .68 + .42 * v); c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * 1.12, sin(a) * r); } c.closePath(); c.fill(); };
    c.save(); c.translate(x, y); c.globalAlpha = Math.min(1, k * 1.7); star(.132, INK); star(.114, '#D8322A'); star(.078, '#FF9433'); star(.042, '#FFF1CF');
    for (i = 0; i < 6; i++) { var b = i * 1.047 + seed, d = n * s * (.125 + .030 * (i % 3)) * (still ? 1 : .7 + .5 * out3(clamp(e / 200))); c.fillStyle = i % 2 ? INK : '#D8322A'; c.beginPath(); c.arc(Math.cos(b) * d * 1.12, sin(b) * d, n * s * (.0050 + .0028 * (i % 3)), 0, 7); c.fill(); }
    c.restore();
  }
  /** Užblokavo: vėsus teptuko lankas prieš pakeltą dilbį sugauna smūgį, nuo jo atšoka keli brūkšneliai. Kūnas nenudažomas - jis nenukentėjo */
  function shield(c, n, x, y, e, ms, s) {
    var k = still ? 1 : 1 - clamp((e - 190) / Math.max(1, ms - 190)), g = still ? 1 : .80 + .20 * out3(clamp(e / 90)), r = n * .158 * s * g, i, a, q = still ? .5 : out3(clamp(e / 200)); if (k <= 0) return;
    // pusmėnulis: galai smailūs, vidurys storas, kraštas nelygus - kaip vienas teptuko mostas; už jo - du sausi šereliai
    var moon = function (R, w, from, to, col) { var A = [], B = [], j, u, t; for (j = 0; j <= 30; j++) { u = j / 30; a = from + (to - from) * u; t = Math.pow(Math.max(0, sin(PI * u)), .75) * w * n * s * (1 + .13 * sin(j * 1.9) * sin(j * .7)); A.push([Math.cos(a) * (R + t * .6), sin(a) * (R * 1.14 + t * .6)]); B.push([Math.cos(a) * (R - t * .4), sin(a) * (R * 1.14 - t * .4)]); } c.fillStyle = col; route(c, A.concat(B.reverse())); c.fill(); };
    c.save(); c.translate(x - n * .120 * s, y); c.globalAlpha = Math.min(1, k * 1.5); moon(r, .050, -1.26, 1.26, INK); moon(r * 1.004, .036, -1.18, 1.16, '#2E9CC9'); moon(r * 1.012, .013, -.94, .70, '#E8F9FF'); moon(r * 1.20, .009, -.80, .30, INK); moon(r * 1.27, .007, -.25, .84, '#2E9CC9');
    for (i = 0; i < 5; i++) { a = -.80 + i * .40; var d0 = r * (1.34 + .26 * q), d1 = d0 + r * (.26 - .05 * Math.abs(i - 2)), nx = -sin(a) * n * .0062 * s, ny = Math.cos(a) * n * .0062 * s; c.fillStyle = i % 2 ? '#BFEAF8' : '#2E9CC9'; route(c, [[Math.cos(a) * d0 + nx, sin(a) * d0 * 1.1 + ny], [Math.cos(a) * d1, sin(a) * d1 * 1.1], [Math.cos(a) * d0 - nx, sin(a) * d0 * 1.1 - ny]]); c.fill(); }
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
    wing: { x: .46, ky: [0, .50, .70, .90], kv: [1, 1, .35, 0], a: .050, w: 96 },
    // Kovotojai be uodegos: juda tik tai, ką jie turi - sparnas, plaukai, ūsai, plunksnos, ausys
    sparnas: { x: .35, ky: [0, .12, .33, .66, .78], kv: [1.2, 1.8, 1.3, .3, 0], a: .013, w: 720 },
    plaukai: { x: .36, ky: [0, .12, .40, .52], kv: [1.2, 1.8, .6, 0], a: .014, w: 660 },
    usai: { x: .41, ky: [0, .14, .30, .40, .62, .74], kv: [2.4, 1.9, .5, .2, .9, 0], a: .014, w: 520 },
    kuokstas: { x: .30, ky: [0, .52, .58, .68, .74], kv: [0, 0, 1.5, 1.2, 0], a: .014, w: 460 },   // trumpa uodegytė
    spygliai: { x: .36, ky: [0, .14, .42, .52], kv: [.8, 1, .5, 0], a: .008, w: 520 },
    ausys: { x: .42, ky: [0, .14, .34, .43], kv: [1.7, 2.1, .4, 0], a: .014, w: 740 },
    dygliai: { x: .52, ky: [0, .22, .74, .86], kv: [.5, .7, .4, 0], a: .007, w: 420 }
  };
  // Kas kieno lankstu (lokys, vėžlys ir panda lankstomų dalių neturi - jiems nieko ir nepridedama)
  var HTAIL = { icedragon: 'uodega', kitsune: 'uodega', kitsune9: 'uodega', swolf: 'uodega', moonwolf: 'uodega', scat: 'uodega', gdragon: 'uodega', wdragon: 'uodega', shark: 'uodega', tree: 'uodega', lava: 'uodega', ram: 'uodega', phoenix: 'uodega', crane: 'uodega', kangaroo: 'uodega', weasel: 'ausys', deer: 'kuokstas', ghost: 'sparnas', oni: 'plaukai', frog: 'plaukai', moth: 'usai', hedgehog: 'spygliai' },
    PSOFT = { dragonling: 'wing', bat: 'wing', owlet: 'wing', phoenix: 'wing', foxcub: 'tail', clouddragon: 'tail', kitten: 'tail', puppy: 'tail', squirrel: 'tail', axolotl: 'tail', tanuki: 'tail', bunny: 'ears', hedgehog: 'dygliai', jellyfish: 'arms', octopus: 'arms' };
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
      'icedragon-r4': [[10, 333], [115, 333], [124, 364], [150, 364], [165, 385], [182, 400], [176, 420], [152, 456], [132, 488], [100, 502], [10, 502]], 'icedragon-g1': [[10, 272], [140, 272], [150, 308], [160, 335], [160, 390], [178, 398], [186, 400], [178, 440], [172, 468], [140, 496], [10, 496]] } },
    shark: { w: .036, col: ['#14121A', '#10B9C6', '#F4E6DA'], line: [[200, 372], [175, 388], [150, 404], [125, 418], [100, 427], [75, 426], [53, 411], [38, 388], [34, 362], [42, 340], [56, 322], [72, 308], [90, 296]], cut: {
      shark1: [[4, 278], [130, 278], [130, 345], [140, 372], [165, 362], [206, 350], [203, 362], [192, 380], [180, 393], [165, 408], [150, 426], [136, 444], [118, 460], [4, 460]], 'shark-r3': [[2, 225], [128, 225], [130, 248], [112, 262], [100, 300], [112, 340], [124, 352], [150, 350], [168, 346], [185, 335], [200, 316], [204, 314], [195, 335], [180, 352], [165, 375], [150, 400], [140, 410], [118, 425], [2, 425]],
      'shark-r4': [[2, 270], [120, 270], [124, 288], [108, 296], [106, 330], [112, 360], [118, 380], [150, 366], [172, 350], [185, 344], [184, 356], [176, 368], [165, 388], [152, 412], [138, 430], [118, 452], [2, 456]], 'shark-g1': [[20, 222], [158, 222], [158, 238], [135, 255], [122, 295], [112, 340], [116, 366], [140, 374], [165, 377], [168, 380], [160, 400], [154, 425], [140, 436], [20, 436]] } },
    scat: { w: .036, col: ['#14121A', '#F5932B', '#FFD9A8'], line: [[152, 392], [136, 404], [116, 412], [96, 411], [78, 400], [66, 380], [66, 358], [76, 338], [94, 324], [116, 318], [128, 320]], cut: {
      scat1: [[30, 300], [142, 300], [142, 335], [112, 350], [100, 365], [108, 384], [122, 391], [140, 388], [158, 387], [148, 400], [136, 414], [124, 427], [112, 442], [30, 446]], 'scat-r3': [[18, 280], [132, 280], [132, 318], [104, 336], [88, 350], [94, 368], [108, 380], [128, 381], [146, 374], [168, 377], [170, 386], [162, 398], [152, 410], [138, 420], [118, 430], [18, 430]],
      'scat-r4': [[26, 312], [130, 312], [130, 352], [104, 364], [90, 378], [94, 394], [108, 405], [126, 407], [150, 399], [170, 387], [188, 385], [188, 394], [178, 408], [166, 422], [152, 436], [136, 452], [26, 458]], 'scat-g1': [[48, 285], [136, 285], [140, 300], [139, 318], [118, 336], [110, 352], [114, 368], [128, 379], [144, 382], [152, 390], [166, 393], [180, 393], [174, 410], [168, 426], [150, 434], [48, 436]] } },
    lava: { w: .042, col: ['#14121A', '#FF8A1F', '#8C7C8E'], line: [[150, 368], [128, 380], [108, 392], [88, 398], [66, 392], [48, 374], [42, 352], [48, 330], [62, 312], [82, 301], [97, 297]], cut: {
      lava1: [[3, 285], [110, 285], [110, 310], [90, 340], [100, 352], [125, 344], [150, 346], [172, 350], [160, 358], [146, 366], [134, 380], [122, 394], [112, 408], [106, 422], [100, 432], [90, 446], [3, 446]], 'lava-r3': [[2, 265], [108, 265], [108, 290], [80, 318], [84, 330], [105, 336], [117, 344], [130, 350], [150, 352], [160, 350], [152, 364], [146, 378], [146, 392], [138, 402], [124, 416], [110, 432], [85, 438], [2, 438]],
      'lava-r4': [[2, 290], [100, 290], [100, 310], [74, 335], [80, 354], [100, 364], [112, 357], [135, 366], [140, 376], [148, 388], [142, 400], [128, 414], [114, 426], [104, 438], [98, 454], [2, 454]], 'lava-g1': [[28, 262], [124, 262], [122, 276], [112, 300], [108, 328], [122, 340], [140, 352], [146, 372], [152, 384], [166, 386], [172, 392], [164, 406], [157, 424], [152, 440], [130, 452], [28, 452]] } },
    kangaroo: { w: .030, col: ['#14121A', '#D9542F', '#F3DCC2'], line: [[168, 392], [152, 414], [136, 436], [118, 456], [96, 470], [74, 476], [52, 472], [32, 460], [16, 445]], cut: {
      kangaroo1: [[3, 430], [100, 430], [130, 395], [160, 370], [178, 374], [172, 384], [160, 396], [156, 412], [155, 428], [146, 436], [134, 447], [126, 462], [120, 480], [126, 490], [120, 502], [3, 502]], 'kangaroo-r3': [[35, 322], [112, 322], [112, 340], [92, 365], [92, 390], [104, 404], [125, 409], [152, 398], [172, 385], [186, 384], [188, 394], [178, 412], [168, 428], [155, 438], [142, 448], [134, 462], [120, 474], [35, 474]],
      'kangaroo-r4': [[36, 342], [110, 342], [110, 360], [92, 384], [92, 402], [104, 420], [125, 424], [150, 416], [176, 396], [190, 386], [196, 390], [190, 408], [180, 428], [168, 438], [156, 450], [146, 466], [140, 480], [36, 484]], 'kangaroo-g1': [[55, 315], [128, 315], [128, 334], [108, 360], [104, 385], [116, 402], [135, 406], [158, 400], [172, 404], [184, 404], [184, 424], [174, 440], [168, 458], [162, 472], [55, 474]] } },
    moonwolf: { w: .010, col: ['#14121A', '#8F6FD0', '#C9B6F0'], line: [[172, 399], [150, 400], [130, 402], [112, 411], [98, 426], [92, 444], [97, 459], [106, 467], [114, 472]], cut: {
      moonwolf1: [[80, 385], [140, 385], [150, 392], [172, 396], [168, 404], [140, 404], [120, 410], [108, 425], [106, 450], [125, 470], [120, 480], [80, 480]], 'moonwolf-r3': [[30, 345], [136, 345], [138, 356], [146, 362], [146, 366], [125, 366], [95, 372], [70, 385], [58, 405], [56, 430], [66, 448], [85, 456], [82, 466], [30, 466]],
      'moonwolf-r4': [[36, 355], [120, 355], [160, 358], [164, 364], [150, 372], [125, 376], [100, 382], [78, 396], [64, 414], [62, 436], [72, 450], [88, 458], [84, 470], [36, 470]], 'moonwolf-g1': [[82, 380], [150, 382], [180, 372], [190, 374], [188, 384], [172, 394], [150, 400], [130, 408], [114, 424], [104, 446], [108, 464], [124, 474], [136, 480], [130, 490], [82, 490]] } }
  }, LAG = 200, TN = 18, BOX = 132;   // vėduoklės, šakos, spiralės ir purios uodegos per plačios vienai linijai - jos lankstomos kartu su kūnu (HTAIL)
  var route = function (c, p) { c.beginPath(); p.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); c.closePath(); };
  function spine(d) {   // vidurio linija: suapvalinta ir padalyta po lygiai (langelio dalimis)
    if (d.P) return d.P; var p = d.line, i, j, q, L = [0], o = []; for (j = 0; j < 2; j++) { q = [p[0]]; for (i = 0; i < p.length - 1; i++) { var a = p[i], b = p[i + 1]; q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } q.push(p[p.length - 1]); p = q; }
    for (i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    for (i = 0, j = 1; i <= TN; i++) { var s = L[L.length - 1] * i / TN; while (j < L.length - 1 && L[j] < s) j++; q = clamp((s - L[j - 1]) / (L[j] - L[j - 1])); o.push([(p[j - 1][0] + (p[j][0] - p[j - 1][0]) * q) / 600, (p[j - 1][1] + (p[j][1] - p[j - 1][1]) * q) / 600]); }
    o.lo = Math.min.apply(null, o.map(function (e) { return e[0]; })); return (d.P = o);   // lo - kiek toliausiai nuo kūno uodega siekia ramybėje
  }
  function bare(f, p, d) {   // kūnas be uodegos
    var k = d.cut[f._id + p]; if (!k) return null; var B = f._bare || (f._bare = {}); if (B[p]) return B[p]; var w = f.width / 4, c = canvas(600), x = c.getContext('2d'); x.drawImage(f, ((p - 1) % 4) * w, ((p - 1) >> 2) * w, w, w, 0, 0, 600, 600); x.globalCompositeOperation = 'destination-out'; route(x, k); x.fill(); return (B[p] = c);
  }
  function pieces(f, d) {   // uodega iš pirmos pozos, padalyta į gabaliukus pagal artimiausią vidurio linijos vietą; gaubia vienas kitą, kad lenkiant neliktų tarpų
    if (f._pc) return f._pc; var w = f.width / 4, P = spine(d), x = canvas(600).getContext('2d', { willReadFrequently: true }), W = 232, H = 240, Y0 = 270, g = 4, gw = W / g, gh = H / g, U = new Float32Array(gw * gh), out = [], i, j, k;
    // prie šaknies paimama truputis ir kūno - kad tarp jo ir uodegos niekada nebūtų plyšio
    var m = canvas(600).getContext('2d'), r0 = d.line[0]; route(m, d.cut[f._id + 1]); m.fill(); m.beginPath(); m.arc(r0[0], r0[1], 17, 0, 7); m.fill(); x.drawImage(f, 0, 0, w, w, 0, 0, 600, 600); x.globalCompositeOperation = 'destination-in'; x.drawImage(m.canvas, 0, 0); var p = x.getImageData(0, Y0, W, H).data;
    var R = []; for (k = 0; k < TN; k++) R.push([0, 0, 0, 0, 0]);   // kas tenka kiekvienai linijos atkarpai: [taškų, iš jų šviesių, r, g, b]
    for (j = 0; j < gh; j++) for (i = 0; i < gw; i++) {
      var X = (i + .5) * g / 600, Y = (Y0 + (j + .5) * g) / 600, best = 9; for (k = 0; k < TN; k++) { var a = P[k], dx = P[k + 1][0] - a[0], dy = P[k + 1][1] - a[1], q = clamp(((X - a[0]) * dx + (Y - a[1]) * dy) / (dx * dx + dy * dy)), l = Math.hypot(X - a[0] - dx * q, Y - a[1] - dy * q); if (l < best) { best = l; U[j * gw + i] = k + q; } }
      var e = R[Math.min(TN - 1, Math.floor(U[j * gw + i]))], s0 = ((j * g + 2) * W + i * g + 2) * 4; if (p[s0 + 3] > 120) { e[0]++; if (p[s0] * .3 + p[s0 + 1] * .59 + p[s0 + 2] * .11 > 75) { e[1]++; e[2] += p[s0]; e[3] += p[s0 + 1]; e[4] += p[s0 + 2]; } }
    }
    // pusė pločio ir spalva išilgai linijos - iš tų pačių taškų: iš jų juosta (ribbon) nupiešiama, kol uodega pereina į kitą pusę
    f._rib = { w: [], c: R.map(function (e) { var m = clamp((e[1] / Math.max(1, e[0]) - .15) / .35), v = Math.max(1, e[1]); return [20 + (e[2] / v - 20) * m, 18 + (e[3] / v - 18) * m, 26 + (e[4] / v - 26) * m]; }) };
    R = R.map(function (e, k) { return e[0] * g * g / (Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]) * 600) / 1200; }); for (k = 0; k <= TN; k++) f._rib.w.push(k === TN ? R[TN - 1] * .35 : (R[Math.max(0, k - 1)] + R[k]) / 2);
    for (k = 0; k < TN; k++) {
      var mx = Math.round((P[k][0] + P[k + 1][0]) * 300), my = Math.round((P[k][1] + P[k + 1][1]) * 300), o = canvas(BOX), y = o.getContext('2d'), I = y.createImageData(BOX, BOX), z = I.data;
      for (j = 0; j < BOX; j++) for (i = 0; i < BOX; i++) { var sx = mx - BOX / 2 + i, sy = my - BOX / 2 + j - Y0; if (sx < 0 || sy < 0 || sx >= W || sy >= H || Math.abs(U[(sy / g | 0) * gw + (sx / g | 0)] - k - .5) > 1.15) continue; var s4 = (sy * W + sx) * 4, t4 = (j * BOX + i) * 4; z[t4] = p[s4]; z[t4 + 1] = p[s4 + 1]; z[t4 + 2] = p[s4 + 2]; z[t4 + 3] = p[s4 + 3]; }
      y.putImageData(I, 0, 0); out.push(o);
    }
    return (f._pc = out);
  }
  /** Įsimena, kur kūnas žiūrėjo (v: 1 - dešinėn, -1 - kairėn); grąžina uodegos judėjimą, kol ji nenurimo. at(ms) - kur kūnas žiūrėjo prieš tiek ms, x - užsirietimas (spyruoklė), k - šerelių ryškumas */
  function follow(cv, v, t, keep, live) {   // keep - uodega piešiama atskirai ir nesisukant; live - ramybėje ja dar bėga banga (w: 0..1 įsibėgėja per 0,7 s, prieš veiksmą nurimsta per 0,12 s)
    var T = cv._tw, l, dt; if (!T || t - T.t > 400) T = cv._tw = { h: [[t - 1, v]], x: 0, s: 0, w: 0, t: t, on: -1e9, t0: t, k: 0, at: function (d) { var h = this.h, q = this.t - d, i = h.length - 1, a, b; while (i > 0 && h[i][0] > q) i--; a = h[i]; b = h[i + 1]; return !b || q <= a[0] ? a[1] : a[1] + (b[1] - a[1]) * (q - a[0]) / (b[0] - a[0]); } };
    l = T.h[T.h.length - 1]; dt = Math.max(.001, Math.min(.05, (t - T.t) / 1000)); T.w = live ? Math.min(1, T.w + dt / .7) : Math.max(0, T.w - dt / .12); if (Math.abs(v) < .995) { if (t - T.on > LAG + 700) T.t0 = t; T.on = t; }
    T.s += (-T.x * 105 - T.s * 6.4) * dt + (v - l[1]) * 7.5; T.x = Math.max(-1.1, Math.min(1.1, T.x + T.s * dt)); T.t = t; T.h.push([t, v]); while (T.h.length > 2 && T.h[1][0] < t - 700) T.h.shift();
    T.k = clamp((t - T.t0) / 90) * (1 - clamp((t - T.on - 330) / 330)); return keep || t - T.on < LAG + 700 ? T : (cv._tw = null);
  }
  function curve(P, T, t, s, back, more, piv) {   // linija dabar: užsirietusi, banguojanti ir pasisukusi tiek, kiek kūnas buvo pasisukęs prieš (30 + LAG + back) * u ms - šaknis visada prie kūno; more - žingsniai už galo (šereliams)
    var o = [], N = P.length - 1, x = P[0][0], y = P[0][1], dx = 0, dy = 0, i, u, a, t1 = t - back;
    for (i = 0; i <= N + (more || 0); i++) {
      u = i / N; if (i) { if (i <= N) { dx = P[i][0] - P[i - 1][0]; dy = P[i][1] - P[i - 1][1]; } a = T.x * .80 * Math.pow(Math.min(1.3, u), 1.3) + Math.max(0, i - N) * .12 + T.w * u * (.15 * sin(t1 / 640 - u * 3.4) + .07 * u * sin(t1 / 270 - u * 5.5)); x += dx * Math.cos(a) - dy * sin(a); y += dx * sin(a) + dy * Math.cos(a); }   // banga keliauja nuo šaknies į galiuką
      o.push([piv + ((x < P.lo ? P.lo - (P.lo - x) * .25 : x) - piv) * T.at((30 + LAG + back) * u), y + wave(SOFT.uodega, clamp(1 - P[Math.min(i, N)][0] / SOFT.uodega.x), t - back * u, s)]);   // atsilenkusi uodega už piešinio krašto neišlenda
    }
    return o;
  }
  function stroke(c, n, o, i0, i1, w, off, col, al) {   // potėpis išilgai linijos: w(u) - pusė pločio, off(u) - kiek į šalį; galas visada smailas
    var L = [], R = [], k, a, b, l, u, q, e, nx, ny; for (k = i0; k <= i1; k++) { a = o[Math.max(0, k - 1)]; b = o[Math.min(o.length - 1, k + 1)]; l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; nx = -(b[1] - a[1]) / l; ny = (b[0] - a[0]) / l; u = (k - i0) / (i1 - i0); q = w(u); e = off ? off(u) : 0; L.push([(o[k][0] + nx * (e + q)) * n, (o[k][1] + ny * (e + q)) * n]); R.push([(o[k][0] + nx * (e - q)) * n, (o[k][1] + ny * (e - q)) * n]); }
    c.globalAlpha = al; c.fillStyle = col; route(c, L.concat(R.reverse())); c.fill();
  }
  var taper = function (u) { return Math.pow(Math.max(0, sin(PI * Math.min(1, .05 + u * .95))), .8); };   // tušo plaukas: smailas pradžioje ir gale
  /** Uodega atskirai nuo kūno (own - kai kūnas dabar nupieštas be jos) ir tai, kas lieka paskui ją: plonas pieštuko aidas ir šereliai. Viskas prasideda prie tos pačios šaknies ir slepiasi už uodegos - niekas nekabo ore. mul - stambiau piešiamų kovotojų daugiklis */
  function trailing(c, cv, f, n, t, T, own) {
    var d = TAILS[id(cv)]; if (!d) return; var P = spine(d), N = P.length - 1, s = cv._sp ? cv._sp.x : 0, piv = HIP, col = d.col, wd = d.w, mul = big(f), m = 0, i; c.save(); c.transform(mul, 0, 0, mul, HIP * n * (1 - mul), FOOT * n * (1 - mul));
    for (i = 0; i < TN; i++) m = Math.max(m, clamp((.80 - Math.abs(T.at((30 + LAG) * (i + .5) / TN))) / .30));   // m - ar uodega dabar pereina į kitą pusę: 0 - visa vienoje, 1 - pusiaukelėje
    if (T.k > .01 && m < 1) {
      stroke(c, n, curve(P, T, t, s, 45, 0, piv), 0, N, function (u) { return wd * .7 * taper(u); }, null, col[2], .18 * T.k * (1 - m));
      for (i = 0; i < 5; i++) { var a = Math.round(N * (.46 + .10 * i)), M = Math.round(N * .20), sd = i % 2 ? 1 : -1, o = curve(P, T, t, s, 5 * i, M, piv); stroke(c, n, o, Math.min(a, N), Math.min(N + M, a + 2 * M), function (u) { return .0044 * taper(u); }, function (u) { return sd * wd * (.22 + .07 * i) * (1 - .6 * u); }, col[i % col.length], .70 * T.k * (1 - m)); }
    }
    if (own) {
      var pc = pieces(f, d), q = curve(P, T, t, s, 0, 0, piv), K = n / 600, W = f._rib.w;
      if (T.w > .05 && m < 1) stroke(c, n, curve(P, T, t - 170, s * 1.7, 0, 0, piv), 0, N, function (u) { var v = u * TN, k = Math.min(TN - 1, Math.floor(v)); return (W[k] + (W[k + 1] - W[k]) * (v - k)) * .92; }, null, col[2], .20 * T.w * (1 - m));   // šešėlinė uodega: tas pats judesys 170 ms vėliau, be svorio, vos matoma
      c.globalAlpha = Math.min(1, 2 - 2 * m);
      if (m < 1) for (i = 0; i < TN; i++) {   // kiekvienas gabaliukas pasisuka pagal savo linijos atkarpą; kitoje kūno pusėje - veidrodinis
        var A = Math.atan2(P[i + 1][1] - P[i][1], P[i + 1][0] - P[i][0]), B = Math.atan2(q[i + 1][1] - q[i][1], q[i + 1][0] - q[i][0]), l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]), z = Math.max(.55, Math.min(2.2, Math.hypot(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]) / l)), g = T.at((30 + LAG) * (i + .5) / TN) < 0 ? -1 : 1, ca = Math.cos(A), sa = sin(A), cb = Math.cos(B), sb = sin(B);
        c.save(); c.transform((z * cb * ca + g * sb * sa) * K, (z * sb * ca - g * cb * sa) * K, (z * cb * sa - g * sb * ca) * K, (z * sb * sa + g * cb * ca) * K, (q[i][0] + q[i + 1][0]) / 2 * n, (q[i][1] + q[i + 1][1]) / 2 * n); c.drawImage(pc[i], -BOX / 2, -BOX / 2); c.restore();
      }
      if (m > 0) ribbon(c, n, q, f._rib, wd >= .045, Math.min(1, 2 * m));
    }
    c.restore(); c.globalAlpha = 1;
  }
  /** Kol uodega pereina į kitą pusę (apie 0,3 s), piešinio gabaliukai susiraukšlėtų ir suirtų. Tada ji - vienas ištisinis tušo potėpis: to paties pločio ir spalvų kaip piešinyje, juodu kontūru, o kailinė (fur) - dar ir su šereliais */
  function ribbon(c, n, q, F, fur, al) {
    var N = q.length - 1, M = 3, E = N * M, o = [], i, k, u, a, b, p, r, x, y, nr = function (i) { a = o[Math.max(0, i - 1)]; b = o[Math.min(E, i + 1)]; r = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / r, (b[0] - a[0]) / r]; };
    for (i = 0; i <= E; i++) { k = Math.min(N - 1, Math.floor(i / M)); u = i / M - k; a = q[k]; b = q[k + 1]; p = F.c[k]; r = F.c[Math.min(N - 1, k + 1)]; o.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, F.w[k] + (F.w[k + 1] - F.w[k]) * u, 'rgb(' + [0, 1, 2].map(function (j) { return Math.round(p[j] + (r[j] - p[j]) * u); }).join() + ')']); }
    var body = function (thin) { for (i = 0; i < E; i++) { r = (o[i][2] + o[i + 1][2]) / 2 - thin * (1 + .35 * sin(i * 1.7)); if (r < .0006) continue; c.strokeStyle = thin ? o[i][3] : INK; c.lineWidth = 2 * r * n; c.beginPath(); c.moveTo(o[i][0] * n, o[i][1] * n); c.lineTo(o[i + 1][0] * n, o[i + 1][1] * n); c.stroke(); } };
    c.save(); c.globalAlpha = al; c.lineCap = c.lineJoin = 'round'; body(0);
    if (fur) { c.fillStyle = INK; for (i = 5, k = 1; i < E - 3; i += 3, k = -k) { p = nr(i); r = o[i][2] * k; x = o[Math.min(E, i + 4)]; y = [o[i - 3], o[i + 1]]; c.beginPath(); c.moveTo((y[0][0] + p[0] * r * .7) * n, (y[0][1] + p[1] * r * .7) * n); c.lineTo((x[0] + p[0] * r * 1.28) * n, (x[1] + p[1] * r * 1.28) * n); c.lineTo((y[1][0] + p[0] * r * .7) * n, (y[1][1] + p[1] * r * .7) * n); c.fill(); } }
    body(.0075); c.strokeStyle = INK; c.globalAlpha = al * .62;   // keli plaukeliai išilgai - kaip teptuko brūkšniai piešinyje; ties užlinkimu jie nutrūksta
    [[-.46, .08, .56], [.40, .26, .80], [-.12, .48, .97]].forEach(function (h) { c.lineWidth = .0046 * n; c.beginPath(); x = null; for (i = Math.round(E * h[1]); i < E * h[2]; i++) { p = nr(i); y = p[0] * (x ? x[0] : p[0]) + p[1] * (x ? x[1] : p[1]) < .3; c[!x || y ? 'moveTo' : 'lineTo']((o[i][0] + p[0] * o[i][2] * h[0]) * n, (o[i][1] + p[1] * o[i][2] * h[0]) * n); x = p; } c.stroke(); });
    c.restore();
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
  function tint(c, f, pose, n, m, k, o) {   // pataikyta vieta parausta (ir ant tamsaus kailio); o - kaip tuo metu palinkęs kūnas
    var z = zones(f, pose)[m.z], b = waist(f, pose); if (!z) return; if (tmp.width !== n) tmp.width = tmp.height = n;
    var t = tmp.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, n, n); cell(t, f, pose, n, 1); t.globalCompositeOperation = 'source-atop';
    var x = z[0] * n, y = z[1] * n, g = t.createRadialGradient(0, 0, 0, 0, 0, 1), col = COL.hit; g.addColorStop(0, col); g.addColorStop(.62, col); g.addColorStop(1, col + '00');
    t.globalCompositeOperation = 'source-in'; t.save(); t.translate(x, y); t.scale(z[2] * 1.35 * n, z[3] * 1.35 * n); t.fillStyle = g; t.fillRect(-9, -9, 18, 18); t.restore();
    c.save(); if (b && z[1] < b) c.transform(1, 0, -o.ln, o.br, (o.hx + o.ln * b) * n, (b + o.hy - b * o.br) * n);   // kartu su liemeniu, kaip figure()
    c.globalAlpha = .60 * k; c.globalCompositeOperation = 'multiply'; c.drawImage(tmp, 0, 0); c.globalAlpha = .36 * k; c.globalCompositeOperation = 'screen'; c.drawImage(tmp, 0, 0); c.restore();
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
  // Dojo namuose (v2.25 vieta): šešėlio spalva iš vietos - šilta žemė ar vėsus akmuo / vanduo, kad kovotojas ir gyvūnėlis priklausytų tai pačiai šviesai. Kovose - kaip buvo
  // v2.32: 02 - šviesus akmuo krioklio rūke (vėsiai pilkas šešėlis), 16 - šaltas skalūnas Mėnulio kraterio dugne
  var SHADE = { rgb: '18,16,28', k: 1 }, SHADE_AT = { '01': ['46,28,14', 1], '02': ['30,34,44', 1.05], '03': ['14,26,40', 1], '04': ['10,20,34', 1], '05': ['48,34,14', .95], '06': ['44,22,14', 1],
    '07': ['20,26,38', 1], '08': ['50,30,12', .95], '09': ['36,22,30', 1], '10': ['16,28,44', 1], '11': ['42,28,16', 1], '12': ['18,22,42', 1], '13': ['16,14,34', 1.05], '14': ['24,28,30', 1.1],
    '15': ['38,32,26', 1.05], '16': ['18,16,34', 1.05] };   // R11: šviesus šiltas akmuo prie upės
  function shade(c, n, x, w, k) {   // šešėlis po kojomis - kad stovėtų ant žemės, o ne kabotų
    k *= SHADE.k; if (k <= 0) return; var rgb = SHADE.rgb;
    c.save(); c.translate(x * n, (FOOT + .004) * n); c.scale(1, .13); var g = c.createRadialGradient(0, 0, 0, 0, 0, w * n); g.addColorStop(0, 'rgba(' + rgb + ',' + .46 * k + ')'); g.addColorStop(.55, 'rgba(' + rgb + ',' + .26 * k + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
    c.fillStyle = g; c.fillRect(-n, -n * 4, n * 2, n * 8); c.restore();
  }

  /** Tamsesnis šešėlis po kiekviena pėda: ji remiasi į žemę. ft - pėdų viduriai (gap), mv - kiek jos dabar pasislinkusios ir pakeltos einant */
  function soles(c, n, ft, mv, k) {
    for (var i = 0; i < 2; i++) {
      var q = k * clamp(1 - (mv ? Math.max(0, mv[i * 2 + 1]) : 0) * 45), r = .088 * n, g; if (q <= 0) continue; c.save(); c.translate((HIP + ft[i] + (mv ? mv[i * 2] : 0)) * n, (FOOT - .002) * n); c.scale(1, .17);
      g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, 'rgba(12,10,22,' + .60 * q + ')'); g.addColorStop(.5, 'rgba(12,10,22,' + .34 * q + ')'); g.addColorStop(1, 'rgba(12,10,22,0)'); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore();
    }
  }

  // ---------- Smulkmenos: temos spalvos, širdelės, garas, „z“ ----------
  var PAL = { key: null };
  function pal() {   // antklodė ir pagalvė - temos spalvos; naršyklės klausiame tik pasikeitus temai
    var b = document.body, key = (b.dataset.theme || '') + b.className; if (PAL.key === key) return PAL;
    var s = getComputedStyle(b), v = function (k, d) { return (s.getPropertyValue(k) || '').trim() || d; };
    PAL = { key: key, accent: v('--p-accent', '#B23A48'), card: v('--p-card', '#FFF8EE'), ink: night() ? '#F3ECDD' : '#1B1722' }; return PAL;
  }
  function heart(c, x, y, s, rot) { c.save(); c.translate(x, y); c.rotate(rot); c.beginPath(); c.moveTo(0, s * .9); c.bezierCurveTo(-s * 1.5, -s * .15, -s * .85, -s * 1.15, 0, -s * .38); c.bezierCurveTo(s * .85, -s * 1.15, s * 1.5, -s * .15, 0, s * .9); c.fill(); c.restore(); }
  /** Glostant: mažos šiltos tušo širdelės. Pirma iššoka vos ranka paliečia, kitos - kas 330 ms: spyruokliuoja, siūbuodamos kyla ir subyra į taškelius. Sumažinus judesį - dvi ramios širdelės vietoje */
  var WARM = ['#D4232B', '#EE6A4D', '#C8335F'];
  function warm(c, n, cv, h, t) {
    var e = t - h.t0, i, v, x, y, s, r, k, w; if (e >= h.ms) { cv._hearts = null; return; } if (e < 0) return;
    for (i = 0; i < h.n; i++) {
      v = still ? .34 : (e - i * 330) / 1050; if (v <= 0 || v >= 1) continue; w = [0, .062, -.054, .030, -.026, .074][i % 6]; k = v < .30 ? 1 - Math.exp(-v * 15) * Math.cos(v * 30) : 1; r = sin(v * 4.4 + i * 2) * .22;
      // On small pet canvases give the red centre room inside both borders.
      s = Math.max(3.2, n * [.026, .019, .022, .017, .023, .018][i % 6]) * k;
      x = (h.x + w * (still ? 1 : .35 + .65 * out3(v)) + .014 * sin(v * 6.5 + i * 1.7)) * n; y = (h.y - .015 - (still ? .07 + .05 * i : .19 * out3(v))) * n;
      y = Math.max(1.48 * s, y);
      if (v < .80) { c.globalAlpha = Math.min(1, v * 9); c.fillStyle = '#FFF6EA'; heart(c, x, y, s * 1.52, r); c.fillStyle = INK; heart(c, x, y, s * 1.27, r); c.fillStyle = WARM[i % 3]; heart(c, x, y, s, r); c.globalAlpha *= .7; c.fillStyle = '#FFE3D6'; c.beginPath(); c.ellipse(x - s * .48, y - s * .30, s * .17, s * .28, .6, 0, 7); c.fill(); }
      else for (var j = 0, q = (v - .80) / .20; j < 4; j++) { var a = j * 1.571 + .6 + i; c.globalAlpha = 1 - q; c.fillStyle = WARM[(i + j) % 3]; c.beginPath(); c.arc(x + Math.cos(a) * s * (.5 + 1.5 * out3(q)), y + sin(a) * s * (.5 + 1.5 * out3(q)), s * .24 * (1 - q * .6), 0, 7); c.fill(); }
    }
    c.globalAlpha = 1;
  }
  function hearts(c, n, cv, t) {
    var h = cv._hearts; if (!h) return; if (h.n) return warm(c, n, cv, h, t); var u = (t - h.t0) / 1500; if (u >= 1) { cv._hearts = null; return; } if (u < 0) u = 0;
    for (var i = 0; i < 3; i++) { var v = clamp((u - i * .13) / .72); if (v <= 0 || v >= 1) continue; c.globalAlpha = Math.min(1, v * 6) * (1 - Math.pow(v, 3)); var x = (h.x + [0, .055, -.045][i] + .018 * sin(v * 7 + i)) * n, y = ((h.y || .50) - .34 * out3(v)) * n, s = n * [.034, .025, .020][i] * (.6 + .4 * Math.min(1, v * 5)); c.fillStyle = '#1B1722'; heart(c, x, y, s * 1.28, sin(v * 5 + i) * .16); c.fillStyle = COL.hit; heart(c, x, y - s * .02, s, sin(v * 5 + i) * .16); }
    c.globalAlpha = 1;
  }
  function puff(c, n, x, y, u, dir) {   // iškvėpimas: trys debesėliai į priekį
    if (u <= 0 || u >= 1) return; c.save(); c.fillStyle = '#FFFFFF'; for (var i = 0; i < 3; i++) { c.globalAlpha = .75 * (1 - u) * (1 - i * .22); c.beginPath(); c.arc((x + dir * (.02 + (.05 + i * .035) * out3(u))) * n, (y + .008 * (i % 2 ? 1 : -1) - .02 * u) * n, n * (.010 + .012 * u) * (1 - i * .18), 0, 7); c.fill(); } c.restore();
  }
  var ZD = 1;   // į kairę žiūrinčio (veidrodinio) miegančiojo raidės vis tiek turi būti Z, ne atvirkščios
  function zed(c, x, y, s, col, rot, more) { more = (more || 0) * s; c.save(); c.translate(x, y); c.rotate(rot); if (ZD < 0) c.scale(-1, 1); c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.lineWidth = s * .22 + more; c.beginPath(); c.moveTo(-s * .5, -s * .5); c.lineTo(s * .5, -s * .5); c.stroke(); c.lineWidth = s * .15 + more; c.beginPath(); c.moveTo(s * .5, -s * .5); c.lineTo(-s * .5, s * .5); c.stroke(); c.lineWidth = s * .24 + more; c.beginPath(); c.moveTo(-s * .5, s * .5); c.lineTo(s * .55, s * .46); c.stroke(); c.restore(); }
  /** Miego „z Z Z“: kiekviena raidė lanku pakyla nuo galvos, auga, tada tyliai sprogsta į ploną žiedą ir blunkančius taškelius. Tušas su priešingos spalvos kraštu - matosi visose vietose. x, y - galvos viršus, k - dydis */
  var ZLIFE = 5200, ZPOP = .78;
  function zzz(c, n, x, y, t, k) {
    var ink = pal().ink, edge = night() ? '#15121C' : '#FFFFFF';
    for (var i = 0; i < 3; i++) {
      var u = still ? .20 + i * .25 : (t / ZLIFE + i / 3) % 1, v = Math.min(1, u / ZPOP), up = 1 - Math.pow(1 - v, 1.5), s = n * k * (.026 + .036 * v), X = x * n + n * k * (.015 + .105 * sin(v * PI * .82) - .045 * v), Y = y * n - n * k * .36 * up, q = still ? 0 : clamp((u - ZPOP) / (1 - ZPOP)), j, r;
      if (!q) { c.globalAlpha = Math.min(1, v * 6); s *= 1 + .16 * clamp((v - .93) / .07); r = -.20 + .26 * sin(v * 5 + i); zed(c, X, Y, s, edge, r, .20); zed(c, X, Y, s, ink, r, 0); continue; }   // prieš pat sprogdama raidė truputį išsipučia
      r = s * (.50 + .95 * out3(q)); c.globalAlpha = Math.pow(1 - q, 1.4);
      [[edge, .020], [ink, .009]].forEach(function (l) { c.strokeStyle = c.fillStyle = l[0]; c.lineWidth = Math.max(.9, n * l[1] * k * (1 - .6 * q)); c.beginPath(); c.arc(X, Y, r, 0, 7); c.stroke(); for (j = 0; j < 6; j++) { var a = j * 1.047 + i + .3; c.beginPath(); c.arc(X + Math.cos(a) * r * (1.22 + .25 * q), Y + sin(a) * r * (1.22 + .25 * q), Math.max(.8, n * k * (l[1] === .020 ? .0085 : .0052) * (1 - .55 * q)), 0, 7); c.fill(); } });
    }
    c.globalAlpha = 1;
  }

  // ---------- Žingsnis: kiekviena koja pasvyra nuo diržo iki savo pėdos. Pėda nesuplojama, o stovinti lieka lygiai toje pačioje vietoje ant žemės ----------
  var LEGS = 12;
  /** Tarpas tarp kojų kiekviename aukštyje nuo diržo iki pėdų (langelio dalimis) ir pėdų vidurys [galinė, priekinė] - iš paties piešinio, vieną kartą. Aukščiau tarpo, kur kelnės vienos, tęsiasi ta pati riba */
  function gap(f, p, b) {
    var G = f._gap || (f._gap = {}); if (G[p]) return G[p]; var m = 150, w = f.width / 4, x = canvas(m).getContext('2d', { willReadFrequently: true }), o = [], at = 0, i, j, d, s, y, best, hit, run, foot = [0, 0, 0, 0]; x.drawImage(f, ((p - 1) % 4) * w, ((p - 1) >> 2) * w, w, w, 0, 0, m, m); d = x.getImageData(0, 0, m, m).data;
    for (i = LEGS; i >= 0; i--) {
      y = Math.round((b + (FOOT - .02 - b) * i / LEGS) * m); s = -1; best = 0; hit = 0;
      for (j = 0; j <= m; j++) if (j === m ? 0 : d[(y * m + j) * 4 + 3] > 90) { run = j - s - 1; if (s >= 0 && run > 1 && (at ? s / m < at + .035 && j / m > at - .035 : 1) && run > best) { best = run; hit = (s + j) / 2 / m; } s = j; }
      if (hit) at = hit; o[i] = at;
    }
    for (i = 0; i <= LEGS; i++) if (!o[i]) o[i] = HIP;
    for (y = Math.round(.90 * m); y < Math.round(.945 * m); y++) for (j = 0; j < m; j++) if (d[(y * m + j) * 4 + 3] > 120) { i = j / m < o[LEGS] ? 0 : 2; foot[i] += j / m; foot[i + 1]++; }
    o.ft = [foot[1] ? foot[0] / foot[1] - HIP : -.2, foot[3] ? foot[2] / foot[3] - HIP : .2]; return (G[p] = o);
  }
  function legs(c, f, X, Y, w, n, b, g, ft, hx, hy) {   // g - gap() arba viena riba [x]; ft - [galinė x, pakelta, priekinė x, pakelta]
    var L = FOOT - b, i, E = g.length - 1, W = function (v) { return Math.pow(Math.min(1, v / .84), 1.12); }, sx = function (v, j) { return hx * (1 - v) + ft[j] * W(v); }, sy = function (v, j) { return hy * (1 - v) - ft[j + 1] * W(v); };
    for (i = 0; i <= LEGS; i++) {
      var v0 = Math.min(1, i / LEGS), v1 = Math.min(1, (i + 1) / LEGS), y0 = i ? b + L * v0 : b - .006, y1 = i < LEGS ? b + L * v1 : 1, h = y1 - y0, m = .035, at = (g[Math.min(E, i)] + g[Math.min(E, i + 1)]) / 2, l0 = sx(v0, 0), l1 = sx(v1, 0), r0 = sx(v0, 2), r1 = sx(v1, 2), a0 = sy(v0, 0), a1 = sy(v1, 0), d0 = sy(v0, 2), d1 = sy(v1, 2), q = 1.2 / n;
      var put = function (xa, xb, s0, s1, t0, t1, st) { if (xb <= xa) return; c.save(); c.transform(st || 1, 0, (s1 - s0) / h, (h + t1 - t0) / h, (xa + s0) * n, (y0 + t0) * n); c.drawImage(f, X + xa * w, Y + y0 * w, (xb - xa) * w, Math.min(h + q, 1 - y0) * w, 0, 0, (xb - xa) * n, Math.min(h + q, 1 - y0) * n); c.restore(); };
      var mid = (r0 + r1 - l0 - l1) / 2; if (mid > .0015 && v0 < .7) put(at - m, at + m, l0, l1, a0, a1, (2 * m + mid) / (2 * m));   // kojoms prasiskyrus kelnių audinys tarp jų išsitempia
      put(0, at, l0, l1, a0, a1); put(at, 1, r0, r1, d0, d1);
    }
  }

  // ---------- Kūnas dviem dalimis ties diržu: kojos stovi, viršus kvėpuoja, linksta, klubai perkelia svorį ----------
  // o: hx, hy - klubų poslinkis, ln - viršaus pasvirimas į priekį, br - krūtinės aukštis, ft - pėdos einant: [galinė x, kiek pakelta, priekinė x, kiek pakelta]
  function figure(c, f, p, n, al, o, cv, t) {   // cv, t - jei duoti, uodega ir karčiai lankstosi
    if (al <= 0) return; var w = f.width / 4, X = ((p - 1) % 4) * w, Y = ((p - 1) >> 2) * w, b = waist(f, p), nude = cv && cv._bt && bare(f, p, TAILS[id(cv)]), gp = o.ft && b ? gap(f, p, b) : null; c.globalAlpha = al; c.save(); c.translate(off(f, p) * n, 0); if (nude) { f = nude; X = Y = 0; w = 600; }
    if (cv && !still && HTAIL[cv.dataset.ink]) { f = bend(f, X, Y, w, n, SOFT[HTAIL[cv.dataset.ink]], t, (cv._sp ? cv._sp.x : 0) + (cv._tw ? cv._tw.x * (nude ? .35 : .6) : 0)); X = Y = 0; w = n; }   // apsisukant karčiai, ausys ir sparnai atsilieka ta pačia spyruokle kaip uodega
    if (!b) { c.transform(1, 0, -o.ln * .6, 1 - o.hy * .6, (HIP + o.hx) * n, FOOT * n); c.drawImage(f, X, Y, w, w, -HIP * n, -FOOT * n, n, n); c.restore(); c.globalAlpha = 1; return; }
    var L = FOOT - b, k = (L - o.hy) / L, e = .006;
    if (gp) legs(c, f, X, Y, w, n, b, gp, o.ft, o.hx, o.hy);
    else { c.save(); c.transform(1, 0, -o.hx / L, k, o.hx * FOOT / L * n, FOOT * (1 - k) * n); c.drawImage(f, X, Y + (b - e) * w, w, (1 - b + e) * w, 0, (b - e) * n, n, (1 - b + e) * n); c.restore(); }
    c.transform(1, 0, -o.ln, o.br, (o.hx + o.ln * b) * n, (b + o.hy - b * o.br) * n); c.drawImage(f, X, Y, w, (b + e) * w, 0, 0, n, (b + e) * n); c.restore(); c.globalAlpha = 1;
  }
  var dirOf = function (cv) { return +(cv._dir || (cv._dir = getComputedStyle(cv).transform.indexOf('matrix(-1') === 0 ? -1 : 1)); };
  function shift(cv, x, z, y) { x = Math.round(x * 4) / 4; y = Math.round((y || 0) * 4) / 4; if (cv._tx !== x || (cv._ty || 0) !== y) { cv._tx = x; cv._ty = y; cv.style.translate = x || y ? x + 'px ' + y + 'px' : ''; } z = z || ''; if (cv._z !== z) { cv._z = z; cv.style.zIndex = z; } }

  /** Po veiksmo ar nutraukto žingsnio likęs poslinkis sugrįžta per 160 ms - pagal laiką, ne pagal kadrus, todėl ir lėtame telefone kovotojas neslenka ilgiau. _bk - nuo kada ir iš kur */
  function homing(cv, t) {
    if (still || !cv._tx) { cv._bk = null; return 0; } var b = cv._bk || (cv._bk = { t0: t, x: cv._tx }), u = clamp((t - b.t0) / 160);
    if (u >= 1) { cv._bk = null; return 0; } return b.x * (1 - io(u));
  }

  // Pasivaikščiojimas: trumpi lėti žingsniai į šoną, pauzė, apsisukimas ir atgal lygiai į tą pačią vietą
  var STEP = 960, PACE = 700, TURN = 260;   // žingsnių pora: kovotojo ir gyvūnėlio, ms; apsisukimas
  /** Nuo 0 iki 1: pradžioje (a kelio) įsibėgėja, viduryje juda tolygiai, gale sustoja */
  var glide = function (u, a) { var v = 1 / (1 - a); return u <= 0 ? 0 : u >= 1 ? 1 : u < a ? v * u * u / (2 * a) : u > 1 - a ? 1 - v * (1 - u) * (1 - u) / (2 * a) : v * (u - a / 2); };
  /** Eisena: kūnas slenka tolygiai, stovinti pėda lieka vietoje, kita persikelia žemu lanku; abi ant žemės - trumpam tarp žingsnių.
      u - 0..1 kelio, D - kiek nueina, H - kiek priartėja prie žiūrovo (dydžio dalimis), M - kiek kartų perkeliama koja, up - kaip aukštai;
      from - pėdos pradžioje [galinė, priekinė]: duotos - žingsniuoja (pėdos prasilenkia), be jų - prieinamasis (pirma priekinė, paskui galinė, kaip kovos stovėsenoje). Grąžina kūno vietą ir pėdas kūno atžvilgiu */
  function gait(u, D, H, M, up, from) {
    var k = Math.min(M - 1e-6, Math.max(0, u) * M), m = Math.floor(k), v = clamp((k - m - .06) / .86), q = io(v), a = Math.min(.5, .5 / M + .08), B = function (z) { return glide(z, a); }, b = B(k / M), P = from ? [from[0], from[1]] : [0, 0], X = [P[0], P[1]], Y = [0, 0], i, j, s = from ? 0 : 1;
    var X1 = function (i, j) { var l = B((i + 1) / M) * D; return from ? (i === M - 1 ? D + Math.max(.6 * from[1], .5 * D / M) : l + .5 * D / M) : i >= M - 2 ? D : Math.min(D, l + .5 * D / M); }, Y1 = function (i) { return H * (i >= M - 2 ? 1 : B((i + 1) / M)); };
    for (i = 0; i < m; i++) { j = (i + s) % 2; X[j] = X1(i, j); Y[j] = Y1(i); }
    j = (m + s) % 2; X[j] += (X1(m, j) - X[j]) * q; Y[j] += (Y1(m) - Y[j]) * q; var l = [0, 0]; l[j] = up * sin(v * PI);
    return { x: b * D, y: b * H, ft: [X[0] - b * D, b * H - Y[0] + l[0], X[1] - b * D, b * H - Y[1] + l[1]], j: j, s: sin(v * PI), e: Math.min(1, k / .35, (M - k) / .35) };
  }
  /** Šuoliukais einantis gyvūnėlis: pirmyn juda tik ore, nusileidęs trumpam pritūpia */
  function hops(u, D, M) { var k = Math.min(M - 1e-6, Math.max(0, u) * M), m = Math.floor(k), s = k - m, a = clamp((s - .26) / .56); return { x: D * (m + a) / M, air: sin(a * PI), sq: (s < .26 ? sin(s / .26 * PI) : s > .82 ? sin((s - .82) / .18 * PI) : 0) }; }
  function walk(cv, t) {   // → {x: kur kūnas (dydžio dalimis), f: kur žiūri, g: eisena, kol eina}
    var pet = cv._kind === 2, w = cv._walk, T = w.n * (pet ? PACE : STEP), d = w.d < 0 ? -1 : 1, D = Math.abs(w.d), U = full(cv) ? 440 : TURN, t0 = d < 0 ? U : 0, u = t - w.t0, x = 0, f = 1, g = null, sp = cv.dataset.petPic;
    var go = function (q) { return !pet || PADS[sp] ? gait(q, D, 0, 2 * w.n, pet ? .016 : .013) : AIR[sp] && (cv._air || 0) > .3 ? { x: D * glide(q, .3), air: Math.min(1, q * 6, (1 - q) * 6), sq: 0 } : hops(q, D, w.n); };   // skrendantis slenka tolygiai
    if (u < 0) u = 0;
    if (u < t0) f = Math.cos(u / U * PI);
    else if ((u -= t0) < T) { g = go(u / T); x = d * g.x; f = d; }
    else if ((u -= T) < w.rest) { x = w.d; f = d; }
    else if ((u -= w.rest) < U) { x = w.d; f = d * Math.cos(u / U * PI); }
    else if ((u -= U) < T) { g = go(u / T); x = w.d - d * g.x; f = -d; }
    else if (d > 0 && (u -= T) < U) f = -Math.cos(u / U * PI);
    else { cv._walk = null; return { x: 0, f: 1, g: null }; }
    return { x: x, f: f, g: g };
  }
  var mirror = function (c, n, k, K) { K = K || 1; c.translate(HIP * n * (1 - k * K), FOOT * n * (1 - K)); c.scale(k * K, K); }, FLAT = { hx: 0, hy: 0, ln: 0, br: 1 };   // K - stambiau piešiamų kovotojų daugiklis
  /** Apsisukimas be savo piešinių: figūra susiaurėja tik iki pusės, o viena pusė persilieja į kitą - niekada netampa plonu lapeliu. draw(plotis su ženklu, ryškumas) */
  function flip(v, draw) { var q = Math.abs(v), w = .46 + .54 * q * q * (3 - 2 * q), m = clamp(.5 + v * 5); if (m < 1) draw(-w, Math.min(1, 2 * (1 - m))); if (m > 0) draw(w, Math.min(1, 2 * m)); }
  /** Apsisukimas per priekį: šonas susiaurėja, trumpam matosi veidas, tada kitas šonas. v - nuo 1 (dešinėn) iki -1 (kairėn) */
  function around(c, cv, f, G, n, t, v) {
    // Ease by elapsed turn angle. Easing the cosine again compressed
    // almost the whole step into the final frames before the front view.
    var q = Math.abs(v), kf = front(v), a = gap(f, 1, waist(f, 1)).ft, b = gap(G, 1, .60).ft;
    var angle = clamp(Math.acos(clamp(q)) / Math.acos(.64));
    var k = angle * angle * (3 - 2 * angle);
    // vienas iš dviejų piešinių visada nupieštas visu ryškumu - apsisukdamas kovotojas neperšviečiamas. Prieš parodydamas veidą jis priglaudžia kojas, po to vėl žengia į stovėseną - pėdos nešokteli
    if (kf < 1) { c.save(); mirror(c, n, (v < 0 ? -1 : 1) * (.64 + .36 * clamp((q - .5) / .5))); figure(c, f, 1, n, Math.min(1, 2 * (1 - kf)), k > 0 ? { hx: 0, hy: .010 * sin(k * PI), ln: 0, br: 1, ft: [k * (b[0] * 1.17 - a[0]), 0, k * (b[1] * 1.17 - a[1]), .020 * sin(k * PI)] } : FLAT, cv, t); c.restore(); }
    if (kf > 0) {   // iš priekio - su paties piešinio uodega. Ji dar toje pusėje, kur buvo prieš akimirką (atsilieka nuo kūno), todėl prireikus piešinys veidrodinis
      var bt = cv._bt; cv._bt = false; c.save(); mirror(c, n, (cv._tw && cv._tw.at(LAG) < 0 ? -1 : 1) * (.82 + .18 * (1 - q / .64))); figure(c, G, 1, n, Math.min(1, kf * 2), FLAT, cv, t); c.restore(); cv._bt = bt;
    }
  }
  /** Žingsnis savo piešiniais (g - gait su pėdomis): priekyje tai viena, tai kita koja, todėl piešiniai persilieja tada, kai pėdos prasilenkia; abu piešiami ant tų pačių pėdų */
  function stride(c, cv, f, R, n, t, g) {
    var a = g.ft[0], b = g.ft[2], w = clamp(.5 + (a - b) / .05), lo = a < b ? 0 : 2, hi = 2 - lo, put = function (F, p, al) {
      if (al <= 0) return; var q = gap(F, p, waist(F, p)).ft; figure(c, F, p, n, al, { hx: .006 * g.s * (g.j === lo / 2 ? 1 : -1), hy: .012 - .010 * g.s, ln: p === 1 ? 0 : .02, br: 1, ft: [g.ft[lo] - q[0], g.ft[lo + 1], g.ft[hi] - q[1], g.ft[hi + 1]] }, cv, t);
    }, e = g.e;
    if (e < 1) put(f, 1, Math.min(1, 2 * (1 - e))); e = Math.min(1, 2 * e); if (w < 1) put(R, 3, e * Math.min(1, 2 * (1 - w))); if (w > 0) put(R, 4, e * Math.min(1, 2 * w));   // bent vienas piešinys visada nepermatomas
  }

  var front = function (v) { return clamp((.64 - Math.abs(v)) / .10); };   // kiek apsisukant matosi iš priekio: 0 - šonas, 1 - veidas
  /** Kiek kito piešinio klubai aukščiau negu stovėsenoje (langelio dalimi): tiek pakyla ir uodegos šaknis. facing - kiek iš priekio jau matosi apsisukant */
  var hips = function (f, F, p) { return F && F._tie && f._tie ? F._tie[p] - f._tie[1] : 0; }, facing = function (v) { return io(clamp((.90 - Math.abs(v)) / .36)); };

  // Treniruotės ritmas: tas pats laikrodis kovotojui ir gyvūnėliui
  var BEAT = 1180, DRILL = ['punch', 'punch', 'block', 'mawashi', '', ''];
  function beat(cv, t) { var k = Math.floor(t / BEAT); if (cv._beat === k) return null; var first = cv._beat == null; cv._beat = k; return first ? null : DRILL[k % DRILL.length]; }

  // ---------- Stovi, vaikšto, kovoja ----------
  function stance(c, cv, f, n, size, t, st) {
    var a = cv._act, from = 1, to = 1, mix = 0, go = 0, dx = 0, dy = 0, sw = 0, sx = 1, ghost = 0, dash = 0, air = 0, turn = 1, K = big(f), ph = cv._ph || (cv._ph = Math.random() * 6), o = { hx: 0, hy: 0, ln: 0, br: 1, ft: null };
    if (a && (a.sit && a.n !== 'win')) a = null;
    if (a) {
      var u = t - a.t0, e1 = a.up + (a.wait || 0), e2 = e1 + a.go, e3 = e2 + a.hold, e4 = e3 + a.back, p = POSE[a.n] || 1, kick = p === 4 || p === 5, h = u - e2, r = clamp((u - e3) / a.back), w, v, q; if (u < 0) u = 0;
      if (still) h = a.n === 'hit' ? 150 : 0;   // sumažinus judesį - ramios, bet skirtingos pozos: smūgis, bloškiamas atgal, įsirėmęs blokas
      if (u >= e4) { cv._bk = cv._tx ? { t0: a.t0 + e4, x: cv._tx } : null; cv._act = a = null; }
      else if (a.strike) {
        var gd = kick ? 3 : 1, kb = a.res === 'block', ov = a.res === 'miss';   // gd - įtampos poza (spyriui - pakeltas kelis), kb - smūgį sustabdė blokas, ov - pro šalį
        if (u < a.up) { v = out3(u / a.up); go = .82 * v; to = gd; mix = kick ? clamp(u / 36) : 0; o.ln = .11 * sin(v * PI * .8); o.hx = .022 * v; o.hy = .022 * v; dash = clamp(u / 25); }   // staigus šuolis prie pat priešininko
        else if (u < e1) { v = io((u - a.up) / a.wait); from = to = gd; go = .82 + .045 * v; o.ln = .065 - .165 * v; o.hx = .022 - .044 * v; o.hy = .022 + .020 * v; dash = clamp(1 - (u - a.up) / 70); }   // įtampa: beveik nejuda, susispaudžia
        else if (u < e2) { v = clamp((u - e1) / a.go); from = gd; to = p; mix = clamp(v / .4); go = .865 + .135 * v * v; o.ln = -.10 + .18 * out3(v); o.hx = -.022 + .045 * v; o.hy = .042 * (1 - v); sw = v; }   // kirtis
        else if (u < e3) {
          if (kb) { w = out3(clamp((h - 35) / 150)); from = to = p; go = 1 - .20 * w; sw = clamp(1 - h / 160); o.ln = .08 - (kick ? .10 : .20) * w; o.hx = .02 - .045 * w; o.hy = .016 * sin(w * PI); sx = 1 - .035 * clamp(1 - h / 90); }   // atšoka nuo dilbio su ištiesta ranka ar koja; ją sutraukia tik grįždamas
          else { h = Math.max(0, h - (ov ? 0 : STOP)); from = to = p; go = ov ? 1 + .05 * out3(clamp(h / 200)) : 1; sw = clamp(1 - h / 300); o.ln = .08 * Math.exp(-h / 170) + (ov ? .06 * clamp(h / 200) : 0); o.hx = .023 * Math.exp(-h / 240); sx = 1 + .045 * clamp(1 - h / 130); o.hy = .006 * sin(h / 300); }   // pataikęs akimirkai sustingsta, pro šalį - persveria
        } else { from = p; to = kick && r < .5 ? 3 : 1; if (kick && r >= .5) { from = 3; mix = clamp((r - .5) / .13); } else mix = clamp(r / .13); go = (kb ? .80 : ov ? 1.05 : 1) * (1 - io(r)); o.ln = kb ? (kick ? -.02 : -.12) * (1 - io(r)) : 0; o.hy = .018 * sin(r * PI); }
      } else if (a.n === 'hit') {   // pataikė: susispaudžia, tada visas liemuo bloškiamas atgal; stipriam smūgiui - dar labiau
        q = a.res === 'crit' ? 1.3 : 1; from = to = 8; if (u < e2 && !still) { dx = -.012; sx = .95; o.ln = .03; o.hy = .012; }
        else if (u < e3) { w = out3(clamp(h / 120)); dx = -.012 - .105 * q * w; o.ln = .03 - .19 * q * w * (1 - .30 * clamp((h - 130) / 240)); o.hx = -.020 * w; o.hy = .012 + .020 * sin(clamp(h / 210) * PI); sx = .95 + .05 * clamp(h / 60); }
        else { to = 1; mix = clamp((r - .18) / .24); v = 1 - io(r); dx = (-.012 - .105 * q) * v; o.ln = (.03 - .133 * q) * v; o.hx = -.020 * v; o.hy = .012 * v + .016 * sin(r * PI); }
      } else if (a.n === 'block') {   // blokas pakeltas dar prieš smūgį; smūgį sugeria keliai, liemuo palinkęs į priekį ir neatšoka
        if (u < e2 && !still) { v = clamp(u / Math.max(1, a.go)); to = 7; mix = clamp(v / .45); o.hy = .026 * out3(v); o.ln = .035 * v; }
        else if (u < e3) { from = to = 7; q = sin(clamp(h / 190) * PI); dx = -.010 * q; o.ln = .035; o.hy = .026 + .016 * q; }
        else { from = 7; to = 1; mix = clamp((r - .2) / .3); o.hy = .026 * (1 - io(r)); o.ln = .035 * (1 - io(r)); }
      } else if (a.n === 'dodge') {
        q = u < e2 ? out3(u / e2) : u < e3 ? 1 : 1 - io(r); dx = -.21 * q; o.ln = -.16 * q + (u >= e2 && u < e3 ? .035 * sin(clamp(h / 420) * PI) : 0); o.hy = .055 * q; o.hx = -.03 * q; ghost = clamp(1 - u / 420) * clamp(u / 40); if (u >= e3) dy = -.02 * sin(r * PI);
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
      if (cv._walk) {   // lieka kovos stovėsenoje ir eina prieinamuoju: svoris - ant stovinčios kojos
        var k = walk(cv, t), g0 = k.g; turn = k.f; dx = k.x; if (g0) { o.ft = g0.ft.map(function (q) { return q / K; }); o.hx = o.hx * (1 - g0.e) + (g0.j ? -.009 : .009) * g0.s; o.hy += .010 * g0.e; o.ln += (.016 + .010 * g0.s) * g0.e; } if (cv._walk && full(cv) && sheet(cv, '-g')) K2 = k;
      }
    }
    if (a || live && dx) cv._bk = null;
    shift(cv, a ? (a.step || 0) * go + dx * size * dirOf(cv) + (a.x0 ? a.x0 * (1 - io(clamp((t - a.t0) / 110))) : 0) : live && dx ? dx * size * dirOf(cv) : homing(cv, t), a && a.strike ? 2 : '');
    shade(c, n, HIP + .02, .34 - (from === 4 || from === 5 || from === 3 ? .08 : 0) - air * .9, 1 - air * 4);
    var sole = mix > .5 ? to : from; if (waist(f, sole)) soles(c, n, gap(f, sole, waist(f, sole)).ft, o.ft, (1 - air * 8) * clamp((Math.abs(turn) - .8) / .2));
    if (ghost > 0) for (var g = 2; g > 0; g--) { c.save(); c.translate(-dx * n * g * .5, 0); figure(c, f, 1, n, ghost * (.34 - g * .10), o); c.restore(); }   // išsisukus lieka tušo atspindys
    if (dash > 0 && a.step && !still) for (g = 2; g > 0; g--) { c.save(); c.translate(-.055 * g * n, 0); figure(c, f, mix > .5 ? to : from, n, dash * (.36 - g * .11), o); c.restore(); }   // staigus šuolis: už kūno trumpam lieka du blankūs jo atspindžiai
    // Uodega visada gyvena atskirai nuo kūno: ramybėje ja bėga banga, einant ji plaukia paskui, apsisukant atsilieka. Tik kitose pozose (smūgis, blokas) ji - iš piešinio
    var tail = !!TAILS[id(cv)], T = !still && st !== 'miegas' && from === 1 && to === 1 && (tail || live && (Math.abs(turn) < .995 || cv._tw)) ? follow(cv, turn, t, tail, live) : cv._tw = null; cv._bt = !!(T && tail);
    if (T) { if (live) ['hx', 'hy', 'ln'].forEach(function (q) { o[q] *= 1 - T.k; }); if (!K2 || front(turn) < .5) { c.save(); c.translate(.88 * o.hx * turn * n, (dy + .88 * o.hy + (K2 && Math.abs(turn) < .995 ? hips(f, sheet(cv, '-g'), 1) * facing(turn) : 0)) * n); trailing(c, cv, f, n, t, T, cv._bt); c.restore(); } }
    if (K2 && Math.abs(turn) < .995) { around(c, cv, f, sheet(cv, '-g'), n, t, turn); return; }   // apsisuka savais piešiniais, per priekį
    if (Math.abs(turn) < .995) { flip(turn, function (v, al) { c.save(); c.transform(v * K, 0, 0, K, HIP * n * (1 - v * K), (dy + FOOT * (1 - K)) * n); figure(c, f, 1, n, al, o, cv, t); c.restore(); }); return; }
    c.save(); c.transform(sx * turn * K, 0, 0, K, HIP * n * (1 - sx * turn * K), (dy + FOOT * (1 - K)) * n);
    if (from === to || mix <= 0) figure(c, f, from, n, 1, o, cv, t); else if (mix >= 1) figure(c, f, to, n, 1, o, cv, t); else { figure(c, f, from, n, Math.min(1, 2 * (1 - mix)), o, cv, t); figure(c, f, to, n, Math.min(1, 2 * mix), o, cv, t); }   // vienas iš dviejų visada nepermatomas - kūnas niekada neperšviečiamas
    var mk = cv._mark, pose = mix > .5 ? to : from;
    var me = mk ? t - mk.t0 : 0, mu = mk ? me / mk.ms : 0; if (mk && mu >= 1) mk = cv._mark = null;
    if (mk && mu >= 0 && mk.k !== 'block') tint(c, f, pose, n, mk, still ? 1 : mu < .06 ? mu / .06 : mu > .40 ? (1 - mu) / .60 : 1, o);
    c.restore();
    if (mk && mu >= 0) {   // smūgio vieta ekrane stovi vietoje, net kai kūną bloškia atgal; telefone ženklas santykinai didesnis
      var zz = zones(f, 1)[mk.z] || ZONE[1].krutine, hx = ((mk.at ? mk.at[0] : zz[0] + zz[2] * .8) - (a ? dx : 0)) * n, hy = (mk.at ? mk.at[1] : zz[1]) * n, hs = size < 260 ? 1.45 : 1.15;
      if (mk.k === 'block') shield(c, n, hx, hy, me, still ? mk.ms : Math.min(mk.ms, 460), Math.min(hs, 1.25)); else splash(c, n, hx, hy, me, hs * (mk.k === 'crit' ? 1.35 : 1), id(cv).length);
    }
    if (a && a.strike && sw > 0) trail(c, n, a.n, t - a.t0 - e1, spot(cv, a.n), TAILS[id(cv)]);
    if (st === 'treniruote' && a && a.strike) puff(c, n, .56, a.n === 'mawashi' ? .30 : .33, (t - a.t0 - e1 - 40) / 620, 1);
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
      shade(c, n, .50, .50, 1); c.save(); c.transform(1, 0, 0, 1 + br * .016, 0, -br * .016 * FOOT * n); figure(c, R, 2, n, 1, FLAT, null, t); c.restore(); zzz(c, n, .74, .57, t, .9); return;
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
  }, PAT = 950, JOY = 1250;   // vienas perbraukimas ir savas džiaugsmas po jo, ms
  // Kur miegančio gyvūnėlio galvos viršus trečiame langelyje - nuo čia kyla „z Z Z“ (šikšniukas kabo žemyn galva)
  var ZHEAD = { dragonling: [.80, .46], foxcub: [.78, .44], clouddragon: [.80, .44], bat: [.64, .70], owlet: [.74, .30], phoenix: [.80, .44], kitten: [.78, .46], puppy: [.74, .46], bunny: [.76, .47], axolotl: [.80, .48], turtle: [.84, .56], crab: [.66, .42], hedgehog: [.78, .46], squirrel: [.80, .46], pandacub: [.76, .38], tanuki: [.80, .48], octopus: [.78, .44], jellyfish: [.72, .34] };
  A.pat = function (heroHost, petHost) {
    if (A.spirits) {
      var sp = cvOf(heroHost, 'canvas.ink-hero');
      var companion = cvOf(petHost, 'canvas.ink-pet'), origin = now();
      if (!sp || !companion || stOf(sp) === 'miegas' || (sp._spiritPat && origin - sp._spiritPat < 1050)) return { hit: 0, end: 0 };
      sp._spiritPat = origin; sp._done = false;
      companion._act = { n: 'pat', t0: origin, ms: 1050 }; companion._done = false;
      return { hit: 350, end: 1050 };
    }
    var h = cvOf(heroHost, 'canvas.ink-hero'), p = cvOf(petHost, 'canvas.ink-pet'), none = { hit: 0, end: 0 }; if (!h || !p || !h._w || !p._w) return none; if (h._pat || h._rpat) return { hit: 0, end: 0, busy: 1 };
    var NR = rhero(h); if (NR !== false) {   // nauji piešiniai: kovotojas neina - atsisuka į gyvūnėlį ir pasilenkia, šis glaudžiasi prie rankos
      var t1 = now(), s1 = stOf(h), sp1 = p.dataset.petPic, nh = rpetHead(sp1), oq = s1 === 'miegas' ? ZHEAD[sp1] || [.78, .46] : HEAD[sp1] || [.74, .30], ok = petK(p), ha = h.getBoundingClientRect(), pa = p.getBoundingClientRect();
      var sS = pa.left + pa.width / 2 < ha.left + ha.width * (dirOf(h) > 0 ? HIP : 1 - HIP) ? -1 : 1, c0 = still || s1 === 'miegas' || !NR ? 0 : 420; h._done = p._done = false; p._walk = null;
      // K25 grotuve: atsisėda ir du kartus perbraukia (.40 ir .65), todėl visa seka ilgesnė; gyvūnėlio džiaugsmas ir širdelės - nuo pirmo prisilietimo
      var kk = c0 && k25on(h) && k25wait === 2, km = 3600, kc0 = kk ? Math.round(km * .36) : c0, kc1 = kk ? Math.round(km * .74) : c0 + PAT * 1.3;
      // Vienuolika su kadrais: stovintis atsitupia, atsisėda ir du kartus perbraukia ranka priekyje (gyvūnėlis - priekyje); sėdintys ir gulintys - kaip anksčiau
      // R10: K21, K29 medituodami glosto tuo pačiu sėdimu c2
      // R14: treniruojantis - irgi visa stovint glostymo seka kadrais (c0 → c3/c4 du kartus → c0, tada vėl kovos stovėsena vietoje), visiems 34; ne senas 420 ms pasilenkimas
      var tr = s1 === 'treniruote', mc = s1 === 'meditacija' && !!h._home && SIT_C2[NR && NR.k], ck = c0 && !kk && (s1 === '' || s1 === 'eina' || tr || mc) && sS * dirOf(h) > 0 && celOk(h);
      if (ck) { km = CELPAT; kc0 = CELTOUCH[0]; kc1 = CELTOUCH[1]; }
      // R14: jau prasidėjęs treniruotės smūgis ar blokas (kadrais) nenukertamas - baigiamas iki galo (ne ilgiau ~0,8 s), glostymas prasideda iškart po jo.
      // Gyvūnėlis atsisuka ir laukia iš karto (jo prisilietimas ir širdelės pasislenka tiek pat). Rankinis judesys ar būsenos keitimas vis tiek nutraukia (unpet)
      var a0 = h._act, lag = ck && tr && a0 && CELACT[a0.n] && !a0.sit ? a0.t0 + a0.up + (a0.wait || 0) + a0.go + a0.hold + a0.back - t1 : 0; lag = lag > 0 ? Math.min(900, Math.round(lag)) : 0;
      // R10: medituojantis savo c2 (SIT_C2) glosto sėdėdamas: kadrai c2 → c3/c4 → c2, neatsistoja.
      // R15: namie ramiai ilsėdamasis niekas nebesėdi (stovi kaip kortelėje), todėl glosto stovėdamas - kaip treniruojantis ar einant
      if (c0) { if (!lag) h._act = null; h._rpat = { t0: t1 + lag, ms: kk || ck ? km : c0 + PAT * 1.3 + 300, side: sS * dirOf(h), cel: ck, sit: !!(ck && mc), k25: kk ? (s1 === 'meditacija' || s1 === 'sit' ? 'sit' : s1 === 'treniruote' ? 'train' : '') : null }; }   // R12: K25 - nuo ko pradėjo (sėdi - lieka sėdėti, stovėjo - atsistoja)
      p._act = { n: 'pat', t0: t1, ms: lag + kc1 + JOY, c0: lag + kc0, c1: lag + kc1, side: -sS * dirOf(p), sy: 1 };
      p._hearts = { t0: t1 + lag + (still ? 0 : kc0 || 160), x: nh ? nh[0] : .5 + (oq[0] - .5) * ok - .04, y: nh ? nh[1] - .02 : FOOT - (FOOT - oq[1]) * ok - .03, n: still ? 2 : 4, ms: still ? 1600 : 2100 };
      var pend = lag + (kk || ck ? km : kc1 + JOY); h._patL = { p: p, act: p._act, hearts: p._hearts, until: t1 + pend + 600 }; h._cut = 0;   // R12: kuris gyvūnėlio džiaugsmas ir širdelės priklauso šiam glostymui (unpet)
      return { hit: lag + (kc0 || 200), end: pend };
    }
    var st = stOf(h), t0 = now(), f = sheet(h, ''), G = full(h) && sheet(h, '-g'), R = full(h) && sheet(h, '-r'); p._done = h._done = false; p._walk = null;
    if (still || st === 'miegas' || !f || full(h) && !(G && R)) {   // miegančių nežadina; kol lapai dar kraunasi ir kai judesys sumažintas, džiaugiasi tik gyvūnėlis - širdelės prie jo paties galvos
      var hq = st === 'miegas' ? ZHEAD[p.dataset.petPic] || [.78, .46] : HEAD[p.dataset.petPic] || [.74, .30], hk = petK(p); p._act = { n: 'pat', t0: t0, ms: 1900, c0: 0, c1: 1900, side: 1, sy: 1 }; p._hearts = { t0: t0 + (still ? 0 : 160), x: .5 + (hq[0] - .5) * hk - .04, y: FOOT - (FOOT - hq[1]) * hk - .03, n: still ? 2 : 4, ms: still ? 1600 : 2100 }; return { hit: 200, end: 1900 };
    }
    h._walk = h._act = null;
    var a = h.getBoundingClientRect(), b = p.getBoundingClientRect(), z = a.width / h._w || 1, S = a.width, s = b.width, ax = a.left - (h._tx || 0) * z, bx = b.left - (p._tx || 0) * z, by = b.top - (p._ty || 0) * z;
    var q = HEAD[p.dataset.petPic] || [.74, .30], k = petK(p), face = dirOf(h), hip = ax + S * (face > 0 ? HIP : 1 - HIP), headX = bx + s * (.5 + dirOf(p) * (q[0] - .5) * k), ground = a.top - (h._ty || 0) * z + S * FOOT, deep = Math.max(0, Math.min(.09 * S, by + s * FOOT - ground - .02 * S)), headH = ground + deep - (by + s * FOOT - (FOOT - q[1]) * k * s), side = headX < hip ? -1 : 1;   // deep - kiek gyvūnėlis arčiau žiūrovo: kovotojas prieidamas tiek pat priartėja
    var pose = 2, tip = [reach(h, 2) + .05, .55], rot = 0, best = 1e9, M = G && ARM[id(h)], arm = null; if (G && !M) [2, 3, 4].forEach(function (i) { var g = tipOf(G, i), d = Math.abs((FOOT - g[1]) * S - headH); if (d < best) { best = d; pose = i; tip = g; } });   // ta poza, kurios ranka arčiausiai galvos aukščio
    var hx = tip[0] - HIP, hy = tip[1] - FOOT, r = headH + hy * S, over = .03;
    if (M) {   // klūpo: kūnas truputį palinksta, o dilbis pasisuka tiek, kad pirštai atsidurtų kaip tik ant galvos
      var hh = headH / S, ox = M.o[0] / 600 - HIP, oy = FOOT - M.o[1] / 600, len = Math.hypot(M.t[0] - M.o[0], M.t[1] - M.o[1]) / 600, a0 = Math.atan2(M.o[1] - M.t[1], M.t[0] - M.o[0]); pose = 3; rot = -Math.min(.10, Math.max(0, (.38 - hh) * 1.2));
      var qx = ox * Math.cos(rot) - oy * sin(rot), qy = oy * Math.cos(rot) + ox * sin(rot), an = Math.asin(Math.max(-.85, Math.min(.60, (hh - qy) / len))); arm = an - rot - a0; hx = qx + len * Math.cos(an); r = (hh - qy - len * sin(an)) * S; over = .04;
      if (Math.abs(arm) > 1 && joint(G, 4)) { M = arm = null; rot = 0; over = .03; pose = 4; tip = tipOf(G, 4); hx = tip[0] - HIP; hy = tip[1] - FOOT; r = headH + hy * S; }   // visai žemam gyvūnėliui - žema poza, ne išsukta ranka
    }
    if (G && !M) {   // visas kūnas palinksta tik vos vos; jei to neužtenka, per sąnarį sulinksta pati ranka - plaštaka atsigula ant galvos, kad ir kokio ūgio gyvūnėlis
      rot = Math.max(-.05, Math.min(.05, r / (hx * S))); r -= rot * hx * S;
      if (Math.abs(r) > .015 * S) { var want = FOOT - headH / S, J = null; [3, 4].forEach(function (i) { var j = joint(G, i), th, e, off; if (!j) return; th = j.solve(want); e = j.at(th); e = e[e.length - 1]; off = Math.abs(e[1] - want) + Math.abs(th) * .05; if (!J || off < J.off) J = { off: off, th: th, p: i, x: e[0], y: e[1] }; }); if (J) { pose = J.p; arm = J.th; rot = 0; hx = J.x - HIP; hy = 0; r = (J.y - want) * S; } }
      if (arm == null) hx = hx * Math.cos(rot) + hy * sin(rot);
    }
    if (!G) {   // kiti kovotojai atsisėda šalia ir apkabina: ranka lieka už gyvūnėlio, todėl kumščio nesimato
      var B = big(f), w0 = .60 + DOWN, up = w0 - (.42 + DOWN), low = ((.93 - w0 + up) * B + .02) * S - headH * .70; hx = reach(h, 2) - HIP; rot = Math.max(.04, Math.min(.42, low / (hx * S))); hx = hx * Math.cos(rot) + up * B * sin(rot); over = .045;
    }
    // Žingsniai trumpi ir lėti: savo piešiniais - apie 16 % dydžio per 560 ms, stovėsenoje (prieinamuoju) - 13 % per 820 ms
    var D = headX + side * over * S - hip - side * hx * S, far = Math.abs(D) / S, N = far < .03 && deep < .01 * S ? 0 : G ? Math.max(1, Math.min(5, Math.round(far / .16))) : Math.max(1, Math.min(4, Math.round(far / .13))), pace = N * (G ? 560 : 820), home = D > 0 ? -1 : 1, pivot = G ? 440 : 300, Q = [], ms = 0;
    var add = function (n, m, o) { o.n = n; o.ms = m; o.at = ms; ms += m; Q.push(o); return o.at; }; if (!N) D = deep = 0; if (far < .03) home = -side;
    if (side !== face) add('turn', pivot, { a: face, b: side, x: 0, y: 0 }); if (N) add('go', pace, { x0: 0, x1: D, y0: 0, y1: deep, N: N, f: side });
    add('reach', G ? 260 : 660, { x: D, y: deep, f: side }); if (pose > 2) add('kneel', 340, { x: D, y: deep, f: side }); var c0 = add('pat', PAT * 2, { x: D, y: deep, f: side }); if (pose > 2) add('rise', 300, { x: D, y: deep, f: side }); add('up', G ? 160 : 460, { x: D, y: deep, f: side });
    if (N) { if (home !== side) add('turn', pivot, { a: side, b: home, x: D, y: deep }); add('go', pace, { x0: D, x1: 0, y0: deep, y1: 0, N: N, f: home }); if (home !== face) add('turn', pivot, { a: home, b: face, x: 0, y: 0 }); } else if (side !== face) add('turn', pivot, { a: side, b: face, x: 0, y: 0 });
    add('up', 160, { x: 0, y: 0, f: face });
    // pad - kiek piešinio laukas pastumiamas link gyvūnėlio: atsisukusio į kitą pusę kovotojo ranka siekia toliau, negu nuo klubų lieka vietos, ir be to plaštaka būtų nukirpta
    h._pat = { t0: t0, q: Q, face: face, z: z, S: S, G: G, R: R, pose: pose, rot: rot, arm: arm, pad: G && side !== face ? Math.max(0, Math.min(.145, hx + .045 - HIP)) : 0, box: h.closest('.dl-fig'), i: -1, s: t0, at: [c0, c0 + PAT * 2] };
    p._act = { n: 'pat', t0: t0, ms: c0 + PAT * 2 + JOY, c0: c0, c1: c0 + PAT * 2, side: (G ? side : -side * 1.5) * dirOf(p), sy: G ? Math.max(.92, Math.min(1.08, 1 - r / headH)) : 1 };   // apkabintas glaudžiasi prie kovotojo
    var lx = (headX - ax - D) / S; h._hearts = { t0: t0 + c0, x: Math.max(.10, Math.min(.90, face > 0 ? lx : 1 - lx)), y: Math.max(.30, FOOT - headH / S - .05), n: 6, ms: PAT * 2 + 900 };   // širdelės - nuo paties prisilietimo
    return { hit: c0, end: ms };
  };
  /** R12: nutraukia glostymą (A.state - tikras būsenos keitimas, A.act - svarbesnis judesys). Gyvūnėlis tik to glostymo džiaugsmą baigia per ~0,24 s (be šuoliuko po jo),
      dar neprasidėjusios širdelės nebeatsiranda, jau kylančios baigia savo kelią. Kitų gyvūnėlių judesių ir širdelių neliečia (tikrinama, ar tai tie patys objektai) */
  function unpet(cv) {   // grąžina true, jei K25 tuo metu sėdėjo (game-k25.js: stovėjęs sėdi nuo ~.12 iki ~.93 glostymo)
    if (cv && cv._spiritPat) cv._spiritPat = 0;
    var L = cv && cv._patL, P = cv && cv._rpat, t = now(); if (!P && !L) return false;
    var k = P ? (t - P.t0) / P.ms : 1, sat = !!(P && P.k25 != null && (P.k25 === 'sit' || k > .12 && k < .93)); cv._rpat = cv._patL = null; cv._done = false;
    if (!L || t >= L.until) return sat; var p = L.p, a = p._act, h = p._hearts; cv._cut = L.until; p._done = false;
    if (a && a === L.act) { var e = t - a.t0; if (e < a.c0 - 90) p._act = null; else { a.cut = 1; a.c1 = Math.min(a.c1, e); a.ms = Math.min(a.ms, e + 240); } }
    if (h && h === L.hearts) { var u = t - h.t0; if (u < 0) p._hearts = null; else if (!still) h.n = Math.max(1, Math.min(h.n, Math.floor(u / 330) + 1)); }
    return sat;
  }
  function limb(f, M) {   // trečia glostymo poza dviem sluoksniais: dilbis su plaštaka ir kūnas be jų
    if (f._limb) return f._limb; var w = f.width / 4, a = canvas(600), b = canvas(600), x = a.getContext('2d'), y = b.getContext('2d'); x.save(); route(x, M.p); x.clip(); x.drawImage(f, 2 * w, 0, w, w, 0, 0, 600, 600); x.restore();
    y.drawImage(f, 2 * w, 0, w, w, 0, 0, 600, 600); y.globalCompositeOperation = 'destination-out'; route(y, M.p); y.fill(); return (f._limb = [a, b]);
  }
  /** Glostančios rankos sąnarys (3 ir 4 poza). Ranka randama pačiame piešinyje: nuo pirštų link liemens, kol jos storis staiga išauga. arm - ranka, body - kūnas be jos, s - jos vidurio taškai;
      at(kampas) - kur jie atsiduria palenkus (pirmas trečdalis linksta palengva, dilbis su plaštaka lieka sveiki), solve(y) - koks kampas, kad pirštai būtų aukštyje y */
  function joint(f, p) {
    var C = f._jt || (f._jt = {}); if (p in C) return C[p];
    var n = 600, w = f.width / 4, A = canvas(n), B = canvas(n), x = A.getContext('2d', { willReadFrequently: true }), y = B.getContext('2d', { willReadFrequently: true }), tip = tipOf(f, p), X = Math.round(tip[0] * n) - 5, m = Math.round(tip[1] * n), end = X, first = X, R = {}, N = 12, S = [], I, D, d, e, q, a, b, k, v, i;
    x.drawImage(f, ((p - 1) % 4) * w, ((p - 1) >> 2) * w, w, w, 0, 0, n, n); y.drawImage(A, 0, 0); I = x.getImageData(0, 0, n, n); d = I.data; D = y.getImageData(0, 0, n, n); e = D.data; var on = function (u, v) { return v >= 0 && v < n && d[(v * n + u) * 4 + 3] > 110; };
    for (; X > n * .48 && end - X < n * .30; X--) {
      for (q = 0; q < 26 && !on(X, m - q) && !on(X, m + q); q++); if (q === 26) break; a = b = on(X, m - q) ? m - q : m + q; while (on(X, a - 1)) a--; while (on(X, b + 1)) b++;
      if (end - X > 36 && b - a > n * .19) break; R[X] = [a, b]; first = X; m = Math.round(m * .6 + (a + b) * .2);
    }
    if (end - first < n * .10) return (C[p] = null);
    for (k = 0; k <= N; k++) { X = Math.round(first + (end - first) * k / N); S.push([X / n, (R[X][0] + R[X][1]) / 2 / n]); } S = S.map(function (s, k) { return k && k < N ? [s[0], (S[k - 1][1] + s[1] * 2 + S[k + 1][1]) / 4] : s; });
    for (v = 0; v < n; v++) for (X = 0; X < n; X++) { i = (v * n + X) * 4 + 3; if (!d[i]) continue; q = X > end ? Math.abs(v - tip[1] * n) < n * .07 : X >= first - 2 && v >= (R[Math.max(first, X)] || [1e9])[0] - 4 && v <= (R[Math.max(first, X)] || [0, -1])[1] + 4; if (!q) d[i] = 0; else if (X > first + 8) e[i] = 0; }
    x.putImageData(I, 0, 0); y.putImageData(D, 0, 0);
    var at = function (th) { var P = [[S[0][0], S[0][1]]], g = [], k, vx, vy; for (k = 0; k < N; k++) { g[k] = th * Math.min(1, (k + 1) / 5); vx = S[k + 1][0] - S[k][0]; vy = S[k + 1][1] - S[k][1]; P.push([P[k][0] + vx * Math.cos(g[k]) + vy * sin(g[k]), P[k][1] - vx * sin(g[k]) + vy * Math.cos(g[k])]); } P.a = g; return P; };
    return (C[p] = { arm: A, body: B, s: S, at: at, solve: function (y) { var lo = -1.05, hi = 1.05, i, k; for (i = 0; i < 22; i++) { k = (lo + hi) / 2; if (at(k)[N][1] > y) lo = k; else hi = k; } return (lo + hi) / 2; } });
  }
  function pic(c, cv, f, p, n, al, L, rot, ln, t, arm) {
    c.save(); c.translate(HIP * n, FOOT * n); c.scale(L, 1); c.rotate(-rot); c.transform(1, 0, -ln, 1, 0, 0); c.translate(-HIP * n, -FOOT * n); var M = p === 3 && arm != null && ARM[id(cv)], J = p > 2 && arm != null && !M && joint(f, p);
    if (M) { var q = limb(f, M), x = M.o[0] / 600 * n, y = M.o[1] / 600 * n; c.globalAlpha = al; c.save(); c.translate(x, y); c.rotate(-arm); c.translate(-x, -y); c.drawImage(q[0], 0, 0, n, n); c.restore(); var B = still || !HTAIL[id(cv)] ? null : bend(q[1], 0, 0, 600, n, SOFT.uodega, t, cv._sp ? cv._sp.x : 0); c.drawImage(B || q[1], 0, 0, n, n); c.globalAlpha = 1; }
    else if (J) {   // ranka - trumpais ruoželiais nuo peties iki pirštų, kiekvienas palinkęs truputį daugiau
      var E = still || !HTAIL[id(cv)] ? null : bend(J.body, 0, 0, 600, n, SOFT[HTAIL[id(cv)]], t, cv._sp ? cv._sp.x : 0), K = J.at(arm), N = J.s.length - 1, k, s, sx, sw; c.globalAlpha = al; c.drawImage(E || J.body, 0, 0, n, n);
      for (k = 0; k < N; k++) { s = J.s[k]; sx = s[0] * 600 - (k ? 9 : 2); sw = Math.min(600 - sx, (J.s[k + 1][0] - s[0]) * 600 + (k === N - 1 ? 60 : 18)); c.save(); c.translate(K[k][0] * n, K[k][1] * n); c.rotate(-K.a[k]); c.translate(-s[0] * n, -s[1] * n); c.drawImage(J.arm, sx, 0, sw, 600, sx / 600 * n, 0, sw / 600 * n, n); c.restore(); } c.globalAlpha = 1;
    }
    else figure(c, f, p, n, al, FLAT, cv, t); c.restore();
  }
  function patHero(cv, f, n, size, t) {   // vienas glostymo kadras; false - viskas baigta
    var P = cv._pat, u = t - P.t0, e = null, i; for (i = 0; i < P.q.length; i++) if (u < P.q[i].at + P.q[i].ms) { e = P.q[i]; break; }
    if (!e) { cv._pat = null; cv._next = 0; if (P.box) P.box.classList.remove('glosto'); shift(cv, 0); return false; }
    var sn = cv._snap || (cv._snap = document.createElement('canvas')), x = e.x || 0, y0 = e.y || 0, v = clamp((u - e.at) / e.ms), c = cv.getContext('2d'), d = 0, seat = false, KB = big(f), g = null;
    if (e.n === 'go') {   // eina: kūnas slenka, stovinti pėda - ne. Su savo piešiniais žingsniuoja, kiti prieina stovėsenoje
      var dy = (e.y1 - e.y0) / P.S; g = P.R ? gait(v, Math.abs(e.x1 - e.x0) / P.S, dy, e.N, .022, gap(f, 1, waist(f, 1)).ft) : gait(v, Math.abs(e.x1 - e.x0) / P.S, dy, 2 * e.N, .015); x = e.x0 + (e.x1 < e.x0 ? -1 : 1) * g.x * P.S; y0 = e.y0 + g.y * P.S;
    }
    if (!P.G && (e.n === 'pat' || e.n === 'reach' || e.n === 'up' && i < P.q.length - 1)) { d = e.n === 'pat' ? 1 : e.n === 'reach' ? io(clamp((v - .42) / .58)) : 1 - io(clamp(v / .42)); seat = e.n === 'pat' || (e.n === 'reach' ? v > .28 : v < .58); }
    var key = i + (seat ? d > .3 ? 'h' : 's' : '');
    if (P.i !== key) { if (sn.width !== n) sn.width = sn.height = n; var y = sn.getContext('2d'); y.clearRect(0, 0, n, n); if (cv.width === n) y.drawImage(cv, 0, 0); P.so = P.i === -1 ? 0 : -P.pad; P.i = key; P.s = t; if (P.box) P.box.classList.toggle('glosto', !!P.G && /reach|kneel|pat|rise/.test(e.n)); }   // kita poza įsilieja per 130 ms; tiesiama ranka - virš gyvūnėlio, o uodega apsisukant (ir apkabinanti ranka) - už jo
    if (cv.width !== n) cv.width = cv.height = n; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, n, n); c.imageSmoothingQuality = 'high'; c.setTransform(1, 0, 0, 1, P.pad * n, 0); shade(c, n, HIP + .02, .35, 1);
    var k = clamp((t - P.s) / 130), al = k < 1 ? Math.min(1, .15 + k * 1.5) : 1, L = (e.f || 1) * P.face, G = P.G, W = e.n === 'pat' ? (u - e.at) / PAT % 1 : 0; if (k < 1) { c.globalAlpha = 1 - k * k; c.drawImage(sn, P.so * n, 0); c.globalAlpha = 1; }
    var tv = e.n === 'turn' ? e.a * P.face * Math.cos(v * PI) : L, own = /turn|go|up/.test(e.n) && !seat, T = Math.abs(tv) < .995 || cv._tw || g && TAILS[id(cv)] ? follow(cv, tv, t, !!g) : null; cv._bt = !!(T && own && TAILS[id(cv)]); if (T && own && !(e.n === 'turn' && G && front(tv) >= .5)) { c.save(); c.translate(0, (e.n === 'turn' && G ? hips(f, G, 1) * facing(tv) : g && P.R ? hips(f, P.R, 3) * Math.min(1, 2 * g.e) : 0) * n); trailing(c, cv, f, n, t, T, cv._bt); c.restore(); }
    if (e.n === 'turn') { if (G) around(c, cv, f, G, n, t, tv); else flip(tv, function (w, a) { c.save(); mirror(c, n, w, KB); figure(c, f, 1, n, al * a, FLAT, cv, t); c.restore(); }); }
    else if (g) {
      c.save(); mirror(c, n, L, KB); if (P.R) stride(c, cv, f, P.R, n, t, g); else figure(c, f, 1, n, 1, { hx: (g.j ? -.009 : .009) * g.s, hy: .010 * g.e, ln: (.016 + .010 * g.s) * g.e, br: 1, ft: g.ft.map(function (q) { return q / KB; }) }, cv, t); c.restore();
    } else if (G) {
      var rot = 0, ln = 0, p = 1, bow = null, lift = W < .18 ? 1 - W / .18 : W > .80 ? (W - .80) / .20 : 0;
      if (e.n === 'reach') { p = 2; rot = P.pose === 2 ? (P.rot + .07) * io(v) : 0; } else if (e.n === 'kneel') { p = P.pose === 4 && v > .5 ? 4 : 3; rot = (P.rot + (P.arm == null ? .07 : 0)) * io(v); if (P.arm != null) bow = (P.arm + .30) * io(v); } else if (e.n === 'pat') { p = P.pose; rot = P.rot + (P.arm == null ? .07 * io(lift) : 0); if (P.arm != null) bow = P.arm + .30 * io(lift); ln = .075 * Math.cos(clamp((W - .18) / .62) * PI) * (1 - lift * .4); } else if (e.n === 'rise') p = 2;
      if (p === 1) { c.save(); mirror(c, n, L); figure(c, f, 1, n, al, FLAT, cv, t); c.restore(); } else pic(c, cv, G, p, n, al, L, rot, ln, t, p === P.pose ? bow : null);
    } else {   // kiti kovotojai: atsisėda šalia, apkabina ir du kartus priglaudžia
      var w2 = e.n === 'pat' ? sin(W * PI) : 0; c.save(); mirror(c, n, L);
      if (seat) { var l = lay(3, n); sitting(l, cv, f, n, t, 'sit', { k: d, rot: P.rot * d + .03 * w2, ln: .04 * d - .05 * w2 }); c.globalAlpha = al; c.drawImage(l.canvas, 0, 0); }
      else { c.transform(KB, 0, 0, KB, HIP * n * (1 - KB), FOOT * n * (1 - KB)); figure(c, f, 1, n, al, { hx: 0, hy: e.n === 'reach' ? .10 * io(clamp(v / .28)) : i < P.q.length - 1 ? .10 * (1 - io(clamp((v - .58) / .42))) : 0, ln: 0, br: 1 }, cv, t); }
      c.restore();
    }
    shift(cv, x / P.z - P.pad * size * P.face, 3, y0 / P.z); return true;
  }

  // ---------- „Ink Shadow“ kovotojai ir gyvūnėliai (nuo 2026-12-17): vienas piešinys pozai (stovi, medituoja). Juda tik visas kūnas - pasislenka, pasvyra, atsisuka; nelankstomas ir nesuplojamas ----------
  // Matai - app/game_roster.php (katalogo roster, rosterPets): [plotis, aukštis, pėdų taškas x, y, vienetas, matoma dalis…]. Pėdos langelyje ten pat, kur senų lapų: (HIP, FOOT)
  var RS = function () { return cat().roster || {}; }, RP = function () { return cat().rosterPets || {}; }, SIMG = {}, RFIT = {}, PFIT = .80, RLIT = {}, RLN = 0, rlitTh = '';
  // v2.25: išmatuota (72 piešiniai) - šių originalai žiūri į kairę. Piešiant atverčiama apie pėdas vieną kartą, kad žaidėjas visada žiūrėtų į dešinę;
  // priešininko CSS atspindys lieka po to. K25 grotuvas kryptį žino pats, K31 (iš priekio) - neliečiamas
  var FLIPI = { icepanda: 1, bison: 1, moth: 1, toad: 1, beetle: 1, ghost: 1, frog: 1, crane: 1, kitsune9: 1, swolf: 1, moonwolf: 1, ram: 1, gdragon: 1, lava: 1 };
  var FLIPM = { beetle: 1, ghost: 1, frog: 1, swolf: 1, moonwolf: 1, ram: 1, gdragon: 1, lava: 1 };   // K20 (kitsune9) sėdėdamas jau žiūri į dešinę
  var flipOf = function (k, med) { return !!(med ? FLIPM : FLIPI)[k]; };
  // R15: namie ramiai stovint - tas pats piešinys, kaip inventoriaus peržiūroje (assets/Kxx-idle, gyvas), visiems 34.
  // Namų poilsio rinkinys rest/assets/ (rankos nuleistos) nebenaudojamas; failai lieka. K25 - savo grotuve
  // K20 šešių kaspinų eilė pataisyta (rest/assets/K20-idle-*; originalai nepakeisti): gyvas ir ramus piešinys, kortelės. Katalogas idleOvr - tik kai visi failai vietoje
  var idleAlt = function (k) { return (cat().idleOvr || {})[k] || ''; };
  // Miega gulėdamas: sleep/Kxx.webp (galva kairėje). Katalogas sleep - tik tikrai esantys failai; nėra - kaip anksčiau
  var lieImg = function (k) { var f = (cat().sleep || {})[k]; return f ? shot('sleep/' + f) : false; };
  var liveQ = function () { return '?v=' + (cat().liveV || 1); };   // gyvų piešinių duomenys pasikeitus - iš naujo
  function shot(name) {   // Image - paruoštas, null - dar kraunasi, false - nėra (tada senas lapas)
    var i = SIMG[name]; if (!i) { i = SIMG[name] = new Image(); i.decoding = 'async'; i.onload = function () { i.ok = 1; rearm(); }; i.onerror = function () { i.bad = 1; rearm(); }; i.src = (cat().rosterImg || '/img/zaidimas/ink-shadow/') + name + '.webp?v=' + (cat().rosterV || 1); }
    return i.ok ? i : i.bad ? false : null;
  }
  // Piešinys įsikrovė ar nepavyko: baigtos drobės (ir sumažinus judesį) persipiešia vieną kartą - be laukimo ratu
  function rearm() { var l = document.querySelectorAll('canvas.ink-hero, canvas.ink-pet'); for (var j = 0; j < l.length; j++) l[j]._done = false; }
  /** Naujas kovotojo piešinys: {r, k, im, md} | null - dar kraunasi | false - jo nėra (senas lapas) */
  function rhero(cv) {
    var k = cv && cv.dataset && cv.dataset.ink, r = k && RS()[k]; if (!r) return false; var o = idleAlt(k), a = o ? shot('rest/assets/' + o + '-idle-still') : false; if (a === false) a = shot('fighters/' + k + '-idle'); if (!a) return a;
    var b = shot('fighters/' + k + '-meditate'); a._fl = flipOf(k); if (b) b._fl = flipOf(k, 1); return { r: r, k: k, im: a, md: b || a };
  }
  var isR = function (cv) { return rhero(cv) !== false; };   // naujas arba dar kraunasi - seno lapo neprašoma
  function rpet(sp) { var r = RP()[sp]; if (!r) return false; var a = shot('pets/' + sp); return a ? { r: r, im: a } : a; }
  function rfit(k, r) {   // kiek manifesto vienetų telpa langelyje: pėdos ant (HIP, FOOT), abi pozos visos matomos
    if (RFIT[k]) return RFIT[k]; var u = r[4], L = .01, R = .01, T = .01;
    [r[5], r[6]].forEach(function (b, i) { if (b) { var l = (r[2] - b[0]) / u, rr = (b[0] + b[2] - r[2]) / u, f = flipOf(k, i); L = Math.max(L, f ? rr : l); R = Math.max(R, f ? l : rr); T = Math.max(T, (r[3] - b[1]) / u); } });   // atverstos pozos kraštai susikeičia
    return (RFIT[k] = Math.min(1, (HIP - .015) / L, (1 - HIP - .015) / R, (FOOT - .02) / T));
  }
  /** Matoma kovotojo dalis langelyje [kairė, viršus, dešinė, apačia] (dalimis); med - medituojančio */
  function rbox(cv, med) {
    var h = rhero(cv); if (!h) return null; var r = h.r, s = rfit(h.k, r) / r[4], b = r[med ? 6 : 5] || r[5], l = (b[0] - r[2]) * s, w = b[2] * s;
    if (flipOf(h.k, med && r[6])) l = -l - w;   // atverstas piešinys: matoma dalis - veidrodiškai apie pėdas
    return [HIP + l, FOOT + (b[1] - r[3]) * s, HIP + l + w, FOOT + (b[1] + b[3] - r[3]) * s];
  }
  function rzones(cv) {   // kūno vietos pagal matomą dalį (kovotojai žiūri į dešinę): galva viršuje ir priekyje, krūtinė, pilvas, kojos
    var b = rbox(cv); if (!b) return null; var H = b[3] - b[1], W = b[2] - b[0], x = (b[0] + b[2]) / 2 + W * .06, r = Math.min(.12, W * .28);
    return { galva: [x + W * .08, b[1] + H * .15, r * .85, H * .09], krutine: [x, b[1] + H * .37, r, H * .09], pilvas: [x, b[1] + H * .56, r * .95, H * .08], kojos: [x - W * .04, b[1] + H * .83, r * 1.35, H * .13] };
  }
  var RHY = { punch: .37, mawashi: .15, yoko: .56, sweep: .90 };
  function rspot(cv, name) { var b = rbox(cv); return b ? [b[2] - .01, b[1] + (b[3] - b[1]) * (RHY[name] || .4)] : [.78, HITY[name] || .42]; }
  /** Vietos oras kaip seniems lapams: tušas truputį pakrypsta į vietos šešėlių spalvą, prie kojų - į žemės. Tik dideliems piešiniams (kortelėms - tiesiai) */
  function rlit(im, key) {
    var th = document.body.dataset.theme || '', a = HAZE[th]; if (!a) return im; if (rlitTh !== th || RLN > 10) { rlitTh = th; RLIT = {}; RLN = 0; } if (RLIT[key] && RLIT[key]._src === im) return RLIT[key];   // _src: kol meditacijos piešinys kraunasi, md = stovėsena - jos kopija neturi likti

    var w = im.naturalWidth, h = im.naturalHeight, o = document.createElement('canvas'), c, g; o.width = w; o.height = h; c = o.getContext('2d'); c.drawImage(im, 0, 0); c.globalCompositeOperation = 'source-atop';
    c.globalAlpha = .07; c.fillStyle = a[0]; c.fillRect(0, 0, w, h); c.globalAlpha = 1; g = c.createLinearGradient(0, h * .55, 0, h); g.addColorStop(0, a[1] + '00'); g.addColorStop(1, a[1] + '2E'); c.fillStyle = g; c.fillRect(0, h * .55, w, h * .45);
    RLN++; o._fl = im._fl; o._src = im; return (RLIT[key] = o);
  }
  /** Vienas piešinys: pėdų taškas → (HIP + x, FOOT + y) langelio dalimis, U - mastelis, rot - pasvirimas apie pėdas, fl - atsisukęs */
  function rput(c, im, r, U, n, x, y, rot, al, fl) {
    if (al <= 0 || !im) return; var s = U * n / r[4]; c.save(); c.globalAlpha = al == null ? 1 : Math.min(1, al); c.translate((HIP + (x || 0)) * n, (FOOT + (y || 0)) * n); if (rot) c.rotate(rot); if (!!fl !== !!im._fl) c.scale(-1, 1);   // _fl - originalas žiūri į kairę
    c.drawImage(im, -r[2] * s, -r[3] * s, r[0] * s, r[1] * s); c.restore();
  }
  function rfitCard(c, im, b, n, w, h, W0) {   // kortelėje: visa matoma dalis per vidurį, pėdos prie apačios; W0 - manifesto plotis (jei piešinys kitokio dydžio, pvz. K20 pataisytas)
    var k = Math.min(h * n / b[3], w * n / b[2]), q = W0 ? (im.naturalWidth || im.width || W0) / W0 : 1; c.drawImage(im, b[0] * q, b[1] * q, b[2] * q, b[3] * q, (n - b[2] * k) / 2, .955 * n - b[3] * k, b[2] * k, b[3] * k);
  }
  function rtint(c, im, r, U, n, X, Y, rot, z, k) {   // pataikyta vieta trumpam parausta - tik ant paties kūno
    if (tmp.width !== n) tmp.width = tmp.height = n; var x = tmp.getContext('2d'), g; x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, n, n); rput(x, im, r, U, n, X, Y, rot, 1);
    x.globalCompositeOperation = 'source-in'; g = x.createRadialGradient(z[0] * n, z[1] * n, 0, z[0] * n, z[1] * n, Math.max(z[2], z[3]) * 1.5 * n); g.addColorStop(0, COL.hit); g.addColorStop(.6, COL.hit); g.addColorStop(1, COL.hit + '00'); x.fillStyle = g; x.fillRect(0, 0, n, n); x.globalCompositeOperation = 'source-over';
    c.save(); c.globalAlpha = .55 * k; c.globalCompositeOperation = 'multiply'; c.drawImage(tmp, 0, 0); c.globalAlpha = .30 * k; c.globalCompositeOperation = 'screen'; c.drawImage(tmp, 0, 0); c.restore();
  }
  function futon(c, n, b, t) {   // miega vietoje: atsiranda čiužinys, kojas užkloja antklodė
    var P = pal(), x0 = Math.max(.02, b[0] - .07), x1 = Math.min(.98, b[2] + .07), y = FOOT + .006, H = b[3] - b[1], top = b[1] + H * .62, br = still ? 0 : .004 * sin(t / 1250);
    c.save(); c.lineJoin = c.lineCap = 'round'; c.lineWidth = n * .007; c.strokeStyle = INK; c.fillStyle = P.card;
    c.beginPath(); c.moveTo(x0 * n, y * n); c.quadraticCurveTo(x0 * n, (y - .038) * n, (x0 + .035) * n, (y - .038) * n); c.lineTo((x1 - .035) * n, (y - .038) * n); c.quadraticCurveTo(x1 * n, (y - .038) * n, x1 * n, y * n); c.closePath(); c.fill(); c.stroke(); c.restore();
    return function () {   // antklodė - virš kūno
      var l = Math.max(x0 + .02, b[0] - .02), rr = Math.min(x1 - .02, b[2] + .02); c.save(); c.lineJoin = c.lineCap = 'round'; c.lineWidth = n * .008; c.strokeStyle = INK; c.fillStyle = P.accent;
      c.beginPath(); c.moveTo(l * n, (y - .02) * n); c.quadraticCurveTo((l - .01) * n, (top + .02) * n, (l + .05) * n, (top - br) * n); c.bezierCurveTo((l + (rr - l) * .4) * n, (top - .03 - br) * n, (l + (rr - l) * .7) * n, (top + .02 - br) * n, (rr - .03) * n, (top + .01) * n); c.quadraticCurveTo((rr + .01) * n, (top + .05) * n, rr * n, (y - .02) * n); c.closePath(); c.fill(); c.stroke();
      c.globalAlpha = .7; c.lineWidth = n * .005; [[.30, .25], [.55, .5], [.78, .3]].forEach(function (q) { c.beginPath(); c.moveTo((l + (rr - l) * q[0]) * n, (top + .03) * n); c.quadraticCurveTo((l + (rr - l) * q[0] + .02) * n, (top + (y - top) * q[1] + .03) * n, (l + (rr - l) * q[0] - .01) * n, (y - .03) * n); c.stroke(); }); c.restore();
    };
  }
  function cushion(c, n, b) {   // medituoja ant plokščios pagalvėlės, ne ant plikos žemės (Deividas: „ant pagalvės bent jau kažkaip“)
    var P = pal(), x0 = Math.max(.03, b[0] - .035), x1 = Math.min(.97, b[2] + .035), y = FOOT + .01, h = .034, rd = .018;
    c.save(); c.lineJoin = c.lineCap = 'round'; c.lineWidth = n * .007; c.strokeStyle = INK; c.fillStyle = P.accent;
    c.beginPath(); c.moveTo((x0 + rd) * n, (y - h) * n); c.lineTo((x1 - rd) * n, (y - h) * n); c.quadraticCurveTo(x1 * n, (y - h) * n, x1 * n, (y - h / 2) * n); c.quadraticCurveTo(x1 * n, y * n, (x1 - rd) * n, y * n);
    c.lineTo((x0 + rd) * n, y * n); c.quadraticCurveTo(x0 * n, y * n, x0 * n, (y - h / 2) * n); c.quadraticCurveTo(x0 * n, (y - h) * n, (x0 + rd) * n, (y - h) * n); c.closePath(); c.fill(); c.stroke();
    c.globalAlpha = .45; c.lineWidth = n * .004; c.beginPath(); c.moveTo((x0 + .04) * n, (y - h * .5) * n); c.lineTo((x1 - .04) * n, (y - h * .5) * n); c.stroke(); c.restore();
  }
  /** Miega gulėdamas - savas piešinys (sleep/Kxx.webp, galva kairėje, neapverčiamas, proporcijos - originalo).
      Ant nupieštos lovos (layout(): data-spot="bed", data-bedw) - lovos pločio, apačia ant čiužinio; kitur - ant žemo futono, ilgis ~ stovinčio ūgis. Kvėpuoja ir švyti vos vos, „z Z Z“ - virš galvos */
  function rlie(c, cv, n, size, t, im) {
    var host = cv.closest('[data-spot]'), bw = host && host.dataset.spot === 'bed' ? +host.dataset.bedw || 0 : 0, rb = rbox(cv), iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    var w = bw ? Math.min(.86, bw / size) : Math.min(.76, rb ? (rb[3] - rb[1]) * 1.05 : .7), h = w * ih / iw, x0 = (bw ? HIP : .40) - w / 2, y1 = bw ? FOOT : FOOT - .02, br = still ? 0 : sin(t / 1500 + (cv._ph || 0));
    if (!bw) { shade(c, n, x0 + w / 2, w * .58, 1); mat(c, n, x0, x0 + w, y1); }
    var lt = (LIGHT[document.body.dataset.theme] || LIGHT.light)[0], gx = (x0 + w * .32) * n, gy = (y1 - h * .5) * n, g = c.createRadialGradient(gx, gy, 0, gx, gy, w * .6 * n), al = ('0' + Math.round((.13 + .04 * br) * 255).toString(16)).slice(-2);
    g.addColorStop(0, lt + al); g.addColorStop(1, lt + '00'); c.save(); c.fillStyle = g; c.fillRect(0, 0, n, n); c.restore();
    c.save(); c.translate(0, y1 * n); c.scale(1, 1 + .012 * br); c.drawImage(im, x0 * n, -h * n, w * n, h * n); c.restore();   // kvėpuoja - nuo apačios
    ZD = 1; zzz(c, n, x0 + w * .16, Math.max(.08, y1 - h - .01), t, .8);
  }
  function mat(c, n, x0, x1, y) {   // žemas futonas (ne dėžė, be antklodės): plonas čiužinys su siūle, pagalvėlė kairėje po galva
    var P = pal(), l = (x0 - .025) * n, r = (x1 + .02) * n, top = (y - .006) * n, bot = (y + .02) * n, rd = (bot - top) / 2;
    c.save(); c.lineJoin = c.lineCap = 'round'; c.lineWidth = n * .0045; c.strokeStyle = INK; c.fillStyle = P.card;
    c.beginPath(); c.moveTo(l + rd, top); c.lineTo(r - rd, top); c.arc(r - rd, top + rd, rd, -PI / 2, PI / 2); c.lineTo(l + rd, bot); c.arc(l + rd, top + rd, rd, PI / 2, PI * 1.5); c.closePath(); c.fill(); c.stroke();
    c.globalAlpha = .3; c.beginPath(); c.moveTo(l + rd * 2.2, top + rd); c.lineTo(r - rd * 2.2, top + rd); c.stroke(); c.globalAlpha = 1;
    c.beginPath(); c.ellipse(l + (x1 - x0) * n * .11, top - n * .008, n * .05, n * .014, -.05, 0, PI * 2); c.fill(); c.stroke(); c.restore();
  }
  /** Naujo kovotojo kadras vienai būsenai (s): stovi, treniruojasi, medituoja, sėdi, miega; smūgiai ir kiti judesiai - visu kūnu */
  function rpaint(c, cv, R, n, size, t, s, cover) {
    var r = R.r, U = rfit(R.k, r), med = seated(s) || s === 'miegas', a = cv._act, ph = cv._ph || (cv._ph = Math.random() * 6), x = 0, y = 0, rot = 0, dx = 0, ghost = 0, dash = 0, mix = med ? 1 : 0, sw = 0, e1 = 0, fl = 0, lean = 0;
    if (a) {
      var u = Math.max(0, t - a.t0), e2, e3, e4, h, rr, v, w, q; e1 = a.up + (a.wait || 0); e2 = e1 + a.go; e3 = e2 + a.hold; e4 = e3 + a.back; h = u - e2; rr = clamp((u - e3) / a.back); if (still) h = a.n === 'hit' ? 150 : 0;
      if (u >= e4) { cv._bk = cv._tx ? { t0: a.t0 + e4, x: cv._tx } : null; cv._act = a = null; }
      else if (a.strike) {   // šuolis prie priešininko, akimirka įtampos, kirtis visu kūnu; be priešininko - tik žingsnelis į priekį
        var kb = a.res === 'block', ov = a.res === 'miss', go;
        if (u < a.up) { v = out3(u / a.up); go = .82 * v; rot = .035 * v; dash = clamp(u / 25); }
        else if (u < e1) { v = io((u - a.up) / a.wait); go = .82 + .045 * v; rot = .035 - .06 * v; dash = clamp(1 - (u - a.up) / 70); }
        else if (u < e2) { v = clamp((u - e1) / a.go); go = .865 + .135 * v * v; rot = -.025 + .10 * out3(v); sw = v; }
        else if (u < e3) { if (kb) { w = out3(clamp((h - 35) / 150)); go = 1 - .20 * w; rot = .075 - .11 * w; sw = clamp(1 - h / 160); } else { h = Math.max(0, h - (ov ? 0 : STOP)); go = ov ? 1 + .05 * out3(clamp(h / 200)) : 1; rot = .075 * Math.exp(-h / 170) + (ov ? .03 * clamp(h / 200) : 0); sw = clamp(1 - h / 300); } }
        else { go = (kb ? .80 : ov ? 1.05 : 1) * (1 - io(rr)); rot = kb ? -.02 * (1 - io(rr)) : 0; }
        if (a.step) dx = 0; else x = .06 * go; a.go_ = go;
      } else if (a.n === 'hit') { q = a.res === 'crit' ? 1.3 : 1; if (u < e2 && !still) { dx = -.012; rot = .02; } else if (u < e3) { w = out3(clamp(h / 120)); dx = -.012 - .095 * q * w; rot = .02 - .085 * q * w; } else { v = 1 - io(rr); dx = (-.012 - .095 * q) * v; rot = (.02 - .085 * q) * v; } }
      else if (a.n === 'block') { if (u < e2 && !still) { v = clamp(u / Math.max(1, a.go)); rot = -.02 * v; } else if (u < e3) { q = sin(clamp(h / 190) * PI); dx = -.012 * q; rot = -.02 - .02 * q; } else rot = -.02 * (1 - io(rr)); }
      else if (a.n === 'dodge') { q = u < e2 ? out3(u / e2) : u < e3 ? 1 : 1 - io(rr); dx = -.21 * q; rot = -.07 * q; ghost = clamp(1 - u / 420) * clamp(u / 40); }
      else if (a.n === 'lose') { q = u < e2 ? io(clamp(u / Math.max(1, e2))) : u < e3 ? 1 : 1 - io(rr); mix = med ? 1 : q; rot = med ? 0 : .05 * q * (1 - q); }   // pralaimėjęs nusilenkia ir atsisėda
      else if (a.n === 'win') { if (u >= e2 && u < e3) { q = Math.abs(sin(h / 190)); y = -.09 * q * clamp(1.15 - h / Math.max(300, a.hold)); } else if (u < e2) y = .006 * sin(clamp(u / Math.max(1, e2)) * PI); mix = 0; }
    }
    var P = cv._rpat;   // glosto: atsisuka į gyvūnėlį ir pasilenkia link jo
    // v2.25: gyvūnėlis priekyje - kovotojas neatsisuka, neina ir nepasislenka: tik atsisėda (jei stovėjo) ir vos palinksta į jo pusę
    if (P) { var pu = t - P.t0; if (pu >= P.ms) cv._rpat = P = null; else { fl = 0; lean = io(clamp((pu - 120) / 320)) * (1 - io(clamp((pu - P.ms + 480) / 300))); rot = .05 * lean * (P.side < 0 ? -1 : 1); dx = 0; if (!med && s !== 'miegas') mix = Math.min(1, lean * 1.25); } }
    var live = !a && !P && !still && (cv._home || s === 'treniruote'); if (live && !med) { y = -.004 * (1 + sin(t / 900 + ph)); rot = .003 * sin(t / 1270 + ph); }   // namie kvėpuoja: vos vos pakyla ir nusileidžia
    if (a || P) cv._bk = null;
    if (s === cv._st) shift(cv, a ? (a.step || 0) * (a.go_ || 0) + dx * size * dirOf(cv) + (a.x0 ? a.x0 * (1 - io(clamp((t - a.t0) / 110))) : 0) : P ? dx * size * dirOf(cv) : homing(cv, t), a && a.strike || P ? 2 : '');
    if (cv._home) { var LY = lieImg(R.k); if (s === 'miegas' && !a && !P && LY) { rlie(c, cv, n, size, t, n >= 260 ? rlit(LY, R.k + 's') : LY); return; } }   // miega gulėdamas; piešinys kraunasi iš anksto, o kol kraunasi - kaip anksčiau (niekada tuščia)
    // R15: ramus piešinys (kol gyvas kraunasi, be WebGL, sumažinus judesį) - pati kortelės nuotrauka (R.im), todėl įsikrovęs gyvas sluoksnis nepakeičia kūno
    var B = rbox(cv, mix > .5), bed = null, big = n >= 260, im = big ? rlit(R.im, R.k + 'i') : R.im, md = big ? rlit(R.md, R.k + 'm') : R.md, spot = spotOf(cv);
    if (s === 'meditacija') enso(c, n, t);
    if (s === 'miegas' && spot !== 'bed') bed = futon(c, n, B, t); else if (s !== 'miegas') shade(c, n, (B[0] + B[2]) / 2 + x, Math.max(.16, (B[2] - B[0]) * .62), 1 + y * 8);   // ant nupieštos lovos - be antro čiužinio
    if (s === 'meditacija' && mix > .5 && spot !== 'cushion') cushion(c, n, B);
    if (cover) { if (bed) bed(); }   // gyvas piešinys uždengia ramų - piešiama tik aplinka
    else {
      if (ghost > 0) for (var g = 2; g > 0; g--) rput(c, im, r, U, n, x - dx * g * .5, y, rot, ghost * (.34 - g * .10));   // išsisukus lieka tušo atspindys
      if (dash > 0 && a && a.step && !still) for (g = 2; g > 0; g--) rput(c, im, r, U, n, x - .055 * g, y, rot, dash * (.34 - g * .11));
      var put = function (al) { if (fl > 0 && fl < 1) { rput(c, mix > .5 ? md : im, r, U, n, x, y, rot, Math.min(1, 2 * (1 - fl)) * al); rput(c, mix > .5 ? md : im, r, U, n, x, y, rot, Math.min(1, 2 * fl) * al, 1); } else rput(c, mix > .5 ? md : im, r, U, n, x, y, rot, al, fl >= 1); };
      if (mix > 0 && mix < 1) { rput(c, im, r, U, n, x, y, rot, Math.min(1, 2 * (1 - mix))); rput(c, md, r, U, n, x, y, rot, Math.min(1, 2 * mix)); } else put(1);   // vienas iš dviejų visada nepermatomas
      if (bed) bed();
    }
    var mk = cv._mark, me = mk ? t - mk.t0 : 0, mu = mk ? me / mk.ms : 0; if (mk && mu >= 1) mk = cv._mark = null;
    if (mk && mu >= 0) {   // smūgio vieta ekrane stovi vietoje, net kai kūną bloškia atgal
      var Z = rzones(cv) || ZONE[1], zz = Z[mk.z] || Z.krutine, hx = (mk.at ? mk.at[0] : zz[0] + zz[2] * .8) - (a ? dx : 0), hy = mk.at ? mk.at[1] : zz[1], hs = size < 260 ? 1.45 : 1.15;
      if (mk.k !== 'block' && !cover) rtint(c, mix > .5 ? md : im, r, U, n, x, y, rot, [zz[0] + x, zz[1] + y, zz[2], zz[3]], still ? 1 : mu < .06 ? mu / .06 : mu > .40 ? (1 - mu) / .60 : 1);
      if (mk.k === 'block') shield(c, n, hx * n, hy * n, me, still ? mk.ms : Math.min(mk.ms, 460), Math.min(hs, 1.25)); else splash(c, n, hx * n, hy * n, me, hs * (mk.k === 'crit' ? 1.35 : 1), R.k.length);
    }
    if (a && a.strike && sw > 0) { var sp = rspot(cv, a.n); trail(c, n, a.n, t - a.t0 - e1, [sp[0] + x, sp[1]], false); }
    if (s === 'treniruote' && a && a.strike) { var hp = rspot(cv, 'mawashi'); puff(c, n, hp[0] - .04 + x, hp[1] + .02, (t - a.t0 - e1 - 40) / 620, 1); }
    if (s === 'miegas') zzz(c, n, B[0] + (B[2] - B[0]) * .64, B[1] + .03, t, .9);
  }
  /** Gyvas kovotojas (jei puslapyje yra window.KaratekaLiving): Dojo stovinčiam ir medituojančiam virš piešinio uždedama permatoma drobė.
      KaratekaLiving.mount(drobė, raktas, 'idle' | 'meditate', piešinių adresas) → dispose (funkcija arba {dispose}). Ramus piešinys lieka apačioje, kol drobė.dataset.cover !== '1'.
      Drobės data-x, data-y - pėdų taškas, data-unit - manifesto vienetas (drobės pločio dalimis). Klaida ar išjungtas judesys - lieka ramus piešinys */
  var LIVES = [];
  // Kovoje - visada įprasta kovos stovėsena (idle); K25 - savo grotuve
  // R15: namie ramiai stovint - visi 34 savo kortelės stovėsena (gyvas assets/ piešinys; K20 - pataisytas idleOvr). Nebesėdi ir nebenuleidžia rankų (buvę rest/ ir SIT_HOME)
  var SIT_C2 = { phoenix: 1, octo: 1, frog: 1 };   // R10: K21, K29 (R12: ir K16) c2 - užmerktos akys, rankos ramiai: tinka ir medituoti (K26, K37 c2 - atmerktos akys, ištiesta ranka - ne)
  function spotOf(cv) { var h = cv._home && cv.closest('[data-spot]'); return h ? h.dataset.spot : ''; }   // Dojo: ant nupieštos lovos ar pagalvės (layout())
  function living(cv, R, s, busy) {
    // gyvi plaukai ir uodegos - ir kovoje (ne tik Dojo), kortelėse ne; per judesį sluoksnis paslepiamas
    var L = window.KaratekaLiving, pose = s === '' ? 'idle' : s === 'meditacija' ? 'meditate' : '', rest = pose === 'idle' && !!idleAlt(R.k), key =!still && (cv._home || cv._w >= 160) && L && typeof L.mount === 'function' && pose ? R.k + '|' + pose + (rest ? '|rest' : '') : '', o = cv._liveCv;
    if ((cv._liveKey || '') !== key) {
      unlive(cv); cv._liveKey = key;
      if (key) {
        var d = null, hold = cv.parentElement, base = cat().rosterImg || '/img/zaidimas/ink-shadow/'; o = cv._liveCv = document.createElement('canvas'); o.className = 'ink-live'; o.setAttribute('aria-hidden', 'true'); o.style.cssText = 'position:absolute;pointer-events:none;margin:0';
        o.dataset.ink = R.k; o.dataset.pose = pose; o.dataset.x = HIP; o.dataset.y = FOOT; o.dataset.unit = rfit(R.k, R.r).toFixed(4); if (hold && getComputedStyle(hold).position === 'static') hold.style.position = 'relative'; cv.insertAdjacentElement('afterend', o); place(cv, o);
        try { d = L.mount(o, R.k, pose, (rest ? base + 'rest/' : base) + liveQ()); } catch (e) { d = null; }   // biblioteka pati prideda assets/ (ir ?v= - prie kiekvieno failo)
        cv._liveD = typeof d === 'function' ? d : null; o._fl = flipOf(R.k, pose === 'meditate');
        cv._liveOff = typeof d === 'function' ? d : d && typeof d.dispose === 'function' ? function () { d.dispose(); } : null; LIVES.push(cv);
      }
    }
    if (!o) return false; if (o.width !== cv.width) place(cv, o); o.style.visibility = busy ? 'hidden' : ''; if (o.style.translate !== cv.style.translate) o.style.translate = cv.style.translate;
    // Kryptis: originalas į kairę - atverčiama apie pėdas (HIP); priešininkas - dar CSS atspindys apie vidurį. Abu kartu = tik poslinkis. Vėjas - priešingas, kai piešinys galiausiai atspindėtas
    var want = (o._fl ? 1 : 0) + (dirOf(cv) < 0 ? 2 : 0);
    if (o._want !== want) {
      o._want = want; o.style.transformOrigin = want === 1 ? (HIP * 100) + '% 50%' : '50% 50%';
      o.style.transform = want === 1 || want === 2 ? 'scaleX(-1)' : want === 3 ? 'translateX(' + ((1 - 2 * HIP) * 100).toFixed(2) + '%)' : 'none';
      if (cv._liveD && typeof cv._liveD.setWind === 'function') try { cv._liveD.setWind(want === 1 || want === 2 ? 1.1667 : -1.1667); } catch (e) { }
    }
    return !busy && o.dataset.cover === '1';
  }
  function place(cv, o) { o.width = o.height = cv.width || 200; o.style.left = cv.offsetLeft + 'px'; o.style.top = cv.offsetTop + 'px'; o.style.width = cv.offsetWidth + 'px'; o.style.height = cv.offsetHeight + 'px'; }
  function unlive(cv) { if (cv._liveOff) { try { cv._liveOff(); } catch (e) { } } cv._liveOff = cv._liveD = null; if (cv._liveCv) cv._liveCv.remove(); cv._liveCv = null; cv._liveKey = ''; var i = LIVES.indexOf(cv); if (i >= 0) LIVES.splice(i, 1); }

  // ---------- K25 Vėjo drakonas (v2.25): kadrų grotuvas window.KaratekaK25 (assets/game-k25.js, piešiniai - ink-shadow/actions/). Dojo ir kovose, kortelėse - ramus piešinys ----------
  // Piešia savo didesnėje drobėje: ilga uodega ir spyris netelpa į kovotojo langelį. Kovotojo drobė tada tuščia, gyvų plaukų sluoksnio nėra - niekas neperpiešia viršaus.
  // Mastelis: grotuvo kadro 1 px = .85 piešinio px, todėl size = drobė × 760 × U / (.85 × vienetas) - toks pat ūgis kaip ramaus piešinio. Atspindys - tik grotuve (facing), drobė neapverčiama
  var K25KEY = 'shark', K25ACT = { punch: 'punch', mawashi: 'kick', yoko: 'kick', sweep: 'kick', block: 'block', dodge: 'block', hit: 'hit' }, K25ST = { '': 'idle', eina: 'idle', meditacija: 'meditate', sit: 'meditate', miegas: 'sleep', treniruote: 'train' };
  var K25B = .90, K25F = .70, K25T = 1.04, K25D = .10, K25SIT = 900, k25wait = null;   // drobės kraštai nuo pėdų (kovotojo langelio dalimis): už nugaros, priekyje, viršuje, apačioje; atsisėdimas ms
  var k25base = function () { return (cat().rosterImg || '/img/zaidimas/ink-shadow/') + 'actions/?v=' + (cat().k25 || 1); };   // ?v= grotuvas prideda prie visų trijų failų
  function k25on(cv) { return !!(window.KaratekaK25 && cat().k25 && cv.dataset.ink === K25KEY && !cv._k25bad); }
  function k25off(cv) { if (cv._k25) { cv._k25.remove(); cv._k25 = null; } }
  function k25(cv, R, t, size, n, st) {
    var K = window.KaratekaK25, a = cv._act, P = cv._rpat, home = !!cv._home, dir = dirOf(cv), u = 0, e2 = 1, e4 = 1, action = '', phase = 0, state;
    if (!k25wait) { k25wait = 1; try { K.preload(k25base()).then(function (ok) { k25wait = ok ? 2 : 3; document.querySelectorAll('canvas.ink-hero').forEach(function (c) { c._done = false; if (!ok && c.dataset.ink === K25KEY) c._k25bad = 1; }); document.dispatchEvent(new Event('dojo-k25')); }); } catch (e) { k25wait = 3; } }
    if (k25wait === 3) { cv._k25bad = 1; return false; }
    if (P && t - P.t0 >= P.ms) cv._rpat = P = null;
    if (a) { u = Math.max(0, t - a.t0); e2 = a.up + (a.wait || 0) + a.go; e4 = e2 + a.hold + a.back; if (u >= e4) cv._act = a = null; }
    if (P) { state = 'pet'; phase = clamp((t - P.t0) / P.ms); action = P.k25 || ''; }   // R12: 'sit' - M, perbraukimai, M; kitaip atsisėda ir atsistoja atgal (E0, treniruotėje - iki C4)
    else {
      state = home ? K25ST[st] || 'idle' : 'fight';
      if (a && K25ACT[a.n] && state !== 'sleep') { action = K25ACT[a.n]; phase = u < e2 ? .4 * u / Math.max(1, e2) : .4 + .6 * clamp((u - e2) / Math.max(1, e4 - e2)); if (state !== 'train') state = 'fight'; }   // smūgis pataiko ties .4 (A.land tą akimirką sulygina)
      else if ((state === 'meditate' || state === 'sleep') && cv._st0 && t - cv._st0 < K25SIT && !still) { action = state === 'meditate' ? 'sit' : 'lie'; phase = (t - cv._st0) / K25SIT; }
    }
    var o = cv._k25, W = cv.offsetWidth || size, back = dir > 0 ? K25B : K25F, ow = Math.round((K25B + K25F) * n), oh = Math.round((K25T + K25D) * n), X = back * n, Y = K25T * n;
    if (!o) { o = cv._k25 = document.createElement('canvas'); o.className = 'ink-k25'; o.setAttribute('aria-hidden', 'true'); o.style.cssText = 'position:absolute;pointer-events:none;margin:0;transform:none'; var hold = cv.parentElement; if (hold && getComputedStyle(hold).position === 'static') hold.style.position = 'relative'; cv.insertAdjacentElement('afterend', o); }
    if (o.width !== ow || o.height !== oh) { o.width = ow; o.height = oh; }
    var L = Math.round(cv.offsetLeft + ((dir > 0 ? HIP : 1 - HIP) - back) * W) + 'px', Tp = Math.round(cv.offsetTop + (FOOT - K25T) * W) + 'px', ws = Math.round((K25B + K25F) * W) + 'px', hs = Math.round((K25T + K25D) * W) + 'px';
    if (o.style.left !== L) o.style.left = L; if (o.style.top !== Tp) o.style.top = Tp; if (o.style.width !== ws) o.style.width = ws; if (o.style.height !== hs) o.style.height = hs;
    var c = o.getContext('2d'), ok = false; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, ow, oh);
    // Ant nupieštos lovos (pagalvė kairėje): guli galva į kairę (facing -1), be savo čiužinio, sumažintas iki lovos pločio ir per jos vidurį. Kitos pozos - į dešinę
    var S0 = n * 760 * rfit(R.k, R.r) / (.85 * R.r[4]), sz = S0, fx = dir, X1 = X, sb = state === 'sleep' && spotOf(cv) === 'bed', hb = sb && cv.closest('[data-spot]');
    if (sb) { var bw = +(hb.dataset.bedw || 0) * n / W; fx = -1; if (bw > 0) sz = Math.min(S0, bw * 760 / 402); X1 = X - 21 * sz / 760; }   // gulinčiojo plotis ~402 kadro px, vidurys 21 px nuo pėdų
    else if (state === 'sleep' && home) {   // be nupieštos lovos, šalia matomas gyvūnėlis (jis lieka vietoje): ~76 % dydžio ir 46·s kairiau, kad snukio neuždengtų; įsitaiso per paskutinius 60 % atsigulimo
      var fg = cv.closest('.dl-fig'), pc = fg && fg.querySelector('.dl-pet canvas'); if (pc && pc.offsetWidth) { var ks = action === 'lie' ? io(clamp((phase - .4) / .6)) : 1; sz = S0 * (1 - .24 * ks); X1 = X - 46 * ks * S0 / 760; }
    }
    try { ok = K.draw(c, { base: k25base(), time: t / 1000, size: sz, x: X1, y: Y, state: state, action: action, phase: phase, facing: fx, reduced: still, paintedBed: sb }) === true; } catch (e) { ok = false; cv._k25bad = 1; }
    if (!ok) { o.style.visibility = 'hidden'; return false; }   // kraunasi arba klaida: piešia senas būdas (ramus piešinys ir gyvi plaukai)
    o.style.visibility = ''; if (o.style.translate !== cv.style.translate) o.style.translate = cv.style.translate; if (o.style.zIndex !== cv.style.zIndex) o.style.zIndex = cv.style.zIndex;
    if (cv._liveCv) unlive(cv); cv._fade = 0; cv._bk = null;
    var mk = cv._mark, me = mk ? t - mk.t0 : 0; if (mk && me >= mk.ms) mk = cv._mark = null;
    if (mk && me >= 0) {   // pataikė ar užblokavo: ženklas toje kūno vietoje, kaip ir kitiems
      var Z = rzones(cv) || ZONE[1], zz = Z[mk.z] || Z.krutine, hx = mk.at ? mk.at[0] : zz[0] + zz[2] * .8, hy = mk.at ? mk.at[1] : zz[1], hz = size < 260 ? 1.45 : 1.15;
      c.save(); c.translate(X + dir * (hx - HIP) * n, Y + (hy - FOOT) * n); c.scale(dir, 1);
      if (mk.k === 'block') shield(c, n, 0, 0, me, still ? mk.ms : Math.min(mk.ms, 460), Math.min(hz, 1.25)); else splash(c, n, 0, 0, me, hz * (mk.k === 'crit' ? 1.35 : 1), R.k.length); c.restore();
    }
    if (cv.width !== n) cv.width = cv.height = n; var m = cv.getContext('2d'); m.setTransform(1, 0, 0, 1, 0, 0); m.globalAlpha = 1; m.clearRect(0, 0, n, n);
    if (cv._hearts) hearts(m, n, cv, t);
    shift(cv, 0, a && a.strike || P ? 2 : '');   // smūgiuoja vietoje: nei šuolio, nei žingsnio
    cv._done = still && !cv._act && !cv._rpat && !cv._mark && !cv._hearts; return true;
  }
  /** Ar šis kovotojas piešiamas K25 grotuvu (įsikrovusiu) */
  A.k25 = function (host) { var cv = cvOf(host, 'canvas.ink-hero'); return !!(cv && k25on(cv) && k25wait === 2); };
  /** Dojo (layout()): ar miegantis guli savo piešinyje (jau įkeltas). Kol kraunasi - false; įsikrovus layout() vietą perskaičiuoja */
  A.lies = function (host) {
    var cv = cvOf(host, 'canvas.ink-hero'), k = cv && cv.dataset.ink;
    if (cv && CELCALM[celNr(cv)] && celOk(cv)) return false;   // K17, K24 miega savo kadru (c7) nuo miegančiojo atramos, ne senu gulinčiu piešiniu per lovos vidurį
    var f = k && (cat().sleep || {})[k], i = f ? shot('sleep/' + f) : false, im = f && SIMG['sleep/' + f];
    if (i === null && im && !im._lay) { im._lay = 1; im.addEventListener('load', function () { document.dispatchEvent(new Event('dojo-busena')); }); }
    return !!i;
  };
  /** Gyvūnėlis prieš K25: glostanti ranka (.40 ir .65) - ant galvos. Pėdų vidurys x + 130.5·s, matoma dalis apie 95·s × 90·s (s - grotuvo kadro px ekrane).
      Grąžina [gyvūnėlio langelio plotis, jo pėdų x nuo kovotojo pėdų], px; kov - kovotojo langelio plotis */
  A.k25pet = function (kov, sp) {
    var r = RS()[K25KEY]; if (!r) return null; var s = kov * rfit(K25KEY, r) / (.85 * r[4]), PM = window.PetMotion, pr = RP()[sp], pc = document.querySelector('.dl-pet canvas.ink-pet'), h = PM && pr && PM.head(sp, pr, !!(pc && dirOf(pc) < 0), PFIT);
    if (h && h[1] < -.05) { var P = 86.592 * s / -h[1]; return [Math.round(P), Math.round(134.398 * s - h[0] * P)]; }   // tikra galvos viršūnė - po delnu (x + 134.398·s, y − 86.592·s), kojos ant žemės
    var b = A.petBox(sp); return [Math.round(90 * s / Math.max(.3, b[1])), Math.round(130.5 * s)];
  };

  // ---------- Kovotojai su judesių kadrais (2026-12-18): window.KaratekaCels (assets/game-cels.js), lapai - ink-shadow/actions/cels/ ----------
  // Tik judesiai: smūgis, spyris, blokas, gautas smūgis ir glostymas (stovint, gyvūnėlis priekyje). Ramiai stovint, ilsintis, medituojant ir miegant - kaip anksčiau (gyvas sluoksnis).
  // Piešia savo drobėje (spyris ir uodega netelpa į langelį): pėdos ten pat, ūgis - kaip ramaus kovos piešinio. Smūgiuoja vietoje, kaip K25. Kraunasi ar nepavyko - senas judesys
  var CELACT = { punch: 'punch', mawashi: 'kick', yoko: 'kick', sweep: 'kick', block: 'block', dodge: 'block', hit: 'hit' }, CELPAT = 2730, CELTOUCH = [760, 1835], celT = 0;   // glostymas: visa seka, kada ranka paliečia ir kada baigia (ms)
  var celBase = function () { return (cat().rosterImg || '/img/zaidimas/ink-shadow/') + 'actions/cels/?v=' + (cat().celsV || 1); };
  var celNr = function (cv) { var nr = (cat().cels || {})[cv.dataset.ink]; return nr && window.KaratekaCels && !cv._celBad ? nr : ''; };
  var celBig = function (cv) { if (cv._glf == null) cv._glf = !!cv.closest('.gl-f'); return !!cv._home || cv._w >= 160 || cv._glf; };   // Dojo, peržiūra ir kova (ir telefone); kortelėse ir sąrašuose - ne
  var celHide = function (o) { if (o && o.style.visibility !== 'hidden') { o.style.visibility = 'hidden'; delete o.dataset.cel; } };
  function celSweep() {   // atiduoda kovotojus, kurių puslapyje neliko (persijungus ar po kovos)
    celT = 0; var C = window.KaratekaCels; if (!C) return; var keep = {}, l = document.querySelectorAll('canvas.ink-hero');
    for (var i = 0; i < l.length; i++) { var nr = (cat().cels || {})[l[i].dataset.ink]; if (nr && celBig(l[i])) keep[nr] = 1; }
    C.keep(keep); if (C.count()) celT = setTimeout(celSweep, 3000);
  }
  function celOk(cv) { var nr = celNr(cv); return !!nr && celBig(cv) && window.KaratekaCels.state(nr) === 2; }
  // Namie medituoja (c2) ir miega (c7) savo ramaus lapo kadrais. R15: ramiai stovint - nebe c0, o kortelės gyvas piešinys (kaip visi)
  var CELCALM = { K24: 1, K17: 1, K06: 1, K12: 1, K34: 1 };
  // R10: K12, K34 c2 - atmerktos akys ir ištiesta ranka (glostymo pradžia), todėl pasirinkus meditaciją - jų originalus gyvas meditacijos piešinys (rankos ant kelių)
  var MEDLIVE = { K12: 1, K34: 1 };
  function cels(cv, R, t, size, n) {
    var C = window.KaratekaCels, nr = celNr(cv), o = cv._cel;
    if (o && o._nr !== nr) { o.remove(); o = cv._cel = null; cv._celCur = cv._celPrev = null; }
    if (!nr || !celBig(cv)) return false;
    var s = C.state(nr);
    if (!s) { C.load(nr, celBase(), (cat().rosterImg || '/img/zaidimas/ink-shadow/') + 'assets/' + liveQ()).then(rearm); if (!celT) celT = setTimeout(celSweep, 3000); return false; }
    if (s === 3) { cv._celBad = 1; if (o) o.remove(); cv._cel = null; cv._celCur = cv._celPrev = null; return false; }
    var a = cv._act, P = cv._rpat, seq = '', ph = null, t0 = 0, e2 = 0, e4 = 0, st = cv._st || '', mv = null;
    // Both fighters share a RAF timestamp. The second may already have
    // received a hit while the browser was painting the first one.
    if (s === 2 && a && CELACT[a.n] && !a.sit) t = Math.max(t, now());
    if (s === 2 && P && P.cel && t - P.t0 >= P.ms) cv._rpat = P = null;
    if (s === 2 && a && CELACT[a.n] && !a.sit) { e2 = a.up + (a.wait || 0) + a.go; e4 = e2 + a.hold + a.back; if (t - a.t0 >= e4) cv._act = a = null; }   // kitus judesius ir kol kraunasi baigia senas būdas
    // Pergalė kovoje: tas pats kadrų kūnas (s0) ir tas pats pašokimas, kaip seno piešinio (rpaint 'win') - ne senas piešinys 1,7-3,1 s
    var win = s === 2 && a && a.n === 'win' && !a.sit && !cv._home && !seated(st) && st !== 'miegas', hop = 0;
    if (win) { var wu = t - a.t0, w2 = a.up + (a.wait || 0) + a.go, w3 = w2 + a.hold, wh = wu - w2;
      if (wu >= w3 + a.back) { cv._act = a = null; win = false; }
      else if (!still && wu >= w2 && wu < w3) hop = -.09 * Math.abs(Math.sin(wh / 190)) * clamp(1.15 - wh / Math.max(300, a.hold)); }
    if (win) { seq = 'rest'; t0 = t; ph = function () { return 0; }; }
    // R14: treniruotės smūgis, kurio pabaigos glostymas laukia (A.pat lag), rodomas savo kadrais iki galo; glostymas - nuo P.t0
    else if (P && P.cel && !(a && CELACT[a.n] && !a.sit && t < P.t0)) { seq = P.sit ? 'petsit' : 'pet'; mv = P; t0 = P.t0; ph = function (q) { return clamp((q * 1000 - P.t0) / P.ms); }; }
    else if (a && CELACT[a.n] && !a.sit) { seq = CELACT[a.n]; mv = a; t0 = a.t0; ph = still ? function () { return .4; } : function (q) { var u = Math.max(0, q * 1000 - a.t0); if (Math.abs(u - e2) < .001) return .4; return u < e2 ? .4 * u / Math.max(1, e2) : .4 + .6 * clamp((u - e2) / Math.max(1, e4 - e2)); }; }   // pataiko ties .4 (A.land); sumažinus judesį - visą laiką tik tas vienas kadras, kaip senas judesys
    else if (s === 2 && !a && !P && cv._home && !cv._glf && (CELCALM[nr] && (st === 'miegas' || st === 'meditacija' && !MEDLIVE[nr]) || SIT_C2[R.k] && st === 'meditacija')) {   // R10: K21, K29 medituoja tuo pačiu c2, kuriuo ilsisi
      // K17, K24 namie medituoja (c2) ir miega (c7) savo ramaus lapo kadrais - tos pačios spalvos ir ragai, kaip kovoje; iškart, be 260 ms seno piešinio
      seq = st === 'miegas' ? 'sleep' : 'med'; t0 = t; ph = function () { return 0; };
    }
    else if (s === 2 && !a && !P && !cv._walk && (st === '' || st === 'treniruote')) {
      if (cv._fade && t - cv._fade >= 260) cv._fade = 0;   // perėjimas (show(), 260 ms) jau baigėsi, kol judesys buvo kadrais - senas piešinys nebereikalingas nė vienam kadrui
      // Tarp judesių kovoje (abiem pusėms) ir treniruojantis - ta pati kovos stovėsena (s0) tuo pačiu piešimu, ne senas piešinys: ir baigus, ir kol dar matyti ženklas.
      // Namie ramiai stovint - visiems kortelės gyvas piešinys (R15: ir buvusiems c0 / c2), į kovos stovėseną negrįžtama. Ėjimą, sėdėjimą, miegą ir būsenos keitimą piešia senas būdas
      if (!cv._fade && (cv._glf || st === 'treniruote' || cv._mark && !cv._home)) seq = 'rest';
      if (seq) { t0 = t; ph = function () { return 0; }; }
    }
    // Sruogų atsilikimui: prieš šią atkarpą buvusi atkarpa (judesys arba ramybė). Sumažinus judesį nereikia (sruogų šaknys nejuda).
    // R12: ramybė (rest, calm, med, sleep, pergalė) - irgi atkarpa, jos pradžia - kada į ją įeita, ne kiekvienas kadras. Ankstesnis judesys lieka tik tol, kol jį dar mato
    // sruogų atsilikimas (iki ~0,75 s), paskui nusistovėjusi poza tokia pati, kaip ką tik įkėlus (anksčiau 10/28 svorio visam laikui liko paskutinio judesio kadrui)
    var cur = cv._celCur, mid = mv || seq;
    if (seq && s === 2 && !still) {
      if (!cur || cur.m !== mid) { cv._celPrev = cur || null; cur = cv._celCur = { m: mid, seq: seq, t0: t / 1000, phase: ph }; }
      if (mv) { cur.seq = seq; cur.t0 = t0 / 1000; cur.phase = ph; } else t0 = cur.t0 * 1000;
    }
    if (!seq || s !== 2) cv._celCur = cv._celPrev = null;   // senas būdas: vėliau atsilikimas skaičiuojamas iš naujo
    if (s === 2) cv._celK = R.r[5][3] * rfit(R.k, R.r) / R.r[4] / C.stage(nr).height * (cv.offsetWidth || size);   // ekrano px vienam scenos px (gyvūnėliui: kur pirštai, kiek siekia spyris)
    if (!seq || s !== 2) { celHide(o); return false; }
    var W = cv.offsetWidth || size, dir = dirOf(cv), K = C.stage(nr), kd = R.r[5][3] * rfit(R.k, R.r) / R.r[4] * n / K.height;   // drobės px scenos px: s0 tokio ūgio kaip ramus kovos piešinys
    var ow = Math.max(1, Math.round(K.W * kd)), oh = Math.max(1, Math.round(K.H * kd)), X = (dir > 0 ? K.PX : K.W - K.PX) * kd, Y = K.FLOOR * kd, z = W / n;
    if (!o) { o = cv._cel = document.createElement('canvas'); o.className = 'ink-cel'; o._nr = nr; o.setAttribute('aria-hidden', 'true'); o.style.cssText = 'position:absolute;pointer-events:none;margin:0;transform:none'; var hold = cv.parentElement; if (hold && getComputedStyle(hold).position === 'static') hold.style.position = 'relative'; cv.insertAdjacentElement('afterend', o); }
    if (o.width !== ow || o.height !== oh) { o.width = ow; o.height = oh; o._drawCost = 0; }
    var L = Math.round(cv.offsetLeft + (dir > 0 ? HIP : 1 - HIP) * W - X * z) + 'px', Tp = Math.round(cv.offsetTop + (FOOT + hop) * W - Y * z) + 'px', ws = Math.round(ow * z) + 'px', hs = Math.round(oh * z) + 'px';
    if (o.style.left !== L) o.style.left = L; if (o.style.top !== Tp) o.style.top = Tp; if (o.style.width !== ws) o.style.width = ws; if (o.style.height !== hs) o.style.height = hs;
    var c = o.getContext('2d'), name = false; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, ow, oh);
    // Select the impact pose for the frame that will display it. Only cover
    // measured paint cost on slow devices, never move the actual hit or sound.
    var started = now(), contact = a && mv === a && a.strike && !still ? a.t0 + e2 : 0;
    var due = contact > t && contact <= started + (o._drawCost || 0);
    try { name = C.draw(c, { nr: nr, seq: seq, phase: ph, time: t / 1000, t0: t0 / 1000, impact: due, k: kd, facing: dir, reduced: still, prev: still ? null : cv._celPrev }); } catch (e) { name = false; cv._celBad = 1; }
    var cost = Math.min(38, now() - started);
    o._drawCost = o._drawCost ? o._drawCost * .6 + cost * .4 : cost;
    if (!name) { celHide(o); cv._celCur = cv._celPrev = null; return false; }   // senas judesys
    shift(cv, 0, a && a.strike || P ? 2 : '');   // smūgiuoja vietoje: nei šuolio, nei žingsnio
    var lab = (seq === 'petsit' ? 'pet' : seq) + ':' + name; if (o.dataset.cel !== lab) o.dataset.cel = lab;   // sėdint glostoma - irgi „pet“
    o.style.visibility = ''; if (o.style.translate !== cv.style.translate) o.style.translate = cv.style.translate; if (o.style.zIndex !== cv.style.zIndex) o.style.zIndex = cv.style.zIndex;
    if (cv._liveCv) cv._liveCv.style.visibility = 'hidden';   // ramus gyvas sluoksnis grįžta, kai judesys baigiasi
    // Ramybėje (stovint, kovos stovėsenoje, sėdint, medituojant, miegant) - ramus kvėpavimas: vos vos pakyla nuo žemės (apie pėdas, žemė nejuda).
    // R10: viena nenutrūkstama fazė (tas pats laikrodis), stiprumas pereina tolygiai (~160 ms) - judesio pradžioje be šuoliuko, per judesį 0; sumažinus judesį - ne
    var bw = still || win ? 0 : seq === 'sleep' ? .012 : seq === 'med' || seq === 'calm' || seq === 'rest' ? .008 : 0, bd = o._brT ? Math.min(100, Math.max(0, t - o._brT)) : 100;
    o._brT = t; o._brA = still ? 0 : (o._brA || 0) + (bw - (o._brA || 0)) * Math.min(1, bd / 160);
    var br = o._brA > .0003 ? 'scaleY(' + (1 + o._brA * Math.sin(t / 900)).toFixed(4) + ')' : 'none';
    var bo = (X / ow * 100).toFixed(2) + '% ' + (Y / oh * 100).toFixed(2) + '%'; if (br !== 'none' && o._bo !== bo) { o._bo = bo; o.style.transformOrigin = bo; }   // kryptis gali pasikeisti - atrama vis tiek po pėdomis
    if (o.style.transform !== br) o.style.transform = br;
    var mk = cv._mark, me = mk ? t - mk.t0 : 0; if (mk && me >= mk.ms) mk = cv._mark = null;
    if (mk && me >= 0) {   // pataikė ar užblokavo: ženklas toje kūno vietoje, kaip ir kitiems
      var Z = rzones(cv) || ZONE[1], zz = Z[mk.z] || Z.krutine, hx = mk.at ? mk.at[0] : zz[0] + zz[2] * .8, hy = mk.at ? mk.at[1] : zz[1], hz = size < 260 ? 1.45 : 1.15;
      c.save(); c.translate(X + dir * (hx - HIP) * n, Y + (hy - FOOT) * n); c.scale(dir, 1);
      if (mk.k === 'block') shield(c, n, 0, 0, me, still ? mk.ms : Math.min(mk.ms, 460), Math.min(hz, 1.25)); else splash(c, n, 0, 0, me, hz * (mk.k === 'crit' ? 1.35 : 1), R.k.length); c.restore();
    }
    if (cv.width !== n) cv.width = cv.height = n; var m = cv.getContext('2d'), B = rbox(cv); m.setTransform(1, 0, 0, 1, 0, 0); m.globalAlpha = 1; m.clearRect(0, 0, n, n);
    if (B) shade(m, n, (B[0] + B[2]) / 2, Math.max(.16, (B[2] - B[0]) * .62), 1);   // šešėlis po kojomis lieka
    if (cv._hearts) hearts(m, n, cv, t);
    if (seq === 'sleep') zzz(m, n, .74, .57, t, .9);   // kaip senas miegantis piešinys
    cv._done = !!(still && !mv && !win && !mk && !cv._hearts && seq !== 'sleep'); return true;   // sumažinus judesį ramybė - vienas kadras (kaip senas ramus piešinys); kitaip sruogos gyvos be pertraukos
  }
  /** Kuris kadrų grotuvo kovotojas ir jo būsena: 'K13:2' (0 - nekrautas, 1 - kraunasi, 2 - paruoštas, 3 - nepavyko) arba '' */
  A.cel = function (host) { var cv = cvOf(host, 'canvas.ink-hero'), nr = cv && celNr(cv); return nr ? nr + ':' + window.KaratekaCels.state(nr) : ''; };
  function rHero(cv, R, t, size, n, st) {
    if (size < 160 && !cv._home && !cv.closest('.gl-f') && !st && !cv._act && !cv._fade && !cv._mark && !cv._hearts) {   // kortelėse ir sąrašuose - visas, per vidurį
      if (cv._k25) k25off(cv); if (cv._cel) { cv._cel.remove(); cv._cel = null; }
      if (cv.width !== n) cv.width = cv.height = n; shift(cv, 0); var c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, n, n); c.imageSmoothingQuality = 'high';
      if (flipOf(R.k)) { c.translate(n, 0); c.scale(-1, 1); }   // kortelėje irgi žiūri į dešinę (matoma dalis per vidurį, todėl atverčiama apie vidurį)
      rfitCard(c, R.im, R.r[5], n, .92, .90, R.r[0]); c.setTransform(1, 0, 0, 1, 0, 0); cv._done = true; return;
    }
    var k5 = k25on(cv);
    // R14: glostant kadrais ritmo dūžiai praleidžiami - po glostymo kovotojas pastovi kovos stovėsenoje iki kito dūžio, ne smūgiuoja tą pačią akimirką (K25 - kaip buvo)
    if (cv._rpat && cv._rpat.cel && !still && st === 'treniruote') cv._beat = Math.floor(t / BEAT);
    if (!cv._act && !cv._rpat && !still && st === 'treniruote') { var d = beat(cv, t); if (k5 && d === 'block') d = ''; if (d) A.act(cv, d, { hold: d === 'block' ? 420 : 260 }); }   // K25 treniruojasi tik smūgiu ir spyriu, tarp jų ilsisi
    if (k5 && k25(cv, R, t, size, n, st)) return;
    if (cv._k25) cv._k25.style.visibility = 'hidden';
    if (!k5 && cels(cv, R, t, size, n)) return;   // kovotojai su kadrais: judesiai kadrais (kitaip - kaip anksčiau)
    var busy = !!(cv._act || cv._rpat || cv._fade || cv._mark), cover = living(cv, R, cv._st || '', busy);
    show(cv, n, t, function (c, s) { rpaint(c, cv, R, n, size, t, s, cover && s === cv._st); });
    if (cv._hearts) hearts(cv.getContext('2d'), n, cv, t);
    cv._done = !cv._act && !cv._mark && !cv._hearts && !cv._rpat && !cv._fade && !cv._bk && (still || !cv._home && !seated(cv._st) && cv._st !== 'miegas' && cv._st !== 'treniruote');
    if (k5 && k25wait === 1) cv._done = false;   // kol grotuvas kraunasi - piešiama toliau, kad įsikrovęs iškart pakeistų ramų piešinį (ir kovoje)
  }
  /** Naujo gyvūnėlio galvos viršus langelyje [x, y] (dalimis) - ten širdelės ir „z Z Z“ */
  function rpetHead(sp) {
    var r = RP()[sp]; if (!r) return null; var PM = window.PetMotion, h = PM && PM.head(sp, r, false, PFIT); if (h) return [.5 + h[0], FOOT + h[1]];   // tikra galvos viršūnė (PetMotion)
    var b = r[5], s = PFIT / r[4]; return [.5 + (b[0] + b[2] * .68 - r[2]) * s, FOOT + (b[1] + b[3] * .12 - r[3]) * s];
  }
  /** Gyvūnėlio sąnariai (assets/game-pet-motion.js): ar šis gyvūnėlis turi paruoštą judesį; paruošiama vieną kartą drobei ir šaltiniui */
  function rigged(sp) { var PM = window.PetMotion; return !!(PM && PM.ids && PM.ids.indexOf(sp) >= 0 && RP()[sp]); }
  function petRig(cv, sp, im, r) {
    if (cv._rigSrc !== im) { cv._rigSrc = im; cv._rig = null; try { cv._rig = window.PetMotion.prepare(sp, im, r, function () { return document.createElement('canvas'); }); } catch (e) { cv._rig = null; } }
    return cv._rig;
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
    var size = cv._w; if (!size) return; ZD = dirOf(cv);
    var st = stOf(cv), small = size < 130 && !st && !cv._act && !cv._fade, belt = cv.dataset.belt, want = Math.min(900, Math.round(size * Math.min(2, window.devicePixelRatio || 1))), c;
    var cls = cv.closest('.lunge, .hero-jump');   // senesni žaidimo puslapiai judesį paleidžia klase
    if (cls) { if (!cv._cls) { cv._cls = 1; A.act(cv, cls.classList.contains('kick') ? 'yoko' : cls.classList.contains('lunge') ? 'punch' : (cv._n = ((cv._n || 0) + 1) % 3) === 1 ? 'mawashi' : cv._n === 2 ? 'yoko' : 'punch', { hold: 420 }); } } else cv._cls = 0;
    if (cv._home == null) cv._home = !!cv.closest('[data-gyvas]');
    if (A.spirits && A.spirits.hero(cv, t, st, want, shift, shield, splash, zzz)) return;
    var NR = rhero(cv); if (NR === null) return; if (NR) return rHero(cv, NR, t, size, want, st);   // nauji piešiniai; kol kraunasi - laukiama, jei jų nėra - senas lapas
    if (cv._liveCv) unlive(cv);
    if (small) {
      var m = fig('veikejai/' + id(cv) + '-m', belt); if (!m) return; if (cv.width !== want) cv.width = cv.height = want; shift(cv, 0);
      c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, want, want); c.imageSmoothingQuality = 'high'; c.drawImage(m, 0, 0, want, want); cv._done = true; return;
    }
    var f = fig('veikejai/' + id(cv), belt, cv.dataset.viesa); if (!f) return;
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
    if (cv._st === 'miegas' || seated(cv._st)) shift(cv, cv._st === 'miegas' && full(cv) ? -.07 * size * dirOf(cv) * (cv._fade ? io(clamp((t - cv._fade) / 260)) : 1) : 0);   // gulintis piešinys ilgesnis: pastumiamas, kad galva telefone liktų ekrane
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
  A.petSize = function (sp, home) { if (RP()[sp]) return 1; var s = SEEN[sp] ? SEEN[sp][2] : 1; return home && (flies(sp) || GLIDE[sp]) ? Math.max(s, AIR[sp][0]) : s; };   // namie skraidančiam reikia daugiau vietos ore; nauji piešiniai jau vienodo mastelio
  A.petBox = function (sp) { var r = RP()[sp]; if (r) return [r[5][2] / r[4] * PFIT, r[5][3] / r[4] * PFIT]; var s = SEEN[sp] || [.8, .7], k = AIR[sp] ? AIR[sp][1] : .90; return [(FLYER[sp] === 1 ? 1 : s[0]) * k, s[1] * k]; };   // matoma dalis piešinio dydžio; skrendančio sparnai išskleisti per visą langelį
  /** Stovinčio kovotojo kraštas (piešinio dalimi) tarp aukščių y0 ir y1 - iš paties piešinio; 0 - piešinys dar kraunasi */
  function brink(host, y0, y1, right) {
    var cv = cvOf(host, 'canvas.ink-hero'), R = cv && rhero(cv); if (R === null) return 0; if (R) { var rb = rbox(cv); return Math.max(.02, right ? rb[2] : rb[0]); }
    var f = cv && sheet(cv, ''), k = cv && cv.dataset.ink + '|' + y0 + (right ? '>' : '<'); if (!f) return 0; if (REACH[k]) return REACH[k];
    var n = 150, x = canvas(n).getContext('2d', { willReadFrequently: true }), w = f.width / 4, m = right ? 0 : n, d, p; x.drawImage(f, 0, 0, w, w, 0, 0, n, n); d = x.getImageData(0, Math.round(n * y0), n, Math.round(n * (y1 - y0))).data;
    for (p = 3; p < d.length; p += 4) if (d[p] > 120) m = right ? Math.max(m, (p >> 2) % n + 1) : Math.min(m, (p >> 2) % n); return (REACH[k] = Math.max(.02, m / n));
  }
  A.heel = function (host) { return brink(host, .80, .96); };   // užpakalinė pėda - kad gyvūnėlis jai nelįstų po kojomis
  A.toe = function (host) { return brink(host, .80, .96, true); };   // priekinė pėda
  A.back = function (host) { return brink(host, .34, .80); };   // uodega, skvernai - iki kur už nugaros gali priartėti gyvūnėlis
  /** Einančio keturkojo kojos: kur tarpas tarp galinių ir priekinių (lapo px) ir pilvo aukštis. Kiti (triušiukas, voverė, paukščiai) šuoliuoja */
  var PADS = { foxcub: [340, .755], clouddragon: [352, .775], kitten: [318, .765], puppy: [292, .785], tanuki: [325, .80], pandacub: [272, .80], turtle: [236, .80], hedgehog: [302, .85], axolotl: [362, .83], crab: [300, .80] };
  /** Glostomo gyvūnėlio būdas. [0] - kol ranka ant galvos: k - kiek prisiglaudęs (0..1), e - ms nuo prisilietimo, s - į kurią pusę ranka (galva iš po rankos neištrūksta - judesiai iki 2-3 %); [1] - ką padaro iš džiaugsmo po to: u 0..1, fx - dalelės */
  var tick = function (e, every, long) { var m = e % every; return m < long ? sin(m / long * PI) : 0; };   // trumpas krustelėjimas kas tiek ms
  var CUTE = {
    foxcub: [function (q, k, e, s) { q.rot += s * .020 * k * sin(e / 150); q.flex = 2 + 5 * tick(e, 640, 200); }, function (u, q) { var h = hump(seg(u, 0, .62)); q.rot += .16 * h; q.sy *= 1 - .09 * h; q.flex = 5; q.jump = hump(seg(u, .66, .98)); q.y -= .08 * q.jump; }],   // trina skruostą, krusteli ausimis; kviečia žaisti ir pašoka
    clouddragon: [function (q, k, e, s) { q.rot += s * .026 * k; q.flex = 3 + 1.5 * sin(e / 260); }, function (u, q, fx) { q.up += .15 * hump(u); q.off += .07 * sin(u * PI * 2); q.rot -= .16 * sin(u * PI * 2); q.cell = u > .1 && u < .9 ? 1 : 0; q.flex = 2.6; fx('puff', u, .16, .62); }],   // karčiai susibanguoja; nuplaukia mažu ratu
    dragonling: [function (q, k, e, s) { q.rot += s * .018 * k; q.sy *= 1 + .012 * k * sin(e / 70); }, function (u, q, fx) { q.rot -= .10 * hump(seg(u, 0, .34)) - .13 * hump(seg(u, .32, .62)); q.off -= .035 * hump(seg(u, .34, .60)); fx('ember', seg(u, .34, .98), .86, .40); q.flex = 1.6; }],   // murkia; nusičiaudi žiežirbomis
    bat: [function (q, k, e, s) { q.sx *= 1 - .035 * k; q.rot += s * .03 * k * sin(e / 200); }, function (u, q) { q.cell = 1; q.up += .12 * hump(u); q.rot += .22 * sin(u * PI * 4) * hump(u); q.flex = 1.6; }],   // apsiglėbia sparnais; pasisupa ore
    owlet: [function (q, k, e, s) { q.rot += .035 * k * sin(e / 300); q.sx *= 1 + .030 * k; }, function (u, q) { q.rot += -.17 * hump(seg(u, 0, .42)) + .17 * hump(seg(u, .42, .84)); q.sx *= 1 + .06 * hump(seg(u, .5, 1)) + .016 * sin(u * 90) * (1 - u); }],   // pasipurena; pakreipia galvą čia į vieną, čia į kitą pusę
    phoenix: [function (q, k, e, s) { q.rot += s * .022 * k; q.flex = 2.4; }, function (u, q, fx) { q.cell = u > .10 && u < .84 ? 1 : 0; q.up += .10 * hump(seg(u, .05, .92)); q.sx *= 1 + .05 * hump(u); q.flex = 1.8; fx('glow', u, .50, .46); }],   // užsimerkia; sušvyti ir išskleidžia sparnus
    kitten: [function (q, k, e, s) { q.sy *= 1 + .020 * k; q.off += .0022 * sin(e / 16) * k; q.flex = 3; }, function (u, q) { var h = hump(seg(u, .04, .70)); q.sx *= 1 + .11 * h; q.sy *= 1 - .10 * h; q.rot += .07 * h; q.flex = 3.4; }],   // murkia ir išriečia nugarą; ilgai pasirąžo
    puppy: [function (q, k, e, s) { q.off += .006 * k * sin(e / 55); q.flex = 6; }, function (u, q) { var h = u * 3 % 1; q.jump = hump(h) * .9; q.y -= .085 * hump(h) * (1 - u * .5); q.rot += .05 * sin(u * 40); q.flex = 6; }],   // vizgina visą galą; trys džiaugsmo šuoliukai
    bunny: [function (q, k, e, s) { q.sy *= 1 + .016 * k; q.flex = 1.5 + 5 * tick(e, 560, 240); }, function (u, q) { var v = seg(u, .10, .72); q.jump = hump(v); q.y -= .20 * hump(v); q.rot += .24 * sin(v * PI * 2); q.sy *= 1 - .10 * hump(seg(u, 0, .12)) - .08 * hump(seg(u, .70, .84)); q.flex = 4; }],   // ausys krūpčioja; aukštas „binky“ šuolis su pasisukimu
    axolotl: [function (q, k, e, s) { q.rot += .022 * k * sin(e / 210); q.flex = 3.4; }, function (u, q, fx) { q.cell = u > .1 && u < .9 ? 1 : 0; q.up += .10 * hump(u); q.rot += .16 * sin(u * PI * 4) * hump(u); q.flex = 3; fx('bubble', u, .82, .40); }],   // žiaunos raibuliuoja; vikstelėdamas paleidžia burbuliukų
    turtle: [function (q, k, e, s) { q.sx *= 1 + .022 * k; q.rot -= .018 * k; }, function (u, q) { q.sx *= 1 + .05 * hump(seg(u, 0, .9)); q.rot -= .07 * hump(seg(u, .05, .50)) - .04 * hump(seg(u, .50, .95)); }],   // ištiesia kaklą; lėtai linkteli
    crab: [function (q, k, e, s) { q.y -= .012 * k * Math.abs(sin(e / 130)); }, function (u, q) { q.cell = Math.floor(u * 7) % 2 ? 0 : 3; q.off += .05 * sin(u * PI * 6) * (1 - u); q.y -= .030 * Math.abs(sin(u * PI * 7)) * (1 - u); }],   // tipena vietoje; ploja žnyplėmis
    hedgehog: [function (q, k, e, s) { q.sx *= 1 + .018 * k; q.flex = 2 + 6 * tick(e, 700, 260); }, function (u, q) { var v = seg(u, .10, .80); if (v > 0 && v < 1) { q.cell = 2; q.mid = .36; q.rot += .55 * sin(v * PI * 2); } q.sy *= 1 + .06 * hump(seg(u, .82, 1)); }],   // dygliukai suglunda ir šiušteli; susisuka į kamuoliuką ir išlenda
    squirrel: [function (q, k, e, s) { q.sy *= 1 + .014 * k * sin(e / 60); q.flex = 4; }, function (u, q) { q.turn = Math.cos(seg(u, .08, .78) * PI * 2); q.jump = hump(seg(u, .05, .80)) * .9; q.y -= .07 * q.jump; q.flex = 3; }],   // papučia uodegą; apsisuka ratu
    pandacub: [function (q, k, e, s) { q.rot += s * .034 * k; q.sy *= 1 - .020 * k; }, function (u, q) { var v = seg(u, .08, .90); if (v > 0 && v < 1) { q.cell = 2; q.mid = .30; q.rot += .42 * sin(v * PI * 3) * (1 - v * .5); } q.sy *= 1 - .06 * hump(seg(u, 0, .10)); }],   // sunkiai atsiremia; nuvirsta ir supasi ant nugaros
    tanuki: [function (q, k, e, s) { q.rot += s * .024 * k; q.sx *= 1 + .012 * k * sin(e / 95); }, function (u, q) { var b = Math.pow(Math.abs(sin(u * PI * 3)), 3); q.cell = 3; q.sy *= 1 - .07 * b; q.sx *= 1 + .05 * b; q.y -= .018 * b; }],   // niurna; tris kartus suduoda sau per pilvą
    octopus: [function (q, k, e, s) { q.sx *= 1 + .020 * k * sin(e / 180); q.flex = 4; }, function (u, q) { q.sy *= 1 + .09 * sin(u * PI * 4) * (1 - u); q.sx *= 1 - .07 * sin(u * PI * 4) * (1 - u); q.up += .08 * hump(u); q.flex = 5; }],   // apsiveja čiuptuvais; pasišoka lyg guminukas
    jellyfish: [function (q, k, e, s) { q.sy *= 1 + .022 * k * sin(e / 240); q.flex = 2.2; }, function (u, q, fx) { var b = hump(u * 2 % 1); q.sy *= 1 + .08 * b; q.sx *= 1 - .06 * b; q.up += .12 * hump(u); q.flex = 2.4; fx('glow', u, .55, .50); }]   // kupolas lėtai dūsuoja; pakyla švytėdama
  };
  A.CUTE = CUTE;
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
    var size = cv._w; if (!size) return; ZD = dirOf(cv);
    if (A.spirits && A.spiritPet && A.spiritPet(cv, t, stOf(cv), shift, zzz, hearts, function (p) {
      return p.closest('.dl-pet, .gl-f.op') ? -1 : 1;
    })) return;
    var sp = cv.dataset.petPic, NP = rpet(sp), f = NP ? null : NP === null ? null : fig('gyvuneliai/' + sp, cv.dataset.col); if (!NP && !f) return;   // nauji piešiniai; kol kraunasi - laukiama, jei jų nėra - senas lapas
    if (cv._home == null) { cv._home = !!cv.closest('[data-gyvas], .dl-pet'); cv._wide = !!cv.closest('[data-gyvas], .dl-pet, .gl-p, [data-oras]'); }
    var st = stOf(cv), big = size >= 84 || !!st || !!cv._act || cv._wide, n = Math.min(640, Math.round(size * Math.min(2, window.devicePixelRatio || 1))), w = f ? f.height : 0;   // tikras Dojo ir kovos draugas juda bet kokio dydžio; mažos kortelės - ramios
    if (!big) { if (cv.width !== n) cv.width = cv.height = n; var c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, n, n); c.imageSmoothingQuality = 'high'; if (NP) rfitCard(c, NP.im, NP.r[5], n, .94, .90); else c.drawImage(f, 0, 0, w, w, 0, 0, n, n); cv._done = true; return; }
    if (!cv._act && !still && !(NP && rigged(sp))) {   // sąnariais judantys gyvūnėliai savaime nešokinėja
      if (st === 'treniruote') { var d = beat(cv, t); if (d) { A.petAct(cv, 'hop'); if (cv._act) cv._act.t0 = t + 180; } }
      else if ((st === 'eina' || st === '' && cv._home) && !cv._walk) { var busy = st === 'eina'; if (!cv._next) cv._next = t + (busy ? 500 : 3200 + 3600 * Math.random()); if (t > cv._next) { cv._next = 0; cv._n = (cv._n || 0) + 1; if (NP || !busy && cv._n % 3) A.petAct(cv, 'way'); else cv._walk = { t0: t, d: cv._n % 2 ? -.10 : -.07, n: cv._n % 2 ? 3 : 2, rest: 700 }; } }   // nauji nevaikšto - savo būdą parodo vietoje
      else if (st === '' && !cv._home) { if (!cv._next) cv._next = t + 2500 + 4000 * Math.random(); if (t > cv._next) { cv._next = t + 6500 + 6000 * Math.random(); A.petAct(cv, 'way'); } }
    }
    if (!still && !NP) spring(cv, (cv._tx || 0) / size - (cv._up || 0), t);
    var q = null;
    show(cv, n, t, function (c, s) { q = petPose(c, cv, f, n, t, s, flies(sp), NP); });
    var fly = (q.Y || 0) < -.05; if (!!cv._kyla !== fly) { cv._kyla = fly; cv.classList.toggle('kyla', fly); }   // pakilusio atspindys neturi užkristi ant kovotojo veido
    if (cv._hearts) hearts(cv.getContext('2d'), n, cv, t);
    var rm = petRoom(cv, t);
    cv._up = q.up - q.y; shift(cv, q.off * size * petFace(cv) + (q.X || 0) * size + rm.x, '', (q.Y || 0) * size); cv._done = still && !cv._act && !cv._hearts;
    var sc = Math.abs(rm.s - 1) < .004 ? '' : rm.s.toFixed(3); if (cv.style.scale !== sc) { cv.style.transformOrigin = '50% ' + FOOT * 100 + '%'; cv.style.scale = sc; }
  }
  /** Dojo namuose prie kovotojo su kadrais (KaratekaCels): glostant gyvūnėlis švelniai priartėja ir pasitaiso dydį, kad kakta būtų po pirštais (c3-c4),
      o kai kovotojas smūgiuoja ar treniruojasi - atsitraukia už kumščio ir pėdos. Kovotojas nejuda; po to gyvūnėlis grįžta. {x: px, s: mastelis} */
  function petRoom(cv, t) {
    var o = cv._room || (cv._room = { x: 0, s: 1, t: t }), dt = Math.min(120, Math.max(0, t - o.t)), C = window.KaratekaCels, X = 0, S = 1; o.t = t;
    var fg = cv._home && !still && C && cv.closest('.dl-fig'), h = fg && fg.querySelector('canvas.ink-hero'), nr = h && h._celK && celNr(h);
    if (nr && C.state(nr) === 2 && h._home) {
      var hr = h.getBoundingClientRect(), pr = cv.getBoundingClientRect(), dir = dirOf(h), k = h._celK, s0 = o.s || 1;
      var fx = hr.left - (h._tx || 0) + (dir > 0 ? HIP : 1 - HIP) * hr.width, W = pr.width / s0, H = pr.height / s0, cx = (pr.left + pr.right) / 2 - o.x, foot = pr.top - (cv._ty || 0) + FOOT * pr.height;   // vieta be šio pataisymo; mastelis - apie pėdas
      var P = h._rpat, a = h._act, side = (cx - fx) * dir > 0;
      if (P && P.cel && side && t >= P.t0) {   // glosto: kakta - tarp c3 ir c4 pirštų, c4 aukštyje. R14: kol baigiamas treniruotės smūgis (A.pat lag) - dar toliau nuo kumščio
        var tp = C.tip(nr), nh = rpetHead(cv.dataset.petPic), u = (t - P.t0) / P.ms, w = smooth01((u - .10) / .17) * (1 - smooth01((u - .70) / .16));
        if (tp && nh && w > 0) {
          var tx = fx + dir * k * (tp[0][0] + tp[1][0]) / 2, ty = hr.top + FOOT * hr.height - k * tp[1][1], hx = dirOf(cv) < 0 ? 1 - nh[0] : nh[0], top = H * (FOOT - nh[1]) + .05 * H;
          var sNeed = Math.max(.72, Math.min(1.18, (foot - ty) / Math.max(1, top))), hx1 = cx + (hx - .5) * W * sNeed;
          S = 1 + (sNeed - 1) * w; X = Math.max(-1.2 * W, Math.min(1.2 * W, tx - hx1)) * w;
        }
      } else if (side && (a && CELACT[a.n] || stOf(h) === 'treniruote')) {   // smūgis ir spyris gyvūnėlio nepasiekia
        var near = cx - dir * W * .30, need = fx + dir * (k * (C.reach(nr) || 150) + .04 * hr.width), gap = (need - near) * dir;
        if (gap > 0) { var room = dir > 0 ? innerWidth - 6 - (cx + W * .5) : cx - W * .5 - 6; X = dir * Math.min(gap, Math.max(0, room)); if (gap > room) S = Math.max(.8, 1 - (gap - Math.max(0, room)) / W); }
      }
    }
    var e = 1 - Math.exp(-dt / 140); o.x += (X - o.x) * e; o.s += (S - o.s) * e; if (Math.abs(o.x - X) < .3) o.x = X; if (Math.abs(o.s - S) < .002) o.s = S;
    if (o.x || o.s !== 1) cv._done = false;
    return o;
  }
  function smooth01(x) { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }
  /** Viena gyvūnėlio poza; grąžina ją: off - kiek pasislinkęs į priekį (dalis dydžio), X, Y - kai skrenda aplink kovotoją */
  function petPose(c, cv, f, n, t, st, fly, NP) {
    var sp = cv.dataset.petPic, a = cv._act, w = f ? f.height : 0, ph = cv._ph || (cv._ph = Math.random() * 6), sleep = st === 'miegas', calm = seated(st), K = petK(cv), wing = FLYER[sp], hang = sleep && sp === 'bat' && !NP, T = sleep ? 1400 : calm ? 900 : 470, br = still ? 0 : sin(t / T + ph), fx = [], u, v, e, i;
    var rg = !!(NP && rigged(sp));   // sąnariai kvėpuoja patys: visas kūnas nesupamas, nepasislenka ir nešokinėja
    var q = { y: 0, sx: 1, sy: 1 + br * (sleep ? .020 : .012), rot: still || sleep || rg ? 0 : sin(t / 1600 + ph) * .014, off: 0, up: 0, cell: 0, turn: 1, jump: 0, flex: 1, mid: 0 };
    // ore: pelėda, feniksas ir šikšniukas tai tupi, tai paskrenda; medūza, aštuonkojis ir drakoniukas plūduriuoja visada
    var want = sleep || !fly ? 0 : calm ? .35 : a && a.n === 'pat' ? 0 : wing === 1 && cv._home && !a ? (Math.floor((t / 1000 + ph * 4) / 7) % 2 ? 1 : 0) : 1, air = cv._air = cv._air == null || still ? want : cv._air + (want - cv._air) * .07;
    if (fly && !sleep) q.up = air * ((cv._wide ? .105 : .035) + (still || rg ? 0 : (cv._wide ? .030 : .012) * sin(t / (calm ? 1300 : 820) + ph)));
    if (sleep) q.cell = 2; else if (wing === 1 && air > .3) q.cell = 1; else if (st === 'meditacija') q.cell = 3;   // medituoja užsimerkęs
    if (cv._walk && !a && !still) {   // keturkojai žengia: letena stovi vietoje, kol kūnas slenka; kiti juda tik šuolio metu
      var k = walk(cv, t), g0 = k.g; q.turn = k.f; q.off = k.x; if (g0 && g0.ft) { if (fly && air > .3) q.rot += .05 * g0.e; else { q.ft = g0.ft.map(function (z) { return z / K; }); q.hy = .006 * g0.e + .006 * (1 - g0.s) * g0.e; q.rot = 0; q.flex = 1.6; } } else if (g0) { if (fly && air > .3) q.rot += .05 * g0.air; else { q.jump = g0.air * .8; q.y = -.060 * g0.air; q.sy *= 1 + .05 * g0.air - .08 * g0.sq; } }
    }
    if (a) {
      u = (t - a.t0) / a.ms; if (u >= 1) cv._act = a = null; else if (sleep) { if (u >= 0) q.sy *= 1 + .03 * sin(u * PI * 2); } else if (u >= 0) {
        if (a.n === 'way') WAY[sp][1](u, q, function (kind, v, x, y) { fx.push([kind, v, x, y]); });
        else if (a.n === 'pat' && rg) { }   // prisilietimą (užsimerkia, prisiglaudžia) rodo sąnariai - PetMotion.contact
        else if (a.n === 'pat') {   // laukia ir pasuka galvą, per perbraukimą glaudžiasi prie rankos savaip, pabaigoje - savas džiaugsmas (CUTE)
          e = t - a.t0; v = (e - a.c0) / PAT % 1; var on = e > a.c0 - 90 && e < a.c1 + 120, ct = !on ? 0 : still ? .7 : hump(seg(v, .06, .86)), cute = CUTE[sp]; if (on) { q.cell = 3; q.rot = a.side * .045 * ct; q.off = a.side * .020 * ct; q.sy *= a.sy * (1 + .016 * ct); q.flex = 2; if (cute && !still) cute[0](q, ct, Math.max(0, e - a.c0), a.side); }
          else if (e > a.c1 && !a.cut) { v = seg(e, a.c1 + 120, a.ms); q.cell = 0; if (cute && !still) cute[1](v, q, function (kind, z, x, y) { fx.push([kind, z, x, y]); }); } else q.rot -= a.side * .03 * hump(seg(e, 0, 500));
        } else if (a.n === 'round') {   // mėgstamas skraidantis draugas pirma pakyla, tada nuskrenda virš kovotojo galvos, apsisuka ir grįžta tuo pačiu lanku - per veidą neskrenda
          var D = a.cx < 0 ? -1 : 1, tn = function (m) { return io(clamp((u - m) / .09 + .5)); }; q.X = a.cx * 1.05 * (io(seg(u, .10, .50)) - io(seg(u, .52, .92))); q.Y = -a.r * .90 * io(seg(u, 0, .34)) * io(seg(1 - u, 0, .34));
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
    var lift = q.up - q.y - (q.Y || 0) * .4, nb = NP && NP.r[5], nk = NP && PFIT / NP.r[4]; if (!hang) shade(c, n, NP ? .5 + (nb[0] + nb[2] / 2 - NP.r[2]) * nk + q.off * .2 : .5, (NP ? Math.max(.14, nb[2] * nk * .5) : fly && !sleep ? .30 : .33) * (sleep ? 1.12 : 1) * (1 - Math.min(.5, lift * 1.6)), q.Y ? 0 : 1 - Math.min(.65, lift * 2.6));
    if (NP && a && a.n === 'cast' && !sleep) { var uu = (t - a.t0) / a.ms; c.save(); c.globalAlpha = .55 * q.jump; c.fillStyle = cv.dataset.col; for (i = 0; i < 9; i++) { var g = i / 9 * 6.283 + uu, r = n * (.36 + .10 * uu); c.beginPath(); c.ellipse(n * .5 + Math.cos(g) * r, n * .52 + Math.sin(g) * r * .85, n * .012, n * .045 * q.jump + 1, g + 1.57, 0, 7); c.fill(); } c.restore(); }   // pagalbos burtai - spalvotas ratas
    if (NP) {   // naujas piešinys: juda tik visas - pakyla, pasvyra, pasislenka, atsisuka (be lankstymo ir suplojimo)
      var rr = NP.r, im = n >= 260 ? rlit(NP.im, 'p' + sp) : NP.im, rt = Math.max(-.22, Math.min(.22, q.rot)), ks = nk * n * (K / petK(cv)), rig = rg ? petRig(cv, sp, im, rr) : null, one1 = function (fl, al) {
        if (al <= 0) return; c.save(); c.globalAlpha = al; c.translate(n * .5, (FOOT - q.up + q.y) * n); c.rotate(rt);
        if (rig) rig.draw(c, n, t, { phase: ph, pose: sleep ? 'sleep' : calm ? 'meditate' : 'rest', pet: window.PetMotion.contact(a, t, still), still: still, flip: !!fl, fit: ks * rr[4] / n });   // vienas atvertimas - čia
        else { if (fl) c.scale(-1, 1); c.drawImage(im, -rr[2] * ks, -rr[3] * ks, rr[0] * ks, rr[1] * ks); }
        c.restore(); };
      fx.forEach(function (b) { if (b[0] === 'puff' || b[0] === 'ink') bits(c, n, b[0], b[1], b[2], b[3] - q.up + q.y); });
      if (Math.abs(q.turn) < .995) { var m1 = clamp(.5 + q.turn * 2.5); if (m1 < 1) one1(1, Math.min(1, 2 * (1 - m1))); if (m1 > 0) one1(0, Math.min(1, 2 * m1)); } else one1(q.turn < 0, 1);   // apsisuka persiliedamas, ne susiaurėdamas
      c.globalAlpha = 1; fx.forEach(function (b) { if (b[0] !== 'puff' && b[0] !== 'ink') bits(c, n, b[0], b[1], b[2], b[3] - q.up + q.y); });
      if (sleep) { var nh = rpetHead(sp); zzz(c, n, nh[0], nh[1] + .02, t + 900, .84); }
      return q;
    }
    if (a && a.n === 'cast' && !sleep) { var uu = (t - a.t0) / a.ms; c.save(); c.globalAlpha = .55 * q.jump; c.fillStyle = cv.dataset.col; for (i = 0; i < 9; i++) { var g = i / 9 * 6.283 + uu, r = n * (.36 + .10 * uu); c.beginPath(); c.ellipse(n * .5 + Math.cos(g) * r, n * .52 + Math.sin(g) * r * .85, n * .012, n * .045 * q.jump + 1, g + 1.57, 0, 7); c.fill(); } c.restore(); }
    if (hang) { c.save(); c.fillStyle = pal().ink; slash(c, .20 * n, (FOOT - .772 * K) * n, .80 * n, (FOOT - .752 * K) * n, .030 * n, -.02 * n); slash(c, .62 * n, (FOOT - .758 * K) * n, .73 * n, (FOOT - .83 * K) * n, .014 * n, 0); c.restore(); }   // šakelė, ant kurios kabo
    fx.forEach(function (b) { if (b[0] === 'puff' || b[0] === 'ink') bits(c, n, b[0], b[1], b[2], b[3] - q.up + q.y); });
    // langelis keičiasi per 110 ms; uodega, ausys, sparnai ir čiuptuvai lankstosi
    if (cv._cell == null || cv._fade) { cv._cell = q.cell; cv._cellT = 0; } else if (cv._cell !== q.cell) { cv._cellP = cv._cell; cv._cell = q.cell; cv._cellT = t; }
    var tw = !still && !sleep && PSOFT[sp] && (Math.abs(q.turn) < .995 || cv._tw) ? follow(cv, Math.max(-1, Math.min(1, q.turn)), t) : null;   // apsisukant uodega, ausys ir sparnai atsilieka ir užsiriečia
    var mix = still || !cv._cellT ? 1 : clamp((t - cv._cellT) / 90), py = hang ? .754 * K : q.mid * K, soft = PSOFT[sp], pad = q.ft && PADS[sp], put = function (cell, al) {
      var X = cell * w, src = f, sw = w, s = (cv._sp ? cv._sp.x : 0) + (tw ? tw.x * .7 : 0); if (!still && soft && cell !== 2) { src = soft === 'arms' ? sway(f, X, 0, w, n, t + ph * 300, s, q.flex) : bend(f, X, 0, w, n, SOFT[soft === 'wing' && (air < .3 || cell === 3) ? 'tail' : soft], t + ph * 300, s, q.flex); X = 0; sw = n; }
      var one = function (v, a) { c.save(); c.globalAlpha = al * a; c.translate(n * .5, (FOOT - q.up + q.y - py) * n); c.rotate(hang && !still ? .045 * sin(t / 1500 + ph) : q.rot); c.translate(0, py * n); c.scale(K * q.sx * (2 - q.sy) * v, K * q.sy);
        if (pad && cell === 0) { c.translate(-n * .5, -n * FOOT); legs(c, src, X, 0, sw, n, pad[1], [pad[0] / 600], q.ft, 0, q.hy); c.translate(0, q.hy * n); c.drawImage(src, X, 0, sw, (pad[1] + .006) * sw, 0, 0, n, (pad[1] + .006) * n); }
        else c.drawImage(src, X, 0, sw, sw, -n * .5, -n * FOOT, n, n); c.restore(); };
      if (Math.abs(q.turn) < .995) flip(q.turn, one); else one(q.turn, 1);
    };
    if (mix < 1) put(cv._cellP, Math.min(1, 2 * (1 - mix))); put(q.cell, Math.min(1, .1 + 2 * mix));
    fx.forEach(function (b) { if (b[0] !== 'puff' && b[0] !== 'ink') bits(c, n, b[0], b[1], b[2], b[3] - q.up + q.y); });
    if (sleep) { var zh = ZHEAD[sp] || [.74, .46]; zzz(c, n, .5 + (zh[0] - .5) * K, FOOT - (FOOT - zh[1]) * K, t + 900, .84); }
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
    for (var j = LIVES.length - 1; j >= 0; j--) if (!LIVES[j].isConnected) unlive(LIVES[j]);   // kovotojas pakeistas - gyvas sluoksnis atiduodamas
    for (var i = 0; i < live.length; i++) {
      var cv = live[i]; if (!cv._kind || !RO && !cv._done) watch(cv); if (cv._kind > 2 || !cv._see) continue;
      if (cv._done && !cv.closest('.lunge, .hero-jump')) continue; if (calm && !cv._act && !cv._mark && !cv._walk && !cv._fade && !cv._hearts && !cv._pat && !cv._spiritPat && !cv._rpat && !cv._bk) continue;   // R12: glostymas - visu greičiu
      if (cv._kind === 2) drawPet(cv, t); else drawHero(cv, cv._act && cv._act.landedAt ? Math.max(t, cv._act.landedAt) : t);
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
  // Dojo pasauliai (išmatuota nuo viso kvadrato kairės ir viršaus, dalimis): [kovotojo pėdos x, y, skrynios spyna x, y, pagalvė x, y, čiužinio vidurys x, y, lova kairė, viršus, plotis, aukštis].
  // Lovų pagalvė - kairėje. Penkių senųjų lovos stačiakampis neišmatuotas - apskaičiuotas nuo čiužinio vidurio (plotis .134)
  var WORLDS = {
    autumn: [.4266, .4075, .2217, .3469, .2057, .3939, .1077, .3445, .0407, .2923, .134, .0562],
    nature: [.4306, .3876, .2496, .3134, .1603, .3732, .1085, .3166, .0415, .2644, .134, .0562],
    aurora: [.4386, .3836, .2257, .3174, .2241, .3517, .1069, .3094, .0399, .2572, .134, .0562],
    sea: [.4187, .3413, .2241, .2767, .1930, .3198, .1021, .2703, .0351, .2181, .134, .0562],
    volcano: [.4274, .3828, .2217, .3262, .1938, .3740, .0949, .3333, .0279, .2811, .134, .0562]
  }, WORLD_OLD = { autumn: 1, nature: 1, aurora: 1, sea: 1, volcano: 1 };
  // v2.32: dvi Dojo vietos - img/zaidimas/ink-shadow/places-v232/NN.webp (plačiam ekranui, 2:1), NN-m.webp (stačiam, 1024 x 1536, 2:3), NN-s.webp (Inventoriaus plytelė).
  // Ankstesnės 16 (places-v225/) lieka diske, bet nerodomos.
  // Kurios įkeltos ir kuriai temai - GAME.catalog.places225 (serveris tikrina failus, app/themes.php). Nupieštos vietos ir kamera - bendros su Naujienomis ir Pamokomis:
  // assets/vietos.js (window.DojoVietos, įkeliamas antraštėje). Jo nėra - v2.25 vietos nenaudojamos (lieka ankstesni pasauliai)
  var DV = window.DojoVietos || null, PLACES_V225 = DV ? DV.PLACES : {}, PHONE_V225 = DV ? DV.PHONE : { feet: [.5, .67], mark: [.6, .33] };
  // Kuri vieta rodoma temai. v2.32: tik dvi (02, 16) - kiekviena tema rodo savąją (GAME.catalog.placeOf, app/themes.php place_theme: šviesios - 02, tamsios - 16).
  // html[data-vieta] ir localStorage „dojo-vieta“ nebenaudojami (likęs senas įrašas nieko nekeičia).
  // [numeris, tema, pavadinimas, antroji, plati, stati, plytelė]; stačiame ekrane - tik jei yra stačias failas (kaip ir app/themes.php)
  var place225 = function (th, tall) {
    var L = cat().places225 || [], id = (cat().placeOf || {})[th] || '', main = null, i;
    for (i = 0; i < L.length; i++) if (PLACES_V225[L[i][0]] && (!tall || L[i][5])) { if (L[i][0] === id) return L[i]; if (L[i][1] === th && !main) main = L[i]; }
    return main;
  };
  // Stačias - kaip themes.css (orientation:portrait): plotis <= aukštis
  var worldOf = function (th, tall) { var p = place225(th, tall); return p ? (tall ? { a: PHONE_V225.feet, r: 2 / 3, id: p[0], tall: 1 } : { a: PLACES_V225[p[0]], r: 2, id: p[0] }) : WORLD_OLD[th] && WORLDS[th] ? { a: WORLDS[th], r: 1, id: '' } : null; };
  A.place225 = function (th) { var w = worldOf(th || document.body.dataset.theme, innerWidth <= innerHeight); return w && w.id ? { id: w.id, a: w.a, r: w.r } : null; };
  A.scena = function (o) {
    scene = o; var b = document.body, st = b.style; if (!o) { b.classList.remove('scena', 'scena-juda', 'dojo-world', 'dojo-v225'); return 0; }
    if (!born) born = performance.now(); b.classList.toggle('scena-juda', performance.now() - born > 800);   // pirmą kartą - iškart į vietą
    var y = Math.round(o.y), end = o.bottom || innerHeight, me = frameOf('', y, end, !o.foe);
    var world = o.home && worldOf(me.th, me.tall), a, r, h, w;
    b.classList.toggle('dojo-world', !!world); b.classList.toggle('dojo-v225', !!(world && world.id));   // fonas - themes.css ir app/themes.php (tie patys failai Naujienose ir Pamokose)
    var sh = world && world.id && SHADE_AT[world.id], sh0 = SHADE.rgb + SHADE.k; SHADE = sh ? { rgb: sh[0], k: sh[1] } : { rgb: '18,16,28', k: 1 };
    if (SHADE.rgb + SHADE.k !== sh0) document.querySelectorAll('canvas.ink-hero, canvas.ink-pet').forEach(function (c) { c._done = false; });   // kita vieta - šešėliai perpiešiami
    // v2.25: kur piešinys - bendra kamera (assets/vietos.js): tik nuo lango, antraštės (o.top) ir vietos, todėl Naujienose ir Pamokose tas pats vaizdas,
    // o persijungus kovotoją, gyvūnėlį ar atvėrus langą fonas nejuda. Kovotojas stovi savo žemėje (y), baldai skaičiuojami nuo piešinio
    var cam = world && world.id && DV ? DV.camera({ W: innerWidth, V: innerHeight, top: o.top || 0, id: world.id, tall: !!world.tall }) : null;
    if (cam && world.tall) {   // stačias (telefonas, planšetė): 2:3 piešinys be baldų - nei skrynios, nei lovos, nei pagalvėlės, kovotojas savo vietoje
      me.w = cam.w; me.h = cam.h; me.x = cam.x; me.y = cam.y; me.v225 = world.id; me.fit = false;
    } else if (cam) {   // platus (2:1): netelpa (siauras gulsčias) - baldai, kurie tada nesimato visi, nenaudojami (medOk, bedOk)
      a = world.a; w = cam.w; h = cam.h; me.x = cam.x; me.y = cam.y; me.fit = cam.fit;
      // cw - nupieštos skrynios plotis; R11 vietos be lovos (15, 16) - savo (assets/vietos.js CHEST_W)
      me.w = w; me.h = h; me.v225 = world.id; me.cw = DV.CHEST_W && DV.CHEST_W[world.id] || .072;
      var at5 = function (i) { return [me.x + a[i] * w, me.y + a[i + 1] * h]; };
      me.hero = at5(0); me.chest = at5(2);
      // R11: be lovos ir pagalvėlės (tik 4 skaičiai) - nei me.bed, nei me.med: layout() palieka kovotoją vietoje, futoną ir pagalvėlę piešia drobė
      if (a.length > 4) {
        me.med = at5(4); me.sleep = at5(6); me.bed = [me.x + a[8] * w, me.y + a[9] * h, a[10] * w, a[11] * h];
        me.medOk = me.med[0] >= (o.room || 0) - 40;   // pagalvėlė kiek per arti krašto - layout() pastumia sėdintįjį iki o.room; daug per arti - medituoja savo vietoje
        me.bedOk = me.bed[0] >= -2 && me.bed[0] + me.bed[2] <= innerWidth + 2;   // lova visa ekrane - kitaip miega savo vietoje
      }
    } else if (world) {
      a = world.a; r = world.r; h = Math.ceil(Math.max(innerWidth / r, y / a[1], (innerHeight - y) / (1 - a[1]))); w = Math.round(h * r);
      me.w = w; me.h = h; me.v225 = world.id; me.cw = r > 1 ? .072 : .082;   // cw - nupieštos skrynios plotis (paveikslėlio pločio dalis)
      me.y = Math.round(y - a[1] * h);
      // Plačiau: matosi lova kairėje, kovotojas stovi savo nupieštoje vietoje (layout() jį ten pastato), o kairėje nuo pagalvėlės lieka vietos sėdinčiajam (o.room).
      // Netelpa (ir o.strip) - kovotojas savo vietoje, o nupiešta skrynia - visa už krašto (vidurys .08 pločio už jo, H14 siekia .071), kad nebūtų dviejų skrynių
      var lo = Math.max(8 - a[8] * w, (o.room || 0) - a[4] * w);
      me.fit = !o.strip && lo + a[0] * w <= innerWidth * .62;
      me.x = Math.min(0, Math.max(innerWidth - w, Math.round(me.fit ? Math.max(o.cx - a[0] * w, lo) : Math.min(o.cx - a[0] * w, -(a[2] + (r > 1 ? .08 : .065)) * w))));
      var at = function (i) { return [me.x + a[i] * w, me.y + a[i + 1] * h]; };
      me.hero = at(0); me.chest = at(2); me.med = at(4); me.sleep = at(6); me.bed = [me.x + a[8] * w, me.y + a[9] * h, a[10] * w, a[11] * h];
      me.medOk = me.med[0] >= (o.room || 0) - 2;   // pagalvėlė per arti krašto - medituoja savo vietoje
    }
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
