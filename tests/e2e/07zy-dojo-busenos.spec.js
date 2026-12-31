// Dojo būsenos: treniruojasi, medituoja, miega - ir po mažą žaidimą kiekvienai. Naršyklė atsiunčia tik rezultatą, visa kita sprendžia serveris:
// praėjęs laikas, savas kovotojas, vienas kartas, riba. Papildomi XP - tik kai įjungta (game_bonus_week) ir narys buvo treniruotėje.
const { test, expect } = require('@playwright/test');
const { sql, login, check, noJsErrors, gameStyle, ids } = require('./helpers');

const MEMBER = 'narys@karateka.test', OTHER = 'jaunuolis@karateka.test', TESTER = 'testuotojas-busenos@karateka.test';
const STATES = ['treniruote', 'meditacija', 'miegas'];
const api = (p, data) => p.evaluate(d => DL.api(d), data);
const setting = (name, value) => value === '' ? sql(`DELETE FROM site_settings WHERE name = '${name}'`) : sql(`INSERT INTO site_settings (name, value) VALUES ('${name}', '${value}') ON DUPLICATE KEY UPDATE value = '${value}'`);
const ready = p => p.waitForFunction(() => window.DL && DL.hero && DL.hero() && document.querySelector('.dl-hero canvas'));

/** Dojo be mokymo, su pasirinktu kovotoju */
async function dojo(browser, email, w, h) {
  const p = await login(browser, email, w, h);
  await p.goto('dojo.php');
  await ready(p);
  if (await p.evaluate(() => !GameArt.inkId(DL.hero().species))) { await p.click('[data-start="kitsune"]'); await p.click('[data-startok]'); await expect(p.locator('.dl-over')).toBeHidden(); }
  await api(p, { action: 'gt', data: { tut: 'dojo' } });
  await p.reload();
  await ready(p);
  return p;
}
/** Žaidimas be laukimo: pradžia serveryje, pradžios laikas perkeliamas atgal, pabaiga */
async function play(p, state, score, ago = 40) {
  const s = await api(p, { action: 'mini_start', state });
  if (ago) sql(`UPDATE game_minis SET started_at = NOW() - INTERVAL ${ago} SECOND WHERE id = ${s.id}`);
  return Object.assign({ id: s.id }, await api(p, { action: 'mini_end', id: s.id, score }));
}

test.beforeAll(() => { gameStyle('tusas'); setting('game_access', 'all'); });

test('Dojo states on a phone: the choice stays, every game opens and closes, one is played to the end', async ({ browser }) => {
  test.setTimeout(180_000);
  const p = await dojo(browser, MEMBER, 375, 812);
  const hid = await p.evaluate(() => DL.hero().id);
  sql(`DELETE FROM game_minis WHERE hero_id = ${hid}`);
  await api(p, { action: 'state', state: '' });
  await p.reload();
  await ready(p);
  check('three choices, nothing chosen', await p.locator('.dl-st [data-state]').count() === 3 && await p.locator('.dl-st [aria-pressed="true"]').count() === 0);
  check('no game is offered before a choice', await p.locator('.dl-st [data-mini]').count() === 0);
  for (const s of STATES) {
    await p.click(`[data-state="${s}"]`);
    await expect(p.locator(`[data-state="${s}"]`)).toHaveAttribute('aria-pressed', 'true');
    check(s + ': only one is chosen', await p.locator('.dl-st [aria-pressed="true"]').count() === 1);
    await expect.poll(() => sql(`SELECT COALESCE(JSON_VALUE(home, '$.state'), '') FROM game_heroes WHERE id = ${hid}`)).toBe(s);
    await p.click(`[data-mini="${s}"]`);
    await expect(p.locator('.dl-mini')).toBeVisible();
    check(s + ': a goal and one button to start', await p.locator('.mn-k p').count() === 1 && await p.locator('[data-bm="go"]').isVisible());
    const small = await p.evaluate(() => [...document.querySelectorAll('.dl-st button, .dl-mini button')].filter(b => b.offsetWidth && b.getBoundingClientRect().height < 43.5).map(b => b.className));
    check(s + ': buttons are at least 44 px', small.length === 0, small.join(' | '));
    check(s + ': no sideways scroll', await p.evaluate(() => document.documentElement.scrollWidth) <= 375);
    await p.keyboard.press('Escape');
    await expect(p.locator('.dl-mini')).toHaveCount(0);
    check(s + ': the focus returns to the button that opened it', await p.evaluate(() => (document.activeElement.dataset || {}).mini) === s);
  }
  // Pradėtas ir paliktas žaidimas nieko neduoda
  await p.click('[data-mini="miegas"]');
  await p.click('[data-bm="go"]');
  await p.waitForSelector('.mn-d', { timeout: 15_000 });
  await p.click('[data-bm="quit"]');
  await expect(p.locator('.dl-mini')).toHaveCount(0);
  check('leaving early gives nothing', sql(`SELECT COUNT(*) FROM game_minis WHERE hero_id = ${hid} AND finished_at IS NOT NULL`) === '0');
  await p.reload();
  await ready(p);
  await expect(p.locator('[data-state="miegas"]')).toHaveAttribute('aria-pressed', 'true');
  // Iki galo: spaudžiamas užsidegęs taikinys
  await p.click('[data-state="treniruote"]');
  await p.click('[data-mini="treniruote"]');
  await p.click('[data-bm="go"]');
  await p.waitForSelector('.dl-mini.play', { timeout: 10_000 });
  for (const end = Date.now() + 45_000; Date.now() < end && !await p.locator('.mn-k .st').count();) {
    const z = await p.evaluate(() => { const b = document.querySelector('.mn-t.lit'); return b ? b.dataset.z : ''; });
    if (z !== '') await p.keyboard.press(String(+z + 1));
    await p.waitForTimeout(150);
  }
  await expect(p.locator('.mn-k .st').first()).toBeVisible();
  const report=p.locator('.mn-k .mn-report');
  await expect(report).toBeVisible();
  const score=Number((await report.locator('strong').innerText()).split('/')[0]);
  expect(score).toBeGreaterThan(0);
  expect(await report.locator('small').count()).toBe(score<75?2:1);
  check('the server kept the result', +sql(`SELECT score * stars FROM game_minis WHERE hero_id = ${hid} AND state = 'treniruote' AND finished_at IS NOT NULL`) > 0);
  await p.waitForTimeout(700);
  await p.click('.mn-f [data-bm="quit"]');
  await expect(p.locator('.dl-mini')).toHaveCount(0);
  check('this week is marked', await p.locator('[data-state="treniruote"] .bs-w.on').count() === 1);
  await p.click('[data-state="treniruote"]');
  await expect(p.locator('.dl-st [aria-pressed="true"]')).toHaveCount(0);
  await expect.poll(() => sql(`SELECT COALESCE(JSON_VALUE(home, '$.state'), '') FROM game_heroes WHERE id = ${hid}`)).toBe('');
  noJsErrors(p);
});

test('Dojo mini games: the server decides what counts', async ({ browser }) => {
  const a = await dojo(browser, MEMBER, 1440, 900), b = await dojo(browser, OTHER, 375, 812);
  const ha = await a.evaluate(() => DL.hero().id);
  sql(`DELETE FROM game_minis WHERE hero_id = ${ha}`);
  sql(`DELETE FROM game_matches WHERE a_hero = ${ha} OR b_hero = ${ha}`);
  const week = await a.evaluate(async () => (await DL.api({ action: 'state', state: '' })).hero.gt.week[0]);

  const fast = await play(a, 'treniruote', 90, 0);
  check('a result that came too fast is refused', fast.ok === false);
  const old = await play(a, 'treniruote', 90, 1200);
  check('a result older than 15 minutes is refused', old.ok === false);
  check('nothing is saved', sql(`SELECT COUNT(*) FROM game_minis WHERE hero_id = ${ha} AND finished_at IS NOT NULL`) === '0');

  const other = await api(b, { action: 'mini_start', state: 'miegas' });
  sql(`UPDATE game_minis SET started_at = NOW() - INTERVAL 40 SECOND WHERE id = ${other.id}`);
  check('the game of another child cannot be finished', (await api(a, { action: 'mini_end', id: other.id, score: 90 })).ok === false && sql(`SELECT finished_at IS NULL FROM game_minis WHERE id = ${other.id}`) === '1');
  check('unknown state is refused', (await api(a, { action: 'mini_start', state: 'kova' })).ok === false);

  const one = await play(a, 'treniruote', 99999);
  check('the score is cut to the maximum', one.ok && one.stars === 3 && one.best === true && sql(`SELECT score FROM game_minis WHERE id = ${one.id}`) === '100', JSON.stringify([one.ok, one.stars, one.best]));
  check('a second finish is refused', (await api(a, { action: 'mini_end', id: one.id, score: 100 })).ok === false);
  const receipt = await api(a, { receipt: 'mini', id: one.id });
  check('a lost finish response can be recovered without a second award', receipt.ok && receipt.stars === 3 && receipt.score === 100 && receipt.xp === one.xp);
  check('only the owner can read a completed result', !(await api(b, { receipt: 'mini', id: one.id })).ok);
  check('an unfinished round has no result', !(await api(b, { receipt: 'mini', id: other.id })).ok);
  const low = await play(a, 'meditacija', -5);
  check('played to the end is always one star', low.ok && low.stars === 1 && sql(`SELECT score FROM game_minis WHERE id = ${low.id}`) === '0');
  check('two of three games are not yet a finished game', low.hero.gt.week[0] === week, `${week} -> ${low.hero.gt.week[0]}`);
  const three = await play(a, 'miegas', 60);
  check('two stars from 45 points', three.ok && three.stars === 2);
  check('all three are marked for this week', STATES.every(s => three.hero.gt.state.week[s] === true), JSON.stringify(three.hero.gt.state));
  check('all three together are one finished game for the weekly gift', three.hero.gt.week[0] === Math.min(3, week + 1), `${week} -> ${three.hero.gt.week[0]}`);
  check('playing them again adds nothing', (await play(a, 'miegas', 60)).hero.gt.week[0] === Math.min(3, week + 1));

  // Svečias ir testuotojas žaidimo nepasiekia
  const g = await login(browser, null);
  await g.goto('index.php');
  check('a guest gets 403', (await g.request.post('zaidimas.php', { data: { action: 'mini_start', state: 'miegas' } })).status() === 403);
  sql(`DELETE FROM accounts WHERE email = '${TESTER}'`);
  sql(`INSERT INTO accounts (email, password_hash, first_name, last_name, role, status, email_verified_at, approved_at, is_tester)
       SELECT '${TESTER}', password_hash, 'Kostas', 'Testuotojas', 'admin', 'active', NOW(), NOW(), 1 FROM accounts WHERE email = 'info@karateka.lt'`);
  const t = await login(browser, TESTER);
  check('a tester gets 403', (await t.request.post('zaidimas.php', { data: { action: 'mini_start', state: 'miegas' } })).status() === 403);
  sql(`DELETE FROM accounts WHERE email = '${TESTER}'`);
  noJsErrors(a, b);
});

test('Dojo mini games: extra XP are off; when on, one a week and only after a training', async ({ browser }) => {
  const p = await dojo(browser, MEMBER, 1440, 900);
  const mid = ids().tomas, hid = await p.evaluate(() => DL.hero().id);
  const was = sql("SELECT value FROM site_settings WHERE name = 'game_bonus_week'");
  const recent = sql(`SELECT COALESCE(GROUP_CONCAT(QUOTE(training_date)), '') FROM attendance WHERE member_id = ${mid} AND present = 1 AND training_date >= CURDATE() - INTERVAL 8 DAY`);
  const today = sql(`SELECT COUNT(*) FROM attendance WHERE member_id = ${mid} AND training_date = CURDATE()`);
  const all = () => +sql(`SELECT COUNT(*) FROM point_awards WHERE member_id = ${mid}`);
  const bonus = () => +sql(`SELECT COALESCE(SUM(pa.points), 0) FROM point_awards pa JOIN point_categories pc ON pc.id = pa.category_id WHERE pa.member_id = ${mid} AND pc.code = 'game_bonus'`);
  const clean = () => { sql(`DELETE pa FROM point_awards pa JOIN point_categories pc ON pc.id = pa.category_id WHERE pa.member_id = ${mid} AND pc.code = 'game_bonus'`); sql(`DELETE FROM game_minis WHERE hero_id = ${hid}`); };
  const trained = () => sql(`INSERT INTO attendance (member_id, training_date, group_id, present) VALUES (${mid}, CURDATE(), NULL, 1) ON DUPLICATE KEY UPDATE present = 1`);
  try {
    check('the hero belongs to the member', sql(`SELECT member_id FROM game_heroes WHERE id = ${hid}`) === String(mid));
    clean();
    setting('game_bonus_week', '0');
    trained();
    const n = all(), off = await play(p, 'treniruote', 100);
    check('0: nothing is given', off.ok && off.xp === 0 && all() === n && off.hero.gt.state.bonus.on === false, JSON.stringify(off.hero.gt.state.bonus));

    setting('game_bonus_week', '1');
    sql(`UPDATE attendance SET present = 0 WHERE member_id = ${mid} AND training_date >= CURDATE() - INTERVAL 8 DAY`);
    check('1: not without a training in the last 7 days', (await play(p, 'treniruote', 100)).xp === 0 && all() === n);
    trained();
    check('1: not for one star', (await play(p, 'treniruote', 10)).xp === 0 && all() === n);
    const got = await play(p, 'treniruote', 100);
    check('1: one point after a training', got.xp === 1 && all() === n + 1 && bonus() === 1 && got.hero.gt.state.bonus.got === 1, JSON.stringify([got.xp, all() - n, bonus()]));
    check('1: no second one this week', (await play(p, 'miegas', 100)).xp === 0 && bonus() === 1);

    clean();
    setting('game_bonus_week', '3');
    const id = []; for (let i = 0; i < 2; i++) id.push((await api(p, { action: 'mini_start', state: 'miegas' })).id);
    sql(`UPDATE game_minis SET started_at = NOW() - INTERVAL 40 SECOND WHERE id IN (${id.join(',')})`);
    const both = await Promise.all(id.map(i => api(p, { action: 'mini_end', id: i, score: 100 })));
    check('3: the same game gives one point a day, also when two come at the same moment', both.every(r => r.ok) && both[0].xp + both[1].xp === 1 && bonus() === 1);
    setting('game_bonus_week', '99');
    for (const s of STATES) await play(p, s, 100);
    check('never more than three a week', bonus() === 3 && (await p.evaluate(async () => (await DL.api({ hero: 1 })).hero.gt.state.bonus)).cap === 3);
  } finally {
    setting('game_bonus_week', was);
    clean();
    if (today === '0') sql(`DELETE FROM attendance WHERE member_id = ${mid} AND training_date = CURDATE()`);
    if (recent) sql(`UPDATE attendance SET present = 1 WHERE member_id = ${mid} AND training_date IN (${recent})`);
  }
  noJsErrors(p);
});

test('Spirits · finished repeats count once each and only one gift is due', async ({ browser }) => {
  const p = await dojo(browser, MEMBER, 375, 812);
  const id = Number(await p.evaluate(() => DL.hero().id));
  const wk = "hero_id="+id+" AND reason=CONCAT('wk:',YEARWEEK(CURDATE(),3))";
  const gifts = () => Number(sql('SELECT COUNT(*) FROM game_boxes WHERE '+wk));
  const pose=()=>sql(`SELECT COALESCE(JSON_VALUE(home, '$.state'), '') FROM game_heroes WHERE id = ${id}`);
  const before=pose(), target=before==='meditacija'?'treniruote':'meditacija';
  try {
    await p.goto('dojo.php?spirits=1');
    await ready(p);
    expect(await p.evaluate(() => !!GameArt.spirits)).toBe(true);
    sql('DELETE FROM game_minis WHERE hero_id='+id);
    sql('DELETE FROM game_matches WHERE a_hero='+id+' OR b_hero='+id);
    sql('DELETE FROM game_boxes WHERE '+wk);
    await api(p,{action:'mini_start',state:'meditacija'});
    expect((await api(p,{hero:1})).hero.gt.week).toEqual([0,3]);
    for(const n of [1,2,3,3]){
      const done=await play(p,'meditacija',0);
      expect(done.ok).toBe(true);
      expect(done.hero.gt.week).toEqual([n,3]);
      expect((await api(p,{action:'mini_end',id:done.id,score:10})).ok).toBe(false);
      expect(gifts()).toBe(n===3?1:0);
    }
    await p.reload();
    await ready(p);
    await expect(p.locator('.bs-goal')).toContainText('3/3');
    await p.locator('.bs-goal').click();
    await expect(p.locator('.mn-route [data-pose]')).toHaveCount(3);
    await p.locator('[data-pose="'+target+'"]').click();
    await expect.poll(pose).toBe(target);
    await expect(p.locator('.dl-sheet')).toBeHidden();
    await expect(p.locator('.bs-goal')).toBeFocused();
    expect(gifts()).toBe(1);
    noJsErrors(p);
  } finally {
    try {
      if(pose()!==before)await api(p,{action:'state',state:before});
      sql('DELETE FROM game_minis WHERE hero_id='+id);
      sql('DELETE FROM game_boxes WHERE '+wk);
    } finally { await p.context().close(); }
  }
});
