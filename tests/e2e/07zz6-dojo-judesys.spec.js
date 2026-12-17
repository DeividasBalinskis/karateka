const { legacySheets } = require('./legacy-sheets');
// Dojo judesiai: trumpi lėti žingsniai (pėda nečiuožia), Zzz burbuliukai, širdelės glostant, kiekvieno uodega ir karčiai atsilieka apsisukant.
// Jei šalia yra .ai/shots, ten įrašomi matavimo lapai ir kadrų juostos.
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');
const { login, check, noJsErrors, gameStyle } = require('./helpers');

const ROOT = path.join(__dirname, '..', '..'), DIR = path.join(ROOT, 'public_html', 'img', 'zaidimas', 'veikejai'), SHOTS = path.join(ROOT, '.ai', 'shots');
const INK = ['kitsune', 'swolf', 'scat', 'ghost', 'tree', 'shark', 'moonwolf', 'lava', 'stone', 'turtle', 'frog', 'deer', 'wdragon', 'ram', 'weasel', 'crane', 'oni', 'phoenix', 'moth', 'kitsune9', 'gdragon', 'icedragon', 'icepanda', 'kangaroo', 'hedgehog'];
const PETS = ['foxcub', 'clouddragon', 'dragonling', 'kitten', 'puppy', 'squirrel', 'axolotl', 'tanuki', 'bunny', 'owlet', 'bat', 'phoenix', 'hedgehog', 'pandacub', 'turtle', 'crab', 'octopus', 'jellyfish'];

/** Matavimo lapas: pirma visų kovotojų poza su 50 px tinkleliu - pagal jį žymimos uodegų, karčių ir ausų linijos (game-ink.js TAILS, HAIR) */
test('Measuring sheets: the first pose of every fighter on a grid', async ({ page }) => {
  test.skip(!fs.existsSync(SHOTS) || fs.existsSync(path.join(SHOTS, 'anatomija_miega.png')), 'only for drawing');
  await page.goto('about:blank');
  const src = Object.fromEntries(INK.map(k => [k, 'data:image/webp;base64,' + fs.readFileSync(path.join(DIR, k + '.webp')).toString('base64')]));
  const sheet = async (name, keys, box, cols, size) => {
    const url = await page.evaluate(async ([src, keys, box, cols, size]) => {
      const [x0, y0, x1, y1] = box, k = size / (x1 - x0), h = (y1 - y0) * k, o = document.createElement('canvas'), c = o.getContext('2d'); o.width = cols * size; o.height = Math.ceil(keys.length / cols) * h; c.fillStyle = '#9FB4C8'; c.fillRect(0, 0, o.width, o.height); c.font = 'bold 15px sans-serif';
      for (let i = 0; i < keys.length; i++) {
        const im = new Image(); im.src = src[keys[i]]; await im.decode(); const w = im.naturalWidth / 4, q = w / 600, X = i % cols * size, Y = Math.floor(i / cols) * h; c.save(); c.beginPath(); c.rect(X, Y, size, h); c.clip(); c.drawImage(im, x0 * q, y0 * q, (x1 - x0) * q, (y1 - y0) * q, X, Y, size, h);
        for (let v = Math.ceil(x0 / 50) * 50; v <= x1; v += 50) { c.fillStyle = v % 100 ? 'rgba(200,0,60,.35)' : 'rgba(200,0,60,.8)'; c.fillRect(X + (v - x0) * k, Y, 1, h); c.fillStyle = '#A00030'; if (!(v % 100)) c.fillText(v, X + (v - x0) * k + 2, Y + 13); }
        for (let v = Math.ceil(y0 / 50) * 50; v <= y1; v += 50) { c.fillStyle = v % 100 ? 'rgba(0,40,200,.35)' : 'rgba(0,40,200,.8)'; c.fillRect(X, Y + (v - y0) * k, size, 1); c.fillStyle = '#0020A0'; if (!(v % 100)) c.fillText(v, X + 2, Y + (v - y0) * k - 2); }
        c.fillStyle = '#000'; c.fillText(keys[i], X + size - 80, Y + h - 6); c.restore();
      }
      return o.toDataURL('image/png');
    }, [src, keys, box, cols, size]);
    fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  };
  await sheet('anatomija_visi', INK, [0, 60, 480, 600], 8, 250);
  const tails = ['shark', 'tree', 'moonwolf', 'lava', 'wdragon', 'ram', 'kitsune9', 'gdragon', 'swolf', 'scat', 'frog', 'phoenix'];
  await sheet('anatomija_uodegos', tails, [0, 250, 260, 500], 4, 500);
  await sheet('anatomija_galvos', INK.filter(k => !['stone'].includes(k)), [80, 70, 420, 300], 5, 400);
  for (const k of PETS) src[k] = 'data:image/webp;base64,' + fs.readFileSync(path.join(DIR, '..', 'gyvuneliai', k + '.webp')).toString('base64');
  await sheet('anatomija_gyvuneliai', PETS, [0, 0, 600, 600], 6, 330);
  await sheet('anatomija_miega', PETS, [1200, 0, 1800, 600], 6, 250);
});

const THEMES = ['light', 'nature', 'mountains', 'sea', 'dunes', 'sakura', 'autumn', 'winter', 'dojo', 'dark', 'aurora', 'space', 'volcano'];
const api = (p, data) => p.evaluate(d => DL.api(d), data);
const ready = p => p.waitForFunction(() => window.DL && DL.hero && DL.hero() && document.querySelector('.dl-hero canvas'));
const drawn = p => p.waitForFunction(() => { const c = document.querySelector('.dl-hero canvas'), q = document.querySelector('.dl-pet canvas'); return c.width > 100 && c.width !== 200 && q && q.width > 60 && q.width !== 200; });
const save = (name, url) => { if (fs.existsSync(SHOTS)) fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(url.split(',')[1], 'base64')); };

/** Puslapyje: J.put - kitas kovotojas ar gyvūnėlis į tą pačią vietą, J.film - kadrų juosta, J.feet - pėdų kraštai puslapio px, J.whole - kokia dalis figūros yra vienas gabalas */
const tools = p => p.evaluate(() => {
  const H = () => document.querySelector('.dl-hero canvas'), Q = () => document.querySelector('.dl-pet canvas'), wait = ms => new Promise(r => setTimeout(r, ms)), raf = () => new Promise(requestAnimationFrame);
  window.J = {
    H, Q, wait, raf,
    calm() { for (const c of [H(), Q()]) if (c) { c._act = c._walk = c._hearts = null; c._next = 1e12; } },
    async put(hero, pet) {
      if (hero) document.querySelector('.dl-hero > div').innerHTML = GameArt.hero({ species: hero, belt: 4 }); if (pet) { document.querySelector('.dl-pet > div').innerHTML = GameArt.pet(pet); document.querySelector('.dl-pet').hidden = false; } dispatchEvent(new Event('resize'));
      for (let i = 0; i < 400; i++) { await raf(); const c = H(), q = Q(); J.calm(); if (c.width !== 200 && c._ph && (!q || q.width !== 200 && q._ph != null)) break; } await wait(150);
    },
    /** go() paleidžia judesį; at - kada (ms) fotografuoti; box - scenos iškarpa kovotojo dydžiais nuo pėdų: [kairė, viršus, dešinė, apačia]; line(u) - atramos linijos (px) */
    async film(o) {
      const c = H(), q = Q(), k = c.getBoundingClientRect(), S = k.width, X = k.left - (c._tx || 0) * k.width / c._w + S * .43, Y = k.top - (c._ty || 0) * k.width / c._w + S * .95, b = o.box || [-1.25, -.95, .62, .16], w = o.w || 300, z = w / ((b[2] - b[0]) * S), h = Math.round((b[3] - b[1]) * S * z), cols = o.cols || o.at.length, s = document.createElement('canvas'), x = s.getContext('2d'); s.width = cols * w; s.height = Math.ceil(o.at.length / cols) * h;
      const me = GameArt.kadras.me, bg = new Image(); bg.src = (me.tall ? '/img/temos/vieta-' + me.th + '-s.webp' : GameArt.sceneUrl()); await bg.decode().catch(() => { bg.bad = 1; }); const t0 = performance.now(); o.go(c, q, t0);
      for (let i = 0; i < o.at.length; i++) {
        while (performance.now() - t0 < o.at[i]) await raf(); const ox = i % cols * w, oy = Math.floor(i / cols) * h; x.save(); x.beginPath(); x.rect(ox, oy, w, h); x.clip(); x.fillStyle = '#C9D6E6'; x.fillRect(ox, oy, w, h); x.translate(ox - (X + b[0] * S) * z, oy - (Y + b[1] * S) * z); x.scale(z, z); if (!bg.bad) x.drawImage(bg, me.x, me.y, me.w, me.h);
        const put = cv => { const r = cv.getBoundingClientRect(), f = getComputedStyle(cv).transform.indexOf('matrix(-1') === 0; x.save(); x.translate(f ? r.right : r.left, r.top); x.scale(f ? -1 : 1, 1); x.drawImage(cv, 0, 0, r.width, r.height); x.restore(); }, top = c.closest('.dl-fig').classList.contains('glosto'); for (const cv of top ? [q, c] : [c, q]) if (cv && cv.clientWidth) put(cv);
        if (o.lines) { x.fillStyle = 'rgba(212, 35, 43, .75)'; for (const l of o.lines(performance.now() - t0)) x.fillRect(l, Y - .10 * S, 1.2 / z, .16 * S); }
        x.restore(); x.font = 'bold 13px sans-serif'; x.fillStyle = 'rgba(255, 255, 255, .85)'; x.fillRect(ox, oy, 62, 18); x.fillStyle = '#14121A'; x.fillText(o.at[i] + ' ms', ox + 4, oy + 13);
      }
      return s.toDataURL('image/png');
    },
    /** Pėdų juostos (virš pat žemės) kraštai puslapio px: [[kairė, dešinė], ...] */
    feet(cv, y0 = .905, y1 = .94) {
      const r = cv.getBoundingClientRect(), n = cv.width, a = Math.round(n * y0), h = Math.max(1, Math.round(n * (y1 - y0))), b = J.b || (J.b = document.createElement('canvas')), f = getComputedStyle(cv).transform.indexOf('matrix(-1') === 0, o = []; let s = -1;
      if (b.width !== n || b.height !== h) { b.width = n; b.height = h; } const x = b.getContext('2d', { willReadFrequently: true }); x.clearRect(0, 0, n, h); x.drawImage(cv, 0, a, n, h, 0, 0, n, h); const d = x.getImageData(0, 0, n, h).data;   // per mažą drobę: tikrosios skaitymas ją sulėtintų
      for (let x = 0; x <= n; x++) { let on = 0; if (x < n) for (let y = 0; y < h; y++) if (d[(y * n + x) * 4 + 3] > 190) { on = 1; break; } if (on && s < 0) s = x; if (!on && s >= 0) { if (x - s > n * .012) o.push([s, x - 1]); s = -1; } }
      return o.map(([l, e]) => f ? [r.right - e / n * r.width, r.right - l / n * r.width] : [r.left + l / n * r.width, r.left + e / n * r.width]).sort((a, b) => a[0] - b[0]).map(q => q.map(v => +v.toFixed(2)));
    },
    /** Didžiausio vientiso gabalo dalis ir kiek yra atskirų trupinių */
    whole(cv) {
      const n = 220, s = J.s || (J.s = document.createElement('canvas')); s.width = s.height = n; const x = s.getContext('2d', { willReadFrequently: true }); x.drawImage(cv, 0, 0, n, n); const d = x.getImageData(0, 0, n, n).data, m = new Uint8Array(n * n); let all = 0, best = 0, bits = 0; for (let i = 0; i < n * n; i++) if (d[i * 4 + 3] > 135) { m[i] = 1; all++; }
      for (let i = 0; i < n * n; i++) if (m[i] === 1) { const q = [i]; m[i] = 2; let c = 0; while (q.length) { const v = q.pop(), X = v % n; c++; for (const [w, ok] of [[v - 1, X > 0], [v + 1, X < n - 1], [v - n, v >= n], [v + n, v < n * n - n], [v - n - 1, X > 0 && v >= n], [v - n + 1, X < n - 1 && v >= n], [v + n - 1, X > 0 && v < n * n - n], [v + n + 1, X < n - 1 && v < n * n - n]]) if (ok && m[w] === 1) { m[w] = 2; q.push(w); } } best = Math.max(best, c); if (c > 3) bits++; }
      return { part: +(best / Math.max(1, all)).toFixed(3), bits: bits - 1 };
    }
  };
});
/** Puslapio laikas, kurį galima sustabdyti ir stumti rankomis; paleistas (go) tęsiasi nuo ten, kur sustojo */
const clock = () => { const own = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window), real = () => own() + off; let at = null, off = 0; window.FT = { real, set(v) { at = v; }, go() { if (at != null) off += Math.max(0, at - real()); at = null; } }; performance.now = () => at == null ? real() : at; window.requestAnimationFrame = f => raf(t => f(at == null ? t + off : at)); };
const open = async (browser, w, h, hero, pet, theme) => {
  const p = await login(browser, 'info@karateka.lt', w, h); await p.addInitScript(clock); await legacySheets(p); await p.goto('dojo.php'); await ready(p); await p.waitForTimeout(900); if (await p.locator('.dl-skip').isVisible()) await p.click('.dl-skip');
  const was = await p.evaluate(() => DL.hero().species); await api(p, { action: 'state', state: '' }); await api(p, { action: 'test', all_items: 1 }); await api(p, { action: 'test', try: hero, belt: 4 }); for (const t of ['kova', 'keturi', 'kortos2', 'dojo']) await api(p, { action: 'gt', data: { tut: t } }); await api(p, { action: 'gt', data: { buddy: pet } });
  await p.goto('dojo.php'); await ready(p); if (theme) await p.evaluate(t => { document.body.dataset.theme = t; document.body.classList.remove('theme-dark'); }, theme); await drawn(p); await p.waitForTimeout(900); await tools(p); await p.evaluate(() => J.calm()); return { p, was };
};

test.describe('legacy multiframe motion in the Dojo', () => {
  test.beforeAll(() => gameStyle('tusas'));

  test('Every tail and mane stays in one piece through a turn', async ({ browser }) => {
    test.setTimeout(240_000); const { p, was } = await open(browser, 1440, 900, 'shark', 'turtle', 'winter'), log = {}, strips = [];
    for (const k of INK) {
      const r = await p.evaluate(async k => {
        await J.put(k); const c = J.H(), at = [0, 90, 170, 250, 340, 430, 560, 760], S = 230, s = document.createElement('canvas'), x = s.getContext('2d'), o = []; s.width = S * 8; s.height = S; x.fillStyle = '#DCE6F0'; x.fillRect(0, 0, s.width, S);
        await J.wait(300); const rest = J.whole(c); c._walk = { t0: performance.now(), d: -.05, n: 1, rest: 900 }; const t0 = c._walk.t0; let i = 0, worst = { part: 1, bits: 0 };
        while (i < 8) { await J.raf(); const u = performance.now() - t0, q = J.whole(c); if (u < 1200 && q.part < worst.part) worst = Object.assign(q, { u: Math.round(u) }); if (u >= at[i]) { x.drawImage(c, i * S, 0, S, S); i++; } }
        x.fillStyle = '#14121A'; x.font = 'bold 14px sans-serif'; x.fillText(k, 6, 16); return { rest, worst, img: s.toDataURL('image/png') };
      }, k); strips.push(r.img); delete r.img; log[k] = r;
    }
    const sheet = await p.evaluate(async l => { const s = document.createElement('canvas'), x = s.getContext('2d'), im = []; for (const u of l) { const i = new Image(); i.src = u; await i.decode(); im.push(i); } s.width = im[0].width; s.height = im[0].height * im.length; im.forEach((i, j) => x.drawImage(i, 0, j * im[0].height)); return s.toDataURL('image/png'); }, strips.slice(0, 12)), sheet2 = await p.evaluate(async l => { const s = document.createElement('canvas'), x = s.getContext('2d'), im = []; for (const u of l) { const i = new Image(); i.src = u; await i.decode(); im.push(i); } s.width = im[0].width; s.height = im[0].height * im.length; im.forEach((i, j) => x.drawImage(i, 0, j * im[0].height)); return s.toDataURL('image/png'); }, strips.slice(12));
    save('judesys_uodegos_1', sheet); save('judesys_uodegos_2', sheet2); const bad = INK.filter(k => log[k].worst.part < Math.min(.97, log[k].rest.part - .02));
    if (fs.existsSync(SHOTS)) fs.writeFileSync(path.join(SHOTS, 'judesys_uodegos.json'), JSON.stringify(log));
    check('no loose bits float beside a turning fighter', !bad.length, JSON.stringify({ bad, log }));

    // Apsisukant per priekį pėdos priglaudžiamos ir vėl pastatomos - tarp dviejų gretimų kadrų jos nešokteli
    const jump = {};
    for (const k of ['kitsune', 'icedragon', 'icepanda']) jump[k] = await p.evaluate(async k => {
      await J.put(k); await J.wait(300); const c = J.H(), S = c.getBoundingClientRect().width; c._walk = { t0: performance.now(), d: -.05, n: 1, rest: 900 }; const t0 = c._walk.t0; let prev = null, worst = 0, at = 0, n = 0, u = 0, long = 0;
      while ((u = performance.now() - t0) < 440) { await J.raf(); u = performance.now() - t0; const f = J.feet(c); if (!f.length) continue; const e = [f[0][0], f[f.length - 1][1]]; if (prev) { const d = Math.max(Math.abs(e[0] - prev[1][0]), Math.abs(e[1] - prev[1][1])) / S; long = Math.max(long, u - prev[0]); if (d > worst) { worst = d; at = Math.round(u); } n++; } prev = [u, e]; }
      return { worst: +worst.toFixed(3), at, n, long: Math.round(long) };
    }, k);
    check('the feet do not jump while the fighter turns through the front', Object.values(jump).every(j => j.worst < .05 * Math.max(1, j.long / 25)), JSON.stringify(jump)); if (fs.existsSync(SHOTS)) fs.writeFileSync(path.join(SHOTS, 'judesys_pedos.json'), JSON.stringify(jump));
    await api(p, { action: 'test', try: was, belt: '' }); noJsErrors(p); expect(true).toBe(true);
  });

  for (const [name, w, h] of [['1440', 1440, 900], ['375', 375, 812]]) {
    test(`Short slow steps, Zzz bubbles and petting hearts (${name})`, async ({ browser }) => {
      test.setTimeout(240_000); const { p, was } = await open(browser, w, h, 'shark', 'dragonling', 'winter'), rows = [], W = w > 800 ? 300 : 240;
      if (fs.existsSync(SHOTS)) await p.screenshot({ path: path.join(SHOTS, 'judesys_drakonas_' + name + '.png') });
      const film = async (title, o) => { const url = await p.evaluate(async ([o, W]) => { const go = { turn: (c, q, t) => { c._walk = { t0: t, d: -.05, n: 1, rest: 900 }; }, walk: (c, q, t) => { c._walk = { t0: t, d: .10, n: 2, rest: 900 }; }, pat: () => GameArt.pat(document.querySelector('.dl-hero'), document.querySelector('.dl-pet')), none: () => {} }[o.go]; J.calm(); await J.wait(1100); return J.film({ go, at: o.at, w: o.w || W, box: o.box, cols: o.cols }); }, [o, W]); if (o.alone) save(title + '_' + name, url); else rows.push([title, url]); };

      // Pėdos: kol viena koja persikelia, kita stovi lygiai toje pačioje vietoje ant žemės, nors kūnas slenka
      const steps = {};
      for (const k of ['shark', 'kitsune', 'icepanda', 'crane']) {
        steps[k] = await p.evaluate(async k => {
          await J.put(k); await J.wait(250); const c = J.H(), out = []; const t0 = performance.now(); c._walk = { t0, d: .10, n: 2, rest: 900 }; const T = 960 * 2; let u = 0; while ((u = performance.now() - t0) < T + 60) { await J.raf(); u = performance.now() - t0; out.push([Math.round(u), c._tx || 0, J.feet(c)]); }
          const half = 480, res = []; for (let i = 0; i < 4; i++) { const l = out.filter(f => f[0] > half * (i + .16) && f[0] < half * (i + .90) && f[2].length >= 2); if (l.length < 3) continue; const still = i % 2 ? f => f[2][f[2].length - 1] : f => f[2][0], moving = i % 2 ? f => f[2][0] : f => f[2][f[2].length - 1], span = g => { const v = l.map(g); return +(Math.max(...v) - Math.min(...v)).toFixed(1); }; res.push({ body: span(f => f[1]), stands: Math.min(span(f => still(f)[0]), span(f => still(f)[1])), swings: span(f => moving(f)[0]) }); }
          return { res, frames: out.length, px: c._w };
        }, k);
      }
      check('the standing foot does not slide while the body moves', Object.values(steps).every(s => s.res.length >= 3 && s.res.every(r => r.stands <= Math.max(2, s.px * .008))), JSON.stringify(steps));
      check('steps are short: one foot travels less than a tenth of the fighter', Object.values(steps).every(s => s.res.every(r => r.swings < s.px * .10)), JSON.stringify(steps));

      await p.evaluate(() => J.put('shark', 'dragonling')); await p.waitForTimeout(700);
      await film('at rest', { go: 'none', at: [0, 600, 1200, 1800, 2400, 3000], box: [-.62, -.95, .62, .16] });
      await film('turn', { go: 'turn', at: [0, 100, 200, 300, 420, 620], box: [-.62, -.95, .62, .16] });
      await film('walk', { go: 'walk', at: [0, 320, 640, 960, 1280, 1600], box: [-.62, -.95, .62, .16] });
      await p.evaluate(() => J.put('kitsune', 'foxcub')); await p.waitForTimeout(700); const at = await p.evaluate(() => { GameArt.pat(document.querySelector('.dl-hero'), document.querySelector('.dl-pet')); const a = document.querySelector('.dl-hero canvas')._pat.q.map(e => [e.n, e.at, e.ms]); return a; });
      await p.waitForFunction(() => !J.H()._pat); const go = at.find(e => e[0] === 'go') || [0, 300, 500], pat = at.find(e => e[0] === 'pat'), end = pat[1] + pat[2];
      await film('approach', { go: 'pat', at: [.02, .2, .4, .6, .8, .97].map(k => Math.round(go[1] + go[2] * k)) }); await p.waitForFunction(() => !J.H()._pat);
      await film('judesys_eina', { go: 'pat', alone: 1, w: 450, cols: 4, box: [-1.1, -.92, .56, .10], at: [0, 110, 190, 270, 360, 470, ...[.12, .3, .48, .66, .84, 1].map(k => Math.round(go[1] + go[2] * k))] }); await p.waitForFunction(() => !J.H()._pat);   // apsisukimas ir priėjimas iš arti, kadras po kadro
      await film('petting', { go: 'pat', at: [pat[1] + 120, pat[1] + 420, pat[1] + 900, pat[1] + 1500, end + 450, end + 900] });

      // Širdelės atsiranda tik prisilietus. Laikas stumiamas rankomis, todėl ir lėtame kompiuteryje matuojama ta pati akimirka; skaičiuojama, kuo skiriasi tas pats kadras su širdelėmis ir be jų - paties kovotojo raudona spalva ir poza nieko nekeičia
      const love = await p.evaluate(async () => {
        while (J.H()._pat) await J.raf(); J.calm(); const c = J.H(), n = 300, s = document.createElement('canvas'), x = s.getContext('2d', { willReadFrequently: true }); s.width = s.height = n; let t = performance.now(); FT.set(t);
        const to = async z => { while (t < z) { t = Math.min(z, t + 40); FT.set(t); await J.raf(); } }, look = async () => { await J.raf(); x.clearRect(0, 0, n, n); x.drawImage(c, 0, 0, n, n); return x.getImageData(0, 0, n, n).data; };
        const seen = async () => { const h = c._hearts, a = await look(); if (!h) return 0; c._hearts = null; const b = await look(); c._hearts = h; let k = 0; for (let i = 0; i < a.length; i += 4) if (a[i + 3] > 200 && a[i] > 170 && a[i] - a[i + 1] > 70 && a[i] - a[i + 2] > 70 && [0, 1, 2, 3].reduce((q, j) => q + Math.abs(a[i + j] - b[i + j]), 0) > 90) k++; return k; };
        GameArt.pat(document.querySelector('.dl-hero'), document.querySelector('.dl-pet')); const P = c._pat, at = P.t0 + P.at[0], out = { starts: Math.round(c._hearts.t0 - at) };
        await to(at - 60); out.before = await seen(); await to(at + 420); out.on = await seen(); await to(at + 1200); out.on2 = await seen(); while (c._pat && t < at + 20000) await to(t + 40); out.back = !c._pat; await to(t + 100); out.after = await seen(); out.left = !!c._hearts; FT.go(); return out;
      });
      console.log(name, 'hearts', JSON.stringify(love)); check('hearts appear on contact and are gone when the fighter is back', love.starts === 0 && love.before === 0 && love.on >= 40 && love.on2 >= 40 && love.back && love.after === 0 && !love.left, JSON.stringify(love));

      // Miegas: raidės kyla, sprogsta į žiedą; matosi visose 13 vietų
      await p.evaluate(() => GameArt.state(document.querySelector('.dl-fig'), 'miegas')); await p.waitForTimeout(700); await film('sleep', { go: 'none', at: [0, 600, 1200, 1800, 2400, 3000] });
      await p.evaluate(() => J.put('shark', 'kitten')); await p.waitForTimeout(500); await film('sleep 2', { go: 'none', at: [0, 600, 1200, 1800, 2400, 3000] });
      const tiles = [], dim = []; await p.evaluate(() => J.put('icedragon', 'clouddragon'));
      for (const t of THEMES) {
        await p.evaluate(async t => { const b = document.body; b.dataset.theme = t; b.classList.toggle('theme-dark', ['dark', 'aurora', 'space', 'volcano'].includes(t)); }, t); await drawn(p); await p.waitForTimeout(700);
        const e = await p.evaluate(() => { const r = document.querySelector('.dl-fig').getBoundingClientRect(), S = J.H().getBoundingClientRect().width, look = cv => { const n = cv.width, d = cv.getContext('2d').getImageData(Math.round(n * .55), 0, Math.round(n * .45), Math.round(n * .56)).data; let a = 0, b = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { const l = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; if (l < 60) a++; if (l > 215) b++; } return [a, b]; }; return { box: [r.left - S * 1.15, r.top - S * .72, S * 1.75, S * .85], z: look(J.H()), full: J.H().width }; });
        if (!(e.z[0] > 12 && e.z[1] > 12)) dim.push([t, e.z]); const x = Math.max(0, e.box[0]), y = Math.max(0, e.box[1]); tiles.push('data:image/png;base64,' + (await p.screenshot({ clip: { x, y, width: Math.min(w - x, e.box[2]), height: e.box[3] } })).toString('base64'));
      }
      check('the letters have a dark and a light tone in all 13 places, so they show everywhere', !dim.length, JSON.stringify(dim));

      // Lapai peržiūrai: judesiai vienoje juostoje, miegas visose vietose
      const glue = (list, cols, W) => p.evaluate(async ([l, cols, W]) => { const im = []; for (const [t, u] of l) { const i = new Image(); i.src = u; await i.decode(); im.push([t, i]); } const hs = im.map(([, i]) => Math.round(i.naturalHeight * W / i.naturalWidth)), rows = []; for (let i = 0; i < im.length; i += cols) rows.push(Math.max(...hs.slice(i, i + cols)) + 22); const s = document.createElement('canvas'), x = s.getContext('2d'); s.width = cols * W; s.height = rows.reduce((a, b) => a + b, 0); x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, s.width, s.height); x.font = 'bold 15px sans-serif'; x.fillStyle = '#14121A'; let y = 0; im.forEach(([t, i], j) => { if (j && j % cols === 0) y += rows[j / cols - 1]; x.fillText(t, (j % cols) * W + 6, y + 16); x.drawImage(i, (j % cols) * W, y + 22, W, hs[j]); }); return s.toDataURL('image/png'); }, [list, cols, W]);
      save('judesys_lapas_' + name, await glue(rows, 1, W * 6)); save('judesys_miegas_' + name, await glue(tiles.map((u, i) => [THEMES[i], u]), 5, 360));
      await p.evaluate(() => GameArt.state(document.querySelector('.dl-fig'), '')); await api(p, { action: 'test', try: was, belt: '' }); noJsErrors(p); expect(true).toBe(true);
    });
  }

  test('Every friend walks on its own paws and enjoys petting in its own way', async ({ browser }) => {
    test.setTimeout(240_000); const { p, was } = await open(browser, 1440, 900, 'kitsune', 'foxcub', 'sakura'), log = {}, strips = [], slides = [];
    for (const k of PETS) {
      const r = await p.evaluate(async k => {
        await J.put('', k); const q = J.Q(), S = 170, s = document.createElement('canvas'), x = s.getContext('2d'); s.width = S * 10; s.height = S; x.fillStyle = '#E6E9F2'; x.fillRect(0, 0, s.width, S); q._air = 0;
        // Žingsniai (tik keturkojai): bent viena letena stovi
        let slide = null; const t0 = performance.now(); q._walk = { t0, d: .10, n: 3, rest: 300 }; let u = 0, i = 0, prev = null, worst = 0, n = 0; while ((u = performance.now() - t0) < 2100) { await J.raf(); if (i < 4 && u > i * 420 + 120) { x.drawImage(q, i * S, 0, S, S); i++; } const f = J.feet(q, .90, .935), a = performance.now() - t0; if (prev && a - prev[0] > 60 && f.length === prev[1].length && f.length) { const m = Math.min(...f.map((e, j) => Math.min(Math.abs(e[0] - prev[1][j][0]), Math.abs(e[1] - prev[1][j][1])))); worst = Math.max(worst, m); n++; } if (!prev || a - prev[0] > 60) prev = [a, f]; } slide = [+worst.toFixed(1), n];
        // Glostomas: šeši kadrai ir jo poza laike
        q._walk = null; const t1 = performance.now(); q._act = { n: 'pat', t0: t1, ms: 3150, c0: 0, c1: 1900, side: 1, sy: 1 }; i = 0; const sig = [], at = [160, 480, 900, 2180, 2500, 2860]; while ((u = performance.now() - t1) < 3100) { await J.raf(); u = performance.now() - t1; if (i < 6 && u >= at[i]) { x.drawImage(q, (4 + i) * S, 0, S, S); i++; } }
        // ta pati akimirka iš pačios lentelės - ar tikrai kiekvieno judesys kitoks
        const pose = () => ({ y: 0, sx: 1, sy: 1, rot: 0, off: 0, up: 0, cell: 0, turn: 1, jump: 0, flex: 1, mid: 0 }), C = GameArt.CUTE[k]; for (const e of [120, 400, 700]) { const z = pose(); C[0](z, 1, e, 1); sig.push(Object.values(z).map(v => +v.toFixed(3)).join()); } for (const v of [.2, .45, .7]) { const z = pose(), fx = []; C[1](v, z, kind => fx.push(kind)); sig.push(Object.values(z).map(a => +a.toFixed(3)).join() + fx); }
        x.fillStyle = '#14121A'; x.font = 'bold 13px sans-serif'; x.fillText(k, 5, 14); return { slide, sig: sig.join('|'), img: s.toDataURL('image/png') };
      }, k); strips.push(r.img); log[k] = r.slide; slides.push([k, r.sig]);
    }
    const PADS = ['foxcub', 'clouddragon', 'kitten', 'puppy', 'tanuki', 'pandacub', 'turtle', 'hedgehog', 'axolotl', 'crab']; check('one paw stands while the other moves', PADS.every(k => log[k][0] <= 2.5), JSON.stringify(log));
    check('18 friends, 18 different reactions', new Set(slides.map(s => s[1])).size === PETS.length);
    for (const [i, part] of [strips.slice(0, 9), strips.slice(9)].entries()) save('judesys_gyvuneliai_' + (i + 1), await p.evaluate(async l => { const s = document.createElement('canvas'), x = s.getContext('2d'), im = []; for (const u of l) { const i = new Image(); i.src = u; await i.decode(); im.push(i); } s.width = im[0].width; s.height = im[0].height * im.length; im.forEach((i, j) => x.drawImage(i, 0, j * im[0].height)); return s.toDataURL('image/png'); }, part));
    await api(p, { action: 'test', try: was, belt: '' }); noJsErrors(p); expect(true).toBe(true);
  });

  test('Reduced motion stands still, narrow phones keep everybody on the screen', async ({ browser }) => {
    test.setTimeout(240_000); const { p, was } = await open(browser, 320, 640, 'shark', 'dragonling', 'winter'), out = [];
    for (const [w, h] of [[320, 640], [360, 740], [375, 667], [430, 932], [768, 1024], [1280, 720]]) {
      await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(250); const bad = [];
      for (const k of PETS) { const r = await p.evaluate(async k => { document.querySelector('.dl-pet > div').innerHTML = GameArt.pet(k); DL.hero().pet.species = k; dispatchEvent(new Event('resize')); for (let i = 0; i < 60; i++) { await J.raf(); if (J.Q().width !== 200 && J.Q()._ph != null) break; } J.calm(); await J.wait(60); const see = cv => { const r = cv.getBoundingClientRect(), n = 120, s = document.createElement('canvas'); s.width = s.height = n; const x = s.getContext('2d', { willReadFrequently: true }); x.drawImage(cv, 0, 0, n, n); const d = x.getImageData(0, 0, n, n).data; let l = n, R = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 150) { const X = (i >> 2) % n; l = Math.min(l, X); R = Math.max(R, X); } return [Math.round(r.left + l / n * r.width), Math.round(r.left + (R + 1) / n * r.width)]; }; return { pet: see(J.Q()), hero: see(J.H()), over: document.documentElement.scrollWidth - innerWidth }; }, k); if (r.pet[0] < -2 || r.hero[1] > w + 2 || r.over > 0) bad.push([k, r]); }
      if (bad.length) out.push([w, h, bad]);
    }
    check('all 18 friends and the fighter fit at 320, 360, 375, 430, 768 and 1280 px', !out.length, JSON.stringify(out));

    // Sumažintas judesys: niekas nejuda, glostant - dvi ramios širdelės, miegant - ramios raidės
    await p.emulateMedia({ reducedMotion: 'reduce' }); await p.setViewportSize({ width: 375, height: 812 }); await p.goto('dojo.php'); await ready(p); await drawn(p); await p.waitForTimeout(1200); await tools(p);
    const calm = await p.evaluate(async () => {
      const pic = cv => cv.toDataURL(), same = async () => { const a = [pic(J.H()), pic(J.Q())]; await J.wait(700); const b = [pic(J.H()), pic(J.Q())]; return a[0] === b[0] && a[1] === b[1]; }, out = {}; out.rest = await same(); const was = pic(J.Q());
      GameArt.pat(document.querySelector('.dl-hero'), document.querySelector('.dl-pet')); await J.wait(300); const one = pic(J.Q()); await J.wait(500); out.hearts = one !== was && one === pic(J.Q()) && !J.H()._pat; await J.wait(1700); out.gone = pic(J.Q()) !== one && !J.Q()._hearts;
      GameArt.state(document.querySelector('.dl-fig'), 'miegas'); await J.wait(500); out.sleep = await same(); return out;
    });
    check('with reduced motion nothing moves; petting shows still hearts that go away', calm.rest && calm.hearts && calm.gone && calm.sleep, JSON.stringify(calm)); if (fs.existsSync(SHOTS)) await p.screenshot({ path: path.join(SHOTS, 'judesys_ramus_375.png') });
    await p.evaluate(() => GameArt.state(document.querySelector('.dl-fig'), '')); await api(p, { action: 'test', try: was, belt: '' }); noJsErrors(p); expect(true).toBe(true);
  });
});
