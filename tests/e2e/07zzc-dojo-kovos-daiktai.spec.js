// Karate kova aiški be spėliojimo: virš kiekvieno kovotojo - keturios jo daiktų vietos, po juo - gyvūnėlio pagalba, o pasirinkus bloką ant savo kūno nušvinta lygiai dvi saugomos vietos (ir kojos su galva).
// Kortelės atsidaro pele, pirštu ir klaviatūra ir nieko neuždengia. Gyvūnėlis padeda vieną kartą, abiem vienodai, o ekranas rodo tą patį, ką apskaičiavo serveris.
// Taisyklės tikrinamos be naršyklės: tests/setup/gyvuneliu-pagalba.php. Kadrai akims - .ai/shots/kd_*.png
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { sql, login, check, noJsErrors, gameStyle, BASE_URL, PASSWORD } = require('./helpers');

const OUT = path.join(__dirname, '..', '..', '.ai', 'shots'), ADMIN = 'info@karateka.lt', KID = 'jaunuolis@karateka.test', WEAR = ['i_raistis_zeme', 'i_ginklas_ugnis'];
const GEAR = ['raistis', 'kimono', 'ginklas', 'amuletas'], PAIRS = { galva: ['galva', 'krutine'], krutine: ['krutine', 'pilvas'], pilvas: ['pilvas', 'kojos'], kojos: ['kojos', 'galva'] };
const snap = (p, n) => fs.existsSync(OUT) ? p.waitForTimeout(200).then(() => p.screenshot({ path: path.join(OUT, 'kd_' + n + '.png') })) : null;
const api = (p, data) => p.evaluate(d => DL.api(d), data), press = (p, s) => p.finger ? p.locator(s).tap() : p.locator(s).click();
const ready = p => p.waitForFunction(() => window.DL && DL.hero && DL.hero() && document.querySelector('.dl-hero canvas'));
const state = async (p, id) => (await api(p, { match: id })).match.state, ids = a => a.slice().sort().join();
const card = p => p.evaluate(() => { const c = document.querySelectorAll('.kg-c'); return c.length > 1 ? 'MANY' : c[0] ? c[0].innerText.replace(/\s+/g, ' ').trim() : ''; });
/** Kovos būsena be atsitiktinumų: niekas neišsisuka, nesmogia itin stipriai ir neatsako, smūgis 20-26, gyvybių užtenka ilgai */
// Explicit legacy fixture. The v2 rules and item popovers must remain playable after new fights switch to v3.
const legacy = expr => "JSON_SET(JSON_REMOVE(" + expr + ", '$.r', '$.perk', '$.sides.a.gear', '$.sides.b.gear'), '$.v', 2, '$.ki.a', 0, '$.ki.b', 0, '$.log', JSON_ARRAY())";
const PLAIN = 'JSON_SET(state, ' + ['a', 'b'].flatMap(x => [...['dodge', 'crit', 'counter', 'hit'].map(k => `'$.sides.${x}.pow.${k}', 0`), `'$.hp.${x}', 300`, `'$.max.${x}', 300`]).join(', ') + ')';

/** Žaidėjas savo Dojo: užsidėti tik nurodyti daiktai, draugas - nurodytas. finger - tikras lietimas */
async function enter(browser, who, w, h, o = {}) {
  let p = await login(browser, who, w, h, PASSWORD, o.lang || 'lt');
  if (o.finger) { const c = await browser.newContext({ baseURL: BASE_URL, viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, storageState: await p.context().storageState() }); p = await c.newPage(); p.finger = true; p.jsErrors = []; p.on('pageerror', e => p.jsErrors.push(String(e.stack || e.message).split('\n').slice(0, 4).join(' < '))); }
  await p.goto('dojo.php'); await ready(p); await p.waitForTimeout(900);
  if (who === ADMIN) { p.was = await p.evaluate(() => DL.hero().species); await api(p, { action: 'test', all_items: 1 }); await api(p, { action: 'test', try: o.hero || 'kitsune', belt: 4 }); }
  else if (o.pet) { const hid = await p.evaluate(() => DL.hero().id); sql(`INSERT INTO game_pets (hero_id, species, name, fed_at) SELECT ${hid}, '${o.pet}', 'Draugas', NOW() FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM game_pets WHERE hero_id = ${hid} AND species = '${o.pet}')`); }
  for (const t of ['kova', 'keturi', 'kortos2', 'dojo']) await api(p, { action: 'gt', data: { tut: t } });
  await p.evaluate(async ([wear, buddy]) => {
    // An old match did not get starter equipment or its bonuses.
    for (const [sq, k] of Object.entries(DL.hero().gt.gear.sq)) if (k.startsWith('s_')) await DL.api({ action: 'gt', data: { gear: { sq, k: '' } } });
    for (const s of Object.keys(DL.C.slots)) { const now = DL.hero().gt.on[s] || '', want = wear.find(k => DL.C.items[k][0] === s) || ''; if (now !== want) await DL.api({ action: 'gt', data: { wear: want || now } }); }
    if (buddy) await DL.api({ action: 'gt', data: { buddy } });
  }, [o.wear || [], o.pet || '']);
  return p;
}
const away = async p => { if (p.was) await api(p, { action: 'test', try: p.was, belt: '' }); noJsErrors(p); await p.context().close(); };
/** Atidaro kovą ir palaukia, kol abu kovotojai stovi savo vietose */
async function open(p, id) {
  await p.goto('dojo.php?m=' + id); await p.waitForSelector('.kv [data-att]'); await p.evaluate(() => { document.body.dataset.theme = 'winter'; document.body.classList.remove('theme-dark'); });
  await p.waitForFunction(() => ['my', 'op'].every(c => GameArt.zones(document.querySelector('.gl-f.' + c)))); await p.waitForTimeout(1500); return id;
}
/** Kova prieš kompiuterį; set - kuo pakeičiama jos būsena prieš atidarant */
async function fight(p, level, set) {
  await p.goto('dojo.php'); await ready(p); await p.evaluate(l => DL.start('kova', l), level || 'normal'); await p.waitForSelector('.kv [data-att]'); const id = +new URL(p.url()).searchParams.get('m');
  sql(`UPDATE game_matches SET state = ${legacy(set || 'state')} WHERE id = ${id}`);
  await open(p, id);
  expect((await state(p, id)).v).toBe(2);
  await expect(p.locator('.kv-v3')).toHaveCount(0);
  return id;
}
/** Kas kur stovi. ctl - ko uždengti negalima: laikas, gyvybės, visi mygtukai; free - ar tikrai niekas neguli ant viršaus */
const look = p => p.evaluate(() => {
  const box = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
  const q = (n, s) => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').map((e, i) => { const r = box(e), x = document.elementFromPoint(r.l + r.w / 2, r.t + r.h / 2); return Object.assign(r, { n: n + i, free: !!x && (e.contains(x) || x.contains(e)) }); });
  const fig = c => { const h = document.querySelector('.gl-f.' + c), r = box(h.querySelector('canvas.ink-hero')), z = GameArt.zones(h).galva; return { l: r.l, r: r.r, head: r.t + (z[1] - z[3]) * r.h, feet: r.t + r.h * .95 }; };
  return { W: innerWidth, wide: document.documentElement.scrollWidth - innerWidth, my: fig('my'), op: fig('op'), say: q('say', '.kv-say'), gear: q('my gear ', '.kg.my .kg-b').concat(q('op gear ', '.kg.op .kg-b')), pet: q('pet chip ', '.kp'), card: q('card', '.kg-c'), name: q('body name ', '.kz.on > b'),
    ctl: [...q('clock', '.gl-t'), ...q('top button ', '.gl-top .gl-i'), ...q('lives ', '.gl-s'), ...q('choice ', '[data-att],[data-def]'), ...q('kiai', '[data-ki]'), ...q('go', '[data-go]'), ...q('fight log', '.kv-log > summary'), ...q('idea', '.fb-fab')], box: (({ t, b }) => ({ t, b }))(box(document.querySelector('.dl-game'))) };
});
const cross = (A, B) => A.flatMap(a => B.filter(b => a.n !== b.n && a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1).map(b => a.n + ' x ' + b.n));
const outside = (A, q) => A.filter(a => a.l < -.5 || a.r > q.W + .5 || a.t < q.box.t - .5 || a.b > q.box.b + .5).map(a => a.n + ' off screen');
/** Kas dabar saugoma: eilutės viduryje, žiedai ant kūno su vardais, nuspaustas mygtukas, sakinys */
const guard = p => p.evaluate(() => { const on = s => [...document.querySelectorAll(s)], cv = document.querySelector('.gl-f.my canvas.ink-hero').getBoundingClientRect();
  return { rows: on('.kv-z.on').map(e => e.dataset.z), body: on('.kz.on').filter(e => +getComputedStyle(e).opacity > .9).map(e => e.dataset.z), names: on('.kz.on > b').map(e => e.textContent), y: Object.fromEntries(on('.kz.on').map(e => { const r = e.getBoundingClientRect(); return [e.dataset.z, +((r.top + r.height / 2 - cv.top) / cv.height).toFixed(2)]; })), foe: on('.gl-f.op .kz').length, pressed: on('[data-def][aria-pressed="true"]').map(e => e.dataset.def), say: document.querySelector('.kv-say').textContent.replace(/\s+/g, ' ').trim() }; });
/** Užrašo kiekvieną ekrane pasirodžiusią gyvūnėlio pagalbą (HELP) ir ar visi kovos užrašai telpa ekrane ir neužgula daiktų bei gyvūnėlių ženklų (LAP) */
const watch = p => p.evaluate(() => { window.HELP = []; window.LAP = []; new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => {
  if (!n.classList || !n.classList.contains('gl-lb') || n.classList.contains('em')) return; const say = (n.closest('.gl-f').classList.contains('my') ? 'my ' : 'op ') + n.textContent.trim(); if (n.classList.contains('pet')) HELP.push(say);
  setTimeout(() => { const r = n.getBoundingClientRect(); if (!r.width) return; if (r.left < 0 || r.right > innerWidth) LAP.push(say + ' off screen ' + Math.round(r.left) + '-' + Math.round(r.right));
    document.querySelectorAll('.kg-b, .kp').forEach(b => { const q = b.getBoundingClientRect(); if (+getComputedStyle(b.parentNode).opacity > .5 && r.left < q.right - 1 && r.right > q.left + 1 && r.top < q.bottom - 1 && r.bottom > q.top + 1) LAP.push(say + ' x ' + b.dataset.kg + ' ' + Math.round(q.bottom - r.top)); }); }, 230);
}))).observe(document.querySelector('.dl-game'), { childList: true, subtree: true }); });
const shown = p => p.evaluate(() => Object.fromEntries(['my', 'op'].map(c => [c, { hp: +document.querySelector('.gl-s.' + c + ' .hv b').textContent, used: !!document.querySelector('.kf.' + c + ' .kp.used'), chip: (document.querySelector('.kf.' + c) || { innerText: '' }).innerText.replace(/\s+/g, ' ').trim() }])));
const still = (p, turn) => p.waitForFunction(n => { const g = document.querySelector('.dl-game'); return !g.classList.contains('busy') && (g.classList.contains('fin') || parseInt(document.querySelector('.gl-mid').textContent.match(/\d+/)) >= n); }, turn, { timeout: 25_000 });

test.beforeAll(() => { gameStyle('tusas'); sql("INSERT INTO site_settings (name, value) VALUES ('game_access', 'all') ON DUPLICATE KEY UPDATE value = 'all'"); });

test('The rules of a pet\'s help: once, equal, in order, old fights untouched', () => {
  const list = JSON.parse(execFileSync('php', [path.join(__dirname, '..', 'setup', 'gyvuneliu-pagalba.php')]).toString().split(/\r?\n/).pop());
  console.log(list.filter(q => /% won/.test(q[0])).map(q => q[0].split(',')[0]).join(' | '));   // pusiausvyra - į docs/dojo-progresija.md
  check('all rules were really tried', list.length >= 35, String(list.length)); list.forEach(([name, good, got]) => check(name, good, got));
});

test('From a small phone to a large monitor: items above the fighter, the pet\'s help below, nothing is covered', async ({ browser }) => {
  test.setTimeout(180_000); const p = await enter(browser, ADMIN, 1440, 900, { wear: WEAR, pet: 'dragonling' }); await fight(p, 'normal', PLAIN); const bad = [];
  await press(p, '[data-att="barai"]'); await press(p, '[data-def="galva"]'); await press(p, '[data-go]'); await still(p, 2);   // antras ėjimas: viršuje jau yra ir „Kovos eiga“
  for (const [w, h] of [[360, 740], [375, 667], [375, 812], [414, 896], [600, 960], [768, 1024], [812, 1080], [1024, 768], [1280, 720], [1440, 900], [1920, 1080], [2560, 1440]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(700); await p.evaluate(() => { document.querySelector('[data-att="gyaku"]').click(); document.querySelector('[data-def="kojos"]').click(); }); await p.waitForTimeout(350);
    const q = await look(p), mine = [...q.gear, ...q.pet], say = (a, t) => { if (a.length) bad.push([w + 'x' + h, t, ...a.slice(0, 4)].join(' | ')); };
    say(cross(mine, [...q.ctl, ...q.say, ...mine]), 'overlaps'); say(cross(q.name, [...q.ctl, ...q.say, ...q.pet]), 'a name on the body covers something'); say(outside([...mine, ...q.ctl, ...q.name], q), 'outside'); say(mine.concat(q.ctl).filter(b => !b.free).map(b => b.n), 'lies under something');
    if (q.gear.length !== 8 || q.pet.length !== 2 || q.name.length !== 2) say([q.gear.length, q.pet.length, q.name.length], 'not 8 items, 2 pets, 2 names'); say(mine.filter(b => b.w < 43.5 || b.h < 43.5).map(b => b.n + ' ' + b.w + 'x' + b.h), 'smaller than 44 px'); if (q.wide > 0) say([q.wide], 'sideways scroll'); if (q.say[0].h > 52 * (w >= 1900 && h >= 1000 ? 1.25 : 1)) say([Math.round(q.say[0].h)], 'the sentence is broken in two lines');
    for (const [c, g, x] of [['my', q.gear.slice(0, 4), q.pet[0]], ['op', q.gear.slice(4), q.pet[1]]]) { const f = q[c]; if (g.some(b => b.b > f.head + 2)) say([Math.round(Math.max(...g.map(b => b.b))), Math.round(f.head)], c + ' items on the head'); if (g.some(b => b.r < f.l - 60 || b.l > f.r + 60 || (c === 'my' ? b.r > w / 2 : b.l < w / 2))) say(['x'], c + ' items not above their own fighter'); if (x && x.t < f.feet - 3) say([Math.round(x.t), Math.round(f.feet)], c + ' pet chip above the feet'); }
    for (const s of ['.kg.my [data-kg="raistis"]', '.kg.my [data-kg="amuletas"]', '.kg.op [data-kg="ginklas"]', '.kf.my .kp', '.kf.op .kp']) { await p.evaluate(s => document.querySelector(s).click(), s); const k = await look(p); if (k.card.length !== 1) say([k.card.length], s + ': not one card'); say(cross(k.card, [...k.ctl, ...k.say, ...k.gear, ...k.pet]), s + ': its card covers'); say(outside(k.card, k), s); say(k.ctl.filter(b => !b.free).map(b => b.n), s + ': its card lies on'); }
    await p.keyboard.press('Escape'); if ([812, 1024, 1280, 1440, 2560].includes(w)) await snap(p, 'dydis_' + w);
  }
  check('12 sizes, all in place', !bad.length, '\n' + bad.join('\n')); await p.setViewportSize({ width: 812, height: 375 }); await p.waitForTimeout(500); check('a phone on its side asks to be turned', await p.locator('.gl-turn').isVisible()); await away(p);
});

test('Mouse and keyboard: cards by pointing, through the gap, by focus, pinned and closed; only the two protected places glow', async ({ browser }) => {
  test.setTimeout(150_000); const p = await enter(browser, ADMIN, 1440, 900, { wear: WEAR, pet: 'dragonling' }), id = await fight(p), s = (await state(p, id)).sides, mine = k => `.kg.my [data-kg="${k}"]`;
  check('four places in this order, keys as in the inventory', await p.evaluate(() => [...document.querySelectorAll('.kg.my .kg-b')].map(b => b.dataset.kg).join()) === GEAR.join() && ids(await p.evaluate(() => Object.keys(DL.C.slots))) === ids(GEAR)); await snap(p, 'ramu_1440');
  const at = async q => { const b = await p.locator(q).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2, b]; }, name = k => p.evaluate(k => DL.C.items[k][2], k);

  // Užvedus: ką duoda (tikri šios kovos skaičiai), per tarpą kortelė nedingsta, nuėjus - dingsta
  const [x, y, b] = await at(mine('raistis')); await p.mouse.move(x, y, { steps: 4 }); await p.waitForSelector('.kg-c'); let c = await card(p); check('a worn item: its name, what it gives and the true total', c.includes(await name('i_raistis_zeme')) && /\+17 %/.test(c) && c.includes('iš viso ' + s.a.pow.counter + ' %') && s.a.pow.counter === 27, c); await snap(p, 'daiktas_1440');
  await p.mouse.move(x, b.y + b.height + 4); await p.waitForTimeout(200); check('in the gap it stays', await card(p) === c); const k = await p.locator('.kg-c').boundingBox(); await p.mouse.move(x, k.y + k.height / 2, { steps: 3 }); await p.waitForTimeout(650); check('on the card it stays', await card(p) === c);
  // Laikas matuojamas pačiame puslapyje (pelė išėjo → kortelė dingo), ne Playwright laukimu: užimtame CI jis vėluoja. Taškas patikrinamas - tikrai šalia, ne ant kito ženklo
  const off = await p.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e && !e.closest('.kg-c, .kg-b, .kp, button, a, input, summary, [data-att], [data-def]') ? '' : (e ? e.className || e.tagName : 'nothing'); }, [700, k.y + 40]); check('the point beside is really free', off === '', off);
  await p.evaluate(() => { const txt = () => { const c = document.querySelector('.kg-c'); return c ? c.innerText.trim() : ''; }; window.CG = { left: 0, gone: 0 };
    addEventListener('pointermove', e => { if (!CG.left && !e.target.closest('.kg-c, .kg-b')) CG.left = performance.now(); }, true);
    new MutationObserver(() => { if (CG.left && !CG.gone && !txt()) CG.gone = performance.now(); }).observe(document.body, { childList: true, subtree: true, attributes: true, characterData: true }); });
  await p.mouse.move(700, k.y + 40); await p.waitForTimeout(570); const cg = await p.evaluate(() => CG);
  check('not gone at once', cg.left > 0 && (!cg.gone || cg.gone - cg.left >= 120), JSON.stringify(cg)); check('gone after 0.3 s', await card(p) === '');
  await p.mouse.move(x, y, { steps: 3 }); await p.waitForSelector('.kg-c'); const [x2, y2] = await at(mine('kimono')); await p.mouse.move(x2, y2, { steps: 3 }); await p.waitForTimeout(80); c = await card(p); check('the next place at once; an empty one says it gives nothing', /Kimono/.test(c) && /Tuščia, todėl nieko neduoda/.test(c), c); await snap(p, 'tuscia_1440');
  const [x3, y3] = await at('.kg.op .on'); await p.mouse.move(x3, y3, { steps: 3 }); await p.waitForTimeout(150); const foe = await p.evaluate(() => document.querySelector('.kg.op .on').dataset.kg); check('the opponent\'s item too', (await card(p)).includes(await name(s.b.on.find(i => i.includes('_' + foe + '_')))), await card(p));
  const [x4, y4] = await at('.kf.my .kp'); await p.mouse.move(x4, y4, { steps: 3 }); await p.waitForTimeout(450); c = await card(p); check('the pet: what it does, how much, once', /Smūgis \+3/.test(c) && /Pirmas tikslus smūgis/.test(c) && /vieną kartą per kovą/.test(c), c); await snap(p, 'gyvunelis_1440'); await p.mouse.move(700, 240); await p.waitForTimeout(450);

  // Paspaudus prisega; antras paspaudimas, paspaudimas šalia ir Esc uždaro, o kova lieka
  await p.mouse.click(x, y); await p.mouse.move(700, 240); await p.waitForTimeout(700); check('a click pins it', /\+17 %/.test(await card(p))); const t0 = await p.locator('.gl-t b').textContent(); await p.waitForTimeout(1600); check('against the computer the clock waits while you read', await p.locator('.gl-t b').textContent() === t0); await p.mouse.click(x, y); await p.waitForTimeout(60); check('a second click closes it', await card(p) === '');
  await p.mouse.click(x, y); await p.mouse.click(700, 240); check('a click beside closes it', await card(p) === ''); await p.mouse.click(x, y); await p.locator('[data-att="gyaku"]').click(); check('a choice closes it and still counts', await card(p) === '' && await p.getAttribute('[data-att="gyaku"]', 'aria-pressed') === 'true');
  await p.mouse.click(x, y); await p.keyboard.press('Escape'); const alive = () => p.evaluate(() => !document.querySelector('.dl-game').hidden && document.querySelector('.gl-ask').hidden && !!document.querySelector('.kv')); check('Escape closes only the card', await card(p) === '' && await alive());
  await p.mouse.move(700, 240); await p.focus(mine('raistis')); await p.keyboard.press('Tab'); await p.waitForTimeout(60); check('Tab: the focused place shows its card', /Kimono/.test(await card(p)) && await p.evaluate(() => document.activeElement.dataset.kg + document.activeElement.getAttribute('aria-expanded')) === 'kimonotrue', await card(p));
  await p.keyboard.press('Shift+Tab'); await p.waitForTimeout(60); check('Shift+Tab: the one before', /\+17 %/.test(await card(p))); await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); check('Enter pins, Escape closes, focus stays', await card(p) === '' && await p.evaluate(() => document.activeElement.dataset.kg) === 'raistis' && await alive()); await p.evaluate(() => document.activeElement.blur());
  const h = await at('.gl-f.my .gl-h'); await p.mouse.move(h[0], h[1] - 40, { steps: 6 }); await p.waitForSelector('.dl-info-w'); check('pointing at the fighter shows everything together, one card at a time', /Smūgis \+3/.test(await p.locator('.dl-info-w').innerText()) && await card(p) === ''); await p.mouse.move(700, 240); await p.waitForTimeout(200);

  // Blokas: tik pasirinkta pora, ir tik savo kūne
  check('the game itself says which places a block covers', JSON.stringify(await p.evaluate(() => DL.G.fight.def)) === JSON.stringify(PAIRS)); const Z = await p.evaluate(() => DL.G.fight.zones); let g = await guard(p); check('nothing glows before a choice', !g.rows.length && !g.body.length && g.foe === 0, JSON.stringify(g));
  for (const [d, z] of Object.entries(PAIRS)) {
    await p.locator(`[data-def="${d}"]`).click(); await p.waitForTimeout(260); g = await guard(p); check(`block ${d}: exactly ${z.join(' and ')}`, ids(g.rows) === ids(z) && ids(g.body) === ids(z) && g.pressed.join() === d && ids(g.names) === ids(z.map(q => Z[q])), JSON.stringify(g)); check(`block ${d}: said in words`, g.say.includes('Saugoma') && z.every(q => g.say.toLowerCase().includes(Z[q].toLowerCase())), g.say);
    const order = Object.keys(Z).filter(q => z.includes(q)).map(q => g.y[q]); check(`block ${d}: on the right parts of the body`, order[0] < order[1] && (!('galva' in g.y) || g.y.galva < .42) && (!('kojos' in g.y) || g.y.kojos > .6), JSON.stringify(g.y)); await snap(p, 'blokas_' + d + '_1440');
  }
  await away(p);
});

test('Phone, a real finger: tap opens, tap closes, everything stays reachable', async ({ browser }) => {
  test.setTimeout(150_000); const p = await enter(browser, ADMIN, 375, 812, { wear: WEAR, pet: 'axolotl', finger: true }); await fight(p); const free = async () => { const q = await look(p), c = q.card[0], on = q.gear.concat(q.pet).some(b => c.b > b.t - 4 && c.t < b.t); return [...cross(q.card, [...q.ctl, ...q.say, ...q.gear, ...q.pet]), ...outside(q.card, q), ...q.ctl.filter(b => !b.free).map(b => b.n + ' is covered'), ...(on ? ['it does not stand above its sign: ' + Math.round(c.b)] : [])]; }; await snap(p, 'ramu_375');
  for (const [s, want, n] of [['.kg.my [data-kg="raistis"]', /\+17 %.*iš viso 27 %/, 'daiktas'], ['.kg.my [data-kg="amuletas"]', /Medalionas.*nieko neduoda/, 'tuscia'], ['.kg.my [data-kg="ginklas"]', /\+2/, ''], ['.kf.my .kp', /Gyvybės \+3.*vieną kartą/, 'gyvunelis'], ['.kf.op .kp', /Žala −3/, 'jo_gyvunelis'], ['.kg.op .on', /./, 'jo_daiktas']]) {
    await press(p, s + (s.endsWith('.on') ? ' >> nth=0' : '')); const c = await card(p), f = await free(); check(s + ': a tap shows it', want.test(c), c); check(s + ': it covers no clock and no button', !f.length, f.join()); if (n) await snap(p, n + '_375');
  }
  const one = '.kg.my [data-kg="raistis"]'; await press(p, one); await p.waitForTimeout(700); check('it stays without a finger on it', /\+17 %/.test(await card(p))); await press(p, one); check('a second tap closes it', await card(p) === ''); await press(p, one); const k = await p.locator('.kg-c').boundingBox(); await p.touchscreen.tap(k.x + k.width / 2, k.y + k.height / 2); await p.waitForTimeout(80); check('a tap on the card itself keeps it', /\+17 %/.test(await card(p))); // šalia: tarp gyvūnėlių, o jei ten kas nors stovi - pirmas laisvas taškas kovos lange (be mygtukų, ženklų ir kortelės), patikrintas elementFromPoint
  const free2 = await p.evaluate(() => { const bad = e => !e || !!e.closest('.kg-c, .kg-b, .kp, button, a, input, summary, [data-att], [data-def], [data-go], [data-ki], .gl-top, .gl-s, .gl-t, .gl-h, canvas.ink-hero, .gl-p');
    const kp = [...document.querySelectorAll('.kf .kp')].map(e => e.getBoundingClientRect()), g = document.querySelector('.dl-game').getBoundingClientRect(), try1 = kp.length === 2 ? [[(kp[0].right + kp[1].left) / 2, (kp[0].top + kp[0].bottom) / 2]] : [];
    for (let y = g.top + g.height * .35; y < g.bottom - 10; y += 12) for (let x = g.left + 20; x < g.right - 20; x += 12) try1.push([x, y]);
    const at = try1.find(([x, y]) => !bad(document.elementFromPoint(x, y))); return at ? at.map(Math.round) : null; });
  check('a free place beside the card was found', !!free2, String(free2)); await p.touchscreen.tap(free2[0], free2[1]); await p.waitForTimeout(80); check('a tap beside closes it', await card(p) === '', String(free2));
  await press(p, one); await press(p, '[data-def="kojos"]'); await p.waitForTimeout(300); const Z = await p.evaluate(() => DL.G.fight.zones); let g = await guard(p); check('a choice closes the card; legs and head glow, nothing else', await card(p) === '' && ids(g.rows) === ids(PAIRS.kojos) && ids(g.body) === ids(PAIRS.kojos) && ids(g.names) === ids([Z.kojos, Z.galva]) && g.pressed.join() === 'kojos', JSON.stringify(g)); await press(p, '[data-att="barai"]'); await snap(p, 'blokas_kojos_375');
  for (const d of ['pilvas', 'galva', 'krutine']) { await press(p, `[data-def="${d}"]`); await p.waitForTimeout(260); g = await guard(p); check(`block ${d}: only its two places`, ids(g.body) === ids(PAIRS[d]) && ids(g.rows) === ids(PAIRS[d]), JSON.stringify(g)); } await snap(p, 'blokas_krutine_375');
  await press(p, '[data-go]'); await p.waitForFunction(() => document.querySelector('.dl-game').classList.contains('busy')); await p.waitForTimeout(250); check('while a turn is shown no body glows and the items step aside', await p.evaluate(() => [...document.querySelectorAll('.kz, .kg')].every(e => +getComputedStyle(e).opacity < .1))); await still(p, 2); g = await guard(p); check('a new turn starts clean', !g.rows.length && !g.body.length && !g.pressed.length, JSON.stringify(g)); await p.waitForTimeout(300); await snap(p, 'po_ejimo_375');
  await p.setViewportSize({ width: 375, height: 667 }); await p.waitForTimeout(600); await press(p, '[data-def="kojos"]'); await p.waitForTimeout(300); await snap(p, 'zemas_375x667'); await away(p);
});

for (const [name, w, h, pet, finger] of [['1440', 1440, 900, 'dragonling', false], ['375', 375, 812, 'axolotl', true]]) {
  test(`A whole fight against the computer: each pet helps once and the screen agrees with the server (${name})`, async ({ browser }) => {
    test.setTimeout(200_000); const p = await enter(browser, ADMIN, w, h, { pet, finger }), id = await fight(p, finger ? 'easy' : 'normal', PLAIN), bad = [], all = []; await watch(p); let s = await state(p, id), later = 0;
    check('at the start both still can help', !s.pets.a.at && !s.pets.b.at && !(await shown(p)).my.used && !(await shown(p)).op.used, JSON.stringify(await shown(p)));
    const shot = p.waitForSelector('.gl-lb.pet', { timeout: 120_000 }).then(() => p.waitForTimeout(260)).then(() => snap(p, 'padeda_' + name)).catch(() => 0);
    for (let n = 1; n <= 12 && later < 2; n++) {
      const was = s; await press(p, '[data-att="' + ['gyaku', 'kizami', 'barai', 'maegeri'][n % 4] + '"]'); await press(p, '[data-def="' + Object.keys(PAIRS)[n % 4] + '"]'); await press(p, '[data-go]'); await still(p, n + 1); s = await state(p, id); const l = s.last, v = await shown(p); all.push(...l.pet.map(q => q.s + ' ' + q.k + ' ' + q.v)); if (was.pets.a.at && was.pets.b.at && (l.blow.a || l.blow.b)) later++;
      if (v.my.hp !== s.hp.a || v.op.hp !== s.hp.b || v.my.used !== !!s.pets.a.at || v.op.used !== !!s.pets.b.at) bad.push([n, v, s.hp, s.pets]); if (was.pets.a.at && was.pets.b.at && (l.pet.length || ['a', 'b'].some(q => l.blow[q] && (l.blow[q] < (l[q].ki ? 30 : 20) || l.blow[q] > (l[q].ki ? 39 : 26))))) bad.push([n, 'helped again', l]);   // Kiai - pusantro karto stipresnis
      if (all.length === 2 && !later && !bad.shot) { bad.shot = 1; await snap(p, 'padejo_' + name); }
    }
    await shot; const help = await p.evaluate(() => HELP); check('both helped, each exactly once, 3 lives each', all.length === 2 && new Set(all.map(q => q[0])).size === 2 && all.every(q => q.endsWith(' 3')), all.join()); check('each help was shown exactly once on its own side', help.length === 2 && ids(help.map(q => q.slice(0, 2))) === 'my,op', help.join(' | ')); check('further blows were seen after it', later >= 2, String(later)); const lap = await p.evaluate(() => LAP); check('no label leaves the screen or lies on the items and pet chips', !lap.length, lap.join(' | '));
    check('lives, chips and help on the screen are those of the server, every turn', !bad.length, JSON.stringify(bad.slice(0, 3))); check('used chips say so', /Jau padėjo/.test((await shown(p)).my.chip) && /Jau padėjo/.test((await shown(p)).op.chip), JSON.stringify(await shown(p)));
    await press(p, '.kf.my .kp'); check('and the card says in which turn', new RegExp('Jau padėjo \\(' + s.pets.a.at + ' ėjimas\\)').test(await card(p)), await card(p)); await snap(p, 'po_pagalbos_' + name); await p.keyboard.press('Escape'); await away(p);
  });
}

test('Two players: the server alone decides, both see the same, nobody gets more', async ({ browser }) => {
  test.setTimeout(150_000); sql(`UPDATE game_matches SET status = 'cancelled' WHERE status IN ('invited', 'active')`); const a = await enter(browser, ADMIN, 1440, 900, { wear: WEAR, pet: 'owlet' }), b = await enter(browser, KID, 375, 812, { pet: 'pandacub' });
  const { id } = await api(a, { action: 'invite', to: await b.evaluate(() => DL.hero().id), game: 'kova' }); await api(b, { action: 'accept', id }); sql(`UPDATE game_matches SET state = ${legacy(PLAIN)} WHERE id = ${id}`); for (const p of [a, b]) { await open(p, id); await watch(p); }
  let s = await state(a, id); check('both pets are ready, equally strong', JSON.stringify(s.pets) === '{"a":{"k":"jega","v":3,"at":0},"b":{"k":"gydo","v":3,"at":0}}', JSON.stringify(s.pets)); check('each sees himself on the left', /Smūgis \+3/.test((await shown(a)).my.chip) && /Gyvybės \+3/.test((await shown(a)).op.chip) && /Gyvybės \+3/.test((await shown(b)).my.chip) && /Smūgis \+3/.test((await shown(b)).op.chip), JSON.stringify([await shown(a), await shown(b)]));
  check('with a friend empty places are filled by lent items, and the fight knows which', ids(s.sides.a.lent) === 'amuletas,kimono' && ids(s.sides.b.lent) === ids(GEAR), JSON.stringify([s.sides.a.lent, s.sides.b.lent])); const said = []; for (const [p, q] of [[a, '.kg.my [data-kg="raistis"]'], [a, '.kg.my [data-kg="kimono"]'], [a, '.kg.op [data-kg="ginklas"]'], [b, '.kg.my [data-kg="raistis"]']]) { await press(p, q); said.push(/Pasiskolinta šiai kovai/.test(await card(p))); if (p === b) await snap(b, 'pasiskolinta_375'); await p.keyboard.press('Escape'); } check('the card says which item is lent', said.join() === 'false,true,true,true', said.join());
  const hit = { att: 'kizami', def: 'pilvas', ki: 0 }, cheat = { pet: 99, pets: { a: { k: 'jega', v: 99, at: 0 } }, v: 99, at: 0 };   // abu smūgiuoja į galvą, abu dengia pilvą ir kojas - abu tikrai pataiko
  await api(a, { action: 'turn', match: id, pick: { ...hit, ...cheat, n: 1 }, pets: cheat.pets }); s = await state(b, id); check('until both have chosen nothing happens and the choice stays secret', s.turn === 1 && s.picks.a === true && !s.pets.a.at, JSON.stringify(s.picks)); await api(b, { action: 'turn', match: id, pick: { ...hit, n: 1 } }); s = await state(a, id);
  check('the strike pet adds 3, the healing pet gives back 3 at the end, in this order', JSON.stringify(s.last.pet) === '[{"s":"a","k":"jega","v":3},{"s":"b","k":"gydo","v":3}]' && s.last.blow.a >= 23 && s.last.blow.a <= 29 && s.last.blow.b >= 20 && s.last.blow.b <= 26 && s.hp.a === 300 - s.last.blow.b && s.hp.b === 303 - s.last.blow.a, JSON.stringify([s.last, s.hp]));
  await Promise.all([a, b].map(p => still(p, 2))); const A = await shown(a), B = await shown(b); check('both screens show the same lives and used pets', A.my.hp === s.hp.a && A.op.hp === s.hp.b && B.my.hp === s.hp.b && B.op.hp === s.hp.a && [A.my, A.op, B.my, B.op].every(q => q.used), JSON.stringify([A, B, s.hp]));
  check('both saw both, the strike first, healing last', (await a.evaluate(() => HELP)).join('|') === 'my Smūgis +3|op Gyvybės +3' && (await b.evaluate(() => HELP)).join('|') === 'op Smūgis +3|my Gyvybės +3', JSON.stringify([await a.evaluate(() => HELP), await b.evaluate(() => HELP)]));
  const keep = JSON.stringify([s.hp, s.pets, s.turn]); await api(a, { action: 'turn', match: id, pick: { ...hit, n: 1 } }); s = await state(a, id); check('the same turn sent again changes nothing', JSON.stringify([s.hp, s.pets, s.turn]) === keep && !s.picks.a, JSON.stringify([s.hp, s.turn, s.picks]));
  for (const p of [a, b]) await api(p, { action: 'turn', match: id, pick: { ...hit, n: 2 } }); s = await state(a, id); check('in the next turn nobody is helped', s.turn === 3 && !s.last.pet.length && [s.last.blow.a, s.last.blow.b].every(v => v >= 20 && v <= 26), JSON.stringify(s.last)); await Promise.all([a, b].map(p => still(p, 3))); check('and nothing more is shown', (await a.evaluate(() => HELP.length)) + (await b.evaluate(() => HELP.length)) === 4);
  sql(`UPDATE game_matches SET status = 'cancelled' WHERE id = ${id}`); await b.context().close(); await away(a);
});

test('A fight without pets and a fight begun before: no false promises, played to the end', async ({ browser }) => {
  test.setTimeout(150_000); const p = await enter(browser, ADMIN, 375, 812, { wear: WEAR, pet: 'owlet' }); let id = await fight(p, 'normal', PLAIN.replace('JSON_SET(state', "JSON_SET(JSON_SET(state, '$.pets', NULL, '$.sides.a.buddy', '')")); let v = await shown(p);
  check('one has no pet: both chips say it will not help', /Be gyvūnėlio Šįkart nepadės/.test(v.my.chip) && /Šįkart nepadės/.test(v.op.chip) && v.my.used && v.op.used && !/3/.test(v.my.chip + v.op.chip), JSON.stringify(v)); await press(p, '.kf.my .kp'); check('and why', /tik tada, kai jį turi abu.*Inventoriuje/.test(await card(p)), await card(p)); await snap(p, 'be_gyvunelio_375'); await p.keyboard.press('Escape');
  const play = async n => { await press(p, '[data-att="gyaku"]'); await press(p, '[data-def="galva"]'); await press(p, '[data-go]'); await still(p, n + 1); return state(p, id); };
  let s;
  for (let n = 1; n < 4; n++) {
    s = await play(n);
    // Either fighter may spend Kiai by turn three. Only exact base rolls
    // and their rounded 1.5x equivalents are possible without pet help.
    const plain = ['a', 'b'].every(side => {
      const {blow, kind} = s.last;
      if (['block', 'miss'].includes(kind[side])) return blow[side] === 0;
      const multiplier = s.last[side].ki ? 1.5 : 1;
      return kind[side] === 'hit' && [20,21,22,23,24,25,26].some(d => Math.round(d * multiplier) === blow[side]);
    });
    check(`turn ${n}: no help`, !s.last.pet.length && s.pets === null && plain, JSON.stringify(s.last));
  }
  // Kova, pradėta iki pakeitimo: nei „pets“, nei žvaigždučių vietomis
  id = await fight(p, 'normal', PLAIN.replace('JSON_SET(state', "JSON_SET(JSON_REMOVE(state, '$.pets', '$.sides.a.st', '$.sides.b.st')")); v = await shown(p); check('an older fight shows no pet help at all', v.my.chip === '' && v.op.chip === '', JSON.stringify(v)); await press(p, '.kg.my [data-kg="raistis"]'); check('its items still say what they give', /\+17 %/.test(await card(p)), await card(p)); await p.keyboard.press('Escape');
  s = await play(1); check('it goes on under its old rules', s.turn === 2 && s.pets === undefined && !s.last.pet.length, JSON.stringify(s.last)); sql(`UPDATE game_matches SET state = JSON_SET(state, '$.hp.b', 1) WHERE id = ${id}`); for (let n = 2; n < 16 && !s.end; n++) { await p.reload(); await p.waitForSelector('.kv [data-att]:not(:disabled)'); await p.waitForTimeout(600); s = await play(n); } check('and can be finished', !!s.end, JSON.stringify(s.hp)); await p.waitForSelector('.gl-end'); check('at the end no item boxes are left on the picture', await p.locator('.kg:visible').count() === 0); await away(p);
});

test('English and Russian: the new words are there and fit', async ({ browser }) => {
  test.setTimeout(200_000); const bad = [];
  for (const lang of ['en', 'ru']) for (const [w, h] of [[375, 812], [1440, 900]]) {
    const p = await enter(browser, ADMIN, w, h, { wear: WEAR, pet: 'dragonling', lang }); await fight(p); await p.locator('[data-def="kojos"]').click(); await p.locator('[data-att="gyaku"]').click(); await p.waitForTimeout(300);
    const cut = () => p.evaluate(() => [...document.querySelectorAll('.kp, .kp b, .kp small, .kz.on > b, .kg-c, .kg-c *, .kv-say')].filter(e => e.getClientRects().length && !e.closest('svg') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map(e => e.className + ' ' + e.textContent)), q = await look(p); bad.push(...cross([...q.gear, ...q.pet, ...q.name], [...q.ctl, ...q.say, ...q.pet]), ...outside([...q.pet, ...q.name, ...q.say], q), ...await cut());
    const words = [(await guard(p)).say, ...(await guard(p)).names, (await shown(p)).my.chip, (await shown(p)).op.chip]; for (const s of ['.kg.my [data-kg="raistis"]', '.kg.my [data-kg="kimono"]', '.kf.my .kp']) { await p.evaluate(s => document.querySelector(s).click(), s); words.push(await card(p)); const k = await look(p); bad.push(...cross(k.card, k.ctl), ...outside(k.card, k), ...await cut()); if (s.includes('raistis')) await snap(p, lang + '_' + w); }
    const lt = words.filter(t => !t || /[ąčęėįšųūž]/i.test(t) || lang === 'ru' && !/[а-я]/i.test(t)); if (lt.length) bad.push(lang + ' ' + w + ': ' + lt.join(' / ')); await away(p);
  }
  check('nothing is cut, covered or left in Lithuanian', !bad.length, bad.join(' | '));
});
