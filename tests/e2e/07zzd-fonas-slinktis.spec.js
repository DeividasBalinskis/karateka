// Naujienos ir Pamokos (body.fono-slinktis, themes.css, assets/fono-slinktis.js): kraštuose tarpų nėra, tekstas įskaitomas; kiti puslapiai ir Dojo - kaip buvo.
// v2.25 Dojo vieta (body.scena, assets/vietos.js): tas pats vaizdas, kaip Dojo (kamera - 07zzm). v2.32: kiekviena tema rodo vieną iš dviejų vietų - šviesios 02, tamsios 16
// (places-v232/); gilių piešinių nebėra (--gylis 1), todėl piešinys stovi vietoje ir slenkant, ir su „mažiau judesio“, senų places-v225 piešinių nėra.
const { test } = require('@playwright/test');
const { login, check, noJsErrors } = require('./helpers');
const { overPicture } = require('./ux-audit');

// Visos 13 temų (app/themes.php THEMES) ir ar tamsi: šviesios rodo vietą 02, tamsios - 16
const THEMES = [['light', 0], ['nature', 0], ['mountains', 0], ['sea', 0], ['dunes', 0], ['sakura', 0], ['autumn', 0], ['winter', 0], ['dojo', 0], ['dark', 1], ['aurora', 1], ['space', 1], ['volcano', 1]];
// Abi žaidėjų vietos: [tema, vieta]
const PLACES = [['nature', '02'], ['space', '16']];

// Fonas (body::before), kai fono-slinktis.js jau perpiešė: poslinkis y, aukštis su atsarga, kraštai ekrane, kiek puslapis slenka; scena - Dojo vieta (kamera, gylis, failas)
const bg = async p => {
  await p.waitForTimeout(150);   // vėlai įkelti paveikslėliai galėjo pakeisti puslapio ilgį - perskaičiuojama kitame kadre
  return p.evaluate(async () => {
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const b = document.body, c = getComputedStyle(b, '::before'), M = new DOMMatrix(c.transform), y = M.m42, top = parseFloat(c.top) || 0, h = parseFloat(c.height) + parseFloat(c.paddingBottom);
    const v = k => parseFloat(b.style.getPropertyValue(k)) || 0, hd = document.querySelector('.site-header');
    return { y: Math.round(y * 10) / 10, h: Math.round(h), top: top + y, bottom: top + y + h, vh: innerHeight, max: document.documentElement.scrollHeight - innerHeight, sy: scrollY,
      img: /url\(/.test(c.backgroundImage), cover: /cover/.test(c.backgroundSize), side: document.documentElement.scrollWidth - innerWidth,
      on: b.classList.contains('fono-slinktis'), v: b.style.getPropertyValue('--fs-y'), src: (c.backgroundImage.match(/url\("?([^")]+)/) || [])[1] || '', tall: innerWidth <= innerHeight,
      scena: b.classList.contains('scena'), g: parseFloat(getComputedStyle(b).getPropertyValue('--gylis')) || 1, sch: v('--sc-h'), scy: v('--sc-y'),
      left: M.m41 + (parseFloat(c.left) || 0), width: parseFloat(c.width), head: hd ? hd.offsetTop + hd.offsetHeight : 0 };
  });
};
const go = (p, f) => p.evaluate(f => window.scrollTo(0, f * (document.documentElement.scrollHeight - innerHeight)), f);
// Piešinio poslinkis: ten, kur jį pastato Dojo kamera (viršus - ties antrašte); v2.32 jis ten ir lieka, kad ir kiek paslinkta
const base = z => z.scy;
// Stovi vietoje: Dojo vieta, gylis 1, poslinkis - kameros, --fs-y nenustatytas
const placed = z => z.scena && z.g === 1 && Math.abs(z.y - base(z)) < 0.5 && !z.v;
// Savas naujas piešinys: šviesi tema - 02, tamsi - 16 (stačiame ekrane NN-m.webp), nieko iš places-v225
const pic = (z, id) => z.src.includes('/places-v232/' + id + (z.tall ? '-m' : '') + '.webp') && !z.src.includes('places-v225');
const s = o => JSON.stringify(o);

for (const [w, h] of [[375, 812], [1440, 900], [2560, 1440]]) {
  test(`news and lessons: the Dojo place stands still, no gaps (${w} px)`, async ({ browser }) => {
    const p = await login(browser, 'info@karateka.lt', w, h);
    for (const u of ['naujienos.php', 'naujienos.php?id=1', 'pamokos.php']) for (const [th, id] of PLACES) {
      await p.goto(u);
      // tema - tik šiame puslapyje (paskyra nekeičiama)
      await p.evaluate(th => { document.body.dataset.theme = th; document.body.classList.toggle('theme-dark', th === 'space'); }, th);
      const a = await bg(p), k = `${u} ${id}`;
      check(`${k}: the Dojo place, as in the Dojo (depth 1, its own new picture), not stretched`, a.on && a.img && !a.cover && a.scena && a.g === 1 && a.sch > 0 && Math.abs(a.h - a.sch) <= 1 && pic(a, id), s(a));
      check(`${k}: top of the page - the picture where the Dojo camera puts it`, Math.abs(a.y - base(a)) < 0.5, s(a));
      await go(p, 0.5); const m = await bg(p);
      await go(p, 1); const z = await bg(p);
      check(`${k}: halfway down - the picture has not moved`, placed(m), s(m));
      check(`${k}: bottom of the page - the picture has not moved (no deep picture)`, placed(z), s(z));
      check(`${k}: no gap at the top (under the header) or bottom, no sideways scroll`, [a, m, z].every(q => q.top <= q.head + 0.5 && q.bottom >= q.vh - 0.5 && q.side <= 0 && q.left <= 0.5 && q.left + q.width >= w - 0.5), s([a, m, z]));
    }
    noJsErrors(p);
  });
}

// Blankūs tekstai virš piešinio: tekstas → mažiausias kontrastas (overPicture grąžina „3.2 „tekstas““; riba - kaip 07zx)
const lows = async p => {
  let l = await overPicture(p, 3.6); if (l.length) { await p.waitForTimeout(500); l = await overPicture(p, 3.6); }   // piešinys galėjo dar keistis
  const m = new Map(); for (const x of l) { const i = x.indexOf(' '), k = x.slice(i + 1), v = +x.slice(0, i); m.set(k, Math.min(v, m.has(k) ? m.get(k) : 99)); } return m;
};

for (const [w, h] of [[375, 812], [1440, 900]]) {
  test(`news: text at the bottom, over the ground, is as readable as over today's still picture (${w} px)`, async ({ browser }) => {
    test.setTimeout(5 * 60 * 1000);
    const p = await login(browser, 'narys@karateka.test', w, h);
    await p.goto('naujienos.php');
    // v2.32: paskyros 🎨 - tik dvi vietos; visos 13 temų (lankytojams - svetainės tema) tikrinamos tik šiame puslapyje
    const mine = await p.evaluate(() => [...document.querySelectorAll('.theme-pick[data-scope="me"] .tp-sw')].map(b => b.dataset.themeId).join(' '));
    check('the account picks one of the two places', mine === 'nature space', mine);
    await go(p, 1);
    const worse = [], before = [], wrong = [];
    for (const [t, dark] of THEMES) {
      await p.evaluate(async ([t, dark]) => {
        document.body.dataset.theme = t; document.body.classList.toggle('theme-dark', dark);
        const m = getComputedStyle(document.body, '::before').backgroundImage.match(/url\("([^"]+)"\)/);
        if (m) { const i = new Image(); i.src = m[1]; await i.decode().catch(() => {}); }
      }, [t, !!dark]);
      await p.waitForTimeout(350);
      await p.emulateMedia({ reducedMotion: 'reduce' }); await bg(p);   // šiandienos vaizdas: piešinys stovi
      const still = await lows(p);
      await p.emulateMedia({ reducedMotion: 'no-preference' });
      // šviesi tema - 02, tamsi - 16; puslapio apačioje piešinys stovi vietoje
      const z = await bg(p);
      if (!(placed(z) && pic(z, dark ? '16' : '02'))) wrong.push(`${t}: ${s(z)}`);
      const now = await lows(p);
      for (const [k, v] of now) { const was = still.has(k) ? still.get(k) : 3.6; (v < was - 0.2 ? worse : before).push(`${t}: ${v} (stovint ${still.has(k) ? still.get(k) : '≥3.6'}) ${k}`); }
    }
    if (before.length) console.log(`  ${w} px - blankūs ir ant stovinčio piešinio (taip buvo ir anksčiau): ${before.join(' | ')}`);
    check('light themes show place 02, dark themes 16, standing still at the bottom of the page', !wrong.length, wrong.slice(0, 6).join(' | '));
    check('no text is harder to read than over the still picture', !worse.length, worse.slice(0, 12).join(' | '));
    const z = await bg(p);
    check('a new theme keeps the place in the picture', placed(z) && z.img, s(z));
    noJsErrors(p);
  });
}

test('less motion: the picture stands still, also when the setting changes while reading', async ({ browser }) => {
  const p = await login(browser, 'info@karateka.lt', 1440, 900);
  // v2.32: abi vietos be gilaus piešinio - stovi ir be nustatymo; tema - tik šiame puslapyje, paskyros tema nekeičiama
  const still = (z, id) => placed(z) && Math.abs(z.h - z.sch) <= 1 && z.img && pic(z, id);
  for (const [th, id] of PLACES) {
    const set = () => p.evaluate(th => { document.body.dataset.theme = th; document.body.classList.toggle('theme-dark', th === 'space'); }, th);
    const at = () => bg(p);
    await p.emulateMedia({ reducedMotion: 'no-preference' });
    await p.goto('naujienos.php'); await set();
    await go(p, 1);
    let z = await at();
    check(`${id}: stands still without the setting too (no deep picture)`, still(z, id), s(z));
    await p.emulateMedia({ reducedMotion: 'reduce' });
    z = await at();
    check(`${id}: setting switched on: still picture, nothing left on the page`, still(z, id), s(z));
    await p.reload(); await set();
    await go(p, 1);
    z = await at();
    check(`${id}: page opened with the setting: still picture`, still(z, id), s(z));
    await p.emulateMedia({ reducedMotion: 'no-preference' });
    z = await at();
    check(`${id}: setting switched off: still in place`, still(z, id), s(z));
  }
  noJsErrors(p);
});

test('other pages and the Dojo keep their picture as before', async ({ browser }) => {
  const p = await login(browser, 'info@karateka.lt', 1440, 900);
  for (const u of ['renginiai.php', 'admin/']) {
    await p.goto(u);
    await go(p, 1);
    const z = await bg(p);
    check(`${u}: fixed full-height layer`, !z.on && Math.abs(z.y) < 0.5 && Math.abs(z.h - z.vh) <= 1 && !z.v, s(z));
    if (u === 'admin/') {
      // The club dashboard uses its own quiet two-colour surface. A picture
      // here, an empty layer, or accidentally reaching another page is a bug.
      const gradient = await p.evaluate(() => {
        const bg = getComputedStyle(document.body, '::before').backgroundImage;
        return document.body.classList.contains('is-admin') && /^linear-gradient\(/.test(bg)
          && new Set(bg.match(/rgba?\([^)]+\)/g)).size >= 2;
      });
      check('admin: club surface without the game picture', gradient && !z.img, s(z));
    } else {
      check('events: still picture', z.img, s(z));
    }
  }
  await p.goto('dojo.php');
  const d = await p.evaluate(() => ({ on: document.body.classList.contains('fono-slinktis'), js: !!document.querySelector('script[src*="fono-slinktis"]'), v: document.body.style.getPropertyValue('--fs-y') }));
  check('Dojo: nothing of the travelling picture there', !d.on && !d.js && !d.v, s(d));
});
