// Dojo kovotojo gyvas vaizdas (v2.25). live(p, id, pose): pose - ką kovotojas veikia namie: 'idle' (nieko), 'meditate'; K25 - dar 'sleep', 'train'.
// K25 (shark), kai yra grotuvas (GAME.catalog.k25 ir window.KaratekaK25) ir WebGL: piešia tik .ink-k25 - ji juda, groja prašytą būseną, .ink-live nėra, .ink-hero tuščia.
// Kiti 35 (ir K25 be grotuvo ar be WebGL): KaratekaLiving sluoksnis .ink-live su tikrąja namų poza; be WebGL - ramus piešinys. Kovoje visi - 'idle' (čia netikrinama).
const { expect } = require('@playwright/test');

const SIT_HOME = ['phoenix', 'octo', 'manta'];                       // K21, K29, K37 - namie visada sėdi
const OWN_IDLE = ['crane', 'oni', 'kitsune9', 'ram', 'medusa', 'shark'];   // K18, K19, K20, K28, K31 - sava stovėsena; K25 be grotuvo - taip pat
const REST = ['stone', 'icepanda', 'swolf-white', 'bison', 'hedgehog', 'moth', 'kangaroo', 'toad', 'weasel', 'icedragon', 'scat', 'kitsune', 'ghost', 'turtle', 'frog', 'deer', 'baku', 'tree', 'swolf', 'moonwolf', 'wdragon', 'gdragon', 'lava', 'gorilla', 'quetzal', 'narwhal'];   // 26: poilsio rinkinys (rest/, failų 27 - K10 Vabalas išimtas 2026-12-18), kol jo nėra - sėdi
const K25ST = { idle: 'idle', meditate: 'meditate', sleep: 'sleep', train: 'train' };

/** Kokia .ink-live poza namie ir ar iš poilsio rinkinio (rest/). cat - {rest, idleOvr: [raktai]} */
function expected(id, pose, cat) {
  if (![...SIT_HOME, ...OWN_IDLE, ...REST].includes(id)) throw new Error('dojo-live.js: unknown fighter ' + id + ' - add it to a list');
  if (pose !== 'idle') return { pose, rest: false };
  if (SIT_HOME.includes(id) || REST.includes(id) && !cat.rest) return { pose: 'meditate', rest: false };
  return { pose: 'idle', rest: REST.includes(id) && !!cat.rest || cat.idleOvr.includes(id) };
}
/** Kiek taškų nupiešta (alfa > th), drobė sumažinta iki n × n */
const painted = (el, [n, th]) => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.drawImage(el, 0, 0, n, n); const d = g.getImageData(0, 0, n, n).data; let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > th) k++; return k; };
/** Ar vaizdas keičiasi: du kadrai 420 ms skirtumu */
const moves = el => new Promise(done => {
  const n = 96, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true });
  const snap = () => { g.clearRect(0, 0, n, n); g.drawImage(el, 0, 0, n, n); return g.getImageData(0, 0, n, n).data; }, a = snap();
  setTimeout(() => { const b = snap(); done(a.some((v, i) => Math.abs(v - b[i]) > 3)); }, 420);
});
/** K25 grotuvo šnipas: ką groja kiekviena drobė (būsena, judesys, kryptis, ar ant nupieštos lovos). Puslapio kodas grotuvą skaito kaskart iš naujo */
async function spy(p) {
  await p.evaluate(() => {
    const K = window.KaratekaK25; if (!K || K.__spy) return; const seen = window.__k25seen = new WeakMap();
    window.KaratekaK25 = Object.freeze({ __spy: 1, preload: K.preload, release: K.release, draw(g, o) { const ok = K.draw(g, o); if (ok === true && g && g.canvas) seen.set(g.canvas, { state: o.state, action: o.action || '', facing: o.facing, bed: o.paintedBed === true }); return ok; } });
  });
}
/** Ką K25 drobė grojo paskutinį kartą ({state, action, facing, bed} arba null) */
const played = p => p.evaluate(() => { const el = document.querySelector('.dl-hero canvas.ink-k25'), s = el && window.__k25seen && window.__k25seen.get(el); if (!s && matchMedia('(prefers-reduced-motion: reduce)').matches) dispatchEvent(new Event('resize')); return s || null; });

const live = async (p, id, pose = 'idle') => {
  const b = p.locator('.dl-hero canvas.ink-hero'), c = p.locator('.dl-hero canvas.ink-live'), k = p.locator('.dl-hero canvas.ink-k25');
  await expect(b).toHaveAttribute('data-ink', id);
  const env = await p.evaluate(() => {
    if (window.__dlGL == null) { const x = document.createElement('canvas').getContext('webgl'); window.__dlGL = !!x; if (x) { const e = x.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); } }   // vienas bandymas puslapiui, kontekstas iškart atiduodamas
    const C = (window.GAME && GAME.catalog) || {};
    return { k25: !!(C.k25 && window.KaratekaK25), gl: window.__dlGL, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, cat: { rest: !!C.rest, idleOvr: Object.keys(C.idleOvr || {}) } };
  });

  if (id === 'shark' && env.k25 && env.gl) {
    const want = K25ST[pose]; if (!want) throw new Error('K25: unknown pose ' + pose);
    await expect(k).toHaveCount(1, { timeout: 15_000 });
    await expect(k).toBeVisible({ timeout: 15_000 });
    await expect(k).toHaveCSS('pointer-events', 'none');
    await spy(p);
    await expect.poll(async () => { const s = await played(p); return s ? s.state + (s.action && s.state !== 'train' ? ':' + s.action : '') : ''; }, { message: 'K25 plays ' + want, timeout: 8000 }).toBe(want);
    await expect.poll(() => k.evaluate(painted, [128, 32]), { message: 'K25 canvas shows the fighter' }).toBeGreaterThan(100);
    if (!env.reduced) await expect.poll(() => k.evaluate(moves), { message: 'K25 canvas animates', timeout: 6000 }).toBe(true);
    // Vienas piešinys: gyvo sluoksnio nėra, kovotojo drobė tuščia (širdelės po atėjimo išblėsta)
    await expect(c).toHaveCount(0, { timeout: 15_000 });
    await expect.poll(() => b.evaluate(el => { const d = el.getContext('2d').getImageData(0, 0, el.width, el.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; }), { message: 'the hero canvas under K25 stays blank', timeout: 10_000 }).toBe(0);
    return env.reduced ? 'static' : 'live';
  }
  if (id === 'shark' && env.k25) await expect(k, 'K25 without WebGL: its canvas is not shown').toBeHidden({ timeout: 15_000 });
  else await expect(k).toBeHidden();

  // Miegant, treniruojantis ar sumažinus judesį gyvo sluoksnio nėra - ramus piešinys pačioje drobėje
  if (pose === 'sleep' || pose === 'train' || env.reduced) {
    await expect(c).toHaveCount(0, { timeout: 15_000 });
    await expect.poll(() => b.evaluate(painted, [64, 32]), { message: id + ' still picture is drawn' }).toBeGreaterThan(100);
    return 'static';
  }
  const e = expected(id, pose, env.cat);
  await expect(c).toHaveCount(1);
  await expect(c).toHaveAttribute('data-ink', id);
  await expect(c).toHaveAttribute('data-pose', e.pose);
  await expect.poll(() => b.evaluate(el => el._liveKey), { message: id + ': live set (rest/ or not)' }).toBe(id + '|' + e.pose + (e.rest ? '|rest' : ''));
  await expect(c).toHaveAttribute('data-cover', '1', { timeout: 15_000 });
  await expect(c).toBeVisible();
  await expect(c).toHaveCSS('pointer-events', 'none');
  const status = await b.evaluate(async el => {
    const stop = el._liveOff;
    const mode = await stop?.ready;
    return { mode, error: stop?.error || '' };
  });
  // A static fallback is valid only on devices with no WebGL. A missing file or invalid rig must fail.
  if (status.mode === 'static') {
    expect(status.error).toBe('WebGL unavailable');
    expect(env.gl).toBe(false);
  } else {
    expect(status.mode).toBe('live');
    await expect.poll(() => c.evaluate(moves), { message: id + ' live layer animates', timeout: 6000 }).toBe(true);
  }
  await expect.poll(() => c.evaluate(painted, [64, 32]), { message: id + ' live layer is drawn' }).toBeGreaterThan(100);
  return status.mode;
};
module.exports = { live, expected, spy, played };
