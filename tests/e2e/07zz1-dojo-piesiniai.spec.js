// Dojo piešiniai: ledyno drakonas ir panda (kova, poilsis, glostymas), 18 gyvūnėlių po 4 pozas, ledyno vieta, judesio pėdsakai.
// Kai šalia yra originalai (.ai/pictures), pirmas testas juos iškerpa (tools/zaidimo-stilius/kirpti-narsykleje.js). Antras visada tikrina, kas guli svetainėje.
const { test, expect } = require('@playwright/test');
const fs = require('fs'), path = require('path');
const { check } = require('./helpers');

const ROOT = path.join(__dirname, '..', '..'), SRC = path.join(ROOT, '.ai', 'pictures'), OUT = path.join(ROOT, 'public_html', 'img'), CUT = path.join(ROOT, 'tools', 'zaidimo-stilius', 'kirpti-narsykleje.js');
const PETS = [['glacier-pet1', ['dragonling', 'foxcub', 'clouddragon']], ['glacier-pet2', ['bat', 'owlet', 'phoenix']], ['glacier-pet3', ['kitten', 'puppy', 'bunny']], ['glacier-pet4', ['axolotl', 'turtle', 'crab']],
  ['glacier-pet5', ['hedgehog', 'squirrel', 'pandacub']], ['glacier-pet6', ['tanuki', 'octopus', 'jellyfish']]];
const NEW = ['icedragon', 'icepanda'], all = PETS.flatMap(p => p[1]);
const b64 = f => 'data:image/png;base64,' + fs.readFileSync(path.join(SRC, f + '.png')).toString('base64');
const put = (rel, data) => { const f = path.join(OUT, rel), b = Buffer.from(data.split(',')[1], 'base64'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, b); return Math.round(b.length / 1024); };

test('Dojo pictures: cut the new originals', async ({ page }) => {
  test.skip(!fs.existsSync(path.join(SRC, 'glacier-dragon.png')), 'no originals here');
  test.setTimeout(600_000);
  const mark = path.join(OUT, 'zaidimas', 'veikejai', 'icepanda-r.webp'), newest = Math.max(...fs.readdirSync(SRC)   // patvirtinti piešiniai perkerpami tik pasikeitus originalams, ne kirptuvui
.filter(f => /^glacier/.test(f)).map(f => fs.statSync(path.join(SRC, f)).mtimeMs));
  test.skip(fs.existsSync(mark) && fs.statSync(mark).mtimeMs > newest, 'already cut');
  await page.goto('about:blank'); await page.addScriptTag({ path: CUT });
  const log = {}, kb = {};
  for (const [key, name, seed, rest, pat] of [['icedragon', 'dragon', 1, [0, 1, 2, 3], 1.05], ['icepanda', 'panda', 2, [4, 5, 6, 7], .91]]) {
    const r = await page.evaluate(o => KIRPTI.fighter(o), { seed, pencil: true, sheets: [{ name: '', src: b64('glacier-' + name), cells: [0, 1, 2, 3, 4, 5, 6, 7] }, { name: '-r', src: b64('glacier-rest'), cells: rest, k: name === 'dragon' ? 1.05 : .98, lie: [1] }, { name: '-g', src: b64('glacier-pat'), cells: rest, k: pat }] });
    for (const s in r.res) { kb[key + s] = put('zaidimas/veikejai/' + key + s + '.webp', r.res[s][0]); put('zaidimas/veikejai/' + key + s + '-d.webp', r.res[s][1]); }
    log[key] = r.meta;
  }
  for (const [f, keys] of PETS) { const r = await page.evaluate(([s, k]) => KIRPTI.pets(s, k), [b64(f), keys]); for (const k of keys) { kb[k] = put('zaidimas/gyvuneliai/' + k + '.webp', r[k].a); put('zaidimas/gyvuneliai/' + k + '-d.webp', r[k].d); log[k] = r[k].meta; } }
  const t = await page.evaluate(s => KIRPTI.trails(s), b64('glacier-trails')); kb.pedsakai = put('zaidimas/pedsakai.webp', t.a); log.pedsakai = [t.info, t.hasAlpha];
  kb.vieta = put('temos/vieta-winter.webp', await page.evaluate(s => KIRPTI.place(s, 1774), b64('glacier-ice')));
  kb.vietaS = put('temos/vieta-winter-s.webp', await page.evaluate(s => KIRPTI.place(s, 910), b64('glacier-phone')));
  kb.vietaM = put('temos/vieta-winter-m.webp', await page.evaluate(s => KIRPTI.thumb(s, 480, 320), b64('glacier-ice')));
  fs.writeFileSync(path.join(ROOT, '.ai', 'jobs', 'kirpimas.json'), JSON.stringify({ kb, log }, null, 1));
  expect(Object.keys(log).length).toBe(21);
});

test('Dojo pictures: every pose is whole, stands on the ground and has no green edge', async ({ page }) => {
  await page.goto('index.php');
  const look = (rel, cols, rows) => page.evaluate(async ([u, cols, rows]) => {
    const i = new Image(); await new Promise((ok, no) => { i.onload = ok; i.onerror = () => no(new Error(u)); i.src = u; }); const w = i.naturalWidth / cols, h = i.naturalHeight / rows, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }), out = [];
    for (let n = 0; n < cols * rows; n++) { x.clearRect(0, 0, w, h); x.drawImage(i, (n % cols) * w, Math.floor(n / cols) * h, w, h, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data; let on = 0, green = 0, foot = 0, edge = 0; for (let p = 0; p < d.length; p += 4) if (d[p + 3] > 120) { on++; const X = p / 4 % w, Y = Math.floor(p / 4 / w); foot = Math.max(foot, Y); if (X < 1 || X >= w - 1 || Y < 1) edge++; if (d[p + 1] > 150 && d[p] < 90 && d[p + 2] < 90) green++; } out.push({ on: on / (w * h), green: green / Math.max(1, on), foot: foot / h, edge }); }
    return out;
  }, ['img/zaidimas/' + rel, cols, rows]);
  for (const k of NEW) for (const [s, n] of [['', 2], ['-r', 1], ['-g', 1]]) {
    const r = await look(`veikejai/${k}${s}.webp`, 4, n);
    check(`${k}${s}: every pose is there, feet on one line, no green`, r.length === 4 * n && r.every(q => q.on > .10 && q.green < .002 && Math.abs(q.foot - .95) < .02 && q.edge < 6), JSON.stringify(r.map(q => [q.on.toFixed(2), q.green.toFixed(4), q.foot.toFixed(2), q.edge])));
  }
  for (const k of all) {
    const r = await look(`gyvuneliai/${k}.webp`, 4, 1), d = await look(`gyvuneliai/${k}-d.webp`, 4, 1);
    check(`${k}: calm, action, asleep and petted`, r.every(q => q.on > .10 && q.green < .003 && Math.abs(q.foot - .95) < .02 && q.edge < 6), JSON.stringify(r.map(q => [q.on.toFixed(2), q.green.toFixed(4), q.foot.toFixed(2), q.edge])));
    check(`${k}: the scarf can take any colour`, d.filter(q => q.on > .002).length >= 3, JSON.stringify(d.map(q => q.on.toFixed(3))));
  }
});
