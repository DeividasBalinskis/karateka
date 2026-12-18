// Dojo vietos: 13 temų piešiniai (platus, telefono ir mažas), gyva aplinka, dviejų vietų riba kovoje, ta pati vieta, kolekcija.
// Kai šalia yra originalai (.ai/pictures/map-*.png), pirmas testas juos iškerpa (tools/zaidimo-stilius/kirpti-narsykleje.js).
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');
const { sql, login, check, noJsErrors, gameStyle } = require('./helpers');

const ROOT = path.join(__dirname, '..', '..'), SRC = path.join(ROOT, '.ai', 'pictures'), OUT = path.join(ROOT, 'public_html', 'img'), CUT = path.join(ROOT, 'tools', 'zaidimo-stilius', 'kirpti-narsykleje.js');
// Kur lape baigiasi plati dalis ir prasideda telefono dalis (px); po 5 px abipus ribos išmetama
const AT = { sakura: 1520, nature: 1522, light: 1503, sea: 1516, dunes: 1511, dojo: 1504, dark: 1506, aurora: 1526, space: 1487, volcano: 1489, autumn: 1490, mountains: 1502 };
const b64 = f => 'data:image/png;base64,' + fs.readFileSync(path.join(SRC, f + '.png')).toString('base64');
const put = (rel, data) => { const f = path.join(OUT, rel), b = Buffer.from(data.split(',')[1], 'base64'); fs.writeFileSync(f, b); return Math.round(b.length / 1024); };

test('Dojo places: cut the new originals', async ({ page }) => {
  test.skip(!fs.existsSync(path.join(SRC, 'map-volcano.png')), 'no originals here');
  test.setTimeout(600_000);
  const mark = path.join(OUT, 'zaidimas', 'gyva.webp'), newest = Math.max(...fs.readdirSync(SRC).filter(f => /^map-/.test(f)).map(f => fs.statSync(path.join(SRC, f)).mtimeMs));
  test.skip(fs.existsSync(mark) && fs.statSync(mark).mtimeMs > newest, 'already cut');
  await page.goto('about:blank'); await page.addScriptTag({ path: CUT }); const log = {};
  for (const [th, at] of Object.entries(AT)) {
    const s = b64('map-' + th), m = [SEAM[th] || 0, th === 'light'], a = await page.evaluate(([s, x, m]) => KIRPTI.half(s, 0, x, 1920, ...m), [s, at - 5, m]), b = await page.evaluate(([s, x, m]) => KIRPTI.half(s, x, 0, 940, ...m), [s, at + 5, m]);
    log[th] = { kb: [put('temos/vieta-' + th + '.webp', a.a), put('temos/vieta-' + th + '-s.webp', b.a), put('temos/vieta-' + th + '-m.webp', await page.evaluate(([s, x]) => KIRPTI.halfThumb(s, x, 480, 320), [s, at - 5]))], size: [a.size, b.size], src: [a.src, b.src], zeme: b.zeme };
  }
  const w = await page.evaluate(s => KIRPTI.wild(s), b64('map-wild')); log.gyva = { kb: put('zaidimas/gyva.webp', w.a), meta: w.meta };
  fs.writeFileSync(path.join(ROOT, '.ai', 'jobs', 'vietos.json'), JSON.stringify(log, null, 1)); console.log(JSON.stringify(log));
  expect(Object.keys(log).length).toBe(13);
});

/** Du originalai suklijuoti iš dviejų dalių: per pievą (light) ir tarp putų ir smėlio (sea) ėjo tiesi linija. Siūlė užtaisoma minkštu perėjimu (kirpti-narsykleje.js mend).
    Kitur tiesus kraštas - tikras: akmeninė krantinė, terasa, grindys, kraterio dugnas, horizontas */
const SEAM = { light: .7566, sea: .7350 };
test('Dojo places: no straight seam across the ground', async ({ page }) => {
  test.setTimeout(300_000); await page.goto('about:blank'); await page.addScriptTag({ path: CUT }); const uri = f => 'data:image/webp;base64,' + fs.readFileSync(path.join(OUT, 'temos', f)).toString('base64'), log = {}, files = ['winter', ...Object.keys(AT)].flatMap(t => ['vieta-' + t + '.webp', 'vieta-' + t + '-s.webp']);
  for (const f of files) log[f] = await page.evaluate(s => KIRPTI.seamOf(s), uri(f));
  const line = f => log[f][0] > .42 /* prieš taisymą buvo .45-.71, po jo - .18-.39, akimi linijos nematyti */ && Math.abs(log[f][1] - SEAM[f.split(/[-.]/)[1]]) < .006;
  for (const t of Object.keys(SEAM)) if (['', '-s'].some(s => line('vieta-' + t + s + '.webp')) && fs.existsSync(path.join(SRC, 'map-' + t + '.png'))) {
    const s = b64('map-' + t), at = AT[t]; for (const [name, a, b, w] of [['', 0, at - 5, 1920], ['-s', at + 5, 0, 940]]) { const f = 'vieta-' + t + name + '.webp'; put('temos/' + f, (await page.evaluate(([s, a, b, w, v, road]) => KIRPTI.half(s, a, b, w, v, road), [s, a, b, w, SEAM[t], t === 'light'])).a); log[f] = [...await page.evaluate(s => KIRPTI.seamOf(s), uri(f)), 'mended, was', ...log[f]]; }
  }
  console.log(JSON.stringify(log)); check('the meadow and the beach have no straight line across the ground', files.filter(f => /-(light|sea)/.test(f)).every(f => !line(f)), JSON.stringify(log));
});

// ---------- Žaidime ----------
const SHOTS = path.join(ROOT, '.ai', 'shots'), api = (p, data) => p.evaluate(d => DL.api(d), data), ready = p => p.waitForFunction(() => window.DL && DL.hero && DL.hero() && document.querySelector('.dl-hero canvas'));
const theme = async (p, t) => { await p.evaluate(t => document.querySelector('.theme-pick .tp-sw[data-theme-id="' + t + '"]').click(), t); await expect.poll(() => p.evaluate(() => document.body.dataset.theme)).toBe(t); await p.waitForTimeout(800); };
const now = p => p.evaluate(() => GameArt.gyva());
/** Kiek ir kas nupiešta gyvoje drobėje: n - ne tušti taškai, s - jų parašas */
const drawn = p => p.evaluate(() => { const c = document.querySelector('.vieta-gyva'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0, s = 0; for (let i = 3; i < d.length; i += 28) { if (d[i] > 8) n++; s = (s * 31 + d[i]) | 0; } return { n, s }; });
async function enter(browser, who, w, h, hero, pet, calm) {
  const p = await login(browser, who, w, h); if (calm) await p.emulateMedia({ reducedMotion: 'reduce' }); await p.goto('dojo.php'); await ready(p); await p.waitForTimeout(900); if (await p.locator('.dl-skip').isVisible()) await p.click('.dl-skip');
  if (hero) { await api(p, { action: 'test', all_items: 1 }); await api(p, { action: 'test', try: hero, belt: 5 }); } for (const t of ['kova', 'keturi', 'kortos2', 'dojo']) await api(p, { action: 'gt', data: { tut: t } }); if (pet) await api(p, { action: 'gt', data: { buddy: pet } });
  await p.goto('dojo.php'); await ready(p); await p.waitForTimeout(700); return p;
}
async function sheet(browser, name, list, cols, w) {
  if (!fs.existsSync(SHOTS)) return; const p = await browser.newPage({ viewport: { width: cols * (w + 8) + 8, height: 600 } });
  await p.setContent('<body style="margin:8px;background:#F4F1EA;font:600 13px sans-serif;display:grid;gap:8px;grid-template-columns:repeat(' + cols + ',' + w + 'px)">' + list.map(([t, src]) => '<figure style="margin:0"><img src="' + src + '" style="width:100%;display:block"><figcaption style="padding:2px 0;color:#333">' + t + '</figcaption></figure>').join('') + '</body>');
  await p.waitForFunction(() => [...document.images].every(i => i.complete)); await p.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true }); await p.close();
}

test.beforeAll(() => gameStyle('tusas'));

for (const [w, h, cols, tw] of [[1440, 900, 3, 620], [375, 812, 5, 300]]) {
  test(`Dojo places live: the volcano smokes, two places meet, one place merges, the book shows how much there is (${w} px)`, async ({ browser }) => {
    test.setTimeout(240_000);
    const list = [], p = await enter(browser, 'info@karateka.lt', w, h, 'icedragon', 'clouddragon'), snap = async (n, t, q = p) => { const b = await q.screenshot(); if (fs.existsSync(SHOTS)) fs.writeFileSync(path.join(SHOTS, 'vieta_' + n + '_' + w + '.png'), b); list.push([t, 'data:image/png;base64,' + b.toString('base64')]); };
    sql(`UPDATE game_matches SET status = 'cancelled' WHERE status IN ('invited', 'active')`);
    const hid = await p.evaluate(() => DL.hero().id); sql(`UPDATE game_heroes SET home = JSON_REMOVE(home, '$.vietos') WHERE id = ${hid} AND JSON_VALID(home)`);
    await api(p, { action: 'gt', data: { gear: { sq: 'desine', k: 's_kardas' } } });
    await api(p, { action: 'gt', data: { gear: { sq: 'kaire', k: 's_lenta' } } });
    expect(await p.evaluate(() => DL.hero().gt.gear.style)).toBe('shield');
    // Ugnikalnis Dojo namuose: v2.25 vieta 06 - ramus paveikslėlis, senų gyvių (dūmų) ant jo nepiešiama
    await theme(p, 'volcano'); await p.waitForTimeout(2200); const a = await drawn(p), g = await now(p), home = await p.evaluate(() => GameArt.kadras.me.v225);
    check('at home the volcano place is the still v2.25 picture: no old life drawn over it', g.me === 'volcano' && !g.vs && home === '06' && a.n === 0, JSON.stringify([g, a, home]));
    check(`one frame costs little (${g.ms.toFixed(1)} ms)`, g.ms < 16); await snap('ugnikalnis', 'Dojo, ugnikalnis');
    check('no sideways scroll', await p.evaluate(() => document.documentElement.scrollWidth) <= w);

    // Ta pati vieta: vienas vientisas vaizdas, trumpas susiliejimas, tada bendra šviesa; kovoje ugnikalnis gyvas - dūmai kyla nuolat, lėtai ir be šuolių
    await p.evaluate(() => DL.start('kova', 'hard')); await p.waitForSelector('[data-att]'); await p.waitForTimeout(650); await snap('ta_pati_a', 'Ta pati vieta: susilieja');
    const same = await now(p); check('the same place: one picture, no second half', same.same && !same.foe && await p.locator('.vieta-b').isHidden(), JSON.stringify(same)); await p.waitForTimeout(3600); await snap('ta_pati_b', 'Ta pati vieta: bendra šviesa');
    const s1 = await drawn(p); await p.waitForTimeout(1500); const s2 = await drawn(p); check('in a fight the volcano place is alive: smoke is drawn and it moves', s1.n > 200 && s1.s !== s2.s, JSON.stringify([s1, s2]));
    await p.click('[data-g="quit"]'); await p.click('[data-g="sure"]'); await p.waitForSelector('.dl-home .dl-play'); await p.waitForTimeout(500); check('back in the Dojo the place is mine alone', !(await now(p)).vs); check('giving up leaves no souvenir', (await p.evaluate(() => DL.hero().gt.places)).length === 0);

    // Dvi vietos: kairėje - mano, dešinėje - priešininko, siūlė sustoja viduryje
    await theme(p, 'sakura'); await p.evaluate(() => DL.start('kova', 'hard')); await p.waitForSelector('[data-att]'); await p.waitForTimeout(520); await snap('dvi_a', 'Dvi vietos: priešininkas ateina'); await p.waitForTimeout(2600);
    const two = await now(p), right = await p.evaluate(() => [document.querySelector('.vieta-b').dataset.theme, document.querySelector('.vieta-b').hidden, document.querySelector('.gl-f.op canvas').dataset.viesa, getComputedStyle(document.querySelector('.vieta-b i')).backgroundImage]);
    check('two places: mine on the left, the rival\'s on the right, the seam in the middle', two.me === 'sakura' && two.foe === 'volcano' && Math.abs(two.seam - w / 2) < 3 && right[0] === 'volcano' && !right[1] && right[2] === 'volcano' && /vieta-volcano/.test(right[3]), JSON.stringify([two, right])); await snap('dvi_b', 'Dvi vietos: šviesos siūlė');
    // Pakeitus temą žaidžiant, siūlė prasiveria
    await theme(p, 'volcano'); check('choosing the rival\'s place closes the seam', (await now(p)).same); await theme(p, 'sakura'); check('and leaving it opens the seam again', (await now(p)).foe === 'volcano');

    // Suvenyras: baigus žaidimą - vienas iš tos vietos, be taškų
    const id = +new URL(p.url()).searchParams.get('m'), xp = await p.evaluate(() => DL.hero().xp.total); sql(`UPDATE game_matches SET state = JSON_SET(state, '$.hp.b', 1) WHERE id = ${id}`);
    for (let i = 0; i < 18 && !await p.locator('.gl-end').count(); i++) {
      await p.waitForSelector('.kv [data-att]:not([disabled]), .gl-end', { timeout: 15_000 }); if (await p.locator('.gl-end').count()) break;
      await p.locator('[data-att]').nth(i % 4).click({ timeout: 3000 }).catch(() => {}); await p.locator('[data-def]').nth((i + 1) % 4).click({ timeout: 3000 }).catch(() => {}); await p.locator('[data-def]').nth((i + 2) % 4).click(); await p.locator('[data-go]').click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(600);
    }
    await p.waitForSelector('.gl-end h2'); await p.waitForTimeout(900); check('a finished game leaves a souvenir of my place', /Vyšnios žiedas/.test(await p.locator('.gl-end').innerText()) && (await p.evaluate(() => DL.hero().gt.places)).join() === 'sakura', await p.locator('.gl-end').innerText());
    check('the souvenir gives no points', (await p.evaluate(() => DL.hero().xp.total)) === xp); await snap('suvenyras', 'Pabaiga: suvenyras'); await p.click('[data-g="leave"]');

    // Kolekcija: kiek turi ir kiek visko bus; dar nenupiešti - paslaptis, bet jau paskaičiuoti
    await p.waitForSelector('.dl-home .dl-chest'); await p.click('.dl-chest');
    const tabs = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.iv-t [data-s]')].map(b => [b.dataset.s, b.querySelector('small').textContent]))), title = await p.locator('.dl-sheet h2').innerText();
    check('every part says how much you have out of how many', [['chars', 35], ['pets', 20], ['items', 20], ['cards', 100], ['places', 13]].every(([k, n]) => new RegExp('^\\d+ / ' + n + '$').test(tabs[k])) && /\/ 188/.test(title), JSON.stringify([tabs, title]));
    // v2.25: Vietose 14 plytelių (13 temų + antroji gamtos, Visterijų sodas), o suvenyrų - 13 (temų, žr. viršuje). R11: + 15 ir 16 - tiksliai tos, kurių platus failas įkeltas
    const r11 = ['15', '16'].filter(id => fs.existsSync(path.join(OUT, 'zaidimas', 'ink-shadow', 'places-v225', id + '.webp'))).length;
    for (const [k, n, t] of [['chars', 35, 'Kovotojai'], ['pets', 20, 'Gyvūnėliai'], ['places', 14 + r11, 'Vietos']]) { await p.click(`.iv-t [data-s="${k}"]`); await p.waitForTimeout(700); const c = await p.locator('.iv-r [data-pick], .iv-r .mys').count(); check(k + ': a place in the book for each of ' + n, c === n, String(c)); check(k + ': no sideways scroll, the close button is on the screen', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('.dl-x').getBoundingClientRect().right <= innerWidth)); await snap('kolekcija_' + k, 'Kolekcija: ' + t); }
    // „Keliauti“ saugo tik mano temą (scope „me“), net jei administratorius anksčiau pažymėjo „Ir numatytoji visiems“; temos visiems nekeičia. Iš užklausų imama tik scope, all ir theme
    const tema = [], field = (b, n) => (new RegExp('name="' + n + '"\\r\\n\\r\\n([^\\r\\n]*)').exec(b || '') || [])[1] || '';
    const spy = r => { if (r.method() !== 'POST' || !/\/tema\.php/.test(r.url())) return; const b = r.postData(), q = { scope: field(b, 'scope'), all: field(b, 'all'), theme: field(b, 'theme') }; if (q.scope || q.all || q.theme) tema.push(q); };
    const box = p.locator('.theme-pick[data-scope="me"] .tp-all-chk'), site = () => sql(`SELECT IFNULL((SELECT value FROM site_settings WHERE name = 'site_theme'), '')`), site0 = site(), mine = () => sql(`SELECT IFNULL(theme, '') FROM accounts WHERE email = 'info@karateka.lt'`);
    await expect(box, 'the administrator has the "for everyone" box in the header').toHaveCount(1);
    await box.evaluate(c => { c.checked = true; });   // kaip pažymėta anksčiau; be „change“ įvykio, kad pats testas nepakeistų temos visiems
    p.on('request', spy);
    // Vieta 03 „Šiaurės švyturys“ - jūros tema (buvęs raktas „sea“)
    await p.click('.iv-r [data-pick="03"]'); await p.click('.iv-l [data-use="03"]'); await expect.poll(() => p.evaluate(() => document.body.dataset.theme)).toBe('sea'); check('you can travel to any place from the book', await p.locator('.iv-r [data-pick="03"].on').count() === 1 && await p.locator('.iv-r [data-pick].on').count() === 1);
    await expect.poll(mine, { message: 'travel saves my theme' }).toBe('sea');
    // 14 „Visterijų sodas“ - antroji gamtos vieta (įsimenama šiame įrenginyje), 02 - pagrindinė: tema ta pati, todėl grįžtant nieko nesiunčiama, tik pamirštama 14
    const at = () => p.evaluate(() => [document.body.dataset.theme, document.documentElement.dataset.vieta || '', localStorage.getItem('dojo-vieta') || ''].join());
    const here = k => p.evaluate(k => { const t = document.querySelector('.iv-r [data-pick="' + k + '"]'); return [t.matches('.on'), t.getAttribute('aria-pressed'), document.querySelectorAll('.iv-r [data-pick].on').length].join(); }, k);
    await p.click('.iv-r [data-pick="14"]'); await p.click('.iv-l [data-use="14"]'); await expect.poll(at).toBe('nature,14,14'); await expect.poll(() => here('14')).toBe('true,true,1');
    await expect.poll(mine, { message: 'travel saves my theme' }).toBe('nature');
    await p.click('.iv-r [data-pick="02"]'); await p.click('.iv-l [data-use="02"]'); await expect.poll(at).toBe('nature,,'); await expect.poll(() => here('02')).toBe('true,true,1'); await p.waitForTimeout(600);
    p.off('request', spy);
    check('travel sends only my theme: scope me, never "all", one request per new theme', JSON.stringify(tema) === JSON.stringify([{ scope: 'me', all: '', theme: 'sea' }, { scope: 'me', all: '', theme: 'nature' }]), JSON.stringify(tema));
    check('the theme for everyone stays as it was', site() === site0, site0 + ' -> ' + site());
    check('the "for everyone" box is left as the administrator set it', await box.isChecked());
    await box.evaluate(c => { c.checked = false; });

    // Draugas kalnuose: jis stovi už skardžio - ant balto debesies
    const f = await enter(browser, 'jaunuolis@karateka.test', 375, 812); await theme(f, 'mountains'); await theme(p, 'sea'); const { id: m } = await api(p, { action: 'invite', to: await f.evaluate(() => DL.hero().id), game: 'kova' }); await api(f, { action: 'accept', id: m });
    await p.goto('dojo.php?m=' + m); await p.waitForSelector('[data-att]'); await p.waitForTimeout(3200); const fr = await now(p); check('a friend brings the place they chose', fr.me === 'sea' && fr.foe === 'mountains', JSON.stringify(fr)); await snap('draugas', 'Draugas kalnuose: baltas debesis');
    await p.click('[data-g="quit"]'); await p.click('[data-g="sure"]'); await p.waitForTimeout(400); sql(`UPDATE game_matches SET status = 'cancelled' WHERE id = ${m}`); await theme(p, 'light'); await theme(f, 'light');
    await sheet(browser, 'lapas_vietos_' + w, list, cols, tw); noJsErrors(p); noJsErrors(f);
  });
}

test('Dojo places with reduced motion: one calm picture', async ({ browser }) => {
  const p = await enter(browser, 'info@karateka.lt', 1440, 900, '', '', true); await theme(p, 'volcano'); await p.waitForTimeout(1500); const a = await drawn(p); await p.waitForTimeout(1200); const b = await drawn(p); check('at home: the still v2.25 picture, nothing drawn over it', a.n === 0 && b.n === 0, JSON.stringify([a, b]));
  await p.evaluate(() => DL.start('kova', 'easy')); await p.waitForSelector('[data-att]'); await p.waitForTimeout(400); const g = await now(p); check('the seam is in the middle at once', g.foe === 'dark' && Math.abs(g.seam - 720) < 3, JSON.stringify(g));
  const f1 = await drawn(p); await p.waitForTimeout(1200); const f2 = await drawn(p); check('in a fight the smoke is there but stands still', f1.n > 200 && f1.s === f2.s, JSON.stringify([f1, f2])); await p.click('[data-g="quit"]'); await p.click('[data-g="sure"]'); await theme(p, 'light'); noJsErrors(p);
});
