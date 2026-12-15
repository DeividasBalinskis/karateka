/* Trys Dojo žaidimai tame pačiame lange (game-langas.js): karate kova, „Keturi iš eilės“ su gyvūnėliu, kortų dvikova.
   Viską skaičiuoja serveris (app/game_types.php, app/game_duels.php); čia - tik vaizdas, pasirinkimai, laikas ir paaiškinimas, kas suveikė.
   Vieta: viršuje - viena juosta (vardai, taškai, laikas), viduryje - kovotojai ant temos kalvos, apačioje - pasirinkimai.
   Kur kas stovi, skaičiuoja R.<žaidimas>.lay() ir įrašo į CSS kintamuosius: --gy kalvos aukštis, --k kovotojo, --p gyvūnėlio dydis, --x atstumas nuo krašto. */
(function () {
  'use strict';
  const L = window.DL; if (!L) return;
  const { T, esc, C, G, A } = L, root = L.root, box = () => root.querySelector('.dl-game');
  const F = G.fight, ZN = Object.keys(F.zones), SEC = C.sec || 45, R = {};
  let M = null, side = 'a', opp = 'b', poll = 0, busy = false, anim = false, seen = 0, shown = '', pick = {}, sel = null, autos = 0, note = '';
  const $ = s => box().querySelector(s), st = () => M.state, me = () => st().sides[side], op = () => st().sides[opp], cls = x => x === side ? 'my' : 'op', other = x => x === 'a' ? 'b' : 'a';
  const oppName = () => st().bot ? T('Jis') : op().name;   // draugas gali būti ir „ji“ - tada vardas
  const rnd = a => a[Math.floor(Math.random() * a.length)], low = t => t.charAt(0).toLowerCase() + t.slice(1);
  const ICON = { quit: '<path d="M6 6l12 12M18 6 6 18"/>', log: '<path d="M5 6h14M5 12h14M5 18h9"/>', heart: '<path d="M12 20s-8-5-8-10.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8 2.500C20 15 12 20 12 20z"/>' };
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
    clearTimeout(poll); M = null; anim = false; if (L.infoHide) L.infoHide(); root.classList.remove('in-game'); box().hidden = true; box().innerHTML = ''; history.replaceState(null, '', addr());
    L.api({ hero: 1 }).then(L.home); L.home();
  }
  // Naršyklės „Atgal“ žaidime - ne iš svetainės, o klausimas, ar baigti
  addEventListener('popstate', () => { if (!root.classList.contains('in-game')) return; if (M && M.status === 'active') { history.pushState(null, '', addr(M.id)); ask(); } else leave(); });
  const later = ms => { clearTimeout(poll); poll = setTimeout(load, ms); };
  function load(id) { clearTimeout(poll); L.api({ match: id || M.id }).then(d => { if (M && (busy || anim)) return later(1500); if (d.ok) apply(d.match); else if (!M) leave(); else later(3000); }); }
  /** Kol siunčiama ar rodomas ėjimas, pasirinkimai užrakinti (draw() atrakina ir grąžina klaviatūros vietą) */
  let foc = null;
  const lock = () => { const e = document.activeElement; if (e && box().contains(e) && e.matches('.kv *, .kd-hand *, [data-put], .kt-c, .kt-pet')) foc = ['att', 'def', 'ki', 'go', 'play', 'put', 'pet', 'col'].filter(k => k in e.dataset).map(k => '[data-' + k + '="' + e.dataset[k] + '"]')[0]; box().querySelectorAll('.kv button, .kd-hand button, [data-put], .kt-pet').forEach(b => { b.disabled = true; }); box().querySelectorAll('.kt-c').forEach(c => { c.removeAttribute('role'); c.removeAttribute('tabindex'); }); };
  const send = data => { if (busy || !M) return Promise.resolve(); busy = true; clearTimeout(poll); lock(); return L.api(Object.assign({ match: M.id }, data)).then(d => { busy = false; if (!M) return; if (d.ok) return apply(d.match); sel = null; pick = {}; draw(); if (R[M.game].waits()) later(1500); }); };
  function apply(m) {
    const first = !$('.gl-top'); M = m; side = m.side || 'a'; opp = other(side);
    if (m.status === 'invited') { box().innerHTML = '<div class="gl-wait"><p>' + T('Laukiame, kol draugas priims kvietimą…') + '</p><button type="button" class="dl-b" data-g="cancel">' + T('Atšaukti') + '</button></div>'; later(2500); return; }
    if (m.status === 'declined' || m.status === 'cancelled') { L.toast(T('Kvietimas nebegalioja.')); return leave(); }
    const g = R[m.game], s = m.state, au = (s.auto || {})[side] || 0;
    if (first) { autos = au; frame(); if (m.status === 'active') coach(); }
    if (au > autos) { autos = au; note = T('Laikas! Parinkau už tave.'); }
    sync(m);
    (s.reactions || []).forEach(r => { if (r.t > seen) { if (seen && r.s !== side) tag(r.s, esc(r.e), 'em', 1700); seen = r.t; } });
    if (!seen) seen = 1;
    const key = JSON.stringify([s.turn, s.round, s.board, s.last, s.end, s.sides.a.left, s.sides.b.left]), news = key !== shown, start = shown === ''; shown = key;
    fast = false; anim = news; box().classList.toggle('busy', anim); if (news && !start) lock();
    Promise.resolve(news ? g.show(!start) : null).catch(() => 0).then(() => {
      if (!M || M !== m) return; anim = false; note = ''; box().classList.remove('busy'); clock.at = performance.now(); box().querySelectorAll('.gl-lb:not(.em)').forEach(t => t.remove()); draw();
      const f = foc && document.activeElement === document.body && m.status === 'active' ? $(foc + ':not(:disabled)') : null; if (f) f.focus({ preventScroll: true }); if (g.waits() === false) foc = null;
      if (m.status === 'done') return finish(!start);
      if (g.waits()) later(g.mine() ? 3000 : 1500);
    });
  }
  const coach = () => { if (!L.seen(M.game)) setTimeout(() => M && L.coach(M.game, R[M.game].tut), 600); };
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
    if (g.ready) g.ready(); place();
  }
  const infoOf = x => { const s = st().sides[x]; return { name: x === side ? T('Tu') : s.name, pet: s.buddy || s.pet, on: s.on, pts: s.pts, pow: s.pow, combo: s.combo }; };
  function ask(off) { const q = $('.gl-ask'); if (!q) return; q.hidden = !!off; $(off ? '[data-g=quit]' : '[data-g=stay]').focus({ preventScroll: true }); }
  const host = x => $('.gl-f.' + cls(x)), act = (x, name, o) => A.act(host(x), name, o);
  /** Užrašas virš kovotojo galvos: kas nutiko */
  function tag(x, html, kind, ms) { const h = host(x); if (!h) return; const p = document.createElement('div'); p.className = 'gl-lb ' + (kind || ''); p.style.setProperty('--ms', ms + 'ms'); p.innerHTML = html; h.appendChild(p); setTimeout(() => p.remove(), ms); }

  // ---------- Vieta: kalva temos piešinyje atsiduria ten, kur stovi kovotojai ----------
  const rel = (q, edge) => { const e = typeof q === 'string' ? $(q) : q; return e ? e.getBoundingClientRect()[edge] - box().getBoundingClientRect().top : 0; };
  const tall = q => { const e = $(q); return e ? e.getBoundingClientRect().height : 0; };
  /** Pabaigos kortelės viršus, kai ji jau sustojusi (ji įslenka iš apačios) */
  const endTop = () => { const e = $('.gl-end'), s = e && getComputedStyle(e); return e ? rel(e, 'top') - (parseFloat(s.translate.split(' ')[1]) || 0) * (+s.zoom || 1) : 0; };
  let placed = '', drawn = '';
  function place() {
    if (!M || !$('.gl-top')) return; const b = box(), r = b.getBoundingClientRect(); if (!r.width) return;
    const v = R[M.game].lay(r.width, r.height, b.classList.contains('ended')); for (const k in v) if (k.slice(0, 2) === '--') b.style.setProperty(k, Math.round(v[k] * 10) / 10 + 'px');
    const size = v['--k'] + '/' + v['--p']; if (size !== drawn) { drawn = size; b.querySelectorAll('.gl-f canvas').forEach(c => { c._done = false; }); }   // kitas dydis - perpiešti, kad nebūtų neryšku
    const key = [v['--gy'], v.low, r.top, r.width, r.height].map(x => Math.round(x || 0)).join(); if (key !== placed && A.scena) { placed = key; A.scena({ y: r.top + v['--gy'], bottom: v.low ? r.top + v.low : undefined }); }
  }
  addEventListener('resize', () => { placed = ''; place(); }); if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);

  // ---------- Laikas. Su draugu - pagal serverį, prieš kompiuterį - čia, ir stovi, kol rodomas mokymas, kortelė ar praėjęs ėjimas ----------
  const clock = { left: SEC, at: 0, turn: '', out: false };
  const timed = m => R[m.game].timed || !m.state.bot;   // „Keturi iš eilės“ - tik su draugu
  const lying = matchMedia('(orientation:landscape) and (max-height:520px)');
  const held = () => !!st().bot && (anim || busy || document.hidden || lying.matches || !root.querySelector('.dl-tut').hidden || !!root.querySelector('.dl-info-w, .gl-ask:not([hidden]), .kv-log[open]'));
  function sync(m) {
    if (!timed(m)) return; const s = m.state, t = m.id + '/' + (s.round || s.turn); if (t !== clock.turn) { clock.turn = t; clock.out = false; clock.left = SEC; } if (!s.bot && m.left != null) clock.left = Math.min(SEC, m.left); clock.at = performance.now(); dial();
  }
  function dial() {
    const el = $('.gl-t'); if (!el) return; const n = M.status === 'active' ? Math.ceil(clock.left) : 0, k = n > 15 ? '' : n > 5 ? ' mid' : ' end'; el.className = 'gl-t' + k + (M.status === 'active' ? '' : ' off');
    el.querySelector('b').textContent = n; el.querySelector('.t').style.strokeDashoffset = 100 - 100 * n / SEC;
  }
  setInterval(() => {
    if (!M || M.status !== 'active' || !timed(M) || !$('.gl-t')) return; const n = performance.now(), d = (n - clock.at) / 1000; clock.at = n; if (held()) return;
    clock.left = Math.max(0, clock.left - d); dial(); if (!clock.left && !clock.out && !anim && !busy && R[M.game].mine()) { clock.out = true; note = T('Laikas! Parinkau už tave.'); R[M.game].late(); }
  }, 200);

  // ---------- Pabaiga ----------
  function finish(fresh) {
    if ($('.gl-end')) return; const w = M.winner, win = w === (side === 'a' ? 1 : 2), bot = st().bot, gone = (st().end || {}).forfeit === opp, e = document.createElement('div'); e.className = 'gl-end' + (win ? ' win' : '');
    ask(true); $('[data-g=quit]').setAttribute('aria-label', T('Į Dojo')); $('[data-g=quit]').title = T('Į Dojo'); dial();
    L.api({ hero: 1 }).then(() => {
      if (!M || $('.gl-end')) return; const g = L.hero().gt.week, n = (L.hero().boxes || []).length, left = g[1] - g[0];
      e.innerHTML = '<h2 tabindex="-1">' + (win ? T('Laimėjai!') : w === 0 ? T('Lygiosios!') : T('Šįkart laimėjo kitas.')) + '</h2><p>' + (gone ? T('Priešininkas baigė anksčiau.') + ' ' : '') + (left > 0 ? T('Iki savaitės dovanos liko žaidimų: {n}', { n: left }) : T('Savaitės dovana uždirbta.')) + '</p>' +
        '<div class="gl-bt">' + (bot ? '<button type="button" class="dl-b pri" data-g="again">' + T('Dar kartą') + '</button>' : '') + '<button type="button" class="dl-b" data-g="leave">' + (n ? T('Į Dojo, ten dovana') : T('Į Dojo')) + '</button></div>';
      box().classList.add('ended'); box().appendChild(e); place(); e.querySelector('h2').focus({ preventScroll: true });
      if (w) { const x = w === 1 ? 'a' : 'b'; setTimeout(() => { if (!M || M.status !== 'done') return; act(x, 'win', { hold: fresh ? 2600 : 1200 }); if (host(x).querySelector('.gl-p')) A.petAct(host(x), 'hop'); }, 350); }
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
    tut: [{ el: '.kv-att', t: T('Pasirink, kur smūgiuosi.'), on: 'att' }, { el: '.kv-def', t: T('Pasirink, ką saugosi. Blokas dengia dvi vietas.'), on: 'def' }, { el: '.kv-ki', t: T('Tris kartus pataikyk ar užblokuok, ir galėsi sušukti Kiai. Toks smūgis stipresnis.') }, { el: '.gl-top', t: T('Laimi tas, kam lieka gyvybių.') }, { el: '.kv-go', t: T('Spausk „Pirmyn!“ Abu smūgiuosite vienu metu.'), on: 'go' }],
    waits: () => !st().bot && M.status === 'active',
    mine: () => !st().picks[side],
    html() {
      const b = (d, k, fig, txt) => '<button type="button" data-' + d + '="' + k + '" aria-pressed="false">' + fig + '<span>' + txt + '</span></button>';
      return '<div class="kv-mid"><p class="kv-say gl-say" role="status"></p><div class="kv-last"></div></div>' +
        '<div class="kv"><div class="kv-att" role="group" aria-label="' + T('Smūgiuoju') + '"><h3>' + A.icon('smugis') + T('Smūgiuoju') + '</h3>' + Object.keys(F.att).map(k => b('att', k, body([zoneOf(k)]), '<b>' + esc(F.zones[zoneOf(k)]) + '</b><small>' + esc(attName(k)) + '</small>')).join('') + '</div>' +
        '<div class="kv-c"><button type="button" class="kv-ki" data-ki title="' + T('Tris kartus pataikyk ar užblokuok, ir galėsi sušukti Kiai. Toks smūgis stipresnis.') + '"></button><button type="button" class="dl-b pri kv-go" data-go>' + T('Pirmyn!') + '</button></div>' +
        '<div class="kv-def" role="group" aria-label="' + T('Saugau') + '"><h3>' + A.icon('blokas') + T('Saugau') + '</h3>' + Object.keys(F.def).map(k => { const z = F.def[k]; return b('def', k, body(z), '<b>' + esc(F.zones[z[0]]) + '</b><b>' + T('ir') + ' ' + esc(low(F.zones[z[1]])) + '</b>'); }).join('') + '</div></div>';
    },
    ready() {
      [side, opp].forEach(x => {
        const s = st().sides[x], el = $('.gl-s.' + cls(x));
        el.innerHTML = '<div class="gl-n"><b>' + esc(x === side ? T('Tu') : s.name) + '</b><span class="hv">' + ic('heart') + '<b></b></span></div><span class="hb"><u></u><i></i></span>' +
          '<div class="gl-x"><button type="button" class="gl-it" aria-label="' + T('Daiktai ir ką jie duoda') + '">' + ((s.on || []).filter(k => C.items[k]).map(L.itemImg).join('') || '<span>' + T('Be daiktų') + '</span>') + '</button><span class="gl-ki"></span></div>';
        if (L.info) L.info(el.querySelector('.gl-it'), () => anim ? null : infoOf(x));
      });
    },
    bar(x) {
      const el = $('.gl-s.' + cls(x)), v = Math.max(0, HP[x] == null ? st().hp[x] : HP[x]), p = Math.min(100, 100 * v / st().max[x]);
      el.querySelector('.hv b').textContent = v; el.querySelector('.hb').classList.toggle('low', p < 25); el.querySelectorAll('.hb > *').forEach(b => { b.style.width = p + '%'; });
    },
    hit(x, d) { HP[x] = Math.min(st().max[x], Math.max(1, (HP[x] == null ? st().hp[x] : HP[x]) - d)); this.bar(x); },
    say(t) { $('.kv-say').textContent = t; },
    /** Juostelė „Praėjęs ėjimas“: kur smūgiavau aš, kur jis ir kas išėjo; šalia - visa kovos eiga */
    last() {
      const l = st().last, el = $('.kv-last'), open = !!$('.kv-log[open]'); if (!l || !l.kind) { el.innerHTML = ''; return; }
      const res = x => hurt(l.kind[x]) ? '−' + l.blow[x] : l.kind[x] === 'block' ? T('blokas') : T('išsisuko'), one = x => { const z = zoneOf(l[x].att); return '<div class="k-' + l.kind[x] + '">' + body([z], l.kind[x]) + '<span><small>' + (x === side ? T('Tavo smūgis') : T('Priešininko smūgis')) + '</small><b>' + esc(F.zones[z]) + ' <em>' + res(x) + '</em></b></span></div>'; };
      const by = {}; st().log.forEach(q => { (by[q.n] = by[q.n] || []).push(q); });
      el.innerHTML = '<section aria-label="' + T('Praėjęs ėjimas') + '">' + one(side) + one(opp) + '</section><details class="kv-log"' + (open ? ' open' : '') + '><summary title="' + T('Kovos eiga') + '">' + ic('log') + '<span>' + T('Kovos eiga') + '</span></summary><ol>' +
        Object.keys(by).sort((a, b) => b - a).map(n => '<li><b>' + n + '</b><div>' + by[n].map(q => '<p class="k-' + q.k + ' ' + cls(q.s) + '">' + esc(q.t) + (q.d ? ' <b>−' + q.d + '</b>' : '') + '</p>').join('') + '</div></li>').join('') + '</ol></details>';
    },
    draw() {
      HP.a = st().hp.a; HP.b = st().hp.b; this.bar(side); this.bar(opp); this.last(); const s = st(), live = M.status === 'active', my = live && !s.picks[side], ki = s.ki[side];
      $('.gl-mid').textContent = T('{n} ėjimas', { n: Math.min(F.turns, s.turn) }); [side, opp].forEach(x => { $('.gl-s.' + cls(x) + ' .gl-ki').innerHTML = s.ki[x] ? dots(s.ki[x]) : ''; });
      box().querySelectorAll('[data-att],[data-def]').forEach(b => { b.disabled = !my; b.setAttribute('aria-pressed', b.dataset.att ? pick.att === b.dataset.att : pick.def === b.dataset.def); });
      const kb = $('.kv-ki'); kb.disabled = !my || ki < F.kiai; kb.setAttribute('aria-pressed', !!pick.ki); kb.innerHTML = '<b>Kiai!</b>' + dots(ki); $('.kv-go').disabled = !my || !pick.att || !pick.def; $('.kv').classList.toggle('off', !my); $('.kv-last').classList.toggle('old', live && !my);
      this.say(!live ? '' : !my ? T('Laukiame priešininko…') : !pick.att && !pick.def ? T('Pasirink smūgį ir bloką.') : !pick.def ? T('Dabar pasirink bloką.') : !pick.att ? T('Dabar pasirink smūgį.') : T('Spausk „Pirmyn!“'));
    },
    late() { pick.att = pick.att || rnd(Object.keys(F.att)); pick.def = pick.def || rnd(Object.keys(F.def)); draw(); this.go(); },
    go() { $('.kv').classList.add('off'); return send({ action: 'turn', pick: { att: pick.att, def: pick.def, ki: pick.ki ? 1 : 0, n: st().turn } }); },
    /** Ėjimas parodomas paeiliui: mano smūgis, jo smūgis, atsakomieji, deriniai. Visas - ne ilgiau kaip 4,5 s */
    async show(now) {
      const s = st(), l = s.last; pick = {}; if (!now || !l || !l.kind || (s.end && s.end.forfeit)) return;
      $('.kv').classList.add('off'); if (L.infoHide) L.infoHide(); $('.kv-last').classList.add('old');
      const fx = l.fx || [], endFx = fx.filter(f => !fxAt(f)), back = [side, opp].filter(x => l.back[x]), shout = ['a', 'b'].some(x => l[x].ki);
      let total = (note ? 800 : 0) + (shout ? 350 : 0) + 2 * 1270 + fx.length * 350 + back.length * 900 + endFx.length * 500 + 300; const q = Math.min(1, 4400 / total), hold = ms => fast ? 120 : ms * q;
      const combo = f => { const v = f.v, o = other(f.s); tag(f.s, f.f.split('+').map(t => L.sign(t)).join('') + '<b>' + esc(C.combos[f.f][0]) + '</b>', 'fx', hold(1300)); if (f.f === 'ugnis+vanduo' || f.f === 'vanduo+vejas' || f.f === 'zeme+vanduo') this.hit(f.s, -v); else if (f.f === 'zeme+zaibas' || f.f === 'vejas+zaibas') this.hit(o, v); else if (f.f === 'vanduo+zaibas') { this.hit(o, v); this.hit(f.s, -v); } };
      if (note) { this.say(note); await nap(hold(800)); if (!M) return; }
      if (shout) { ['a', 'b'].forEach(x => l[x].ki && tag(x, 'Kiai!', 'kiai', hold(1100))); await nap(hold(350)); if (!M) return; }
      for (const x of [side, opp]) {
        const y = other(x), k = l.kind[x], z = zoneOf(l[x].att), d = l.blow[x], at = F.at[z], mine = x === side, my = fx.filter(f => fxAt(f) === x), stay = hold(900) + my.length * hold(350);
        this.say(mine ? T('Tavo smūgis: {t}', { t: attName(l[x].att) }) : T('Priešininko smūgis: {t}', { t: attName(l[x].att) }));
        const go = act(x, A.attMove(l[x].att), { to: host(y), hold: stay }); await nap(go.hit); if (!M) return;
        const end = go.end - go.hit; act(y, hurt(k) ? 'hit' : k === 'block' ? 'block' : 'dodge', { hold: stay });
        if (k !== 'miss') A.mark(host(y), z, k, end);
        tag(y, '<b>' + (hurt(k) ? '−' + d + (k === 'crit' ? '!' : '') : k === 'block' ? T('Blokas!') : y === side ? T('Išsisukai!') : T('Išsisuko!')) + '</b>' + (k === 'miss' ? '' : '<span>' + esc(F.zones[z]) + '</span>'), k, end);
        if (hurt(k)) this.hit(y, d);
        this.say(mine ? (k === 'hit' ? T('Pataikei {z}. −{d}', { z: at, d: d }) : k === 'crit' ? T('Itin stiprus smūgis {z}! −{d}', { z: at, d: d }) : k === 'block' ? T('{a} užblokavo tavo smūgį {z}.', { a: oppName(), z: at }) : T('{a} išsisuko nuo tavo smūgio.', { a: oppName() }))
          : (k === 'hit' ? T('{a} pataikė tau {z}. −{d}', { a: oppName(), z: at, d: d }) : k === 'crit' ? T('{a} itin stipriai pataikė {z}! −{d}', { a: oppName(), z: at, d: d }) : k === 'block' ? T('Tu užblokavai smūgį {z}!', { z: at }) : T('Tu išsisukai nuo smūgio!')));
        for (const f of my) { await nap(hold(350)); if (!M) return; combo(f); }
        await nap(stay + 60); if (!M) return;
      }
      for (const x of back) {   // užblokavęs iškart atsako
        const y = other(x), go = act(y, 'punch', { to: host(x), hold: hold(480) }); await nap(go.hit); if (!M) return;
        act(x, 'hit', { hold: hold(480) }); A.mark(host(x), 'krutine', 'hit', go.end - go.hit); tag(x, '<b>−' + l.back[x] + '</b><span>' + T('Atsakas') + '</span>', 'hit', go.end - go.hit); this.hit(x, l.back[x]);
        this.say(y === side ? T('Užblokavai ir iškart atsakei! −{d}', { d: l.back[x] }) : T('{a} užblokavo ir iškart atsakė. −{d}', { a: oppName(), d: l.back[x] })); await nap(hold(500)); if (!M) return;
      }
      for (const f of endFx) { combo(f); this.say(C.combos[f.f][0] + '! ' + C.combos[f.f][1]); await nap(hold(900)); if (!M) return; }
      HP.a = s.hp.a; HP.b = s.hp.b; this.bar('a'); this.bar('b'); await nap(hold(320)); if (M) $('.kv-last').classList.remove('old');
    },
    lay(W, H, ended) {
      const wide = W > 600, small = !wide && H < 700; box().classList.toggle('low', small); const t = rel('.gl-top', 'bottom'), low = ended ? endTop() : rel('.kv', 'top'), gy = low - (wide ? 18 : 6), mh = wide || ended ? 0 : small ? 44 : 50, lab = wide ? 92 : small ? 32 : 54;   // užrašas rodomas, kai „praėjęs ėjimas“ paslėptas
      const big = H > 1000 ? 720 : 540, k = Math.max(90, Math.min((gy - t - mh - lab) / .80, wide ? W / 2 - 40 : W * .64, big));
      // viduryje, tarp galvų, turi tilpti sakinys ir praėjęs ėjimas (jei kovotojai žemiau - stovi arčiau)
      const under = !wide || gy - k * .80 > t + 130, mw = wide ? (under ? 460 : Math.min(460, W * .40)) : W - 16, gap = under ? -k * .03 : Math.max(16, mw / 2 + 24 - k * .42), x = Math.max(wide ? 8 : -k * .06, W / 2 - gap - k);
      const p = wide ? Math.max(84, Math.min(130, k * .25)) : k * .30;
      return { '--gy': gy, '--k': k, '--x': x, '--p': p, '--px': wide ? Math.max(4, x - p * .55) : 0, '--mt': t + (wide ? 14 : 6), '--mw': Math.min(mw, W - 16), low: wide ? 0 : low };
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
  const grid = b => Array.isArray(b) ? b : Array.from({ length: 6 }, (_, r) => b.slice(r * 7, r * 7 + 7).split('').map(Number));
  const landing = (b, c) => { for (let r = 5; r >= 0; r--) if (!b[r][c]) return r; return -1; };
  R.keturi = {
    cur: null, n: 0,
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
      const old = this.cur; this.cur = b = grid(b).map(r => r.slice());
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
        el.querySelectorAll('.kt-g, .gh').forEach(g => g.remove()); if (wall === c) el.insertAdjacentHTML('beforeend', '<span class="kt-g">' + A.pet('puppy') + '</span>');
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
          A.petAct(host(z.s).querySelector('.gl-p'), 'cast'); tag(z.s, L.sign(C.pets[z.fx.pet]) + '<b>' + esc(d[0]) + '</b>', 'fx', 2100); this.say(mine ? txt[0] : txt[1] || txt[0]); await nap(420); if (!M) return;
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
      sel = ps === 'foxcub' || ps === 'tanuki' ? { mode: 'cell', want: 'op', say: T('Pasirink priešininko žetoną.') } : ps === 'pandacub' ? { mode: 'cell', want: 'my', say: T('Pasirink savo žetoną.') } : ps === 'kitten' ? { mode: 'col2', say: T('Pasirink pirmą stulpelį.') } : { mode: 'col', say: T('Pasirink stulpelį.') }; draw();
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
        const area = (W - bw) / 2 - 28, p = Math.max(96, Math.min(big ? 210 : 150, area * .40)), k = Math.min(area * .86, (gy - t) * .9, big ? 560 : 350), span = k * .74 + p * .72, x = Math.max(0, (area - span) / 2 + 12 - k * .06);
        return { '--c': c, '--bt': bt, '--gy': gy, '--k': k, '--p': p, '--x': x, '--px': x + k * .62, '--sy': gy + 14, '--fy': gy + 14, '--bw': bw };
      }
      const sh = 40, c = Math.min((W - 16 - 2 * pad - 4) / 7, (H - t - sh - fh - 28 - (H > 900 ? 220 : 96) - 2 * pad) / 6, 96), bh = c * 6 + 2 * pad + 4, bt = t + 8, sy = bt + bh + 6, room = H - sy - (ended ? eh : sh + fh) - 24, tight = room < 64, k = Math.max(72, Math.min(room / .86, W * .36, 300)), p = k * (W > 500 ? .48 : .58); box().classList.toggle('tight', tight);
      const gy = sy + (ended ? 0 : sh) + Math.max(k * .80, room - 8) , x = Math.max(0, W * .25 - (k * .74 + p * .7) / 2 - k * .08);
      return { '--c': c, '--bt': bt, '--gy': gy, '--k': k, '--p': p, '--x': x, '--px': x + k * .62, '--sy': sy, '--fy': gy + 10, '--bw': W - 16 };
    }
  };

  // ---------- Kortų dvikova ----------
  const typ = k => C.types[C.cards[k][1]], acc = t => C.types[t].acc || C.types[t].n, beatsTxt = t => T('{a} įveikia {b}', { a: C.types[t].n, b: acc(C.types[t].beats) });
  const CHAIN = T('Grandinė: +1, jei tavo praeita korta įveikia šią.');
  R.kortos = {
    timed: true,
    tut: [{ el: '.kd-hand', t: T('Pasirink kortą. Priešininkas jos nemato.'), on: 'card' }, { el: '.kd-ring', t: T('Žiūrėk, ką tavo korta įveikia. Už tai gauni +2.') }, { el: '.kd-bar', t: T('Spausk „Pirmyn!“ Laimi didesnis skaičius.'), on: 'put' }, { el: '.gl-top', t: T('Kas pirmas surinks tris taškus, laimi.') }, { el: '.kd-hand', t: CHAIN }],
    waits: () => !st().bot && M.status === 'active',
    mine: () => !st().picks[side],
    html: () => '<div class="kd-g"><aside class="kd-ring"><h3>' + T('Kas ką įveikia') + '</h3><div></div></aside><div class="kd-mid"><div class="my"></div><div class="kd-vs"></div><div class="op"></div></div><aside class="kd-left"></aside><div class="kd-eq"></div>' +
      '<div class="kd-bar"><p class="kd-say gl-say" role="status"></p><button type="button" class="dl-b pri" data-put>' + T('Pirmyn!') + '</button></div><div class="kd-hand"></div></div>',
    ready() {
      [side, opp].forEach(x => { const s = st().sides[x]; $('.gl-s.' + cls(x)).innerHTML = '<div class="gl-n"><b>' + esc(x === side ? T('Tu') : s.name) + '</b></div><span class="kd-pts"></span>'; });
      // Ką korta įveikia, matyti vos užvedus ar pasiekus klaviatūra
      const h = $('.kd-hand'), over = e => { const b = e.target.closest('[data-play]'); if (b && !b.disabled) this.ring(b.dataset.play); };
      h.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') over(e); }); h.addEventListener('pointerleave', () => M && this.ring(sel)); h.addEventListener('focusin', over);
    },
    ring(k) {
      const on = k && C.cards[k] ? C.cards[k][1] : '', row = $('.kd-g').classList.contains('tel'), key = on + row; if (this.rk === key && $('.kd-ring .rg')) return; this.rk = key; $('.kd-ring > div').innerHTML = L.ringHtml ? L.ringHtml({ on: on, row: row }) : '';
    },
    /** Iš ko susideda kortos suma: skaičius, tipas, sąlyga, grandinė */
    parts(x, l) { const k = l[x], a = [[C.cards[k][2], T('korta')]]; l.why[x].forEach(w => a.push(w === 'beat' ? [2, beatsTxt(C.cards[k][1])] : w === 'rule' ? [2, T('sąlyga')] : [1, T('grandinė')])); return a; },
    eq(l, n) {
      const el = $('.kd-eq'); if (!l) { el.innerHTML = '<p><b>' + T('Laimi didesnis skaičius.') + '</b></p><p>' + T('+2, jei tavo ženklas įveikia jo ženklą. +2, jei galioja kortos sąlyga.') + '</p><p class="ch1">' + this.chain() + '</p>'; return; }
      el.innerHTML = [side, opp].map(x => { const p = this.parts(x, l), all = n == null; return '<div class="kd-r ' + cls(x) + (all && l.w === x ? ' win' : '') + '"><b class="nm">' + esc(x === side ? T('Tu') : st().sides[x].name) + '</b><span class="kd-p">' + p.map((q, i) => '<span class="' + (all || i <= n ? '' : 'nx') + '">' + (i ? '<i>+</i>' : '') + '<em><b>' + q[0] + '</b><small>' + esc(q[1]) + '</small></em></span>').join('') + '</span><span class="tot' + (all || n >= p.length ? '' : ' nx') + '"><i>=</i><b>' + l.n[x] + '</b></span></div>'; }).join('');
    },
    chain: () => CHAIN,
    card: (k, o) => '<span class="kd-k">' + L.cardHtml(k, o) + '</span>',
    table(l, flip) {
      const back = '<span class="kd-k"><span class="kc back"><b>?</b></span></span>', none = '<span class="kd-k"><span class="kc no"></span></span>', s = st();
      const put = (x, k) => { $('.kd-mid .' + cls(x)).innerHTML = k === 1 ? back : k ? this.card(k, { cls: l && l.w === x && !flip ? 'win' : '' }) : none; };
      if (l) { put(side, l[side]); put(opp, flip === 1 ? 1 : l[opp]); if (flip === 2) $('.kd-mid .op .kd-k').classList.add('flip'); } else { put(side, s.picks[side]); put(opp, s.picks[opp] ? 1 : 0); }
      $('.kd-vs').innerHTML = l && !flip ? '<b class="sum' + (l.w === side ? ' win' : '') + '">' + l.n[side] + '</b><i>:</i><b class="sum' + (l.w === opp ? ' win' : '') + '">' + l.n[opp] + '</b>' : '<i>' + T('prieš') + '</i>';
    },
    say(t) { $('.kd-say').innerHTML = t; },
    /** Ar sąlyga šiuo metu jau galioja (žinoma dar neatvertus kortų): praeitas raundas ar lygus rezultatas, grandinė */
    now(k) { const s = st(), t = C.cards[k][1], u = s.used[side], p = u.length ? C.cards[u[u.length - 1]][1] : ''; return { rule: t === 'ugnis' ? s.prev === side : t === 'vanduo' ? s.prev === opp : t === 'zaibas' ? s.round > 1 && s.pts.a === s.pts.b : false, chain: !!p && C.types[p].beats === t }; },
    draw() {
      const s = st(), live = M.status === 'active', my = live && !s.picks[side], l = s.last; if (sel && (!my || s.used[side].indexOf(sel) >= 0)) sel = null;
      $('.gl-mid').textContent = T('{n} raundas iš 5', { n: Math.min(5, s.round) });
      [side, opp].forEach(x => { $('.gl-s.' + cls(x) + ' .kd-pts').innerHTML = [0, 1, 2].map(i => '<i class="' + (i < s.pts[x] ? 'on' : '') + '"></i>').join(''); });
      if (s.picks[side]) { this.table(null); this.eq(null); } else { this.table(l); this.eq(l); }
      const ut = s.used[opp].map(k => C.cards[k][1]), un = s.used[opp].map(k => C.cards[k][2]), off = (a, v) => a.indexOf(v) >= 0 ? ' class="kd-x"' : '';
      $('.kd-left').innerHTML = '<h3>' + T('Priešininkui liko') + '</h3><p>' + L.TYPES.map(t => '<span' + off(ut, t) + '>' + L.sign(t) + '</span>').join('') + '</p><p>' + [1, 2, 3, 4, 5].map(n => '<span' + off(un, n) + '>' + n + '</span>').join('') + '</p><small>' + this.chain() + '</small>';
      const h = $('.kd-hand'), deck = me().deck; if (h.dataset.deck !== deck.join()) { h.dataset.deck = deck.join(); h.innerHTML = deck.map(k => '<button type="button" data-play="' + k + '">' + L.cardHtml(k) + '<em class="kd-ch">+1 ' + T('grandinė') + '</em></button>').join(''); }
      h.querySelectorAll('[data-play]').forEach(b => { const k = b.dataset.play, u = s.used[side].indexOf(k) >= 0 || s.picks[side] === k, n = this.now(k); b.disabled = !my || u; b.className = (u ? 'used' : '') + (sel === k ? ' on' : '') + (my && !u && n.rule ? ' ok' : '') + (my && !u && n.chain ? ' cha' : ''); b.setAttribute('aria-pressed', sel === k); });
      h.classList.toggle('off', !my); $('[data-put]').disabled = !my || !sel; this.rk = ''; this.ring(sel);
      if (!live) return this.say(''); if (!my) return this.say(T('Laukiame priešininko…'));
      if (sel) { const t = C.cards[sel][1], x = Object.keys(C.types).find(q => C.types[q].beats === t); return this.say('<span class="wd">' + esc(beatsTxt(t) + '. ' + beatsTxt(x) + '.') + '</span><span class="nr"><b>+2</b>, ' + esc(C.types[t].rule) + '</span>'); }
      this.say(esc(l && s.pot > 1 ? T('Lygu! Dabar raundas vertas {n} taškų.', { n: s.pot }) : T('Pasirink kortą.')));
    },
    late() { sel = sel || rnd(me().deck.filter(k => st().used[side].indexOf(k) < 0)); draw(); this.go(); },
    go() { const k = sel; if (!k) return; $('.kd-hand').classList.add('off'); $('[data-play="' + k + '"]').className = 'used'; $('[data-put]').disabled = true; this.table({ [side]: k, [opp]: k, n: {}, w: '' }, 1); this.eq(null); return send({ action: 'card', card: k, n: st().round }); },
    /** Raundas: atverčiama priešininko korta, sudedami priedai, pažymimas laimėtojas. Rezultatas lieka iki kitos kortos */
    async show(now) {
      const s = st(), l = s.last; sel = null; if (!now || !l || s.picks[side] || (s.end && s.end.forfeit) || (this.sr === M.id + '/' + l.round)) return; this.sr = M.id + '/' + l.round;
      $('.kd-hand').classList.add('off'); $('[data-put]').disabled = true; $('.gl-mid').textContent = T('{n} raundas iš 5', { n: l.round }); this.say(esc(note || T('Atverčiame!'))); this.table(l, 1); this.eq(l, -1); await nap(note ? 900 : 500); if (!M) return;
      this.table(l, 2); await nap(450); if (!M) return; const max = Math.max(this.parts('a', l).length, this.parts('b', l).length);
      for (let i = 0; i <= max; i++) { this.eq(l, i); await nap(i < max ? 420 : 250); if (!M) return; }
      this.table(l); this.eq(l); if (l.w) { act(l.w, 'punch', { hold: 900 }); setTimeout(() => M && act(other(l.w), 'hit', { hold: 700 }), 250); }
      [side, opp].forEach(x => { $('.gl-s.' + cls(x) + ' .kd-pts').innerHTML = [0, 1, 2].map(i => '<i class="' + (i < s.pts[x] ? 'on' : '') + '"></i>').join(''); });
      this.say(esc(!l.w ? T('Lygu! Dabar raundas vertas {n} taškų.', { n: s.pot }) : (l.w === side ? T('Laimėjai raundą.') : T('Priešininkas laimėjo raundą.')) + ' ' + T('Taškai: +{n}', { n: l.pot }).replace(/ (?=\+)/, '\u00a0'))); await nap(2500);
    },
    lay(W, H, ended) {
      const b = box(), g = $('.kd-g'), t = rel('.gl-top', 'bottom'), side3 = W >= 1000, tab = !side3 && W > 600, big = innerHeight >= 1000 && innerWidth >= 1900, gap = side3 || tab ? 12 : 6, eq = big ? 140 : side3 || tab ? 116 : 84, bar = big ? 64 : side3 || tab ? 52 : 50, foot = side3 || tab ? 14 : 8;
      const hb = tall('.gl-end'); let kw, kh, tw, low = false, v = {};
      if (side3) { kw = Math.max(96, Math.min((H - t - eq - bar - foot - gap * 4) / 3, big ? 210 : 150)); kh = kw * 1.5; tw = kw; }
      else if (tab) { kw = Math.min(140, (W - 24 - 4 * 10) / 5); kh = kw * 1.5; tw = 122; }
      else {
        const room = H - t - eq - bar - foot - 30 - 30 - gap * 6; kw = (W - 16 - 2 * 8) / 3; low = room < 2 * 126 + 8 + 92; if (low) { kw = (W - 16 - 4 * 6) / 5; kh = kw * 1.34; tw = Math.max(58, Math.min(96, (room - kh) / 1.24)); }
        else { kh = Math.min(kw * 1.42, (room - 8 - 100) / 2); tw = Math.min(100, (room - 8 - 2 * kh) / 1.24); }
      }
      g.classList.toggle('side', side3); g.classList.toggle('tab', tab); g.classList.toggle('low', low); g.classList.toggle('tel', !side3 && !tab); this.ring(sel);
      const sw = 236, col = Math.min(1100, W - 24), edge = (W - col) / 2; let gy, k, x;
      if (side3) { const pan = Math.max(rel('.kd-ring', 'bottom'), rel('.kd-left', 'bottom')); gy = ended ? H - hb - 34 : H - 34; if (!ended) gy = Math.max(gy, pan + 100); const free = ended ? W / 2 - 230 : W / 2 - (5 * kw + 40) / 2; k = Math.max(90, Math.min((gy - pan - 10) / .80, (free - 16) / .90, big ? 520 : 360)); x = Math.max(k * .05, (free - 10 - k * .82) / 2); }
      else if (tab) { const top = rel('.kd-bar', 'bottom'), end = H - foot - (ended ? hb : kh); gy = end - 20; k = Math.max(90, Math.min((gy - top - 8) / .80, W * .42)); x = W * .25 - k * .48; }
      else { const top = rel('.kd-eq', 'bottom'), end = H - hb - 14; gy = ended ? end - 8 : H - kh; k = ended ? Math.min((gy - top - 12) / .80, W * .5) : 0; b.classList.toggle('tight', k < 80); x = W * .25 - k * .47; }
      v = { '--kw': kw, '--kh': kh, '--tw': tw, '--gy': gy, '--k': k, '--x': x, '--gt': t + (side3 || tab ? 14 : 6), '--gf': foot }; return v;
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
    if (d.g === 'how') return L.coach(M.game, R[M.game].tut.map(x => ({ el: x.el, t: x.t })));
    if (d.re) { t.closest('details').open = false; tag(side, esc(d.re), 'em', 1700); return L.api({ action: 'react', match: M.id, e: d.re }); }
    if (busy || anim) return;
    if (d.att || d.def) { if (d.att) pick.att = d.att; else pick.def = d.def; L.emit(d.att ? 'att' : 'def'); return draw(); }
    if ('ki' in d) { pick.ki = !pick.ki; return draw(); }
    if ('go' in d) { L.emit('go'); return R.kova.go(); }
    if ('pet' in d) return R.keturi.pet();
    if (d.play) { if (sel === d.play && t.matches('.on')) { L.emit('put'); return R.kortos.go(); } sel = d.play; L.emit('card'); return draw(); }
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
