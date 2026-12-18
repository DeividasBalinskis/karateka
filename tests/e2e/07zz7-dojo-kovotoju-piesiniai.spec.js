// Dojo kovotojų piešiniai: iškerpa originalus, parodo juos akims ir patikrina, kas guli svetainėje.
// Originalai (.ai/pictures): fighter-<raktas>.png - kova (8 pozos), fighter-<raktas>-life.png - viršuje medituoja, miega, du žingsniai, apačioje iš priekio, tiesia ranką, klūpo, glosto.
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');
const { sql, login, check, gameStyle, noJsErrors } = require('./helpers');

const ROOT = path.join(__dirname, '..', '..'), SRC = path.join(ROOT, '.ai', 'pictures'), OUT = path.join(ROOT, 'public_html', 'img', 'zaidimas', 'veikejai'), SHOTS = path.join(ROOT, '.ai', 'shots'), CUT = path.join(ROOT, 'tools', 'zaidimo-stilius', 'kirpti-narsykleje.js'), LOG = path.join(ROOT, '.ai', 'jobs', 'kirpimas-kovotojai.json');
// Perkerpama tik pasikeitus ar pervadinus originalą: patvirtinti piešiniai, pataisius kirptuvą, lieka tokie patys.
// raktas: src - kitaip vadinamas originalas (<src>.png ir <src>-life.png); tall - ragai ar ausys suvalgo ūgį, todėl piešinys stambesnis; life - kiek mažesnis gyvenimo lapas (be jo - randama pagal galvą); done - jau patvirtintas, neperkerpamas
const FIGHTERS = { kitsune: { life: .92, done: 1 }, swolf: {}, scat: { src: 'tiger-final' }, ghost: {}, tree: { tall: 1.08 }, shark: { tall: 1.07 }, moonwolf: { tall: 1.07 }, lava: { tall: 1.07 }, stone: {}, turtle: {}, frog: {}, deer: { tall: 1.08 }, wdragon: { tall: 1.08 },
  ram: { tall: 1.04 }, weasel: { tall: 1.06 }, crane: {}, oni: {}, phoenix: {}, moth: { tall: 1.04 }, kitsune9: { tall: 1.04 }, gdragon: { tall: 1.08 }, kangaroo: { tall: 1.06 }, hedgehog: {} };
const b64 = f => 'data:image/png;base64,' + fs.readFileSync(path.join(SRC, f + '.png')).toString('base64');
const put = (name, data) => fs.writeFileSync(path.join(OUT, name + '.webp'), Buffer.from(data.split(',')[1], 'base64'));

test('Cut the originals', async ({ browser }) => {
  test.setTimeout(900_000);
  const log = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG)) : {}, from = k => FIGHTERS[k].src || 'fighter-' + k, when = f => fs.statSync(f).mtimeMs;
  const todo = Object.keys(FIGHTERS).filter(k => { const n = from(k), a = path.join(SRC, n + '.png'), b = path.join(SRC, n + '-life.png'), o = path.join(OUT, k + '-g.webp'); return fs.existsSync(a) && fs.existsSync(b) && !(fs.existsSync(o) && (FIGHTERS[k].done || ((log[k] || {}).from || 'fighter-' + k) === n && when(o) > Math.max(when(a), when(b)))); });
  test.skip(!todo.length, 'already cut or no originals here'); console.log('cutting: ' + todo.join(', '));
  const line = todo.slice(), failed = [];
  await Promise.all([0, 1, 2, 3].map(async () => {
    const page = await (await browser.newContext()).newPage(); await page.goto('about:blank'); await page.addScriptTag({ path: CUT });
    while (line.length) {
      const k = line.shift(), s = FIGHTERS[k], n = from(k), life = b64(n + '-life');
      try {
        const r = await page.evaluate(o => KIRPTI.fighter(o), { tall: s.tall, plain: !['tree', 'moth', 'ram', 'shark', 'turtle'].includes(k), sheets: [{ name: '', src: b64(n), cells: [0, 1, 2, 3, 4, 5, 6, 7] }, { name: '-r', src: life, cells: [0, 1, 2, 3], k: s.life, lie: [1] }, { name: '-g', src: life, cells: [4, 5, 6, 7], k: s.life }] });
        for (const m in r.res) { put(k + m, r.res[m][0]); put(k + m + '-d', r.res[m][1]); } log[k] = Object.assign(r.meta, { from: n });
      } catch (e) { failed.push(k + ': ' + String(e).slice(0, 300)); }
    }
    await page.context().close();
  }));
  if (fs.existsSync(path.dirname(LOG))) fs.writeFileSync(LOG, JSON.stringify(log)); check('every sheet was cut', !failed.length, failed.join(' | ')); expect(failed.length).toBe(0);
});

/** Lapai akims: visos 16 pozų su nudažytu diržu - ar niekas nenukirpta, ar nelikę kaimyno dalių ir žalio krašto */
test('Contact sheets', async ({ page }) => {
  test.skip(!fs.existsSync(SHOTS), 'only for looking'); test.setTimeout(240_000); const keys = [...Object.keys(FIGHTERS), 'icedragon', 'icepanda'].filter(k => fs.existsSync(path.join(OUT, k + '-g.webp'))); await page.goto('about:blank');
  const pic = f => 'data:image/webp;base64,' + fs.readFileSync(path.join(OUT, f + '.webp')).toString('base64'), draw = (list, cols, S, only, crop) => page.evaluate(async ([list, cols, S, only, crop]) => {
    const [u, v, z] = crop || [0, 0, 1];
    const load = async u => { const i = new Image(); i.src = u; await i.decode(); return i; }, per = only ? 1 : 16, rows = Math.ceil(list.length * per / cols), o = document.createElement('canvas'), x = o.getContext('2d'); o.width = cols * S; o.height = rows * S; const g = x.createLinearGradient(0, 0, o.width, 0); g.addColorStop(0, '#3D4E86'); g.addColorStop(.5, '#A98BB8'); g.addColorStop(1, '#E9C3A6'); x.fillStyle = g; x.fillRect(0, 0, o.width, o.height); x.imageSmoothingQuality = 'high';
    for (let q = 0; q < list.length; q++) {
      const [k, sheets] = list[q]; let n = 0;
      for (const [a, d, cells] of sheets) {
        const A = await load(a), D = await load(d), w = A.naturalWidth / 4, t = document.createElement('canvas'); t.width = A.naturalWidth; t.height = A.naturalHeight; const y = t.getContext('2d'); y.drawImage(D, 0, 0); y.globalCompositeOperation = 'multiply'; y.fillStyle = ['#2E7D4F', '#2C73AE', '#E08A1E', '#6B3FA0'][q % 4]; y.fillRect(0, 0, t.width, t.height); y.globalCompositeOperation = 'destination-in'; y.drawImage(D, 0, 0);
        for (let i = 0; i < (only ? 1 : cells); i++, n++) { const at = q * per + n, X = at % cols * S, Y = Math.floor(at / cols) * S; for (const p of [A, t]) x.drawImage(p, (i % 4 + u) * w, ((i >> 2) + v) * w, w * z, w * z, X, Y, S, S); } if (only) break;
      }
      x.font = 'bold 15px sans-serif'; x.fillStyle = '#FFFFFF'; x.fillText(k, (q * per) % cols * S + 6, Math.floor(q * per / cols) * S + 16);
    }
    return o.toDataURL('image/png');
  }, [list, cols, S, only, crop]);
  const data = keys.map(k => [k, [['', 8], ['-r', 4], ['-g', 4]].map(([s, n]) => [pic(k + s), pic(k + s + '-d'), n])]), save = (n, u) => fs.writeFileSync(path.join(SHOTS, n + '.png'), Buffer.from(u.split(',')[1], 'base64'));
  for (let i = 0; i < data.length; i += 4) save('kovotojai_' + (i / 4 + 1), await draw(data.slice(i, i + 4), 8, 200, false));
  for (let i = 0; i < data.length; i += 12) save('kovotojai_dirzai_' + (i / 12 + 1), await draw(data.slice(i, i + 12), 16, 118, false, [.22, .44, .46]));   // diržai iš arti
  save('kovotojai_visi', await draw(data, 7, 270, true)); expect(keys.length).toBeGreaterThan(2);
});

/** Naujausi kovotojai yra tik tušo sąraše (GAME_INK). Iki 2026-12-16 dovanoje gautas toks kovotojas dingdavo: dėžė atidaryta, o kolekcijoje jo nėra */
test('a fighter from a gift stays in the collection, can be chosen, and the book counts him', async ({ browser }) => {
  gameStyle('tusas');
  sql("INSERT INTO site_settings (name, value) VALUES ('game_access', 'all') ON DUPLICATE KEY UPDATE value = 'all'");
  // An administrator already owns the full roster and cannot catch a broken gift grant.
  const p = await login(browser, 'jaunuolis@karateka.test', 1280, 800), api = d => p.evaluate(d => DL.api(d), d);
  const open = async () => {
    await p.goto('dojo.php'); await p.waitForFunction(() => window.DL && DL.hero && DL.hero());
    if (await p.evaluate(() => !GameArt.inkId(DL.hero().species))) {
      await p.click('[data-start="kitsune"]'); await p.click('[data-startok]');
      await expect(p.locator('.dl-over')).toBeHidden();
    }
  };
  await open(); await api({ action: 'gt', data: { tut: 'dojo' } });
  const was = await p.evaluate(() => ({ id: DL.hero().id, sp: DL.hero().species }));
  const clean = () => sql(`DELETE FROM game_boxes WHERE hero_id = ${was.id} AND reason LIKE 'ch:99%'`);
  clean();
  try {
    await open();
    const before = await p.evaluate(() => DL.hero().chars);
    const keys = ['kangaroo', 'manta', 'medusa', 'narwhal', 'quetzal', 'gorilla', 'bison', 'icedragon'].filter(k => !before.includes(k)).slice(0, 4);
    expect(keys).toHaveLength(4);
    await api({ action: 'save', data: { species: keys[0] } });
    await open();
    expect(await p.evaluate(() => DL.hero().species)).toBe(was.sp);
    keys.forEach((k, i) => sql(`INSERT INTO game_boxes (hero_id, reason, title, item_key, opened_at) VALUES (${was.id}, 'ch:99${i}', 'Bandymas', 'ch_${k}', NOW())`));
    await open();
    const own = await p.evaluate(() => DL.hero().chars);
    expect([...own].sort()).toEqual([...before, ...keys].sort());
    await api({ action: 'save', data: { species: keys[0] } });
    await open();
    expect(await p.evaluate(() => DL.hero().species)).toBe(keys[0]);
    const book = await p.evaluate(() => {
      const c = GAME.catalog, ids = Object.keys(c.ink);
      return { ids, roster: Object.keys(c.roster), retired: c.retired || {}, full: Object.keys(c.inkFull), names: ids.map(k => c.chars[k].n), total: DL.C.book.chars };
    });
    // 2026-12-18: K10 Vabalas išimtas - 35 kovotojai. Jo matai lieka (rosterio eilė duoda K numerius), išsaugotas pasirinkimas rodomas kaip Kitsunė
    expect(book.total).toBe(35);
    expect(book.ids).toHaveLength(35);
    expect(book.ids).not.toContain('beetle');
    expect(book.retired).toEqual({ beetle: 'kitsune' });
    expect(new Set(book.names).size).toBe(35);
    expect(book.roster.filter(k => !book.retired[k]).sort()).toEqual(book.ids.sort());
    expect(book.full).toHaveLength(25); // original multiframe sheets, tested separately below
    for (const id of book.ids) for (const pose of ['idle', 'meditate']) {
      const file = path.join(OUT, '..', 'ink-shadow', 'fighters', id + '-' + pose + '.webp');
      expect(fs.statSync(file).size).toBeGreaterThan(0);
    }
    await p.click('.dl-mirror');
    await expect(p.locator('.iv-t [data-s="chars"] small')).toHaveText(own.filter(k => book.ids.includes(k)).length + ' / 35');
    await expect(p.locator('.iv-r [data-pick]')).toHaveCount(35);
    await expect(p.locator('.iv-r .mys')).toHaveCount(0);
    if (fs.existsSync(SHOTS)) await p.screenshot({ path: path.join(SHOTS, 'knyga_kovotojai_1280.png') });
  } finally {
    await api({ action: 'save', data: { species: was.sp } });
    clean(); await p.context().close();
  }
});

/** 2026-12-18: K10 Vabalas išimtas. Kas jį buvo išsirinkęs: atsidaro be naujo pasirinkimo, matomas Kitsunė (pradinis), įrašas lieka „beetle“, kol pats išsirenka kitą */
for (const [w, h] of [[375, 812], [1440, 900]]) test(`a saved K10 pick opens as Kitsunė without a new choice and keeps its saved value (${w} px)`, async ({ browser }) => {
  gameStyle('tusas');
  sql("INSERT INTO site_settings (name, value) VALUES ('game_access', 'all') ON DUPLICATE KEY UPDATE value = 'all'");
  const p = await login(browser, 'jaunuolis@karateka.test', w, h), api = d => p.evaluate(d => DL.api(d), d);
  const open = async () => { await p.goto('dojo.php'); await p.waitForFunction(() => window.DL && DL.hero && DL.hero()); };
  await open();
  if (await p.evaluate(() => !GameArt.inkId(DL.hero().species))) { await p.click('[data-start="kitsune"]'); await p.click('[data-startok]'); await expect(p.locator('.dl-over')).toBeHidden(); }
  await api({ action: 'gt', data: { tut: 'dojo' } });
  const hid = await p.evaluate(() => DL.hero().id), was = sql(`SELECT species FROM game_heroes WHERE id = ${hid}`), saved = () => sql(`SELECT species FROM game_heroes WHERE id = ${hid}`);
  try {
    sql(`UPDATE game_heroes SET species = 'beetle' WHERE id = ${hid}`);
    await open(); await p.waitForSelector('.dl-home .dl-hero canvas.ink-hero');
    check('no new first-fighter choice', await p.locator('[data-start]').count() === 0);
    await expect(p.locator('.dl-hero canvas.ink-hero')).toHaveAttribute('data-ink', 'kitsune');
    await expect.poll(() => p.locator('.dl-hero canvas.ink-hero, .dl-hero canvas.ink-live').evaluateAll(cs => cs.some(c => { const g = c.getContext('2d'); if (!g || !c.width) return false; const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 32) n++; return n > 100; })), { message: 'Kitsunė is drawn', timeout: 15_000 }).toBe(true);
    check('the saved value stays', await p.evaluate(() => DL.hero().species) === 'beetle' && saved() === 'beetle', saved());
    // savybės - Kitsunės (game_ink_shown): gebėjimas, kovos savybė, mėgstamas gyvūnėlis; turimų sąraše išimto rakto nėra (ne 36 / 35)
    const as = await p.evaluate(() => { const h = DL.hero(); return { chars: h.chars, fav: h.gt && h.gt.fav, perk: h.gt && h.gt.gear && h.gt.gear.perk }; });
    expect(as.chars, 'owned list').not.toContain('beetle'); expect(as.chars, 'owned list').toContain('kitsune');
    expect(as.fav, 'favourite pet of Kitsunė').toBe('foxcub'); expect(as.perk, 'fight perk of Kitsunė').toBe('kiai');
    if (fs.existsSync(SHOTS)) await p.screenshot({ path: path.join(SHOTS, 'k10_issaugotas_' + w + '.png') });   // namie - Kitsunė
    await p.click('.dl-mirror'); await expect(p.locator('.dl-sheet[data-tab="chars"]')).toBeVisible();
    if (fs.existsSync(SHOTS)) await p.screenshot({ path: path.join(SHOTS, 'k10_issaugotas_veidrodis_' + w + '.png') });   // veidrodyje pažymėta Kitsunė, Vabalo nėra
    await expect(p.locator('.iv-r [data-pick]')).toHaveCount(35);
    await expect(p.locator('.iv-r [data-pick="beetle"]')).toHaveCount(0);
    await expect(p.locator('.iv-r [data-pick="kitsune"].on')).toHaveCount(1);
    await expect(p.locator('.iv-t [data-s="chars"] small')).toHaveText(/^\d+ \/ 35$/);
    check('looking does not change the saved value', saved() === 'beetle', saved());
    await api({ action: 'save', data: { species: 'icepanda' } }); await open();
    check('can pick another fighter', await p.evaluate(() => DL.hero().species) === 'icepanda' && saved() === 'icepanda', saved());
    check('K10 cannot be picked again', !(await api({ action: 'save', data: { species: 'beetle' } })).hero || saved() === 'icepanda', saved());
    noJsErrors(p);
  } finally {
    sql(`UPDATE game_heroes SET species = '${was}' WHERE id = ${hid}`); await p.context().close();
  }
});

/** Tinklelis uodegoms žymėti (game-ink.js TAILS: cut ir line yra langelio taškai, 600 x 600): x 0-300, y 230-530, kas 25 px linija, kas 50 - skaičius. Dar - diržo apačia ir smūgio vieta */
test('Grids for marking tails, belt line and strike point', async ({ page }) => {
  test.skip(!fs.existsSync(SHOTS), 'only for looking'); test.setTimeout(240_000); await page.goto('about:blank'); const uri = f => 'data:image/webp;base64,' + fs.readFileSync(path.join(OUT, f + '.webp')).toString('base64'), all = {};
  for (const k of [...Object.keys(FIGHTERS), 'icedragon', 'icepanda']) {
    const r = await page.evaluate(async ([a, r, g, da, dr, grid]) => {
      const load = async u => { const i = new Image(); i.src = u; await i.decode(); return i; }, A = await load(a), R = await load(r), G = await load(g), w = 600, o = { belt: {}, tip: {} };
      const read = (im, p, m) => { const c = document.createElement('canvas'); c.width = c.height = m; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, (p - 1) % 4 * w, ((p - 1) >> 2) * w, w, w, 0, 0, m, m); return x.getImageData(0, 0, m, m).data; };
      const belt = (im, p) => { const m = 120, d = read(im, p, m), n = []; let top = -1, max = 0, b; for (let y = 0; y < m; y++) { n[y] = 0; for (let j = 0; j < m; j++) if (d[(y * m + j) * 4 + 3] > 110) n[y]++; if (n[y] > 1 && top < 0) top = y; if (top >= 0 && y < top + 12) max = Math.max(max, n[y]); } b = top; for (let y = top; y < top + 11; y++) if (n[y] > max * .6) b = y; return [+((b + 1) / m).toFixed(3), +(top / m).toFixed(3), n.slice(top, top + 14).join(' ')]; };
      const D = await load(da), E = await load(dr); for (const p of [1, 2, 6, 7, 8]) o.belt[p] = belt(D, p); for (const p of [3, 4]) o.belt['r' + p] = belt(E, p);
      for (const p of [2, 4, 5, 6]) { const n = 150, d = read(A, p, n); let m = 0, sy = 0, sn = 0; const lim = p === 6 ? .95 : .84; for (let Y = 0; Y < n * lim; Y++) for (let X = n - 1; X > m; X--) if (d[(Y * n + X) * 4 + 3] > 120) { m = X; break; } for (let Y = 0; Y < n * lim; Y++) for (let X = m - 4; X <= m; X++) if (d[(Y * n + X) * 4 + 3] > 120) { sy += Y; sn++; } o.tip[p] = [+((m + 1) / n).toFixed(3), +(sy / sn / n).toFixed(3)]; }
      if (grid) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 1320; x.fillStyle = '#9FA8C0'; x.fillRect(0, 0, 1320, 1320); x.imageSmoothingQuality = 'high'; [[A, 1, '1'], [R, 3, 'r3'], [R, 4, 'r4'], [G, 1, 'g1']].forEach(([im, p, t], i) => { const X = i % 2 * 660 + 40, Y = (i >> 1) * 660 + 40; x.drawImage(im, (p - 1) % 4 * w, ((p - 1) >> 2) * w + 230, 300, 300, X, Y, 600, 600); for (let q = 0; q <= 300; q += 25) { x.strokeStyle = q % 50 ? 'rgba(0,40,160,.28)' : 'rgba(0,40,160,.75)'; x.lineWidth = 1; x.beginPath(); x.moveTo(X + q * 2, Y); x.lineTo(X + q * 2, Y + 600); x.moveTo(X, Y + q * 2); x.lineTo(X + 600, Y + q * 2); x.stroke(); if (q % 50 === 0) { x.fillStyle = '#000'; x.font = 'bold 16px sans-serif'; x.fillText(q, X + q * 2 - 12, Y - 6); x.fillText(230 + q, X - 34, Y + q * 2 + 6); } } x.fillStyle = '#B00020'; x.font = 'bold 30px sans-serif'; x.fillText(t, X + 560, Y + 30); }); o.grid = c.toDataURL('image/png'); }
      return o;
    }, [uri(k), uri(k + '-r'), uri(k + '-g'), uri(k + '-d'), uri(k + '-r-d'), ['swolf', 'scat', 'tree', 'shark', 'moonwolf', 'lava', 'kangaroo', 'gdragon', 'phoenix'].includes(k)]);
    if (r.grid) { fs.writeFileSync(path.join(SHOTS, 'tinklelis_' + k + '.png'), Buffer.from(r.grid.split(',')[1], 'base64')); delete r.grid; } all[k] = r;
  }
  fs.writeFileSync(path.join(ROOT, '.ai', 'jobs', 'matai-kovotojai.json'), '{\n' + Object.entries(all).map(([k, v]) => `"${k}": ${JSON.stringify(v)}`).join(',\n') + '\n}');
});

test('16 whole frames each, no green, feet on one line, a belt in every pose', async ({ page }) => {
  test.setTimeout(240_000); await page.goto('about:blank'); const bad = [], keys = Object.keys(FIGHTERS).filter(k => fs.existsSync(path.join(OUT, k + '-g.webp')));
  for (const k of keys) for (const [sheet, cells, lie] of [['', 8, []], ['-r', 4, [1]], ['-g', 4, []]]) {
    const uri = f => 'data:image/webp;base64,' + fs.readFileSync(path.join(OUT, f + '.webp')).toString('base64');
    const r = await page.evaluate(async ([src, belt, cells]) => {
      const read = async s => { const im = new Image(); im.src = s; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); return x; }, a = await read(src), b = await read(belt), w = a.canvas.width / 4, out = [];
      for (let i = 0; i < cells; i++) {
        const d = a.getImageData(i % 4 * w, (i >> 2) * w, w, w).data, e = b.getImageData(i % 4 * w, (i >> 2) * w, w, w).data; let low = 0, edge = 0, green = 0, n = 0, tie = 0;
        for (let p = 0; p < d.length; p += 4) { if (e[p + 3] > 150) tie++; if (d[p + 3] > 60) { const X = (p >> 2) % w, Y = (p >> 2) / w | 0; n++; if (d[p + 3] > 150) low = Math.max(low, Y); if (X < 1 || Y < 1 || X > w - 2 || Y > w - 2) edge++; if (d[p + 1] > d[p] + 70 && d[p + 1] > d[p + 2] + 90 && d[p + 1] > 170) green++; } }
        out.push({ low: +(low / w).toFixed(3), edge, green, fill: +(n / w / w).toFixed(3), tie });
      }
      return out;
    }, [uri(k + sheet), uri(k + sheet + '-d'), cells]);
    r.forEach((f, i) => { if (!(f.fill > .08 && f.edge === 0 && f.green < 60 && f.tie > 250 && Math.abs(f.low - .95) < (lie.includes(i) ? .03 : .015))) bad.push([k + sheet, i + 1, f]); });
  }
  check(`${keys.length} fighters: 16 whole frames each, clean edges, belt in every pose`, !bad.length, JSON.stringify(bad)); expect(keys.length).toBeGreaterThan(20);
});
