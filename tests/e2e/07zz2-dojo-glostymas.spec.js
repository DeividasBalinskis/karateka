const { legacySheets } = require('./legacy-sheets');
// Dojo gyvi piešiniai: paspaudus gyvūnėlį kovotojas apsisuka, prieina, priklaupia ir jį paglosto (ranka tikrai ant galvos, niekas nečiuožia), o po kovos nelieka pakibusios kortelės.
// Jei šalia yra .ai/shots, ten įrašomi kadrai: Dojo, glostymas, kova ir smūgis kompiuteryje ir telefone.
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');
const { sql, login, check, noJsErrors, gameStyle } = require('./helpers');

const OUT = path.join(__dirname, '..', '..', '.ai', 'shots');
const snap = (p, n) => fs.existsSync(OUT) ? p.screenshot({ path: path.join(OUT, n + '.png') }) : null;
const api = (p, data) => p.evaluate(d => DL.api(d), data);
const ready = p => p.waitForFunction(() => window.DL && DL.hero && DL.hero() && document.querySelector('.dl-hero canvas'));
/** Kur iš tikrųjų nupiešta: toliausiai link gyvūnėlio siekianti plaštaka ir artimiausias gyvūnėlio galvos kraštas (iš pikselių, puslapio px) */
const measure = p => p.evaluate(() => {
  const read = (cv, want) => {
    const r = cv.getBoundingClientRect(), n = cv.width, d = cv.getContext('2d').getImageData(0, 0, n, n).data, flip = getComputedStyle(cv).transform.indexOf('matrix(-1') === 0, at = (x, y) => [flip ? r.right - x / n * r.width : r.left + x / n * r.width, r.top + y / n * r.height]; return want(d, n, at, r);
  };
  const h = document.querySelector('.dl-hero canvas'), q = document.querySelector('.dl-pet canvas');
  // plaštaka - tas pečių-letenų juostos kraštas, kuris atsuktas į gyvūnėlį (ekrane), ne visada kairysis: uodega už nugaros nematuojama
  const hb = h.getBoundingClientRect(), pb = q.getBoundingClientRect(), right = pb.left + pb.width / 2 > hb.left + hb.width / 2, flip = getComputedStyle(h).transform.indexOf('matrix(-1') === 0, fromHigh = right !== flip;   // kanvos x didėja į dešinę, jei neapversta
  const hand = read(h, (d, n, at) => { for (let i = 0; i < n; i++) { const x = fromHigh ? n - 1 - i : i; let ys = 0, c = 0; for (let y = Math.round(n * .2); y < n * .86; y++) if (d[(y * n + x) * 4 + 3] > 150) { ys += y; c++; } if (c > 2) return at(x, ys / c); } return null; });
  // atstumas nuo plaštakos iki artimiausio gyvūnėlio taško
  const gap = read(q, (d, n, at) => { let best = 1e9; for (let y = 0; y < n * .93; y += 2) for (let x = 0; x < n; x += 2) if (d[(y * n + x) * 4 + 3] > 150) { const a = at(x, y); best = Math.min(best, Math.hypot(a[0] - hand[0], a[1] - hand[1])); } return best; });
  const pr = q.getBoundingClientRect(), hr = h.getBoundingClientRect(); return { hand, gap, pet: pr.width, petX: [pr.left, pr.right], petY: [pr.top, pr.bottom], feet: hr.top + hr.height * .95, left: hr.left };
});

test.beforeAll(() => gameStyle('tusas'));

for (const [name, w, h] of [['1440', 1440, 900], ['375', 375, 812]]) {
  test(`legacy petting, favourite friend and a real fight on the glacier (${name})`, async ({ browser }) => {
    test.setTimeout(180_000);
    const p = await login(browser, 'info@karateka.lt', w, h);
    await p.goto('dojo.php'); await ready(p); await p.waitForTimeout(900); if (await p.locator('.dl-skip').isVisible()) await p.click('.dl-skip');
    const was = await p.evaluate(() => DL.hero().species);
    await api(p, { action: 'state', state: '' }); await api(p, { action: 'test', all_items: 1 }); await api(p, { action: 'test', try: 'icedragon', belt: 4 });   // diržas tik bandomajam kovotojui - tikras lieka koks buvęs
    for (const t of ['kova', 'keturi', 'kortos2', 'dojo']) await api(p, { action: 'gt', data: { tut: t } });
    await api(p, { action: 'gt', data: { buddy: 'clouddragon' } });
    const set = () => p.evaluate(() => { document.body.dataset.theme = 'winter'; document.body.classList.remove('theme-dark'); });
    const restore = await legacySheets(p);
    await p.goto('dojo.php'); await ready(p); await set();
    expect(await p.evaluate(() => !GAME.catalog.roster && !navigator.serviceWorker?.controller), 'the page really is the legacy fallback (no roster, no service worker in between)').toBe(true);
    await p.waitForTimeout(4600);
    check('the small cloud dragon is the white dragon\'s favourite', await p.evaluate(() => DL.hero().gt.fav === 'clouddragon' && DL.hero().pet.species === 'clouddragon'));
    await snap(p, 'glacier_home_' + name);

    // Glostymas: pele ar pirštu, klaviatūra - tas pats mygtukas
    const spot = () => p.evaluate(() => { const c = document.querySelector('.dl-hero canvas'), r = c.getBoundingClientRect(); return [r.left - (c._tx || 0) * r.width / c._w, Math.abs(c._tx || 0)]; }), home = (await spot())[0];   // be pasivaikščiojimo
    if (w > 800) await p.click('.dl-pet .dl-hit'); else { await p.focus('.dl-pet .dl-hit'); await p.keyboard.press('Enter'); }
    await p.waitForFunction(() => { const c = document.querySelector('.dl-hero canvas'); return c._pat; }, null, { timeout: 10_000 }).catch(async e => {
      throw Error('legacy petting did not start: ' + JSON.stringify(await p.evaluate(() => { const c = document.querySelector('.dl-hero canvas'); return { cls: c.className, ink: c.dataset.ink, rpat: !!c._rpat, act: c._act && c._act.n, roster: !!GAME.catalog.roster }; })) + ' ' + e.message);
    });
    const at = await p.evaluate(() => { const c = document.querySelector('.dl-hero canvas'); c._hearts = null; return c._pat.at; }), until   /* širdelės nupieštos ant to paties piešinio - matuojama tik ranka */ = ms => p.waitForFunction(ms => { const c = document.querySelector('.dl-hero canvas'); return !c._pat || performance.now() - c._pat.t0 >= ms; }, ms, { polling: 'raf' });
    await until(170); await snap(p, 'glacier_turn_' + name);
    const gaps = []; for (const k of [.35, .60, 1.35, 1.60]) { await until(at[0] + 950 * k); gaps.push(await measure(p)); if (k === .60) await snap(p, 'glacier_pat_' + name); }
    check(`the hand rests on the pet during both strokes (${gaps.map(g => Math.round(g.gap)).join(', ')} px)`, gaps.every(g => g.gap <= Math.max(6, g.pet * .05)), JSON.stringify(gaps));
    check('the pet stays inside the screen', gaps.every(g => g.petX[0] > -g.pet * .12 && g.petX[1] < w), JSON.stringify(gaps[0]));
    await p.waitForFunction(() => !document.querySelector('.dl-hero canvas')._pat);
    const back = await spot(); check('the hero is back on the same spot', Math.abs(back[0] - home) < 1 && back[1] < 1, JSON.stringify([home, back]));
    await p.waitForTimeout(1300); await snap(p, 'glacier_friends_' + name);
    const air = await p.evaluate(() => { const c = document.querySelector('.dl-pet canvas'), h = document.querySelector('.dl-hero canvas').getBoundingClientRect(), b = c.getBoundingClientRect(); return { act: c._act && c._act.n, foot: +((b.bottom - h.top) / h.height).toFixed(2), reflect: getComputedStyle(c).webkitBoxReflect }; });
    check('the flying friend passes above the head, not across the face, and leaves no mirror image in the air', air.act === 'round' && air.foot < .18 && air.reflect === 'none', JSON.stringify(air));

    await api(p, { action: 'gt', data: { gear: { sq: 'desine', k: 's_kardas' } } });
    await api(p, { action: 'gt', data: { gear: { sq: 'kaire', k: 's_lenta' } } });
    expect(await p.evaluate(() => DL.hero().gt.gear.style)).toBe('shield');
    await restore(); // the match reload uses the current roster
    // Tikra kova: drakonas prieš pandą
    await p.evaluate(() => DL.start('kova', 'normal')); await p.waitForSelector('.kv [data-att], .kv-c [data-att]');
    const id = +new URL(p.url()).searchParams.get('m'); sql(`UPDATE game_matches SET state = JSON_SET(state, '$.sides.b.art.belt', 6) WHERE id = ${id}`);   // patvirtintame piešinyje pandos diržas mėlynas - tik šiai partijai
    await p.reload(); await p.waitForSelector('.kv [data-att], .kv-c [data-att]'); await set(); await p.waitForTimeout(1200);
    check('the computer\'s fighter is the ice panda', await p.evaluate(() => document.querySelector('.gl-f.op canvas.ink-hero').dataset.ink) === 'icepanda');
    await snap(p, 'glacier_fight_' + name);
    const box = await p.evaluate(() => {
      const top = document.querySelector('.dl-game').getBoundingClientRect(), q = s => { const r = document.querySelector(s).getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top - top.top, b: r.bottom - top.top, w: r.width, h: r.height }; };
      return { W: top.width, H: top.height, a: q('.gl-f.my canvas.ink-hero'), b: q('.gl-f.op canvas.ink-hero'), btn: [...document.querySelectorAll('[data-att],[data-def],[data-go]')].map(b => { const r = b.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top - top.top), Math.round(r.width), Math.round(r.height)]; }) };
    });
    check('every fight button is at least 44 px', box.btn.length === 9 && box.btn.every(b => b[2] >= 43.5 && b[3] >= 43.5), JSON.stringify(box.btn));
    // kūnas (be uodegos ir oro aplink) - tarp 25 % ir 62 % piešinio pločio; mygtukai jo neuždengia
    const body = (f, flip) => ({ l: f.l + f.w * (flip ? .38 : .25), r: f.l + f.w * (flip ? .75 : .62), t: f.t + f.h * .17, b: f.t + f.h * .95 }), hits = (b, o) => b[0] < o.r - 2 && b[0] + b[2] > o.l + 2 && b[1] < o.b - 2 && b[1] + b[3] > o.t + 2;
    check('no button covers a head, a body or feet', !box.btn.some(b => hits(b, body(box.a)) || hits(b, body(box.b, true))), JSON.stringify(box));
    const info = { W: box.W, H: box.H, x: [(box.a.l + box.a.w * .43) / box.W, (box.b.l + box.b.w * .57) / box.W].map(v => +v.toFixed(3)), feet: +((box.a.t + box.a.h * .95) / box.H).toFixed(3), height: +(box.a.h * .78 / box.H).toFixed(3) };
    if (fs.existsSync(OUT)) fs.writeFileSync(path.join(OUT, 'glacier_fight_' + name + '.json'), JSON.stringify(info));
    if (w > 800) check('fighters stand at 23 % and 77 %, feet at 80 %, half of the game high', Math.abs(info.x[0] - .23) < .03 && Math.abs(info.x[1] - .77) < .03 && Math.abs(info.feet - .80) < .03 && info.height > .44 && info.height < .58, JSON.stringify(info));
    // Smūgis: kadras, kai jis pasiekia priešininką
    await p.evaluate(() => { window._hit = 0; const A = GameArt, act = A.act; A.act = function (host, n, o) { const r = act.call(A, host, n, o); if (['punch', 'mawashi', 'yoko', 'sweep'].includes(n) && !window._hit) window._hit = performance.now() + r.hit + 30; return r; }; });
    await p.locator('[data-att]').first().click(); await p.locator('[data-def]').last().click(); await p.locator('[data-def]').first().click(); await p.locator('[data-go]').click();
    await p.waitForFunction(() => window._hit && performance.now() >= window._hit, null, { polling: 'raf', timeout: 20_000 }); await snap(p, 'glacier_action_' + name);
    await p.waitForTimeout(1500); await snap(p, 'glacier_result_' + name);
    // Išėjus iš kovos po stovinčia pele neatsiranda kortelė
    await p.click('[data-g="quit"]'); await p.click('[data-g="sure"]'); await p.waitForSelector('.dl-home .dl-play'); await p.waitForTimeout(1500);
    check('nothing is left hanging over the Dojo after a fight', await p.locator('.dl-info-w').count() === 0);
    await snap(p, 'glacier_after_' + name);
    await api(p, { action: 'test', try: was, belt: '' });
    noJsErrors(p);
  });
}
