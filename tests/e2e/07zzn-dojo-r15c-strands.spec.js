// R15c (2026-12-19): kovos kadrų gyvos sruogos (img/zaidimas/ink-shadow/actions/cels/motion.json, assets/game-cels.js).
// K09 (kiškis, 'weasel'): ausų galai K09-1 ir K09-3 prasideda ant storų ausų K09-0 ir K09-2 toje pačioje lanko vietoje, kaip namie (K09-idle.json: ~.76 ir ~.87),
//   tęsia ausį be laužio, namų linkiais, ir išlenda už ausies galo (anksčiau prasidėjo ties galva x -29, apatinis baigėsi ausies viduje).
//   Duomenys: bind = [ausis, vieta], šaknis ant ramios ausies lanko, namų forma, be savo kadrų pataisų. Naršyklėje (375 ir 1440, pasirinktas kiškis):
//   kiekviename visų judesių kadre nupieštas galas prasideda judančios ausies taške ir jos kryptimi; tikroje kovoje (kiškis prieš vėžlį K15) smūgio, spyrio, bloko ir
//   gauto smūgio kadruose galai nupiešti už ausies (pikseliai drobėje).
// K15 (vėžlys): diržo galai (namų eilutės 4, 5) dedami tik jei jie nedubliuoja nupieštų - jei įdėti: dvi audinio eilutės nuo diržo taško; jei ne: tik keturios dūmų sruogos.
// K04 (stumbras, 'bison'): karčiai be dūmų (kibirkštys - tik ten, kur namie), pridėta namų nugaros sruoga K04-6 prie liemens, senos karčių formos nesutrumpintos.
// Paketas: node .ai/anim/Batch35/R15/strands15c.cjs --install (originalas - .ai/anim/Batch35/R15/prev-strands/motion.json, jei jis šioje kopijoje yra - lyginama su juo)
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');
const { login, gameStyle, noJsErrors, sql, BASE_URL } = require('./helpers');

test.use({ trace: 'off', screenshot: 'off', video: 'off' });
const ROOT = path.join(__dirname, '..', '..'), INK = path.join(ROOT, 'public_html', 'img', 'zaidimas', 'ink-shadow');
const MOTION = path.join(INK, 'actions', 'cels', 'motion.json'), PREV = path.join(ROOT, '.ai', 'anim', 'Batch35', 'R15', 'prev-strands', 'motion.json');
const JS = path.join(ROOT, 'public_html', 'assets', 'game-cels.js'), SHOTS = path.join(ROOT, '.ai', 'shots'), EYES = fs.existsSync(SHOTS);
const ADMIN = 'info@karateka.lt', HERO = '.dl-home .dl-hero';
const J = f => JSON.parse(fs.readFileSync(f, 'utf8'));
// [galas, storoji ausis, vadovo nurodyta vieta]
const EARS = [['K09-1', 'K09-0', .76], ['K09-3', 'K09-2', .87]];
// Ar R15c paketas įdiegtas (K09 galai prisegti). Švarioje kopijoje prieš paketą - tikrinama tik tai, kas teisinga abiem atvejais, naršyklės testas praleidžiamas
const INSTALLED = ((J(MOTION).actors || {}).K09 || { parts: [] }).parts.some(s => s.bind);
const PACK = 'node .ai/anim/Batch35/R15/strands15c.cjs --install';
const KEY = { punch: 's3', mawashi: 'k5', block: 's6', hit: 's7' }, SEQ = { punch: 'punch', mawashi: 'kick', block: 'block', hit: 'hit' };
// K09 kadrai, kurie turi būti patikrinti (RIG ir LIFT - b1-b4, l1; sėdintys c5, c6 jokioje eilėje nerodomi)
const FRAMES = ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 'k0', 'k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'k7', 'b1', 'b2', 'b3', 'b4', 'l1', 'c0', 'c1', 'c2', 'c3', 'c4', 'c7'];

// ---------- geometrija (kaip variklis: grandys len / N ilgio, šaknis pts[0]) ----------
const rest = s => { const P = s.pts, n = P.length - 1, L = s.len / n, o = [[P[0][0], P[0][1]]]; for (let i = 1; i <= n; i++) { const dx = P[i][0] - P[i - 1][0], dy = P[i][1] - P[i - 1][1], m = Math.hypot(dx, dy) || 1; o.push([o[i - 1][0] + dx / m * L, o[i - 1][1] + dy / m * L]); } return o; };
const nearest = (c, p) => { let b = null; for (let i = 0; i < c.length - 1; i++) { const ax = c[i][0], ay = c[i][1], bx = c[i + 1][0] - ax, by = c[i + 1][1] - ay, m2 = bx * bx + by * by || 1, t = Math.max(0, Math.min(1, ((p[0] - ax) * bx + (p[1] - ay) * by) / m2)), d = Math.hypot(p[0] - ax - bx * t, p[1] - ay - by * t); if (!b || d < b.d) b = { d, u: (i + t) / (c.length - 1) }; } return b; };
const pointAt = (c, u) => { const n = c.length - 1, x = Math.max(0, Math.min(1, u)) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i; return { p: [c[i][0] + (c[i + 1][0] - c[i][0]) * f, c[i][1] + (c[i + 1][1] - c[i][1]) * f], a: Math.atan2(c[i + 1][1] - c[i][1], c[i + 1][0] - c[i][0]) }; };
const norm = a => Math.atan2(Math.sin(a), Math.cos(a)), dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const angles = c => c.slice(1).map((q, i) => Math.atan2(q[1] - c[i][1], q[0] - c[i][0]));
const beyond = (tip, ear) => { const e = rest(ear), t = rest(tip); return dist(t[t.length - 1], e[0]) - dist(e[e.length - 1], e[0]); };

test('R15c data: weasel ear tips on the ears (home ratios), turtle belt as relevant, bison mane without smoke', async () => {
  const M = J(MOTION), A9 = M.actors.K09, H9 = J(path.join(INK, 'assets', 'K09-idle.json')), find = (L, id) => L.find(s => s.id === id);
  expect(fs.readFileSync(JS, 'utf8'), 'game-cels.js places bound strands on their parent (R15c)').toContain('bound(s, t, at, power)');

  // K15: diržo galai - tik jei įdėti (nedubliuojant nupieštų); kitaip - nepakeistos keturios dūmų sruogos (abiem atvejais: ir prieš paketą, ir po jo)
  const A15 = M.actors.K15, H15 = J(path.join(INK, 'assets', 'K15-idle.json')), belts = A15.parts.filter(s => s.anchor === 'belt');
  if (belts.length) {
    expect(belts.map(s => [s.kind, s.row, !!s.front]).sort(), 'two cloth rows 4 and 5 in front').toEqual([['cloth', 4, true], ['cloth', 5, true]]);
    const unit = A15.parts.filter(s => find(H15.full, s.id) && s.anchor === 'torso').map(s => s.w0 / find(H15.full, s.id).w0)[0] || .69;
    for (const s of belts) {
      const h = find(H15.full, s.id);
      expect(Math.hypot(s.pts[0][0], s.pts[0][1]), s.id + ' starts on the belt knot').toBeLessThanOrEqual(12);
      expect(s.len / (h.len * unit) > .6 && s.len / (h.len * unit) < 1.4, s.id + ' a belt end of fitting length ' + JSON.stringify([s.len, h.len, unit])).toBe(true);
    }
  } else {
    expect(A15.parts.map(s => s.id + ' ' + s.anchor), 'K15: no live belt ends over the painted ones (skipped as risky): only the four smoke strands').toEqual(['K15-0 torso', 'K15-1 torso', 'K15-2 torso', 'K15-3 torso']);
  }

  // Švari kopija prieš paketą: duomenys dar senieji (niekas neprisegta, K04 be K04-6) - K09 ir K04 patikrinimai laukia įdiegimo
  if (!INSTALLED) {
    expect(Object.values(M.actors).filter(a => (a.parts || []).some(s => s.bind)).length, 'nothing bound before the pack').toBe(0);
    expect(find(M.actors.K04.parts, 'K04-6'), 'K04-6 comes only with the pack').toBeUndefined();
    console.log('R15c: strands pack not installed here - K09 and K04 data checks wait for: ' + PACK);
    return;
  }

  // K09: kiekvienas galas - ant savo ausies
  for (const [tipId, earId, want] of EARS) {
    const tip = find(A9.parts, tipId), ear = find(A9.parts, earId), ht = find(H9.full, tipId), he = find(H9.full, earId), d = tipId + ' ' + JSON.stringify({ bind: tip && tip.bind, root: tip && tip.pts[0] });
    expect(tip && ear && ht && he, tipId + ' and ' + earId + ' in the fight and at home').toBeTruthy();
    expect(tip.bind, 'bound to its thick ear ' + d).toEqual([earId, expect.any(Number)]);
    const u = tip.bind[1], home = nearest(rest(he), ht.pts[0]);
    expect(Math.abs(u - want), 'starts at ~' + want + ' of the thick arc ' + d).toBeLessThan(.015);
    expect(Math.abs(u - home.u), 'the same ratio as K09-idle.json (' + home.u.toFixed(4) + ') ' + d).toBeLessThan(.002);
    const at = pointAt(rest(ear), u), c = rest(tip);
    expect(dist(tip.pts[0], at.p), 'root planted on the ear arc ' + d).toBeLessThan(.75);
    expect(Math.abs(norm(Math.atan2(c[1][1] - c[0][1], c[1][0] - c[0][0]) - at.a)), 'continues the ear (no kink) ' + d).toBeLessThan(.05);
    // namų forma: tie patys linkiai tarp grandžių
    const ha = angles(rest(ht)), fa = angles(c), bend = Math.max(...ha.slice(1).map((a, i) => Math.abs(norm((fa[i + 1] - fa[i]) - (a - ha[i])))));
    expect([fa.length, bend < .01], 'the home tip shape (same bends) ' + d).toEqual([ha.length, true]);
    // ne nukirstas: išlenda už ausies galo bent 25 px ir bent 70 % tiek, kiek namie (kovos masteliu)
    const S = ear.len / he.len, out = beyond(tip, ear), want2 = beyond(ht, he) * S;
    expect(out, 'reaches beyond the end of the thick ear (home ' + want2.toFixed(1) + ') ' + d).toBeGreaterThanOrEqual(Math.max(25, want2 * .7));
    expect(Math.abs(tip.len / ht.len - S), 'tip length = home length at the fight scale ' + d).toBeLessThan(.01);
    // plonėjanti savo tekstūra, tas pats sluoksnis kaip ausies, jokių savų kadrų pataisų
    expect([tip.kind, tip.row, tip.anchor, !!tip.front], 'its own tapered texture row, same layer as the ear ' + d).toEqual([ht.kind, ht.row, ear.anchor, !!ear.front]);
    const i = A9.parts.indexOf(tip), adj = Object.entries(A9.frames).filter(([, F]) => F && F.adjustments && F.adjustments[String(i)] != null).map(([n]) => n);
    expect(adj, 'no per-frame root fixes left for ' + tipId).toEqual([]);
  }

  // K04: dūmai (kibirkštys) tik ten, kur namie; nugaros sruoga K04-6 prie liemens, už kūno
  const A4 = M.actors.K04, H4 = J(path.join(INK, 'assets', 'K04-idle.json'));
  const smoke = A4.parts.filter(s => s.kind === 'flame' && find(H4.full, s.id) && (s.wisps || 0) > (find(H4.full, s.id).wisps || 0)).map(s => s.id);
  expect(smoke, 'no smoke wisps beyond the home mane').toEqual([]);
  const k6 = find(A4.parts, 'K04-6'), h6 = find(H4.full, 'K04-6');
  expect(k6 && [k6.kind, k6.row, k6.anchor, !!k6.front], 'K04-6 back strand of the mane, from the torso, behind the body').toEqual(['flame', h6.row, 'torso', false]);
  const sl = A4.parts.filter(s => s.kind === 'flame' && s.id !== 'K04-6' && find(H4.full, s.id)).map(s => s.len / find(H4.full, s.id).len).sort((a, b) => a - b);
  expect(Math.abs(k6.len / h6.len - sl[sl.length >> 1]), 'K04-6 at the same scale as the rest of the mane').toBeLessThan(.02);
  expect(Math.hypot(k6.pts[0][0], k6.pts[0][1]), 'K04-6 root near the torso point (on the back)').toBeLessThan(45);

  // Su originalu (.ai, jei yra): kiti kovotojai nepakeisti, K09 kitos sruogos nepakeistos, K04 karčių formos nesutrumpintos
  if (fs.existsSync(PREV)) {
    const O = J(PREV), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    expect(Object.keys(O.actors).filter(k => k !== 'K09' && k !== 'K04' && k !== 'K15' && !same(O.actors[k], M.actors[k])), 'other fighters unchanged').toEqual([]);
    // R17B: K15 - nepakeistas arba tik su dviem diržo galais gale (.ai/anim/Batch35/R17/tails15.cjs; jų vieta ir ilgis tikrinami viršuje):
    // visi kiti duomenys (kadrai, taškai), senos sruogos ir jų tvarka - kaip originale
    const o15 = O.actors.K15, m15 = M.actors.K15, add15 = m15.parts.slice(o15.parts.length);
    expect(Object.keys(m15).sort(), 'K15 keeps exactly its data fields').toEqual(Object.keys(o15).sort());
    expect(Object.keys(o15).filter(q => q !== 'parts' && !same(o15[q], m15[q])), 'K15 frames, anchors and other data unchanged').toEqual([]);
    expect(same(o15.parts, m15.parts.slice(0, o15.parts.length)), 'K15 old strands unchanged and in place').toBe(true);
    if (add15.length) expect(add15.map(s => [s.id, s.kind, s.row, s.rows, !!s.front, s.anchor, s.layer]), 'K15: only the two R17 belt ends added').toEqual([['K15-4', 'cloth', 4, 6, true, 'belt', 'cord'], ['K15-5', 'cloth', 5, 6, true, 'belt', 'cord']]);
    expect(O.actors.K09.parts.filter(s => !EARS.some(e => e[0] === s.id) && !same(s, find(A9.parts, s.id))).map(s => s.id), 'K09 ears, flames and belt unchanged').toEqual([]);
    expect(O.actors.K04.parts.filter(s => { const q = find(A4.parts, s.id); return !q || !['pts', 'len', 'w0', 'w1', 'anchor', 'row'].every(k => same(s[k], q[k])); }).map(s => s.id), 'K04 mane shapes, lengths and widths kept').toEqual([]);
    expect(same(O.actors.K04.frames, A4.frames), 'K04 frame points unchanged').toBe(true);
  } else console.log('R15c: no kept original here (.ai/anim/Batch35/R15/prev-strands) - checking the installed data on its own');
});

// ---------- naršyklė ----------
async function page(browser, width, height) {
  const first = await login(browser, ADMIN, width, height), mobile = width < 600;
  const ctx = await browser.newContext({ baseURL: BASE_URL, viewport: { width, height }, hasTouch: mobile, isMobile: mobile, storageState: await first.context().storageState() });
  await first.context().close();
  const p = await ctx.newPage(); p.jsErrors = []; p.on('pageerror', e => p.jsErrors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) p.jsErrors.push(m.text()); });
  await p.addLocatorHandler(p.locator('#celebrate'), async () => p.locator('#celebrate button').first().click(), { noWaitAfter: true });
  return p;
}
const open = async p => { await p.goto('dojo.php'); await p.waitForFunction(() => window.DL && DL.hero() && document.querySelector('.dl-home .dl-hero canvas.ink-hero')); };
const api = (p, d) => p.evaluate(async d => !!(await DL.api(d)).ok, d);
async function as(p, key) {
  expect(await api(p, { action: 'save', data: { species: key } }), 'save ' + key).toBe(true);
  await open(p); await expect(p.locator(HERO + ' canvas.ink-hero')).toHaveAttribute('data-ink', key);
}
const loaded = (p, nr, sel = HERO) => expect.poll(() => p.evaluate(([nr, sel]) => GameArt.cel(document.querySelector(sel)) + (window.KaratekaCels ? ' ' + KaratekaCels.error(nr) : ' no player'), [nr, sel]), { message: nr + ' frames load', timeout: 20_000 }).toBe(nr + ':2 ');
const celOf = (p, sel) => p.evaluate(sel => { const o = document.querySelector(sel + ' canvas.ink-cel'); return o && getComputedStyle(o).visibility !== 'hidden' ? o.dataset.cel || '' : ''; }, sel);
/** Užrašo, ką kadrų variklis piešia (tik KaratekaCels sruogos, ne namų gyvas sluoksnis): window.__r15c = {main: {id: taškai}, wisp: {id: kiek}} - tik kol nustatyta */
const rec = p => p.evaluate(() => {
  const L = window.KaratekaLiving, S = L && L.Strands; if (!S) return false;
  if (!S.prototype.__r15c) {
    const was = S.prototype.ribbon;
    Object.defineProperty(S.prototype, '__r15c', { value: 1 });
    S.prototype.ribbon = function (pts, s, from, to, fade) {
      const R = window.__r15c;
      if (R && s && typeof s.id === 'string' && 'adj' in this) { if (!from) R.main[s.id] = pts.map(q => [q[0], q[1]]); else R.wisp[s.id] = (R.wisp[s.id] || 0) + 1; }
      return was.call(this, pts, s, from, to, fade);
    };
  }
  return true;
});
/** Visų judesių visi K09 kadrai (kas 1 %): nupiešto galo šaknis ir kryptis prieš judančios ausies tašką toje vietoje, išlindimas už ausies galo */
const everyFrame = pairs => {
  const C = window.KaratekaCels, seen = {}, rows = [], bad = [], cv = document.createElement('canvas'); cv.width = 412; cv.height = 251; const g = cv.getContext('2d');
  for (const seq of ['punch', 'kick', 'block', 'hit', 'pet', 'rest', 'calm', 'med', 'sleep']) for (let i = 0; i <= 100; i++) {
    const now = performance.now() / 1000; let name = false; window.__r15c = { main: {}, wisp: {} };
    try { name = C.draw(g, { nr: 'K09', seq, phase: () => i / 100, time: now, t0: now - 1, k: .5, facing: 1, reduced: false }); } catch (e) { bad.push([seq, i, String(e && e.message || e)]); }
    const R = window.__r15c; window.__r15c = null;
    if (!name || seen[name]) continue; seen[name] = seq + '@' + i;
    for (const [tip, ear, u] of pairs) {
      const a = R.main[ear], b = R.main[tip]; if (!a || !b) { bad.push([name, tip, 'not drawn']); continue; }
      const n = a.length - 1, x = u * n, j = Math.min(n - 1, Math.floor(x)), f = x - j, px = a[j][0] + (a[j + 1][0] - a[j][0]) * f, py = a[j][1] + (a[j + 1][1] - a[j][1]) * f;
      const ta = Math.atan2(a[j + 1][1] - a[j][1], a[j + 1][0] - a[j][0]), tb = Math.atan2(b[1][1] - b[0][1], b[1][0] - b[0][0]), e = b[b.length - 1], r0 = a[0];
      rows.push({ name, tip, gap: +Math.hypot(b[0][0] - px, b[0][1] - py).toFixed(3), kink: +Math.abs(Math.atan2(Math.sin(tb - ta), Math.cos(tb - ta))).toFixed(3),
        out: +(Math.hypot(e[0] - r0[0], e[1] - r0[1]) - Math.hypot(a[n][0] - r0[0], a[n][1] - r0[1])).toFixed(1) });
    }
  }
  return { seen, rows, bad };
};
/** Tikra drobė (žaidimo piešta): po dviejų kadrų - ką piešė variklis ir kas drobėje. Galo taškai už storos ausies (toliau nei jos pusplotis + 3 px, iki 80 % galo) turi būti nupiešti */
const pixels = async ({ sel, pairs, eyes }) => {
  const h = document.querySelector(sel), cv = h && h.querySelector('canvas.ink-hero'), o = h && h.querySelector('canvas.ink-cel');
  if (!o || getComputedStyle(o).visibility === 'hidden') return { error: 'no frame canvas' };
  window.__r15c = { main: {}, wisp: {} };
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 0))));
  const R = window.__r15c; window.__r15c = null;
  const W = o.width, H = o.height, kd = W / 824, dir = getComputedStyle(cv).transform.indexOf('matrix(-1') === 0 ? -1 : 1, d = o.getContext('2d').getImageData(0, 0, W, H).data;
  const alpha = (x, y, r) => { let m = 0; const X = Math.round(x), Y = Math.round(y); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const u = X + i, v = Y + j; if (u >= 0 && v >= 0 && u < W && v < H) m = Math.max(m, d[(v * W + u) * 4 + 3]); } return m; };
  const seg = (q, a, b) => { const bx = b[0] - a[0], by = b[1] - a[1], m2 = bx * bx + by * by || 1, t = Math.max(0, Math.min(1, ((q[0] - a[0]) * bx + (q[1] - a[1]) * by) / m2)); return Math.hypot(q[0] - a[0] - bx * t, q[1] - a[1] - by * t); };
  const map = q => [dir > 0 ? q[0] * kd : W - q[0] * kd, q[1] * kd];
  const out = { cel: o.dataset.cel || '', kd: +kd.toFixed(3), dir, ids: Object.keys(R.main).sort(), wisps: R.wisp, tips: [], png: eyes ? o.toDataURL('image/png') : '' };
  for (const [tip, ear, u, w0, ew] of pairs) {
    const a = R.main[ear], b = R.main[tip]; if (!a || !b) { out.tips.push({ tip, error: 'not drawn' }); continue; }
    const n = a.length - 1, x = u * n, j = Math.min(n - 1, Math.floor(x)), f = x - j, gap = Math.hypot(b[0][0] - (a[j][0] + (a[j + 1][0] - a[j][0]) * f), b[0][1] - (a[j][1] + (a[j + 1][1] - a[j][1]) * f));
    const far = [], last = Math.round((b.length - 1) * .8);
    for (let k = 0; k <= last; k++) { let dm = 1e9; for (let i = 0; i < n; i++) dm = Math.min(dm, seg(b[k], a[i], a[i + 1])); if (dm > ew + 3) far.push(b[k]); }
    const r = Math.max(1, Math.round(w0 * kd * .8)), painted = far.filter(q => { const m = map(q); return alpha(m[0], m[1], r) >= 24; }).length;
    out.tips.push({ tip, gap: +gap.toFixed(3), far: far.length, painted, r });
  }
  return out;
};
const shot = (name, png) => { if (EYES && png) fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(png.split(',')[1], 'base64')); };
async function quit(p, ids) {
  for (const id of ids.filter(Boolean)) await p.evaluate(async id => { try { const d = await DL.api({ match: id }); if (d.match && d.match.status === 'active') await DL.api({ action: 'forfeit', match: id }); } catch (e) { } }, id).catch(() => {});
}

for (const [width, height] of [[375, 812], [1440, 900]]) {
  test(`R15c: weasel ear tips stay on the moving ears in every frame and in a real fight; bison mane without smoke (${width})`, async ({ browser }) => {
    test.skip(!INSTALLED, 'R15c strands pack not installed yet (' + PACK + ')');
    test.setTimeout(300_000); gameStyle('tusas');
    const M = J(MOTION), A9 = M.actors.K09, part = id => A9.parts.find(s => s.id === id);
    const pairs = EARS.map(([tip, ear]) => [tip, ear, part(tip).bind ? part(tip).bind[1] : 0, part(tip).w0, part(ear).w0]);
    expect(pairs.every(q => q[2] > 0), 'K09 ear tips are bound (' + PACK + ')').toBe(true);
    const ids15 = M.actors.K15.parts.map(s => s.id).sort(), H4 = J(path.join(INK, 'assets', 'K04-idle.json'));
    const p = await page(browser, width, height), fights = []; let hid = 0;
    try {
      await open(p); hid = await p.evaluate(() => DL.hero().id);
      for (const d of [{ action: 'test', reset: 1 }, { action: 'gt', data: { start: 'kitsune' } }, { action: 'test', all_items: 1 }, { action: 'gt', data: { buddy: 'jellyfish' } }, { action: 'state', state: '' }]) expect(await api(p, d), JSON.stringify(d)).toBe(true);
      for (const t of ['kova', 'keturi', 'kortos2', 'dojo']) await api(p, { action: 'gt', data: { tut: t } });

      // 1) Pasirinktas kiškis: visų judesių visi kadrai - galas ant judančios ausies, jos kryptimi, išlenda už jos galo
      await as(p, 'weasel'); await loaded(p, 'K09'); expect(await rec(p), 'strand engine present').toBe(true);
      const geo = await p.evaluate(everyFrame, pairs.map(q => q.slice(0, 3)));
      const dg = JSON.stringify({ bad: geo.bad.slice(0, 4), worst: geo.rows.slice().sort((a, b) => b.gap - a.gap).slice(0, 3) });
      expect(geo.bad, 'every frame draws both ear tips ' + dg).toEqual([]);
      expect(FRAMES.filter(n => !geo.seen[n]), 'all K09 frames checked ' + JSON.stringify(geo.seen)).toEqual([]);
      expect(geo.rows.filter(r => r.gap > 1), 'tip root on the moving ear in every frame (≤ 1 px) ' + dg).toEqual([]);
      expect(geo.rows.filter(r => r.kink > .15), 'tip continues the ear without a kink in every frame ' + dg).toEqual([]);
      expect(geo.rows.filter(r => r.out < 20), 'tip reaches beyond the ear in every frame (not cut off) ' + dg).toEqual([]);

      // 2) Tikra kova: savas - kiškis (K09), priešininkas - vėžlys (K15). Smūgio, spyrio, bloko ir gauto smūgio kadrai - galai nupiešti už ausų
      await p.evaluate(() => DL.start('kova', 'easy')); await p.waitForSelector('.gl-f.op canvas.ink-hero'); fights.push(await p.evaluate(() => +new URL(location.href).searchParams.get('m')));
      await expect.poll(() => p.evaluate(() => ['my', 'op'].map(c => { const q = document.querySelector('.gl-f.' + c + ' canvas.ink-hero'); return q.dataset.ink + ' ' + GameArt.cel(q); }).join(' | ')), { message: 'actors', timeout: 20_000 }).toBe('weasel K09:2 | turtle K15:2');
      expect(await rec(p), 'strand engine present in the fight').toBe(true);
      await expect.poll(() => celOf(p, '.gl-f.my'), { message: 'my fight stance', timeout: 8000 }).toBe('rest:s0');
      for (const name of ['punch', 'mawashi', 'block', 'hit']) await test.step(width + ' fight ' + name, async () => {
        await p.evaluate(name => {
          GameArt.act(document.querySelector('.gl-f.my'), name, { hold: 1400 });
          GameArt.act(document.querySelector('.gl-f.op'), 'block', { hold: 1400 });
        }, name);
        await expect.poll(() => celOf(p, '.gl-f.op'), { message: 'turtle blocks', timeout: 3000 }).toBe('block:s6');
        await expect.poll(() => celOf(p, '.gl-f.my'), { message: 'weasel ' + name, timeout: 3000 }).toBe(SEQ[name] + ':' + KEY[name]);
        const r = await p.evaluate(pixels, { sel: '.gl-f.my', pairs, eyes: EYES }), d = name + ' ' + JSON.stringify(Object.assign({}, r, { png: undefined }));
        expect(r.error, d).toBeUndefined();
        expect(r.cel, 'still the held frame ' + d).toBe(SEQ[name] + ':' + KEY[name]);
        for (const t of r.tips) {
          expect(t.error, d).toBeUndefined();
          expect(t.gap, t.tip + ' root on the moving ear ' + d).toBeLessThan(1);
          expect(t.far, t.tip + ' reaches beyond the thick ear ' + d).toBeGreaterThanOrEqual(6);
          // plonėjanti tekstūra galo link išblunka - pakanka, kad daugiau nei trečdalis taškų už ausies būtų nupiešti (anksčiau tokių taškų beveik nebuvo)
          expect(t.painted / t.far, t.tip + ' is painted beyond the thick ear (not cut off) ' + d).toBeGreaterThanOrEqual(.4);
        }
        // priešininkas K15: piešiamos lygiai jo duomenų sruogos (be dubliuotų diržo galų)
        const opponent = await p.evaluate(pixels, { sel: '.gl-f.op', pairs: [], eyes: false });
        expect(opponent.cel, 'turtle is still blocking').toBe('block:s6');
        expect(opponent.ids.filter(id => id.startsWith('K15-')), 'turtle draws exactly its own strands ' + d).toEqual(ids15);
        shot('r15c_K09_' + SEQ[name] + '_' + KEY[name] + '_' + width, r.png);
        await expect.poll(() => celOf(p, '.gl-f.my'), { message: 'weasel back to the stance after ' + name, timeout: 4000 }).toBe('rest:s0');
        await expect.poll(() => celOf(p, '.gl-f.op'), { timeout: 4000 }).toBe('rest:s0');
      });
      await quit(p, fights); fights.length = 0;

      // 3) Pasirinktas stumbras namie: smūgio kadre nupiešta nugaros sruoga K04-6, kibirkštys (dūmai) - tik nuo sruogų, kurios jas turi ir namie
      await as(p, 'bison'); await loaded(p, 'K04'); expect(await rec(p), 'strand engine present at home').toBe(true);
      await p.evaluate(() => { GameArt.act(document.querySelector('.dl-home .dl-hero'), 'punch', { hold: 1400 }); });
      await expect.poll(() => celOf(p, HERO), { message: 'bison punch', timeout: 3000 }).toBe('punch:s3');
      const b = await p.evaluate(pixels, { sel: HERO, pairs: [], eyes: EYES }), db = JSON.stringify(Object.assign({}, b, { png: undefined }));
      expect(b.error, db).toBeUndefined();
      expect(b.ids, 'K04-6 back strand is drawn ' + db).toContain('K04-6');
      const homeWisps = id => (H4.full.find(s => s.id === id) || {}).wisps || 0;
      expect(Object.keys(b.wisps).filter(id => id.startsWith('K04-') && !homeWisps(id)), 'no smoke from strands that have none at home ' + db).toEqual([]);
      shot('r15c_K04_punch_s3_' + width, b.png);
      noJsErrors(p);
    } finally {
      await quit(p, fights);
      if (hid) sql(`UPDATE game_heroes SET species = 'kitsune' WHERE id = ${+hid}`);
      await p.context().close();
    }
  });
}
