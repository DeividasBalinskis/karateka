// #187 (Denis): komandinis kumite - komandoje gali būti iki 4 narių, bet susitikime 3 kovos (ketvirtas - atsarginis),
// balai sumuojasi ir nugalėtojas skelbiamas tik po 3 kovų.
const { test } = require('@playwright/test');
const { sql, login, check, noJsErrors } = require('./helpers');

const saved = page => page.waitForFunction(() => /Išsaugota/.test((document.querySelector('.save-state') || {}).textContent || ''), null, { timeout: 15000 });

test('Budo team kumite: 4 in a team, 3 bouts, the reserve can be put in, scores add up (#187)', async ({ browser }) => {
  const a = await login(browser, 'info@karateka.lt', 1400, 900);
  await a.goto('admin/varzybos.php');
  await Promise.all([a.waitForNavigation(), a.click('text=🎲 Sukurti test varžybas')]);
  const tid = +sql('SELECT MAX(id) FROM tournaments');
  await a.goto(`admin/varzybu-sistema.php?id=${tid}`);
  await saved(a);
  await a.waitForTimeout(1200);
  const st = JSON.parse(sql(`SELECT state FROM tournaments WHERE id = ${tid}`));
  const ki = st.categories.findIndex(c => c.team && c.competitors.length >= 2 && c.draw && c.draw.slots);
  check('test data has a team group with a draw', ki >= 0);
  if (ki < 0) return;
  const cat = st.categories[ki];
  // Komandinė grupė tampa kumite; kiekviena komanda gauna ketvirtą narį; rezultatai išvalomi
  const paths = [`'$.categories[${ki}].discipline', 'kumite'`, `'$.categories[${ki}].draw.results', JSON_OBJECT()`, `'$.categories[${ki}].draw.scores', JSON_OBJECT()`];
  const adds = [];
  for (const comp of cat.competitors) {
    const t = st.teams[comp.id];
    const extra = Object.keys(st.people).find(id => !t.members.includes(id) && st.people[id].club === t.club)
      || Object.keys(st.people).find(id => !t.members.includes(id));
    adds.push(`'$.teams.${comp.id}.members', '${extra}'`);
  }
  sql(`UPDATE tournaments SET state = JSON_REMOVE(JSON_ARRAY_APPEND(JSON_SET(state, ${paths.join(', ')}), ${adds.join(', ')}), '$.categories[${ki}].draw.bouts') WHERE id = ${tid}`);
  check('every team has 4 members now', cat.competitors.every(comp => JSON.parse(sql(`SELECT JSON_LENGTH(state, '$.teams.${comp.id}.members') FROM tournaments WHERE id = ${tid}`)) === 4));

  await a.goto(`admin/varzybu-sistema.php?id=${tid}`);
  await a.click('#tab-live');
  if (await a.locator('#run').isVisible()) await a.click('#run-back');
  if (await a.locator('#area-pick.ask [data-my-area="all"]').count()) await a.click('#area-pick.ask [data-my-area="all"]');
  await a.locator(`[data-open-cat="${cat.id}"]`).first().click();
  await a.waitForSelector('#run:not([hidden])');
  await a.locator('#draw-view .bout-open').first().click();
  await a.waitForSelector('#bout:not([hidden]) .bt-round');
  check('first bout of 3', /Kova 1 \/ 3/.test(await a.locator('#bout .bt-round').textContent()), await a.locator('#bout .bt-round').textContent());
  check('the reserve is in the list (4 names)', await a.locator('#bout select[data-tm="a"] option').count() === 4);
  // 1 kova: AKA +2; 2 kova: įstatomas atsarginis; 3 kova: SHIRO +1
  await a.click('#bout [data-pt="a|2"]');
  await a.click('#bt-next');
  check('second bout', /Kova 2 \/ 3/.test(await a.locator('#bout .bt-round').textContent()));
  const reserve = await a.locator('#bout select[data-tm="a"] option').nth(3).textContent();
  await a.selectOption('#bout select[data-tm="a"]', '3');
  check('reserve fights now', (await a.locator('#bout select[data-tm="a"] option:checked').textContent()) === reserve, reserve);
  await a.click('#bt-next');
  check('third bout is the last one', /Kova 3 \/ 3/.test(await a.locator('#bout .bt-round').textContent()) && await a.locator('#bt-next').count() === 0
    && await a.locator('#bt-finish').count() === 1);
  await a.click('#bout [data-pt="b|1"]');
  await a.click('#bt-finish');
  await a.waitForTimeout(1200);
  await saved(a);
  const after = JSON.parse(sql(`SELECT JSON_EXTRACT(state, '$.categories[${ki}].draw.scores') FROM tournaments WHERE id = ${tid}`));
  check('team score is the sum of 3 bouts (2:1)', Object.values(after || {}).includes('2:1'), JSON.stringify(after));
  noJsErrors(a);
});
