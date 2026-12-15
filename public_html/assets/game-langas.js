/* Dojo langas (tušo stilius, „5 tipų“ sistema): visas ekranas - tavo dojo, meniu plaukia virš jo, fonas tas pats kaip svetainėje.
   Čia: pagrindinis vaizdas, kuprinė, kortos, gyvūnėliai, kovotojai, lyderiai, dovanos, trumpas mokymas. Patys žaidimai - game-dvikovos.js.
   Duomenys: window.GAME (app/game_ui.php game_window_html), veiksmai - zaidimas.php. */
(function () {
  'use strict';
  const G = window.GAME, root = document.getElementById('dl');
  if (!G || !root) return;
  const A = window.GameArt, T = window.tr || (s => s), C = G.gt;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = s => root.querySelector(s), TYPES = Object.keys(C.types), SLOTS = Object.keys(C.slots);
  const L = window.DL = { G, C, T, esc, $, root, A, TYPES, hooks: {} };
  let H = G.hero, sheet = '', view = {}, invites = [];

  // ---------- Bendra ----------
  L.hero = () => H;
  L.api = data => {
    const post = !!data.action, u = G.api + (post ? '' : '?' + Object.keys(data).map(k => k + '=' + encodeURIComponent(data[k])).join('&') + '&h=' + H.id);
    if (post) data.h = H.id;
    return fetch(u, { method: post ? 'POST' : 'GET', credentials: 'same-origin', headers: post ? { 'Content-Type': 'application/json', 'X-CSRF-Token': G.csrf } : {}, body: post ? JSON.stringify(data) : undefined })
      .then(r => r.json()).then(d => { if (d && d.ok === false && d.error) L.toast(d.error); if (d && d.hero) H = d.hero; return d || { ok: false }; })
      .catch(() => { L.toast(T('Nėra ryšio. Pabandyk dar kartą.')); return { ok: false }; });
  };
  let toastT = 0;
  L.toast = t => { const el = $('.dl-toast'); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 2800); };
  const SIGN = {
    ugnis: '<path fill="currentColor" d="M12 2.500c3 4-.5 5.500 2.300 8.500.9-1.200 1.600-2.200 1.300-4 3.300 3 4.400 6 3.400 9-1 4-4 5.500-7 5.500s-6-1.500-7-5.500c-.9-4 2-6 3-9 1.200 1.600 1.900 2.200 2.200 3.300C12.500 8 10.500 6 12 2.500z"/>',
    zeme: '<path fill="currentColor" d="M1.500 19.500 8.500 6.500l4 7 2.800-4.500 7.200 10.500z"/>',
    vanduo: '<path d="M2 15.500c3.500 0 3.200-6.500 8.500-8.500 4.200-1.500 8 1 8 4.200 0 2.300-2.200 3.300-3.800 2M2 19.800c4 1 6-1 10-1s6 2 10 1"/>',
    vejas: '<path d="M3 9h11c4 0 4-5.200 1-5.200-2 0-2.200 2-1 2.700M3 13h15c4 0 4 5.200 1 5.200-2 0-2.200-2-1-2.700M3 17h7.500c3 0 3 4 .8 4"/>',
    zaibas: '<path fill="currentColor" d="M14 1.500 4.500 13.500h6L8 22.500 19.500 10h-6.200z"/>'
  };
  L.sign = (t, cls) => '<svg class="sg sg-' + t + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + SIGN[t] + '</svg>';
  const stars = n => '<span class="st" aria-label="' + n + ' ' + T('žvaigždutės iš 3') + '">' + '<i class="on"></i>'.repeat(n) + '<i></i>'.repeat(3 - n) + '</span>';
  const starOf = q => C.stars.filter(x => q >= x).length;
  const need = q => { const s = starOf(q); return s >= 3 ? '' : q + ' / ' + C.stars[s]; };
  const itemImg = k => { const it = C.items[k]; return '<img src="' + C.img + it[0] + '-' + it[1] + '.webp" width="160" height="160" alt="" loading="lazy">'; };
  L.itemImg = itemImg;
  const CI = (G.catalog.inkImg || '') + 'kortos/';
  const charName = k => (G.catalog.chars[k] || {}).n || '';
  L.heroPic = art => A.hero({ species: art.species, belt: art.belt });
  L.cardHtml = (k, o) => {
    o = o || {}; const c = C.cards[k], ty = C.types[c[1]], q = (H.gt.owned[k] || 0);
    return '<span class="kc r' + c[3] + (o.cls ? ' ' + o.cls : '') + '" style="--t:var(--t-' + c[1] + ')"><img src="' + CI + c[4] + '.webp" width="400" height="400" alt="" loading="lazy" draggable="false"><b class="kn">' + c[2] + '</b>' + L.sign(c[1]) +
      '<span class="kx"><span class="cn">' + esc(c[0]) + '</span><span class="kr"><b>+2</b> ' + esc(ty.rule) + '</span></span>' + (o.stars ? stars(starOf(q)) : '') + '</span>';
  };
  const ic = (n, c) => A.icon(n, c);
  const X = '<svg viewBox="0 0 24 24" class="px-ic ink-ic" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>';
  const btn = (s, icon, label, n) => '<button type="button" class="dl-dk" data-s="' + s + '">' + ic(icon) + '<span>' + label + '</span>' + (n ? '<b class="nb">' + n + '</b>' : '') + '</button>';

  // ---------- Pagrindinis vaizdas ----------
  function shell() {
    root.innerHTML = '<h1 class="dl-sr">' + T('Dojo') + '</h1>' +
      '<div class="dl-home"><div class="dl-top"><a class="dl-b dl-back" href="' + G.urls.home + '" aria-label="' + T('Grįžti į svetainę') + '">' + '<svg viewBox="0 0 24 24" class="px-ic ink-ic" aria-hidden="true"><path d="M14 5l-7 7 7 7"/></svg><span>Karateka</span></a><button type="button" class="dl-lv" data-s="xp"></button><span class="dl-sp"></span>' +
      '<button type="button" class="dl-b" data-s="top" aria-label="' + T('Lyderiai') + '"><svg viewBox="0 0 24 24" class="px-ic ink-ic" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 3 5M17 6h3c0 3-1 5-3 5M12 14v4M8 20h8"/></svg><span>' + T('Lyderiai') + '</span></button>' +
      '<button type="button" class="dl-b" data-s="help" aria-label="' + T('Pagalba') + '"><svg viewBox="0 0 24 24" class="px-ic ink-ic" aria-hidden="true"><path d="M8.500 9a3.500 3.500 0 1 1 5 3.200c-1 .6-1.500 1.200-1.500 2.300M12 18v.5"/></svg><span>' + T('Pagalba') + '</span></button></div>' +
      '<div class="dl-heroes"></div><button type="button" class="dl-hero" aria-label="' + T('Tavo kovotojas') + '"></button><button type="button" class="dl-pet" data-s="pets" aria-label="' + T('Gyvūnėliai') + '"></button><div class="dl-who"></div>' +
      '<aside class="dl-lead" aria-label="' + T('Lyderiai') + '"></aside><div class="dl-inv"></div><button type="button" class="dl-gift" data-s="gift"></button>' +
      '<button type="button" class="dl-play" data-s="play">' + T('Žaisti') + '</button><nav class="dl-dock" aria-label="' + T('Dojo meniu') + '"></nav></div>' +
      '<div class="dl-game" hidden></div><section class="dl-sheet" role="dialog" aria-modal="false" hidden><header><h2 tabindex="-1"></h2><button type="button" class="dl-x" data-close aria-label="' + T('Uždaryti') + '">' + X + '</button></header><div class="dl-body"></div></section>' +
      '<div class="dl-over" hidden></div><div class="dl-tut" hidden><i></i><div><p></p><button type="button" class="dl-ok">' + T('Gerai') + '</button><button type="button" class="dl-skip">' + T('Praleisti mokymą') + '</button></div></div><p class="dl-toast" role="status" hidden></p>';
  }
  function xpLine() {
    const x = H.xp, left = Math.max(0, x.need);
    return '<b>' + x.level + '</b><span><em>' + T('{n} lygis', { n: x.level }) + '</em><i class="pr"><u style="width:' + Math.min(100, x.pct || 0) + '%"></u></i><small>' + T('Iki dovanos: {n} tšk.', { n: left }) + '</small></span>';
  }
  function typeChips(pts) { return TYPES.filter(t => pts[t]).map(t => '<span class="tp" title="' + esc(C.types[t].n) + '">' + L.sign(t) + pts[t] + '</span>').join(''); }
  L.typeChips = typeChips;
  let heroKey = '';
  L.home = function () {
    const g = H.gt, pet = H.pet && H.pet.species, nb = (H.boxes || []).length;
    $('.dl-lv').innerHTML = xpLine();
    const hk = H.species + H.belt; if (hk !== heroKey) { heroKey = hk; $('.dl-hero').innerHTML = L.heroPic(H); }
    $('.dl-pet').innerHTML = pet ? A.pet(pet) : ''; $('.dl-pet').hidden = !pet;
    $('.dl-who').innerHTML = '<b>' + esc(H.name) + '</b>' + (typeChips(g.pts) ? '<span class="tps">' + typeChips(g.pts) + (g.combo ? '<em>' + esc(C.combos[g.combo][0]) + '</em>' : '') + '</span>' : '');
    $('.dl-heroes').innerHTML = G.heroes.length > 1 ? G.heroes.map(h => '<a class="dl-b' + (h.id === H.id ? ' on' : '') + '" href="' + G.heroUrl.replace('HID', h.id) + '">' + esc(h.name) + '</a>').join('') : '';
    $('.dl-lead').innerHTML = '<h2>' + T('Šio mėnesio lyderiai') + '</h2>' + (g.leaders.length ? '<ol>' + g.leaders.slice(0, 3).concat(g.leaders.filter((r, i) => i > 2 && r.me)).map(leadRow).join('') + '</ol>' : '<p>' + T('Ateik į treniruotę ir būk pirmas.') + '</p>') + '<button type="button" class="dl-ln" data-s="top">' + T('Visas sąrašas') + '</button>';
    const gift = $('.dl-gift'); gift.hidden = !nb; gift.innerHTML = ic('dovana') + '<span>' + T('Atidaryk dovaną') + '</span>' + (nb > 1 ? '<b class="nb">' + nb + '</b>' : '');
    $('.dl-dock').innerHTML = btn('bag', 'kuprine', T('Kuprinė')) + btn('cards', 'kortos', T('Kortos')) + btn('pets', 'letena', T('Gyvūnėliai')) + btn('chars', 'knyga', T('Knyga'));
    drawInv();
  };
  const leadRow = r => '<li class="' + (r.me ? 'me' : '') + '"><b>' + r.pos + '</b><span>' + esc(r.name) + '</span><em>' + r.pts + '</em></li>';

  // ---------- Lapai (plaukiantys langai) ----------
  const SH = {};
  L.open = function (name, keep) {
    if (!SH[name]) return;
    const el = $('.dl-sheet'), fresh = sheet !== name; sheet = name; if (fresh && !keep) view = {};
    const r = SH[name](), body = $('.dl-body'), top = fresh ? 0 : body.scrollTop;
    el.dataset.s = name; el.querySelector('h2').textContent = r[0]; body.innerHTML = r[1]; el.hidden = false; el.classList.toggle('book', !!r[2]); body.scrollTop = top; root.classList.add('has-sheet');
    if (fresh) { el.querySelector('h2').focus({ preventScroll: true }); emit('sheet:' + name); }
  };
  L.close = function () { const el = $('.dl-sheet'); if (el.hidden) return; el.hidden = true; const s = sheet; sheet = ''; root.classList.remove('has-sheet'); L.home(); const b = $('.dl-home [data-s="' + s + '"]'); if (b) b.focus({ preventScroll: true }); emit('close'); };

  SH.bag = function () {
    const g = H.gt; view.slot = view.slot || SLOTS.find(s => TYPES.some(t => g.owned['i_' + s + '_' + t] && g.on[s] !== 'i_' + s + '_' + t)) || SLOTS[0];
    const on = '<div class="bg-on" role="tablist">' + SLOTS.map(s => '<button type="button" role="tab" aria-selected="' + (view.slot === s) + '" data-slot="' + s + '">' + (g.on[s] ? itemImg(g.on[s]) : '<i class="em"></i>') + '<span>' + esc(C.slots[s]) + '</span></button>').join('') + '</div>';
    const list = '<div class="bg-list">' + TYPES.map(t => {
      const k = 'i_' + view.slot + '_' + t, q = g.owned[k] || 0, w = g.on[view.slot] === k;
      return '<button type="button" class="it' + (w ? ' on' : '') + (q ? '' : ' no') + '" style="--t:var(--t-' + t + ')"' + (q ? ' data-wear="' + k + '" aria-pressed="' + w + '"' : ' disabled') + '>' + itemImg(k) + '<span><b>' + esc(C.items[k][2]) + '</b><small>' + L.sign(t) + esc(C.types[t].n) + '</small>' + (q ? stars(starOf(q)) + (need(q) ? '<small>' + need(q) + '</small>' : '') : '<small>' + T('Dar neturi') + '</small>') + '</span>' + (w ? '<em>' + T('Užsidėta') + '</em>' : '') + '</button>';
    }).join('') + '</div>';
    return [T('Kuprinė'), on + list + power(g)];
  };
  function power(g) {
    const p = g.pow, val = { ugnis: '+' + p.hit, zeme: p.counter + ' %', vanduo: p.hp, vejas: p.dodge + ' %', zaibas: p.crit + ' %' };
    const rows = TYPES.map(t => '<li class="' + (g.pts[t] ? '' : 'nil') + '" style="--t:var(--t-' + t + ')">' + L.sign(t) + '<span>' + esc(C.types[t].say) + '</span><b>' + val[t] + '</b></li>');
    if (g.combo) rows.push('<li class="cb">' + g.combo.split('+').map(t => L.sign(t)).join('') + '<span><b>' + esc(C.combos[g.combo][0]) + '</b> ' + esc(C.combos[g.combo][1]) + '</span></li>');
    return '<h3>' + T('Tavo galia kovoje') + '</h3>' + '<ul class="pw">' + rows.join('') + '</ul>' +
      '<button type="button" class="dl-wide" data-s="scroll">' + T('Slapti deriniai') + ' <b>' + g.scroll.length + ' / ' + Object.keys(C.combos).length + '</b></button>';
  }
  SH.scroll = function () {
    const f = H.gt.scroll;
    return [T('Slapti deriniai'), '<p>' + T('Užsidėk du vieno tipo ir du kito tipo daiktus. Kas nutiks?') + '</p><ul class="sc">' + Object.keys(C.combos).map(k => {
      const ok = f.indexOf(k) >= 0, c = C.combos[k];
      return '<li class="' + (ok ? 'ok' : '') + '">' + k.split('+').map(t => L.sign(t)).join('') + (ok ? '<span><b>' + esc(c[0]) + '</b><small>' + esc(c[1]) + '</small></span>' : '<span><small>' + T('Dar neatrasta') + '</small></span><b class="q">?</b>') + '</li>';
    }).join('') + '</ul><button type="button" class="dl-wide" data-s="bag">' + T('Į kuprinę') + '</button>'];
  };

  SH.cards = function () {
    const g = H.gt, deck = view.deck || (view.deck = g.deck.slice()); view.type = view.type || TYPES[0];
    const by = {}; deck.forEach(k => { by[C.cards[k][1]] = k; });
    const cnt = {}; deck.forEach(k => { const n = C.cards[k][2]; cnt[n] = (cnt[n] || 0) + 1; });
    const bad = [1, 2, 3, 4, 5].filter(n => !cnt[n]), ok = !bad.length;
    const mine = Object.keys(C.cards).filter(k => C.cards[k][1] === view.type).sort((a, b) => C.cards[a][2] - C.cards[b][2] || C.cards[b][3] - C.cards[a][3]);
    const have = mine.filter(k => g.owned[k]);
    return [T('Kortos'), '<h3>' + T('Tavo kaladė') + '</h3><div class="dk" role="tablist">' + TYPES.map(t => '<button type="button" role="tab" aria-selected="' + (view.type === t) + '" data-ctype="' + t + '" aria-label="' + esc(C.types[t].n) + '">' + L.cardHtml(by[t], { cls: 'mini' }) + '</button>').join('') + '</div>' +
      '<p class="dk-n' + (ok ? '' : ' bad') + '">' + (ok ? T('Kaladė paruošta: visi tipai ir visi skaičiai nuo 1 iki 5.') : T('Kiekvienas skaičius turi būti vieną kartą. Trūksta: {n}.', { n: bad.join(', ') })) + '</p><button type="button" class="dl-wide" data-auto>' + T('Sudėk už mane') + '</button>' +
      '<h3>' + L.sign(view.type) + esc(C.types[view.type].n) + ' <small>' + have.length + ' / 20</small></h3><p class="mut">' + T('Įveikia: {t}.', { t: C.types[C.types[view.type].beats].n }) + ' +2: ' + esc(C.types[view.type].rule) + '.</p>' +
      '<div class="kg">' + have.map(k => '<button type="button" data-card="' + k + '" aria-pressed="' + (by[view.type] === k) + '" aria-label="' + esc(C.cards[k][0]) + ', ' + C.cards[k][2] + '">' + L.cardHtml(k, { stars: 1 }) + '</button>').join('') + '</div><button type="button" class="dl-wide" data-s="kcards">' + T('Visos kortos knygoje') + '</button>'];
  };
  function autoDeck() {   // atsitiktinė tinkama kaladė iš turimų kortų
    const own = H.gt.owned, pick = []; let ok = false;
    const rec = (i, nums) => {
      if (i === 5) { ok = true; return; }
      const c = Object.keys(C.cards).filter(k => own[k] && C.cards[k][1] === TYPES[i] && nums.indexOf(C.cards[k][2]) < 0).sort(() => Math.random() - .5);
      for (const k of c) { pick[i] = k; rec(i + 1, nums.concat(C.cards[k][2])); if (ok) return; }
    };
    rec(0, []); if (ok) setDeck(pick.slice());
  }
  function setDeck(d) {
    view.deck = d; const nums = new Set(d.map(k => C.cards[k][2]));
    if (nums.size === 5) L.api({ action: 'gt', data: { deck: d } }).then(() => emit('deck'));
    L.open('cards');
  }
  function putCard(k) {   // jei skaičius jau užimtas - kitas tipas, jei gali, pasiima senąjį skaičių
    const d = view.deck.slice(), t = C.cards[k][1], i = d.findIndex(x => C.cards[x][1] === t), old = C.cards[d[i]][2], n = C.cards[k][2];
    const j = d.findIndex((x, y) => y !== i && C.cards[x][2] === n); d[i] = k;
    if (j >= 0 && old !== n) { const tt = C.cards[d[j]][1], s = Object.keys(C.cards).find(x => H.gt.owned[x] && C.cards[x][1] === tt && C.cards[x][2] === old); if (s) d[j] = s; }
    setDeck(d);
  }

  // ---------- Knyga: viskas, ką galima surinkti. Ko dar neturi - šešėlis, kas dar nenupiešta - paslaptis ----------
  const CHAP = { chars: T('Kovotojai'), pets: T('Gyvūnėliai'), kcards: T('Kortos'), items: T('Daiktai') }, PAGE = {};
  const MYS = '<span class="mys" role="img" aria-label="' + T('Paslaptis') + '"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M71 20C52 7 24 15 15 39c-9 25 8 47 33 48 25 0 41-19 38-42-1-9-5-16-11-21"/></svg><b>?</b></span>';
  const inkAll = Object.keys(G.catalog.ink), petOwn = () => H.pets.map(p => p.species), charOwn = () => (H.chars || []).filter(k => inkAll.indexOf(k) >= 0);
  const tile = (k, has, pic, name, cls) => '<button type="button" class="' + (cls || '') + (has ? '' : ' no') + '" data-pick="' + k + '" aria-pressed="' + (view.sel === k) + '" aria-label="' + (has ? esc(name) : T('Dar neturi')) + '">' + pic + (cls === 'kb' ? '' : '<b>' + (has ? esc(name) : '?') + '</b>') + '</button>';
  function book(ch, right) {
    const n = { chars: [charOwn().length, C.book.chars], pets: [petOwn().filter(s => C.pets[s]).length, C.book.pets], kcards: [Object.keys(C.cards).filter(k => H.gt.owned[k]).length, Object.keys(C.cards).length], items: [Object.keys(C.items).filter(k => H.gt.owned[k]).length, Object.keys(C.items).length] };
    return [T('Knyga'), '<div class="bk-t" role="tablist">' + Object.keys(CHAP).map(k => '<button type="button" role="tab" data-s="' + k + '" aria-selected="' + (k === ch) + '"><b>' + CHAP[k] + '</b><small>' + n[k][0] + ' / ' + n[k][1] + '</small></button>').join('') + '</div>' +
      '<div class="bk"><div class="bk-l">' + PAGE[ch](view.sel) + '</div><div class="bk-r">' + right + '</div></div>', 1];
  }
  const page = (pic, name, txt, act) => '<div class="bk-p">' + pic + '</div><div class="bk-d"><h3>' + name + '</h3>' + txt + (act || '') + '</div>';
  const here = t => '<p class="on">' + t + '</p>';
  PAGE.chars = k => charOwn().indexOf(k) < 0 ? page('<span class="no">' + L.heroPic({ species: k, belt: 1 }) + '</span>', '?', '<p>' + T('Naujas kovotojas kas 5 lygius.') + '</p>')
    : page(L.heroPic({ species: k, belt: H.belt }), esc(charName(k)), '<p>' + esc(C.styles[G.catalog.ink[k]]) + '</p>', H.species === k ? here(T('Tai tu')) : '<button type="button" class="dl-b pri" data-char="' + k + '">' + T('Būti juo') + '</button>');
  SH.chars = function () {
    view.sel = view.sel || (inkAll.indexOf(H.species) >= 0 ? H.species : inkAll[0]); const own = charOwn(), st = Object.keys(C.styles), per = Math.round(C.book.chars / st.length);
    return book('chars', st.map(s => { const ks = inkAll.filter(k => G.catalog.ink[k] === s); return '<h3>' + esc(C.styles[s]) + '</h3><div class="ch">' + ks.map(k => tile(k, own.indexOf(k) >= 0, L.heroPic({ species: k, belt: own.indexOf(k) >= 0 ? H.belt : 1 }), charName(k))).join('') + MYS.repeat(Math.max(0, per - ks.length)) + '</div>'; }).join(''));
  };
  PAGE.pets = k => petOwn().indexOf(k) < 0 ? page('<span class="no">' + A.pet(k) + '</span>', '? ' + L.sign(C.pets[k]), '<p>' + T('Rasi dovanoje') + '</p>')
    : page(A.pet(k), esc(G.catalog.pets[k].n) + ' ' + L.sign(C.pets[k]), '<p><b>' + esc(C.petDo[k][0]) + '</b> ' + esc(C.petDo[k][1]) + '</p>', H.pet && H.pet.species === k ? here(T('Eina su tavimi')) : '<button type="button" class="dl-b pri" data-buddy="' + k + '">' + T('Imti su savimi') + '</button>');
  SH.pets = function () {
    const own = petOwn(), all = Object.keys(C.pets);
    if (!own.length) return [T('Išsirink draugą'), '<p>' + T('Jis padės tau žaidime „Keturi iš eilės“.') + '</p><div class="pt">' + C.petStart.map(s => '<button type="button" style="--t:var(--t-' + C.pets[s] + ')" data-buddy="' + s + '">' + A.pet(s) + '<span><b>' + esc(G.catalog.pets[s].n) + ' ' + L.sign(C.pets[s]) + '</b><em>' + esc(C.petDo[s][0]) + '</em><small>' + esc(C.petDo[s][1]) + '</small></span></button>').join('') + '</div>'];
    view.sel = view.sel || (H.pet && H.pet.species) || own[0]; const per = Math.round(C.book.pets / TYPES.length);
    return book('pets', '<p class="mut">' + T('Su savimi imi vieną. Jis padeda žaidime „Keturi iš eilės“.') + '</p>' + TYPES.map(t => { const ks = all.filter(k => C.pets[k] === t); return '<h3>' + L.sign(t) + esc(C.types[t].n) + '</h3><div class="ch pp">' + ks.map(k => tile(k, own.indexOf(k) >= 0, A.pet(k), G.catalog.pets[k].n)).join('') + MYS.repeat(Math.max(0, per - ks.length)) + '</div>'; }).join(''));
  };
  PAGE.kcards = k => { const c = C.cards[k], q = H.gt.owned[k] || 0; return q ? page(L.cardHtml(k), esc(c[0]), '<p>' + esc(C.rar[c[3]]) + '</p><p>' + stars(starOf(q)) + ' ' + need(q) + '</p>', '<button type="button" class="dl-b" data-s="cards">' + T('Keisti kaladę') + '</button>') : page('<span class="kc no"><b class="kn">' + c[2] + '</b>?</span>', '?', '<p>' + esc(C.rar[c[3]]) + '</p><p>' + T('Rasi dovanoje') + '</p>'); };
  SH.kcards = function () {
    const own = H.gt.owned, of = t => Object.keys(C.cards).filter(k => C.cards[k][1] === t); view.type = view.type || TYPES[0]; view.sel = view.sel || of(view.type).find(k => own[k]) || of(view.type)[0];
    return book('kcards', '<div class="tb" role="tablist">' + TYPES.map(t => '<button type="button" role="tab" data-ctype="' + t + '" aria-selected="' + (view.type === t) + '" aria-label="' + esc(C.types[t].n) + '">' + L.sign(t) + of(t).filter(k => own[k]).length + '</button>').join('') + '</div><div class="kg kk">' + of(view.type).map(k => tile(k, !!own[k], own[k] ? L.cardHtml(k, { cls: 'mini' }) : '<span class="kc no r' + C.cards[k][3] + '"><b class="kn">' + C.cards[k][2] + '</b>?</span>', C.cards[k][0], 'kb')).join('') + '</div>');
  };
  PAGE.items = k => { const i = C.items[k], q = H.gt.owned[k] || 0; return page(q ? itemImg(k) : '<span class="no">' + itemImg(k) + '</span>', (q ? esc(i[2]) : '?') + ' ' + L.sign(i[1]), '<p>' + esc(C.types[i[1]].say) + '</p>' + (q ? '<p>' + stars(starOf(q)) + ' ' + need(q) + '</p>' : '<p>' + T('Rasi dovanoje') + '</p>'), !q ? '' : H.gt.on[i[0]] === k ? here(T('Užsidėta')) : '<button type="button" class="dl-b pri" data-wear="' + k + '">' + T('Užsidėti') + '</button>'); };
  SH.items = function () {
    const own = H.gt.owned; view.sel = view.sel || Object.keys(C.items).find(k => own[k]) || Object.keys(C.items)[0];
    return book('items', SLOTS.map(s => '<h3>' + esc(C.slots[s]) + '</h3><div class="ch im">' + TYPES.map(t => { const k = 'i_' + s + '_' + t; return tile(k, !!own[k], itemImg(k), C.items[k][2]); }).join('') + '</div>').join(''));
  };
  SH.xp = function () {
    const next = H.gt.nextGifts || [], ways = H.xpWays || [], log = H.xpLog || [];
    return [T('{n} lygis', { n: H.xp.level }), '<p>' + T('Aktyvumo taškus gauni klube. Kiekvienas lygis duoda dovaną.') + '</p><h3>' + T('Artimiausios dovanos') + '</h3><ul class="ls">' + next.map(n => '<li><b>' + T('{n} lygis', { n: n[0] }) + '</b><span>' + esc(n[1]) + '</span></li>').join('') + '<li><b>' + T('Ši savaitė') + '</b><span>' + T('Baigti žaidimai: {a} iš {b}', { a: H.gt.week[0], b: H.gt.week[1] }) + '</span></li></ul>' +
      (log.length ? '<h3>' + T('Paskutiniai taškai') + '</h3><ul class="ls">' + log.map(l => '<li><b>+' + l.p + '</b><span>' + esc(l.n) + (l.e ? ' · ' + esc(l.e) : '') + '<small>' + esc(l.d) + '</small></span></li>').join('') + '</ul>' : '') +
      '<h3>' + T('Už ką gauni taškų') + '</h3><ul class="ls">' + ways.map(w => '<li><b>+' + w.p + '</b><span>' + esc(w.n) + '</span></li>').join('') + '</ul>'];
  };
  SH.top = function () {
    const tabs = view.rank, cur = view.tab || 'men', g = H.gt;
    if (!tabs) L.api({ ranks: 1 }).then(d => { if (d.ok && sheet === 'top') { view.rank = d.ranks; L.open('top'); } });
    const bar = '<div class="tb" role="tablist"><button type="button" role="tab" data-tab="men" aria-selected="' + (cur === 'men') + '">' + T('Šis mėnuo') + '</button>' + (tabs || []).map(r => '<button type="button" role="tab" data-tab="' + r.k + '" aria-selected="' + (cur === r.k) + '">' + esc(r.n) + '</button>').join('') + '</div>';
    let html = '';
    if (cur === 'men') html = '<p>' + T('Daugiausia aktyvumo taškų šį mėnesį.') + '</p>' + (g.leaders.length ? '<ol class="ld">' + g.leaders.map(leadRow).join('') + '</ol>' : '<p class="mut">' + T('Ateik į treniruotę ir būk pirmas.') + '</p>');
    else { const r = tabs.find(x => x.k === cur); html = '<p>' + T('Daugiausia pergalių prieš draugus šį sezoną.') + '</p>' + (r.rows.length ? '<ol class="ld">' + r.rows.map(leadRow).join('') + '</ol>' : '<p class="mut">' + T('Dar niekas nelaimėjo. Pakviesk draugą!') + '</p>'); }
    return [T('Lyderiai'), bar + html];
  };
  const GAMES = L.GAMES = { kova: [T('Karate kova'), T('Pulk ir ginkis tuo pačiu metu'), 'kova'], keturi: [T('Keturi iš eilės'), T('Tau padeda gyvūnėlis'), 'keturi'], kortos: [T('Kortų dvikova'), T('Kortą renkiesi slapta'), 'kortos'] };
  const BOTS = { easy: ['turtle', 3, T('Senpai Bambukas'), T('Lengvas')], normal: ['frog', 7, T('Sensei Makivara'), T('Vidutinis')], hard: ['gdragon', 12, T('Meistras Drakonas'), T('Sunkus')] };
  // Žaidimo paveikslėlis: tavo kovotojas, tavo gyvūnėlis, tavo korta - aišku ir neskaitančiam
  const gamePic = k => k === 'kova' ? L.heroPic({ species: H.species, belt: H.belt }) : k === 'keturi' ? A.pet((H.pets[0] || { species: 'foxcub' }).species, (H.pets[0] || {}).color) : L.cardHtml(H.gt.deck[0], { cls: 'mini' });
  SH.play = function () {
    const g = view.game;
    if (!g) return [T('Žaisti'), '<div class="gm">' + Object.keys(GAMES).map(k => '<button type="button" data-game="' + k + '"><i aria-hidden="true">' + gamePic(k) + '</i><span><b>' + GAMES[k][0] + '</b><small>' + GAMES[k][1] + '</small></span></button>').join('') + '</div><p class="wk">' + T('Trys baigti žaidimai per savaitę duoda dovaną. Dabar: {a} iš {b}.', { a: H.gt.week[0], b: H.gt.week[1] }) + '</p><h3>' + T('Daugiau žaidimų') + '</h3><div class="mr"><a class="dl-b" href="' + G.urls.greita + '">' + ic('greita') + T('Greita kova') + '</a><a class="dl-b" href="' + G.urls.ritmas + '">' + ic('ritmas') + T('Kata ritmas') + '</a></div>'];
    if (!view.friends) L.api({ heroes: 1 }).then(d => { view.friends = d.heroes || []; if (sheet === 'play' && view.game) L.open('play'); });
    const q = (view.q || '').toLowerCase(), mine = G.heroes.map(h => h.id), fr = (view.friends || []).filter(f => mine.indexOf(f.id) < 0 && (!q || f.name.toLowerCase().indexOf(q) >= 0)).slice(0, 30);
    return [GAMES[g][0], '<button type="button" class="dl-ln" data-back>' + T('Kitas žaidimas') + '</button><h3>' + T('Prieš kompiuterį') + '</h3><div class="bt">' + Object.keys(BOTS).map(k => '<button type="button" data-bot="' + k + '">' + L.heroPic({ species: BOTS[k][0], belt: BOTS[k][1] }) + '<b>' + BOTS[k][3] + '</b><small>' + BOTS[k][2] + '</small></button>').join('') + '</div>' +
      '<h3>' + T('Prieš draugą') + '</h3>' + (g === 'kova' ? '<p class="mut">' + T('Prieš draugą visų daiktai skaičiuojami vienodai.') + '</p>' : '') + '<input type="search" class="dl-q" value="' + esc(view.q || '') + '" placeholder="' + T('Ieškoti žaidėjo…') + '" aria-label="' + T('Ieškoti žaidėjo') + '"><ul class="fr">' + (fr.length ? fr.map(f => '<li><span><b>' + esc(f.name) + '</b><small>' + T('{n} lygis', { n: f.level }) + '</small></span>' + (f.invites ? '<button type="button" class="dl-b" data-inv="' + f.id + '">' + T('Kviesti') + '</button>' : '<small>' + T('Nepriima kvietimų') + '</small>') + '</li>').join('') : '<li class="mut">' + (view.friends ? T('Nieko neradau.') : T('Kraunama…')) + '</li>') + '</ul>'];
  };
  SH.help = function () {
    return [T('Pagalba'), '<ul class="ls hl"><li>' + ic('dovana') + '<span>' + T('Ateik į treniruotes. Kyla lygis, gauni dovanų.') + '</span></li><li>' + ic('kuprine') + '<span>' + T('Daiktai sustiprina karate kovoje. Trys vienodo tipo duoda šansą.') + '</span></li><li>' + ic('letena') + '<span>' + T('Gyvūnėlis padeda žaidime „Keturi iš eilės“.') + '</span></li><li>' + ic('kortos') + '<span>' + T('Iš penkių kortų sudedi kaladę dvikovai.') + '</span></li></ul><h3>' + T('Penki tipai') + '</h3><ul class="ls">' + TYPES.map(t => '<li>' + L.sign(t) + '<span><b>' + esc(C.types[t].n) + '</b> ' + T('įveikia') + ' ' + L.sign(C.types[t].beats) + ' ' + esc(C.types[C.types[t].beats].n) + '</span></li>').join('') + '</ul>' +
      '<button type="button" class="dl-wide" data-replay>' + T('Kartoti mokymą') + '</button><label class="sw"><input type="checkbox" data-allow' + (H.invites ? ' checked' : '') + '><span>' + T('Draugai gali kviesti mane žaisti') + '</span></label>' + (G.admin ? '<button type="button" class="dl-wide" data-s="test">' + T('Testavimas') + '</button>' : '')];
  };
  SH.test = function () {
    if (!G.admin) return [T('Testavimas'), ''];
    return [T('Testavimas'), '<p>' + T('Mato tik administratorius.') + '</p><div class="ts"><label>' + T('Lygis') + '<input type="number" inputmode="numeric" min="1" max="99" data-tl value="' + esc(H.testLevel || '') + '" placeholder="' + H.xp.level + '"></label><label>' + T('Diržas') + '<select data-tb>' + '<option value="">-</option>' + Object.keys(G.catalog.belts).map(b => '<option value="' + b + '"' + (String(H.testBelt) === String(b) ? ' selected' : '') + '>' + esc(G.catalog.belts[b][1]) + '</option>').join('') + '</select></label></div>' +
      [['boxes', T('Pridėti 3 dovanas')], ['all', T('Atrakinti viską')], ['tut', T('Kartoti visus mokymus')], ['reset', T('Pradėti kaip naujas vaikas')], ['style', T('Rodyti senus pikselius (visiems)')]].map(b => '<button type="button" class="dl-wide" data-test="' + b[0] + '">' + b[1] + '</button>').join('')];
  };

  // ---------- Dovana ----------
  let opening = false;
  function gift() {
    const b = (H.boxes || [])[0], el = $('.dl-over'); if (!b) { el.hidden = true; return L.home(); }
    el.hidden = false; el.className = 'dl-over gift'; el.innerHTML = '<div class="gf"><p>' + esc(b.title.split(' · ')[0]) + '</p><button type="button" class="gf-box" data-openbox="' + b.id + '" aria-label="' + T('Atidaryk dovaną') + '"><svg viewBox="0 0 200 180" aria-hidden="true"><path class="p" d="M22 70h156v96c-50 6-106 6-156 0z"/><path class="p" d="M14 44h172v28c-56 5-116 5-172 0z"/><path class="r" d="M88 44h24v126h-24z"/><path class="r" d="M100 44C74 4 34 18 52 34c10 9 34 9 48 10zM100 44c26-40 66-26 48-10-10 9-34 9-48 10z"/></svg><b>' + T('Paspausk') + '</b></button>' + (tut ? '' : '<button type="button" class="dl-ln" data-later>' + T('Vėliau') + '</button>') + '</div>';
    el.querySelector('button').focus();
  }
  function reveal(key) {
    const el = $('.dl-over'), q = H.gt.owned[key] || 0, more = (H.boxes || []).length; let pic = '', name = '', sub = '', act = '';
    if (key.indexOf('i_') === 0) { const it = C.items[key]; pic = itemImg(key); name = it[2]; sub = L.sign(it[1]) + esc(C.types[it[1]].say); if (H.gt.on[it[0]] !== key) act = '<button type="button" class="dl-b" data-wear="' + key + '" data-fromgift>' + T('Užsidėti') + '</button>'; }
    else if (key.indexOf('c_') === 0) { pic = L.cardHtml(key, { stars: 1 }); name = C.cards[key][0]; sub = esc(C.rar[C.cards[key][3]]); }
    else if (key.indexOf('p_') === 0) { const s = key.slice(2); pic = A.pet(s); name = G.catalog.pets[s].n; sub = esc(C.petDo[s][1]); act = '<button type="button" class="dl-b" data-buddy="' + s + '" data-fromgift>' + T('Imti su savimi') + '</button>'; }
    else if (key.indexOf('ch_') === 0) { const s = key.slice(3); pic = L.heroPic({ species: s, belt: H.belt }); name = charName(s); sub = T('Naujas kovotojas'); act = '<button type="button" class="dl-b" data-char="' + s + '" data-fromgift>' + T('Būti juo') + '</button>'; }
    else { name = T('Surinkai viską!'); sub = T('Naujų dalykų dabar nėra.'); }
    const st = starOf(q), dup = q > 1 && C.items[key] ? (C.stars.indexOf(q) >= 0 ? T('Nauja žvaigždutė!') : T('Tokį jau turi: {n}', { n: need(q) || q })) : q > 1 ? T('Tokią jau turi: {n}', { n: need(q) || q }) : '';
    el.innerHTML = '<div class="gf"><p class="' + (dup ? '' : 'nw') + '">' + (dup || T('Nauja!')) + '</p><div class="gf-it">' + pic + '</div><h2>' + esc(name) + '</h2><p>' + sub + '</p>' + (C.items[key] ? stars(st) : '') + '<div class="gf-b">' + act + '<button type="button" class="dl-b pri" data-nextgift>' + (more && !tut ? T('Kita dovana ({n})', { n: more }) : T('Gerai')) + '</button></div></div>';
    el.classList.add('shown'); el.querySelector('[data-nextgift]').focus(); emit('gift');
  }

  // ---------- Kvietimai ----------
  function drawInv() {
    $('.dl-inv').innerHTML = invites.filter(i => i.status === 'active' || i.incoming).sort((a, b) => (b.incoming ? 1 : 0) - (a.incoming ? 1 : 0)).slice(0, 1).map(i => {
      const g = (GAMES[i.game] || GAMES.kova)[0];
      return i.incoming ? '<div><span><b>' + esc(i.from) + '</b> ' + T('kviečia žaisti') + '<small>' + g + '</small></span><button type="button" class="dl-b pri" data-acc="' + i.id + '">' + T('Priimti') + '</button><button type="button" class="dl-b" data-dec="' + i.id + '">' + T('Ne dabar') + '</button></div>' : (i.to ? '<div><span>' + T('Žaidimas laukia') + '<small>' + g + '</small></span><button type="button" class="dl-b pri" data-go="' + i.id + '">' + T('Tęsti') + '</button></div>' : '');
    }).join('');
  }
  function pollInv() { if (!document.hidden && !root.classList.contains('in-game')) L.api({ invites: 1 }).then(d => { if (d.ok) { invites = d.items; drawInv(); } }); }
  setInterval(pollInv, 10000);

  // ---------- Mokymas: trumpi burbulai prie tikrų mygtukų ----------
  let tut = null;
  function emit(ev) { if (tut && tut.steps[tut.i] && tut.steps[tut.i].on === ev) { tut.i++; step(); } if (L.hooks[ev]) L.hooks[ev](); }
  L.emit = emit;
  L.coach = function (key, steps) { tut = { key, steps, i: 0 }; step(); };
  L.seen = key => (H.gt.tut || []).indexOf(key) >= 0;
  function endTut(skip) { const k = tut && tut.key; tut = null; $('.dl-tut').hidden = true; if (k && !L.seen(k)) { H.gt.tut = (H.gt.tut || []).concat(k); L.api({ action: 'gt', data: { tut: k } }).then(() => { if (!root.classList.contains('in-game') && !sheet) L.home(); }); } if (skip && L.hooks.tutEnd) L.hooks.tutEnd(); }
  function step() {
    if (!tut) return; let s = tut.steps[tut.i];
    while (s && s.skip && s.skip()) s = tut.steps[++tut.i];
    if (!s) return endTut();
    const el = $('.dl-tut'); el.hidden = false; el.querySelector('div').hidden = !s.t; el.querySelector('p').textContent = s.t; el.querySelector('.dl-ok').hidden = !!s.on; place();
  }
  function place() {
    if (!tut) return; const s = tut.steps[tut.i], el = $('.dl-tut'), ring = el.querySelector('i'), box = el.querySelector('div'); if (!s) return;
    const over = !$('.dl-over').hidden; el.classList.toggle('hid', over && s.on !== 'gift'); if (over && s.on !== 'gift') return;
    const t = (s.el || '').split('|').map(q => q && root.querySelector(q)).find(x => x && x.offsetWidth && getComputedStyle(x).visibility !== 'hidden'), r = t && t.getBoundingClientRect();
    if (!r || !r.width) { ring.style.cssText = 'display:none'; box.style.cssText = 'left:50%;top:45%;transform:translate(-50%,-50%)'; return; }
    ring.style.cssText = 'left:' + (r.left - 8) + 'px;top:' + (r.top - 8) + 'px;width:' + (r.width + 16) + 'px;height:' + (r.height + 16) + 'px';
    const bw = box.offsetWidth, bh = box.offsetHeight, cx = Math.max(12, Math.min(innerWidth - bw - 12, r.left + r.width / 2 - bw / 2)), cy = Math.max(12, Math.min(innerHeight - bh - 12, r.top + r.height / 2 - bh / 2));
    // Burbulas - ten, kur neuždengia rodomo dalyko: virš, po, kairėje, dešinėje; jei niekur netelpa - ekrano apačioje
    const [x, y] = r.top - bh - 22 > 8 ? [cx, r.top - bh - 22] : r.bottom + 22 + bh < innerHeight - 8 ? [cx, r.bottom + 22] : r.left - bw - 22 > 8 ? [r.left - bw - 22, cy] : r.right + bw + 22 < innerWidth - 8 ? [r.right + 22, cy] : [cx, innerHeight - bh - 12];
    box.style.cssText = 'left:' + x + 'px;top:' + y + 'px';
  }
  setInterval(place, 250); addEventListener('resize', place);
  L.dojoTut = function () {
    L.close(); const g = H.gt, w = k => g.on[C.items[k][0]] === k;
    L.coach('dojo', [
      { el: '.dl-hero', t: T('Čia tu. Paspausk savo kovotoją!'), on: 'hero' },
      { el: '.gf-box|.dl-gift', t: T('Tau dovana. Atidaryk!'), on: 'gift', skip: () => !(H.boxes || []).length },
      { el: '.dl-dock [data-s="bag"]', t: T('Atidaryk kuprinę.'), on: 'sheet:bag' },
      { el: '.it:not(.on):not(.no)', t: T('Užsidėk šį daiktą.'), on: 'wear', skip: () => !Object.keys(g.owned).some(k => C.items[k] && !w(k)) },
      { el: '.dl-sheet .dl-x', t: T('Puiku! Dabar uždaryk.'), on: 'close', skip: () => $('.dl-sheet').hidden },
      { el: '.dl-dock [data-s="pets"]', t: T('Tau reikia draugo.'), on: 'sheet:pets', skip: () => H.pets.length > 0 },
      { el: '.pt', t: '', on: 'buddy', skip: () => H.pets.length > 0 },
      { el: '.dl-play', t: T('Viskas! Spausk „Žaisti“.'), on: 'sheet:play' }
    ]);
  };

  // ---------- Paspaudimai ----------
  const save = data => L.api({ action: 'gt', data: data });
  root.addEventListener('click', function (e) {
    const t = e.target.closest('button,a,[data-close]'); if (!t || t.disabled) return; const d = t.dataset;
    if (t.matches('.dl-ok')) { if (tut) { tut.i++; step(); } return; }
    if (t.matches('.dl-skip')) return endTut(true);
    if ('close' in d) return L.close();
    if (d.s === 'gift') return gift();
    if (d.s) return L.open(d.s);
    if (t.matches('.dl-hero')) { t.classList.remove('hero-jump'); void t.offsetWidth; t.classList.add('hero-jump'); setTimeout(() => t.classList.remove('hero-jump'), 1100); return emit('hero'); }
    if (d.slot) { view.slot = d.slot; return L.open('bag'); }
    if (d.pick) { view.sel = d.pick; root.querySelectorAll('.bk-r [data-pick]').forEach(b => b.setAttribute('aria-pressed', b === t)); $('.bk-l').innerHTML = PAGE[sheet](d.pick); return; }
    if (d.start) { root.querySelectorAll('[data-start]').forEach(b => b.setAttribute('aria-pressed', b === t)); const g = root.querySelector('[data-startok]'); g.disabled = false; g.dataset.startok = d.start; g.textContent = T('Būsiu šis'); t.classList.add('hero-jump'); setTimeout(() => t.classList.remove('hero-jump'), 900); return; }
    if (d.startok) return save({ start: d.startok }).then(r => { if (!r.ok) return; $('.dl-over').hidden = true; L.home(); after(); });
    if (d.wear) { const was = H.gt.scroll.length, back = sheet === 'items' ? 'items' : 'bag'; return save({ wear: d.wear }).then(() => { if (H.gt.scroll.length > was) found(H.gt.combo); if ('fromgift' in d) return nextGift(); L.open(back); emit('wear'); }); }
    if (d.ctype) { view.type = d.ctype; if (sheet === 'kcards') view.sel = ''; return L.open(sheet); }
    if (d.card && sheet === 'cards') return putCard(d.card);
    if ('auto' in d) return autoDeck();
    if (d.buddy) { const first = !H.pets.length; return save({ buddy: d.buddy }).then(() => { if ('fromgift' in d) return nextGift(); emit('buddy'); if (first) L.close(); else { L.open('pets'); L.home(); } }); }
    if (d.char) return L.api({ action: 'save', data: { species: d.char } }).then(() => { if ('fromgift' in d) return nextGift(); L.open('chars'); L.home(); });
    if (d.tab) { view.tab = d.tab; return L.open('top'); }
    if (d.game) { view.game = d.game; L.open('play'); $('.dl-body').scrollTop = 0; return emit('game'); }
    if ('back' in d) { view.game = ''; return L.open('play'); }
    if (d.bot) return L.start(view.game, d.bot);
    if (d.inv) { t.disabled = true; return L.api({ action: 'invite', to: d.inv, game: view.game, mode: 'fair' }).then(r => { if (r.ok) { L.toast(T('Kvietimas išsiųstas. Laukiame draugo.')); L.play(r.id); } else t.disabled = false; }); }
    if (d.acc) return L.api({ action: 'accept', id: d.acc }).then(r => { if (r.ok) L.play(r.id); else pollInv(); });
    if (d.dec) return L.api({ action: 'decline', id: d.dec }).then(pollInv);
    if (d.go) return L.play(d.go);
    if (d.openbox) { if (opening) return; opening = true; t.classList.add('op'); return L.api({ action: 'box', id: d.openbox }).then(r => { setTimeout(() => { opening = false; if (r.ok) reveal(r.item); else { $('.dl-over').hidden = true; L.home(); } }, 650); }); }
    if ('later' in d) { $('.dl-over').hidden = true; return L.home(); }
    if ('nextgift' in d) return nextGift();
    if ('replay' in d) return save({ tut: null }).then(L.dojoTut);
    if (d.test) return test(d.test);
  });
  function nextGift() { emit('giftend'); if ((H.boxes || []).length && !tut) gift(); else { $('.dl-over').hidden = true; L.home(); } }
  function found(k) { const el = $('.dl-over'); el.hidden = false; el.className = 'dl-over gift shown'; el.innerHTML = '<div class="gf"><p class="nw">' + T('Atradai slaptą derinį!') + '</p><div class="gf-cb">' + k.split('+').map(t => L.sign(t)).join('') + '</div><h2>' + esc(C.combos[k][0]) + '</h2><p>' + esc(C.combos[k][1]) + '</p><div class="gf-b"><button type="button" class="dl-b pri" data-nextgift>' + T('Gerai') + '</button></div></div>'; }
  function test(what) {
    const say = { reset: T('Ištrinti šio kovotojo daiktus, kortas ir gyvūnėlius ir pradėti iš naujo?'), style: T('Pikselių stilių matys visi. Grąžinti tušą galėsi Dojo testavimo skiltyje.') }[what]; if (say && !confirm(say)) return;
    const p = { boxes: { boxes: 3 }, all: { all_items: 1 }, reset: { reset: 1 }, style: { style: 'pikseliai' } }[what];
    (what === 'tut' ? save({ tut: null }) : L.api(Object.assign({ action: 'test' }, p))).then(() => { if (what === 'style' || what === 'reset') return location.assign(G.urls.dojo); L.toast(T('Padaryta')); L.open('test'); if (what === 'tut') L.dojoTut(); });
  }
  root.addEventListener('change', function (e) {
    const t = e.target; if (t.matches('[data-allow]')) L.api({ action: 'save', data: { invites: t.checked ? 1 : 0 } });
    if (t.matches('[data-tl]')) L.api({ action: 'test', level: t.value }).then(() => { L.toast(T('Padaryta')); L.home(); });
    if (t.matches('[data-tb]')) L.api({ action: 'test', belt: t.value }).then(() => { L.toast(T('Padaryta')); L.home(); });
  });
  root.addEventListener('input', function (e) { if (!e.target.matches('.dl-q')) return; view.q = e.target.value; const p = e.target.selectionStart; L.open('play'); const n = $('.dl-q'); n.focus(); n.setSelectionRange(p, p); });
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (tut) return endTut(true); if (!$('.dl-over').hidden) { if ($('.dl-over').matches('.start')) return; $('.dl-over').hidden = true; return L.home(); } if (!$('.dl-sheet').hidden) L.close(); } });

  // ---------- Pradžia ----------
  // Pirmas kovotojas: renkasi pats iš kelių, kad ne visi vaikai pradėtų vienodi
  function firstHero() {
    const el = $('.dl-over'); el.hidden = false; el.className = 'dl-over start';
    el.innerHTML = '<div class="fs"><h2>' + T('Išsirink savo kovotoją') + '</h2><p>' + T('Kitus gausi dovanų, kai kils lygis.') + '</p><div class="ch">' + C.charStart.map(k => '<button type="button" data-start="' + k + '" aria-pressed="false">' + L.heroPic({ species: k, belt: H.belt }) + '<b>' + esc(charName(k)) + '</b></button>').join('') + '</div><button type="button" class="dl-b pri" data-startok disabled>' + T('Paspausk, kuris patinka') + '</button></div>';
  }
  const after = () => {
    if (G.open) { L.open(G.open); if (G.game) { view.game = G.game; L.open('play'); } return; }
    if (!L.seen('dojo') || /[?&]pamoka=1/.test(location.search)) setTimeout(L.dojoTut, 500);
  };
  const boot = () => {
    shell(); L.home(); pollInv();
    if (G.match) return L.play(G.match);
    if (!A.inkId(H.species)) return firstHero();
    after();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);
})();
