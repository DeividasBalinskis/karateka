// Naujienos ir Pamokos: fono piešinys ketvirčiu aukštesnis už ekraną ir slenka kartu su puslapiu (themes.css „fono-slinktis“, assets/fono-slinktis.js).
// Viršuje matosi piešinio viršus, apačioje - apačia; kraštuose tarpų nėra, tekstas įskaitomas; „mažiau judesio“ - stovi vietoje; kiti puslapiai ir Dojo - kaip buvo.
const { test } = require('@playwright/test');
const { login, check, noJsErrors } = require('./helpers');
const { overPicture } = require('./ux-audit');

// Fonas (body::before), kai fono-slinktis.js jau perpiešė: poslinkis y, aukštis su atsarga, kraštai ekrane, kiek puslapis slenka
const bg = async p => {
  await p.waitForTimeout(150);   // vėlai įkelti paveikslėliai galėjo pakeisti puslapio ilgį - perskaičiuojama kitame kadre
  return p.evaluate(async () => {
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const c = getComputedStyle(document.body, '::before'), y = new DOMMatrix(c.transform).m42, top = parseFloat(c.top) || 0, h = parseFloat(c.height) + parseFloat(c.paddingBottom);
    return { y: Math.round(y * 10) / 10, h: Math.round(h), top: top + y, bottom: top + y + h, vh: innerHeight, max: document.documentElement.scrollHeight - innerHeight, sy: scrollY,
      img: /url\(/.test(c.backgroundImage), cover: /cover/.test(c.backgroundSize), side: document.documentElement.scrollWidth - innerWidth,
      on: document.body.classList.contains('fono-slinktis'), v: document.body.style.getPropertyValue('--fs-y') };
  });
};
const go = (p, f) => p.evaluate(f => window.scrollTo(0, f * (document.documentElement.scrollHeight - innerHeight)), f);
const want = z => Math.min(0.25 * z.vh, 0.5 * z.max);   // visa atsarga, bet ne greičiau nei pusė teksto greičio
const at = z => z.max > 0 ? z.sy / z.max * want(z) : 0;   // kur turi būti dabar: tiek pat dalių, kiek paslinkta
const s = o => JSON.stringify(o);

for (const [w, h] of [[375, 812], [1440, 900], [2560, 1440]]) {
  test(`news and lessons: the picture travels with the page, no gaps (${w} px)`, async ({ browser }) => {
    const p = await login(browser, 'info@karateka.lt', w, h);
    for (const u of ['naujienos.php', 'naujienos.php?id=1', 'pamokos.php']) {
      await p.goto(u);
      const a = await bg(p);
      check(`${u}: the same picture, a quarter taller than the screen, not stretched`, a.on && a.img && a.cover && Math.abs(a.h - 1.25 * a.vh) <= 2, s(a));
      check(`${u}: top of the page shows the top of the picture`, Math.abs(a.y) < 0.5, s(a));
      await go(p, 0.5); const m = await bg(p);
      await go(p, 1); const z = await bg(p);
      check(`${u}: bottom of the page shows the bottom of the picture`, Math.abs(z.y + want(z)) <= 1, s(z) + ' want ' + want(z));
      check(`${u}: halfway down - halfway`, z.max < 4 || (m.y < 0 && Math.abs(m.y + at(m)) <= 1), s(m) + ' want ' + at(m));
      check(`${u}: no gap at the top or bottom, no sideways scroll`, [a, m, z].every(q => q.top <= 0.5 && q.bottom >= q.vh - 0.5 && q.side <= 0), s([a, m, z]));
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
    check('a new theme keeps the place in the picture', Math.abs(z.y + want(z)) <= 1 && z.img, s(z));
    noJsErrors(p);
  });
}

test('less motion: the picture stands still, also when the setting changes while reading', async ({ browser }) => {
  const p = await login(browser, 'info@karateka.lt', 1440, 900);
  await p.goto('naujienos.php');
  await go(p, 1);
  let z = await bg(p);
  check('moves without the setting', z.y < -1, s(z));
  await p.emulateMedia({ reducedMotion: 'reduce' });
  z = await bg(p);
  check('setting switched on: today\'s still picture, nothing left on the page', Math.abs(z.y) < 0.5 && Math.abs(z.h - z.vh) <= 1 && !z.v && z.img, s(z));
  await p.reload();
  await go(p, 1);
  z = await bg(p);
  check('page opened with the setting: still picture', Math.abs(z.y) < 0.5 && Math.abs(z.h - z.vh) <= 1 && !z.v && z.img, s(z));
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  z = await bg(p);
  check('setting switched off: moves again', Math.abs(z.y + want(z)) <= 1 && z.y < -1, s(z));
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
