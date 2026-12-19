// v2.32 (R15b): žaidėjams - tik dvi Dojo vietos: 02 „Už krioklio“ (gamta, naujas piešinys: žemas futonas, pagalvėlė, maža skrynia kairėje) ir 16 „Mėnulio ketera“ (kosmosas, skrynia dešinėje, be lovos).
// Piešiniai - places-v232/ (NN.webp, NN-m.webp, NN-s.webp). Tikrai pasirenkamos Inventorius → Vietos ir 🎨 (375 ir 1440, plačiame dar 1024); perkrovus lieka. Kovotojas, skrynia ir veidrodis
// paspaudžiami ir atveria savo skiltis, niekas neužlenda vienas ant kito, kamera nešokinėja; Naujienose - tas pats vaizdas, be gilaus piešinio ir slinkimo. Vietos draugo nebėra.
// Senos išsaugotos temos rodomos kaip 02 (šviesios) arba 16 (tamsios), paskyros reikšmė nekeičiama; likęs „dojo-vieta“ įrašas ir html[data-vieta] nieko nekeičia. 02 - su K25, 16 - su K26.
// Tik bandomoji paskyra ir įprasti testų duomenys; kovotojas, gyvūnėlis, tema ir veikla pabaigoje grąžinami. Nuotraukos - .ai/shots/R15b-{02,16}-{375,1440,1024}.png
const { test, expect } = require('@playwright/test');
const fs = require('node:fs'), path = require('node:path');
const { login, gameStyle, noJsErrors, sql } = require('./helpers');

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
const ADMIN = 'info@karateka.lt', ROOT = path.join(__dirname, '..', '..'), SHOTS = path.join(ROOT, '.ai', 'shots');
const DIR = path.join(ROOT, 'public_html', 'img', 'zaidimas', 'ink-shadow', 'places-v232');
// bed - nupieštas futonas ir pagalvėlė (assets/vietos.js PLACES: 12 skaičių), side - kurioje pusėje nupiešta skrynia
const NEW = { '02': { th: 'nature', name: 'Už krioklio', hero: 'shark', side: 'left', bed: true }, '16': { th: 'space', name: 'Mėnulio ketera', hero: 'moonwolf', side: 'right', bed: false } };
const mine = () => sql(`SELECT IFNULL(theme, '') FROM accounts WHERE email = '${ADMIN}'`);
const restore = t => sql(`UPDATE accounts SET theme = ${t ? `'${t.replace(/'/g, "''")}'` : 'NULL'} WHERE email = '${ADMIN}'`);

const api = (p, d) => p.evaluate(async d => !!(await DL.api(d)).ok, d);
const dojo = async p => {
  p.setDefaultTimeout(10000);
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  await p.goto('dojo.php');
  await p.waitForFunction(() => window.DL && DL.hero() && document.querySelector('.dl-home .dl-hero canvas') && document.body.classList.contains('scena'));
  if (await p.evaluate(() => !GameArt.inkId(DL.hero().species))) {
    await p.locator('[data-start="kitsune"]').click();
    await p.locator('[data-startok]').click();
    await expect(p.locator('.dl-over')).toBeHidden();
  }
  await p.waitForFunction(() => !!window.GameArt?.kadras?.me?.v225, null, { timeout: 8000 });
  await expect(p.locator('#dl')).not.toHaveClass(/\benter\b/);
};
/** tema, html[data-vieta] (nebenaudojamas - visada tuščias), --vieta (app/themes.php), kurią vietą piešia Dojo */
const where = p => p.evaluate(() => [document.body.dataset.theme, document.documentElement.dataset.vieta || '', getComputedStyle(document.body).getPropertyValue('--vieta').trim(), ((GameArt.kadras || {}).me || {}).v225 || ''].join());
const at = id => [NEW[id].th, '', id, id].join();
/** Kamera (assets/vietos.js): --sc-x, --sc-y, --sc-w, --sc-h */
const cam = p => p.evaluate(async () => {
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const s = document.body.style; return ['--sc-x', '--sc-y', '--sc-w', '--sc-h'].map(k => Math.round(parseFloat(s.getPropertyValue(k)) || 0));
});
const same = (a, b, d = 1) => a.every((v, i) => Math.abs(v - b[i]) <= d);
/** 🎨 mygtuko langelis (tik „me“): [tema, pavadinimas, pažymėta, paveikslėlio stilius] */
const swatches = p => p.evaluate(() => [...document.querySelectorAll('.theme-pick[data-scope="me"] .tp-sw')].map(b => [b.dataset.themeId, b.querySelector('.tp-name').textContent.trim(), b.classList.contains('on'), b.querySelector('.tp-prev').getAttribute('style') || '']));
/** 🎨: paspaudžiama tema (telefone meniu suskleistas - spaudžiama tiesiogiai, kaip 07zz4) */
const pick = (p, th) => p.evaluate(th => document.querySelector('.theme-pick[data-scope="me"] .tp-sw[data-theme-id="' + th + '"]').click(), th);

/** Inventorius → Vietos → plytelė → „Keliauti“; siūlomos tik 02 ir 16; po to tema ir vieta nebesikeičia (nekovoja tarpusavyje) */
async function travel(p, id, want) {
  if (await p.locator('.dl-sheet').isHidden()) await p.locator('.dl-chest').click();
  await p.locator('.iv-t [data-s="places"]').click();
  await expect.poll(() => p.evaluate(() => [...document.querySelectorAll('.iv-places .iv-r [data-pick]')].map(b => b.dataset.pick)), { message: 'only the two places are offered (no 15, 14, 13 ...)' }).toEqual(['02', '16']);
  const tile = p.locator('.iv-r [data-pick="' + id + '"]');
  const t = await tile.evaluate(b => ({ name: b.querySelector('b').textContent.trim(), src: (b.querySelector('img') || {}).src || '' }));
  expect(t.name, id + ': its name on the tile').toBe(NEW[id].name); expect(t.src, id + ': its own tile picture').toContain('places-v232/' + id + '-s.webp');
  await tile.click(); await p.locator('.iv-l [data-use="' + id + '"]').click();
  await expect.poll(() => where(p), { message: 'travel to ' + id }).toBe(want);
  await p.waitForTimeout(800); expect(await where(p), id + ': the theme and the place stay').toBe(want);
  // dabartinė vieta pažymėta „Tu čia“, kita - ne
  await expect(p.locator('.iv-r [data-pick="' + id + '"]')).toHaveClass(/\bon\b/); await expect(p.locator('.iv-r [data-pick].on')).toHaveCount(1);
  await expect(p.locator('.iv-l [data-use="' + id + '"]')).toBeDisabled(); await expect(p.locator('.iv-l [data-use="' + id + '"]')).toContainText('Tu čia');
}
const close = async p => { await p.locator('.dl-x').click(); await expect(p.locator('.dl-sheet')).toBeHidden(); await p.waitForTimeout(600); };

/** Kas matosi namie: daiktų ir kovotojo vietos, ar jie paspaudžiami (niekas jų neuždengia), vietos duomenys, ar neliko kitų mygtukų */
const scene = async p => {
  await expect.poll(async () => (await snapshot(p)).on.chest, { message: 'the painted inventory is active after opening the home scene', timeout: 6000 }).toBe(true);
  return snapshot(p);
};
const snapshot = p => p.evaluate(() => {
  const dl = document.getElementById('dl'), q = s => document.querySelector(s);
  const vis = e => { if (!e || e.hidden || !e.offsetWidth) return false; const c = getComputedStyle(e); return c.visibility !== 'hidden' && +c.opacity > .1; };
  const box = s => { const e = q(s); if (!vis(e)) return null; const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); };
  const top = s => { const e = q(s); if (!vis(e)) return false; const b = e.getBoundingClientRect(), h = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!h && (h === e || e.contains(h)); };
  const m = (GameArt.kadras || {}).me || {}, cs = getComputedStyle(document.body);
  return {
    v225: m.v225 || '', fit: !!m.fit, chest: m.chest ? m.chest.map(Math.round) : null, hx: m.hero ? Math.round(m.hero[0]) : null, furniture: !!(m.bed || m.med), tall: innerWidth <= innerHeight,
    fonas: cs.getPropertyValue('--fonas'), bg: getComputedStyle(document.body, '::before').backgroundImage, gylis: cs.getPropertyValue('--gylis').trim(), vieta: cs.getPropertyValue('--vieta').trim(),
    cls: ['painted-chest', 'chest-up', 'mirror-dock', 'mirror-up', 'mirror-side', 'props-low'].filter(c => dl.classList.contains(c)),
    svgChest: getComputedStyle(q('.dl-chest svg')).visibility,
    b: { chest: box('.dl-chest'), chestLb: box('.dl-chest .lb'), mirror: box('.dl-mirror'), mirrorLb: box('.dl-mirror .lb'), hero: box('.dl-hero .dl-hit'), pet: box('.dl-pet'), vpet: box('.dl-vpet'), pan: box('.dl-pan'), tools: box('.dl-tools') },
    on: { chest: top('.dl-chest'), mirror: top('.dl-mirror'), hero: top('.dl-hero .dl-hit') },
    lost: ['.dl-tools [data-s="top"]', '.dl-tools [data-s="mus"]', '.dl-tools [data-s="snd"]', '.dl-tools [data-s="help"]', '.dl-play', '.dl-st [data-state="meditacija"]'].filter(s => !vis(q(s))),
    W: innerWidth, H: innerHeight, sx: document.documentElement.scrollWidth
  };
});
const cross = (a, b) => !!a && !!b && a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1;
/** Niekas neužlenda: skrynia ir veidrodis (kiekvienas ir jo užrašas - po, virš ar šone), kovotojas, gyvūnėlis, skydelis, viršaus mygtukai; viskas paspaudžiama ir ekrane */
function apart(s, label) {
  const b = s.b, diag = label + ' ' + JSON.stringify(s);
  const of = { chest: [b.chest, b.chestLb], mirror: [b.mirror, b.mirrorLb], fighter: [b.hero], pet: [b.pet], 'place friend': [b.vpet], panel: [b.pan], 'top buttons': [b.tools] };
  const hit = (x, y) => of[x].some(a => of[y].some(c => cross(a, c)));
  for (const [x, y] of [['chest', 'mirror'], ['chest', 'fighter'], ['mirror', 'fighter'], ['mirror', 'pet'], ['mirror', 'place friend'], ['chest', 'pet'], ['chest', 'place friend'],
    ['chest', 'panel'], ['mirror', 'panel'], ['mirror', 'top buttons']]) expect(hit(x, y), x + '/' + y + ' do not overlap: ' + diag).toBe(false);
  expect(s.on, 'chest, mirror and fighter can be pressed: ' + diag).toEqual({ chest: true, mirror: true, hero: true });
  for (const k of ['chest', 'mirror']) { const r = b[k]; expect(!!r && r[0] >= 0 && r[1] >= 0 && r[2] <= s.W && r[3] <= s.H, k + ' fully on the screen: ' + diag).toBe(true); }
  expect(s.lost, 'no button lost: ' + diag).toEqual([]); expect(s.sx, 'no sideways scroll: ' + diag).toBeLessThanOrEqual(s.W);
}
/** Vietos piešinys ir baldai: platus - nupiešta skrynia yra Inventorius (be antros, pieštos), 02 - su futonu ir pagalvėle, 16 - be jų; stačias - be baldų, daiktai juostoje */
function placeCheck(s, id, width) {
  const diag = id + ' ' + width + ' ' + JSON.stringify(s), pic = 'places-v232/' + id + (s.tall ? '-m' : '') + '.webp';
  expect(s.v225, 'its own place: ' + diag).toBe(id);
  expect(s.vieta, 'its own --vieta: ' + diag).toBe(id);
  expect(s.fonas, 'its own picture: ' + diag).toContain(pic);
  expect(s.bg, 'the picture really painted behind the scene: ' + diag).toContain(pic);
  expect(s.fonas.includes('places-v225') || s.bg.includes('places-v225'), 'not a retired v2.25 picture: ' + diag).toBe(false);
  expect(s.fonas.includes('/deep/') || s.gylis !== '1', 'no deep picture: ' + diag).toBe(false);
  expect(s.furniture, (NEW[id].bed && !s.tall ? 'the painted futon and cushion are used: ' : 'no painted bed or cushion: ') + diag).toBe(NEW[id].bed && !s.tall);
  if (s.tall) { expect(s.chest === null && s.cls.includes('props-low') && !s.cls.includes('painted-chest'), 'tall: no painted furniture, chest and mirror in the band ' + diag).toBe(true); return; }
  expect(s.fit && s.cls.includes('painted-chest') && s.svgChest === 'hidden', 'wide: the painted chest is the inventory, no second chest ' + diag).toBe(true);
  const c = s.b.chest; expect(Math.abs((c[0] + c[2]) / 2 - s.chest[0]), 'the button sits on the painted chest ' + diag).toBeLessThanOrEqual(3);
  expect(NEW[id].side === 'left' ? s.chest[0] < s.W * .3 && s.chest[0] < s.hx : s.chest[0] > s.W * .75 && s.chest[0] > s.hx, 'the chest stays on its own side ' + diag).toBe(true);
}
/** Skrynia → Inventorius, veidrodis → Kovotojai, (16 - dar Pagalba, Lyderiai, Žaisti ir glostymas), kovotojas - judesys be lango */
async function press(p, all) {
  const sheet = p.locator('.dl-sheet');
  await p.locator('.dl-chest').click(); await expect(sheet).toBeVisible(); await expect(sheet).toHaveAttribute('data-s', 'inv'); await close(p);
  await p.locator('.dl-mirror').click(); await expect(sheet).toBeVisible(); await expect(sheet).toHaveAttribute('data-tab', 'chars'); await close(p);
  if (all) {
    for (const [s, sel] of [['help', '.dl-tools [data-s="help"]'], ['top', '.dl-tools [data-s="top"]'], ['play', '.dl-play']]) { await p.locator(sel).click(); await expect(sheet).toHaveAttribute('data-s', s); await close(p); }
    await p.waitForFunction(() => document.querySelector('.dl-hero canvas.ink-hero')?._w && document.querySelector('.dl-pet canvas.ink-pet')?._w, null, { timeout: 6000 });
    await p.locator('.dl-pet .dl-hit').click();
    await p.waitForFunction(() => !!document.querySelector('.dl-hero .ink-hero')?._rpat, null, { timeout: 3500 });
    await p.waitForFunction(() => !document.querySelector('.dl-hero .ink-hero')._rpat, null, { timeout: 5000 });
  }
  await p.locator('.dl-hero .dl-hit').click(); await p.waitForTimeout(1500); await expect(sheet).toBeHidden();
}
/** Naujienos: ta pati kamera (±2 px), įprastas piešinys (--gylis 1), slinkti žemyn nėra kur */
async function news(p, id, c0) {
  await p.goto('naujienos.php');
  await expect(p.locator('body')).toHaveClass(/\bscena\b/);
  const read = () => p.evaluate(() => {
    const b = document.body, cs = getComputedStyle(b), s = b.style;
    return { vieta: cs.getPropertyValue('--vieta').trim(), gylis: cs.getPropertyValue('--gylis').trim(), bg: getComputedStyle(b, '::before').backgroundImage, cam: ['--sc-x', '--sc-y', '--sc-w', '--sc-h'].map(k => Math.round(parseFloat(s.getPropertyValue(k)) || 0)), shift: parseFloat(s.getPropertyValue('--fs-y')) || 0 };
  });
  const n = await read();
  expect(n.vieta === id && n.gylis === '1' && same(n.cam, c0, 2) && n.bg.includes('places-v232/' + id), 'news: the same place and view ' + JSON.stringify([n, c0])).toBe(true);
  await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await cam(p);
  expect((await read()).shift, 'no camera drift on scroll').toBe(0);
}
/** v2.32: vietos draugo nebėra (GAME.catalog.places225 8-as laukas tuščias) - be gyvūnėlio vieta lieka tuščia, mygtukai vietoje */
async function noFriend(p, id, hid) {
  sql(`UPDATE game_heroes SET pet_id = NULL WHERE id = ${+hid}`); await dojo(p);
  const v = await p.evaluate(() => ({ vpet: document.querySelector('.dl-vpet').hidden, pet: document.querySelector('.dl-pet').hidden, src: (GAME.catalog.places225 || []).map(q => q[7]) }));
  expect(v, 'without a pet no place friend comes: ' + JSON.stringify(v)).toEqual({ vpet: true, pet: true, src: ['', ''] });
  const s = await scene(p); expect(s.v225, 'still its own place').toBe(id); expect(s.b.vpet, 'no place friend on the screen').toBe(null); apart(s, id + ' without a pet');
}

for (const [width, height] of [[375, 812], [1440, 900]]) test(`v2.32 places 02 and 16: chosen in the inventory, kept after reload, buttons and view stay (${width})`, async ({ browser }) => {
  test.setTimeout(150_000); gameStyle('tusas');
  for (const id of Object.keys(NEW)) for (const f of ['', '-m', '-s']) expect(fs.existsSync(path.join(DIR, id + f + '.webp')), 'installed: places-v232/' + id + f + '.webp').toBe(true);
  const theme0 = mine(), p = await login(browser, ADMIN, width, height);
  let hid = 0, sp0 = '', pet0 = '';
  try {
    // pradžia - sena tamsi tema: rodoma 16, todėl pirmiausia keliaujama į 02
    restore('volcano');
    await dojo(p); hid = await p.evaluate(() => DL.hero().id); sp0 = await p.evaluate(() => DL.hero().species); pet0 = sql(`SELECT IFNULL(pet_id, '') FROM game_heroes WHERE id = ${+hid}`);
    for (const d of [{ action: 'test', all_items: 1 }, { action: 'gt', data: { tut: 'dojo' } }, { action: 'gt', data: { buddy: 'jellyfish' } }, { action: 'state', state: '' }, { action: 'save', data: { species: NEW['02'].hero } }]) {
      expect(await api(p, d), JSON.stringify(d)).toBe(true);
    }
    await dojo(p);
    // Katalogas: tik dvi vietos, be „antrosios“ ir be vietos draugo; kiekviena tema - į 02 arba 16; kolekcijoje - 2 vietos
    const cat = await p.evaluate(() => ({ list: GAME.catalog.places225.map(q => [q[0], q[1], q[2], q[3], q[7]]), urls: GAME.catalog.places225.map(q => [q[4], q[5], q[6]]), of: GAME.catalog.placeOf, book: DL.C.book.places }));
    expect(cat.list, 'the catalogue has only 02 and 16').toEqual([['02', 'nature', 'Už krioklio', 0, ''], ['16', 'space', 'Mėnulio ketera', 0, '']]);
    cat.urls.forEach((u, i) => { const id = ['02', '16'][i]; expect(u.map((x, j) => x.includes('places-v232/' + id + ['', '-m', '-s'][j] + '.webp')), id + ' wide, tall and tile pictures ' + JSON.stringify(u)).toEqual([true, true, true]); });
    expect(cat.of, 'every theme shows 02 or 16').toEqual({ light: '02', nature: '02', mountains: '02', sea: '02', dunes: '02', sakura: '02', autumn: '02', winter: '02', dojo: '02', dark: '16', aurora: '16', space: '16', volcano: '16' });
    expect(cat.book, 'the book counts the installed places').toBe(2);
    expect(await where(p), 'the saved volcano shows 16').toBe(at('16'));
    for (const id of ['02', '16']) {
      const here = at(id);
      await travel(p, id, here); await close(p);
      await expect.poll(mine, { message: id + ': travel saves my theme' }).toBe(NEW[id].th);
      const c0 = await cam(p), s0 = await scene(p); placeCheck(s0, id, width); apart(s0, id + ' ' + width);
      expect(s0.b.vpet, 'no place friend').toBe(null);
      // v2.32: 16 - veidrodis nebe kairėje nuo kovotojo, o dešiniau gyvūnėlio ir kairiau nupieštos skrynios
      if (id === '16' && width === 1440) {
        const b = s0.b, mid = r => (r[0] + r[2]) / 2;
        expect(!s0.cls.includes('mirror-dock') && !!b.pet && !!b.mirror && mid(b.pet) < mid(b.mirror) && mid(b.mirror) < mid(b.chest), 'the mirror stands right of the pet, left of the painted chest ' + JSON.stringify(s0)).toBe(true);
      }
      if (fs.existsSync(SHOTS)) await p.screenshot({ path: path.join(SHOTS, 'R15b-' + id + '-' + width + '.png') });
      await press(p, id === '16');
      expect(same(await cam(p), c0), id + ': no camera jump after the buttons').toBe(true);
      if (width === 1440) {   // planšetė gulsčiai: nupiešta skrynia vis dar visa ir paspaudžiama
        await p.setViewportSize({ width: 1024, height: 768 }); await p.waitForTimeout(900);
        const s = await scene(p); placeCheck(s, id, 1024); apart(s, id + ' 1024');
        if (fs.existsSync(SHOTS)) await p.screenshot({ path: path.join(SHOTS, 'R15b-' + id + '-1024.png') });
        await p.setViewportSize({ width, height }); await p.waitForTimeout(900);
        expect(same(await cam(p), c0), id + ': back to the same view').toBe(true);
      }
      await dojo(p); expect(await where(p), id + ': kept after reload').toBe(here);
      await expect.poll(async () => same(await cam(p), c0), { message: id + ': the same view after reload' }).toBe(true);
      placeCheck(await scene(p), id, width);
      if (id === '02') expect(await api(p, { action: 'save', data: { species: NEW['16'].hero } }), NEW['16'].hero).toBe(true);
      await news(p, id, c0); await dojo(p);
    }
    await noFriend(p, '16', hid);
    noJsErrors(p);
  } finally {
    if (hid) {
      sql(`UPDATE game_heroes SET species = '${String(sp0).replace(/[^a-z0-9_-]/gi, '')}', pet_id = ${+pet0 || 'NULL'} WHERE id = ${+hid}`);
      sql(`UPDATE game_heroes SET home = JSON_SET(home, '$.state', '') WHERE id = ${+hid} AND JSON_VALID(home)`);
    }
    restore(theme0);
    await p.context().close();
  }
});

for (const [width, height] of [[375, 812], [1440, 900]]) test(`v2.32: retired themes show 02 or 16 and stay saved, a stale device choice changes nothing, 🎨 offers only the two places (${width})`, async ({ browser }) => {
  test.setTimeout(120_000); gameStyle('tusas');
  const theme0 = mine(), p = await login(browser, ADMIN, width, height);
  try {
    // Senas šio įrenginio įrašas (buvusi antroji vieta 14) - prieš kiekvieną puslapį; jo niekas nebeskaito
    await p.addInitScript(() => { try { localStorage.setItem('dojo-vieta', '14'); } catch (e) {} });
    await dojo(p);
    for (const d of [{ action: 'gt', data: { tut: 'dojo' } }, { action: 'state', state: '' }]) expect(await api(p, d), JSON.stringify(d)).toBe(true);
    for (const [saved, id] of [['sakura', '02'], ['volcano', '16']]) {
      restore(saved);
      await dojo(p);
      expect(await where(p), saved + ': shown as ' + id + ', no html[data-vieta]').toBe(at(id));
      expect(await p.evaluate(() => [document.body.classList.contains('theme-dark'), localStorage.getItem('dojo-vieta')]), saved + ': colours of the shown place, the stale value is ignored').toEqual([NEW[id].th === 'space', '14']);
      placeCheck(await scene(p), id, width);
      expect(mine(), saved + ': the saved theme is not changed').toBe(saved);
      // 🎨: tik dvi vietos, jų pavadinimais ir plytelėmis; pažymėta rodomoji
      const sw = await swatches(p);
      expect(sw.map(x => x.slice(0, 3)), '🎨 has exactly the two places ' + JSON.stringify(sw)).toEqual([['nature', 'Už krioklio', id === '02'], ['space', 'Mėnulio ketera', id === '16']]);
      expect([sw[0][3].includes('places-v232/02-s.webp'), sw[1][3].includes('places-v232/16-s.webp')], '🎨 thumbnails are the place tiles ' + JSON.stringify(sw)).toEqual([true, true]);
    }
    // 🎨 perjungia tarp dviejų vietų; perkrovus lieka; stale „dojo-vieta“ vis dar nieko nekeičia
    for (const id of ['02', '16']) {
      await pick(p, NEW[id].th);
      await expect.poll(() => where(p), { message: '🎨 ' + id }).toBe(at(id));
      await expect.poll(mine, { message: '🎨 saves my theme' }).toBe(NEW[id].th);
      await dojo(p); expect(await where(p), id + ': kept after reload').toBe(at(id)); placeCheck(await scene(p), id, width);
      expect((await swatches(p)).filter(x => x[2]).map(x => x[0]), id + ': the chosen one is marked').toEqual([NEW[id].th]);
    }
    noJsErrors(p);
  } finally {
    restore(theme0);
    await p.context().close();
  }
});
