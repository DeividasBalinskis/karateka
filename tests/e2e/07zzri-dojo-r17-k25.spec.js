// R17I: K25 - gulint (D4) po žandikauliu nebelieka antro, mažesnio snukio; spyrio kadrų (G1 G2 G3 E2 B2 B3) baltos kelnių juostos
// eilutėse y 300-430 plonesnės: kraštai švelniai nuslopinti, kaip plonos linijos stovėsenoje (A7). A7, pakeltos pėdos ir kitos vietos nekeičiamos.
// Tikras naršyklės grotuvas, be paskyros, DB įrašų ir privačių piešinių. Kiekvienas kadras lyginamas su tuo pačiu atlaso piešiniu 1:1.
const { test, expect } = require('@playwright/test');
const { BASE_URL } = require('./helpers');

test('Dojo · K25 gulint vienas snukis, spyrio juostos plonesnės', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  const stage = new URL('r17i-kadrai.html', BASE_URL).href;
  await page.route(stage, r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }));
  await page.goto(stage);
  for (const id of ['living', 'k25']) await page.addScriptTag({ url: '/assets/game-' + id + '.js' });
  const result = await page.evaluate(async () => {
    const base = '/img/zaidimas/ink-shadow/actions/', K = window.KaratekaK25, W = 848, H = 512;
    const meta = await (await fetch(base + 'k25.json')).json();
    const atlas = new Image();
    atlas.src = base + 'k25.webp';
    await atlas.decode();
    if (!await K.preload(base)) throw Error('K25');
    const canvas = () => {
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      return c.getContext('2d', { willReadFrequently: true });
    };
    const shown = canvas(), raw = canvas();
    // Tas pats kadras dviem būdais: per grotuvą (su pataisomis) ir tiesiai iš atlaso (piešinys be pataisų). Mastelis 1:1 - atlaso koordinatės
    const both = (id, opt) => {
      shown.clearRect(0, 0, W, H);
      raw.clearRect(0, 0, W, H);
      if (!K.draw(shown, { base, x: 424, y: 459, size: 760, time: 9, ...opt })) throw Error('K25 draw ' + id);
      const f = meta.cels[id];
      raw.drawImage(atlas, f.u, f.v, f.w, f.h, f.x, f.y, f.w, f.h);
      return [shown.getImageData(0, 0, W, H).data, raw.getImageData(0, 0, W, H).data];
    };
    const at = (x, y) => 4 * (y * W + x);
    const light = (p, i) => .3 * p[i] + .59 * p[i + 1] + .11 * p[i + 2];
    const grey = (p, i) => Math.max(p[i], p[i + 1], p[i + 2]) - Math.min(p[i], p[i + 1], p[i + 2]) <= 45;
    const bright = (p, i) => p[i + 3] >= 200 && light(p, i) >= 170 && grey(p, i);
    const solid = (p, i) => p[i + 3] >= 200;
    const count = (p, [x0, y0, x1, y1], is, skip) => {
      let n = 0;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!(skip && skip[y * W + x]) && is(p, at(x, y))) n++;
      return n;
    };

    // D4 - gulimo kadras grotuvo laiku (miego eiga nuo pirmo „sleep“ kadro iki D7)
    const from = meta.timeline.find(s => s.label === 'sleep').t, to = meta.timeline.find(s => s.id === 'D7').t;
    const d4 = meta.timeline.find(s => s.id === 'D4');
    const [s4, r4] = both('D4', { state: 'sleep', action: 'lie', phase: (d4.t + d4.d / 2 - from) / (to - from) });
    const c4 = meta.cels.D4;
    let lost = 0;
    for (let y = c4.y; y < c4.y + c4.h; y++) for (let x = c4.x; x < c4.x + c4.w; x++) {
      if (x >= 453 && x <= 504 && y >= 299 && y <= 325) continue;   // R17I2: ištrinta vieta po žandikauliu (454,316 … 503,324) su kraštu
      const i = at(x, y);
      if (r4[i + 3] >= 250 && s4[i + 3] < 200) lost++;
    }
    // R17I2: tikra gerklė - kairiau naujos linijos pradžios (454,316, ten kraštas jau švelninamas); dešiniau snukio galo - jokių nuotrupų
    const extra = [476, 309, 489, 314], jaw = [468, 296, 480, 300], throat = [448, 298, 453, 325], tip = [489, 306, 496, 318];
    const seen = (p, i) => p[i + 3] >= 40;
    const lying = {
      extra: [count(r4, extra, bright), count(s4, extra, bright)],
      jaw: [count(r4, jaw, solid), count(s4, jaw, solid)],
      throat: [count(r4, throat, solid), count(s4, throat, solid)],
      tip: [count(r4, tip, seen), count(s4, tip, seen)],
      lost
    };

    // Spyris: kadrų laikas taip pat, kaip grotuve (40 % - B2 smūgis)
    const kick = meta.timeline.filter(s => s.action === 'kick');
    const a = kick[0].t, b = kick[kick.length - 1].t, hit = kick.find(s => s.id === 'B2').t;
    const phaseOf = id => {
      const s = kick.find(s => s.id === id), t = s.t + s.d / 2;
      return t <= hit ? .4 * (t - a) / (hit - a) : .4 + .6 * (t - hit) / (b - hit);
    };
    const feet = { G1: [356, 404, 390, 428], G2: [420, 380, 446, 416], G3: [534, 337, 560, 378] };   // pakelta (G1 - galinė) pėda juostos eilutėse
    // R17I2: pėdų langai, kurių game-k25.js nedažo (slimKeep) - juostų santykis skaičiuojamas be jų
    const keep = { G1: [[346, 392, 400, 431]], G2: [[409, 366, 451, 432]], G3: [[522, 314, 572, 391]], E2: [[600, 279, 664, 322]] };
    const stripes = {};
    for (const id of ['A7', 'G1', 'G2', 'G3', 'E2', 'B2', 'B3']) {
      const [s, r] = id === 'A7' ? both(id, { state: 'fight', action: '' }) : both(id, { state: 'fight', action: 'kick', phase: phaseOf(id) });
      // R16 kelnių iškirpimai ir jų tušo kraštas - ne šio testo reikalas: ±5 px aplink ištrintas vietas neskaičiuojama
      const cut = new Uint8Array(W * H), row = new Uint8Array(W * H), skip = new Uint8Array(W * H);
      for (let y = 285; y <= 445; y++) for (let x = 0; x < W; x++) {
        const i = at(x, y);
        cut[y * W + x] = r[i + 3] >= 200 && s[i + 3] < 100 ? 1 : 0;
      }
      for (let y = 290; y <= 440; y++) for (let x = 0; x < W; x++) {
        let v = 0;
        for (let k = Math.max(0, x - 5); k <= Math.min(W - 1, x + 5) && !v; k++) v = cut[y * W + k];
        row[y * W + x] = v;
      }
      for (let y = 295; y <= 435; y++) for (let x = 0; x < W; x++) {
        let v = 0;
        for (let k = y - 5; k <= y + 5 && !v; k++) v = row[k * W + x];
        skip[y * W + x] = v;
      }
      // lit - šviesūs piešinio taškai, kurie ekrane lieka neperšviečiami ir pilki (ne diržas); kept - iš jų tebešviesūs
      const boxes = keep[id] || [];
      const guarded = (x, y) => boxes.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
      let lit = 0, kept = 0;
      for (let y = 300; y <= 430; y++) for (let x = 0; x < W; x++) {
        const j = y * W + x, i = 4 * j;
        if (skip[j] || !bright(r, i) || !solid(s, i) || !grey(s, i) || guarded(x, y)) continue;
        lit++;
        if (bright(s, i)) kept++;
      }
      const foot = feet[id] ? [count(r, feet[id], bright, skip), count(s, feet[id], bright, skip)] : null;
      stripes[id] = { lit, kept, ratio: lit ? +(kept / lit).toFixed(3) : null, foot };
    }
    K.release();
    return { lying, stripes };
  });
  test.info().annotations.push({ type: 'K25 R17I', description: JSON.stringify(result) });
  const detail = JSON.stringify(result);

  // D4: atlase po žandikauliu - antras baltas snukis; grotuve jo nebėra, žandikaulis ir gerklė lieka, kitur niekas neištrinta
  const { lying, stripes } = result;
  expect(lying.extra[0], 'atlase antras snukis ' + detail).toBeGreaterThanOrEqual(15);
  expect(lying.extra[1], 'grotuve antro snukio nebėra ' + detail).toBeLessThanOrEqual(3);
  expect(lying.jaw[0], 'žandikaulio vieta ' + detail).toBeGreaterThanOrEqual(30);
  expect(lying.jaw[1], 'žandikaulis lieka ' + detail).toBeGreaterThanOrEqual(lying.jaw[0] - 2);
  expect(lying.throat[1], 'gerklė lieka ' + detail).toBeGreaterThanOrEqual(lying.throat[0] - 2);
  expect(lying.lost, 'kitur D4 nieko neištrinta ' + detail).toBe(0);
  expect(lying.tip[1], 'dešiniau snukio galo nuotrupų nėra ' + detail).toBeLessThanOrEqual(2);

  // A7 nekeičiamas; spyrio kadruose juostų šviesių taškų mažiau (kraštai nuslopinti), bet juostos neišnyksta ir kojos neužtemsta
  expect(stripes.A7.lit === 0 || stripes.A7.ratio >= .95, 'A7 ' + detail).toBe(true);
  for (const id of ['G1', 'G2', 'G3', 'E2', 'B2', 'B3']) {
    const p = stripes[id];
    expect(p.lit, id + ' juostos ' + detail).toBeGreaterThanOrEqual(300);
    expect(p.ratio, id + ' plonesnės ' + detail).toBeLessThanOrEqual(.85);
    expect(p.ratio, id + ' neišnyko ' + detail).toBeGreaterThanOrEqual(.3);
    // pakelta pėda (G2, G3) ir galinė pėda (G1) - jei langelyje tikrai pėda, ji nepakitusi
    if (p.foot && p.foot[0] >= 250) expect(p.foot[1] / p.foot[0], id + ' pėda ' + detail).toBeGreaterThanOrEqual(.97);
  }
  expect(errors).toEqual([]);
});
