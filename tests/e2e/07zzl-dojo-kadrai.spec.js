// 2026-12-18: 34 kovotojų judesiai kadrais (assets/game-cels.js): smūgis, spyris, blokas, gautas smūgis ir glostymas tikrame Dojo ir kovoje.
// Kol lapai neįkelti į svetainę (img/zaidimas/ink-shadow/actions/cels/), testas juos tik skaito iš .ai/anim/Batch35/R6/transfer ir naršyklei paduoda tuo pačiu adresu,
// o grotuvą ir katalogo žymą įjungia pats (taip, kaip padarytų serveris, radęs failus). Įkėlus - naudojami tikri failai, niekas neįterpiama.
// Tikrinama: atsidarius niekas nevaidinama, smūgis pataiko ties 40 %, judesio metu vienas kūnas (gyvas sluoksnis ir ramus piešinys paslėpti), pėdos vietoje,
// po judesio - vėl gyvas ramus sluoksnis, kovoje priešininkas žiūri į kairę, K25 - savo grotuvas. Judesiais - atrinkti 11, visi 34 - įsikelia ir nupiešia po tris kadrus.
// Trūkstant failo (tik šiame puslapyje, failas neliečiamas) - tas kovotojas rodo seną judesį, kiti - kadrus. Kadrai akims - .ai/shots/kadrai_*.png
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');
const { login, gameStyle, noJsErrors, sql, BASE_URL } = require('./helpers');

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
const ROOT = path.join(__dirname, '..', '..'), PUB = path.join(ROOT, 'public_html', 'img', 'zaidimas', 'ink-shadow', 'actions', 'cels'), SRC = path.join(ROOT, '.ai', 'anim', 'Batch35', 'R6', 'transfer');
const JS = path.join(ROOT, 'public_html', 'assets', 'game-cels.js'), SHOTS = path.join(ROOT, '.ai', 'shots'), EYES = fs.existsSync(SHOTS);
// Visi 34 - kaip serveris, radęs failus (app/game.php GAME_CELS). K10 išimtas, K25 - savo grotuvas
const CELS = { stone: 'K01', icepanda: 'K02', 'swolf-white': 'K03', bison: 'K04', hedgehog: 'K05', moth: 'K06', kangaroo: 'K07', toad: 'K08', weasel: 'K09', icedragon: 'K11', scat: 'K12',
  kitsune: 'K13', ghost: 'K14', turtle: 'K15', frog: 'K16', deer: 'K17', crane: 'K18', oni: 'K19', kitsune9: 'K20', phoenix: 'K21', baku: 'K22', tree: 'K23', swolf: 'K24', moonwolf: 'K26',
  wdragon: 'K27', ram: 'K28', octo: 'K29', gdragon: 'K30', medusa: 'K31', lava: 'K32', gorilla: 'K34', quetzal: 'K35', narwhal: 'K36', manta: 'K37' };
// Judesiais tikrinami: pirmieji trys, K04 ir ypatingieji - K20 vėduoklė, K21 sparnai, K24 spalvos, K29 aštunkojo spyris, K30 spyrio rūkas, K31 čiuptuvai, K37 didžiausia šaknų pataisa
const PICK = ['icepanda', 'kitsune', 'hedgehog', 'bison', 'kitsune9', 'phoenix', 'swolf', 'octo', 'gdragon', 'medusa', 'manta'];
const SPECIAL = ['kitsune9', 'phoenix', 'swolf', 'octo'];
const HAVE = fs.existsSync(path.join(PUB, 'motion.json')), FROM = HAVE ? PUB : fs.existsSync(path.join(SRC, 'motion.json')) ? SRC : '';
const ADMIN = 'info@karateka.lt', HERO = '.dl-home .dl-hero';
const KEY = { punch: 's3', mawashi: 'k5', block: 's6', hit: 's7' }, SEQ = { punch: 'punch', mawashi: 'kick', block: 'block', hit: 'hit' };
// Namie ramiai stovint K24 (swolf) ir K17 (deer) rodo savo ramų kadrą calm:c0 su gyvomis sruogomis (senas gyvas piešinys - kitų spalvų ir su kitais ragais); kiti - gyvą ramų sluoksnį
// R10: + K06 (moth), K12 (scat), K34 (gorilla) - tuo pačiu piešimu, kaip glostant. Sėdintys namie K21, K29, K37, K26 - savo sėdimas kadras med:c2 (nuo jo ir glosto)
// R14: + K08 (toad) - tik stovint namie (jo gyvas ramus piešinys - tas pats atsipalaidavęs pritūpimas); miega ir medituoja kaip anksčiau
const HOME_CALM = ['swolf', 'deer', 'moth', 'scat', 'gorilla', 'toad'], HOME_SIT = ['phoenix', 'octo', 'manta', 'moonwolf'];
const atRest = (p, key, sel = HERO) => look(p, sel).then(l => sel === HERO && HOME_CALM.includes(key) ? l.cel === 'calm:c0' && !l.live : sel === HERO && HOME_SIT.includes(key) ? l.cel === 'med:c2' && !l.live : !l.cel && l.live);
/** Tik savo judesio kadrai; ramybės kadras (rest / calm / sėdinčiojo med) leidžiamas tik prieš judesį ir po jo, ne viduryje */
const ownFrames = (seen, seq) => { const n = seen.map(s => s[0]), own = n.map(x => x.startsWith(seq + ':')), a = own.indexOf(true), b = own.lastIndexOf(true); return a >= 0 && n.every((x, i) => own[i] || /^(rest|calm|med):/.test(x) && (i < a || i > b)); };
/** R10: glostymas nuo pradžios iki 1,5 s po jo - kas matosi kiekvieną kadrą: kadrų drobė (data-cel) ir ar matomas gyvas sluoksnis. „-“ - nei kadro, nei gyvo sluoksnio (senas piešinys) */
const petWatch = p => p.evaluate(() => new Promise(done => {
  const h = document.querySelector('.dl-home .dl-hero'), seen = [], t0 = performance.now(), vis = e => !!e && getComputedStyle(e).visibility !== 'hidden' && e.offsetWidth > 0;
  const snap = () => { const o = h.querySelector('canvas.ink-cel'), k = (vis(o) && o.dataset.cel || '-') + (vis(h.querySelector('canvas.ink-live')) ? '+live' : ''); if (seen[seen.length - 1]?.[0] !== k) seen.push([k, Math.round(performance.now() - t0)]); };
  snap(); const r = GameArt.pat(h, document.querySelector('.dl-home .dl-pet'));
  (function f() { snap(); if (performance.now() - t0 < (r.end || 0) + 1500) requestAnimationFrame(f); else done({ seen, r }); })();
}));
/** R14: treniruotė namie (tik vaizdas, serveris nekeičiamas). Kai kovos stovėsenoje joks smūgis nevyksta - glostymas; kas matosi kiekvieną kadrą (kaip petWatch) iki 700 ms po jo,
    ar glostymas kadrais ir stovint (_rpat.cel, .sit), kiek kadrų tuo metu vyko treniruotės smūgis. Pabaigoje vėl ramiai (būsena - tik vaizdas) */
const trainWatch = p => p.evaluate(() => new Promise(done => {
  const h = document.querySelector('.dl-home .dl-hero'), cv = h.querySelector('canvas.ink-hero'), fig = cv.closest('.dl-fig'), t00 = performance.now(), vis = e => !!e && getComputedStyle(e).visibility !== 'hidden' && e.offsetWidth > 0;
  const cel = () => { const o = h.querySelector('canvas.ink-cel'); return (vis(o) && o.dataset.cel || '-') + (vis(h.querySelector('canvas.ink-live')) ? '+live' : ''); };
  GameArt.state(fig, 'treniruote');
  (function ready() {
    if (cel() !== 'rest:s0' || cv._act) { if (performance.now() - t00 < 9000) return requestAnimationFrame(ready); GameArt.state(fig, ''); return done({ error: 'no quiet training stance', cel: cel() }); }
    const seen = [], t0 = performance.now(), snap = () => { const k = cel(); if (seen[seen.length - 1]?.[0] !== k) seen.push([k, Math.round(performance.now() - t0)]); };
    snap(); const r = GameArt.pat(h, document.querySelector('.dl-home .dl-pet')), P = cv._rpat; let blows = 0;
    (function f() { snap(); if (cv._rpat && cv._act) blows++; if (performance.now() - t0 < (r.end || 0) + 700) requestAnimationFrame(f); else { GameArt.state(fig, ''); done({ seen, r: [r.hit, r.end], cel: !!(P && P.cel), sit: !!(P && P.sit), blows }); } })();
  })();
}));

async function page(browser, width, height, reduced, noSw) {
  const first = await login(browser, ADMIN, width, height), mobile = width < 600;
  // serviceWorkers: 'block' - svetainės sw.js kitaip pats parsiunčia failus, ir route jų nemato
  const ctx = await browser.newContext({ baseURL: BASE_URL, viewport: { width, height }, hasTouch: mobile, isMobile: mobile, storageState: await first.context().storageState(), reducedMotion: reduced ? 'reduce' : 'no-preference', serviceWorkers: HAVE && !noSw ? 'allow' : 'block' });
  await first.context().close();
  const p = await ctx.newPage(); p.jsErrors = []; p.on('pageerror', e => p.jsErrors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) p.jsErrors.push(m.text()); });
  await p.addLocatorHandler(p.locator('#celebrate'), async () => p.locator('#celebrate button').first().click(), { noWaitAfter: true });
  if (!HAVE) await p.route('**/img/zaidimas/ink-shadow/actions/cels/**', r => {   // tik lapai ir motion.json (103 failai), tik skaitomi
    const f = path.basename(new URL(r.request().url()).pathname), file = path.join(SRC, f);
    return /^(K\d\d-(strike|kick|calm)\.webp|motion\.json)$/.test(f) && fs.existsSync(file) ? r.fulfill({ path: file, headers: { 'cache-control': 'max-age=3600' } }) : r.fulfill({ status: 404, body: '' });
  });
  return p;
}
/** Dojo atidarytas; jei lapai dar neįkelti - grotuvas ir katalogo žyma įjungiami čia */
async function open(p, url = 'dojo.php') {
  await p.goto(url); await p.waitForFunction(() => window.DL && DL.hero() && document.querySelector('.dl-home .dl-hero canvas.ink-hero'));
  if (!HAVE && !await p.evaluate(() => !!window.KaratekaCels)) await p.addScriptTag({ path: JS });
  if (!HAVE) await p.evaluate(c => { GAME.catalog.cels = c; GAME.catalog.celsV = 1; document.querySelectorAll('canvas.ink-hero').forEach(v => { v._done = false; }); }, CELS);   // persipiešia, lyg žyma būtų nuo pradžių
}
const api = (p, d) => p.evaluate(async d => !!(await DL.api(d)).ok, d);
async function as(p, key) {
  expect(await api(p, { action: 'save', data: { species: key } }), 'save ' + key).toBe(true);
  await open(p); await expect(p.locator(HERO + ' canvas.ink-hero')).toHaveAttribute('data-ink', key);
}
const loaded = (p, nr) => expect.poll(() => p.evaluate(nr => GameArt.cel(document.querySelector('.dl-home .dl-hero')) + (window.KaratekaCels ? ' ' + KaratekaCels.error(nr) : ' no player'), nr), { message: nr + ' frames load on demand', timeout: 20_000 }).toBe(nr + ':2 ');
/** Kas matosi: kadrų drobė (ir kuris kadras), gyvas sluoksnis, ar ramiame piešinyje dar yra kūnas, kur pėdos */
const look = (p, sel = HERO) => p.evaluate(sel => {
  const h = document.querySelector(sel), c = h.querySelector('canvas.ink-hero'), o = h.querySelector('canvas.ink-cel'), l = h.querySelector('canvas.ink-live'), vis = e => !!e && getComputedStyle(e).visibility !== 'hidden' && e.offsetWidth > 0;
  const ink = (e, th) => { if (!e || !e.width) return 0; const d = e.getContext('2d').getImageData(0, 0, e.width, e.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > th) n++; return n; };
  let mass = null; if (vis(o)) { const g = o.getContext('2d'), d = g.getImageData(0, 0, o.width, o.height).data; let sx = 0, n = 0, low = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 150) { const x = (i >> 2) % o.width, y = Math.floor((i >> 2) / o.width); sx += x; n++; low = Math.max(low, y); } const r = o.getBoundingClientRect(); mass = { cx: r.left + sx / Math.max(1, n) * r.width / o.width, low: r.top + (low + 1) * r.height / o.height, n }; }
  const cr = c.getBoundingClientRect(), dir = getComputedStyle(c).transform.indexOf('matrix(-1') === 0 ? -1 : 1;
  return { cel: vis(o) ? o.dataset.cel || '' : '', live: vis(l), body: ink(c, 200), hearts: !!c._hearts, mass, feet: [cr.left + (dir > 0 ? .43 : .57) * cr.width - (c._tx || 0) * cr.width / (c._w || cr.width), cr.top + .95 * cr.height], dir, tx: c._tx || 0 };
}, sel);
async function shot(p, name) { if (EYES) await p.screenshot({ path: path.join(SHOTS, 'kadrai_' + name + '.png') }); }
/** Judesys ir jo pagrindinis kadras: smūgis pataiko ties 40 % (s3 / k5 prasideda ties hit), judesio metu - vienas kūnas, pėdos vietoje, po jo - vėl gyvas ramus */
async function move(p, name, label, sel = HERO) {
  const r = await p.evaluate(([sel, name]) => new Promise(done => {
    const h = document.querySelector(sel), seen = [], t0 = performance.now(); let o = null;
    const mo = new MutationObserver(() => { const c = o && o.dataset.cel; if (c && seen[seen.length - 1]?.[0] !== c) seen.push([c, Math.round(performance.now() - t0)]); });
    const res = GameArt.act(h, name, { hold: 520 }), fr = []; (function tick() { fr.push(Math.round(performance.now() - t0)); if (fr.length < 600) requestAnimationFrame(tick); })();
    (function wait() { o = h.querySelector('canvas.ink-cel'); if (o) { mo.observe(o, { attributes: true, attributeFilter: ['data-cel'] }); const c = o.dataset.cel; if (c) seen.push([c, Math.round(performance.now() - t0)]); } else if (performance.now() - t0 < 400) return requestAnimationFrame(wait); })();
    // gap - ilgiausias tarpas tarp kadrų apie smūgio akimirką (± 120 ms): kadras negali pasirodyti anksčiau, nei naršyklė piešia
    setTimeout(() => { mo.disconnect(); const near = fr.filter(v => Math.abs(v - res.hit) <= 120); let gap = 0; for (let i = 1; i < near.length; i++) gap = Math.max(gap, near[i] - near[i - 1]); done({ seen, hit: res.hit, end: res.end, gap }); }, res.end + 250);
  }), [sel, name]);
  const key = SEQ[name] + ':' + KEY[name], at = r.seen.find(s => s[0] === key), diag = label + ' ' + name + ' ' + JSON.stringify(r);
  expect(at, 'plays its own frames: ' + diag).toBeTruthy();
  // 60 ms, o perkrautame kompiuteryje - vienas išmatuotas kadrų tarpas + 15 ms, bet ne daugiau 90 ms (kaip 07zz8: max(45, gap + 15))
  if (name === 'punch' || name === 'mawashi') expect(Math.abs(at[1] - r.hit), 'the blow lands at 40 % (on time): ' + diag).toBeLessThan(Math.min(90, Math.max(60, r.gap + 15)));
  expect(ownFrames(r.seen, SEQ[name]), 'only its own frames during the move: ' + diag).toBe(true);
  await expect.poll(() => atRest(p, label, sel), { message: label + ' ' + name + ': back to the rest at home', timeout: 3000 }).toBe(true);
  return r;
}
/** Pagrindinis kadras sustabdytas akims: judesys paleidžiamas ir laukiama jo kadro (nuotrauka, vienas kūnas, pėdos) */
async function hold(p, name, label, sel = HERO) {
  // širdelės (cv._hearts) piešiamos toje pačioje drobėje kaip šešėlis ir yra neperšviečiamos - ne antras kūnas; palaukiama, kol baigsis (riba ir griežtumas nekeičiami)
  await expect.poll(() => look(p, sel).then(l => l.hearts), { message: label + ': hearts finish before the body check', timeout: 5000 }).toBe(false);
  const home = await look(p, sel);
  await p.evaluate(([sel, name]) => { GameArt.act(document.querySelector(sel), name, { hold: 1400 }); }, [sel, name]);
  await expect.poll(() => look(p, sel).then(l => l.cel), { message: label + ' ' + name, timeout: 3000 }).toBe(SEQ[name] + ':' + KEY[name]);
  const l = await look(p, sel), diag = label + ' ' + name + ' ' + JSON.stringify([home, l]);
  expect(l.live, 'one body: the living layer hides during the move ' + diag).toBe(false);
  expect(l.body, 'one body: the still picture is not drawn under the frames ' + diag).toBeLessThan(8);
  expect(l.mass && l.mass.n, 'the frame is painted ' + diag).toBeGreaterThan(400);
  expect(Math.abs(l.mass.low - l.feet[1]), 'feet stay on the same ground ' + diag).toBeLessThan(Math.max(6, (await p.locator(sel).boundingBox()).height * .03));
  expect(l.tx, 'strikes in place, no step ' + diag).toBe(0);
  return l;
}

/** Smūgio kryptis iš paties kadro: pečių juostoje (nuo viršaus 15-45 % figūros) priekinis ir galinis kraštai nuo pėdų - pasiruošus (s0/s1) ir smūgio akimirką (s3).
    gain - kiek priekis pailgėjo žiūrėjimo pusėn, backGain - kiek užpakalis; h - figūros aukštis px. null - kadrų nematyti */
const swing = (p, sel) => p.evaluate(sel => new Promise(done => {
  const h = document.querySelector(sel), c = h.querySelector('canvas.ink-hero'), dir = getComputedStyle(c).transform.indexOf('matrix(-1') === 0 ? -1 : 1, t0 = performance.now(), seen = {};
  const edge = o => { const g = o.getContext('2d'), w = o.width, d = g.getImageData(0, 0, w, o.height).data, r = o.getBoundingClientRect(), k = r.width / w; let top = -1, bot = -1;
    for (let y = 0; y < o.height && top < 0; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 150) { top = y; break; }
    for (let y = o.height - 1; y >= 0 && bot < 0; y--) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 150) { bot = y; break; }
    if (top < 0) return null; let mn = 1e9, mx = -1e9; const y0 = Math.round(top + (bot - top) * .15), y1 = Math.round(top + (bot - top) * .45);
    for (let y = y0; y <= y1; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 150) { mn = Math.min(mn, x); mx = Math.max(mx, x); }
    const cr = c.getBoundingClientRect(), fx = cr.left + (dir > 0 ? .43 : .57) * cr.width, L = r.left + mn * k, R = r.left + (mx + 1) * k;
    return { fwd: dir > 0 ? R - fx : fx - L, back: dir > 0 ? fx - L : R - fx, h: (bot - top) * k }; };
  GameArt.act(h, 'punch', { hold: 900 });
  (function f() { const o = h.querySelector('canvas.ink-cel'), n = o && o.style.visibility !== 'hidden' ? o.dataset.cel : '';
    if ((n === 'punch:s0' || n === 'punch:s1') && !seen.base) seen.base = edge(o); if (n === 'punch:s1') seen.base = edge(o);
    if (n === 'punch:s3' && seen.base) { const s = edge(o); return done(s ? { dir, gain: s.fwd - seen.base.fwd, backGain: s.back - seen.base.back, h: s.h, base: seen.base, hit: s } : null); }
    if (performance.now() - t0 > 2500) return done(null); requestAnimationFrame(f); })();
}), sel);
/** Testo pradėtos kovos baigiamos (pasiduodama), kad nebaigta neliktų kitiems testams; jau baigtos - nekeičiamos */
async function quit(p, ids) {
  for (const id of ids.filter(Boolean)) await p.evaluate(async id => { try { const d = await DL.api({ match: id }); if (d.match && d.match.status === 'active') await DL.api({ action: 'forfeit', match: id }); } catch (e) { } }, id).catch(() => {});
}

for (const [width, height] of [[375, 812], [1440, 900]]) {
  test(`Frame fighters move with their own frames in the Dojo and in a fight (${width})`, async ({ browser }) => {
    test.skip(!FROM, 'motion sheets are not here'); test.setTimeout(480_000); gameStyle('tusas');
    const p = await page(browser, width, height), wide = width >= 1100, sheet = [];
    let hid; const fights = [];
    try {
      await open(p); hid = await p.evaluate(() => DL.hero().id);
      for (const d of [{ action: 'test', reset: 1 }, { action: 'gt', data: { start: 'kitsune' } }, { action: 'gt', data: { tut: 'dojo' } }, { action: 'test', all_items: 1 }, { action: 'gt', data: { buddy: 'jellyfish' } }, { action: 'state', state: '' }]) expect(await api(p, d), JSON.stringify(d)).toBe(true);
      await open(p);

      // Atsidarius - niekas nevaidinama, kraunamas tik šis kovotojas
      await loaded(p, 'K13'); await p.waitForTimeout(1500);
      const calm = await look(p); expect(calm.cel, 'nothing plays by itself on open').toBe(''); expect(calm.live, 'the living rest layer shows at home').toBe(true);
      expect(await p.evaluate(() => KaratekaCels.count()), 'only the active fighter is loaded').toBe(1);
      // Persijungus veidrodyje (be perkrovimo) - naujas įkeliamas, senas atiduodamas
      await p.locator('.dl-mirror').click(); await expect(p.locator('.dl-sheet[data-tab="chars"]')).toBeVisible();
      await p.locator('.iv-r [data-pick="icepanda"]').click(); await p.locator('.pv-a [data-use="icepanda"]').click();
      await expect(p.locator(HERO + ' canvas.ink-hero')).toHaveAttribute('data-ink', 'icepanda'); await p.locator('.dl-x').click();
      await loaded(p, 'K02');
      await expect.poll(() => p.evaluate(() => KaratekaCels.state('K13') + ' ' + KaratekaCels.count()), { message: 'the old fighter is released after the switch', timeout: 9000 }).toBe('0 1');
      expect(await api(p, { action: 'save', data: { species: 'kitsune' } })).toBe(true); await open(p);

      for (const key of PICK) await test.step(width + ' ' + CELS[key] + ' ' + key, async () => {
        await as(p, key); await loaded(p, CELS[key]);
        const first = ['icepanda', 'kitsune', 'hedgehog'].includes(key), eye = first || SPECIAL.includes(key);
        for (const name of first || wide ? ['punch', 'mawashi', 'block', 'hit'] : ['punch', 'mawashi']) await move(p, name, key);
        // Akims: smūgio, spyrio ir glostymo kadrai tikrame Dojo
        for (const name of ['punch', 'mawashi']) { await hold(p, name, key); if (eye) await shot(p, CELS[key] + '_' + SEQ[name] + '_' + width); if (wide) sheet.push([key + ' ' + SEQ[name], await p.evaluate(() => document.querySelector('.dl-home .dl-hero canvas.ink-cel').toDataURL())]); await expect.poll(() => atRest(p, key), { message: key + ' ' + name + ': rests again', timeout: 4000 }).toBe(true); }
        const pb = p.locator('.dl-pet [data-me="pet"]'); if (width < 600) await pb.tap(); else await pb.click();
        await expect.poll(() => look(p).then(l => l.cel), { message: key + ' strokes the pet with its own frames', timeout: 3000, intervals: [60] }).toMatch(/^pet:c[34]$/);
        const pt = await look(p); expect(pt.live, 'one body while stroking').toBe(false); expect(pt.body, 'one body while stroking').toBeLessThan(8); expect(pt.tx, 'strokes in place').toBe(0);
        if (eye) await shot(p, CELS[key] + '_pet_' + width); if (wide) sheet.push([key + ' pet', await p.evaluate(() => document.querySelector('.dl-home .dl-hero canvas.ink-cel').toDataURL())]);
        await expect.poll(() => atRest(p, key), { message: key + ': gets up and rests again', timeout: 5000 }).toBe(true);
        // R10: sėdintys glosto sėdėdami (c2 → c3/c4 → c2, niekada neatsistoja), stovintys - nuo savo ramybės; prieš, per ir 1,5 s po - nė vieno seno piešinio kadro
        if (key === 'kitsune' || key === 'swolf' || HOME_SIT.includes(key)) {
          const w = await petWatch(p), n = w.seen.map(s => s[0]), diag = key + ' ' + JSON.stringify(w);
          // kadrų glostymas: visa seka 2730 ms, ranka paliečia ties 760 ms (game-ink.js CELPAT, CELTOUCH) - ne senojo glostymo 420 ms ir ne K25 3600 ms
          expect([w.r.hit, w.r.end], 'frame stroke timing: touch at 760 ms, whole stroke 2730 ms ' + diag).toEqual([760, 2730]);
          expect(n.includes('-'), 'no fallback picture before, during or after stroking ' + diag).toBe(false);
          expect(n.some(x => /^pet:c[34]$/.test(x)), 'strokes with its own frames ' + diag).toBe(true);
          if (HOME_SIT.includes(key)) {
            expect(n.every(x => /^(med:c2|pet:c[234])$/.test(x)), 'seated: stays seated (c2 → c3/c4 → c2), never stands up, no living-layer swap ' + diag).toBe(true);
            expect([n[0], n[n.length - 1]], 'seated before and after stroking ' + diag).toEqual(['med:c2', 'med:c2']);
          } else {
            const restK = HOME_CALM.includes(key) ? 'calm:c0' : '-+live';
            expect([n[0], n[n.length - 1]], 'standing: at rest before and after stroking ' + diag).toEqual([restK, restK]);
            expect(n.includes('pet:c0') || n.includes('pet:c1'), 'standing: goes down from standing ' + diag).toBe(true);
          }
        }
        // R14: treniruojantis glosto visa stovint glostymo seka kadrais - ir tie, kurie namie sėdi (Dojo restSit tiesa ir treniruojantis): iš kovos stovėsenos c0 → c3/c4 → c0
        // ir atgal į ją vietoje. Ne senas 420 ms pasilenkimas, ne šuolis iš s0 tiesiai į sėdimą c2, glostant - jokio treniruotės smūgio
        if (HOME_SIT.includes(key)) {
          const w = await trainWatch(p), n = (w.seen || []).map(s => s[0]), diag = key + ' training ' + JSON.stringify(w);
          expect(w.error, 'a quiet training stance before stroking ' + diag).toBeUndefined();
          expect([w.r, w.cel, w.sit, w.blows], 'training: the frame stroke (touch 760 ms, whole 2730 ms), standing, no training blow during it ' + diag).toEqual([[760, 2730], true, false, 0]);
          const a = n.findIndex(x => x.startsWith('pet:')), b = n.length - 1 - [...n].reverse().findIndex(x => x.startsWith('pet:'));
          expect([n[0], a], 'training: strokes from the fight stance ' + diag).toEqual(['rest:s0', 1]);
          expect([n[a], n[b], n[b + 1]], 'training: goes down from the fight stance and back into it in place (c0 … c0 → s0), not from the seated c2 ' + diag).toEqual(['pet:c0', 'pet:c0', 'rest:s0']);
          expect(n.slice(a, b + 1).every(x => /^pet:c[0-4][abc]?$/.test(x)), 'training: one stroke, nothing in between ' + diag).toBe(true);
          expect(['pet:c3', 'pet:c4'].every(x => n.includes(x)), 'training: real contact on c3 and c4 ' + diag).toBe(true);
          expect(n.some(x => x === '-' || x.includes('+live') || x.startsWith('med:')), 'training: no fallback picture, living layer or seated frame ' + diag).toBe(false);
          await expect.poll(() => atRest(p, key), { message: key + ': seated at rest again after training', timeout: 5000 }).toBe(true);
        }
        // R10: K21, K29 medituoja tuo pačiu c2, kuriuo ilsisi (užmerktos akys) - be persijungimo į gyvą sluoksnį. Būsena - per tą pačią API, kaip pasiruošiant; pabaigoje grąžinama
        if (key === 'phoenix' || key === 'octo') {
          try {
            expect(await api(p, { action: 'state', state: 'meditacija' }), 'meditate ' + key).toBe(true); await open(p);
            await expect.poll(() => look(p).then(l => l.cel + (l.live ? '+live' : '')), { message: key + ' meditates on the same c2 as at rest', timeout: 5000 }).toBe('med:c2');
            if (width < 600) {   // telefone vieta ta pati (plačiame medituoja ant nupieštos pagalvėlės, gyvūnėlis gali likti už nugaros - tada glostoma senu būdu)
              const w = await petWatch(p), n = w.seen.map(s => s[0]), diag = key + ' meditating ' + JSON.stringify(w);
              expect([w.r.hit, w.r.end], 'frame stroke timing while meditating ' + diag).toEqual([760, 2730]);
              expect(n.every(x => /^(med:c2|pet:c[234])$/.test(x)), 'meditating: strokes seated on c2 and stays meditating, no swap ' + diag).toBe(true);
              expect([n[0], n[n.length - 1]], 'meditating before and after stroking ' + diag).toEqual(['med:c2', 'med:c2']);
            }
          } finally { await api(p, { action: 'state', state: '' }); await open(p); }
          await expect.poll(() => atRest(p, key), { message: key + ': back to rest after meditating', timeout: 5000 }).toBe(true);
        }
      });

      // K25 - savo grotuvas, ne kadrai
      await as(p, 'shark');
      if (await p.evaluate(() => !!(GAME.catalog.k25 && window.KaratekaK25))) await expect.poll(() => p.evaluate(() => GameArt.k25(document.querySelector('.dl-home .dl-hero'))), { message: 'K25 keeps its own player', timeout: 15_000 }).toBe(true);
      await p.evaluate(() => GameArt.act(document.querySelector('.dl-home .dl-hero'), 'punch', { hold: 900 })); await p.waitForTimeout(450);
      expect((await look(p)).cel, 'K25 never uses the frame player').toBe(''); await shot(p, 'K25_punch_' + width);

      // Visi 34 (tik plačiame - vieną kartą): įsikelia ir nupiešia smūgio, spyrio ir glostymo kadrą; po to atiduodami, kaip žaidime persijungus
      if (wide) {
        // R9: K06 spyris - tarpiniai kadrai tarp stovėsenos ir pirmo žingsnio (b1-b4) ir grįžtant; smūgis vis tiek ties .4 (k5), pabaigoje - ta pati stovėsena
        const r9 = await p.evaluate(async () => {
          const C = KaratekaCels, R = GAME.catalog.rosterImg || '/img/zaidimas/ink-shadow/', base = R + 'actions/cels/?v=' + (GAME.catalog.celsV || 1), live = R + 'assets/';
          if (!await C.load('K06', base, live)) return { error: C.error('K06') };
          const now = performance.now() / 1000;
          const at = ph => { const c = document.createElement('canvas'); c.width = 412; c.height = 251; const g = c.getContext('2d'); const name = C.draw(g, { nr: 'K06', seq: 'kick', phase: () => ph, time: now, t0: now - 1, k: .5, facing: 1, reduced: true }); return { name, a: g.getImageData(0, 0, c.width, c.height).data }; };
          const diff = (x, y) => { let n = 0; for (let i = 3; i < x.length; i += 8) if (Math.abs(x[i] - y[i]) > 96) n++; return n; };
          const rest = at(0), b2 = at(.06), k1 = at(.13), back = at(.86), hit = at(.4), end = at(.97), l1 = at(.15), k2 = at(.18);
          // R9.1: visa eilė kas 1 % (trumpiausias kadras - 2,2 %), iš eilės einantys vienodi vardai suglaudžiami
          const order = []; for (let i = 0; i <= 100; i++) { const n = C.draw(document.createElement('canvas').getContext('2d'), { nr: 'K06', seq: 'kick', phase: () => i / 100, time: now, t0: now - 1, k: .25, facing: 1, reduced: true }); if (order[order.length - 1] !== n) order.push(n); }
          C.release('K06');
          return { names: [rest, b2, k1, back, hit, end].map(s => s.name), fromRest: diff(b2.a, rest.a), toStep: diff(b2.a, k1.a), back: diff(back.a, rest.a), backStep: diff(back.a, k1.a), endSame: diff(end.a, rest.a),
            order, lift: [l1.name, diff(l1.a, k1.a), diff(l1.a, k2.a)] };
        });
        expect(r9.order, 'K06 kick order: knee lift l1 between k1 and k2 both ways, k3 bridges k6 → k2 on the return ' + JSON.stringify(r9.order)).toEqual(['k0', 'b1', 'b2', 'b3', 'b4', 'k1', 'l1', 'k2', 'k3', 'k4', 'k5', 'k4', 'k6', 'k3', 'k2', 'l1', 'k1', 'b4', 'b3', 'b2', 'b1', 'k7', 's0']);
        expect(r9.lift[0], 'K06 l1 is shown at .15 ' + JSON.stringify(r9.lift)).toBe('l1');
        expect(Math.min(r9.lift[1], r9.lift[2]), 'l1 is its own picture, not k1 or k2 ' + JSON.stringify(r9.lift)).toBeGreaterThan(150);
        expect(r9.names, 'K06 kick: in-betweens before the first step and on the way back, contact still at .4 ' + JSON.stringify(r9)).toEqual(['k0', 'b2', 'k1', 'b3', 'k5', 's0']);
        expect(Math.min(r9.fromRest, r9.toStep, r9.back, r9.backStep), 'the in-betweens are really new pictures, not the stance or the first step ' + JSON.stringify(r9)).toBeGreaterThan(150);
        expect(r9.endSame, 'after the kick the stance is the same picture as before it ' + JSON.stringify(r9)).toBeLessThan(Math.max(10, r9.fromRest * .05));
        const all = await p.evaluate(async ({ list, eyes }) => {
          const C = KaratekaCels, R = GAME.catalog.rosterImg || '/img/zaidimas/ink-shadow/', base = R + 'actions/cels/?v=' + (GAME.catalog.celsV || 1), live = R + 'assets/', out = [], tiles = [];
          for (const nr of list) {
            const ok = await C.load(nr, base, live), row = { nr, state: C.state(nr), error: C.error(nr), reach: Math.round(C.reach(nr)), drawn: [] };
            if (ok) for (const seq of ['punch', 'kick', 'pet']) {
              const c = document.createElement('canvas'); c.width = 412; c.height = 251; const g = c.getContext('2d'), now = performance.now() / 1000;
              const name = C.draw(g, { nr, seq, phase: () => .4, time: now, t0: now - .3, k: .5, facing: 1, reduced: false, memo: {} });
              const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 150) n++;
              row.drawn.push(name + (n > 300 ? '' : ' empty ' + n)); if (eyes) tiles.push([nr + ' ' + name, c.toDataURL()]);
            }
            C.release(nr); out.push(row);
          }
          return { out, tiles };
        }, { list: Object.values(CELS), eyes: EYES });
        const off = all.out.filter(r => r.state !== 2 || r.reach <= 0 || r.drawn.join(' ') !== 's3 k5 c4');
        expect(off, 'all 34 load and paint their own frames ' + JSON.stringify(off)).toEqual([]);
        if (EYES && all.tiles.length) {   // 34 × smūgis, spyris, glostymas - akims
          const png = await p.evaluate(async list => {
            const cols = 9, S = [206, 140], c = document.createElement('canvas'); c.width = cols * S[0]; c.height = Math.ceil(list.length / cols) * S[1]; const g = c.getContext('2d'); g.fillStyle = '#E9E3D6'; g.fillRect(0, 0, c.width, c.height);
            for (let i = 0; i < list.length; i++) { const im = new Image(); im.src = list[i][1]; await im.decode(); const X = i % cols * S[0], Y = Math.floor(i / cols) * S[1]; g.drawImage(im, X, Y + 14, S[0], S[0] * im.height / im.width); g.fillStyle = '#222'; g.font = 'bold 12px sans-serif'; g.fillText(list[i][0], X + 4, Y + 12); }
            return c.toDataURL('image/png').split(',')[1];
          }, all.tiles);
          fs.writeFileSync(path.join(SHOTS, 'kadrai_34_1440.png'), Buffer.from(png, 'base64'));
        }
      }

      // Kova: savas kairėje žiūri į dešinę, priešininkas dešinėje - į kairę; abu smūgiuoja kadrais vietoje
      await as(p, 'kitsune'); await loaded(p, 'K13');
      await p.evaluate(() => DL.start('kova', 'easy')); await p.waitForSelector('.gl-f.op canvas.ink-hero'); fights.push(await p.evaluate(() => +new URL(location.href).searchParams.get('m')));
      // tikras priešininkas: Senpai Bambukas - vėžlys K15 (irgi kadrų kovotojas); niekas nepakeičiamas
      await expect.poll(() => p.evaluate(() => ['op', 'my'].map(c => { const q = document.querySelector('.gl-f.' + c + ' canvas.ink-hero'); return q.dataset.ink + ' ' + GameArt.cel(q); }).join(' | ')), { message: 'actors', timeout: 20_000 }).toBe('turtle K15:2 | kitsune K13:2');
      const mine = await hold(p, 'punch', 'fight my', '.gl-f.my'), theirs = await hold(p, 'punch', 'fight op', '.gl-f.op');
      expect(mine.dir, 'mine faces right').toBe(1); expect(theirs.dir, 'the opponent is mirrored').toBe(-1);
      // kryptis - iš kumščio, ne iš viso kūno masės (ilga uodega už nugaros ją patraukia atgal): pečių juostoje priekinis kraštas nuo pasiruošimo iki smūgio išauga į žiūrėjimo pusę
      for (const [sel, who] of [['.gl-f.my', 'my punch goes right, towards the opponent'], ['.gl-f.op', 'the opponent punches left, towards me']]) {
        const s = await swing(p, sel); expect(s, who + ': frames seen').toBeTruthy();
        expect(s.gain, who + ' ' + JSON.stringify(s)).toBeGreaterThan(Math.max(6, s.backGain, s.h * .08));
      }
      await p.evaluate(() => GameArt.act(document.querySelector('.gl-f.my'), 'mawashi', { hold: 1400 })); await p.evaluate(() => GameArt.act(document.querySelector('.gl-f.op'), 'block', { hold: 1400 }));
      await expect.poll(() => look(p, '.gl-f.my').then(l => l.cel), { timeout: 3000 }).toBe('kick:k5'); await shot(p, 'kova_' + width);

      if (wide && EYES && sheet.length) {   // atrinktųjų smūgis, spyris ir glostymas - tos pačios drobės, kurias rodo Dojo
        const png = await p.evaluate(async list => {
          const cols = 6, S = 300, c = document.createElement('canvas'); c.width = cols * S; c.height = Math.ceil(list.length / cols) * S; const g = c.getContext('2d'); g.fillStyle = '#E9E3D6'; g.fillRect(0, 0, c.width, c.height);
          for (let i = 0; i < list.length; i++) { const im = new Image(); im.src = list[i][1]; await im.decode(); const k = Math.min(S / im.width, (S - 20) / im.height), X = i % cols * S, Y = Math.floor(i / cols) * S; g.drawImage(im, X + (S - im.width * k) / 2, Y + 18, im.width * k, im.height * k); g.fillStyle = '#222'; g.font = 'bold 14px sans-serif'; g.fillText(list[i][0], X + 6, Y + 14); g.fillStyle = '#E9E3D6'; }
          return c.toDataURL('image/png').split(',')[1];
        }, sheet);
        fs.writeFileSync(path.join(SHOTS, 'kadrai_visi_1440.png'), Buffer.from(png, 'base64'));
      }
      noJsErrors(p);
    } finally {
      await quit(p, fights);   // nebaigta kova nelieka kitiems testams
      if (hid) sql(`UPDATE game_heroes SET species = 'kitsune' WHERE id = ${hid}`);
      await p.context().close();
    }
  });
}

// Tikra kova prieš kompiuterį: abu - kadrų kovotojai (Kitsunė K13 prieš Senpai Bambuką - vėžlį K15). Smūgiuoja vietoje (šuolio ir atmetimo matai - 07zz8, seniems piešiniams),
// todėl čia tikrinama tai, kas matosi: puolančiojo smūgio kadras (s3 / k5) - kontakto akimirką, gynėjo reakcija (hit:s7 arba block:s6) - ne anksčiau, ženklas ir garsas - tą pačią akimirką, rezultatas - kaip serverio
const idle = p => p.waitForFunction(() => { const g = document.querySelector('.dl-game'); return g && !g.classList.contains('busy') && (g.classList.contains('fin') || document.querySelector('[data-att]:not(:disabled)')); }, null, { timeout: 20_000 });
// Vienas ėjimas: viena smūgio ir viena bloko vieta (ginklų rinkinys - vienos rankos, žr. fixture), „Pirmyn!“ turi tapti aktyvus - jei ne, klaida iškart, o ne laukimas iki testo galo
const turn = async (p, i) => {
  const box = p.locator('.dl-game'), A = await box.locator('[data-att]').count(), D = await box.locator('[data-def]').count();
  await box.locator('[data-att]').nth(i % A).click({ timeout: 10_000 }); await box.locator('[data-def]').nth((i * 2 + (i >> 2)) % D).click({ timeout: 10_000 });
  await expect(box.locator('.kv-go'), 'one strike and one block are enough to go').toBeEnabled({ timeout: 5_000 }); await box.locator('.kv-go').click({ timeout: 10_000 });
};
const watchCels = () => {
  const A = GameArt, S = window.DojoSound, W = window.W9 = { ev: [], fr: [] }, who = h => { const g = h && h.closest && h.closest('.gl-f'); return g ? g.classList.contains('my') ? 'my' : 'op' : ''; };
  const wrap = (o, k, f) => { const was = o[k]; o[k] = function (...a) { const r = was.apply(this, a); f(a, r || {}); return r; }; };
  wrap(A, 'act', (a, r) => { if (who(a[0])) W.ev.push({ t: performance.now(), e: 'act', who: who(a[0]), n: a[1], res: (a[2] || {}).res || '', hit: r.hit }); });
  wrap(A, 'mark', a => W.ev.push({ t: performance.now(), e: 'mark', who: who(a[0]), k: a[2] })); if (S) wrap(S, 'play', a => W.ev.push({ t: performance.now(), e: 'snd', n: a[0] }));
  const H = ['my', 'op'].map(c => document.querySelector('.gl-f.' + c + ' canvas.ink-hero')), cel = h => { const o = h._cel; return o && o.style.visibility !== 'hidden' ? o.dataset.cel || '' : ''; };
  (function f() { W.fr.push([performance.now(), cel(H[0]), cel(H[1]), H[0]._tx || 0, H[1]._tx || 0]); if (W.fr.length > 6000) W.fr.splice(0, 3000); requestAnimationFrame(f); })();
};
for (const [width, height] of [[375, 812], [1440, 900]]) test(`Frame fighters fight in place: the right blow and reaction at contact, nothing early (${width})`, async ({ browser }) => {
  test.skip(!FROM, 'motion sheets are not here'); test.setTimeout(360_000); gameStyle('tusas');
  const p = await page(browser, width, height), bad = [], seen = {}, fights = []; let gear = null, hid = 0, was = '';
  try {
    // Fixture: tas pats kiekvieną kartą - mokymai praleisti, vienos rankos rinkinys (kaip 07zz8: kairė tuščia, dešinėje pagalys), Kitsunė. Viskas grąžinama finally
    await open(p); hid = await p.evaluate(() => DL.hero().id); was = await p.evaluate(() => DL.hero().species); gear = await p.evaluate(() => Object.assign({}, DL.hero().gt.gear.sq));
    for (const t of ['kova', 'keturi', 'kortos2', 'dojo']) await api(p, { action: 'gt', data: { tut: t } });
    expect(await api(p, { action: 'test', all_items: 1 }), 'items for the fixture').toBe(true);
    for (const [sq, k] of [['kaire', ''], ['desine', 's_pagalys']]) expect(await api(p, { action: 'gt', data: { gear: { sq, k } } }), 'gear ' + sq).toBe(true);
    await as(p, 'kitsune'); await loaded(p, 'K13');
    expect(await p.evaluate(() => DL.hero().gt.gear.style), 'one strike per turn').toBe('one');
    const start = async () => {
      await open(p); if (await p.locator('.dl-skip').isVisible()) await p.click('.dl-skip');
      await p.evaluate(() => DL.start('kova', 'easy')); await p.waitForSelector('.kv [data-att], .kv-c [data-att]', { timeout: 15_000 }); fights.push(await p.evaluate(() => +new URL(location.href).searchParams.get('m')));
      // ne tie kovotojai - testas nieko nereikštų: savas K13, priešininkas K15, abu paruošti
      await expect.poll(() => p.evaluate(() => ['my', 'op'].map(c => { const q = document.querySelector('.gl-f.' + c + ' canvas.ink-hero'); return q.dataset.ink + ' ' + GameArt.cel(q); }).join(' | ')), { message: 'actors', timeout: 20_000 }).toBe('kitsune K13:2 | turtle K15:2');
      const dir = await p.evaluate(() => ['my', 'op'].map(c => getComputedStyle(document.querySelector('.gl-f.' + c + ' canvas.ink-hero')).transform.indexOf('matrix(-1') === 0 ? -1 : 1));
      expect(dir, 'mine faces right, the opponent faces left').toEqual([1, -1]); await p.evaluate(watchCels);
    };
    await start();
    for (let i = 0; i < 22; i++) {
      await p.evaluate(() => { W9.ev.length = 0; W9.fr.length = 0; }); await turn(p, i);
      await p.waitForFunction(() => W9.ev.some(e => e.e === 'act'), null, { timeout: 15_000 }); await idle(p);
      const m = (await api2(p, { match: +new URL(p.url()).searchParams.get('m') })).match, l = m.state.last, me = m.side || 'a', W = await p.evaluate(() => ({ ev: W9.ev, fr: W9.fr }));
      const blows = W.ev.filter(e => e.e === 'act' && ['punch', 'mawashi', 'yoko', 'sweep'].includes(e.n));
      if (W.fr.some(f => f[3] || f[4])) bad.push([i, 'moved: strikes must stay in place']);
      [['my', l.kind[me]], ['op', l.kind[me === 'a' ? 'b' : 'a']]].forEach(([x, k], n) => {
        const b = blows[n], y = x === 'my' ? 'op' : 'my', X = x === 'my' ? 1 : 2, Y = 3 - X; if (!b || b.who !== x) return bad.push([i, x, 'no blow', blows]);
        const C = b.t + b.hit, gap = W.fr.reduce((g, f, j) => j && f[0] > b.t && f[0] < C + 300 ? Math.max(g, f[0] - W.fr[j - 1][0]) : g, 0), tol = Math.max(60, gap + 15);
        const want = b.n === 'punch' ? 'punch:s3' : 'kick:k5';
        const atk = W.fr.find(f => f[0] >= b.t && f[X] === want), early = W.fr.find(f => f[0] >= b.t && f[0] < C - tol && f[Y].startsWith('hit:'));
        const hurt = k === 'hit' || k === 'crit', reac = W.fr.find(f => f[0] >= b.t && f[0] <= C + 400 && f[Y] === (hurt ? 'hit:s7' : 'block:s6'));
        const mark = W.ev.find(e => e.e === 'mark' && e.who === y && e.t >= b.t), snd = W.ev.filter(e => e.e === 'snd' && Math.abs(e.t - C) < tol).map(e => e.n), r = { i, x, k, n: b.n, res: b.res };
        seen[x + ' ' + (k === 'crit' ? 'hit' : k)] = (seen[x + ' ' + (k === 'crit' ? 'hit' : k)] || 0) + 1;
        if (b.res !== k) bad.push(['result', r]);
        if (!atk || Math.abs(atk[0] - C) > tol) bad.push(['attack frame not at contact', r, atk && Math.round(atk[0] - C)]);
        if (W.fr.some(f => f[0] >= b.t + 40 && f[X] && !f[X].startsWith(b.n === 'punch' ? 'punch:' : 'kick:') && f[0] < C)) bad.push(['wrong attack sequence', r]);
        if (early) bad.push(['reaction before contact', r, Math.round(early[0] - C)]);
        if (k !== 'miss' && (!reac || (hurt && reac[0] < C - tol))) bad.push(['reaction frame', r, reac && Math.round(reac[0] - C)]);
        if (!hurt && W.fr.some(f => f[0] >= b.t && f[0] <= C + 600 && f[Y].startsWith('hit:'))) bad.push(['hurt frames on a ' + k, r]);
        if (k === 'miss' ? mark && Math.abs(mark.t - C) < tol : !mark || mark.k !== k || Math.abs(mark.t - C) > tol) bad.push(['mark', r, mark]);
        if (!snd.includes(k)) bad.push(['sound', r, snd]);
      });
      const both = ['my', 'op'].every(x => seen[x + ' hit'] && seen[x + ' block']); if (both && i > 3) break;
      if (m.status === 'done') await start();
    }
    if (EYES) await shot(p, 'kova_kadrai_' + width);
    expect(bad, 'blows of frame fighters: ' + JSON.stringify(bad.slice(0, 5))).toEqual([]);
    expect(['my', 'op'].every(x => seen[x + ' hit'] && seen[x + ' block']), 'hits and blocks seen both ways ' + JSON.stringify(seen)).toBe(true);
    noJsErrors(p);
  } finally {
    await quit(p, fights);
    if (gear) for (const sq of ['desine', 'kaire']) await api(p, { action: 'gt', data: { gear: { sq, k: gear[sq] || '' } } }).catch(() => {});
    if (hid && was) sql(`UPDATE game_heroes SET species = '${String(was).replace(/[^a-z0-9_-]/gi, '')}' WHERE id = ${+hid}`);
    await p.context().close();
  }
});
const api2 = (p, d) => p.evaluate(d => DL.api(d), d);

// Tarp judesių kūnas nepasikeičia: kovoje (abiem pusėms) ir treniruojantis - tas pats kadrų piešimas (rest:s0) po smūgio, gauto smūgio, nutraukto judesio
// ir kol dar matyti ženklas. Kiekvienas naršyklės kadras: kadrų drobė matoma ir ta pati, gyvas sluoksnis paslėptas, senas piešinys nepiešiamas. Namie ramiai - testas viršuje
const roll = (p, sels, ms, plan) => p.evaluate(({ sels, ms, plan }) => new Promise(done => {
  const H = sels.map(s => document.querySelector(s)), C = H.map(h => h.querySelector('canvas.ink-hero')), fr = [], t0 = performance.now(), ids = new Map();
  const id = o => { if (!o) return 0; if (!ids.has(o)) ids.set(o, ids.size + 1); return ids.get(o); };
  const ink = e => { if (!e || !e.width) return 0; const d = e.getContext('2d').getImageData(0, 0, e.width, e.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 200) n++; return n; };
  for (const [at, i, how, o, mark] of plan) setTimeout(() => { if (how === 'state') GameArt.state(H[i], o); else GameArt.act(H[i], how, o); if (mark) GameArt.mark(H[i], 'krutine', mark[0], mark[1]); }, at);
  (function f() {
    const t = Math.round(performance.now() - t0), row = { t, s: [] };
    H.forEach((h, i) => { const c = C[i], o = c._cel, l = h.querySelector('canvas.ink-live'); row.s.push({ cel: o && o.isConnected && o.style.visibility !== 'hidden' ? o.dataset.cel || '' : '', id: id(o), live: !!l && l.style.visibility !== 'hidden', body: fr.length % 3 ? -1 : ink(c), act: !!c._act, mark: !!c._mark }); });
    fr.push(row); if (t < ms) requestAnimationFrame(f); else done(fr);
  })();
}), { sels, ms, plan });
/** Nuo pirmo kadrų piešimo kadro iki galo: kiekvieną kadrą matoma ta pati kadrų drobė, gyvas sluoksnis paslėptas, ramaus piešinio kūno nėra */
function steady(fr, i, who) {
  const k = fr.findIndex(r => r.s[i].cel), bad = [];
  if (k < 0) return [who + ': no frames at all'];
  const id = fr[k].s[i].id;
  fr.slice(k).forEach(r => { const x = r.s[i]; if (!x.cel || x.id !== id || x.live || x.body >= 8) bad.push([who, r.t, x]); });
  return bad.slice(0, 4);
}
for (const [width, height] of [[375, 812], [1440, 900]]) test(`Between blows the same frame renderer stays, also after a hit and while training (${width})`, async ({ browser }) => {
  test.skip(!FROM, 'motion sheets are not here'); test.setTimeout(240_000); gameStyle('tusas');
  const p = await page(browser, width, height), fights = []; let hid = 0, was = '';
  try {
    await open(p); hid = await p.evaluate(() => DL.hero().id); was = await p.evaluate(() => DL.hero().species);
    for (const t of ['kova', 'keturi', 'kortos2', 'dojo']) await api(p, { action: 'gt', data: { tut: t } });
    expect(await api(p, { action: 'state', state: '' }), 'standing at home').toBe(true);
    await as(p, 'kitsune'); await loaded(p, 'K13');

    // Treniruotė namie (tik vaizdas, serveris nekeičiamas): smūgiai ritmu, tarp jų - ta pati kovos stovėsena
    const drill = await roll(p, [HERO], 6200, [[0, 0, 'state', 'treniruote'], [6300, 0, 'state', '']]);   // grįžta stovėti jau po įrašo
    const dn = drill.map(r => r.s[0].cel), moved = dn.findIndex(c => /^(punch|kick|block):/.test(c));
    expect(steady(drill, 0, 'training'), 'training: one renderer from the first frame on ' + JSON.stringify(dn.filter((c, i) => c !== dn[i - 1]))).toEqual([]);
    expect(moved, 'training strikes with its frames').toBeGreaterThanOrEqual(0);
    expect(dn.slice(moved).includes('rest:s0'), 'between training strikes - the fight stance s0, same renderer').toBe(true);
    await expect.poll(() => atRest(p, 'kitsune'), { message: 'standing again at home: the living rest layer', timeout: 5000 }).toBe(true);

    // Kova: priešininkas smūgiuoja, savas gauna smūgį (ženklas lieka ilgiau už judesį), savas smūgiuoja, priešininko gautas smūgis nutraukiamas bloku
    await p.evaluate(() => DL.start('kova', 'easy')); await p.waitForSelector('.gl-f.op canvas.ink-hero'); fights.push(await p.evaluate(() => +new URL(location.href).searchParams.get('m')));
    await expect.poll(() => p.evaluate(() => ['my', 'op'].map(c => { const q = document.querySelector('.gl-f.' + c + ' canvas.ink-hero'); return q.dataset.ink + ' ' + GameArt.cel(q); }).join(' | ')), { message: 'actors', timeout: 20_000 }).toBe('kitsune K13:2 | turtle K15:2');
    await expect.poll(() => Promise.all(['.gl-f.my', '.gl-f.op'].map(s => look(p, s).then(l => l.cel + (l.live ? ' live' : '')))), { message: 'both rest in the fight stance before anything', timeout: 8000 }).toEqual(['rest:s0', 'rest:s0']);
    const fight = await roll(p, ['.gl-f.my', '.gl-f.op'], 4600, [
      [0, 1, 'punch', { hold: 520 }], [300, 0, 'hit', { hold: 300, res: 'hit' }, ['hit', 1900]],
      [2000, 0, 'punch', { hold: 520 }], [2300, 1, 'hit', { hold: 520, res: 'hit' }], [2420, 1, 'block', { hold: 300 }, ['block', 900]],
      [3300, 0, 'win', { hold: 600 }]   // pergalė: tas pats kadrų kūnas ir pašokimas (baigiasi iki įrašo galo)
    ]);
    const bad = [...steady(fight, 0, 'my'), ...steady(fight, 1, 'op')], names = i => [...new Set(fight.map(r => r.s[i].cel))];
    expect(bad, 'one renderer on both sides through every blow, mark and recovery ' + JSON.stringify([names(0), names(1)])).toEqual([]);
    expect(names(0), 'my side: hurt frames, then its own punch').toEqual(expect.arrayContaining(['hit:s7', 'punch:s3', 'rest:s0']));
    expect(names(1), 'opponent: punch, interrupted hurt, block').toEqual(expect.arrayContaining(['punch:s3', 'hit:s7', 'block:s6', 'rest:s0']));
    expect(fight.some(r => r.s[0].cel === 'rest:s0' && r.s[0].mark && !r.s[0].act), 'the mark outlives the hit: the fight stance stays under it').toBe(true);
    const last = fight[fight.length - 1].s;
    expect(last.map(x => [x.cel, x.act, x.mark]), 'at rest the move data is cleared').toEqual([['rest:s0', false, false], ['rest:s0', false, false]]);
    noJsErrors(p);
  } finally {
    await quit(p, fights);
    if (hid && was) sql(`UPDATE game_heroes SET species = '${String(was).replace(/[^a-z0-9_-]/gi, '')}' WHERE id = ${+hid}`);
    await p.context().close();
  }
});

test('Reduced motion: one clear key frame, hair still drawn, back to rest', async ({ browser }) => {
  test.skip(!FROM, 'motion sheets are not here'); test.setTimeout(120_000); gameStyle('tusas');
  const p = await page(browser, 1440, 900, true);
  try {
    await open(p); await api(p, { action: 'gt', data: { tut: 'dojo' } }); await as(p, 'kitsune'); await loaded(p, 'K13');
    const l = await hold(p, 'punch', 'reduced'); expect(l.cel).toBe('punch:s3'); await shot(p, 'K13_punch_reduced_1440');
    // vienas kadras visą judesį: per jį nesikeičia (senas judesys irgi laiko vieną pozą)
    const seen = await p.evaluate(() => new Promise(done => { const o = document.querySelector('.dl-home .dl-hero canvas.ink-cel'), s = new Set(); (function f() { if (o.dataset.cel) s.add(o.dataset.cel); if (o.style.visibility === 'hidden') return done([...s]); requestAnimationFrame(f); })(); }));
    expect(seen, 'reduced motion holds one key frame').toEqual(['punch:s3']);
    await expect.poll(() => look(p).then(x => x.cel), { timeout: 4000 }).toBe('');
    noJsErrors(p);
  } finally { await p.context().close(); }
});

// Atsarginis kelias: failas neištrinamas - tik šiame puslapyje vieno kovotojo (K18) spyrio lapas atsakomas 404. Be sw.js, kad užklausą matytų route
test('A missing frame file: that fighter keeps its original move, the others keep their frames', async ({ browser }) => {
  test.skip(!FROM, 'motion sheets are not here'); test.setTimeout(120_000); gameStyle('tusas');
  const p = await page(browser, 1440, 900, false, true); let hid = 0, was = '';
  try {
    await p.route('**/img/zaidimas/ink-shadow/actions/cels/K18-kick.webp*', r => r.fulfill({ status: 404, body: '' }));
    await open(p); hid = await p.evaluate(() => DL.hero().id); was = await p.evaluate(() => DL.hero().species);
    for (const d of [{ action: 'test', all_items: 1 }, { action: 'gt', data: { tut: 'dojo' } }, { action: 'state', state: '' }]) expect(await api(p, d), JSON.stringify(d)).toBe(true);
    await as(p, 'crane');
    await expect.poll(() => p.evaluate(() => KaratekaCels.state('K18') + ' ' + KaratekaCels.error('K18')), { message: 'K18 falls back when a sheet is missing', timeout: 20_000 }).toBe('3 image unavailable');
    await expect.poll(() => p.evaluate(() => GameArt.cel(document.querySelector('.dl-home .dl-hero'))), { message: 'the game no longer asks the frame player for K18', timeout: 3000 }).toBe('');
    await p.evaluate(() => GameArt.act(document.querySelector('.dl-home .dl-hero'), 'punch', { hold: 900 })); await p.waitForTimeout(450);
    const b = await look(p); expect(b.cel, 'K18 keeps its original move').toBe(''); expect(b.body, 'K18 draws its own picture').toBeGreaterThan(50); await shot(p, 'K18_atsarginis_1440');
    await as(p, 'kitsune'); await loaded(p, 'K13'); await move(p, 'punch', 'after a missing file');
    const errs = p.jsErrors.filter(e => !/^Failed to load resource/.test(e));
    expect(p.jsErrors.length - errs.length, 'the missing sheet was really asked for').toBeGreaterThan(0);
    expect(errs, 'no other errors').toEqual([]);
  } finally {
    if (hid && was) sql(`UPDATE game_heroes SET species = '${String(was).replace(/[^a-z0-9_-]/gi, '')}' WHERE id = ${+hid}`);
    await p.context().close();
  }
});
