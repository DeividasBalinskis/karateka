// R17E (2026-12-19): K17 (elnias, 'deer') - kovos kadruose inventoriaus ragai: dideli, atgal nušluoti (assets/game-cels.js DEER17; kadruose nupiešti statūs, simetriški).
// Be prisijungimo ir be duomenų bazės: tik vietiniai failai ir tos pačios KaratekaCels funkcijos kaip žaidime (kaip 07zzrd). Kadras nupiešiamas ir į dešinę,
// ir veidrodiškai (veidrodinis apverčiamas atgal). Ragai - gintariniai taškai nuo aukščiausio iki 100 px žemiau (diržas - toli žemiau).
// R17F: matuojama tik tai, kas tikrai yra tame lange (be „pagrindo“ - langas baigiasi aukščiau jo): plotas, plotis ir kiek masės vidurys už priekinio taško.
// Matuota R17E: plotis 174-178 (smūgiai, spyriai), 194-197 (c0, c2, c4); plotas 5402-6113; vidurys ≥ 94 px už priekinio taško.
// Statūs simetriški ragai: vidurys ~ pusė pločio už priekinio taško (~75) - nepraeitų. Ribos su atsarga: plotis ≥ 155, plotas ≥ 4000, vidurys ≥ 85 px už priekio.
// Spyryje (k3, k5) - tie patys ragai (FACES dėžė platesnė, nenukirpti).
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
const PUB = path.join(__dirname, '..', '..', 'public_html'), ORIGIN = 'https://cels.invalid/';
const SEQS = ['rest', 'punch', 'kick', 'block', 'hit', 'pet', 'calm', 'med', 'petsit'];
const IDS = ['s0', 's3', 's5', 's6', 'k3', 'k5', 'c0', 'c2', 'c4'];
const MIN = { width: 155, area: 4000, back: 85 };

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

test('R17E: K17 deer wears its inventory antlers, swept back, in punch, block, kick and calm frames (normal and mirrored)', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = await open(page);
  const r = await page.evaluate(async ({ SEQS, IDS }) => {
    const base = '/img/zaidimas/ink-shadow/', c = window.KaratekaCels, W = 824, H = 502, nr = 'K17';
    if (!await c.load(nr, base + 'actions/cels/', base + 'assets/')) return { error: c.error(nr) || 'not loaded' };
    const make = () => { const v = document.createElement('canvas'); v.width = W; v.height = H; return v; };
    const v = make(), g = v.getContext('2d', { willReadFrequently: true }), m = make(), h = m.getContext('2d', { willReadFrequently: true });
    const amber = (d, i) => { const r = d[i], gg = d[i + 1], b = d[i + 2]; return d[i + 3] > 90 && r >= 80 && r >= gg && r - b >= 45 && r - b >= .33 * r; };
    const antlers = d => {
      let top = -1; for (let y = 0; y < H && top < 0; y++) for (let x = 0; x < W; x++) if (amber(d, (y * W + x) * 4)) { top = y; break; }
      if (top < 0) return { area: 0, width: 0, back: 0 };
      let area = 0, sx = 0, x0 = W, x1 = -1;
      for (let y = top; y <= Math.min(H - 1, top + 100); y++) for (let x = 0; x < W; x++) if (amber(d, (y * W + x) * 4)) { area++; sx += x; if (x < x0) x0 = x; if (x > x1) x1 = x; }
      return { area, top, x0, x1, width: x1 - x0 + 1, back: Math.round(x1 - sx / area) };
    };
    const out = { 1: {}, '-1': {} };
    for (const facing of [1, -1]) for (const seq of SEQS) for (let k = 0; k <= 50; k++) {
      g.clearRect(0, 0, W, H);
      const name = c.draw(g, { nr, seq, phase: () => k / 50, time: 50, t0: 50, k: 1, facing, reduced: true, prev: null });
      if (!name || !IDS.includes(name) || out[facing][name]) continue;
      h.setTransform(1, 0, 0, 1, 0, 0); h.clearRect(0, 0, W, H);
      if (facing < 0) h.setTransform(-1, 0, 0, 1, W, 0);   // veidrodinis - atgal į dešinę
      h.drawImage(v, 0, 0); h.setTransform(1, 0, 0, 1, 0, 0);
      out[facing][name] = antlers(h.getImageData(0, 0, W, H).data);
    }
    c.release(nr);
    return out;
  }, { SEQS, IDS });
  expect(r.error, 'K17 frames load').toBeUndefined();
  for (const facing of ['1', '-1']) {
    const F = r[facing], side = facing === '1' ? 'facing right' : 'mirrored';
    for (const id of IDS) {
      const a = F[id], d = `K17 ${id} (${side}) ${JSON.stringify(a)}`;
      expect(a, `K17 ${id} (${side}) is shown by a sequence`).toBeTruthy();
      expect(a.area, `${d}: antlers are there (amber area in the top 100 rows)`).toBeGreaterThanOrEqual(MIN.area);
      expect(a.width, `${d}: antlers are wide (amber span in the top 100 rows)`).toBeGreaterThanOrEqual(MIN.width);
      expect(a.back, `${d}: antlers swept back (mass centre far behind the forwardmost antler point)`).toBeGreaterThanOrEqual(MIN.back);
    }
  }
  expect(errors, 'no page errors').toEqual([]);
});
