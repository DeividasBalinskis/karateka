// Vietinė Dojo peržiūra be prisijungimo (public_html/dojo-preview.html). Failas nekomituojamas, todėl kur jo nėra, šie testai praleidžiami.
// Čia pat greičiausia patikrinti ir glostymą: visi 25 kovotojai su žemu, vidutiniu ir aukštu gyvūnėliu - plaštaka turi gulėti ant jo.
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');
const { check } = require('./helpers');

const FILE = path.join(__dirname, '..', '..', 'public_html', 'dojo-preview.html'), OUT = path.join(__dirname, '..', '..', '.ai', 'shots'), EYES = fs.existsSync(OUT);
const ready = p => p.waitForFunction(() => { const l = [...document.querySelectorAll('.pf canvas')]; return l.length === 3 && l.every(c => c.width > 60 && c.width !== 200); });
const real = p => p.evaluate(() => { const px = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 150) n++; return n / (d.length / 16); }; return [...document.querySelectorAll('.ph canvas')].map(c => +px(c).toFixed(2)); });

async function open(browser, w, h) {
  const p = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage(), seen = { away: [], err: [], bad: [] }, host = new URL(test.info().project.use.baseURL).host;   // be prisijungimo: naujas svečias
  p.on('request', r => { if (/^https?:/.test(r.url()) && (new URL(r.url()).host !== host || /\.php/.test(r.url()) || r.method() !== 'GET')) seen.away.push(r.method() + ' ' + r.url()); }); p.on('pageerror', e => seen.err.push(String(e))); p.on('response', r => { if (r.status() >= 400) seen.bad.push(r.status() + ' ' + r.url()); });
  await p.goto('dojo-preview.html'); await ready(p); await p.waitForTimeout(1200); return { p, seen };
}

for (const [name, w, h] of [['1440', 1440, 900], ['375', 375, 812]]) {
  test(`the preview works for a guest: fighters change, hit, block, dodge, rest (${name})`, async ({ browser }) => {
    test.skip(!fs.existsSync(FILE), 'local file, never committed'); test.setTimeout(180_000); const { p, seen } = await open(browser, w, h);
    check('no sign-in page', /dojo-preview\.html$/.test(p.url()) && await p.locator('#v').isVisible() && !(await p.locator('input[type=password]').count()));
    check('25 fighters, 18 friends, 13 places', await p.evaluate(() => [...document.querySelectorAll('#hero option')].length === 25 && document.querySelectorAll('#pet option').length === 18 && document.querySelectorAll('#vieta option').length === 13));
    const small = await p.evaluate(() => [...document.querySelectorAll('.pz button, .pz select')].map(b => [b.textContent.trim().slice(0, 14), b.getBoundingClientRect()]).filter(([, r]) => r.width < 43.5 || r.height < 43.5).map(([t, r]) => [t, r.width, r.height])); check('every control is at least 44 px', !small.length, JSON.stringify(small));
    const box = () => p.evaluate(() => { const v = document.querySelector('#v').getBoundingClientRect(), l = [...document.querySelectorAll('.pf')].map(f => f.getBoundingClientRect()), A = GameArt, M = document.getElementById('my'), O = document.getElementById('op'); return { level: Math.abs(l[0].bottom - l[1].bottom), feet: v.top - (l[0].top + l[0].height * .95), left: l[0].left + A.heel(M) * l[0].width, right: innerWidth - (l[1].right - A.heel(O) * l[1].width), gap: (l[1].right - A.toe(O) * l[1].width) - (l[0].left + A.toe(M) * l[0].width), side: document.documentElement.scrollWidth }; });
    const bad = [], keys = await p.evaluate(() => [...document.querySelectorAll('#hero option')].map(o => o.value));
    for (const k of keys) { await p.selectOption('#hero', k); await p.waitForTimeout(60); await ready(p); await p.waitForTimeout(260); const b = await box(), r = await real(p), got = await p.evaluate(() => document.querySelector('#my canvas.ink-hero').dataset.ink); if (got !== k || r[0] < .06 || b.level > 1 || b.feet < 4 || b.left < 8 || b.right < 8 || b.gap < 2 || b.side > w) bad.push([k, got, r, b]); }
    check('all 25 are drawn, on one ground line, inside the screen and not on each other', !bad.length, JSON.stringify(bad.slice(0, 4)));
    await p.selectOption('#hero', 'shark'); await p.waitForTimeout(900); if (EYES) await p.screenshot({ path: path.join(OUT, 'perziura_' + name + '.png') });
    for (const dir of ['left', 'right']) {
      for (const [res, n] of [['hit', 'hit'], ['block', 'block'], ['miss', 'dodge']]) {
        await p.click(`[data-r="${res}"]`); await p.waitForTimeout(400); const s = await p.evaluate(() => ['my', 'op'].map(i => { const c = document.querySelector('#' + i + ' canvas.ink-hero'); return [c._act ? c._act.n : '', c._mark ? c._mark.k : '']; })); const me = dir === 'left' ? s[1] : s[0];
        check(`${dir} attacks: ${res}`, me[0] === n && me[1] === (res === 'miss' ? '' : res), JSON.stringify(s)); if (EYES && dir === 'left' && res !== 'miss') await p.screenshot({ path: path.join(OUT, 'perziura_' + res + '_' + name + '.png') }); await p.waitForTimeout(900);
      }
      await p.click('#puse');
    }
    for (let i = 0; i < 7; i++) { await p.click(`[data-r="${['hit', 'block', 'miss'][i % 3]}"]`); await p.waitForTimeout(90 + 60 * (i % 3)); } await p.waitForTimeout(1500);
    check('fast pressing leaves nothing hanging', await p.evaluate(() => [...document.querySelectorAll('.ph canvas')].every(c => !c._act && !c._mark && Math.abs(c._tx || 0) < 1.5)));
    await p.click('#poilsis'); await p.waitForTimeout(700); check('rest: both meditate', await p.evaluate(() => [...document.querySelectorAll('.ph canvas')].every(c => c._st === 'meditacija'))); await p.click('#poilsis'); await p.waitForTimeout(900); check('then sleep', await p.evaluate(() => [...document.querySelectorAll('.ph canvas')].every(c => c._st === 'miegas'))); if (EYES) await p.screenshot({ path: path.join(OUT, 'perziura_miega_' + name + '.png') }); await p.click('#poilsis');
    for (const t of ['sakura', 'volcano', 'light']) { await p.selectOption('#vieta', t); await p.waitForTimeout(900); check('place ' + t, await p.evaluate(() => document.body.dataset.theme) === t); if (EYES && t === 'sakura') await p.screenshot({ path: path.join(OUT, 'perziura_sakura_' + name + '.png') }); }
    const store = await p.evaluate(() => Object.keys(localStorage).length + Object.keys(sessionStorage).length + document.cookie.length); check('nothing is saved, no other address is asked, no errors', !store && !seen.away.length && !seen.err.length && !seen.bad.length, JSON.stringify([store, seen])); await p.context().close();
  });
}

test('the hand of every fighter lies on a low, a middle and a high friend', async ({ browser }) => {
  test.skip(!fs.existsSync(FILE), 'local file, never committed'); test.setTimeout(400_000); const { p, seen } = await open(browser, 1440, 900), keys = await p.evaluate(() => [...document.querySelectorAll('#hero option')].map(o => o.value)), bad = [], log = {}, tiles = [];
  for (const k of keys) for (const q of ['turtle', 'foxcub', 'jellyfish']) {
    await p.evaluate(([k, q]) => { const set = (i, v) => { const e = document.getElementById(i); e.value = v; e.dispatchEvent(new Event('change')); }; set('hero', k); set('pet', q); }, [k, q]); await ready(p); await p.waitForTimeout(420);
    const g = await p.evaluate(async () => {
      const M = document.getElementById('my'), h = M.querySelector('canvas.ink-hero'), q = M.querySelector('.pp canvas'), raf = () => new Promise(r => requestAnimationFrame(r)); for (let i = 0; i < 60 && !h._pat; i++) { GameArt.pat(M, M.querySelector('.pp')); await raf(); } if (!h._pat) return null; h._hearts = null;
      const P = h._pat, at = P.at[0] + 950 * .60, d = performance.now() - P.t0; P.t0 -= at - d; P.s = P.t0; if (q._act) q._act.t0 -= at - d; for (let i = 0; i < 5; i++) { P.t0 = performance.now() - at; P.s = P.t0; await raf(); }   // iškart į antrą trečdalį pirmo perbraukimo
      const read = (cv, want) => { const r = cv.getBoundingClientRect(), n = cv.width, d = cv.getContext('2d').getImageData(0, 0, n, n).data, flip = getComputedStyle(cv).transform.indexOf('matrix(-1') === 0; return want(d, n, (x, y) => [flip ? r.right - x / n * r.width : r.left + x / n * r.width, r.top + y / n * r.height]); };
      const hand = read(h, (d, n, at) => { for (let x = 0; x < n; x++) { let ys = 0, c = 0; for (let y = Math.round(n * .2); y < n * .90; y++) if (d[(y * n + x) * 4 + 3] > 150) { ys += y; c++; } if (c > 2) return at(x, ys / c); } return null; }), gap = hand && read(q, (d, n, at) => { let b = 1e9; for (let y = 0; y < n * .93; y += 2) for (let x = 0; x < n; x += 2) if (d[(y * n + x) * 4 + 3] > 150) { const a = at(x, y); b = Math.min(b, Math.hypot(a[0] - hand[0], a[1] - hand[1])); } return b; });
      const a = h.getBoundingClientRect(), b = q.getBoundingClientRect(), n = 260, c = document.createElement('canvas'), x = c.getContext('2d'), s = n / (a.width * 1.35), L = Math.min(a.left, b.left); c.width = c.height = n; x.fillStyle = '#8E9CCB'; x.fillRect(0, 0, n, n); x.drawImage(q, (b.left - L) * s, (b.top - a.top) * s, b.width * s, b.height * s); x.drawImage(h, (a.left - L) * s, 0, a.width * s, a.height * s); const pic = c.toDataURL('image/jpeg', .8); h._pat = null; q._act = null; return { gap: Math.round(gap), pet: Math.round(b.width), pose: P.pose, arm: P.arm == null ? null : +P.arm.toFixed(2), pic };
    });
    if (!g) { bad.push([k, q, 'no petting']); continue; } tiles.push([k + ' ' + q, g.pic]); delete g.pic; log[k + '+' + q] = g; if (g.gap > Math.max(8, g.pet * .06)) bad.push([k, q, g]);
  }
  if (EYES) { const s = await browser.newPage({ viewport: { width: 9 * 208 + 8, height: 600 } }); await s.setContent('<body style="margin:4px;display:grid;gap:4px;grid-template-columns:repeat(9,204px);font:600 12px sans-serif">' + tiles.map(([t, u]) => '<figure style="margin:0"><img src="' + u + '" style="width:100%;display:block">' + t + '</figure>').join('')); await s.waitForFunction(() => [...document.images].every(i => i.complete)); await s.screenshot({ path: path.join(OUT, 'glostymas_visi.png'), fullPage: true }); await s.close(); fs.writeFileSync(path.join(OUT, 'glostymas_visi.json'), JSON.stringify(log)); }
  check('the hand touches the friend in all 75 pairs', !bad.length, JSON.stringify(bad)); check('no errors', !seen.err.length, seen.err.join()); await p.context().close();
});
