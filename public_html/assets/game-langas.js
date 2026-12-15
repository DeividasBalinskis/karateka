/* Dojo langas (tušo stilius, „5 tipų“ sistema): įprastas svetainės puslapis, o po antrašte - scena su tavo kovotoju ir gyvūnėliu.
   Čia: scena, inventorius (kovotojai, gyvūnėliai, daiktai, kortos), žaidimo pasirinkimas, lyderiai, dovanos, trumpas mokymas. Patys žaidimai - game-dvikovos.js.
   Duomenys: window.GAME (app/game_ui.php game_window_html), veiksmai - zaidimas.php. */
(function () {
  'use strict';
  const G = window.GAME, root = document.getElementById('dl');
  if (!G || !root) return;
  const A = window.GameArt, T = window.tr || (s => s), C = G.gt;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = s => root.querySelector(s), $$ = s => root.querySelectorAll(s), TYPES = Object.keys(C.types), SLOTS = Object.keys(C.slots);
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
    ugnis: '<path fill="currentColor" d="M13.400.600c.3 4.600 6.500 7.600 6.500 14 0 3.900-2.200 6.900-5.600 8.900 1.300-2.700.7-5.400-2.200-8.500-2.900 3.100-3.700 5.800-2.400 8.500-3.500-2-5.600-5-5.600-8.700 0-3.500 1.800-5.600 2.900-8.600 1.200 1.200 1.900 2.300 2.200 3.700 2.500-2.200 4-5.300 4.200-9.300z"/>',
    zeme: '<path fill="currentColor" d="M1.500 19.500 8.500 6.500l4 7 2.800-4.500 7.200 10.500z"/>',
    vanduo: '<path d="M2 15.500c3.500 0 3.200-6.500 8.500-8.500 4.200-1.500 8 1 8 4.200 0 2.300-2.200 3.300-3.800 2M2 19.800c4 1 6-1 10-1s6 2 10 1"/>',
    vejas: '<path d="M3 9h11c4 0 4-5.200 1-5.200-2 0-2.200 2-1 2.700M3 13h15c4 0 4 5.200 1 5.200-2 0-2.200-2-1-2.700M3 17h7.500c3 0 3 4 .8 4"/>',
    zaibas: '<path fill="currentColor" d="M14 1.500 4.500 13.500h6L8 22.500 19.500 10h-6.200z"/>'
  };
  L.sign = (t, cls) => '<svg class="sg sg-' + t + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + SIGN[t] + '</svg>';
  const signs = combo => combo.split('+').map(t => L.sign(t)).join('');
  const stars = n => '<span class="st" role="img" aria-label="' + n + ' ' + T('žvaigždutės iš 3') + '">' + '<i class="on"></i>'.repeat(n) + '<i></i>'.repeat(3 - n) + '</span>';
  const starOf = q => C.stars.filter(x => q >= x).length, qty = k => H.gt.owned[k] || 0;
  const need = q => { const s = starOf(q); return s >= 3 ? '' : q + ' / ' + C.stars[s]; };
  const itemImg = L.itemImg = k => { const it = C.items[k]; return '<img src="' + C.img + it[0] + '-' + it[1] + '.webp" width="160" height="160" alt="" loading="lazy">'; };
  const CI = (G.catalog.inkImg || '') + 'kortos/';
  const charName = k => (G.catalog.chars[k] || {}).n || '', petName = k => (G.catalog.pets[k] || {}).n || '', accOf = t => C.types[t].acc || C.types[t].n;
  L.heroPic = art => A.hero({ species: art.species, belt: art.belt });
  L.cardHtml = (k, o) => {
    o = o || {}; const c = C.cards[k], ty = C.types[c[1]];
    return '<span class="kc r' + c[3] + (o.cls ? ' ' + o.cls : '') + '" style="--t:var(--t-' + c[1] + ')"><img src="' + CI + c[4] + '.webp" width="400" height="400" alt="" loading="lazy" draggable="false"><b class="kn">' + c[2] + '</b>' + L.sign(c[1]) +
      '<span class="kx"><span class="cn">' + esc(c[0]) + '</span><span class="kr"><b>+2</b> ' + esc(ty.rule) + '</span></span>' + (o.stars ? stars(starOf(qty(k))) : '') + '</span>';
  };
  const ic = (n, c) => A.icon(n, c), line = d => '<svg viewBox="0 0 24 24" class="px-ic ink-ic" aria-hidden="true">' + d + '</svg>';
  const X = line('<path d="M5 5l14 14M19 5 5 19"/>'), OK = line('<path d="m5 12.500 4.500 4.500L19 7.500"/>'), BACK = line('<path d="M14 5l-7 7 7 7"/>');
  const LOCK = line('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'), PLAY = line('<path d="M7 4.500v15l12.500-7.500z" fill="currentColor"/>');
  const CUP = line('<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 3 5M17 6h3c0 3-1 5-3 5M12 14v4M8 20h8"/>'), ASK = line('<path d="M8.500 9a3.500 3.500 0 1 1 5 3.200c-1 .6-1.500 1.200-1.500 2.300M12 18v.5"/>');

  // ---------- Bendros dalys ir dvikovoms: scenos dydis, kas ką įveikia, kovotojo kortelė ----------
  /** Scena - vieta po svetainės antrašte (px nuo lango viršaus). Aukštis yra ir CSS kintamasis --st-h */
  L.stage = function () { const r = root.getBoundingClientRect(); return { top: Math.round(r.top), height: Math.round(r.height), width: Math.round(r.width), bottom: Math.round(r.bottom) }; };
  const stageVar = () => root.style.setProperty('--st-h', Math.round(root.getBoundingClientRect().height) + 'px');
  if (window.ResizeObserver) new ResizeObserver(stageVar).observe(root); addEventListener('resize', stageVar); stageVar();
  /** Penkių ženklų ratas: rodyklė eina nuo stipresnio prie to, kurį jis įveikia. o.on - paryškintas tipas, o.row - viena eilutė */
  const RING = TYPES.slice(1).reduce(r => r.concat(C.types[r[r.length - 1]].beats), [TYPES[0]]);
  L.ringHtml = function (o) {
    o = o || {}; const beats = t => C.types[t].beats, say = RING.map(t => T('{a} įveikia {b}', { a: C.types[t].n, b: accOf(beats(t)) })).join(', ');
    const cls = t => !o.on ? '' : t === o.on ? ' on' : beats(o.on) === t ? ' lose' : beats(t) === o.on ? ' beat' : ' dim';
    const one = (t, pos) => '<span class="rg-t' + cls(t) + '" data-t="' + t + '" style="--t:var(--t-' + t + ');' + (pos || '') + '">' + L.sign(t) + '<b>' + esc(C.types[t].n) + '</b></span>';
    if (o.row) return '<div class="rg row" role="img" aria-label="' + esc(say) + '">' + RING.map(t => one(t) + '<i class="rg-a"></i>').join('') + one(RING[0]) + '</div>';
    const at = i => { const a = (i * 72 - 90) * Math.PI / 180; return [100 + 72 * Math.cos(a), 100 + 72 * Math.sin(a)]; }, xy = i => at(i).map(v => v.toFixed(1)).join(' ');
    const mark = (id, c) => '<marker id="' + id + '" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path class="mk' + c + '" d="M0 0 10 5 0 10z"/></marker>';
    return '<div class="rg" role="img" aria-label="' + esc(say) + '"><svg viewBox="0 0 200 200" aria-hidden="true"><defs>' + mark('rgm', '') + mark('rgn', ' on') + '</defs>' +
      RING.map((t, i) => '<path class="' + (t === o.on ? 'on' : '') + '" d="M' + xy(i + .34) + 'A72 72 0 0 1 ' + xy(i + .66) + '" marker-end="url(#' + (t === o.on ? 'rgn' : 'rgm') + ')"/>').join('') + '</svg>' +
      RING.map((t, i) => one(t, 'left:' + (at(i)[0] / 2).toFixed(1) + '%;top:' + (at(i)[1] / 2).toFixed(1) + '%')).join('') + '<em>' + T('Rodyklė rodo, ką įveikia') + '</em></div>';
  };
  const POW = { ugnis: ['hit', ''], zeme: ['counter', ' %'], vanduo: ['hp', ''], vejas: ['dodge', ' %'], zaibas: ['crit', ' %'] };
  /** Kortelė „kas su juo“: gyvūnėlis, užsidėti daiktai ir ką kiekvienas duoda. side = {name, pet, on:[daiktų raktai], pts, pow?, combo?} */
  L.infoHtml = function (side) {
    const s = side || {}, pet = s.pet && (s.pet.species || s.pet), on = (Array.isArray(s.on) ? s.on : Object.keys(s.on || {}).map(k => s.on[k])).filter(k => C.items[k]), pts = s.pts || {};
    const rows = TYPES.filter(t => on.some(k => C.items[k][1] === t)).map(t => {
      const its = on.filter(k => C.items[k][1] === t), n = Math.round(C.types[t].per * (pts[t] || 0)), all = s.pow && t !== 'ugnis' ? s.pow[POW[t][0]] + POW[t][1] : '';
      return '<li style="--t:var(--t-' + t + ')"><span class="in-i n' + its.length + '">' + its.map(itemImg).join('') + '</span><span class="in-t"><b>' + its.map(k => esc(C.items[k][2])).join(', ') + '</b><small>' + L.sign(t) + esc(C.types[t].say) + '</small></span><span class="in-n"><b>+' + n + POW[t][1] + '</b>' + (all ? '<small>' + T('iš viso {n}', { n: all }) + '</small>' : '') + '</span></li>';
    }).join('');
    return '<div class="dl-info">' + (s.name ? '<h3>' + esc(s.name) + '</h3>' : '') +
      (pet && C.petDo[pet] ? '<div class="in-pet" style="--t:var(--t-' + C.pets[pet] + ')">' + A.pet(pet) + '<span class="in-t"><b>' + esc((G.catalog.pets[pet] || {}).n || '') + '</b><small>' + L.sign(C.pets[pet]) + esc(C.petDo[pet][0]) + '. ' + esc(C.petDo[pet][1]) + '.</small><small>' + T('Padeda žaidime „Keturi iš eilės“.') + '</small></span></div>' : '') +
      (rows ? '<ul>' + rows + '</ul>' : '<p class="in-no">' + T('Be daiktų') + '</p>') +
      (s.combo && C.combos[s.combo] ? '<p class="in-c"><span class="in-i">' + s.combo.split('+').map(t => L.sign(t)).join('') + '</span><span class="in-t"><b>' + esc(C.combos[s.combo][0]) + '</b><small>' + esc(C.combos[s.combo][1]) + '.</small></span></p>' : '') + '</div>';
  };
  /** Ta pati kortelė prie elemento: užvedus pelę, pasiekus klaviatūra arba palietus. get() grąžina infoHtml duomenis (null - nerodyti) */
  let tip = null;
  L.info = function (el, get) {
    if (!el) return; const had = el._info; el._info = get; if (had) return;
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') tipShow(el); }); el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') L.infoHide(el); });
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) tipShow(el); }); el.addEventListener('blur', () => L.infoHide(el));
    el.addEventListener('click', e => { if (e.pointerType === 'mouse') return; if (tip && tip._for === el) L.infoHide(); else tipShow(el); });
  };
  function tipShow(el) {
    const d = el._info && el._info(); if (!d) return; L.infoHide(); const w = tip = document.createElement('div'); w.className = 'dl-info-w'; w._for = el; w.setAttribute('role', 'tooltip'); w.innerHTML = L.infoHtml(d); root.appendChild(w);
    // šalia elemento, scenos ribose: toje pusėje, kur daugiau vietos (Dojo viduryje - dešinėje: kairėje sėdi gyvūnas); kur netelpa (telefone) - viršuje arba apačioje, kur mažiau uždengia
    const s = L.stage(), r = el.getBoundingClientRect(), bw = w.offsetWidth, bh = w.offsetHeight, gap = 8; const mid = (s.width - bw) / 2, c = s.width / 2;
    let x = r.right < c ? Math.min(r.right + gap, mid) : r.left > c ? Math.max(r.left - bw - gap, mid) : s.width - r.right >= bw + gap * 2 ? r.right + gap : r.left - bw - gap, y = r.top + r.height / 2 - bh / 2;
    if (x < gap || x + bw > s.width - gap) { x = Math.max(gap, Math.min(s.width - bw - gap, r.left + r.width / 2 - bw / 2)); y = s.top + gap + bh - r.top <= r.bottom - (s.bottom - gap - bh) ? s.top + gap : s.bottom - gap - bh; }
    w.style.left = Math.round(x) + 'px'; w.style.top = Math.round(Math.max(gap, Math.min(s.height - bh - gap, y - s.top))) + 'px';
  }
  L.infoHide = function (el) { if (tip && (!el || tip._for === el)) { tip.remove(); tip = null; } };
  document.addEventListener('pointerdown', e => { if (tip && !tip._for.contains(e.target)) L.infoHide(); });

  // ---------- Scena: kovotojas, gyvūnėlis, du mygtukai. Dėžučių nėra: žodžiai stovi ant rūko, juos įrėmina temos augalai ----------
  const TEP = '<svg class="tep" viewBox="0 0 240 64" preserveAspectRatio="none" aria-hidden="true"><path d="M9 35c0-13 24-21 62-23 46-2 96 1 141-2 12-1 19 3 11 8l13 4-15 5 17 5-19 5 11 5-16 4c-42 8-96 8-146 7C34 52 9 48 9 35z"/><path d="M26 10C84 3 150 5 206 5c-52 4-120 2-180 5zM40 58c58 4 112 4 160-2-44 10-108 10-160 2z"/></svg>';   // teptuko potėpis po „Žaisti“
  const rnd = (a, b) => a + Math.random() * (b - a), bit = css => '<i style="--c:' + Math.floor(rnd(0, 4)) + ';--s:' + Math.round(rnd(14, 26)) + 'px;--dr:' + Math.round(rnd(-130, 130)) + 'px;' + css + '"></i>';   // žiedlapis, lapelis - temos --p-dalele
  function shell() {
    const tool = (s, icon, label) => '<button type="button" class="dl-ib" data-s="' + s + '" aria-label="' + label + '">' + icon + '<span class="lb" aria-hidden="true">' + label + '</span></button>';
    root.innerHTML = '<h1 class="dl-sr">' + T('Dojo') + '</h1><div class="dl-air" aria-hidden="true">' + Array.from({ length: 8 }, (x, i) => { const d = rnd(17, 29); return bit('left:' + Math.round(i * 12.5 + rnd(1, 11)) + '%;--d:' + d.toFixed(1) + 's;--w:-' + rnd(0, d).toFixed(1) + 's'); }).join('') + '</div>' +
      '<div class="dl-home"><div class="dl-id"><button type="button" class="dl-lv" data-s="xp"></button><div class="dl-ty"></div><div class="dl-heroes"></div></div>' +
      '<div class="dl-tools">' + tool('gift', ic('dovana') + '<b class="nb"></b>', T('Atidaryk dovaną')) + tool('top', CUP, T('Lyderiai')) + tool('help', ASK, T('Pagalba')) + '</div>' +
      '<div class="dl-fig"><div class="dl-pet"><div></div><button type="button" class="dl-hit" data-me="pet"></button></div><div class="dl-hero" data-gyvas><div></div><button type="button" class="dl-hit" data-me="hero" aria-label="' + T('Tavo kovotojas') + '"></button></div></div>' +
      '<aside class="dl-lead" aria-label="' + T('Lyderiai') + '"></aside>' +
      '<div class="dl-ctl"><button type="button" class="dl-play" data-s="play">' + TEP + PLAY + '<span>' + T('Žaisti') + '</span></button><button type="button" class="dl-bag" data-s="inv">' + ic('kuprine') + '<span>' + T('Inventorius') + '</span></button></div></div>' +
      '<div class="dl-game" hidden></div><div class="dl-dim" data-close></div>' +
      '<section class="dl-sheet" role="dialog" aria-modal="false" hidden><header><h2 tabindex="-1"></h2><div class="iv-t" role="tablist" aria-label="' + T('Inventorius') + '"></div><button type="button" class="dl-x" data-close aria-label="' + T('Uždaryti') + '">' + X + '</button></header><div class="dl-body"></div></section>' +
      '<div class="dl-call"></div><div class="dl-over" hidden></div><div class="dl-tut" hidden><i></i><div><p></p><button type="button" class="dl-ok">' + T('Gerai') + '</button><button type="button" class="dl-skip">' + T('Praleisti mokymą') + '</button></div></div><p class="dl-toast" role="status" hidden></p>';
    // Užvedus pelę ar palietus save arba gyvūnėlį - kas su tavimi ir ką duoda. Per mokymą ir atidarius langą kortelė netrukdo
    const me = () => tut || sheet ? null : { name: H.name, pet: H.pet, on: H.gt.on, pts: H.gt.pts, pow: H.gt.pow, combo: H.gt.combo };
    $$('.dl-hit').forEach(b => L.info(b, me));
    // Vainikas sujuda - nukrenta keli žiedlapiai
    const air = $('.dl-air'), fall = e => {
      const b = e.target.closest && e.target.closest('.dl-ctl button'); if (!b || air.childElementCount > 18 || e.type === 'pointerover' && (e.pointerType !== 'mouse' || b.contains(e.relatedTarget)) || e.type === 'focusin' && !b.matches(':focus-visible')) return;
      const r = b.getBoundingClientRect(), s = L.stage();
      for (let i = 0; i < 5; i++) air.insertAdjacentHTML('beforeend', bit('left:' + Math.round(r.left + r.width * (i + rnd(.1, .9)) / 5) + 'px;top:' + Math.round(r.top - s.top + r.height * rnd(.1, .8)) + 'px;--w:' + rnd(0, .25).toFixed(2) + 's').replace('<i', '<i class="b"'));
    };
    ['pointerover', 'pointerdown', 'focusin'].forEach(n => $('.dl-ctl').addEventListener(n, fall)); air.addEventListener('animationend', e => { if (e.target.matches('.b')) air.removeChild(e.target); });
  }
  const typeChips = L.typeChips = pts => TYPES.filter(t => pts[t]).map(t => '<span class="tp" title="' + esc(C.types[t].n) + '">' + L.sign(t) + pts[t] + '</span>').join('');
  let heroKey = '', petKey = null;
  L.home = function () {
    const g = H.gt, x = H.xp, pet = H.pet ? H.pet.species : '', nb = (H.boxes || []).length, chips = typeChips(g.pts), left = T('Iki dovanos: {n} tšk.', { n: Math.max(0, x.need) });
    $('.dl-lv').innerHTML = '<b>' + x.level + '</b><span><strong>' + esc(H.name) + '</strong><i class="pr"><u style="width:' + Math.min(100, x.pct || 0) + '%"></u></i><small>' + left + '</small></span>';
    $('.dl-lv').setAttribute('aria-label', H.name + ', ' + T('{n} lygis', { n: x.level }) + '. ' + left);
    $('.dl-ty').innerHTML = chips ? '<span class="tps">' + chips + (g.combo ? '<em>' + esc(C.combos[g.combo][0]) + '</em>' : '') + '</span>' : '';
    const hk = H.species + H.belt; if (hk !== heroKey) { $('.dl-hero > div').innerHTML = L.heroPic(H); if (heroKey) A.act($('.dl-hero'), 'win', { hold: 500 }); heroKey = hk; }
    if (pet !== petKey) { $('.dl-pet > div').innerHTML = pet ? A.pet(pet) : ''; $('.dl-pet').hidden = !pet; $('.dl-pet .dl-hit').setAttribute('aria-label', petName(pet)); if (petKey !== null && pet) A.petAct($('.dl-pet'), 'hop'); petKey = pet; }
    $('.dl-heroes').innerHTML = G.heroes.length > 1 ? G.heroes.map(h => '<a class="dl-b' + (h.id === H.id ? ' on' : '') + '" href="' + G.heroUrl.replace('HID', h.id) + '"' + (h.id === H.id ? ' aria-current="true"' : '') + '>' + esc(h.name) + '</a>').join('') : '';
    $('.dl-lead').innerHTML = '<h2>' + T('Šio mėnesio lyderiai') + '</h2>' + (g.leaders.length ? '<ol>' + g.leaders.slice(0, 3).concat(g.leaders.filter((r, i) => i > 2 && r.me)).map(leadRow).join('') + '</ol>' : '<p>' + T('Ateik į treniruotę ir būk pirmas.') + '</p>') + '<button type="button" class="dl-ln" data-s="top">' + T('Visas sąrašas') + '</button>';
    const gift = $('.dl-tools [data-s="gift"]'); gift.hidden = !nb; gift.querySelector('.nb').textContent = nb > 1 ? nb : '';
    drawInv(); layout();
  };
  const leadRow = r => '<li class="' + (r.me ? 'me' : '') + '"><b>' + r.pos + '</b><span>' + esc(r.name) + '</span><em>' + r.pts + '</em></li>';
  // Kur stovėti: kalva lieka ten pat, kur ir kituose puslapiuose (foną stumia tik jei netelpa), o dydžiai - pagal laisvą vietą
  function layout() {
    if (root.classList.contains('in-game')) return;
    const s = L.stage(), W = innerWidth, V = innerHeight, tall = W <= V, phone = W <= 768, crest = !tall ? .8 : document.body.dataset.theme === 'dunes' ? .735 : .67, pic = Math.max(V, W / (tall ? 2 / 3 : 1.5)), btn = $('.dl-ctl').offsetHeight, set = (k, v) => root.style.setProperty(k, Math.round(v) + 'px');
    const y = Math.min((V - pic) * .78 + pic * crest, s.bottom - btn - 22), want = phone ? Math.min(250, W * .587) : W < 1100 ? 290 : 360 * Math.max(.7, Math.min(1.5, W / 1440, V / 900));
    const fig = Math.max(90, Math.min(want, y - s.top - (phone && tall ? 84 : 16))), kov = fig / .78, pet = H.pet ? fig * .64 : 0;   // gyvūnėlis - apie pusę kovotojo ūgio
    const zeme = A.scena({ y: Math.round(y) }) - s.top; set('--gy', zeme); set('--kov', kov); set('--pw', pet); set('--cg', Math.max(14, Math.min(tall ? V * .07 : 56, (s.bottom - y - btn) / 2)));
    // Kovotojas su gyvūnėliu stovi per vidurį; šalia atverto lango - likusios vietos viduryje
    const free = sheet && W >= 1100 ? $('.dl-sheet').getBoundingClientRect().left : s.width, l = kov * .28 + pet * .8, r = kov * .34, k = Math.min(1, (free - 20) / (l + r));
    set('--dx', (free - s.width) / 2 + (pet ? (l - r) / 2 * k : 0)); root.style.setProperty('--ds', k.toFixed(3));
  }
  addEventListener('resize', () => { layout(); L.infoHide(); });
  new MutationObserver(layout).observe(document.body, { attributes: true, attributeFilter: ['data-theme'] });   // kitos temos kalva gali būti kitur

  // ---------- Langai ant scenos ----------
  const SH = {}, more = x => x && x.classList.toggle('more', x.scrollHeight - x.scrollTop - x.clientHeight > 8);   // yra dar žemiau - apačia išblunka
  root.addEventListener('scroll', e => { if (e.target.matches && e.target.matches('.dl-body, .iv-r, .iv-f')) more(e.target); }, true);
  addEventListener('resize', () => [$('.dl-body'), $('.iv-r, .iv-f')].forEach(more));
  L.open = function (name) {
    L.infoHide(); if (INV[name]) { if (view.tab !== name) view = { tab: name, deck: view.deck }; name = 'inv'; } else if (!SH[name]) return; else if (sheet !== name) view = {};
    const el = $('.dl-sheet'), body = $('.dl-body'), fresh = sheet !== name, was = $('.iv-r'), tab = body.dataset.tab; sheet = name;
    const r = SH[name](), top = fresh ? 0 : body.scrollTop, inner = was && tab === view.tab ? was.scrollTop : 0;
    el.dataset.s = name; el.querySelector('h2').textContent = r[0]; $('.iv-t').innerHTML = r[2] || ''; body.innerHTML = r[1]; body.dataset.tab = view.tab || ''; el.hidden = false; body.scrollTop = top; root.classList.add('has-sheet');
    if ($('.iv-r')) { sync(); $('.iv-r').scrollTop = inner; } layout(); [body, $('.iv-r, .iv-f')].forEach(more);
    if (fresh) { el.querySelector('h2').focus({ preventScroll: true }); emit('sheet:' + name); }
  };
  L.close = function () {
    L.infoHide(); const el = $('.dl-sheet'); if (el.hidden) return;
    if (view.deck && !deckOk(view.deck)) L.toast(T('Liko sena kaladė: naujoje trūko skaičiaus.'));
    el.hidden = true; const s = sheet; sheet = ''; view = {}; root.classList.remove('has-sheet'); L.home(); const b = $('.dl-home [data-s="' + s + '"]'); if (b) b.focus({ preventScroll: true }); emit('close');
  };

  // ---------- Inventorius: keturios skiltys, visur tas pats. Vienas paspaudimas parodo, antras (arba mygtukas) - naudoja ----------
  const drawn = Object.keys(G.catalog.ink), ownChars = () => (H.chars || []).filter(k => drawn.indexOf(k) >= 0), ownPets = () => H.pets.map(p => p.species);
  const typeOf = k => C.pets[k] || (C.items[k] || C.cards[k] || [])[1], save = data => L.api({ action: 'gt', data: data });
  const inGift = () => T('Rasi dovanoje. Iki jos liko {n} tšk.', { n: Math.max(0, H.xp.need) }), count = k => '<p class="pv-s">' + stars(starOf(qty(k))) + (need(qty(k)) ? '<small>' + need(qty(k)) + '</small>' : '') + '</p>';
  const INV = {
    chars: {
      n: T('Kovotojai'), ic: 'kimono', all: () => drawn, has: k => ownChars().indexOf(k) >= 0, used: k => H.species === k, name: charName, pic: k => L.heroPic({ species: k, belt: H.belt }),
      say: () => '<p>' + T('Kovotojas keičia tik išvaizdą. Stiprybę duoda daiktai.') + '</p>', where: () => T('Naują kovotoją gausi {n} lygyje. Kurį - staigmena.', { n: (Math.floor(H.xp.level / 5) + 1) * 5 }),
      use: k => L.api({ action: 'save', data: { species: k } }), first: () => drawn.indexOf(H.species) >= 0 ? H.species : ownChars()[0]
    },
    pets: {
      n: T('Gyvūnėliai'), ic: 'letena', all: () => Object.keys(C.pets), has: k => ownPets().indexOf(k) >= 0, used: k => !!H.pet && H.pet.species === k, name: petName, pic: k => A.pet(k),
      say: k => '<p><b>' + esc(C.petDo[k][0]) + '.</b> ' + esc(C.petDo[k][1]) + '.</p>', where: inGift, use: k => save({ buddy: k }), first: () => H.pet ? H.pet.species : ownPets()[0]
    },
    items: {
      n: T('Daiktai'), ic: 'blokas', all: () => Object.keys(C.items), has: k => qty(k) > 0, used: k => H.gt.on[C.items[k][0]] === k, name: k => C.items[k][2], pic: itemImg,
      say: k => { const t = typeOf(k), n = Math.round(C.types[t].per * Math.max(1, starOf(qty(k)))); return '<p>' + esc(C.types[t].say) + ': <b class="pv-n">+' + n + POW[t][1] + '</b></p>' + (qty(k) ? count(k) : ''); }, where: inGift, act: [T('Užsidėti'), T('Nusiimti')], off: 1,
      use: k => { const n = H.gt.scroll.length; return save({ wear: k }).then(r => { if (H.gt.scroll.length > n) found(H.gt.combo); return r; }); },
      first: () => SLOTS.map(s => H.gt.on[s]).find(Boolean) || Object.keys(C.items).find(qty) || Object.keys(C.items)[0]
    },
    cards: {
      n: T('Kortos'), ic: 'kortos', all: () => Object.keys(C.cards), has: k => qty(k) > 0, used: k => deck().indexOf(k) >= 0, name: k => C.cards[k][0], pic: k => L.cardHtml(k, { cls: 'mini' }),
      say: k => '<p>' + T('Įveikia {t}.', { t: esc(accOf(C.types[typeOf(k)].beats)) }) + ' <b class="pv-n">+2</b>, ' + esc(C.types[typeOf(k)].rule) + '.</p>' + (qty(k) ? count(k) : ''), where: inGift, act: [T('Dėti į kaladę'), T('Kaladėje')], use: putCard, first: () => deck()[0]
    }
  };
  const lock = '<span class="lk">' + LOCK + '</span>', cur = () => INV[view.tab];
  const blank = k => { const c = C.cards[k]; return '<span class="kc no" style="--t:var(--t-' + c[1] + ')"><b class="kn">' + c[2] + '</b>' + L.sign(c[1]) + '</span>'; };   // dar neturima korta
  // Kairė pusė: kas pasirinkta, ką duoda ir vienas mygtukas
  function preview() {
    const I = cur(), k = view.sel, has = I.has(k), on = has && I.used(k), t = typeOf(k), act = I.act || [T('Naudoti'), T('Naudojama')];
    return '<div class="pv-p' + (has ? '' : ' no') + '">' + (view.tab === 'cards' && !has ? blank(k) : I.pic(k)) + (has ? '' : lock) + '</div><div class="pv-d"><h3>' + (t ? L.sign(t) : '') + esc(I.name(k)) + '</h3>' + (has ? I.say(k) : (view.tab === 'chars' ? '' : I.say(k)) + '<p class="mut">' + I.where(k) + '</p>') + '</div>' +
      (has ? '<button type="button" class="dl-b pv-b' + (on ? ' is-on' : ' pri') + '" data-use="' + k + '"' + (on && !I.off ? ' disabled' : '') + '>' + (on && !I.off ? OK : '') + act[on ? 1 : 0] + '</button>' : '<span class="dl-b pv-b nil">' + LOCK + T('Dar neturi') + '</span>');
  }
  const tile = (k, name) => { const I = cur(), has = I.has(k), t = typeOf(k); return '<button type="button" class="tl" data-pick="' + k + '"' + (t ? ' style="--t:var(--t-' + t + ')"' : '') + '><span class="tl-p">' + (view.tab !== 'cards' || has ? I.pic(k) : blank(k)) + '</span>' + (name ? '<b>' + esc(I.name(k)) + '</b>' : '') + (has ? '' : lock) + '<span class="ck">' + OK + '</span></button>'; };
  const mystery = n => n > 0 ? '<span class="tl mys"><i>+' + n + '</i><small>' + T('dar paslaptis') + '</small></span>' : '';
  const heads = () => '<div class="gd-h">' + TYPES.map(t => '<span>' + L.sign(t) + '<b>' + esc(C.types[t].n) + '</b></span>').join('') + '</div>';
  // Pažymi, kas pasirinkta ir kas naudojama. Plytelių neperpiešia, kad piešiniai nemirgėtų
  function sync() {
    const I = cur(), l = $('.iv-l'); if (!l) return;
    $$('.iv-r [data-pick]').forEach(b => { const k = b.dataset.pick, has = I.has(k), on = has && I.used(k); b.classList.toggle('on', on); b.classList.toggle('no', !has); b.setAttribute('aria-pressed', view.sel === k); b.setAttribute('aria-label', I.name(k) + (on ? ', ' + T('naudojama') : has ? '' : ', ' + T('dar neturi'))); });
    const key = [view.sel, I.used(view.sel), I.has(view.sel), qty(view.sel)].join(); if (l._key !== key) { l._key = key; l.innerHTML = preview(); }
  }
  const GRID = {
    chars: () => { const own = ownChars(); return '<div class="gd nm">' + own.concat(drawn.filter(k => own.indexOf(k) < 0)).map(k => tile(k, 1)).join('') + mystery(C.book.chars - drawn.length) + '</div>'; },
    pets: () => {   // stulpelis - ženklas
      const by = TYPES.map(t => Object.keys(C.pets).filter(k => C.pets[k] === t)), rows = Math.max.apply(0, by.map(a => a.length)); let h = ''; for (let r = 0; r < rows; r++) h += by.map(a => a[r] ? tile(a[r]) : '<i></i>').join('');
      return '<p class="iv-s">' + T('Su savimi imi vieną. Jis padeda žaidime „Keturi iš eilės“.') + '</p>' + heads() + '<div class="gd">' + h + mystery(C.book.pets - Object.keys(C.pets).length) + '</div>';
    },
    items: () => '<div class="wr">' + SLOTS.map(s => { const k = H.gt.on[s]; return '<button type="button" data-' + (k ? 'worn="' + k : 'slot="' + s) + '"' + (k ? ' class="on"' : '') + '><i>' + (k ? itemImg(k) : '') + '</i><span><b>' + esc(C.slots[s]) + '</b><small>' + (k ? L.sign(typeOf(k)) + esc(C.types[typeOf(k)].n) : T('tuščia')) + '</small></span></button>'; }).join('') + '</div>' + heads() +
      SLOTS.map(s => '<h4 class="gd-s" data-sl="' + s + '">' + esc(C.slots[s]) + '</h4><div class="gd">' + TYPES.map(t => tile('i_' + s + '_' + t)).join('') + '</div>').join('') + power(H.gt),
    cards: () => {
      const d = deck(), by = {}, t0 = view.type, all = Object.keys(C.cards).filter(k => typeOf(k) === t0).sort((a, b) => (qty(b) > 0) - (qty(a) > 0) || C.cards[a][2] - C.cards[b][2] || C.cards[a][3] - C.cards[b][3]); d.forEach(k => { by[typeOf(k)] = k; });
      const num = n => d.filter(k => C.cards[k][2] === n).length, miss = [1, 2, 3, 4, 5].filter(n => !num(n));
      return '<div class="dk-h"><h3>' + T('Tavo kaladė') + '</h3><button type="button" class="dl-b" data-auto>' + T('Sudėk už mane') + '</button></div><div class="gd dk" role="tablist" aria-label="' + T('Tavo kaladė') + '">' +
        TYPES.map(t => '<button type="button" role="tab" data-deck="' + by[t] + '" aria-selected="' + (t0 === t) + '"' + (num(C.cards[by[t]][2]) > 1 ? ' class="bad"' : '') + ' aria-label="' + esc(C.types[t].n + ': ' + C.cards[by[t]][0] + ', ' + C.cards[by[t]][2]) + '">' + L.cardHtml(by[t], { cls: 'mini' }) + '</button>').join('') + '</div>' +
        '<p class="iv-s' + (miss.length ? ' bad' : '') + '">' + (miss.length ? T('Kiekvienas skaičius turi būti vieną kartą. Trūksta: {n}.', { n: miss.join(', ') }) : T('Kaladėje yra visi penki ženklai ir visi skaičiai nuo 1 iki 5, po vieną.')) + '</p>' +
        '<h3>' + T('Kas ką įveikia') + '</h3>' + L.ringHtml({ row: 1, on: t0 }) + '<div class="dk-h"><h3>' + L.sign(t0) + esc(C.types[t0].n) + '</h3><small>' + T('Turi {a} iš {b}', { a: all.filter(qty).length, b: all.length }) + '</small></div><div class="gd ks">' + all.map(k => tile(k)).join('') + '</div>';
    }
  };
  SH.inv = function () {
    const v = view; v.tab = v.tab || (H.pets.length ? 'items' : 'pets'); const I = INV[v.tab];
    const tabs = Object.keys(INV).map(k => { const J = INV[k], a = J.all(); return '<button type="button" role="tab" data-s="' + k + '" aria-selected="' + (k === v.tab) + '">' + ic(J.ic) + '<span><b>' + J.n + '</b><small>' + a.filter(J.has).length + ' / ' + a.length + '</small></span></button>'; }).join('');
    if (v.tab === 'pets' && !H.pets.length) return [T('Inventorius'), firstPet(), tabs];
    v.sel = v.sel || I.first(); if (v.tab === 'cards') v.type = v.type || typeOf(v.sel);
    return [T('Inventorius'), '<div class="iv iv-' + v.tab + '"><div class="iv-l" aria-live="polite"></div><div class="iv-r">' + GRID[v.tab]() + '</div></div>', tabs];
  };
  // Pirmas draugas: po vieną kiekvieno ženklo, renkasi pats
  const firstPet = () => '<div class="iv-f"><h3>' + T('Išsirink draugą') + '</h3><p>' + T('Jis padės tau žaidime „Keturi iš eilės“.') + '</p><div class="pt">' + C.petStart.map(s => '<button type="button" data-first="' + s + '" aria-pressed="false" style="--t:var(--t-' + C.pets[s] + ')">' + '<span class="fr-p">' + A.pet(s) + '</span><span><b>' + L.sign(C.pets[s]) + esc(petName(s)) + '</b><em>' + esc(C.petDo[s][0]) + '</em><small>' + esc(C.petDo[s][1]) + '</small></span></button>').join('') + '</div><button type="button" class="dl-b pri" data-buddy disabled>' + T('Paspausk, kuris patinka') + '</button></div>';
  function power(g) {
    const p = g.pow, val = { ugnis: '+' + p.hit, zeme: p.counter + ' %', vanduo: p.hp, vejas: p.dodge + ' %', zaibas: p.crit + ' %' }, f = g.scroll, all = Object.keys(C.combos);
    return '<h3>' + T('Tavo galia kovoje') + '</h3><ul class="pw">' + TYPES.map(t => '<li' + (g.pts[t] ? '' : ' class="nil"') + '>' + L.sign(t) + '<span>' + esc(C.types[t].say) + '</span><b>' + val[t] + '</b></li>').join('') + '</ul>' +
      '<h3>' + T('Slapti deriniai') + ' <small>' + f.length + ' / ' + all.length + '</small></h3>' +
      (f.length ? '<ul class="sc">' + f.map(k => '<li' + (g.combo === k ? ' class="now"' : '') + '><i>' + signs(k) + '</i><span><b>' + esc(C.combos[k][0]) + '</b><small>' + esc(C.combos[k][1]) + '.</small></span></li>').join('') + '</ul>' : '') +
      (f.length < all.length ? '<p class="mut">' + T('Užsidėk du vieno ženklo ir du kito ženklo daiktus. Kas nutiks?') + '</p><ul class="sc-n">' + all.filter(k => f.indexOf(k) < 0).map(k => '<li aria-label="' + esc(k.split('+').map(t => C.types[t].n).join(' + ')) + ': ' + T('dar neatrasta') + '">' + signs(k) + '<b>?</b></li>').join('') + '</ul>' : '');
  }
  function use(k) {
    const I = cur(), tab = view.tab; if (view.busy) return; view.busy = 1; view.sel = k;
    Promise.resolve(I.use(k)).then(r => { view.busy = 0; L.home(); if (sheet !== 'inv' || view.tab !== tab) return; if (tab === 'items' || tab === 'cards') L.open(tab); else sync(); if (r && r.ok) emit('use'); });
  }
  function pick(k) { const I = cur(); if (view.sel === k && I.has(k) && !I.used(k)) return use(k); view.sel = k; sync(); }
  const deck = () => view.deck || H.gt.deck, deckOk = d => new Set(d.map(k => C.cards[k][2])).size === 5;
  function setDeck(d) { view.deck = d; return deckOk(d) ? save({ deck: d }) : null; }
  function autoDeck() {   // atsitiktinė tinkama kaladė iš turimų kortų
    const got = []; let ok = false;
    const rec = (i, nums) => {
      if (i === 5) { ok = true; return; }
      const c = Object.keys(C.cards).filter(k => qty(k) && typeOf(k) === TYPES[i] && nums.indexOf(C.cards[k][2]) < 0).sort(() => Math.random() - .5);
      for (const k of c) { got[i] = k; rec(i + 1, nums.concat(C.cards[k][2])); if (ok) return; }
    };
    rec(0, []); if (!ok) return; view.sel = got.find(k => typeOf(k) === view.type); setDeck(got.slice()); L.open('cards');
  }
  function putCard(k) {   // jei skaičius jau užimtas - kitas ženklas, jei gali, pasiima senąjį skaičių
    const d = deck().slice(), i = d.findIndex(x => typeOf(x) === typeOf(k)), old = C.cards[d[i]][2], n = C.cards[k][2], j = d.findIndex((x, y) => y !== i && C.cards[x][2] === n); d[i] = k;
    if (j >= 0 && old !== n) { const s = Object.keys(C.cards).find(x => qty(x) && typeOf(x) === typeOf(d[j]) && C.cards[x][2] === old); if (s) d[j] = s; }
    return setDeck(d);
  }

  // ---------- Lygis, lyderiai, žaidimai, pagalba ----------
  SH.xp = function () {
    const next = H.gt.nextGifts || [], ways = H.xpWays || [], log = H.xpLog || [], row = (a, b) => '<li><b>' + a + '</b><span>' + b + '</span></li>';
    return [T('{n} lygis', { n: H.xp.level }), '<p>' + T('Aktyvumo taškus gauni klube. Kiekvienas lygis duoda dovaną.') + '</p><h3>' + T('Artimiausios dovanos') + '</h3><ul class="ls">' + next.map(n => row(T('{n} lygis', { n: n[0] }), esc(n[1]))).join('') + row(T('Ši savaitė'), T('Baigti žaidimai: {a} iš {b}', { a: H.gt.week[0], b: H.gt.week[1] })) + '</ul>' +
      (log.length ? '<h3>' + T('Paskutiniai taškai') + '</h3><ul class="ls">' + log.map(l => row('+' + l.p, esc(l.n) + (l.e ? ' · ' + esc(l.e) : '') + '<small>' + esc(l.d) + '</small>')).join('') + '</ul>' : '') + '<h3>' + T('Už ką gauni taškų') + '</h3><ul class="ls">' + ways.map(w => row('+' + w.p, esc(w.n))).join('') + '</ul>'];
  };
  SH.top = function () {
    const tabs = view.rank, now = view.tab2 || 'men', g = H.gt, list = rows => '<ol class="ld">' + rows.map(leadRow).join('') + '</ol>', tab = (k, n) => '<button type="button" role="tab" data-tab="' + k + '" aria-selected="' + (now === k) + '">' + esc(n) + '</button>';
    if (!tabs) L.api({ ranks: 1 }).then(d => { if (d.ok && sheet === 'top') { view.rank = d.ranks; L.open('top'); } });
    const r = (tabs || []).find(x => x.k === now);
    return [T('Lyderiai'), '<div class="tb" role="tablist">' + tab('men', T('Šis mėnuo')) + (tabs || []).map(x => tab(x.k, x.n)).join('') + '</div>' + (!r ? '<p>' + T('Daugiausia aktyvumo taškų šį mėnesį.') + '</p>' + (g.leaders.length ? list(g.leaders) : '<p class="mut">' + T('Ateik į treniruotę ir būk pirmas.') + '</p>')
      : '<p>' + T('Daugiausia pergalių prieš draugus šį sezoną.') + '</p>' + (r.rows.length ? list(r.rows) : '<p class="mut">' + T('Dar niekas nelaimėjo. Pakviesk draugą!') + '</p>'))];
  };
  const GAMES = L.GAMES = { kova: [T('Karate kova'), T('Pulk ir ginkis tuo pačiu metu'), 'kova'], keturi: [T('Keturi iš eilės'), T('Tau padeda gyvūnėlis'), 'keturi'], kortos: [T('Kortų dvikova'), T('Kortą renkiesi slapta'), 'kortos'] };
  const BOTS = { easy: ['turtle', 3, T('Senpai Bambukas'), T('Lengvas')], normal: ['frog', 7, T('Sensei Makivara'), T('Vidutinis')], hard: ['gdragon', 12, T('Meistras Drakonas'), T('Sunkus')] };
  // Žaidimo paveikslėlis: tavo kovotojas, tavo gyvūnėlis su žetonais, tavo kortos - aišku ir neskaitančiam
  const gamePic = k => k === 'kova' ? L.heroPic(H) : k === 'keturi' ? A.pet((H.pet || H.pets[0] || { species: C.petStart[0] }).species) + '<span class="g4"><i></i><i></i><i></i><i></i></span>' : H.gt.deck.slice(0, 3).map(c => L.cardHtml(c, { cls: 'mini' })).join('');
  SH.play = function () {
    const g = view.game, wk = H.gt.week;
    if (!g) return [T('Ką žaisime?'), '<div class="gm">' + Object.keys(GAMES).map(k => '<button type="button" data-game="' + k + '"><i class="gp gp-' + k + '" aria-hidden="true">' + gamePic(k) + '</i><span><b>' + GAMES[k][0] + '</b><small>' + GAMES[k][1] + '</small></span></button>').join('') + '</div>' +
      '<p class="wk"><span class="wk-d" aria-hidden="true">' + Array.from({ length: wk[1] }, (_, i) => '<i class="' + (i < wk[0] ? 'on' : '') + '"></i>').join('') + '</span>' + (wk[0] >= wk[1] ? T('Savaitės dovana uždirbta.') : T('Trys baigti žaidimai per savaitę duoda dovaną. Dabar: {a} iš {b}.', { a: wk[0], b: wk[1] })) + '</p>' +
      '<p class="mr"><span>' + T('Daugiau žaidimų') + ':</span><a class="dl-ln" href="' + G.urls.greita + '">' + T('Greita kova') + '</a><a class="dl-ln" href="' + G.urls.ritmas + '">' + T('Kata ritmas') + '</a></p>'];
    if (!view.friends) L.api({ heroes: 1 }).then(d => { view.friends = d.heroes || []; if (sheet === 'play' && view.game) friends(); });
    return [GAMES[g][0], '<button type="button" class="dl-ln" data-back>' + BACK + T('Kitas žaidimas') + '</button><h3>' + T('Prieš kompiuterį') + '</h3><div class="bt">' + Object.keys(BOTS).map(k => '<button type="button" data-bot="' + k + '"><span class="fr-p">' + L.heroPic({ species: BOTS[k][0], belt: BOTS[k][1] }) + '</span><b>' + BOTS[k][3] + '</b><small>' + BOTS[k][2] + '</small></button>').join('') + '</div>' +
      '<h3>' + T('Prieš draugą') + '</h3>' + (g === 'kova' ? '<p class="mut">' + T('Prieš draugą visų daiktai skaičiuojami vienodai.') + '</p>' : '') + '<input type="search" class="dl-q" placeholder="' + T('Ieškoti žaidėjo…') + '" aria-label="' + T('Ieškoti žaidėjo') + '"><ul class="fr">' + friendRows() + '</ul>'];
  };
  function friendRows() {
    if (!view.friends) return '<li class="mut">' + T('Kraunama…') + '</li>';
    const q = (view.q || '').toLowerCase(), mine = G.heroes.map(h => h.id), fr = view.friends.filter(f => mine.indexOf(f.id) < 0 && (!q || f.name.toLowerCase().indexOf(q) >= 0)).slice(0, 30);
    return fr.map(f => '<li><span><b>' + esc(f.name) + '</b><small>' + T('{n} lygis', { n: f.level }) + '</small></span>' + (f.invites ? '<button type="button" class="dl-b" data-inv="' + f.id + '">' + T('Kviesti') + '</button>' : '<small>' + T('Nepriima kvietimų') + '</small>') + '</li>').join('') || '<li class="mut">' + T('Nieko neradau.') + '</li>';
  }
  const friends = () => { $('.fr').innerHTML = friendRows(); };
  SH.help = function () {
    const row = (i, t) => '<li>' + ic(i) + '<span>' + t + '</span></li>';
    return [T('Pagalba'), '<ul class="ls hl">' + row('dovana', T('Ateik į treniruotes. Kyla lygis, gauni dovanų.')) + row('blokas', T('Daiktai sustiprina karate kovoje.')) + row('letena', T('Gyvūnėlis padeda žaidime „Keturi iš eilės“.')) + row('kortos', T('Iš penkių kortų sudedi kaladę dvikovai.')) + '</ul><h3>' + T('Kas ką įveikia') + '</h3>' + L.ringHtml() +
      '<button type="button" class="dl-wide" data-replay>' + T('Kartoti mokymą') + '</button><label class="sw"><input type="checkbox" data-allow' + (H.invites ? ' checked' : '') + '><span>' + T('Draugai gali kviesti mane žaisti') + '</span></label>' + (G.admin ? '<button type="button" class="dl-wide" data-s="test">' + T('Testavimas') + '</button>' : '')];
  };
  SH.test = function () {
    if (!G.admin) return [T('Testavimas'), ''];
    return [T('Testavimas'), '<p>' + T('Mato tik administratorius.') + '</p><div class="ts"><label>' + T('Lygis') + '<input type="number" inputmode="numeric" min="1" max="99" data-tl value="' + esc(H.testLevel || '') + '" placeholder="' + H.xp.level + '"></label><label>' + T('Diržas') + '<select data-tb>' + '<option value="">-</option>' + Object.keys(G.catalog.belts).map(b => '<option value="' + b + '"' + (String(H.testBelt) === String(b) ? ' selected' : '') + '>' + esc(G.catalog.belts[b][1]) + '</option>').join('') + '</select></label></div>' +
      [['boxes', T('Pridėti 3 dovanas')], ['all', T('Atrakinti viską')], ['tut', T('Kartoti visus mokymus')], ['reset', T('Pradėti kaip naujas vaikas')], ['style', T('Rodyti senus pikselius (visiems)')]].map(b => '<button type="button" class="dl-wide" data-test="' + b[0] + '">' + b[1] + '</button>').join('')];
  };

  // ---------- Dovana ----------
  let opening = false;
  const over = (cls, html) => { const el = $('.dl-over'); el.hidden = false; el.className = 'dl-over ' + cls; el.innerHTML = html; return el; }, overOff = () => { $('.dl-over').hidden = true; L.home(); };
  function gift() {
    const b = (H.boxes || [])[0]; if (!b) return overOff();
    over('gift', '<div class="gf"><p>' + esc(b.title.split(' · ')[0]) + '</p><button type="button" class="gf-box" data-openbox="' + b.id + '" aria-label="' + T('Atidaryk dovaną') + '"><svg viewBox="0 0 200 180" aria-hidden="true"><path class="p" d="M22 70h156v96c-50 6-106 6-156 0z"/><path class="p" d="M14 44h172v28c-56 5-116 5-172 0z"/><path class="r" d="M88 44h24v126h-24z"/><path class="r" d="M100 44C74 4 34 18 52 34c10 9 34 9 48 10zM100 44c26-40 66-26 48-10-10 9-34 9-48 10z"/></svg><b>' + T('Paspausk') + '</b></button>' + (tut ? '' : '<button type="button" class="dl-ln" data-later>' + T('Vėliau') + '</button>') + '</div>').querySelector('button').focus();
  }
  function reveal(key) {
    const q = qty(key), more = (H.boxes || []).length; let pic = '', name = '', sub = '', act = '';
    if (key.indexOf('i_') === 0) { const it = C.items[key]; pic = itemImg(key); name = it[2]; sub = L.sign(it[1]) + esc(C.types[it[1]].say); if (H.gt.on[it[0]] !== key) act = T('Užsidėti'); }
    else if (key.indexOf('c_') === 0) { pic = L.cardHtml(key, { stars: 1 }); sub = esc(C.rar[C.cards[key][3]]); }
    else if (key.indexOf('p_') === 0) { const s = key.slice(2); pic = A.pet(s); name = petName(s); sub = esc(C.petDo[s][1]); act = T('Imti su savimi'); }
    else if (key.indexOf('ch_') === 0) { const s = key.slice(3); pic = L.heroPic({ species: s, belt: H.belt }); name = charName(s); sub = T('Naujas kovotojas'); act = T('Būti juo'); }
    else { name = T('Surinkai viską!'); sub = T('Naujų dalykų dabar nėra.'); }
    const dup = q > 1 && C.items[key] ? (C.stars.indexOf(q) >= 0 ? T('Nauja žvaigždutė!') : T('Tokį jau turi: {n}', { n: need(q) || q })) : q > 1 ? T('Tokią jau turi: {n}', { n: need(q) || q }) : '';
    over('gift shown', '<div class="gf"><p class="' + (dup ? '' : 'nw') + '">' + (dup || T('Nauja!')) + '</p><div class="gf-it">' + pic + '</div>' + (name ? '<h2>' + esc(name) + '</h2>' : '') + '<p>' + sub + '</p>' + (C.items[key] ? stars(starOf(q)) : '') + '<div class="gf-b">' + (act ? '<button type="button" class="dl-b" data-take="' + key + '">' + act + '</button>' : '') + '<button type="button" class="dl-b pri" data-nextgift>' + (more && !tut ? T('Kita dovana ({n})', { n: more }) : T('Gerai')) + '</button></div></div>').querySelector('[data-nextgift]').focus();
    emit('gift');
  }
  function nextGift() { if ((H.boxes || []).length && !tut) gift(); else overOff(); }
  const take = key => key.indexOf('i_') === 0 ? INV.items.use(key) : key.indexOf('p_') === 0 ? INV.pets.use(key.slice(2)) : INV.chars.use(key.slice(3));
  function found(k) { over('gift shown', '<div class="gf"><p class="nw">' + T('Atradai slaptą derinį!') + '</p><div class="gf-cb">' + signs(k) + '</div><h2>' + esc(C.combos[k][0]) + '</h2><p>' + esc(C.combos[k][1]) + '.</p><div class="gf-b"><button type="button" class="dl-b pri" data-nextgift>' + T('Gerai') + '</button></div></div>').querySelector('[data-nextgift]').focus(); }

  // ---------- Kvietimai ----------
  function drawInv() {
    $('.dl-call').innerHTML = invites.filter(i => i.incoming || i.status === 'active' && i.to).sort((a, b) => (b.incoming ? 1 : 0) - (a.incoming ? 1 : 0)).slice(0, 1).map(i => {
      const g = '<small>' + (GAMES[i.game] || GAMES.kova)[0] + '</small>';
      return i.incoming ? '<div><span><b>' + esc(i.from) + '</b> ' + T('kviečia žaisti') + g + '</span><button type="button" class="dl-b pri" data-acc="' + i.id + '">' + T('Priimti') + '</button><button type="button" class="dl-b" data-dec="' + i.id + '">' + T('Ne dabar') + '</button></div>' : '<div class="wait"><span>' + T('Žaidimas laukia') + g + '</span><button type="button" class="dl-b pri" data-go="' + i.id + '">' + T('Tęsti') + '</button></div>';
    }).join('');
  }
  function pollInv() { if (!document.hidden && !root.classList.contains('in-game')) L.api({ invites: 1 }).then(d => { if (d.ok) { invites = d.items; drawInv(); } }); }
  setInterval(pollInv, 10000);

  // ---------- Mokymas: trumpi burbulai prie tikrų mygtukų ----------
  let tut = null;
  function emit(ev) { if (tut && tut.steps[tut.i] && tut.steps[tut.i].on === ev) { tut.i++; step(); } if (L.hooks[ev]) L.hooks[ev](); }
  L.emit = emit;
  L.coach = function (key, steps) { L.infoHide(); tut = { key, steps, i: 0 }; step(); };
  L.seen = key => (H.gt.tut || []).indexOf(key) >= 0;
  function endTut(skip) { const k = tut && tut.key; tut = null; $('.dl-tut').hidden = true; if (k && !L.seen(k)) { H.gt.tut = (H.gt.tut || []).concat(k); save({ tut: k }).then(() => { if (!root.classList.contains('in-game') && !sheet) L.home(); }); } if (skip && L.hooks.tutEnd) L.hooks.tutEnd(); }
  L.tutEnd = () => { if (tut) endTut(); };   // prasidėjo žaidimas - Dojo burbulas nebelieka virš jo
  function step() {
    if (!tut) return; let s = tut.steps[tut.i];
    while (s && s.skip && s.skip()) s = tut.steps[++tut.i];
    if (!s) return endTut();
    const el = $('.dl-tut'); el.hidden = false; el.querySelector('p').textContent = s.t || ''; el.querySelector('.dl-ok').hidden = !!s.on; place();
  }
  function place() {
    if (!tut) return; const s = tut.steps[tut.i], el = $('.dl-tut'), ring = el.querySelector('i'), box = el.querySelector('div'); if (!s) return;
    const over = !$('.dl-over').hidden, st = L.stage(); el.classList.toggle('hid', over || !!s.quiet); if (over || s.quiet) return;
    const t = (s.el || '').split('|').map(q => q && root.querySelector(q)).find(x => x && x.offsetWidth && getComputedStyle(x).visibility !== 'hidden'), r = t && t.getBoundingClientRect();
    if (!r || !r.width) { ring.style.cssText = 'display:none'; box.style.cssText = 'left:50%;top:45%;transform:translate(-50%,-50%)'; return; }
    ring.style.cssText = 'left:' + (r.left - 8) + 'px;top:' + (r.top - 8) + 'px;width:' + (r.width + 16) + 'px;height:' + (r.height + 16) + 'px';
    const bw = box.offsetWidth, bh = box.offsetHeight, min = st.top + 8, cx = Math.max(12, Math.min(innerWidth - bw - 12, r.left + r.width / 2 - bw / 2)), cy = Math.max(min, Math.min(innerHeight - bh - 12, r.top + r.height / 2 - bh / 2));
    // Burbulas - ten, kur neuždengia rodomo dalyko: virš, po, kairėje, dešinėje; jei niekur netelpa - ekrano apačioje
    const [x, y] = r.top - bh - 22 > min ? [cx, r.top - bh - 22] : r.bottom + 22 + bh < innerHeight - 8 ? [cx, r.bottom + 22] : r.left - bw - 22 > 8 ? [r.left - bw - 22, cy] : r.right + bw + 22 < innerWidth - 8 ? [r.right + 22, cy] : [cx, innerHeight - bh - 12];
    box.style.cssText = 'left:' + x + 'px;top:' + y + 'px';
  }
  setInterval(place, 250); addEventListener('resize', place);
  L.dojoTut = function () {
    L.close();
    L.coach('dojo', [
      { el: '.dl-hero .dl-hit', t: T('Čia tu. Paspausk savo kovotoją!'), on: 'hero' },
      { el: '.dl-tools [data-s="gift"]', t: T('Tau dovana. Atidaryk!'), on: 'gift', skip: () => !(H.boxes || []).length },
      { el: '.dl-bag', t: T('Čia viskas, ką turi. Atidaryk.'), on: 'sheet:inv' },
      { quiet: 1, on: 'buddy',   // draugo langas pats viską pasako
        skip: () => H.pets.length > 0 },
      { el: '.dl-x', t: T('Apsižvalgyk ir uždaryk.'), on: 'close', skip: () => !sheet },
      { el: '.dl-play', t: T('Viskas! Spausk „Žaisti“.'), on: 'sheet:play' }
    ]);
  };

  // ---------- Paspaudimai ----------
  const choose = (sel, b, go, text, key) => { $$(sel).forEach(x => x.setAttribute('aria-pressed', x === b)); const g = $(go); g.disabled = false; g.dataset[key[0]] = key[1]; g.textContent = text; };
  root.addEventListener('click', function (e) {
    const t = e.target.closest('button,a,[data-close]'); if (!t || t.disabled) return; const d = t.dataset;
    if (t.matches('.dl-ok')) { if (tut) { tut.i++; step(); } return; }
    if (t.matches('.dl-skip')) return endTut(true);
    if ('close' in d) return L.close();
    if (d.s === 'gift') return gift();
    if (d.s) return L.open(d.s);
    if (d.me) { if (e.pointerType === 'mouse' || tut) { if (d.me === 'pet') A.petAct($('.dl-pet'), 'hop'); else A.act($('.dl-hero'), ['mawashi', 'punch', 'yoko'][L._n = ((L._n || 0) + 1) % 3], { hold: 420 }); } if (d.me === 'hero') emit('hero'); return; }
    if (d.pick) return pick(d.pick);
    if (d.use) return use(d.use);
    if (d.worn) { view.sel = d.worn; sync(); return show('[data-pick="' + d.worn + '"]'); }
    if (d.slot) { const k = Object.keys(C.items).find(x => C.items[x][0] === d.slot && qty(x)) || 'i_' + d.slot + '_' + TYPES[0]; view.sel = k; sync(); return show('[data-pick="' + k + '"]'); }
    if (d.deck) { view.type = typeOf(d.deck); view.sel = d.deck; return L.open('cards'); }
    if ('auto' in d) return autoDeck();
    if (d.first) { choose('[data-first]', t, '[data-buddy]', T('Imti su savimi'), ['buddy', d.first]); return A.petAct(t, 'hop'); }
    if (d.buddy) { t.disabled = true; return save({ buddy: d.buddy }).then(r => { if (!r.ok) { t.disabled = false; return; } L.close(); emit('buddy'); }); }
    if (d.start) { choose('[data-start]', t, '[data-startok]', T('Būsiu šis'), ['startok', d.start]); return A.act(t, 'win', { hold: 400 }); }
    if (d.startok) return save({ start: d.startok }).then(r => { if (!r.ok) return; $('.dl-over').hidden = true; enter(); L.home(); after(); });
    if (d.take) return take(d.take).then(() => { if ($('.dl-over .gf-cb')) return L.home(); nextGift(); });
    if (d.tab) { view.tab2 = d.tab; return L.open('top'); }
    if (d.game) { view.game = d.game; L.open('play'); $('.dl-body').scrollTop = 0; return emit('game'); }
    if ('back' in d) { view.game = view.q = ''; return L.open('play'); }
    if (d.bot) return L.start(view.game, d.bot);
    if (d.inv) { t.disabled = true; return L.api({ action: 'invite', to: d.inv, game: view.game, mode: 'fair' }).then(r => { if (r.ok) { L.toast(T('Kvietimas išsiųstas. Laukiame draugo.')); L.play(r.id); } else t.disabled = false; }); }
    if (d.acc) return L.api({ action: 'accept', id: d.acc }).then(r => { if (r.ok) L.play(r.id); else pollInv(); });
    if (d.dec) return L.api({ action: 'decline', id: d.dec }).then(pollInv);
    if (d.go) return L.play(d.go);
    if (d.openbox) { if (opening) return; opening = true; t.classList.add('op'); return L.api({ action: 'box', id: d.openbox }).then(r => { setTimeout(() => { opening = false; if (r.ok) reveal(r.item); else overOff(); }, 650); }); }
    if ('later' in d) return overOff();
    if ('nextgift' in d) return nextGift();
    if ('replay' in d) return save({ tut: null }).then(L.dojoTut);
    if (d.test) return test(d.test);
  });
  const show = s => { const b = $('.iv-r ' + s); if (b) b.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  function test(what) {
    const say = { reset: T('Ištrinti šio kovotojo daiktus, kortas ir gyvūnėlius ir pradėti iš naujo?'), style: T('Pikselių stilių matys visi. Grąžinti tušą galėsi Dojo testavimo skiltyje.') }[what]; if (say && !confirm(say)) return;
    const p = { boxes: { boxes: 3 }, all: { all_items: 1 }, reset: { reset: 1 }, style: { style: 'pikseliai' } }[what];
    (what === 'tut' ? save({ tut: null }) : L.api(Object.assign({ action: 'test' }, p))).then(() => { if (what === 'style' || what === 'reset') return location.assign(G.urls.dojo); L.toast(T('Padaryta')); L.open('test'); if (what === 'tut') L.dojoTut(); else L.home(); });
  }
  root.addEventListener('change', function (e) {
    const t = e.target, done = () => { L.toast(T('Padaryta')); L.home(); }; if (t.matches('[data-allow]')) L.api({ action: 'save', data: { invites: t.checked ? 1 : 0 } });
    if (t.matches('[data-tl]')) L.api({ action: 'test', level: t.value }).then(done);
    if (t.matches('[data-tb]')) L.api({ action: 'test', belt: t.value }).then(done);
  });
  root.addEventListener('input', e => { if (e.target.matches('.dl-q')) { view.q = e.target.value; friends(); } });
  addEventListener('keydown', e => { if (e.key !== 'Escape') return; L.infoHide(); if (tut) return endTut(true); const o = $('.dl-over'); if (!o.hidden) { if (!o.matches('.start')) overOff(); return; } L.close(); });

  // ---------- Pradžia ----------
  // Pirmas kovotojas: renkasi pats iš kelių, kad ne visi vaikai pradėtų vienodi
  const firstHero = () => over('start', '<div class="fs"><h2>' + T('Išsirink savo kovotoją') + '</h2><p>' + T('Vėliau galėsi pakeisti.') + '</p><div class="ch">' + C.charStart.map(k => '<button type="button" data-start="' + k + '" aria-pressed="false"><span class="fr-p">' + L.heroPic({ species: k, belt: H.belt }) + '</span><b>' + esc(charName(k)) + '</b></button>').join('') + '</div><button type="button" class="dl-b pri" data-startok disabled>' + T('Paspausk, kuris patinka') + '</button></div>');
  const enter = () => { root.classList.add('enter'); setTimeout(() => root.classList.remove('enter'), 1200); };   // kovotojas pakyla, gyvūnėlis atšuoliuoja, tada mygtukai
  const after = () => {
    if (G.open) { L.open(G.open); if (G.game) { view.game = G.game; L.open('play'); } return; }
    if (!L.seen('dojo') || /[?&]pamoka=1/.test(location.search)) setTimeout(L.dojoTut, 900);
  };
  const boot = () => {
    shell(); enter(); L.home(); pollInv();
    if (G.match) return L.play(G.match);
    if (!A.inkId(H.species)) return firstHero();
    after();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);
})();
