(function () {
  'use strict';
  // Varžybos gyvai (varzybos-gyvai.php): žiūrovų puslapis ir tatamio ekranas. Duomenys - iš serverio kas 1-3 s,
  // o tame pačiame kompiuteryje atidarytas ekranas gauna kovos skydelio pakeitimus iškart (BroadcastChannel).
  var CFG = window.GYVAI || {}, root = document.getElementById('gyvai');
  var data = null, offset = 0, local = {}, failed = 0, lastHtml = '';
  var MODE = { kumite: 'Kumite', team: 'Komandinis kumite', sumo: 'Sumo', flags: 'Vėliavėlės', score2: 'Kata + Pritaikymas' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(ms, up) { var s = Math.max(0, ms) / 1000; s = up ? Math.floor(s) : Math.ceil(s); var m = Math.floor(s / 60); s %= 60; return m + ':' + (s < 10 ? '0' : '') + s; }

  try {
    var bc = new BroadcastChannel('taika-' + CFG.id);
    bc.onmessage = function (e) { var d = e.data; if (d && d.area !== undefined) { local[d.area] = { data: d, got: Date.now() }; render(); } };
  } catch (e) {}

  // Kas vyksta ant tatamio: naujesnis iš dviejų šaltinių (serveris arba tas pats kompiuteris)
  function liveFor(area) {
    var srv = data && data.live && data.live[area], loc = local[area], pick = null;
    if (srv) pick = { d: srv.data, src: 'srv', ms: srv.ms };
    if (loc && (!pick || (loc.data.at || 0) >= (pick.d.at || 0))) pick = { d: loc.data, src: 'loc', got: loc.got };
    if (!pick || pick.d.idle) return null;
    if (pick.d.test) return null;   // sena pavyzdinė kova (± ištrinti v2.12) - nerodoma niekur
    var age = pick.src === 'srv' ? (Date.now() + offset) - pick.ms : Date.now() - pick.got;
    if (age > 30 * 60000) return null;   // senesnė nei 30 min. - nebeaktuali
    return pick;
  }
  function timeLeft(pick) {
    var t = pick.d.timer; if (!t) return null;
    if (!t.running) return t.remaining;
    var elapsed = pick.src === 'srv' ? (Date.now() + offset) - pick.ms : Date.now() - pick.d.at;
    if (t.up) return Math.min(30 * 60000, t.remaining + elapsed);   // Enbu: laikas nuo 0 į priekį
    return Math.max(0, t.remaining - elapsed);
  }
  function area(id) { return ((data && data.areas) || []).find(function (a) { return +a.id === +id; }) || null; }

  // Kas eina toliau - be tos kovos, kuri vyksta dabar
  function upNext(a) {
    var pick = a && liveFor(a.id), d = pick && pick.d;
    return (a && a.next || []).filter(function (m) { return !d || d.winner || !(m.cat === d.cat && m.a === d.aka.name && m.b === d.shiro.name); });
  }
  function nextList(a, n, cls) {
    var list = upNext(a).slice(0, n);
    if (!list.length) return '<p class="muted">Kovų daugiau nėra.</p>';
    return '<ol class="' + cls + '">' + list.map(function (m) {
      return '<li><span class="nx-cat"><span class="disc d-' + esc(m.disc) + '"></span>' + esc(m.cat) + ' · ' + (m.no ? m.no + ' · ' : '') + esc(m.title) + '</span>' +
        '<span class="nx-who"><b class="aka-t">' + esc(m.a) + '</b>' + (m.b ? ' <span class="muted">prieš</span> <b>' + esc(m.b) + '</b>' : '') + '</span></li>';
    }).join('') + '</ol>';
  }
  function partsHtml(p) {
    var row = function (vals, drop, label, sum) {
      return '<div class="sp-part"><span>' + label + '</span><span class="sp-vals">' + (vals || []).map(function (v, i) { return '<i class="' + (drop.indexOf(i) >= 0 ? 'dropped' : '') + '">' + (v == null ? '–' : esc(v)) + '</i>'; }).join('') + '</span><b>' + (sum == null ? '–' : sum.toFixed(1)) + '</b></div>';
    };
    return row(p.k, p.dk || [], 'Kata', p.tk) + row(p.p, p.dp || [], 'Pritaikymas', p.tp) +
      '<div class="sp-total">' + (p.tk == null || p.tp == null ? '–' : (p.tk + p.tp).toFixed(1)) + '</div>';
  }

  // Tatamio grupės: visos eilės tvarka, dabartinė (kurios kova vyksta ar eina dabar) - pažymėta
  function currentCatId(a) {
    var pick = a && liveFor(a.id);
    if (pick && pick.d.catId) return pick.d.catId;
    var c = (a && a.cats || []).find(function (x) { return x.cur; });
    return c ? c.id : null;
  }
  function groupsList(a, cls) {
    var curId = currentCatId(a);
    return '<ol class="' + cls + '">' + (a && a.cats || []).map(function (c) {
      var done = c.total && c.done >= c.total, isCur = c.id === curId;
      return '<li class="' + (isCur ? 'cur' : '') + (done ? ' done' : '') + '"><button type="button" data-cat="' + esc(c.id) + '" data-title="' + esc(c.name) + '"><span class="sg-time">' + esc(c.start) + '</span>' +
        '<span class="sg-name"><span class="disc d-' + esc(c.disc) + '"></span>' + esc(c.name) + (isCur ? ' <span class="sg-now">dabar</span>' : '') + '</span>' +
        '<span class="sg-prog">' + (c.aw === 'done' ? '✓ apdovanota' : c.aw === 'sent' ? '🏅 apdovanojama' : done ? '✓' : c.done + '/' + c.total) + '</span></button></li>';
    }).join('') + '</ol>';
  }
  // Kas kovoja dabar: kovos skydelis (balai, laikrodis) arba, jei jis neatidarytas, pirmoji laukianti kova
  function nowPair(a) { var n = upNext(a); return n.length ? n[0] : null; }

  // Kata balais (#103): dabartinis dalyvis, kata, teisėjų balai (atmesti - perbraukti), rezultatas; šalia - geriausi
  function scoreStage(d, name) {
    var pf = d.perf || {}, dr = pf.dropped || [];
    return '<div class="scr-top"><span class="scr-area">' + esc(name) + '</span><span class="live-dot"></span><span><span class="disc d-' + esc(d.disc) + '"></span>' + esc(d.cat) + '</span><span>' + esc(d.round) + '</span></div>' +
      '<div class="scr-main scr-scoreview"><div class="scr-side aka scr-perf"><div class="scr-tag">Pasirodo</div><div class="scr-name">' + esc(d.aka.name) + '</div><div class="scr-club">' + esc(d.aka.club) + '</div>' +
      (pf.kata ? '<div class="scr-kata">' + esc(pf.kata) + '</div>' : '') +
      '<div class="scr-judges">' + (pf.scores || []).map(function (v, i) { return '<span class="' + (dr.indexOf(i) >= 0 ? 'dropped' : '') + (v == null ? ' empty' : '') + '"><small>T' + (i + 1) + '</small>' + (v == null ? '–' : esc(v)) + '</span>'; }).join('') + '</div>' +
      '<div class="scr-total"><small>' + esc(pf.label || 'Suma') + '</small>' + (pf.total == null ? '–' : esc(pf.total)) + '</div></div>' +
      '<div class="scr-board"><b>Rezultatai</b>' + ((d.board || []).length ? '<ol>' + d.board.map(function (r) { return '<li><span class="scr-pl p' + Math.min(r.pl, 4) + '">' + r.pl + '</span><span class="scr-bn">' + esc(r.n) + ' <small>' + esc(r.c) + '</small></span><b>' + esc(r.s) + '</b></li>'; }).join('') + '</ol>' : '<p>Balų dar nėra.</p>') + '</div></div>';
  }

  // ---------- Tatamio ekranas (televizorius) ----------
  function renderScreen() {
    // B3: ekrano adresas be tatamio numerio - dideli tatamių mygtukai (paspaudus - to tatamio ekranas)
    var areasAll = (data && data.areas) || [];
    if (!CFG.area && areasAll.length > 1) {
      var pickHtml = '<div class="scr-pickt"><div class="scr-title">' + esc(CFG.title) + '</div><p>Kurio tatamio ekranas?</p><div class="scr-pickt-list">' +
        areasAll.map(function (x) { var u = new URL(location.href); u.searchParams.set('tatami', x.id); return '<a class="scr-pickt-btn" href="' + esc(u.toString()) + '">' + esc(x.name) + '</a>'; }).join('') + '</div></div>';
      if (pickHtml !== lastHtml) { lastHtml = pickHtml; root.innerHTML = pickHtml; }
      return;
    }
    if (!CFG.area && areasAll.length === 1) CFG.area = +areasAll[0].id;
    var a = area(CFG.area), pick = liveFor(CFG.area), name = a ? a.name : (pick ? pick.d.areaName : 'TATAMIS'), stage;
    var next = upNext(a).slice(pick ? 0 : 1, (pick ? 0 : 1) + 3), prep = next[0] || null;
    // Kas ruošiasi (kita pora): AKA langelyje - kitas AKA, SHIRO langelyje - kitas SHIRO
    var prepHtml = function (s) { var who = prep && (s === 'a' ? prep.a : prep.b); return who ? '<div class="scr-prep">Ruošiasi: <b>' + esc(who) + '</b></div>' : ''; };
    if (pick && pick.d.mode === 'score') {
      stage = scoreStage(pick.d, name);
    } else if (pick) {
      var d = pick.d, left = timeLeft(pick), win = d.winner;
      var side = function (s) {
        var who = s === 'a' ? d.aka : d.shiro, sc = s === 'a' ? d.sa : d.sb, now = s === 'a' ? d.akaNow : d.shiroNow;
        return '<div class="scr-side ' + (s === 'a' ? 'aka' : 'shiro') + (win === s ? ' won' : win ? ' lost' : '') + '"><div class="scr-tag">' + (s === 'a' ? 'AKA' : 'SHIRO') + (win === s ? ' · LAIMĖJO' : '') + '</div>' +
          '<div class="scr-name">' + esc(who.name) + '</div><div class="scr-club">' + esc(who.club) + '</div>' + (now ? '<div class="scr-now">Kovoja: <b>' + esc(now) + '</b></div>' : '') +
          (d.mode === 'score2' ? '<div class="scr-parts">' + partsHtml(d.parts[s]) + '</div>' : '<div class="scr-score">' + sc + '</div>') + prepHtml(s) + '</div>';
      };
      stage = '<div class="scr-top"><span class="scr-area">' + esc(name) + '</span><span class="live-dot"></span><span><span class="disc d-' + esc(d.disc) + '"></span>' + esc(d.cat) + '</span><span>' + esc(d.round) + '</span>' +
        (d.bout ? '<span class="scr-pill">Kova ' + esc(d.bout) + '</span>' : '') + (d.to ? '<span class="scr-pill">iki ' + d.to + '</span>' : '') + '</div>' +
        '<div class="scr-main">' + side('a') + (left !== null && d.mode !== 'score2' ? '<div class="scr-timer' + (d.timer && d.timer.up ? '' : left <= 0 ? ' over' : left <= 15000 ? ' last' : '') + '" id="scr-timer">' + fmt(left, d.timer && d.timer.up) + '</div>' : '') + side('b') + '</div>';
    } else {
      var m = nowPair(a);
      stage = m ? '<div class="scr-top"><span class="scr-area">' + esc(name) + '</span><span class="live-dot"></span><span><span class="disc d-' + esc(m.disc) + '"></span>' + esc(m.cat) + '</span><span>' + (m.no ? m.no + ' · ' : '') + esc(m.title) + '</span></div>' +
          '<div class="scr-main scr-pair"><div class="scr-side aka"><div class="scr-tag">AKA</div><div class="scr-name">' + esc(m.a) + '</div><div class="scr-club">' + esc(m.ac) + '</div>' + prepHtml('a') + '</div>' +
          (m.b ? '<div class="scr-vs">prieš</div><div class="scr-side shiro"><div class="scr-tag">SHIRO</div><div class="scr-name">' + esc(m.b) + '</div><div class="scr-club">' + esc(m.bc) + '</div>' + prepHtml('b') + '</div>' : '') + '</div>'
        : '<div class="scr-top"><span class="scr-area">' + esc(name) + '</span></div><div class="scr-empty"><div class="scr-title">' + esc(CFG.title) + '</div><p>Šiame tatamyje kovų nebeliko.</p></div>';
    }
    // Žiūrovams kairiojo grupių sąrašo nereikia - kategorija matosi viršuje (#72)
    var html = '<div class="scr2 solo"><section class="scr-stage">' + stage + '<div class="scr-foot"><b>Toliau:</b> ' + (next.map(function (x) { return esc(x.a) + (x.b ? ' – ' + esc(x.b) : '') + ' <span class="muted">(' + esc(x.cat) + ')</span>'; }).join(' · ') || '—') +
      (a && a.end ? '<span class="scr-end-r">Pabaiga apie ' + esc(a.end) + '</span>' : '') + '</div></section></div>';
    if (html === lastHtml) return;   // nieko nepasikeitė - nepiešiama iš naujo (telefone puslapis nešokinėja)
    lastHtml = html;
    root.innerHTML = html;
  }

  // ---------- Žiūrovams (telefone) ----------
  function renderViewer() {
    var areas = (data && data.areas) || [];
    var html = '<div class="gv-areas">' + areas.map(function (a) {
      var pick = liveFor(a.id), now = '';
      if (pick) {
        var d = pick.d, left = timeLeft(pick);
        if (d.mode === 'score') now = '<div class="gv-now"><div class="gv-now-top"><span class="live-dot"></span> Dabar · ' + esc(d.cat) + ' · ' + esc(d.round) + '</div>' +
          '<div class="gv-board"><span class="gv-n aka-t">' + esc(d.aka.name) + (d.perf && d.perf.kata ? ' <small class="muted">' + esc(d.perf.kata) + '</small>' : '') + '</span><b class="gv-s">' + esc(d.perf && d.perf.total != null ? d.perf.total : '–') + '</b></div>' +
          ((d.board || []).length ? '<ol class="gv-score">' + d.board.slice(0, 3).map(function (r) { return '<li><span>' + r.pl + '. ' + esc(r.n) + ' <span class="muted">' + esc(r.c) + '</span></span><b>' + esc(r.s) + '</b></li>'; }).join('') + '</ol>' : '') + '</div>';
        else now = '<div class="gv-now"><div class="gv-now-top"><span class="live-dot"></span> Dabar · ' + esc(d.cat) + ' · ' + esc(d.round) + (d.bout ? ' · kova ' + esc(d.bout) : '') + '</div>' +
          '<div class="gv-board"><span class="gv-n aka-t">' + esc(d.aka.name) + '</span><b class="gv-s">' + (d.mode === 'score2' ? (d.parts.a.tk != null && d.parts.a.tp != null ? (d.parts.a.tk + d.parts.a.tp).toFixed(1) : '–') : d.sa) + '</b>' +
          (left !== null && d.mode !== 'score2' ? '<span class="gv-t" data-timer="' + a.id + '">' + fmt(left, d.timer && d.timer.up) + '</span>' : '<span class="gv-t">:</span>') +
          '<b class="gv-s">' + (d.mode === 'score2' ? (d.parts.b.tk != null && d.parts.b.tp != null ? (d.parts.b.tk + d.parts.b.tp).toFixed(1) : '–') : d.sb) + '</b><span class="gv-n">' + esc(d.shiro.name) + '</span></div>' +
          (d.winner ? '<div class="gv-win">Laimėjo ' + esc(d.winner === 'a' ? d.aka.name : d.shiro.name) + '</div>' : '') + '</div>';
      } else {
        var m = nowPair(a);
        if (m) now = '<div class="gv-now"><div class="gv-now-top"><span class="live-dot"></span> Dabar · ' + esc(m.cat) + ' · ' + (m.no ? m.no + ' · ' : '') + esc(m.title) + '</div>' +
          '<div class="gv-pair"><b class="aka-t">' + esc(m.a) + '</b>' + (m.b ? ' <span>prieš</span> <b>' + esc(m.b) + '</b>' : '') + '</div></div>';
      }
      var next = upNext(a).slice(pick ? 0 : 1, (pick ? 0 : 1) + 3);
      return '<section class="panel gv-area"><h2>' + esc(a.name) + '<span class="spacer"></span><span class="muted small">pabaiga apie ' + esc(a.end) + '</span></h2>' + now +
        '<div class="gv-sub">Grupės (paspauskite - atsidarys)</div>' + groupsList(a, 'gv-glist') +
        (next.length ? '<div class="gv-sub">Toliau</div><ol class="gv-next">' + next.map(function (x) {
          return '<li><span class="nx-cat"><span class="disc d-' + esc(x.disc) + '"></span>' + esc(x.cat) + ' · ' + (x.no ? x.no + ' · ' : '') + esc(x.title) + '</span><span class="nx-who"><b class="aka-t">' + esc(x.a) + '</b>' + (x.b ? ' <span class="muted">prieš</span> <b>' + esc(x.b) + '</b>' : '') + '</span></li>';
        }).join('') + '</ol>' : '') + '</section>';
    }).join('') + '</div>';
    // Atskiros „Tinklai“ skilties žiūrovams nebėra (#81): savo grupę randa „Rask save“, skirtuke „Kategorijos“ arba paspaudę grupę tatamio sąraše.
    // v2.17: medaliai ir prizininkai - skirtuke „Rezultatai“ (renderRes)
    html += hintHtml();
    if (html !== lastHtml) { lastHtml = html; root.innerHTML = html; }
    renderStats(); renderCats(); renderRes(); renderMy();
  }
  function hintHtml() {
    return '<p class="hint">Atsinaujina pats. Vaikų ir jaunių iki 18 m. rodomas vardas ir pavardės pirmoji raidė.' + (failed > 2 ? ' <b>Nėra ryšio - bandoma iš naujo…</b>' : '') + '</p>';
  }
  function setHtml(el, html) { if (el && el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; } }

  // ---------- v2.17: skirtukai (Dabar / Kategorijos / Rezultatai), pasirinktas lieka šiame lange ----------
  var tabsEl = document.getElementById('gv-tabs'), TABK = 'gv-tab-' + CFG.id;
  function setTab(name, keep) {
    if (!tabsEl) return;
    if (!tabsEl.querySelector('[data-tab="' + name + '"]')) name = 'now';
    tabsEl.querySelectorAll('[data-tab]').forEach(function (b) { var on = b.dataset.tab === name; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    document.querySelectorAll('.gv-pane').forEach(function (p) { p.hidden = p.dataset.pane !== name; });
    if (!keep) try { sessionStorage.setItem(TABK, name); } catch (e) {}
  }
  if (tabsEl) {
    tabsEl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tab]'); if (!b) return;
      setTab(b.dataset.tab);
      var top = tabsEl.getBoundingClientRect().top;
      if (top < 0) tabsEl.scrollIntoView({ block: 'start' });
    });
    try { var t0 = sessionStorage.getItem(TABK); if (t0) setTab(t0, true); } catch (e) {}
  }

  // ---------- Kategorijų žinios: pavadinimas, tatamis, laikas, kovos, vietos (iš santraukos ir tatamių eilės) ----------
  function catMap() {
    var m = {};
    ((data && data.cats) || []).forEach(function (c, k) { m[c.id] = Object.assign({ order: 100000 + k }, c); });
    ((data && data.areas) || []).forEach(function (a, ai) {
      var curId = currentCatId(a);
      (a.cats || []).forEach(function (c, k) {
        var x = m[c.id]; if (!x) return;   // be dalyvių - nerodoma
        x.start = c.start; x.areaId = a.id; x.areaName = a.name; x.aw = c.aw || ''; x.cur = c.id === curId; x.order = ai * 1000 + k;
      });
    });
    return m;
  }
  function catDone(x) { return !!(x.finished || (x.total && x.done >= x.total)); }
  function statusHtml(x) {
    if (x.aw === 'done') return '<span class="gv-st ok">✓ apdovanota</span>';
    if (x.aw === 'sent') return '<span class="gv-st aw">🏅 apdovanojama</span>';
    if (catDone(x)) return '<span class="gv-st ok">✓ baigta</span>';
    if (x.cur) return '<span class="gv-st now"><span class="live-dot"></span> dabar</span>';
    if (x.total && x.done) return '<span class="gv-st">' + x.done + '/' + x.total + '</span>';
    return '<span class="gv-st wait">laukia</span>';
  }

  // ---------- Skaičiai viršuje (kaip tg-app): kategorijos, dalyviai, klubai, tatamiai, kovos ----------
  function renderStats() {
    var el = document.getElementById('gv-stats'); if (!el || !data) return;
    var cats = (data && data.cats) || [], done = 0, total = 0, starts = 0;
    cats.forEach(function (c) { done += c.done || 0; total += c.total || 0; starts += c.count || 0; });
    var st = function (n, label, tab) {
      return tab ? '<button type="button" class="gv-stat" data-go="' + tab + '"><b>' + n + '</b><span>' + label + '</span></button>'
        : '<div class="gv-stat"><b>' + n + '</b><span>' + label + '</span></div>';
    };
    var pct = total ? Math.round(done * 100 / total) : 0;
    setHtml(el, st(cats.length, 'Kategorijos', 'cats') + (data.people ? st(data.people, 'Dalyviai') : starts ? st(starts, 'Startai') : '') +
      (data.clubs ? st(data.clubs, 'Klubai') : '') + st(((data && data.areas) || []).length, 'Tatamiai', 'now') +
      (total ? '<button type="button" class="gv-stat gv-stat-prog" data-go="res"><b>' + done + '<small> / ' + total + '</small></b><span>Kovos</span><i style="width:' + pct + '%"></i></button>' : ''));
  }
  var statsEl = document.getElementById('gv-stats');
  if (statsEl) statsEl.addEventListener('click', function (e) { var b = e.target.closest('[data-go]'); if (b) { setTab(b.dataset.go); tabsEl.scrollIntoView({ block: 'start', behavior: 'smooth' }); } });

  // ---------- Skirtukas „Kategorijos“: visos grupės pagal tatamius ir laiką, paieška, ☆ - į „Mano“ ----------
  var catsBox = document.getElementById('gv-cats'), cq = '', cArea = '';
  if (catsBox) {
    catsBox.innerHTML = '<section class="panel gv-catbox"><div class="gv-cat-tools"><input type="search" class="sel" id="gv-cq" placeholder="Ieškoti kategorijos" aria-label="Ieškoti kategorijos" autocomplete="off">' +
      '<div class="gv-chips" id="gv-cchips"></div></div><div id="gv-clist"><p class="muted">Kraunama…</p></div></section>';
    catsBox.querySelector('#gv-cq').addEventListener('input', function (e) { cq = e.target.value.trim(); renderCats(); });
    catsBox.addEventListener('click', function (e) { var c = e.target.closest('[data-area]'); if (c) { cArea = c.dataset.area; renderCats(); } });
  }
  function fold(s) { return String(s || '').toLowerCase().replace(/[ąčęėįšųūž]/g, function (c) { return { 'ą': 'a', 'č': 'c', 'ę': 'e', 'ė': 'e', 'į': 'i', 'š': 's', 'ų': 'u', 'ū': 'u', 'ž': 'z' }[c]; }); }
  function catRow(x) {
    var starred = myGet().c.some(function (c) { return c.id === x.id; });
    return '<li class="gv-crow' + (x.cur ? ' cur' : '') + (catDone(x) ? ' done' : '') + '">' +
      '<button type="button" class="gv-star' + (starred ? ' on' : '') + '" data-star="' + esc(x.id) + '" data-title="' + esc(x.name) + '" aria-pressed="' + starred + '" title="' + (starred ? 'Išimti iš „Mano“' : 'Į „Mano“ sąrašą') + '" aria-label="' + (starred ? 'Išimti iš „Mano“' : 'Į „Mano“ sąrašą') + '">' + (starred ? '★' : '☆') + '</button>' +
      '<button type="button" class="gv-copen" data-cat="' + esc(x.id) + '" data-title="' + esc(x.name) + '"><span class="gv-ctime">' + esc(x.start || '') + '</span>' +
      '<span class="gv-cname"><span class="disc d-' + esc(x.disc) + '"></span>' + esc(x.name) + '<small>' + x.count + ' dalyv.</small></span>' + statusHtml(x) + '</button></li>';
  }
  function renderCats() {
    if (!catsBox || !data) return;
    var m = catMap(), list = Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return a.order - b.order; });
    var areas = [];
    list.forEach(function (x) { var n = x.areaName || ''; if (areas.indexOf(n) < 0) areas.push(n); });
    if (cArea && areas.indexOf(cArea) < 0) cArea = '';
    setHtml(document.getElementById('gv-cchips'), areas.length > 1 ? '<button type="button" class="gv-chip' + (!cArea ? ' on' : '') + '" data-area="">Visi tatamiai</button>' +
      areas.map(function (n) { return '<button type="button" class="gv-chip' + (cArea === n ? ' on' : '') + '" data-area="' + esc(n) + '">' + esc(n || 'Be tatamio') + '</button>'; }).join('') : '');
    var q = fold(cq), shown = list.filter(function (x) { return (!cArea || (x.areaName || '') === cArea) && (!q || fold(x.name).indexOf(q) >= 0); });
    var html = '', last = null;
    shown.forEach(function (x) {
      var n = x.areaName || '';
      if (n !== last) { html += (last !== null ? '</ul>' : '') + '<h3 class="gv-carea">' + esc(n || 'Be tatamio') + '</h3><ul class="gv-clist">'; last = n; }
      html += catRow(x);
    });
    if (last !== null) html += '</ul>';
    setHtml(document.getElementById('gv-clist'), html || '<p class="muted">Kategorijų nerasta.</p>');
  }

  // ---------- Skirtukas „Rezultatai“: klubų medaliai ir prizininkai ----------
  function renderRes() {
    var box = document.getElementById('gv-res'); if (!box || !data) return;
    var medals = data.medals || [], fin = (data.cats || []).filter(function (c) { return c.places.length; }), html = '';
    html += '<section class="panel gv-res"><h2>Klubų medaliai</h2>' + (medals.length ? '<table><thead><tr><th class="num">#</th><th>Klubas</th><th class="num">🥇</th><th class="num">🥈</th><th class="num">🥉</th></tr></thead><tbody>' +
      medals.map(function (m, i) { return '<tr><td class="num">' + (i + 1) + '</td><td>' + esc(m.club) + '</td><td class="num">' + m.g + '</td><td class="num">' + m.s + '</td><td class="num">' + m.b + '</td></tr>'; }).join('') + '</tbody></table>'
      : '<p class="muted" style="padding:10px 14px;">Medalių dar nėra.</p>') + '</section>';
    if (fin.length) {
      html += '<section class="panel gv-res"><h2>Prizininkai</h2><div class="res-cats">' + fin.map(function (c) {
        return '<div class="res-cat"><div class="res-cat-top"><button type="button" class="gv-catlink" data-cat="' + esc(c.id) + '" data-title="' + esc(c.name) + '"><span class="disc d-' + esc(c.disc) + '"></span>' + esc(c.name) + '</button>' + (c.finished ? '<span class="pill ok">Baigta</span>' : '') + '</div>' +
          c.places.map(function (p) { return '<div class="rp"><span class="medal ' + ['', 'g', 's', 'b'][p.place] + '">' + p.place + '</span><span>' + esc(p.name) + ' <span class="club">' + esc(p.club) + '</span></span></div>'; }).join('') + '</div>';
      }).join('') + '</div></section>';
    }
    setHtml(box, html);
  }

  // ---------- „Mano“: sekami dalyviai ir kategorijos (☆), saugoma tik šiame telefone ----------
  // v2.18 (Denis: „randi dalyvį ir seki, kada jam startai, kuriam tatamyje“): kiekvienam sekamam dalyviui - kortelė „Kitas startas“
  // (Dabar / Ruoškis / Kovų iki starto: N / grupės pradžia), tatamis, kova, priešininkas; jo grupės su paskutiniu rezultatu ir vieta; 🔗 nuoroda jam sekti.
  var MYK = 'gv-my-' + CFG.id, MAXF = 40, fol = {}, folAt = 0, folSeq = 0, folKey = '';
  function myGet() { try { var x = JSON.parse(localStorage.getItem(MYK) || '{}') || {}; return { p: x.p || [], c: x.c || [] }; } catch (e) { return { p: [], c: [] }; } }
  function mySet(m) { try { localStorage.setItem(MYK, JSON.stringify(m)); } catch (e) {} renderMy(); renderCats(); markFollowed(); loadFollow(true); }
  function followKey(p) { return p.n + '|' + (p.c || ''); }
  function isFollowed(p) { return myGet().p.some(function (x) { return followKey(x) === followKey(p); }); }
  // Serveris: sekamų dalyvių grupės, kita kova, sužaistos kovos, vieta (kas 8 s, kol puslapis matomas)
  function loadFollow(force) {
    var my = myGet(), key = JSON.stringify(my.p.map(function (p) { return [p.n, p.c || '']; }));
    if (!my.p.length) { fol = {}; folKey = key; return; }
    if (!force && key === folKey && Date.now() - folAt < 8000) return;
    folAt = Date.now(); folKey = key;
    var seq = ++folSeq;
    fetch(CFG.json + '&follow=' + encodeURIComponent(key), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
      if (seq !== folSeq) return;
      fol = {};
      (d.people || []).forEach(function (p) { fol[followKey(p)] = p; });
      renderMy();
    }).catch(function () {});
  }
  function toMin(s) { var m = /^(\d{1,2}):(\d{2})/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : 9999; }
  // Kur dalyvio kova tatamio eilėje: dabar / kita / po N kovų / vėliau (už 6 artimiausių kovų)
  function queueInfo(c, who) {
    var a = area(c.areaId); if (!a) return { st: 'later' };
    var pick = liveFor(a.id), d = pick && pick.d, running = !!(d && !d.winner), nx = c.next;
    var mine = function (cat, no, x, y) { return cat === c.id && (nx && nx.no && no ? String(no) === String(nx.no) : x === who || y === who); };
    if (running && mine(d.catId, d.bout, d.aka && d.aka.name, d.shiro && d.shiro.name)) return { st: 'now' };
    var list = upNext(a), idx = -1;
    list.forEach(function (m, i) { if (idx < 0 && mine(m.catId, m.no, m.a, m.b)) idx = i; });
    if (idx < 0) return { st: 'later' };
    if (!running && idx === 0) return { st: 'now' };   // puslapyje ji rodoma kaip „Dabar“
    var before = idx + (running ? 1 : 0);
    return before <= 1 ? { st: 'next', before: 1 } : { st: 'queue', before: before };
  }
  // Dalyvio grupės su būsena; „kitas startas“ - arčiausiai esanti jo kova
  function personPlan(p) {
    var f = fol[followKey(p)], m = data ? catMap() : {};
    var cats = f ? f.cats : (p.cats || []).map(function (c) { return { id: c.id, name: c.name, drawn: true }; });
    var items = cats.map(function (c) {
      var x = m[c.id] || {}, fin = !!(c.finished || (x.id && catDone(x)));
      var pending = !fin && (!!c.next || !!(c.kata && c.kata.s === '') || !c.drawn || !f);
      var it = { c: c, x: x, fin: fin, pending: pending, q: null };
      if (pending && f && (c.next || c.kata)) it.q = queueInfo(Object.assign({}, c, { areaId: x.areaId || c.areaId }), p.n);
      it.rank = !pending ? 1e9 : !it.q || it.q.st === 'later' ? 100000 + toMin(x.start || c.start) : it.q.st === 'now' ? 0 : it.q.before;
      return it;
    });
    var best = items.filter(function (it) { return it.pending; }).sort(function (a, b) { return a.rank - b.rank; })[0] || null;
    items.sort(function (a, b) { return toMin(a.x.start || a.c.start) - toMin(b.x.start || b.c.start); });
    return { f: f, items: items, best: best };
  }
  var MEDALS = ['', 'g', 's', 'b'];
  function medalHtml(pl) { return '<span class="medal ' + MEDALS[pl] + '" title="' + pl + ' vieta">' + pl + '</span>'; }
  function boutHtml(c) {
    var nx = c.next;
    if (nx) return '<span class="gv-pc-bout">' + esc(nx.t) + (nx.no ? ' · kova ' + esc(nx.no) : '') + ' · <span class="' + (nx.aka ? 'aka-t' : 'shiro-t') + '">' + (nx.aka ? 'AKA' : 'SHIRO') + '</span> · ' +
      (nx.opp ? '<span>prieš</span> <b>' + esc(nx.opp) + '</b>' + (nx.oppc ? ' <small>' + esc(nx.oppc) + '</small>' : '') : '<span class="muted">priešininkas dar nežinomas</span>') + '</span>';
    if (c.kata) return '<span class="gv-pc-bout">' + esc(c.kata.t) + (c.kata.k ? ' · ' + esc(c.kata.k) : '') + '</span>';
    return '';
  }
  function nextHtml(plan) {
    var it = plan.best;
    if (!plan.f) return '<div class="gv-pc-next wait"><span class="gv-pc-big">Kraunama…</span></div>';
    if (!plan.items.length) return '<div class="gv-pc-next wait"><span class="gv-pc-big">Grupių nerasta</span><span class="gv-pc-where">Gal pasikeitė vardas ar klubas - surask dar kartą.</span></div>';
    if (!it) {
      var med = plan.items.filter(function (i) { return i.c.place; }).map(function (i) { return medalHtml(i.c.place); }).join('');
      return '<div class="gv-pc-next done"><span class="gv-pc-big">✓ Visi startai baigti ' + med + '</span></div>';
    }
    var c = it.c, x = it.x, q = it.q, big, cls;
    if (q && q.st === 'now') { big = '<span class="live-dot"></span> Dabar ant tatamio!'; cls = 'now'; }
    else if (q && q.st === 'next') { big = 'Ruoškis - tavo kova kita!'; cls = 'soon'; }
    else if (q && q.st === 'queue') { big = 'Kovų iki starto: ' + q.before; cls = q.before <= 3 ? 'soon' : 'later'; }
    else if (!c.drawn) { big = 'Grupė dar ruošiama' + (x.start ? ' · ~' + esc(x.start) : ''); cls = 'later'; }
    else if (x.cur || x.done) { big = 'Vėliau šioje grupėje'; cls = 'later'; }
    else { big = 'Pradžia ~' + esc(x.start || c.start || '?'); cls = 'later'; }
    return '<button type="button" class="gv-pc-next ' + cls + '" data-cat="' + esc(c.id) + '" data-title="' + esc(c.name) + '"><span class="gv-pc-big">' + big + '</span>' +
      '<span class="gv-pc-where"><b>' + esc(x.areaName || c.area || '') + '</b>' + (x.areaName || c.area ? ' · ' : '') + '<span class="disc d-' + esc(c.disc || x.disc) + '"></span>' + esc(c.name) + '</span>' + boutHtml(c) +
      (plan.items.length === 1 && lastRes(c) ? '<span class="gv-pc-last">' + lastRes(c) + '</span>' : '') + '</button>';
  }
  function lastRes(c) {
    var h = (c.hist || [])[(c.hist || []).length - 1];
    return h ? (h.won ? '✓ laimėjo prieš ' : '✗ pralaimėjo prieš ') + esc(h.opp || '?') + (h.s ? ' ' + esc(h.s) : '') : c.kata && c.kata.s ? 'Balai: ' + esc(c.kata.s) : '';
  }
  function catLine(it) {
    var c = it.c, x = it.x, st;
    if (c.place) st = medalHtml(c.place);
    else if (it.pending && c.next) st = '<span class="gv-st now">▶ <span>' + esc(c.next.t) + '</span></span>';
    else if (it.pending) st = x.id ? statusHtml(x) : '';
    else st = '<span class="gv-st ok">✓ ' + (it.fin ? 'baigta' : 'kovos baigtos') + '</span>';
    var last = lastRes(c);
    return '<li class="gv-crow nostar' + (x.cur ? ' cur' : '') + (it.fin ? ' done' : '') + '"><button type="button" class="gv-copen" data-cat="' + esc(c.id) + '" data-title="' + esc(c.name) + '">' +
      '<span class="gv-ctime">' + esc(x.start || c.start || '') + '</span><span class="gv-cname"><span class="disc d-' + esc(c.disc || x.disc) + '"></span>' + esc(c.name) +
      '<small>' + esc(x.areaName || c.area || '') + (last ? ' · ' + last : '') + '</small></span>' + st + '</button></li>';
  }
  // v2.18: keli dalyviai (tėvai - keli vaikai, treneris - visas klubas): kortelės surikiuotos - kieno kova arčiausiai, tas viršuje;
  // daugiau nei 2 - grupės suskleistos. „🔗 Siųsti sąrašą“ - tie patys dalyviai kitame telefone.
  var pcOpen = {};
  function planRank(pl) { return pl.best ? pl.best.rank : pl.f ? 2e9 : 1.5e9; }
  function renderMy() {
    var el = document.getElementById('gv-my'); if (!el) return;
    var my = myGet(), m = data ? catMap() : {};
    var hint = document.getElementById('gv-find-hint');
    if (hint) hint.hidden = !!(my.p.length || my.c.length);
    if (!my.p.length && !my.c.length) { setHtml(el, ''); return; }
    var ord = function (id) { return m[id] && m[id].order != null ? m[id].order : 1e9; };
    var stars = my.c.slice().sort(function (a, b) { return ord(a.id) - ord(b.id); });
    var many = my.p.length > 2;
    var list = my.p.map(function (p, i) { return { p: p, i: i, plan: personPlan(p) }; });
    list.sort(function (a, b) { return planRank(a.plan) - planRank(b.plan) || a.i - b.i; });
    var html = '<div class="gv-my"><div class="gv-my-h">⭐ Mano <span class="muted small">' + (my.p.length > 1 ? my.p.length + ' dalyv. · ' : '') + 'šiame telefone</span>' +
      (my.p.length ? '<button type="button" class="btn gv-my-share" data-plink title="Nuoroda šiam sąrašui: atidarius kitame telefone, bus sekami tie patys dalyviai">🔗 Siųsti sąrašą</button>' : '') + '</div>' +
      list.map(function (r) {
        var p = r.p, plan = r.plan, k = followKey(p), cats = plan.items.length > 1 || (plan.items.length && !plan.best) ? '<ul class="gv-clist gv-pc-cats">' + plan.items.map(catLine).join('') + '</ul>' : '';
        if (cats && many) {
          var med = plan.items.filter(function (it) { return it.c.place; }).map(function (it) { return medalHtml(it.c.place); }).join('');
          cats = '<details class="gv-pc-more" data-k="' + esc(k) + '"' + (pcOpen[k] ? ' open' : '') + '><summary>Grupės: ' + plan.items.length + ' ' + med + '</summary>' + cats + '</details>';
        }
        // Daug sekamų: baigęs - viena eilutė (vardas, medaliai, ✓), be didelio bloko
        var short = many && plan.f && plan.items.length && !plan.best;
        if (short && plan.items.length === 1) cats = '';   // viena grupė - medalis jau eilutėje
        var meds = short ? plan.items.filter(function (it) { return it.c.place; }).map(function (it) { return medalHtml(it.c.place); }).join('') : '';
        return '<article class="gv-pc' + (short ? ' short' : '') + '"><div class="gv-pc-h"><b>' + esc(p.n) + '</b>' + (p.c ? '<small>' + esc(p.c) + '</small>' : '') +
          (short ? '<span class="gv-pc-fin">' + meds + ' <span class="gv-st ok">✓ baigė</span></span>' : '') + '<span class="gv-pc-acts">' +
          '<button type="button" class="btn" data-unfollow="' + r.i + '" title="Nebesekti" aria-label="Nebesekti: ' + esc(p.n) + '">✕</button></span></div>' + (short ? '' : nextHtml(plan)) + cats + '</article>';
      }).join('') +
      (stars.length ? '<ul class="gv-clist gv-my-list">' + stars.map(function (s) {
        var x = m[s.id] || { id: s.id, name: s.name, disc: '', count: 0 };
        return '<li class="gv-crow' + (x.cur ? ' cur' : '') + (catDone(x) ? ' done' : '') + '">' +
          '<button type="button" class="gv-star on" data-star="' + esc(s.id) + '" data-title="' + esc(x.name) + '" aria-pressed="true" title="Išimti iš „Mano“" aria-label="Išimti iš „Mano“">★</button>' +
          '<button type="button" class="gv-copen" data-cat="' + esc(s.id) + '" data-title="' + esc(x.name) + '"><span class="gv-ctime">' + esc(x.start || '') + '</span>' +
          '<span class="gv-cname"><span class="disc d-' + esc(x.disc) + '"></span>' + esc(x.name) + '<small>' + esc(x.areaName || '') + '</small></span>' + statusHtml(x) + '</button></li>';
      }).join('') + '</ul>' : '') + '</div>';
    setHtml(el, html);
  }
  var myBox = document.getElementById('gv-my');
  if (myBox) myBox.addEventListener('toggle', function (e) { var d = e.target; if (d.dataset && d.dataset.k) pcOpen[d.dataset.k] = d.open; }, true);
  // Nuoroda sekamų sąrašui (#d=[["Vardas P.","Klubas"],…]): atidarius - tie dalyviai atsiranda „Mano“ (šiame telefone)
  function hashFollow() {
    var m = /(?:^#|&)d=([^&]+)/.exec(location.hash || ''), v = '', list = [];
    try { v = m ? decodeURIComponent(m[1]) : ''; } catch (e) { v = ''; }
    if (!v) return;
    try { list = v.charAt(0) === '[' ? JSON.parse(v) : [[v.slice(0, v.lastIndexOf('|') >= 0 ? v.lastIndexOf('|') : v.length), v.lastIndexOf('|') >= 0 ? v.slice(v.lastIndexOf('|') + 1) : '']]; } catch (e) { list = []; }
    var my = myGet(), added = false;
    (Array.isArray(list) ? list : []).slice(0, MAXF).forEach(function (w) {
      var p = { n: String((w && w[0]) || ''), c: String((w && w[1]) || ''), cats: [] };
      if (p.n && my.p.length < MAXF && !my.p.some(function (x) { return followKey(x) === followKey(p); })) { my.p.push(p); added = true; }
    });
    if (added) mySet(my);
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    var box = document.getElementById('gv-my');
    if (box) box.scrollIntoView({ block: 'start' });
  }
  function shareLink(btn, url, title) {
    var mark = btn.textContent;
    var ok = function () { btn.textContent = '✓ Nukopijuota'; setTimeout(function () { btn.textContent = mark; }, 1800); };
    if (navigator.share && window.matchMedia && matchMedia('(pointer: coarse)').matches) { navigator.share({ title: title || '', url: url }).catch(function () {}); return; }
    var old = function () { var i = document.createElement('textarea'); i.value = url; i.style.position = 'fixed'; i.style.opacity = '0'; document.body.appendChild(i); i.select(); try { document.execCommand('copy'); ok(); } catch (e) {} i.remove(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, old); else old();
  }
  document.addEventListener('click', function (e) {
    var s = e.target.closest('[data-star]');
    if (s) {
      var my = myGet(), id = s.dataset.star, had = my.c.some(function (c) { return c.id === id; });
      my.c = had ? my.c.filter(function (c) { return c.id !== id; }) : my.c.concat([{ id: id, name: s.dataset.title || '' }]);
      mySet(my);
      return;
    }
    var u = e.target.closest('[data-unfollow]');
    if (u) { var my2 = myGet(); my2.p.splice(+u.dataset.unfollow, 1); mySet(my2); return; }
    var l = e.target.closest('[data-plink]');
    if (l) {
      var ps = myGet().p.map(function (p) { return [p.n, p.c || '']; });
      if (ps.length) shareLink(l, location.href.split('#')[0] + '#d=' + encodeURIComponent(JSON.stringify(ps)), (data && data.title) || '');
    }
  });

  // ---------- Grupės atidarymas: kovos pagal ratus ir vietos ----------
  // v2.17 (Denis, kaip kumitetechnology): grupė atsidaro per visą ekraną (telefone) / didelis langas (kompiuteryje), adresas #g=<id>
  // (nuorodą galima nusiųsti, „atgal“ uždaro), pakyla, olimpinė lentelė - medis su linijomis ir kovų numeriais, mastelis − / + / ⤢.
  var sheet = document.createElement('div'), openCat = null, sheetTimer = null, pushed = false, lastBody = '';
  sheet.className = 'gv-sheet'; sheet.hidden = true; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true');
  document.body.appendChild(sheet);
  // v2.13: 🎬 - baigtos kovos YouTube įrašas nuo jos pradžios (tik youtu.be nuorodos)
  function vidA(v) { return /^https:\/\/youtu\.be\/[A-Za-z0-9_-]{11}\?t=\d+$/.test(v || '') ? '<a class="gv-mv" href="' + esc(v) + '" target="_blank" rel="noopener" title="Kovos įrašas YouTube" aria-label="Kovos įrašas YouTube">🎬</a>' : ''; }
  var MEDAL = ['', 'g', 's', 'b'];
  function placesHtml(pl) { return '<div class="gv-places">' + pl.map(function (p) { return '<div class="rp"><span class="medal ' + MEDAL[p.p] + '">' + p.p + '</span><span>' + esc(p.n) + ' <span class="club">' + esc(p.c) + '</span></span></div>'; }).join('') + '</div>'; }
  // Pakyla: 2 - 1 - 3 (dvi bronzos - abi ant trečios pakopos); be nugalėtojo - paprastas sąrašas
  function podiumHtml(pl) {
    var by = { 1: [], 2: [], 3: [] };
    pl.forEach(function (p) { if (by[p.p]) by[p.p].push(p); });
    if (!by[1].length) return placesHtml(pl);
    var col = function (k) {
      return '<div class="pd pd' + k + '"><div class="pd-who">' + (by[k].length ? by[k].map(function (p) { return '<div class="pd-n"><b>' + esc(p.n) + '</b><small>' + esc(p.c) + '</small></div>'; }).join('') : '<div class="pd-n muted">–</div>') +
        '</div><div class="pd-step"><span class="medal ' + MEDAL[k] + '">' + k + '</span></div></div>';
    };
    return '<div class="gv-podium" aria-label="Prizininkai">' + col(2) + col(1) + col(3) + '</div>';
  }
  function bracketHtml(b) {
      var html = '';
      if (b.places && b.places.length) html += podiumHtml(b.places);
      if (b.people) html += '<p class="muted small">Lentelė dar nesudaryta. Dalyviai:</p><ul class="gv-people">' + b.people.map(function (p) { return '<li>' + esc(p.n) + ' <span class="muted">' + esc(p.c) + '</span></li>'; }).join('') + '</ul>';
      (b.groups || []).forEach(function (g) {
        html += '<h3>' + esc(g.t) + '</h3>';
        // Kata balais: lentelė (eilės tvarka kaip santraukoje), kata ir balai
        if (g.score) html += '<div class="gv-stable-w"><table class="gv-stable"><thead><tr><th class="num">#</th><th>Dalyvis</th><th>Kata</th><th class="num">Balai</th></tr></thead><tbody>' +
          g.rows.map(function (r, k) { return '<tr' + (r.s ? '' : ' class="wait"') + '><td class="num">' + (k + 1) + '</td><td><b>' + esc(r.n) + '</b> <small class="muted">' + esc(r.c) + '</small></td><td>' + esc(r.k || '') + '</td><td class="num"><b>' + esc(r.s || '–') + '</b>' + vidA(r.v) + '</td></tr>'; }).join('') +
          '</tbody></table></div>';
        else html += '<div class="gv-matches">' + g.matches.map(function (m) {
          return '<div class="gv-m' + (m.w ? ' done' : '') + '"><span class="gv-mno">' + esc(m.no) + '</span>' +
            '<span class="gv-mp' + (m.w === 'a' ? ' won' : '') + '"><b class="aka-t">' + esc(m.a || '…') + '</b> <small>' + esc(m.ac) + '</small></span>' +
            '<span class="gv-ms">' + esc(m.s || (m.w ? '–' : 'vs')) + vidA(m.v) + '</span>' +
            '<span class="gv-mp' + (m.w === 'b' ? ' won' : '') + '"><b>' + esc(m.b || '…') + '</b> <small>' + esc(m.bc) + '</small></span></div>';
        }).join('') + '</div>';
      });
      return html;
  }
  // Senesnė santrauka (be kovų vietų rate) - stulpeliai be linijų, kaip iki v2.17
  function colsHtml(rounds) {
    var side = function (m, k) { var won = m.w === k; return '<div class="tk-p ' + (k === 'a' ? 'aka' : 'shiro') + (won ? ' won' : m.w ? ' lost' : '') + '"><b>' + esc(m[k] || '…') + '</b><small>' + esc(m[k + 'c']) + '</small>' + (won ? '<i>✓</i>' : '') + '</div>'; };
    return '<div class="tk-tree">' + rounds.map(function (g, i) {
      return '<div class="tk-col' + (i === rounds.length - 1 ? ' last' : '') + '"><h4>' + esc(g.t) + '</h4><div class="tk-col-body">' + g.matches.map(function (m) {
        return '<div class="tk-m' + (m.w ? ' done' : '') + '"><span class="tk-no">' + esc(m.no) + (m.s ? ' · ' + esc(m.s) : '') + vidA(m.v) + '</span>' + side(m, 'a') + side(m, 'b') + '</div>';
      }).join('') + '</div></div>';
    }).join('') + '</div>';
  }
  // ---------- Medis su linijomis ----------
  var ZL = [0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.15, 1.3], zoom = 1;
  try { zoom = +localStorage.getItem('gv-zoom') || 1; } catch (e) {}
  if (ZL.indexOf(zoom) < 0) zoom = 1;
  function splitScore(s) { var m = /^\s*(\d+(?:[.,]\d+)?)\s*[:–-]\s*(\d+(?:[.,]\d+)?)\s*$/.exec(s || ''); return m ? [m[1], m[2]] : null; }
  function treeSvgHtml(rounds, champ) {
    var R = 0;
    rounds.forEach(function (g) { R = Math.max(R, g.round + 1); });
    // Kovų vietos rate: i iš santraukos; senesnėje santraukoje - tik kai ratas pilnas (be laisvų ratų)
    var cols = [];
    for (var r = 0; r < R; r++) {
      var g = rounds.filter(function (x) { return x.round === r; })[0], n = Math.pow(2, R - 1 - r), slot = [];
      for (var s = 0; s < n; s++) slot.push(null);
      if (g) {
        for (var k = 0; k < g.matches.length; k++) {
          var m = g.matches[k], i = m.i !== undefined ? +m.i : (g.matches.length === n ? k : -1);
          if (!(i >= 0 && i < n)) return '';
          slot[i] = m;
        }
      } else if (r > 0) return '';
      cols.push({ t: g ? g.t : '', slot: slot });
    }
    var narrow = window.matchMedia && matchMedia('(max-width: 600px)').matches;
    var W = narrow ? 172 : 220, CW = narrow ? 150 : 180, GAP = narrow ? 40 : 50, RH = 36, MH = 2 * RH + 1, P = MH + 18, HH = 30;
    var hc = {};
    function h(r, i) {
      var key = r + ':' + i; if (hc[key] !== undefined) return hc[key];
      var v;
      if (r === 0) v = cols[0].slot[i] ? P : 0;
      else { var a = h(r - 1, 2 * i), b = h(r - 1, 2 * i + 1); v = !a && !b ? P : (a || P / 2) + (b || P / 2); }
      return (hc[key] = v);
    }
    var pos = {};
    function place(r, i, y) {
      var c;
      if (r === 0) c = y + P / 2;
      else {
        var a = h(r - 1, 2 * i), b = h(r - 1, 2 * i + 1);
        if (!a && !b) c = y + P / 2;
        else {
          var ca = a ? place(r - 1, 2 * i, y) : y + P / 4;
          var cb = b ? place(r - 1, 2 * i + 1, y + (a || P / 2)) : y + (a || P / 2) + P / 4;
          c = (ca + cb) / 2;
        }
      }
      pos[r + ':' + i] = c + HH;
      return c;
    }
    var TH = h(R - 1, 0) + HH;
    place(R - 1, 0, 0);
    var X = function (r) { return r * (W + GAP) + 14; }, TW = X(R) + CW + 6;
    var lines = '', boxes = '', heads = '';
    cols.forEach(function (col, r) {
      heads += '<div class="bt-h" style="left:' + X(r) + 'px;width:' + W + 'px">' + esc(col.t) + '</div>';
      col.slot.forEach(function (m, i) {
        if (!m) return;
        var c = pos[r + ':' + i], top = Math.round(c - MH / 2), sc = splitScore(m.s);
        // Linijos iš ankstesnio rato kovų į šios kovos numerį
        if (r > 0) [2 * i, 2 * i + 1].forEach(function (ci) {
          if (!cols[r - 1].slot[ci]) return;
          var cy = pos[(r - 1) + ':' + ci], xm = X(r) - GAP / 2;
          lines += '<path class="' + (cols[r - 1].slot[ci].w ? 'on' : '') + '" d="M' + (X(r - 1) + W) + ' ' + cy + 'H' + xm + 'V' + c + 'H' + X(r) + '"/>';
        });
        var row = function (k) {
          var won = m.w === k, who = m[k];
          return '<div class="bt-p ' + (k === 'a' ? 'aka' : 'shiro') + (won ? ' won' : m.w ? ' lost' : '') + (who ? '' : ' tbd') + '">' +
            '<span class="bt-n"><b>' + esc(who || '…') + '</b>' + (m[k + 'c'] ? '<small>' + esc(m[k + 'c']) + '</small>' : '') + '</span>' +
            '<span class="bt-s">' + (sc ? esc(sc[k === 'a' ? 0 : 1]) : won ? '✓' : '') + '</span></div>';
        };
        boxes += '<div class="bt-m' + (m.w ? ' done' : '') + '" style="left:' + X(r) + 'px;top:' + top + 'px;width:' + W + 'px;height:' + MH + 'px" title="' + esc(m.t || '') + '">' +
          row('a') + row('b') + (m.s && !sc ? '<span class="bt-sx">' + esc(m.s) + '</span>' : '') + (m.v ? '<span class="bt-vid">' + vidA(m.v) + '</span>' : '') + '</div>' +
          '<span class="bt-no' + (m.w ? ' on' : '') + '" style="left:' + (X(r) - 13) + 'px;top:' + (c - 11) + 'px">' + esc(m.no) + '</span>';
      });
    });
    // Nugalėtojas - langelis po finalo
    var fc = pos[(R - 1) + ':0'], fin = cols[R - 1].slot[0];
    lines += '<path class="' + (fin && fin.w ? 'on' : '') + '" d="M' + (X(R - 1) + W) + ' ' + fc + 'H' + X(R) + '"/>';
    boxes += '<div class="bt-champ' + (champ ? ' on' : '') + '" style="left:' + X(R) + 'px;top:' + Math.round(fc - 26) + 'px;width:' + CW + 'px">' +
      (champ ? '<span class="bt-cup" aria-hidden="true">🏆</span><span class="bt-n"><b>' + esc(champ.n) + '</b><small>' + esc(champ.c) + '</small></span>' : '<span class="muted">Nugalėtojas</span>') + '</div>';
    heads += '<div class="bt-h" style="left:' + X(R) + 'px;width:' + CW + 'px">🏆</div>';
    return '<div class="bt"><div class="bt-bar"><span class="bt-legend"><i class="lg aka"></i><span>AKA</span><i class="lg shiro"></i><span>SHIRO</span><span class="bt-no lg-no">7</span><span>kovos numeris</span></span>' +
      '<span class="bt-zoom"><button type="button" class="btn" data-zoom="-" title="Mažinti" aria-label="Mažinti">−</button><span class="bt-zv">' + Math.round(zoom * 100) + '%</span>' +
      '<button type="button" class="btn" data-zoom="+" title="Didinti" aria-label="Didinti">+</button><button type="button" class="btn" data-zoom="fit" title="Visa lentelė ekrane" aria-label="Visa lentelė ekrane">⤢</button></span></div>' +
      '<div class="bt-wrap"><div class="bt-canvas" style="width:' + TW + 'px;height:' + (TH + 8) + 'px;zoom:' + zoom + '">' + heads +
      '<svg class="bt-lines" width="' + TW + '" height="' + (TH + 8) + '" aria-hidden="true">' + lines + '</svg>' + boxes + '</div></div></div>';
  }
  // Atkrintamosios: medis su linijomis; paguoda, kova dėl 3 vietos, ratų sistema ir kata balais - sąrašu
  function treeHtml(b) {
    var rounds = (b.groups || []).filter(function (g) { return g.round !== undefined && g.matches; });
    if (!rounds.length) return bracketHtml(b);
    var champ = (b.places || []).filter(function (p) { return p.p === 1; })[0] || null;
    var tree = treeSvgHtml(rounds, champ) || colsHtml(rounds);
    return (b.places && b.places.length ? podiumHtml(b.places) : '') + tree + bracketHtml({ groups: (b.groups || []).filter(function (g) { return g.round === undefined; }) });
  }
  // Kūnas atnaujinamas kas 10 s - tik kai pasikeitė; lango ir lentelės slinktis išlieka
  function setBody(html) {
    var body = sheet.querySelector('.gv-sheet-body'); if (!body || html === lastBody) return;
    var card = sheet.querySelector('.gv-sheet-card'), st = card ? card.scrollTop : 0;
    var wraps = [].map.call(body.querySelectorAll('.bt-wrap'), function (w) { return [w.scrollLeft, w.scrollTop]; });
    lastBody = html; body.innerHTML = html;
    if (card) card.scrollTop = st;
    body.querySelectorAll('.bt-wrap').forEach(function (w, k) { if (wraps[k]) { w.scrollLeft = wraps[k][0]; w.scrollTop = wraps[k][1]; } });
  }
  function loadCat(id) {
    if (String(id).indexOf('grp:') === 0) { loadGroup(id.slice(4)); return; }
    fetch(CFG.json + '&cat=' + encodeURIComponent(id), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
      if (openCat !== id) return;
      var b = d.bracket;
      if (!b) { setBody('<p class="muted">Grupės duomenų dar nėra.</p>'); return; }
      var x = data ? catMap()[id] : null;
      if (x) { var t = sheet.querySelector('.gv-sheet-t'); if (t && !t.dataset.named) { t.dataset.named = '1'; t.innerHTML = '<span class="disc d-' + esc(x.disc) + '"></span>' + esc(x.name); } }
      setBody('<div class="gv-cv-meta">' + (b.sys ? '<span>' + esc(b.sys) + '</span>' : '') + '<span>' + b.count + ' dalyv.</span>' +
        (x && x.areaName ? '<span>' + esc(x.areaName) + (x.start ? ' · ~' + esc(x.start) : '') + '</span>' : '') + (x ? statusHtml(x) : '') + '</div>' + treeHtml(b));
    }).catch(function () {});
  }
  // Tinklai: visa amžiaus grupė - visos jos rungtys (kas su kuo kovoja)
  function loadGroup(key) {
    fetch(CFG.json + '&group=' + encodeURIComponent(key), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
      if (openCat !== 'grp:' + key) return;
      var cats = d.cats || [];
      setBody(cats.length ? cats.map(function (b) {
        return '<section class="panel tk-cat"><div class="tk-cat-head"><span class="disc d-' + esc(b.disc) + '"></span><b>' + esc(b.name) + '</b><span class="muted small">' + (b.tatami ? esc(b.tatami) + ' · ' : '') + esc(b.sys) + ' · ' + b.count + ' dalyv.</span></div>' + treeHtml(b) + '</section>';
      }).join('') : '<p class="muted">Grupės duomenų dar nėra.</p>');
    }).catch(function () {});
  }
  function hashCat() { var m = /(?:^#|&)g=([^&]+)/.exec(location.hash || ''); try { return m ? decodeURIComponent(m[1]) : ''; } catch (e) { return ''; } }
  function openSheet(id, title, fromNav) {
    var x = data ? catMap()[id] : null;
    title = title || (x && x.name) || '';
    openCat = id; lastBody = '';
    sheet.innerHTML = '<div class="gv-sheet-card"><div class="gv-sheet-top"><b class="gv-sheet-t"' + (x ? ' data-named="1"' : '') + '>' + (x ? '<span class="disc d-' + esc(x.disc) + '"></span>' : '') + esc(title) + '</b>' +
      '<span class="gv-sheet-acts"><button type="button" class="btn" data-share title="Nuoroda į šią grupę" aria-label="Nuoroda į šią grupę">🔗</button>' +
      '<button type="button" class="btn" data-close title="Uždaryti" aria-label="Uždaryti">✕</button></span></div><div class="gv-sheet-body"><p class="muted">Kraunama…</p></div></div>';
    sheet.hidden = false; document.body.style.overflow = 'hidden';
    if (!fromNav && String(id).indexOf('grp:') !== 0) { try { history.pushState({ gvCat: id }, '', '#g=' + encodeURIComponent(id)); pushed = true; } catch (e) {} }
    loadCat(id);
    clearInterval(sheetTimer); sheetTimer = setInterval(function () { if (openCat) loadCat(openCat); }, 10000);
  }
  function closeSheet(fromNav) {
    if (!openCat) return;
    openCat = null; sheet.hidden = true; document.body.style.overflow = ''; clearInterval(sheetTimer);
    if (!fromNav && hashCat()) {
      if (pushed) history.back();
      else try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    }
    pushed = false;
  }
  window.addEventListener('popstate', function () {
    var id = hashCat();
    if (id && id !== openCat) openSheet(id, '', true);
    else if (!id && openCat) closeSheet(true);
  });
  function shareCat(btn) {
    var url = location.href.split('#')[0] + '#g=' + encodeURIComponent(openCat);
    var ok = function () { btn.textContent = '✓'; btn.title = 'Nuoroda nukopijuota'; setTimeout(function () { btn.textContent = '🔗'; btn.title = 'Nuoroda į šią grupę'; }, 1800); };
    if (navigator.share && window.matchMedia && matchMedia('(pointer: coarse)').matches) { navigator.share({ title: (sheet.querySelector('.gv-sheet-t') || {}).textContent || '', url: url }).catch(function () {}); return; }
    var old = function () { var i = document.createElement('textarea'); i.value = url; i.style.position = 'fixed'; i.style.opacity = '0'; sheet.appendChild(i); i.select(); try { document.execCommand('copy'); ok(); } catch (e) {} i.remove(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, old); else old();
  }
  function setZoom(b) {
    var v = b.dataset.zoom, i = ZL.indexOf(zoom); if (i < 0) i = ZL.indexOf(1);
    if (v === '+') zoom = ZL[Math.min(ZL.length - 1, i + 1)];
    else if (v === '-') zoom = ZL[Math.max(0, i - 1)];
    else {
      var wrap = b.closest('.bt').querySelector('.bt-wrap'), cv = wrap && wrap.querySelector('.bt-canvas');
      if (cv) { var f = (wrap.clientWidth - 4) / parseFloat(cv.style.width); zoom = ZL.filter(function (z) { return z <= f; }).pop() || ZL[0]; if (f >= 1) zoom = 1; }
    }
    sheet.querySelectorAll('.bt-canvas').forEach(function (c) { c.style.zoom = zoom; });
    sheet.querySelectorAll('.bt-zv').forEach(function (s) { s.textContent = Math.round(zoom * 100) + '%'; });
    try { localStorage.setItem('gv-zoom', String(zoom)); } catch (e) {}
  }
  sheet.addEventListener('click', function (e) {
    if (e.target === sheet || e.target.closest('[data-close]')) { closeSheet(); return; }
    var s = e.target.closest('[data-share]'); if (s) { shareCat(s); return; }
    var z = e.target.closest('[data-zoom]'); if (z) setZoom(z);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && openCat) closeSheet(); });
  // Grupė atidaroma iš tatamių sąrašo, „Kategorijos“, „Rezultatai“ ir „Mano“
  document.addEventListener('click', function (e) {
    if (CFG.screen || CFG.bar || sheet.contains(e.target)) return;
    var b = e.target.closest('[data-cat]'); if (!b || !b.closest('.gv-main')) return;
    openSheet(b.dataset.cat, b.dataset.title);
  });

  // ---------- „Rask save“: dalyvio grupės, tatamis ir laikas ----------
  // v2.17: prie rasto dalyvio „☆ Sekti“ - jo grupės atsiduria „Mano“ sąraše (šiame telefone), su tatamiu, laiku ir vieta
  var fq = document.getElementById('gv-q'), fbox = document.getElementById('gv-found'), fTimer = null, fSeq = 0, found = [];
  function followBtn(f, i) {
    var on = isFollowed({ n: f.name, c: f.club });
    return '<button type="button" class="gv-follow' + (on ? ' on' : '') + '" data-follow="' + i + '" aria-pressed="' + on + '">' + (on ? '★ Sekama' : '☆ Sekti') + '</button>';
  }
  // v2.18: „☆ Sekti visus“ - visi rasti (pvz. visas klubas treneriui); jau visi sekami - „★ Nebesekti visų“
  function allBtn() {
    var all = found.length && found.every(function (f) { return isFollowed({ n: f.name, c: f.club }); });
    return '<button type="button" class="gv-follow gv-follow-all' + (all ? ' on' : '') + '" data-follow-all aria-pressed="' + all + '">' + (all ? '★ Nebesekti visų (' + found.length + ')' : '☆ Sekti visus (' + found.length + ')') + '</button>';
  }
  function markFollowed() {
    if (!fbox) return;
    fbox.querySelectorAll('[data-follow]').forEach(function (b) { var f = found[+b.dataset.follow]; if (f) b.outerHTML = followBtn(f, +b.dataset.follow); });
    var ab = fbox.querySelector('[data-follow-all]'); if (ab) ab.outerHTML = allBtn();
  }
  if (fq) {
    fbox.addEventListener('click', function (e) {
      if (e.target.closest('[data-follow-all]')) {
        var my0 = myGet(), all = found.every(function (f) { return isFollowed({ n: f.name, c: f.club }); });
        found.forEach(function (f) {
          var p0 = { n: f.name, c: f.club, cats: f.cats.map(function (c) { return { id: c.id, name: c.name }; }) }, had = my0.p.some(function (x) { return followKey(x) === followKey(p0); });
          if (all) my0.p = my0.p.filter(function (x) { return followKey(x) !== followKey(p0); });
          else if (!had && my0.p.length < MAXF) my0.p.push(p0);
        });
        mySet(my0);
        return;
      }
      var b = e.target.closest('[data-follow]'); if (!b) return;
      var f = found[+b.dataset.follow]; if (!f) return;
      var my = myGet(), p = { n: f.name, c: f.club, cats: f.cats.map(function (c) { return { id: c.id, name: c.name }; }) };
      my.p = isFollowed(p) ? my.p.filter(function (x) { return followKey(x) !== followKey(p); }) : my.p.length < MAXF ? my.p.concat([p]) : my.p;
      mySet(my);
    });
    fq.addEventListener('input', function () {
      clearTimeout(fTimer);
      var q = fq.value.trim();
      if (q.length < 2) { fbox.innerHTML = ''; return; }
      fTimer = setTimeout(function () {
        var my = ++fSeq;
        fetch(CFG.json + '&find=' + encodeURIComponent(q), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
          if (my !== fSeq) return;
          var list = found = d.found || [];
          fbox.innerHTML = list.length ? (list.length > 1 ? '<div class="gv-found-all">' + allBtn() + '</div>' : '') + '<ul class="gv-found">' + list.map(function (f, i) {
            return '<li><div class="gf-who"><span><b>' + esc(f.name) + '</b> <span class="muted small">' + esc(f.club) + '</span></span>' + followBtn(f, i) + '</div>' + f.cats.map(function (c) {
              return '<button type="button" class="gf-cat" data-cat="' + esc(c.id) + '" data-title="' + esc(c.name) + '"><span class="disc d-' + esc(c.disc) + '"></span>' + esc(c.name) +
                '<span class="gf-where">' + (c.finished ? '✓ baigta' : (c.area ? esc(c.area) : '') + (c.start ? ' · ~' + esc(c.start) : '')) + '</span></button>';
            }).join('') + '</li>';
          }).join('') + '</ul>' : '<p class="muted small">Nerasta. Patikrinkite vardą ar pavardę.</p>';
        }).catch(function () {});
      }, 250);
    });
  }

  // 📹 Tatamių vaizdas (telefonas ar YouTube Live) su kovos rezultatu ant vaizdo. Vaizdas kuriamas vieną kartą (kitaip persikrautų kas kelias sekundes),
  // atnaujinama tik juosta su vardais, balais ir laiku.
  var vidBox = null;
  // Kovos juosta ant vaizdo: kategorija, vardai, balai, laikas, laimėtojas (žiūrovų vaizde ir OBS juostoje)
  function ovlHtml(areaId) {
    var pick = liveFor(areaId), d = pick && pick.d;
    if (d && d.mode === 'score') return '<span class="ov-cat">' + esc(d.cat) + '</span><span class="ov-n aka">' + esc(d.aka.name) + '</span><b class="ov-s">' + esc(d.perf && d.perf.total != null ? d.perf.total : '–') + '</b>';
    if (!d) return '';
    var left = timeLeft(pick), sa = d.mode === 'score2' ? (d.parts.a.tk != null && d.parts.a.tp != null ? (d.parts.a.tk + d.parts.a.tp).toFixed(1) : '–') : d.sa,
      sb = d.mode === 'score2' ? (d.parts.b.tk != null && d.parts.b.tp != null ? (d.parts.b.tk + d.parts.b.tp).toFixed(1) : '–') : d.sb;
    return '<span class="ov-cat">' + esc(d.cat) + (d.bout ? ' · ' + esc(d.bout) : '') + '</span><span class="ov-n aka">' + esc(d.aka.name) + '</span><b class="ov-s aka">' + esc(sa) + '</b>' +
      (left !== null && d.mode !== 'score2' ? '<span class="ov-t" data-timer="' + areaId + '">' + fmt(left, d.timer && d.timer.up) + '</span>' : '<span class="ov-t">:</span>') +
      '<b class="ov-s shiro">' + esc(sb) + '</b><span class="ov-n shiro">' + esc(d.shiro.name) + '</span>' + (d.winner ? '<span class="ov-win">🏆 ' + esc(d.winner === 'a' ? d.aka.name : d.shiro.name) + '</span>' : '');
  }
  // v2.12 (Denis): kovos skydelis neatidarytas (pvz. kata vėliavėlėmis) - ant vaizdo rodoma, kas kovoja dabar pagal tvarkaraštį
  function nowOvl(a) {
    var m = a && nowPair(a);
    if (!m) return '';
    return '<span class="ov-cat">' + esc(m.cat) + ' · ' + (m.no ? m.no + ' · ' : '') + esc(m.title) + '</span><span class="ov-n aka">' + esc(m.a) + '</span>' +
      (m.b ? '<span class="ov-t">prieš</span><span class="ov-n shiro">' + esc(m.b) + '</span>' : '');
  }
  // Juosta (?juosta=1&tatami=N, v1.99): Transliacijos puslapio peržiūroje ant telefono vaizdo, fonas permatomas.
  // Vyksta kova - vardai, balai, laikas; kovos skydelis neatidarytas - kas kovoja dabar; kovų nėra - varžybų ir tatamio pavadinimas.
  function barName() {
    var a = ((data && data.areas) || []).filter(function (x) { return String(x.id) === String(CFG.area); })[0];
    return a ? a.name : 'Tatamis ' + CFG.area;
  }
  function renderBar() {
    var live = ovlHtml(CFG.area) || nowOvl(area(CFG.area)), html;
    html = live || ('<span class="ov-cat">' + esc((data && data.title) || CFG.title) + '</span><span class="ov-n">' + esc(barName()) + '</span>');
    html = '<div class="gv-ovl gv-bar' + (live ? '' : ' idle') + '">' + html + '</div>';
    if (root.dataset.h !== html) { root.dataset.h = html; root.innerHTML = html; }
  }
  // ⛶ Per visą ekraną (Denis, v2.12): visas kadras su juosta; telefone - gulsčiai, jei naršyklė leidžia.
  // Be Fullscreen API (iPhone) - per visą naršyklės langą (klasė gv-full).
  function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function setFull(fr, on) {
    fr.classList.toggle('gv-full', on);
    document.body.classList.toggle('gv-full-on', !!document.querySelector('.gv-vid-frame.gv-full'));
    var b = fr.querySelector('[data-full]');
    if (b) { b.textContent = on ? '⤡' : '⛶'; b.title = on ? 'Mažesnis vaizdas' : 'Per visą ekraną'; b.setAttribute('aria-label', b.title); }
  }
  function toggleFull(fr) {
    if (fr.classList.contains('gv-full')) {
      if (fsEl()) try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (x) {}
      setFull(fr, false);
      return;
    }
    setFull(fr, true);
    var req = fr.requestFullscreen || fr.webkitRequestFullscreen;
    if (!req) return;
    var lock = function () { try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {}); } catch (x) {} };
    try { var pr = req.call(fr); if (pr && pr.then) pr.then(lock, function () {}); else lock(); } catch (x) {}
  }
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) {
    document.addEventListener(ev, function () {
      if (fsEl()) return;   // išėjus iš viso ekrano (atgal, Esc) - ir iš viso lango
      document.querySelectorAll('.gv-vid-frame.gv-full').forEach(function (f) { setFull(f, false); });
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !fsEl()) document.querySelectorAll('.gv-vid-frame.gv-full').forEach(function (f) { setFull(f, false); });
  });
  function renderVideos() {
    var areas = ((data && data.areas) || []).filter(function (a) { return a.cam || a.video; });
    // v2.07: tatamiai su telefonu, kurių dar nėra santraukoje (naujos varžybos)
    ((data && data.cams) || []).forEach(function (c) { if (!areas.some(function (a) { return String(a.id) === String(c.id); })) areas.push(c); });
    if (!vidBox) {
      if (!areas.length) return;
      vidBox = document.createElement('section'); vidBox.className = 'gv-vids'; vidBox.id = 'gv-vids';
      root.parentNode.insertBefore(vidBox, root);
      // v1.99: telefono vaizdas įjungiamas paspaudus - kad žiūrovų telefonai be reikalo nenaudotų interneto
      vidBox.addEventListener('click', function (e) {
        var fb = e.target.closest('[data-full]');
        if (fb) { toggleFull(fb.closest('.gv-vid-frame')); return; }
        var w = e.target.closest('[data-watch]'), x = e.target.closest('[data-unwatch]'), card = (w || x) && (w || x).closest('[data-vid]');
        if (!card) return;
        var fr = card.querySelector('.gv-vid-frame');
        if (w) {
          var f = document.createElement('iframe'); f.src = card.dataset.src; f.title = card.dataset.name || ''; f.setAttribute('allow', 'autoplay; fullscreen'); f.setAttribute('allowfullscreen', '');
          fr.insertBefore(f, fr.firstChild); w.hidden = true; fr.querySelector('[data-unwatch]').hidden = false; fr.querySelector('[data-full]').hidden = false;
        } else {
          if (fr.classList.contains('gv-full')) toggleFull(fr);
          var old = fr.querySelector('iframe'); if (old) old.remove();
          fr.querySelector('[data-watch]').hidden = false; x.hidden = true; fr.querySelector('[data-full]').hidden = true;
        }
      });
    }
    var keep = {};
    areas.forEach(function (a) {
      keep[a.id] = true;
      var src = a.cam || a.video, card = vidBox.querySelector('[data-vid="' + a.id + '"]');
      if (!card || card.dataset.src !== src) {
        if (card) card.remove();
        card = document.createElement('div'); card.className = 'gv-vid'; card.dataset.vid = a.id; card.dataset.src = src; card.dataset.name = a.name;
        card.innerHTML = a.cam
          ? '<div class="gv-vid-h">📹 ' + esc(a.name) + '</div><div class="gv-vid-frame gv-cam"><button type="button" class="gv-watch" data-watch="1">▶ Žiūrėti gyvai</button>' +
            '<button type="button" class="gv-full-btn" data-full="1" hidden title="Per visą ekraną" aria-label="Per visą ekraną">⛶</button><button type="button" class="gv-unwatch" data-unwatch="1" hidden aria-label="Uždaryti vaizdą">✕</button><div class="gv-ovl" hidden></div></div>'
          : '<div class="gv-vid-h">📹 ' + esc(a.name) + '</div><div class="gv-vid-frame"><iframe src="' + esc(a.video) + '" title="' + esc(a.name) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>' +
            '<button type="button" class="gv-full-btn" data-full="1" title="Per visą ekraną" aria-label="Per visą ekraną">⛶</button><div class="gv-ovl" hidden></div></div>';
        vidBox.appendChild(card);
      }
      var ov = card.querySelector('.gv-ovl'), html = ovlHtml(a.id) || nowOvl(area(a.id));
      if (ov.dataset.h !== html) { ov.dataset.h = html; ov.innerHTML = html; ov.hidden = !html; }
    });
    vidBox.querySelectorAll('[data-vid]').forEach(function (c) { if (!keep[c.dataset.vid]) c.remove(); });
    vidBox.hidden = !areas.length;
  }
  var hashDone = false;
  function render() {
    if (!data && !Object.keys(local).length) return;
    if (CFG.bar) renderBar(); else if (CFG.screen) renderScreen();
    else {
      renderViewer(); renderVideos();
      // v2.17: atidaryta su #g=<grupė> (nusiųsta nuoroda) - grupė atsidaro iš karto
      if (!hashDone && data) { hashDone = true; var h0 = hashCat(); if (h0) openSheet(h0, '', true); hashFollow(); }
      loadFollow();
    }
  }
  // Laikrodis tiksi tarp atnaujinimų
  setInterval(function () {
    if (CFG.screen) { var el = document.getElementById('scr-timer'), p = liveFor(CFG.area); if (el && p) { var l = timeLeft(p); el.textContent = fmt(l, p.d.timer && p.d.timer.up); el.className = 'scr-timer' + (p.d.timer && p.d.timer.up ? '' : l <= 0 ? ' over' : l <= 15000 ? ' last' : ''); } return; }
    document.querySelectorAll('#gyvai [data-timer], #gv-vids [data-timer]').forEach(function (el) { var p = liveFor(el.dataset.timer); if (p) el.textContent = fmt(timeLeft(p), p.d.timer && p.d.timer.up); });
  }, 250);
  // C7: paslėptame skirtuke (ir žiūrovų telefone, ir ekrane) netikrinama; grįžus - iš karto
  var pollT = null;
  function schedule(ms) { clearTimeout(pollT); pollT = setTimeout(poll, ms); }
  function poll() {
    if (document.hidden) { schedule(5000); return; }
    var sent = Date.now();
    fetch(CFG.json, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
      failed = 0;
      offset = d.now - Math.round((sent + Date.now()) / 2);
      data = d; render();
    }).catch(function () { failed++; render(); })
      .then(function () { schedule(CFG.screen || CFG.bar ? 1000 : 3000); });
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) schedule(0); });
  poll();
})();
