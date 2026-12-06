// v2.17 Budo žiūrovų puslapis (Denis: „pažiūrėk kaip pas juos“ - kumitetechnology, tg-app):
// skaičiai viršuje, skirtukai Dabar / Kategorijos / Rezultatai, ☆ - „Mano“ (šiame telefone), grupė per visą ekraną su medžiu ir linijomis,
// nuoroda į grupę (#g=), „atgal“ uždaro.
const { test } = require('@playwright/test');
const { sql, linkToken, login, nav, check, noJsErrors } = require('./helpers');

test('Budo spectators v2.17: numbers, tabs, Mine, bracket tree with lines, group link', async ({ browser }) => {
  const a = await login(browser, 'info@karateka.lt', 1300, 900);
  await a.goto('admin/varzybos.php');
  await nav(a, () => a.click('text=🎲 Sukurti test varžybas'));
  const tid = +sql('SELECT MAX(id) FROM tournaments');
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
  const share = linkToken('live', tid);

  // Telefonas
  const v = await login(browser, null, 390, 844);
  await v.goto(`varzybos-gyvai.php?k=${share}`);
  await v.waitForSelector('#gv-stats .gv-stat');
  check('numbers on top', /Kategorijos/.test(await v.locator('#gv-stats').innerText()) && await v.locator('#gv-stats .gv-stat').count() >= 3);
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

  // „Rask save“ → ☆ Sekti → dalyvis „Mano“
  const who = (cat.groups.find(g => g.round === 0) || cat.groups[0]).matches.find(m => m.a).a;
  await v.fill('#gv-q', who.split(' ')[0]);
  await v.waitForSelector('#gv-found [data-follow]');
  await v.locator('#gv-found li', { hasText: who }).first().locator('[data-follow]').click();
  check('followed person in Mine', await v.locator('#gv-my .gv-person', { hasText: who }).count() === 1);
  await v.locator('#gv-my .gv-person', { hasText: who }).locator('[data-unfollow]').click();
  check('unfollow', await v.locator('#gv-my .gv-person').count() === 0);

  sql(`DELETE FROM tournaments WHERE id = ${tid}`);
  noJsErrors(a, v, d);
});
