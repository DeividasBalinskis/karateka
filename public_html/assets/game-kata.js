/* „Kata – atkartok“: offline Simon-says practice with four real karate techniques.
   No server calls, no scores or rewards; only the best length stays in localStorage ('kata-atkartok-best').
   API: window.DojoKata = { open(opts), close(), isOpen() }
     opts = { host: Element, T(str, vars), sound(name: 'tap'|'ok'|'win'|'open'|'close'), onClose() }
   Styles: game-kata.css. Root is <section class="kt kt-kata">: "Keturi iš eilės" already styles .kt / .kt-*,
   so the CSS is scoped to .kt.kt-kata and the inner classes are .ktk-*. */
(function () {
  'use strict';
  if (window.DojoKata) return;   // script included twice - keep the first copy

  const KEY = 'kata-atkartok-best';
  const bestKey = o => o.hero ? KEY+'-'+o.hero : KEY;
  const ON = 750, GAP = 250, SLOW = 1.5, TAP = 320;   // ms: demo light + gap, slower replay after a mistake, tap flash
  // Four real techniques. Icons: one drawn sheet, img/zaidimas/ink-shadow/kata-moves.webp (2x2, same order) - see game-kata.css
  const MOVES = [
    { l: 'Smūgis', j: 'Oi-zuki', c: '#D4483B' },   // fist forward
    { l: 'Spyris', j: 'Mae-geri', c: '#2E7FB8' },   // front kick, foot forward
    { l: 'Blokas viršuje', j: 'Age-uke', c: '#C9962A' },   // forearm over the head
    { l: 'Blokas apačioje', j: 'Gedan-barai', c: '#3E9A6B' }   // forearm sweeping down in front
  ];
  const X = '<path d="M6 6l12 12M18 6 6 18"/>';
  const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const calm = () => !!(mq && mq.matches);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const svg = (d, box, cls) => '<svg class="' + cls + '" viewBox="0 0 ' + box + ' ' + box + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + d + '</svg>';

  let S = null;   // the open game (null = closed)

  // Host translation first; fill {n} ourselves if the host left it in
  function makeT(fn) {
    return function (s, v) {
      let r = s;
      if (typeof fn === 'function') { try { r = fn(s, v); } catch (e) { r = s; } }
      r = String(r == null ? s : r);
      return v && v.n != null && r.indexOf('{n}') !== -1 ? r.split('{n}').join(String(v.n)) : r;
    };
  }
  function play(o, name) { if (typeof o.sound === 'function') { try { o.sound(name); } catch (e) { /* sound is optional */ } } }
  function readBest(o) { try { return Math.max(0, parseInt(localStorage.getItem(bestKey(o)), 10) || 0); } catch (e) { return 0; } }
  function saveBest(n) { try { localStorage.setItem(bestKey(S.o), String(n)); } catch (e) { /* storage blocked */ } }
  function pick(prev) { let k; do { k = Math.floor(Math.random() * MOVES.length); } while (k === prev); return k; }

  // Every timeout belongs to the open game: demo(), restart and close() clear them; a stale one never runs
  function later(fn, ms) {
    const s = S;
    const id = setTimeout(function () {
      s.timers.delete(id);
      if (S !== s) return;
      if (!s.root.isConnected) { close(); return; }   // the host removed us
      if(s.root.closest('[inert],[data-contact-open]')){later(fn,150);return}
      fn();
    }, ms);
    s.timers.add(id);
    return id;
  }
  function stop(s) { s.timers.forEach(function (id) { clearTimeout(id); }); s.timers.clear(); }

  // Markup: constant strings plus escaped translations only
  function build(T) {
    const root = document.createElement('section');
    root.className = 'kt kt-kata is-busy';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'kt-h');
    root.setAttribute('aria-describedby', 'kt-d');
    const tiles = MOVES.map(function (m, i) {
      return '<button type="button" class="ktk-tile" data-ktk="' + i + '" aria-disabled="true"><span class="ktk-num" aria-hidden="true"></span>' +
        '<span class="ktk-ic" aria-hidden="true"></span><b>' + esc(T(m.l)) + '</b> <small>' + esc(T(m.j)) + '</small></button>';
    }).join('');
    root.innerHTML = '<div class="ktk-panel">' +
      '<div class="ktk-top"><h2 id="kt-h">' + esc(T('Kata – atkartok')) + '</h2>' +
      '<button type="button" class="ktk-x" data-ktk-do="end" aria-label="' + esc(T('Uždaryti')) + '">' + svg(X, 24, 'ktk-xi') + '</button></div>' +
      '<p class="ktk-stats"><span class="ktk-len"></span> <span class="ktk-best"></span></p>' +
      '<p class="ktk-say" role="status" aria-live="polite"></p>' +
      '<div class="ktk-stage"><div class="ktk-board">' + tiles + '</div>' +
      '<div class="ktk-cover"><p class="ktk-hint" id="kt-d">' + esc(T('Žiūrėk, kuria tvarka užsidega judesiai, ir pakartok.')) + '</p>' +
      '<button type="button" class="ktk-go" data-ktk-do="start">' + esc(T('Pradėti')) + '</button></div></div>' +
      '<p class="ktk-sr" aria-live="polite"></p>' +
      '<div class="ktk-ctl"><button type="button" class="ktk-btn ktk-again" data-ktk-do="again" aria-disabled="true">' + esc(T('Rodyti dar kartą')) + '</button>' +
      '<button type="button" class="ktk-btn" data-ktk-do="restart">' + esc(T('Iš naujo')) + '</button>' +
      '<button type="button" class="ktk-btn" data-ktk-do="end">' + esc(T('Baigti')) + '</button></div></div>';
    root.querySelectorAll('.ktk-tile').forEach(function (b, i) { b.style.setProperty('--c', MOVES[i].c); });   // CSSOM, CSP-safe
    return root;
  }

  function say(text) { S.say.textContent = text; }
  function stats() {
    S.len.textContent = S.T('Ilgis: {n}', { n: S.seq.length || 2 });
    S.top.textContent = S.T('Geriausias: {n}', { n: S.best || '–' });
    // The old record belongs to this device, not necessarily this sibling.
    if (S.device > S.best) {
      const shared = document.createElement('small');
      shared.textContent = S.T('Šiame įrenginyje: {n}', { n: S.device });
      S.top.append(document.createElement('br'), shared);
    }
  }
  function busy(on) {   // demo or pause: tiles and "show again" take no input
    S.root.classList.toggle('is-busy', on);
    S.tiles.concat(S.again).forEach(function (b) { if (on) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); });
  }
  function light(k, n) {
    const t = S.tiles[k];
    t.querySelector('.ktk-num').textContent = n;
    if (!calm()) { t.classList.remove('is-lit'); void t.offsetWidth; }   // restart the pop (decorative only)
    t.classList.add('is-lit');
  }
  function dark(k) { const t = S.tiles[k]; t.classList.remove('is-lit'); t.querySelector('.ktk-num').textContent = ''; }

  // Game flow: restart -> demo -> turn -> press... -> win (one more move) or a gentle slow replay
  function restart() {
    const s = S, fromCover = s.cover.contains(document.activeElement);
    stop(s);
    s.cover.hidden = true;
    s.board.inert = false;
    const a = pick();
    s.seq = [a, pick(a)];
    stats();
    if (fromCover) s.tiles[0].focus({ preventScroll: true });   // the Start button is gone - keep focus in the dialog, without scrolling the status out of view
    demo(false);
  }
  function demo(slow, msg) {
    const s = S, on = slow ? ON * SLOW : ON, gap = slow ? GAP * SLOW : GAP;
    let i = 0;
    stop(s);
    s.tiles.forEach(function (t, k) { dark(k); });
    s.board.classList.remove('is-win');
    s.phase = 'demo'; s.pos = 0; busy(true);
    say(msg || s.T('Žiūrėk…'));
    s.sr.textContent = '';
    const step = function () {
      if (i >= s.seq.length) { turn(); return; }
      const k = s.seq[i++];
      light(k, i);
      s.sr.textContent = i + '. ' + s.T(MOVES[k].l);   // screen readers hear the order too
      play(s.o, 'kata'+k);
      later(function () { dark(k); later(step, gap); }, on);
    };
    later(step, slow ? 900 : 450);
  }
  function turn() {
    S.phase = 'input'; S.pos = 0; busy(false);
    say(S.T('Tavo eilė! Judesių: {n}', { n: S.seq.length }));   // tinka bet kuriam skaičiui (2, 10, 21…)
  }
  function press(k) {
    const s = S;
    if (!s || s.phase !== 'input' || !s.tiles[k]) return;
    if (k !== s.seq[s.pos]) { demo(true, s.T('Beveik! Žiūrėk dar kartą.')); return; }   // no red X: same sequence again, slower
    s.pos++;
    if (s.fl[k]) { clearTimeout(s.fl[k]); s.timers.delete(s.fl[k]); }
    light(k, s.pos);
    s.fl[k] = later(function () { dark(k); }, TAP);
    play(s.o, 'kata'+k);
    if (s.pos === s.seq.length) win();
  }
  function win() {
    const s = S, n = s.seq.length, record = n > s.best;
    s.phase = 'pause'; busy(true);
    if (record) { s.best = n; saveBest(n); }
    stats();
    play(s.o, record ? 'win' : 'ok');
    say(s.T('Puiku! Dar vienas judesys.'));
    if (!calm()) s.board.classList.add('is-win');   // decorative glow, skipped with reduced motion
    later(function () { s.seq.push(pick(s.seq[n - 1])); stats(); demo(false); }, 1200);
  }

  function onClick(e) {
    const s = S, t = e.target && e.target.closest ? e.target.closest('[data-ktk], [data-ktk-do]') : null;
    if (!s || !t) return;
    if (t.hasAttribute('data-ktk')) { press(Number(t.getAttribute('data-ktk'))); return; }
    if (t.getAttribute('aria-disabled') === 'true') return;
    const act = t.getAttribute('data-ktk-do');
    if (act === 'start' || act === 'restart') restart();
    else if (act === 'again') { if (s.phase === 'input') demo(false); }
    else close();
  }
  function onKey(e) {   // document, capture phase: Esc must not also close the Dojo window
    const s = S;
    if (s?.root?.closest('[inert],[data-contact-open]') || e.target.closest?.('#chatFab,#chatPanel,#fb')) return;
    if (!s) return;
    if (!s.root.isConnected) { close(); return; }
    if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key === 'Tab') { trap(e); return; }
    const k = e.key && e.key.length === 1 && !e.altKey && !e.ctrlKey && !e.metaKey ? '1234'.indexOf(e.key) : -1;
    if (k < 0) return;
    e.preventDefault(); e.stopPropagation();
    if (!e.repeat) press(k);
  }
  function trap(e) {   // keep Tab inside the dialog
    const list = Array.prototype.filter.call(S.root.querySelectorAll('button'), function (b) { return b.getClientRects().length > 0 && !b.closest('[inert]'); });
    if (!list.length) return;
    const a = document.activeElement, first = list[0], last = list[list.length - 1];
    if (!S.root.contains(a) || a === (e.shiftKey ? first : last)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
  }
  // Focus stays in the open game: nothing outside (a Dojo bubble, toast or gift under our backdrop) may take it
  function onFocus(e) {   // document, capture
    const s = S;
    if (s?.root?.closest('[inert],[data-contact-open]') || e.target.closest?.('#chatFab,#chatPanel,#fb')) return;
    if (!s) return;
    if (s.root.contains(e.target)) { s.last = e.target; return; }
    if (!s.root.isConnected) { s.prev = null; close(); return; }   // the host removed us and chose a new focus - leave it there
    if (s.pulling) return;   // another trap answered - do not ping-pong
    const l = s.last, back = l && s.root.contains(l) && l.getClientRects().length && !l.closest('[inert]') ? l : (s.cover.hidden ? s.tiles[0] : s.go);
    s.pulling = true;
    try { back.focus({ preventScroll: true }); } finally { s.pulling = false; }
  }
  function onDown(e) {   // a press on the backdrop, the text or the dimmed board (demo) does not drop focus to <body>
    const s = S, t = e.target;
    if (!s || e.button !== 0 || t === s.panel || (t.closest && t.closest('button'))) return;   // buttons focus as usual; the panel keeps its scroll bar
    e.preventDefault();
  }

  function open(opts) {
    if (S) { (S.cover.hidden ? S.tiles[0] : S.go).focus(); return; }   // already open: never a second dialog
    const o = opts || {}, T = makeT(o.T), root = build(T), q = function (c) { return root.querySelector(c); };
    S = {
      o: o, T: T, root: root, prev: document.activeElement, last: null, pulling: false, timers: new Set(), fl: [], seq: [], pos: 0, phase: 'intro', best: readBest(o), device: o.hero ? readBest({}) : 0,
      panel: q('.ktk-panel'), board: q('.ktk-board'), cover: q('.ktk-cover'), go: q('.ktk-go'), again: q('.ktk-again'), say: q('.ktk-say'), sr: q('.ktk-sr'),
      len: q('.ktk-len'), top: q('.ktk-best'), tiles: Array.prototype.slice.call(root.querySelectorAll('.ktk-tile'))
    };
    S.board.inert = true;   // the cover sits on top until "Pradėti"
    stats();
    root.addEventListener('click', onClick);
    root.addEventListener('mousedown', onDown);
    root.addEventListener('keydown', function (e) { e.stopPropagation(); });   // host shortcuts stay quiet while we are open
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('focusin', onFocus, true);
    (o.host && o.host.nodeType === 1 && o.host.isConnected ? o.host : document.body).appendChild(root);
    play(o, 'open');
    S.go.focus();
  }
  function close() {
    const s = S;
    if (!s) return;
    S = null;
    stop(s);
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('focusin', onFocus, true);
    if (s.root.parentNode) s.root.parentNode.removeChild(s.root);
    play(s.o, 'close');
    const p = s.prev;
    if (p && p !== document.body && p.isConnected && typeof p.focus === 'function') { try { p.focus({ preventScroll: true }); } catch (e) { /* not focusable */ } }
    if (typeof s.o.onClose === 'function') s.o.onClose();
  }

  window.DojoKata = { open: open, close: close, isOpen: function () { return !!S; } };
})();
