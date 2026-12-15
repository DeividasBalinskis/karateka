/* Trys Dojo žaidimai tame pačiame lange (game-langas.js): karate kova, „Keturi iš eilės“ su gyvūnėliu, kortų dvikova.
   Viską skaičiuoja serveris (app/game_types.php, app/game_duels.php); čia - tik vaizdas, pasirinkimai ir paaiškinimas, kas suveikė. */
(function () {
  'use strict';
  const L = window.DL; if (!L) return;
  const { T, esc, C, G, A } = L, root = L.root, box = () => root.querySelector('.dl-game');
  let M = null, side = 'a', opp = 'b', poll = 0, busy = false, seen = 0, shown = '', pick = {}, sel = null, waitT = 0;
  const $ = s => box().querySelector(s), st = () => M.state, me = () => st().sides[side], op = () => st().sides[opp];
  const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, still ? Math.min(ms, 60) : ms));

  // ---------- Pradėti, tęsti, baigti ----------
  L.start = (game, level) => { if (busy) return; busy = true; L.api({ action: 'bot', game: game, level: level }).then(d => { busy = false; if (d.ok) L.play(d.id); }); };
  L.play = function (id) {
    clearTimeout(poll); M = null; shown = ''; seen = 0; pick = {}; sel = null; root.classList.add('in-game'); L.close(); root.querySelector('.dl-over').hidden = true;
    history.replaceState(null, '', G.urls.dojo + (G.urls.dojo.indexOf('?') < 0 ? '?' : '&') + 'm=' + id); box().hidden = false; box().innerHTML = '<p class="gl-wait">' + T('Kraunama…') + '</p>'; load(id);
  };
  function leave() { clearTimeout(poll); M = null; root.classList.remove('in-game'); box().hidden = true; box().innerHTML = ''; history.replaceState(null, '', G.urls.dojo); L.api({ hero: 1 }).then(L.home); L.home(); }
  function load(id) { clearTimeout(poll); L.api({ match: id || M.id }).then(d => { if (d.ok) apply(d.match); else if (!M) leave(); else poll = setTimeout(load, 3000); }); }
  const send = data => { if (busy) return Promise.resolve(); busy = true; return L.api(Object.assign({ match: M.id }, data)).then(d => { busy = false; if (d.ok) return apply(d.match); sel = null; pick = {}; if (M) draw(); }); };
  function apply(m) {
    const first = !$('.gl-bar'); M = m; side = m.side || 'a'; opp = side === 'a' ? 'b' : 'a';
    if (m.status === 'invited') { box().innerHTML = '<div class="gl-wait"><p>' + T('Laukiame, kol draugas priims kvietimą…') + '</p><button type="button" class="dl-b" data-g="cancel">' + T('Atšaukti') + '</button></div>'; poll = setTimeout(load, 2500); return; }
    if (m.status === 'declined' || m.status === 'cancelled') { L.toast(T('Kvietimas nebegalioja.')); return leave(); }
    if (first) { frame(); if (m.status === 'active') coach(); }
    const s = m.state; (s.reactions || []).forEach(r => { if (r.t > seen) { if (seen && r.s !== side) pop(r.s, r.e, 'em'); seen = r.t; } });
    if (!seen) seen = 1;
    const key = JSON.stringify([s.turn, s.round, s.board, s.last, s.end, s.sides.a.left, s.sides.b.left]); const p = key !== shown ? R[m.game].show(shown === '' ? null : 1) : null; shown = key;
    Promise.resolve(p).then(() => { if (!M || M !== m) return; draw(); if (m.status === 'done') return finish(); if (R[m.game].waits()) poll = setTimeout(load, 1500); });
  }
  const coach = () => { if (!L.seen(M.game)) setTimeout(() => M && L.coach(M.game, R[M.game].tut), 500); };
  const draw = () => R[M.game].draw();
  function who(x, extra) { const s = st().sides[x]; return '<div class="gl-who ' + (x === side ? 'my' : 'op') + '"><b>' + esc(x === side ? T('Tu') : s.name) + '</b>' + (extra || '') + '</div>'; }
  function frame() {
    const bot = st().bot;
    box().className = 'dl-game g-' + M.game;
    box().innerHTML = '<div class="gl-bar"><button type="button" class="dl-b" data-g="quit">' + (M.status === 'done' ? T('Į Dojo') : T('Baigti')) + '</button><span class="gl-mid"></span><button type="button" class="dl-b" data-g="how" aria-label="' + T('Kaip žaisti') + '">?</button></div>' +
      '<div class="gl-a">' + L.heroPic(me().art) + '</div><div class="gl-b">' + L.heroPic(op().art) + '</div>' + R[M.game].html() + (bot ? '' : '<details class="gl-re"><summary aria-label="' + T('Parodyk draugui') + '">' + G.reactions[0] + '</summary><div>' + G.reactions.slice(0, 5).map(e => '<button type="button" data-re="' + e + '">' + e + '</button>').join('') + '</div></details>');
  }
  function pop(x, txt, cls) { const h = $(x === side ? '.gl-a' : '.gl-b'); if (!h) return; const p = document.createElement('div'); p.className = 'gl-pop ' + (cls || ''); p.innerHTML = cls === 'em' ? esc(txt) : txt; h.appendChild(p); setTimeout(() => p.remove(), 1700); }
  const lunge = (x, kick) => { const h = $(x === side ? '.gl-a' : '.gl-b'); if (h) { h.classList.toggle('kick', !!kick); h.classList.add('lunge'); setTimeout(() => h.classList.remove('lunge'), 900); } };
  function finish() {
    if ($('.gl-end')) return; $('[data-g=quit]').textContent = T('Į Dojo'); const say = $('.kv-say, .kt-say, .kd-say'); if (say) say.textContent = ''; const w = M.winner, win = w === (side === 'a' ? 1 : 2), bot = st().bot, e = document.createElement('div'); e.className = 'gl-end ' + (win ? 'win' : '');
    L.api({ hero: 1 }).then(() => {
      if (!M) return; const g = L.hero().gt.week, n = (L.hero().boxes || []).length;
      e.innerHTML = '<h2 tabindex="-1">' + (win ? T('Laimėjai!') : w === 0 ? T('Lygiosios!') : T('Šįkart laimėjo kitas.')) + '</h2><p>' + (g[0] >= g[1] ? T('Savaitės dovana uždirbta.') : T('Iki savaitės dovanos liko žaidimų: {n}', { n: g[1] - g[0] })) + '</p><div class="gf-b">' + (bot ? '<button type="button" class="dl-b pri" data-g="again">' + T('Dar kartą') + '</button>' : '') + '<button type="button" class="dl-b" data-g="leave">' + (n ? T('Į Dojo, ten dovana') : T('Į Dojo')) + '</button></div>';
      box().classList.add('ended'); box().appendChild(e); e.querySelector('h2').focus({ preventScroll: true });
    });
  }

  // ---------- Karate kova (kaip combats: smūgis į vieną vietą, blokas dengia dvi, tada „Pirmyn!“) ----------
  const HP = {}, R = {}, F = G.fight, ZN = Object.keys(F.zones);
  // Žmogutis: pažymėtos vietos - ryškios
  const PART = { galva: '<circle cx="12" cy="5" r="3.600"/>', krutine: '<path d="M5.500 10h13l-1 5h-11z"/>', pilvas: '<path d="M7 16h10l-.8 4.500H7.800z"/>', kojos: '<path d="M7.600 21.500h3.900L10.500 31H6.500zM12.500 21.500h3.900L17.500 31h-4z"/>' };
  const body = on => '<svg class="zm" viewBox="0 0 24 32" aria-hidden="true">' + ZN.map(z => '<g class="' + (on.indexOf(z) >= 0 ? 'on' : '') + '">' + PART[z] + '</g>').join('') + '</svg>';
  const low = t => t.charAt(0).toLowerCase() + t.slice(1);
  const dots = n => '<span class="kd">' + Array.from({ length: F.kiai }, (_, i) => '<i class="' + (i < n ? 'on' : '') + '"></i>').join('') + '</span>';
  R.kova = {
    tut: [{ el: '.kv-att', t: T('Pasirink, kur smūgiuosi.'), on: 'att' }, { el: '.kv-def', t: T('Pasirink, ką saugosi. Blokas dengia dvi vietas.'), on: 'def' }, { el: '.kv-ki', t: T('Tris kartus pataikyk ar užblokuok, ir galėsi sušukti Kiai. Toks smūgis stipresnis.') }, { el: '.gl-hp', t: T('Laimi tas, kam lieka gyvybių.') }, { el: '.kv-go', t: T('Spausk „Pirmyn!“ Abu smūgiuosite vienu metu.'), on: 'go' }],
    waits: () => !st().bot && M.status === 'active',
    html: () => '<div class="gl-hp"><div class="my"></div><div class="op"></div></div><div class="kv"><div class="kv-att" role="group" aria-label="' + T('Smūgiuoju') + '"></div><div class="kv-c"><button type="button" class="kv-ki" data-ki></button><button type="button" class="dl-b pri kv-go" data-go>' + T('Pirmyn!') + '</button></div><div class="kv-def" role="group" aria-label="' + T('Saugau') + '"></div></div><p class="kv-say" role="status"></p><ol class="kv-log" aria-label="' + T('Kovos eiga') + '"></ol>',
    hp(x) {
      const s = st().sides[x], v = HP[x] == null ? st().hp[x] : HP[x], p = Math.max(0, 100 * v / st().max[x]);
      return '<div class="gl-who ' + (x === side ? 'my' : 'op') + '"><span><b>' + esc(x === side ? T('Tu') : s.name) + '</b><b class="hv">' + v + '</b></span><span class="hp' + (p < 30 ? ' low' : '') + '"><i style="width:' + p + '%"></i></span><span class="gr">' +
        (s.on || []).map(k => C.items[k] ? '<span title="' + esc(C.items[k][2] + '. ' + C.types[C.items[k][1]].say) + '">' + L.itemImg(k) + '</span>' : '').join('') + (st().ki[x] ? dots(st().ki[x]) : '') + '</span></div>';
    },
    bars() { $('.gl-hp .my').innerHTML = this.hp(side); $('.gl-hp .op').innerHTML = this.hp(opp); },
    log() {
      const by = {}; st().log.forEach(l => { (by[l.n] = by[l.n] || []).push(l); });
      $('.kv-log').innerHTML = Object.keys(by).sort((a, b) => b - a).map(n => '<li><b>' + n + '</b><div>' + by[n].map(l => '<p class="k-' + l.k + ' ' + (l.s === side ? 'my' : 'op') + '">' + esc(l.t) + (l.d ? ' <b>−' + l.d + '</b>' : '') + (l.hp && l.d ? ' <small>[' + l.hp[0] + '/' + l.hp[1] + ']</small>' : '') + '</p>').join('') + '</div></li>').join('');
    },
    draw() {
      HP.a = st().hp.a; HP.b = st().hp.b; this.bars(); this.log(); const my = M.status === 'active' && !st().picks[side], ki = st().ki[side], off = my ? '' : ' disabled';
      $('.gl-mid').textContent = T('{n} ėjimas', { n: Math.min(F.turns, st().turn) });
      $('.kv-att').innerHTML = '<h3>' + T('Smūgiuoju') + '</h3>' + Object.keys(F.att).map(k => '<button type="button" data-att="' + k + '" aria-pressed="' + (pick.att === k) + '"' + off + '>' + body([F.att[k].z]) + '<span><b>' + esc(F.zones[F.att[k].z]) + '</b><small>' + esc(F.att[k].n) + '</small></span></button>').join('');
      $('.kv-def').innerHTML = '<h3>' + T('Saugau') + '</h3>' + Object.keys(F.def).map(k => { const z = F.def[k]; return '<button type="button" data-def="' + k + '" aria-pressed="' + (pick.def === k) + '"' + off + '>' + body(z) + '<span><b>' + esc(F.zones[z[0]]) + '</b><b>' + T('ir') + ' ' + esc(low(F.zones[z[1]])) + '</b></span></button>'; }).join('');
      const kb = $('.kv-ki'); kb.disabled = !my || ki < F.kiai; kb.setAttribute('aria-pressed', !!pick.ki); kb.innerHTML = '<b>Kiai!</b>' + dots(ki); kb.title = T('Tris kartus pataikyk ar užblokuok, ir galėsi sušukti Kiai. Toks smūgis stipresnis.');
      $('.kv-go').disabled = !my || !pick.att || !pick.def;
      $('.kv').classList.toggle('off', !my); if (M.status === 'active') $('.kv-say').textContent = my ? (!pick.att && !pick.def ? (st().turn === 1 ? T('Pasirink smūgį ir bloką.') : $('.kv-say').textContent || T('Pasirink smūgį ir bloką.')) : !pick.def ? T('Dabar blokas.') : !pick.att ? T('Dabar smūgis.') : T('Spausk „Pirmyn!“')) : T('Laukiame priešininko…');
    },
    async show(anim) {
      const l = st().last; pick = {}; if (!anim || !l) return;
      HP.a = HP.a == null ? st().hp.a : HP.a; HP.b = HP.b == null ? st().hp.b : HP.b; $('.kv').classList.add('off'); const hurt = k => k === 'hit' || k === 'crit';
      if (l[side].ki || l[opp].ki) { for (const x of ['a', 'b']) if (l[x].ki) pop(x, 'Kiai!', 'kiai'); await wait(650); if (!M) return; }
      for (const x of ['a', 'b']) lunge(x, l[x] && ['maegeri', 'barai'].indexOf(l[x].att) >= 0); await wait(380); if (!M) return;
      for (const [x, y] of [[side, opp], [opp, side]]) { const k = l.kind[x], d = l.blow[x]; pop(y, hurt(k) ? '−' + d + (k === 'crit' ? '!' : '') : k === 'block' ? T('Blokas!') : T('Išsisuko!'), k); }
      const mk = l.kind[side], ok = l.kind[opp];
      $('.kv-say').textContent = (mk === 'hit' ? T('Pataikei!') : mk === 'crit' ? T('Itin stiprus smūgis!') : mk === 'block' ? T('Tavo smūgį užblokavo.') : T('Priešininkas išsisuko.')) + ' ' + (hurt(ok) ? T('Jis pataikė') + ' ' + F.at[F.att[l[opp].att].z] + '.' : ok === 'block' ? T('Tu užblokavai!') : T('Tu išsisukai!'));
      await wait(800);
      for (const x of [side, opp]) if (l.back[x]) { if (!M) return; pop(x === side ? opp : side, '<b>' + T('Atsakas!') + '</b>', 'fx'); lunge(x === side ? opp : side); await wait(300); pop(x, '−' + l.back[x], 'hit'); await wait(600); }
      for (const f of l.fx || []) { if (!M) return; pop(f.s, f.f.split('+').map(t => L.sign(t)).join('') + '<b>' + esc(C.combos[f.f][0]) + '</b>', 'fx'); await wait(750); }
      if (!M) return; HP.a = st().hp.a; HP.b = st().hp.b; this.bars(); await wait(450);
    }
  };

  // ---------- Keturi iš eilės ----------
  R.keturi = {
    tut: [{ el: '.kt-b', t: T('Paspausk stulpelį. Įkris tavo žetonas.') }, { el: '.kt-b', t: T('Sudėk keturis iš eilės: gulsčiai, stačiai, įstrižai.') }, { el: '.kt-pet', t: T('Gyvūnėlis padės, kai paspausi.') }],
    waits: () => M.status === 'active' && st().turn !== side,
    html: () => '<div class="kt"><div class="kt-b"></div></div><div class="kt-side"><p class="kt-say" role="status"></p><div class="kt-pw"></div></div><div class="gl-hp"><div class="my"></div><div class="op"></div></div>',
    draw() {
      const s = st(), my = M.status === 'active' && s.turn === side, p = side === 'a' ? 1 : 2, line = {}; (s.line || []).forEach(q => { line[q] = 1; });
      const wall = s.wall ? s.wall.col : -1, ps = me().pet, left = me().left;
      let h = '';
      for (let c = 0; c < 7; c++) {
        h += '<div class="kt-c' + (wall === c ? ' wall' : '') + (s.hint && s.hint.col === c ? ' hint' : '') + (sel && sel.c === c ? ' sel' : '') + '" data-col="' + c + '" ' + (my ? 'role="button" tabindex="0" ' : '') + 'aria-label="' + T('{n} stulpelis', { n: c + 1 }) + '">';
        for (let r = 0; r < 6; r++) {
          const v = s.board[r][c], t = sel && sel.mode === 'cell' && ((sel.want === 'op' && v === 3 - p && (!sel.t || Math.max(Math.abs(sel.t[0] - r), Math.abs(sel.t[1] - c)) === 1)) || (sel.want === 'my' && v === p));
          h += '<i class="kt-x" data-r="' + r + '">' + (v ? '<u class="tk t' + v + (s.last && s.last[0] === r && s.last[1] === c ? ' new' : '') + (line[[r, c]] ? ' ln' : '') + (t ? ' tgt' : '') + (sel && sel.t && sel.t[0] === r && sel.t[1] === c ? ' pk' : '') + '" style="--r:' + r + '"></u>' : '') + '</i>';
        }
        h += (wall === c ? '<span class="kt-g">' + A.pet('puppy') + '</span>' : '') + '</div>';
      }
      $('.kt-b').innerHTML = h;
      $('.gl-hp .my').innerHTML = who(side, '<span class="kt-t"><u class="tk t' + p + '"></u></span>'); $('.gl-hp .op').innerHTML = who(opp, '<span class="kt-t"><u class="tk t' + (3 - p) + '"></u>' + (op().left > 0 || op().again ? '<span class="pm">' + A.pet(op().pet) + '</span>' : '') + '</span>');
      const can = my && left > 0 && !s.two && !(ps === 'phoenix' && !s.canBack);
      $('.kt-pw').innerHTML = '<button type="button" class="kt-pet" data-pet' + (can ? '' : ' disabled') + ' aria-pressed="' + !!sel + '">' + A.pet(ps) + '<span><b>' + esc(C.petDo[ps][0]) + (left > 1 ? ' ×' + left : '') + '</b><small>' + (left > 0 ? esc(C.petDo[ps][1]) : T('Jau padėjo')) + '</small></span></button>';
      if (M.status === 'active') this.say(!my ? T('Priešininkas galvoja…') : sel ? sel.say : s.two === 2 ? T('Mesk pirmą žetoną.') : s.two === 1 ? T('Mesk antrą į kitą stulpelį.') : s.hint ? T('Pelėdžiukas siūlo pažymėtą stulpelį.') : T('Tavo ėjimas. Paspausk stulpelį.'));
    },
    say(t) { $('.kt-say').textContent = t; },
    async show(anim) { const f = st().fx; if (!anim || !f) return; pop(f.s, A.pet(f.pet) + '<b>' + esc(C.petDo[f.pet][0]) + '</b>', 'fx pet'); if (f.again) { await wait(900); pop(f.s, '<b>' + T('Galia lieka dar kartui!') + '</b>', 'fx'); } },
    pet() {
      const ps = me().pet; if (sel) { sel = null; return draw(); }
      if (['dragonling', 'bunny', 'owlet', 'phoenix', 'crab'].indexOf(ps) >= 0) return send({ action: 'move', mv: { pet: 1 } });
      sel = ps === 'foxcub' || ps === 'tanuki' ? { mode: 'cell', want: 'op', say: T('Pasirink priešininko žetoną.') } : ps === 'pandacub' ? { mode: 'cell', want: 'my', say: T('Pasirink savo žetoną.') } : ps === 'kitten' ? { mode: 'col2', say: T('Pasirink pirmą stulpelį.') } : { mode: 'col', say: T('Pasirink stulpelį.') }; draw();
    },
    tap(c, r) {
      const s = st(), p = side === 'a' ? 1 : 2, v = r >= 0 ? s.board[r][c] : 0; if (M.status !== 'active' || s.turn !== side || busy) return;
      const go = mv => { sel = null; send({ action: 'move', mv: mv }); };
      if (!sel) return go({ col: c });
      if (sel.mode === 'col') return go({ pet: 1, c: c });
      if (sel.mode === 'col2') { if (sel.c == null) { sel.c = c; sel.say = T('Dabar gretimą stulpelį.'); return draw(); } if (Math.abs(sel.c - c) !== 1) { sel.c = null; sel.say = T('Pasirink pirmą stulpelį.'); return draw(); } return go({ pet: 1, c: sel.c, c2: c }); }
      if (sel.want === 'op' && v === 3 - p) return go(sel.t ? { pet: 1, t: sel.t, t2: [r, c] } : { pet: 1, t: [r, c] });
      if (sel.want === 'my' && v === p) { sel.t = [r, c]; sel.want = 'op'; sel.say = T('Dabar gretimą priešininko žetoną.'); return draw(); }
      this.say(sel.say);
    }
  };

  // ---------- Kortų dvikova ----------
  R.kortos = {
    tut: [{ el: '.kd-hand', t: T('Pasirink kortą. Priešininkas jos nemato.'), on: 'card' }, { el: '.kd-mid', t: T('Laimi didesnis skaičius. Kortos gauna priedų.') }, { el: '.kd-pts', t: T('Kas pirmas surinks tris taškus, laimi.') }],
    waits: () => !st().bot && M.status === 'active',
    html: () => '<div class="kd-pts"></div><div class="kd-mid"><div class="my"></div><div class="op"></div><p class="kd-say" role="status"></p></div><div class="kd-left"></div><div class="kd-hand"></div>',
    why: (w, k) => w.map(x => '<li>' + (x === 'beat' ? '+2 ' + T('{a} įveikia {b}', { a: C.types[C.cards[k][1]].n, b: C.types[C.types[C.cards[k][1]].beats].n }) : x === 'rule' ? '+2 ' + esc(C.types[C.cards[k][1]].rule) : '+1 ' + T('grandinė')) + '</li>').join(''),
    table() {
      const s = st(), l = s.last, back = '<span class="kc back"></span>', mp = s.picks[side];
      const now = M.status === 'active' && (mp || this.fresh), c = x => now && !this.fresh ? (x === side ? L.cardHtml(mp) : back) : l ? L.cardHtml(l[x], { cls: l.w === x ? 'win' : '' }) + '<b class="sum">' + l.n[x] + '</b><ul>' + this.why(l.why[x], l[x]) + '</ul>' : back;
      $('.kd-mid .my').innerHTML = c(side); $('.kd-mid .op').innerHTML = c(opp);
    },
    draw() {
      const s = st(), my = M.status === 'active' && !s.picks[side], dots = x => '<span class="dt">' + [0, 1, 2].map(i => '<i class="' + (i < s.pts[x] ? 'on' : '') + '"></i>').join('') + '</span>';
      $('.gl-mid').textContent = T('{n} raundas iš 5', { n: Math.min(5, s.round) });
      $('.kd-pts').innerHTML = who(side, dots(side)) + who(opp, dots(opp)); this.fresh = false; this.table();
      const ut = s.used[opp].map(k => C.cards[k][1]), un = s.used[opp].map(k => C.cards[k][2]);
      $('.kd-left').innerHTML = '<small>' + T('Priešininkui liko') + '</small>' + L.TYPES.filter(t => ut.indexOf(t) < 0).map(t => L.sign(t)).join('') + '<b>' + [1, 2, 3, 4, 5].filter(n => un.indexOf(n) < 0).join(' ') + '</b>';
      $('.kd-hand').innerHTML = me().deck.map(k => { const u = s.used[side].indexOf(k) >= 0; return u ? '' : '<button type="button" data-play="' + k + '"' + (my ? '' : ' disabled') + ' class="' + (s.picks[side] === k ? 'on' : '') + '">' + L.cardHtml(k) + '</button>'; }).join('');
      if (M.status === 'active') $('.kd-say').textContent = !my ? T('Laukiame priešininko…') : s.pot > 1 ? T('Buvo lygu! Šis raundas vertas {n} taškų.', { n: s.pot }) : s.round === 1 ? T('Pasirink kortą.') : s.last.w === side ? T('Raundas tavo! Rinkis kitą kortą.') : T('Raundas priešininko. Rinkis kitą kortą.'); else $('.kd-say').textContent = '';
    },
    async show(anim) {
      const l = st().last; if (!anim || !l || (st().round === 1)) return; this.table(); lunge(l.w || 'a'); if (!l.w) lunge('b');
      $('.kd-say').textContent = l.w ? (l.w === side ? T('Raundas tavo!') : T('Raundas priešininko.')) : T('Lygu!'); $('.kd-hand').classList.add('off'); await wait(1500); if (M) $('.kd-hand').classList.remove('off');
    }
  };

  // ---------- Paspaudimai ----------
  root.addEventListener('click', function (e) {
    const t = e.target.closest('button,.kt-c'); if (!M || !t || !box().contains(t) || t.disabled) return; const d = t.dataset;
    if (d.g === 'leave') return leave();
    if (d.g === 'quit') { if (M.status !== 'active') return leave(); if (t.dataset.sure) return L.api({ action: 'forfeit', match: M.id }).then(leave); t.dataset.sure = 1; t.textContent = T('Tikrai baigti?'); return setTimeout(() => { if (t.isConnected) { delete t.dataset.sure; t.textContent = T('Baigti'); } }, 3000); }
    if (d.g === 'cancel') return L.api({ action: 'cancel', id: M.id }).then(leave);
    if (d.g === 'again') return L.start(M.game, st().bot);
    if (d.g === 'how') return L.coach(M.game, R[M.game].tut.map(x => ({ el: x.el, t: x.t })));
    if (d.re) { t.closest('details').open = false; pop(side, d.re, 'em'); return L.api({ action: 'react', match: M.id, e: d.re }); }
    if (busy) return;
    if (d.att || d.def) { if (d.att) pick.att = d.att; else pick.def = d.def; L.emit(d.att ? 'att' : 'def'); draw(); const f = $('[data-' + (d.att ? 'att="' + d.att : 'def="' + d.def) + '"]'); return f && f.focus({ preventScroll: true }); }
    if ('ki' in d) { pick.ki = !pick.ki; return draw(); }
    if ('go' in d) { const p = { att: pick.att, def: pick.def, ki: pick.ki ? 1 : 0 }; L.emit('go'); $('.kv').classList.add('off'); return send({ action: 'turn', pick: p }); }
    if ('pet' in d) return R.keturi.pet();
    if (d.play) { L.emit('card'); return send({ action: 'card', card: d.play }); }
    if (d.col != null) { const x = e.target.closest('.kt-x'); return R.keturi.tap(+d.col, x ? +x.dataset.r : -1); }
  });
  root.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.kt-c')) { e.preventDefault(); e.target.click(); } });
})();
