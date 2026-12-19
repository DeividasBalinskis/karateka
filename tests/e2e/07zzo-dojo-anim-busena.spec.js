// v2.33 (R16): animacijų būsena kovotojų pasirinkime (Dojo → veidrodis). Administratoriui testavimo aplinkoje prie kiekvieno kovotojo - tylus taškas ir „Baigta“ / „Tobulinama“,
// vieną kartą „Animacijos · Baigta 4/35“ (v2.33 - 8/35), pasirinktam - „Animacija: …“, mygtukas „Tik baigtos“. Nariui (ir vaikui) - nieko. Sąrašas - app/game_roster.php GAME_ANIM_READY:
// raktai (GameArt), ne eilės numeriai. Tai mūsų patikra (judesiai atitinka inventoriaus piešinį), ne vartotojo patvirtinimas; duomenų bazėje nieko nesaugoma
// v2.34 (R17I): baigti tik keturi - K02, K03, K21, K29 (ta pati eilė); K06, K15, K25, K37 grąžinti į „Tobulinama“ (greito judesio išvaizda - dar viena peržiūra)
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');
const { sql, login, noJsErrors, gameStyle } = require('./helpers');

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
const ROOT = path.join(__dirname, '..', '..'), ADMIN = 'info@karateka.lt', MEMBER = 'narys@karateka.test';
// Regresijos tikrinamos pagal peržiūrėtus R15 ir R16 kadrus. Sąrašas tikrinamas nepriklausomai nuo serverio atsakymo.
const READY = { icepanda: 'K02', 'swolf-white': 'K03', phoenix: 'K21', octo: 'K29' };
const MOVED = { turtle: 'K15', moth: 'K06', shark: 'K25', manta: 'K37' };   // v2.34: buvo „Baigta“, dabar - „Tobulinama“
const ready = p => p.waitForFunction(() => window.DL && DL.hero && DL.hero() && document.querySelector('.dl-hero canvas.ink-hero'));
async function enter(p) {
  await p.goto('dojo.php'); await ready(p);
  if (await p.evaluate(() => !GameArt.inkId(DL.hero().species))) { await p.click('[data-start="kitsune"]'); await p.click('[data-startok]'); await expect(p.locator('.dl-over')).toBeHidden(); }
  await p.waitForTimeout(950); if (await p.locator('.dl-skip').isVisible()) await p.click('.dl-skip');
}
const mirror = async p => {
  await p.click('.dl-mirror'); await expect(p.locator('.dl-sheet')).toBeVisible(); await expect(p.locator('.dl-sheet')).toHaveAttribute('data-tab', 'chars');
  await p.waitForSelector('.iv-r [data-pick]'); await p.waitForTimeout(300);
};

test.beforeAll(() => { gameStyle('tusas'); sql("INSERT INTO site_settings (name, value) VALUES ('game_access', 'all') ON DUPLICATE KEY UPDATE value = 'all'"); });
test.afterAll(() => { sql("DELETE FROM site_settings WHERE name = 'game_access'"); });

test('the finished list is the audited four, by roster key; shown only to the own-hero admin and never on the live site', () => {
  const src = fs.readFileSync(path.join(ROOT, 'public_html', 'app', 'game_roster.php'), 'utf8');
  const block = src.slice(src.indexOf('const GAME_ROSTER = ['), src.indexOf('];', src.indexOf('const GAME_ROSTER = [')));
  const keys = [...block.matchAll(/^\s*'([\w-]+)'\s*=>\s*\[/gm)].map(m => m[1]);
  // K numeriai - GAME_ROSTER eilė, K33 nėra (kaip 07zzm-dojo-r15-preview)
  const nr = k => { const i = keys.indexOf(k); return i < 0 ? '' : 'K' + String(i + 1 >= 33 ? i + 2 : i + 1).padStart(2, '0'); };
  const m = src.match(/const GAME_ANIM_READY = (\[[^\]]*\]);/);
  expect(m, 'GAME_ANIM_READY is declared').not.toBeNull();
  const list = JSON.parse(m[1].replace(/'/g, '"'));
  expect(Object.fromEntries(list.map(k => [k, nr(k)])), 'roster keys and their K numbers').toEqual(READY);
  // v2.34: grąžinti keturi - ne sąraše, bet kovotojų sąraše (GAME_ROSTER) tie patys, su tais pačiais numeriais (niekas neprarandamas)
  for (const [k, n] of Object.entries(MOVED)) {
    expect(list, `${n} (${k}) is no longer marked finished`).not.toContain(k);
    expect(nr(k), `${n} (${k}) is still a fighter in the roster`).toBe(n);
  }
  const ui = fs.readFileSync(path.join(ROOT, 'public_html', 'app', 'game_ui.php'), 'utf8');
  // Dojo langas (game_window_html), ne senasis pikselių puslapis; env: local | test (config.example.php), nenurodyta - nerodoma
  const at = ui.indexOf('\nfunction game_window_html'), next = ui.indexOf('\nfunction ', at + 10), win = ui.slice(at, next < 0 ? undefined : next);
  expect(at, 'game_window_html is there').toBeGreaterThan(0);
  expect(win, 'only for the admin looking at the own hero, only on a local or test site (display only)').toMatch(/'anim' => game_admin_own\(\$hero\) && in_array\(config\('env'\), \['local', 'test'\], true\) \? GAME_ANIM_READY : null/);
  expect(ui.match(/GAME_ANIM_READY/g).length, 'one place sends the list').toBe(1);
});

for (const [w, h] of [[375, 812], [1440, 900]]) {
  test(`admin: Finished / In progress on every fighter, the count once, the selected one, the filter (${w} px)`, async ({ browser }) => {
    test.setTimeout(90_000);
    const p = await login(browser, ADMIN, w, h); p.setDefaultTimeout(10_000);
    await enter(p);
    expect(await p.evaluate(() => GAME.anim), 'the page gets the audited list').toEqual(Object.keys(READY));
    await mirror(p);
    const r = await p.evaluate(() => {
      const tiles = [...document.querySelectorAll('.iv-r .gd.nm > .tl[data-pick]')];
      const hit = (a, b) => a.width && b.width && a.left < b.right - .5 && b.left < a.right - .5 && a.top < b.bottom - .5 && b.top < a.bottom - .5;
      const tag = t => t.querySelector('.an');
      return {
        n: tiles.length,
        ok: tiles.filter(t => t.querySelector('.an.an-ok')).map(t => t.dataset.pick).sort(),
        wip: tiles.filter(t => t.querySelector('.an.an-wip')).map(t => t.dataset.pick),
        none: tiles.filter(t => !tag(t)).map(t => t.dataset.pick),
        // ne ant vardo, spynos, varnelės ar vertinimo ženklo, ir ne už plytelės ribų
        over: tiles.filter(t => tag(t) && [...t.querySelectorAll('.ck, .lk, .rv-m, b')].some(x => getComputedStyle(x).display !== 'none' && hit(tag(t).getBoundingClientRect(), x.getBoundingClientRect()))).map(t => t.dataset.pick),
        out: tiles.filter(t => { const a = tag(t) && tag(t).getBoundingClientRect(), b = t.getBoundingClientRect(); return a && (a.left < b.left - 1 || a.right > b.right + 1 || a.bottom > b.bottom + 1); }).map(t => t.dataset.pick),
        clipped: tiles.filter(t => { const s = tag(t) && tag(t).lastChild; return s && tag(t).scrollWidth > tag(t).clientWidth + 1; }).map(t => t.dataset.pick),
        heads: document.querySelectorAll('.iv-r .an-h').length,
        head: (document.querySelector('.iv-r .an-h') || {}).textContent || '',
        label: ((document.querySelector('.iv-r') || {}).textContent || '').split('Animacijos').length - 1
      };
    });
    const d = JSON.stringify(r);
    expect(r.n, '35 fighters ' + d).toBe(35);
    expect(r.ok, 'exactly the four finished ' + d).toEqual(Object.keys(READY).sort());
    expect(r.wip.length, 'the other 31 are in progress ' + d).toBe(31);
    expect(r.wip, 'K04 (bison) is still in progress ' + d).toContain('bison');
    for (const [k, n] of Object.entries(MOVED)) {
      expect(r.wip, `${n} (${k}) is shown in progress ` + d).toContain(k);
      expect(r.ok, `${n} (${k}) is no longer shown finished ` + d).not.toContain(k);
    }
    expect(r.none, 'every fighter has a status ' + d).toEqual([]);
    expect(r.over, 'the status sits on nothing else ' + d).toEqual([]);
    expect(r.out, 'the status stays inside its tile ' + d).toEqual([]);
    expect(r.clipped, 'the word is not cut ' + d).toEqual([]);
    expect([r.heads, r.label], 'the count and the word "Animacijos" once ' + d).toEqual([1, 1]);
    expect(r.head.replace(/\s+/g, ' '), 'count ' + d).toMatch(/Animacijos\s*Baigta 4\/35/);
    // Pasirinktas: būsena - animacijos kontekste
    await p.click('.iv-r [data-pick="phoenix"]');
    await expect(p.locator('.iv-l .pv-d .an.an-ok')).toHaveText(/Animacija: Baigta/);
    await p.waitForTimeout(700);   // ne dvigubas paspaudimas (jis atidaro didelį)
    // v2.34: grąžintas K25 (shark) - pasirinktas rodomas „Tobulinama“, ne „Baigta“
    await p.click('.iv-r [data-pick="shark"]');
    await expect(p.locator('.iv-l .pv-d .an.an-wip')).toHaveText(/Animacija: Tobulinama/);
    await expect(p.locator('.iv-l .pv-d .an.an-ok')).toHaveCount(0);
    await expect(p.locator('.iv-r [data-pick="shark"]')).toHaveAttribute('aria-label', /Animacija: Tobulinama/);
    await p.waitForTimeout(700);
    await p.click('.iv-r [data-pick="bison"]');
    await expect(p.locator('.iv-l .pv-d .an.an-wip')).toHaveText(/Animacija: Tobulinama/);
    const title = p.locator('.iv-l .pv-d h3');
    await expect(title).toBeVisible();
    await expect(title).toHaveText(/Stumbras/);
    const nameBox = await title.boundingBox(), statusBox = await p.locator('.iv-l .an').boundingBox();
    expect(nameBox.height).toBeGreaterThan(12);
    expect(nameBox.y + nameBox.height).toBeLessThanOrEqual(statusBox.y + 1);
    await expect(p.locator('.iv-r [data-pick="bison"]')).toHaveAttribute('aria-label', /Animacija: Tobulinama/);
    // „Tik baigtos“: keturi (grąžintų nėra), vėl visi; ir klaviatūra
    const f = p.locator('.iv-r [data-anf]'), seen = () => p.locator('.iv-r .gd.nm > .tl[data-pick]:visible').count();
    await f.click(); await expect(f).toHaveAttribute('aria-pressed', 'true'); expect(await seen(), 'filter: four').toBe(4);
    const shown = await p.locator('.iv-r .gd.nm > .tl[data-pick]:visible').evaluateAll(t => t.map(x => x.dataset.pick).sort());
    expect(shown, 'filter shows exactly the four finished, none of the moved ones').toEqual(Object.keys(READY).sort());
    await f.click(); await expect(f).toHaveAttribute('aria-pressed', 'false'); expect(await seen(), 'filter off: all').toBe(35);
    await f.focus(); await p.keyboard.press('Enter'); await expect(f).toHaveAttribute('aria-pressed', 'true'); expect(await seen(), 'keyboard toggles the filter').toBe(4);
    await p.keyboard.press('Escape'); await expect(p.locator('.dl-sheet')).toBeHidden();
    // Kitoje skiltyje (gyvūnėliai) - jokios animacijų būsenos
    await p.click('.dl-chest'); await expect(p.locator('.dl-sheet')).toBeVisible();
    const pets = p.locator('.iv-t [data-s="pets"]'); if (await pets.getAttribute('aria-selected') !== 'true') await pets.click();
    await expect(pets).toHaveAttribute('aria-selected', 'true'); expect(await p.locator('.iv-r .an, .iv-r .an-h').count(), 'pets have no animation status').toBe(0);
    noJsErrors(p);
    await p.context().close();
  });
}

test('member: no animation status, no list on the page (375 and 1440)', async ({ browser }) => {
  test.setTimeout(60_000);
  for (const [w, h] of [[375, 812], [1440, 900]]) {
    const p = await login(browser, MEMBER, w, h); p.setDefaultTimeout(10_000);
    await enter(p);
    expect(await p.evaluate(() => [window.GAME && GAME.admin, window.GAME && GAME.anim]), 'not an admin, no list').toEqual([false, null]);
    await mirror(p);
    expect(await p.locator('.dl-sheet .an, .dl-sheet .an-h, .dl-sheet [data-anf]').count(), 'nothing about animations').toBe(0);
    noJsErrors(p);
    await p.context().close();
  }
});
