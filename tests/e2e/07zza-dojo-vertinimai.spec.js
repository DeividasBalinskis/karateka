// Dojo leidžia peržiūrėti visus kovotojus ir judesius, be senųjų pastabų formų.
// Pastabų sinchronizavimą tikriname ten, kur jos dar naudojamos – paskyros temos pasirinkime.
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');
const { sql, login, nav, check, noJsErrors, gameStyle, BASE_URL } = require('./helpers');

const SHOTS = path.join(__dirname, '..', '..', '.ai', 'shots'), ADMIN = 'info@karateka.lt', LIST = "rev = 'dizainas'";
const me = () => +sql(`SELECT id FROM accounts WHERE email = '${ADMIN}'`), rows = () => +sql(`SELECT COUNT(*) FROM review_marks WHERE ${LIST}`);
const row = key => sql(`SELECT CONCAT(IFNULL(mark, '-'), '|', IFNULL(comment, '')) FROM review_marks WHERE ${LIST} AND change_id = '${key}' AND account_id = ${me()}`);
const shot = (p, name) => fs.existsSync(SHOTS) ? p.screenshot({ path: path.join(SHOTS, name + '.png') }) : null;
const saved = (p, el = '.rv-s') => expect.poll(() => p.locator(el).getAttribute('data-st'), { timeout: 10_000 }).toBe('ok');
const ready = p => p.waitForFunction(() => window.DL && DL.hero && DL.hero() && document.querySelector('.dl-hero canvas.ink-hero'));
/** Dojo → „?“ → „Visi kovotojai ir judesiai“ */
async function open(p) {
  await p.goto('dojo.php'); await ready(p);
  if (await p.evaluate(() => !GameArt.inkId(DL.hero().species))) { await p.click('[data-start="kitsune"]'); await p.click('[data-startok]'); await expect(p.locator('.dl-over')).toBeHidden(); }
  await p.waitForTimeout(950); if (await p.locator('.dl-skip').isVisible()) await p.click('.dl-skip');
  await p.click('.dl-tools [data-s="help"]');
  await expect.poll(() => p.evaluate(() => { const b = document.querySelector('.dl-sheet [data-s="skins"]').getBoundingClientRect(), at = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return b.height >= 44 && b.top > 0 && b.bottom < innerHeight && !!at && !!at.closest('[data-s="skins"]'); }), { message: 'the way in is seen without scrolling' }).toBe(true);
  await p.click('.dl-sheet [data-s="skins"]'); await p.waitForSelector('.sk-t');
}
const clean = () => sql(`DELETE FROM review_marks WHERE ${LIST}`);

test.beforeAll(() => { gameStyle('tusas'); clean(); });
test.afterAll(clean);

for (const [w, h] of [[1440, 900], [375, 812]]) {
  test(`Fighter gallery: the current fighter, keyboard, moves, pets, return (${w} px)`, async ({ browser }) => {
    clean();
    const p = await login(browser, ADMIN, w, h);
    await open(p);
    const own = await p.evaluate(() => GameArt.inkId(DL.hero().species));
    const selected = p.locator('.tl[data-skin][aria-pressed="true"]');
    await expect(selected).toHaveAttribute('data-skin', own);
    await expect(p.locator('.tl[data-g="fighter"]')).toHaveCount(35);
    await expect(p.locator('.tl[data-skin="beetle"]')).toHaveCount(0);
    await expect(p.locator('.tl[data-g="pet"]')).toHaveCount(18);
    await expect(p.locator('.dl-sheet [data-rvn], .dl-sheet [data-rvl], [data-rvcopy]')).toHaveCount(0);
    const verify = async () => {
      await expect(p.locator('.sk-t h3')).toHaveText(await selected.locator('b').innerText());
      await expect(p.locator('.sk-m [data-move]').first()).toBeVisible();
    };
    await verify();
    await p.keyboard.press('ArrowRight');
    await expect(selected).not.toHaveAttribute('data-skin', own);
    await verify();
    await p.keyboard.press('ArrowLeft');
    await expect(selected).toHaveAttribute('data-skin', own);
    for (const [kind, key] of [['fighter','bison'], ['fighter','shark'], ['pet','turtle']]) {
      await p.click(`.tl[data-skin="${key}"][data-g="${kind}"]`);
      await expect(selected).toHaveAttribute('data-skin', key);
      await verify();
      await p.locator('.sk-m [data-move]').first().click();
      await expect(p.locator('.sk-t')).toBeVisible();
    }
    await p.click('.dl-sheet .dl-x');
    await expect(p.locator('.dl-sheet')).toBeHidden();
    await expect(p.locator('.dl-home .dl-hero canvas.ink-hero')).toHaveAttribute('data-ink', own);
    expect(rows()).toBe(0);
    noJsErrors(p);
  });

  test(`Theme note in the palette (${w} px)`, async ({ browser }) => {
    // v2.32: paskyros 🎨 - tik dvi vietos (nature - „Už krioklio“, space - „Mėnulio ketera“); pastaba - apie tą, kuri pasirinkta
    clean(); sql(`UPDATE accounts SET theme = 'nature' WHERE email = '${ADMIN}'`); const p = await login(browser, ADMIN, w, h); await p.goto('naujienos.php');
    const pick = '.theme-pick[data-scope="me"]'; await p.click(pick + ' .tp-btn'); const note = p.locator(pick + ' .tp-note'); await note.scrollIntoViewIfNeeded();
    check('names the chosen theme', /Už krioklio/.test(await note.locator('label').innerText()));
    await note.locator('textarea').fill('Rūkas per tirštas'); await saved(p, pick + ' .tp-ns'); check('saved, likes stay where they were', row('theme:nature') === '-|Rūkas per tirštas', row('theme:nature')); await shot(p, 'vertinimas_tema_' + w);
    await Promise.all([p.waitForResponse(r => /tema\.php/.test(r.url())), p.locator(pick + ' [data-theme-id="space"]').click()]); await p.click(pick + ' .tp-btn');
    check('another theme, another note', /Mėnulio ketera/.test(await note.locator('label').innerText()) && await note.locator('textarea').inputValue() === '');
    await Promise.all([p.waitForResponse(r => /tema\.php/.test(r.url())), p.locator(pick + ' [data-theme-id="nature"]').click()]); await p.reload(); await p.click(pick + ' .tp-btn'); check('the note survives', await note.locator('textarea').inputValue() === 'Rūkas per tirštas');
    sql(`UPDATE accounts SET theme = NULL WHERE email = '${ADMIN}'`); noJsErrors(p);
  });
}

test('No connection: the note waits on the device and is saved next time', async ({ browser }) => {
  clean();
  sql(`UPDATE accounts SET theme = 'nature' WHERE email = '${ADMIN}'`);
  const p = await login(browser, ADMIN, 375, 812);
  const pick = '.theme-pick[data-scope="me"]', input = p.locator(pick + ' .tp-note textarea'), status = p.locator(pick + ' .tp-ns');
  const notes = async () => { await p.goto('naujienos.php'); await p.click(pick + ' .tp-btn'); await expect(input).toBeVisible(); };
  await notes();
  await p.route('**/tema.php', r => r.abort());
  await input.fill('Be ryšio'); await expect(status).toHaveAttribute('data-st', 'err');
  await expect(status).toHaveText(/Neišsaugota.*Nėra ryšio/);
  expect(rows()).toBe(0);
  await p.keyboard.press('Escape'); await p.click(pick + ' .tp-btn');
  await expect(input).toHaveValue('Be ryšio');
  await p.unroute('**/tema.php'); await status.locator('[data-again]').click();
  await saved(p, pick + ' .tp-ns'); expect(row('theme:nature')).toBe('-|Be ryšio');
  // Sėkmingai pakartojus įrašymą paletė gali užsiverti. Kitą pastabą rašome iš naujo atidarę ją.
  if (await input.isHidden()) await p.click(pick + ' .tp-btn');
  await expect(input).toBeVisible();
  await expect(input).toHaveValue('Be ryšio');
  await p.route('**/tema.php', r => r.abort()); await input.fill('Uždaryta be ryšio');
  await expect(status).toHaveAttribute('data-st', 'err');
  await p.goto('about:blank'); await p.unroute('**/tema.php');
  await p.goto('naujienos.php');
  await expect.poll(() => row('theme:nature'), { timeout: 10000 }).toBe('-|Uždaryta be ryšio');
  await expect.poll(() => p.evaluate(() => Object.keys(localStorage).filter(k => /dizaino/.test(k)).length)).toBe(0);
  sql(`UPDATE review_marks SET comment = 'Pakeista kitame įrenginyje' WHERE ${LIST}`);
  await notes(); await expect(input).toHaveValue('Pakeista kitame įrenginyje');
  expect(row('theme:nature')).toBe('-|Pakeista kitame įrenginyje');
  sql(`UPDATE accounts SET theme = NULL WHERE email = '${ADMIN}'`);
  noJsErrors(p);
});

/** POST į tema.php su tos sesijos žetonu (arba nurodytu) */
const send = (p, data, csrf) => p.evaluate(async ([data, csrf]) => {
  const f = new FormData(), t = csrf === undefined ? (document.querySelector('[data-csrf]') || {}).dataset?.csrf || (document.querySelector('input[name="_csrf"]') || {}).value : csrf; Object.keys(data).forEach(k => f.append(k, data[k])); if (t) f.append('_csrf', t);
  const r = await fetch('/tema.php', { method: 'POST', body: f, credentials: 'same-origin' }); return { status: r.status, text: await r.text() };
}, [data, csrf]);
const REVIEW = { action: 'review', kind: 'fighter', id: 'kitsune', like: '1', note: 'Bandymas' };

test('Only administrators: others neither see nor write', async ({ browser }) => {
  clean(); sql("INSERT INTO site_settings (name, value) VALUES ('game_access', 'all') ON DUPLICATE KEY UPDATE value = 'all'");
  const tester = 'testuotojas2@karateka.test'; sql(`DELETE FROM accounts WHERE email = '${tester}'`);
  sql(`INSERT INTO accounts (email, password_hash, first_name, last_name, role, status, email_verified_at, approved_at, is_tester) SELECT '${tester}', password_hash, 'Kostas', 'Testuotojas', 'admin', 'active', NOW(), NOW(), 1 FROM accounts WHERE email = '${ADMIN}'`);
  for (const who of [null, 'tevai@karateka.test', 'narys@karateka.test', 'treneris@karateka.test', tester]) {
    const p = await login(browser, who, 1280, 900); await p.goto(who ? 'naujienos.php' : 'prisijungti.php'); const r = await send(p, REVIEW), say = who || 'guest';
    check(say + ': refused', r.status === 403 && rows() === 0, r.status + ' ' + r.text.slice(0, 80)); check(say + ': nothing about it in the page', !/design-notes|tp-note|dl-chk/.test(await p.content()));
  }
  const kid = await login(browser, 'narys@karateka.test', 375, 812); await kid.goto('dojo.php#vertinimas'); await kid.waitForTimeout(1500);
  check('a member who may play does not get it, not even by the link', !await kid.evaluate(() => window.DesignNotes || document.querySelector('[data-s="skins"], .sk')));
  sql(`DELETE FROM accounts WHERE email = '${tester}'`); sql("DELETE FROM site_settings WHERE name = 'game_access'");
});

test('Saving is strict: token, known names, length, plain text', async ({ browser }) => {
  clean(); const p = await login(browser, ADMIN, 1280, 900); await p.goto('naujienos.php'); const st = async (d, c) => (await send(p, { ...REVIEW, ...d }, c)).status;
  check('no token or a wrong one', await st({}, '') === 400 && await st({}, 'x'.repeat(64)) === 400 && rows() === 0); check('only POST', (await p.request.get('tema.php?action=review')).status() === 405);
  check('unknown names', await st({ id: 'nera' }) === 400 && await st({ kind: 'kazkas' }) === 400 && await st({ kind: 'font', id: 'inter' }) === 400 && await st({ id: '__proto__' }) === 400 && await st({ id: "kitsune' OR 1=1" }) === 400 && rows() === 0);
  check('saved', await st({ note: 'Senas' }) === 200 && row('fighter:kitsune') === 'good|Senas');
  const long = await send(p, { ...REVIEW, note: 'ą'.repeat(1001) }); check('too long is refused in words, the old one stays', long.status === 422 && /Pastaba per ilga: daugiausia 1000/.test(JSON.parse(long.text).error) && row('fighter:kitsune') === 'good|Senas', long.text);
  check('exactly 1000 fits', await st({ note: 'ą'.repeat(1000) }) === 200 && +sql(`SELECT CHAR_LENGTH(comment) FROM review_marks WHERE ${LIST}`) === 1000);
  const none = await p.evaluate(async () => { const f = new FormData(); for (const [k, v] of [['action', 'review'], ['kind', 'fighter'], ['id', 'kitsune'], ['like', '0'], ['_csrf', document.querySelector('[data-csrf]').dataset.csrf]]) f.append(k, v); return (await fetch('/tema.php', { method: 'POST', body: f })).status; });
  check('a request without the note changes nothing', none === 400 && rows() === 1);
  check('lines kept, control characters dropped, emoji kept', await st({ note: 'Viena\nantra\u0007 👍🏽' }) === 200 && sql(`SELECT HEX(comment) FROM review_marks WHERE ${LIST}`) === Buffer.from('Viena\nantra 👍🏽').toString('hex').toUpperCase(), sql(`SELECT comment FROM review_marks WHERE ${LIST}`));

  // Skaitymas be naršyklės: tik su raktu (sukuriamas mygtuku Valdymas → Atsiliepimai) ir tik paprašius
  await p.goto('admin/atsiliepimai.php'); if (await p.locator('#fbPanel').isVisible()) await p.click('#fbPanel .fb-close'); await nav(p, () => p.click('button[value=api_key]')); const H = { headers: { 'X-Api-Key': await p.inputValue('#fbKey') } };
  const bad = await p.request.get('diegimas-api.php?dizainas=1'), plain = await (await p.request.get('diegimas-api.php', H)).json(), full = await (await p.request.get('diegimas-api.php?dizainas=1', H)).json(), one = (full.design_reviews || [])[0] || {};
  check('no key - no notes', bad.status() === 401 && !/Viena/.test(await bad.text())); check('the version check does not carry notes', plain.ok && !('design_reviews' in plain));
  check('with the key: who, what, like and note', full.fighters === 35 && one.name === 'Kitsunė' && one.who === 'Denis' && one.like === true && one.note === 'Viena\nantra 👍🏽', JSON.stringify(full).slice(0, 300));
  sql("DELETE FROM site_settings WHERE name = 'feedback_api_key'");
});

test('English and Russian', async ({ browser }) => {
  for (const [lang, title] of [['en', 'All fighters and moves'], ['ru', 'Все бойцы и движения']]) {
    const p = await login(browser, null, 375, 812); await p.context().addCookies([{ name: 'kalba', value: lang, url: BASE_URL }]);
    await p.goto('prisijungti.php'); sql(`UPDATE accounts SET lang = '${lang}' WHERE email = '${ADMIN}'`); await p.fill('input[name=email]', ADMIN); await p.fill('input[name=password]', 'testas123'); await Promise.all([p.waitForNavigation(), p.click('button[type=submit]')]); await open(p);
    const t = await p.locator('.dl-sheet h2').innerText(), one = await p.evaluate(() => { const h = document.querySelector('.dl-sheet h2'), l = parseFloat(getComputedStyle(h).lineHeight); return h.getBoundingClientRect().height < l * 2.2; });
    check(lang + ': texts', t.includes(title), t);
    await expect(p.locator('[data-rvn], [data-rvl]')).toHaveCount(0);
    check(lang + ': the title fits the header', one); noJsErrors(p);
  }
  sql(`UPDATE accounts SET lang = NULL WHERE email = '${ADMIN}'`);
});
