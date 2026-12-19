// R17B (2026-12-19): K06 (maldininkas, 'moth') rankos ir K15 (vėžlys, 'turtle') diržo galai kovos kadruose (assets/game-cels.js mantisArm, UNDER;
// K15 galai - motion.json K15-4 ir K15-5, įdedami .ai/anim/Batch35/R17/tails15.cjs --install).
// Tikrinama tai, kas matosi nupieštuose kadruose. Be prisijungimo ir be duomenų bazės: tik vietiniai failai ir tos pačios KaratekaCels funkcijos kaip žaidime (kaip 07zzq).
// Kiekvienas kadras nupiešiamas ir į dešinę, ir veidrodiškai (į kairę) - veidrodinis apverčiamas atgal, todėl matai tie patys.
// K06: 1) jokio plokščio šviesaus „varžto“ sąnaryje (v2.33 diskas #efeae3: bent 5 × 5 tos spalvos taškų) nė viename kovos kadre;
//      2) ištiesta ranka s3 vientisa: nuo ašmenų link liemens jos vidurio linija nekerta tamsios siūlės ar sąnario lanko, o geležtė siaurėja į galą;
//      3) abi geležtės matomos visuose kovos kadruose (alyvuogių žalios plotas ≥ 45 % s0), glostymo c3 kadrai lieka.
// K15: 4) žali diržo galai nuo mazgo nusileidžia iki kulkšnių (žalia juosta 12-62 px virš grindų) stovėsenoje, smūgiuose, blokuose ir ramiai stovint.
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
const PUB = path.join(__dirname, '..', '..', 'public_html'), ORIGIN = 'https://cels.invalid/';
const SEQS = ['rest', 'punch', 'kick', 'block', 'hit', 'pet', 'calm', 'med', 'petsit', 'sleep'], FLOOR = 459;
const FIGHT = ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 'k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'b1', 'b2', 'b3', 'b4'];
const TAILS = ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 'k1', 'k2', 'b1', 'b2', 'b3', 'b4', 'c0'];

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
const frames = (page, nr, mode) => page.evaluate(async ({ nr, mode, SEQS, FLOOR }) => {
  const base = '/img/zaidimas/ink-shadow/', c = window.KaratekaCels, W = 824, H = 502;
  if (!await c.load(nr, base + 'actions/cels/', base + 'assets/')) return { error: c.error(nr) || 'not loaded' };
  const make = () => { const v = document.createElement('canvas'); v.width = W; v.height = H; return v; };
  const v = make(), g = v.getContext('2d', { willReadFrequently: true }), m = make(), h = m.getContext('2d', { willReadFrequently: true });
  // K06: plokšti šviesūs diskai (5 × 5 taškų #efeae3 ± 2), alyvuogių žalios plotas, s3 - ištiestos rankos kelias nuo ašmenų galo link liemens
  const arms = (d, name) => {
    const hit = new Uint8Array(W * H); let buttons = 0, olive = 0;
    for (let p = 0, i = 0; p < W * H; p++, i += 4) {
      const r = d[i], gg = d[i + 1], b = d[i + 2], s = r + gg + b;
      if (d[i + 3] > 250 && Math.abs(r - 239) <= 2 && Math.abs(gg - 234) <= 2 && Math.abs(b - 227) <= 2) hit[p] = 1;
      if (d[i + 3] > 128 && gg - b >= 30 && gg >= r + 6 && s >= 150 && s <= 560) olive++;
    }
    for (let y = 0; y + 5 <= H; y++) for (let x = 0; x + 5 <= W; x++) {
      if (!hit[y * W + x]) continue; let all = 1;
      for (let yy = 0; yy < 5 && all; yy++) for (let xx = 0; xx < 5; xx++) if (!hit[(y + yy) * W + x + xx]) { all = 0; break; }
      if (all) buttons++;
    }
    const out = { buttons, olive };
    if (name === 's3') {
      const op = (x, y) => x >= 0 && y >= 0 && x < W && y < H && d[(y * W + x) * 4 + 3] > 128;
      let xt = -1, yt = -1;   // ašmenų galas - dešiniausias nepermatomas taškas virš klubų
      for (let x = W - 1; x >= 0 && xt < 0; x--) for (let y = 0; y < FLOOR - 120; y++) if (op(x, y)) { xt = x; yt = y; break; }
      const way = [];
      if (xt >= 0) {
        let yc = yt;
        for (let x = xt; x > Math.max(0, xt - 320); x--) {
          let y = Math.round(yc);
          if (!op(x, y)) { let f = -1; for (let e = 1; e <= 4 && f < 0; e++) { if (op(x, y - e)) f = y - e; else if (op(x, y + e)) f = y + e; } if (f < 0) break; y = f; }
          let t = y, b = y; while (op(x, t - 1)) t--; while (op(x, b + 1)) b++;
          if (b - t + 1 > 44) break;   // pasiektas liemuo
          yc = (t + b) / 2; const i = (Math.round(yc) * W + x) * 4;
          way.push([x, b - t + 1, d[i] + d[i + 1] + d[i + 2]]);
        }
      }
      out.arm = { tip: [xt, yt], way };
    }
    return out;
  };
  // K15: žalių taškų skaičius juostoje virš grindų (kulkšnys) ir aukščiau (blauzdos)
  const tails = d => {
    const band = (y0, y1) => { let n = 0; for (let y = y0; y <= y1; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (d[i + 3] > 128 && d[i + 1] - d[i] > 25 && d[i + 1] - d[i + 2] > 15) n++; } return n; };
    return { ankles: band(FLOOR - 62, FLOOR - 12), shins: band(FLOOR - 110, FLOOR - 63) };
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
    out[facing][name] = mode === 'arms' ? arms(d, name) : tails(d);
  }
  c.release(nr);
  return out;
}, { nr, mode, SEQS, FLOOR });

test('R17B: K06 arms - one smooth arm with its blade, no bright joint bolts, no seams, both blades in every fight frame (normal and mirrored)', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await open(page), r = await frames(page, 'K06', 'arms');
  expect(r.error, 'K06 frames load').toBeUndefined();
  for (const facing of ['1', '-1']) {
    const F = r[facing], side = facing === '1' ? 'facing right' : 'mirrored';
    for (const id of FIGHT) expect(F[id], `K06 ${id} (${side}) is shown by a sequence`).toBeTruthy();
    for (const id of ['c3', 'c3a', 'c3b', 'c3c']) expect(F[id], `K06 ${id} (${side}): petting frames stay`).toBeTruthy();

    // 1) jokio plokščio šviesaus disko sąnaryje (v2.33 - po du kiekviename kadre)
    for (const id of FIGHT) expect(F[id].buttons, `K06 ${id} (${side}): no flat bright bolt at a joint (5 × 5 blocks of #efeae3)`).toBe(0);

    // 2) s3: ištiesta ranka vientisa - vidurio linija nuo ~20 % (be tamsaus ašmenų galo) iki liemens be tamsių taškų; geležtė siaurėja į galą
    const way = F.s3.arm.way, from = Math.ceil(way.length * .2), dark = way.slice(from).filter(q => q[2] < 250), hm = (a, b) => way.slice(a, b).reduce((s, q) => s + q[1], 0) / Math.max(1, b - a);
    const dg = JSON.stringify({ tip: F.s3.arm.tip, length: way.length, dark: dark.slice(0, 6), heights: way.filter((q, i) => i % 8 === 0).map(q => q[1]) });
    expect(way.length, `K06 s3 (${side}): the stretched arm reaches far from the body ${dg}`).toBeGreaterThanOrEqual(70);
    expect(dark, `K06 s3 (${side}): no dark seam or joint arc across the stretched arm ${dg}`).toEqual([]);
    expect(hm(2, 10), `K06 s3 (${side}): the blade narrows to its tip ${dg}`).toBeLessThan(hm(40, 56) * .6);

    // 3) abi geležtės matomos (galinė gali būti iš dalies už kelio)
    for (const id of FIGHT) expect(F[id].olive, `K06 ${id} (${side}): both olive blades visible (s0 ${F.s0.olive})`).toBeGreaterThanOrEqual(F.s0.olive * .45);
  }
  expect(errors, 'no page errors').toEqual([]);
});

test('R17B: K15 green belt ends hang from the knot to the ankles in guard, strikes, blocks and calm standing (normal and mirrored)', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await open(page), r = await frames(page, 'K15', 'tails');
  expect(r.error, 'K15 frames load').toBeUndefined();
  for (const facing of ['1', '-1']) {
    const F = r[facing], side = facing === '1' ? 'facing right' : 'mirrored';
    for (const id of TAILS) {
      expect(F[id], `K15 ${id} (${side}) is shown by a sequence`).toBeTruthy();
      expect(F[id].ankles, `K15 ${id} (${side}): green belt ends reach the ankles (green px 12-62 px above the floor; shins ${F[id].shins})`).toBeGreaterThanOrEqual(40);
    }
    for (const id of ['k3', 'k4', 'k5', 'k6', 'c2', 'c7']) expect(F[id], `K15 ${id} (${side}) still drawn`).toBeTruthy();
  }
  expect(errors, 'no page errors').toEqual([]);
});
