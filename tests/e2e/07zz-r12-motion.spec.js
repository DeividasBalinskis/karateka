// R12: judesių tęstinumas tikrame Dojo. Prisijungimas, bandomieji duomenys ir lapai - kaip 07zzl-dojo-kadrai (jokių naujų paskyrų).
// 1) Gyvas ramus sluoksnis, kol paslėptas (judesys kadrais), nepiešiamas, o grįžęs - iškart juda (nesustingsta).
// 2) Glostymą nutraukia tikras būsenos keitimas ir rankinis smūgis: kartu - to glostymo gyvūnėlio džiaugsmas ir dar neprasidėjusios širdelės, vėliau bendro džiaugsmo nėra.
// 3) Ramybė po judesio - atkarpa su pastovia pradžia: nusistovėjusi poza tokia pati, kaip ką tik įkėlus (ankstesnis judesys sruogų šaknų nebetempia).
//    R15: namie ramiai stovint kadrų nebėra (inventoriaus peržiūros gyvas piešinys), todėl matuojama treniruotės kovos stovėsena rest:s0 po rankinio smūgio.
// 4) K06, K16, K17 glosto viena ranka: kūnas ir laisva ranka - c3 visą laiką, siekiančios rankos dilbis pasisuka per alkūnę (c3a, c3b, c3c, c4); gyvūnėlio galva - po pasukta ranka.
// 5) R14: treniruojantis - visa stovint glostymo seka kadrais; ką tik prasidėjęs treniruotės smūgis baigiamas, glostymas - po jo (sėdinčių namie treniruotė - 07zzl).
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');
const { login, gameStyle, noJsErrors, BASE_URL } = require('./helpers');

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
const ROOT = path.join(__dirname, '..', '..'), PUB = path.join(ROOT, 'public_html', 'img', 'zaidimas', 'ink-shadow', 'actions', 'cels'), SRC = path.join(ROOT, '.ai', 'anim', 'Batch35', 'R6', 'transfer');
const JS = path.join(ROOT, 'public_html', 'assets', 'game-cels.js');
const HAVE = fs.existsSync(path.join(PUB, 'motion.json')), FROM = HAVE ? PUB : fs.existsSync(path.join(SRC, 'motion.json')) ? SRC : '';
const ADMIN = 'info@karateka.lt', HERO = '.dl-home .dl-hero';
const CELS = { kitsune: 'K13', moth: 'K06' };

async function page(browser, width, height) {
  const first = await login(browser, ADMIN, width, height), mobile = width < 600;
  const ctx = await browser.newContext({ baseURL: BASE_URL, viewport: { width, height }, hasTouch: mobile, isMobile: mobile, storageState: await first.context().storageState(), reducedMotion: 'no-preference', serviceWorkers: HAVE ? 'allow' : 'block' });
  await first.context().close();
  const p = await ctx.newPage(); p.jsErrors = []; p.on('pageerror', e => p.jsErrors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) p.jsErrors.push(m.text()); });
  await p.addLocatorHandler(p.locator('#celebrate'), async () => p.locator('#celebrate button').first().click(), { noWaitAfter: true });
  if (!HAVE) await p.route('**/img/zaidimas/ink-shadow/actions/cels/**', r => {   // tik lapai ir motion.json, tik skaitomi
    const f = path.basename(new URL(r.request().url()).pathname), file = path.join(SRC, f);
    return /^(K\d\d-(strike|kick|calm)\.webp|motion\.json)$/.test(f) && fs.existsSync(file) ? r.fulfill({ path: file, headers: { 'cache-control': 'max-age=3600' } }) : r.fulfill({ status: 404, body: '' });
  });
  return p;
}
async function open(p) {
  await p.goto('dojo.php'); await p.waitForFunction(() => window.DL && DL.hero() && document.querySelector('.dl-home .dl-hero canvas.ink-hero'));
  if (!HAVE && !await p.evaluate(() => !!window.KaratekaCels)) await p.addScriptTag({ path: JS });
  if (!HAVE) await p.evaluate(c => { GAME.catalog.cels = Object.assign({}, GAME.catalog.cels || {}, c); GAME.catalog.celsV = 1; document.querySelectorAll('canvas.ink-hero').forEach(v => { v._done = false; }); }, CELS);
}
const api = (p, d) => p.evaluate(async d => !!(await DL.api(d)).ok, d);
const loaded = (p, nr) => expect.poll(() => p.evaluate(nr => GameArt.cel(document.querySelector('.dl-home .dl-hero')) + (window.KaratekaCels ? ' ' + KaratekaCels.error(nr) : ' no player'), nr), { message: nr + ' frames load', timeout: 20_000 }).toBe(nr + ':2 ');
const look = p => p.evaluate(sel => {
  const h = document.querySelector(sel), o = h.querySelector('canvas.ink-cel'), l = h.querySelector('canvas.ink-live'), vis = e => !!e && getComputedStyle(e).visibility !== 'hidden' && e.offsetWidth > 0;
  return { cel: vis(o) ? o.dataset.cel || '' : '', live: vis(l) };
}, HERO);
async function setup(p) {
  await open(p);
  for (const d of [{ action: 'test', reset: 1 }, { action: 'gt', data: { start: 'kitsune' } }, { action: 'gt', data: { tut: 'dojo' } }, { action: 'test', all_items: 1 }, { action: 'gt', data: { buddy: 'jellyfish' } }, { action: 'state', state: '' }]) expect(await api(p, d), JSON.stringify(d)).toBe(true);
  await open(p);
}

for (const [width, height] of [[375, 812], [1440, 900]]) {
  test(`R12: the living layer rests while hidden, petting stops cleanly on a state switch and on a strike (${width})`, async ({ browser }) => {
    test.skip(!FROM, 'motion sheets are not here'); test.setTimeout(240_000); gameStyle('tusas');
    const p = await page(browser, width, height);
    try {
      await setup(p); await loaded(p, 'K13');
      await expect.poll(() => look(p), { message: 'K13 rests on its living layer', timeout: 5000 }).toEqual({ cel: '', live: true });

      // 1) per judesį gyvas sluoksnis paslėptas ir nepiešiamas, po jo - vėl juda
      const lv = await p.evaluate(() => new Promise(done => {
        const h = document.querySelector('.dl-home .dl-hero'), l = h.querySelector('canvas.ink-live'), snap = () => l.getContext('2d').getImageData(0, 0, l.width, l.height).data;
        const same = (x, y) => { for (let i = 3; i < x.length; i += 4) if (x[i] !== y[i]) return false; return true; };
        GameArt.act(h, 'punch', { hold: 260 });
        setTimeout(() => {
          const vis = getComputedStyle(l).visibility, a = snap();
          setTimeout(() => {
            const kept = same(a, snap()), t0 = performance.now();
            (function wait() {
              if (getComputedStyle(l).visibility === 'hidden') { if (performance.now() - t0 < 3000) return requestAnimationFrame(wait); return done({ vis, kept, back: false }); }
              const c = snap(); setTimeout(() => done({ vis, kept, back: true, moves: !same(c, snap()) }), 350);
            })();
          }, 220);
        }, 150);
      }));
      expect(lv, 'during the move the living layer is hidden and not repainted; afterwards it shows and moves at once ' + JSON.stringify(lv)).toEqual({ vis: 'hidden', kept: true, back: true, moves: true });
      await expect.poll(() => look(p), { message: 'K13 back at rest', timeout: 4000 }).toEqual({ cel: '', live: true });

      // 2a) būsenos keitimas prieš pirmą prisilietimą (760 ms): glostymas, gyvūnėlio džiaugsmas ir būsimos širdelės dingsta iškart
      const s = await p.evaluate(() => new Promise(done => {
        const h = document.querySelector('.dl-home .dl-hero'), pt = document.querySelector('.dl-home .dl-pet'), cv = h.querySelector('canvas.ink-hero'), pc = pt.querySelector('canvas.ink-pet'), fig = cv.closest('.dl-fig');
        const r = GameArt.pat(h, pt);
        setTimeout(() => {
          const before = { rpat: !!cv._rpat, act: pc._act ? pc._act.n : '', hearts: !!pc._hearts };
          GameArt.state(fig, 'meditacija');
          const after = { rpat: !!cv._rpat, act: pc._act ? pc._act.n : '', hearts: !!pc._hearts };
          requestAnimationFrame(() => requestAnimationFrame(() => { const o = h.querySelector('canvas.ink-cel'); done({ r: [r.hit, r.end], before, after, cel: o && getComputedStyle(o).visibility !== 'hidden' ? o.dataset.cel : '' }); }));
        }, 300);
      }));
      const ds = JSON.stringify(s);
      expect(s.r, 'frame stroke timing (touch 760 ms, whole 2730 ms) ' + ds).toEqual([760, 2730]);
      expect(s.before, 'stroking before the switch ' + ds).toEqual({ rpat: true, act: 'pat', hearts: true });
      expect(s.after, 'a real state switch stops the stroke, the pet joy and the hearts not shown yet ' + ds).toEqual({ rpat: false, act: '', hearts: false });
      expect(s.cel, 'no stroke frame after the switch ' + ds).not.toMatch(/^pet:/);
      await p.evaluate(() => GameArt.state(document.querySelector('.dl-home .dl-hero canvas.ink-hero').closest('.dl-fig'), ''));
      await expect.poll(() => look(p), { message: 'K13 back at rest after meditating', timeout: 5000 }).toEqual({ cel: '', live: true });
      await p.waitForTimeout(600);

      // 2b) rankinis smūgis po pirmo prisilietimo: glostymas baigiasi, gyvūnėlis savo džiaugsmą baigia švelniai, kylančios širdelės lieka, naujų nebėra, bendro džiaugsmo vėliau - ne
      const k = await p.evaluate(() => new Promise(done => {
        const h = document.querySelector('.dl-home .dl-hero'), pt = document.querySelector('.dl-home .dl-pet'), cv = h.querySelector('canvas.ink-hero'), pc = pt.querySelector('canvas.ink-pet');
        GameArt.pat(h, pt);
        setTimeout(() => {
          const pa = pc._act, ph = pc._hearts, before = { rpat: !!cv._rpat, act: pa ? pa.n : '', hearts: ph ? ph.n : 0 };
          GameArt.act(h, 'punch', { hold: 260 });
          const started = ph ? Math.min(4, Math.floor((performance.now() - ph.t0) / 330) + 1) : -1;   // kiek širdelių jau iššoko (kas 330 ms nuo pirmo prisilietimo)
          const after = { rpat: !!cv._rpat, eased: !!pa && pc._act === pa && pa.cut === 1, hearts: ph && pc._hearts === ph ? ph.n === started && ph.n < 4 : false, friends: GameArt.friends(h, pt).end };
          setTimeout(() => { const o = h.querySelector('canvas.ink-cel'); done({ before, after, cel: o && getComputedStyle(o).visibility !== 'hidden' ? o.dataset.cel : '' }); }, 120);
        }, 1100);
      }));
      const dk = JSON.stringify(k);
      expect(k.before, 'stroking, four hearts planned ' + dk).toEqual({ rpat: true, act: 'pat', hearts: 4 });
      expect(k.after, 'a strike stops the stroke; the pet eases out, the hearts already shown stay, no new ones, no shared joy later ' + dk).toEqual({ rpat: false, eased: true, hearts: true, friends: 0 });
      expect(k.cel, 'the strike shows at once ' + dk).toMatch(/^punch:/);
      await expect.poll(() => look(p), { message: 'K13 back at rest after the strike', timeout: 5000 }).toEqual({ cel: '', live: true });

      // 2c) R14: treniruojantis glosto visa stovint glostymo seka kadrais (ne 420 ms pasilenkimu). Ką tik prasidėjęs treniruotės smūgis nenukertamas - baigiamas,
      // glostymas (ir gyvūnėlio prisilietimas) - iškart po jo; glostant ritmo smūgių nėra, gyvūnėlis ne atstumiamas nuo kumščio, o pritraukiamas po ranka; po to - ta pati kovos stovėsena
      const tr = await p.evaluate(() => new Promise(done => {
        const h = document.querySelector('.dl-home .dl-hero'), pt = document.querySelector('.dl-home .dl-pet'), cv = h.querySelector('canvas.ink-hero'), pc = pt.querySelector('canvas.ink-pet'), fig = cv.closest('.dl-fig'), t00 = performance.now();
        const cel = () => { const o = h.querySelector('canvas.ink-cel'); return o && getComputedStyle(o).visibility !== 'hidden' ? o.dataset.cel || '' : '-'; }, dir = getComputedStyle(cv).transform.indexOf('matrix(-1') === 0 ? -1 : 1;
        GameArt.state(fig, 'treniruote');
        (function wait() {
          const a = cv._act;   // ritmo smūgis kadrais, prasidėjęs ne seniau kaip prieš 150 ms
          if (!(a && a.n === 'punch' && /^punch:/.test(cel()) && performance.now() - a.t0 < 150)) { if (performance.now() - t00 < 9000) return requestAnimationFrame(wait); GameArt.state(fig, ''); return done({ error: 'no fresh training punch', cel: cel() }); }
          const left = a.t0 + a.up + a.wait + a.go + a.hold + a.back - performance.now(), room0 = pc._room ? pc._room.x * dir : 0, seen = [], t0 = performance.now();
          const snap = () => { const c = cel(); if (seen[seen.length - 1]?.[0] !== c) seen.push([c, Math.round(performance.now() - t0)]); };
          snap(); const r = GameArt.pat(h, pt), P = cv._rpat, kept = cv._act === a, pet = pc._act ? pc._act.n : ''; let blows = 0, roomC = null;
          (function f() {
            snap(); const u = performance.now() - t0; if (cv._rpat && cv._act && cv._act !== a) blows++;
            if (roomC === null && u >= r.hit + 450) roomC = pc._room ? pc._room.x * dir : 0;   // tarp dviejų prisilietimų (760 ir 1835 ms nuo glostymo pradžios)
            if (u < r.end + 700) return requestAnimationFrame(f);
            GameArt.state(fig, ''); done({ r: [r.hit, r.end], left: Math.round(left), cel: !!(P && P.cel), sit: !!(P && P.sit), kept, pet, blows, room0: Math.round(room0), roomC: Math.round(roomC), seen });
          })();
        })();
      }));
      const dt = JSON.stringify(tr), tn = (tr.seen || []).map(s => s[0]), first = tn.findIndex(x => /^pet:/.test(x)), last = tn.length - 1 - [...tn].reverse().findIndex(x => /^pet:/.test(x));
      expect(tr.error, 'a training punch just started ' + dt).toBeUndefined();
      expect([tr.cel, tr.sit, tr.kept, tr.pet, tr.blows], 'training: frame stroke, standing; the punch is not cut; the pet turns at once; no training blow during the stroke ' + dt).toEqual([true, false, true, 'pat', 0]);
      expect(tr.left, 'the punch had most of its way to go ' + dt).toBeGreaterThan(300);
      expect(first, 'punch frames first, then stroke frames ' + dt).toBeGreaterThan(0);
      expect([Math.abs(tr.r[0] - 760 - tr.left) <= 20, tr.r[1] - tr.r[0]], 'the stroke starts when the punch ends: touch 760 ms later, whole stroke 2730 ms ' + dt).toEqual([true, 2730 - 760]);
      expect(tn.slice(0, first).every(x => /^punch:/.test(x)) && tn.slice(0, first).includes('punch:s3'), 'the punch plays to its end first ' + dt).toBe(true);
      expect(tr.seen[first][1], 'no stroke frame before the punch ends ' + dt).toBeGreaterThanOrEqual(tr.left - 40);
      expect([tn[first], tn[last], tn[last + 1]], 'down from the fight stance and back into it in place ' + dt).toEqual(['pet:c0', 'pet:c0', 'rest:s0']);
      expect(tn.slice(first, last + 1).every(x => /^pet:c[0-4]$/.test(x)) && tn.includes('pet:c3') && tn.includes('pet:c4'), 'one stroke with real contact (c3, c4), nothing in between ' + dt).toBe(true);
      if (tr.room0 > 2) expect(tr.roomC, 'the pet is drawn in under the hand, not kept away from the fist ' + dt).toBeLessThan(tr.room0 - 2);
      await expect.poll(() => look(p), { message: 'K13 back at rest after training', timeout: 5000 }).toEqual({ cel: '', live: true });
      noJsErrors(p);
    } finally {
      await api(p, { action: 'state', state: '' }).catch(() => {});
      await p.context().close();
    }
  });
}

test('R12: rest after a move settles to the fresh pose, and K06, K16, K17 stroke with one forearm', async ({ browser }) => {
  test.skip(!FROM, 'motion sheets are not here'); test.setTimeout(240_000); gameStyle('tusas');
  const p = await page(browser, 1440, 900);
  try {
    await setup(p);
    expect(await api(p, { action: 'save', data: { species: 'moth' } }), 'save moth').toBe(true); await open(p);
    await expect(p.locator(HERO + ' canvas.ink-hero')).toHaveAttribute('data-ink', 'moth'); await loaded(p, 'K06');
    // R15: namie ramiai stovint - inventoriaus peržiūros gyvas piešinys, ne calm:c0
    await expect.poll(() => look(p), { message: 'K06 rests on its living inventory picture', timeout: 5000 }).toEqual({ cel: '', live: true });

    // 3) po smūgio ramybės pradžia nekinta; ta pati poza su buvusiu smūgiu ir be jo (tas pats laikas ir vėjas). Senas būdas (pradžia - „dabar“) - matuoklio jautrumui
    // pirma tikrai matomas smūgis, tik tada ramybė - kitaip būtų paimta ramybė dar prieš smūgį (kita atkarpa, kita pradžia).
    // R15: kadrų ramybė po judesio dabar - treniruotės kovos stovėsena (rest:s0). Treniruotės ritmo smūgiai (jų kvietimas - su kovotojo drobe) šiam matavimui sulaikomi,
    // rankinis smūgis - kaip žaidime; pabaigoje viskas grąžinama
    await p.evaluate(() => { const act = GameArt.act; window.__act0 = act; window.__noDrill = 1; GameArt.act = function (h) { if (window.__noDrill && h && h.matches && h.matches('canvas.ink-hero')) return { hit: 0, end: 0 }; return act.apply(this, arguments); }; GameArt.state(document.querySelector('.dl-home .dl-fig'), 'treniruote'); });
    await expect.poll(() => look(p).then(l => l.cel), { message: 'K06 in the training stance', timeout: 5000 }).toBe('rest:s0');
    await p.evaluate(() => GameArt.act(document.querySelector('.dl-home .dl-hero'), 'punch', { hold: 260 }));
    await expect.poll(() => look(p).then(l => l.cel), { message: 'K06 plays the punch', timeout: 2000, intervals: [30] }).toMatch(/^punch:/);
    await expect.poll(() => look(p).then(l => l.cel), { message: 'K06 back to rest:s0 after the punch', timeout: 4000, intervals: [30] }).toBe('rest:s0');
    const r = await p.evaluate(() => new Promise(done => {
      const cv = document.querySelector('.dl-home .dl-hero canvas.ink-hero'), a = cv._celCur && { m: cv._celCur.m, t0: cv._celCur.t0 };
      setTimeout(async () => {
        const cur = cv._celCur, pv = cv._celPrev, b = cur && { m: cur.m, t0: cur.t0 }, C = KaratekaCels;
        // Pradžia tikrinama po 1 s, o pozos lyginamos ne anksčiau kaip 2,6 s po ramybės pradžios: gyvo sluoksnio dūmeliai gyvena iki 1,65 s ir gimsta su savo atsilikimu, todėl smūgio pėdsakas teisėtai matosi ilgiau nei 1 s
        while (b && performance.now() / 1000 < b.t0 + 2.6) await new Promise(q => setTimeout(q, 50));
        const T = performance.now() / 1000;
        const img = (t0, prev) => { const c = document.createElement('canvas'); c.width = 412; c.height = 251; C.draw(c.getContext('2d'), { nr: 'K06', seq: 'rest', phase: () => 0, time: T, t0, k: .5, facing: 1, reduced: false, prev }); return c.getContext('2d').getImageData(0, 0, 412, 251).data; };
        const diff = (x, y) => { let n = 0; for (let i = 0; i < x.length; i++) if (Math.abs(x[i] - y[i]) > 2) n++; return n; };
        const fresh = img(T - 30, null);
        // Neigiama kontrolė - senas būdas (ramybės pradžia kiekviename kadre „dabar“). Tikrasis smūgis baigėsi seniau nei prieš 2,6 s, o jo paskutinis kadras s0 toks pat kaip rest:s0, todėl jis šaknų nebetemptų.
        // Todėl imituojamas nutrauktas smūgis: prasidėjo prieš 0,18 s, fazė pastovi - pataikymas (.4, kadras s3, kaip sumažinus judesį); su pradžia „dabar“ jis turi patraukti sruogų šaknis
        const cut = { seq: 'punch', t0: T - .18, phase: () => .4 };
        done({ a, b, prev: pv ? pv.seq : '', settled: b ? diff(img(b.t0, pv), fresh) : -1, everyFrame: diff(img(T, cut), fresh) });
      }, 1000);
    }));
    await p.evaluate(() => { window.__noDrill = 0; GameArt.act = window.__act0; GameArt.state(document.querySelector('.dl-home .dl-fig'), ''); });
    await expect.poll(() => look(p), { message: 'K06 back to its living inventory picture after training', timeout: 5000 }).toEqual({ cel: '', live: true });
    const dr = JSON.stringify(r);
    expect([r.a && r.a.m, r.b && r.b.m, r.prev], 'rest is its own segment, the punch before it ' + dr).toEqual(['rest', 'rest', 'punch']);
    expect(r.b.t0, 'the rest start stays where it was entered ' + dr).toBe(r.a.t0);
    expect(r.settled, 'settled pose = fresh pose (same time, same wind) ' + dr).toBe(0);
    expect(r.everyFrame, 'detector: with the start reset every frame the old punch still pulls the strand roots ' + dr).toBeGreaterThan(0);

    // 4) Glostymas viena ranka (K06 mantis, K16 monkey, K17 deer): eilė su tarpinėmis ekspozicijomis, kairiau alkūnės (kūnas, laisva ranka) nesikeičia, dilbis pasisuka.
    // Kiekvienas tikrinamas iškart po įkėlimo, be laukimo (kitaip kas 3 s tvarkymas atiduotų nerodomą kovotoją)
    const k = await p.evaluate(async () => {
      const C = KaratekaCels, R = GAME.catalog.rosterImg || '/img/zaidimas/ink-shadow/', base = R + 'actions/cels/?v=' + (GAME.catalog.celsV || 1), live = R + 'assets/', out = {};
      const part = (x, y, x0, x1) => { let n = 0; for (let yy = 0; yy < 251; yy++) for (let xx = x0; xx < x1; xx++) { const i = (yy * 412 + xx) * 4 + 3; if (Math.abs(x[i] - y[i]) > 96) n++; } return n; };
      const ink = (d, sx, sy) => { let n = 0; for (let yy = Math.round(sy / 2) - 3; yy <= Math.round(sy / 2) + 3; yy++) for (let xx = Math.round(sx / 2) - 3; xx <= Math.round(sx / 2) + 3; xx++) if (d[(yy * 412 + xx) * 4 + 3] > 120) n++; return n; };
      // [kovotojas, kairės dalies riba, dešinės dalies pradžia] pusės dydžio drobėje: alkūnės x - 20 ir + 8 scenos px
      for (const [nr, x0, x1] of [['K06', 220, 236], ['K16', 236, 250], ['K17', 227, 241]]) {
        if (!await C.load(nr, base, live)) { out[nr] = { error: C.error(nr) }; continue; }
        const now = performance.now() / 1000, opt = (ph, k) => ({ nr, seq: 'pet', phase: () => ph, time: now, t0: now - 1, k, facing: 1, reduced: true });
        const at = ph => { const c = document.createElement('canvas'); c.width = 412; c.height = 251; const g = c.getContext('2d'), name = C.draw(g, opt(ph, .5)); return { name, d: g.getImageData(0, 0, 412, 251).data }; };
        const order = []; for (let i = 0; i <= 1000; i++) { const n = C.draw(document.createElement('canvas').getContext('2d'), opt(i / 1000, .25)); if (order[order.length - 1] !== n) order.push(n); }
        const c3 = at(.30), mid = at(.35), c4 = at(.40);
        out[nr] = { order, names: [c3.name, mid.name, c4.name], left: part(c3.d, c4.d, 0, x0), right: part(c3.d, c4.d, x1, 412), tip: C.tip(nr),
          ink: nr === 'K06' ? [ink(c3.d, 600, 343), ink(c3.d, 588, 369), ink(c4.d, 600, 343), ink(c4.d, 588, 369)] : null };
      }
      return out;
    });
    const dk = JSON.stringify(k), ORDER = ['c0', 'c1', 'c2', 'c3', 'c3a', 'c3b', 'c3c', 'c4', 'c3c', 'c3b', 'c3a', 'c3', 'c3a', 'c3b', 'c3c', 'c4', 'c3c', 'c3b', 'c3a', 'c3', 'c2', 'c1', 'c0'];
    // pet head target (C.tip): c3 and c4 touch points turned with the forearm. K06 +.22, K16 +.31, K17 from -.16 (raised) to +.06
    const TIP = { K06: [[194, 115], [189, 88]], K16: [[179, 110], [174, 85]], K17: [[141, 84], [138, 70]] };
    for (const nr of ['K06', 'K16', 'K17']) {
      const q = k[nr] || {}, d = nr + ' ' + JSON.stringify(q);
      expect(q.error, nr + ' frames load').toBeUndefined();
      expect(q.order, nr + ' stroke order: c3 → c3a → c3b → c3c → c4 and back, twice ' + d).toEqual(ORDER);
      expect(q.names, nr + ' touch on c3, an in-between, c4 at .4 as before ' + d).toEqual(['c3', 'c3b', 'c4']);
      expect(q.left, nr + ' body and the free hand do not change between c3 and c4 ' + d).toBeLessThan(10);
      expect(q.right, nr + ' the reaching forearm really turns ' + d).toBeGreaterThan(nr === 'K06' ? 150 : 100);
      expect(q.tip, nr + ' the pet head goes under the turned hand ' + d).toEqual(TIP[nr]);
    }
    expect([k.K06.ink[0] > 0, k.K06.ink[1] === 0, k.K06.ink[2] === 0, k.K06.ink[3] > 0], 'blade: c3 tip at 615,344, c4 turned +.22 rad (tip ~609,376, blade at 588,369) ' + dk).toEqual([true, true, true, true]);
    noJsErrors(p);
  } finally {
    await api(p, { action: 'state', state: '' }).catch(() => {});
    await api(p, { action: 'save', data: { species: 'kitsune' } }).catch(() => {});
    await p.context().close();
  }
});
