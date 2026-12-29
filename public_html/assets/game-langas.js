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
  let H = G.hero, sheet = '', view = {}, invites = [], trades = [];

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
  const itemImg = L.itemImg = k => {
    const it = C.items[k], key = it[0] + '-' + it[1];
    const icon = A.spirits && collectible[key];
    return '<img src="' + (icon || C.img + key + '.webp') + '" width="160" height="160" alt="" loading="lazy">';
  };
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
  const SWAP = line('<path d="M4 8h14l-3.500-3.500M20 16H6l3.500 3.500"/>'), HEART = line('<path d="M12 20s-8-5-8-10.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8 2.500C20 15 12 20 12 20z" fill="currentColor"/>'), PLUS = line('<path d="M12 5v14M5 12h14"/>');
  const SND = line('<path d="M4 10v4h3.500L12 18V6L7.500 10z"/><g class="w"><path d="M15.500 9.500c1 1.500 1 3.500 0 5M18 7c2.300 3 2.300 7 0 10"/></g><path class="x" d="M15.500 9.500l5 5M20.500 9.500l-5 5"/>');
  const NOTE = line('<path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500" fill="currentColor"/><circle cx="16.500" cy="16" r="2.500" fill="currentColor"/><path class="x" d="M4 4l16 16"/>');   // muzika (fleita) - atskirai nuo veiksmų garsų
  const S = n => { if (window.DojoSound) DojoSound.play(n); };   // garsas (game-garsai.js)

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
  const POW = L.POW = { ugnis: ['hit', ''], zeme: ['counter', ' %'], vanduo: ['hp', ''], vejas: ['dodge', ' %'], zaibas: ['crit', ' %'] };
  /** Gyvūnėlio pagalba karate kovoje: [trumpai su skaičiumi, kada]. petAid - ta pati vienu sakiniu, kol kovos dar nėra */
  L.petSay = (k, v) => [C.petSay[k][0].replace('{n}', v), C.petSay[k][1]];
  const petAid = k => { const t = L.petSay(C.petAid[C.pets[k]], C.petV)[0]; return T('Karate kovoje: {t}, vieną kartą.', { t: t.charAt(0).toLowerCase() + t.slice(1) }); };
  /** Kortelė „kas su juo“: gyvūnėlis, užsidėti daiktai ir ką kiekvienas duoda. side = {name, pet, aid? - jo pagalba šioje kovoje [trumpai, kada, kuriame ėjime jau padėjo] (false - nepadeda), on:[daiktų raktai], pts, pow?, combo?} */
  L.infoHtml = function (side) {
    const s = side || {}, pet = s.pet && (s.pet.species || s.pet), on = (Array.isArray(s.on) ? s.on : Object.keys(s.on || {}).map(k => s.on[k])).filter(k => C.items[k]), pts = s.pts || {};
    const rows = TYPES.filter(t => on.some(k => C.items[k][1] === t)).map(t => {
      const its = on.filter(k => C.items[k][1] === t), n = Math.round(C.types[t].per * (pts[t] || 0)), all = s.pow && t !== 'ugnis' ? s.pow[POW[t][0]] + POW[t][1] : '';
      return '<li style="--t:var(--t-' + t + ')"><span class="in-i n' + its.length + '">' + its.map(itemImg).join('') + '</span><span class="in-t"><b>' + its.map(k => esc(C.items[k][2])).join(', ') + '</b><small>' + L.sign(t) + esc(C.types[t].say) + '</small></span><span class="in-n"><b>+' + n + POW[t][1] + '</b>' + (all ? '<small>' + T('iš viso {n}', { n: all }) + '</small>' : '') + '</span></li>';
    }).join('');
    return '<div class="dl-info">' + (s.name ? '<h3>' + esc(s.name) + '</h3>' : '') +
      (pet && C.petDo[pet] ? '<div class="in-pet" style="--t:var(--t-' + C.pets[pet] + ')">' + A.pet(pet) + '<span class="in-t"><b>' + esc((G.catalog.pets[pet] || {}).n || '') + '</b>' + (s.aid === false ? '' : '<small>' + L.sign(C.pets[pet]) + (s.aid || C.petDo[pet]).slice(0, 2).map(esc).join('. ') + '.</small>') + '<small>' + (s.aid === false ? T('Šįkart nepadės') + '.' : !s.aid ? T('Padeda žaidime „Keturi iš eilės“.') + ' ' + esc(petAid(pet)) : s.aid[2] ? T('Jau padėjo ({n} ėjimas).', { n: s.aid[2] }) : T('Padės pats, vieną kartą per kovą.')) + '</small></span></div>' : '') +
      (rows ? '<ul>' + rows + '</ul>' : '<p class="in-no">' + T('Be daiktų') + '</p>') +
      (s.combo && C.combos[s.combo] ? '<p class="in-c"><span class="in-i">' + s.combo.split('+').map(t => L.sign(t)).join('') + '</span><span class="in-t"><b>' + esc(C.combos[s.combo][0]) + '</b><small>' + esc(C.combos[s.combo][1]) + '.</small></span></p>' : '') + '</div>';
  };
  /** Ta pati kortelė prie elemento: užvedus pelę, pasiekus klaviatūra arba palietus. get() grąžina infoHtml duomenis (null - nerodyti) */
  let tip = null, quiet = 0; const calm = [];
  L.info = function (el, get) {
    if (!el) return; const had = el._info; el._info = get; if (had) return; let wait = 0;
    // Pele tik praeinant kortelė neiššoka; paspaudus - iškart. Kai langas ar kova užsidaro po stovinčia pele, kortelė neatsiranda: reikia tikro judesio
    const off = () => { clearTimeout(wait); wait = 0; };
    el.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !wait && !tip && (e.movementX || e.movementY) && performance.now() > quiet) wait = setTimeout(() => { if (wait) tipShow(el); }, 280); }); el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { off(); L.infoHide(el); } });
    el.addEventListener('focus', () => { if (el.matches(':focus-visible') && performance.now() > quiet) tipShow(el); }); el.addEventListener('blur', () => { off(); L.infoHide(el); });
    el.addEventListener('click', e => { off(); if (el.dataset.me === 'pet') return L.infoHide(); if (tip && tip._for === el) { if (e.pointerType !== 'mouse') L.infoHide(); } else if (performance.now() > quiet) tipShow(el); });   // gyvūnėlį paspaudus - jį paglosto
    calm.push(off);
  };
  /** Po lango ar kovos: jokių pakibusių kortelių */
  L.hush = () => { quiet = performance.now() + 450; calm.forEach(f => f()); L.infoHide(); };
  function tipShow(el) {
    const d = el._info && el._info(); if (!d) return; L.infoHide(); const w = tip = document.createElement('div'); w.className = 'dl-info-w'; w._for = el; w.setAttribute('role', 'tooltip'); w.innerHTML = d.friend ? '<div class="dl-info sp-pet-info"><h3>'+esc(petName(d.pet))+'</h3><p>'+esc(C.petDo[d.pet][1])+'</p><p>'+esc(petAid(d.pet))+'</p></div>' : L.infoHtml(d); root.appendChild(w);
    // šalia elemento, scenos ribose: toje pusėje, kur daugiau vietos (Dojo viduryje - dešinėje: kairėje sėdi gyvūnas); kur netelpa (telefone) - viršuje arba apačioje, kur mažiau uždengia
    const s = L.stage(), r = el.getBoundingClientRect(), bw = w.offsetWidth, bh = w.offsetHeight, gap = 8; const mid = (s.width - bw) / 2, c = root.classList.contains('in-game') ? s.width / 2 : -1;   // Dojo: kovotojas kairėje, kortelė - šalia jo
    let x = r.right < c ? Math.min(r.right + gap, mid) : c > 0 && r.left > c ? Math.max(r.left - bw - gap, mid) : s.width - r.right >= bw + gap * 2 ? r.right + gap : r.left - bw - gap, y = r.top + r.height / 2 - bh / 2;
    if (x < gap || x + bw > s.width - gap) { x = Math.max(gap, Math.min(s.width - bw - gap, r.left + r.width / 2 - bw / 2)); y = s.top + gap + bh - r.top <= r.bottom - (s.bottom - gap - bh) ? s.top + gap : s.bottom - gap - bh; }
    w.style.left = Math.round(x) + 'px'; w.style.top = Math.round(Math.max(gap, Math.min(s.height - bh - gap, y - s.top))) + 'px';
  }
  L.infoHide = function (el) { if (tip && (!el || tip._for === el)) { tip.remove(); tip = null; } };
  document.addEventListener('pointerdown', e => { if (tip && !tip._for.contains(e.target)) L.infoHide(); });

  // ---------- Scena: kovotojas, gyvūnėlis, du mygtukai. Dėžučių nėra: žodžiai stovi ant rūko, juos įrėmina temos augalai ----------
  const TEP = '<svg class="tep" viewBox="0 0 240 64" preserveAspectRatio="none" aria-hidden="true"><path d="M9 35c0-13 24-21 62-23 46-2 96 1 141-2 12-1 19 3 11 8l13 4-15 5 17 5-19 5 11 5-16 4c-42 8-96 8-146 7C34 52 9 48 9 35z"/><path d="M26 10C84 3 150 5 206 5c-52 4-120 2-180 5zM40 58c58 4 112 4 160-2-44 10-108 10-160 2z"/></svg>';   // teptuko potėpis po „Žaisti“
  const rnd = (a, b) => a + Math.random() * (b - a), bit = css => '<i style="--c:' + Math.floor(rnd(0, 4)) + ';--s:' + Math.round(rnd(14, 26)) + 'px;--dr:' + Math.round(rnd(-130, 130)) + 'px;' + css + '"></i>';   // žiedlapis, lapelis - temos --p-dalele
  // Scenos daiktai (2026-12-17): akmens pakyla po kovotoju, kairėje skrynia (apranga - Inventorius, daiktų skiltis), dešinėje veidrodis (kovotojai). Spalvos - vietos (game-langas.css)
  const PAK = '<div class="dl-pak" aria-hidden="true"><svg viewBox="0 0 200 44" preserveAspectRatio="none"><path class="pk-r" d="M4 16v8c0 9 43 16 96 16s96-7 96-16v-8"/><ellipse class="pk-t" cx="100" cy="16" rx="96" ry="13"/><path class="pk-l" d="M24 13c22-5 50-7 77-7s54 2 73 6"/></svg></div>';
  const CHEST = '<svg viewBox="0 0 120 104" aria-hidden="true"><ellipse class="pr-sh" cx="60" cy="98" rx="56" ry="6"/><path class="pr-b" d="M12 48h96v38a8 8 0 0 1-8 8H20a8 8 0 0 1-8-8z"/><path class="pr-ln" d="M22 66h76M22 78h76M40 58v36M80 58v36"/>' +
    '<g class="pr-lid"><path class="pr-b2" d="M10 48c0-22 20-34 50-34s50 12 50 34z"/><path class="pr-ln" d="M32 19v29M88 19v29"/></g><path class="pr-m" d="M9 45h102v11H9z"/><rect class="pr-k" x="51" y="51" width="18" height="19" rx="3"/><circle class="pr-g" cx="60" cy="59.500" r="3.200"/></svg>';
  const MIRROR = '<svg viewBox="0 0 84 150" aria-hidden="true"><defs><linearGradient id="dl-mg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="mg1"/><stop offset=".55" class="mg2"/><stop offset="1" class="mg3"/></linearGradient></defs><ellipse class="pr-sh" cx="42" cy="144" rx="34" ry="5"/>' +
    '<path class="pr-b" d="M22 142l9-40h22l9 40z"/><path class="pr-ln" d="M27 124h30"/><ellipse class="pr-f" cx="42" cy="56" rx="33" ry="50"/><ellipse class="pr-gl" cx="42" cy="56" rx="25" ry="41" fill="url(#dl-mg)"/><path class="pr-hl" d="M27 33c5-12 13-17 22-18M24 52c1-6 3-11 6-15"/></svg>';
  // One inspector at a time. Bind to the actual buttons so crossing the
  // transparent gap, touch, tab and Escape all keep a path back to play.
  let inspecting = null;
  L.closeInspect = () => inspecting?.();
  L.inspect = function (trigger, panel, render, disabled, cleanup) {
    let timer = 0;
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls',panel.id);
    function close(){
      clearTimeout(timer);
      if(inspecting !== close)return;
      inspecting=null;
      trigger.setAttribute('aria-expanded','false');
      panel.classList.remove('shown');
      cleanup?.();
    }
    function open(){
      clearTimeout(timer);
      if(!trigger.isConnected || disabled() || panel.classList.contains('shown'))return;
      L.closeInspect();
      L.infoHide();
      render();
      inspecting=close;
      trigger.setAttribute('aria-expanded','true');
      panel.classList.add('shown');
      const b=trigger.getBoundingClientRect(), area=panel.offsetParent.getBoundingClientRect();
      const duel=panel.classList.contains('kg');
      const x=b.left-area.left+b.width*.5,y=b.top-area.top+b.height*(duel?.535:.5);
      const phone=area.width<720;
      const bounds=duel&&root.querySelector('.kv')?.getBoundingClientRect();
      const cell=parseFloat(getComputedStyle(panel).getPropertyValue('--cell'))||44;
      const half=cell/2+8;
      const aisle=bounds?Math.max(58,Math.abs((bounds.left+bounds.right)*.5-area.left-x)-bounds.width*.5-half):180;
      const radius=Math.min(b.width*(duel?(phone?.255:.35):.56),duel?Math.min(180,aisle):142);
      const ceiling=duel?root.querySelector('.gl-top').getBoundingClientRect().bottom-area.top+5:8;
      const py=Math.max(ceiling, y-(duel?b.width*.31:radius*.89)-cell-5);
      const limit=root.querySelector(duel?'.kv-foot':'.dl-pan')?.getBoundingClientRect().top || area.bottom;
      const under=Math.min(limit-area.top-cell-8, y+radius*.81);
      panel.style.setProperty('--inspect-below',Math.round(under)+'px');
      panel.classList.toggle('stack-top',under<y+28);
      panel.classList.toggle('compact-kit',duel&&phone);
      const px=v=>Math.round(v)+'px';
      panel.style.setProperty('--inspect-x',px(x));
      panel.style.setProperty('--inspect-y',px(y));
      panel.style.setProperty('--inspect-r',px(radius));
      panel.style.setProperty('--inspect-top',px(py));
      panel.classList.remove('stack-gear');
      const info=panel.querySelector('.sp-power');
      info.style.removeProperty('width');
      const right=x+radius+(duel?half:half+22), left=x-radius-half-info.offsetWidth;
      let room=area.width-info.offsetWidth-8;
      // On the battle board the centre columns always stay playable.
      const mine=panel.classList.contains('my');
      const outside=mine ? left : right;
      const fits=duel ? !phone && outside>=8 && outside<=room : right<=room||left>=8;
      let dx=duel?(fits?outside:phone?(area.width-info.offsetWidth)/2:mine?8:room):
        right<=room?right:left>=8?left:x-info.offsetWidth*.5;
      let dy=fits?y-info.offsetHeight*(duel ? .91 : .8):py-info.offsetHeight-8;
      const stack=!duel&&!fits;
      panel.classList.toggle('stack-gear',stack);
      if(stack){
        info.style.maxHeight=px(Math.max(54,py-12));
        dy=4;
      }else info.style.removeProperty('max-height');
      if(duel&&!fits)dy=86;
      if(duel&&phone){
        // Fit the summary between the health bars and the attack/block grid.
        const top=root.querySelector('.gl-top').getBoundingClientRect().bottom-area.top+5;
        const end=bounds.top-area.top-57;
        if(end-top<78){
          // Keep the inspected fighter visible. On a short phone the
          // opponent's lane has more space than the strip above the grid.
          info.style.width=px(Math.min(176,bounds.left-area.left-12));
          room=area.width-info.offsetWidth-6;
          dx=mine?room:6;
          dy=top+52;
          info.style.maxHeight=px(Math.max(48,limit-area.top-dy-8));
          panel.style.setProperty('--mini-y',px(top));
        }else{
          info.style.maxHeight=px(end-top-6);
          dy=Math.max(top,end-info.offsetHeight-6);
          panel.style.setProperty('--mini-y',px(dy+info.offsetHeight+6));
        }
      }
      info.style.left=px(Math.max(8,Math.min(room,dx)));
      info.style.top=px(Math.max(8,Math.min(area.height-info.offsetHeight-6,dy)));
    }
    function later(e){
      if(e.pointerType==='touch'||panel.contains(e.relatedTarget)||trigger.contains(e.relatedTarget))return;
      clearTimeout(timer);
      const leave=()=>{
        if(inspecting!==close||panel.matches(':hover')||trigger.matches(':hover')||panel.querySelector(':focus-visible'))return;
        if(!root.querySelector('.kg-c:hover')&&!panel.querySelector('[aria-expanded=true]'))close();
        else timer=setTimeout(leave,300);
      };
      timer=setTimeout(leave,360);
    }
    trigger.addEventListener('pointerenter',e=>{
      if(e.pointerType!=='mouse')return;
      clearTimeout(timer);
      timer=setTimeout(open,170);
    });
    trigger.addEventListener('focus',()=>{if(trigger.matches(':focus-visible')&&performance.now()>quiet)open();});
    trigger.addEventListener('click',e=>{
      if(e.pointerType==='mouse')open();
      else if(inspecting===close && e.detail)close();
      else open();
    });
    trigger.addEventListener('keydown',e=>{
      if(e.key==='Tab'&&!e.shiftKey&&inspecting===close){
        e.preventDefault();panel.querySelector('button')?.focus();
      }
    });
    panel.addEventListener('pointerenter',()=>clearTimeout(timer));
    panel.addEventListener('focusin',()=>clearTimeout(timer));
    panel.addEventListener('keydown',e=>{
      if(e.key!=='Tab')return;
      const list=panel.querySelectorAll('button');
      if(e.shiftKey && e.target===list[0]){e.preventDefault();trigger.focus()}
      else if(!e.shiftKey && e.target===list[list.length-1]){
        const next=[...root.querySelectorAll('button:not(:disabled),a[href],summary')].find(el=>
          trigger.compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING &&
          !panel.contains(el)&&el.getClientRects().length);
        if(next){e.preventDefault();close();next.focus()}
      }
    });
    for(const node of [trigger,panel]){
      node.addEventListener('pointerleave',later);
      node.addEventListener('focusout',later);
    }
  };
  calm.push(L.closeInspect);
  addEventListener('resize',L.closeInspect);
  document.addEventListener('pointerdown',e=>{
    if(!e.target.closest('.sp-inspect,.kg-c,.gl-h,.dl-hero .dl-hit'))L.closeInspect();
  });
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||!inspecting||$('.kg-c'))return;
    e.stopImmediatePropagation();
    const back=$('.gl-h[aria-expanded=true], .dl-hero .dl-hit[aria-expanded=true]');
    quiet=performance.now()+300;L.closeInspect();back?.focus({preventScroll:true});
  },true);
  L.attributes = function (name,level,g,extra) {
    const p=g.pow||{},val={ugnis:'+'+p.hit,zeme:p.counter+'%',vanduo:p.hp,vejas:p.dodge+'%',zaibas:p.crit+'%'};
    const hit=g.gear?.hit,armor=g.gear?.fx?.armor;
    if(hit?.desine||hit?.kaire)val.ugnis='+'+(p.hit+hit.desine)+(g.gear.style==='dual'?' / +'+(p.hit+hit.kaire):'');
    if(armor)extra+='<small>'+esc(T('Gautas smūgis −{n}',{n:armor}))+'</small>';
    if(g.combo && C.combos[g.combo])extra+='<small class="sp-combo">'+esc(T('Aktyvus derinys'))+' · '+esc(C.combos[g.combo][0])+' · '+esc(C.combos[g.combo][1])+'</small>';
    return '<strong>'+esc(name)+'</strong>'+(level?'<small>'+esc(T('{n} lygis',{n:level}))+'</small>':'')+
      '<div>'+TYPES.map(t=>'<span title="'+esc(C.types[t].say)+'">'+L.sign(t)+'<em>'+esc(C.types[t].say)+'</em><b>'+val[t]+'</b></span>').join('')+'</div>'+extra;
  };
  function fitRing(trigger,me){
    const panel=document.createElement('div');
    panel.className='sp-inspect sp-outfit';panel.id='sp-outfit';
    $('.dl-home').append(panel);
    L.inspect(trigger,panel,()=>{
      panel.innerHTML=SQS.map(slot=>gearSquare(slot,true)).join('')+
        '<button type="button" class="sp-power" data-stats="1">'+L.attributes(charName(A.inkId(H.species)),H.xp.level,H.gt,'<small>'+H.xp.xp+' XP › · '+esc(GR.styles[gearNow().style])+'</small><small>'+esc(styleSummary(gearNow().style))+'</small>')+'</button>';
    },()=>!me()||guest||root.classList.contains('sp-sleep'));
    for(const ev of ['pointerover','focusin','pointerout','focusout'])panel.addEventListener(ev,e=>{
      const slot=e.target.closest('[data-ring]');
      if(!slot || slot.contains(e.relatedTarget))return;
      const stats=panel.querySelector('.sp-power');
      const detail=slot.querySelector('.sp-explain');
      if(!stats||!detail)return;
      if(ev.endsWith('out')){
        if(stats._plain)stats.innerHTML=stats._plain;
        stats._plain=null;
      }else{
        stats._plain=stats._plain||stats.innerHTML;
        stats.innerHTML=detail.innerHTML;
      }
    });
    panel.addEventListener('click',e=>{
      const slot=e.target.closest('button');
      if(!slot)return;
      e.stopPropagation();tapFrom=trigger;
      if(slot.dataset.stats)return L.open('xp');
      view.sq='';square(slot.dataset.ring);
    });
  }
  function shell() {
    const tool = (s, icon, label) => '<button type="button" class="dl-ib" data-s="' + s + '" aria-label="' + label + '">' + icon + '<span class="lb" aria-hidden="true">' + label + '</span></button>';
    root.innerHTML = '<h1 class="dl-sr">' + T('Dojo') + '</h1><div class="dl-air" aria-hidden="true"></div>' +   // lapai, sniegas, paukščiai - game-vieta.js; čia tik keli žiedlapiai nuo paliesto mygtuko
      // R11: .dl-vpet - vietos draugas (places-v225/NN-pet.webp), tik kai gyvūnėlio nėra; tik paveikslėlis (nespaudžiamas, nieko neduoda), žr. layout()
      '<div class="dl-home"><div class="dl-fig">' + PAK + '<div class="dl-pet" data-gyvas><div></div><button type="button" class="dl-hit" data-me="pet"></button></div><div class="dl-vpet" aria-hidden="true" hidden></div><div class="dl-hero" data-gyvas><div></div><button type="button" class="dl-hit" data-me="hero" aria-label="' + T('Tavo kovotojas') + '"></button></div></div>' +
      // v2.25: skrynia (ir nupiešta vietos skrynia) - vienas Inventorius visiems daiktams, kovotojams, gyvūnėliams ir kortoms; veidrodis - kovotojai
      '<button type="button" class="dl-prop dl-chest" data-s="inv" aria-label="' + T('Inventorius') + '">' + CHEST + '<span class="lb">' + T('Inventorius') + '</span></button>' +
      '<button type="button" class="dl-prop dl-mirror" data-s="chars" aria-label="' + T('Veidrodis: pasirink kovotoją') + '">' + MIRROR + '<span class="lb">' + T('Kovotojai') + '</span></button>' +
      '<div class="dl-eq" role="group" aria-label="' + T('Apranga') + '" hidden></div>' +
      '<div class="dl-tools">' + tool('gift', ic('dovana') + '<b class="nb"></b>', T('Atidaryk dovaną')) + tool('top', CUP, T('Lyderiai')) + tool('mus', NOTE, T('Muzika')) + tool('snd', SND, T('Garsas')) + tool('help', ASK, T('Pagalba')) + '</div>' +
      // v2.25: didelio skydelio nebėra - maža juosta: kas tu, lentelė „Žaisti“ (atveria žaidimų pasirinkimą) ir ką veikia kovotojas. Plačiame ekrane - apačioje dešinėje, telefone - apačioje
      '<aside class="dl-pan" aria-label="' + T('Tavo kovotojas') + '"><div class="dl-id"><button type="button" class="dl-lv" data-s="xp"></button><div class="dl-ty"></div><div class="dl-heroes"></div></div>' +
      '<div class="dl-ctl"><button type="button" class="dl-play" data-s="play" aria-haspopup="dialog">' + TEP + PLAY + '<span>' + T('Žaisti') + '</span></button></div>' +
      '<div class="dl-st" role="group" aria-label="' + T('Ką veikia kovotojas') + '"></div></aside><div class="dl-try" hidden></div></div>' +
      '<div class="dl-game" hidden></div><div class="dl-dim" data-close></div>' +
      '<section class="dl-sheet" role="dialog" aria-modal="false" hidden><header><button type="button" class="dl-back" data-goback>' + BACK + '<span>' + T('Atgal') + '</span></button><h2 tabindex="-1"></h2><button type="button" class="dl-x" data-close aria-label="' + T('Uždaryti') + '">' + X + '</button></header><div class="iv-t" role="tablist" aria-label="' + T('Inventorius') + '"></div><div class="dl-body"></div></section>' +
      '<div class="dl-call"></div><div class="dl-over" hidden></div><div class="dl-tut" hidden><i></i><div><p></p><button type="button" class="dl-ok">' + T('Gerai') + '</button><button type="button" class="dl-skip">' + T('Praleisti mokymą') + '</button></div></div><p class="dl-toast" role="status" hidden></p>';
    if (A.spirits) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'sp-room'; b.dataset.s = 'places';
      b.setAttribute('aria-label', T('Keisti dojo'));
      const bed = document.createElement('button');
      bed.type = 'button'; bed.className = 'dl-prop spirit-bed'; bed.dataset.rest = '1';
      bed.innerHTML = '<span class="lb">' + T('Miegoti') + '</span>';
      $('.dl-home').append(b, bed);
      root.dataset.layout = G.studioLayout || 'dock';
      // Cosmetic controls are supplied only in the administrator's preview.
      if(G.studioUI){
        const {cell,opacity,drawer}=G.studioUI;
        if(cell)root.style.setProperty('--slot-size',cell+'px');
        root.style.setProperty('--slot-alpha',opacity+'%');
        root.style.setProperty('--inv-stop',drawer+'%');
      }
      if (G.studio) {
        const studio = document.createElement('a');
        studio.href = G.studio; studio.className = 'sp-studio'; studio.textContent = 'Dojo Studio';
        $('.dl-home').append(studio);
      }
      root.classList.add('spirit-dojo');
    }
    // Užvedus pelę ar palietus save arba gyvūnėlį - kas su tavimi ir ką duoda. Per mokymą ir atidarius langą kortelė netrukdo
    const away = () => root.classList.contains('in-game') || root.classList.contains('in-mini'); let was = away(); new MutationObserver(() => { if (away() !== was) { was = !was; L.hush(); } }).observe(root, { attributes: true, attributeFilter: ['class'] });
    const me = () => tut || sheet || was ? null : { name: H.name, pet: trial.pet || H.pet, on: H.gt.on, pts: H.gt.pts, pow: H.gt.pow, combo: H.gt.combo };
    $$('.dl-hit').forEach(b => A.spirits && b.dataset.me==='hero' ? fitRing(b,me) : L.info(b, A.spirits ? () => me() && petNow() ? {pet:petNow(),friend:true} : null : me));
    // Vainikas sujuda - nukrenta keli žiedlapiai
    const air = $('.dl-air'), fall = e => {
      const b = e.target.closest && e.target.closest('.dl-ctl button'); if (!b || air.childElementCount > 18 || e.type === 'pointerover' && (e.pointerType !== 'mouse' || b.contains(e.relatedTarget)) || e.type === 'focusin' && !b.matches(':focus-visible')) return;
      const r = b.getBoundingClientRect(), s = L.stage();
      for (let i = 0; i < 5; i++) air.insertAdjacentHTML('beforeend', bit('left:' + Math.round(r.left + r.width * (i + rnd(.1, .9)) / 5) + 'px;top:' + Math.round(r.top - s.top + r.height * rnd(.1, .8)) + 'px;--w:' + rnd(0, .25).toFixed(2) + 's').replace('<i', '<i class="b"'));
    };
    ['pointerover', 'pointerdown', 'focusin'].forEach(n => $('.dl-ctl').addEventListener(n, fall)); air.addEventListener('animationend', e => { if (e.target.matches('.b')) air.removeChild(e.target); });
  }
  const typeChips = L.typeChips = pts => TYPES.filter(t => pts[t]).map(t => '<span class="tp" title="' + esc(C.types[t].n) + '">' + L.sign(t) + pts[t] + '</span>').join('');
  // tapFrom - paspaustas mygtukas, kuris atveria langą (Safari mygtuko paspaudus nefokusuoja, todėl document.activeElement neužtenka)
  let heroKey = '', petKey = null, guest = false, opener = null, tapFrom = null; const roomy = matchMedia('(min-width:1100px)');
  /** Administratorius išbando bet kurį kovotoją ir gyvūnėlį, ir neturimą: jie stovi scenoje tik šiame lange. Į serverį niekas nesiunčiama, todėl kolekcija, skaičiai, mainai ir žaidimai lieka kaip buvę; perkrovus puslapį grįžta savi */
  const trial = { fighter: '', pet: '' }; let kind = 'pet';   // kind - ką dabar keičia juostos rodyklės
  const petNow = () => trial.pet || (H.pet ? H.pet.species : ''), heroNow = () => trial.fighter ? { species: trial.fighter, belt: H.belt } : H, favNow = () => trial.fighter ? (C.fav || {})[trial.fighter] : H.gt.fav;
  const tryBtn = (g, k) => '<button type="button" class="dl-b pv-b" data-g="' + g + '" data-trial="' + (trial[g] === k ? '' : k) + '">' + (trial[g] === k ? X + T('Baigti') : g === 'pet' ? T('Išbandyti') : T('Pasimatuoti')) + '</button>';
  function tryBar() {   // scenoje: kas bandomas, ankstesnis, kitas, baigti (grįžta savi)
    const el = $('.dl-try'), k = trial[kind], go = (a, say, pic) => '<button type="button" ' + a + ' aria-label="' + say + '">' + pic + '</button>'; if (el._k === kind + k) return; el._k = kind + k; el.hidden = !k;
    el.innerHTML = k ? go('data-trstep="-1"', T('Ankstesnis'), BACK) + '<span role="status"><small>' + T('Bandai') + '</small><b>' + esc(nameOf(kind, k)) + '</b></span>' + go('data-trstep="1"', T('Kitas'), NEXT) + go('data-trial=""', T('Baigti'), X) : '';
  }
  function tryOut(g, k) {
    trial[g] = G.admin && group(g).indexOf(k) >= 0 ? k : ''; kind = trial[g] ? g : trial.pet ? 'pet' : 'fighter'; if (trial[g] && sheet && !roomy.matches) return L.close();   // telefone (ir gulsčiame) langas dengia sceną - užsidaro, kad matytųsi
    L.home(); if (sheet) L.open(sheet === 'inv' ? view.tab : sheet);
  }
  /** Kas stovi scenoje: savas kovotojas, o vertinant plačiame ekrane - vertinamas (tikro dydžio, tos vietos šviesoje). Uždarius grįžta savas su savo būsena */
  function figure() {
    const rv = sheet === 'skins' && view.g === 'fighter' && roomy.matches, art = rv ? { species: view.k, belt: H.belt } : heroNow(), hk = art.species + art.belt, state = (H.gt.state || {}).now || '', swap = rv || guest;
    if (hk === heroKey && rv === guest) return;
    if (hk !== heroKey) { $('.dl-hero > div').innerHTML = L.heroPic(art); heroKey = hk; }   // v2.25: naujas kovotojas pats nepašoka - namie jokių savaiminių pozų
    guest = rv; if (swap) { if (A.state) A.state($('.dl-fig'), rv ? '' : state); layout(); }
  }
  roomy.addEventListener('change', figure);
  L.home = function () {
    const g = H.gt, x = H.xp, pet = petNow(), nb =(H.boxes || []).length, chips = typeChips(g.pts), left = T('Iki dovanos: {n} tšk.', { n: Math.max(0, x.need) });
    $('.dl-lv').innerHTML = '<b style="--pr:' + Math.min(100, x.pct || 0) + '">' + x.level + '</b><span><strong>' + esc(H.name) + '</strong><small>' + left + '</small></span>';   // žiedas aplink lygį - kiek nueita iki dovanos
    if (A.spirits) {
      const lv = $('.dl-lv');
      lv.setAttribute('aria-haspopup', 'dialog');
      lv.querySelector('span strong').textContent = T('Lygis') + ' · ' + H.name;
      lv.title = T('{n} lygis', { n: x.level }) + ' · ' + T('Aktyvumo taškus gauni klube. Kiekvienas lygis duoda dovaną.');
      lv.querySelector('b').title = T('{n} lygis', { n: x.level });
    }
    $('.dl-lv').setAttribute('aria-label', H.name + ', ' + T('{n} lygis', { n: x.level }) + '. ' + left);
    $('.dl-ty').innerHTML = chips ? '<span class="tps">' + chips + (g.combo ? '<em>' + esc(C.combos[g.combo][0]) + '</em>' : '') + '</span>' : '';
    const state = (g.state || {}).now || '', had = guest, was = heroKey + petKey, fav = !!pet && favNow() === pet; figure();
    if (pet !== petKey) { $('.dl-pet > div').innerHTML = pet ? A.pet(pet) : ''; $('.dl-pet').hidden = !pet; if (petKey !== null && pet && !trial.pet) A.petAct($('.dl-pet'), 'hop'); petKey = pet; }
    $('.dl-pet .dl-hit').setAttribute('aria-label', T('Paglostyti: {n}', { n: petName(pet) }) + (fav ? ', ' + T('mėgstamiausias draugas') : ''));
    if (window.DojoStates) DojoStates.bar($('.dl-st')); if (A.state && state && !guest && was !== heroKey + petKey) A.state($('.dl-fig'), state);   // kitas kovotojas ar draugas - ta pati būsena
    if (fav && !had && !guest && was !== heroKey + petKey && A.friends) {
      const pair = heroKey + petKey;
      setTimeout(() => {
        if (!guest && pair === heroKey + petKey && favNow() === pet && !root.classList.contains('in-game')) A.friends($('.dl-hero'), $('.dl-pet'));
      }, 1300);
    }
    $('.dl-heroes').innerHTML = G.heroes.length > 1 ? G.heroes.map(h => '<a class="dl-b' + (h.id === H.id ? ' on' : '') + '" href="' + G.heroUrl.replace('HID', h.id) + '"' + (h.id === H.id ? ' aria-current="true"' : '') + '>' + esc(h.name) + '</a>').join('') : '';
    // v2.25: lyderiai - tik po taurės ženklu (Lyderiai), scenoje skydelio nebėra
    const gift = $('.dl-tools [data-s="gift"]'); gift.hidden = !nb; gift.querySelector('.nb').textContent = nb > 1 ? nb : '';
    tryBar(); drawInv(); layout();
  };
  const leadRow = r => '<li class="' + (r.me ? 'me' : '') + '"><b>' + r.pos + '</b><span title="' + esc(r.name) + '">' + esc(r.name) + '</span><em>' + r.pts + '</em></li>';
  // Kur stovėti: kalva lieka ten pat, kur ir kituose puslapiuose (foną stumia tik jei netelpa), o dydžiai - pagal laisvą vietą
  const side = matchMedia('(min-width:1100px), (max-height:560px) and (orientation:landscape)');   // skydelis šone (taip pat ir game-langas.css)
  let waits = 0;
  function layout() {
    if (!$('.dl-pan') || root.classList.contains('in-game')) return;   // telefone lango plotis pirmą kartą pasikeičia dar prieš pastatant Dojo
    if (A.spirits) { A.spirits.layout(L); eqPlace(); return; }
    // v2.25 vieta (2:1): žemė - ties nupieštomis kovotojo pėdomis, kad paveikslėlis būtų kuo mažiau padidintas (plačiame ekrane telpa lova, pagalvėlė ir skrynia)
    const nw = A.place225 && A.place225(), s = L.stage(), W = innerWidth, V = innerHeight, wide = side.matches, tall = W <= V, pl = nw ? { ratio: nw.r, crest: nw.a[1] } : A.vieta ? A.vieta() : { ratio: tall ? 2 / 3 : 1.5, crest: tall ? .67 : .8 }, crest = pl.crest, pic = Math.max(V, W / pl.ratio), set = (k, v) => root.style.setProperty(k, Math.round(v) + 'px');
    // Persirengiant (Inventorius, daiktai) siaurame ekrane langas - apačioje, o kovotojas su aprangos langeliais virš galvos stovi virš jo
    const dress = root.classList.contains('dress'), dr = dress && !wide, sh = dr && $('.dl-sheet').getBoundingClientRect(), pan = $('.dl-pan').getBoundingClientRect();
    const strip = !wide && W <= 768 && !dr;   // telefone skrynia ir veidrodis stovi priekyje, ant juostos virš skydelio - kovotojas pakyla tiek, kad jų neuždengtų
    // R11 (15, 16): skydelis dengia dalį scenos. Gulsčias telefonas (skydelis dešinėje) - kovotojas, gyvūnėlis, veidrodis ir skrynia telpa kairėje nuo jo;
    // planšetė gulsčiai (skydelis apačioje) - pėdos ant nupieštos uolos virš skydelio. Kamera - assets/vietos.js view(); stačias ir platus (nuo 1100 px) - kaip buvo
    const bareId = nw && !tall && window.DojoVietos && DojoVietos.view && DojoVietos.CHEST_W && DojoVietos.CHEST_W[nw.id] ? nw.id : '';
    // R15c: skydelis dešinėje (gulsčias telefonas) - visose vietose (ir 02 su lova), ne tik be lovos: viskas kairėje nuo skydelio ar atverto dešiniojo lango (edge).
    // Kamera keičiama tik vietoms be lovos (DojoVietos.view), kitur - kovotojas su gyvūnėliu pastatomi iki krašto, veidrodis ir skrynia - mygtukai kairėje nuo jų
    const vside = !!nw && !tall && wide && W < 1100, vup = !!bareId && !wide, shR = vside && !$('.dl-sheet').hidden ? $('.dl-sheet').getBoundingClientRect() : null;
    const edge = Math.min(pan.left, shR && shR.right > W - 24 ? shR.left : 1e9);
    const VW = vside && bareId ? { id: bareId, W: W, V: V, side: 1, hx: null } : vup ? { id: bareId, W: W, V: V, floor: pan.top - 34 } : null;
    if (window.DojoVietos && DojoVietos.view) DojoVietos.view(VW);
    root.classList.toggle('v-side', vside);
    // v2.25 gulsčias: pėdos - matomo ploto po antrašte (s.top..V) toje pačioje dalyje, kaip piešinyje (game-ink.js A.scena viršų lygina su antrašte)
    const ground = nw && window.DojoVietos ? DojoVietos.ground(W, V, s.top, nw.id, nw.r < 1) : (V - pic) * .78 + pic * crest;   // v2.25 - ta pati žemė, kaip Naujienose ir Pamokose (assets/vietos.js)
    // v2.32: plačiame kovotojas ramesnis - 1440 x 900 lange ~312 px, didžiausias ~350 px (1920 ir platesni), mažesniuose - proporcingai
    const y = dr && sh.height ? s.bottom - sh.height - 16 : Math.min(ground, wide ? s.bottom - 40 : pan.top - 34 - (strip && !vup ? 44 : 0)), want = W <= 768 ? Math.min(250, W * .587) : !wide ? 290 : 312 * Math.max(.7, Math.min(350 / 312, W / 1440, V / 900));
    // Bandymo juosta gali persikelti po meniu. Paliekame vietos ir aukščiausioms ausims.
    const trialBar = $('.dl-try'), reserve = !trialBar.hidden && !sheet && trialBar.offsetHeight
      ? (y - s.top - trialBar.offsetTop - trialBar.offsetHeight - 8) * .78 / .89 : want;
    const fig = Math.max(90, Math.min(reserve, want, y - s.top - (dr ? 12 : wide ? 24 : 58) - (dress ? 84 : 0))), kov = fig / .78, pk = petNow(), k5 = !!(A.k25 && A.k25($('.dl-hero'))), kp = k5 && pk && A.k25pet ? A.k25pet(kov, pk) : null;
    // gyvūnėlis - kiek mažiau nei pusė kovotojo ūgio (v2.32: .58, buvo .68 - švelnesnis, ramesnis), skraidantys ir drakonas - didesni; prie K25 - tiek, kad ranka glostytų galvą
    const pet = pk ? kp ? kp[0] : fig * .58 * (A.petSize ? A.petSize(pk, true) : 1) : 0;
    // R11: vietos draugas - tik kai gyvūnėlio nėra ir vietai įkeltas NN-pet.webp (GAME.catalog.places225, 8-as laukas). Stovi ten, kur stovėtų gyvūnėlis, todėl ir skaičiuojamas taip pat
    const vsrc = !pk && nw ? ((G.catalog.places225 || []).find(q => q[0] === nw.id) || [])[7] || '' : '', vp = vsrc ? fig * .62 : 0, pw = pet || vp, vEl = $('.dl-vpet');
    if (vEl) { vEl.hidden = !vsrc; if (vsrc && vEl._src !== vsrc) { vEl._src = vsrc; vEl.style.setProperty('--vpet', 'url("' + vsrc + '")'); } }
    const gy = Math.round(y) - s.top; set('--gy', gy); set('--kov', kov); set('--pw', pet); set('--vpw', vp);
    // Kovotojo vieta nuo atverto lango nepriklauso: plačiame ekrane - ties 35 % pločio, siaurame - su gyvūnėliu per vidurį
    // toe - kur iš tikrųjų baigiasi dešinė pėda (0 - piešinys dar kraunasi); iki ekrano krašto jai lieka bent 10 px
    const toe = A.toe ? A.toe($('.dl-hero')) : .80; if (!toe && $('.dl-hero canvas') && ++waits < 30) setTimeout(layout, 300);
    // Gyvūnėlis - už uodegos galo, ne ant jo: ilgauodegiams pasislenka tiek, kiek jų uodega iš tikrųjų siekia
    const gap = Math.max(.385, .445 - (A.back && A.back($('.dl-hero')) || .06)); root.style.setProperty('--pl', gap.toFixed(3));
    // v2.25: gyvūnėlis - priekyje (visi žiūri į dešinę), už pėdos piršto; kovotojas niekur neina - glostydamas tik atsisėda
    const pfx = kp ? kp[1] : kov * ((toe || .80) - .43) + 14 + pw * .42; set('--pfx', pfx); $('.dl-fig').classList.add('pet-front');
    // R15c: prie K25 gyvūnėlis ramiai laukia ~.055 kovotojo (12-25 px) dešiniau ir ~85 % dydžio - neliečia nagų ir pėdos; glostant grįžta po delnu (stroke(), .k25-in), prisilietimo laikas tas pats
    const k5dx = kp ? Math.max(12, Math.min(25, kov * .055)) : 0; set('--k5dx', k5dx); $('.dl-fig').classList.toggle('k25p', !!kp);
    // R11 gulsčias telefonas: kovotojas su gyvūnėliu - iki skydelio, kairėje nuo jo lieka veidrodis (22 px tarpas) ir skrynia (56 px); netelpa - mažesni (ne mažiau .5)
    const vfree = vside ? edge - root.getBoundingClientRect().left - 16 - 56 - 12 - Math.min(Math.max(34, kov * .14), 70) - 22 : 0;
    const l = kov * (k5 ? .80 : .30), r = pw ? pfx + pw * .5 + (kp ? Math.max(0, k5dx - pw * .075) : 0) : kov * ((toe || .80) - .43) + 10, k = Math.min(1, (wide ? s.width * .35 - 8 : s.width * (l / (l + r)) - 4) / Math.max(1, l), (s.width - 16) / (l + r), vside ? Math.max(.5, vfree / Math.max(1, l + r)) : 1);
    if (VW && vside) VW.hx = edge - 8 - r * k;   // pėdos ekrane: gyvūnėlio dešinys kraštas - 8 px nuo skydelio
    // R15c: vieta su lova (kamera nekeičiama) - pėdos taip, kad gyvūnėlio dešinys kraštas būtų 8 px nuo skydelio ar lango
    let dxv = vside && !bareId ? edge - root.getBoundingClientRect().left - 8 - r * k - s.width / 2 : wide ? s.width * -.15 : (l - r) / 2 * k;
    // v2.25: pasaulis išmatuotas (game-ink.js WORLDS). Kai jis telpa (plačiau), kovotojas stovi savo nupieštoje vietoje, o kairėje matosi lova ir pagalvė;
    // telefone kovotojas lieka per vidurį, o nupiešta skrynia - už krašto (Inventorius - juostoje, ne dvi skrynios)
    const rl0 = root.getBoundingClientRect().left, st = $('.dl-fig')._ink || '';
    // room - kiek kairėje nuo pagalvėlės reikia vietos sėdinčiajam (visas kovotojo langelis už klubo, K25 su uodega - mažiau), kad niekas neišlįstų už scenos krašto;
    // top - scenos viršus (stačiame ekrane po juo lieka matomas paveikslėlio orientyras)
    // K25 sėdi siauriau: piešinys siekia ~.24 langelio už klubo (kiti - visas langelis, .43), todėl jam užtenka .30
    const room = rl0 + kov * k * (k5 ? .30 : .43) + 6;
    A.scena({ y: gy + s.top, home: true, cx: s.width / 2 + dxv + rl0, strip: strip || dr, room: room, top: s.top });
    const map = A.kadras && A.kadras.me;
    // R15c: gulsčias telefonas vietoje su lova (812 x 375 jau telpa) - kovotojas lieka iki skydelio krašto (dxv nuo edge), ne nupieštoje vietoje po skydeliu
    if (map && map.fit && map.hero && !(vside && !bareId)) dxv = map.hero[0] - rl0 - s.width / 2;
    set('--dx', dxv); root.style.setProperty('--ds', k.toFixed(3));
    // Skrynia - kairėje už gyvūnėlio, veidrodis - dešinėje prieš kovotoją, ant tos pačios žemės. Kur šone vietos nėra (telefone) - priekyje, ant juostos virš skydelio
    const cx = s.width / 2 + dxv, gl = cx - l * k, gr = cx + r * k, rl = s.width - 8, low = pan.top - s.top - 12;   // low - skydelio stiklo viršus; skydelis - mažas, apačioje, veidrodžio neužstoja
    let cw = Math.min(Math.max(56, kov * .22), 120, gl - 22), mw = Math.min(Math.max(34, kov * .14), 70, rl - gr - 16), chx = gl - 14 - cw, chb = gy + kov * k * .05, mrx = gr + 16, mrb = gy + kov * k * .03;
    if (!wide && (strip || cw < 52)) { cw = 54; chx = 10; chb = low; } else cw = Math.max(44, cw);
    if (!wide && (strip || mw < 30)) { mw = 28; mrx = s.width - 10 - mw; mrb = low; } else mw = Math.max(28, mw);
    // Miega ant nupieštos lovos, medituoja ant nupieštos pagalvės - kai jos matosi. Kovotojas neina ir nesisuka: trumpai išnyksta ir atsiranda ten (gyvūnėlis lieka vietoje)
    const spot = map && map.fit && map.bed ? (st === 'miegas' && map.bedOk !== false ? 'bed' : st === 'meditacija' && map.medOk !== false ? 'cushion' : '') : '', hero = $('.dl-hero');
    let ox = 0, oy = 0;
    // Guli savo piešinyje (sleep/Kxx): lovos pločio, apačia ant čiužinio, piešia pati drobė - be antro CSS mastelio; neišlenda už ekrano kraštų
    const lie = spot === 'bed' && !k5 && !!(A.lies && A.lies(hero)), bwp = !spot ? 0 : lie ? Math.min(map.bed[2] * .96, kov * k * .86) : map.bed[2];
    // K25 ant pagalvėlės: sėdinčio uodega siekia ~.70 langelio į kairę nuo klubo (su atsarga .76). Klubas lieka ant pagalvėlės (prireikus - iki .012 vaizdo pločio dešiniau),
    // o kad uodega neišlįstų už kairiojo krašto, K25 sumažinamas (transform-origin - klubas ir pėdos, žr. game-langas.css). Kamera nejuda
    const kc = k5 && spot === 'cushion', hx = kc ? Math.max(room, map.med[0] + Math.min(map.w * .012, Math.max(0, rl0 + 8 + kov * k * .76 - map.med[0]))) : 0;
    const bedSc = spot === 'bed' && !k5 && !lie ? Math.max(.5, Math.min(.8, map.bed[2] / (kov * .85 * k))) : kc ? Math.max(.3, Math.min(1, (hx - rl0 - 8) / (kov * k * .76))) : 1;   // be gulinčio piešinio - sėdintis miegalius ~ lovos pločio
    if (spot) {   // K25 guli per visą lovą, kiti - ant čiužinio; uodega neišlenda už ekrano krašto
      const at = spot === 'cushion' ? map.med : k5 ? [map.bed[0] + map.bed[2] / 2, map.bed[1] + map.bed[3]] : lie ? [map.bed[0] + map.bed[2] / 2, map.sleep[1]] : map.sleep;
      const ax = k5 ? (kc ? hx : at[0]) : lie ? Math.max(rl0 + bwp / 2 + 4, Math.min(rl0 + s.width - bwp / 2 - 4, at[0])) : Math.max(at[0], rl0 + kov * k * bedSc * .38 + 6);
      ox = (ax - rl0 - cx) / k; oy = (at[1] - s.top - gy) / k;
    }
    if ((hero.dataset.spot || '') !== spot) { hero.classList.remove('dl-hop'); void hero.offsetWidth; hero.classList.add('dl-hop'); }
    if (spot) { hero.dataset.spot = spot; hero.dataset.bedw = Math.round(bwp / k); } else delete hero.dataset.spot;
    hero.style.translate = spot ? Math.round(ox) + 'px ' + Math.round(oy) + 'px' : '';
    // Ant lovos sėdintis miegalius - toliau nuo žiūrovo ir ne platesnis už lovą (K25 guli ir dydį pritaiko pats)
    hero.style.scale = bedSc < 1 ? bedSc.toFixed(3) : '';
    const lock = map && map.chest, cwP = map ? Math.max(50, Math.min(132, map.w * (map.cw || .082))) : 0;
    // Nupiešta skrynia matosi - ant jos permatomas mygtukas „Inventorius“ (antros skrynios šalia nepiešiame). Netelpant ji visa už krašto (game-ink.js A.scena)
    // R11: vietos be lovos (15, 16) - nupiešta skrynia gali atsidurti po skydeliu (16 - dešinėje, žemame gulsčiame ekrane skydelis dešinėje): kai jos vidurys po skydeliu,
    // ji nenaudojama, Inventorius - mygtukas. Tik užrašas siekia skydelį (planšetė gulsčiai, skydelis apačioje) - skrynia naudojama, užrašas virš jos (chest-up)
    const bare = !!(map && map.v225 && window.DojoVietos && DojoVietos.CHEST_W && DojoVietos.CHEST_W[map.v225]);
    const underPan = bare && lock && lock[0] > pan.left && lock[0] < pan.right && lock[1] > pan.top && lock[1] < pan.bottom;
    const painted = lock && !(strip || dr) && lock[0] - cwP * .5 > -6 && lock[0] + cwP * .5 < W + 6 && lock[1] > s.top + 34 && !underPan;
    root.classList.toggle('painted-chest', !!painted);
    if (painted) {
      cw = Math.max(50, Math.min(132, map.w * (map.cw || .082), Math.max(50, lock[0] * 2 - 8)));
      chx = lock[0] - rl0 - cw / 2;
      chb = lock[1] - s.top + cw * .40;
    }
    const clb = $('.dl-chest .lb'), clw = Math.max(cw, clb ? clb.offsetWidth : 0) / 2;
    root.classList.toggle('chest-up', !!(painted && bare && lock[1] + cw * .4 + 30 > pan.top && lock[0] + clw > pan.left && lock[0] - clw < pan.right));
    // v2.25 plačiame: veidrodis stovi ant nupieštos žemės, ne už skardžio (assets/vietos.js MIRROR - piešinio pločio dalis, ekrane map.x + map.w * X), ir vis tiek dešiniau gyvūnėlio.
    // Tarp jų netelpa - veidrodis kiek siauresnis ir pastatomas toliau (aukščiau ant žemės). Kamera ir kovotojas nejuda
    const mf = wide && !strip && map && map.v225 && !map.tall && window.DojoVietos && DojoVietos.MIRROR[map.v225];
    if (mf) {
      const safe = map.x + map.w * mf - rl0;   // veidrodžio pagrindo vidurys - ne dešiniau
      if (Math.min(mrx, s.width - 8 - mw) + mw / 2 > safe) mrx = safe - mw / 2;
    }
    // R11: vietose be lovos (15, 16) veidrodis - kairėje nuo kovotojo, ant nupieštos žemės (assets/vietos.js MIRROR_L), kai naudojama nupiešta skrynia (kairėje nėra mygtuko skrynios),
    // kovotojas stovi savo vietoje ir iki jo lieka bent 24 px (15 - ir dešiniau skrynios). Netelpa (pvz. K25 su uodega) - kaip kitur: dešinėje (16 - ne ant skrynios) arba mygtukas
    const ml = painted && map.fit && window.DojoVietos && DojoVietos.MIRROR_L && DojoVietos.MIRROR_L[map.v225];
    let mleft = false;
    if (ml) {
      const mwl = Math.min(Math.max(34, kov * .14), 70), mx = map.x + map.w * ml - rl0 - mwl / 2, chR = lock[0] < map.x + map.w * ml ? chx + cw + 12 : 8;
      if (mx >= chR && mx + mwl <= gl - 24) { mrx = mx; mw = mwl; mrb = gy + kov * k * .03; mleft = true; }
    }
    if (!mleft && painted && bare && chx > gr) mrx = Math.min(mrx, chx - 12 - mw);
    // R11 gulsčias telefonas (skydelis dešinėje): veidrodis - 22 px kairėje nuo kovotojo, skrynios mygtukas - dar kairiau; abu ant tos pačios žemės, ne po skydeliu
    const vprops = vside && !painted && (!!(map && map.fit) || !bareId);
    if (vprops) { mw = Math.min(Math.max(34, kov * .14), 70); mrx = gl - 22 - mw; mrb = gy + kov * k * .03; cw = 56; chx = mrx - 12 - cw; chb = gy + kov * k * .05; mleft = true; }
    // R15c: ten pat, kai naudojama nupiešta skrynia (02): veidrodis, kuris siektų skydelį, - irgi kairėje nuo kovotojo; kairėje netelpa (skrynia) - mygtukas kairėje viršuje (v-side, mirror-dock)
    let vdock = false, vleft = false;
    if (vside && !mleft && Math.min(mrx, s.width - 8 - mw) + mw > edge - rl0 - 8) {
      const mwl = Math.min(Math.max(34, kov * .14), 70), mx = gl - 22 - mwl;
      if (mx >= (painted ? chx + cw + 12 : 8)) { mw = mwl; mrx = mx; mrb = gy + kov * k * .03; mleft = vleft = true; } else vdock = true;
    }
    // R8.5 plačiame: veidrodis (su 10 px paspaudimo atsarga) neturi užlįsti ant gyvūnėlio. Netelpa normalaus dydžio - ne mažinamas ir ne ant gyvūnėlio,
    // o pastatomas kaip mygtukas dešinėje po apvaliais viršaus mygtukais (.dl.mirror-dock, game-langas.css). Klasė perskaičiuojama kiekvieną kartą (ir keičiant dydį).
    // R11: vietos draugas - kaip gyvūnėlis, veidrodis ant jo neužlenda
    const petEl = $('.dl-pet'), petR = Math.max(petEl && petEl.offsetWidth ? petEl.getBoundingClientRect().right - rl0 : -1e4, vEl && !vEl.hidden && vEl.offsetWidth ? vEl.getBoundingClientRect().right - rl0 : -1e4);
    const dock = !!(wide && !strip && !mleft && (vdock || Math.min(mrx, s.width - 8 - mw) - 10 < Math.max(gr + 4, petR + 4)));
    root.classList.toggle('mirror-dock', dock);
    // Vietos draugas pasitraukia, kai kovotojas medituoja, miega ar treniruojasi (futonas, judesiai)
    root.classList.toggle('vpet-off', !!st);
    set('--chw', cw); set('--chx', Math.max(8, chx)); set('--chb', chb); set('--mrw', mw); set('--mrx', Math.min(mrx, s.width - 8 - mw)); set('--mrb', mrb); root.classList.toggle('props-low', strip);
    // Plačiame: kai skydelis (su „Žaisti: …“) pakyla iki veidrodžio - užrašas dešinėje (tuščia vieta, ne gyvūnėlis), o netelpant dešinėje (ilgesnis vertimas) - virš veidrodžio
    const side2 = !strip && !dock && mrb + 34 > pan.top - s.top && Math.min(mrx, s.width - 8 - mw) + mw > pan.left - rl0, mlb = $('.dl-mirror .lb');
    // R11: veidrodis kairėje nuo kovotojo - užrašas ne į dešinę (ant kovotojo), o virš veidrodžio
    const right = side2 && !mleft && (!mlb || Math.min(mrx, s.width - 8 - mw) + mw + 10 + mlb.offsetWidth <= s.width - 8);
    root.classList.toggle('mirror-side', side2 && right); root.classList.toggle('mirror-up', (side2 && !right) || vprops || vleft);   // R11: šalia skrynios - užrašas virš veidrodžio (R15c: ir gulsčiame - po juo žemė baigiasi)
    root.classList.toggle('v-props', vprops);
    eqPlace();
  }
  addEventListener('resize', () => { layout(); L.infoHide(); });
  document.addEventListener('dojo-k25', () => layout());   // K25 grotuvas įsikrovė - gyvūnėlis atsistoja ten, kur jį pasiekia ranka
  document.addEventListener('dojo-busena', () => layout());   // miega - ant lovos, medituoja - ant pagalvės
  const panWatch = () => { if (window.ResizeObserver) new ResizeObserver(layout).observe($('.dl-pan')); };
  new MutationObserver(layout).observe(document.body, { attributes: true, attributeFilter: ['data-theme'] });   // kitos temos kalva gali būti kitur

  // ---------- Langai ant scenos ----------
  const SH = {}, more = x => x && x.classList.toggle('more', x.scrollHeight - x.scrollTop - x.clientHeight > 8);   // yra dar žemiau - apačia išblunka
  root.addEventListener('scroll', e => { if (e.target.matches && e.target.matches('.dl-body, .iv-r, .iv-f, .tr')) more(e.target); }, true);
  addEventListener('resize', () => [$('.dl-body'), $('.iv-r, .iv-f, .tr')].forEach(more));
  // v2.32: plačiame ekrane siauras Inventorius - visada iš skrynios kairėje, iš veidrodžio ir kitur dešinėje (R15c: ir Mėnulyje, kur skrynia dešinėje - tada ją uždengia,
  // bet Inventorius pasiekiamas skiltimi lange). Grąžina [pusė, kurie daiktai neuždengti] - jie lieka matomi ir spaudžiami (data-keep, game-langas.css; tik nuo 1100 px),
  // uždengti lieka paslėpti (visibility) - be nematomų Tab sustojimų
  const sideFor = from => {
    const W = innerWidth, dw = A.spirits && W>=1100 ? W*(G.studioUI?.drawer||38)/100+12 : Math.min(408, Math.max(360, W * .28)) + 24, at = {}, side = A.spirits || from === 'chest' ? 'l' : 'r';
    ['chest', 'mirror'].forEach(k => { const e = $('.dl-' + k), r = e && e.getBoundingClientRect(); if (r && r.width) at[k] = (r.left + r.right) / 2; });
    return [side, Object.keys(at).filter(k => !(side === 'l' ? at[k] < dw : at[k] > W - dw)).join(' ')];
  };
  /** keep - ką atidarytas langas jau žino (pvz. kuris kovotojas pasirinktas) */
  L.open = function (name, keep) {
    L.hush(); if (INV[name]) { if (view.tab !== name) view = { tab: name, deck: view.deck }; name = 'inv'; } else if (!SH[name]) return; else if (sheet !== name) view = { from: sheet }; Object.assign(view, keep);
    const el = $('.dl-sheet'), body = $('.dl-body'), fresh = sheet !== name, was = $('.iv-r, .tr'), tab = body.dataset.tab;
    // v2.32: pusė parenkama tik atveriant (sideFor), keičiant skiltis nepašoka
    if (!sheet) { opener = tapFrom || document.activeElement; const o = opener && opener.closest ? opener.closest('.dl-chest') ? 'chest' : opener.closest('.dl-mirror') ? 'mirror' : '' : ''; [el.dataset.side, el.dataset.keep] = sideFor(o); }
    tapFrom = null; sheet = name; if (fresh) S('open');
    const r = SH[name](), top = fresh ? 0 : body.scrollTop, inner = was && tab === view.tab ? was.scrollTop : 0;
    el.dataset.s = name; el.dataset.tab = name === 'inv' ? view.tab || '' : ''; el.querySelector('h2').innerHTML = esc(r[0]) + (r[3] ? '<small>' + r[3] + '</small>' : ''); $('.iv-t').innerHTML = r[2] || ''; body.innerHTML = r[1]; body.dataset.tab = view.tab || ''; el.hidden = false; body.scrollTop = top; root.classList.add('has-sheet');
    if ($('.iv-r')) { sync(); $('.iv-r').scrollTop = inner; if ((fresh || tab !== view.tab) && trial[judge()] === view.sel) show('[data-pick="' + view.sel + '"]', 1); } else if ($('.tr')) $('.tr').scrollTop = inner; else if (name === 'skins') skinState(); figure(); [body, $('.iv-r, .iv-f, .tr')].forEach(more);
    dress(name === 'inv' && view.tab === 'items');   // daiktų skiltyje kovotojas lieka matomas, virš jo - aprangos langeliai
    if (A.spirits && !root.classList.contains('in-game')) layout();
    if (A.spirits && name==='inv') {
      const bar=$('.iv-t'), current=bar.querySelector('[aria-selected=true]');
      if(current && bar.scrollWidth>bar.clientWidth){
        const {left,right}=current.getBoundingClientRect(),box=bar.getBoundingClientRect();
        if(left<box.left||right>box.right)bar.scrollLeft+=(left+right-box.left-box.right)/2;
      }
    }
    if (fresh) { step1(); el.querySelector('h2').focus({ preventScroll: true }); emit('sheet:' + name); }
  };
  // Telefono ar naršyklės „Atgal“ uždaro langą, o ne išveda iš Dojo (žaidimo metu - game-dvikovos.js)
  let pushed = false, hash0 = location.hash;
  const step1 = L.step = () => { if (!pushed) { pushed = true; history.pushState(null, '', location.href); } };
  addEventListener('popstate', e => {
    if (e.state?.spiritPanel || root.inert || root.hasAttribute('data-contact-back')) return;
    if (root.classList.contains('in-game') || location.hash !== hash0) return; const had = pushed; pushed = false;
    if (window.DojoKata?.isOpen()) { DojoKata.close(); return; }
    if (root.classList.contains('in-mini')) DojoStates.close(); else if (sheet) { L.back(); if (sheet) step1(); } else if (had) history.back();   // langas jau uždarytas mygtuku - „Atgal“ iškart išveda iš Dojo
  });
  /** Vienu žingsniu atgal: iš draugo - į mainus, iš priešininkų - į žaidimus, iš testavimo - į pagalbą, kitur - į Dojo */
  L.back = function () {
    if (sheet === 'inv' && view.friend) { view.friend = null; view.want = view.give = ''; return L.open('trade'); }
    if (sheet === 'play' && view.game) { view.game = view.q = ''; return L.open('play'); }
    if (sheet === 'skins' && view.from === 'inv') { const k = view.k; L.open(view.g === 'place' ? 'places' : view.g === 'pet' ? 'pets' : 'chars', { sel: k, deck: view.deck, anOnly: view.anOnly, pending: view.pending }); const b = show('[data-pick="' + k + '"]', 1); if (b) b.focus({ preventScroll: true }); return; }   // į tą pačią skiltį, prie paskutinio žiūrėto
    if (sheet === 'skins' && view.from) return L.open(view.from); if (sheet === 'test') return L.open('help'); L.close();
  };
  L.close = function () {
    L.hush(); const el = $('.dl-sheet'); if (el.hidden) return;
    if (view.deck && !deckOk(view.deck)) L.toast(T('Liko sena kaladė: naujoje trūko skaičiaus.'));
    S('close'); el.hidden = true; const s = sheet, from = opener; sheet = ''; view = {}; opener = null; root.classList.remove('has-sheet', 'dress'); $('.dl-eq').hidden=true; L.home(); const b = from && from.isConnected && root.querySelector('.dl-home').contains(from) ? from : $('.dl-home [data-s="' + s + '"]'); if (b) b.focus({ preventScroll: true }); emit('close');   // grįžta ten, iš kur atidaryta (skrynia, veidrodis ar mygtukas)
  };

  // ---------- Inventorius: keturios skiltys, visur tas pats. Vienas paspaudimas parodo, antras (arba mygtukas) - naudoja ----------
  const drawn = Object.keys(G.catalog.ink), ownChars = () => (H.chars || []).filter(k => drawn.indexOf(k) >= 0), ownPets = () => H.pets.map(p => p.species);
  const typeOf = k => C.pets[k] || (C.items[k] || C.cards[k] || [])[1], save = data => L.api({ action: 'gt', data: data });
  // v2.32 (R15c): animacijų būsena kovotojų pasirinkime - tik administratoriui testavimo aplinkoje (app/game_ui.php 'anim' = GAME_ANIM_READY, kitiems null).
  // Baigta - mūsų patikrinta, kad judesiai atitinka inventoriaus piešinį; kiti - tobulinama. Atskirai nuo „turi“ (spyna) ir „naudojama“ (varnelė)
  const AN = G.admin && Array.isArray(G.anim) ? G.anim : null, anOk = k => !!AN && AN.indexOf(k) >= 0;
  const anSay = k => A.spirits ? (anOk(k) ? T('Patvirtinta') : T('Laukia peržiūros')) : T(anOk(k) ? 'Baigta' : 'Tobulinama');
  const anTag = (k, lab) => AN ? '<span class="an ' + (anOk(k) ? 'an-ok' : 'an-wip') + '"><i aria-hidden="true"></i>' + (lab ? esc(A.spirits ? T('Dizainas') : T('Animacija')) + ': ' : '') + esc(anSay(k)) + '</span>' : '';
  const anHead = () => AN ? '<p class="iv-s an-h"><b>' + esc(A.spirits ? T('Kovotojų dizainai') : T('Animacijos')) + '</b><span class="an an-ok"><i aria-hidden="true"></i>' + esc(A.spirits ? T('Patvirtinta') : T('Baigta')) + ' ' + drawn.filter(anOk).length + '/' + drawn.length + '</span>'
    + '<button type="button" class="an-f" data-anf aria-pressed="' + !!view.anOnly + '">' + esc(A.spirits ? T('Tik patvirtinti') : T('Tik baigtos')) + '</button>'
    + (A.spirits ? '<button type="button" class="an-f" data-pending aria-pressed="' + !!view.pending + '">' + esc(T('Laukia peržiūros')) + ' (' + drawn.filter(k => !anOk(k)).length + ')</button>' : '') + '</p>' : '';
  const inGift = () => T('Rasi dovanoje. Iki jos liko {n} tšk.', { n: Math.max(0, H.xp.need) }), count = k => '<p class="pv-s">' + stars(starOf(qty(k))) + (need(qty(k)) ? '<small>' + need(qty(k)) + '</small>' : '') + '</p>';
  // v2.25 vietos: [numeris, tema, pavadinimas, antroji, paveikslėlis] (GAME.catalog.places225). v2.32: tik dvi (02 - gamta, 16 - kosmosas), kiekvienos temos viena
  const P225 = () => G.catalog.places225 || [], p225 = k => P225().find(p => p[0] === k), thOf = k => p225(k) ? p225(k)[1] : k;
  const INV = {
    chars: {
      n: T('Kovotojai'), ic: 'kimono', all: () => drawn, has: k => ownChars().indexOf(k) >= 0, used: k => (A.inkId(H.species) || H.species) === k, name: charName, pic: k => L.heroPic({ species: k, belt: H.belt }),
      say: k => perkLine(k) + favLine(k), where: () => T('Naują kovotoją gausi {n} lygyje. Kurį - staigmena.', { n: (Math.floor(H.xp.level / 5) + 1) * 5 }),
      use: k => { trial.fighter = ''; return L.api({ action: 'save', data: { species: k } }); }, first: () => drawn.indexOf(H.species) >= 0 ? H.species : A.inkId(H.species) || ownChars()[0]
    },
    pets: {
      n: T('Gyvūnėliai'), ic: 'letena', all: () => Object.keys(C.pets), has: k => ownPets().indexOf(k) >= 0, used: k => !!H.pet && H.pet.species === k, name: petName, pic: k => A.pet(k),
      say: k => '<p><b>' + esc(C.petDo[k][0]) + '.</b> ' + esc(C.petDo[k][1]) + '.</p><p>' + esc(petAid(k)) + '</p>' + (H.gt.fav === k ? '<p class="pv-f">' + HEART + '<span>' + T('Tavo kovotojo mėgstamiausias draugas.') + '</span></p>' : '') + ((H.gt.petSpare || []).indexOf(k) >= 0 ? '<p class="mut">' + T('Turi dar vieną tokį - gali išmainyti.') + '</p>' : ''),
      where: () => inGift() + ' ' + T('Arba išmainyk su draugu.'), use: k => { trial.pet = ''; return save({ buddy: k }); }, first: () => H.pet ? H.pet.species : ownPets()[0]
    },
    items: {   // apranga: pradinis rinkinys ir ženklų daiktai, sugrupuoti (ginklai, apsauga); pasirinktas langelis rodo tik tai, kas jam tinka
      n: T('Daiktai'), ic: 'blokas', all: () => gearKeys(), has: k => qty(k) > 0, used: k => isKit(k) ? sqOf(k).length > 0 : H.gt.on[C.items[k][0]] === k, name: k => gName(k), pic: k => gearPic(k),
      say: k => '<p class="pv-k">' + esc(KIND_SAY[kindOf(k)] || '') + '</p><p class="pv-x">' + itemFx(k) + '</p>' + (isKit(k) ? '<p class="mut">' + T('Pradinis daiktas: jo negalima išmainyti.') + '</p>' : qty(k) ? count(k) : ''), where: inGift, act: [T('Užsidėti'), T('Nusiimti')], off: 1,
      use: k => { const on = sqOf(k), ok = fitSqs(k), g = gearNow().sq; if (view.sq && ok.indexOf(view.sq) >= 0) return gearSet(view.sq, g[view.sq] === k ? '' : k);   // pasirinktas langelis
        if (on.length) { const o = qty(k) > 1 && on.length === 1 && ok.find(s => s !== on[0] && !g[s]); return o ? gearSet(o, k) : gearSet(on[0], ''); }   // antras pagalys - į kitą ranką
        return gearSet(ok.find(s => !g[s]) || ok[0], k); },
      first: () => SQS.map(s => gearNow().sq[s]).find(Boolean) || gearKeys().find(qty) || gearKeys()[0]
    },
    cards: {
      n: T('Kortos'), ic: 'kortos', all: () => Object.keys(C.cards), has: k => qty(k) > 0, used: k => deck().indexOf(k) >= 0, name: k => C.cards[k][0], pic: k => L.cardHtml(k, { cls: 'mini' }),
      say: k => '<p>' + T('Įveikia {t}.', { t: esc(accOf(C.types[typeOf(k)].beats)) }) + ' <b class="pv-n">+2</b>, ' + esc(C.types[typeOf(k)].rule) + '.</p>' + (qty(k) ? count(k) : ''), where: inGift, act: [T('Dėti į kaladę'), T('Kaladėje')], use: putCard, first: () => deck()[0]
    },
    // v2.32: dvi vietos (app/themes.php PLACES_PLAY; tik tos, kurių failai įkelti; kol nėra - 13 temų, kaip anksčiau). Vieta - paveikslėlis ir pavadinimas; keliaujant pasikeičia
    // žaidėjo tema (spalvos), o suvenyras - tos vietos temos (gt_souvenir). Sena išsaugota tema rodoma kaip 02 (šviesi) arba 16 (tamsi) - ji ir pažymėta „Tu čia“
    places: {
      n: T('Vietos'), ic: 'aplinka', free: 1, all: () => P225().length ? P225().map(p => p[0]) : Object.keys(C.places), has: k => (H.gt.places || []).indexOf(thOf(k)) >= 0,
      used: k => A.spirits ? A.spirits.roomOf(document.body.dataset.theme) === k : document.body.dataset.theme === thOf(k) && (!p225(k) || (A.place225 && (A.place225() || {}).id) === k), name: k => p225(k) ? p225(k)[2] : C.places[k][0], souv: k => C.places[thOf(k)][1],
      pic: (k, full) => p225(k) ? '<img src="' + (full && A.spirits ? p225(k)[4] : p225(k)[6] || p225(k)[4]) + '" width="480" height="240" alt="" loading="lazy">'
        : '<img src="' + (['autumn', 'nature', 'sea', 'aurora', 'volcano'].includes(k) ? G.catalog.rosterImg + 'Worlds/' + k + '.webp' : G.catalog.scenes + 'vieta-' + k + '-m.webp') + '?v=' + G.catalog.inkV + '" width="480" height="320" alt="" loading="lazy">',
      say: k => (!A.spirits && p225(k) ? '<p class="mut">' + T('Tema: {n}', { n: esc(C.places[thOf(k)][0]) }) + '</p>' : '') + (INV.places.has(k) ? '<p>' + T('Suvenyras: {n}', { n: '<b>' + esc(C.places[thOf(k)][1]) + '</b>' }) + '</p>' : ''),
      where: () => T('Sužaisk čia vieną žaidimą ir gausi suvenyrą.'), act: [T('Keliauti'), T('Tu čia')], first: () => A.spirits ? A.spirits.roomOf(document.body.dataset.theme) : P225().length ? ((A.place225 && A.place225()) || {}).id || P225()[0][0] : document.body.dataset.theme,
      // Keliaujant išsaugoma tik žaidėjo tema (theme-pick.js ThemePick.mine: scope „me“, be „all“) - ne viršutinio 🎨 mygtuko paspaudimas, kuris su varnele pakeistų temą visiems
      use: async k => {
        if (A.spirits) return { ok: document.body.dataset.theme === k || !!(window.ThemePick && await ThemePick.mine(k, true)) };
        const th = thOf(k); return { ok: document.body.dataset.theme === th || !!(window.ThemePick && ThemePick.mine(th)) };
      }
    },
    trade: { n: T('Mainai'), svg: SWAP }
  };
  // ---------- Apranga (2026-12-17): penki langeliai - galva, kimono, ant krūtinės, dešinė ir kairė ranka; pradinis rinkinys ir ženklų daiktai. Taisyklės - app/game_gear.php ----------
  const GR = Object.assign({ squares: {}, kit: {}, two: [], styles: {}, styleSay: {}, perks: {}, perkSay: {}, perkV: 0 }, C.gear || {});
  const SQS = ['galva', 'kunas', 'krutine', 'desine', 'kaire'], SQ_SLOT = { galva: 'raistis', kunas: 'kimono', krutine: 'amuletas', desine: 'ginklas' };
  const KIND_SQ = { one: ['desine', 'kaire'], two: ['desine'], shield: ['kaire'], head: ['galva'], body: ['kunas'], chest: ['krutine'] };
  const SQ_SHORT = { galva: T('Galva'), kunas: T('Kimono'), krutine: T('Krūtinė'), desine: T('Dešinė'), kaire: T('Kairė') };
  const KIND_SAY = { one: T('Vienos rankos ginklas'), two: T('Ilgas ginklas abiem rankom'), shield: T('Skydas kairei rankai'), head: T('Apsauga galvai'), body: T('Apsauga kūnui'), chest: T('Nešiojamas ant krūtinės') };
  const isKit = k => !!GR.kit[k];
  const kindOf = k => isKit(k) ? GR.kit[k][0] : C.items[k] ? { ginklas: GR.two.indexOf(k) >= 0 ? 'two' : 'one', raistis: 'head', kimono: 'body', amuletas: 'chest' }[C.items[k][0]] : '';
  const fitsSq = (k, s) => { const kd = kindOf(k); return !!kd && KIND_SQ[kd].indexOf(s) >= 0 && (isKit(k) || SQ_SLOT[s] === C.items[k][0]); };
  const fitSqs = k => (KIND_SQ[kindOf(k)] || []).filter(s => fitsSq(k, s));
  const gearNow = () => H.gt.gear || { sq: {}, fx: {}, hit: {}, style: 'bare', perk: '' };
  const sqOf = k => SQS.filter(s => gearNow().sq[s] === k);   // kuriuose langeliuose šis daiktas dabar
  const gearKeys = () => Object.keys(GR.kit).filter(k => qty(k) > 0).concat(Object.keys(C.items));
  const gName = k => isKit(k) ? GR.kit[k][1] : C.items[k] ? C.items[k][2] : '';
  // Pradinio rinkinio piešiniai - linijiniai, kaip ir kitos Dojo ikonos
  const KIT_IC = {
    s_pagalys: '<path d="M6 19.500 18.500 5"/><path d="M10.200 14.800l1.300.9M14.300 10.200l1.200.8"/>',
    s_kardas: '<path d="M5.500 18.500l2.300-2.300M7 13.700l3.300 3.300M8.600 15.400 19 5v3.200L10.900 17.100"/>',
    s_lazda: '<path d="M3.500 20.500 20.500 3.500"/><path d="M5.400 16.900l1.700 1.700M16.900 5.400l1.700 1.700"/>',
    s_lenta: '<rect x="5" y="3.500" width="14" height="17" rx="2.500"/><path d="M9.700 3.500v17M14.300 3.500v17"/><circle cx="7.400" cy="7" r=".7" fill="currentColor"/><circle cx="16.600" cy="17" r=".7" fill="currentColor"/>',
    s_kibiras: '<path d="M5 9.500h14l-1.600 10.500H6.600z"/><path d="M5.500 9.500C6 4 18 4 18.500 9.500M6.200 13.500h11.600"/>',
    s_puodas: '<path d="M5 10h14v4.500a5.500 5.500 0 0 1-5.500 5.500h-3A5.500 5.500 0 0 1 5 14.500z"/><path d="M2.800 11.500H5M19 11.500h2.200M7 7.600h10M12 4.500v3.100"/>',
    s_amuletas: '<path d="M7.500 3c0 5 2 8.500 4.500 8.500S16.500 8 16.500 3"/><circle cx="12" cy="15.500" r="4.500"/><path d="M12 13.300v4.400M9.800 15.500h4.400"/>'
  };
  const SQ_IC = { galva: '<circle cx="12" cy="10" r="5.500"/><path d="M6.500 20c1.500-2.500 3.300-3.500 5.500-3.500s4 1 5.500 3.500"/>', krutine: '<path d="M7.500 3c0 5 2 8.500 4.500 8.500S16.500 8 16.500 3"/><circle cx="12" cy="15.500" r="4.500"/>',
    desine: '<path d="M8 13V6.500a1.500 1.500 0 0 1 3 0V12M11 11V5a1.500 1.500 0 0 1 3 0v6M14 11V6.500a1.500 1.500 0 0 1 3 0V14c0 4-2.500 6-6 6s-5-2-6.500-5L3 12c.8-1 2.200-1 3 0l2 2"/>' };
  SQ_IC.kaire = '<g transform="matrix(-1 0 0 1 24 0)">' + SQ_IC.desine + '</g>';
  // The same 20-cell artwork appears on the shelf, the fighter and both battle cards.
  const metal = '#cfecff', blue = '#6592c1', gold = '#ffcb68', wood = '#c77a46', red = '#ee6561';
  const gearGlyph = (...layers) => '<svg class="sp-glyph" viewBox="0 0 20 20" aria-hidden="true" shape-rendering="crispEdges">' +
    layers.map(([c,d]) => '<path stroke="none" fill="'+c+'" d="'+d+'"/>').join('') + '</svg>';
  const blade = (c,guard) => [[c,'M6 12L15 3H18V6L9 15Z'],[guard,'M3 10H6L11 15V18H9V16L4 12H3Z M2 16L5 13L7 15L4 18H2Z']];
  const START_ART = {
    s_kardas:gearGlyph(...blade('#f6b575',gold),['#9b5042','M8 14L18 4V6L9 15Z'],[red,'M2 16H5V19H2Z']),
    s_trumpas:gearGlyph([wood,'M1 15L15 1H18V4L4 18H1Z M9 10L13 14L11 16L7 12Z'],[gold,'M1 15L15 1H17L2 16Z M12 14L10 16L12 18L14 16Z'],[red,'M4 13L7 10L9 12L6 15Z']),
    s_dvirankis:gearGlyph([wood,'M1 17L13 5L15 7L3 19H1Z'],[blue,'M9 7L15 4L19 1V5L16 9L12 11Z'],[metal,'M11 10L17 6L19 1V6L16 10L12 12Z'],[gold,'M8 7H10L14 11V13H12L8 9Z M1 16H4V19H1Z'],[red,'M9 10L11 12L10 17L8 15Z']),
    s_lazda:gearGlyph([wood,'M1 17L17 1H19V3L3 19H1Z'],[gold,'M1 17L4 14L6 16L3 19H1Z M14 4L17 1H19V3L16 6Z'],[red,'M7 11L11 7L13 9L9 13Z']),
    s_pagalys:gearGlyph([wood,'M3 15L14 4H17V7L6 18H3Z'],['#ffc684','M3 15L14 4H17L4 17Z'],[red,'M5 13L7 11L10 14L8 16Z']),
    s_lenta:gearGlyph([gold,'M2 3H7V2H13V3H18V11L16 15L10 19L4 15L2 11Z'],['#944b39','M4 5H16V11L14 14L10 17L6 14L4 11Z'],[wood,'M5 5H8V14H7L5 11Z M9 5H11V16H9Z M12 5H15V11L13 14H12Z'],[gold,'M8 8H12V12H8Z']),
    s_salmas:gearGlyph([blue,'M2 8L5 4H15L18 8V17H14V11H6V17H2Z'],[metal,'M2 8L6 3H13L16 7H6V9H2Z M4 13H6V16H4Z M14 13H16V16H14Z'],[gold,'M1 8H19V10H11V15H9V10H1Z M9 3H11V8H9Z'],[red,'M8 1H13V3H8Z']),
    s_puodas:gearGlyph([blue,'M1 8H19V11H17V15L15 17H5L3 15V11H1Z'],[metal,'M3 7H17V10H3Z M5 10H8V15H5Z'],[gold,'M6 4H9V2H11V4H14V6H6Z']),
    s_kibiras:gearGlyph([wood,'M3 6H17L15 18H5Z'],[metal,'M2 6H18V8H2Z M4 13H16V15H4Z M5 6V3H7V2H13V3H15V6H14V4H6V6Z'],[gold,'M6 8H8V13H6Z']),
    s_amuletas:gearGlyph([gold,'M2 2H4V5H6V7H8V9H12V7H14V5H16V2H18V6H16V8H14V10H13V15L10 18L7 15V10H6V8H4V6H2Z'],['#5ccdc6','M8 11H12V15H8Z'],[metal,'M8 11H10V13H8Z']),
    s_kimono:gearGlyph([metal,'M1 7L6 3H8L10 6L12 3H14L19 7V12H15V18H5V12H1Z'],[blue,'M6 3H8L11 7L9 9Z M12 3H14L8 12H6Z M5 13H7V18H5Z M15 7H17V12H15Z'],[red,'M5 11H15V13H12V16H10V13H5Z']),
    s_liemene:gearGlyph([blue,'M4 2H7V5H13V2H16V8H18V12H16V17H4V12H2V8H4Z'],['#68daca','M5 2H7V6H13V2H15V10H5Z M5 11H15V13H5Z M5 14H15V16H5Z'],[gold,'M8 7H12V10H8Z'])
  };
  // Collectible silhouettes use the same 20-cell grid as starter equipment.
  // Keep the five colours independent of scene lighting so players can tell
  // a water bonus from a wind bonus even above a very bright sky.
  const insignia = {
    ugnis: ['#ff866d','#a03e51','M10 8L13 12V14L11 16H8L7 14L8 10L10 12Z'],
    zeme: ['#edbc7d','#995647','M5 15L9 10L11 13L13 11L16 15Z'],
    vanduo: ['#78cfff','#396cb4','M10 8L14 13L12 16H8L6 13Z'],
    vejas: ['#79e5c4','#2e8584','M6 11H13V10H15V13H11L9 16H6L8 13H6Z'],
    zaibas: ['#ffe17b','#bb652e','M11 8H14L11 12H14L7 18L9 14H6Z']
  };
  const weapons = {
    ugnis:gearGlyph([metal,'M6 3H14V5H6Z M9 2H11V6H9Z'],[red,'M4 4H8V11L6 18H2L4 10Z M12 4H16V10L18 17H14L12 11Z'],[gold,'M4 5H8V7H4Z M12 5H16V7H12Z M2 16H6V18H2Z M14 15H18V17H14Z']),
    zeme:gearGlyph([wood,'M1 4L4 1L19 16L16 19Z M5 11L10 6L12 8L7 13Z'],[gold,'M1 15L15 1H18V4L4 18H1Z M9 13L12 10L15 13L12 16Z'],[red,'M4 12L7 9L10 12L7 15Z']),
    vanduo:gearGlyph([blue,'M1 17L17 1H19V3L3 19H1Z'],[metal,'M1 17L17 1H19L3 17Z'],[gold,'M2 14L4 12L8 16L6 18Z M12 4L14 2L18 6L16 8Z'],['#4ba9e8','M6 12L10 8L12 10L8 14Z']),
    vejas:gearGlyph(['#4dbaab','M1 5L6 2H14L19 5V9L10 17L1 9Z'],['#a6f1c6','M1 5L6 2H14L19 5V7L13 5H7L1 7Z'],[gold,'M4 5L10 14L16 5H18L10 18L2 5Z M9 3H11V14H9Z'],[red,'M8 15H12V18H8Z']),
    zaibas:gearGlyph([metal,'M10 1L12 4L11 11L15 9L17 6V11L12 13H8L3 11V6L5 9L9 11L8 4Z'],[gold,'M8 12H12V14H8Z M8 18H12V20H8Z'],[red,'M9 14H11V18H9Z'])
  };
  const collectible = {};
  for(const [type,[color,shade,mark]] of Object.entries(insignia)){
    const icons = {
      ginklas: weapons[type],
      raistis: gearGlyph([shade,'M5 9H9L7 16L1 19L4 14H1Z M12 9H16L19 17L14 15Z'],[color,'M1 6L6 4H14L19 6V12L14 10H6L1 12Z'],[metal,'M1 6L6 4H14L19 6V8L14 6H6L1 8Z'],[gold,'M8 6H12V10H8Z']),
      kimono: gearGlyph([shade,'M1 6L6 2H14L19 6V13H15V18H5V13H1Z'],[color,'M1 6L6 2H14L19 6V11H15V16H5V11H1Z'],[metal,'M5 2H8L10 5L12 2H15L7 12H4L9 6Z M1 10H5V12H1Z M15 10H19V12H15Z'],[shade,'M5 11H15V14H5Z M10 13H12V18H10Z'],[gold,'M8 11H11V14H8Z']),
      amuletas: gearGlyph([gold,'M2 1H4V3L10 8L16 3V1H18V4L12 9H8L2 4Z M5 10L8 7H12L15 10V15L12 18H8L5 15Z'],[shade,'M6 10L8 8H12L14 10V15L12 17H8L6 15Z'],[color,mark],[metal,'M7 9H9V11H7Z'])
    };
    for(const [slot,icon] of Object.entries(icons)){
      const svg=icon.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
      collectible[slot+'-'+type]='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    }
  }
  L.kitIcon = k => START_ART[k] || line(KIT_IC[k]);
  const gearPic = k => isKit(k) ? '<span class="kit-i">' + L.kitIcon(k) + (qty(k) > 1 ? '<b class="kq">×' + qty(k) + '</b>' : '') + '</span>' : itemImg(k);
  // Ką duoda: trumpi ženkliukai su skaičiumi. Žodžiai - tie patys, kaip kovos kortelėje
  const FX = { hit: ['smugis', T('Smūgis +{n}')], crit: ['greita', T('Itin stiprus +{n} %')], hp: ['sirdis', T('Gyvybės +{n}')], armor: ['blokas', T('Gautas smūgis −{n}')], dodge: ['sabaki', T('Išsisukti +{n} %')], counter: ['kime', T('Atsakas +{n} %')] };
  const fxChips = fx => Object.keys(FX).filter(f => fx && fx[f]).map(f => '<span class="fx">' + ic(FX[f][0]) + esc(FX[f][1].replace('{n}', fx[f])) + '</span>').join('');
  const itemFx = k => {
    if (isKit(k)) return fxChips(GR.kit[k][2]) || '<span class="fx">' + ic('blokas') + esc(GR.k?.shield?T('Antras blokas')+' −'+(100-Math.round(GR.k.shield*100))+'%':GR.styleSay.shield || '') + '</span>';
    const t = typeOf(k), n = Math.round(C.types[t].per * Math.max(1, starOf(qty(k)))); return '<span class="fx" style="--t:var(--t-' + t + ')">' + L.sign(t) + esc(C.types[t].say) + ' <b>+' + n + POW[t][1] + '</b></span>';
  };
  L.styleSummary=styleSummary;
  function styleSummary(style,ratios=GR.k) {
    const k=ratios?.[style==='bare'?'one':style];
    if(!k)return GR.styleSay[style]||'';
    const pct=Math.round(k*100)+'%';
    if(style==='shield')return T('Smūgis')+' 100% · '+T('Antras blokas')+' −'+(100-Math.round(k*100))+'%';
    return (style==='staff'?T('Abiem rankomis'):style==='dual'?T('Smūgis'):GR.styleSay[style])+' · '+(style==='dual'?'2 × ':'')+pct;
  }
  function quickHands(sq) {
    if(!A.spirits||!GR.hands)return '';
    return '<details class="sp-start"><summary>'+T('Kovos būdai')+' · '+T('Tik rankų įranga')+'</summary>'+
      Object.entries(GR.hands).map(([style,[r,l]])=>{
        const active=sq.desine===r&&(sq.kaire||'')===l;
        const names=r===l?'2 × '+gName(r):gName(r)+(l?' + '+gName(l):'');
        return '<button type="button" class="dl-b" data-hands="'+style+'" aria-pressed="'+active+'"'+(active?' disabled':'')+'><i>'+L.kitIcon(r)+(l?L.kitIcon(l):'')+'</i><span><b>'+esc(names)+'</b><small>'+esc(styleSummary(style))+'</small></span></button>';
      }).join('')+'</details>';
  }
  function signCount(sq,t){
    return SQS.filter(s=>C.items[sq[s]]?.[1]===t).length;
  }
  function combination(sq){
    const pair=TYPES.filter(t=>signCount(sq,t)===2);
    return pair.length===2 ? C.combos[pair.join('+')]||C.combos[pair.reverse().join('+')] : null;
  }
  function progress(k){
    if(!C.items[k])return '';
    const t=C.items[k][1], same=Object.keys(C.items).filter(key=>C.items[key][1]===t);
    const got=same.filter(key=>qty(key)>0).length;
    return '<small class="sp-collection">'+esc(C.types[t].n)+' · '+T('Surinkta')+' '+got+'/'+same.length+' · '+T('Dėvima')+' '+signCount(gearNow().sq,t)+'</small>';
  }
  // Mirror the hand and slot rules when comparing. The server still equips.
  function compareGear(k) {
    if(!A.spirits||!qty(k))return '';
    const curr=gearNow();
    const diff=fitSqs(k).filter(s=>!view.sq||view.sq===s).map(s=>{
      const sq={...curr.sq}, before=sq[s];
      if(before===k)return '';
      const other=s==='kaire'?'desine':s==='desine'?'kaire':'';
      if(other && ((sq[other]===k && qty(k)<2)||kindOf(k)==='two'||(s==='kaire'&&kindOf(sq.desine)==='two')))sq[other]='';
      sq[s]=k;
      const r=kindOf(sq.desine),l=kindOf(sq.kaire);
      const next=r==='two'?'staff':l==='shield'?'shield':r==='one'&&l==='one'?'dual':r==='one'||l==='one'?'one':'bare';
      const old=SQS.filter(p=>curr.sq[p] && curr.sq[p]!==sq[p] && curr.sq[p]!==k).map(p=>curr.sq[p]);
      const active=combination(sq),was=combination(curr.sq);
      return '<div class="sp-compare"><b>'+esc(GR.squares[s])+'</b> · '+T('Dabar')+' '+(old.map(o=>esc(gName(o))).join(' + ')||T('tuščia'))+
        '<div>'+old.map(o=>itemFx(o)).join('')+'</div>'+
        (next!==curr.style?'<small>'+T('Pakeitus')+' · '+esc(GR.styles[next])+' · '+esc(styleSummary(next))+'</small>':'')+
        (was!==active && was?'<small>− '+esc(was[0])+'</small>':'')+
        (was!==active && active?'<small>+ '+esc(active[0])+' · '+esc(active[1])+'</small>':'')+'</div>';
    }).join('');
    return progress(k)+diff;
  }
  function explain(s,k,two){
    const label=esc(GR.squares[s]||SQ_SHORT[s]);
    return '<strong>'+label+'</strong><small>'+esc(k?gName(k):T('tuščia'))+'</small>'+
      (k?'<div>'+itemFx(k)+'</div><small>'+esc(KIND_SAY[kindOf(k)])+'</small>'+progress(k):'')+
      (two||s==='desine'||s==='kaire'?'<small>'+esc(styleSummary(gearNow().style))+'</small>':'')+
      '<small>'+T('Pakeisti')+' ›</small>';
  }
  const fxAll = () => { const g = gearNow(); return fxChips(Object.assign({}, g.fx, { hit: (g.hit || {}).desine || 0 })) + ((g.hit || {}).kaire ? '<span class="fx">' + ic('smugis') + esc(T('Kairė ranka')) + ' +' + g.hit.kaire + '</span>' : ''); };
  /** Kovotojo savybė kovoje (vieną kartą per kovą) - vienu sakiniu */
  const perkOf = k => { const p = GR.perks[k], s = p && GR.perkSay[p]; return s ? [s[0], s[1].replace('{n}', GR.perkV)] : null; };
  const perkLine = k => { const p = perkOf(k); return p ? '<p class="pv-pk">' + ic('kime') + '<span><b>' + esc(p[0]) + '.</b> ' + esc(p[1]) + '. <small>' + T('Vieną kartą per kovą.') + '</small></span></p>' : ''; };
  /** Užsideda (k) arba nusiima ('') langelyje; nauji deriniai - kaip anksčiau */
  function gearSet(s, k) {
    if (!s) return Promise.resolve({ ok: false }); const n = H.gt.scroll.length;
    return save({ gear: s==='hands'?{hands:k}:{ sq: s, k: k } }).then(r => { if (H.gt.scroll.length > n) found(H.gt.combo); if (r && r.ok && k && !trial.fighter) A.act($('.dl-hero'), 'win', { hold: 360 }); S(k ? 'card' : 'tap'); return r; });
  }
  /** Daikto mygtukai: kiekvienam tinkamam langeliui - užsidėti arba nusiimti (vienos rankos ginklui - į kurią ranką) */
  const gearBtns = k => { const g = gearNow().sq, ss = fitSqs(k), two = ss.length > 1; return ss.filter(s=>!A.spirits||!view.sq||s===view.sq).map(s => g[s] === k ? '<button type="button" class="dl-b pv-b is-on" data-goff="' + s + '">' + X + T('Nusiimti') + (two ? ' <small>' + esc(SQ_SHORT[s]) + '</small>' : '') + '</button>' : '<button type="button" class="dl-b pv-b' + (two && s === 'kaire' ? '' : ' pri') + '" data-gput="' + k + '" data-gsq="' + s + '">' + (two ? (s === 'desine' ? T('Į dešinę ranką') : T('Į kairę ranką')) : T('Užsidėti')) + '</button>').join(''); };
  /** Daiktų skilties viršus: kovos būdas pagal tai, kas rankose, ir ką duoda visa apranga */
  const gearHead = () => { const g = gearNow(), s = view.sq, fx = fxAll(); return '<div class="gh"><p class="gh-s"><b>' + esc(GR.styles[g.style] || '') + '</b><small>' + esc(styleSummary(g.style)) + '</small></p>' + (A.spirits ? (s?'':quickHands(g.sq))+(fx?'<details class="sp-extra"><summary>'+T('Priedai')+'</summary><p class="gh-f">'+fx+'</p></details>':'') : fx ? '<p class="gh-f">' + fx + '</p>' : '') +
    (A.spirits ? '<details class="sp-book"><summary>'+T('Derinys')+' · '+esc(H.gt.combo?C.combos[H.gt.combo][0]:'2 + 2')+'</summary>'+
    '<small>'+T('Du ženklai po du daiktus.')+'</small>'+TYPES.map(t=>'<span>'+L.sign(t)+esc(C.types[t].n)+' <b>'+signCount(g.sq,t)+'</b></span>').join('')+
    (H.gt.combo?'<small>'+esc(C.combos[H.gt.combo][1])+'</small>':'')+'</details>' : '')+
    (s ? '<p class="gh-q"><span>' + T('Tinka: {n}', { n: '<b>' + esc(GR.squares[s] || SQ_SHORT[s]) + '</b>' }) + '</span><button type="button" class="dl-ln" data-sq="">' + T('Rodyti viską') + '</button></p>' : '') + '</div>'; };
  /** Langeliai virš kovotojo (permatomas tamsus stiklas): penki aprangos ir atskirai gyvūnėlis. Paspaudus - daiktų sąraše lieka tik tai, kas tinka */
  function gearSquare(s,ring) {
      const g = gearNow();
      const two = s === 'kaire' && !g.sq.kaire && kindOf(g.sq.desine) === 'two', k = g.sq[s] || (two ? g.sq.desine : ''), on = view.sq === s;
      return '<button type="button" class="' + (ring?'sp-slot':'eq-s') + (k ? ' has' : '') + (two ? ' two' : '') + (on ? ' on' : '') + '" ' + (ring?'data-ring':'data-sq') + '="' + s + '" aria-pressed="' + on + '" aria-label="' + esc((GR.squares[s] || SQ_SHORT[s]) + ': ' + (k ? gName(k) + (two ? ', ' + KIND_SAY.two : '') : T('tuščia'))) + '" title="' + esc(k ? gName(k) : GR.squares[s] || SQ_SHORT[s]) + '"><i>' + (k ? gearPic(k) : '<span class="eq-0">' + (s === 'kunas' ? ic('kimono') : line(SQ_IC[s])) + '</span>') + '</i><small>' + esc(SQ_SHORT[s]) + '</small>' + (A.spirits?'<span class="sp-explain">'+explain(s,k,two)+'</span>':'') + '</button>';
  }
  function eqHtml() {
    const pet = petNow(), sq = s => gearSquare(s,false);
    // R15c: kovos būdas ir ką duoda apranga - tik lango viršuje (gearHead), ne antrą kartą virš kovotojo
    return '<div class="eq-r">' + SQS.map(sq).join('') + '<span class="eq-gap" aria-hidden="true"></span><button type="button" class="eq-s eq-p' + (pet ? ' has' : '') + '" data-s="pets" aria-label="' + esc(T('Gyvūnėliai') + ': ' + (pet ? petName(pet) : T('tuščia'))) + '"><i>' + (pet ? A.pet(pet) : '<span class="eq-0">' + ic('letena') + '</span>') + '</i><small>' + T('Draugas') + '</small></button></div>';
  }
  function eqPlace() {
    const el = $('.dl-eq'), cv = $('.dl-hero canvas'); if (!el || el.hidden || !cv) return; const s = L.stage(), rr = root.getBoundingClientRect(), r = cv.getBoundingClientRect(), bx = A.box && A.box(cv), b = bx || [.22, .24, .78, .95];
    // plačiame ekrane langeliai neužlenda ant atverto lango: jis dešinėje - riba dešinėje, v2.32 kairėje (atvėrus skrynią) - riba kairėje
    // R15c: kuri pusė - pagal lango vidurį (gulsčiame telefone dešinysis langas prasideda kairiau scenos vidurio ir anksčiau buvo nepaisomas - uždengdavo du langelius)
    const sh = $('.dl-sheet'), q = !sh.hidden && side.matches ? sh.getBoundingClientRect() : null, qc = q ? (q.left + q.right) / 2 - rr.left : 0;
    const lim = q && qc > s.width / 2 ? q.left - rr.left - 12 : s.width - 8, lo = q && qc <= s.width / 2 ? q.right - rr.left + 12 : 8;
    el.classList.remove('sp-dress-ring');
    if(A.spirits && s.width>=1100 && s.height>=570){
      const cx=r.left-rr.left+r.width/2,size=Math.floor(Math.min(410,r.width+158,2*(cx-lo),2*(lim-cx)-1));
      if(size>=245 && cx>=lo+size*.5 && cx<lim-size*.5){
        el.classList.add('sp-dress-ring');
        el.style.setProperty('--diameter',size+'px');
        el.style.left=Math.round(cx-size*.5)+'px';
        el.style.top=Math.round(Math.min(s.height-size-8,Math.max(8,r.top-s.top+(r.height-size)*.5)))+'px';
        return;
      }
    }
    const w=el.offsetWidth,h=el.offsetHeight;
    el.style.left = Math.round(Math.max(lo, Math.min(lim - w, r.left - rr.left + r.width * (b[0] + b[2]) / 2 - w / 2))) + 'px'; el.style.top = Math.round(Math.max(8, r.top - s.top + r.height * b[1] - h - 14)) + 'px';
    if (!bx && (eqPlace.n = (eqPlace.n || 0) + 1) < 20) setTimeout(eqPlace, 300);   // piešinys dar kraunasi
  }
  function dress(on) {
    const was = root.classList.contains('dress'), el = $('.dl-eq'), f = on && el.contains(document.activeElement) ? document.activeElement.dataset.sq : null; root.classList.toggle('dress', on); el.hidden = !on; eqPlace.n = 0;
    if (on) { el.innerHTML = eqHtml(); const b = f != null && el.querySelector('[data-sq="' + f + '"]'); if (b) b.focus({ preventScroll: true }); }   // perpiešus klaviatūra lieka ant to paties langelio
    if (on !== was) layout(); else eqPlace();
  }
  // Kas kovotojo mėgstamiausias draugas ir ar jis jau čia
  const favLine = k => { const p = (C.fav || {})[k]; return p ? '<p class="pv-f">' + HEART + '<span>' + T('Mėgstamiausias draugas: {n}.', { n: esc(petName(p)) }) + (ownPets().indexOf(p) >= 0 ? '' : ' ' + T('Rasi dovanoje arba išmainysi.')) + '</span></p>' : ''; };
  const lock = '<span class="lk">' + LOCK + '</span>', cur = () => INV[view.tab];
  const blank = k => { const c = C.cards[k]; return '<span class="kc no" style="--t:var(--t-' + c[1] + ')"><b class="kn">' + c[2] + '</b>' + L.sign(c[1]) + '</span>'; };   // dar neturima korta
  // Kairė pusė: kas pasirinkta, ką duoda ir vienas mygtukas
  function preview() {
    const I = cur(), k = view.sel, has = I.has(k), can = has || I.free, on = can && I.used(k), t = typeOf(k), act =I.act || [T('Naudoti'), T('Naudojama')], g = judge();
    const pic = '<div class="pv-p' + (can ? '' : ' no') + '">' + (view.tab === 'cards' && !has && !G.admin ? blank(k) : I.pic(k)) + (can ? '' : lock) + '</div>', name = '<h3>' + (t ? L.sign(t) : '') + esc(I.name(k)) + '</h3>';
    const btn = has && view.tab === 'items' ? '<div class="pv-g">' + gearBtns(k) + '</div>' : can ? '<button type="button" class="dl-b pv-b' + (on ? ' is-on' : g ? '' : ' pri') + '" data-use="' + k + '"' + (on && !I.off ? ' disabled' : '') + '>' + (on && !I.off ? OK : '') + act[on ? 1 : 0] + '</button>' : G.admin && view.tab === 'chars' ? tryBtn('fighter', k) : G.admin && view.tab === 'pets' ? tryBtn('pet', k) : '<span class="dl-b pv-b nil">' + LOCK + T('Dar neturi') + '</span>';
    if (g) return pic + '<div class="pv-d">' + name + (view.tab === 'chars' ? anTag(k, 1) : '') + '</div><div class="pv-a"><button type="button" class="dl-b pv-b pri" data-big>' + T('Atidaryti') + '</button>' + btn + '</div>' + (NT() ? '<div class="pv-r">' + rateHtml(keyOf(g, k), 2) + '</div>' : '');
    const jump = A.spirits && view.tab === 'items' ? '<button type="button" class="dl-b pv-b sp-jump" data-items-list>'+T('Daiktai')+' ↓</button>' : '';
    return pic + '<div class="pv-d">' + jump + name + (has ? I.say(k)+(view.tab==='items'?compareGear(k):'') : (view.tab === 'chars' ? '' : I.say(k)) + '<p class="mut">' + I.where(k) + '</p>') + '</div>' + btn;
  }
  /** Administratorius mato visus dizainus spalvotus, o kovotojus ir gyvūnėlius čia pat įvertina. Kas jo, skaičiai, kaladė ir mainai - kaip visiems */
  // v2.25: išbandymas (visi 36/18, ir negauti; du paspaudimai - didelis, be užsidėjimo) - administratoriui kaip anksčiau, atskirai nuo vertinimų (NT išjungtas)
  const judge = () => G.admin && { chars: 'fighter', pets: 'pet', places: NT() ? 'place' : '' }[view.tab] || '';
  const tile = (k, name) => { const I = cur(), has = I.has(k), t = typeOf(k), g = judge(); return '<button type="button" class="tl" data-pick="' + k + '"' + (t ? ' style="--t:var(--t-' + t + ')"' : '') + '><span class="tl-p">' + (view.tab !== 'cards' || has || G.admin ? I.pic(k) : blank(k)) + '</span>' + (name ? '<b>' + esc(I.name(k)) + '</b>' : '') + (view.tab === 'chars' ? anTag(k) : '') + (I.free ? '<small>' + (has ? esc(I.souv(k)) : '?') + '</small>' : has ? '' : lock) + (view.tab === 'pets' && H.gt.fav === k ? '<span class="hr" title="' + T('mėgstamiausias draugas') + '">' + HEART + '</span>' : '') + (g && NT() ? '<i class="rv-m">' + tileMark(g, k) + '</i>' : '') + '<span class="ck">' + OK + '</span></button>'; };
  const judgeSay = () => judge() ? '<p class="iv-s rv-h">' + T('Paspaudus du kartus, atsidaro didelis.') + ' <b class="rv-c"></b></p>' : '';
  const mystery = n => n > 0 ? ('<span class="tl mys" role="img" aria-label="' + T('dar paslaptis') + '" title="' + T('dar paslaptis') + '"><i>?</i></span>').repeat(n) : '';   // vieta jau paskaičiuota, piešinys dar kuriamas
  const heads = () => '<div class="gd-h">' + TYPES.map(t => '<span>' + L.sign(t) + '<b>' + esc(C.types[t].n) + '</b></span>').join('') + '</div>';
  // Pažymi, kas pasirinkta ir kas naudojama. Plytelių neperpiešia, kad piešiniai nemirgėtų. on - būtinai true arba false: gavęs undefined, toggle kas paspaudimą uždėtų ir nuimtų varneles visiems neturimiems
  function sync() {
    const I = cur(), l = $('.iv-l'); if (!l) return;
    $$('.iv-r [data-pick]').forEach(b => { const k = b.dataset.pick, has = I.has(k), on = !!(has || I.free) && !!I.used(k); b.classList.toggle('on', on); b.classList.toggle('no', !has); b.setAttribute('aria-pressed', view.sel === k); b.setAttribute('aria-label', I.name(k) + (on ? ', ' + T('naudojama') : has ? '' : ', ' + T('dar neturi')) + (AN && view.tab === 'chars' ? ', ' + T('Animacija') + ': ' + anSay(k) : '')); });
    const key = [view.sel, I.used(view.sel), I.has(view.sel), qty(view.sel), trial.fighter, trial.pet, view.tab === 'items' ? JSON.stringify(gearNow().sq) : ''].join(); if (l._key !== key) { l._key = key; l.innerHTML = preview(); skinState(); }
  }
  const GRID = {
    // Vaikui pirma jo kovotojai, administratoriui - visada ta pati tvarka, kaip ir vertinimo lange
    chars: () => { const own = judge() ? [] : ownChars(); return judgeSay() + anHead() + '<div class="gd nm' + (AN && view.anOnly ? ' an-only' : AN && view.pending ? ' an-pending' : '') + '">' + own.concat(drawn.filter(k => own.indexOf(k) < 0)).map(k => tile(k, 1)).join('') + mystery(C.book.chars - drawn.length) + '</div>'; },
    pets: () => {   // stulpelis - ženklas
      const by = TYPES.map(t => Object.keys(C.pets).filter(k => C.pets[k] === t)), rows = Math.max.apply(0, by.map(a => a.length)); let h = ''; for (let r = 0; r < rows; r++) h += by.map(a => a[r] ? tile(a[r]) : '<i></i>').join('');
      return (H.pets.length ? judgeSay() || '<p class="iv-s">' + T('Su savimi imi vieną. Jis padeda karate kovoje ir „Keturi iš eilės“.') + '</p>' : judgeSay() + '<button type="button" class="dl-b" data-firstpet>' + T('Išsirink draugą') + '</button>') + heads() + '<div class="gd">' + h + mystery(C.book.pets - Object.keys(C.pets).length) + '</div>';
    },
    // Ginklai: vienos rankos, ilgi dvirankiai, skydai; apsauga: galvai, kūnui (Deividas 2026-12-17). Langeliai su tuo, kas užsidėta - virš kovotojo scenoje
    items: () => {
      const s = view.sq || '', of = kd => gearKeys().filter(k => kindOf(k) === kd && (!s || fitsSq(k, s)));
      const part = (title, kinds) => { const ks = kinds.reduce((a, kd) => a.concat(of(kd)), []); return ks.length ? '<h4 class="gd-s">' + esc(title) + '</h4><div class="gd">' + ks.map(k => tile(k)).join('') + '</div>' : ''; };
      const block = (title, parts) => { const h = parts.map(p => part(p[0], p[1])).join(''); return h ? '<h3 class="gd-g">' + esc(title) + '</h3>' + h : ''; };
      const tools = gearHead();
      const grid = block(T('Ginklai'), [[T('Vienos rankos'), ['one']], [T('Ilgi dvirankiai'), ['two']], [T('Skydai'), ['shield']]]) + block(T('Apsauga'), [[T('Galvai'), ['head']], [T('Kūnui'), ['body', 'chest']]]);
      return (A.spirits && !s ? grid + tools : tools + grid) + power(H.gt);
    },
    cards: () => {
      const d = deck(), by = {}, t0 = view.type, all = Object.keys(C.cards).filter(k => typeOf(k) === t0).sort((a, b) => (qty(b) > 0) - (qty(a) > 0) || C.cards[a][2] - C.cards[b][2] || C.cards[a][3] - C.cards[b][3]); d.forEach(k => { by[typeOf(k)] = k; });
      const num = n => d.filter(k => C.cards[k][2] === n).length, miss = [1, 2, 3, 4, 5].filter(n => !num(n));
      return '<div class="dk-h"><h3>' + T('Tavo kaladė') + '</h3><button type="button" class="dl-b" data-auto>' + T('Sudėk už mane') + '</button></div><div class="gd dk" role="tablist" aria-label="' + T('Tavo kaladė') + '">' +
        TYPES.map(t => '<button type="button" role="tab" data-deck="' + by[t] + '" aria-selected="' + (t0 === t) + '"' + (num(C.cards[by[t]][2]) > 1 ? ' class="bad"' : '') + ' aria-label="' + esc(C.types[t].n + ': ' + C.cards[by[t]][0] + ', ' + C.cards[by[t]][2]) + '">' + L.cardHtml(by[t], { cls: 'mini' }) + '</button>').join('') + '</div>' +
        '<p class="iv-s' + (miss.length ? ' bad' : '') + '">' + (miss.length ? T('Kiekvienas skaičius turi būti vieną kartą. Trūksta: {n}.', { n: miss.join(', ') }) : T('Kaladėje yra visi penki ženklai ir visi skaičiai nuo 1 iki 5, po vieną.')) + '</p>' +
        '<h3>' + T('Kas ką įveikia') + '</h3>' + L.ringHtml({ row: 1, on: t0 }) + '<div class="dk-h"><h3>' + L.sign(t0) + esc(C.types[t0].n) + '</h3><small>' + T('Turi {a} iš {b}', { a: all.filter(qty).length, b: all.length }) + '</small></div><div class="gd ks">' + all.map(k => tile(k)).join('') + '</div>';
    },
    // Skilties skaičius - suvenyrai temomis (v2.32: dvi vietos, dvi temos - x / 2; senų temų suvenyrai išsaugoti, bet čia neskaičiuojami)
    places: () => judgeSay() + '<p class="iv-s">' + T('Suvenyrai: {a} iš {b} - po vieną kiekvienai temai.', { a: have('places'), b: C.book.places }) + '</p><div class="gd nm vt">' + INV.places.all().map(k => tile(k, 1)).join('') + '</div>'
  };
  // Kiek turi ir kiek visko bus (gt_catalog book): tas pats skaičius ir ant skilties, ir antraštėje. Vietos - suvenyrai skaičiuojami temomis (v2.32: įkeltų vietų temos - 2)
  const have = k => (k === 'places' ? [...new Set(INV[k].all().map(thOf))] : INV[k].all()).filter(x => INV[k].has(x) && !isKit(x)).length, book = () => { const b = Object.keys(C.book); return b.reduce((n, k) => n + have(k), 0) + ' / ' + b.reduce((n, k) => n + C.book[k], 0); };
  SH.inv = function () {
    const v = view; v.tab = v.tab || (H.pets.length || (G.admin && !tut) ? 'items' : 'pets'); const I = INV[v.tab];
    const tabs = Object.keys(INV).map(k => { const J = INV[k], n = TR && TR.in.length; return '<button type="button" role="tab" data-s="' + k + '" aria-selected="' + (k === v.tab) + '">' + (J.svg || ic(J.ic)) + '<span><b>' + J.n + '</b><small>' + (J.all ? have(k) + ' / ' + C.book[k] : n ? T('laukia: {n}', { n: n }) : T('su draugu')) + '</small></span></button>'; }).join('');
    if (v.tab === 'trade') { if (!v.got) { v.got = 1; L.api({ trade: 1 }).then(d => { if (d.ok) { TR = d.trade; if (sheet === 'inv' && view.tab === 'trade') L.open('trade'); } }); } return [T('Inventorius'), '<div class="tr">' + (TR ? tradeHtml() : '<p class="mut">' + T('Kraunama…') + '</p>') + '</div>', tabs, book()]; }
    if (v.tab === 'pets' && !H.pets.length && (!G.admin || tut || v.choose)) return [T('Inventorius'), firstPet(), tabs, book()];
    v.sel = v.sel || trial[judge()] || I.first() || I.all()[0]; if (v.tab === 'cards') v.type = v.type || typeOf(v.sel);
    return [T('Inventorius'), '<div class="iv iv-' + v.tab + (G.admin ? ' adm' : '') + (judge() ? ' rv' : '') + '"><div class="iv-l" aria-live="polite"></div><div class="iv-r">' + GRID[v.tab]() + '</div></div>', tabs, book()];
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
  /** Administratoriui kovotojas ar gyvūnėlis: vienas paspaudimas pasirenka, du iš eilės ant to paties (arba Enter ant pasirinkto) - atidaro didelį. Naudoja tik mygtukas */
  let tapped = { k: '', t: 0 }, opened = null;   // laikas - kada paspausta (timeStamp), o ne kada puslapis suspėjo: lėtame telefone du greiti palietimai lieka dvigubas
  const big = e => { opened = e.detail ? { t: e.timeStamp, x: e.clientX, y: e.clientY } : null; L.open('skins', { g: judge(), k: view.sel, deck: view.deck, anOnly: view.anOnly, pending: view.pending }); };
  // Trečias, netyčinis paspaudimas toje pačioje vietoje patektų ant to, kas ką tik atsirado po pele (kito kovotojo, „Patinka“) - jis nieko nedaro. Kitur spausti galima iškart.
  // Tik kol atidarytas pats didelis vaizdas: išėjus iš jo (Atgal, bandymas, uždarymas) sargas pamirštamas - naujas paspaudimas toje vietoje (pvz. skrynia telefone) veikia
  root.addEventListener('click', e => { if (!opened) return; if (sheet !== 'skins' || e.timeStamp - opened.t >= 450) { opened = null; return; } if (e.detail && Math.hypot(e.clientX - opened.x, e.clientY - opened.y) < 24) { e.preventDefault(); e.stopPropagation(); } }, true);
  function pick(k, e) {
    const I = cur(), g = judge(), now = e.timeStamp, again = e.detail ? tapped.k === k && now - tapped.t < 500 : view.sel === k; tapped = { k: k, t: now };
    if (g && again) { tapped.k = ''; view.sel = k; return big(e); }
    if (view.tab === 'items' && !side.matches) {
      view.sel = k; sync();
      const pane = $('.iv-items');
      if (pane && pane.scrollTop) pane.scrollTop = 0;
      return;
    }
    if (!g && view.sel === k && (I.has(k) || I.free) && (view.tab==='items' && view.sq ? gearNow().sq[view.sq]!==k : !I.used(k))) return use(k);
    if (g && view.sel !== k) { if (NT()) NT().send(keyOf(g, view.sel)); S('tap'); } view.sel = k; sync();
  }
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

  // ---------- Mainai (app/game_trade.php): atliekami dalykai, draugas pagal tikslų vardą, prašymas, abiejų sutikimas ----------
  let TR = null;
  const isPet = k => k.slice(0, 2) === 'p_', sp = k => k.slice(2), thing = k => isPet(k) ? A.pet(sp(k)) : C.cards[k] ? L.cardHtml(k, { cls: 'mini' }) : itemImg(k), thingType = k => isPet(k) ? C.pets[sp(k)] : typeOf(k);
  const thingName = k => isPet(k) ? petName(sp(k)) : C.cards[k] ? C.cards[k][0] : C.items[k][2], isNew = k => isPet(k) ? ownPets().indexOf(sp(k)) < 0 : !qty(k), rare = k => C.cards[k] ? C.cards[k][3] : 0;
  const thingTile = (k, attr, on, extra) => '<button type="button" class="tl' + (on ? ' on' : '') + '" ' + attr + ' aria-pressed="' + !!on + '"><span class="tl-p">' + thing(k) + '</span><b>' + L.sign(thingType(k)) + esc(thingName(k)) + '</b>' + (extra || '') + '<span class="ck">' + OK + '</span></button>';
  const pair = (give, get) => '<span class="tr-p"><span><small>' + T('Tu duodi') + '</small>' + thing(give) + '<b>' + esc(thingName(give)) + '</b></span><i>' + SWAP + '</i><span><small>' + T('Tu gauni') + '</small>' + thing(get) + '<b>' + esc(thingName(get)) + '</b>' + (isNew(get) ? '<em>' + T('Tokio dar neturi!') + '</em>' : '') + '</span></span>' +
    (rare(give) > rare(get) ? '<p class="tr-w">' + T('Dėmesio: tavo korta retesnė.') + '</p>' : '');
  function tradeHtml() {
    const v = view, spare = Object.keys(TR.spare).filter(k => isPet(k) || C.items[k] || C.cards[k]);
    if (!TR.on) return '<div class="tr-off"><h3>' + T('Mainai su draugais') + '</h3><ol class="tr-how">' + [T('Padedi tai, ko turi atliekamų.'), T('Parašai draugo vardą žaidime.'), T('Abu sutinkate - ir pasikeičiate.')].map((t, i) => '<li><b>' + (i + 1) + '</b><span>' + t + '</span></li>').join('') + '</ol><p class="mut">' + T('Keičiasi tik atliekami. Tavo daiktai ir žvaigždutės lieka.') + '</p><button type="button" class="dl-b pri" data-tron="1">' + T('Įsijungti mainus') + '</button><p class="mut">' + T('Tave ras tik tas, kas žino tavo vardą žaidime: {n}', { n: '<b>' + esc(TR.name) + '</b>' }) + '</p></div>';
    if (v.friend) {
      const f = v.friend, mine = v.want ? spare.filter(k => k !== v.want && k[0] === v.want[0]) : [];
      return '<div class="tr-f"><span class="fr-p">' + L.heroPic(f) + '</span><span><b>' + esc(f.name) + '</b><small>' + T('{n} lygis', { n: f.level }) + '</small></span></div><h3><b class="tr-n">1</b>' + T('Ką nori gauti?') + '</h3>' +
        (f.offers.length ? '<div class="gd tr-g">' + f.offers.map(k => thingTile(k, 'data-want="' + k + '"', v.want === k, isNew(k) ? '<em>' + T('Nauja!') + '</em>' : '')).join('') + '</div>' : '<p class="mut">' + T('Dabar šis draugas nieko nesiūlo.') + '</p>') + '<h3><b class="tr-n">2</b>' + T('Ką duosi?') + '</h3>' +
        (!v.want ? '<p class="mut">' + T('Pirma pasirink, ką nori gauti.') + '</p>' : mine.length ? '<div class="gd tr-g">' + mine.map(k => thingTile(k, 'data-give="' + k + '"', v.give === k)).join('') + '</div>' : '<p class="mut">' + T('Tokios rūšies atliekamų dar neturi. Korta keičiama į kortą, daiktas į daiktą, gyvūnėlis į gyvūnėlį.') + '</p>') +
        (v.want && v.give ? '<div class="tr-go">' + pair(v.give, v.want) + '<button type="button" class="dl-b pri" data-trask>' + T('Prašyti mainų') + '</button></div>' : '');
    }
    const friend = f => '<li><button type="button" data-friend="' + f.id + '"><span class="fr-p">' + L.heroPic(f) + '</span><span><b>' + esc(f.name) + '</b><small>' + (f.offers.length ? T('Siūlo mainams: {n}', { n: f.offers.length }) : T('Dabar nieko nesiūlo')) + '</small></span>' + line('<path d="m10 6 6 6-6 6"/>') + '</button></li>';
    const met = TR.friends.filter(f => !(v.found || []).some(x => x.id === f.id));   // rastas draugas rodomas vieną kartą
    return TR.in.map(t => '<div class="tr-go in"><h3>' + T('{n} siūlo mainus', { n: esc(t.who) }) + '</h3>' + pair(t.give, t.get) + '<div class="tr-b"><button type="button" class="dl-b pri" data-yes="' + t.id + '">' + T('Keičiamės') + '</button><button type="button" class="dl-b" data-no="' + t.id + '">' + T('Ne, ačiū') + '</button></div></div>').join('') +
      '<h3>' + T('Rask draugą') + '</h3><div class="tr-s"><input type="search" class="dl-q" data-trq value="' + esc(v.q || '') + '" placeholder="' + T('Draugo vardas žaidime') + '" aria-label="' + T('Draugo vardas žaidime') + '" autocomplete="off"><button type="button" class="dl-b pri" data-find>' + T('Ieškoti') + '</button></div><p class="mut">' + T('Tavo vardas žaidime: {n}. Pasakyk jį draugui.', { n: '<b>' + esc(TR.name) + '</b>' }) + '</p>' +
      (v.found ? (v.found.length ? '<ul class="tr-l">' + v.found.map(friend).join('') + '</ul>' : '<p class="tr-w">' + T('Neradau. Vardas turi būti tikslus, o draugas - įsijungęs mainus.') + '</p>') : '') + (met.length ? '<h3>' + T('Su jais jau žaidei') + '</h3><ul class="tr-l">' + met.map(friend).join('') + '</ul>' : '') +
      '<h3>' + T('Tavo atliekami') + ' <small>' + T('siūlai: {a} iš {b}', { a: TR.offers.length, b: TR.max }) + '</small></h3>' + (spare.length ? '<p class="mut">' + T('Paspausk, ką siūlai. Draugai matys tik tai.') + '</p><div class="gd tr-g">' + spare.map(k => thingTile(k, 'data-offer="' + k + '"', TR.offers.indexOf(k) >= 0, '<em>×' + TR.spare[k] + '</em>')).join('') + '</div>' : '<p class="mut">' + T('Atliekamų dar neturi. Jie atsiranda, kai dovanoje gauni tokį patį antrą kartą.') + '</p>') +
      (TR.out.length ? '<h3>' + T('Laukia draugo atsakymo') + '</h3><ul class="tr-o">' + TR.out.map(t => '<li><span><b>' + esc(t.who) + '</b><small>' + esc(thingName(t.give)) + ' → ' + esc(thingName(t.get)) + '</small></span><button type="button" class="dl-b" data-trcancel="' + t.id + '">' + T('Atšaukti') + '</button></li>').join('') + '</ul>' : '') +
      (TR.done.length ? '<h3>' + T('Pavykę mainai') + '</h3><ul class="ls">' + TR.done.map(t => '<li><span>' + esc(t.who) + ': ' + esc(thingName(t.give)) + ' → <b>' + esc(thingName(t.get)) + '</b><small>' + esc(t.d) + '</small></span></li>').join('') + '</ul>' : '') + '<button type="button" class="dl-ln" data-tron="0">' + T('Išsijungti mainus') + '</button>';
  }
  const trade = data => L.api(data).then(r => { if (r.trade) TR = r.trade; if (sheet === 'inv' && view.tab === 'trade') L.open('trade'); return r; });
  function find() { const q = $('[data-trq]'), name = q ? q.value.trim() : ''; view.q = name; if (!name) return q && q.focus(); trade({ action: 'trade_find', name: name }).then(r => { if (r.ok) { view.found = r.found; L.open('trade'); } }); }
  function answer(id, yes) {
    trade({ action: 'trade_answer', id: id, yes: yes ? 1 : 0 }).then(r => {
      if (!r.ok || r.status !== 'done') return; S('trade'); L.home();
      over('gift shown', '<div class="gf"><p class="nw">' + T('Mainai pavyko!') + '</p><div class="gf-it">' + thing(r.got) + '</div><h2>' + esc(thingName(r.got)) + '</h2><p>' + T('Dabar jis tavo. Draugas gavo tavąjį.') + '</p><div class="gf-b"><button type="button" class="dl-b pri" data-nextgift data-stay>' + T('Gerai') + '</button></div></div>').querySelector('[data-nextgift]').focus();
    });
  }

  // ---------- Lygis, lyderiai, žaidimai, pagalba ----------
  SH.xp = function () {
    const next = H.gt.nextGifts || [], ways = H.xpWays || [], log = H.xpLog || [], row = (a, b) => '<li><b>' + a + '</b><span>' + b + '</span></li>';
    const id = A.spirits && A.inkId(H.species);
    const detail = id ? '<section class="sp-level"><strong>' + esc(H.name) + ' · ' + esc(charName(id)) + '</strong><b>' + H.xp.xp + ' XP</b>' +
      '<progress max="100" value="' + (H.xp.pct || 0) + '"></progress><small>' + T('Iki dovanos: {n} tšk.', { n: Math.max(0, H.xp.need) }) + '</small></section>' + perkLine(id) + favLine(id) : '';
    return [T('{n} lygis', { n: H.xp.level }), detail + '<p>' + T('Aktyvumo taškus gauni klube. Kiekvienas lygis duoda dovaną.') + '</p><h3>' + T('Artimiausios dovanos') + '</h3><ul class="ls">' + next.map(n => row(T('{n} lygis', { n: n[0] }), esc(n[1]))).join('') + row(T('Ši savaitė'), T('Baigti žaidimai: {a} iš {b}', { a: H.gt.week[0], b: H.gt.week[1] })) + '</ul>' +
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
  if (window.DojoKata) GAMES.kata = [T('Kata – atkartok'), T('Pakartok judesius ta pačia tvarka'), 'kata'];   // v2.25: ketvirtas - pratimas be taškų (game-kata.js)
  const BOTS = { easy: ['turtle', 3, T('Senpai Bambukas'), T('Lengvas')], normal: ['icepanda', 7, T('Sensei Makivara'), T('Vidutinis')], hard: ['gdragon', 12, T('Meistras Drakonas'), T('Sunkus')] };
  // Žaidimo paveikslėlis: tavo kovotojas, tavo gyvūnėlis su žetonais, tavo kortos - aišku ir neskaitančiam
  const gamePic = k => k === 'kova' ? L.heroPic(H) : k === 'kata' ? '<span class="g-kata"><i>1</i><i>2</i><i>3</i><i>4</i></span>' : k === 'keturi' ? A.pet((H.pet || H.pets[0] || { species: C.petStart[0] }).species) + '<span class="g4"><i></i><i></i><i></i><i></i></span>' : H.gt.deck.slice(0, 3).map(c => L.cardHtml(c, { cls: 'mini' })).join('');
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
    return [T('Pagalba'), (G.studio ? '<a class="dl-wide" href="' + esc(G.studio) + '">Dojo Studio</a>' : '') + (G.admin ? skinsBtn() : '') + '<ul class="ls hl">' + row('dovana', T('Ateik į treniruotes. Kyla lygis, gauni dovanų.')) + row('blokas', T('Daiktai sustiprina karate kovoje.')) + row('letena', T('Gyvūnėlis padeda karate kovoje ir „Keturi iš eilės“.')) + row('kortos', T('Iš penkių kortų sudedi kaladę dvikovai.')) + '<li>' + SWAP + '<span>' + T('Ką turi du kartus, gali išmainyti su draugu.') + '</span></li></ul><h3>' + T('Kas ką įveikia') + '</h3>' + L.ringHtml() +
      '<button type="button" class="dl-wide" data-replay>' + T('Kartoti mokymą') + '</button><label class="sw"><input type="checkbox" data-allow' + (H.invites ? ' checked' : '') + '><span>' + T('Draugai gali kviesti mane žaisti') + '</span></label>' + (G.admin ? '<button type="button" class="dl-wide" data-s="test">' + T('Testavimas') + '</button>' : '')];
  };
  // ---------- Kovotojų vertinimas: visi kovotojai ir gyvūnėliai (ir dar negauti), visi judesiai, „Patinka“ ir pastaba. Tik administratoriui, kolekcija nesikeičia ----------
  // Išsaugo assets/design-notes.js (DesignNotes): kitiems jo puslapyje nėra
  const THUMB = line('<path d="M8 11v9H4.500v-9zM8 11l3.500-7c1.800.2 2.700 1.500 2.300 3.200L13.200 10H18a2 2 0 0 1 2 2.300l-1 6a2 2 0 0 1-2 1.700H8"/>'), PEN = line('<path d="M5 19l1-4.500L15.500 5 19 8.500 9.500 18zM13.500 7l3.500 3.500"/>'), NEXT = line('<path d="M10 5l7 7-7 7"/>');
  // v2.25: „Patinka“ ir „Pastaba“ Dojo neberodomi (jis tikrina test svetainėje). Įrašai lieka kur buvę - design-notes.js, Valdymas → Atsiliepimai
  const NT = () => G.admin && G.spirits && window.SpiritNotes;
  const visibleDesigns = () => !A.spirits || (!view.anOnly && !view.pending) ? drawn : drawn.filter(k => view.pending ? !anOk(k) : anOk(k));
  const group = g => g === 'place' ? INV.places.all() : g === 'pet' ? Object.keys(C.pets) : g === 'fighter' && sheet === 'skins' ? visibleDesigns() : drawn;
  const nameOf = (g, k) => g === 'place' ? INV.places.name(k) : g === 'pet' ? petName(k) : charName(k), keyOf = (g, k) => g + ':' + k;
  const ratedSay = g => T('įvertinta {a} iš {b}', { a: group(g).filter(k => NT().rated(keyOf(g, k))).length, b: group(g).length });
  const tileMark = (g, k) => { const i = NT() && NT().get(keyOf(g, k)); return !i ? '' : i.like ? THUMB : i.note.trim() ? PEN : ''; };
  const skinsBtn = () => '<button type="button" class="dl-wide" data-s="skins"><span>' + (NT() ? T('Kovotojų vertinimas') : T('Visi kovotojai ir judesiai')) + '</span>' + (NT() ? '<small>' + ratedSay('fighter') + '</small>' : '') + '</button>';
  const MOVES = [['', T('Stovi')], ['punch', T('Smūgis ranka')], ['mawashi', 'Mawashi geri'], ['yoko', 'Yoko geri'], ['sweep', T('Pakirtimas')], ['guard', T('Blokas')], ['hurt', T('Gauna smūgį')], ['win', T('Laimi')], ['lose', T('Pralaimi')], ['@eina', T('Eina')], ['@treniruote', T('Treniruojasi')], ['@meditacija', T('Medituoja')], ['@sit', T('Sėdi')], ['@miegas', T('Miega')]];
  const PMOVES = [['', T('Ilsisi')], ['hop', T('Džiaugiasi')], ['strike', T('Puola')], ['guard', T('Saugosi')], ['hurt', T('Gauna smūgį')], ['cast', T('Naudoja galią')], ['cheer', T('Sveikina')], ['@miegas', T('Miega')]];
  const skinPic = (g, k, full = false) => g === 'place' ? INV.places.pic(k, full) : g === 'pet' ? A.pet(k) : L.heroPic({ species: k, belt: H.belt });
  /** „Patinka“ ir pastaba: tie patys inventoriuje ir dideliame vaizde, todėl ir juodraštis tas pats */
  const rateHtml = (key, rows) => { const N = NT(), i = N.get(key); return '<label class="rv-l"><input type="checkbox" data-rvl' + (i.like ? ' checked' : '') + '>' + THUMB + '<span>' + T('Patinka') + '</span></label><label class="rv-n"><span>' + T('Pastaba') + '</span><textarea data-rvn rows="' + rows + '" maxlength="' + N.max + '" placeholder="' + T('Kas gerai, ką pakeisti?') + '">' + esc(i.note) + '</textarea></label><p class="rv-s" role="status"></p>'; };
  const skinTop = () => {
    const g = view.g, k = view.k, pet = g === 'pet', all = group(g), key = keyOf(g, k), N = NT(), fav = g === 'fighter' && (C.fav || {})[k], go = (n, say, pic) => '<button type="button" class="sk-n" data-skstep="' + n + '" aria-label="' + say + '">' + pic + '</button>';
    return '<div class="sk-v">' + go(-1, T('Ankstesnis'), BACK) + '<div class="sk-p' + (pet ? ' pet' : '') + '" data-gyvas>' + skinPic(g, k, true) + '</div>' + go(1, T('Kitas'), NEXT) + '<span>' + (all.indexOf(k) + 1) + ' / ' + all.length + '</span></div>' +
      '<div class="sk-t"><div><h3>' + esc(nameOf(g, k)) + '</h3>' + (fav ? '<p class="pv-f">' + HEART + '<span>' + esc(petName(fav)) + '</span></p>' : '') + '</div>' +
      (N ? rateHtml(key, 3) +
        (N.others(key).length ? '<ul class="rv-o">' + N.others(key).map(o => '<li>' + (o.like ? THUMB : PEN) + '<span><b>' + esc(o.who) + '</b> ' + esc(o.note) + '</span></li>').join('') + '</ul>' : '') : '') + '</div>' +
      (g === 'place' ? '' : '<div class="sk-m" role="group" aria-label="' + T('Judesiai') + '">' + (pet ? PMOVES : MOVES).filter(m => !A.spirits || m[0] !== '@eina').map(m => '<button type="button" class="dl-b" data-move="' + m[0] + '">' + m[1] + '</button>').join('') + tryBtn(g, k).replace(' pv-b', '') + '</div>');
  };
  SH.skins = function () {
    if (!G.admin) return [T('Testavimas'), '']; const v = view, N = NT();
    if (!v.k) { v.g = 'fighter'; v.k = (N && drawn.find(k => !N.rated(keyOf('fighter', k)))) || A.inkId(H.species) || drawn[0]; }   // tęsiama nuo pirmo dar neįvertinto
    const list = g => '<div class="gd nm">' + group(g).map(k => '<button type="button" class="tl" data-skin="' + k + '" data-g="' + g + '" aria-pressed="' + (g === v.g && k === v.k) + '"><span class="tl-p">' + skinPic(g, k) + '</span><b>' + esc(nameOf(g, k)) + '</b><i class="rv-m">' + tileMark(g, k) + '</i></button>').join('') + '</div>';
    return [N ? T('Dizainas') : T('Visi kovotojai ir judesiai'), '<div class="sk ' + v.g + '">' + skinTop() + '</div><div class="dk-h"><h3>' + T('Kovotojai') + ' <small>' + group('fighter').length + '</small></h3>' + (N ? '<button type="button" class="dl-b" data-rvcopy>' + T('Kopijuoti pastabas') + '</button>' : '') + '</div>' + list('fighter') +
      '<h3>' + T('Gyvūnėliai') + ' <small>' + group('pet').length + '</small></h3>' + list('pet') + (N ? '<h3>' + T('Vietos') + ' <small>' + group('place').length + '</small></h3>' + list('place') : ''), '', N ? ratedSay(v.g) : ''];
  };
  /** Vertinimo būsena: tekstas po pastaba, ženklas ant plytelės ir kiek jau įvertinta antraštėje */
  const rateKey = () => sheet === 'skins' ? keyOf(view.g, view.k) : keyOf(judge(), view.sel);
  const skinState = key => {
    const inv = sheet === 'inv' && judge(); if (!NT() || sheet !== 'skins' && !inv) return;
    const now = rateKey(), p = (key || now).split(':'), m = inv ? p[0] === inv && $('.tl[data-pick="' + p[1] + '"] .rv-m') : $('.tl[data-skin="' + p[1] + '"][data-g="' + p[0] + '"] .rv-m'), n = $(inv ? '.rv-c' : '.dl-sheet h2 small'), s = $('.rv-s');
    if (s && (!key || key === now)) NT().show(s, now); if (m) m.innerHTML = tileMark(p[0], p[1]); if (n) n.textContent = ratedSay(inv || view.g);
  };
  /** Kitas kovotojas: keičiasi tik viršus, tinklelis lieka. Ankstesnio pastaba išsaugoma iškart, jos juodraštis - DesignNotes */
  function skinShow(k, g) {
    const f = document.activeElement, step = f && f.dataset && f.dataset.skstep; if (NT()) NT().send(keyOf(view.g, view.k)); view.k = k; view.g = g; $('.sk').className = 'sk ' + g; $('.sk').innerHTML = skinTop(); skinState(); figure();
    $$('.tl[data-skin]').forEach(b => b.setAttribute('aria-pressed', b.dataset.skin === k && b.dataset.g === g)); $('.dl-body').scrollTop = 0; if (step) $('[data-skstep="' + step + '"]').focus({ preventScroll: true });
  }
  const skinStep = n => { const all = group(view.g); S('tap'); skinShow(all[(all.indexOf(view.k) + n + all.length) % all.length], view.g); };
  const rate = () => NT().set(rateKey(), $('[data-rvl]').checked, $('[data-rvn]').value);
  /** Visos pastabos tekstu - įklijuoti į pokalbį */
  function copyNotes() {
    const out = []; ['fighter', 'pet', 'place'].forEach(g => (g === 'fighter' ? drawn : group(g)).forEach(k => {
      const key = keyOf(g, k), i = NT().get(key);
      if (NT().rated(key)) out.push(nameOf(g, k) + ' - ' + [i.like ? '👍' : '', i.note.trim()].filter(Boolean).join(' '));
    }));
    if (!out.length) return L.toast(T('Pastabų dar nėra.'));
    (navigator.clipboard ? navigator.clipboard.writeText(out.join('\n')) : Promise.reject()).then(() => L.toast(T('Nukopijuota')), () => L.toast(T('Nukopijuoti nepavyko.')));
  }
  function move(name) {
    const pet = view.g === 'pet', host = guest ? $('.dl-hero') : $('.sk-p'); if (!host) return; if (A.state) A.state(guest ? $('.dl-fig') : host, name[0] === '@' ? name.slice(1) : ''); if (!name || name[0] === '@') return;   // plačiame ekrane juda scenoje
    if (pet) A.petAct(host, name); else A.act(host, name, { hold: 700 }); S(name === 'guard' ? 'block' : name === 'hurt' ? 'hit' : name === 'win' ? 'win' : 'tap');
  }
  SH.test = function () {
    if (!G.admin) return [T('Testavimas'), ''];
    return [T('Testavimas'), '<p>' + T('Mato tik administratorius.') + '</p><div class="ts"><label>' + T('Lygis') + '<input type="number" inputmode="numeric" min="1" max="99" data-tl value="' + esc(H.testLevel || '') + '" placeholder="' + H.xp.level + '"></label><label>' + T('Diržas') + '<select data-tb>' + '<option value="">-</option>' + Object.keys(G.catalog.belts).map(b => '<option value="' + b + '"' + (String(H.testBelt) === String(b) ? ' selected' : '') + '>' + esc(G.catalog.belts[b][1]) + '</option>').join('') + '</select></label></div>' + skinsBtn() +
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
    const q = qty(key), more = (H.boxes || []).length; let pic = '', name = '', sub = '', act = '', twin = false; S('gift');
    if (key.indexOf('i_') === 0) { const it = C.items[key]; pic = itemImg(key); name = it[2]; sub = L.sign(it[1]) + esc(C.types[it[1]].say); if (H.gt.on[it[0]] !== key) act = T('Užsidėti'); }
    else if (key.indexOf('c_') === 0) { pic = L.cardHtml(key, { stars: 1 }); sub = esc(C.rar[C.cards[key][3]]); }
    else if (key.indexOf('p_') === 0) { const s = key.slice(2); twin = (H.gt.petSpare || []).indexOf(s) >= 0; pic = A.pet(s); name = petName(s); sub = twin ? T('Šis - mainams. Jį rasi: Inventorius, Mainai.') : esc(C.petDo[s][1]) + (H.gt.fav === s ? '<br><b>' + T('Tavo kovotojo mėgstamiausias draugas.') + '</b>' : ''); act = twin ? '' : T('Imti su savimi'); }
    else if (key.indexOf('ch_') === 0) { const s = key.slice(3); pic = L.heroPic({ species: s, belt: H.belt }); name = charName(s); sub = T('Naujas kovotojas'); act = T('Būti juo'); }
    else { name = T('Surinkai viską!'); sub = T('Naujų dalykų dabar nėra.'); }
    const dup = q > 1 && C.items[key] ? (C.stars.indexOf(q) >= 0 ? T('Nauja žvaigždutė!') : T('Tokį jau turi: {n}', { n: need(q) || q })) : q > 1 && C.cards[key] ? T('Tokią jau turi: {n}', { n: need(q) || q }) : twin ? T('Antras toks pat!') : '';
    over('gift shown', '<div class="gf"><p class="' + (dup ? '' : 'nw') + '">' + (dup || T('Nauja!')) + '</p><div class="gf-it">' + pic + '</div>' + (name ? '<h2>' + esc(name) + '</h2>' : '') + '<p>' + sub + '</p>' + (C.items[key] ? stars(starOf(q)) : '') + '<div class="gf-b">' + (act ? '<button type="button" class="dl-b" data-take="' + key + '">' + act + '</button>' : '') + '<button type="button" class="dl-b pri" data-nextgift>' + (more && !tut ? T('Kita dovana ({n})', { n: more }) : T('Gerai')) + '</button></div></div>').querySelector('[data-nextgift]').focus();
    emit('gift');
  }
  function nextGift() { if ((H.boxes || []).length && !tut) gift(); else overOff(); }
  const take = key => key.indexOf('i_') === 0 ? INV.items.use(key) : key.indexOf('p_') === 0 ? INV.pets.use(key.slice(2)) : INV.chars.use(key.slice(3));
  function found(k) { over('gift shown', '<div class="gf"><p class="nw">' + T('Atradai slaptą derinį!') + '</p><div class="gf-cb">' + signs(k) + '</div><h2>' + esc(C.combos[k][0]) + '</h2><p>' + esc(C.combos[k][1]) + '.</p><div class="gf-b"><button type="button" class="dl-b pri" data-nextgift>' + T('Gerai') + '</button></div></div>').querySelector('[data-nextgift]').focus(); }

  // ---------- Kvietimai ----------
  function drawInv() {
    const ask = trades.find(t => t.hero === H.id) || trades[0];   // laukia mainų prašymas (gal ir kito mano kovotojo)
    if (ask && !invites.some(i => i.incoming)) { $('.dl-call').innerHTML = sheet === 'inv' ? '' : '<div class="ask"><span><b>' + esc(ask.from) + '</b> ' + T('siūlo mainus') + (ask.hero !== H.id ? '<small>' + esc((G.heroes.find(h => h.id === ask.hero) || {}).name) + '</small>' : '') + '</span>' + (ask.hero === H.id ? '<button type="button" class="dl-b pri" data-s="trade">' + T('Pažiūrėti') + '</button>' : '<a class="dl-b pri" href="' + G.heroUrl.replace('HID', ask.hero) + '">' + T('Pažiūrėti') + '</a>') + '</div>'; return; }
    $('.dl-call').innerHTML = invites.filter(i => i.incoming || i.status === 'active' && i.to).sort((a, b) => (b.incoming ? 1 : 0) - (a.incoming ? 1 : 0)).slice(0, 1).map(i => {
      const g = '<small>' + (GAMES[i.game] || GAMES.kova)[0] + '</small>';
      return i.incoming ? '<div><span><b>' + esc(i.from) + '</b> ' + T('kviečia žaisti') + g + '</span><button type="button" class="dl-b pri" data-acc="' + i.id + '">' + T('Priimti') + '</button><button type="button" class="dl-b" data-dec="' + i.id + '">' + T('Ne dabar') + '</button></div>' : '<div class="wait"><span>' + T('Žaidimas laukia') + g + '</span><button type="button" class="dl-b pri" data-go="' + i.id + '">' + T('Tęsti') + '</button></div>';
    }).join('');
  }
  function pollInv() { if (!document.hidden && !root.classList.contains('in-game')) L.api({ invites: 1 }).then(d => { if (d.ok) { invites = d.items; trades = d.trades || []; drawInv(); } }); }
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
    const over = !$('.dl-over').hidden || (sheet && tut.key === 'dojo' && s.el !== '.dl-x'), st = L.stage(); el.classList.toggle('hid', !!over || !!s.quiet); if (over || s.quiet) return;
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
      { el: '.dl-chest', t: T('Čia viskas, ką turi. Atidaryk.'), on: 'sheet:inv' },
      { quiet: 1, on: 'buddy',   // draugo langas pats viską pasako
        skip: () => H.pets.length > 0 },
      { el: '.dl-x', t: T('Apsižvalgyk ir uždaryk.'), on: 'close', skip: () => !sheet },
      { el: '.dl-play', t: T('Viskas! Spausk „Žaisti“.'), on: 'sheet:play' }
    ]);
  };
  const tradeTut = () => L.coach('mainai', [
    { el: '.tr [data-offer]', t: T('Čia tavo atliekami. Paspausk tą, kurį siūlai.'), skip: () => !$('.tr [data-offer]') },
    { el: '.tr-s', t: T('Čia įrašyk tikslų draugo vardą žaidime.') },
    { t: T('Pasirink, ko nori, ir ką duosi. Pasikeisite, kai draugas sutiks.') }
  ]);

  // ---------- Paspaudimai ----------
  /** Palietus gyvūnėlį (ar paspaudus klaviatūra) kovotojas prieina ir jį paglosto. Su mėgstamiausiu draugu po to - bendras šuolis; tai tik vaizdas, taškų neduoda */
  const stroke = () => {
    if (root.classList.contains('in-mini') || !petNow()) return; const h = $('.dl-hero'), pt = $('.dl-pet'), pk = petNow(), r = A.pat(h, pt); if (!r.end) return; clearTimeout(stroke.purr);
    stroke.purr=setTimeout(()=>{if(!sheet&&!root.classList.contains('in-game')&&petNow()===pk)S('pat');},350);
    // R15c: K25 - gyvūnėlis iškart grįžta po delnu (.45 s, pirmas prisilietimas ~1,3 s), glostymui pasibaigus vėl atsitraukia
    const fg = $('.dl-fig'); if (fg.classList.contains('k25p')) { fg.classList.add('k25-in'); clearTimeout(stroke.k5); stroke.k5 = setTimeout(() => fg.classList.remove('k25-in'), r.end); }
    // R14c: priimtas naujas glostymas panaikina ankstesnio laukiantį bendrą džiaugsmą; džiaugiasi tik tie patys kovotojas ir gyvūnėlis, jei draugas vis dar mėgstamiausias
    clearTimeout(stroke.t); stroke.t = 0;
    if (favNow() === pk) stroke.t = setTimeout(() => { stroke.t = 0; if (!sheet && !root.classList.contains('in-game') && !root.classList.contains('in-mini') && $('.dl-hero') === h && $('.dl-pet') === pt && petNow() === pk && favNow() === pk) A.friends(h, pt); }, r.end + 150);
  };
  // R11: kovotojui smūgiuojant ar spiriant namie vietos draugas trumpam pasitraukia (gyvūnėlis tuo metu atsitraukia pats)
  const vbusy = r => { const ms = r && r.end; if (!ms) return; root.classList.add('vpet-busy'); clearTimeout(vbusy.t); vbusy.t = setTimeout(() => root.classList.remove('vpet-busy'), ms + 150); };
  const choose = (sel, b, go, text, key) => { $$(sel).forEach(x => x.setAttribute('aria-pressed', x === b)); const g = $(go); g.disabled = false; g.dataset[key[0]] = key[1]; g.textContent = text; };
  root.addEventListener('click', function (e) {
    const t = e.target.closest('button,a,[data-close]'); if (!t || t.disabled) return; const d = t.dataset;
    if (t.matches('.dl-ok')) { if (tut) { tut.i++; step(); } return; }
    if (t.matches('.dl-skip')) return endTut(true);
    if ('close' in d) return L.close();
    if ('goback' in d) return L.back();
    // Vertinant pasirenkama matoma kortelė, kad pastaba visada atitektų rodomam kovotojui.
    if ('anf' in d || 'pending' in d) {
      view.anOnly = 'anf' in d && !view.anOnly;
      view.pending = 'pending' in d && !view.pending;
      const g = $('.iv-r .gd.nm');
      if (g) { g.classList.toggle('an-only', view.anOnly); g.classList.toggle('an-pending', view.pending); }
      if (A.spirits) {
        const choices = visibleDesigns();
        if (choices.length && !choices.includes(view.sel)) {
          if (NT()) NT().send(keyOf('fighter', view.sel));
          view.sel = choices[0]; sync();
        }
      }
      $('[data-anf]').setAttribute('aria-pressed', view.anOnly);
      $('[data-pending]')?.setAttribute('aria-pressed', view.pending);
      return;
    }
    if (d.s === 'snd') { if (window.DojoSound) DojoSound.toggle(); return sound(); }
    if (d.s === 'mus') { if (window.DojoSound && DojoSound.musicToggle) { DojoSound.musicToggle(); tune(); } return sound(); }
    if (d.game === 'kata') { L.close(); if (window.DojoKata) DojoKata.open({ host: root, T: T, sound: S }); return emit('game'); }   // Kata – atkartok: tik pratimas naršyklėje, į serverį nieko nesiunčia
    if (d.s === 'gift') return gift();
    if (d.rest) return $('.dl-st [data-state="miegas"]')?.click();
    if (A.spirits && d.s === 'inv' && sheet === 'inv' && t.matches('.dl-chest')) return L.open('items');
    if (d.s) { tapFrom = t; return L.open(d.s); }
    if (d.me === 'pet') return stroke();
    if (d.me) { if (e.pointerType === 'mouse' || tut) vbusy(A.act($('.dl-hero'), ['mawashi', 'punch', 'yoko'][L._n = ((L._n || 0) + 1) % 3], { hold: 420 })); return emit('hero'); }
    if ('itemsList' in d) {
      const first=$('.iv-items .gd-g');
      if(first) {
        first.tabIndex=-1;
        first.focus({preventScroll:true});
        first.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
      }
      return;
    }
    if (d.pick) return pick(d.pick, e);
    if ('sq' in d) return square(d.sq);
    if (d.hands && GR.hands?.[d.hands]) return wear('hands',d.hands);
    if (d.gput || d.goff) return wear(d.gsq || d.goff, d.gput || '');
    if ('big' in d) return big(e);
    if ('firstpet' in d) return L.open('pets', { choose: 1 });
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
    if ('later' in d || 'stay' in d) return overOff();
    if ('nextgift' in d) return nextGift();
    if (d.tron) return trade({ action: 'trade_set', on: +d.tron }).then(r => { if (r.ok && +d.tron && !L.seen('mainai')) tradeTut(); });
    if (d.offer) { S('card'); return trade({ action: 'trade_set', offer: d.offer }); }
    if (d.friend) { view.friend = (view.found || []).concat(TR.friends).find(f => f.id === +d.friend); view.want = view.give = ''; L.open('trade'); $('.tr').scrollTop = 0; return; }
    if (d.want) { view.want = view.want === d.want ? '' : d.want; view.give = ''; S('tap'); return L.open('trade'); }
    if (d.give) { view.give = view.give === d.give ? '' : d.give; S('tap'); L.open('trade'); const g = $('.tr-go'); if (g) g.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
    if ('trask' in d) { t.disabled = true; return trade({ action: 'trade_ask', to: view.friend.id, give: view.give, want: view.want }).then(r => { if (!r.ok) { t.disabled = false; return; } view.friend = null; view.want = view.give = ''; S('trade'); L.toast(T('Prašymas išsiųstas. Laukiame draugo.')); L.open('trade'); }); }
    if (d.yes || d.no) { t.disabled = true; return answer(+(d.yes || d.no), !!d.yes); }
    if (d.trcancel) return trade({ action: 'trade_cancel', id: +d.trcancel });
    if ('find' in d) return find();
    if ('trial' in d) { if (!d.g) trial.fighter = ''; return tryOut(d.g || 'pet', d.trial); }   // juostos kryžiukas - grįžta abu savi
    if (d.trstep) { const all = group(kind); S('tap'); tryOut(kind, all[(all.indexOf(trial[kind]) + +d.trstep + all.length) % all.length]); return $('.dl-try [data-trstep="' + d.trstep + '"]').focus({ preventScroll: true }); }
    if (d.skin) return skinShow(d.skin, d.g);
    if (d.skstep) return skinStep(+d.skstep);
    if ('rvcopy' in d) return copyNotes();
    if ('move' in d) return move(d.move);
    if ('replay' in d) return save({ tut: null }).then(L.dojoTut);
    if (d.test) return test(d.test);
  });
  const show = (s, now) => { const b = $('.iv-r ' + s); if (b) b.scrollIntoView({ block: 'center', behavior: now ? 'auto' : 'smooth' }); return b; };
  /** Aprangos langelis virš kovotojo: sąraše lieka tai, kas jam tinka, pažymėta tai, kas jame dabar. Tas pats langelis dar kartą (ar „Rodyti viską“) - vėl viskas */
  function square(s) {
    const g = gearNow().sq; view.sq = s && view.sq !== s ? s : ''; S('tap');
    if (view.sq) view.sel = g[view.sq] || gearKeys().find(k => qty(k) && fitsSq(k, view.sq)) || gearKeys().find(k => fitsSq(k, view.sq)) || view.sel;
    L.open('items',{sq:view.sq,sel:view.sel}); if (view.sq) show('[data-pick="' + view.sel + '"]', 1);
  }
  /** Užsidėti į langelį (k) arba nusiimti ('') - mygtukai daikto aprašyme */
  function wear(s, k) {
    if (view.busy) return; view.busy = 1;
    gearSet(s, k).then(() => { view.busy = 0; L.home(); if (sheet !== 'inv' || view.tab !== 'items') return; L.open('items'); if(s==='hands'&&$('.sp-start'))$('.sp-start').open=true; const b = $('.iv-l .pv-g button'); if (b) b.focus({ preventScroll: true }); });
  }
  function test(what) {
    const say = { reset: T('Ištrinti šio kovotojo daiktus, kortas ir gyvūnėlius ir pradėti iš naujo?'), style: T('Pikselių stilių matys visi. Grąžinti tušą galėsi Dojo testavimo skiltyje.') }[what]; if (say && !confirm(say)) return;
    const p = { boxes: { boxes: 3 }, all: { all_items: 1 }, reset: { reset: 1 }, style: { style: 'pikseliai' } }[what];
    (what === 'tut' ? save({ tut: null }) : L.api(Object.assign({ action: 'test' }, p))).then(() => { if (what === 'style' || what === 'reset') return location.assign(G.urls.dojo); L.toast(T('Padaryta')); L.open('test'); if (what === 'tut') L.dojoTut(); else L.home(); });
  }
  root.addEventListener('change', function (e) {
    const t = e.target, done = () => { L.toast(T('Padaryta')); L.home(); }; if (t.matches('[data-rvl]')) return rate(); if (t.matches('[data-allow]')) L.api({ action: 'save', data: { invites: t.checked ? 1 : 0 } });
    if (t.matches('[data-tl]')) L.api({ action: 'test', level: t.value }).then(done);
    if (t.matches('[data-tb]')) L.api({ action: 'test', belt: t.value }).then(done);
  });
  root.addEventListener('input', e => { if (e.target.matches('[data-rvn]')) return rate(); if (e.target.matches('.dl-q')) { view.q = e.target.value; if (!e.target.matches('[data-trq]')) friends(); } });
  root.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches('[data-trq]')) find();
    if (sheet === 'skins' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.altKey && !e.ctrlKey && !e.metaKey && !e.target.matches('textarea, input')) { e.preventDefault(); skinStep(e.key === 'ArrowLeft' ? -1 : 1); }
  });
  addEventListener('DOMContentLoaded', () => { if (NT()) NT().on(skinState); });
  // Nuoroda „dojo.php#vertinimas“ paspausta, kai Dojo jau atidarytas
  addEventListener('hashchange', () => { if (location.hash !== '#vertinimas' || !G.admin || root.classList.contains('in-game') || root.classList.contains('in-mini')) return; hash0 = location.hash; pushed = false; if (tut) endTut(true); L.open('skins'); });
  // Garsas: ženklas rodo, ar įjungtas; kiekviena vieta turi savo melodijos atspalvį
  const sound = () => {
    const b = $('.dl-tools [data-s="snd"]'), on = !!(window.DojoSound && DojoSound.on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? T('Garsas įjungtas') : T('Garsas išjungtas')); b.querySelector('.lb').textContent = on ? T('Garsas įjungtas') : T('Garsas išjungtas');
    const m = $('.dl-tools [data-s="mus"]'), mo = !!(window.DojoSound && DojoSound.music && DojoSound.on), say = mo ? T('Muzika įjungta') : T('Muzika išjungta'); if (!m) return;
    m.hidden = !(window.DojoSound && DojoSound.musicToggle); m.setAttribute('aria-pressed', mo); m.setAttribute('aria-label', say); m.title = say; m.querySelector('.lb').textContent = say;
  };
  const tune = () => { if (window.DojoSound) DojoSound.theme(document.body.dataset.theme || 'light'); };
  addEventListener('keydown', e => { if (e.key !== 'Escape') return; L.infoHide(); if (tut) return endTut(true); const o = $('.dl-over'); if (!o.hidden) { if (!o.matches('.start')) overOff(); return; } L.close(); });

  // ---------- Pradžia ----------
  // Pirmas kovotojas: renkasi pats iš kelių, kad ne visi vaikai pradėtų vienodi
  const firstHero = () => over('start', '<div class="fs"><h2>' + T('Išsirink savo kovotoją') + '</h2><p>' + T('Vėliau galėsi pakeisti.') + '</p><div class="ch">' + C.charStart.map(k => '<button type="button" data-start="' + k + '" aria-pressed="false"><span class="fr-p">' + L.heroPic({ species: k, belt: H.belt }) + '</span><b>' + esc(charName(k)) + '</b>' + (perkOf(k) ? '<small>' + esc(perkOf(k)[0]) + '</small>' : '') + '</button>').join('') + '</div><button type="button" class="dl-b pri" data-startok disabled>' + T('Paspausk, kuris patinka') + '</button></div>');
  const enter = () => { root.classList.add('enter'); setTimeout(() => root.classList.remove('enter'), 1200); };   // kovotojas pakyla, gyvūnėlis atšuoliuoja, tada mygtukai
  const after = () => {
    if (G.open) { L.open(G.open); if (G.game) { view.game = G.game; L.open('play'); } return; }
    if (location.hash === '#vertinimas' && G.admin) return L.open('skins');   // nuoroda iš Valdymas → Testavimas
    if (!L.seen('dojo') || /[?&]pamoka=1/.test(location.search)) setTimeout(L.dojoTut, 900);
  };
  const boot = () => {
    shell(); enter(); L.home(); panWatch(); pollInv(); sound(); tune(); new MutationObserver(tune).observe(document.body, { attributes: true, attributeFilter: ['data-theme'] });
    if (G.match) return L.play(G.match);
    if (!A.inkId(H.species)) return firstHero();
    after();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);
})();
