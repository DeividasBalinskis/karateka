// v2.25 Dojo vieta tuo pačiu vaizdu Dojo, Naujienose ir Pamokose (assets/vietos.js - viena kamera): piešinio vieta ir dydis sutampa ±2 px (375 × 812 ir 1440 × 900),
// persijungus kovotoją fonas nejuda. Gilūs piešiniai (places-v225/deep/) - visoms 14 pagal numerį (14 ir 02 - ta pati tema, kiekviena savo), gylis - platus 2, stačias išmatuotas;
// viršutinė scena - ten pat, kur įprastas piešinys; plytelės ir sąrašai - įprasti failai. Tema ir antroji vieta keičiamos tik puslapyje (paskyra nekeičiama), kovotojas grąžinamas.
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');
const { login, gameStyle, noJsErrors, sql } = require('./helpers');

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
const DEEP = path.join(__dirname, '..', '..', 'public_html', 'img', 'zaidimas', 'ink-shadow', 'places-v225', 'deep');
// [tema, html[data-vieta], kuri vieta rodoma] - visos 14 (14 - antroji gamtos)
const PLACES = [['autumn', '', '01'], ['nature', '', '02'], ['sea', '', '03'], ['dark', '', '04'], ['light', '', '05'], ['volcano', '', '06'], ['mountains', '', '07'],
  ['dunes', '', '08'], ['sakura', '', '09'], ['winter', '', '10'], ['dojo', '', '11'], ['aurora', '', '12'], ['space', '', '13'], ['nature', '14', '14']];
// Gylis: platus - 2 (scena - viršutinė pusė), stačias - išmatuotas (app/themes.php PLACES_V225_DEEP_TALL); gilaus failo nėra - 1
const TALL = { '01': 1.91, '02': 2, '03': 2, '04': 1.81, '05': 1.68, '06': 1.85, '07': 2, '08': 1.78, '09': 1.78, '10': 2.15, '11': 1.72, '12': 1.8, '13': 2, '14': 1.87 };
const deep = (id, tall) => fs.existsSync(path.join(DEEP, id + (tall ? '-m' : '') + '.webp'));
const depth = (id, tall) => deep(id, tall) ? (tall ? TALL[id] : 2) : 1;

/** Kamera (--sc-*, ką nustatė Dojo ar vietos.js) ir kas iš tikrųjų nupiešta (body::before, kai perėjimas baigėsi): kairė, viršus, plotis, aukštis be gylio, gylis, failas */
const rect = p => p.evaluate(async () => {
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const b = document.body, c = getComputedStyle(b, '::before'), M = new DOMMatrix(c.transform), g = parseFloat(getComputedStyle(b).getPropertyValue('--gylis')) || 1, v = k => parseFloat(b.style.getPropertyValue(k)) || 0;
  const w = v('--sc-w'), cam = { x: Math.round((innerWidth - w) / 2 + v('--sc-x')), y: v('--sc-y'), w, h: v('--sc-h') };
  const seen = { x: Math.round(M.m41 + parseFloat(c.left)), y: Math.round(M.m42 + parseFloat(c.top)), w: Math.round(parseFloat(c.width)), h: Math.round(parseFloat(c.height) / g) };
  return { cam, seen, g, scena: b.classList.contains('scena'), src: (c.backgroundImage.match(/url\("?([^")]+)/) || [])[1] || '', fs: b.style.getPropertyValue('--fs-y') };
});
const near = (a, b) => ['x', 'y', 'w', 'h'].every(k => Math.abs(a[k] - b[k]) <= 2);
/** Tik šiame puslapyje: tema ir antroji vieta (kaip „dojo-vieta“ šiame įrenginyje); Dojo perskaičiuoja kaip pasikeitus langui */
const pick = (p, th, alt) => p.evaluate(([th, alt]) => {
  if (alt) document.documentElement.dataset.vieta = alt; else delete document.documentElement.dataset.vieta;
  document.body.dataset.theme = th; document.body.classList.remove('theme-dark'); window.scrollTo(0, 0); dispatchEvent(new Event('resize'));
}, [th, alt]);
const dojo = async p => { await p.goto('dojo.php'); await p.waitForFunction(() => window.DL && DL.hero() && document.querySelector('.dl-home .dl-hero canvas.ink-hero') && document.body.classList.contains('scena')); };

for (const [width, height] of [[375, 812], [1440, 900]]) test(`Dojo place: the same view in the Dojo, news and lessons; it stays when the fighter changes (${width})`, async ({ browser }) => {
  test.setTimeout(180_000); gameStyle('tusas');
  const p = await login(browser, 'info@karateka.lt', width, height), tall = width <= height; let hid = 0, was = '';
  try {
    await dojo(p); hid = await p.evaluate(() => DL.hero().id); was = await p.evaluate(() => DL.hero().species);
    for (const d of [{ action: 'test', all_items: 1 }, { action: 'gt', data: { tut: 'dojo' } }]) expect(await p.evaluate(async d => !!(await DL.api(d)).ok, d), JSON.stringify(d)).toBe(true);
    await dojo(p);
    expect(await p.evaluate(() => (GAME.catalog.places225 || []).length), 'places are there').toBeGreaterThanOrEqual(13);
    expect(await p.evaluate(() => (GAME.catalog.places225 || []).every(l => !/\/deep\//.test([l[4], l[5], l[6]].join(' ')))), 'tiles and lists keep the usual pictures').toBe(true);
    const D = {};
    for (const [th, alt, id] of PLACES) {
      await pick(p, th, alt); await p.waitForTimeout(700);   // Dojo fonas pereina per .5 s
      const r = D[id] = await rect(p), diag = id + ' ' + JSON.stringify(r);
      expect(r.scena && r.cam.w > 0 && near(r.seen, r.cam), 'Dojo draws its camera ' + diag).toBe(true);
      expect(r.g, 'depth by place number (portrait - measured) ' + diag).toBe(depth(id, tall));
      expect(/\/deep\//.test(r.src) && r.src.includes('/deep/' + id + (tall ? '-m' : '') + '.webp'), 'its own deep picture ' + diag).toBe(deep(id, tall));
    }
    // Kitas kovotojas (ir jo gyvūnėlis) - fonas tas pats
    expect(await p.evaluate(async () => !!(await DL.api({ action: 'save', data: { species: 'gorilla' } })).ok), 'another fighter').toBe(true);
    await dojo(p); await pick(p, 'nature', ''); await p.waitForTimeout(700);
    const other = await rect(p);
    expect(near(other.cam, D['02'].cam), 'the picture does not move when the fighter changes ' + JSON.stringify([other.cam, D['02'].cam])).toBe(true);

    for (const u of ['naujienos.php', 'pamokos.php']) for (const [th, alt, id] of PLACES) {
      await p.goto(u); await pick(p, th, alt); await p.waitForTimeout(250);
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
