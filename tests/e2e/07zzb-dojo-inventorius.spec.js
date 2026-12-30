// Inventorius administratoriui: visi 35 kovotojai (K10 išimtas 2026-12-18) ir 18 gyvūnėlių spalvoti (ir neturimi), vienas paspaudimas pasirenka, du - atidaro didelį. v2.25: be „Patinka“ ir pastabų, niekas nesiunčiama.
// Kas turima, skaičiai ir vaiko taisyklės nesikeičia; vaikas vertinimo nemato ir neturimo pasiimti negali.
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');
const { sql, login, check, noJsErrors, gameStyle, BASE_URL } = require('./helpers');

const SHOTS = path.join(__dirname, '..', '..', '.ai', 'shots'), ADMIN = 'info@karateka.lt', LIST = "rev = 'dizainas'";
const row = key => sql(`SELECT CONCAT(IFNULL(mark, '-'), '|', IFNULL(comment, '')) FROM review_marks WHERE ${LIST} AND change_id = '${key}' AND account_id = (SELECT id FROM accounts WHERE email = '${ADMIN}')`);
const clean = () => sql(`DELETE FROM review_marks WHERE ${LIST}`), shot = (p, name) => fs.existsSync(SHOTS) ? p.screenshot({ path: path.join(SHOTS, name + '.png') }) : null;
const ready = p => p.waitForFunction(() => window.DL && DL.hero && DL.hero() && document.querySelector('.dl-hero canvas.ink-hero'));
async function enter(p) {
  await p.goto('dojo.php'); await ready(p);
  if (await p.evaluate(() => !GameArt.inkId(DL.hero().species))) { await p.click('[data-start="kitsune"]'); await p.click('[data-startok]'); await expect(p.locator('.dl-over')).toBeHidden(); }
  await p.waitForTimeout(950); if (await p.locator('.dl-skip').isVisible()) await p.click('.dl-skip');
}
/** Žinoma pradžia: 35 administratoriui prieinami kovotojai (K10 išimtas 2026-12-18) ir nė vieno gyvūnėlio. Kiti Dojo testai (07zz2, 07zz8 ir kt.) tam pačiam administratoriui atrakina viską ir taip palieka, o čia reikia ir neturimų.
    Tai tas pats „Pradėti kaip naujas vaikas“ iš Dojo testavimo: daiktų ir teisių tik sumažėja */
async function fresh(p) {
  await p.goto('dojo.php'); await ready(p);
  for (const d of [{ action: 'test', reset: 1 }, { action: 'gt', data: { start: 'kitsune' } }, { action: 'gt', data: { tut: 'dojo' } }]) expect((await p.evaluate(d => DL.api(d), d)).ok, JSON.stringify(d)).toBe(true);
  await enter(p);
  expect(await p.evaluate(() => DL.C.charStart)).toEqual(['kitsune', 'icepanda', 'hedgehog']);
  expect(await p.evaluate(() => [DL.hero().species, new Set(DL.hero().chars).size, DL.hero().pets.length]), 'admin can select every fighter without owning any pet').toEqual(['kitsune', 35, 0]);
}
// Skrynia atsidaro ten, kur vaikas buvo paskutinį kartą: skiltį spaudžiame tik tada, kai atsidarė kita (pasirinktoji telefone nerodoma kaip mygtukas)
const bag = async (p, tab) => {
  await p.click(tab ? '.dl-chest' : '.dl-mirror');
  await expect(p.locator('.dl-sheet'), 'the chest or the mirror opens the inventory').toBeVisible(); await expect(p.locator('.dl-sheet')).toHaveAttribute('data-s', 'inv');   // tik tada - skiltis: paslėpto lango skilties nespaudžiama
  if (tab) { const t = p.locator(`.iv-t [data-s="${tab}"]`); if (await t.getAttribute('aria-selected') !== 'true') await t.click(); await expect(t).toHaveAttribute('aria-selected', 'true'); }
  await p.waitForSelector('.iv-r [data-pick]'); await p.waitForTimeout(350);
};
const tile = (p, k) => p.locator(`.iv-r [data-pick="${k}"]`), name = p => p.locator('.sk-t h3').textContent();
const state = p => p.evaluate(() => {
  const all = s => [...document.querySelectorAll('.iv-r ' + s)].map(b => b.dataset.pick), t = k => document.querySelector('.iv-t [data-s="' + k + '"] small').textContent.trim();
  return { sheet: document.querySelector('.dl-sheet').dataset.s, tab: document.querySelector('.iv-t [aria-selected="true"]')?.dataset.s, chars: t('chars'), pets: t('pets'), total: document.querySelector('.dl-sheet h2 small').textContent,
    tiles: all('[data-pick]'), locked: all('[data-pick].no'), ticked: all('[data-pick].on'), sel: all('[data-pick][aria-pressed="true"]'), mys: document.querySelectorAll('.iv-r .mys').length, hero: DL.hero().species, own: DL.hero().chars.slice().sort().join(), friend: (DL.hero().pet || {}).species || '' };
});
/** Kiek plytelių nupiešta ir be šešėlio: perslenkamas visas sąrašas, nes piešiama tik tai, kas matoma */
async function colour(p) {
  const seen = new Set(), drawn = () => [...document.querySelectorAll('.iv-r [data-pick]')].filter(b => { const c = b.querySelector('canvas'); if (!c || getComputedStyle(c).filter !== 'none' || !c.width) return false; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 160) if (d[i] > 120) n++; return n > 20; }).map(b => b.dataset.pick);
  for (const at of [0, .2, .4, .6, .8, 1, 0]) { await p.evaluate(at => { const r = document.querySelector('.iv-r'); r.scrollTop = (r.scrollHeight - r.clientHeight) * at; }, at); await p.waitForTimeout(250); (await p.evaluate(drawn)).forEach(k => seen.add(k)); }
  return seen.size;
}

test.beforeAll(() => { gameStyle('tusas'); clean(); });
test.afterAll(clean);

for (const [w, h] of [[1440, 900], [375, 812]]) {
  test(`Administrator: every design in the inventory, one click selects, a double click opens it large (${w} px)`, async ({ browser }) => {
    clean(); sql(`UPDATE accounts SET theme = 'sakura' WHERE email = '${ADMIN}'`); const p = await login(browser, ADMIN, w, h); p.setDefaultTimeout(8000); await fresh(p); await bag(p);
    const a = await state(p), hid = await p.evaluate(() => DL.hero().id), species = () => sql(`SELECT species FROM game_heroes WHERE id = ${hid}`), was = species();
    check('opens on the fighters', a.tab === 'chars', a.tab); check('all 35 fighters, no duplicate or mystery slots, no K10', new Set(a.tiles).size === 35 && a.tiles.length === 35 && !a.mys && !a.tiles.includes('beetle'), a.tiles.length + ' + ' + a.mys);
    check('admin has every fighter available', !a.locked.length && a.chars === '35 / 35' && a.own === a.tiles.slice().sort().join(), a.chars + ', locked ' + a.locked.length);
    await expect.poll(() => colour(p), { message: 'all 35 fighters in colour', timeout: 10_000 }).toBe(35);

    // Spaudžiant varnelė lieka tik prie naudojamo, o plytelės nepajuda iš po pelės
    const calm = await p.evaluate(() => { const out = []; for (const b of document.querySelectorAll('.iv-r [data-pick]')) { const y = b.getBoundingClientRect().top; b.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 })); const d = Math.abs(b.getBoundingClientRect().top - y), on = [...document.querySelectorAll('.iv-r .tl.on')].map(x => x.dataset.pick).join(); if (d > .6 || document.querySelector('.dl-sheet').dataset.s !== 'inv') out.push(b.dataset.pick + ' moves the tiles by ' + d); if (on !== DL.hero().species) out.push(b.dataset.pick + ': ticked ' + on); } return out; });
    check('clicking never ticks the locked ones and never moves the tiles', !calm.length, calm.slice(0, 4).join(' | '));

    // Tikras dvigubas paspaudimas ant paskutinio
    await p.waitForTimeout(550); // Previous synthetic click was the same tile. Start a new gesture.
    const far = 'manta'; await tile(p, far).scrollIntoViewIfNeeded(); await tile(p, far).click(); await p.waitForTimeout(700);
    check('one click only selects', (await state(p)).sel.join() === far && await p.locator('.dl-sheet').getAttribute('data-s') === 'inv'); await shot(p, 'inv_admin_' + w);
    const title = await p.locator('.pv-d h3').innerText(); await tile(p, far).dblclick(); await p.waitForSelector('.sk-t'); await p.waitForTimeout(500);
    const big = w >= 1100 ? '.dl-hero canvas.ink-hero' : '.sk-p canvas.ink-hero', ink = await p.locator(big).getAttribute('data-ink'), px = await p.locator(big).evaluate(c => Math.round(c.getBoundingClientRect().width));
    check('a double click opens exactly this one, large', ink === far && await name(p) === title && px >= (w >= 1100 ? 400 : 240), [ink, await name(p), px].join());
    check('no text is selected', await p.evaluate(() => getSelection().toString()) === ''); check('looking changes nothing', species() === was && await p.evaluate(() => DL.hero().species) === a.hero); await shot(p, 'inv_didelis_' + w);
    await p.click('[data-goback]'); let b = await state(p); check('back to the same fighter', b.tab === 'chars' && b.sel.join() === far && b.chars === a.chars && b.total === a.total, JSON.stringify([b.tab, b.sel]));
    check('and he is in sight', await tile(p, far).evaluate(t => { const r = t.getBoundingClientRect(), v = t.closest('.iv-r').getBoundingClientRect(); return r.top >= v.top - 1 && r.bottom <= v.bottom + 1 && document.activeElement === t; }));

    // Du lėti paspaudimai ir du skirtingi kovotojai - ne dvigubas
    await p.waitForTimeout(600); await tile(p, far).click(); await p.waitForTimeout(750); await tile(p, far).click(); check('two slow clicks do not open', await p.locator('.sk-t').count() === 0);
    await p.waitForTimeout(600); await tile(p, far).click({ clickCount: 3 }); await p.waitForSelector('.sk-t'); await p.waitForTimeout(300); check('a third stray click hits nothing', await p.locator('.sk.fighter').count() === 1 && await name(p) === title, await name(p)); await p.click('[data-goback]');
    await p.evaluate(() => { document.querySelector('.iv-r').scrollTop = 0; }); await tile(p, 'kitsune').click(); await tile(p, 'swolf').click(); check('two different ones do not open', await p.locator('.sk-t').count() === 0 && (await state(p)).sel.join() === 'swolf');
    check('nothing was put on', species() === was);

    // Klaviatūra ir mygtukas
    await p.waitForTimeout(550); await tile(p, 'tree').focus(); await p.keyboard.press('Enter'); check('Enter selects', (await state(p)).sel.join() === 'tree'); await p.keyboard.press('Enter'); await p.waitForSelector('.sk-t'); check('Enter again opens', await p.locator(big).getAttribute('data-ink') === 'tree');
    await p.goBack(); await p.waitForTimeout(250); check('the browser\'s Back returns to the inventory', (await state(p)).sel.join() === 'tree'); await p.click('[data-big]'); await p.waitForSelector('.sk-t'); check('the button opens it too', await p.locator(big).getAttribute('data-ink') === 'tree'); await p.click('[data-goback]');
    const box = await p.evaluate(() => {
      const r = s => [s, document.querySelector('.iv-l ' + s).getBoundingClientRect()], all = ['.pv-d h3', '[data-big]', '.pv-a > :last-child', '.pv-p'].map(r), hit = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1, over = [], s = document.querySelector('.dl-sheet').getBoundingClientRect();
      all.forEach((a, i) => all.slice(i + 1).forEach(b => { if (hit(a[1], b[1])) over.push(a[0] + ' x ' + b[0]); })); const name = document.querySelector('.pv-d h3');
      return { over, small: all.slice(1, 3).filter(x => x[1].height < 44).map(x => x[0]), out: all.filter(x => x[1].left < s.left || x[1].right > s.right).map(x => x[0]), wide: document.documentElement.scrollWidth - innerWidth, cut: [...document.querySelectorAll('.pv-a .dl-b')].filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent), rows: +(document.querySelector('.iv-r').clientHeight / document.querySelector('.iv-r .tl').offsetHeight).toFixed(1) };
    });
    check('controls: 44 px, nothing overlaps, nothing sticks out', !box.over.length && !box.small.length && !box.out.length && !box.cut.length && box.wide <= 0, JSON.stringify(box)); check('at least two rows of fighters stay in sight', box.rows >= 2, String(box.rows));

    // v2.25: vertinimų nėra - nei „Patinka“, nei pastabos, nei ženklų; naršant niekas nesiunčiama ir nekeičiama
    let sent = 0; await p.route('**/tema.php', r => { sent++; return r.continue(); });
    for (const k of ['swolf', 'ghost', 'shark', 'tree']) await tile(p, k).click();
    check('no likes, notes or marks, nothing sent', await p.locator('.rv-l, .rv-n, .rv-s, [data-rvcopy], .iv-r .rv-m').count() === 0 && sent === 0 && species() === was, String(sent));
    await p.click('.iv-t [data-s="pets"]');

    // Gyvūnėliai: ta pati tvarka
    b = await state(p); check('18 pets and 2 still to come', b.tiles.length === 18 && b.mys === 2, b.tiles.length + ' + ' + b.mys); check('their count stays too', b.pets === a.pets && b.pets === (18 - b.locked.length) + ' / 20', b.pets); await expect.poll(() => colour(p), { timeout: 10_000 }).toBe(18);
    const pet = b.locked.includes('octopus') ? 'octopus' : b.locked[0]; await tile(p, pet).click(); await shot(p, 'inv_admin_gyvunai_' + w); await tile(p, pet).dblclick(); await p.waitForSelector('.sk.pet .sk-t');
    check('a pet opens large, no note', await p.locator('.sk-p canvas').count() === 1 && await p.locator('.rv-n, .rv-l').count() === 0); await p.click('[data-goback]');
    check('back, the friend is unchanged and nothing was sent', (await state(p)).friend === a.friend && sent === 0); await p.unroute('**/tema.php');

    // Daiktai ir kortos: matyti galima viską, skaičiai tie patys
    for (const [tab, n] of [['items', 20], ['cards', 20]]) { await p.click(`.iv-t [data-s="${tab}"]`); const s = await p.evaluate(() => { const t = [...document.querySelectorAll('.iv-r [data-pick]')]; return { n: t.length, dark: t.filter(b => b.classList.contains('no') && [...b.querySelectorAll('img')].some(i => getComputedStyle(i).filter !== 'none')).length, blank: document.querySelectorAll('.iv-r [data-pick] .kc.no').length, judge: !!document.querySelector('.rv-l') }; }); check(tab + ': all in colour, no review here', s.n >= n && !s.dark && !s.blank && !s.judge, JSON.stringify(s)); }

    // Perkrovus: tas pats, niekas nepasikeitė
    await enter(p); await bag(p); check('after a reload: fighters, nothing put on', (await state(p)).tab === 'chars' && species() === was); sql(`UPDATE accounts SET theme = NULL WHERE email = '${ADMIN}'`); noJsErrors(p);
  });
}

/** v2.32: plačiame ekrane Inventorius - siauras šoninis langas. Kur jis (px), kuri pusė, ar skrynia ir veidrodis matomi ir niekas jų neuždengia (paspaudžiami) */
const drawer = p => p.evaluate(() => {
  const el = document.querySelector('.dl-sheet'), r = el.getBoundingClientRect(), n = Math.round;
  const free = s => { const e = document.querySelector(s); if (!e || !e.offsetWidth || getComputedStyle(e).visibility !== 'visible') return false; const b = e.getBoundingClientRect(), h = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!h && (h === e || e.contains(h)); };
  return { open: !el.hidden, s: el.dataset.s, tab: el.dataset.tab, side: el.dataset.side || '', l: n(r.left), r: n(r.right), w: n(r.width), h: n(r.height), W: document.documentElement.clientWidth, chest: free('.dl-chest'), mirror: free('.dl-mirror') };
});

// R15c: ir Mėnulio keteroje (16, skrynia dešinėje) kovotojai atsiveria dešinėje, skrynia - kairėje; uždengtas daiktas paslėptas (ne tuščia Tab stotelė)
for (const [theme, moon] of [['nature', false], ['space', true]]) test(`Wide screen: the inventory is a narrow side drawer - from the chest on the left, from the mirror on the right, tabs do not move it (1440 px, ${theme})`, async ({ browser }) => {
  clean(); sql(`UPDATE accounts SET theme = '${theme}' WHERE email = '${ADMIN}'`); const p = await login(browser, ADMIN, 1440, 900); p.setDefaultTimeout(8000); await fresh(p);
  const sheet = p.locator('.dl-sheet'), tab = async k => { await p.click(`.iv-t [data-s="${k}"]`); await expect(sheet).toHaveAttribute('data-tab', k); await p.waitForTimeout(250); };
  const sfx = moon ? '_16' : '';
  // Iš skrynios: kairėje, 16 px nuo krašto, 360-408 px pločio, ne aukštesnis už 680 px; veidrodis lieka matomas ir paspaudžiamas
  await p.click('.dl-chest'); await expect(sheet).toBeVisible(); await expect(sheet).toHaveAttribute('data-s', 'inv'); await p.waitForTimeout(300);
  let a = await drawer(p); check('the chest opens a narrow drawer on the left', a.side === 'l' && Math.abs(a.l - 16) <= 2 && a.w >= 360 && a.w <= 408 && a.h <= 681, JSON.stringify(a));
  check('with the left drawer open the mirror stays visible and free to press', a.mirror, JSON.stringify(a)); await shot(p, 'inv_stalcius_kaire_1440' + sfx);
  for (const k of ['pets', 'places', 'items']) { await tab(k); a = await drawer(p); check(k + ': switching tabs keeps the drawer on the left', a.side === 'l' && Math.abs(a.l - 16) <= 2 && a.w >= 360 && a.w <= 408, JSON.stringify(a)); }
  // Veidrodis, kol kairysis atviras: tik skiltis „Kovotojai“, langas nepašoka į dešinę
  await p.click('.dl-mirror'); await expect(sheet).toHaveAttribute('data-tab', 'chars'); await p.waitForTimeout(300); a = await drawer(p);
  check('the mirror while the left drawer is open only switches the tab', a.open && a.side === 'l' && Math.abs(a.l - 16) <= 2, JSON.stringify(a));
  await p.click('.dl-x'); await expect(sheet).toBeHidden(); await p.waitForTimeout(500);
  // Iš veidrodžio: dešinėje, 16 px nuo krašto; skrynia lieka matoma ir paspaudžiama
  await p.click('.dl-mirror'); await expect(sheet).toBeVisible(); await expect(sheet).toHaveAttribute('data-tab', 'chars'); await p.waitForTimeout(300);
  a = await drawer(p); check('the mirror opens a narrow drawer on the right', a.side === 'r' && Math.abs(a.r - (a.W - 16)) <= 2 && a.w >= 360 && a.w <= 408 && a.h <= 681, JSON.stringify(a));
  // 02: skrynia kairėje - lieka matoma ir paspaudžiama. 16: skrynia dešinėje po langu - paslėpta, ne fokusuojama (uždaryti - ✕ / Escape)
  if (!moon) check('with the right drawer open the chest stays visible and free to press', a.chest, JSON.stringify(a));
  else check('on the Moon the covered chest is hidden, not a dead tab stop', !a.chest && await p.evaluate(() => getComputedStyle(document.querySelector('.dl-chest')).visibility === 'hidden'), JSON.stringify(a));
  await shot(p, 'inv_stalcius_desine_1440' + sfx);
  for (const k of ['places', 'pets']) { await tab(k); a = await drawer(p); check(k + ': switching tabs keeps the drawer on the right', a.side === 'r' && Math.abs(a.r - (a.W - 16)) <= 2, JSON.stringify(a)); }
  await p.keyboard.press('Escape'); await expect(sheet, 'Escape closes the drawer').toBeHidden();
  // Vėl iš skrynios - vėl kairėje (pusė parenkama kiekvieną kartą atveriant)
  await p.click('.dl-chest'); await expect(sheet).toBeVisible();
  await expect.poll(async () => { const d = await drawer(p); return d.open && d.side === 'l' && Math.abs(d.l - 16) <= 2; },
    { message: 'opened again from the chest it settles on the left again' }).toBe(true);
  await p.keyboard.press('Escape'); await expect(sheet).toBeHidden();
  sql(`UPDATE accounts SET theme = NULL WHERE email = '${ADMIN}'`); noJsErrors(p);
});

/** Telefone inventorius vėl atsidaro ten, kur buvo: prie bandomo, ir jis matomas */
async function again(p, tab, k, bad) {
  await bag(p, tab); const s = await state(p), seen = await tile(p, k).evaluate(t => { const r = t.getBoundingClientRect(), v = t.closest('.iv-r').getBoundingClientRect(); return r.top >= v.top - 1 && r.bottom <= v.bottom + 1; });
  if (s.tab !== tab || s.sel.join() !== k || !seen) bad.push(k + ': the inventory opens elsewhere: ' + [s.tab, s.sel, seen].join() + ' ' + await why(p, k));
}
/** Kodėl nematyti: langas, skiltis, plytelės klasės, jos ir eilės vieta (px), bandymo juosta */
const why = (p, k) => p.evaluate(k => {
  const el = document.querySelector('.dl-sheet'), t = document.querySelector('.iv-r [data-pick="' + k + '"]'), row = t && t.closest('.iv-r'), r = t && t.getBoundingClientRect(), v = row && row.getBoundingClientRect(), n = Math.round, bar = document.querySelector('.dl-try');
  return JSON.stringify({ hidden: el.hidden, s: el.dataset.s, tab: el.dataset.tab, cls: t ? t.className : 'none', tile: r ? [n(r.top), n(r.bottom)] : [], row: v ? [n(v.top), n(v.bottom), n(row.scrollTop)] : [], trial: bar && !bar.hidden ? bar.querySelector('b').textContent : '' });
}, k);
/** Ar piešinys tikrai nupieštas, o ne tuščias langelis: tikrinamas rodomas sluoksnis - K25 grotuvas (_k25), gyvas sluoksnis (_liveCv) arba pats piešinys */
const inked = (p, sel) => expect.poll(() => p.evaluate(sel => {
  const base = document.querySelector(sel), id = base?.dataset.ink || base?.dataset.petPic || '', shown = c => c && c.isConnected && c.width && c.height && c.getClientRects().length && getComputedStyle(c).visibility !== 'hidden';
  const c = [base?._k25, base?._liveCv?.dataset.cover === '1' ? base._liveCv : null, base].find(shown);
  if (!c) return { ok: false, n: 0, id, cls: 'none' };
  const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const x = t.getContext('2d'); x.drawImage(c, 0, 0);   // 2D ar WebGL - per atskirą 2D drobę
  const d = x.getImageData(0, 0, t.width, t.height).data; let n = 0; for (let i = 3; i < d.length; i += 160) if (d[i] > 120) n++;
  return { ok: n > 20, n, id, cls: c.className };
}, sel), { message: sel + ' is drawn', timeout: 6000 }).toMatchObject({ ok: true });
const scene = p => p.evaluate(() => ({ hero: document.querySelector('.dl-hero canvas.ink-hero').dataset.ink, pet: (document.querySelector('.dl-pet canvas') || { dataset: {} }).dataset.petPic || '', open: !document.querySelector('.dl-sheet').hidden, bar: document.querySelector('.dl-try').hidden ? '' : document.querySelector('.dl-try b').textContent }));

for (const [w, h] of [[1440, 900], [375, 812]]) {
  test(`Administrator: each of 35 fighters and 18 pets opens large and can be tried, nothing becomes his (${w} px)`, async ({ browser }) => {
    test.setTimeout(240_000); clean(); sql(`UPDATE accounts SET theme = 'sakura' WHERE email = '${ADMIN}'`); const p = await login(browser, ADMIN, w, h); p.setDefaultTimeout(8000); await fresh(p);
    const hid = await p.evaluate(() => DL.hero().id), was = sql(`SELECT species FROM game_heroes WHERE id = ${hid}`), wide = w >= 1100, home = await scene(p), bad = [];
    const mine = () => sql(`SELECT CONCAT_WS('|', (SELECT COUNT(*) FROM game_pets WHERE hero_id = ${hid}), (SELECT GROUP_CONCAT(item_key, qty ORDER BY item_key) FROM game_items WHERE hero_id = ${hid}), IFNULL(pet_id, 'none'), INSTR(IFNULL(home, ''), 'allchars'), (SELECT CONCAT(role, is_tester) FROM accounts WHERE email = '${ADMIN}')) FROM game_heroes WHERE id = ${hid}`), before = mine();   // daiktai, gyvūnėliai, „atrakinta viskas“ ir paskyros teisės
    const sent = []; p.on('request', r => { if (r.method() === 'POST' && /zaidimas\.php/.test(r.url())) sent.push(JSON.parse(r.postData() || '{}').action); });

    // Kovotojai: dvigubas paspaudimas atidaro kaip tik šį, pasimatuoti galima ir nepakeičiant savojo
    await bag(p, 'chars'); const a = await state(p); let tried = 0;
    for (const k of a.tiles) {
      await tile(p, k).scrollIntoViewIfNeeded(); await tile(p, k).dblclick(); await p.waitForSelector('.sk.fighter .sk-t'); const big = wide ? '.dl-hero canvas.ink-hero' : '.sk-p canvas.ink-hero'; if (await p.locator(big).getAttribute('data-ink') !== k) bad.push(k + ' opened another one'); await inked(p, big);
      await p.click('[data-goback]'); if ((await state(p)).sel.join() !== k || await p.locator('.pv-p canvas.ink-hero').getAttribute('data-ink') !== k) bad.push(k + ' is not selected after Back');
      await expect(p.locator('.pv-a [data-use="' + k + '"]')).toHaveCount(1);
      await p.click('[data-big]'); await p.waitForSelector('.sk.fighter .sk-t');
      await p.click('.sk-m [data-trial]'); tried++; if (wide) await p.click('[data-goback]');
      const s = await scene(p); if (s.hero !== k || s.open !== wide || !s.bar) bad.push(k + ' is not in the Dojo: ' + JSON.stringify(s)); await inked(p, '.dl-hero canvas.ink-hero'); if (!wide) await again(p, 'chars', k, bad);
    }
    const c = await state(p); check('35 fighters: each opens exactly itself and can be tried without a save', !bad.length && a.tiles.length === 35 && tried === 35 && a.locked.length === 0, tried + ' tried; ' + bad.join(' | ')); check('the counts stay', c.chars === a.chars && c.total === a.total && c.hero === a.hero && c.own === a.own && c.ticked.join() === a.hero, JSON.stringify([c.chars, c.total, c.hero, c.ticked]));
    await p.click('.dl-x'); const all = new Set(); for (let n = 0; n < 35; n++) { await p.click('.dl-try [data-trstep="1"]'); all.add((await scene(p)).hero); } check('the arrows go through all 35', all.size === 35, String(all.size)); await p.waitForTimeout(700); await shot(p, 'inv_bandymas_kovotojas_' + w);
    check('trying a fighter sends nothing and he keeps his own', !sent.filter(x => x && x !== 'state').length && mine() === before && sql(`SELECT species FROM game_heroes WHERE id = ${hid}`) === was, sent.join()); await p.click('.dl-try [data-trial]'); check('the cross brings his own fighter back', JSON.stringify(await scene(p)) === JSON.stringify(home), JSON.stringify(await scene(p)));

    // Gyvūnėliai: tas pats, bandomas gyvas stovi šalia
    await bag(p, 'pets'); const b = await state(p); let i = 0;
    for (const k of b.tiles) {
      await tile(p, k).scrollIntoViewIfNeeded(); await tile(p, k).dblclick(); await p.waitForSelector('.sk.pet .sk-t'); if (await p.locator('.sk-p canvas').getAttribute('data-pet-pic') !== k) bad.push(k + ' opened another one'); await inked(p, '.sk-p canvas');
      if (!b.locked.includes(k)) { await p.click('[data-goback]'); continue; }
      if (i++ % 2) await p.click('.sk-m [data-trial]'); else { await p.click('[data-goback]'); await p.click('.pv-a [data-trial]'); }   // iš didelio vaizdo ir iš inventoriaus
      const s = await scene(p); if (s.pet !== k || s.open !== wide || !s.bar) bad.push(k + ' is not in the Dojo: ' + JSON.stringify(s)); await inked(p, '.dl-pet canvas'); if (!wide) await again(p, 'pets', k, bad); else if (i % 2 === 0) await p.click('[data-goback]');
    }
    check('18 pets: each opens exactly itself, each locked one stands in the Dojo', !bad.length && b.tiles.length === 18 && i === b.locked.length && i > 0, i + ' tried; ' + bad.join(' | ')); check('the counts stay', (await state(p)).pets === b.pets && (await state(p)).total === b.total);
    await tile(p, 'octopus').click(); await p.waitForTimeout(600); if (await p.locator('.pv-a [data-trial="octopus"]').count()) await p.click('.pv-a [data-trial]'); if (!wide) await bag(p, 'pets'); await p.waitForTimeout(700); await expect(tile(p, 'octopus'), 'the chest reopens on the octopus').toHaveAttribute('aria-pressed', 'true'); await shot(p, 'inv_bandymas_inv_' + w); check('the button now ends it', (await p.locator('.pv-a [data-trial]').innerText()).trim() === 'Baigti');

    // Scenoje: juosta su rodyklėmis pereina visus, gyvūnėlį galima paglostyti ir užmigdyti
    await p.click('.dl-x'); await p.waitForTimeout(1200); await shot(p, 'inv_bandymas_' + w); const seen = new Set();
    const box = await p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), hit = (a, b) => b.width && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top, t = r('.dl-try'); return { over: ['.dl-tools', '.fb-fab', '.dl-pan'].filter(s => document.querySelector(s) && hit(t, r(s))), small: [...document.querySelectorAll('.dl-try button')].filter(b => b.getBoundingClientRect().height < 44 || b.getBoundingClientRect().width < 44).length, out: t.left < 0 || t.right > innerWidth, wide: document.documentElement.scrollWidth - innerWidth, head: Math.round(r('.dl-hero').top + r('.dl-hero').height * .06 - t.bottom) }; });
    check('the bar: 44 px, on nothing, above the head', !box.over.length && !box.small && !box.out && box.wide <= 0 && box.head >= 0, JSON.stringify(box));
    for (let n = 0; n < 18; n++) { await p.click('.dl-try [data-trstep="1"]'); seen.add((await scene(p)).pet); } check('the arrows go through all 18', seen.size === 18 && await p.evaluate(() => document.activeElement.dataset.trstep === '1'), String(seen.size));
    await inked(p, '.dl-pet canvas'); await p.waitForTimeout(900); await p.locator('.dl-pet .dl-hit').click(); check('a tried pet is stroked', await p.evaluate(() => !!document.querySelector('.dl-hero canvas.ink-hero')._rpat)); await expect.poll(() => p.evaluate(() => !!document.querySelector('.dl-hero canvas.ink-hero')._rpat), { timeout: 15_000 }).toBe(false);
    const last = (await scene(p)).pet; await p.click('.dl-st [data-state="miegas"]'); await p.waitForTimeout(2600); check('a tried pet sleeps beside the fighter', (await scene(p)).pet === last && await p.getAttribute('.dl-st [data-state="miegas"]', 'aria-pressed') === 'true'); await shot(p, 'inv_bandymas_miegas_' + w); await p.click('.dl-st [data-state="miegas"]');
    check('trying a pet sends nothing to the server', !sent.filter(x => x && x !== 'state').length, sent.join()); check('and gives nothing', mine() === before, mine());
    await p.click('.dl-try [data-trial]'); check('the cross brings his own back', JSON.stringify(await scene(p)) === JSON.stringify(home), JSON.stringify(await scene(p))); await p.click('.dl-chest'); await p.click('.iv-t [data-s="pets"]'); await tile(p, b.locked[0]).click(); await p.click('.pv-a [data-trial]'); await enter(p); check('a reload too', (await scene(p)).pet === home.pet && !(await scene(p)).bar);
    check('and the server still gives him the same nine fighters, no pet, the same rights', await p.evaluate(() => DL.hero().chars.slice().sort().join() + '|' + DL.hero().pets.length) === a.own + '|0' && mine() === before, mine());
    sql(`UPDATE accounts SET theme = NULL WHERE email = '${ADMIN}'`); noJsErrors(p);
  });
}

test('Phone with a real finger: a double tap opens, the page does not zoom', async ({ browser }) => {
  clean(); const a = await login(browser, ADMIN, 375, 812), ctx = await browser.newContext({ baseURL: BASE_URL, viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, storageState: await a.context().storageState() });
  const p = await ctx.newPage(), errors = []; p.on('pageerror', e => errors.push(e.message)); await fresh(p); await bag(p);
  const tap = async (k, twice = false) => {
    const point = await tile(p, k).evaluate(el => {
      el.scrollIntoView({ block: 'center', behavior: 'instant' });
      const r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 3;
      if (!el.contains(document.elementFromPoint(x,y))) throw Error('Tap target covered');
      return { x, y };
    });
    await p.touchscreen.tap(point.x, point.y);
    if (twice) await p.touchscreen.tap(point.x, point.y);
  };
  await tap('scat'); check('one tap selects', (await state(p)).sel.join() === 'scat'); await p.waitForTimeout(650); await tap('ghost', true); await p.waitForSelector('.sk-t');
  check('two taps open this one', await p.locator('.sk-p canvas.ink-hero').getAttribute('data-ink') === 'ghost' && await p.evaluate(() => visualViewport.scale) === 1 && await p.evaluate(() => getSelection().toString()) === '');
  // Gulsčias telefonas: langas užsidaro, juosta neuždengia skydelio
  await p.locator('[data-goback]').tap(); await p.setViewportSize({ width: 812, height: 375 }); await p.waitForTimeout(400); await p.locator('.iv-t [data-s="pets"]').tap(); await p.waitForTimeout(700); await tile(p, 'octopus').tap(); await p.locator('.pv-a [data-trial]').tap(); await p.waitForTimeout(900);
  const land = await p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), t = r('.dl-try'); return { open: !document.querySelector('.dl-sheet').hidden, pan: t.right > r('.dl-pan').left, out: t.left < 0 || !t.width, tools: getComputedStyle(document.querySelector('.dl-tools')).visibility, wide: document.documentElement.scrollWidth - innerWidth }; });
  check('a phone on its side: the pet is seen, the bar covers no buttons', (await scene(p)).pet === 'octopus' && !land.open && !land.pan && !land.out && land.tools === 'hidden' && land.wide <= 0, JSON.stringify(land)); await shot(p, 'inv_bandymas_812');
  check('no script errors', !errors.length, errors.join()); await ctx.close();
});

test('A member: own rules, no review, nothing for free', async ({ browser }) => {
  sql("INSERT INTO site_settings (name, value) VALUES ('game_access', 'all') ON DUPLICATE KEY UPDATE value = 'all'"); const p = await login(browser, 'narys@karateka.test', 375, 812); await enter(p);
  await p.evaluate(() => DL.open('chars')); await p.waitForTimeout(500); const a = await state(p), hid = await p.evaluate(() => DL.hero().id);
  check('ordinary members have all three starters but not the admin catalogue', ['kitsune', 'icepanda', 'hedgehog'].every(k => a.tiles.includes(k) && !a.locked.includes(k)) && a.locked.length > 0);
  check('no review and no large view', await p.locator('.rv-l, .rv-n, .rv-m, .rv-c, [data-big], [data-trial], .iv.adm, .iv.rv').count() === 0 && !await p.evaluate(() => !!window.DesignNotes));
  await p.evaluate(() => DL.open('pets')); await p.waitForTimeout(300); check('no pet to try either', await p.locator('[data-trial]').count() === 0 && await p.locator('.dl-try').isHidden()); await p.evaluate(() => DL.open('chars')); await p.waitForTimeout(300);
  const no = a.locked[0]; check('not yet owned stays a shadow', /brightness\(0\)/.test(await tile(p, no).locator('canvas').evaluate(c => getComputedStyle(c).filter)));
  await tile(p, no).dblclick(); await p.waitForTimeout(300); const b = await state(p); check('a double click on a locked one only shows it', b.sheet === 'inv' && b.sel.join() === no && b.hero === a.hero && b.ticked.join() === (a.ticked.join()) && b.own === a.own, JSON.stringify([b.sheet, b.sel, b.ticked]));
  for (const d of [{ action: 'save', data: { species: no } }, { action: 'test', try: no }, { action: 'test', all_items: 1 }]) await p.evaluate(d => DL.api(d), d);
  check('the server does not give it either', sql(`SELECT species FROM game_heroes WHERE id = ${hid}`) === a.hero && (await p.evaluate(() => fetch(GAME.api + '?state=1&h=' + DL.hero().id).then(r => r.json()).then(d => (d.hero || DL.hero()).chars.slice().sort().join()))) === a.own);
  const other = a.tiles.find(k => !a.locked.includes(k) && k !== a.hero); if (other) { await tile(p, other).click(); await p.waitForTimeout(700); await tile(p, other).click(); await expect.poll(() => p.evaluate(() => DL.hero().species)).toBe(other); } else console.log('this member has one fighter: the second click was not tried');
  sql("DELETE FROM site_settings WHERE name = 'game_access'"); noJsErrors(p);
});
