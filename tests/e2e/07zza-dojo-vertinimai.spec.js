// v2.22: kovotojų vertinimas (Dojo → „?“ → „Kovotojų vertinimas“): „Patinka“ ir pastaba visiems 35 kovotojams (K10 išimtas 2026-12-18) (ir dar negautiems), gyvūnėliams ir temoms.
// Išlieka perkrovus; greitai perjungiant ir nutrūkus ryšiui niekas nedingsta; tekstas rodomas kaip tekstas; kiti (net testuotojas) nei mato, nei gali rašyti.
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');
const { sql, login, nav, check, noJsErrors, gameStyle, BASE_URL } = require('./helpers');

const SHOTS = path.join(__dirname, '..', '..', '.ai', 'shots'), ADMIN = 'info@karateka.lt', LIST = "rev = 'dizainas'";
const me = () => +sql(`SELECT id FROM accounts WHERE email = '${ADMIN}'`), rows = () => +sql(`SELECT COUNT(*) FROM review_marks WHERE ${LIST}`);
const row = key => sql(`SELECT CONCAT(IFNULL(mark, '-'), '|', IFNULL(comment, '')) FROM review_marks WHERE ${LIST} AND change_id = '${key}' AND account_id = ${me()}`);
const shot = (p, name) => fs.existsSync(SHOTS) ? p.screenshot({ path: path.join(SHOTS, name + '.png') }) : null;
const saved = (p, el = '.rv-s') => expect.poll(() => p.locator(el).getAttribute('data-st'), { timeout: 10_000 }).toBe('ok');
const ready = p => p.waitForFunction(() => window.DL && DL.hero && DL.hero() && document.querySelector('.dl-hero canvas.ink-hero'));
const count = p => p.locator('.dl-sheet h2 small').textContent(), name = p => p.locator('.sk-t h3').textContent();

/** Įprastas kelias: Dojo → „?“ → „Kovotojų vertinimas“ */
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
  test(`Fighter review: like, note, quick switching, reload, edit, clear (${w} px)`, async ({ browser }) => {
    clean(); sql(`UPDATE accounts SET theme = 'winter' WHERE email = '${ADMIN}'`); const code = '<img src=x onerror="window.__x=1"><b>Graži</b> uodega';
    sql(`INSERT INTO review_marks (rev, change_id, account_id, mark, comment) SELECT 'dizainas', 'fighter:stone', id, 'good', '${code}' FROM accounts WHERE email = 'treneris@karateka.test'`);
    const p = await login(browser, ADMIN, w, h); await p.context().grantPermissions(['clipboard-read', 'clipboard-write']); await open(p);

    check('all 35 fighters (K10 retired) and 18 pets, owned or not', await p.locator('.tl[data-g="fighter"]').count() === 35 && !await p.locator('.tl[data-skin="beetle"]').count() && await p.locator('.tl[data-g="pet"]').count() === 18);
    check('nothing reviewed yet, starts with the first one', await count(p) === 'įvertinta 0 iš 35' && await name(p) === 'Lokys', await count(p));
    check('a note of another administrator is plain text', (await p.locator('.rv-o').innerText()).includes(code) && await p.locator('.rv-o img, .rv-o li b').count() === 1 && !await p.evaluate(() => window.__x));
    const box = await p.evaluate(() => {
      const r = s => { const b = document.querySelector(s).getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; }, pic = r(innerWidth >= 1100 ? '.dl-hero canvas.ink-hero' : '.sk-p canvas');
      const hit = ['.rv-l', '.rv-n textarea', '.sk-n', '.sk-p + .sk-n'].map(s => [s, r(s)]), over = hit.filter(([, b]) => b.l < pic.r - pic.w * .2 && b.r > pic.l + pic.w * .1 && b.t < pic.b && b.b > pic.t).map(x => x[0]);
      return { small: hit.filter(([, b]) => b.w < 44 || b.h < 44).map(x => x[0]), over, pic: Math.round(pic.w), wide: document.documentElement.scrollWidth - innerWidth };
    });
    check('fingers: every control at least 44 px', !box.small.length, box.small.join());
    check('nothing lies on the fighter, no sideways scroll', !box.over.length && box.wide <= 0, JSON.stringify(box));
    check('the preview is large', box.pic >= (w > 1000 ? 400 : 240), box.pic + ' px');

    // „Patinka“ be pastabos
    await p.locator('.rv-l').click(); await saved(p);
    check('like saved, counted, marked on the tile', row('fighter:stone') === 'good|' && await count(p) === 'įvertinta 1 iš 35' && await p.locator('.tl[data-skin="stone"][data-g="fighter"] .rv-m svg').count() === 1, row('fighter:stone'));

    // Pastaba be „Patinka“ ir perjungta nelaukiant
    await p.click('[data-skstep="1"]'); const second = await name(p); await p.fill('[data-rvn]', 'Ausys per didelės'); await p.click('[data-skstep="1"]');
    check('next fighter starts empty', await p.inputValue('[data-rvn]') === '' && !await p.isChecked('[data-rvl]') && await name(p) !== second);
    await expect.poll(() => row('fighter:icepanda')).toBe('-|Ausys per didelės');

    // Perjungus naujas kovotojas pasirodo iškart - be tuščio tarpo
    const gap = await p.evaluate(async () => {
      const out = [], raf = () => new Promise(requestAnimationFrame), full = c => { if (!c || c.width <= 100) return false; const cv = c._liveCv?.dataset.cover === '1' ? c._liveCv : c, q = document.createElement('canvas'); q.width = q.height = 32; const ctx = q.getContext('2d'); ctx.drawImage(cv, 0, 0, 32, 32); return ctx.getImageData(0, 0, 32, 32).data.filter((v, i) => i % 4 === 3 && v > 120).length > 40; };
      for (let i = 0; i < 6; i++) { const t = performance.now(); document.querySelector('[data-skstep="' + (i < 3 ? 1 : -1) + '"]').click(); for (;;) { await raf(); if (full(document.querySelector(innerWidth >= 1100 ? '.dl-hero canvas.ink-hero' : '.sk-p canvas'))) break; if (performance.now() - t > 3000) break; } out.push(Math.round(performance.now() - t)); await new Promise(r => setTimeout(r, 250)); }
      return out;
    });
    console.log(w + ' px, ms until the next fighter is drawn: ' + gap.join(', ')); check('the next fighter appears at once', Math.max(...gap) < (process.env.CI ? 1200 : 250), gap.join());   // GitHub kompiuteris piešia lėčiau

    // Dar penki iš eilės be jokio laukimo, kol serveris atsako lėtai
    await p.route('**/tema.php', async r => { await new Promise(s => setTimeout(s, 350)); await r.continue(); });
    const keys = ['swolf-white', 'bison', 'hedgehog', 'moth', 'kangaroo'];
    for (const k of keys) { if (k === 'bison') await p.locator('.rv-l').click(); await p.fill('[data-rvn]', 'Pastaba ' + k); await p.click('[data-skstep="1"]'); }
    await p.click('[data-skstep="-1"]'); check('back: the text is still there', await p.inputValue('[data-rvn]') === 'Pastaba kangaroo');
    await expect.poll(() => keys.map(k => row('fighter:' + k)).join(), { timeout: 15_000 }).toBe(keys.map(k => (k === 'bison' ? 'good' : '-') + '|Pastaba ' + k).join());
    check('seven reviewed', await count(p) === 'įvertinta 7 iš 35', await count(p));

    // Rašoma toliau, kol ankstesnis įrašas dar kelyje
    await p.fill('[data-rvn]', 'Pirma'); await p.waitForTimeout(850); await p.fill('[data-rvn]', 'Pirma ir antra'); await p.waitForTimeout(200); await saved(p);
    check('the last text wins', row('fighter:kangaroo') === '-|Pirma ir antra', row('fighter:kangaroo'));
    await p.unroute('**/tema.php');

    // Perkrauta nespėjus išsaugoti
    await p.fill('[data-rvn]', 'Išlieka „perkrovus“ <b>& viskas</b>'); await open(p);
    check('opens where he stopped', await name(p) === 'Varlė', await name(p));
    await p.click('.tl[data-skin="kangaroo"]'); check('the note survives a reload', await p.inputValue('[data-rvn]') === 'Išlieka „perkrovus“ <b>& viskas</b>', await p.inputValue('[data-rvn]'));
    await expect.poll(() => row('fighter:kangaroo')).toBe('-|Išlieka „perkrovus“ <b>& viskas</b>');
    await p.click('.tl[data-skin="stone"][data-g="fighter"]'); check('the like survives a reload', await p.isChecked('[data-rvl]'));

    // Dar negautas kovotojas: plačiame ekrane stovi pačioje scenoje, telefone - lange; judesiai ten pat
    const pic = w > 1000 ? '.dl-hero canvas.ink-hero' : '.sk-p canvas', ink = () => p.locator(pic).getAttribute('data-ink'), own = await p.evaluate(() => DL.hero().species);
    await p.click('.tl[data-skin="gdragon"]'); check('the reviewed fighter is the large one', await ink() === 'gdragon' && own !== 'gdragon', await ink());
    await p.locator('.rv-l').click(); await p.fill('[data-rvn]', 'Uodega labai graži. Ragai galėtų būti kiek mažesni.'); await p.keyboard.press('ArrowLeft'); await saved(p); check('arrows move the cursor while writing', await name(p) === 'Auksinis drakonas');
    await p.waitForTimeout(700); await shot(p, 'vertinimas_' + w); await p.click('[data-move="punch"]'); check('moves play on the large one', await p.evaluate(s => !!document.querySelector(s)._act, pic));
    await p.click('[data-move="@miegas"]'); await p.waitForTimeout(500); await p.click('[data-skstep="1"]'); await p.waitForTimeout(150); check('the next one is awake', await p.evaluate(s => !document.querySelector(s)._st, pic) && await ink() === 'medusa', await ink());
    await p.keyboard.press('ArrowLeft'); check('arrow keys change the fighter', await name(p) === 'Auksinis drakonas'); await p.locator('.rv-l').click(); await p.fill('[data-rvn]', ''); await saved(p);

    // Kopijuoti: viskas vienu tekstu
    await p.click('[data-rvcopy]'); await p.waitForTimeout(200); const text = await p.evaluate(() => navigator.clipboard.readText());
    check('copied as text', /^Lokys - 👍 \| Lukas: 👍 /.test(text) && text.includes('Stumbras - 👍 Pastaba bison') && text.split('\n').length === 7, text);

    // Pakeista ir išvalyta
    await p.click('.tl[data-skin="stone"][data-g="fighter"]'); await p.locator('.rv-l').click(); await saved(p); check('unlike without a note removes it', row('fighter:stone') === '' && await count(p) === 'įvertinta 6 iš 35', await count(p));
    await p.click('.tl[data-skin="bison"]'); await p.fill('[data-rvn]', '   '); await saved(p); check('the note is cleared, the like stays', row('fighter:bison') === 'good|', row('fighter:bison'));

    // Gyvūnėlis tuo pačiu raktu kaip kovotojas - atskiras
    await p.click('.tl[data-skin="turtle"][data-g="pet"]'); check('pets have their own count', await count(p) === 'įvertinta 0 iš 18', await count(p));
    await p.fill('[data-rvn]', 'Mielas'); await saved(p); check('pet and fighter with the same key are apart', row('pet:turtle') === '-|Mielas' && row('fighter:turtle') === '');
    await p.click('.dl-sheet .dl-x'); await p.waitForTimeout(400); check('closed: the own fighter is back', await p.locator('.dl-sheet').isHidden() && await p.locator('.dl-hero canvas.ink-hero').getAttribute('data-ink') === own);

    // Nuoroda iš Valdymas → Testavimas; naršyklės „Atgal“ uždaro langą, o ne išveda iš Dojo
    await p.goto('admin/testavimas.php'); await nav(p, () => p.click('a[href$="dojo.php#vertinimas"]')); await p.waitForSelector('.sk-t'); await p.goBack(); await p.waitForTimeout(300);
    check('opened by the link, Back closes it', await p.locator('.dl-sheet').isHidden() && /dojo\.php/.test(p.url()), p.url());
    sql(`UPDATE accounts SET theme = NULL WHERE email = '${ADMIN}'`); noJsErrors(p);
  });

  test(`Theme note in the palette (${w} px)`, async ({ browser }) => {
    clean(); sql(`UPDATE accounts SET theme = 'winter' WHERE email = '${ADMIN}'`); const p = await login(browser, ADMIN, w, h); await p.goto('naujienos.php');
    const pick = '.theme-pick[data-scope="me"]'; await p.click(pick + ' .tp-btn'); const note = p.locator(pick + ' .tp-note'); await note.scrollIntoViewIfNeeded();
    check('names the chosen theme', /Žiema/.test(await note.locator('label').innerText()));
    await note.locator('textarea').fill('Ledas per mėlynas'); await saved(p, pick + ' .tp-ns'); check('saved, likes stay where they were', row('theme:winter') === '-|Ledas per mėlynas', row('theme:winter')); await shot(p, 'vertinimas_tema_' + w);
    await Promise.all([p.waitForResponse(r => /tema\.php/.test(r.url())), p.locator(pick + ' [data-theme-id="sea"]').click()]); await p.click(pick + ' .tp-btn');   // laukiama kiekvieno atsakymo: vėluojantis „Jūra“ kitaip palaikomas „Žiema“ check('another theme, another note', /Jūra/.test(await note.locator('label').innerText()) && await note.locator('textarea').inputValue() === '');
    await Promise.all([p.waitForResponse(r => /tema\.php/.test(r.url())), p.locator(pick + ' [data-theme-id="winter"]').click()]); await p.reload(); await p.click(pick + ' .tp-btn'); check('the note survives', await note.locator('textarea').inputValue() === 'Ledas per mėlynas');
    sql(`UPDATE accounts SET theme = NULL WHERE email = '${ADMIN}'`); noJsErrors(p);
  });
}

test('No connection: the note waits on the device and is saved next time', async ({ browser }) => {
  clean(); const p = await login(browser, ADMIN, 375, 812); await open(p); await p.click('.tl[data-skin="kitsune"][data-g="fighter"]'); await p.route('**/tema.php', r => r.abort());
  await p.fill('[data-rvn]', 'Be ryšio'); await expect.poll(() => p.locator('.rv-s').getAttribute('data-st')).toBe('err');
  check('says so, with a way to try again', /Neišsaugota.*Nėra ryšio/.test(await p.locator('.rv-s').innerText()) && await p.locator('.rv-s [data-again]').isVisible() && rows() === 0, await p.locator('.rv-s').innerText()); await shot(p, 'vertinimas_klaida_375');
  await p.click('[data-skstep="1"]'); await p.click('[data-skstep="-1"]'); check('switching keeps it', await p.inputValue('[data-rvn]') === 'Be ryšio');
  await p.unroute('**/tema.php'); await p.click('.rv-s [data-again]'); await saved(p); check('saved by pressing again', row('fighter:kitsune') === '-|Be ryšio');
  await p.route('**/tema.php', r => r.abort()); await p.fill('[data-rvn]', 'Uždaryta be ryšio'); await p.waitForTimeout(900); await p.goto('about:blank'); await p.unroute('**/tema.php');
  await p.goto('naujienos.php'); await expect.poll(() => row('fighter:kitsune'), { timeout: 10_000 }).toBe('-|Uždaryta be ryšio'); await expect.poll(() => p.evaluate(() => Object.keys(localStorage).filter(k => /dizaino/.test(k)).length)).toBe(0);   // įrenginyje nieko nelieka
  sql(`UPDATE review_marks SET comment = 'Pakeista kitame įrenginyje' WHERE ${LIST}`); await open(p); await p.click('.tl[data-skin="kitsune"][data-g="fighter"]'); await p.waitForTimeout(900);
  check('an old draft never comes back', await p.inputValue('[data-rvn]') === 'Pakeista kitame įrenginyje' && row('fighter:kitsune') === '-|Pakeista kitame įrenginyje', row('fighter:kitsune')); noJsErrors(p);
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
  for (const [lang, title, like, hint] of [['en', 'Fighter review', 'Like it', 'What is good, what to change?'], ['ru', 'Оценка бойцов', 'Нравится', 'Что хорошо, что изменить?']]) {
    const p = await login(browser, null, 375, 812); await p.context().addCookies([{ name: 'kalba', value: lang, url: BASE_URL }]);
    await p.goto('prisijungti.php'); sql(`UPDATE accounts SET lang = '${lang}' WHERE email = '${ADMIN}'`); await p.fill('input[name=email]', ADMIN); await p.fill('input[name=password]', 'testas123'); await Promise.all([p.waitForNavigation(), p.click('button[type=submit]')]); await open(p);
    const t = await p.locator('.dl-sheet h2').innerText(), one = await p.evaluate(() => { const h = document.querySelector('.dl-sheet h2'), l = parseFloat(getComputedStyle(h).lineHeight); return h.getBoundingClientRect().height < l * 2.2; });
    check(lang + ': texts', t.includes(title) && (await p.locator('.rv-l').innerText()).trim() === like && await p.getAttribute('[data-rvn]', 'placeholder') === hint, t); check(lang + ': the title fits in one line', one); noJsErrors(p);
  }
  sql(`UPDATE accounts SET lang = NULL WHERE email = '${ADMIN}'`);
});
