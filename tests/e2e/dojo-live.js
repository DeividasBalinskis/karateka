// Dojo kovotojo gyvas vaizdas (v2.25). live(p, id, pose): pose - ką kovotojas veikia namie: 'idle' (nieko), 'meditate'; K25 - dar 'sleep', 'train'.
// K25 (shark), kai yra grotuvas (GAME.catalog.k25 ir window.KaratekaK25) ir WebGL: piešia tik .ink-k25 - ji juda, groja prašytą būseną, .ink-live nėra, .ink-hero tuščia.
// Kiti 35 (ir K25 be grotuvo ar be WebGL): KaratekaLiving sluoksnis .ink-live su tikrąja namų poza; be WebGL - ramus piešinys. Kovoje visi - 'idle' (čia netikrinama).
// R14b: kadrų kovotojams pirma laukiama, kol kadrai įsikels; kuriems namie nurodytas savas kadras (celWant) - tikrinama viena matoma, nupiešta ir judanti .ink-cel.
// R15: namie ramiai stovint (pose 'idle') visi 34 - tas pats piešinys, kaip inventoriaus peržiūroje (fighters/<raktas>-idle.webp; K20 - idleOvr), gyvas:
// .ink-live iš assets/ (K20 - rest/assets/), niekada .ink-cel, sėdėjimas ar buvęs namų poilsio rinkinys. Tikrinama pikseliais (previewMatch): gyvo sluoksnio
// kontūras sutampa su peržiūros piešiniu (IoU ≥ .80) ir labiau nei su buvusiu poilsio piešiniu, ir sluoksnis juda.
const { expect } = require('@playwright/test');

// 35 dabartiniai kovotojai (K10 išimtas). K25 (shark) - savo grotuve
const FIGHTERS = ['stone', 'icepanda', 'swolf-white', 'bison', 'hedgehog', 'moth', 'kangaroo', 'toad', 'weasel', 'icedragon', 'scat', 'kitsune', 'ghost', 'turtle', 'frog', 'deer', 'crane', 'oni', 'kitsune9', 'phoenix', 'baku', 'tree', 'swolf', 'shark', 'moonwolf', 'wdragon', 'ram', 'octo', 'gdragon', 'medusa', 'lava', 'gorilla', 'quetzal', 'narwhal', 'manta'];
// Kurie turi buvusį namų poilsio piešinį (rest/assets/Kxx-idle-still.webp) - su juo palyginama, kad rodomas ne jis
const REST_FILES = ['stone', 'icepanda', 'swolf-white', 'bison', 'hedgehog', 'moth', 'kangaroo', 'toad', 'weasel', 'icedragon', 'scat', 'kitsune', 'ghost', 'turtle', 'frog', 'deer', 'baku', 'tree', 'swolf', 'moonwolf', 'wdragon', 'gdragon', 'lava', 'gorilla', 'quetzal', 'narwhal'];
const K25ST = { idle: 'idle', meditate: 'meditate', sleep: 'sleep', train: 'train' };
// Kadrų kovotojai (game-ink.js cels()) namie piešia viena .ink-cel, gyvas sluoksnis paslėptas, tik medituodami:
// CELCALM be MEDLIVE (K06, K17, K24) ir SIT_C2 (K16, K21, K29) - savo c2. Kiti medituojant ir visi 34 stovint - gyvas sluoksnis
const CEL_MED = ['moth', 'deer', 'swolf', 'frog', 'phoenix', 'octo'];
/** Kuris kadras namie turi būti .ink-cel ('med:c2') arba '' - gyvas sluoksnis */
function celWant(id, pose) { return pose === 'meditate' && CEL_MED.includes(id) ? 'med:c2' : ''; }

/** Kokia .ink-live poza namie ir ar iš rest/ (tik K20 pataisytas idleOvr). cat - {idleOvr: [raktai]} */
function expected(id, pose, cat) {
  if (!FIGHTERS.includes(id)) throw new Error('dojo-live.js: unknown fighter ' + id + ' - add it to FIGHTERS');
  return { pose, rest: pose === 'idle' && cat.idleOvr.includes(id) };
}
/** K numeris kaip app/game.php: GAME_ROSTER eilė, K33 nėra */
const kNr = (keys, id) => { const i = keys.indexOf(id) + 1; return i ? 'K' + String(i >= 33 ? i + 1 : i).padStart(2, '0') : ''; };
/** Puslapyje: drobės (el) kontūras prieš peržiūros piešinį ir buvusį poilsio piešinį, nupieštus taip pat, kaip KaratekaLiving (pėdų taškas data-x/y, data-unit).
    64 × 64 kaukės (alfa > 96), IoU. a = {id, rest: ar lyginti su rest/, flip: piešinys apverstas pačioje drobėje (ramus piešinys .ink-hero)} */
const previewMatch = (el, a) => new Promise(done => {
  const C = GAME.catalog, r = C.roster[a.id], keys = Object.keys(C.roster), ovr = (C.idleOvr || {})[a.id], i = keys.indexOf(a.id) + 1, K = 'K' + String(i >= 33 ? i + 1 : i).padStart(2, '0');
  const base = C.rosterImg || '/img/zaidimas/ink-shadow/', v = '?v=' + (C.rosterV || 1), N = 64, W = el.width, H = el.height;
  const d = el.dataset.unit ? el.dataset : { unit: a.unit, x: a.x, y: a.y }, z = +d.unit * W / r[4], x0 = W * +d.x - z * r[2], y0 = H * +d.y - z * r[3];
  const load = src => new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
  const mask = draw => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; draw(g); const p = g.getImageData(0, 0, N, N).data, m = new Uint8Array(N * N); for (let j = 0; j < N * N; j++) m[j] = p[j * 4 + 3] > 96 ? 1 : 0; return m; };
  const ref = im => mask(g => { g.scale(N / W, N / H); if (a.flip) { g.translate(2 * W * +d.x, 0); g.scale(-1, 1); } g.drawImage(im, x0, y0, z * r[0], z * r[1]); });
  const iou = (p, q) => { let n = 0, u = 0; for (let j = 0; j < p.length; j++) { n += p[j] & q[j]; u += p[j] | q[j]; } return u ? +(n / u).toFixed(3) : 0; };
  Promise.all([load(base + (ovr ? 'rest/assets/' + ovr + '-idle-still' : 'fighters/' + a.id + '-idle') + '.webp' + v), a.rest && !ovr ? load(base + 'rest/assets/' + K + '-idle-still.webp' + v) : null]).then(([m, rs]) => {
    if (!m) return done({ err: 'preview picture missing' });
    const live = mask(g => g.drawImage(el, 0, 0, N, N));
    done({ err: '', master: iou(live, ref(m)), rest: rs ? iou(live, ref(rs)) : null, px: live.reduce((p, q) => p + q, 0) });
  });
});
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
  const want = id === 'shark' ? '' : celWant(id, pose);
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
  if (pose === 'idle') {
    // R15: matosi pats kortelės piešinys - virš jo nėra matomo kadro, kontūras sutampa su peržiūra, o ne su buvusiu poilsio piešiniu
    await expect.poll(() => p.evaluate(() => [...document.querySelectorAll('.dl-hero canvas.ink-cel')].filter(e => getComputedStyle(e).visibility !== 'hidden').length), { message: id + ' idle: no frame canvas over the preview', timeout: 5000 }).toBe(0);
    const m = await c.evaluate(previewMatch, { id, rest: REST_FILES.includes(id) });
    const d = id + ' idle vs preview ' + JSON.stringify(m);
    expect(m.err, d).toBe('');
    expect(m.master, 'the living layer is the inventory picture: ' + d).toBeGreaterThanOrEqual(.8);
    if (m.rest !== null) expect(m.master, 'closer to the inventory picture than to the old rest drawing: ' + d).toBeGreaterThan(m.rest);
  }
  return status.mode;
};
module.exports = { live, expected, spy, played, previewMatch, kNr, FIGHTERS, REST_FILES, CEL_MED };
