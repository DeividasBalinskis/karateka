// v2.25 Dojo: kovotojas niekur neina ir nesisuka. K25 (vėjo drakonas) - savo grotuve, visose temose; veiklos įsijungia ir antru paspaudimu išsijungia (išsaugoma serveryje);
// plačiame ekrane 14 vietų (places-v225) miega ant nupieštos lovos, medituoja ant pagalvėlės (trumpai išnyksta ir atsiranda), telefone - vietoje; gyvūnėlis lieka vietoje;
// glostymas, Kata telefone, skrynia ir veidrodis, 💡 Dojo paslėptas. Pagal .ai/anim/roster/SiteQA/07zzk-dojo-stationary.spec.js. Veikla ir tema pabaigoje grąžinamos
const { test, expect } = require('@playwright/test');
const { login, gameStyle, noJsErrors, sql, BASE_URL } = require('./helpers');
const { live, spy, played } = require('./dojo-live');
const fs = require('node:fs'), path = require('node:path');
const PLACES_DIR = path.join(__dirname, '..', '..', 'public_html', 'img', 'zaidimas', 'ink-shadow', 'places-v225');

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
const ADMIN = 'info@karateka.lt', hero = '.dl-home .dl-hero canvas.ink-k25', pet = '.dl-home .dl-pet canvas.ink-pet';
const themes = 'light dark dojo nature dunes volcano mountains winter autumn space sea aurora sakura'.split(' ');
const POSE = { meditacija: 'meditate', miegas: 'sleep', treniruote: 'train' };

async function prepare(p) {
  await p.goto('dojo.php');
  await p.waitForFunction(() => window.DL && DL.hero() && document.querySelector('.dl-home'));
  for (const data of [{ action: 'test', reset: 1 }, { action: 'gt', data: { start: 'kitsune' } }, { action: 'gt', data: { tut: 'dojo' } }, { action: 'test', all_items: 1 },
    { action: 'save', data: { species: 'shark' } }, { action: 'gt', data: { buddy: 'jellyfish' } }, { action: 'state', state: '' }]) {
    expect(await p.evaluate(async d => !!(await DL.api(d)).ok, data), data.action).toBe(true);
  }
  await p.goto('dojo.php');
  await expect(p.locator('.dl-hero canvas.ink-hero')).toHaveAttribute('data-ink', 'shark');
  await expect(p.locator(pet)).toHaveAttribute('data-pet-pic', 'jellyfish');
  await live(p, 'shark', 'idle');   // K25 grotuvas: juda, groja „idle“, be antro piešinio
  await expect(p.locator(hero)).toHaveCSS('pointer-events', 'none');
}

// The transparent edges of the canvas may extend off screen. Measure only painted ink.
function inspect(el) {
  const box = el.getBoundingClientRect(), bounds = [0, 0, innerWidth, innerHeight];
  for (let a = el; a; a = a.parentElement) {
    const s = getComputedStyle(a);
    if (+s.opacity < .1 || s.visibility === 'hidden') return { hidden: true };
    if (a === el) continue;
    const r = a.getBoundingClientRect();
    for (const [k, o, start, end] of [[0, s.overflowX, r.left, r.right], [1, s.overflowY, r.top, r.bottom]]) if (o !== 'visible') { bounds[k] = Math.max(bounds[k], start); bounds[k + 2] = Math.min(bounds[k + 2], end); }
  }
  const w = 224, h = 160, c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d'); ctx.drawImage(el, 0, 0, w, h);
  const a = ctx.getImageData(0, 0, w, h).data; let left = w, top = h, right = -1, bottom = -1, count = 0, edge = 0, clipped = 0, signature = 0;
  for (let i = 3; i < a.length; i += 4) if (a[i] > 80) {
    const x = (i >> 2) % w, y = Math.floor((i >> 2) / w); left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x); bottom = Math.max(bottom, y); count++;
    if (!x || x === w - 1 || !y || y === h - 1) edge++;
    const px = box.x + (x + .5) * box.width / w, py = box.y + (y + .5) * box.height / h; if (px < bounds[0] - 1 || px > bounds[2] + 1 || py < bounds[1] - 1 || py > bounds[3] + 1) clipped++;
    signature = (signature * 31 + a[i - 2] + i) | 0;
  }
  return { count, clipped, edge, height: bottom - top + 1, width: right - left + 1, signature, overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth) };
}
async function frame(p, label, info, save = false) {
  const el = p.locator(hero); await expect(el).toBeVisible();
  const f = await el.evaluate(inspect), diag = label + ' ' + JSON.stringify(f);
  expect(f.count, diag).toBeGreaterThan(220); expect(f.edge, diag).toBeLessThan(3); expect(f.clipped, diag).toBeLessThan(3); expect(f.overflow, diag).toBeLessThanOrEqual(1);
  if (save && process.env.DOJO_FRAMES === '1') for (const [name, selector] of [['hero', hero], ['pet', pet]]) {   // tik permatomos žaidimo drobės, be paskyros duomenų
    const png = await p.locator(selector).evaluate(c => c.toDataURL('image/png').split(',')[1]); fs.writeFileSync(info.outputPath(label + '-' + name + '.png'), Buffer.from(png, 'base64'));
  }
  return f;
}
async function theme(p, key) {
  if (await p.evaluate(() => document.body.dataset.theme) !== key) await p.locator('.theme-pick .tp-sw[data-theme-id="' + key + '"]').first().evaluate(b => b.click());
  await p.waitForFunction(t => document.body.dataset.theme === t && GameArt.gyva()?.me === t, key, { timeout: 6000 });
  await p.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true)))));
}
async function themeCheck(p, width, info) {
  // v2.25: įkeltos visos 14 vietų - 13 temų ir antroji gamtos (14 „Visterijų sodas“); fonas - tas pats failas, kurį rodo Vietos
  // R11: po jų - 15 „Ūdros vingis“ (gamta) ir 16 „Mėnulio ketera“ (kosmosas), tiksliai tos, kurių platus failas įkeltas (kitaip sąraše jų nėra)
  const list = await p.evaluate(() => (GAME.catalog.places225 || []).map(q => q[0] + ':' + q[1] + ':' + q[3]));
  const r11 = [['15', 'nature'], ['16', 'space']].filter(([id]) => fs.existsSync(path.join(PLACES_DIR, id + '.webp'))).map(([id, th]) => id + ':' + th + ':1');
  expect(list, 'all 14 places-v225 files are installed').toEqual(['01:autumn:0', '02:nature:0', '03:sea:0', '04:dark:0', '05:light:0', '06:volcano:0', '07:mountains:0', '08:dunes:0', '09:sakura:0', '10:winter:0', '11:dojo:0', '12:aurora:0', '13:space:0', '14:nature:1'].concat(r11));
  // Stačias ekranas (375 x 812) - NN-m.webp be baldų (nei skrynios, nei lovos, nei pagalvėlės); gulsčias - NN.webp su jais
  // R8: visos 14 vietų - gilūs piešiniai (app/themes.php)
  const sfx = width === 375 ? '-m' : '', pic = id => 'places-v225/deep/' + id + sfx + '.webp', now = () => p.evaluate(() => { const m = GameArt.kadras.me; return { id: m.v225, f: getComputedStyle(document.body).getPropertyValue('--fonas'), furniture: !!(m.chest || m.bed || m.med), fit: !!m.fit }; });
  for (const key of width === 375 ? themes : ['light', 'sakura']) await test.step(width + ' ' + key, async () => {
    await theme(p, key); await frame(p, width + '-' + key, info, key === 'sakura' || key === 'light');
    const n = await now(), diag = key + ' ' + JSON.stringify(n);
    expect(n.id, 'its own place: ' + diag).toBe(PLACE_ID[key]); expect(n.f, 'its own picture: ' + diag).toContain(pic(PLACE_ID[key]));
    expect(n.furniture, (sfx ? 'no painted furniture on a tall screen: ' : 'painted furniture on a wide screen: ') + diag).toBe(!sfx); if (sfx) expect(n.fit, diag).toBe(false);
  });
  await test.step(width + ' nature 14', async () => {   // antroji vieta - tik šiame įrenginyje (html[data-vieta]); scena persitvarko be perkrovimo
    await theme(p, 'nature'); await p.evaluate(() => { document.documentElement.dataset.vieta = '14'; });
    await expect.poll(async () => { const n = await now(); return n.id + ' ' + n.f.includes(pic('14')); }).toBe('14 true');
    await frame(p, width + '-nature-14', info);
    await p.evaluate(() => { delete document.documentElement.dataset.vieta; }); await expect.poll(async () => { const n = await now(); return n.id + ' ' + n.f.includes(pic('02')); }).toBe('02 true');
  });
}
// Temos vieta (app/themes.php PLACES_V225): buvę raktai (pvz. sakura) dabar - numeriai
const PLACE_ID = { autumn: '01', nature: '02', sea: '03', dark: '04', light: '05', volcano: '06', mountains: '07', dunes: '08', sakura: '09', winter: '10', dojo: '11', aurora: '12', space: '13' };
/** Kur stovi kovotojas ir gyvūnėlis, ar kovotojas pastatytas ant lovos ar pagalvės, ar drobės pasislinko (ėjimas) ir kur žiūri */
const where = p => p.evaluate(() => {
  const r = e => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; }, h = document.querySelector('.dl-hero'), c = h.querySelector('canvas.ink-hero'), k = h.querySelector('canvas.ink-k25'), s = k && window.__k25seen && window.__k25seen.get(k);
  return { pet: r(document.querySelector('.dl-pet')), hero: r(h), spot: h.dataset.spot || '', tr: h.style.translate || '', hop: h.classList.contains('dl-hop'), walk: (c.style.translate || '') + (k ? k.style.translate || '' : ''), face: s ? s.facing : 0, bed: !!(s && s.bed) };
});
const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= 1);
const stateOf = hid => sql(`SELECT IFNULL(JSON_UNQUOTE(JSON_EXTRACT(home, '$.state')), '') FROM game_heroes WHERE id = ${hid}`);

async function states(p, info, mobile, hid) {
  const width = p.viewportSize().width, wide = width >= 1100, press = l => mobile ? l.tap() : l.click(), state = k => p.locator('.dl-st [data-state="' + k + '"]');
  await theme(p, 'autumn');   // v2.25 vieta 01 „Rudens tyla Vilniuje“: nupiešta lova, pagalvėlė ir skrynia
  await p.waitForTimeout(1200); const idle = await frame(p, width + '-idle', info), home = await where(p);
  expect(home.spot + home.tr, 'idle: in its own place').toBe(''); expect(home.walk, 'idle: no step').toBe('');
  for (const k of ['meditacija', 'miegas', 'treniruote']) {
    await press(state(k)); await expect(state(k)).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => stateOf(hid), { message: k + ' is saved on the server' }).toBe(k);
    await p.waitForFunction(k => { const c = document.querySelector('.dl-hero .ink-hero'); return c?._st === k && performance.now() - c._st0 > 1000; }, k, { timeout: 5000 });
    await live(p, 'shark', POSE[k]);
    const spot = wide && k !== 'treniruote' ? (k === 'miegas' ? 'bed' : 'cushion') : '';
    await expect.poll(async () => { const w = await where(p); return w.spot + '|' + !!w.tr; }, { message: k + ': ' + (spot || 'stays in place') }).toBe(spot + '|' + !!spot);
    await p.waitForTimeout(600);   // išnyksta ir atsiranda (.46 s)
    const w = await where(p), diag = k + ' ' + JSON.stringify([home, w]);
    expect(near(w.pet, home.pet), 'the pet stays in place: ' + diag).toBe(true);
    expect(w.walk, 'no step, no slide: ' + diag).toBe('');
    if (spot) { expect(w.hop, 'fades out and back: ' + diag).toBe(true); expect(Math.abs(w.hero[0] + w.hero[2] / 2 - home.hero[0] - home.hero[2] / 2), 'placed on the drawn ' + spot + ': ' + diag).toBeGreaterThan(40); }
    else expect(near(w.hero, home.hero), 'the fighter stays where he stood: ' + diag).toBe(true);
    expect(w.face, 'never turns (only lies head left on a drawn bed): ' + diag).toBe(spot === 'bed' ? -1 : 1); expect(w.bed, diag).toBe(spot === 'bed');
    const f = await frame(p, width + '-' + k, info, true); if (k !== 'treniruote') expect(f.height, k + ' seated or lying').toBeLessThan(idle.height);
    await expect(state(k)).toHaveAttribute('aria-pressed', 'true');
  }
  await press(state('treniruote')); await expect(state('treniruote')).toHaveAttribute('aria-pressed', 'false');
  await p.waitForFunction(() => !document.querySelector('.dl-hero .ink-hero')._st); await expect.poll(() => stateOf(hid), { message: 'off is saved too' }).toBe('');
  await expect.poll(async () => near((await where(p)).hero, home.hero), { message: 'back in its own place' }).toBe(true);
  if (wide) {   // v2.25: ir kitose vietose (sakura - 09 „Vyšnių pakrantė“) medituoja ant savo nupieštos pagalvėlės, niekas neišlenda; be vietos failo - savo vietoje
    await theme(p, 'sakura'); await p.waitForTimeout(800); const s0 = await where(p), drawn = await p.evaluate(() => (GAME.catalog.places225 || []).some(q => q[1] === 'sakura'));
    await press(state('meditacija')); await expect(state('meditacija')).toHaveAttribute('aria-pressed', 'true'); await p.waitForTimeout(1200);
    const s1 = await where(p), diag = JSON.stringify([s0, s1]);
    expect(s1.spot, 'sakura: ' + (drawn ? 'on its drawn cushion' : 'no drawn cushion without the place file') + ' ' + diag).toBe(drawn ? 'cushion' : '');
    expect(near(s1.pet, s0.pet), 'the pet stays in place: ' + diag).toBe(true); if (!drawn) expect(near(s1.hero, s0.hero), diag).toBe(true);
    await frame(p, width + '-sakura-meditacija', info);
    await press(state('meditacija')); await expect(state('meditacija')).toHaveAttribute('aria-pressed', 'false'); await expect.poll(() => stateOf(hid)).toBe('');
  }

  // Glostymas: K25 atsisėda ir glosto vietoje, virš gyvūnėlio - širdelės
  const before = await p.locator(pet).evaluate(heartPixels);
  await press(p.locator('.dl-pet [data-me="pet"]'));
  await p.waitForFunction(() => !!document.querySelector('.dl-hero .ink-hero')?._rpat, null, { timeout: 3500 });
  await expect.poll(async () => (await played(p))?.state, { message: 'K25 plays the stroke' }).toBe('pet');
  await expect.poll(() => p.locator(pet).evaluate(heartPixels), { message: 'New red heart pixels above the jellyfish', timeout: 3300, intervals: [120] }).toBeGreaterThan(before + 1);
  const stroke = await frame(p, width + '-pet', info, true); expect(stroke.height, 'K25 stoops to pet').toBeLessThan(idle.height);
  expect((await where(p)).walk, 'strokes without a step').toBe('');
  await p.waitForFunction(() => !document.querySelector('.dl-hero .ink-hero')._rpat, null, { timeout: 4500 });
  expect((await frame(p, width + '-back', info)).height).toBeGreaterThan(stroke.height);
}
function heartPixels(cv) {
  const d = cv.getContext('2d').getImageData(0, 0, cv.width, Math.ceil(cv.height * .7)).data, colors = [[212, 35, 43], [238, 106, 77], [200, 51, 95]]; let count = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 160 && d[i] > 180 && colors.some(([r, g, b]) => Math.abs(d[i] - r) + Math.abs(d[i + 1] - g) + Math.abs(d[i + 2] - b) < 12)) count++;
  return count;
}
async function kata(p, info) {
  const open = async () => { await p.locator('.dl-home .dl-play').tap(); await p.locator('[data-game="kata"]').tap(); await expect(p.locator('.kt-kata .ktk-go')).toBeVisible(); };
  await open();
  // Observe only the same badge order a child can see. No reading internal sequence or fake clock.
  const observed = await p.evaluateHandle(() => {
    const seen = [], board = document.querySelector('.ktk-board');
    const observer = new MutationObserver(() => { const tile = board.querySelector('.ktk-tile.is-lit'); if (!tile || Number(tile.querySelector('.ktk-num').textContent) !== seen.length + 1) return; seen.push(tile.dataset.ktk); if (seen.length === 2) observer.disconnect(); });
    observer.observe(board, { subtree: true, attributes: true, childList: true }); return seen;
  });
  await p.locator('.kt-kata .ktk-go').tap();
  await expect(p.locator('.kt-kata:not(.is-busy) .ktk-tile')).toHaveCount(4, { timeout: 8000 });
  const seq = await observed.jsonValue(); await observed.dispose();
  expect(seq).toHaveLength(2); expect(new Set(seq).size).toBe(2);
  if (process.env.DOJO_FRAMES === '1') await p.locator('.ktk-board').screenshot({ path: info.outputPath('kata-board.png') });
  for (const key of seq) await p.locator('.kt-kata [data-ktk="' + key + '"]').tap();
  await expect(p.locator('.ktk-best')).toHaveText(/\b2$/); await expect(p.locator('.ktk-len')).toHaveText(/\b3$/);
  await p.keyboard.press('Escape'); await expect(p.locator('.kt-kata')).toHaveCount(0);
  await open(); await p.locator('.ktk-x').tap(); await expect(p.locator('.kt-kata')).toHaveCount(0);
  await frame(p, '375-after-kata', info);
}

for (const [width, height] of [[375, 812], [1440, 900]]) {
  test('Dojo stationary ' + width + ' · K25, themes, bed and cushion, pet' + (width === 375 ? ' + touch Kata' : ''), async ({ browser }, info) => {
    test.setTimeout(240_000);
    const mobile = width === 375; gameStyle('tusas');
    const was = sql(`SELECT IFNULL(theme, '') FROM accounts WHERE email = '${ADMIN}'`), loginPage = await login(browser, ADMIN, width, height);
    let ctx, p, hid;
    try {
      // login() does not set touch capability. Reuse its ephemeral test login in memory only.
      ctx = await browser.newContext({ baseURL: BASE_URL, viewport: { width, height }, hasTouch: mobile, isMobile: mobile, storageState: await loginPage.context().storageState(), reducedMotion: 'no-preference' });
      p = await ctx.newPage(); p.jsErrors = []; p.on('pageerror', err => p.jsErrors.push(err.message));
      await p.addLocatorHandler(p.locator('#celebrate'), async () => p.locator('#celebrate button').first().click(), { noWaitAfter: true });
      if (mobile) expect(await p.evaluate(() => navigator.maxTouchPoints)).toBeGreaterThan(0);
      await p.goto('dojo.php'); await p.waitForFunction(() => window.DL && DL.hero());
      test.skip(!await p.evaluate(() => !!(window.GAME?.catalog?.k25 && window.KaratekaK25)), 'K25 player files are not installed here');
      hid = await p.evaluate(() => DL.hero().id);
      await prepare(p); await spy(p);
      // Skrynia - „Inventorius“, veidrodis - kovotojai; 💡 Dojo nerodomas
      await expect(p.locator('.dl-chest')).toHaveAttribute('aria-label', 'Inventorius'); await expect(p.locator('.dl-chest .lb')).toHaveText('Inventorius'); await expect(p.locator('.dl-mirror')).toBeVisible();
      await expect(p.locator('#fbFab'), 'no feedback button in the Dojo').toBeHidden();
      await themeCheck(p, width, info);
      await states(p, info, mobile, hid);
      if (mobile) await kata(p, info);
      await p.goto('naujienos.php'); await expect(p.locator('#fbFab'), 'the feedback button stays on other pages').toBeVisible();
      // Naujienose - tos pačios temos vieta (stačiame ekrane - NN-m.webp) ir tas pats lėtas slinkimas (apačios atsarga)
      // R8: atsarga - tikras gilaus piešinio aukštis žemiau lango apačios (ta pati kamera: --sc-y + --sc-h * --gylis - lango aukštis), ne senasis padding
      const news = await p.evaluate(() => { const b = document.body, cs = getComputedStyle(b), n = k => parseFloat(cs.getPropertyValue(k)) || 0;
        return { th: b.dataset.theme, f: cs.getPropertyValue('--fonas'), scena: b.classList.contains('scena'), room: Math.floor(n('--sc-y') + n('--sc-h') * (n('--gylis') || 1) - innerHeight), slide: b.classList.contains('fono-slinktis') }; });
      expect(news.slide && news.scena && news.f.includes('places-v225/deep/' + PLACE_ID[news.th] + (mobile ? '-m' : '') + '.webp') && news.room > 0, 'news: same place picture, slow scroll kept ' + JSON.stringify(news)).toBe(true);
      noJsErrors(loginPage, p);
    } finally {
      if (p && !p.isClosed()) await p.goto('dojo.php').then(() => p.evaluate(() => DL.api({ action: 'state', state: '' }))).catch(() => {});
      if (hid) sql(`UPDATE game_heroes SET home = JSON_SET(home, '$.state', '') WHERE id = ${hid} AND JSON_VALID(home)`);
      sql(`UPDATE accounts SET theme = ${was ? `'${was.replace(/'/g, "''")}'` : 'NULL'} WHERE email = '${ADMIN}'`);
      if (ctx) await ctx.close(); await loginPage.context().close();
    }
  });
}
