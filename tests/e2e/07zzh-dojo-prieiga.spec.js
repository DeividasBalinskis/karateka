// Isolated synthetic member linked as a child of the standard test administrator.
// The temporary member owns all inventory changed here. Deleting it also removes its game rows (035).
const { test, expect } = require('@playwright/test');
const { login, sql, gameStyle } = require('./helpers');

test('Dojo rejects stale hero writes and keeps admin powers off a linked child', async ({ browser }) => {
  const admin = 'info@karateka.lt';
  const uid = Number(sql(`SELECT id FROM accounts WHERE email = '${admin}'`));
  expect(uid).toBeGreaterThan(0);
  const oldStyle = sql("SELECT HEX(value) FROM site_settings WHERE name = 'game_style'");
  const mid = Number(sql("INSERT INTO members (first_name,last_name,birth_date,status) VALUES ('Dojo','Access-E2E','2015-01-01','active'); SELECT LAST_INSERT_ID()"));
  expect(mid).toBeGreaterThan(0);
  let page;
  try {
    gameStyle('tusas');
    page = await login(browser, admin);
    const open = async (id = 0) => {
      await page.goto(id ? 'dojo.php?h=' + id : 'dojo.php');
      await page.waitForFunction(() => window.DL && DL.hero());
      return page.evaluate(() => ({ id: +DL.hero().id, admin: GAME.admin, chars: DL.hero().chars, start: DL.C.charStart }));
    };
    const post = data => page.evaluate(async data => {
      const res = await fetch(GAME.api, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': GAME.csrf }, body: JSON.stringify(data) });
      const { ok, hero } = await res.json();
      return { status: res.status, ok, species: hero?.species, chars: hero?.chars, equipment: hero?.gt?.gear?.sq };
    }, data);
    const owner = await open();
    expect(owner.admin).toBe(true);
    expect(owner.chars).toHaveLength(35);   // K10 išimtas 2026-12-18
    expect(owner.chars).not.toContain('beetle');
    expect(await post({ action: 'test', h: owner.id })).toMatchObject({ status: 200, ok: true });
    for (const h of [0, -1, null, [owner.id], owner.id + 'x']) {
      expect(await post({ action: 'save', h, data: {} })).toMatchObject({ status: 403, ok: false });
    }

    sql(`INSERT INTO account_members (account_id,member_id,relation) VALUES (${uid},${mid},'parent')`);
    await open();
    const h = Number(sql(`SELECT id FROM game_heroes WHERE member_id = ${mid}`));
    expect(h).toBeGreaterThan(0);
    expect(h).not.toBe(owner.id);
    const child = await open(h);
    expect(child).toMatchObject({ id: h, admin: false, start: ['kitsune', 'icepanda', 'hedgehog'] });
    const first = await post({ action: 'gt', h, data: { start: 'kitsune' } });
    expect(first).toMatchObject({ ok: true, species: 'kitsune', chars: child.start });
    expect(await post({ action: 'test', h, try: 'shark' })).toMatchObject({ status: 403, ok: false });
    expect(await post({ action: 'test', h, all_items: 1 })).toMatchObject({ status: 403, ok: false });
    expect(await post({ action: 'save', h, data: { species: 'shark' } })).toMatchObject({ species: 'kitsune', chars: child.start });
    expect(await post({ action: 'gt', h, data: { gear: { sq: 'desine', k: 's_lazda' } } })).toMatchObject({ equipment: { desine: 's_lazda', kaire: '' } });
    expect((await open(h)).chars).toEqual(child.start);
    expect(await page.evaluate(() => DL.hero().gt.gear.style)).toBe('staff');

    // Replay the earlier nine-choice cohort, where the original choice and worn fighter differed.
    sql(`UPDATE game_heroes SET species = 'swolf', home = JSON_OBJECT('start','kitsune') WHERE id = ${h} AND member_id = ${mid}`);
    const changed = await post({ action: 'save', h, data: { species: 'icepanda' } });
    expect(changed.species).toBe('icepanda');
    expect(changed.chars).toEqual(expect.arrayContaining(['swolf','scat','stone','turtle','frog','weasel','crane','oni']));
    expect(changed.chars).not.toContain('shark');
    expect((await post({ action: 'save', h, data: { species: 'swolf' } })).species).toBe('swolf');
    sql(`DELETE FROM account_members WHERE account_id = ${uid} AND member_id = ${mid}`);
    expect(await post({ action: 'save', h, data: {} })).toMatchObject({ status: 403, ok: false });
  } finally {
    sql(`DELETE FROM account_members WHERE account_id = ${uid} AND member_id = ${mid}; DELETE FROM members WHERE id = ${mid} AND last_name = 'Access-E2E'`);
    if (oldStyle) sql(`UPDATE site_settings SET value = UNHEX('${oldStyle}') WHERE name = 'game_style'`);
    else sql("DELETE FROM site_settings WHERE name = 'game_style'");
    if (page) await page.context().close();
  }
});
