// Dojo kovotojo gyvas vaizdas (v2.25). live(p, id, pose): pose - ką kovotojas veikia namie: 'idle' (nieko), 'meditate'; K25 - dar 'sleep', 'train'.
// K25 (shark), kai yra grotuvas (GAME.catalog.k25 ir window.KaratekaK25) ir WebGL: piešia tik .ink-k25 - ji juda, groja prašytą būseną, .ink-live nėra, .ink-hero tuščia.
// Kiti 35 (ir K25 be grotuvo ar be WebGL): KaratekaLiving sluoksnis .ink-live su tikrąja namų poza; be WebGL - ramus piešinys. Kovoje visi - 'idle' (čia netikrinama).
// R14b: kadrų kovotojams pirma laukiama, kol kadrai įsikels; kuriems namie nurodytas savas kadras (celWant) - tikrinama viena matoma, nupiešta ir judanti .ink-cel.
const { expect } = require('@playwright/test');

const SIT_HOME = ['phoenix', 'octo', 'manta'];                       // K21, K29, K37 - namie visada sėdi
const OWN_IDLE = ['crane', 'oni', 'kitsune9', 'ram', 'medusa', 'shark'];   // K18, K19, K20, K28, K31 - sava stovėsena; K25 be grotuvo - taip pat
const REST = ['stone', 'icepanda', 'swolf-white', 'bison', 'hedgehog', 'moth', 'kangaroo', 'toad', 'weasel', 'icedragon', 'scat', 'kitsune', 'ghost', 'turtle', 'frog', 'deer', 'baku', 'tree', 'swolf', 'moonwolf', 'wdragon', 'gdragon', 'lava', 'gorilla', 'quetzal', 'narwhal'];   // 26: poilsio rinkinys (rest/, failų 27 - K10 Vabalas išimtas 2026-12-18), kol jo nėra - sėdi
const K25ST = { idle: 'idle', meditate: 'meditate', sleep: 'sleep', train: 'train' };
// Kadrų kovotojai (game-ink.js cels()), kai yra visas kadrų rinkinys ir poilsio rinkinys (cat.rest). Namie tada piešia viena .ink-cel, gyvas sluoksnis paslėptas:
// stovint - CELCALM (K06, K12, K17, K24, K34) ir CELHOME (K08) savo c0; SIT_HOME (K16, K21, K26, K29, K37) sėdi savo c2;
// medituojant - CELCALM be MEDLIVE (K06, K17, K24) ir SIT_C2 (K16, K21, K29) savo c2. Kiti (ir K12, K34, K08, K26, K37 medituojant) - gyvas sluoksnis
const CEL_IDLE_CALM = ['moth', 'scat', 'deer', 'swolf', 'gorilla', 'toad'];
const CEL_IDLE_SIT = ['frog', 'phoenix', 'moonwolf', 'octo', 'manta'];
const CEL_MED = ['moth', 'deer', 'swolf', 'frog', 'phoenix', 'octo'];
/** Kuris kadras namie turi būti .ink-cel ('calm:c0' | 'med:c2') arba '' - gyvas sluoksnis */
function celWant(id, pose, cat) {
  if (pose === 'idle') return CEL_IDLE_SIT.includes(id) ? 'med:c2' : CEL_IDLE_CALM.includes(id) && cat.rest ? 'calm:c0' : '';
  return pose === 'meditate' && CEL_MED.includes(id) ? 'med:c2' : '';
}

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
    return { k25: !!(C.k25 && window.KaratekaK25), gl: window.__dlGL, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, cat: { rest: !!C.rest, idleOvr: Object.keys(C.idleOvr || {}) }, cels: Object.assign({}, C.cels || {}) };
  });
  // Kadrų kovotojas: pirma jo kadrai iki galo įkeliami (būsena 2, be klaidos) - tik tada tikrinama, kas matosi (ne gyvas sluoksnis, kol kadrai dar kraunasi)
  const nr = env.cels[id];
  if (nr && id !== 'shark' && (pose === 'idle' || pose === 'meditate')) await expect.poll(() => p.evaluate(nr => GameArt.cel(document.querySelector('.dl-hero')) + ' ' + (window.KaratekaCels ? KaratekaCels.error(nr) : 'no player'), nr), { message: id + ' frames ready before the check', timeout: 20_000 }).toBe(nr + ':2 ');
  const want = id === 'shark' ? '' : celWant(id, pose, env.cat);
  if (want) {
    expect(nr, id + ': the atlas must have its frames (' + want + ' at home), no silent fallback').toBeTruthy();
    const o = p.locator('.dl-hero canvas.ink-cel');
    await expect(o).toHaveCount(1, { timeout: 15_000 });
    await expect.poll(() => o.evaluate(el => getComputedStyle(el).visibility !== 'hidden' && el.offsetWidth > 0 ? el.dataset.cel || '' : ''), { message: id + ' ' + pose + ' shows ' + want, timeout: 10_000 }).toBe(want);
    // 10 ėminių kas 200 ms: kiekviename - tas pats kadras, matomas, nupieštas, gyvas sluoksnis paslėptas, ramaus piešinio kūno nėra; juda pikseliai (sruogos) arba CSS kvėpavimas
    const r = await p.evaluate(() => new Promise(done => {
      const h = document.querySelector('.dl-hero'), o = h.querySelector('canvas.ink-cel'), b = h.querySelector('canvas.ink-hero'), n = 96, c = document.createElement('canvas'); c.width = c.height = n;
      const g = c.getContext('2d', { willReadFrequently: true }), vis = e => !!e && getComputedStyle(e).visibility !== 'hidden' && e.offsetWidth > 0, rows = [];
      const body = () => { const d = b.getContext('2d').getImageData(0, 0, b.width, b.height).data; let k = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 200) k++; return k; };
      const snap = () => { g.clearRect(0, 0, n, n); g.drawImage(o, 0, 0, n, n); const d = g.getImageData(0, 0, n, n).data; let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 32) k++; return { d, k }; };
      const first = snap();
      (function f(i) {
        const s = i ? snap() : first, lv = [...h.querySelectorAll('canvas.ink-live')].filter(vis).length;
        rows.push({ cel: vis(o) ? o.dataset.cel || '' : '', cels: h.querySelectorAll('canvas.ink-cel').length, live: lv, body: body(), painted: s.k, tf: o.style.transform, px: i ? s.d.some((v, j) => Math.abs(v - first.d[j]) > 3) : false });
        if (i < 9) setTimeout(() => f(i + 1), 200); else done(rows);
      })(0);
    }));
    const d = id + ' ' + pose + ' ' + JSON.stringify(r.map(x => [x.cel, x.cels, x.live, x.body, x.painted, x.tf, x.px]));
    expect(r.every(x => x.cel === want && x.cels === 1 && x.live === 0), 'one visible frame canvas, the living layer hidden, every sample: ' + d).toBe(true);
    expect(r.every(x => x.body < 8), 'no still body under the frames: ' + d).toBe(true);
    expect(r.every(x => x.painted > 100), 'the frame is painted: ' + d).toBe(true);
    if (!env.reduced) expect(r.some(x => x.px) || new Set(r.map(x => x.tf)).size > 1, 'the frame moves (strands or breathing): ' + d).toBe(true);
    return env.reduced ? 'static' : 'live';
  }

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
