const { legacySheets, clock } = require('./legacy-sheets');
// Kovotojas su savais piešiniais tikrame Dojo: glosto įvairaus ūgio gyvūnėlius, apsisuka per priekį, uodega atsilieka, o kovoje matyti visi 18 gyvūnėlių.
// Piešinius iškerpa ir patikrina 07zz7-dojo-kovotoju-piesiniai.spec.js.
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');
const { login, check, noJsErrors, gameStyle } = require('./helpers');

const SHOTS = path.join(__dirname, '..', '..', '.ai', 'shots');
const snap = (p, n) => fs.existsSync(SHOTS) ? p.screenshot({ path: path.join(SHOTS, n + '.png') }) : null;
const api = (p, data) => p.evaluate(d => DL.api(d), data);
const ready = p => p.waitForFunction(() => window.DL && DL.hero && DL.hero() && document.querySelector('.dl-hero canvas'));
const winter = p => p.evaluate(() => { document.body.dataset.theme = 'winter'; document.body.classList.remove('theme-dark'); });

/** Plaštaka ir artimiausias gyvūnėlio taškas - iš pikselių (kaip 07zz2) */
const touch = p => p.evaluate(() => {
  const read = (cv, want) => { const r = cv.getBoundingClientRect(), n = cv.width, d = cv.getContext('2d').getImageData(0, 0, n, n).data, flip = getComputedStyle(cv).transform.indexOf('matrix(-1') === 0, at = (x, y) => [flip ? r.right - x / n * r.width : r.left + x / n * r.width, r.top + y / n * r.height]; return want(d, n, at, r); };
  const h = document.querySelector('.dl-hero canvas'), q = document.querySelector('.dl-pet canvas');
  const hand = read(h, (d, n, at) => {
    // Kitsune turns to face the pet. Sample the reaching side in screen space,
    // including the canvas flip, or we measure the tail instead of the hand.
    const r = q.getBoundingClientRect(), left = r.left + r.width / 2 < at(n / 2, 0)[0];
    const startLeft = left === (at(0, 0)[0] < at(n, 0)[0]);
    for (let i = 0; i < n; i++) {
      const x = startLeft ? i : n - i - 1;
      let ys = 0, c = 0; for (let y = Math.round(n * .2); y < n * .86; y++) if (d[(y * n + x) * 4 + 3] > 150) { ys += y; c++; } if (c > 2) return at(x, ys / c); } return null; });
  const gap = read(q, (d, n, at) => { let best = 1e9; for (let y = 0; y < n * .93; y += 2) for (let x = 0; x < n; x += 2) if (d[(y * n + x) * 4 + 3] > 150) { const a = at(x, y); best = Math.min(best, Math.hypot(a[0] - hand[0], a[1] - hand[1])); } return best; });
  return { gap: Math.round(gap), pet: Math.round(q.getBoundingClientRect().width) };
});
/** Matomi kraštai ir kiek gyvūnėlis uždengia kovotoją - iš pikselių, be šešėlio po kojomis */
const bounds = p => p.evaluate(async () => {
  // The actual fighter can be drawn on the canvas itself, its motion sheet
  // or its live layer. Compare the rendered silhouettes in screen coordinates.
  const h = document.querySelector('.gl-f.my canvas.ink-hero');
  const q = document.querySelector('.gl-f.my .gl-p canvas');
  const layer = (images, rect) => {
    const out = document.createElement('canvas'), S = 400;
    const k = S / rect.width;
    out.width = S; out.height = Math.round(rect.height * k);
    const ctx = out.getContext('2d');
    for (const cv of images) {
      const css = getComputedStyle(cv), r = cv.getBoundingClientRect();
      if (css.visibility === 'hidden' || Number(css.opacity) === 0 || !r.width || !r.height) continue;
      const flip = css.transform !== 'none' && new DOMMatrix(css.transform).a < 0;
      ctx.save();
      ctx.translate(((flip ? r.right : r.left) - rect.left) * k, (r.top - rect.top) * k);
      if (flip) ctx.scale(-1, 1);
      ctx.drawImage(cv, 0, 0, r.width*k, r.height*k);
      ctx.restore();
    }
    const px = ctx.getImageData(0, 0, out.width, out.height).data;
    let left = S, top = out.height, right = 0, bottom = 0;
    const ink = [];
    for (let i = 3; i < px.length; i+=4) if (px[i] > 150) {
      const n = i >> 2, u = n % S, v = Math.floor(n / S);
      left = Math.min(left,u); right = Math.max(right,u);
      top = Math.min(top,v); bottom = Math.max(bottom,v);
      ink.push(n);
    }
    return { ink, px, bottom, feet: Math.floor(bottom - .2*(bottom-top)), box: {
      l: rect.left + left/k, r: rect.left + right/k, w:(right-left)/k, h:(bottom-top)/k
    } };
  };
  const canvases = [...h.parentElement.querySelectorAll('canvas')].filter(c => c !== q && !c.closest('.gl-p'));
  for (let attempt=0;attempt<12;attempt++) {
    await new Promise(requestAnimationFrame);
    const box = h.getBoundingClientRect(), pet = layer([q], q.getBoundingClientRect());
    const hero = layer(canvases, box);
    if (!hero.ink.length || !pet.ink.length) continue;
    const over = layer([q], box).px;
    let covered = 0, boots = 0, feet = 0;
    for (const i of hero.ink) {
      const contact = over[4*i+3] > 150;
      if (contact) covered++;
      if (i>=400*hero.feet) { boots++; if (contact) feet++; }
    }
    return { pet:pet.box, hero:hero.box, all:covered/hero.ink.length, feet:feet/boots };
  }
  throw Error('Empty battle layer: ' + canvases.map(c=>c.className).join('/'));
});

const PETS = ['foxcub', 'dragonling', 'clouddragon', 'bat', 'owlet', 'phoenix', 'kitten', 'puppy', 'bunny', 'axolotl', 'turtle', 'crab', 'hedgehog', 'squirrel', 'pandacub', 'tanuki', 'octopus', 'jellyfish'];
test.describe('in the Dojo', () => {
  test.beforeAll(() => gameStyle('tusas'));
  for (const [name, w, h] of [['1440', 1440, 900], ['375', 375, 812]]) {
    test(`Legacy Kitsune pets its friend, the tail follows the turn, every pet is big enough in a fight (${name})`, async ({ browser }) => {
      test.setTimeout(240_000);
      const p = await login(browser, 'info@karateka.lt', w, h); await p.goto('dojo.php'); await ready(p); await p.waitForTimeout(900); if (await p.locator('.dl-skip').isVisible()) await p.click('.dl-skip');
      const was = await p.evaluate(() => DL.hero().species); await api(p, { action: 'state', state: '' }); await api(p, { action: 'test', all_items: 1 }); await api(p, { action: 'test', try: 'kitsune', belt: 4 }); for (const t of ['kova', 'keturi', 'kortos2', 'dojo']) await api(p, { action: 'gt', data: { tut: t } });

      await p.addInitScript(clock);
      const restore = await legacySheets(p);
      const gaps = {};
      for (const sp of ['dragonling', 'owlet', 'hedgehog', 'foxcub']) {   // aukštai, aukštai, žemai, vidutiniškai
        await api(p, { action: 'gt', data: { buddy: sp } }); await p.goto('dojo.php'); await ready(p); await winter(p); await p.waitForFunction(() => { const c = document.querySelector('.dl-hero canvas'), q = document.querySelector('.dl-pet canvas'); return c.width > 100 && q && q.width > 60; }); await p.waitForTimeout(1500);
        if (sp === 'foxcub') { await p.waitForTimeout(3200); await snap(p, 'galutinis_dojo_' + name); }
        // Hold the real painted frame while Playwright reads the two canvases.
        const first = await p.evaluate(() => {
          FT.set(performance.now());
          GameArt.pat(document.querySelector('.dl-hero'), document.querySelector('.dl-pet'));
          const h = document.querySelector('.dl-hero canvas');
          h._hearts = null;
          return h._pat.t0 + h._pat.at[0];
        });
        gaps[sp] = [];
        for (const k of [.35, .60, 1.35, 1.60]) {
          await p.evaluate(async target => {
            const frame = () => new Promise(requestAnimationFrame);
            while (performance.now() < target) { FT.set(Math.min(target, performance.now() + 80)); await frame(); }
            await frame();
            if (!document.querySelector('.dl-hero canvas')._pat) throw Error('Stroke ended before sampling contact');
          }, first + 950 * k);
          gaps[sp].push(await touch(p));
          if (k === .60) await snap(p, 'glosto_' + sp + '_' + name);
        }
        await p.evaluate(() => FT.go());
        await p.waitForFunction(() => !document.querySelector('.dl-hero canvas')._pat);
      }
      check('the hand lies on every friend during both strokes', Object.values(gaps).every(l => l.every(g => g.gap <= Math.max(6, g.pet * .05))), JSON.stringify(Object.fromEntries(Object.entries(gaps).map(([k, l]) => [k, l.map(g => g.gap)]))));

      // Apsisukimas: šaknis pasuka pirma, galiukas vėliau, tada viskas nurimsta. Kadrai - vienoje juostoje
      await p.waitForTimeout(700);
      const turn = await p.evaluate(() => new Promise(done => {
        const c = document.querySelector('.dl-hero canvas'), at = [0, 90, 170, 250, 340, 430, 520, 700], S = 400, o = document.createElement('canvas'), x = o.getContext('2d'); o.width = S * 4; o.height = S * 2; x.fillStyle = '#EAF1F8'; x.fillRect(0, 0, o.width, o.height); x.font = '20px sans-serif';
        c._act = null; c._next = 1e12; c._walk = { t0: performance.now(), d: -.05, n: 2, rest: 1400 }; const t0 = c._walk.t0, r = { root: 0, tip: 0, rest: 0, curl: 0, gap: 0 }; let i = 0, last = 0;
        requestAnimationFrame(function f() { const u = performance.now() - t0, T = c._tw; r.gap = Math.max(r.gap, Math.round(u - last)); last = u; if (T) { if (!r.root && T.at(30) < 0) r.root = u; if (!r.tip && T.at(230) < 0) r.tip = u; r.curl = Math.max(r.curl, Math.abs(T.x)); if (Math.abs(T.x) >= .05 || T.k >= .02) r.rest = u; }   /* rest - kada paskutinį kartą dar buvo užsirietusi ar su šereliais (uodega lieka atskira ir ramybėje) */
          while (i < 8 && u >= at[i]) { x.drawImage(c, i % 4 * S, (i >> 2) * S, S, S); x.fillStyle = '#14121A'; x.fillText(at[i] + ' ms', i % 4 * S + 12, (i >> 2) * S + 28); i++; } if (u < 2300) requestAnimationFrame(f); else { c._next = 0; done(Object.assign(r, { img: o.toDataURL('image/png') })); } });
      }));
      if (fs.existsSync(SHOTS)) fs.writeFileSync(path.join(SHOTS, 'posukis_' + name + '.png'), Buffer.from(turn.img.split(',')[1], 'base64')); delete turn.img;
      // matuojama kadrais, todėl lėtame kompiuteryje (be vaizdo plokštės) tikslumas - vienas kadras
      check('the root of the tail leads the tip by 100-220 ms, the tail curls and then settles', turn.tip - turn.root > 100 && turn.tip - turn.root < 220 + turn.gap && turn.curl > .25 && turn.rest > turn.tip && turn.rest < 1500 + turn.gap, JSON.stringify(turn));

      await restore(); // test the current roster in combat
      // Kova: visi 18 gyvūnėlių paeiliui
      for (const H of w > 800 ? [h] : [h, 667]) {
        await p.setViewportSize({ width: w, height: H }); await p.goto('dojo.php'); await ready(p); await p.evaluate(() => DL.start('kova', 'normal')); await p.waitForSelector('.kv [data-att], .kv-c [data-att]'); await winter(p); await p.waitForFunction(() => { const c = document.querySelector('.gl-f.my .gl-p canvas'); return c && c.width > 60; }); await p.waitForTimeout(1300); await snap(p, 'galutinis_kova_' + name + (H === 667 ? '_667' : ''));
        const bad = [], log = {};
        for (const sp of PETS) {
          await p.evaluate(sp => { document.querySelector('.gl-f.my .gl-p').innerHTML = GameArt.pet(sp); dispatchEvent(new Event('resize')); }, sp);
          // Current pet drawings have a rig. Only the original sprite sheets set _cell.
          await p.waitForFunction(key => {
            const c = document.querySelector('.gl-f.my .gl-p canvas');
            if (!c || c.dataset.petPic !== key || c.width < 60) return false;
            const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
            let solid = 0;
            for (let i = 3; i < d.length; i += 4) if (d[i] > 150 && ++solid > c.width) return true;
            return false;
          }, sp, { timeout: 15000 });
          await p.waitForTimeout(160);
          // A single sample can miss the tallest point of the jellyfish pulse.
          const samples = w > 800 && sp === 'jellyfish' ? 8 : 1;
          for (let frame = 0; frame < samples; frame++) {
            if (frame) await p.waitForTimeout(210);
            const b = await bounds(p), tall = b.pet.h / b.hero.h, long = Math.max(b.pet.w, b.pet.h);
            const e = { v: Math.round(tall * 100), px: Math.round(long), feet: Math.round(b.feet * 100), all: Math.round(b.all * 100), x: [Math.round(b.pet.l), Math.round(b.pet.r)] };
            if (!log[sp] || e.v > log[sp].v) log[sp] = e;
            if (!(b.pet.l >= -1 && b.pet.r <= w + 1 && b.feet < .12 && b.all < .06 && (w > 800 ? long / b.hero.h >= .30 && tall <= .40 : long >= 55))) bad.push([sp, frame, e]);
          }
        }
        check(`all 18 friends are easy to see beside the fighter and cover neither him nor the edge (${w}×${H})`, !bad.length, JSON.stringify({ bad, log })); if (fs.existsSync(SHOTS)) fs.writeFileSync(path.join(SHOTS, `gyvuneliu_dydis_${w}_${H}.json`), JSON.stringify(log));
      }
      await api(p, { action: 'test', try: was, belt: '' }); noJsErrors(p); expect(true).toBe(true);
    });
  }
});
