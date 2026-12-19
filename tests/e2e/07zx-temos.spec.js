// Visos temos (app/themes.php): kiekviena turi savo piešinį, tekstas ant jo įskaitomas, antraštės mygtukai vienodo dydžio, nieko nereikia slinkti į šoną.
// Atsirado po v2.19: patikra nematė blankaus teksto ant piešinio, nevienodų ženkliukų ir uždengto teksto.
const { test, expect } = require('@playwright/test');
const { sql, login, check, noJsErrors, gameStyle } = require('./helpers');
const { audit, overPicture } = require('./ux-audit');

const PAGES = ['naujienos.php', 'renginiai.php', 'paskyra.php', 'dojo.php'];
// v2.32: žaidėjas 🎨 renkasi tik iš dviejų vietų (nature - 02, space - 16), bet visos 13 temų lieka (svetainės numatytoji lankytojams, Budo, senos išsaugotos) - tikrinamos visos.
// Naujienose ir Dojo kiekviena tema rodo vieną iš dviejų vietų (places-v232), kituose puslapiuose - savo piešinį
const THEMES = [['light', false], ['nature', false], ['mountains', false], ['sea', false], ['dunes', false], ['sakura', false], ['autumn', false], ['winter', false], ['dojo', false],
  ['dark', true], ['aurora', true], ['space', true], ['volcano', true]];

for (const [w, h] of [[1440, 900], [375, 812]]) {
  test(`every theme is readable over its picture (${w} px)`, async ({ browser }) => {
    test.setTimeout(6 * 60 * 1000);
    gameStyle('tusas');
    sql("INSERT INTO site_settings (name, value) VALUES ('game_access', 'all') ON DUPLICATE KEY UPDATE value = 'all'");
    const p = await login(browser, 'narys@karateka.test', w, h);
    for (const u of PAGES) {
      await p.goto(u);
      await p.waitForTimeout(900);
      const themes = THEMES, place = await p.evaluate(() => document.body.matches('.fono-slinktis, .dl-page'));
      if (u === PAGES[0]) check('the player picks from the two places', (await p.evaluate(() => [...document.querySelectorAll('.theme-pick[data-scope="me"] [data-theme-id]')].map(b => b.dataset.themeId).join(' '))) === 'nature space');
      const pics = new Set(), bad = [];
      for (const [t, dark] of themes) {
        const pic = await p.evaluate(async ([t, dark]) => {
          document.body.dataset.theme = t; document.body.classList.toggle('theme-dark', dark);
          const m = getComputedStyle(document.body, '::before').backgroundImage.match(/url\("([^"]+)"\)/); if (!m) return '';
          const i = new Image(); i.src = m[1]; await i.decode().catch(() => {}); return i.naturalWidth ? m[1] : '';
        }, [t, dark]);
        if (!pic) bad.push(t + ': nėra piešinio'); pics.add(pic);
        await p.waitForTimeout(350);
        let low = await overPicture(p, 3.6); if (low.length) { await p.waitForTimeout(500); low = await overPicture(p, 3.6); }   // spalva galėjo dar keistis
        for (const b of low) bad.push(t + ': ' + b);
      }
      if (place) check(`${u}: every theme shows one of the two Dojo places`, pics.size === 2 && [...pics].every(s => /places-v232\/(02|16)(-m)?\.webp/.test(s)), [...pics].join(' '));
      else check(`${u}: a picture of its own for every theme`, pics.size === themes.length, String(pics.size));
      check(`${u}: text can be read in every theme`, !bad.length, bad.slice(0, 12).join(' | '));
      const rows = (await p.evaluate(audit, { w, first: true })).filter(r => ['scroll', 'uneven', 'cards', 'over', 'clip'].includes(r[0]));
      check(`${u}: even buttons, nothing covered, nothing cut off`, !rows.length, rows.slice(0, 8).map(r => r.join(' ')).join(' | '));
    }
    noJsErrors(p);
    await p.context().close();
  });
}

test('changing pages: a click right away reaches the new page, and the picture stands still when the Dojo opens', async ({ browser }) => {
  const p = await login(browser, 'info@karateka.lt', 1440, 900);
  for (let i = 0; i < 3; i++) {
    await p.goto('naujienos.php'); await p.waitForTimeout(300);
    await p.evaluate(() => { location.href = 'pamokos.php'; });
    await p.waitForURL('**/pamokos.php'); await p.waitForLoadState('domcontentloaded');
    await p.evaluate(() => addEventListener('click', (e) => { e.preventDefault(); window.__hit = e.target.tagName; }, true));
    await p.mouse.click(700, 500);
    expect(await p.evaluate(() => window.__hit), 'the click is not lost in a page transition').not.toBe('HTML');
  }
  await p.goto('dojo.php'); await p.waitForFunction(() => document.body.classList.contains('scena'));
  const left = () => p.evaluate(() => { const c = getComputedStyle(document.body, '::before'), w = parseFloat(c.width), x = new DOMMatrix(c.transform).m41; return Math.round(innerWidth / 2 + x); });
  const first = await left(); await p.waitForTimeout(700);
  expect(first, 'the landscape does not slide in').toBe(await left());
});
