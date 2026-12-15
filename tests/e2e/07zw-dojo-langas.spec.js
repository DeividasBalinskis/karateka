// Dojo langas (tušo stilius): mokymas, kuprinė, kaladė, trys žaidimai tame pačiame lange, kvietimas draugui, savaitės dovana.
const { test, expect } = require('@playwright/test');
const { sql, login, check, noJsErrors, gameStyle } = require('./helpers');

const heroOf = email => +sql(`SELECT h.id FROM game_heroes h LEFT JOIN account_members am ON am.member_id = h.member_id LEFT JOIN accounts a ON a.id = COALESCE(h.account_id, am.account_id) WHERE a.email = '${email}' ORDER BY h.id LIMIT 1`);
const api = (p, data) => p.evaluate(d => DL.api(d), data);
const tip = p => p.evaluate(() => { const t = document.querySelector('.dl-tut'); return t.hidden ? '' : t.querySelector('p').textContent || '…'; });
// Naujas vaikas pirma renkasi kovotoją; testuose - pasirinktas čia
async function pickHero(p, k = 'kitsune') { if (await p.locator('[data-start]').count()) { await p.click(`[data-start="${k}"]`); await p.click('[data-startok]'); await expect(p.locator('.dl-over')).toBeHidden(); } }
async function skipTut(p) { await pickHero(p); await p.waitForTimeout(900); if (await p.locator('.dl-skip').isVisible()) await p.click('.dl-skip'); }

test.beforeAll(() => gameStyle('tusas'));

test('Dojo window: a new child learns by doing, on a phone', async ({ browser }) => {
  sql("INSERT INTO site_settings (name, value) VALUES ('game_access', 'all') ON DUPLICATE KEY UPDATE value = 'all'");
  const old = heroOf('jaunuolis@karateka.test');   // kiti testai galėjo jau žaisti - čia vaikas tikrai naujas
  if (old) sql(`DELETE FROM game_heroes WHERE id = ${old}`);
  const p = await login(browser, 'jaunuolis@karateka.test', 375, 812);
  await p.goto('dojo.php');
  await p.waitForSelector('[data-start]');
  check('first the child chooses a fighter, nine to choose from', await p.locator('[data-start]').count() === 9);
  check('nothing is chosen for them', await p.locator('[data-startok]').isDisabled());
  await pickHero(p, 'scat');
  check('the chosen one is theirs', await p.evaluate(() => DL.hero().species === 'scat' && DL.hero().chars.includes('scat')));
  const again = await api(p, { action: 'gt', data: { start: 'oni' } });
  check('the first choice is made once', again.hero.species === 'scat' && !again.hero.chars.includes('oni'));
  await p.waitForSelector('.dl-hero canvas');
  check('no site header or footer, the window fills the screen', await p.locator('.site-header, .site-footer').count() === 0);
  await expect.poll(() => tip(p)).toContain('kovotoją');
  await p.click('.dl-hero');
  if (await p.locator('.dl-gift').isVisible()) {
    await expect.poll(() => tip(p)).toContain('dovana');
    await p.click('.dl-gift');
    await p.click('[data-openbox]');
    await p.click('[data-nextgift]');
  }
  await expect.poll(() => tip(p)).toContain('kuprinę');
  await p.click('.dl-dock [data-s="bag"]');
  await expect.poll(() => tip(p)).toContain('Užsidėk');
  await p.locator('.it:not(.on):not(.no)').first().click();
  await expect.poll(() => tip(p)).toContain('uždaryk');
  check('worn item gives a type point', await p.locator('.pw li').count() >= 1);
  await p.click('.dl-sheet .dl-x');
  if (!await p.evaluate(() => DL.hero().pets.length)) {
    await p.click('.dl-dock [data-s="pets"]');
    check('first friend: one of each type', await p.locator('.pt [data-buddy]').count() === 5);
    await p.click('[data-buddy="foxcub"]');
  }
  await expect.poll(() => tip(p)).toContain('Žaisti');
  await p.click('.dl-play');
  await expect.poll(() => p.evaluate(() => DL.seen('dojo'))).toBe(true);
  check('three games to choose', await p.locator('[data-game]').count() === 3);
  const small = await p.evaluate(() => [...document.querySelectorAll('.dl-home button, .dl-home a, .dl-sheet button, .dl-sheet a')].filter(b => b.offsetWidth && getComputedStyle(b).visibility !== 'hidden' && b.getBoundingClientRect().height < 43.5).map(b => b.className + ' ' + b.textContent.trim()));
  check('every button is at least 44 px', small.length === 0, small.join(' | '));
  check('no sideways scroll', await p.evaluate(() => document.documentElement.scrollWidth) <= 375);
  // Mokymą galima pakartoti
  await p.evaluate(() => DL.open('help'));
  await p.click('[data-replay]');
  await expect.poll(() => tip(p)).toContain('kovotoją');
  // Knyga: keturi skyriai, turimi - spalvoti, kiti - šešėliai, dar nenupiešti - paslaptis
  if (await p.locator('.dl-skip').isVisible()) await p.click('.dl-skip');
  await p.evaluate(() => DL.open('chars'));
  check('book has four chapters', await p.locator('.bk-t [role="tab"]').count() === 4);
  check('drawn fighters and mystery places add up to the size of the chapter', await p.evaluate(() => document.querySelectorAll('.bk-r [data-pick], .bk-r .mys').length === DL.C.book.chars));
  await p.locator('.bk-r .no').first().click();
  check('a fighter not yet earned has no name and no button', await p.locator('.bk-d button').count() === 0 && (await p.textContent('.bk-d h3')).trim() === '?');
  for (const c of ['pets', 'kcards', 'items']) { await p.click(`.bk-t [data-s="${c}"]`); check(c + ' chapter opens', await p.locator('.bk-r [data-pick]').count() >= 15); check(c + ': no sideways scroll', await p.evaluate(() => document.documentElement.scrollWidth) <= 375); }
  await expect.poll(() => p.evaluate(() => [...document.querySelectorAll('.dl img')].filter(i => i.complete && !i.naturalWidth).length)).toBe(0);
  noJsErrors(p);
});

test('Dojo window: deck, secret combo and all three games against the computer', async ({ browser }) => {
  test.setTimeout(180_000);
  const p = await login(browser, 'info@karateka.lt', 1440, 900);
  await p.goto('dojo.php');
  await p.waitForSelector('.dl-hero canvas');
  await skipTut(p);
  const hid = await p.evaluate(() => DL.hero().id);
  await api(p, { action: 'test', all_items: 1 });
  for (const k of ['ginklas_ugnis', 'raistis_ugnis', 'kimono_vejas', 'amuletas_vejas']) if (!await p.evaluate(k => Object.values(DL.hero().gt.on).includes('i_' + k), k)) await api(p, { action: 'gt', data: { wear: 'i_' + k } });
  const g = await p.evaluate(() => DL.hero().gt);
  check('2 + 2 items make a secret combo and it is written down', g.combo === 'ugnis+vejas' && g.scroll.includes('ugnis+vejas'), JSON.stringify([g.combo, g.scroll]));
  for (const t of ['kova', 'keturi', 'kortos']) await api(p, { action: 'gt', data: { tut: t } });
  // Kaladė: „Sudėk už mane“ visada sudeda tinkamą
  await p.evaluate(() => DL.open('cards'));
  await p.click('[data-auto]');
  await expect.poll(() => p.evaluate(() => new Set(DL.hero().gt.deck.map(k => DL.C.cards[k][2])).size)).toBe(5);
  check('deck has all five types', await p.evaluate(() => new Set(DL.hero().gt.deck.map(k => DL.C.cards[k][1])).size) === 5);
  sql(`DELETE FROM game_boxes WHERE hero_id = ${hid} AND reason LIKE 'wk:%'`);
  sql(`DELETE FROM game_matches WHERE a_hero = ${hid} OR b_hero = ${hid}`);

  // Pasidavęs žaidimo nebaigė
  await p.evaluate(() => DL.start('kortos', 'easy'));
  await p.waitForSelector('[data-play]');
  await p.click('[data-g="quit"]');
  await p.click('[data-g="quit"]');
  await expect.poll(() => p.evaluate(() => DL.hero().gt.week[0])).toBe(0);

  await p.evaluate(() => { DL.close(); DL.open('play'); });
  await p.click('[data-game="kova"]');
  await p.click('[data-bot="easy"]');
  await p.waitForSelector('.kv [data-att]');
  check('four places to hit, four pairs to guard', await p.locator('[data-att]').count() === 4 && await p.locator('[data-def]').count() === 4);
  check('cannot strike before both are chosen', await p.locator('[data-go]').isDisabled());
  for (let i = 0; i < 16; i++) {
    await p.waitForSelector('.kv [data-att]:not([disabled]), .gl-end', { timeout: 15_000 });
    if (await p.locator('.gl-end').count()) break;
    await p.locator('[data-att]').nth(i % 4).click({ timeout: 3000 }).catch(() => {});
    await p.locator('[data-def]').nth((i + 1) % 4).click({ timeout: 3000 }).catch(() => {});
    await p.locator('[data-go]').click({ timeout: 3000 }).catch(() => {});
    await p.waitForTimeout(500);
    if (i === 1) check('the fight is told in words', (await p.locator('.kv-log p, .kv-log li').count()) >= 2);
  }
  await p.waitForSelector('.gl-end h2');
  await p.click('[data-g="leave"]');

  await p.evaluate(() => DL.start('keturi', 'easy'));
  await p.waitForSelector('.kt-c');
  for (let i = 0; i < 45 && !await p.locator('.gl-end').count(); i++) {
    const c = p.locator('.kt-c[role="button"]');
    if (await c.count()) await c.nth([3, 2, 4, 1, 5, 0, 6][i % 7]).click({ timeout: 2000 }).catch(() => {});
    await p.waitForTimeout(350);
  }
  await p.waitForSelector('.gl-end h2');
  check('winning line or draw is shown', await p.locator('.tk.ln').count() >= 4 || /Lygiosios/.test(await p.textContent('.gl-end h2')));
  await p.click('[data-g="leave"]');

  await p.evaluate(() => DL.start('kortos', 'easy'));
  for (let i = 0; i < 12 && !await p.locator('.gl-end').count(); i++) {
    const c = p.locator('[data-play]:not([disabled])');
    if (await c.count()) await c.first().click({ timeout: 2000 }).catch(() => {});
    await p.waitForTimeout(900);
  }
  await p.waitForSelector('.gl-end h2');
  check('three finished games give the weekly gift once', sql(`SELECT COUNT(*) FROM game_boxes WHERE hero_id = ${hid} AND reason LIKE 'wk:%'`) === '1');
  await p.click('[data-g="leave"]');
  check('arena page leads into the window', (await p.goto('arena.php')).url().includes('dojo.php?z=kova'));
  noJsErrors(p);
});

test('Dojo window: inviting a friend - both see the same game', async ({ browser }) => {
  const a = await login(browser, 'info@karateka.lt', 1440, 900);
  const b = await login(browser, 'jaunuolis@karateka.test', 375, 812);
  for (const p of [a, b]) { await p.goto('dojo.php'); await p.waitForSelector('.dl-hero canvas'); await skipTut(p); for (const t of ['kova', 'keturi', 'kortos']) await api(p, { action: 'gt', data: { tut: t } }); }
  const hb = await b.evaluate(() => DL.hero().id);
  sql(`UPDATE game_matches SET status = 'cancelled' WHERE status IN ('invited', 'active')`);
  await a.evaluate(() => DL.open('play'));
  await a.click('[data-game="kortos"]');
  await a.click(`[data-inv="${hb}"]`);
  await b.waitForSelector('[data-acc]', { timeout: 15_000 });
  await b.click('[data-acc]');
  await a.waitForSelector('[data-play]:not([disabled])', { timeout: 10_000 });
  await a.locator('[data-play]').first().click();
  await b.locator('[data-play]:not([disabled])').last().click();
  await expect.poll(() => b.locator('.kd-mid .sum').count(), { timeout: 10_000 }).toBe(2);
  check('the other player\'s cards are never sent', await b.evaluate(async () => { const d = await DL.api({ match: new URLSearchParams(location.search).get('m') }); return !d.match.state.sides.a.deck; }));
  noJsErrors(a); noJsErrors(b);
});

test('Dojo window: two moves at the same moment are both kept', async ({ browser }) => {
  const a = await login(browser, 'info@karateka.lt', 1440, 900);
  const b = await login(browser, 'jaunuolis@karateka.test', 375, 812);
  for (const p of [a, b]) { await p.goto('dojo.php'); await p.waitForSelector('.dl-hero canvas'); }
  const hb = await b.evaluate(() => DL.hero().id);
  let lost = 0, sent = 0;
  for (let game = 0; game < 4; game++) {
    sql(`UPDATE game_matches SET status = 'cancelled' WHERE status IN ('invited', 'active')`);
    const { id } = await api(a, { action: 'invite', to: hb, game: 'kortos' });
    await api(b, { action: 'accept', id });
    for (let round = 1; round <= 5; round++) {
      const look = (p) => p.evaluate(async (m) => (await DL.api({ match: m })).match, id);
      const ma = await look(a); if (ma.status !== 'active') break;
      const free = (m, x) => m.state.sides[x].deck.find((c) => !m.state.used[x].includes(c));
      const ca = free(ma, 'a'), cb = free(await look(b), 'b');
      await Promise.all([api(a, { action: 'card', match: id, card: ca }), api(b, { action: 'card', match: id, card: cb })]);
      sent++;
      const now = await look(a);
      if (now.status === 'active' && now.state.used.a.length !== round) { lost++; break; }
    }
  }
  check('no move is lost', sent >= 12 && lost === 0, `${lost} lost of ${sent}`);
});

test('Dojo window: an administrator can start again as a new child', async ({ browser }) => {
  const p = await login(browser, 'info@karateka.lt', 1440, 900);
  await p.goto('dojo.php');
  await p.waitForSelector('.dl-hero canvas');
  await skipTut(p);
  await p.evaluate(() => DL.open('test'));
  await p.click('[data-test="reset"]');
  await p.waitForSelector('[data-start]');
  check('asked to choose a fighter again', await p.locator('[data-start]').count() === 9);
  await pickHero(p, 'kitsune');
  check('only the beginning is left', await p.evaluate(() => DL.hero().chars.length === 1 && !DL.hero().pets.length && Object.keys(DL.hero().gt.owned).filter(k => k.startsWith('i_')).length <= 3));
  noJsErrors(p);
});
