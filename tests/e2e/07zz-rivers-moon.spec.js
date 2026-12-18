// R11 (v2.27): dvi naujos Dojo vietos - 15 „Ūdros vingis“ (gamta, nupiešta skrynia kairėje) ir 16 „Mėnulio ketera“ (kosmosas, skrynia dešinėje), be lovos ir pagalvėlės.
// Tikrai pasirenkamos Inventorius → Vietos (375 ir 1440, plačiame dar 1024), tarp jų - ankstesnės (02, 14, 13); perkrovus lieka. Kovotojas, skrynia ir veidrodis paspaudžiami
// ir atveria savo skiltis, niekas neužlenda vienas ant kito, kamera nešokinėja; Naujienose - tas pats vaizdas, be gilaus piešinio ir slinkimo. Vietos draugas (NN-pet.webp) -
// tik be gyvūnėlio, nespaudžiamas, pasitraukia atidarius langą ir medituojant. 15 - su K25 (vėjo drakonas), 16 - su K26 (nakties drakonas).
// Tik bandomoji paskyra ir įprasti testų duomenys; kovotojas, gyvūnėlis, tema ir veikla pabaigoje grąžinami. Nuotraukos - .ai/shots/R11-{15,16}-{375,1440,1024}.png
const { test, expect } = require('@playwright/test');
const fs = require('node:fs'), path = require('node:path');
const { login, gameStyle, noJsErrors, sql } = require('./helpers');

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
const ADMIN = 'info@karateka.lt', ROOT = path.join(__dirname, '..', '..'), SHOTS = path.join(ROOT, '.ai', 'shots');
const DIR = path.join(ROOT, 'public_html', 'img', 'zaidimas', 'ink-shadow', 'places-v225');
const NEW = { '15': { th: 'nature', name: 'Ūdros vingis', hero: 'shark', side: 'left' }, '16': { th: 'space', name: 'Mėnulio ketera', hero: 'moonwolf', side: 'right' } };

const api = (p, d) => p.evaluate(async d => !!(await DL.api(d)).ok, d);
const dojo = async p => {
  await p.goto('dojo.php');
  await p.waitForFunction(() => window.DL && DL.hero() && document.querySelector('.dl-home .dl-hero canvas') && document.body.classList.contains('scena'));
  await p.waitForTimeout(700);
};
/** tema, html[data-vieta], kas įsiminta šiame įrenginyje, kurią vietą piešia Dojo */
const where = p => p.evaluate(() => [document.body.dataset.theme, document.documentElement.dataset.vieta || '', localStorage.getItem('dojo-vieta') || '', ((GameArt.kadras || {}).me || {}).v225 || ''].join());
/** Kamera (assets/vietos.js): --sc-x, --sc-y, --sc-w, --sc-h */
const cam = p => p.evaluate(async () => {
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const s = document.body.style; return ['--sc-x', '--sc-y', '--sc-w', '--sc-h'].map(k => Math.round(parseFloat(s.getPropertyValue(k)) || 0));
});
const same = (a, b, d = 1) => a.every((v, i) => Math.abs(v - b[i]) <= d);

/** Inventorius → Vietos → plytelė → „Keliauti“; po to tema ir vieta nebesikeičia (nekovoja tarpusavyje) */
async function travel(p, id, want) {
  if (await p.locator('.dl-sheet').isHidden()) await p.locator('.dl-chest').click();
  await p.locator('.iv-t [data-s="places"]').click();
  const tile = p.locator('.iv-r [data-pick="' + id + '"]');
  if (NEW[id]) {
    const t = await tile.evaluate(b => ({ name: b.querySelector('b').textContent.trim(), src: (b.querySelector('img') || {}).src || '' }));
    expect(t.name, id + ': its name on the tile').toBe(NEW[id].name); expect(t.src, id + ': its own tile picture').toContain('places-v225/' + id + '-s.webp');
  }
  await tile.click(); await p.locator('.iv-l [data-use="' + id + '"]').click();
  await expect.poll(() => where(p), { message: 'travel to ' + id }).toBe(want);
  await p.waitForTimeout(800); expect(await where(p), id + ': the theme and the place stay').toBe(want);
}
const close = async p => { await p.locator('.dl-x').click(); await expect(p.locator('.dl-sheet')).toBeHidden(); await p.waitForTimeout(600); };

/** Kas matosi namie: daiktų ir kovotojo vietos, ar jie paspaudžiami (niekas jų neuždengia), vietos duomenys, ar neliko kitų mygtukų */
const scene = p => p.evaluate(() => {
  const dl = document.getElementById('dl'), q = s => document.querySelector(s);
  const vis = e => { if (!e || e.hidden || !e.offsetWidth) return false; const c = getComputedStyle(e); return c.visibility !== 'hidden' && +c.opacity > .1; };
  const box = s => { const e = q(s); if (!vis(e)) return null; const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); };
  const top = s => { const e = q(s); if (!vis(e)) return false; const b = e.getBoundingClientRect(), h = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!h && (h === e || e.contains(h)); };
  const m = (GameArt.kadras || {}).me || {}, cs = getComputedStyle(document.body);
  return {
    v225: m.v225 || '', fit: !!m.fit, chest: m.chest ? m.chest.map(Math.round) : null, furniture: !!(m.bed || m.med), tall: innerWidth <= innerHeight,
    fonas: cs.getPropertyValue('--fonas'), gylis: cs.getPropertyValue('--gylis').trim(), cls: ['painted-chest', 'chest-up', 'mirror-dock', 'mirror-up', 'mirror-side', 'props-low'].filter(c => dl.classList.contains(c)),
    svgChest: getComputedStyle(q('.dl-chest svg')).visibility,
    b: { chest: box('.dl-chest'), chestLb: box('.dl-chest .lb'), mirror: box('.dl-mirror'), mirrorLb: box('.dl-mirror .lb'), hero: box('.dl-hero .dl-hit'), pet: box('.dl-pet'), vpet: box('.dl-vpet'), pan: box('.dl-pan'), tools: box('.dl-tools') },
    on: { chest: top('.dl-chest'), mirror: top('.dl-mirror'), hero: top('.dl-hero .dl-hit') },
    lost: ['.dl-tools [data-s="top"]', '.dl-tools [data-s="mus"]', '.dl-tools [data-s="snd"]', '.dl-tools [data-s="help"]', '.dl-play', '.dl-st [data-state="meditacija"]'].filter(s => !vis(q(s))),
    W: innerWidth, H: innerHeight, sx: document.documentElement.scrollWidth
  };
});
const cross = (a, b) => !!a && !!b && a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1;
/** Niekas neužlenda: skrynia ir veidrodis (kiekvienas ir jo užrašas - po, virš ar šone), kovotojas, gyvūnėlis ar vietos draugas, skydelis, viršaus mygtukai; viskas paspaudžiama ir ekrane */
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
/** Vietos piešinys ir baldai: platus - nupiešta skrynia yra Inventorius (be antros, pieštos), lovos ir pagalvėlės nėra; stačias - be baldų, daiktai juostoje */
function placeCheck(s, id, width) {
  const diag = id + ' ' + width + ' ' + JSON.stringify(s);
  expect(s.v225, 'its own place: ' + diag).toBe(id);
  expect(s.fonas, 'its own picture: ' + diag).toContain('places-v225/' + id + (s.tall ? '-m' : '') + '.webp');
  expect(s.fonas.includes('/deep/') || s.gylis !== '1', 'no deep picture: ' + diag).toBe(false);
  expect(s.furniture, 'no painted bed or cushion: ' + diag).toBe(false);
  if (s.tall) { expect(s.chest === null && s.cls.includes('props-low') && !s.cls.includes('painted-chest'), 'tall: no painted furniture, chest and mirror in the band ' + diag).toBe(true); return; }
  expect(s.fit && s.cls.includes('painted-chest') && s.svgChest === 'hidden', 'wide: the painted chest is the inventory, no second chest ' + diag).toBe(true);
  const c = s.b.chest; expect(Math.abs((c[0] + c[2]) / 2 - s.chest[0]), 'the button sits on the painted chest ' + diag).toBeLessThanOrEqual(3);
  expect(NEW[id].side === 'left' ? s.chest[0] < s.W * .25 : s.chest[0] > s.W * .75, 'the chest stays on its own side ' + diag).toBe(true);
}
/** Skrynia → Inventorius, veidrodis → Kovotojai, (16 - dar Pagalba, Lyderiai, Žaisti ir glostymas), kovotojas - judesys be lango */
async function press(p, all) {
  const sheet = p.locator('.dl-sheet');
  await p.locator('.dl-chest').click(); await expect(sheet).toBeVisible(); await expect(sheet).toHaveAttribute('data-s', 'inv'); await close(p);
  await p.locator('.dl-mirror').click(); await expect(sheet).toBeVisible(); await expect(sheet).toHaveAttribute('data-tab', 'chars'); await close(p);
  if (all) {
    for (const [s, sel] of [['help', '.dl-tools [data-s="help"]'], ['top', '.dl-tools [data-s="top"]'], ['play', '.dl-play']]) { await p.locator(sel).click(); await expect(sheet).toHaveAttribute('data-s', s); await close(p); }
    await p.locator('.dl-pet .dl-hit').click();
    await p.waitForFunction(() => !!document.querySelector('.dl-hero .ink-hero')?._rpat, null, { timeout: 3500 });
    await p.waitForFunction(() => !document.querySelector('.dl-hero .ink-hero')._rpat, null, { timeout: 5000 });
  }
  await p.locator('.dl-hero .dl-hit').click(); await p.waitForTimeout(1500); await expect(sheet).toBeHidden();
}
/** Naujienos: ta pati kamera (±2 px), įprastas piešinys (--gylis 1), slinkti žemyn nėra kur */
async function news(p, id, c0) {
  await p.goto('naujienos.php'); await p.waitForTimeout(300);
  const n = await p.evaluate(() => {
    const b = document.body, cs = getComputedStyle(b), s = b.style, pg = window.DojoVietos && DojoVietos.page();
    return { vieta: cs.getPropertyValue('--vieta').trim(), gylis: cs.getPropertyValue('--gylis').trim(), scena: b.classList.contains('scena'), cam: ['--sc-x', '--sc-y', '--sc-w', '--sc-h'].map(k => Math.round(parseFloat(s.getPropertyValue(k)) || 0)), room: pg ? pg.room : -1, deep: pg ? pg.deep : null };
  });
  expect(n.scena && n.vieta === id && n.gylis === '1' && n.room === 0 && n.deep === false && same(n.cam, c0, 2), 'news: the same view, no deep picture, nothing to scroll ' + JSON.stringify([n, c0])).toBe(true);
}
/** Be gyvūnėlio: vietos draugas priekyje, tik paveikslėlis; pasitraukia atidarius langą ir medituojant */
async function friend(p, id, hid) {
  sql(`UPDATE game_heroes SET pet_id = NULL WHERE id = ${+hid}`); await dojo(p);
  const op = () => p.evaluate(() => +getComputedStyle(document.querySelector('.dl-vpet')).opacity);
  const v = await p.evaluate(() => {
    const e = document.querySelector('.dl-vpet'), b = e.getBoundingClientRect(), h = document.elementFromPoint(b.left + b.width / 2, b.top + b.height * .75), cs = getComputedStyle(e);
    return { hidden: e.hidden, w: Math.round(b.width), bg: cs.backgroundImage, pe: cs.pointerEvents, takes: !!h && e.contains(h), pet: !document.querySelector('.dl-pet').hidden };
  });
  expect(!v.hidden && v.w > 40 && v.bg.includes('places-v225/' + id + '-pet.webp') && v.pe === 'none' && !v.takes && !v.pet, 'without a pet the place friend rests in front, only a picture ' + JSON.stringify(v)).toBe(true);
  await expect.poll(op, { message: 'the place friend is seen' }).toBeGreaterThan(.9);
  apart(await scene(p), id + ' with the place friend');
  await p.locator('.dl-chest').click(); await expect(p.locator('.dl-sheet')).toBeVisible(); await expect.poll(op, { message: 'steps aside when a window opens' }).toBeLessThan(.1); await close(p);
  await expect.poll(op).toBeGreaterThan(.9);
  const med = p.locator('.dl-st [data-state="meditacija"]');
  await med.click(); await expect(med).toHaveAttribute('aria-pressed', 'true'); await expect.poll(op, { message: 'steps aside while meditating' }).toBeLessThan(.1);
  await med.click(); await expect(med).toHaveAttribute('aria-pressed', 'false'); await expect.poll(op).toBeGreaterThan(.9);
}

for (const [width, height] of [[375, 812], [1440, 900]]) test(`R11 places 15 and 16: chosen in the inventory, kept after reload, buttons and view stay (${width})`, async ({ browser }) => {
  test.setTimeout(150_000); gameStyle('tusas');
  for (const id of Object.keys(NEW)) for (const f of ['', '-m', '-s', '-pet']) expect(fs.existsSync(path.join(DIR, id + f + '.webp')), 'installed: places-v225/' + id + f + '.webp').toBe(true);
  const theme0 = sql(`SELECT IFNULL(theme, '') FROM accounts WHERE email = '${ADMIN}'`), p = await login(browser, ADMIN, width, height);
  let hid = 0, sp0 = '', pet0 = '';
  try {
    await dojo(p); hid = await p.evaluate(() => DL.hero().id); sp0 = await p.evaluate(() => DL.hero().species); pet0 = sql(`SELECT IFNULL(pet_id, '') FROM game_heroes WHERE id = ${+hid}`);
    for (const d of [{ action: 'test', all_items: 1 }, { action: 'gt', data: { tut: 'dojo' } }, { action: 'gt', data: { buddy: 'jellyfish' } }, { action: 'state', state: '' }, { action: 'save', data: { species: NEW['15'].hero } }]) {
      expect(await api(p, d), JSON.stringify(d)).toBe(true);
    }
    await dojo(p);
    for (const id of ['15', '16']) {
      const P = NEW[id], here = [P.th, id, id, id].join();
      if (id === '16') { await travel(p, '02', 'nature,,,02'); await travel(p, '14', 'nature,14,14,14'); }   // ankstesnės vietos - kaip anksčiau
      await travel(p, id, here); await close(p);
      const c0 = await cam(p), s0 = await scene(p); placeCheck(s0, id, width); apart(s0, id + ' ' + width);
      expect(s0.b.vpet, 'with a pet there is no place friend').toBe(null);
      if (id === '16' && width === 1440) expect(!s0.cls.includes('mirror-dock') && s0.b.mirror[2] <= s0.b.hero[0], 'the mirror stands left of the fighter ' + JSON.stringify(s0)).toBe(true);
      if (fs.existsSync(SHOTS)) await p.screenshot({ path: path.join(SHOTS, 'R11-' + id + '-' + width + '.png') });
      await press(p, id === '16');
      expect(same(await cam(p), c0), id + ': no camera jump after the buttons').toBe(true);
      if (width === 1440) {   // planšetė gulsčiai: nupiešta skrynia vis dar visa ir paspaudžiama
        await p.setViewportSize({ width: 1024, height: 768 }); await p.waitForTimeout(900);
        const s = await scene(p); placeCheck(s, id, 1024); apart(s, id + ' 1024');
        if (fs.existsSync(SHOTS)) await p.screenshot({ path: path.join(SHOTS, 'R11-' + id + '-1024.png') });
        await p.setViewportSize({ width, height }); await p.waitForTimeout(900);
        expect(same(await cam(p), c0), id + ': back to the same view').toBe(true);
      }
      await dojo(p); expect(await where(p), id + ': kept after reload').toBe(here); expect(same(await cam(p), c0), id + ': the same view after reload').toBe(true); placeCheck(await scene(p), id, width);
      if (id === '15') expect(await api(p, { action: 'save', data: { species: NEW['16'].hero } }), NEW['16'].hero).toBe(true);
      await news(p, id, c0); await dojo(p);
    }
    await friend(p, '16', hid);
    await travel(p, '13', 'space,,,13'); await close(p);
    noJsErrors(p);
  } finally {
    if (hid) {
      sql(`UPDATE game_heroes SET species = '${String(sp0).replace(/[^a-z0-9_-]/gi, '')}', pet_id = ${+pet0 || 'NULL'} WHERE id = ${+hid}`);
      sql(`UPDATE game_heroes SET home = JSON_SET(home, '$.state', '') WHERE id = ${+hid} AND JSON_VALID(home)`);
    }
    sql(`UPDATE accounts SET theme = ${theme0 ? `'${theme0.replace(/'/g, "''")}'` : 'NULL'} WHERE email = '${ADMIN}'`);
    await p.context().close();
  }
});
