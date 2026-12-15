/* Dojo išvaizda (nustatymas game_style = tusas): veikėjai ir gyvūnėliai - piešiniai iš img/zaidimas/ (tušas, akvarelė, origamis), ikonos - linijinės,
   vieta - ta pati kalva, kaip visoje svetainėje. Pakeičia GameArt.hero / pet / icon / sceneUrl, todėl veikia visuose žaidimo puslapiuose.
   Veikėjas turi tris pozas (stovi, smūgiuoja, spiria), o diržas yra atskiras pilkas sluoksnis - čia nudažomas vaiko tikro diržo spalva.
   Sąrašas: app/game.php GAME_INK; nauji piešiniai: tools/zaidimo-stilius/kirpti.py. */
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
    var n = a.naturalWidth, cv = document.createElement('canvas'), t = document.createElement('canvas'); cv.width = cv.height = t.width = t.height = n;
    var x = t.getContext('2d'); x.drawImage(d, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = col; x.fillRect(0, 0, n, n); x.globalCompositeOperation = 'destination-in'; x.drawImage(d, 0, 0);
    var c = cv.getContext('2d'); c.drawImage(a, 0, 0); c.drawImage(t, 0, 0);
    return (FIG[key] = cv);
  }

  // ---------- Veikėjas ----------
  A.hero = function (cfg, o) {
    cfg = cfg || {}; o = o || {};
    return '<canvas class="ink-hero ga-hero' + (o.cls ? ' ' + o.cls : '') + '" data-ink="' + (inkId(cfg.species) || 'kitsune') + '" data-belt="' + beltHex(cfg.belt) + '" data-face="r" width="200" height="200" role="img"></canvas>';
  };
  A.face = function () { return 'r'; };
  // ---------- Gyvūnėlis: skarelė - jo tipo spalvos ----------
  var SCARF = { ugnis: '#C23A2B', zeme: '#9A6432', vanduo: '#2C73AE', vejas: '#3A8A6C', zaibas: '#D9A514' };
  A.pet = function (sp, color) {
    var t = window.GAME && GAME.gt && GAME.gt.pets && GAME.gt.pets[sp];
    return '<canvas class="ink-pet" data-pet-pic="' + sp + '" data-col="' + (SCARF[t] || color || '#B22A22') + '" width="200" height="200" role="img"></canvas>';
  };

  // Judesys: ramiai kvėpuoja; kai smūgiuoja (klasė „lunge“, spyris - „lunge kick“) ar paspaudžiamas („hero-jump“), trumpam pakeičiama poza
  function ease(u) { return u < .12 ? 1 - Math.pow(1 - u / .12, 3) : u < .62 ? 1 : u < .9 ? 1 - Math.pow((u - .62) / .28, 2) : 0; }
  function splash(c, n, x, y, k, seed) {   // smūgio vieta: raudono tušo potėpiai į šalis
    c.save(); c.translate(x, y); c.globalAlpha = .9 * k; c.fillStyle = '#B3261E';
    for (var i = 0; i < 11; i++) {
      var v = Math.abs(Math.sin(i * 12.9 + seed * 3.7)), a = i / 11 * 6.283 + v * .3, r0 = n * (.022 + .008 * v), r1 = n * (.045 + .050 * v) * (.5 + .5 * k), w = .10 + .09 * v;
      c.beginPath(); c.moveTo(Math.cos(a - w) * r0, Math.sin(a - w) * r0); c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); c.lineTo(Math.cos(a + w) * r0, Math.sin(a + w) * r0); c.fill();
      if (i % 3 === 0) { c.beginPath(); c.arc(Math.cos(a) * (r1 + n * .012), Math.sin(a) * (r1 + n * .012), n * .004, 0, 7); c.fill(); }
    }
    c.restore();
  }
  var HIT = { 2: [.955, .315], 3: [.955, .40] };   // kur baigiasi smūgis ir spyris
  function drawHero(cv, now) {
    var size = Math.round(Math.min(cv.clientWidth, cv.clientHeight) || cv.clientWidth); if (!size) return;
    var small = size < 130, act = cv.closest('.lunge, .hero-jump'), k = 0, want = Math.min(720, Math.round(size * Math.min(2, window.devicePixelRatio || 1)));
    var id = cv.dataset.ink, belt = cv.dataset.belt, base = 'veikejai/' + id + '-', guard = fig(base + (small ? 'm' : '1'), belt);
    if (!guard) return;
    if (!small) { fig(base + '2', belt); fig(base + '3', belt); }   // kad smūgio poza būtų paruošta
    if (act) { if (!cv._hit) { cv._hit = now; cv._pose = act.classList.contains('kick') ? 3 : act.classList.contains('lunge') ? 2 : (cv._pose === 3 ? 2 : 3); } } else if (cv._hit && now - cv._hit > 1000) cv._hit = 0;
    var t0 = cv._hit;
    if (!t0 && !small && !still && cv.closest('.dw-hero, .ed-prev, .box-char, .dl-hero')) { if (!cv._next) cv._next = now + 1800; if (now > cv._next + 1000) { cv._next = now + 6000; cv._pose = cv._pose === 3 ? 2 : 3; } if (now > cv._next) t0 = cv._next; }
    if (t0) k = ease((now - t0) / 1000);
    var pose = k > .45 && !small ? (cv._pose || 2) : 0, pic = pose ? fig(base + pose, belt) || guard : guard;
    if (cv.width !== want) cv.width = cv.height = want;
    var c = cv.getContext('2d'), n = want, b = still || small ? 0 : Math.sin(now / 620) * .006 * (1 - k), dx = (pose ? 0 : -k * .03) * n;
    c.clearRect(0, 0, n, n); c.imageSmoothingQuality = 'high';
    c.save(); c.translate(dx, n); c.scale(1 - b * .5, 1 + b); c.drawImage(pic, 0, -n, n, n); c.restore();
    if (pose && k > .5) splash(c, n, HIT[pose][0] * n, HIT[pose][1] * n, k, id.length + pose);
    cv._done = small || (still && !k);
  }
  function drawPet(cv) {
    var size = cv.clientWidth; if (!size) return; var f = fig('gyvuneliai/' + cv.dataset.petPic, cv.dataset.col); if (!f) return;
    cv.width = cv.height = Math.min(420, Math.round(size * Math.min(2, window.devicePixelRatio || 1)));
    var c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(f, 0, 0, cv.width, cv.height); cv._done = true;
  }
  var last = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    if (document.hidden || now - last < 40) return; last = now;
    var list = document.querySelectorAll('canvas.ink-hero, canvas.ink-pet'), h = innerHeight;
    for (var i = 0; i < list.length; i++) {
      var cv = list[i]; if (cv._done && !cv.closest('.lunge, .hero-jump')) continue;
      var r = cv.getBoundingClientRect(); if (!r.width || r.bottom < -200 || r.top > h + 400) continue;
      if (cv.dataset.petPic) { if (!cv._done) drawPet(cv); } else drawHero(cv, now);
    }
  }
  requestAnimationFrame(loop);
  addEventListener('resize', function () { document.querySelectorAll('canvas.ink-hero, canvas.ink-pet').forEach(function (c) { c._done = false; }); });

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

  // ---------- Vieta: tas pats piešinys, kaip svetainės fone; kitos aplinkos - kalvos metų laikai ----------
  var SC = A.INK_SCENES = { dojo: '', sakura: 'sakura', gamta: 'vasara', ruduo: 'ruduo', ziema: 'ziema' };
  var BY_THEME = { sakura: 'kalva-sakura', nature: 'kalva-vasara', autumn: 'kalva-ruduo', winter: 'kalva-ziema', dark: 'kalva-naktis', mountains: 'tusas-kalnai', sea: 'tusas-jura',
    dunes: 'tusas-kopos', dojo: 'tusas-dojo', aurora: 'tusas-pasvaiste', space: 'tusas-kosmosas', volcano: 'tusas-vulkanas' };
  A.sceneUrl = function (sc) {
    var v = (!night() && SC[sc] && 'kalva-' + SC[sc]) || BY_THEME[document.body.dataset.theme] || 'kalva-pavasaris';
    return (cat().scenes || '/img/temos/') + v + '.webp';
  };
  A.ink = true; A.inkId = inkId;
})();
