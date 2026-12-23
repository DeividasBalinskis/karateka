// Dizaino vertinimas („Patinka“ ir pastaba): viena išsaugojimo eilė visam puslapiui - kovotojams bei gyvūnėliams (Dojo, game-langas.js) ir temoms (🎨, theme-pick.js).
// Kiekvienas dalykas turi savo juodraštį ir savo eilę: greitai perjungus niekas nedingsta, vienas kito neperrašo. Kol serveris nepatvirtino,
// juodraštis laikomas ir įrenginyje - nutrūkus ryšiui ar uždarius langą jis išsaugomas kitą kartą atidarius. Tik administratoriams (app/themes.php design_notes_script).
(function () {
  'use strict';
  var cfg = JSON.parse(document.currentScript.dataset.cfg), store = 'dizaino-pastabos-' + (cfg.scope ? cfg.scope + '-' : '') + cfg.me, items = {}, subs = [];
  var T = function (s) { return window.tr ? window.tr(s) : s; };
  var same = function (a, b) { return a.like === b.like && a.note === b.note; };
  function get(k) {
    if (!items[k]) {
      var m = cfg.mine[k] || {}, s = { like: !!m.like, note: m.note || '' };
      items[k] = { like: s.like, note: s.note, saved: s, sent: null, state: s.like || s.note ? 'ok' : '', say: '', busy: 0, timer: 0 };
    }
    return items[k];
  }
  /** Įrenginyje lieka tik tai, ko serveris dar nepatvirtino */
  function keep() {
    var d = {}, n = 0;
    Object.keys(items).forEach(function (k) { var i = items[k]; if (!same(i, i.saved)) { d[k] = { like: i.like, note: i.note, was: i.saved }; n++; } });
    try { if (n) localStorage.setItem(store, JSON.stringify(d)); else localStorage.removeItem(store); } catch (x) {}
  }
  function tell(k, state, say) { var i = get(k); i.state = state; i.say = say || ''; subs.forEach(function (f) { f(k); }); }
  function later(k, ms) { var i = get(k); clearTimeout(i.timer); i.timer = setTimeout(function () { send(k); }, ms); }
  /** Vienam dalykui vienu metu - viena užklausa; jai baigusis siunčiama, kas per tą laiką pasikeitė. last - lapas užsidaro, laukti nebegalima */
  function send(k, last) {
    var i = get(k), code = 0, sent, f; clearTimeout(i.timer);
    if (i.busy && (!last || same(i, i.sent))) return;
    if (same(i, i.saved)) return tell(k, i.state && 'ok');
    sent = i.sent = { like: i.like, note: i.note }; f = new FormData();
    if (cfg.scope) f.append('scope', cfg.scope);
    f.append('_csrf', cfg.csrf); f.append('action', 'review'); f.append('kind', k.split(':')[0]); f.append('id', k.split(':')[1]); f.append('like', sent.like ? '1' : '0'); f.append('note', sent.note);
    i.busy++; tell(k, 'busy');
    fetch(cfg.api, { method: 'POST', body: f, credentials: 'same-origin', keepalive: true, headers: { 'X-CSRF-Token': cfg.csrf, Accept: 'application/json' } })
      .then(function (r) { code = r.status; return r.json(); }).then(function (d) { if (code !== 200 || !d.ok) throw d; })
      .then(function () { i.busy--; i.saved = sent; keep(); if (!i.busy) send(k); }, function (d) {
        i.busy--; if (i.busy || same(i, i.saved)) return;
        var net = !code || code >= 500;   // nėra ryšio - bandoma pati; baigėsi prisijungimas ar per ilga - laukia žmogaus
        tell(k, 'err', (d && d.error) || (net ? T('Nėra ryšio. Pastaba laukia šiame įrenginyje.') : T('Atnaujinkite puslapį. Pastaba laukia šiame įrenginyje.')));
        if (net) later(k, 8000);
      });
  }
  function flush(last) { Object.keys(items).forEach(function (k) { if (!same(items[k], items[k].saved)) send(k, last); }); }
  // Likę nuo praėjusio karto: jei per tą laiką įrašyta kas kita, paliekami abu tekstai
  try {
    var old = JSON.parse(localStorage.getItem(store) || '{}');
    Object.keys(old).forEach(function (k) {
      var i = get(k), d = old[k]; if (same(d, i.saved)) return;
      if (same(d.was, i.saved) || !i.note) { i.like = !!d.like; i.note = String(d.note || ''); } else if (d.note && i.note.indexOf(d.note) < 0) i.note += '\n' + d.note;
      later(k, 0);
    });
  } catch (x) {}
  keep();   // kas jau buvo išsaugota - iš įrenginio ištrinama, kad senas tekstas vėliau negrįžtų
  addEventListener('online', function () { flush(); });
  addEventListener('pagehide', function () { flush(true); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(true); });
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-again]'); if (b) send(b.dataset.again); });

  window[cfg.scope ? 'SpiritNotes' : 'DesignNotes'] = {
    max: cfg.max, get: get, send: send,
    /** f(raktas) - kai pasikeičia vertinimas ar jo būsena */
    on: function (f) { subs.push(f); },
    /** Ką parašė kiti administratoriai: [{who, like, note}] */
    others: function (k) { return cfg.others[k] || []; },
    /** Ar įvertinta: pažymėta „Patinka“ arba yra pastaba */
    rated: function (k) { var i = get(k); return i.like || !!i.note.trim(); },
    /** Pakeista: varnelė išsaugoma iškart, tekstas - trumpam nustojus rašyti */
    set: function (k, like, note) { var i = get(k), quick = i.like !== like; i.like = like; i.note = note; keep(); tell(k, 'busy'); later(k, quick ? 0 : 700); },
    /** Būsena žodžiais: išsaugoma pati, „Išsaugota“ arba kodėl ne - su mygtuku bandyti dar kartą */
    show: function (el, k) {
      var i = get(k), now = [k, i.state, i.say].join('|'), b; if (el._now === now) return; el._now = now; el.dataset.st = i.state || 'new';
      el.textContent = i.state === 'busy' ? T('Saugoma…') : i.state === 'ok' ? T('Išsaugota ✓') : i.state === 'err' ? T('Neišsaugota') + '. ' + i.say + ' ' : T('Išsaugoma savaime');
      if (i.state === 'err') { b = document.createElement('button'); b.type = 'button'; b.dataset.again = k; b.textContent = T('Bandyti dar kartą'); el.appendChild(b); }
    }
  };
})();
