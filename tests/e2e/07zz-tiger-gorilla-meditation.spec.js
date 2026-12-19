// R10: pasirinkus meditaciją K12 (tigras) ir K34 (gorila) medituoja savo originaliu gyvu meditacijos piešiniu (rankos ant kelių), ne glostymo kadru c2
// (atmerktos akys, ištiesta ranka). K06 (moth) medituoja savo c2 (užmerktos akys). R15: namie nieko neveikiant visi trys - inventoriaus peržiūros piešinys, gyvas (idle),
// ne calm:c0. Prieš ir po - namie, vienas kūnas.
// Kadrų lapai ir prisijungimas - kaip 07zzl-dojo-kadrai (tie patys bandomieji duomenys, jokių naujų paskyrų). Pavyzdžiai akims - .ai/shots/meditacija_*.png
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');
const { login, gameStyle, noJsErrors, BASE_URL } = require('./helpers');

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
const ROOT = path.join(__dirname, '..', '..'), PUB = path.join(ROOT, 'public_html', 'img', 'zaidimas', 'ink-shadow', 'actions', 'cels'), SRC = path.join(ROOT, '.ai', 'anim', 'Batch35', 'R6', 'transfer');
const JS = path.join(ROOT, 'public_html', 'assets', 'game-cels.js'), SHOTS = path.join(ROOT, '.ai', 'shots'), EYES = fs.existsSync(SHOTS);
const HAVE = fs.existsSync(path.join(PUB, 'motion.json')), FROM = HAVE ? PUB : fs.existsSync(path.join(SRC, 'motion.json')) ? SRC : '';
const ADMIN = 'info@karateka.lt', HERO = '.dl-home .dl-hero';
const CELS = { moth: 'K06', scat: 'K12', gorilla: 'K34' };
// meditacijoje: K12, K34 - gyvas meditacijos sluoksnis (pose = meditate), kadrų drobė paslėpta; K06 - savo kadras med:c2, gyvas sluoksnis paslėptas
const MED = { moth: 'cel', scat: 'live', gorilla: 'live' };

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
/** Kas matosi: kadrų drobė (ir kuris kadras), gyvas sluoksnis (ir jo poza), kiek ramaus piešinio po jais */
const look = (p, ctrl = false) => p.evaluate(([sel, ctrl]) => {
  const h = document.querySelector(sel), c = h.querySelector('canvas.ink-hero'), o = h.querySelector('canvas.ink-cel'), l = h.querySelector('canvas.ink-live'), vis = e => !!e && getComputedStyle(e).visibility !== 'hidden' && e.offsetWidth > 0;
  // to - iki kurios drobės aukščio dalies skaičiuojama (1 - visa)
  const ink = (e, th, to = 1) => { if (!e || !e.width) return 0; const d = e.getContext('2d').getImageData(0, 0, e.width, e.height).data, end = Math.floor(e.height * to) * e.width * 4; let n = 0; for (let i = 3; i < end; i += 16) if (d[i] > th) n++; return n; };
  // .91 - virš pagalvėlės (game-ink.js cushion(): viršus FOOT + .01 - .034 = .926, linija .007 → nuo ~.922; su atsarga): antras kūnas ten vis tiek matytųsi
  // Antras kūnas po gyvu sluoksniu: beveik nepermatomi taškai (alfa ≥ 250) virš pagalvėlės (.91 aukščio), kiekvienas taškas, dalis nuo srities ploto.
  // Scenos papuošimai (ensō .55, taškeliai .8, šešėliai) tokio alfa neturi, kūnas - didžiąja dalimi turi
  const solid = (e, to = .91) => { if (!e || !e.width) return { n: 0, area: 0, frac: 0 }; const rows = Math.floor(e.height * to), d = e.getContext('2d').getImageData(0, 0, e.width, rows).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] >= 250) n++; const area = e.width * rows; return { n, area, frac: n / Math.max(1, area) }; };
  const out = { cel: vis(o) ? o.dataset.cel || '' : '', live: vis(l), pose: vis(l) ? l.dataset.pose || '' : '', cover: !!l && l.dataset.cover === '1', body: ink(c, 200), cel2: vis(o), st: c._st || '', solid: solid(c) };
  if (ctrl) {   // tas pats matuoklis: tuščia drobė, drobė su liemens dydžio stačiakampiu (12 % × 18 %) ir tikras kūnas - pats gyvas sluoksnis
    const blank = () => { const v = document.createElement('canvas'); v.width = c.width; v.height = c.height; return v; }, empty = blank(), rect = blank(), g = rect.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(Math.round(c.width * .37), Math.round(c.height * .45), Math.round(c.width * .12), Math.round(c.height * .18));
    out.ctrl = { empty: solid(empty), rect: solid(rect), real: solid(l) };
  }
  return out;
}, [HERO, ctrl]);
const TWO = .001;   // > 0,1 % srities - antras nepermatomas kūnas
const state = (p, s) => api(p, { action: 'state', state: s }).then(ok => { expect(ok, 'state ' + JSON.stringify(s)).toBe(true); return open(p); });
async function sample(p, name) { if (EYES) await p.locator(HERO).screenshot({ path: path.join(SHOTS, 'meditacija_' + name + '.png') }); }

for (const [width, height] of [[375, 812], [1440, 900]]) {
  test(`K12 and K34 meditate with hands on knees, K06 on its own c2, all rest on their living inventory picture (${width})`, async ({ browser }) => {
    test.skip(!FROM, 'motion sheets are not here'); test.setTimeout(240_000); gameStyle('tusas');
    const p = await page(browser, width, height);
    try {
      await open(p);
      for (const d of [{ action: 'test', reset: 1 }, { action: 'gt', data: { start: 'kitsune' } }, { action: 'gt', data: { tut: 'dojo' } }, { action: 'state', state: '' }]) expect(await api(p, d), JSON.stringify(d)).toBe(true);
      for (const [key, nr] of Object.entries(CELS)) await test.step(width + ' ' + nr + ' ' + key, async () => {
        expect(await api(p, { action: 'save', data: { species: key } }), 'save ' + key).toBe(true); await open(p);
        await expect(p.locator(HERO + ' canvas.ink-hero')).toHaveAttribute('data-ink', key);
        await expect.poll(() => p.evaluate(nr => GameArt.cel(document.querySelector('.dl-home .dl-hero')) + ' ' + KaratekaCels.error(nr), nr), { message: nr + ' frames loaded', timeout: 20_000 }).toBe(nr + ':2 ');
        // R15 namie: kortelės gyvas piešinys (idle), jokio kadro, jis uždengia ramų piešinį - vienas kūnas
        await expect.poll(() => look(p).then(l => ({ layers: (l.cel2 ? 'cel' : '-') + ' ' + (l.live ? 'live' : '-'), pose: l.pose, cover: l.cover })), { message: key + ' rests on its living inventory picture at home', timeout: 10_000 }).toEqual({ layers: '- live', pose: 'idle', cover: true });
        const home = await look(p); expect(home.body, key + ' one body at home ' + JSON.stringify(home)).toBeLessThan(8); expect(home.solid.frac, key + ' no second opaque body under the living layer at home ' + JSON.stringify(home.solid)).toBeLessThan(TWO); await sample(p, nr + '_namie_' + width);
        // meditacija
        await state(p, 'meditacija');
        if (MED[key] === 'cel') {
          await expect.poll(() => look(p).then(l => l.cel + (l.live ? '+live' : '')), { message: key + ' meditates on its own closed-eye c2', timeout: 5000 }).toBe('med:c2');
        } else {
          // originalus gyvas meditacijos piešinys: kadrų drobė paslėpta, gyvas sluoksnis matomas (meditate) ir uždengia ramų piešinį - vienas kūnas.
          // Po gyvu sluoksniu lieka tik scena (ensō, taškeliai, šešėlis, pagalvėlė) - antras kūnas ieškomas kaip nepermatomas plotas virš pagalvėlės (abiem pločiais)
          await expect.poll(() => look(p).then(l => ({ layers: (l.cel2 ? 'cel' : '-') + ' ' + (l.live ? 'live' : '-'), pose: l.pose, cover: l.cover, twoBodies: l.solid.frac >= TWO })),
            { message: key + ' meditates with its original living meditation drawing (hands on knees), one body', timeout: 10_000 }).toEqual({ layers: '- live', pose: 'meditate', cover: true, twoBodies: false });
          const lm = await look(p, true), diag = JSON.stringify({ cover: lm.cover, pose: lm.pose, base: lm.solid, ctrl: lm.ctrl, limit: TWO });
          // matuoklio jautrumas: tuščia - 0, liemens stačiakampis ir tikras gyvas kūnas - virš ribos
          expect(lm.ctrl.empty.n, key + ' detector: empty canvas ' + diag).toBe(0);
          expect(lm.ctrl.rect.frac, key + ' detector sees a torso-sized opaque body ' + diag).toBeGreaterThan(TWO * 10);
          expect(lm.ctrl.real.frac, key + ' detector sees the real living body ' + diag).toBeGreaterThan(TWO * 10);
          expect(lm.solid.frac, key + ' no second opaque body under the living layer ' + diag).toBeLessThan(TWO);
        }
        const med = await look(p); await sample(p, nr + '_meditacija_' + width);
        expect(JSON.stringify([med.cel, med.pose]), key + ': meditation is a different picture than home ' + JSON.stringify([home, med])).not.toBe(JSON.stringify([home.cel, home.pose]));
        // atgal namo
        await state(p, '');
        await expect.poll(() => look(p).then(l => (l.cel2 ? 'cel' : '-') + ' ' + (l.live ? 'live:' + l.pose : '-')), { message: key + ' back to its living inventory picture at home', timeout: 5000 }).toBe('- live:idle');
      });
      noJsErrors(p);
    } finally {
      await api(p, { action: 'state', state: '' }).catch(() => {});
      await api(p, { action: 'save', data: { species: 'kitsune' } }).catch(() => {});
      await p.context().close();
    }
  });
}
