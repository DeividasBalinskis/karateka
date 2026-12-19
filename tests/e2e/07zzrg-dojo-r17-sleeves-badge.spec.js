// R17G, R17G2 (2026-12-19): K28 (kalnų drakonas) - baltos rankovės ir juodi teptuko kalnai ant kelnių, kaip inventoriuje (assets/K28-idle-body.webp);
// K32 (žaibo drakonas) - s5, s6 kadruose žaibo ženklas tik priekinėje (vedančioje) rankovėje (assets/game-cels.js GI28, BADGE32).
// Be prisijungimo ir be duomenų bazės: tik vietiniai failai ir tos pačios KaratekaCels funkcijos kaip žaidime (kaip 07zzrf). Tikrinamas tik nupieštas kūnas
// (gyvos sruogos tuo metu nepiešiamos - WebGL drawArrays nieko nedaro), abiem kryptimis (veidrodinis apverčiamas atgal - tie patys scenos px).
// Storas juodas taškas - visi 3 × 3 aplink juodi (L < 90, beveik pilki): tokie kailio plotai ir žaibas; kontūrai, raukšlės ir audinio raštas - ne.
// K28 s0, s3, k5, c0, c2, c4: rankovės vidus tarp peties ir alkūnės (ARMS - scenos px, nuskaityta iš R17G kadrų; ne karčiai, ne nugara, ne kaklas) - ant kūno
//   (≥ 70 % nepermatomų) ir storų juodų ≤ 12 % (iki R17G - tamsus kailis, didžioji dalis); s0, s3: kelnėse (60-108 px po diržo viršumi) yra ištisinė tamsi
//   (L < 110, tarpai ≤ 2 px) horizontali atkarpa ≥ 24 px - kalnų juosta per klešnę (be jos ten tik ploni kontūrai; švarko apvadas - aukščiau, čiurnų kailis - žemiau)
// K32 s5, s6: priekinis ženklas (iš dalies uždengtas dilbio) - FRONT plote ≥ 15 juodų taškų; galinės rankovės plote (REAR - išmatuoto ploto vidus be 3 px
//   krašto) storų juodų ≤ 8 (iki R17G2 - didelis žaibas)
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
const PUB = path.join(__dirname, '..', '..', 'public_html'), ORIGIN = 'https://cels.invalid/';
const SEQS = ['rest', 'punch', 'kick', 'block', 'hit', 'pet', 'calm', 'med', 'petsit'];
const ARMS = {   // [x0, y0, x1, y1] scenos px, žiūrint į dešinę: galinė (kairė) ir priekinė (dešinė) rankovė; spyryje - tik galinė (priekyje - spiriančios kojos klešnė)
  s0: [[298, 214, 318, 234], [458, 218, 476, 236]],
  s3: [[316, 236, 334, 254], [456, 216, 474, 234]],
  k5: [[398, 224, 414, 240]],
  c0: [[322, 232, 340, 250], [456, 232, 474, 250]],   // R17H: priekinė 8 px arčiau peties (ties 464 - jau rankovės kraštas)
  c2: [[318, 298, 336, 316], [438, 310, 456, 328]],   // R17H QA: dešinės rankos rankovė (ties 454 - jau oras)
  c4: [[318, 300, 336, 318], [448, 315, 466, 333]]
};
const FRONT = [426, 221, 440, 242], REAR = { s5: [328, 233, 343, 259], s6: [333, 237, 365, 272] };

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

// Kadrai ids abiem kryptimis, tik nupieštas kūnas; mode: 'gi' - K28 rankovės ir kelnės, 'badge' - K32 ženklas; spec - tikrinami plotai
const measure = (page, nr, ids, mode, spec) => page.evaluate(async ({ nr, ids, mode, spec, SEQS }) => {
  const base = '/img/zaidimas/ink-shadow/', c = window.KaratekaCels, W = 824, H = 502;
  if (!await c.load(nr, base + 'actions/cels/', base + 'assets/')) return { error: c.error(nr) || 'not loaded' };
  const make = () => { const v = document.createElement('canvas'); v.width = W; v.height = H; return v; };
  const v = make(), g = v.getContext('2d', { willReadFrequently: true }), m = make(), h = m.getContext('2d', { willReadFrequently: true });
  const GL = WebGLRenderingContext.prototype, real = GL.drawArrays;
  const shot = o => {
    g.clearRect(0, 0, W, H); GL.drawArrays = function () { };
    let name; try { name = c.draw(g, o); } finally { GL.drawArrays = real; }
    h.setTransform(1, 0, 0, 1, 0, 0); h.clearRect(0, 0, W, H);
    if (o.facing < 0) h.setTransform(-1, 0, 0, 1, W, 0);   // veidrodinis - atgal į dešinę
    h.drawImage(v, 0, 0); h.setTransform(1, 0, 0, 1, 0, 0);
    return { name, d: h.getImageData(0, 0, W, H).data };
  };
  const L = (d, i) => .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2], C = (d, i) => Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]);
  const dark = (d, x, y) => { const i = (y * W + x) * 4; return d[i + 3] > 200 && L(d, i) < 90 && C(d, i) < 48; };
  const thick = (d, x, y) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (!dark(d, x + a, y + b)) return false; return true; };
  // plote [x0, y0, x1, y1]: visi taškai, nepermatomi, juodi, stori juodi ir storų dalis tarp nepermatomų
  const area = (d, r) => {
    let n = 0, solid = 0, ink = 0, th = 0;
    for (let y = r[1]; y <= r[3]; y++) for (let x = r[0]; x <= r[2]; x++) { n++; if (d[(y * W + x) * 4 + 3] <= 200) continue; solid++; if (dark(d, x, y)) ink++; if (thick(d, x, y)) th++; }
    return { n, solid, ink, thick: th, share: solid ? Math.round(1000 * th / solid) / 1000 : null };
  };
  // diržas (žemiau 220 - ne ragai ir ne karčiai): eilutė su daugiausia diržo spalvos taškų ir ištisinė juosta aplink ją (eilutės, kuriose ≥ 30 % jos ir ≥ 4 taškai);
  // viršus - juostos viršus. Kaip 07zzrf: pasisukus diržas įstrižas, todėl tikrinama visa juosta (eilutės, taškai, vieta), ne viena eilutė
  const isBelt = nr === 'K28' ? (d, i) => d[i] > 140 && d[i + 1] > 90 && d[i + 2] < 95 && d[i] - d[i + 2] > 90 : (d, i) => d[i] > 150 && d[i] - d[i + 1] > 80 && d[i] - d[i + 2] > 80;
  const belt = d => {
    const cnt = new Int32Array(H), sx = new Float64Array(H);
    for (let y = 220; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (d[i + 3] > 200 && isBelt(d, i)) { cnt[y]++; sx[y] += x; } }
    let best = 220; for (let y = 221; y < H; y++) if (cnt[y] > cnt[best]) best = y;
    const lim = Math.max(4, .3 * cnt[best]); let top = best, bot = best;
    while (top > 220 && cnt[top - 1] >= lim) top--;
    while (bot < H - 1 && cnt[bot + 1] >= lim) bot++;
    let n = 0, s = 0; for (let y = top; y <= bot; y++) { n += cnt[y]; s += sx[y]; }
    return { beltTop: top, beltRows: cnt[best] ? bot - top + 1 : 0, beltBand: n, beltX: Math.round(n ? s / n : W / 2) };
  };
  const gi = (d, id) => {
    const B = belt(d), top = B.beltTop; let run = 0;
    for (let y = top + 60; y <= Math.min(H - 1, top + 108); y++) {
      let r = 0, gap = 0;
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4, ink = d[i + 3] > 200 && L(d, i) < 110;
        if (ink) { r = r ? r + gap + 1 : 1; gap = 0; if (r > run) run = r; } else if (r && gap < 2) gap++; else { r = 0; gap = 0; }
      }
    }
    return Object.assign(B, { arms: (spec.arms[id] || []).map(r => area(d, r)), run });
  };
  const badge = (d, id) => Object.assign(belt(d), { front: area(d, spec.front), rear: area(d, spec.rear[id]) });
  const out = { 1: {}, '-1': {} };
  for (const facing of [1, -1]) for (const seq of SEQS) for (let k = 0; k <= 50; k++) {
    const o = { nr, seq, phase: () => k / 50, time: 50, t0: 50, k: 1, facing, reduced: true, prev: null };
    const S = shot(o); if (!S.name || !ids.includes(S.name) || out[facing][S.name]) continue;
    out[facing][S.name] = mode === 'gi' ? gi(S.d, S.name) : badge(S.d, S.name);
  }
  c.release(nr);
  return out;
}, { nr, ids, mode, spec, SEQS });

// diržas rastas: ištisinė juosta per ≥ 3 eilutes, joje ≥ 40 diržo spalvos taškų, kūno viduryje (x 250-580; kovotojas stovi ties 397) - kaip 07zzrf
const beltFound = (a, d, colour) => {
  expect(a.beltRows, `${d}: ${colour} belt is a band through 3+ rows`).toBeGreaterThanOrEqual(3);
  expect(a.beltBand, `${d}: ${colour} belt band has enough pixels`).toBeGreaterThanOrEqual(40);
  expect(a.beltX >= 250 && a.beltX <= 580, `${d}: ${colour} belt is near the body centre`).toBe(true);
};

test('R17G2: K28 mountain dragon wears white sleeves between shoulder and elbow and brush mountains on the trousers (normal and mirrored)', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await open(page);
  const IDS = Object.keys(ARMS), ZIG = ['s0', 's3'];
  const r = await measure(page, 'K28', IDS, 'gi', { arms: ARMS });
  expect(r.error, 'K28 frames load').toBeUndefined();
  for (const facing of ['1', '-1']) for (const id of IDS) {
    const a = r[facing][id], side = facing === '1' ? 'facing right' : 'mirrored', d = `K28 ${id} (${side}) ${JSON.stringify(a)}`;
    expect(a, `K28 ${id} (${side}) is shown by a sequence`).toBeTruthy();
    beltFound(a, d, 'gold');
    a.arms.forEach((s, j) => {
      expect(s.solid, `${d}: sleeve box ${j} lies on the body`).toBeGreaterThanOrEqual(.7 * s.n);
      expect(s.share, `${d}: sleeve box ${j} is white cloth, not dark fur`).toBeLessThanOrEqual(.12);
    });
    if (ZIG.includes(id)) expect(a.run, `${d}: a brush mountain band crosses a trouser leg at the knee line`).toBeGreaterThanOrEqual(24);
  }
  expect(errors, 'no page errors').toEqual([]);
});

test('R17G2: K32 keeps the lightning badge only on the front sleeve in s5 and s6 (normal and mirrored)', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await open(page);
  const IDS = ['s5', 's6'];
  const r = await measure(page, 'K32', IDS, 'badge', { front: FRONT, rear: REAR });
  expect(r.error, 'K32 frames load').toBeUndefined();
  for (const facing of ['1', '-1']) for (const id of IDS) {
    const a = r[facing][id], side = facing === '1' ? 'facing right' : 'mirrored', d = `K32 ${id} (${side}) ${JSON.stringify(a)}`;
    expect(a, `K32 ${id} (${side}) is shown by a sequence`).toBeTruthy();
    beltFound(a, d, 'red');
    expect(a.front.ink, `${d}: the small front badge (partly behind the forearm) is still drawn`).toBeGreaterThanOrEqual(15);
    expect(a.rear.thick, `${d}: the big lightning on the rear sleeve is cleaned`).toBeLessThanOrEqual(8);
  }
  expect(errors, 'no page errors').toEqual([]);
});
