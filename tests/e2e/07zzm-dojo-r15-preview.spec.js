// R15 (2026-12-19): visi kovotojai Dojo turi atrodyti taip, kaip inventoriaus peržiūroje. Namie nieko neveikiant (pasirinkus, atidarius, grįžus) - tas pats piešinys,
// kaip kortelė (fighters/<raktas>-idle.webp = assets/Kxx-idle-still.webp; K20 - pataisytas idleOvr), gyvas: vėjas ir kvėpavimas. Tikrinama 375 ir 1440:
// 1) šaltinis pikseliais ir judėjimas (dojo-live previewMatch), kryptis (atvertimas apie pėdas), šešėlis po kojomis, glostymo nutraukimas būsenos keitimu ir smūgiu -
//    grįžta tas pats gyvas piešinys; parinkti: K06 dvigubos raukšlės, K04 karčiai, K09 atvira ranka, K07 pakeltas kelis, K20, buvę savo c0 ir buvę sėdintys;
// 2) sumažinus judesį - ramus pats kortelės piešinys; be WebGL - gyvo sluoksnio ramus kadras, irgi kortelės piešinys;
// 3) failai: inventoriaus piešinys = gyvo piešinio ramus kadras (sha256); K25 žaidimo atlasas - lieknos kojos (E0 ir A7 = lieknas A3 su A3 inkarais)
//    ir 9 papildomi judesiai su abiem pėdomis ant žemės. Tikrinamas išsaugotas originalas, kai yra, ir kiekvieno kadro plotis
//    (kojų plotis, A7 = A3 inkarai ir veidas, abu kadrai grojami); su .ai - įdiegtas tiksliai patikrintas R15 paketas (sha256).
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { login, gameStyle, noJsErrors, BASE_URL } = require('./helpers');
const { live, previewMatch, REST_FILES } = require('./dojo-live');

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
const ROOT = path.join(__dirname, '..', '..'), INK = path.join(ROOT, 'public_html', 'img', 'zaidimas', 'ink-shadow');
const PRIOR = path.join(ROOT, '.ai', 'anim', 'K25', 'Moves', 'Stationary', 'Aligned');
// R15b: patikrintas K25 paketas, kurį į actions/ kopijuoja .ai/anim/Batch35/R15/r15b-pack.cjs (švarioje kopijoje jo nėra)
const PACK = path.join(ROOT, '.ai', 'anim', 'Batch35', 'R15', 'finish25');
const PLANTED = ['A4', 'E3', 'A5', 'A6', 'B6', 'B7', 'C0', 'C1', 'G0'];
const ADMIN = 'info@karateka.lt', HERO = '.dl-home .dl-hero';
// Originalai žiūri į kairę - Dojo ir kortelėje atverčiami apie pėdas (game-ink.js FLIPI, v2.25 išmatuota; K10 išimtas)
const FLIPI = ['icepanda', 'bison', 'moth', 'toad', 'ghost', 'frog', 'crane', 'kitsune9', 'swolf', 'moonwolf', 'ram', 'gdragon', 'lava'];
// K06 dvigubos raukšlės, K04 karčiai, K09 atvira ranka, K07 pakeltas kelis, K20 pataisytas; iki R15 savo c0 - K08, K12, K17; sėdėję namie - K16, K21, K26, K37
const PICK = ['moth', 'bison', 'weasel', 'kangaroo', 'kitsune9', 'toad', 'scat', 'deer', 'frog', 'phoenix', 'moonwolf', 'manta'];
const SIZES = [[375, 812], [1440, 900]];

const api = async (p, d) => expect((await p.evaluate(d => DL.api(d), d)).ok, JSON.stringify(d)).toBe(true);
const ready = async p => { await p.goto('dojo.php'); await p.waitForFunction(() => window.DL && DL.hero() && document.querySelector('.dl-home .dl-hero canvas.ink-hero')); };
async function open(browser, width, height, opt = {}) {
  const first = await login(browser, ADMIN, width, height), mobile = width < 600;
  const ctx = await browser.newContext({ baseURL: BASE_URL, viewport: { width, height }, hasTouch: mobile, isMobile: mobile, storageState: await first.context().storageState(), reducedMotion: opt.reduced ? 'reduce' : 'no-preference' });
  await first.context().close();
  // Be WebGL: kaip įrenginys, kuris jo neturi (tik šiame puslapyje)
  if (opt.noGL) await ctx.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t) { return /webgl/i.test(String(t)) ? null : g.apply(this, arguments); }; });
  const p = await ctx.newPage(); p.jsErrors = []; p.on('pageerror', e => p.jsErrors.push(e.message));
  await p.addLocatorHandler(p.locator('#celebrate'), async () => p.locator('#celebrate button').first().click(), { noWaitAfter: true });
  await ready(p);
  for (const d of [{ action: 'test', reset: 1 }, { action: 'gt', data: { start: 'kitsune' } }, { action: 'gt', data: { tut: 'dojo' } }, { action: 'test', all_items: 1 }, { action: 'gt', data: { buddy: 'jellyfish' } }, { action: 'state', state: '' }]) await api(p, d);
  await ready(p);
  return p;
}
/** Pasirenka kovotoją ir grįžta į Dojo be jokios veiklos */
async function as(p, id) {
  await api(p, { action: 'save', data: { species: id } });
  await p.evaluate(() => DL.home());
  await expect(p.locator(HERO + ' canvas.ink-hero')).toHaveAttribute('data-ink', id);
  await p.evaluate(sel => { const c = document.querySelector(sel + ' canvas.ink-hero'); GameArt.state(c.closest('.dl-fig') || c, ''); }, HERO);
}
/** Kas matosi: kadras, gyvas sluoksnis (raktas, uždengia ar ne, poza), glostymas, gyvo sluoksnio atvertimas */
const view = p => p.evaluate(sel => {
  const h = document.querySelector(sel), c = h.querySelector('canvas.ink-hero'), o = h.querySelector('canvas.ink-cel'), l = h.querySelector('canvas.ink-live'), vis = e => !!e && getComputedStyle(e).visibility !== 'hidden' && e.offsetWidth > 0;
  return { cel: vis(o) ? o.dataset.cel || '' : '', live: vis(l), key: c._liveKey || '', cover: !!l && l.dataset.cover === '1', pose: l ? l.dataset.pose || '' : '', pat: !!c._rpat, tf: l ? getComputedStyle(l).transform : '', origin: l ? l.style.transformOrigin : '' };
}, HERO);
const keyOf = (p, id) => p.evaluate(id => id + '|idle' + ((GAME.catalog.idleOvr || {})[id] ? '|rest' : ''), id);
const match = (p, id, sel = HERO + ' canvas.ink-live', extra = {}) => p.locator(sel).evaluate(previewMatch, Object.assign({ id, rest: REST_FILES.includes(id) }, extra));

for (const [width, height] of SIZES) {
  test(`R15: Dojo at rest is the living inventory picture - source, motion, flip, shadow, cancelled stroke (${width})`, async ({ browser }) => {
    test.setTimeout(420_000); gameStyle('tusas');
    const p = await open(browser, width, height);
    try {
      for (const id of PICK) await test.step(width + ' ' + id, async () => {
        // 0) pasirinkus - pirmus 1,5 s kas kadrą: joks kadrų piešinys (c0, c2, s0) ir joks kitas gyvas modelis (rest/, meditate) neparodomas ir nepakeičiamas
        await api(p, { action: 'save', data: { species: id } });
        const first = await p.evaluate(([sel, id]) => new Promise(done => {
          const seen = { cel: new Set(), key: new Set(), pose: new Set() }, t0 = performance.now(), vis = e => !!e && getComputedStyle(e).visibility !== 'hidden' && e.offsetWidth > 0;
          Promise.resolve(DL.home()).catch(() => {});
          (function f() {
            const h = document.querySelector(sel), c = h && h.querySelector('canvas.ink-hero');
            if (c && c.dataset.ink === id) { const o = h.querySelector('canvas.ink-cel'), l = h.querySelector('canvas.ink-live'); if (vis(o)) seen.cel.add(o.dataset.cel || '?'); seen.key.add(c._liveKey || ''); if (vis(l)) seen.pose.add(l.dataset.pose || ''); }
            if (performance.now() - t0 < 1500) requestAnimationFrame(f); else done({ cel: [...seen.cel], key: [...seen.key], pose: [...seen.pose] });
          })();
        }), [HERO, id]);
        await expect(p.locator(HERO + ' canvas.ink-hero')).toHaveAttribute('data-ink', id);
        const key0 = await keyOf(p, id), df = id + ' first frames ' + JSON.stringify(first);
        expect(first.cel, 'no frame picture while it appears at rest: ' + df).toEqual([]);
        expect(first.key.every(k => k === '' || k === key0) && first.pose.every(x => x === 'idle'), 'only the inventory picture (no rest/ set, no seated pose) from the first frame: ' + df).toBe(true);
        // 1) pats kortelės piešinys, gyvas ir judantis (live: raktas be rest/, uždengia, juda, kontūras = peržiūra, ne buvęs poilsio piešinys, joks kadras)
        expect(await live(p, id, 'idle'), id + ': moves (WebGL here)').toBe('live');
        const key = await keyOf(p, id), v = await view(p), diag = id + ' ' + JSON.stringify(v);
        expect([v.cel, v.live, v.cover, v.key, v.pose], 'one living picture, no frame: ' + diag).toEqual(['', true, true, key, 'idle']);
        // 2) kryptis kaip kortelėje: į kairę piešti atverčiami apie pėdas (43 %), kiti - be atvertimo
        if (FLIPI.includes(id)) expect([v.tf, v.origin], 'mirrored about the feet like the card: ' + diag).toEqual(['matrix(-1, 0, 0, 1, 0, 0)', '43% 50%']);
        else expect(v.tf, 'faces right as drawn, like the card: ' + diag).toBe('none');
        // 3) šešėlis po kojomis lieka po gyvu sluoksniu (ramus piešinys po juo nepiešiamas - tik aplinka)
        // Manta's favourite jellyfish paints celebration hearts on this very canvas.
        // Sample the resting shadow once that temporary effect has cleared.
        await p.waitForFunction(sel => !document.querySelector(sel + ' canvas.ink-hero')._hearts, HERO, { timeout: 6500 });
        const sh = await p.evaluate(sel => { const h = document.querySelector(sel), c = h.querySelector('canvas.ink-hero'), b = GameArt.box(h), n = c.width, x = Math.round((b[0] + b[2]) / 2 * n), y = Math.round(.954 * n), d = c.getContext('2d').getImageData(x - 3, y - 1, 7, 3).data; let m = 0; for (let i = 3; i < d.length; i += 4) m = Math.max(m, d[i]); let body = 0; const all = c.getContext('2d').getImageData(0, 0, n, Math.round(n * .91)).data; for (let i = 3; i < all.length; i += 16) if (all[i] > 200) body++; return { shade: m, body, box: b }; }, HERO);
        expect(sh.shade, id + ' shadow under the feet ' + JSON.stringify(sh)).toBeGreaterThan(20);
        expect(sh.shade, id + ' a soft shadow, not a body ' + JSON.stringify(sh)).toBeLessThan(200);
        expect(sh.body, id + ' no second body under the living layer ' + JSON.stringify(sh)).toBeLessThan(8);
        // 4) glostymą nutraukia tikras būsenos keitimas - grįžta tas pats gyvas kortelės piešinys (ne kadras, ne sėdintis, ne kitas modelis)
        const cut = await p.evaluate(sel => new Promise(done => {
          const h = document.querySelector(sel), cv = h.querySelector('canvas.ink-hero'), fig = cv.closest('.dl-fig') || cv, pet = document.querySelector('.dl-home .dl-pet');
          if (!pet) return done({ error: 'no pet at home' });
          const r = GameArt.pat(h, pet), P = cv._rpat, cel = !!(P && P.cel), sit = !!(P && P.sit);
          setTimeout(() => { const o = h.querySelector('canvas.ink-cel'), seen = o && getComputedStyle(o).visibility !== 'hidden' ? o.dataset.cel || '' : ''; GameArt.state(fig, 'treniruote'); const gone = !cv._rpat; setTimeout(() => { GameArt.state(fig, ''); done({ r, cel, sit, seen, gone }); }, 300); }, 900);
        }), HERO);
        const dc = id + ' ' + JSON.stringify(cut);
        expect(cut.error, dc).toBeUndefined();
        expect([cut.r.end > 0, cut.sit, cut.gone], 'stroke starts standing and the state switch cancels it ' + dc).toEqual([true, false, true]);
        if (cut.cel) expect(cut.seen, 'strokes with its own standing frames ' + dc).toMatch(/^pet:c[0-4][abc]?$/);
        await expect.poll(() => view(p).then(x => [x.cel, x.live, x.cover, x.key, x.pat]), { message: id + ': the same living inventory picture after the cancelled stroke', timeout: 6000 }).toEqual(['', true, true, key, false]);
        const m1 = await match(p, id);
        expect(m1.master, id + ' after the cancelled stroke the picture is the inventory one ' + JSON.stringify(m1)).toBeGreaterThanOrEqual(.8);
        // 5) rankinis smūgis glostant - glostymas nutraukiamas, smūgis savo kadrais, po jo - vėl tas pats gyvas piešinys
        const hit = await p.evaluate(sel => new Promise(done => {
          const h = document.querySelector(sel), cv = h.querySelector('canvas.ink-hero'), pet = document.querySelector('.dl-home .dl-pet'), r = GameArt.pat(h, pet);
          setTimeout(() => { const a = GameArt.act(h, 'punch', { hold: 260 }), gone = !cv._rpat; setTimeout(() => { const o = h.querySelector('canvas.ink-cel'); done({ r, a, gone, seen: o && getComputedStyle(o).visibility !== 'hidden' ? o.dataset.cel || '' : '' }); }, Math.max(60, Math.round(a.hit || 0))); }, 700);
        }), HERO);
        expect([hit.r.end > 0, hit.gone], 'a strike cancels the stroke ' + id + ' ' + JSON.stringify(hit)).toEqual([true, true]);
        await expect.poll(() => view(p).then(x => [x.cel, x.live, x.key, x.pat]), { message: id + ': the living inventory picture again after the strike', timeout: 6000 }).toEqual(['', true, key, false]);
      });
      noJsErrors(p);
    } finally { await api(p, { action: 'state', state: '' }).catch(() => {}); await p.context().close(); }
  });

  test(`R15: animation off and no WebGL keep the inventory picture (${width})`, async ({ browser }) => {
    test.setTimeout(240_000); gameStyle('tusas');
    // Sumažinus judesį: gyvo sluoksnio ir kadro nėra, pačioje drobėje - kortelės piešinys (ne poilsio, ne sėdintis), atverstas kaip kortelėje
    const p = await open(browser, width, height, { reduced: true });
    try {
      for (const id of ['moth', 'weasel', 'kitsune9', 'phoenix', 'toad']) await test.step('reduced ' + width + ' ' + id, async () => {
        await as(p, id);
        await expect(p.locator(HERO + ' canvas.ink-live')).toHaveCount(0, { timeout: 10_000 });
        await expect.poll(() => view(p).then(v => v.cel), { message: id + ' no frame at rest' }).toBe('');
        await p.waitForFunction(([sel, id]) => {
          const h = document.querySelector(sel);
          return h?.querySelector('canvas.ink-hero')?.dataset.ink === id && !!GameArt.box(h);
        }, [HERO, id], { timeout: 10000 });
        const unit = await p.evaluate(([sel, id]) => { const b = GameArt.box(document.querySelector(sel)), r = GAME.catalog.roster[id]; return (b[2] - b[0]) / r[5][2] * r[4]; }, [HERO, id]);
        await expect.poll(async () => (await match(p, id, HERO + ' canvas.ink-hero', { unit, x: .43, y: .95, flip: FLIPI.includes(id) })).master, { message: id + ' reduced: the card picture itself', timeout: 8000 }).toBeGreaterThanOrEqual(.8);
        const m = await match(p, id, HERO + ' canvas.ink-hero', { unit, x: .43, y: .95, flip: FLIPI.includes(id) });
        if (m.rest !== null) expect(m.master, id + ' reduced: not the old rest drawing ' + JSON.stringify(m)).toBeGreaterThan(m.rest);
      });
      noJsErrors(p);
    } finally { await p.context().close(); }
    // Be WebGL: gyvas sluoksnis lieka su savo ramiu kadru (assets/Kxx-idle-still.webp) - tas pats kortelės piešinys, tik nejuda
    const q = await open(browser, width, height, { noGL: true });
    try {
      for (const id of ['moth', 'bison', 'kitsune9', 'manta']) await test.step('no WebGL ' + width + ' ' + id, async () => {
        await as(q, id);
        const c = q.locator(HERO + ' canvas.ink-live');
        await expect(c).toHaveCount(1, { timeout: 10_000 });
        await expect(c).toHaveAttribute('data-cover', '1', { timeout: 15_000 });
        const st = await q.locator(HERO + ' canvas.ink-hero').evaluate(async el => { const s = el._liveOff; return { mode: await s?.ready, error: s?.error || '', key: el._liveKey }; });
        expect([st.mode, st.error, st.key], id + ' no WebGL: static still of the same rig').toEqual(['static', 'WebGL unavailable', await keyOf(q, id)]);
        const m = await match(q, id);
        expect(m.master, id + ' no WebGL: the card picture itself ' + JSON.stringify(m)).toBeGreaterThanOrEqual(.9);
        if (id === 'moth') {
          const before = await c.evaluate(el => el.width);
          await q.setViewportSize(width === 375 ? { width: 1440, height: 900 } : { width: 375, height: 812 });
          await expect.poll(() => c.evaluate(el => el.width), { message: 'new canvas dimensions' }).not.toBe(before);
          await expect.poll(async () => (await match(q, id)).master, { message: 'after resize without WebGL the mantis is still visible' }).toBeGreaterThanOrEqual(.9);
          await q.setViewportSize({ width, height });
        }
      });
    } finally { await q.context().close(); }
  });
}

test('R15: inventory pictures are the living stills; K25 slim legs are in the game atlas, other frames kept', async ({ browser }) => {
  test.setTimeout(120_000);
  // a) 35 kovotojų inventoriaus piešinys = gyvo piešinio ramus kadras (tas pats failas); K20 kortelėje ir Dojo - pataisytas rinkinys (visi keturi failai)
  const src = fs.readFileSync(path.join(ROOT, 'public_html', 'app', 'game_roster.php'), 'utf8');
  const block = src.slice(src.indexOf('const GAME_ROSTER = ['), src.indexOf('];', src.indexOf('const GAME_ROSTER = [')));
  const keys = [...block.matchAll(/^\s*'([\w-]+)'\s*=>\s*\[/gm)].map(m => m[1]), retired = ['beetle'];
  const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'), bad = [];
  let n = 0;
  keys.forEach((k, i) => {
    if (retired.includes(k)) return; n++;
    const nr = 'K' + String(i + 1 >= 33 ? i + 2 : i + 1).padStart(2, '0'), a = path.join(INK, 'fighters', k + '-idle.webp'), b = path.join(INK, 'assets', nr + '-idle-still.webp');
    if (!fs.existsSync(a) || !fs.existsSync(b) || sha(a) !== sha(b)) bad.push(k + ' ' + nr);
  });
  expect(n, 'current fighters').toBe(35);
  expect(bad, 'inventory picture = living still').toEqual([]);
  for (const f of ['.json', '-body.webp', '-atlas.webp', '-still.webp']) expect(fs.existsSync(path.join(INK, 'rest', 'assets', 'K20-idle' + f)), 'K20 corrected set ' + f).toBe(true);

  // b) E0 ir A7 bei stovimi judesiai. Išsaugoti veidai, rankos, diržo ir kitų dalių inkarai, laikas.
  // Švarioje kopijoje (be .ai) originalo nėra - tada tikrinamas pats žaidimo atlasas: A7 su A3 inkarais ir A3 veidu, abu kadrai grojami, kojų plotis, piešinys
  const J = f => JSON.parse(fs.readFileSync(f, 'utf8'));
  const hasPrior = fs.existsSync(path.join(PRIOR, 'k25.json')) && fs.existsSync(path.join(PRIOR, 'k25.webp'));
  const now = J(path.join(INK, 'actions', 'k25.json')), old = hasPrior ? J(path.join(PRIOR, 'k25.json')) : null;
  const anchors = c => ({ head: c.head, hip: c.hip, belt: c.belt, hands: c.hands, rotate: c.rotate, planted: c.planted });
  expect(['E0', 'A3', 'A7'].filter(id => !now.cels[id]), 'E0, A3 and A7 are in the game atlas').toEqual([]);
  expect(['E0', 'A7'].filter(id => !now.timeline.some(s => s.id === id)), 'E0 and A7 are played by the timeline').toEqual([]);
  expect([now.cels.A7.id, anchors(now.cels.A7)], 'A7 carries the slim A3 with A3 anchors').toEqual(['A7', anchors(now.cels.A3)]);
  for (const f of ['k25.json', 'k25.webp']) if (fs.existsSync(path.join(PACK, f)))
    expect(sha(path.join(INK, 'actions', f)), 'actions/' + f + ' = the audited slim pack').toBe(sha(path.join(PACK, f)));
  expect(now.finish25.frames.slice().sort()).toEqual(PLANTED.slice().sort());
  for (const id of PLANTED) expect(now.timeline.some(s => s.id === id), id + ' is played').toBe(true);
  if (hasPrior) {
    expect(Object.keys(now.cels).sort(), 'same frame set').toEqual(Object.keys(old.cels).sort());
    const changed = Object.keys(old.cels).filter(id => JSON.stringify(now.cels[id]) !== JSON.stringify(old.cels[id]));
    // E0 vieta ir ribos gali likti tos pačios (keičiasi tik kojų pikseliai - tikrinama žemiau), A7 visada keičiasi (A3 inkarai)
    expect(changed.filter(id => id !== 'E0' && id !== 'A7' && !PLANTED.includes(id)), 'no unrelated atlas changes').toEqual([]);
    for (const id of PLANTED) expect(anchors(now.cels[id]), id + ' keeps the original anchors').toEqual(anchors(old.cels[id]));
    expect(changed, 'A7 is replaced').toContain('A7');
    expect([now.timeline, now.rows, now.settings], 'timeline (timing), strands and settings unchanged').toEqual([old.timeline, old.rows, old.settings]);
    expect(anchors(now.cels.E0), 'E0 keeps its anchors').toEqual(anchors(old.cels.E0));
    expect(anchors(now.cels.A7), 'A7 has the prior A3 anchors').toEqual(anchors(old.cels.A3));
    expect(now.size[0], 'atlas width').toBe(old.size[0]); expect(now.size[1], 'atlas height').toBeGreaterThanOrEqual(old.size[1]);
  } else console.log('K25: no kept original here (.ai) - checking the game atlas on its own');

  // Pikseliai: kojų plotis scenoje y = 459 - 69 … 459 - 49 (scena 848 × 512), veidas, kiti kadrai
  const p = await browser.newPage();
  try {
    const r = await p.evaluate(async ([a, b, nj, oj, planted]) => {
      const dec = async s => { const im = new Image(); im.src = 'data:image/webp;base64,' + s; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return { W: c.width, d: g.getImageData(0, 0, c.width, c.height).data }; };
      // be originalo (švari kopija): O = null, A7 veidas lyginamas su to paties atlaso A3
      const N = await dec(a), O = b ? await dec(b) : null;
      // vienam kadrui: kiekvienoje eilutėje du plačiausi nepermatomi ruožai (alfa > 100, ilgesni nei 2 px) - kojos; vidutinis vienos kojos plotis
      const legs = (I, c) => { const w = []; let rows = 0; for (let y = 390; y <= 410; y++) { const r = y - c.y; if (r < 0 || r >= c.h) continue; const runs = []; let s = -1; for (let i = 0; i <= c.w; i++) { const on = i < c.w && I.d[((c.v + r) * I.W + c.u + i) * 4 + 3] > 100; if (on && s < 0) s = i; else if (!on && s >= 0) { if (i - s > 2) runs.push(i - s); s = -1; } } runs.sort((p, q) => q - p).slice(0, 2).forEach(x => w.push(x)); rows++; } return { perLeg: w.length ? +(w.reduce((p, q) => p + q, 0) / w.length).toFixed(1) : 0, rows }; };
      // tas pats scenos stačiakampis dviejuose kadruose: vidutinis RGBA skirtumas ir kiek taškų skiriasi daugiau nei 40
      const same = (I, c, K, k, x0, y0, x1, y1) => { let s = 0, m = 0, big = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const inC = x >= c.x && x < c.x + c.w && y >= c.y && y < c.y + c.h, inK = x >= k.x && x < k.x + k.w && y >= k.y && y < k.y + k.h; for (let j = 0; j < 4; j++) { const p = inC ? I.d[((c.v + y - c.y) * I.W + c.u + x - c.x) * 4 + j] : 0, q = inK ? K.d[((k.v + y - k.y) * K.W + k.u + x - k.x) * 4 + j] : 0, e = Math.abs(p - q); s += e; m++; if (e > 40) big++; } } return { mean: +(s / Math.max(1, m)).toFixed(2), big: +(big / Math.max(1, m)).toFixed(4) }; };
      const ink = (I, c) => { let k = 0; for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) if (I.d[((c.v + y) * I.W + c.u + x) * 4 + 3] > 100) k++; return k; };
      const C = nj.cels, Q = oj ? oj.cels : null, drift = {};
      if (O) for (const id of Object.keys(Q)) if (id !== 'E0' && id !== 'A7') {
        const c = Q[id], end = planted.includes(id) ? 313 : c.y + c.h;
        drift[id] = same(N, C[id], O, c, c.x, c.y, c.x + c.w, end).mean;
      }
      const worst = O ? Object.entries(drift).sort((x, y) => y[1] - x[1])[0] : null;
      return {
        legs: Object.fromEntries(['E0', 'A7', ...planted].map(id => [id, [O ? legs(O, Q[id]) : null, legs(N, C[id])]])),
        face: { E0: O ? same(N, C.E0, O, Q.E0, 355, 95, 525, 190) : null, A7: O ? same(N, C.A7, O, Q.A3, 355, 95, 525, 215) : same(N, C.A7, N, C.A3, 355, 95, 525, 215) },
        ink: Object.fromEntries(['E0', 'A7', ...planted].map(id => [id, ink(N, C[id])])), worst
      };
    }, [fs.readFileSync(path.join(INK, 'actions', 'k25.webp')).toString('base64'), hasPrior ? fs.readFileSync(path.join(PRIOR, 'k25.webp')).toString('base64') : '', now, old, PLANTED]);
    const d = JSON.stringify(r);
    console.log('K25 atlas check', d);
    for (const [id, cap] of [['E0', 42], ['A7', 46], ...PLANTED.map(id => [id, 46])]) {
      const [was, is] = r.legs[id];
      expect(is.rows === 21 && (!was || was.rows === 21), id + ' legs measured on all 21 rows ' + d).toBe(true);
      expect(is.perLeg, id + ' slim legs in the game atlas (target E0 ~36, A7 ~39) ' + d).toBeLessThanOrEqual(cap);
      // kojos yra (ne ištrintos) - tikrinama ir švarioje kopijoje
      expect(is.perLeg, id + ' the legs are still there ' + d).toBeGreaterThan(20);
      if (was) expect(is.perLeg, id + ' clearly slimmer than the prior chunky legs ' + d).toBeLessThanOrEqual(was.perLeg * .8);
      expect(r.ink[id], id + ' the slim frame is painted ' + d).toBeGreaterThan(8000);
    }
    if (r.face.E0) expect(r.face.E0.mean < 3 && r.face.E0.big < .01, 'E0 face, jaw, muzzle and hair roots unchanged ' + d).toBe(true);
    expect(r.face.A7.mean < 3 && r.face.A7.big < .01, 'A7 face = the A3 face it comes from ' + d).toBe(true);
    if (r.worst) expect(r.worst[1], 'upper bodies and all other frames keep their pixels (re-encoding noise only) ' + d).toBeLessThan(2.5);
  } finally { await p.close(); }
});
