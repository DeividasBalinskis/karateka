// Kovos smūgiai suprantami be žodžių ir be garso: staigus šuolis, akimirka įtampos, kirtis ir aiški baigtis.
// Pataikė - liemuo bloškiamas atgal, šiltas pliūpsnis. Užblokavo - pakeltas dilbis, vėsus lankas, atšoka puolantis. Išsisuko - smūgis pro šalį.
// Tikri ėjimai prieš kompiuterį: abiem kryptimis viskas turi sutapti su serverio rezultatu, o po ėjimo - nieko nelikti. Kadrai akims (be žodžių) - .ai/shots/smugis_*.png
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');
const { login, check, noJsErrors, gameStyle } = require('./helpers');
const { noFrames } = require('./legacy-sheets');

const OUT = path.join(__dirname, '..', '..', '.ai', 'shots'), EYES = fs.existsSync(OUT);
const api = (p, data) => p.evaluate(d => DL.api(d), data);
const ready = p => p.waitForFunction(() => window.DL && DL.hero && DL.hero() && document.querySelector('.dl-hero canvas.ink-hero'));
const HIDE = '.gl-lb, .kv-say, .kv, .kv-foot, .kg, .kz, .gl-top, .kv-mid, .site-header, .fb{visibility:hidden !important}';   // kadrams: nei žodžių, nei gyvybių

/** Puslapio laikas, kurį galima sustabdyti ir stumti rankomis - kadras visada ta pati akimirka, kad ir koks lėtas kompiuteris. Paleistas (go) tęsiasi nuo ten, kur sustojo, niekada neina atgal */
const clock = () => { const own = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window), real = () => own() + off; let at = null, off = 0; window.FT = { real, set(v) { at = v; }, go() { if (at != null) off += Math.max(0, at - real()); at = null; } }; performance.now = () => at == null ? real() : at; window.requestAnimationFrame = f => raf(t => f(at == null ? t + off : at)); };

/** Užrašo viską, kas vyksta kovoje: judesius, ženklus, garsus, užrašus ir abiejų vietą kiekviename kadre */
const watch = () => {
  const A = GameArt, S = window.DojoSound, W = window.W8 = { ev: [], fr: [] }, who = h => { const g = h && h.closest && h.closest('.gl-f'); return g ? g.classList.contains('my') ? 'my' : 'op' : ''; };
  const wrap = (o, k, f) => { const was = o[k]; o[k] = function (...a) { const r = was.apply(this, a); f(a, r || {}); return r; }; };
  wrap(A, 'act', (a, r) => { if (who(a[0])) W.ev.push({ t: performance.now(), e: 'act', who: who(a[0]), n: a[1], res: (a[2] || {}).res || '', hit: r.hit, end: r.end }); });
  wrap(A, 'mark', a => W.ev.push({ t: performance.now(), e: 'mark', who: who(a[0]), k: a[2] })); wrap(S, 'play', a => W.ev.push({ t: performance.now(), e: 'snd', n: a[0] }));
  // Kontakto akimirka - kai žaidimas sulygina smūgį (A.land, game-dvikovos.js blow()): tą pačią akimirką ženklas, garsas ir užrašas. Laikmatis lėtame kompiuteryje suveikia vėliau nei planas (b.t + hit)
  wrap(A, 'land', a => W.ev.push({ t: performance.now(), e: 'land', who: who(a[0]) }));
  new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => { if (n.classList && n.classList.contains('gl-lb')) W.ev.push({ t: performance.now(), e: 'tag', who: who(n), k: n.className }); }))).observe(document.querySelector('.dl-game'), { childList: true, subtree: true });
  const H = ['my', 'op'].map(c => document.querySelector('.gl-f.' + c + ' canvas.ink-hero')); W.size = H[0].getBoundingClientRect().width;
  (function f() { W.fr.push([performance.now(), H[0]._tx || 0, H[1]._tx || 0]); if (W.fr.length > 4000) W.fr.splice(0, 2000); requestAnimationFrame(f); })();
};
const still = p => p.evaluate(() => { const H = [...document.querySelectorAll('.gl-f canvas.ink-hero')]; return { act: H.map(c => c._act ? c._act.n : ''), mark: H.map(c => c._mark ? c._mark.k : ''), x: H.map(c => Math.abs(c._tx || 0)), tags: document.querySelectorAll('.gl-lb:not(.em)').length }; });
/** Ramybė po ėjimo: nei judesio, nei ženklo, nei užrašo, abu lygiai savo vietoje. Laukiama, kol tai įvyksta puslapyje, o ne spėjama, kiek truks; null - viskas gerai, kitaip - kas liko */
const rest = p => p.waitForFunction(() => { const H = [...document.querySelectorAll('.gl-f canvas.ink-hero')]; return H.length === 2 && H.every(c => !c._act && !c._mark && !c._tx) && !document.querySelector('.gl-lb:not(.em)'); }, null, { timeout: 5_000 }).then(() => null, () => still(p));
const idle = p => p.waitForFunction(() => { const g = document.querySelector('.dl-game'); return g && !g.classList.contains('busy') && (g.classList.contains('fin') || document.querySelector('[data-att]:not(:disabled)')); }, null, { timeout: 20_000 });   // ir paskutinis ėjimas parodomas iki galo

async function fight(browser, w, h, o = {}) {
  const p = await login(browser, 'info@karateka.lt', w, h); if (o.still) await p.emulateMedia({ reducedMotion: 'reduce' }); await p.addInitScript(clock);
  await p.goto('dojo.php'); await ready(p); await p.waitForTimeout(700); if (await p.locator('.dl-skip').isVisible()) await p.click('.dl-skip');
  for (const t of ['kova', 'keturi', 'kortos2', 'dojo']) await api(p, { action: 'gt', data: { tut: t } });
  // Šuolio ir atmetimo matai - senam judesiui. Šiame puslapyje kadrų grotuvai išjungti (noFrames: be kadrų ir be K25 grotuvo), todėl abu kovotojai - koks bebūtų priešininkas
  // ir net kai kadrus turės visi - juda senu būdu. Kadrų kovotojų kova (vietoje) - 07zzl
  await noFrames(p);
  await api(p, { action: 'test', all_items: 1 }); await api(p, { action: 'test', try: o.hero || 'shark', belt: 4 }); await api(p, { action: 'gt', data: { buddy: 'dragonling' } });
  // This suite times exactly one blow on each side. Dual attacks have their own v3 test.
  await api(p, { action: 'gt', data: { gear: { sq: 'kaire', k: '' } } });
  await api(p, { action: 'gt', data: { gear: { sq: 'desine', k: 's_pagalys' } } });
  expect(await p.evaluate(() => DL.hero().gt.gear.style)).toBe('one');
  const set = () => p.evaluate(() => { document.body.dataset.theme = 'winter'; document.body.classList.remove('theme-dark'); });
  const go = async () => { await p.goto('dojo.php'); await ready(p); await set(); await p.waitForTimeout(900); await p.evaluate(() => DL.start('kova', 'easy')); await p.waitForSelector('.kv [data-att], .kv-c [data-att]'); await set(); await p.waitForTimeout(1500);
    // abu tikrai senu būdu: katalogas be kadrų ir K25, jokio grotuvo, jokios kadrų drobės (kitaip šuolio matai matuotų ne tai)
    const who = await p.evaluate(() => ({ off: !Object.keys(GAME.catalog.cels || {}).length && !GAME.catalog.k25, sides: ['my', 'op'].map(c => { const g = document.querySelector('.gl-f.' + c), q = g.querySelector('canvas.ink-hero'); return [q.dataset.ink, GameArt.k25(q) || !!GameArt.cel(q) || !!g.querySelector('canvas.ink-cel, canvas.ink-k25')]; }) }));
    expect(who.off && who.sides.every(w => !w[1]), 'old movement path on both sides (frame players off): ' + JSON.stringify(who)).toBe(true); await p.evaluate(watch); };
  return { p, set, go, id: () => +new URL(p.url()).searchParams.get('m') };
}
const turn = async (p, i) => { const A = await p.locator('[data-att]').count(), D = await p.locator('[data-def]').count(); await p.locator('[data-att]').nth(i % A).click(); await p.locator('[data-def]').nth((i * 2 + (i >> 2)) % D).click(); await p.locator('[data-go]').click(); };

for (const [name, w, h] of [['1440', 1440, 900], ['375', 375, 812]]) {
  test(`every blow shows its real result, both ways (${name})`, async ({ browser }) => {
    test.setTimeout(300_000);
    const { p, go, set, id } = await fight(browser, w, h);
    if (EYES) { await p.goto('dojo.php'); await ready(p); await set(); await p.waitForTimeout(2600); await p.evaluate(() => { const c = document.querySelector('.dl-hero canvas.ink-hero'); c._walk = c._act = null; c._next = 1e12; }); await p.waitForTimeout(600); await p.screenshot({ path: path.join(OUT, 'namai_vejas_' + name + '.png') }); }
    const foot = await p.evaluate(async () => { await new Promise(r => setTimeout(r, 400)); const c = document.querySelector('.dl-hero canvas.ink-hero'), r = c.getBoundingClientRect(); return innerWidth - (r.left - (c._tx || 0) + GameArt.toe(c) * r.width); });
    check('at home the right foot keeps 10 px to the edge', foot >= 9.5, foot.toFixed(1));
    await go(); const seen = {}, bad = [], long = [], list = []; let exact = 0, rough = 0, top = 0;   // rough - lėtas kompiuteris: kadrai per reti milisekundėms matuoti, tada tikrinama tik baigtis
    const edge = await p.evaluate(() => ['my', 'op'].map(c => { const q = document.querySelector('.gl-f.' + c + ' canvas.ink-hero'), r = q.getBoundingClientRect(), e = GameArt.heel(q) * r.width; return +(c === 'my' ? r.left + e : innerWidth - (r.right - e)).toFixed(1); }));
    if (w < 600) check('in the fight both outer feet keep 10 px to the edge', edge.every(v => v >= 9), JSON.stringify(edge));
    for (let i = 0; i < 26; i++) {
      await p.evaluate(() => { W8.ev.length = 0; W8.fr.length = 0; }); const t0 = Date.now(); await turn(p, i); await p.waitForFunction(() => W8.ev.some(e => e.e === 'act'), null, { timeout: 15_000 }); const t1 = Date.now(); await idle(p); const ms = Date.now() - t1;
      const d = await api(p, { match: id() }), m = d.match, l = m.state.last, me = m.side || 'a', W = await p.evaluate(() => ({ ev: W8.ev, fr: W8.fr, size: W8.size }));
      const gapIn = (a, z) => W.fr.reduce((g, f, j) => j && f[0] > a && W.fr[j - 1][0] < z ? Math.max(g, f[0] - W.fr[j - 1][0]) : g, 0) || 999; top = Math.max(top, ms); if (ms > (gapIn(W.ev[0].t, 1e12) <= 40 ? 4700 : 6500)) long.push([i, ms]);
      const blows = W.ev.filter(e => e.e === 'act' && ['punch', 'mawashi', 'yoko', 'sweep'].includes(e.n)), want = [['my', l.kind[me]], ['op', l.kind[me === 'a' ? 'b' : 'a']]];
      want.forEach(([x, k], n) => {
        const b = blows[n], y = x === 'my' ? 'op' : 'my', at = (t, c) => { const f = W.fr, j = f.findIndex(q => q[0] >= t); if (j < 1) return f.length ? f[j < 0 ? f.length - 1 : 0][c] : 0; const a = f[j - 1], z = f[j]; return a[c] + (z[c] - a[c]) * (t - a[0]) / Math.max(1, z[0] - a[0]); }; if (!b || b.who !== x) return bad.push([i, x, 'no blow', blows]);
        const land = W.ev.find(e => e.e === 'land' && e.who === x && e.t >= b.t); if (!land) return bad.push([i, x, 'no contact (A.land)', b]);
        const X = x === 'my' ? 1 : 2, Y = 3 - X, C = land.t, late = Math.round(C - (b.t + b.hit)), gap = gapIn(b.t, C + 240), near = e => Math.abs(e.t - C) < Math.max(45, gap < 999 ? gap + 15 : 0), full = at(C + 8, X), part = t => full ? at(t, X) / full : 1, away = x === 'my' ? 1 : -1;
        const r = { i, x, k, late, res: b.res, launch: +part(b.t + 112).toFixed(2), gather: +(part(b.t + 248) - part(b.t + 122)).toFixed(3), after: +part(C + 215).toFixed(2), body: +(Math.max(...[60, 110, 160, 215].map(q => away * (at(C + q, Y) - at(b.t, Y)))) / W.size).toFixed(3), early: +(away * (at(C - 25, Y) - at(b.t, Y)) / W.size).toFixed(3),
          react: (W.ev.find(e => e.e === 'act' && e.who === y && e.t > b.t) || {}).n, mark: (W.ev.find(e => e.e === 'mark' && e.who === y && near(e)) || {}).k || '', snd: W.ev.filter(e => e.e === 'snd' && near(e) && e.n !== 'swing').map(e => e.n), tag: (W.ev.find(e => e.e === 'tag' && e.who === y && near(e) && !/ fx|kiai/.test(e.k)) || {}).k || '' };
        list.push(r); seen[x + ' ' + (k === 'crit' ? 'hit' : k)] = (seen[x + ' ' + (k === 'crit' ? 'hit' : k)] || 0) + 1; const hurt = k === 'hit' || k === 'crit';
        if (b.res !== k || r.react !== (hurt ? 'hit' : k === 'block' ? 'block' : 'dodge') || r.mark !== (k === 'miss' ? '' : k) || !r.snd.includes(k) || !r.tag.includes(k)) bad.push(['result', r]);
        if (b.hit !== 305 || b.end !== 785) bad.push(['plan', b]); if (late < -1) bad.push(['contact before the plan', r]); if (gap > 40) { rough++; return; } exact++;
        if (late >= 45) bad.push(['contact late on a fast computer', r]);   // greitame kompiuteryje kontaktas - pagal planą (305 ms)
        if (r.launch < .66 || r.gather > .12 || Math.abs(full) < W.size * .1 && w > 600) bad.push(['timing', r, full]);
        if (hurt && (r.after < .96 || r.body < .07 || r.early > .02) || k === 'block' && (r.after > .92 || r.body > .035) || k === 'miss' && r.body < .10) bad.push(['body', r]);
      });
      if (EYES && !seen.shot) { seen.shot = 1; await p.screenshot({ path: path.join(OUT, 'kova_vejas_' + name + '.png') }); }
      const s = m.status === 'done' ? null : await rest(p); if (s) bad.push(['left over', i, s]);
      const both = ['my', 'op'].every(x => seen[x + ' hit'] > 1 && seen[x + ' block'] > 1); if (both && (seen['my miss'] || seen['op miss'] || i > 15)) break; if (m.status === 'done') await go();
    }
    console.log(name, JSON.stringify(seen), `measured ${exact}, too few frames ${rough}, longest turn ${top} ms`); check('the milliseconds were really measured', exact >= 8 || !!process.env.CI, exact + ' / ' + rough); if (EYES) fs.writeFileSync(path.join(OUT, 'smugiai_' + name + '.json'), JSON.stringify(list, null, 0).replace(/\},/g, '},\n'));
    check('hits and blocks were seen in both directions', ['my', 'op'].every(x => seen[x + ' hit'] && seen[x + ' block']), JSON.stringify(seen));
    check('movement, body, mark, sound and label all follow the real result at the moment of contact; nothing is left over', !bad.length, JSON.stringify(bad.slice(0, 6)));
    check('a whole turn with the replay stays under 4.7 s', !long.length, JSON.stringify(long)); noJsErrors(p); await p.context().close();
  });

  test(`impatient taps and interrupted moves (${name})`, async ({ browser }) => {
    test.setTimeout(180_000); const { p, go, id } = await fight(browser, w, h, { hero: 'kangaroo' }); await go(); const bad = [];
    for (let i = 0; i < 9; i++) {   // bakstelėjus rodoma greičiau - rezultatas vis tiek tas pats
      await p.evaluate(() => { W8.ev.length = 0; }); await turn(p, i + 3); await p.waitForFunction(() => W8.ev.some(e => e.e === 'act'), null, { timeout: 15_000 }); for (let j = 0; j < 4; j++) { await p.mouse.click(w / 2, h * .42); await p.waitForTimeout([30, 90, 160, 40][(i + j) % 4]); } await idle(p);
      const m = (await api(p, { match: id() })).match, l = m.state.last, me = m.side || 'a', ev = await p.evaluate(() => W8.ev), b = ev.filter(e => e.e === 'act' && ['punch', 'mawashi', 'yoko', 'sweep'].includes(e.n));
      if (!b[0] || !b[1] || b[0].res !== l.kind[me] || b[1].res !== l.kind[me === 'a' ? 'b' : 'a']) bad.push([i, b, l.kind]);
      const marks = ev.filter(e => e.e === 'mark').map(e => e.k), want = [l.kind[me], l.kind[me === 'a' ? 'b' : 'a']].filter(k => k !== 'miss'); if (JSON.stringify(marks.slice(0, want.length)) !== JSON.stringify(want)) bad.push([i, marks, want]);
      const s = m.status === 'done' ? null : await rest(p); if (s) bad.push(['left over', i, s]); if (m.status === 'done') await go();
    }
    check('tapping to hurry never changes a result and leaves nothing behind', !bad.length, JSON.stringify(bad.slice(0, 4)));
    // Nebaigtas judesys pertraukiamas kitu: kovotojas nešokteli, senas ženklas dingsta, o praėjus 160 ms po judesio pabaigos abu stovi lygiai savo vietoje.
    // Laikas stumiamas rankomis - ta pati kova greitame ir lėtame įrenginyje: 60, 11 ir 4 kadrai per sekundę
    const r = await p.evaluate(async () => {
      const my = document.querySelector('.gl-f.my'), op = document.querySelector('.gl-f.op'), a = my.querySelector('canvas.ink-hero'), b = op.querySelector('canvas.ink-hero'), W = a.getBoundingClientRect().width, out = [];
      for (const step of [16, 90, 250]) {
        let t = performance.now(), jump = 0, last = a._tx || 0, end = 0; FT.set(t);
        const to = async z => { while (t < z) { t = Math.min(z, t + step); FT.set(t); await new Promise(requestAnimationFrame); jump = Math.max(jump, Math.abs((a._tx || 0) - last)); last = a._tx || 0; } };
        for (let i = 0; i < 6; i++) {
          const k = i % 2 ? 'block' : 'hit', g = GameArt.act(my, ['punch', 'mawashi', 'yoko'][i % 3], { to: op, res: k, hold: 250 }); GameArt.mark(op, 'krutine', k, 600, g.at); await to(t + 330);
          const y = GameArt.act(op, 'punch', { to: my, res: 'hit', hold: 250 }), z = GameArt.act(my, 'hit', { hold: 250, res: 'hit' }); end = t + Math.max(y.end, z.end) + 160; await to(t + 140);
        }
        await to(end);
        // ta pati užšaldyta akimirka (end) dar vienam kadrui: abu kovotojai tikrai nupiešti ties end, nepriklausomai nuo rAF eilės; laikas nepajuda
        FT.set(end); await new Promise(requestAnimationFrame); const frozen = performance.now() === end;
        out.push({ step, x: [a._tx || 0, b._tx || 0], act: [!!a._act, !!b._act], mark: [!!a._mark, !!b._mark], jump: +(jump / W).toFixed(2), frozen }); FT.go();
      }
      return out;
    });
    console.log(name, 'interrupted', JSON.stringify(r)); check('interrupted moves end exactly at home with no old marks, on a fast and on a slow computer', r.length === 3 && r.every(q => q.frozen && !q.x.some(Boolean) && !q.act.some(Boolean) && !q.mark.some(Boolean)), JSON.stringify(r));
    check('an interrupted fighter does not jump', r[0].jump < .5, JSON.stringify(r[0])); noJsErrors(p); await p.context().close();
  });

  test(`proof frames with the words covered (${name})`, async ({ browser }) => {
    test.skip(!EYES, 'only for looking'); test.setTimeout(180_000); const { p, go } = await fight(browser, w, h); await go(); await p.addStyleTag({ content: HIDE });
    const clip = await p.evaluate(() => { const r = [...document.querySelectorAll('.gl-f canvas.ink-hero')].map(c => c.getBoundingClientRect()), t = Math.max(0, r[0].top - r[0].height * .06); return { x: 0, y: Math.round(t), width: innerWidth, height: Math.round(Math.min(innerHeight, r[0].bottom + r[0].height * .05) - t) }; });
    const T = [60, 215, 330, 440, 690], rows = [['my', 'hit', 'punch', 'krutine'], ['my', 'block', 'punch', 'krutine'], ['op', 'hit', 'mawashi', 'galva'], ['op', 'block', 'mawashi', 'galva'], ['my', 'miss', 'yoko', 'pilvas']], tiles = [];
    for (const [x, k, n, z] of rows) {
      await p.evaluate(([x, k, n, z]) => { const q = c => document.querySelector('.gl-f.' + c), X = q(x), Y = q(x === 'my' ? 'op' : 'my'), A = GameArt, t0 = FT.real(), o = A.SMUGIS, L = k === 'block' ? 90 : k === 'miss' ? 110 : 0; let g = null, lead = false, land = false; FT.set(t0); [...document.querySelectorAll('.gl-f canvas.ink-hero')].forEach(c => { c._act = c._mark = null; });
        window.TO = async t => { FT.set(t0); if (!g) g = A.act(X, n, { to: Y, res: k, hold: o.hold }); if (L && !lead && t >= g.hit - L) { lead = true; FT.set(t0 + g.hit - L); A.act(Y, k === 'block' ? 'block' : 'dodge', { hold: o.hold + 40, res: k }); }
          if (!land && t >= g.hit) { land = true; FT.set(t0 + g.hit); if (!L) A.act(Y, 'hit', { hold: o.hold, res: k }); if (k !== 'miss') A.mark(Y, z, k, 660, g.at); } FT.set(t0 + t); for (let i = 0; i < 3; i++) await new Promise(r => requestAnimationFrame(r)); }; }, [x, k, n, z]);
      for (const t of T) { await p.evaluate(t => TO(t), t); tiles.push('data:image/png;base64,' + (await p.screenshot({ clip })).toString('base64')); if (t === 440) fs.writeFileSync(path.join(OUT, `smugis_${k}_${x}_${name}.png`), Buffer.from(tiles[tiles.length - 1].split(',')[1], 'base64')); }
      await p.evaluate(() => FT.go()); await p.waitForTimeout(500);
    }
    const u = await p.evaluate(async ([tiles, n, W]) => { const im = await Promise.all(tiles.map(async s => { const i = new Image(); i.src = s; await i.decode(); return i; })), S = Math.min(W, im[0].width) , H = Math.round(S * im[0].height / im[0].width), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = n * (S + 4); c.height = tiles.length / n * (H + 4); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); im.forEach((q, i) => x.drawImage(q, i % n * (S + 4), Math.floor(i / n) * (H + 4), S, H)); return c.toDataURL('image/png'); }, [tiles, T.length, w > 800 ? 400 : 375]);
    fs.writeFileSync(path.join(OUT, 'smugis_juosta_' + name + '.png'), Buffer.from(u.split(',')[1], 'base64')); expect(tiles.length).toBe(25); noJsErrors(p); await p.context().close();
  });
}

test('reduced motion: still but clearly different poses', async ({ browser }) => {
  test.setTimeout(120_000); const { p, go, id } = await fight(browser, 375, 812, { still: 1 }); await go(); const got = {}, bad = [];
  for (let i = 0; i < 14 && !(got.hit && got.block); i++) {
    await p.evaluate(() => { W8.ev.length = 0; W8.fr.length = 0; window.PIC = {}; const H = document.querySelector('.gl-f.op canvas.ink-hero'); (function f() { const a = H._act; if (a && ['hit', 'block'].includes(a.n)) { const u = performance.now() - a.t0, k = u > 60 && u < 240 ? 'a' /* ženklas jau nupieštas */ : u > 420 && u < 640 ? 'b' : ''; if (k && !PIC[a.n + k]) PIC[a.n + k] = H.toDataURL(); } if (!window.PIC.end) requestAnimationFrame(f); })(); });
    await turn(p, i); await p.waitForFunction(() => W8.ev.some(e => e.e === 'act'), null, { timeout: 15_000 }); await idle(p); const r = await p.evaluate(() => { const o = { pic: PIC, moved: Math.max(0, ...W8.fr.slice(1).map((f, i) => Math.abs(f[2] - W8.fr[i][2]))) }; PIC.end = 1; return o; }), m = (await api(p, { match: id() })).match;
    for (const n of ['hit', 'block']) if (r.pic[n + 'a'] && r.pic[n + 'b']) { got[n] = r.pic[n + 'a']; if (r.pic[n + 'a'] !== r.pic[n + 'b']) bad.push([n, 'the pose moves']); }
    if (m.status === 'done') await go();
  }
  check('both a still hit and a still block were seen', got.hit && got.block, Object.keys(got).join()); check('the poses stand still', !bad.length, JSON.stringify(bad)); check('hit and block do not look the same', got.hit !== got.block);
  if (EYES) for (const n of ['hit', 'block']) if (got[n]) fs.writeFileSync(path.join(OUT, 'smugis_ramus_' + n + '.png'), Buffer.from(got[n].split(',')[1], 'base64')); noJsErrors(p); await p.context().close();
});
