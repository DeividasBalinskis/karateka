// R17A (2026-12-19): kovos kadruose - inventoriaus galva (assets/game-cels.js HEADS): K03 (baltasis vilkas, 'swolf-white') ir K02 (ledo panda, 'icepanda').
// Tikrinama tai, kas matosi nupieštuose kadruose. Be prisijungimo ir be duomenų bazės: tik vietiniai failai ir tos pačios KaratekaCels funkcijos kaip žaidime.
// 1) Galvos sritis (viršutiniai 30 % figūros) spalvomis artima inventoriaus piešiniui (RGB histogramos atstumas chi²) visuose kovos ir ramiuose kadruose.
//    Prieš R17A buvo K03 0.053-0.090, K02 0.036-0.065 (.ai/anim/Batch35/R17/heads.json).
// 2) Spyrio k1..k6 ir tarpiniuose b1..b4 kadruose galva su karčiais tokio pat ploto kaip stovėsenoje s0 (anksčiau spyryje karčiai ir kaklas nukirpti).
// 3) K02 lapai ant pečių ir rankovių juostos sodriai žali kaip inventoriuje (ne išblukę).
// 4) R17A3: K02 snukis išmatuotoje vietoje (nosies galai scenoje 824 × 502 rasti pagal šabloną tikruose R17A3 kadruose, .ai/anim/Batch35/R17/A3metrics/audit.json):
//    tamsi nosis, viena burnos linija +8..+15 eilučių žemiau, o +16..+33 eilutės (x -12..+5) - be jokio tamsaus taško (antra nosis ar burna - klaida).
// 5) R17A3: akys - išmatuotose rainelės vietose s0 atmerkta (r-b > 30 ir g-b > 9), meditacijoje c2 - užmerkta (tokių taškų nėra).
// 6) R17B2: K03 spyriuose k1..k6 - jokios antros (senos) nosies dešiniau ir žemiau naujos nosies galo.
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
const PUB = path.join(__dirname, '..', '..', 'public_html'), ORIGIN = 'https://cels.invalid/';
const SEQS = ['rest', 'punch', 'kick', 'block', 'hit', 'pet', 'calm', 'med', 'petsit', 'sleep'];
const FIGHT = ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 'k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'b1', 'b2', 'b3', 'b4'], CALM = ['c0', 'c1', 'c2', 'c3', 'c4'];
const KICK = ['k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'b1', 'b2', 'b3', 'b4'];
// Išmatuoti taškai (scena 824 × 502, k 1, į dešinę; R17A3 kadrai, .ai/anim/Batch35/R17/A3metrics/audit.json): K02 nosies galai; rainelės [x, y, spindulys, 'open' | 'closed']
const NOSE = { K02: { s0: [453, 187], s1: [439, 188], s2: [456, 191], s3: [498, 191], s4: [459, 192], s5: [445, 190], s6: [433, 190],
  c0: [481, 181], c1: [491, 218], c2: [468, 262], c3: [466, 262], c4: [469, 263] } };
const IRIS = { K02: { s0: [419, 170, 3, 'open'], c2: [434, 245, 4, 'closed'] }, K03: { s0: [411, 164, 3, 'open'], c2: [412, 255, 5, 'closed'] } };
// R17B2: K03 nosies galas s0 (448, 183; audit.json) ir spyriuose - tas pats + spyrio poslinkis (k1..k6 galva - ta pati s0 galva, perkelta).
// Dešiniau ir žemiau galo (x +2..+12, y +2..+13) - jokio tamsaus taško: ten buvo antras senos galvos nosies galas (k1 - ~+6, +5)
const TIP = { K03: { s0: [448, 183], k1: [536, 186], k2: [549, 183], k3: [555, 181], k4: [557, 178], k5: [530, 176], k6: [562, 180] } };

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

// Kiekvienas sekų rodomas kadras (fazė 0..1 kas 0.01), nupieštas scenoje 824 × 502 kaip žaidime, ir jo požymiai
const frames = (page, nr, key) => page.evaluate(async ({ nr, key, SEQS, nose, iris, tip }) => {
  const base = '/img/zaidimas/ink-shadow/', c = window.KaratekaCels, W = 824, H = 502;
  if (!await c.load(nr, base + 'actions/cels/', base + 'assets/')) return { error: c.error(nr) || 'not loaded' };
  const canvas = (w, h) => { const v = document.createElement('canvas'); v.width = w; v.height = h; return v; };
  const look = cv => {
    const w = cv.width, d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, cv.height).data;
    let y0 = cv.height, y1 = -1, opaque = 0, green = 0;
    for (let i = 3, p = 0; i < d.length; i += 4, p++) if (d[i] > 128) {
      const y = (p / w) | 0; if (y < y0) y0 = y; y1 = y; opaque++;
      if (d[i - 2] < 150 && d[i - 2] - Math.max(d[i - 3], d[i - 1]) >= 20) green++;   // sodri žalia (lapai, rankovių juostos)
    }
    const hist = new Float64Array(512), top = y0 + (y1 - y0) * .3; let n = 0, area = 0;
    for (let y = y0; y <= top; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (d[i + 3] > 128) { hist[(d[i] >> 5) * 64 + (d[i + 1] >> 5) * 8 + (d[i + 2] >> 5)]++; n++; } }
    for (let y = y0; y < y0 + 60 && y <= y1; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 128) area++;   // galva su ausimis ir karčiais
    for (let j = 0; j < 512; j++) hist[j] /= n || 1;
    return { hist, area, green: green / (opaque || 1) };
  };
  // R17A3: išmatuotų vietų zondai. Tamsus = nepermatomas (alpha > 125) ir r + g + b < 220
  const probe = (cv, nose, iris, tip) => {
    const w = cv.width, d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, cv.height).data;
    const count = (x0, x1, y0, y1, ok) => { let n = 0; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = (y * w + x) * 4; if (ok(d[i], d[i + 1], d[i + 2], d[i + 3])) n++; } return n; };
    const dark = (r, g, b, a) => a > 125 && r + g + b < 220, out = {};
    if (nose) {
      const [x, y] = nose, rows = [];
      out.nose = count(x - 10, x + 2, y - 4, y + 4, dark);                                  // tamsi nosis ties galu
      for (let dy = 8; dy <= 15; dy++) rows.push(count(x - 12, x + 5, y + dy, y + dy, dark));   // burnos linija
      out.mouth = rows.reduce((s, n) => s + n, 0); out.mouthRows = rows.filter(n => n > 0).length;
      out.strip = count(x - 12, x + 5, y + 16, y + 33, dark);                                // po burna - švaru
    }
    if (iris) { const [x, y, r] = iris; out.open = count(x - r, x + r, y - r, y + r, (R, G, B, a) => a > 125 && R - B > 30 && G - B > 9); }
    if (tip) { const [x, y] = tip; out.extra = count(x + 2, x + 12, y + 2, y + 13, dark); }   // antras (senas) nosies galas
    return out;
  };
  const chi = (a, b) => { let s = 0; for (let j = 0; j < 512; j++) { const t = a[j] + b[j]; if (t) s += (a[j] - b[j]) ** 2 / t; } return s / 2; };
  const inv = new Image(); inv.src = base + 'fighters/' + key + '-idle.webp'; await inv.decode();
  const ic = canvas(inv.naturalWidth, inv.naturalHeight); ic.getContext('2d').drawImage(inv, 0, 0); const ref = look(ic);
  const v = canvas(W, H), g = v.getContext('2d', { willReadFrequently: true }), out = {};
  for (const seq of SEQS) for (let k = 0; k <= 100; k++) {
    g.clearRect(0, 0, W, H);
    const name = c.draw(g, { nr, seq, phase: () => k / 100, time: 50, t0: 50, k: 1, facing: 1, reduced: true, prev: null });
    if (!name || out[name]) continue;
    const s = look(v); out[name] = Object.assign({ chi: +chi(s.hist, ref.hist).toFixed(4), area: s.area, green: +s.green.toFixed(4) }, probe(v, nose[name], iris[name], tip[name]));
  }
  c.release(nr);
  return { frames: out, inventoryGreen: +ref.green.toFixed(4) };
}, { nr, key, SEQS, nose: NOSE[nr] || {}, iris: IRIS[nr] || {}, tip: TIP[nr] || {} });

// [kovotojas, raktas, riba kiekvienam kovos kadrui, vidurkio riba]
for (const [nr, key, limit, mean] of [['K03', 'swolf-white', .04, .03], ['K02', 'icepanda', .05, .04]]) {
  test(`R17A: ${nr} fights with its inventory head - same colours, full head and mane in every kick frame`, async ({ page }) => {
    test.setTimeout(180_000);
    const errors = await open(page), r = await frames(page, nr, key);
    expect(r.error, nr + ' frames load').toBeUndefined();
    const F = r.frames;
    for (const id of FIGHT.concat(CALM)) expect(F[id], `${nr} ${id} is shown by a sequence`).toBeTruthy();

    // 1) galva spalvomis kaip inventoriuje
    for (const id of FIGHT) expect(F[id].chi, `${nr} ${id}: head colours close to the inventory`).toBeLessThanOrEqual(limit);
    for (const id of CALM) expect(F[id].chi, `${nr} ${id}: head colours close to the inventory while sitting`).toBeLessThanOrEqual(.05);
    const avg = FIGHT.reduce((s, id) => s + F[id].chi, 0) / FIGHT.length;
    expect(avg, `${nr}: mean head colour distance in fight frames`).toBeLessThanOrEqual(mean);

    // 2) spyryje ir tarpiniuose kadruose - visa galva su karčiais, kaip s0 (ne nukirpta)
    for (const id of KICK) {
      const q = F[id].area / F.s0.area;
      expect(q > .92 && q < 1.08, `${nr} ${id}: head and mane as full as in s0 (area ratio ${q.toFixed(3)})`).toBe(true);
    }

    // 3) K02: lapai ir rankovių juostos sodriai žali
    if (nr === 'K02') for (const id of ['s0', 's3', 's6', 'k1', 'c0', 'c2']) {
      expect(F[id].green, `K02 ${id}: deep green leaves and sleeve bands (inventory ${r.inventoryGreen})`).toBeGreaterThanOrEqual(r.inventoryGreen * .4);
    }

    // 4) R17A3: K02 snukis išmatuotoje vietoje - tamsi nosis, viena burnos linija, po ja švari juosta (antra nosis ar burna, kaip ankstesniame s3, - klaida)
    for (const [id, at] of Object.entries(NOSE[nr] || {})) {
      const p = F[id], where = `${nr} ${id} at ${at}`;
      expect(p.nose, `${where}: a dark nose at the measured tip (dark px ${p.nose})`).toBeGreaterThanOrEqual(10);
      expect(p.mouth >= 2 && p.mouthRows <= 6, `${where}: one thin mouth line 8-15 px below the nose (dark px ${p.mouth} in ${p.mouthRows} rows)`).toBe(true);
      expect(p.strip, `${where}: nothing dark 16-33 px below the nose - no second nose or mouth`).toBe(0);
    }
    // 5) R17A3: akys išmatuotose vietose - s0 atmerkta (rainelė), meditacijoje c2 užmerkta (rainelės taškų nėra)
    for (const [id, at] of Object.entries(IRIS[nr] || {})) {
      if (at[3] === 'open') expect(F[id].open, `${nr} ${id}: the open eye shows its iris at ${at.slice(0, 2)}`).toBeGreaterThanOrEqual(3);
      else expect(F[id].open, `${nr} ${id} (meditation): eyes closed, no iris colour left at ${at.slice(0, 2)}`).toBe(0);
    }
    // 6) R17B2: K03 spyriuose - viena nosis: dešiniau ir žemiau jos galo nėra senos galvos nosies (s0 - tas pats zondas, patikra pačiam zondui)
    for (const [id, at] of Object.entries(TIP[nr] || {})) {
      expect(F[id].extra, `${nr} ${id}: no second (old) nose tip right below the nose at ${at} (dark px ${F[id].extra})`).toBe(0);
    }
    expect(errors, 'no page errors').toEqual([]);
  });
}
