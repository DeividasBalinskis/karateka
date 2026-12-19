// v2.17 Budo žiūrovų puslapis (Denis: „pažiūrėk kaip pas juos“ - kumitetechnology, tg-app):
// skaičiai viršuje, skirtukai Dabar / Kategorijos / Rezultatai, ☆ - „Mano“ (šiame telefone), grupė per visą ekraną su medžiu ir linijomis,
// nuoroda į grupę (#g=), „atgal“ uždaro. v2.18: sekami dalyviai - kortelė „kitas startas“, „☆ Sekti visus“, sąrašo nuoroda (#d=).
// v2.32: dvi Dojo vietos (karateka.lt) Budo neliečia - Budo rodo išsaugotą temą, kaip buvo, ir jo 🎨 - visos 13 temų.
const { test } = require('@playwright/test');
const { sql, login, nav, check, noJsErrors } = require('./helpers');

// Visos 13 temų (app/themes.php THEMES) - Budo jas visas rodo ir leidžia rinktis
const THEMES = 'light nature mountains sea dunes sakura autumn winter dojo dark aurora space volcano'.split(' ');

test('Budo spectators v2.17-v2.18: numbers, tabs, Mine, bracket tree, group link, followed participants', async ({ browser }) => {
  const a = await login(browser, 'info@karateka.lt', 1300, 900);
  await a.goto('admin/varzybos.php');
  await nav(a, () => a.click('text=🎲 Sukurti test varžybas'));
  await a.waitForFunction(() => window.VARZ?.isTest && VARZ.id && VARZ.shareUrl);
  const tid = await a.evaluate(() => Number(VARZ.id));
  check('this is the newly created test competition', Number.isSafeInteger(tid) && tid > 0);
  // Santrauka išsaugoma serveryje; olimpinės lentelės kovos turi vietą rate (i)
  let res = null, cat = null;
  for (let k = 0; k < 20 && !cat; k++) {
    await a.waitForTimeout(500);
    try { res = JSON.parse(sql(`SELECT results FROM tournaments WHERE id = ${tid}`) || 'null'); } catch (e) { res = null; }
    for (const b of Object.values((res && res.brackets) || {})) {
      const rounds = (b.groups || []).filter(g => g.round !== undefined);
      if (rounds.length >= 2 && rounds.every(g => g.matches.every(m => m.i !== undefined))) { cat = b; break; }
    }
  }
  check('summary has elimination brackets with slot numbers', !!cat);
  const share = await a.evaluate(() => new URL(VARZ.shareUrl, location.href).searchParams.get('k'));
  check('the spectator link is available', !!share);

  // Telefonas
  const v = await login(browser, null, 390, 844);
  await v.goto(`varzybos-gyvai.php?k=${share}`);
  await v.waitForSelector('#gv-stats .gv-stat');
  // v2.32: žiūrovams be paskyros - numatytoji Budo tema („taika_ui“), ne Dojo vieta
  const t0 = sql("SELECT IFNULL(MAX(JSON_UNQUOTE(JSON_EXTRACT(value, '$.theme'))), '') FROM site_settings WHERE name = 'taika_ui'"), budoDefault = THEMES.includes(t0) ? t0 : 'light';
  check('spectators: the Budo default theme, not a Dojo place', await v.evaluate(() => document.body.dataset.theme) === budoDefault, budoDefault);
  check('numbers on top', /Kategorijos/.test(await v.locator('#gv-stats').innerText()) && await v.locator('#gv-stats .gv-stat').count() >= 3);
  check('hint shown while nobody is followed', await v.locator('#gv-find-hint').isVisible());
  check('Now tab open by default', await v.locator('.gv-pane[data-pane="now"]').isVisible() && await v.locator('.gv-pane[data-pane="cats"]').isHidden());
  await v.click('#gv-tabs [data-tab="cats"]');
  await v.waitForSelector('#gv-clist .gv-crow');
  check('categories tab lists all groups', await v.locator('#gv-clist .gv-crow').count() === (res.categories || []).filter(c => c.count).length);
  check('now tab hidden', await v.locator('.gv-pane[data-pane="now"]').isHidden());
  await v.click('#gv-tabs [data-tab="res"]');
  check('results tab: club medals', await v.locator('#gv-res .gv-res').count() >= 1);
  await v.click('#gv-tabs [data-tab="cats"]');

  // ☆ - į „Mano“; lieka perkrovus (šiame telefone)
  await v.locator(`#gv-clist [data-star="${cat.id}"]`).click();
  check('starred group in Mine', await v.locator(`#gv-my [data-cat="${cat.id}"]`).count() === 1);
  await v.reload();
  await v.waitForSelector(`#gv-my [data-cat="${cat.id}"]`);
  check('Mine kept after reload, tab remembered', await v.locator('.gv-pane[data-pane="cats"]').isVisible());

  // Grupė: medis su linijomis, kovų numeriai, nuoroda #g=, atgal uždaro
  await v.locator(`#gv-clist [data-cat="${cat.id}"]`).click();
  await v.waitForSelector('.gv-sheet:not([hidden]) .bt-m');
  const roundMatches = cat.groups.filter(g => g.round !== undefined).reduce((s, g) => s + g.matches.length, 0);
  check('every bout of the tree shown', await v.locator('.gv-sheet .bt-m').count() === roundMatches, String(roundMatches));
  check('lines between rounds', await v.locator('.gv-sheet .bt-lines path').count() >= roundMatches - 1);
  check('bout numbers on the lines', await v.locator('.gv-sheet .bt-canvas .bt-no').count() === roundMatches);
  check('group has its own address', new URL(v.url()).hash === `#g=${encodeURIComponent(cat.id)}`);
  check('group fills the phone screen', await v.evaluate(() => { const r = document.querySelector('.gv-sheet-card').getBoundingClientRect(); return r.width >= 389 && r.height >= 840; }));
  check('no sideways scroll on a phone', await v.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await v.click('.gv-sheet [data-zoom="-"]');
  check('zoom out', (await v.locator('.gv-sheet .bt-zv').innerText()) === '90%');
  await v.click('.gv-sheet [data-zoom="+"]');
  await v.goBack();
  await v.waitForTimeout(300);
  check('back closes the group', await v.locator('.gv-sheet').isHidden() && !new URL(v.url()).hash);

  // Nusiųsta nuoroda su #g= - grupė atsidaro iš karto
  const d = await login(browser, null, 1440, 900);
  await d.goto(`varzybos-gyvai.php?k=${share}#g=${encodeURIComponent(cat.id)}`);
  await d.waitForSelector('.gv-sheet:not([hidden]) .bt-m');
  check('shared group link opens the group', /dalyv\./.test(await d.locator('.gv-sheet-body').innerText()));
  await d.keyboard.press('Escape');
  check('Esc closes, address cleaned', await d.locator('.gv-sheet').isHidden() && !new URL(d.url()).hash);

  // v2.18 „Rask save“ → ☆ Sekti → dalyvio kortelė: kitas startas (tatamis, kova, priešininkas, kiek kovų liko) arba „baigė“
  const first = (cat.groups.find(g => g.round === 0) || cat.groups[0]).matches.find(m => m.a);
  const who = first.a, whoClub = first.ac;
  await v.fill('#gv-q', who.split(' ')[0]);
  await v.waitForSelector('#gv-found [data-follow]');
  await v.locator('#gv-found li', { hasText: who }).first().locator('[data-follow]').click();
  const card = v.locator('#gv-my .gv-pc', { hasText: who });
  check('followed person has a card', await card.count() === 1);
  await v.waitForFunction(n => [...document.querySelectorAll('#gv-my .gv-pc')].some(a => a.innerText.includes(n) && !/Kraunama/.test(a.innerText)), who, { timeout: 8000 }).catch(() => {});
  const cardText = await card.innerText();
  check('card says when: now, next, bouts before, start time or finished',
    /Dabar ant tatamio|Ruoškis|Kovų iki starto|Pradžia ~|Vėliau šioje grupėje|Visi startai baigti|Grupė dar ruošiama/.test(cardText), cardText);
  check('card names the tatami and the group', cardText.includes(cat.name) || /✓ Visi startai baigti/.test(cardText), cardText);
  check('hint hidden once someone is followed', await v.locator('#gv-find-hint').isHidden());
  // Serveris: jo grupės, kita kova arba sužaistos kovos
  const fj = await v.evaluate(async ([k, n, c]) => (await fetch('varzybos-gyvai.php?k=' + k + '&json=1&follow=' + encodeURIComponent(JSON.stringify([[n, c]])))).json(), [share, who, whoClub]);
  const fc = ((fj.people || [])[0] || { cats: [] }).cats.find(x => x.id === cat.id);
  check('follow data: the group of the person', !!fc, JSON.stringify(fj).slice(0, 300));
  check('follow data: next bout or played bouts', !!fc && !!(fc.next || fc.hist.length || fc.place));
  const inArea = (res.areas || []).some(x => (x.cats || []).some(c => c.id === cat.id));
  if (inArea) check('follow data: tatami and time', !!fc && fc.area !== '' && /\d:\d\d/.test(fc.start), JSON.stringify(fc));
  await card.locator('[data-unfollow]').click();
  check('unfollow', await v.locator('#gv-my .gv-pc').count() === 0);

  // Treneris: visas klubas vienu paspaudimu („☆ Sekti visus“), arčiausia kova - viršuje, baigę - apačioje
  const clubs = {};
  for (const b of Object.values(res.brackets || {})) for (const g of b.groups || []) for (const m of g.matches || []) { if (m.ac) clubs[m.ac] = (clubs[m.ac] || 0) + 1; if (m.bc) clubs[m.bc] = (clubs[m.bc] || 0) + 1; }
  const club = Object.keys(clubs).sort((x, y) => clubs[y] - clubs[x])[0];
  await v.fill('#gv-q', club);
  await v.waitForSelector('#gv-found [data-follow-all]');
  const nAll = +(/\((\d+)\)/.exec(await v.locator('#gv-found [data-follow-all]').innerText()) || [0, 0])[1];
  await v.click('#gv-found [data-follow-all]');
  check('follow all: one card per person', nAll >= 2 && await v.locator('#gv-my .gv-pc').count() === nAll, String(nAll));
  check('follow all: button turns to unfollow all', /Nebesekti visų/.test(await v.locator('#gv-found [data-follow-all]').innerText()));
  await v.waitForTimeout(1500);
  check('soonest start first, finished last', await v.evaluate(() => {
    const cs = [...document.querySelectorAll('#gv-my .gv-pc')].map(a => a.classList.contains('short'));
    return cs.indexOf(true) < 0 || cs.slice(cs.indexOf(true)).every(Boolean);
  }));
  await v.fill('#gv-q', '');

  // 🔗 Sąrašo nuoroda (#d=[[vardas, klubas]]): kitame telefone tie patys dalyviai sekami iš karto
  const d2 = await login(browser, null, 390, 844);
  await d2.goto(`varzybos-gyvai.php?k=${share}#d=` + encodeURIComponent(JSON.stringify([[who, whoClub]])));
  await d2.waitForSelector('#gv-my .gv-pc');
  check('list link: person followed on the other phone', await d2.locator('#gv-my .gv-pc', { hasText: who }).count() === 1);
  check('list link: address cleaned', !new URL(d2.url()).hash);

  sql(`DELETE FROM tournaments WHERE id = ${tid}`);
  noJsErrors(a, v, d, d2);
});

// v2.32: karateka.lt paskyrai rodo vieną iš dviejų Dojo vietų (tamsi tema - kosmosas), o Budo - tą pačią išsaugotą temą ir 🎨 su visomis 13; paskyros tema nekeičiama
test('Budo keeps the saved theme and all 13 themes in its picker (v2.32 places stay out of Budo)', async ({ browser }) => {
  const email = 'info@karateka.lt', was = sql(`SELECT IFNULL(theme, '') FROM accounts WHERE email = '${email}'`);
  const a = await login(browser, email, 1300, 900);
  try {
    sql(`UPDATE accounts SET theme = 'volcano' WHERE email = '${email}'`);
    await a.goto('admin/varzybos.php');
    const budo = await a.evaluate(() => ({ th: document.body.dataset.theme, dark: document.body.classList.contains('theme-dark'), pick: [...document.querySelectorAll('.theme-pick .tp-sw')].map(b => b.dataset.themeId),
      pic: getComputedStyle(document.body, '::before').backgroundImage + ' ' + getComputedStyle(document.body).getPropertyValue('--fonas') }));
    check('Budo: the saved theme itself (volcano), not a Dojo place', budo.th === 'volcano' && budo.dark, JSON.stringify(budo));
    check('Budo: all 13 themes to pick from', new Set(budo.pick).size === 13 && THEMES.every(t => budo.pick.includes(t)), budo.pick.join(' '));
    check('Budo: no Dojo place picture', !/places-v2/.test(budo.pic), budo.pic);
    await a.goto('naujienos.php');
    const site = await a.evaluate(() => ({ th: document.body.dataset.theme, pick: [...document.querySelectorAll('.theme-pick[data-scope="me"] .tp-sw')].map(b => b.dataset.themeId).join(' ') }));
    check('karateka.lt: the same saved dark theme shows the space place, the picker - the two places', site.th === 'space' && site.pick === 'nature space', JSON.stringify(site));
    check('the saved theme stays as it was', sql(`SELECT IFNULL(theme, '') FROM accounts WHERE email = '${email}'`) === 'volcano');
    noJsErrors(a);
  } finally {
    sql(`UPDATE accounts SET theme = ${was ? `'${was.replace(/'/g, "''")}'` : 'NULL'} WHERE email = '${email}'`);
  }
});
