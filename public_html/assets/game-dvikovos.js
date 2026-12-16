/* Trys Dojo žaidimai tame pačiame lange (game-langas.js): karate kova, „Keturi iš eilės“ su gyvūnėliu, kortų dvikova.
   Viską skaičiuoja serveris (app/game_types.php, app/game_duels.php); čia - tik vaizdas, pasirinkimai, laikas ir paaiškinimas, kas suveikė.
   Vieta: viršuje - viena juosta (vardai, taškai, laikas), viduryje - kovotojai ant temos kalvos, apačioje - pasirinkimai.
   Kur kas stovi, skaičiuoja R.<žaidimas>.lay() ir įrašo į CSS kintamuosius: --gy kalvos aukštis, --k kovotojo, --p gyvūnėlio dydis, --x atstumas nuo krašto. */
(function () {
  'use strict';
  const L = window.DL; if (!L) return;
  const { T, esc, C, G, A } = L, root = L.root, box = () => root.querySelector('.dl-game');
  const F = G.fight, ZN = Object.keys(F.zones), R = {}, secs = () => { const s = C.sec; return (s && typeof s === 'object' ? s[M && M.game] : s) || 45; };   // ėjimo laikas - kiekvienam žaidimui savas
  const snd = n => { const S = window.DojoSound; if (S && S.play) S.play(n); };
  let M = null, side = 'a', opp = 'b', poll = 0, busy = false, anim = false, seen = 0, shown = '', pick = {}, sel = null, autos = 0, note = '';
  const $ = s => box().querySelector(s), st = () => M.state, me = () => st().sides[side], op = () => st().sides[opp], cls = x => x === side ? 'my' : 'op', other = x => x === 'a' ? 'b' : 'a';
  const oppName = () => st().bot ? T('Jis') : op().name;   // draugas gali būti ir „ji“ - tada vardas
  const rnd = a => a[Math.floor(Math.random() * a.length)], low = t => t.charAt(0).toLowerCase() + t.slice(1);
  const ICON = { quit: '<path d="M6 6l12 12M18 6 6 18"/>', ok: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', log: '<path d="M5 6h14M5 12h14M5 18h9"/>', heart: '<path d="M12 20s-8-5-8-10.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8 2.500C20 15 12 20 12 20z"/>' };
  const ic = n => '<svg viewBox="0 0 24 24" class="px-ic ink-ic" aria-hidden="true">' + ICON[n] + '</svg>';

  // ---------- Rodymo tempas: bakstelėjus bet kur - greičiau ----------
  let fast = false, skip = null;
  const nap = ms => new Promise(r => { const t = setTimeout(done, fast ? Math.min(ms, 70) : ms); function done() { skip = null; r(); } skip = () => { clearTimeout(t); done(); }; });
  root.addEventListener('pointerdown', e => { if (anim && box().contains(e.target)) { fast = true; if (skip) skip(); } });

  // ---------- Pradėti, tęsti, baigti ----------
  const addr = id => G.urls.dojo + (id ? (G.urls.dojo.indexOf('?') < 0 ? '?' : '&') + 'm=' + id : '');
  L.start = (game, level) => { if (busy) return; busy = true; L.api({ action: 'bot', game: game, level: level }).then(d => { busy = false; if (d.ok) L.play(d.id); }); };
  L.play = function (id) {
    clearTimeout(poll); M = null; shown = ''; seen = 0; pick = {}; sel = null; note = ''; clock.turn = ''; root.classList.add('in-game'); L.tutEnd(); L.close(); root.querySelector('.dl-over').hidden = true;
    history[/[?&]m=\d/.test(location.search) ? 'replaceState' : 'pushState'](null, '', addr(id)); box().hidden = false; box().className = 'dl-game'; box().innerHTML = '<p class="gl-wait">' + T('Kraunama…') + '</p>'; load(id);
  };
  function leave() {
    clearTimeout(poll); M = null; anim = false; L.tutEnd(); if (L.infoHide) L.infoHide(); root.classList.remove('in-game'); box().hidden = true; box().innerHTML = ''; history.replaceState(null, '', addr());
    L.api({ hero: 1 }).then(L.home); L.home();
  }
  // Naršyklės „Atgal“ žaidime - ne iš svetainės, o klausimas, ar baigti
  addEventListener('popstate', () => { if (!root.classList.contains('in-game')) return; if (M && M.status === 'active') { history.pushState(null, '', addr(M.id)); ask(); } else leave(); });
  const later = ms => { clearTimeout(poll); poll = setTimeout(load, ms); };
  function load(id) { clearTimeout(poll); L.api({ match: id || M.id }).then(d => { if (M && (busy || anim)) return later(1500); if (d.ok) apply(d.match); else if (!M) leave(); else later(3000); }); }
  /** Kol siunčiama ar rodomas ėjimas, pasirinkimai užrakinti (draw() atrakina ir grąžina klaviatūros vietą) */
  let foc = null;
  const lock = () => { const e = document.activeElement; if (e && box().contains(e) && e.matches('.kv *, .kv-c *, .kd-hand *, [data-put], .kt-c, .kt-pet')) foc = ['att', 'def', 'ki', 'go', 'play', 'put', 'pet', 'col'].filter(k => k in e.dataset).map(k => '[data-' + k + '="' + e.dataset[k] + '"]')[0]; box().querySelectorAll('.kv button, .kv-c button, .kd-hand button, [data-put], .kt-pet').forEach(b => { b.disabled = true; }); box().querySelectorAll('.kt-c').forEach(c => { c.removeAttribute('role'); c.removeAttribute('tabindex'); }); };
  const send = data => { if (busy || !M) return Promise.resolve(); busy = true; clearTimeout(poll); lock(); return L.api(Object.assign({ match: M.id }, data)).then(d => { busy = false; if (!M) return; if (d.ok) return apply(d.match); sel = null; pick = {}; draw(); if (R[M.game].waits()) later(1500); }); };
  function apply(m) {
    const first = !$('.gl-top'); M = m; side = m.side || 'a'; opp = other(side);
    if (m.status === 'invited') { box().innerHTML = '<div class="gl-wait"><p>' + T('Laukiame, kol draugas priims kvietimą…') + '</p><button type="button" class="dl-b" data-g="cancel">' + T('Atšaukti') + '</button></div>'; later(2500); return; }
    if (m.status === 'declined' || m.status === 'cancelled') { L.toast(m.state && m.game === 'kortos' && m.state.v !== 2 ? T('Kortų dvikova dabar kitokia. Pradėk naują!') : T('Kvietimas nebegalioja.')); return leave(); }
    const g = R[m.game], s = m.state, au = (s.auto || {})[side] || 0;
    if (first) { autos = au; frame(); if (m.status === 'active') coach(); }
    if (au > autos) { autos = au; note = T('Laikas! Parinkau už tave.'); }
    sync(m);
    (s.reactions || []).forEach(r => { if (r.t > seen) { if (seen && r.s !== side) tag(r.s, esc(r.e), 'em', 1700); seen = r.t; } });
    if (!seen) seen = 1;
    const key = JSON.stringify([s.turn, s.round, s.board, s.last, s.end, s.sides.a.left, s.sides.b.left]), news = key !== shown, start = shown === ''; shown = key;
    fast = false; anim = news; box().classList.toggle('busy', anim); box().classList.toggle('fin', m.status === 'done'); if (news && !start) lock();
    Promise.resolve(news ? g.show(!start) : null).catch(() => 0).then(() => {
      if (!M || M !== m) return; anim = false; note = ''; box().classList.remove('busy'); clock.at = performance.now(); box().querySelectorAll('.gl-lb:not(.em)').forEach(t => t.remove()); draw();
      const f = foc && document.activeElement === document.body && m.status === 'active' ? $(foc + ':not(:disabled)') : null; if (f) f.focus({ preventScroll: true }); if (g.waits() === false) foc = null;
      if (m.status === 'done') return finish(!start);
      if (g.waits()) later(g.mine() ? 3000 : 1500);
    });
  }
  const coach = () => { const k = R[M.game].key || M.game; if (!L.seen(k)) setTimeout(() => M && L.coach(k, R[M.game].tut), 600); };
  const draw = () => { R[M.game].draw(); place(); };

  // ---------- Juosta viršuje, kovotojai, langelis „ar baigti“ ----------
  const ring = '<span class="gl-t" role="timer" aria-label="' + T('Liko laiko') + '"><svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="24"/><circle class="t" cx="28" cy="28" r="24" pathLength="100"/></svg><b></b></span>';
  function frame() {
    const g = R[M.game], bot = st().bot, pets = [side, opp].map(x => st().sides[x].buddy || (M.game === 'keturi' && st().sides[x].pet) || '');
    const who = (x, p) => '<div class="gl-f ' + cls(x) + '">' + (p ? '<span class="gl-p">' + A.pet(p) + '</span>' : '') + '<' + (g.info ? 'button type="button" aria-label="' + esc(x === side ? T('Tavo kovotojas') : st().sides[x].name) + '"' : 'span') + ' class="gl-h">' + L.heroPic(st().sides[x].art) + '</' + (g.info ? 'button' : 'span') + '></div>';
    box().className = 'dl-game g-' + M.game;
    box().innerHTML = who(side, pets[0]) + who(opp, pets[1]) +
      '<header class="gl-top' + (bot ? '' : ' fr') + '"><button type="button" class="gl-i q" data-g="quit" aria-label="' + T('Baigti žaidimą') + '" title="' + T('Baigti žaidimą') + '">' + ic('quit') + '</button>' +
      '<div class="gl-s my"></div><div class="gl-c"><span class="gl-mid"></span>' + (timed(M) ? ring : '') + '</div><div class="gl-s op"></div>' +
      '<div class="gl-e">' + (bot ? '' : '<details class="gl-re"><summary class="gl-i" aria-label="' + T('Parodyk draugui') + '" title="' + T('Parodyk draugui') + '">' + G.reactions[0] + '</summary><div>' + G.reactions.slice(0, 5).map(e => '<button type="button" class="gl-i" data-re="' + e + '">' + e + '</button>').join('') + '</div></details>') +
      '<button type="button" class="gl-i" data-g="how" aria-label="' + T('Kaip žaisti') + '" title="' + T('Kaip žaisti') + '">?</button></div></header>' + g.html() +
      '<div class="gl-ask" role="dialog" aria-modal="true" aria-label="' + T('Tikrai baigti?') + '" hidden><div><b>' + T('Tikrai baigti?') + '</b><p>' + (bot ? T('Nebaigtas žaidimas neįskaitomas.') : T('Tada laimės priešininkas.')) + '</p><div class="gl-bt"><button type="button" class="dl-b" data-g="stay">' + T('Žaisti toliau') + '</button><button type="button" class="dl-b pri" data-g="sure">' + T('Baigti') + '</button></div></div></div><p class="gl-turn">' + T('Pasuk telefoną stačiai. Taip telpa visas žaidimas.') + '</p>';
    if (g.info && L.info) [side, opp].forEach(x => { const d = () => anim ? null : infoOf(x); L.info($('.gl-f.' + cls(x) + ' .gl-h'), d); });
    if (foePlace()) box().querySelectorAll('.gl-f.op canvas').forEach(c => { c.dataset.viesa = foePlace(); });   // priešininką apšviečia jo vietos šviesa
    if (g.sits) [side, opp].forEach(x => sit(x, 'sit'));
    if (g.ready) g.ready(); place(); if (A.kadras && A.kadras.same && M.status === 'active') setTimeout(() => { if (M && A.kadras && A.kadras.same) L.toast(T('Jūsų vieta ta pati. Jos šviesa lydi abu.')); }, 1200);
  }
  const foePlace = () => (M && M.vieta || {})[opp] || '';   // kokią vietą (temą) pasirinkęs priešininkas
  const infoOf = x => { const s = st().sides[x]; return { name: x === side ? T('Tu') : s.name, pet: s.buddy || s.pet, on: s.on, pts: s.pts, pow: s.pow, combo: s.combo }; };
  function ask(off) { const q = $('.gl-ask'); if (!q) return; q.hidden = !!off; $(off ? '[data-g=quit]' : '[data-g=stay]').focus({ preventScroll: true }); }
  const host = x => $('.gl-f.' + cls(x)), act = (x, name, o) => A.act(host(x), name, o);
  const sit = (x, how) => { if (A.state && host(x)) A.state(host(x), how); };   // prie stalo abu sėdi ir medituoja, laimėtojas atsistoja
  const petDo = (x, name) => { const h = host(x); if (h && h.querySelector('.gl-p canvas')) A.petAct(h.querySelector('.gl-p'), name); };
  /** Užrašas virš kovotojo galvos: kas nutiko */
  function tag(x, html, kind, ms) { const h = host(x); if (!h) return; const p = document.createElement('div'); p.className = 'gl-lb ' + (kind || ''); p.style.setProperty('--ms', ms + 'ms'); p.innerHTML = html; h.appendChild(p); setTimeout(() => p.remove(), ms);
    // Telpa ekrane: nei už krašto, nei ant eilutės viršuje (offset* nejaučia animacijos mastelio)
    if (M.game !== 'kova' || innerWidth > 600) return; const r = h.getBoundingClientRect(), mid = r.left + p.offsetLeft, half = p.offsetWidth / 2 + 6, say = $('.kv-say'), up = say ? say.getBoundingClientRect().bottom + 4 - r.top - p.offsetTop : 0;
    p.style.marginLeft = Math.round(Math.max(half - mid, Math.min(0, innerWidth - half - mid))) + 'px'; if (up > 0) p.style.marginBottom = -Math.round(up) + 'px';
  }

  // ---------- Vieta: kalva temos piešinyje atsiduria ten, kur stovi kovotojai ----------
  const rel = (q, edge) => { const e = typeof q === 'string' ? $(q) : q; return e ? e.getBoundingClientRect()[edge] - box().getBoundingClientRect().top : 0; };
  const tall = q => { const e = $(q); return e ? e.getBoundingClientRect().height : 0; };
  /** Pabaigos kortelės viršus, kai ji jau sustojusi (ji įslenka iš apačios) */
  const endTop = () => { const e = $('.gl-end'), s = e && getComputedStyle(e); return e ? rel(e, 'top') - (parseFloat(s.translate.split(' ')[1]) || 0) * (+s.zoom || 1) : 0; };
  let placed = '', drawn = '';
  function place() {
    if (!M || !$('.gl-top')) return; const b = box(), r = b.getBoundingClientRect(); if (!r.width) return;
    const v = R[M.game].lay(r.width, r.height, b.classList.contains('ended')); for (const k in v) if (k.slice(0, 2) === '--') b.style.setProperty(k, Math.round(v[k] * 10) / 10 + 'px');
    if (A.petSize && v['--p']) [side, opp].forEach(x => { const g = host(x).querySelector('.gl-p'), c = g && g.querySelector('canvas'); if (!c) return;
      const sp = c.dataset.petPic, e = A.petBox ? A.petBox(sp) : [.7, .65]; const back = v.heel && A.heel ? A.heel(host(x)) : .09, heel = v.heel ? v['--x'] + v['--k'] * (back || .09) - 4 : 0; if (!back) setTimeout(() => { if (M) place(); }, 300);   /* kovotojo piešinys dar kraunasi */ let p = v['--p'] * (A.petSize(sp) || 1); if (heel) p = Math.min(p, Math.max(60, heel - 6) / e[0]); if (v.high) p = Math.min(p, v.high / e[1]); p = Math.round(p);   // visi atrodo vienodai dideli ir telpa: e - matoma piešinio dalis
      g.style.setProperty('--p', p + 'px'); g.style.setProperty('--pd', (v.ground ? Math.round(Math.min(v.ground, p * .95 + 2)) : 0) + 'px'); if (heel) g.style.setProperty('--px', Math.round(heel - p * (.5 + e[0] / 2)) + 'px'); else g.style.removeProperty('--px'); });   // --pd - kiek arčiau mūsų už kovotoją; heel - kovotojo užpakalinė pėda, gyvūnėlis baigiasi prieš ją
    const size = v['--k'] + '/' + v['--p']; if (size !== drawn) { drawn = size; b.querySelectorAll('.gl-f canvas').forEach(c => { c._done = false; }); }   // kitas dydis - perpiešti, kad nebūtų neryšku
    const foe = foePlace(), key = [v['--gy'], v.low, r.top, r.width, r.height].map(x => Math.round(x || 0)).concat(foe).join(); if (key !== placed && A.scena) { placed = key; A.scena({ y: r.top + v['--gy'], bottom: v.low ? r.top + v.low : undefined, foe }); }
  }
  new MutationObserver(() => { placed = ''; place(); }).observe(document.body, { attributes: true, attributeFilter: ['data-theme'] });   // temą pakeitus žaidžiant: vietos persiskiria arba susilieja
  addEventListener('resize', () => { placed = ''; place(); }); if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);

  // ---------- Laikas. Su draugu - pagal serverį, prieš kompiuterį - čia, ir stovi, kol rodomas mokymas, kortelė ar praėjęs ėjimas ----------
  const clock = { left: 45, at: 0, turn: '', out: false };
  const timed = m => R[m.game].timed || !m.state.bot;   // „Keturi iš eilės“ - tik su draugu
  const lying = matchMedia('(orientation:landscape) and (max-height:520px)');
  const held = () => !!st().bot && (anim || busy || document.hidden || lying.matches || !root.querySelector('.dl-tut').hidden || !!root.querySelector('.dl-info-w, .gl-ask:not([hidden]), .kv-log[open]'));
  function sync(m) {
    if (!timed(m)) return; const s = m.state, t = m.id + '/' + (s.round || s.turn); if (t !== clock.turn) { clock.turn = t; clock.out = false; clock.left = secs(); } if (!s.bot && m.left != null) clock.left = Math.min(secs(), m.left); clock.at = performance.now(); dial();
  }
  function dial() {
    const el = $('.gl-t'); if (!el) return; const n = M.status === 'active' ? Math.ceil(clock.left) : 0, k = n > 15 ? '' : n > 5 ? ' mid' : ' end'; el.className = 'gl-t' + k + (M.status === 'active' ? '' : ' off');
    el.querySelector('b').textContent = n; el.querySelector('.t').style.strokeDashoffset = 100 - 100 * n / secs();
  }
  setInterval(() => {
    if (!M || M.status !== 'active' || !timed(M) || !$('.gl-t')) return; const n = performance.now(), d = (n - clock.at) / 1000; clock.at = n; if (held()) return;
    clock.left = Math.max(0, clock.left - d); dial(); if (!clock.left && !clock.out && !anim && !busy && R[M.game].mine()) { clock.out = true; note = T('Laikas! Parinkau už tave.'); R[M.game].late(); }
  }, 200);

  // ---------- Pabaiga ----------
  function finish(fresh) {
    if ($('.gl-end')) return; const w = M.winner, win = w === (side === 'a' ? 1 : 2), bot = st().bot, gone = (st().end || {}).forfeit === opp, e = document.createElement('div'); e.className = 'gl-end' + (win ? ' win' : '');
    ask(true); $('[data-g=quit]').setAttribute('aria-label', T('Į Dojo')); $('[data-g=quit]').title = T('Į Dojo'); dial(); const been = (L.hero().gt.places || []).slice();
    L.api({ hero: 1 }).then(() => {
      if (!M || $('.gl-end')) return; const g = L.hero().gt.week, n = (L.hero().boxes || []).length, left = g[1] - g[0], got = (L.hero().gt.places || []).find(k => been.indexOf(k) < 0), PL = (L.C.places || {})[got];
      e.innerHTML = '<h2 tabindex="-1">' + (win ? T('Laimėjai!') : w === 0 ? T('Lygiosios!') : T('Šįkart laimėjo kitas.')) + '</h2><p>' + (gone ? T('Priešininkas baigė anksčiau.') + ' ' : '') + (left > 0 ? T('Iki savaitės dovanos liko žaidimų: {n}', { n: left }) : T('Savaitės dovana uždirbta.')) + '</p>' + (PL ? '<p class="gl-sv">' + T('Naujas suvenyras: {n}', { n: esc(PL[1]) }) + '</p>' : '') +
        '<div class="gl-bt">' + (bot ? '<button type="button" class="dl-b pri" data-g="again">' + T('Dar kartą') + '</button>' : '') + '<button type="button" class="dl-b" data-g="leave">' + (n ? T('Į Dojo, ten dovana') : T('Į Dojo')) + '</button></div>';
      box().classList.add('ended'); box().appendChild(e); place(); e.querySelector('h2').focus({ preventScroll: true });
      if (fresh && w) snd(win ? 'win' : 'lose');
      if (w) { const x = w === 1 ? 'a' : 'b'; setTimeout(() => { if (!M || M.status !== 'done') return; sit(x, ''); act(x, 'win', { hold: fresh ? 2600 : 1200 }); petDo(x, 'cheer'); }, 350); }
    });
  }

  // ---------- Karate kova (kaip combats: smūgis į vieną vietą, blokas dengia dvi, tada „Pirmyn!“) ----------
  const HP = {};
  // Karateka iš priekio: pažymėtos vietos - ryškios
  const PART = {
    galva: '<path d="M20 2.500c4.300 0 7 3 7 7.200 0 4.600-3 8.300-7 8.300s-7-3.700-7-8.300c0-4.200 2.700-7.200 7-7.200z"/>',
    krutine: '<path d="M16.500 19.500h7l6.500 2c2.300.8 3.500 2.200 4 4.500l2.500 12.500c.3 1.500-.4 2.600-1.700 2.900-1.300.3-2.400-.4-2.800-1.800L29.500 30v3h-19v-3L8 39.600c-.4 1.400-1.500 2.100-2.800 1.800-1.300-.3-2-1.400-1.700-2.900L6 26c.5-2.300 1.700-3.700 4-4.500z"/>',
    pilvas: '<path d="M10.500 34.500h19l.8 9.500H21.500l1.500 5-2.300.6L20 46.500l-.7 3.100L17 49l1.500-5H9.700z"/>',
    kojos: '<path d="M9.500 45.500h7.200l-1.200 4.800 5.500 1.300 4.500-1.300-1.200-4.800h7.200l2 19.500h-9.300L21 52.500h-2L16 65H7.500z"/>'
  };
  const body = (on, k) => '<svg class="zm' + (k ? ' ' + k : '') + '" viewBox="0 0 40 67" aria-hidden="true">' + ZN.map(z => '<g class="' + (on.indexOf(z) >= 0 ? 'on' : '') + '">' + PART[z] + '</g>').join('') + '</svg>';
  const dots = n => '<span class="kd">' + Array.from({ length: F.kiai }, (_, i) => '<i class="' + (i < n ? 'on' : '') + '"></i>').join('') + '</span>';
  const attName = k => (C.att || {})[k] || F.att[k].n, zoneOf = k => F.att[k].z, hurt = k => k === 'hit' || k === 'crit';
  // Slaptas derinys suveikia kieno nors smūgio metu: savo (smogia), priešininko (ginasi) arba ėjimo gale
  const FX_ATT = ['ugnis+zeme', 'ugnis+vejas', 'ugnis+zaibas', 'ugnis+vanduo', 'vejas+zaibas'], FX_DEF = ['zeme+vejas', 'zeme+zaibas', 'vanduo+vejas'];
  const fxAt = f => FX_ATT.indexOf(f.f) >= 0 ? f.s : FX_DEF.indexOf(f.f) >= 0 ? other(f.s) : '';
  R.kova = {
    timed: true, info: true,
    tut: [{ el: '.kv-att', t: T('Pasirink, kur smūgiuosi.'), on: 'att' }, { el: '.kv-def', t: T('Pasirink, ką saugosi. Blokas dengia dvi vietas.'), on: 'def' }, { el: '.kv-go', t: T('Spausk „Pirmyn!“'), on: 'go' }, { quiet: 1, on: 'round' },
      { el: '.kv', t: T('Mygtukai rodo, kas pavyko.') }, { el: '.kv-ki', skip: () => true, t: T('Tris kartus pataikyk ar užblokuok, ir galėsi sušukti Kiai. Toks smūgis stipresnis.') }, { el: '.gl-top', t: T('Laimi tas, kam lieka gyvybių.') }],   // apie Kiai - tik „?“; kai jis paruoštas, pasako eilutė viršuje
    waits: () => !st().bot && M.status === 'active',
    mine: () => !st().picks[side],
    html() {
      // Viduryje tarp kovotojų - du stulpeliai, nuo galvos iki kojų. .kv-z - bloko šviesa per abi jo dengiamas eilutes
      const b = (d, k, z, say, txt) => '<button type="button" data-' + d + '="' + k + '" aria-pressed="false" aria-label="' + esc(say) + '" title="' + esc(say) + '"><i class="kv-i">' + body(z) + '</i><span>' + txt + '</span></button>';
      return '<div class="kv-mid"><p class="kv-say gl-say" role="status"></p><div class="kv-last"></div></div>' +
        '<div class="kv"><div class="kv-att" role="group" aria-label="' + T('Smūgis') + '"><h3>' + A.icon('smugis') + '<span>' + T('Smūgis') + '</span></h3>' + Object.keys(F.att).map(k => { const z = zoneOf(k); return b('att', k, [z], T('Smūgis') + ' ' + F.at[z] + ': ' + attName(k), '<b>' + esc(F.zones[z]) + '</b><small>' + esc(attName(k)) + '</small>'); }).join('') + '</div>' +
        '<div class="kv-def" role="group" aria-label="' + T('Blokas') + '"><h3>' + A.icon('blokas') + '<span>' + T('Blokas') + '</span></h3>' + ZN.map((z, i) => '<i class="kv-z" data-z="' + z + '" style="--n:' + i + '"></i>').join('') + Object.keys(F.def).map(k => { const z = F.def[k], two = T('ir') + ' ' + low(F.zones[z[1]]); return b('def', k, z, T('Blokas') + ': ' + low(F.zones[z[0]]) + ' ' + two, '<b>' + esc(F.zones[z[0]]) + '</b><b>' + esc(two) + '</b>'); }).join('') + '</div></div>' +
        '<div class="kv-foot"><button type="button" class="gl-it my" aria-label="' + T('Tavo daiktai ir ką jie duoda') + '"></button><div class="kv-c"><button type="button" class="kv-ki" data-ki title="' + T('Tris kartus pataikyk ar užblokuok, ir galėsi sušukti Kiai. Toks smūgis stipresnis.') + '"></button><button type="button" class="dl-b pri kv-go" data-go>' + T('Pirmyn!') + '</button></div><button type="button" class="gl-it op" aria-label="' + T('Priešininko daiktai ir ką jie duoda') + '"></button></div>';
    },
    ready() {
      [side, opp].forEach(x => {
        const s = st().sides[x], el = $('.gl-s.' + cls(x));
        el.innerHTML = '<div class="gl-n"><b>' + esc(x === side ? T('Tu') : s.name) + '</b><span class="hv">' + ic('heart') + '<b></b></span></div><span class="hb"><u></u><i></i></span>' +
          '<div class="gl-x"><span class="gl-ki"></span></div>';
        // Daiktų vieta prie savo kovotojo: keturios vietos (tuščios - blankūs žiedai) ir gyvūnėlis. Paspaudus - kas užsidėta ir ką duoda
        const it = $('.gl-it.' + cls(x)), on = (s.on || []).filter(k => C.items[k]);
        it.innerHTML = '<span>' + Object.keys(C.slots).map(q => { const k = on.find(i => C.items[i][0] === q); return '<i' + (k ? ' class="on"' : '') + '>' + (k ? L.itemImg(k) : '') + '</i>'; }).join('') + (s.buddy ? '<i class="it-p">' + A.pet(s.buddy) + '</i>' : '') + '</span><em aria-hidden="true">i</em>';
        if (L.info) L.info(it, () => anim ? null : infoOf(x));
      });
    },
    /** Kieno smūgis (x), kuo baigėsi - ant tų pačių mygtukų: mano smūgio ar mano bloko. Spalva, ženklas ir žodis. Jo smūgio vieta pažymima kumščiu */
    lit(l, x) {
      const mine = x === side, k = l.kind[x], hit = hurt(k), good = mine ? hit : !hit, b = $(mine ? '[data-att="' + l[side].att + '"]' : '[data-def="' + l[side].def + '"]'); if (!b) return;
      const txt = hit ? '−' + l.blow[x] + (k === 'crit' ? '!' : '') : k === 'block' ? (mine ? T('blokas') : T('sulaikei')) : mine ? T('išsisuko') : T('išsisukai');
      b.classList.add('lit', 'k-' + k, good ? 'good' : 'bad'); b.insertAdjacentHTML('beforeend', '<em class="rz">' + ic(good ? 'ok' : 'quit') + txt + '</em>');
      if (!mine) $('.kv-z[data-z="' + zoneOf(l[x].att) + '"]').insertAdjacentHTML('beforeend', '<em class="jo k-' + k + '" title="' + T('Čia smūgiavo priešininkas') + '">' + A.icon('smugis') + '<span>' + T('jo smūgis') + '</span></em>');
    },
    unlit() { box().querySelectorAll('.kv .rz, .kv .jo').forEach(e => e.remove()); box().querySelectorAll('.kv .lit').forEach(b => b.classList.remove('lit', 'good', 'bad', 'k-hit', 'k-crit', 'k-block', 'k-miss')); },
    /** Nušviečia abi eilutes, kurias dengia blokas */
    cover(d) { box().querySelectorAll('.kv-z').forEach(z => z.classList.toggle('on', !!d && F.def[d].indexOf(z.dataset.z) >= 0)); },
    bar(x) {
      const el = $('.gl-s.' + cls(x)), v = Math.max(0, HP[x] == null ? st().hp[x] : HP[x]), p = Math.min(100, 100 * v / st().max[x]);
      el.querySelector('.hv b').textContent = v; el.querySelector('.hb').classList.toggle('low', p < 25); el.querySelectorAll('.hb > *').forEach(b => { b.style.width = p + '%'; });
    },
    hit(x, d) { HP[x] = Math.min(st().max[x], Math.max(1, (HP[x] == null ? st().hp[x] : HP[x]) - d)); this.bar(x); },
    say(t, html) { const e = $('.kv-say'); if (html) e.innerHTML = t; else e.textContent = t; },
    /** Pasirinkimas žodžiais (telefone po mygtukais žodžių nėra): ženklas ir kūno vieta */
    word(d, k) { const z = d === 'att' ? [zoneOf(k)] : F.def[k]; return '<span class="s-' + d + '">' + A.icon(d === 'att' ? 'smugis' : 'blokas') + '<i class="vh">' + (d === 'att' ? T('Smūgis') : T('Blokas')) + ': </i>' + esc(F.zones[z[0]] + (z[1] ? ' ' + T('ir') + ' ' + low(F.zones[z[1]]) : '')) + '</span> '; },
    /** Juostelė „Praėjęs ėjimas“: kur smūgiavau aš, kur jis ir kas išėjo; šalia - visa kovos eiga */
    last() {
      const l = st().last, el = $('.kv-last'), open = !!$('.kv-log[open]'); if (!l || !l.kind) { el.innerHTML = ''; return; }
      const res = x => hurt(l.kind[x]) ? '−' + l.blow[x] : l.kind[x] === 'block' ? T('blokas') : T('išsisuko'), one = x => { const z = zoneOf(l[x].att); return '<div class="k-' + l.kind[x] + '">' + body([z], l.kind[x]) + '<span><small>' + (x === side ? T('Tavo smūgis') : T('Priešininko smūgis')) + '</small><b>' + esc(F.zones[z]) + ' <em>' + res(x) + '</em></b></span></div>'; };
      const by = {}; st().log.forEach(q => { (by[q.n] = by[q.n] || []).push(q); });
      el.innerHTML = '<section aria-label="' + T('Praėjęs ėjimas') + '">' + one(side) + one(opp) + '</section><details class="kv-log"' + (open ? ' open' : '') + '><summary title="' + T('Kovos eiga') + '">' + ic('log') + '<span>' + T('Kovos eiga') + '</span></summary><ol>' +
        Object.keys(by).sort((a, b) => b - a).map(n => '<li><b>' + n + '</b><div>' + by[n].map(q => '<p class="k-' + q.k + ' ' + cls(q.s) + '">' + esc(q.t) + (q.d ? ' <b>−' + q.d + '</b>' : '') + '</p>').join('') + '</div></li>').join('') + '</ol></details>';
    },
    draw() {
      HP.a = st().hp.a; HP.b = st().hp.b; this.bar(side); this.bar(opp); this.last(); const s = st(), live = M.status === 'active', my = live && !s.picks[side], ki = s.ki[side], l = s.last;
      if (s.picks[side] && s.picks[side].att && !pick.att) pick = { att: s.picks[side].att, def: s.picks[side].def, ki: s.picks[side].ki };   // laukiant draugo matyti, ką pasirinkau
      const res = l && l.kind && !pick.att && !pick.def && !(s.end && s.end.forfeit); this.unlit(); if (res) { this.lit(l, side); this.lit(l, opp); } this.cover(pick.def || (res ? l[side].def : ''));
      $('.gl-mid').textContent = T('{n} ėjimas', { n: Math.min(F.turns, s.turn) }); [side, opp].forEach(x => { $('.gl-s.' + cls(x) + ' .gl-ki').innerHTML = s.ki[x] ? dots(s.ki[x]) : ''; });
      box().querySelectorAll('[data-att],[data-def]').forEach(b => { b.disabled = !my; b.setAttribute('aria-pressed', b.dataset.att ? pick.att === b.dataset.att : pick.def === b.dataset.def); });
      const kb = $('.kv-ki'); kb.disabled = !my || ki < F.kiai; kb.setAttribute('aria-pressed', !!pick.ki); kb.innerHTML = '<b>Kiai!</b>' + dots(ki); $('.kv-go').disabled = !my || !pick.att || !pick.def; $('.kv').classList.toggle('off', !my);
      const a = pick.att ? this.word('att', pick.att) : '', d = pick.def ? this.word('def', pick.def) : '', any = live && my && !!(a || d);
      this.say(!live ? '' : !my ? T('Laukiame priešininko…') : a && d ? a + d : a ? a + T('Dabar blokas!') : d ? d + T('Dabar smūgis!') : ki >= F.kiai ? T('Kiai paruoštas! Smūgis bus stipresnis.') : T('Pasirink smūgį ir bloką.'), any);
    },
    late() { pick.att = pick.att || rnd(Object.keys(F.att)); pick.def = pick.def || rnd(Object.keys(F.def)); draw(); this.go(); },
    go() { $('.kv').classList.add('off'); return send({ action: 'turn', pick: { att: pick.att, def: pick.def, ki: pick.ki ? 1 : 0, n: st().turn } }); },
    /** Vienas smūgis. Rezultatas (k) iš serverio žinomas iš karto, todėl viskas - puolančio judesys, ginančio kūnas, ženklas, garsas, gyvybės ir užrašas - nutinka tą pačią akimirką, kai smūgis pasiekia.
        Blokas pakeliamas ir išsisukama truputį anksčiau, todėl baigtį matyti ir be užrašo. land - kas dar parodoma tą akimirką. false - žaidimas uždarytas */
    async blow(x, name, k, zone, land) {
      const y = other(x), S = A.SMUGIS, go = act(x, name, { to: host(y), res: k, hold: S.hold }), lead = k === 'block' ? 90 : k === 'miss' ? 110 : 0; snd('swing');
      await nap(Math.max(0, go.hit - lead)); if (!M) return false;
      if (lead) { act(y, k === 'block' ? 'block' : 'dodge', { hold: S.hold + 40, res: k }); await nap(Math.min(lead, go.hit)); if (!M) return false; }
      A.land(host(x)); if (!lead) act(y, 'hit', { hold: S.hold, res: k });
      if (k !== 'miss') A.mark(host(y), zone, k, S.hold + S.back + 180, go.at);
      snd(k); land(S.hold + S.back + 170); await nap(S.hold + S.back); return !!M;
    },
    /** Ėjimas parodomas paeiliui: mano smūgis, jo smūgis, atsakomieji, deriniai. Vienas smūgis - apie 0,8 s, visas ėjimas - ne ilgiau kaip 4,5 s */
    async show(now) {
      const s = st(), l = s.last; pick = {}; if (!now || !l || !l.kind || (s.end && s.end.forfeit)) return;
      $('.kv').classList.add('off'); if (L.infoHide) L.infoHide(); this.unlit(); this.cover(l[side].def);
      box().querySelectorAll('[data-att],[data-def]').forEach(b => b.setAttribute('aria-pressed', b.dataset.att ? l[side].att === b.dataset.att : l[side].def === b.dataset.def));
      const fx = l.fx || [], endFx = fx.filter(f => !fxAt(f)), back = [side, opp].filter(x => l.back[x]), shout = ['a', 'b'].some(x => l[x].ki);
      const S = A.SMUGIS, GAP = 170, one = S.up + S.wait + S.go + S.hold + S.back + GAP, rest = (note ? 800 : 0) + (shout ? 350 : 0) + fx.length * 420 + endFx.length * 900 + 320, q = Math.min(1, Math.max(.35, (4400 - (2 + back.length) * one) / rest)), hold = ms => fast ? 120 : ms * q;   // smūgiai visada to paties tempo, trumpėja tik pauzės tarp jų
      const combo = f => { const v = f.v, o = other(f.s); snd('combo'); tag(f.s, f.f.split('+').map(t => L.sign(t)).join('') + '<b>' + esc(C.combos[f.f][0]) + '</b>', 'fx', hold(1300)); if (f.f === 'ugnis+vanduo' || f.f === 'vanduo+vejas' || f.f === 'zeme+vanduo') this.hit(f.s, -v); else if (f.f === 'zeme+zaibas' || f.f === 'vejas+zaibas') this.hit(o, v); else if (f.f === 'vanduo+zaibas') { this.hit(o, v); this.hit(f.s, -v); } };
      if (note) { this.say(note); await nap(hold(800)); if (!M) return; }
      if (shout) { snd('kiai'); ['a', 'b'].forEach(x => l[x].ki && tag(x, 'Kiai!', 'kiai', hold(1100))); await nap(hold(350)); if (!M) return; }
      for (const x of [side, opp]) {
        const y = other(x), k = l.kind[x], z = zoneOf(l[x].att), d = l.blow[x], at = F.at[z], mine = x === side, my = fx.filter(f => fxAt(f) === x);
        this.say(mine ? T('Tavo smūgis: {t}', { t: attName(l[x].att) }) : T('Priešininko smūgis: {t}', { t: attName(l[x].att) }));
        if (!await this.blow(x, A.attMove(l[x].att), k, z, ms => {
          tag(y, '<b>' + (hurt(k) ? '−' + d + (k === 'crit' ? '!' : '') : k === 'block' ? T('Blokas!') : y === side ? T('Išsisukai!') : T('Išsisuko!')) + '</b>' + (k === 'miss' ? '' : '<span>' + esc(F.zones[z]) + '</span>'), k, ms);
          if (hurt(k)) this.hit(y, d); this.lit(l, x); if (hurt(k)) { petDo(x, 'cheer'); petDo(y, 'hurt'); } else if (k === 'block') petDo(y, 'guard');   // mygtukas nušvinta tą akimirką, kai smūgis pasiekia
          // Mygtukų tuo metu nematyti, todėl eilutėje - ir mano pasirinkimas, jei sakinys jo nepasako
          this.say((mine ? (k === 'miss' ? this.word('att', l[x].att) : '') : k === 'block' ? '' : this.word('def', l[side].def)) + esc(mine ? (k === 'hit' ? T('Pataikei {z}. −{d}', { z: at, d: d }) : k === 'crit' ? T('Itin stiprus smūgis {z}! −{d}', { z: at, d: d }) : k === 'block' ? T('{a} užblokavo tavo smūgį {z}.', { a: oppName(), z: at }) : T('{a} išsisuko nuo tavo smūgio.', { a: oppName() }))
            : (k === 'hit' ? T('{a} pataikė tau {z}. −{d}', { a: oppName(), z: at, d: d }) : k === 'crit' ? T('{a} itin stipriai pataikė {z}! −{d}', { a: oppName(), z: at, d: d }) : k === 'block' ? T('Tu užblokavai smūgį {z}!', { z: at }) : T('Tu išsisukai nuo smūgio!'))), true);
        })) return;
        for (const f of my) { combo(f); await nap(hold(420)); if (!M) return; }
        await nap(GAP); if (!M) return;
      }
      for (const x of back) {   // užblokavęs iškart atsako
        const y = other(x); if (!await this.blow(y, 'punch', 'hit', 'krutine', ms => {
          petDo(x, 'hurt'); tag(x, '<b>−' + l.back[x] + '</b><span>' + T('Atsakas') + '</span>', 'hit', ms); this.hit(x, l.back[x]);
          this.say(y === side ? T('Užblokavai ir iškart atsakei! −{d}', { d: l.back[x] }) : T('{a} užblokavo ir iškart atsakė. −{d}', { a: oppName(), d: l.back[x] }));
        })) return; await nap(GAP); if (!M) return;
      }
      for (const f of endFx) { combo(f); this.say(C.combos[f.f][0] + '! ' + C.combos[f.f][1]); await nap(hold(900)); if (!M) return; }
      HP.a = s.hp.a; HP.b = s.hp.b; this.bar('a'); this.bar('b'); await nap(hold(320)); L.emit('round');
    },
    /** Stulpeliai stovi tiksliai viduryje, kovotojai - iš šonų, kiek telpa jų kūnas (į priekį jis siekia ~.62 piešinio). Eilutės - kūno vietų aukštyje */
    lay(W, H, ended) {
      // Kūnas piešinyje: užpakalinė pėda ~.086, klubai .43, kumštis ~.68, priekinė pėda ~.76 pločio; galva ~.66, kojos ~.15 aukščio nuo žemės
      const wide = W > 600, xl = wide && innerWidth >= 1900 && innerHeight >= 1000, t = rel('.gl-top', 'bottom'), low = ended ? endTop() : rel('.kv-foot', 'top');
      let rh = 48, ico = 44, hh = 20, k, gy, kt, x, p, ground = 0, heel = 0, room = 0, high = 0;
      if (wide) {   // klubai ties 23 ir 77 % pločio, pėdos ties 80 % lango aukščio, figūra - pusė žaidimo lauko
        gy = Math.min(innerHeight * .80 - box().getBoundingClientRect().top, ended && W >= 1100 ? H : low - 16); k = Math.min(H * .50 / .80, (gy - t - 70) / .80, xl ? 760 : 540); hh = 30;
        rh = Math.max(50, Math.min(k * .17, xl ? 124 : 96)); ico = Math.max(46, Math.min(rh - 14, xl ? 92 : 72)); const free = W / 2 - (ico + (innerWidth <= 768 ? 10 : 112) + 24); k = Math.max(90, Math.min(k, free / .674));
        x = Math.min(W * .23, free - k * .33) - k * .43; kt = Math.max(t + 58, Math.min(gy - k * .405 - rh * 2 - hh, low - 10 - rh * 4 - hh)); p = Math.max(84, k * .40); heel = x + k * .095 - 4; room = heel - 6;   // gyvūnėlis - trečdalis kovotojo ūgio, už jo nugaros, truputį arčiau mūsų
        if (!ended) { if (room < k * .20) { ground = Math.max(0, low - gy - 8); p = Math.max(84, k * .25, Math.min(p, (ground - 4) / .66)); heel = room = 0; } else ground = Math.min(Math.max(0, low - gy - 10), k * .13); }   // planšetėje šone vietos nėra - gyvūnėlis stovi priešais
      } else {   // telefonas: siauras stulpelis viduryje, galva, kumščiai ir pėdos laisvi; gyvūnėliai - ant žemės priešais
        // Užpakalinės pėdos - bent 10 px nuo ekrano krašto (matuojama iš piešinio: lokio stovėsena platesnė negu gervės)
        const free = W / 2 - 52, heelOf = q => { const h = A.heel ? A.heel(host(q)) : .086; if (!h) setTimeout(() => { if (M) place(); }, 300); return h || .086; }, hl = Math.min(heelOf(side), heelOf(opp)); gy = ended ? low - 10 : Math.min(low - 8, Math.max(t + 50 + hh + rh * 4 + 20, low - 125));
        k = Math.max(90, ended ? Math.min((low - t - 70) / .80, W / 2 / .72) : Math.min((gy - t - 50) / .80, (free - 10) / (.68 - hl))); x = ended ? W / 2 - k * .72 : 10 - hl * k; kt = gy - 20 - rh * 4 - hh; p = ended ? k * .34 : Math.min(112, k * .50); ground = ended ? 0 : low - gy - 6; high = ended ? 0 : Math.max(52, ground + 4);
      }
      return { '--gy': gy, '--k': k, '--x': x, '--p': p, '--px': wide ? Math.max(4, x - p * .55) : 2, '--mt': t + (wide ? 12 : 5), '--mw': Math.min(wide ? 480 : W - 16, W - 16), '--kt': kt, '--rh': rh, '--ic': ico, '--hh': hh, low: wide ? 0 : low, ground: ground, heel: heel, high: high };
    }
  };

  // ---------- Keturi iš eilės ----------
  const PET = {   // ką padarė gyvūnėlis: [mano, priešininko]
    foxcub: [T('Gyvūnėlis nuėmė priešininko žetoną.'), T('Priešininko gyvūnėlis nuėmė tavo žetoną.')], dragonling: [T('Apatinė eilė sudegė, kiti žetonai nukrito.')],
    puppy: [T('Du ėjimus priešininkas čia mesti negali.'), T('Du ėjimus tu čia mesti negali.')], turtle: [T('Po žetonu atsirado akmuo.')], axolotl: [T('Žetonas įlindo iš apačios.')], pandacub: [T('Du gretimi žetonai susikeitė vietomis.')],
    bunny: [T('Dabar mesk du žetonus.'), T('Priešininkas meta du žetonus.')], kitten: [T('Du gretimi stulpeliai susikeitė vietomis.')], owlet: [T('Pelėdžiukas rodo geriausią stulpelį.'), T('Pelėdžiukas pataria priešininkui.')],
    phoenix: [T('Paskutinis priešininko ėjimas atsuktas atgal.'), T('Tavo paskutinis ėjimas atsuktas atgal.')], squirrel: [T('Viršutinis stulpelio žetonas nuimtas.')], hedgehog: [T('Apatinis žetonas išstumtas, kiti nukrito.')],
    crab: [T('Visa apatinė eilė pasislinko į šoną.')], tanuki: [T('Priešininko žetonas virto akmeniu.'), T('Tavo žetonas virto akmeniu.')], bat: [T('Visas stulpelis apsivertė.')]
  };
  PET.clouddragon = PET.squirrel; PET.octopus = PET.foxcub; PET.jellyfish = PET.puppy;   // ta pati galia
  const grid = b => Array.isArray(b) ? b : Array.from({ length: 6 }, (_, r) => b.slice(r * 7, r * 7 + 7).split('').map(Number));
  const landing = (b, c) => { for (let r = 5; r >= 0; r--) if (!b[r][c]) return r; return -1; };
  R.keturi = {
    cur: null, n: 0, sits: true,
    tut: [{ el: '.kt-b', t: T('Paspausk stulpelį. Įkris tavo žetonas.') }, { el: '.kt-b', t: T('Sudėk keturis iš eilės: gulsčiai, stačiai, įstrižai.') }, { el: '.kt-pet', t: T('Gyvūnėlis padės, kai paspausi.') }],
    waits: () => M.status === 'active' && (!st().bot || st().turn !== side),   // ir per mano ėjimą: draugas gali baigti anksčiau
    mine: () => st().turn === side,
    late() { later(1200); },   // žetoną įmeta serveris
    num: x => x === 'a' ? 1 : 2,
    ability(x) {
      const s = st().sides[x], p = s.pet, left = s.left, d = C.petDo[p], mine = x === side, tag = mine ? 'button type="button" data-pet' : 'div', cl = mine ? 'kt-pet' : 'kt-op';
      return '<' + tag + ' class="' + cl + (left > 0 ? '' : ' used') + '" style="--t:var(--t-' + C.pets[p] + ')">' + '<i>' + L.sign(C.pets[p]) + '</i><span><b>' + esc(d[0]) + (left > 1 ? ' <em>×' + left + '</em>' : '') + '</b><small>' + (left > 0 ? (mine ? esc(d[1]) : T('Priešininkas dar gali panaudoti')) : T('Jau padėjo')) + '</small></span></' + (mine ? 'button' : 'div') + '>';
    },
    html() {
      let h = ''; for (let c = 0; c < 7; c++) { h += '<div class="kt-c" data-col="' + c + '" aria-label="' + T('{n} stulpelis', { n: c + 1 }) + '">'; for (let r = 0; r < 6; r++) h += '<i class="kt-x" data-r="' + r + '"></i>'; h += '</div>'; }
      return '<div class="kt"><div class="kt-b">' + h + '<svg class="kt-l" viewBox="0 0 7 6" aria-hidden="true"></svg></div></div><p class="kt-say gl-say" role="status"></p><div class="kt-foot"><div class="my"></div><div class="op"></div></div>';
    },
    ready() {
      this.cur = null; this.n = 0;
      [side, opp].forEach(x => {
        const s = st().sides[x]; $('.gl-s.' + cls(x)).innerHTML = '<div class="gl-n"><u class="tk t' + this.num(x) + '"></u><b>' + esc(x === side ? T('Tu') : s.name) + '</b></div>';
        const g = host(x).querySelector('.gl-p'); if (g) { const b = document.createElement('i'); b.className = 'kt-sg'; b.style.setProperty('--t', 'var(--t-' + C.pets[s.pet] + ')'); b.innerHTML = L.sign(C.pets[s.pet]); g.appendChild(b); }
      });
    },
    cell: (r, c) => $('.kt-c[data-col="' + c + '"] .kt-x[data-r="' + r + '"]'),
    /** Nupiešia lentą; how: 'drop' - naujas žetonas krenta iš viršaus, 'fx' - gyvūnėlio galia: nuimti išnyksta, kiti nukrenta per langelį */
    paint(b, how) {
      const old = this.cur; this.cur = b = grid(b).map(r => r.slice()); if (how === 'drop') setTimeout(() => M && snd('drop'), 180);   // garsas - kai žetonas pasiekia dugną
      for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) {
        const v = b[r][c], w = old ? old[r][c] : 0, x = this.cell(r, c); if (old && v === w) continue; x.querySelectorAll('.tk:not(.out)').forEach(t => { if (how === 'fx') { t.classList.add('out'); setTimeout(() => t.remove(), 320); } else t.remove(); }); if (!v) continue;
        const t = document.createElement('u'); t.className = 'tk t' + v + (!old || !how ? '' : how === 'drop' ? ' new' : r && old[r - 1][c] === v ? ' dn' : ' chg'); t.style.setProperty('--r', r); x.appendChild(t);
      }
    },
    draw() {
      const s = st(), my = M.status === 'active' && s.turn === side, p = this.num(side), wall = s.wall ? s.wall.col : -1, ps = me().pet, left = me().left, b = s.board; this.paint(b);
      const line = {}; (s.line || []).forEach(q => { line[q] = 1; }); $('.kt-b').classList.toggle('go', my && !sel); $('.kt-b').classList.toggle('won', !!s.line);
      box().querySelectorAll('.kt-c').forEach((el, c) => {
        el.className = 'kt-c' + (wall === c ? ' wall' : '') + (s.hint && s.hint.col === c ? ' hint' : '') + (sel && sel.c === c ? ' sel' : ''); if (my) { el.setAttribute('role', 'button'); el.tabIndex = 0; } else { el.removeAttribute('role'); el.removeAttribute('tabindex'); }
        el.querySelectorAll('.kt-g, .gh').forEach(g => g.remove()); if (wall === c) el.insertAdjacentHTML('beforeend', '<span class="kt-g">' + A.pet(s.sides[other(s.wall.side)].pet || 'puppy') + '</span>');   // saugo gyvūnėlis to, kas užtvėrė (wall.side - kam čia mesti negalima)
        const r0 = landing(b, c), shut = wall === c && s.wall.side === side || s.two === 1 && s.twoCol === c; if (my && !sel && r0 >= 0 && !shut) this.cell(r0, c).insertAdjacentHTML('beforeend', '<u class="tk t' + p + ' gh"></u>');   // kur nukris
        for (let r = 0; r < 6; r++) { const t = this.cell(r, c).querySelector('.tk:not(.gh, .out)'); if (!t) continue; const v = b[r][c], can = sel && sel.mode === 'cell' && ((sel.want === 'op' && v === 3 - p && (!sel.t || Math.max(Math.abs(sel.t[0] - r), Math.abs(sel.t[1] - c)) === 1)) || (sel.want === 'my' && v === p));
          t.classList.toggle('at', !!(s.last && s.last[0] === r && s.last[1] === c)); t.classList.toggle('ln', !!line[[r, c]]); t.classList.toggle('tgt', !!can); t.classList.toggle('pk', !!(sel && sel.t && sel.t[0] === r && sel.t[1] === c)); }
      });
      const ln = s.line; $('.kt-l').innerHTML = ln ? ['u', ''].map(k => '<line class="' + k + '" x1="' + (ln[0][1] + .5) + '" y1="' + (ln[0][0] + .5) + '" x2="' + (ln[3][1] + .5) + '" y2="' + (ln[3][0] + .5) + '" pathLength="1"/>').join('') : '';
      $('.kt-foot .my').innerHTML = this.ability(side); $('.kt-foot .op').innerHTML = this.ability(opp); this.turn(M.status === 'active' ? s.turn : ''); [side, opp].forEach(x => { const g = host(x).querySelector('.kt-sg'); if (g) g.classList.toggle('used', !(s.sides[x].left > 0)); });
      const pb = $('.kt-pet'); pb.disabled = !(my && left > 0 && !s.two && !(ps === 'phoenix' && !s.canBack)); pb.setAttribute('aria-pressed', !!sel); if (sel) pb.querySelector('small').textContent = T('Paspausk dar kartą - atšauksi');
      this.say(M.status !== 'active' ? '' : !my ? T('Priešininkas galvoja…') : sel ? sel.say : s.two === 2 ? T('Mesk pirmą žetoną.') : s.two === 1 ? T('Mesk antrą į kitą stulpelį.') : s.hint ? T('Pelėdžiukas siūlo pažymėtą stulpelį.') : T('Paspausk stulpelį.'));
    },
    say(t) { $('.kt-say').textContent = t; },
    turn(x) { [side, opp].forEach(y => $('.gl-s.' + cls(y)).classList.toggle('turn', x === y)); $('.gl-mid').textContent = !x ? '' : x === side ? T('Tavo ėjimas') : T('Eina priešininkas'); },
    /** Serveris atsiunčia kelis žingsnius iš karto (mano ir priešininko) - parodomi po vieną */
    async show(now) {
      const s = st(), q = s.seq || [], top = q.length ? q[q.length - 1].n : 0, steps = now && this.cur ? q.filter(z => z.n > this.n) : []; this.n = top; if (!steps.length) return;
      $('.kt-b').classList.remove('go'); box().querySelectorAll('.gh, .kt-g').forEach(g => g.remove()); box().querySelectorAll('.kt-c').forEach(c => c.classList.remove('hint', 'sel')); box().querySelectorAll('.tk').forEach(t => t.classList.remove('at', 'tgt', 'pk'));
      for (const z of steps) {
        const b = grid(z.b), mine = z.s === side; this.turn(z.s);
        if (z.fx) {
          this.say(''); const d = C.petDo[z.fx.pet], txt = PET[z.fx.pet] || [d[1]]; if (!mine) { await nap(450); if (!M) return; }
          petDo(z.s, 'cast'); snd('combo'); tag(z.s, L.sign(C.pets[z.fx.pet]) + '<b>' + esc(d[0]) + '</b>', 'fx', 2100); this.say(mine ? txt[0] : txt[1] || txt[0]); await nap(420); if (!M) return;
          this.paint(b, 'fx'); await nap(1500); if (!M) return; if (z.fx.again) { this.say(T('Galia lieka dar kartui!')); await nap(1000); if (!M) return; }
        } else if (z.at) {
          const there = this.cur[z.at[0]][z.at[1]] === b[z.at[0]][z.at[1]];
          if (there) { await nap(mine ? 260 : 60); this.paint(b); } else { if (!mine) { this.say(T('Priešininkas galvoja…')); await nap(st().bot ? 420 : 60); if (!M) return; } this.paint(b, 'drop'); await nap(180 + 62 * z.at[0] + 160); }
          if (!M) return;
        }
      }
      if (s.line) await nap(250);
    },
    pet() {
      const ps = me().pet; if (sel) { sel = null; return draw(); }
      if (['dragonling', 'bunny', 'owlet', 'phoenix', 'crab'].indexOf(ps) >= 0) return send({ action: 'move', mv: { pet: 1 } });
      sel = ps === 'foxcub' || ps === 'octopus' || ps === 'tanuki' ? { mode: 'cell', want: 'op', say: T('Pasirink priešininko žetoną.') } : ps === 'pandacub' ? { mode: 'cell', want: 'my', say: T('Pasirink savo žetoną.') } : ps === 'kitten' ? { mode: 'col2', say: T('Pasirink pirmą stulpelį.') } : { mode: 'col', say: T('Pasirink stulpelį.') }; draw();
    },
    tap(c, r) {
      const s = st(), p = this.num(side), v = r >= 0 ? s.board[r][c] : 0; if (M.status !== 'active' || s.turn !== side || busy) return;
      const go = mv => { sel = null; send({ action: 'move', mv: mv }); };
      if (!sel) {   // žetonas krenta iškart, serveris patvirtina
        const to = landing(s.board, c); if (to >= 0 && !(s.wall && s.wall.side === side && s.wall.col === c) && !(s.two === 1 && s.twoCol === c)) { const b = s.board.map(q => q.slice()); b[to][c] = p; box().querySelectorAll('.gh').forEach(g => g.remove()); this.paint(b, 'drop'); }
        return go({ col: c });
      }
      if (sel.mode === 'col') return go({ pet: 1, c: c });
      if (sel.mode === 'col2') { if (sel.c == null) { sel.c = c; sel.say = T('Dabar gretimą stulpelį.'); return draw(); } if (Math.abs(sel.c - c) !== 1) { sel.c = null; sel.say = T('Pasirink pirmą stulpelį.'); return draw(); } return go({ pet: 1, c: sel.c, c2: c }); }
      if (sel.want === 'op' && v === 3 - p) return go(sel.t ? { pet: 1, t: sel.t, t2: [r, c] } : { pet: 1, t: [r, c] });
      if (sel.want === 'my' && v === p) { sel.t = [r, c]; sel.want = 'op'; sel.say = T('Dabar gretimą priešininko žetoną.'); return draw(); }
      this.say(sel.say);
    },
    lay(W, H, ended) {
      const wide = W >= 1000, t = rel('.gl-top', 'bottom'), fh = tall('.kt-foot'), eh = tall('.gl-end'), pad = W > 600 ? 12 : 8, big = innerHeight >= 1000 && innerWidth >= 1900;
      if (wide) {   // kovotojai ir gyvūnėliai - lentos šonuose, ant tos pačios žemės
        const low = Math.max(fh, H < 730 ? 100 : big ? 226 : 168), c = Math.min((H - t - low - 12 * 3 - 16 - 2 * pad) / 6, (W * .44) / 7, big ? 124 : 82), bh = c * 6 + 2 * pad + 4, bw = c * 7 + 2 * pad + 4, free = H - t - bh - low - 46, bt = t + 14 + Math.max(0, free * .4), gy = bt + bh;
        const area = (W - bw) / 2 - 28, p = Math.max(96, Math.min(big ? 235 : 170, area * .44)), k = Math.min(area * .86, (gy - t) * .9, big ? 560 : 350), span = k * .74 + p * .72, x = Math.max(0, (area - span) / 2 + 12 - k * .06);
        return { '--c': c, '--bt': bt, '--gy': gy, '--k': k, '--p': p, '--x': x, '--px': x + k * .62, '--sy': gy + 14, '--fy': gy + 14, '--bw': bw };
      }
      const sh = 40, c = Math.min((W - 16 - 2 * pad - 4) / 7, (H - t - sh - fh - 28 - (H > 900 ? 220 : 96) - 2 * pad) / 6, 96), bh = c * 6 + 2 * pad + 4, bt = t + 8, sy = bt + bh + 6, room = H - sy - (ended ? eh : sh + fh) - 24, tight = room < 64, k = Math.max(72, Math.min(room / .86, W * .36, 300)), p = k * (W > 500 ? .52 : .64); box().classList.toggle('tight', tight);
      const gy = sy + (ended ? 0 : sh) + Math.max(k * .80, room - 8) , x = Math.max(0, W * .25 - (k * .74 + p * .7) / 2 - k * .08);
      return { '--c': c, '--bt': bt, '--gy': gy, '--k': k, '--p': p, '--x': x, '--px': x + k * .62, '--sy': sy, '--fy': gy + 10, '--bw': W - 16 };
    }
  };

  // ---------- Kortų dvikova ----------
  const typ = k => C.types[C.cards[k][1]], acc = t => C.types[t].acc || C.types[t].n, beatsTxt = t => T('{a} įveikia {b}', { a: C.types[t].n, b: acc(C.types[t].beats) });
  const plus = k => '+' + ((st().add || {})[k] || 2), num = k => C.cards[k][2], LAB = { rule: T('sąlyga'), lad: T('Laiptai'), twin: T('Dvyniai') };
  /* Krūvelėje 10 kortų, rankoje trys: dedi vieną, atverčiate kartu, didesnė suma laimi, tada paimi naują. Laiptai - skaičius vienetu didesnis už tavo praeitos, Dvyniai - toks pat ženklas */
  R.kortos = {
    key: 'kortos2', timed: true, sits: true, slot: -1, fresh: -1,
    tut: [{ el: '.kd-hand', t: T('Čia tavo trys kortos. Paspausk vieną.'), on: 'card' }, { el: '.kd-eq', t: T('Tiek tavo korta jau turi. Ženklas gali duoti dar +2.') }, { el: '[data-put]', t: T('Spausk „Pirmyn!“ Atversite kartu.'), on: 'put' }, { quiet: 1, on: 'round' },
      { el: '.kd-eq', get t() { return R.kortos.why(); } }, { el: '.kd-pile', t: T('Vietoj jos gavai naują kortą iš savo krūvelės.') }, { el: '.gl-top', t: T('Surink tris taškus ir laimėsi!') }],
    waits: () => !st().bot && M.status === 'active',
    mine: () => !st().picks[side],
    html: () => '<div class="kd-g"><aside class="kd-ring"><h3>' + T('Kas ką įveikia') + '</h3><div></div></aside><aside class="kd-op"><span class="kd-bk"></span><div class="kd-tr"></div></aside><div class="kd-mid"><div class="my"></div><div class="kd-vs"></div><div class="op"></div></div><div class="kd-eq"></div>' +
      '<div class="kd-bar"><p class="kd-say gl-say" role="status"></p><button type="button" class="dl-b pri" data-put>' + T('Pirmyn!') + '</button></div><div class="kd-me"><div class="kd-pile"></div><div class="kd-hand"></div><div class="kd-tr"></div></div></div>',
    /** Vienu sakiniu: kodėl laimėjai ar pralaimėjai raundą */
    why() { const l = M && st().last; return !l ? T('Didesnė suma laimi raundą.') : !l.w ? T('Sumos lygios. Kitas raundas vertas daugiau.') : l.w === side ? T('{a} daugiau nei {b}. Taškas tau!', { a: l.n[side], b: l.n[opp] }) : T('{a} mažiau nei {b}. Taškas priešininkui.', { a: l.n[side], b: l.n[opp] }); },
    ready() {
      [side, opp].forEach(x => { const s = st().sides[x]; $('.gl-s.' + cls(x)).innerHTML = '<div class="gl-n"><b>' + esc(x === side ? T('Tu') : s.name) + '</b></div><span class="kd-pts"></span>'; });
      // Ką korta įveikia, matyti vos užvedus ar pasiekus klaviatūra
      const h = $('.kd-hand'), over = e => { const b = e.target.closest('[data-play]'); if (b && !b.disabled) this.ring(b.dataset.play); };
      h.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') over(e); }); h.addEventListener('pointerleave', () => M && this.ring(sel && sel.k)); h.addEventListener('focusin', over); this.slot = this.fresh = -1;
    },
    ring(k) {
      const on = k && C.cards[k] ? C.cards[k][1] : '', row = $('.kd-g').classList.contains('tel'), key = on + row; if (this.rk === key && $('.kd-ring .rg')) return; this.rk = key; $('.kd-ring > div').innerHTML = L.ringHtml ? L.ringHtml({ on: on, row: row }) : '';
    },
    /** Iš ko susideda kortos suma: skaičius, ženklas, sąlyga, laiptai, dvyniai */
    parts(x, l) { const k = l[x], a = [[num(k), T('korta')]]; l.why[x].forEach(w => a.push([+plus(w), w === 'beat' ? beatsTxt(C.cards[k][1]) : LAB[w]])); return a; },
    /** Suma: l - raundo rezultatas (n - kiek dalių jau matyti), k - ką pasirinkta korta turi jau dabar ir ką dar gali gauti, be nieko - taisyklė */
    eq(l, n, k) {
      const el = $('.kd-eq');
      if (!l && k) {
        const q = this.now(k), t = C.cards[k][1], a = [[num(k), T('korta')]].concat(['rule', 'lad', 'twin'].filter(w => q[w]).map(w => [+plus(w), LAB[w]])), may = !q.rule && (t === 'zeme' || t === 'vejas');
        el.innerHTML = '<div class="kd-r my"><b class="nm">' + T('Jau turi') + '</b><span class="kd-p">' + a.map((p, i) => '<span>' + (i ? '<i>+</i>' : '') + '<em><b>' + p[0] + '</b><small>' + esc(p[1]) + '</small></em></span>').join('') + '</span><span class="tot"><i>=</i><b>' + a.reduce((s, p) => s + p[0], 0) + '</b></span></div>' +
          '<p class="kd-may"><b>' + plus('beat') + '</b> ' + T('jei jo ženklas') + ' ' + L.sign(C.types[t].beats) + esc(C.types[C.types[t].beats].n) + (may ? ' &nbsp; <b>' + plus('rule') + '</b> ' + esc(C.types[t].rule) : '') + '</p>'; return;
      }
      if (!l) { el.innerHTML = '<p><b>' + T('Didesnė suma laimi raundą.') + '</b></p><p>' + T('Kiekvienas priedas {n}: ženklas, sąlyga, Laiptai, Dvyniai.', { n: plus('beat') }) + '</p>'; return; }
      el.innerHTML = [side, opp].map(x => { const p = this.parts(x, l), all = n == null; return '<div class="kd-r ' + cls(x) + (all && l.w === x ? ' win' : '') + '"><b class="nm">' + esc(x === side ? T('Tu') : st().sides[x].name) + '</b><span class="kd-p">' + p.map((q, i) => '<span class="' + (all || i <= n ? '' : 'nx') + '">' + (i ? '<i>+</i>' : '') + '<em><b>' + q[0] + '</b><small>' + esc(q[1]) + '</small></em></span>').join('') + '</span><span class="tot' + (all || n >= p.length ? '' : ' nx') + '"><i>=</i><b>' + l.n[x] + '</b></span></div>'; }).join('');
    },
    /** Sužaistos kortos priešais: paskutinė - didesnė, nuo jos skaičiuojami Laiptai ir Dvyniai */
    trail(x) {
      const u = st().used[x], w = u.length ? C.cards[u[u.length - 1]] : null;
      return '<h3>' + T('Sužaistos kortos') + '</h3><p>' + (w ? u.slice(-5).map(k => '<span style="--t:var(--t-' + C.cards[k][1] + ')" title="' + esc(C.cards[k][0]) + '">' + L.sign(C.cards[k][1]) + '<b>' + num(k) + '</b></span>').join('') : '<span class="nil"></span>') + '</p>' +
        (x === side && w ? '<small>' + (w[2] < 5 ? '<span><b>' + T('Laiptai') + ':</b> ' + (w[2] + 1) + '</span> ' : '') + '<span><b>' + T('Dvyniai') + ':</b> ' + L.sign(w[1]) + '</span></small>' : '');
    },
    card: (k, o) => '<span class="kd-k">' + L.cardHtml(k, o) + '</span>',
    table(l, flip, mine) {
      const back = '<span class="kd-k"><span class="kc back"><b>?</b></span></span>', none = '<span class="kd-k"><span class="kc no"></span></span>', s = st();
      const put = (x, k) => { $('.kd-mid .' + cls(x)).innerHTML = k === 1 ? back : k ? this.card(k, { cls: l && l.w === x && !flip ? 'win' : '' }) : none; };
      if (l) { put(side, l[side]); put(opp, flip === 1 ? 1 : l[opp]); if (flip === 2) $('.kd-mid .op .kd-k').classList.add('flip'); } else { put(side, mine || s.picks[side]); put(opp, s.picks[opp] ? 1 : 0); }
      $('.kd-vs').innerHTML = l && !flip ? '<b class="sum' + (l.w === side ? ' win' : '') + '">' + l.n[side] + '</b><i>:</i><b class="sum' + (l.w === opp ? ' win' : '') + '">' + l.n[opp] + '</b>' : '<i>' + T('prieš') + '</i>';
    },
    say(t) { $('.kd-say').innerHTML = t; },
    /** Kas jau aišku dar neatvertus kortų: sąlyga (praeitas raundas, lygus rezultatas), laiptai, dvyniai */
    now(k) { const s = st(), t = C.cards[k][1], u = s.used[side], w = u.length ? C.cards[u[u.length - 1]] : null; return { rule: t === 'ugnis' ? s.prev === side : t === 'vanduo' ? s.prev === opp : t === 'zaibas' ? s.round > 1 && s.pts.a === s.pts.b : false, lad: !!w && num(k) === w[2] + 1, twin: !!w && t === w[1] }; },
    draw() {
      const s = st(), live = M.status === 'active', my = live && !s.picks[side], l = s.last, hand = me().hand || []; if (sel && (!my || hand[sel.i] !== sel.k)) sel = null;
      $('.gl-mid').textContent = T('{n} raundas', { n: Math.min(10, s.round) });
      [side, opp].forEach(x => { $('.gl-s.' + cls(x) + ' .kd-pts').innerHTML = [0, 1, 2].map(i => '<i class="' + (i < s.pts[x] ? 'on' : '') + '"></i>').join(''); });
      const put = s.picks[side], chosen = put || sel && sel.k; if (chosen) { this.table(null, 0, chosen); this.eq(null, 0, chosen); } else { this.table(l); this.eq(l); }
      // Priešininko ranka - tik nugarėlės ir skaičiai; krūvelės - kiek liko
      const pile = n => '<span class="kc back"><b>' + n + '</b></span>', mp = $('.kd-pile'); mp.innerHTML = pile(me().pileN) + '<small>' + T('Tavo krūvelė') + '</small>'; mp.setAttribute('aria-label', T('Tavo krūvelėje liko kortų: {n}', { n: me().pileN }));
      $('.kd-bk').innerHTML = '<span class="kc back"></span>'.repeat(op().handN || 0) + '<i></i>' + pile(op().pileN); $('.kd-bk').title = T('Priešininkas rankoje turi {a}, krūvelėje {b}', { a: op().handN, b: op().pileN }); $('.kd-op .kd-tr').innerHTML = this.trail(opp); $('.kd-me .kd-tr').innerHTML = this.trail(side);
      const h = $('.kd-hand'), gone = put ? (hand[this.slot] === put ? this.slot : hand.indexOf(put)) : -1; while (h.children.length > hand.length) h.lastChild.remove();
      hand.forEach((k, i) => {
        let b = h.children[i]; const nw = this.fresh === i;
        if (!b || b.dataset.play !== k || nw) { const n = document.createElement('button'); n.type = 'button'; n.dataset.play = k; n.dataset.i = i; n.innerHTML = L.cardHtml(k) + '<span class="kd-ch"></span>'; if (b) b.replaceWith(n); else h.appendChild(n); b = n; if (nw) { b.dataset.nw = 1; setTimeout(() => { delete b.dataset.nw; }, 700); } }
        const n = this.now(k), on = !!sel && sel.i === i, free = my && i !== gone; b.disabled = !free; b.className = (i === gone ? 'used' : '') + (on ? ' on' : '') + (free && n.rule ? ' ok' : ''); b.setAttribute('aria-pressed', on);
        b.querySelector('.kd-ch').innerHTML = free ? ['lad', 'twin', 'rule'].filter(w => n[w]).map(w => '<em>' + plus(w) + ' ' + LAB[w] + '</em>').join('') : '';   // kas jau tikrai bus
      });
      if (this.fresh >= 0) { snd('draw'); this.fresh = -1; }
      h.classList.toggle('off', !my); $('[data-put]').disabled = !my || !sel; this.rk = ''; this.ring(sel && sel.k);
      if (!live) return this.say(''); if (!my) return this.say(T('Laukiame priešininko…'));
      if (sel) { const t = C.cards[sel.k][1], x = Object.keys(C.types).find(q => C.types[q].beats === t); return this.say(esc(beatsTxt(t) + '. ' + beatsTxt(x) + '.')); }
      this.say(esc(l && s.pot > 1 ? T('Lygu! Dabar raundas vertas {n} taškų.', { n: s.pot }) : T('Pasirink kortą.')));
    },
    late() { if (!sel) { const h = me().hand, i = Math.floor(Math.random() * h.length); sel = { i: i, k: h[i] }; } draw(); this.go(); },
    go() { if (!sel) return; const k = sel.k; this.slot = sel.i; snd('card'); $('.kd-hand').classList.add('off'); $('.kd-hand [data-i="' + sel.i + '"]').className = 'used'; $('[data-put]').disabled = true; this.table({ [side]: k, [opp]: k, n: {}, w: '' }, 1); return send({ action: 'card', card: k, n: st().round }); },
    /** Raundas: atverčiama priešininko korta, sudedami priedai, pažymimas laimėtojas. Rezultatas lieka iki kitos kortos */
    async show(now) {
      const s = st(), l = s.last; sel = null; if (!now || !l || s.picks[side] || (s.end && s.end.forfeit) || (this.sr === M.id + '/' + l.round)) return; this.sr = M.id + '/' + l.round;
      $('.kd-hand').classList.add('off'); $('[data-put]').disabled = true; $('.gl-mid').textContent = T('{n} raundas', { n: l.round }); this.say(esc(note || T('Atverčiame!'))); this.table(l, 1); this.eq(l, -1); await nap(note ? 900 : 500); if (!M) return;
      this.table(l, 2); snd('card'); await nap(450); if (!M) return; const max = Math.max(this.parts('a', l).length, this.parts('b', l).length), trick = l.why[side].findIndex(w => w === 'lad' || w === 'twin') + 1;
      for (let i = 0; i <= max; i++) { this.eq(l, i); if (trick && i === trick) snd('combo'); await nap(i < max ? 420 : 250); if (!M) return; }
      this.table(l); this.eq(l); if (l.w) { act(l.w, 'punch', { hold: 900 }); petDo(l.w, 'cheer'); snd(l.w === side ? 'hit' : 'miss'); setTimeout(() => M && act(other(l.w), 'hit', { hold: 700 }), 250); }
      [side, opp].forEach(x => { $('.gl-s.' + cls(x) + ' .kd-pts').innerHTML = [0, 1, 2].map(i => '<i class="' + (i < s.pts[x] ? 'on' : '') + '"></i>').join(''); });
      this.say(esc(!l.w ? T('Lygu! Dabar raundas vertas {n} taškų.', { n: s.pot }) : (l.w === side ? T('Laimėjai raundą.') : T('Priešininkas laimėjo raundą.')) + ' ' + T('Taškai: +{n}', { n: l.pot }).replace(/ (?=\+)/, '\u00a0'))); const hand = me().hand || [], btn = $('.kd-hand').children, at = hand.findIndex((k, j) => !btn[j] || btn[j].dataset.play !== k); this.fresh = hand.length < 3 ? -1 : at >= 0 ? at : this.slot;   // į kurią vietą atkeliauja nauja korta
      L.emit('round'); await nap(1700);
    },
    lay(W, H, ended) {
      const b = box(), g = $('.kd-g'), t = rel('.gl-top', 'bottom'), side3 = W >= 1000, tab = !side3 && W > 600, big = innerHeight >= 1000 && innerWidth >= 1900, gap = side3 || tab ? 12 : 6, eq = big ? 140 : side3 || tab ? 112 : 84, bar = big ? 64 : side3 || tab ? 52 : 50, foot = side3 || tab ? 14 : 8;
      const hb = tall('.gl-end'); let kw, kh, tw, low = false, v = {};
      if (side3) { kw = Math.max(104, Math.min((H - t - eq - bar - foot - gap * 5) / 2.5, big ? 260 : 186)); kh = kw * 1.5; tw = kw * .66; }
      else if (tab) { kw = Math.min(176, (W - 24 - 2 * 130 - 4 * 12) / 3); kh = kw * 1.5; tw = 112; }
      else {   // telefonas: trys didelės kortos; žemame - be rato (jis mokyme), o stalo kortos mažesnės
        const room = H - t - eq - bar - foot - 38 - 46 - gap * 5; kw = (W - 16 - 2 * 8) / 3; low = room < kw * 1.46 + 100; kh = Math.min(kw * 1.5, low ? room - 62 : room - 36 - 92); tw = Math.max(46, Math.min(96, (room - kh - (low ? 0 : 36)) / 1.24));
      }
      g.classList.toggle('side', side3); g.classList.toggle('tab', tab); g.classList.toggle('low', low); g.classList.toggle('tel', !side3 && !tab); this.ring(sel && sel.k);
      let gy, k, x;
      if (side3) { const pan = Math.max(rel('.kd-ring', 'bottom'), rel('.kd-op', 'bottom')); gy = ended ? H - hb - 34 : H - 34; if (!ended) gy = Math.max(gy, pan + 100); const free = ended ? W / 2 - 230 : W / 2 - (3 * kw + 28) / 2 - 138; k = Math.max(90, Math.min((gy - pan - 10) / .80, (free - 16) / .90, big ? 520 : 360)); x = Math.max(k * .05, (free - 10 - k * .82) / 2); }
      else if (tab) { const top = rel('.kd-bar', 'bottom'), end = H - foot - (ended ? hb : kh); gy = end - 20; k = Math.max(90, Math.min((gy - top - 8) / .80, W * .42)); x = W * .25 - k * .48; }
      else { const top = rel('.kd-eq', 'bottom'), end = H - hb - 14; gy = ended ? end - 8 : H - kh; k = ended ? Math.min((gy - top - 12) / .80, W * .5) : 0; b.classList.toggle('tight', k < 80); x = W * .25 - k * .47; }
      v = { '--kw': kw, '--kh': kh, '--tw': tw, '--gy': gy, '--k': k, '--x': x, '--p': k * .46, '--px': Math.max(2, x - k * .10), '--gt': t + (side3 || tab ? 14 : 6), '--gf': foot }; return v;
    }
  };

  // ---------- Paspaudimai ----------
  root.addEventListener('click', function (e) {
    const t = e.target.closest('button,summary,.kt-c'); if (!M || !t || !box().contains(t) || t.disabled) return; const d = t.dataset;
    if (d.g === 'leave') return leave();
    if (d.g === 'quit') return M.status === 'active' ? ask(!$('.gl-ask').hidden) : leave();
    if (d.g === 'stay') return ask(true);
    if (d.g === 'sure') { t.disabled = true; return L.api({ action: 'forfeit', match: M.id }).then(leave); }
    if (d.g === 'cancel') return L.api({ action: 'cancel', id: M.id }).then(leave);
    if (d.g === 'again') return L.start(M.game, st().bot);
    if (d.g === 'how') return L.coach(R[M.game].key || M.game, R[M.game].tut.filter(x => x.t).map(x => ({ el: x.el, t: x.t })));
    if (d.re) { t.closest('details').open = false; tag(side, esc(d.re), 'em', 1700); return L.api({ action: 'react', match: M.id, e: d.re }); }
    if (busy || anim) return;
    if (d.att || d.def) { if (d.att) pick.att = d.att; else pick.def = d.def; snd('tap'); L.emit(d.att ? 'att' : 'def'); return draw(); }
    if ('ki' in d) { pick.ki = !pick.ki; snd('tap'); return draw(); }
    if ('go' in d) { L.emit('go'); return R.kova.go(); }
    if ('pet' in d) return R.keturi.pet();
    if (d.play) { if (sel && sel.i === +d.i) { L.emit('put'); return R.kortos.go(); } sel = { i: +d.i, k: d.play }; snd('card'); draw(); return L.emit('card'); }
    if ('put' in d) { L.emit('put'); return R.kortos.go(); }
    if (d.col != null) { const x = e.target.closest('.kt-x'); return R.keturi.tap(+d.col, x ? +x.dataset.r : -1); }
  });
  root.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.kt-c')) { e.preventDefault(); e.target.click(); }
    if (e.key === 'Escape' && M && $('.gl-ask') && !$('.gl-ask').hidden) { e.stopPropagation(); ask(true); }
  });
  // Atverta kovos eiga ar jaustukai užsidaro paspaudus šalia
  document.addEventListener('pointerdown', e => { if (M) box().querySelectorAll('.kv-log[open], .gl-re[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; }); });
})();
