// Dojo kovotojai nauju piešiniu (po ledyno drakono ir pandos): Kitsunė. Kovos lapas - fighter-<raktas>.png, gyvenimo lapas - fighter-<raktas>-life.png (viršuje poilsis ir žingsniai, apačioje glostymas).
// Kai šalia yra originalai (.ai/pictures), pirmas testas juos iškerpa. Antras tikrina, kas guli svetainėje. Trečias ir ketvirtas - glostymą, apsisukimą ir gyvūnėlių dydį tikrame Dojo.
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');
const { login, check, noJsErrors, gameStyle } = require('./helpers');

const ROOT = path.join(__dirname, '..', '..'), SRC = path.join(ROOT, '.ai', 'pictures'), OUT = path.join(ROOT, 'public_html', 'img', 'zaidimas', 'veikejai'), SHOTS = path.join(ROOT, '.ai', 'shots'), CUT = path.join(ROOT, 'tools', 'zaidimo-stilius', 'kirpti-narsykleje.js');
const FIGHTERS = { kitsune: .92 };   // raktas: kiek gyvenimo lapas piešiamas mažiau už kovos lapą (kad galva būtų to paties dydžio)
const b64 = f => 'data:image/png;base64,' + fs.readFileSync(path.join(SRC, f + '.png')).toString('base64');
const put = (name, data) => fs.writeFileSync(path.join(OUT, name + '.webp'), Buffer.from(data.split(',')[1], 'base64'));
const snap = (p, n) => fs.existsSync(SHOTS) ? p.screenshot({ path: path.join(SHOTS, n + '.png') }) : null;
const api = (p, data) => p.evaluate(d => DL.api(d), data);
const ready = p => p.waitForFunction(() => window.DL && DL.hero && DL.hero() && document.querySelector('.dl-hero canvas'));
const winter = p => p.evaluate(() => { document.body.dataset.theme = 'winter'; document.body.classList.remove('theme-dark'); });

test('New fighters: cut the originals', async ({ page }) => {
  test.setTimeout(300_000);
  const todo = Object.keys(FIGHTERS).filter(k => { const a = path.join(SRC, `fighter-${k}.png`), b = path.join(SRC, `fighter-${k}-life.png`), o = path.join(OUT, k + '-g.webp'); return fs.existsSync(a) && fs.existsSync(b) && !(fs.existsSync(o) && fs.statSync(o).mtimeMs > Math.max(fs.statSync(a).mtimeMs, fs.statSync(b).mtimeMs, fs.statSync(CUT).mtimeMs)); });
  test.skip(!todo.length, 'already cut or no originals here');
  await page.goto('about:blank'); await page.addScriptTag({ path: CUT }); const log = {};
  for (const k of todo) {
    const life = b64(`fighter-${k}-life`), s = FIGHTERS[k];
    const r = await page.evaluate(o => KIRPTI.fighter(o), { sheets: [{ name: '', src: b64('fighter-' + k), cells: [0, 1, 2, 3, 4, 5, 6, 7] }, { name: '-r', src: life, cells: [0, 1, 2, 3], k: s, lie: [1] }, { name: '-g', src: life, cells: [4, 5, 6, 7], k: s }] });
    for (const n in r.res) { put(k + n, r.res[n][0]); put(k + n + '-d', r.res[n][1]); } log[k] = r.meta;
  }
  fs.writeFileSync(path.join(ROOT, '.ai', 'jobs', 'kirpimas-kovotojai.json'), JSON.stringify(log));
});

test('New fighters: 16 whole frames, no green, feet on one line', async ({ page }) => {
  await page.goto('about:blank');
  for (const k of Object.keys(FIGHTERS)) for (const [sheet, cells, lie] of [['', 8, []], ['-r', 4, [1]], ['-g', 4, []]]) {
    const src = 'data:image/webp;base64,' + fs.readFileSync(path.join(OUT, k + sheet + '.webp')).toString('base64');
    const r = await page.evaluate(async ([src, cells]) => {
      const im = new Image(); im.src = src; await im.decode(); const w = im.naturalWidth / 4, c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const out = [];
      for (let i = 0; i < cells; i++) { const d = x.getImageData(i % 4 * w, (i >> 2) * w, w, w).data; let low = 0, edge = 0, green = 0, n = 0; for (let p = 0; p < d.length; p += 4) if (d[p + 3] > 60) { const X = (p >> 2) % w, Y = (p >> 2) / w | 0; n++; if (d[p + 3] > 150) low = Math.max(low, Y); if (X < 1 || Y < 1 || X > w - 2 || Y > w - 2) edge++; if (d[p + 1] > d[p] + 60 && d[p + 1] > d[p + 2] + 60) green++; } out.push({ low: +(low / w).toFixed(3), edge, green, fill: +(n / w / w).toFixed(3) }); }
      return out;
    }, [src, cells]);
    check(`${k}${sheet}: whole frames, clean edges`, r.every((f, i) => f.fill > .08 && f.edge === 0 && f.green < 40 && Math.abs(f.low - .95) < (lie.includes(i) ? .03 : .015)), JSON.stringify(r));
  }
});

/** Plaštaka ir artimiausias gyvūnėlio taškas - iš pikselių (kaip 07zz2) */
const touch = p => p.evaluate(() => {
  const read = (cv, want) => { const r = cv.getBoundingClientRect(), n = cv.width, d = cv.getContext('2d').getImageData(0, 0, n, n).data, flip = getComputedStyle(cv).transform.indexOf('matrix(-1') === 0, at = (x, y) => [flip ? r.right - x / n * r.width : r.left + x / n * r.width, r.top + y / n * r.height]; return want(d, n, at, r); };
  const h = document.querySelector('.dl-hero canvas'), q = document.querySelector('.dl-pet canvas');
  const hand = read(h, (d, n, at) => { for (let x = 0; x < n; x++) { let ys = 0, c = 0; for (let y = Math.round(n * .2); y < n * .86; y++) if (d[(y * n + x) * 4 + 3] > 150) { ys += y; c++; } if (c > 2) return at(x, ys / c); } return null; });
  const gap = read(q, (d, n, at) => { let best = 1e9; for (let y = 0; y < n * .93; y += 2) for (let x = 0; x < n; x += 2) if (d[(y * n + x) * 4 + 3] > 150) { const a = at(x, y); best = Math.min(best, Math.hypot(a[0] - hand[0], a[1] - hand[1])); } return best; });
  return { gap: Math.round(gap), pet: Math.round(q.getBoundingClientRect().width) };
});
/** Matomi kraštai ir kiek gyvūnėlis uždengia kovotoją - iš pikselių, be šešėlio po kojomis */
const bounds = p => p.evaluate(() => {
  const h = document.querySelector('.gl-f.my canvas.ink-hero'), q = document.querySelector('.gl-f.my .gl-p canvas'), see = cv => { const r = cv.getBoundingClientRect(), n = cv.width, d = cv.getContext('2d').getImageData(0, 0, n, n).data; let l = n, t = n, R = 0, b = 0, c = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 150) { const x = (i >> 2) % n, y = (i >> 2) / n | 0; c++; if (x < l) l = x; if (x > R) R = x; if (y < t) t = y; if (y > b) b = y; } const k = r.width / n; return { l: r.left + l * k, r: r.left + R * k, t: r.top + t * k, b: r.top + b * k, w: (R - l) * k, h: (b - t) * k, c }; };
  const a = h.getBoundingClientRect(), e = q.getBoundingClientRect(), s = document.createElement('canvas'); s.width = s.height = 300; const x = s.getContext('2d'), k = 300 / a.width, count = y0 => { const d = x.getImageData(0, y0, 300, 300 - y0).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 150) n++; return n; };
  x.drawImage(h, 0, 0, 300, 300); const all = count(0), feet = count(240); x.globalCompositeOperation = 'source-in'; x.drawImage(q, (e.left - a.left) * k, (e.top - a.top) * k, e.width * k, e.height * k);
  return { pet: see(q), hero: see(h), all: count(0) / all, feet: count(240) / feet };
});

const PETS = ['foxcub', 'dragonling', 'clouddragon', 'bat', 'owlet', 'phoenix', 'kitten', 'puppy', 'bunny', 'axolotl', 'turtle', 'crab', 'hedgehog', 'squirrel', 'pandacub', 'tanuki', 'octopus', 'jellyfish'];
test.describe('in the Dojo', () => {
  test.beforeAll(() => gameStyle('tusas'));
  for (const [name, w, h] of [['1440', 1440, 900], ['375', 375, 812]]) {
    test(`Kitsune pets its friend, the tail follows the turn, every pet is big enough in a fight (${name})`, async ({ browser }) => {
      test.setTimeout(240_000);
      const p = await login(browser, 'info@karateka.lt', w, h); await p.goto('dojo.php'); await ready(p); await p.waitForTimeout(900); if (await p.locator('.dl-skip').isVisible()) await p.click('.dl-skip');
      const was = await p.evaluate(() => DL.hero().species); await api(p, { action: 'test', all_items: 1 }); await api(p, { action: 'test', try: 'kitsune', belt: 4 }); for (const t of ['kova', 'keturi', 'kortos2', 'dojo']) await api(p, { action: 'gt', data: { tut: t } });

      const gaps = {};
      for (const sp of ['dragonling', 'owlet', 'hedgehog', 'foxcub']) {   // aukštai, aukštai, žemai, vidutiniškai
        await api(p, { action: 'gt', data: { buddy: sp } }); await p.goto('dojo.php'); await ready(p); await winter(p); await p.waitForFunction(() => { const c = document.querySelector('.dl-hero canvas'), q = document.querySelector('.dl-pet canvas'); return c.width > 100 && q && q.width > 60; }); await p.waitForTimeout(1500);
        if (sp === 'foxcub') { await p.waitForTimeout(3200); await snap(p, 'galutinis_dojo_' + name); }
        await p.evaluate(() => GameArt.pat(document.querySelector('.dl-hero'), document.querySelector('.dl-pet'))); await p.waitForFunction(() => document.querySelector('.dl-hero canvas')._pat);
        const at = await p.evaluate(() => { const c = document.querySelector('.dl-hero canvas'); c._hearts = null; return c._pat.at; }), until   /* širdelės nupieštos ant to paties piešinio - matuojama tik ranka */ = ms => p.waitForFunction(ms => { const c = document.querySelector('.dl-hero canvas'); return !c._pat || performance.now() - c._pat.t0 >= ms; }, ms, { polling: 'raf' }); gaps[sp] = [];
        for (const k of [.35, .60, 1.35, 1.60]) { await until(at[0] + 950 * k); gaps[sp].push(await touch(p)); if (k === .60) await snap(p, 'glosto_' + sp + '_' + name); }
        await p.waitForFunction(() => !document.querySelector('.dl-hero canvas')._pat);
      }
      check('the hand lies on every friend during both strokes', Object.values(gaps).every(l => l.every(g => g.gap <= Math.max(6, g.pet * .05))), JSON.stringify(Object.fromEntries(Object.entries(gaps).map(([k, l]) => [k, l.map(g => g.gap)]))));

      // Apsisukimas: šaknis pasuka pirma, galiukas vėliau, tada viskas nurimsta. Kadrai - vienoje juostoje
      await p.waitForTimeout(700);
      const turn = await p.evaluate(() => new Promise(done => {
        const c = document.querySelector('.dl-hero canvas'), at = [0, 90, 170, 250, 340, 430, 520, 700], S = 400, o = document.createElement('canvas'), x = o.getContext('2d'); o.width = S * 4; o.height = S * 2; x.fillStyle = '#EAF1F8'; x.fillRect(0, 0, o.width, o.height); x.font = '20px sans-serif';
        c._act = null; c._next = 1e12; c._walk = { t0: performance.now(), d: -.05, n: 2, rest: 1400 }; const t0 = c._walk.t0, r = { root: 0, tip: 0, rest: 0, curl: 0, gap: 0 }; let i = 0, last = 0;
        requestAnimationFrame(function f() { const u = performance.now() - t0, T = c._tw; r.gap = Math.max(r.gap, Math.round(u - last)); last = u; if (T) { if (!r.root && T.at(30) < 0) r.root = u; if (!r.tip && T.at(230) < 0) r.tip = u; r.curl = Math.max(r.curl, Math.abs(T.x)); } else if (r.tip && !r.rest) r.rest = u;
          while (i < 8 && u >= at[i]) { x.drawImage(c, i % 4 * S, (i >> 2) * S, S, S); x.fillStyle = '#14121A'; x.fillText(at[i] + ' ms', i % 4 * S + 12, (i >> 2) * S + 28); i++; } if (u < 2300) requestAnimationFrame(f); else { c._next = 0; done(Object.assign(r, { img: o.toDataURL('image/png') })); } });
      }));
      if (fs.existsSync(SHOTS)) fs.writeFileSync(path.join(SHOTS, 'posukis_' + name + '.png'), Buffer.from(turn.img.split(',')[1], 'base64')); delete turn.img;
      // matuojama kadrais, todėl lėtame kompiuteryje (be vaizdo plokštės) tikslumas - vienas kadras
      check('the root of the tail leads the tip by 100-220 ms, the tail curls and then settles', turn.tip - turn.root > 100 && turn.tip - turn.root < 220 + turn.gap && turn.curl > .25 && turn.rest > turn.tip && turn.rest < 1500 + turn.gap, JSON.stringify(turn));

      // Kova: visi 18 gyvūnėlių paeiliui
      for (const H of w > 800 ? [h] : [h, 667]) {
        await p.setViewportSize({ width: w, height: H }); await p.goto('dojo.php'); await ready(p); await p.evaluate(() => DL.start('kova', 'normal')); await p.waitForSelector('.kv [data-att], .kv-c [data-att]'); await winter(p); await p.waitForFunction(() => { const c = document.querySelector('.gl-f.my .gl-p canvas'); return c && c.width > 60; }); await p.waitForTimeout(1300); await snap(p, 'galutinis_kova_' + name + (H === 667 ? '_667' : ''));
        const bad = [], log = {};
        for (const sp of PETS) {
          await p.evaluate(sp => { document.querySelector('.gl-f.my .gl-p').innerHTML = GameArt.pet(sp); dispatchEvent(new Event('resize')); }, sp);
          await p.waitForFunction(() => { const c = document.querySelector('.gl-f.my .gl-p canvas'); if (c.width < 60 || c.width === 200 || !c._cell && c._cell !== 0) return false; const d = c.getContext('2d').getImageData(0, 0, c.width, c.width).data; for (let i = 3; i < d.length; i += 160) if (d[i] > 150) return true; return false; }); await p.waitForTimeout(160);
          const b = await bounds(p), tall = b.pet.h / b.hero.h, long = Math.max(b.pet.w, b.pet.h), e = { v: Math.round(tall * 100), px: Math.round(long), feet: Math.round(b.feet * 100), all: Math.round(b.all * 100), x: [Math.round(b.pet.l), Math.round(b.pet.r)] }; log[sp] = e;
          if (!(b.pet.l >= -1 && b.pet.r <= w + 1 && b.feet < .12 && b.all < .06 && (w > 800 ? long / b.hero.h >= .30 && tall <= .40 : long >= 55))) bad.push(sp);
        }
        check(`all 18 friends are easy to see beside the fighter and cover neither him nor the edge (${w}×${H})`, !bad.length, JSON.stringify({ bad, log })); if (fs.existsSync(SHOTS)) fs.writeFileSync(path.join(SHOTS, `gyvuneliu_dydis_${w}_${H}.json`), JSON.stringify(log));
      }
      await api(p, { action: 'test', try: was, belt: '' }); noJsErrors(p); expect(true).toBe(true);
    });
  }
});
