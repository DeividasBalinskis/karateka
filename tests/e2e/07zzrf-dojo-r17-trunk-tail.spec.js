// R17F (2026-12-19): K22 (baku) - straublio vija priešais pakeltą delną; K23 (rašalo drakonas) - uodegos vija žemai už nugaros, kaip inventoriuje
// (assets/game-cels.js SPLIT ir ROOT). Be prisijungimo ir be duomenų bazės: tik vietiniai failai ir tos pačios KaratekaCels funkcijos kaip žaidime (kaip 07zzrd, 07zzre).
// Gyvos sruogos atskiriamos nuo nupiešto kūno: tas pats kadras tuo pačiu laiku nupiešiamas du kartus - be sruogų (WebGL drawArrays tuo metu nieko nepiešia)
// ir su jomis. Kadras nupiešiamas ir į dešinę, ir veidrodiškai (veidrodinis apverčiamas atgal).
// K22 s0: straublys - vienintelė gyva sruoga virš diržo, piešiama priešais kūną - dengia nupieštus nepermatomus taškus virš diržo (delnas, krūtinė):
//   ≥ 120 pakeistų taškų. Iki R17F visas straublys buvo už kūno (delnas dengė vijos galą): 0.
// K23 s0, s3, c2: šviesūs uodegos taškai (gyvi, kur kūnas permatomas, šviesūs, mažai spalvos, už diržo vidurio) matomi (≥ 250), o jų vidurys -
//   ne aukščiau kaip 40 px virš žalio diržo viršaus: vija už nugaros prie klubų. Iki R17F šaknis buvo ties diržu, vija kildavo iki galvos (vidurys ~60 px virš diržo).
// R17G: diržas - ištisinė juosta per ≥ 3 eilutes (≥ 40 taškų, kūno viduryje), ne viena ilgiausia eilutė: pasisukus (K23 s3) diržas įstrižas, eilutėje tik ~15 taškų.
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
const PUB = path.join(__dirname, '..', '..', 'public_html'), ORIGIN = 'https://cels.invalid/';
const SEQS = ['rest', 'punch', 'kick', 'block', 'hit', 'pet', 'calm', 'med', 'petsit'];

async function open(page) {
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route(ORIGIN + '**', r => {
    const f = decodeURIComponent(new URL(r.request().url()).pathname.slice(1)), file = path.resolve(PUB, f);
    if (!f) return r.fulfill({ contentType: 'text/html', body: '<!DOCTYPE html><body></body>' });
    if (!file.startsWith(PUB + path.sep) || !fs.existsSync(file) || !/^(assets\/game-(living|cels)\.js|img\/zaidimas\/ink-shadow\/.+\.(webp|json))$/.test(f)) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ path: file });
  });
  await page.goto(ORIGIN);
  for (const n of ['living', 'cels']) await page.addScriptTag({ url: ORIGIN + 'assets/game-' + n + '.js' });
  return errors;
}

// Kadrai ids abiem kryptimis: nupiešiami be sruogų ir su jomis, grąžinami matai (mode: 'trunk' - K22, 'tail' - K23)
const measure = (page, nr, ids, mode) => page.evaluate(async ({ nr, ids, mode, SEQS }) => {
  const base = '/img/zaidimas/ink-shadow/', c = window.KaratekaCels, W = 824, H = 502;
  if (!await c.load(nr, base + 'actions/cels/', base + 'assets/')) return { error: c.error(nr) || 'not loaded' };
  const make = () => { const v = document.createElement('canvas'); v.width = W; v.height = H; return v; };
  const v = make(), g = v.getContext('2d', { willReadFrequently: true }), m = make(), h = m.getContext('2d', { willReadFrequently: true });
  const GL = WebGLRenderingContext.prototype, real = GL.drawArrays;
  const shot = (o, live) => {
    g.clearRect(0, 0, W, H); GL.drawArrays = live ? real : function () { };
    let name; try { name = c.draw(g, o); } finally { GL.drawArrays = real; }
    h.setTransform(1, 0, 0, 1, 0, 0); h.clearRect(0, 0, W, H);
    if (o.facing < 0) h.setTransform(-1, 0, 0, 1, W, 0);   // veidrodinis - atgal į dešinę
    h.drawImage(v, 0, 0); h.setTransform(1, 0, 0, 1, 0, 0);
    return { name, d: h.getImageData(0, 0, W, H).data };
  };
  const isBelt = mode === 'trunk' ? (d, i) => d[i + 2] > d[i] + 35 && d[i + 2] > d[i + 1] + 20 : (d, i) => d[i + 1] > d[i] + 30 && d[i + 1] > d[i + 2] + 15;
  // diržas nupieštame kūne: eilutė su daugiausia diržo spalvos taškų ir ištisinė juosta aplink ją (eilutės, kuriose ≥ 30 % jos ir ≥ 4 taškai);
  // viršus - juostos viršus. R17G: pasisukus (K23 s3) diržas įstrižas - vienoje eilutėje tik ~15 taškų, todėl tikrinama visa juosta: eilučių ir taškų joje
  const belt = d => {
    const cnt = new Int32Array(H), sx = new Float64Array(H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (d[i + 3] > 200 && isBelt(d, i)) { cnt[y]++; sx[y] += x; } }
    let best = 0; for (let y = 1; y < H; y++) if (cnt[y] > cnt[best]) best = y;
    const lim = Math.max(4, .3 * cnt[best]); let top = best, bot = best;
    while (top > 0 && cnt[top - 1] >= lim) top--;
    while (bot < H - 1 && cnt[bot + 1] >= lim) bot++;
    let n = 0, s = 0; for (let y = top; y <= bot; y++) { n += cnt[y]; s += sx[y]; }
    return { top, n: cnt[best], rows: cnt[best] ? bot - top + 1 : 0, band: n, x: n ? s / n : W / 2 };
  };
  const trunk = (C, L) => {
    const B = belt(C); let changed = 0;
    for (let y = 0; y < B.top; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4; if (C[i + 3] < 250) continue;
      if (Math.abs(L[i] - C[i]) + Math.abs(L[i + 1] - C[i + 1]) + Math.abs(L[i + 2] - C[i + 2]) > 60) changed++;
    }
    return { changed, beltTop: B.top, beltN: B.n, beltRows: B.rows, beltBand: B.band, beltX: Math.round(B.x) };
  };
  const tail = (C, L) => {
    const B = belt(C); let n = 0, sy = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < Math.min(W, Math.round(B.x)); x++) {
      const i = (y * W + x) * 4; if (C[i + 3] >= 40 || L[i + 3] <= 200) continue;
      const hi = Math.max(L[i], L[i + 1], L[i + 2]), lo = Math.min(L[i], L[i + 1], L[i + 2]);
      if (hi - lo < 90 && .3 * L[i] + .59 * L[i + 1] + .11 * L[i + 2] > 170) { n++; sy += y; }   // šviesi uodega (ir jos gelsvas, žalsvas ruožas), ne tamsūs plaukai
    }
    return { n, above: n ? Math.round(B.top - sy / n) : null, beltTop: B.top, beltN: B.n, beltRows: B.rows, beltBand: B.band, beltX: Math.round(B.x) };
  };
  const out = { 1: {}, '-1': {} };
  for (const facing of [1, -1]) for (const seq of SEQS) for (let k = 0; k <= 50; k++) {
    const o = { nr, seq, phase: () => k / 50, time: 50, t0: 50, k: 1, facing, reduced: true, prev: null };
    const C = shot(o, false); if (!C.name || !ids.includes(C.name) || out[facing][C.name]) continue;
    const L = shot(o, true);
    out[facing][C.name] = (mode === 'trunk' ? trunk : tail)(C.d, L.d);
  }
  c.release(nr);
  return out;
}, { nr, ids, mode, SEQS });

// diržas rastas: ištisinė juosta per ≥ 3 eilutes, joje ≥ 40 diržo spalvos taškų, kūno viduryje (x 250-580; kovotojas stovi ties 397)
const beltFound = (a, d, colour) => {
  expect(a.beltRows, `${d}: ${colour} belt is a band through 3+ rows`).toBeGreaterThanOrEqual(3);
  expect(a.beltBand, `${d}: ${colour} belt band has enough pixels`).toBeGreaterThanOrEqual(40);
  expect(a.beltX >= 250 && a.beltX <= 580, `${d}: ${colour} belt is near the body centre`).toBe(true);
};

test('R17F: K22 baku trunk curl is drawn in front of the raised palm (normal and mirrored)', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await open(page);
  const r = await measure(page, 'K22', ['s0'], 'trunk');
  expect(r.error, 'K22 frames load').toBeUndefined();
  for (const facing of ['1', '-1']) {
    const a = r[facing].s0, side = facing === '1' ? 'facing right' : 'mirrored', d = `K22 s0 (${side}) ${JSON.stringify(a)}`;
    expect(a, `K22 s0 (${side}) is shown by a sequence`).toBeTruthy();
    beltFound(a, d, 'blue');
    expect(a.changed, `${d}: the live trunk covers painted pixels above the belt (palm, chest)`).toBeGreaterThanOrEqual(120);
  }
  expect(errors, 'no page errors').toEqual([]);
});

test('R17F: K23 ink dragon tail curls low behind the back, as in its inventory picture (normal and mirrored)', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await open(page);
  const IDS = ['s0', 's3', 'c2'];
  const r = await measure(page, 'K23', IDS, 'tail');
  expect(r.error, 'K23 frames load').toBeUndefined();
  for (const facing of ['1', '-1']) for (const id of IDS) {
    const a = r[facing][id], side = facing === '1' ? 'facing right' : 'mirrored', d = `K23 ${id} (${side}) ${JSON.stringify(a)}`;
    expect(a, `K23 ${id} (${side}) is shown by a sequence`).toBeTruthy();
    beltFound(a, d, 'green');
    expect(a.n, `${d}: pale tail curl is visible behind the body`).toBeGreaterThanOrEqual(250);
    expect(a.above, `${d}: tail curl sits by the hips (centre at most 40 px above the belt top), not up by the head`).toBeLessThanOrEqual(40);
  }
  expect(errors, 'no page errors').toEqual([]);
});
