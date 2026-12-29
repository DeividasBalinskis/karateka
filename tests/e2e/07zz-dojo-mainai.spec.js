// Dojo mainai (Inventorius → Mainai): įsijungia pats, draugas randamas tik tiksliu vardu, keičiami tik atliekami, abu sutinka, niekas nieko nepraranda.
const { test, expect } = require('@playwright/test');
const { sql, login, check, noJsErrors, gameStyle, BASE_URL } = require('./helpers');

const A = 'info@karateka.lt', B = 'jaunuolis@karateka.test';
const api = (p, data) => p.evaluate(d => DL.api(d), data);
const num = q => +(sql(q) || 0);
const qty = (h, k) => num(`SELECT COALESCE(SUM(qty), 0) FROM game_items WHERE hero_id = ${h} AND item_key = '${k}'`);
const have = (h, k, n) => sql(`DELETE FROM game_items WHERE hero_id = ${h} AND item_key = '${k}'` + (n ? `; INSERT INTO game_items (hero_id, item_key, qty, source) VALUES (${h}, '${k}', ${n}, 'test')` : ''));
async function ready(p) {
  await p.goto('dojo.php');
  await p.waitForFunction(() => window.DL && DL.hero && DL.hero() && document.querySelector('.dl-hero canvas'));
  if (await p.evaluate(() => !GameArt.inkId(DL.hero().species))) { await p.click('[data-start="kitsune"]'); await p.click('[data-startok]'); }
  for (const t of ['dojo', 'mainai']) await api(p, { action: 'gt', data: { tut: t } });
  if (!await p.evaluate(() => DL.hero().pets.length)) await api(p, { action: 'gt', data: { buddy: 'foxcub' } });
  await p.reload();
  await p.waitForFunction(() => window.DL && DL.hero && DL.hero() && document.querySelector('.dl-hero canvas'));
  return p.evaluate(() => DL.hero().id);
}
/** Ieško draugo ir laukia savo atsakymo bei perpiešto lango (ne laiko) - kiek draugų matyti */
async function find(p, q) {
  await p.fill('[data-trq]', q);
  await p.evaluate(() => { document.querySelector('.dl-sheet .tr').dataset.old = 1; });
  await Promise.all([p.waitForResponse(r => r.url().includes('zaidimas.php') && /trade_find/.test(r.request().postData() || '')), p.click('[data-find]')]);
  await p.waitForSelector('.dl-sheet .tr:not([data-old])');
  return p.locator('[data-friend]').count();
}
/** Du vaikai, švarūs mainai: A turi dvi K1 kortas, B - dvi K2. Jie dar nepažįstami: kitų testų baigti žaidimai tarp jų nebegalioja (kitaip draugas jau būtų sąraše „Su jais jau žaidei“) */
async function two(browser) {
  gameStyle('tusas');
  sql("INSERT INTO site_settings (name, value) VALUES ('game_access', 'all') ON DUPLICATE KEY UPDATE value = 'all'");
  const a = await login(browser, A, 1440, 900), b = await login(browser, B, 375, 812);
  const ha = await ready(a), hb = await ready(b);
  sql(`DELETE FROM game_trades; DELETE FROM game_offers; UPDATE game_heroes SET trades = 0; UPDATE game_matches SET status = 'cancelled' WHERE status IN ('invited', 'active') OR (a_hero IN (${ha}, ${hb}) AND b_hero IN (${ha}, ${hb}))`);
  const [k1, k2, k3] = await a.evaluate(() => Object.keys(DL.C.cards));
  for (const h of [ha, hb]) for (const k of [k1, k2, k3]) have(h, k, 0);
  have(ha, k1, 2); have(hb, k2, 2);
  return { a, b, ha, hb, k1, k2, k3 };
}

test.afterAll(() => sql('DELETE FROM game_trades; DELETE FROM game_offers; UPDATE game_heroes SET trades = 0'));

test('Trading from start to end, on a computer and on a phone', async ({ browser }) => {
  const { a, b, ha, hb, k1, k2 } = await two(browser);
  const open = async p => { await p.click('.dl-chest'); await p.click('.iv-t [data-s="trade"]'); };
  await a.route(/zaidimas\.php\?trade=1/, r => r.abort(), {times:1});
  await open(a);
  await a.click('[data-trretry]');
  await a.waitForSelector('[data-tron]');
  check('six parts in the inventory', await a.locator('.iv-t [role="tab"]').count() === 6);
  check('off until the child turns it on', await a.locator('[data-tron="1"]').isVisible() && await a.locator('[data-find]').count() === 0);
  await a.click('[data-tron="1"]');
  await a.waitForSelector(`[data-offer="${k1}"]`);
  const name = await b.evaluate(() => DL.api({ trade: 1 }).then(d => d.trade.name));
  check('a friend who did not turn it on is not found', await find(a, name) === 0);

  await open(b);
  await b.click('[data-tron="1"]');
  await b.click(`[data-offer="${k2}"]`);
  await expect(b.locator(`[data-offer="${k2}"]`)).toHaveAttribute('aria-pressed', 'true');
  check('phone: no sideways scroll', await b.evaluate(() => document.documentElement.scrollWidth) <= 375);
  const small = await b.evaluate(() => [...document.querySelectorAll('.dl-sheet button, .dl-sheet input')].filter(x => x.offsetWidth && x.getBoundingClientRect().height < 43.5).map(x => x.className + ' ' + x.textContent.trim()));
  check('phone: every button is at least 44 px', small.length === 0, small.join(' | '));
  await b.click('.dl-back');

  check('part of a name finds nobody', await find(a, name.slice(0, 4)) === 0);
  check('the exact name finds one friend', await find(a, name) === 1);
  await a.click('[data-friend]');
  check('only what the friend offers is shown', (await a.locator('[data-want]').evaluateAll(x => x.map(e => e.dataset.want))).join() === k2);
  await a.click(`[data-want="${k2}"]`);
  await a.click(`[data-give="${k1}"]`);
  // A committed private offer whose response was lost must be read back, never posted twice.
  let sent = 0;
  await a.route(/zaidimas\.php$/, async route => {
    if (!route.request().postData()?.includes('trade_ask')) return route.continue();
    sent++;
    await route.fetch();
    await route.abort();
  });
  await a.click('[data-trask]');
  await expect(a.locator('[data-trcancel]')).toHaveCount(1);
  expect(sent).toBe(1);
  check('asking alone changes nothing', qty(ha, k1) === 2 && qty(hb, k2) === 2);

  await b.evaluate(() => DL.close());
  await b.reload();
  await b.waitForSelector('.dl-call [data-s="trade"]', { timeout: 15_000 });   // draugas pamato prašymą pats
  await b.click('.dl-call [data-s="trade"]');
  await b.click('[data-yes]');
  await expect(b.locator('.dl-over h2')).toBeVisible();
  check('both got what they wanted and both kept their own', qty(ha, k1) === 1 && qty(ha, k2) === 1 && qty(hb, k1) === 1 && qty(hb, k2) === 1, [qty(ha, k1), qty(ha, k2), qty(hb, k1), qty(hb, k2)].join());
  await b.click('[data-stay]');
  await expect(b.locator('.dl-over')).toBeHidden();
  await a.evaluate(() => { DL.close(); DL.open('trade'); });
  await a.waitForSelector('.tr .ls');
  // No reload. The sender now sees both the trade and the freshly updated card collection.
  expect(await a.evaluate(([one,two])=>[DL.hero().gt.owned[one],DL.hero().gt.owned[two]],[k1,k2])).toEqual([1,1]);
  const stale = await a.evaluate(id => fetch('zaidimas.php?trade=1&h='+id).then(async r=>[r.status, !!(await r.json()).hero]),hb);
  expect(stale).toEqual([403,false]);
  check('the finished trade is written down', /→/.test(await a.locator('.tr .ls').innerText()));
  noJsErrors(a, b);
});

test('A friend I already played with is listed once, also after a search', async ({ browser }) => {
  const { a, b, ha, hb } = await two(browser);
  sql(`INSERT INTO game_matches (game, a_hero, b_hero, status, updated_at) VALUES ('keturi', ${ha}, ${hb}, 'done', NOW())`);
  await api(a, { action: 'trade_set', on: 1 });
  const met = a.locator('.dl-sheet h3', { hasText: 'Su jais jau žaidei' });
  await a.evaluate(() => DL.open('trade'));
  await a.waitForSelector('[data-find]');
  check('a friend who did not turn it on is not listed, even after a game together', await a.locator('[data-friend]').count() === 0);
  await api(b, { action: 'trade_set', on: 1 });
  const name = await b.evaluate(() => DL.api({ trade: 1 }).then(d => d.trade.name));
  check('part of a name still finds nobody', await find(a, name.slice(0, 4)) === 1 && await a.locator('.tr-w', { hasText: 'Neradau' }).count() === 1 && await met.count() === 1);
  check('the exact name shows the friend once', await find(a, name) === 1 && await met.count() === 0);
  await a.click(`[data-friend="${hb}"]`);
  check('the friend opens', (await a.locator('.tr-f b').innerText()).trim() === name);
  sql(`UPDATE game_matches SET status = 'cancelled' WHERE a_hero = ${ha} AND b_hero = ${hb}`);
  noJsErrors(a, b);
});

test('Trading rules are kept by the server', async ({ browser }) => {
  const { a, b, ha, hb, k1, k2, k3 } = await two(browser);
  const item = await a.evaluate(() => Object.keys(DL.C.items)[0]);
  for (const p of [a, b]) await api(p, { action: 'trade_set', on: 1 });
  const ask = (give = k1, want = k2) => api(a, { action: 'trade_ask', to: hb, give, want });
  const last = () => num(`SELECT MAX(id) FROM game_trades WHERE a_hero = ${ha}`), total = k => qty(ha, k) + qty(hb, k);

  // Paskutinis ir žvaigždutė lieka
  have(ha, k3, 1);
  check('the only copy cannot be offered', !(await api(a, { action: 'trade_set', offer: k3 })).ok && qty(ha, k3) === 1);
  have(ha, k3, 3);
  check('a copy that makes a star cannot be offered', !(await api(a, { action: 'trade_set', offer: k3 })).ok);
  have(ha, k3, 4);
  check('the fourth one can', (await api(a, { action: 'trade_set', offer: k3 })).ok);
  check('what a friend does not offer cannot be asked for', !(await ask()).ok);
  await api(b, { action: 'trade_set', offer: k2 });
  have(ha, item, 2);
  check('a card is not changed into an item', !(await ask(item)).ok);
  check('nobody can trade with themselves', !(await api(a, { action: 'trade_ask', to: ha, give: k1, want: k3 })).ok);

  // Matomas tik vardas žaidime ir siūlomi dalykai
  const seen = JSON.stringify((await api(a, { action: 'trade_find', name: await b.evaluate(() => DL.api({ trade: 1 }).then(d => d.trade.name)) })).found);
  const full = sql(`SELECT CONCAT(m.last_name) FROM game_heroes h JOIN members m ON m.id = h.member_id WHERE h.id = ${hb}`);
  check('a friend is shown without surname, e-mail or other things', !!full && !seen.includes(full) && !seen.includes('@') && Object.keys(JSON.parse(seen)[0]).join() === 'id,name,level,species,belt,offers', seen);

  // Atsisakyti, atšaukti, ne savo prašymas
  check('asked', (await ask()).ok);
  const ownOffers = async () => (await api(a, { trade: 1 })).trade.offers.slice().sort();
  expect(await ownOffers()).toEqual([k3]);
  check('the same friend is asked once', !(await ask()).ok);
  check('my own request cannot be accepted by me', !(await api(a, { action: 'trade_answer', id: last(), yes: 1 })).ok);
  check('a friend can say no', (await api(b, { action: 'trade_answer', id: last(), yes: 0 })).status === 'declined' && qty(ha, k1) === 2 && qty(hb, k2) === 2);
  expect(await ownOffers()).toEqual([k3]);
  await ask();
  check('I can take my request back', (await api(a, { action: 'trade_cancel', id: last() })).ok && !(await api(b, { action: 'trade_answer', id: last(), yes: 1 })).ok && qty(hb, k2) === 2);

  // Du paspaudimai vienu metu - vieni mainai
  await ask();
  const both = await Promise.all([1, 2].map(() => api(b, { action: 'trade_answer', id: last(), yes: 1 })));
  check('two clicks at the same moment trade once', both.filter(r => r.ok).length === 1 && qty(ha, k2) === 1 && qty(hb, k1) === 1 && total(k1) === 2 && total(k2) === 2, JSON.stringify([qty(ha, k1), qty(ha, k2), qty(hb, k1), qty(hb, k2)]));

  // Kol draugas galvojo, atliekamo nebeliko - nieko neįvyksta
  have(ha, k1, 2); have(hb, k2, 2);
  await api(b, { action: 'trade_set', offer: k2 });
  check('asked again', (await ask()).ok);
  have(ha, k1, 1);
  const late = await api(b, { action: 'trade_answer', id: last(), yes: 1 });
  check('nothing moves when the spare one is gone', !late.ok && qty(ha, k1) === 1 && qty(hb, k2) === 2);

  // Išsijungus mainus prašymai dingsta
  have(ha, k1, 2); await ask(); await api(b, { action: 'trade_set', on: 0 });
  check('turning it off ends the requests', sql(`SELECT status FROM game_trades WHERE id = ${last()}`) === 'cancelled');
  noJsErrors(a, b);
});

test('A spare pet moves to a friend, the first one stays home', async ({ browser }) => {
  const { a, b, ha, hb } = await two(browser);
  const pet = (h, s) => num(`SELECT COUNT(*) FROM game_pets WHERE hero_id = ${h} AND species = '${s}'`);
  sql(`DELETE FROM game_pets WHERE hero_id = ${hb} AND species = 'owlet'`);
  for (const s of ['owlet', 'kitten']) sql(`DELETE FROM game_items WHERE hero_id IN (${ha}, ${hb}) AND item_key = 'p_${s}'`);
  have(ha, 'p_owlet', 1); have(hb, 'p_kitten', 1);
  const mine = pet(ha, 'owlet'), kitten = pet(ha, 'kitten');
  for (const p of [a, b]) await api(p, { action: 'trade_set', on: 1 });
  await api(b, { action: 'trade_set', offer: 'p_kitten' });
  check('asked', (await api(a, { action: 'trade_ask', to: hb, give: 'p_owlet', want: 'p_kitten' })).ok);
  const done = await api(b, { action: 'trade_answer', id: num('SELECT MAX(id) FROM game_trades'), yes: 1 });
  check('the new pet lives with the friend', done.ok && pet(hb, 'owlet') === 1 && done.hero.pets.some(p => p.species === 'owlet'));
  check('my own pets stay', pet(ha, 'owlet') === mine && qty(ha, 'p_owlet') === 0);
  check('what I got lives with me or is spare', kitten ? qty(ha, 'p_kitten') === 1 : pet(ha, 'kitten') === 1);
  noJsErrors(a, b);
});

test('Trading is closed for guests and testers', async ({ browser, request }) => {
  sql("INSERT INTO site_settings (name, value) VALUES ('game_access', 'all') ON DUPLICATE KEY UPDATE value = 'all'");   // net kai žaidimas atidarytas visiems
  const url = BASE_URL + 'zaidimas.php?trade=1', guest = await request.get(url);
  check('guest gets nothing', guest.status() === 403 && !/"trade"/.test(await guest.text()), String(guest.status()));
  const look = async () => { const p = await login(browser, A, 1280, 900), r = await p.evaluate(u => fetch(u, { credentials: 'same-origin' }).then(async x => [x.status, await x.text()]), url); return [r[0], /"trade":/.test(r[1])]; };
  const admin = await look();
  check('a real administrator does (so the address is right)', admin[0] === 200 && admin[1], admin.join());
  sql(`UPDATE accounts SET is_tester = 1 WHERE email = '${A}'`);
  try {
    const tester = await look();
    check('tester gets nothing', tester[0] === 403 && !tester[1], tester.join());
  } finally { sql(`UPDATE accounts SET is_tester = 0 WHERE email = '${A}'`); }
});
