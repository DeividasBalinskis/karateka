// v2.25 Dojo vieta tuo pačiu vaizdu Dojo, Naujienose ir Pamokose (assets/vietos.js - viena kamera): piešinio vieta ir dydis sutampa ±2 px (375 × 812 ir 1440 × 900),
// persijungus kovotoją fonas nejuda. v2.32: žaidėjams - tik dvi vietos, 02 „Už krioklio“ (gamta) ir 16 „Mėnulio ketera“ (kosmosas), nauji piešiniai places-v232/;
// gilių piešinių nebėra (--gylis 1), antrųjų vietų (html[data-vieta], „dojo-vieta“) - irgi; plytelės ir sąrašai - tie patys nauji failai.
// Tema keičiama tik puslapyje (paskyra nekeičiama), kovotojas grąžinamas.
const { test, expect } = require('@playwright/test');
const { login, gameStyle, noJsErrors, sql } = require('./helpers');

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
// [tema, kuri vieta rodoma] - abi žaidėjų vietos (app/themes.php PLACES_PLAY)
const PLACES = [['nature', '02'], ['space', '16']];

/** Kamera (--sc-*, ką nustatė Dojo ar vietos.js) ir kas iš tikrųjų nupiešta (body::before, kai perėjimas baigėsi): kairė, viršus, plotis, aukštis be gylio, gylis, failas */
const rect = p => p.evaluate(async () => {
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const b = document.body, c = getComputedStyle(b, '::before'), M = new DOMMatrix(c.transform), g = parseFloat(getComputedStyle(b).getPropertyValue('--gylis')) || 1, v = k => parseFloat(b.style.getPropertyValue(k)) || 0;
  const w = v('--sc-w'), cam = { x: Math.round((innerWidth - w) / 2 + v('--sc-x')), y: v('--sc-y'), w, h: v('--sc-h') };
  const seen = { x: Math.round(M.m41 + parseFloat(c.left)), y: Math.round(M.m42 + parseFloat(c.top)), w: Math.round(parseFloat(c.width)), h: Math.round(parseFloat(c.height) / g) };
  return { cam, seen, g, scena: b.classList.contains('scena'), src: (c.backgroundImage.match(/url\("?([^")]+)/) || [])[1] || '', fs: b.style.getPropertyValue('--fs-y') };
});
const near = (a, b) => ['x', 'y', 'w', 'h'].every(k => Math.abs(a[k] - b[k]) <= 2);
/** Tik šiame puslapyje: tema (kosmosas - tamsi); Dojo perskaičiuoja kaip pasikeitus langui */
const pick = (p, th) => p.evaluate(th => {
  document.body.dataset.theme = th; document.body.classList.toggle('theme-dark', th === 'space'); window.scrollTo(0, 0); dispatchEvent(new Event('resize'));
}, th);
const dojo = async p => { await p.goto('dojo.php'); await p.waitForFunction(() => window.DL && DL.hero() && document.querySelector('.dl-home .dl-hero canvas.ink-hero') && document.body.classList.contains('scena')); };

for (const [width, height] of [[375, 812], [1440, 900]]) test(`Dojo place: the same view in the Dojo, news and lessons; it stays when the fighter changes (${width})`, async ({ browser }) => {
  test.setTimeout(180_000); gameStyle('tusas');
  const p = await login(browser, 'info@karateka.lt', width, height), tall = width <= height; let hid = 0, was = '';
  try {
    await dojo(p); hid = await p.evaluate(() => DL.hero().id); was = await p.evaluate(() => DL.hero().species);
    for (const d of [{ action: 'test', all_items: 1 }, { action: 'gt', data: { tut: 'dojo' } }]) expect(await p.evaluate(async d => !!(await DL.api(d)).ok, d), JSON.stringify(d)).toBe(true);
    await dojo(p);
    // v2.32: tik dvi vietos, ir plati, ir stati, ir plytelė - nauji places-v232 failai (senų places-v225 nebėra)
    expect(await p.evaluate(() => (GAME.catalog.places225 || []).map(l => l[0]).join(' ')), 'only the two places').toBe('02 16');
    expect(await p.evaluate(() => (GAME.catalog.places225 || []).every(l => [['', 4], ['-m', 5], ['-s', 6]].every(([s, i]) => String(l[i]).includes('/places-v232/' + l[0] + s + '.webp')))), 'wide, tall and tile pictures are the new ones').toBe(true);
    const D = {};
    for (const [th, id] of PLACES) {
      await pick(p, th); await p.waitForTimeout(700);   // Dojo fonas pereina per .5 s
      const r = D[id] = await rect(p), diag = id + ' ' + JSON.stringify(r);
      expect(r.scena && r.cam.w > 0 && near(r.seen, r.cam), 'Dojo draws its camera ' + diag).toBe(true);
      expect(r.g, 'no deep picture: depth 1 ' + diag).toBe(1);
      expect(r.src.includes('/places-v232/' + id + (tall ? '-m' : '') + '.webp') && !r.src.includes('places-v225'), 'its own new picture ' + diag).toBe(true);
    }
    // Kitas kovotojas (ir jo gyvūnėlis) - fonas tas pats; likęs senas antrosios vietos įrašas („dojo-vieta“ šiame įrenginyje) nieko nekeičia
    expect(await p.evaluate(async () => !!(await DL.api({ action: 'save', data: { species: 'gorilla' } })).ok), 'another fighter').toBe(true);
    await p.evaluate(() => { try { localStorage.setItem('dojo-vieta', '14'); } catch (e) {} });
    await dojo(p); await pick(p, 'nature'); await p.waitForTimeout(700);
    const other = await rect(p), alt = await p.evaluate(() => document.documentElement.dataset.vieta || '');
    expect(near(other.cam, D['02'].cam), 'the picture does not move when the fighter changes ' + JSON.stringify([other.cam, D['02'].cam])).toBe(true);
    expect(other.src === D['02'].src && other.g === 1 && alt === '', 'an old second place left in this browser changes nothing ' + JSON.stringify([other, alt])).toBe(true);
    await p.evaluate(() => { try { localStorage.removeItem('dojo-vieta'); } catch (e) {} });

    for (const u of ['naujienos.php', 'pamokos.php']) for (const [th, id] of PLACES) {
      await p.goto(u); await pick(p, th); await p.waitForTimeout(250);
      const r = await rect(p), diag = u + ' ' + id + ' ' + JSON.stringify([r, D[id]]);
      expect(r.scena, 'the Dojo place, not the old travelling picture ' + diag).toBe(true);
      expect(near(r.cam, D[id].cam) && near(r.seen, D[id].seen), 'the same view as the Dojo, within 2 px ' + diag).toBe(true);
      expect(r.g === D[id].g && r.src === D[id].src, 'the same picture and depth ' + diag).toBe(true);
      expect(r.fs, 'top of the page: nothing moved yet ' + diag).toBe('');
    }
    noJsErrors(p);
  } finally {
    if (hid && was) sql(`UPDATE game_heroes SET species = '${String(was).replace(/[^a-z0-9_-]/gi, '')}' WHERE id = ${+hid}`);
    await p.context().close();
  }
});
