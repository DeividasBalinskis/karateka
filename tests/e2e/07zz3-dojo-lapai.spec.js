// Dojo apžiūra: visos temos abiem pločiais, visų gyvūnėlių pozos ir jų būdas, kitų kovotojų glostymas, ledyno kovotojų būsenos.
// Tikrina, kad niekas neišlenda ir nieko netrūksta; jei yra .ai/shots - sudeda kompaktiškus apžiūros lapus.
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');
const { login, check, noJsErrors, gameStyle } = require('./helpers');
const { live } = require('./dojo-live');

const OUT = path.join(__dirname, '..', '..', '.ai', 'shots'), api = (p, data) => p.evaluate(d => DL.api(d), data);
const ready = p => p.waitForFunction(() => window.DL && DL.hero && DL.hero() && document.querySelector('.dl-hero canvas'));
const PETS = ['dragonling', 'foxcub', 'clouddragon', 'bat', 'owlet', 'phoenix', 'kitten', 'puppy', 'bunny', 'axolotl', 'turtle', 'crab', 'hedgehog', 'squirrel', 'pandacub', 'tanuki', 'octopus', 'jellyfish'];
/** Lapas iš paveikslėlių: eilutės po cols, kiekvienas w px pločio, po juo - užrašas */
async function sheet(browser, name, list, cols, w, bg = '#F4F1EA') {
  if (!fs.existsSync(OUT)) return; const p = await browser.newPage({ viewport: { width: cols * (w + 8) + 8, height: 600 } });
  await p.setContent('<body style="margin:8px;background:' + bg + ';font:600 13px sans-serif;display:grid;gap:8px;grid-template-columns:repeat(' + cols + ',' + w + 'px)">' + list.map(([t, src]) => '<figure style="margin:0">' + (src ? '<img src="' + src + '" style="width:100%;display:block">' : '') + '<figcaption style="padding:2px 0;color:#333">' + t + '</figcaption></figure>').join('') + '</body>');
  await p.waitForFunction(() => [...document.images].every(i => i.complete)); await p.screenshot({ path: path.join(OUT, name + '.png'), fullPage: true }); await p.close();
}
const shot = async p => 'data:image/jpeg;base64,' + (await p.screenshot({ type: 'jpeg', quality: 72 })).toString('base64');
async function enter(browser, w, h, hero, pet) {
  const p = await login(browser, 'info@karateka.lt', w, h); await p.goto('dojo.php'); await ready(p); await p.waitForTimeout(900); if (await p.locator('.dl-skip').isVisible()) await p.click('.dl-skip');
  await api(p, { action: 'state', state: '' }); await api(p, { action: 'test', all_items: 1 }); await api(p, { action: 'test', try: hero, belt: 5 }); for (const t of ['kova', 'keturi', 'kortos2', 'dojo']) await api(p, { action: 'gt', data: { tut: t } }); await api(p, { action: 'gt', data: { buddy: pet } });
  await p.goto('dojo.php'); await ready(p); await p.waitForTimeout(1200); return p;
}

test.beforeAll(() => gameStyle('tusas'));

for (const [w, h, cols, tw] of [[1440, 900, 4, 460], [375, 812, 7, 250]]) {
  test(`Dojo and the fight in all thirteen themes (${w} px)`, async ({ browser }) => {
    test.setTimeout(240_000);
    const p = await enter(browser, w, h, 'icedragon', 'clouddragon');
    // v2.32: 🎨 žaidėjui - tik dvi vietos (nature, space), bet visos 13 temų lieka (kovoje priešininko pusė, svetainės numatytoji, Budo) - Dojo ir kova tikrinami visose
    check('the player picks from the two places', (await p.evaluate(() => [...document.querySelectorAll('.theme-pick[data-scope="me"] [data-theme-id]')].map(b => b.dataset.themeId).join(' '))) === 'nature space');
    const themes = [['light', false], ['nature', false], ['mountains', false], ['sea', false], ['dunes', false], ['sakura', false], ['autumn', false], ['winter', false], ['dojo', false],
      ['dark', true], ['aurora', true], ['space', true], ['volcano', true]];
    check('thirteen themes', themes.length === 13, themes.join(' '));
    const put = async (t, dark) => { await p.evaluate(([t, dark]) => { document.body.dataset.theme = t; document.body.classList.toggle('theme-dark', dark); dispatchEvent(new Event('resize')); }, [t, dark]); await p.waitForTimeout(650); };
    const home = [], fight = [], bad = [];
    const look = async (t, where) => { const r = await p.evaluate(() => { const W = innerWidth, H = innerHeight, c = [...document.querySelectorAll('.dl-fig .ink-hero, .gl-f .ink-hero')].filter(c => c.offsetParent).map(c => c.getBoundingClientRect()); return { wide: document.documentElement.scrollWidth - W, feet: c.map(r => Math.round(r.top + r.height * .95)), head: c.map(r => Math.round(r.top + r.height * .17)), H, bar: Math.round(document.querySelector('.site-header').getBoundingClientRect().bottom) }; }); if (r.wide > 0 || !r.feet.length || r.feet.some(v => v > r.H) || r.head.some(v => v < r.bar)) bad.push(t + ' ' + where + ' ' + JSON.stringify(r)); };
    for (const [t, dark] of themes) { await put(t, dark); await look(t, 'home'); home.push([t, await shot(p)]); }
    await p.evaluate(() => DL.start('kova', 'normal')); await p.waitForSelector('[data-att]'); await p.waitForTimeout(700);
    for (const [t, dark] of themes) { await put(t, dark); await look(t, 'fight'); fight.push([t, await shot(p)]); }
    check('the fighter stands whole in every theme, no sideways scroll', !bad.length, bad.join(' | '));
    await sheet(browser, 'lapas_temos_dojo_' + w, home, cols, tw); await sheet(browser, 'lapas_temos_kova_' + w, fight, cols, tw);
    noJsErrors(p);
  });
}

test('every pet has four poses and its own way to play', async ({ browser }) => {
  test.setTimeout(180_000);
  const p = await enter(browser, 1440, 900, 'icedragon', 'clouddragon');
  check('all eighteen pets have a name, a power and can be found', await p.evaluate(k => k.every(x => (DL.G || GAME).catalog.pets[x] && DL.C.pets[x] && DL.C.petDo[x]), PETS).catch(() => false) || await p.evaluate(k => k.every(x => GAME.catalog.pets[x] && GAME.gt.pets[x]), PETS));
  const cells = await p.evaluate(async keys => { const out = []; for (const k of keys) { const i = new Image(), d = new Image(); await Promise.all([[i, ''], [d, '-d']].map(([x, s]) => new Promise(ok => { x.onload = ok; x.src = GAME.catalog.inkImg + 'gyvuneliai/' + k + s + '.webp?v=' + GAME.catalog.inkV; }))); const c = document.createElement('canvas'); c.width = 880; c.height = 220; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 880, 220); x.globalAlpha = .9; x.globalCompositeOperation = 'multiply'; x.drawImage(d, 0, 0, 880, 220); out.push([k, c.toDataURL('image/webp', .85)]); } return out; }, PETS);
  await sheet(browser, 'lapas_gyvuneliai_pozos', cells, 2, 760);
  const film = await p.evaluate(async keys => {
    const A = GameArt, host = document.createElement('div'); host.style.cssText = 'position:fixed;inset:0;z-index:99;display:flex;flex-wrap:wrap;background:#fff'; document.body.append(host); const frame = () => new Promise(requestAnimationFrame);
    const rows = keys.map(k => {
      const d = document.createElement('div'); d.dataset.gyvas = ''; d.style.cssText = 'width:150px;height:150px';
      d.innerHTML = A.pet(k); host.append(d);
      return [k, d.querySelector('canvas.ink-pet')];
    });
    // Tikri augintiniai juda savo sąnariais. Bendro šuolio „way“ jie nebegroja.
    const painted = c => {
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let count = 0;
      for (let j = 3; j < d.length; j += 4) if (d[j] > 64 && ++count > 100) return true;
      return false;
    };
    const start = performance.now(), got = rows.map(() => []);
    while (!rows.every(([, c]) => painted(c)) && performance.now() - start < 12000) await frame();
    for (let n = 0; n < 7; n++) {
      await new Promise(resolve => setTimeout(resolve, 450)); await frame();
      rows.forEach(([, c], i) => { if (painted(c)) got[i].push([c.toDataURL('image/webp', .85), c._tx || 0]); });
    }
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frozen = rows.filter(([, c], i) => !calm && new Set(got[i].map(a => a[0])).size < 2);
    if (frozen.length) throw Error('Frozen pets: ' + frozen.map(([k]) => k).join(', '));
    host.remove(); const out = []; for (let i = 0; i < rows.length; i++) { const c = document.createElement('canvas'); c.width = 7 * 150; c.height = 150; const x = c.getContext('2d'); for (let n = 0; n < got[i].length; n++) { const m = new Image(); m.src = got[i][n][0]; await m.decode(); x.drawImage(m, n * 150, 0, 150, 150); } out.push([rows[i][0], c.toDataURL('image/webp', .85), got[i].length]); } return out;
  }, PETS);
  check('every pet plays its own little scene', film.every(f => f[2] === 7), film.map(f => f[0] + ':' + f[2]).join(' '));
  await sheet(browser, 'lapas_gyvuneliai_budas', film, 2, 900);
  noJsErrors(p);
});

test('glacier fighters rest and other fighters pet too', async ({ browser }) => {
  test.setTimeout(240_000);
  const p = await enter(browser, 1440, 900, 'icepanda', 'pandacub'), list = [], clip = { x: 60, y: 200, width: 760, height: 690 }, grab = async () => 'data:image/jpeg;base64,' + (await p.screenshot({ type: 'jpeg', quality: 78, clip })).toString('base64');
  await p.evaluate(() => { document.body.dataset.theme = 'winter'; document.body.classList.remove('theme-dark'); }); await p.waitForTimeout(500);
  const petIt = async (hero, pet) => {
    await api(p, { action: 'test', try: hero }); await api(p, { action: 'gt', data: { buddy: pet } }); await p.evaluate(() => DL.home()); await p.waitForTimeout(1600); await p.evaluate(() => { const c = document.querySelector('.dl-hero canvas'); c._act = null; });
    const r = await p.evaluate(() => GameArt.pat(document.querySelector('.dl-hero'), document.querySelector('.dl-pet'))); await p.waitForFunction(ms => { const c = document.querySelector('.dl-hero canvas'); return c._rpat && performance.now() - c._rpat.t0 >= ms; }, r.hit + 480, { polling: 'raf' }); await expect(p.locator('.dl-hero .ink-live')).toBeHidden();
    expect(await p.evaluate(() => { const c = document.querySelector('.dl-pet canvas'); return c._act?.n === 'pat' && c._hearts?.n > 0; })).toBe(true);
    list.push([hero + ' + ' + pet, await grab()]);
    await p.waitForFunction(() => !document.querySelector('.dl-hero canvas')._rpat, null, { timeout: 12_000 });
    await live(p, hero, 'idle');
    return r;
  };
  const times = []; for (const [a, b] of [['icepanda', 'pandacub'], ['icepanda', 'dragonling'], ['icedragon', 'turtle'], ['icedragon', 'jellyfish'], ['kitsune', 'foxcub'], ['tree', 'squirrel'], ['shark', 'jellyfish'], ['wdragon', 'octopus']]) times.push((await petIt(a, b)).end);
  check('the whole petting scene takes 3 to 7 seconds', times.every(t => t > 2500 && t < 7500), times.join(' '));
  for (const hero of ['icedragon', 'icepanda']) for (const st of ['meditacija', 'miegas', 'treniruote']) { await api(p, { action: 'test', try: hero }); await api(p, { action: 'gt', data: { buddy: hero === 'icedragon' ? 'bat' : 'pandacub' } }); await p.evaluate(() => DL.home()); await p.waitForTimeout(700); await p.evaluate(s => GameArt.state(document.querySelector('.dl-fig'), s), st); await p.waitForTimeout(st === 'treniruote' ? 1900 : 1500); list.push([hero + ', ' + st, await grab()]); }
  await sheet(browser, 'lapas_glostymas_ir_busenos', list, 4, 440); check('fourteen scenes seen', list.length === 14); noJsErrors(p);
});
