// R17H (2026-12-19): K23 (rašalo drakonas) - uodega prisegta prie galinės šlaunies ir tarpiniuose (b1-b4), ir spyrio (k1-k3) kadruose (assets/game-cels.js ROOT, PIN).
// Be prisijungimo ir be duomenų bazės: tik vietiniai failai ir tos pačios KaratekaCels funkcijos kaip žaidime (kaip 07zzrf). Abiem kryptimis (veidrodinis apverčiamas atgal).
// Kiekvienas kadras dviem būdais: sumažinus judesį ir realiu laiku - greitas spyris (0.785 s, kaip peržiūros kadrai), iškart po kadro pasikeitimo (≤ 1.6 ms),
// kai klubo taškas labiausiai atsilieka nuo ankstesnių kadrų. Tas pats kadras tuo pačiu laiku nupiešiamas be sruogų (WebGL drawArrays nieko nedaro) ir su jomis.
// Skaitoma tik iškarpa aplink klubus (CROP), ne visas kadras.
// Klubų juosta - eilutės nuo žalio diržo viršaus + 10 iki + 70. Kiekvienoje: kūnas - kairiausias nupieštas taškas (alfa ≥ 125, kairiau diržo vidurio - 20),
// uodega - dešiniausias gyvų sruogų taškas kairiau jo, ne toliau nei 40 px (su sruogomis alfa > 125, be jų < 125 ir sruogos pridėjo > 50); tarpas = kūnas - uodega - 1.
// Uodega juostoje matoma (≥ 4 eilutės), mažiausias tarpas ≤ 3 px (švelnus kontūro kraštas). Iki R17H: b2-b4 (s0 šaknis + kadro poslinkis) ir realiu laiku k1-k3
// (šaknis atsiliko ≤ 17 / 14 px nuo nupiešto klubo) - 8-11 px tarpas.
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
const PUB = path.join(__dirname, '..', '..', 'public_html'), ORIGIN = 'https://cels.invalid/';
const IDS = ['b1', 'b2', 'b3', 'b4', 'k1', 'k2', 'k3'];
const CROP = [220, 200, 460, 230];   // x, y, plotis, aukštis (scenos px): diržas, klubai ir uodegos apatinė vija visuose tikrinamuose kadruose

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

const measure = page => page.evaluate(async ({ IDS, CROP }) => {
  const base = '/img/zaidimas/ink-shadow/', c = window.KaratekaCels, nr = 'K23', W = 824, H = 502, [X0, Y0, CW, CH] = CROP;
  if (!await c.load(nr, base + 'actions/cels/', base + 'assets/')) return { error: c.error(nr) || 'not loaded' };
  const make = () => { const v = document.createElement('canvas'); v.width = W; v.height = H; return v; };
  const v = make(), g = v.getContext('2d'), m = make(), h = m.getContext('2d', { willReadFrequently: true });
  const GL = WebGLRenderingContext.prototype, real = GL.drawArrays;
  // strands - su gyvomis sruogomis; read - tik tada nuskaitoma iškarpa
  const shot = (o, strands, read) => {
    g.clearRect(0, 0, W, H); GL.drawArrays = strands ? real : function () { };
    let name; try { name = c.draw(g, o); } finally { GL.drawArrays = real; }
    if (!read || !name) return { name };
    h.setTransform(1, 0, 0, 1, 0, 0); h.clearRect(0, 0, W, H);
    if (o.facing < 0) h.setTransform(-1, 0, 0, 1, W, 0);   // veidrodinis - atgal į dešinę
    h.drawImage(v, 0, 0); h.setTransform(1, 0, 0, 1, 0, 0);
    return { name, d: h.getImageData(X0, Y0, CW, CH).data };
  };
  // žalias diržas nupieštame kūne (kaip 07zzrf, tik iškarpoje): eilutė su daugiausia jo taškų ir ištisinė juosta aplink ją
  const green = (d, i) => d[i + 3] > 200 && d[i + 1] > d[i] + 30 && d[i + 1] > d[i + 2] + 15;
  const belt = d => {
    const cnt = new Int32Array(CH), sx = new Float64Array(CH);
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const i = (y * CW + x) * 4; if (green(d, i)) { cnt[y]++; sx[y] += x; } }
    let best = 0; for (let y = 1; y < CH; y++) if (cnt[y] > cnt[best]) best = y;
    const lim = Math.max(4, .3 * cnt[best]); let top = best, bot = best;
    while (top > 0 && cnt[top - 1] >= lim) top--;
    while (bot < CH - 1 && cnt[bot + 1] >= lim) bot++;
    let n = 0, s = 0; for (let y = top; y <= bot; y++) { n += cnt[y]; s += sx[y]; }
    return { top, rows: cnt[best] ? bot - top + 1 : 0, band: n, x: n ? s / n : CW / 2 };
  };
  // C - be sruogų, L - su jomis (ta pati iškarpa)
  const gap = (C, L) => {
    const B = belt(C), xm = Math.min(CW - 1, Math.round(B.x) - 20); let rows = 0, min = null, at = null;
    for (let y = Math.max(0, B.top + 10); y <= Math.min(CH - 1, B.top + 70); y++) {
      let body = -1, tail = -1;
      for (let x = 0; x <= xm; x++) if (C[(y * CW + x) * 4 + 3] >= 125) { body = x; break; }
      if (body < 0) continue;
      for (let x = body - 1; x >= Math.max(0, body - 40); x--) { const i = (y * CW + x) * 4 + 3; if (L[i] > 125 && C[i] < 125 && L[i] - C[i] > 50) { tail = x; break; } }
      if (tail < 0) continue;
      rows++; const q = body - tail - 1; if (min === null || q < min) { min = q; at = [X0 + body, Y0 + y]; }
    }
    return { rows, gap: min, at, beltTop: Y0 + B.top, beltRows: B.rows, beltBand: B.band, beltX: X0 + Math.round(B.x) };
  };
  const out = { reduced: { 1: {}, '-1': {} }, real: { 1: {}, '-1': {} } }, T = 50, dur = .785;
  const take = (box, o, u) => {   // pirmas kadro pasirodymas: pavadinimas - be skaitymo, iškarpos - tik tikrinamiems
    const N = shot(o, false, false).name; if (!IDS.includes(N) || box[N]) return;
    const C = shot(o, false, true), L = shot(o, true, true); if (C.name !== N || L.name !== N) return;
    box[N] = Object.assign(gap(C.d, L.d), { u });
  };
  for (const facing of [1, -1]) {
    for (let k = 0; k <= 50; k++) take(out.reduced[facing], { nr, seq: 'kick', phase: () => k / 50, time: T, t0: T, k: 1, facing, reduced: true, prev: null }, k / 50);
    for (let s = 0; s <= 150; s++) {   // realiu laiku: kas 0.002 fazės (1.6 ms) iki k4
      const u = +(s * .002).toFixed(3);
      take(out.real[facing], { nr, seq: 'kick', phase: q => Math.max(0, Math.min(1, (q - T) / dur)), time: T + u * dur, t0: T, k: 1, facing, reduced: false, prev: null }, u);
    }
  }
  c.release(nr);
  return out;
}, { IDS, CROP });

test('R17H: K23 ink dragon tail stays attached under the rear hip in breakdown and kick frames, also in a fast real-time kick (normal and mirrored)', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await open(page);
  const r = await measure(page);
  expect(r.error, 'K23 frames load').toBeUndefined();
  for (const mode of ['reduced', 'real']) for (const facing of ['1', '-1']) for (const id of IDS) {
    const a = r[mode][facing][id], side = facing === '1' ? 'facing right' : 'mirrored', d = `K23 ${id} (${mode === 'real' ? 'real time' : 'reduced motion'}, ${side}) ${JSON.stringify(a)}`;
    expect(a, `K23 ${id} (${mode}, ${side}) is shown by the kick`).toBeTruthy();
    expect(a.beltRows, `${d}: green belt is a band through 3+ rows`).toBeGreaterThanOrEqual(3);
    expect(a.beltBand, `${d}: green belt band has enough pixels`).toBeGreaterThanOrEqual(40);
    expect(a.beltX >= 250 && a.beltX <= 640, `${d}: green belt is near the body centre`).toBe(true);
    expect(a.rows, `${d}: the tail is seen beside the rear hip`).toBeGreaterThanOrEqual(4);
    expect(a.gap, `${d}: no gap between the tail and the rear hip`).toBeLessThanOrEqual(3);
  }
  expect(errors, 'no page errors').toEqual([]);
});
