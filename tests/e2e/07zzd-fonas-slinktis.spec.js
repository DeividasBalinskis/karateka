// Naujienos ir Pamokos: fono piešinys ketvirčiu aukštesnis už ekraną ir slenka kartu su puslapiu (themes.css „fono-slinktis“, assets/fono-slinktis.js).
// Viršuje matosi piešinio viršus, apačioje - apačia; kraštuose tarpų nėra, tekstas įskaitomas; „mažiau judesio“ - stovi vietoje; kiti puslapiai ir Dojo - kaip buvo.
// v2.25 Dojo vieta (body.scena, assets/vietos.js): tas pats vaizdas, kaip Dojo (kamera - 07zzm), stovi vietoje; gilus piešinys (places-v225/deep/) - slenkant leidžiamasi
// juo žemyn iki jo apačios (trumpame puslapyje mažiau), ne greičiau nei 0,8 teksto greičio. Kur vietos nėra - kaip anksčiau.
const { test } = require('@playwright/test');
const { login, check, noJsErrors } = require('./helpers');
const { overPicture } = require('./ux-audit');

// Fonas (body::before), kai fono-slinktis.js jau perpiešė: poslinkis y, aukštis su atsarga, kraštai ekrane, kiek puslapis slenka; scena - v2.25 vieta (kamera, gylis)
const bg = async p => {
  await p.waitForTimeout(150);   // vėlai įkelti paveikslėliai galėjo pakeisti puslapio ilgį - perskaičiuojama kitame kadre
  return p.evaluate(async () => {
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const b = document.body, c = getComputedStyle(b, '::before'), M = new DOMMatrix(c.transform), y = M.m42, top = parseFloat(c.top) || 0, h = parseFloat(c.height) + parseFloat(c.paddingBottom);
    const v = k => parseFloat(b.style.getPropertyValue(k)) || 0, hd = document.querySelector('.site-header');
    return { y: Math.round(y * 10) / 10, h: Math.round(h), top: top + y, bottom: top + y + h, vh: innerHeight, max: document.documentElement.scrollHeight - innerHeight, sy: scrollY,
      img: /url\(/.test(c.backgroundImage), cover: /cover/.test(c.backgroundSize), side: document.documentElement.scrollWidth - innerWidth,
      on: b.classList.contains('fono-slinktis'), v: b.style.getPropertyValue('--fs-y'),
      scena: b.classList.contains('scena'), g: parseFloat(getComputedStyle(b).getPropertyValue('--gylis')) || 1, sch: v('--sc-h'), scy: v('--sc-y'),
      left: M.m41 + (parseFloat(c.left) || 0), width: parseFloat(c.width), head: hd ? hd.offsetTop + hd.offsetHeight : 0 };
  });
};
const go = (p, f) => p.evaluate(f => window.scrollTo(0, f * (document.documentElement.scrollHeight - innerHeight)), f);
// kiek piešinys gali nusileisti: v2.25 gilus - iki likusio piešinio apačios (gylis: platus 2, stačias - išmatuotas kiekvienai vietai), negilus stovi; senas - ketvirtis ekrano
const room = z => z.scena ? (z.g > 1 ? Math.max(0, Math.floor(z.scy + z.sch * z.g - z.vh)) : 0) : 0.25 * z.vh;
const want = z => Math.min(room(z), (z.scena ? 0.8 : 0.5) * z.max);   // visa atsarga, bet ne greičiau nei 0,8 (Dojo vieta) ar pusė (senas) teksto greičio
const at = z => z.max > 0 ? z.sy / z.max * want(z) : 0;   // kur turi būti dabar: tiek pat dalių, kiek paslinkta
const base = z => z.scena ? z.scy : 0;   // piešinio poslinkis puslapio viršuje: v2.25 - kaip Dojo (viršus ties antrašte), senas - 0
const s = o => JSON.stringify(o);

for (const [w, h] of [[375, 812], [1440, 900], [2560, 1440]]) {
  test(`news and lessons: the picture travels with the page, no gaps (${w} px)`, async ({ browser }) => {
    const p = await login(browser, 'info@karateka.lt', w, h);
    for (const u of ['naujienos.php', 'naujienos.php?id=1', 'pamokos.php']) {
      await p.goto(u);
      const a = await bg(p);
      if (a.scena) check(`${u}: the Dojo place, as in the Dojo (deep - its measured depth, the top stage on screen), not stretched`, a.on && a.img && !a.cover && a.sch > 0 && Math.abs(a.h - a.sch * a.g) <= 1, s(a));
      else check(`${u}: the same picture, a quarter taller than the screen, not stretched`, a.on && a.img && a.cover && Math.abs(a.h - 1.25 * a.vh) <= 2, s(a));
      check(`${u}: top of the page shows the top of the picture`, Math.abs(a.y - base(a)) < 0.5, s(a));
      await go(p, 0.5); const m = await bg(p);
      await go(p, 1); const z = await bg(p);
      check(`${u}: bottom of the page shows the bottom of the picture`, Math.abs(z.y - base(z) + want(z)) <= 1, s(z) + ' want ' + want(z));
      check(`${u}: halfway down - halfway`, z.max < 4 || !want(m) || (m.y < base(m) && Math.abs(m.y - base(m) + at(m)) <= 1), s(m) + ' want ' + at(m));
      check(`${u}: no gap at the top (under the header for the Dojo place) or bottom, no sideways scroll`, [a, m, z].every(q => q.top <= (q.scena ? q.head : 0) + 0.5 && q.bottom >= q.vh - 0.5 && q.side <= 0 && (!q.scena || q.left <= 0.5 && q.left + q.width >= w - 0.5)), s([a, m, z]));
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
    const themes = await p.evaluate(() => [...new Set([...document.querySelectorAll('[data-theme-id]')].map(b => b.dataset.themeId))].map(id => [id, document.querySelector(`[data-theme-id="${id}"]`).dataset.dark === '1']));
    check('thirteen themes to check', themes.length >= 13, themes.map(t => t[0]).join(' '));
    await go(p, 1);
    const worse = [], before = [];
    for (const [t, dark] of themes) {
      await p.evaluate(async ([t, dark]) => {
        document.body.dataset.theme = t; document.body.classList.toggle('theme-dark', dark);
        const m = getComputedStyle(document.body, '::before').backgroundImage.match(/url\("([^"]+)"\)/);
        if (m) { const i = new Image(); i.src = m[1]; await i.decode().catch(() => {}); }
      }, [t, dark]);
      await p.waitForTimeout(350);
      await p.emulateMedia({ reducedMotion: 'reduce' }); await bg(p);   // šiandienos vaizdas: piešinys stovi
      const still = await lows(p);
      await p.emulateMedia({ reducedMotion: 'no-preference' }); await bg(p);
      const now = await lows(p);
      for (const [k, v] of now) { const was = still.has(k) ? still.get(k) : 3.6; (v < was - 0.2 ? worse : before).push(`${t}: ${v} (stovint ${still.has(k) ? still.get(k) : '≥3.6'}) ${k}`); }
    }
    if (before.length) console.log(`  ${w} px - blankūs ir ant stovinčio piešinio (taip buvo ir anksčiau): ${before.join(' | ')}`);
    check('no text is harder to read than over the still picture', !worse.length, worse.slice(0, 12).join(' | '));
    const z = await bg(p);
    check('a new theme keeps the place in the picture', Math.abs(z.y - base(z) + want(z)) <= 1 && z.img, s(z));
    noJsErrors(p);
  });
}

test('less motion: the picture stands still, also when the setting changes while reading', async ({ browser }) => {
  const p = await login(browser, 'info@karateka.lt', 1440, 900);
  // gamta (02 „Už krioklio“): įkėlus gilų piešinį - slenkantis; tik šiame puslapyje, paskyros tema nekeičiama
  const nature = () => p.evaluate(() => { delete document.documentElement.dataset.vieta; document.body.dataset.theme = 'nature'; document.body.classList.remove('theme-dark'); });
  const moves = z => z.scena ? room(z) > 1 : true;   // v2.25 vieta be gylio stovi ir be nustatymo
  const still = z => Math.abs(z.y - base(z)) < 0.5 && (z.scena ? Math.abs(z.h - z.sch * z.g) <= 1 : Math.abs(z.h - z.vh) <= 1) && !z.v && z.img;
  await p.goto('naujienos.php'); await nature();
  await go(p, 1);
  let z = await bg(p);
  check('moves without the setting (a place without depth stands)', moves(z) ? z.y - base(z) < -1 : still(z), s(z));
  await p.emulateMedia({ reducedMotion: 'reduce' });
  z = await bg(p);
  check('setting switched on: today\'s still picture, nothing left on the page', still(z), s(z));
  await p.reload(); await nature();
  await go(p, 1);
  z = await bg(p);
  check('page opened with the setting: still picture', still(z), s(z));
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  z = await bg(p);
  check('setting switched off: moves again', moves(z) ? Math.abs(z.y - base(z) + want(z)) <= 1 && z.y - base(z) < -1 : still(z), s(z));
  noJsErrors(p);
});

test('other pages and the Dojo keep their picture as before', async ({ browser }) => {
  const p = await login(browser, 'info@karateka.lt', 1440, 900);
  for (const u of ['renginiai.php', 'admin/']) {
    await p.goto(u);
    await go(p, 1);
    const z = await bg(p);
    check(`${u}: still picture, screen high`, !z.on && Math.abs(z.y) < 0.5 && Math.abs(z.h - z.vh) <= 1 && !z.v && z.img, s(z));
  }
  await p.goto('dojo.php');
  const d = await p.evaluate(() => ({ on: document.body.classList.contains('fono-slinktis'), js: !!document.querySelector('script[src*="fono-slinktis"]'), v: document.body.style.getPropertyValue('--fs-y') }));
  check('Dojo: nothing of the travelling picture there', !d.on && !d.js && !d.v, s(d));
});
