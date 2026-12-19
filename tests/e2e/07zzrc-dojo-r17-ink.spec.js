// R17C (2026-12-19): K04 (stumbras, 'bison') tolimasis ragas ir K11 (ledo drakonas, 'icedragon') balta uodegos vija kovos kadruose (assets/game-cels.js HORN04, LAP.K11).
// Tikrinama tai, kas matosi nupieštuose kadruose. Be prisijungimo ir be duomenų bazės: tik vietiniai failai ir tos pačios KaratekaCels funkcijos kaip žaidime (kaip 07zzq, 07zzr).
// Kiekvienas kadras nupiešiamas ir į dešinę, ir veidrodiškai (į kairę) - veidrodinis apverčiamas atgal, todėl matai tie patys.
// K04: 1) s0, s3, s6 ir spyrio k5 - dešiniau artimojo rago (aukščiausias šviesus taškas prie fono) virš snukio matosi antras ragas: šviesiai pilki taškai prie fono
//         (kaktos dryžiai kailio viduje ir snukis neskaičiuojami). Be tolimojo rago (v2.33) ten jų beveik nėra.
// K11: 2) stovint s0..s6 balta uodega matosi gerokai už galinės šlaunies (x 190-262, y 250-365 scenoje): ten, kur sena uodega (už šlaunies) niekada nesiekė.
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
const PUB = path.join(__dirname, '..', '..', 'public_html'), ORIGIN = 'https://cels.invalid/';
const SEQS = ['rest', 'punch', 'kick', 'block', 'hit', 'pet', 'calm', 'med', 'petsit', 'sleep'], FLOOR = 459;
const HORN = ['s0', 's3', 's6', 'k5'], TAIL = ['s0', 's1', 's2', 's3', 's4', 's5', 's6'];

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
  // K04: šviesiai pilki (ragų) taškai, kurių 9 × 9 aplinkoje yra fono - t. y. išlindę už galvos kontūro
  const horn = d => {
    const light = i => { const lo = Math.min(d[i], d[i + 1], d[i + 2]), hi = Math.max(d[i], d[i + 1], d[i + 2]); return d[i + 3] > 200 && lo >= 135 && hi - lo <= 45; };
    const open = (x, y) => { for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H || d[(Y * W + X) * 4 + 3] < 60) return true; } return false; };
    let xh = -1, yh = -1;   // artimasis ragas - aukščiausias šviesus taškas prie fono
    for (let y = 0; y < FLOOR - 200 && xh < 0; y++) for (let x = 150; x < W - 100; x++) if (light((y * W + x) * 4) && open(x, y)) { xh = x; yh = y; break; }
    if (xh < 0) return { far: 0, near: null };
    let far = 0;
    for (let y = Math.max(0, yh - 5); y <= yh + 52; y++) for (let x = xh + 38; x <= Math.min(W - 1, xh + 110); x++) if (light((y * W + x) * 4) && open(x, y)) far++;
    return { far, near: [xh, yh] };
  };
  // K11: balti uodegos taškai gerokai už galinės šlaunies
  const tail = d => {
    let left = 0;
    for (let y = 250; y <= 365; y++) for (let x = 190; x <= 262; x++) { const i = (y * W + x) * 4, lo = Math.min(d[i], d[i + 1], d[i + 2]), hi = Math.max(d[i], d[i + 1], d[i + 2]); if (d[i + 3] > 150 && lo >= 185 && hi - lo <= 45) left++; }
    return { left };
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
    out[facing][name] = mode === 'horn' ? horn(d) : tail(d);
  }
  c.release(nr);
  return out;
}, { nr, mode, SEQS, FLOOR });

test('R17C: K04 bison shows its second (far) horn beside the near one in guard, punch and kick (normal and mirrored)', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await open(page), r = await frames(page, 'K04', 'horn');
  expect(r.error, 'K04 frames load').toBeUndefined();
  for (const facing of ['1', '-1']) {
    const F = r[facing], side = facing === '1' ? 'facing right' : 'mirrored';
    for (const id of HORN) {
      expect(F[id], `K04 ${id} (${side}) is shown by a sequence`).toBeTruthy();
      expect(F[id].far, `K04 ${id} (${side}): far horn sticks out right of the near horn (light grey px at the outline; near horn top ${JSON.stringify(F[id].near)})`).toBeGreaterThanOrEqual(80);
    }
  }
  expect(errors, 'no page errors').toEqual([]);
});

test('R17C: K11 frost dragon white tail curls well behind the rear thigh in every guard and punch frame (normal and mirrored)', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await open(page), r = await frames(page, 'K11', 'tail');
  expect(r.error, 'K11 frames load').toBeUndefined();
  for (const facing of ['1', '-1']) {
    const F = r[facing], side = facing === '1' ? 'facing right' : 'mirrored';
    for (const id of TAIL) {
      expect(F[id], `K11 ${id} (${side}) is shown by a sequence`).toBeTruthy();
      expect(F[id].left, `K11 ${id} (${side}): white tail visible well behind the rear thigh (white px at x 190-262, y 250-365)`).toBeGreaterThanOrEqual(400);
    }
  }
  expect(errors, 'no page errors').toEqual([]);
});
