// LTKF: „Kitos svetainės“ (Karateka ir Budo) viršuje, telefono meniu ir apačioje - pele ir klaviatūra; naujas dizainas:
// visuose viešuose puslapiuose be slinkimo į šoną (375 ir 1440), po vieną <h1>, antraštės iš eilės, be JS klaidų.
const { test } = require('@playwright/test');
const { sql, login, check, noJsErrors, BASE_URL } = require('./helpers');

const clean = () => { sql('DELETE FROM ltkf_pages'); sql("DELETE FROM site_settings WHERE name IN ('ltkf_menu', 'ltkf_nust', 'ltkf_mode', 'budo_url')"); };
const hrefs = (page, sel) => page.locator(sel).evaluateAll(as => as.map(a => a.getAttribute('href') || ''));
const focused = (page) => page.evaluate(() => (document.activeElement.querySelector('b') || document.activeElement).textContent.trim());

test('LTKF: other sites menu - mouse, keyboard, Escape, click outside; links stay on the same address', async ({ browser }) => {
  clean();
  const a = await login(browser, null, 1440, 900);
  await a.goto('ltkf/index.php');
  const btn = a.locator('.sites-btn'), list = a.locator('.sites-list'), open = async () => await list.isVisible() && await btn.getAttribute('aria-expanded') === 'true';
  check('closed at first', await btn.isVisible() && !(await list.isVisible()) && await btn.getAttribute('aria-expanded') === 'false');
  // Pele
  await btn.click();
  check('opens on click', await open());
  check('Karateka and Budo with a line about each', (await list.locator('b').allTextContents()).join() === 'Karateka,Budo' && (await list.locator('small').allTextContents()).every(t => t.trim().length > 5));
  await btn.click();
  check('second click closes', !(await open()));
  await btn.click();
  await a.locator('main h1').click();
  check('click outside closes', !(await open()));
  // Klaviatūra
  await btn.focus(); await a.keyboard.press('Enter');
  check('Enter opens', await open());
  await a.keyboard.press('Tab');
  check('Tab goes to Karateka', await focused(a) === 'Karateka', await focused(a));
  await a.keyboard.press('Tab');
  check('Tab goes to Budo', await focused(a) === 'Budo', await focused(a));
  await a.keyboard.press('Escape');
  check('Escape closes, focus back on the button', !(await open()) && await btn.evaluate(e => e === document.activeElement));
  await a.keyboard.press('ArrowDown');
  check('arrow down opens on the first link', await open() && await focused(a) === 'Karateka');
  // Adresai: tas pats adresas (test lieka test), tame pačiame lange, abu puslapiai atsidaro be prisijungimo
  for (const where of ['.sites-list', '.footer-sites']) {
    const list2 = await hrefs(a, where + ' a');
    check('two real links in ' + where, list2.length === 2 && list2.every(h => h && h !== '#' && !/^javascript:/i.test(h)), list2.join(' '));
    for (const h of list2) {
      const u = new URL(h, a.url());
      check('same address: ' + h, u.host === new URL(BASE_URL).host, u.href);
      const r = await a.request.get(u.href);
      check('opens: ' + h, r.status() === 200 && !/prisijungti\.php/.test(r.url()), r.status() + ' ' + r.url());
    }
    check('same window in ' + where, await a.locator(where + ' a[target]').count() === 0);
  }
  // Nurodžius Budo adresą (Nustatymai), nuoroda veda ten, o Karateka - kaip buvo
  sql("INSERT INTO site_settings (name, value) VALUES ('budo_url', 'https://budo.example.test')");
  await a.goto('ltkf/index.php');
  const set = await hrefs(a, '.sites-list a');
  check('Budo address from the setting', /^https:\/\/budo\.example\.test\/varzyb/.test(set[1]) && set[0] === '../index.php', set.join(' '));
  clean();
  noJsErrors(a);
});

test('LTKF: other sites are a visible part of the phone menu', async ({ browser }) => {
  clean();
  const a = await login(browser, null, 375, 812);
  await a.goto('ltkf/index.php');
  check('hidden until the menu is opened', !(await a.locator('.sites-list').isVisible()));
  await a.click('.nav-toggle');
  check('menu open', await a.getAttribute('.nav-toggle', 'aria-expanded') === 'true' && await a.locator('.main-nav > a').first().isVisible());
  check('both links visible without another click', await a.locator('.sites-list a').first().isVisible() && await a.locator('.sites-list a').nth(1).isVisible() && !(await a.locator('.sites-btn').isVisible()));
  const small = await a.locator('.main-nav a').evaluateAll(as => as.map(e => [e.textContent.trim().slice(0, 20), e.getBoundingClientRect()]).filter(([, r]) => r.width < 43.5 || r.height < 43.5).map(([t, r]) => `${t} ${Math.round(r.width)}×${Math.round(r.height)}`));
  check('easy to press', small.length === 0, small.join(', '));
  await a.keyboard.press('Escape');
  check('Escape closes the phone menu', !(await a.locator('.main-nav').isVisible()) && await a.getAttribute('.nav-toggle', 'aria-expanded') === 'false');
  noJsErrors(a);
});

test('LTKF: every public page - no sideways scroll, one h1, headings in order, no JS errors', async ({ browser }) => {
  clean();
  for (const [w, h] of [[375, 812], [1440, 900]]) {
    const a = await login(browser, null, w, h);
    const pages = ['index.php', 'apie.php', 'klubai.php', 'klubams.php', 'kalendorius.php', 'kalendorius.php?rodyti=praeje', 'rezultatai.php', 'teisejai.php', 'dokumentai.php', 'naujienos.php',
      'kontaktai.php', 'en.php', 'naujiena.php?id=nera', 'renginys.php?id=nera', 'puslapis.php?p=nera'];
    await a.goto('ltkf/naujienos.php'); pages.push(...(await hrefs(a, 'a.news-card')).slice(0, 1));
    await a.goto('ltkf/kalendorius.php'); pages.push(...(await hrefs(a, 'a.event-card[href^="renginys.php"]')).slice(0, 1));
    for (const p of pages) {
      await a.goto('ltkf/' + p);
      const r = await a.evaluate(() => ({
        wide: document.documentElement.scrollWidth - innerWidth,
        h1: document.querySelectorAll('h1').length,
        skip: [...document.querySelectorAll('h1, h2, h3, h4')].map(e => +e.tagName[1]).filter((n, i, all) => i && n > all[i - 1] + 1).length,
        bad: [...document.querySelectorAll('header a, main a, footer a')].map(e => e.getAttribute('href')).filter(h => !h || /^javascript:/i.test(h)).length,
      }));
      check(`${p} @${w}: no sideways scroll`, r.wide <= 1, r.wide + 'px');
      check(`${p} @${w}: one h1`, r.h1 === 1, r.h1);
      check(`${p} @${w}: headings in order`, r.skip === 0, r.skip);
      check(`${p} @${w}: links have addresses`, r.bad === 0, r.bad);
    }
    noJsErrors(a);
  }
});

test('LTKF: editing still works with the new header and start page', async ({ browser }) => {
  clean();
  const a = await login(browser, 'info@karateka.lt', 1300, 900);
  await a.goto('ltkf/index.php?redaguoti=1');
  check('menu items and the add button', await a.locator('.main-nav > a').count() === 8 && await a.locator('.main-nav .ed-navadd').count() === 1);
  check('old sections keep their numbers, the new one is last', await a.locator('main > section[data-sec="0"].hero').count() === 1 && await a.locator('main > section[data-sec="1"].quick').count() === 1
    && await a.locator('main > section[data-sec]').last().evaluate(e => e.classList.contains('halves')));
  noJsErrors(a);
});
