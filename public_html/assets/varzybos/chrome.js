// Puslapio rėmas: skirtukai ir „Atgal“, perpiešimas (render), tema ir meniu, istorija serveryje, nuorodos ir ekranai
import { CFG, esc, KEY, POPUP, toast } from './util.js';
import { cat, flush, load, markSaved, S, save, setRestored, setStatus, stateCh, stateObj, version } from './store.js';
import { renderCats } from './views/categories.js';
import { renderClubs } from './views/clubs.js';
import { renderEntries, renderPeople } from './views/people.js';
import { renderTeams } from './views/teams.js';
import { resetSwap } from './views/draw.js';
import { B, closeBout, keepBout, setBoutHist } from './bout.js';
import { deskArea, deskEl, deskScrollTo, renderSekrDesk, setDeskAll, setHeadVar } from './views/desk.js';
import { areaPlan } from './schedule.js';
import { isDetached, renderLive, renderPins } from './views/live.js';
import { renderDraws } from './views/draws.js';
import { renderResults } from './views/results.js';

// ---------- Skirtukai ----------
// Organizacinė pusė (klubai, komandos, dalyviai, kategorijos) ir varžybų diena (live tvarkaraštis, rezultatai).
// Live tvarkaraštis: tatamių lenta; atidarius rungtį - jos valdymas (buvusios „Lentelės“), „Toliau →“ - kita rungtis.
var tabs = ['klubai', 'komandos', 'dalyviai', 'kategorijos', 'tinklai', 'live', 'rezultatai'];
// Viršutinis meniu: pagrindinė vieta - tvarkaraštis; paruošimo skirtukai (klubai … kategorijos) - „Administracijoje“
var TOP = ['live', 'rezultatai', 'admin'], SUB = ['klubai', 'komandos', 'dalyviai', 'kategorijos', 'tinklai'];   // Tinklai - Administracijoje (#81)
var lastSub = 'dalyviai';
try { lastSub = sessionStorage.getItem(KEY + '-sub') || 'dalyviai'; } catch (e) {}
// Išsaugota meniu tvarka be naujų skirtukų - jie įterpiami po numatyto kaimyno
function menuOrder(o) {
  if (!o || !o.length) return TOP;
  o = o.filter(function (t, i) { return TOP.indexOf(t) >= 0 && o.indexOf(t) === i; });
  TOP.forEach(function (t, i) { if (o.indexOf(t) < 0) { var p = i ? o.indexOf(TOP[i - 1]) : -1; o.splice(p < 0 && i ? o.length : p + 1, 0, t); } });
  return o.join() === TOP.join() ? TOP : o;
}
export var runOpen = false;
try { runOpen = sessionStorage.getItem(KEY + '-run') === '1'; } catch (e) {}
export function setRun(open) { runOpen = !!open; try { sessionStorage.setItem(KEY + '-run', runOpen ? '1' : ''); } catch (e) {} }
export function openRun(id) {
  if (id && isDetached(id)) { toast('Ši rungtis atidaryta <b>atskirame lange</b> - ten ir valdykite. Uždarius tą langą, ji grįš čia.'); return; }
  // v2.01: darbastalyje - kito tatamio grupė atidaroma bendrame tvarkaraštyje („🏟 Visi tatamiai“), savas tatamis išlieka
  var oc = id ? cat(id) : null, da = deskArea();
  if (da && oc && String(oc.tatami) !== String(da.id)) setDeskAll(true);
  if (id && S.selected !== id) { S.selected = id; resetSwap(); save(); }
  var wasRun = runOpen && curTab() === 'live';
  setRun(true); showTab('live', true);
  if (!POPUP && !wasRun) history.pushState({ vz: 1, tab: 'live', run: S.selected }, '');
  if (deskArea()) { deskScrollTo(S.selected); return; }
  var r = document.getElementById('run'); if (r && r.getBoundingClientRect().top < 0) r.scrollIntoView({ block: 'start' });
}
export function curTab() { return tabs.find(function (t) { return !document.getElementById('v-' + t).hidden; }); }
export function showTab(t, noHist) {
  if (t === 'lenteles') { setRun(true); t = 'live'; } else if (t === 'tvarkarastis') t = 'live';   // seni pavadinimai (nuorodos, #)
  if (t === 'admin') t = SUB.indexOf(lastSub) >= 0 ? lastSub : 'dalyviai';
  var prev = curTab(), sub = SUB.indexOf(t) >= 0;
  if (sub) { lastSub = t; try { sessionStorage.setItem(KEY + '-sub', t); } catch (e) {} }
  tabs.forEach(function (x) {
    markTab(document.getElementById('tab-' + x), x === t);
    document.getElementById('v-' + x).hidden = x !== t;
  });
  markTab(tabAdmin, sub);
  tabsSub.hidden = !sub;
  if (sub) { var sb = document.getElementById('tab-' + t); tabsSub.scrollLeft = sb.offsetLeft - (tabsSub.clientWidth - sb.offsetWidth) / 2; }   // telefone juosta slenka - dabartinis žingsnis per vidurį
  try { sessionStorage.setItem(KEY + '-tab', t); } catch (e) {}
  // Naršyklės „Atgal“ grįžta į ankstesnį skirtuką ar tvarkaraštį, o ne į visų varžybų sąrašą
  if (!noHist && prev && prev !== t && !POPUP) history.pushState({ vz: 1, tab: t, run: t === 'live' && runOpen ? S.selected : null }, '');
  render();
}
// Skirtukas, kuris dabar atidarytas; klaviatūra: Tab - į juostą, ← → Home End - tarp skirtukų, Enter - atidaryti
var tabAdmin = document.getElementById('tab-admin'), tabsSub = document.getElementById('tabs-sub');
// Telefone klaida (neišsaugota) - virš skirtukų: palietus ją, varžybų sąrašas neatsidaro
document.getElementById('save-state').addEventListener('click', function (e) { if (e.currentTarget.classList.contains('err')) e.preventDefault(); });
function markTab(b, on) { b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; }
[document.getElementById('tabs'), tabsSub].forEach(function (bar) {
  bar.addEventListener('keydown', function (e) {
    var bs = [].slice.call(bar.querySelectorAll('[role=tab]:not([hidden])')), at = bs.indexOf(document.activeElement);
    var to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: bs.length - 1 }[e.key];
    if (to === undefined || at < 0) return;
    e.preventDefault(); bs[(to + bs.length) % bs.length].focus();
  });
});
tabs.forEach(function (t) { document.getElementById('tab-' + t).addEventListener('click', function () { if (t === 'live' && runOpen && curTab() === 'live') { setRun(false); render(); return; } showTab(t); }); });
tabAdmin.addEventListener('click', function () { showTab('admin'); });
if (!POPUP) {
  history.replaceState({ vz: 1, tab: null, run: null }, '');
  window.addEventListener('popstate', function (e) {
    var st = e.state || {};
    // #62: naršyklės „Atgal“ su atidarytu kovos skydeliu - pirmiausia uždaro skydelį (balai išsaugomi), grupė lieka atidaryta
    if (B) { setBoutHist(false); keepBout(); closeBout(); return; }
    if (!st.vz) return;
    if (st.run && cat(st.run)) { S.selected = st.run; setRun(true); showTab('live', true); return; }
    setRun(false);
    showTab(st.tab || 'live', true);
  });
}
// Pirmas skirtukas atidarius puslapį: iš adreso (#), šio skirtuko atminties arba tvarkaraštis; atkabintos rungties lange - ta rungtis
export function openStartTab() {
  var startTab = 'live';
  try { startTab = location.hash.replace('#', '') || sessionStorage.getItem(KEY + '-tab') || 'live'; } catch (e) {}
  if (startTab === 'lenteles') { setRun(true); startTab = 'live'; } else if (startTab === 'tvarkarastis') startTab = 'live';
  if (POPUP && cat(POPUP)) { S.selected = POPUP; runOpen = true; startTab = 'live'; document.title = cat(POPUP).name + ' · ' + document.title; }
  showTab(tabs.indexOf(startTab) >= 0 || startTab === 'admin' ? startTab : 'live', true);
}


var renderPending = false;
export function renderSoon() { if (renderPending) return; renderPending = true; setTimeout(function () { renderPending = false; render(); }, 0); }

// ---------- Išvaizda: tema ir meniu (pavadinimai, tvarka) - bendri visoms varžyboms ----------
export var UI = CFG.ui || { theme: 'light', menu: { order: [], names: {} } };
var TAB_DEFAULT = {}; tabs.concat(['admin']).forEach(function (t) { var b = document.getElementById('tab-' + t); if (b) TAB_DEFAULT[t] = tabLabel(b).textContent; });
function tabLabel(b) { return b.querySelector('.tab-l'); }
export function postUi(data) {
  return fetch(CFG.uiApi, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': CFG.csrf, Accept: 'application/json' }, body: JSON.stringify(data) })
    .then(function (r) { return r.json(); }).then(function (d) { if (d.ui) UI = d.ui; return d; });
}
function applyMenu() {
  var nav = document.getElementById('tabs');
  menuOrder(UI.menu && UI.menu.order).forEach(function (t) { nav.appendChild(document.getElementById('tab-' + t)); });
  tabs.concat(['admin']).forEach(function (t) { tabLabel(document.getElementById('tab-' + t)).textContent = (UI.menu && UI.menu.names && UI.menu.names[t]) || TAB_DEFAULT[t]; });
}
applyMenu();

// ---------- „Daugiau“: stalčius dešinėje, telefone - lapas iš apačios ----------
// <dialog>: žymeklis lieka viduje, Esc ar paspaudus šalia - užsidaro, žymeklis grįžta ant „Daugiau“
var moreBtn = document.getElementById('more-toggle'), more = document.getElementById('vz-more');
function moreOpen(on) {
  if (on === more.open) return;
  if (!on) { more.close(); return; }
  more.showModal(); moreBtn.setAttribute('aria-expanded', 'true');
}
moreBtn.addEventListener('click', function () { moreOpen(true); });
more.addEventListener('close', function () { moreBtn.setAttribute('aria-expanded', 'false'); });
more.addEventListener('click', function (e) {
  // fonas priklauso pačiam <dialog>; stalčiaus vidus - visada kitas elementas
  if (e.target === more || e.target.closest('#more-x, a.vm-item')) moreOpen(false);
});
more.addEventListener('keydown', function (e) { if (e.key === 'Escape' && more.querySelector('.tp-panel:not([hidden])')) e.preventDefault(); });   // pirmas Esc - tik temų sąrašas
// Temos mygtuke - kokia tema dabar (pakeičia assets/theme-pick.js)
var themeNow = more.querySelector('.tp-btn').appendChild(document.createElement('b'));
function showTheme() { var n = more.querySelector('.tp-sw[data-theme-id="' + document.body.dataset.theme + '"] .tp-name'); if (n) themeNow.textContent = n.textContent; }
showTheme(); new MutationObserver(showTheme).observe(document.body, { attributes: true, attributeFilter: ['data-theme'] });

// Skydeliai, kuriuos atidaro „Daugiau“ (nuorodos, sekretoriatas, istorija, skirtukai): po viršumi, vienas vienu metu, uždaromi ✕
var PANELS = [['share-toggle', 'share-panel'], ['sekr-toggle', 'sekr-panel'], ['hist-toggle', 'hist-panel'], ['menu-cfg', 'menu-panel']];
function panelOpen(btn, on) {
  PANELS.forEach(function (p) {
    var b = document.getElementById(p[0]), box = document.getElementById(p[1]); if (!b || !box) return;
    box.hidden = !(on && b === btn); b.setAttribute('aria-expanded', box.hidden ? 'false' : 'true');
  });
  if (on) window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
PANELS.forEach(function (p) {
  var b = document.getElementById(p[0]), box = document.getElementById(p[1]); if (!b || !box) return;
  b.setAttribute('aria-expanded', box.hidden ? 'false' : 'true');   // po puslapio perkrovimo (&share=1, &sekr=1) skydelis jau atidarytas
  b.addEventListener('click', function () { panelOpen(b, box.hidden); moreOpen(false); if (!box.hidden) box.querySelector('[data-sp-close]').focus({ preventScroll: true }); });
  box.querySelector('[data-sp-close]').addEventListener('click', function () { panelOpen(b, false); moreBtn.focus({ preventScroll: true }); });
});
// Viršaus aukštis (--vz-head): prilipę šonai ir lentelės nelenda po juo
if (window.ResizeObserver) new ResizeObserver(setHeadVar).observe(document.querySelector('.vz-top'));
// Raudonas taškas prie „Tvarkaraštis“ - tik kai iš tikrųjų vyksta: varžybų diena, kovų jau buvo ir dar yra
function liveNow() {
  var d = new Date(), s = new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  return !!CFG.date && s >= CFG.date && s <= (CFG.dateEnd || CFG.date) && S.areas.some(function (a) { var p = areaPlan(a); return p.cur && p.items.some(function (x) { return x.done > 0; }); });
}

var menuBtn = document.getElementById('menu-cfg'), menuPanel = document.getElementById('menu-panel'), menuDraft = null;
function renderMenuPanel() {
  document.getElementById('menu-list').innerHTML = menuDraft.order.map(function (t, i) {
    return '<div class="menu-row"><span class="muted small">' + (i + 1) + '</span><input class="sel" data-menu-name="' + t + '" value="' + esc(menuDraft.names[t] || TAB_DEFAULT[t]) + '" aria-label="Pavadinimas: ' + esc(TAB_DEFAULT[t]) + '">' +
      '<button type="button" class="btn" data-menu-up="' + i + '"' + (i ? '' : ' disabled') + ' aria-label="Aukštyn">↑</button><button type="button" class="btn" data-menu-down="' + i + '"' + (i < menuDraft.order.length - 1 ? '' : ' disabled') + ' aria-label="Žemyn">↓</button>' +
      (menuDraft.names[t] && menuDraft.names[t] !== TAB_DEFAULT[t] ? '<span class="muted small">' + esc(TAB_DEFAULT[t]) + '</span>' : '') + '</div>';   // pervadintas - po juo numatytasis vardas
  }).join('');
}
// Perkelti skirtuką; žymeklis lieka ant to paties skirtuko mygtuko
function menuMove(i, step) {
  var o = menuDraft.order; o.splice(i + step, 0, o.splice(i, 1)[0]); renderMenuPanel();
  var row = document.getElementById('menu-list').children[i + step], b = row.querySelector(step < 0 ? '[data-menu-up]' : '[data-menu-down]');
  (b.disabled ? row.querySelector('button:not([disabled])') : b).focus();
}
if (menuBtn) {
  menuBtn.addEventListener('click', function () {
    if (menuPanel.hidden) return;
    menuDraft = { order: menuOrder(UI.menu.order).slice(), names: Object.assign({}, UI.menu.names || {}) };
    renderMenuPanel();
  });
  menuPanel.addEventListener('input', function (e) { var k = e.target.dataset.menuName; if (k) menuDraft.names[k] = e.target.value; });
  menuPanel.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    if (t.dataset.menuUp) menuMove(+t.dataset.menuUp, -1);
    else if (t.dataset.menuDown) menuMove(+t.dataset.menuDown, 1);
    else if (t.id === 'menu-reset') { menuDraft = { order: TOP.slice(), names: {} }; renderMenuPanel(); }
    else if (t.id === 'menu-save') {
      var names = {}; Object.keys(menuDraft.names).forEach(function (k) { var v = String(menuDraft.names[k]).trim(); if (v && v !== TAB_DEFAULT[k]) names[k] = v; });
      var same = menuDraft.order.join() === TOP.join();
      postUi({ menu: { order: same ? [] : menuDraft.order, names: names } }).then(function () { applyMenu(); panelOpen(menuBtn, false); toast('Meniu išsaugotas.'); });
    }
  });
}

// ---------- Istorija serveryje: „kaip prieš 5 min.“ ar bet kuri kopija ----------
var histBtn = document.getElementById('hist-toggle'), histPanel = document.getElementById('hist-panel'), histList = [];
function agoText(at, now) {
  var m = Math.round((new Date(now.replace(' ', 'T')) - new Date(at.replace(' ', 'T'))) / 60000);
  return m < 1 ? 'ką tik' : m < 60 ? 'prieš ' + m + ' min.' : m < 1440 ? 'prieš ' + Math.floor(m / 60) + ' val. ' + (m % 60) + ' min.' : at.slice(0, 16);
}
function loadHistory() {
  var box = document.getElementById('hist-list');
  fetch(CFG.historyApi, { credentials: 'same-origin', headers: { Accept: 'application/json' } }).then(function (r) { return r.json(); }).then(function (d) {
    histList = (d.list || []).map(function (x) { x.ago = agoText(x.at, d.now); x.min = Math.round((new Date(d.now.replace(' ', 'T')) - new Date(x.at.replace(' ', 'T'))) / 60000); return x; });
    box.innerHTML = histList.length ? '<table class="hist-table"><tbody>' + histList.map(function (x) {
      return '<tr><td><b>' + x.at.slice(11, 16) + '</b> <span class="muted small">' + esc(x.ago) + '</span></td><td class="small">' + x.cats + ' kat., baigta ' + x.done + (x.note ? ' · <i>' + esc(x.note) + '</i>' : '') + (x.by ? ' · <span class="hist-by" title="Kas išsaugojo">👤 ' + esc(x.by) + '</span>' : '') + '</td>' +
        '<td><button type="button" class="btn btn-xs" data-hist-id="' + x.id + '">Atkurti</button></td></tr>';
    }).join('') + '</tbody></table>' : '<p class="muted small">Kopijų dar nėra - jos atsiranda, kai kas nors pakeičiama.</p>';
  }).catch(function () { box.innerHTML = '<p class="muted small">Nepavyko įkelti istorijos.</p>'; });
}
function restoreSnap(id, label) {
  if (!confirm('Atkurti varžybas, kaip buvo ' + label + '? Dabartinė būsena bus išsaugota istorijoje.')) return;
  flush();
  fetch(CFG.restoreApi, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': CFG.csrf, Accept: 'application/json' }, body: JSON.stringify({ id: id }) })
    .then(function (r) { return r.json(); }).then(function (d) {
      if (!d.ok) { toast(esc(d.error || 'Nepavyko atkurti.')); return; }
      var sel = S.selected; CFG.state = d.state; load(); if (cat(sel)) S.selected = sel;
      setRestored(d.version); markSaved(stateObj());
      var cf = document.getElementById('conflict'); if (cf) cf.hidden = true;
      if (stateCh) { try { stateCh.postMessage({ v: version, state: d.state }); } catch (e) {} }
      setStatus('Atkurta ✓', 'ok'); toast('Atkurta: <b>' + esc(label) + '</b>. Jei ne tai - atkurkite kitą kopiją (ir „Prieš atkūrimą“).');
      panelOpen(histBtn, false); render();
    }).catch(function () { toast('Nepavyko atkurti - nėra ryšio.'); });
}
if (histBtn) {
  histBtn.addEventListener('click', function () { if (!histPanel.hidden) loadHistory(); });
  histPanel.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    if (t.dataset.histId) { var x = histList.find(function (h) { return h.id === +t.dataset.histId; }); restoreSnap(+t.dataset.histId, x ? x.at.slice(11, 16) + ' (' + x.ago + ')' : ''); }
    else if (t.dataset.histAgo) {
      var need = +t.dataset.histAgo, pick = histList.find(function (h) { return h.min >= need; });
      if (!pick) { toast('Tokios senos kopijos dar nėra.'); return; }
      restoreSnap(pick.id, pick.at.slice(11, 16) + ' (' + pick.ago + ')');
    }
  });
}

// ---------- Transliacija ir registracija: nuorodos, ekranai ----------
var shareBtn = document.getElementById('share-toggle'), sharePanel = document.getElementById('share-panel');
function renderScreens() {
  var box = document.getElementById('sp-screens'); if (!box) return;
  box.innerHTML = S.areas.map(function (a) { return '<button type="button" class="btn" data-screen="' + a.id + '">📺 ' + esc(a.name) + '</button>'; }).join('');
}
if (shareBtn) {
  shareBtn.addEventListener('click', renderScreens);
  sharePanel.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    if (t.dataset.screen) { window.open(CFG.screenUrl + '&tatami=' + t.dataset.screen, 'taika-ekranas-' + t.dataset.screen); return; }
    if (t.dataset.copy) {
      var done = function () { var o = t.textContent; t.textContent = 'Nukopijuota ✓'; setTimeout(function () { t.textContent = o; }, 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(t.dataset.copy).then(done, function () { t.previousElementSibling.select(); });
      else { t.previousElementSibling.select(); document.execCommand('copy'); done(); }
    }
  });
  var ss = document.getElementById('stream-save');
  if (ss) ss.addEventListener('click', function () {
    fetch(CFG.regApi, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': CFG.csrf },
      body: JSON.stringify({ stream_url: document.getElementById('stream-url').value, stream_at: document.getElementById('stream-at').value }) })
      .then(function (r) { return r.json(); }).then(function (d) { setStatus(d.ok ? 'Transliacija išsaugota ✓' : (d.error || 'Nepavyko'), d.ok ? 'ok' : 'err'); });
  });
  document.getElementById('reg-open').addEventListener('change', function (e) {
    fetch(CFG.regApi, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': CFG.csrf }, body: JSON.stringify({ open: e.target.checked }) })
      .then(function () { setStatus(e.target.checked ? 'Registracija atidaryta ✓' : 'Registracija uždaryta', 'ok'); });
  });
}

// Perpiešus vaizdas nebeperšoka į kairę / į pradžią / į viršų (telefone - balų lentelė, tinklas, AKA / SHIRO): išsaugoma ir grąžinama
// kiekvieno slenkamo rėmelio ir lango padėtis
var HSCROLL = '.table-scroll, .bracket-wrap, .tk-tree, .ov-cols, .sched, .rs-list, .rs-area, .cat-scroll, .cat-list, .pool-list, .mp-list';
function scrollKey(el) { var host = el.parentElement && el.parentElement.closest('[id]'); return [host ? host.id : '', Array.prototype.indexOf.call((host || document).querySelectorAll(HSCROLL), el), el.className]; }
function scrollSnap() {
  var o = { x: window.scrollX, y: window.scrollY, els: [] };
  document.querySelectorAll(HSCROLL).forEach(function (el) { if (el.scrollLeft || el.scrollTop) o.els.push({ k: scrollKey(el), l: el.scrollLeft, t: el.scrollTop }); });
  return o;
}
function scrollRestore(o) {
  o.els.forEach(function (s) {
    var host = s.k[0] ? document.getElementById(s.k[0]) : document, el = host && host.querySelectorAll(HSCROLL)[s.k[1]];
    if (el && el.className === s.k[2]) { el.scrollLeft = s.l; el.scrollTop = s.t; }
  });
  if (window.scrollX !== o.x || Math.abs(window.scrollY - o.y) > 1) window.scrollTo(o.x, o.y);
}
export function render() { var sn = scrollSnap(); renderAll(); scrollRestore(sn); }
function renderAll() {
  document.getElementById('t-name').textContent = S.tournament;
  document.getElementById('live-dot').hidden = !liveNow();
  var tab = curTab();
  if (tab === 'klubai') renderClubs(); else if (tab === 'dalyviai') { renderEntries(); renderPeople(); } else if (tab === 'komandos') renderTeams(); else if (tab === 'kategorijos') renderCats(); else if (tab === 'rezultatai') renderResults(); else if (tab === 'tinklai') renderDraws(); else renderLive();
  if (tab !== 'live' && deskEl) { deskEl.hidden = true; document.body.classList.remove('desk-on'); }
  renderPins(); renderSekrDesk();
}
