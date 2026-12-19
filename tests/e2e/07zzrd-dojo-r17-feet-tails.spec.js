// R17D2 (2026-12-19): K08 (varlė, 'toad') - pėdose po 3 pirštus su apvaliomis pagalvėlėmis kaip inventoriuje (assets/game-cels.js FEET08; kadruose nupiešta po 5);
// K07 (kengūra, 'kangaroo') - plati uodega lenkiasi nuo klubo žemyn ir guli ant grindų už galinės pėdos, bet ne po jomis (TAIL 'K07-0', lift).
// Tikrinama tai, kas matosi nupieštuose kadruose. Be prisijungimo ir be duomenų bazės: tik vietiniai failai ir tos pačios KaratekaCels funkcijos kaip žaidime
// (kaip 07zzq, 07zzr, 07zzrc). Kiekvienas kadras nupiešiamas ir į dešinę, ir veidrodiškai (į kairę) - veidrodinis apverčiamas atgal, todėl matai tie patys.
// K08: 1) pagalvėlė - šviesus žalsvas / baltas centras: 5×5 viduryje ≥ 22 ir 7×7 lange ≥ 30 šviesių taškų (pilnas skritulys, ne plonas piršto
//         blizgesys), ≥ 12 px nuo stipresnio centro (ne du tos pačios pagalvėlės gabalai) ir apvali - 11 px atstumu ≤ 11 iš 32 taškų šviesūs
//         (ne plati šviesi vieta, ne ilgas ruožas); nuo 50 px virš grindų iki apačios.
//         Pėda - pagalvėlės, kurių kaimynės ne toliau kaip 55 px. Stovint (s0-s7, k0, k7), keliant koją (k1), ramiai stovint (c0) ir sukryžiavus
//         kojas (c2-c4) - dvi pėdos, kiekvienoje lygiai 3 pagalvėlės.
// K07: 2) uodega guli ant grindų už galinės pėdos: s0, s3 - x 150-262; spyris k5 (kūnas pasislinkęs į dešinę, atraminė pėda nuo x ~435) - x 275-340.
//         Lange ≥ 120 nepermatomų taškų (y FLOOR-45..FLOOR+6), niekur nuo 30 px prieš langą iki jo galo nenusileidžia daugiau kaip 10 px žemiau grindų;
//         k5 - ištisinė (x 295-329 ≥ 90 % stulpelių turi ≥ 2 uodegos taškus: nenukirpta, nesuskilusi).
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
const PUB = path.join(__dirname, '..', '..', 'public_html'), ORIGIN = 'https://cels.invalid/';
const SEQS = ['rest', 'punch', 'kick', 'block', 'hit', 'pet', 'calm', 'med', 'petsit', 'sleep'], FLOOR = 459;
const FEET = ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 'k0', 'k7', 'k1', 'c0', 'c2', 'c3', 'c4'];
// [lango x nuo, iki, (k5) ištisinio sąlyčio x nuo, iki]. R17D3: k5 sąlytis prasideda ties x 279-291 (priklauso nuo vėjo akimirkos) - ištisinis tikrinamas x 295-329
const GROUND = { s0: [150, 262], s3: [150, 262], k5: [275, 340, 295, 329] };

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

// Kiekvienas sekų rodomas kadras (fazė 0..1 kas 0.01), abiem kryptimis, scenoje 824 × 502 kaip žaidime, ir jo požymiai
const frames = (page, nr, mode) => page.evaluate(async ({ nr, mode, SEQS, FLOOR, GROUND }) => {
  const base = '/img/zaidimas/ink-shadow/', c = window.KaratekaCels, W = 824, H = 502;
  if (!await c.load(nr, base + 'actions/cels/', base + 'assets/')) return { error: c.error(nr) || 'not loaded' };
  const make = () => { const v = document.createElement('canvas'); v.width = W; v.height = H; return v; };
  const v = make(), g = v.getContext('2d', { willReadFrequently: true }), m = make(), h = m.getContext('2d', { willReadFrequently: true });
  // K08: pagalvėlių centrai (šviesūs žalsvi, apvalūs, atskirti) ir jų grupės - pėdos iš kairės
  // R17D4: c2-c4 diržo galai (x 386-420 dešinėn žiūrinčiame kadre; veidrodinis jau apverstas atgal) - ne pagalvėlės.
  // R17E: c4 - ištiesta glostanti ranka (pirštų galai x > 515, ~541-570, y ~427) - ne trečia pėda
  const BELT = { c2: [[386, 420]], c3: [[386, 420]], c4: [[386, 420], [516, W]] };
  const pads = (d, skip) => {
    const Y0 = FLOOR - 50, L = new Uint8Array(W * H), I = new Int32Array((W + 1) * (H + 1));
    for (let y = Y0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (d[i + 3] > 200 && d[i] + d[i + 1] + d[i + 2] >= 420 && d[i + 1] >= d[i] - 2) L[y * W + x] = 1; }
    for (let y = 0; y < H; y++) { let row = 0; for (let x = 0; x < W; x++) { row += L[y * W + x]; I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + row; } }
    const sum = (x0, y0, x1, y1) => I[(y1 + 1) * (W + 1) + x1 + 1] - I[y0 * (W + 1) + x1 + 1] - I[(y1 + 1) * (W + 1) + x0] + I[y0 * (W + 1) + x0];
    const cand = [];
    for (let y = Y0 + 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) {
      if (skip && skip.some(b => x >= b[0] && x <= b[1])) continue;
      const n = sum(x - 3, y - 3, x + 3, y + 3); if (n < 30) continue;
      const core = sum(x - 2, y - 2, x + 2, y + 2); if (core >= 22) cand.push({ x, y, n, core });
    }
    cand.sort((a, b) => b.n - a.n || b.core - a.core || a.y - b.y || a.x - b.x);
    const kept = [];
    for (const p of cand) {
      if (kept.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 12)) continue;
      let ring = 0;
      for (let k = 0; k < 32; k++) { const a = k * Math.PI / 16, X = Math.round(p.x + 11 * Math.cos(a)), Y = Math.round(p.y + 11 * Math.sin(a)); if (X >= 0 && Y >= 0 && X < W && Y < H && L[Y * W + X]) ring++; }
      if (ring <= 11) kept.push(p);
    }
    const up = kept.map((p, i) => i), root = i => up[i] === i ? i : (up[i] = root(up[i]));
    for (let i = 0; i < kept.length; i++) for (let j = i + 1; j < kept.length; j++) if (Math.hypot(kept[i].x - kept[j].x, kept[i].y - kept[j].y) <= 55) up[root(i)] = root(j);
    const grp = {}; kept.forEach((p, i) => { (grp[root(i)] = grp[root(i)] || []).push(p); });
    const feet = Object.values(grp).sort((a, b) => Math.min(...a.map(p => p.x)) - Math.min(...b.map(p => p.x)));
    return { feet: feet.map(f => f.length), pads: feet.map(f => f.sort((a, b) => a.x - b.x).map(p => [p.x, p.y])) };
  };
  // K07: nepermatomi taškai ant grindų lange X, žemiau grindų ir kiek lango stulpelių (be 10 px kraštų) turi ≥ 2 uodegos taškus
  const ground = (d, X) => {
    let on = 0, below = 0, cols = 0, inner = 0;
    for (let x = X[0]; x <= X[1]; x++) {
      let n = 0;
      for (let y = FLOOR - 45; y <= FLOOR + 6; y++) if (d[(y * W + x) * 4 + 3] > 120) n++;
      on += n;
      if (x >= (X[2] != null ? X[2] : X[0] + 10) && x <= (X[3] != null ? X[3] : X[1] - 10)) { inner++; if (n >= 2) cols++; }
    }
    for (let y = FLOOR + 10; y < H; y++) for (let x = X[0] - 30; x <= X[1]; x++) if (d[(y * W + x) * 4 + 3] > 120) below++;
    return { on, below, cols, inner };
  };
  const out = { 1: {}, '-1': {} };
  for (const facing of [1, -1]) for (const seq of SEQS) for (let k = 0; k <= 100; k++) {
    g.clearRect(0, 0, W, H);
    const name = c.draw(g, { nr, seq, phase: () => k / 100, time: 50, t0: 50, k: 1, facing, reduced: true, prev: null });
    if (!name || out[facing][name]) continue;
    h.setTransform(1, 0, 0, 1, 0, 0); h.clearRect(0, 0, W, H);
    if (facing < 0) h.setTransform(-1, 0, 0, 1, W, 0);   // veidrodinis - atgal į dešinę
    h.drawImage(v, 0, 0); h.setTransform(1, 0, 0, 1, 0, 0);
    const d = h.getImageData(0, 0, W, H).data;
    out[facing][name] = mode === 'pads' ? pads(d, BELT[name]) : ground(d, GROUND[name] || [150, 262]);
  }
  c.release(nr);
  return out;
}, { nr, mode, SEQS, FLOOR, GROUND });

test('R17D2: K08 frog stands on two feet with three round toe pads each, as in its inventory picture (normal and mirrored)', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await open(page), r = await frames(page, 'K08', 'pads');
  expect(r.error, 'K08 frames load').toBeUndefined();
  for (const facing of ['1', '-1']) {
    const F = r[facing], side = facing === '1' ? 'facing right' : 'mirrored';
    for (const id of FEET) {
      expect(F[id], `K08 ${id} (${side}) is shown by a sequence`).toBeTruthy();
      expect(F[id].feet, `K08 ${id} (${side}): round toe pads per foot, left to right (pad centres: ${JSON.stringify(F[id].pads)})`).toEqual([3, 3]);
      const gap = Math.min(...F[id].pads.map(f => Math.min(...f.flatMap((p, i) => f.slice(i + 1).map(q => Math.hypot(p[0] - q[0], p[1] - q[1]))))));
      expect(gap, `K08 ${id} (${side}): toe pads in a foot stay apart (≥ 15 px; pad centres: ${JSON.stringify(F[id].pads)})`).toBeGreaterThanOrEqual(15);
    }
  }
  expect(errors, 'no page errors').toEqual([]);
});

test('R17D2: K07 kangaroo tail rests on the floor behind the rear foot in rest, punch and kick, unclipped and never below it (normal and mirrored)', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await open(page), r = await frames(page, 'K07', 'ground');
  expect(r.error, 'K07 frames load').toBeUndefined();
  for (const facing of ['1', '-1']) {
    const F = r[facing], side = facing === '1' ? 'facing right' : 'mirrored';
    for (const id of Object.keys(GROUND)) {
      const X = GROUND[id];
      expect(F[id], `K07 ${id} (${side}) is shown by a sequence`).toBeTruthy();
      expect(F[id].on, `K07 ${id} (${side}): tail rests on the floor behind the rear foot (opaque px at x ${X[0]}-${X[1]}, y ${FLOOR - 45}-${FLOOR + 6})`).toBeGreaterThanOrEqual(120);
      expect(F[id].below, `K07 ${id} (${side}): nothing at x ${X[0] - 30}-${X[1]} sinks more than 10 px below the floor`).toBeLessThanOrEqual(20);
      if (id === 'k5') expect(F[id].cols, `K07 k5 (${side}): tail contact is continuous, not clipped (columns with tail at x ${X[2]}-${X[3]} of ${F[id].inner})`).toBeGreaterThanOrEqual(Math.ceil(.9 * F[id].inner));
    }
  }
  expect(errors, 'no page errors').toEqual([]);
});
