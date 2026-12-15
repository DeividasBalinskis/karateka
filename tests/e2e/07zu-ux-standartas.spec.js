// UX ir dizaino standartas (docs/standartai.md 8 ir 11.4) visuose puslapiuose, kuriuos randa kiekviena rolė (meniu ir nuorodos, 2 lygiai).
// Kiekvienas puslapis įkeliamas telefono pločiu (375) ir tikrinamas 375 / 768 / 1280 / 1440 / 2560 px:
//   scroll   - slinkimas į šoną (8.5)                     hidden  - elementas su „hidden“ vis tiek rodomas (8.9)
//   target   - liečiama vieta < 44×44 iki 1366 px (8.6)    target-min - < 24×24 (per maža bet kam)
//   font16   - formos laukelio tekstas < 16 px telefone ir planšetėje (8.6; iPhone paspaudus priartina puslapį)
//   cover    - plaukiojantis elementas uždengia pagrindinį mygtuką ir jo neatidengsi paslinkęs (8.8)
//   clip     - mygtuko tekstas nukirptas                   name    - mygtukas ar nuoroda be pavadinimo (ekrano skaitytuvui)
//   label    - laukelis be pavadinimo                       img     - neįsikėlęs paveikslėlis
//   text     - ekrane „undefined“, „NaN“, „[object Object]“
//   contrast - teksto kontrastas < 3:1 (sunku perskaityti); contrast-soft - < 4,5:1 (WCAG AA mažam tekstui, tik ataskaitai)
//   header   - antraštė telefone aukštesnė nei 160 px (8.4)
//   uneven   - greta esantys ženkliukų mygtukai nevienodo dydžio     cards - vienos eilutės kortelės nevienodo aukščio
//   over     - tekstą uždengia kitas elementas (pvz. ženkliukas ant skaičiaus). Tekstas virš piešinio visose temose - 07zx.
// HARD - taisyklės, dėl kurių testas krenta; kitos - tik ataskaitoje (CI žurnale, sugrupuotos pagal komponentą).
const { test, expect } = require('@playwright/test');
const { login } = require('./helpers');
const { audit, covered, shape, SKIP } = require('./ux-audit');

// target (24-44 px), contrast-soft ir header - tik ataskaitoje: jiems reikia dizaino sprendimo (dauguma mygtukų dabar 40 px; LTKF antraštė su logotipu)
const HARD = ['scroll', 'hidden', 'img', 'text', 'cover', 'clip', 'name', 'label', 'font16', 'contrast', 'target-min', 'uneven', 'cards', 'over'];
const WIDTHS = [[375, 812], [768, 1024], [1280, 800], [1440, 900], [2560, 1440]];
const roles = [
  ['info@karateka.lt', 'admin', ['index.php', 'admin/', 'admin/nustatymai.php', 'admin/varzybos.php', 'paskyra.php', 'ltkf/', 'parduotuve.php', 'admin/parduotuve.php', 'admin/saskaitos.php', 'admin/federacija.php'], 260],
  ['treneris@karateka.test', 'coach', ['index.php', 'admin/', 'admin/nustatymai.php', 'paskyra.php'], 120],
  ['tevai@karateka.test', 'parent', ['index.php', 'paskyra.php'], 80],
  ['narys@karateka.test', 'member', ['index.php', 'paskyra.php'], 80],
  [null, 'guest', ['index.php', 'varzybos.php', 'renginiai.php', 'ltkf/', 'naujienos.php', 'pamokos.php'], 80],
];

for (const [email, role, start, max] of roles) {
  test(`UX standard on every page for ${role} (375-2560 px)`, async ({ browser }) => {
    test.setTimeout(20 * 60 * 1000);
    const page = await login(browser, email, 375, 812);
    const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:8088/').href;
    page.on('dialog', d => d.dismiss().catch(() => {}));
    const seen = new Set(), queue = start.map(p => ({ url: new URL(p, base).href, depth: 0 })), found = new Map();
    let visited = 0;
    while (queue.length && visited < max) {
      const { url, depth } = queue.shift();
      const key = shape(url);
      if (seen.has(key)) continue;
      seen.add(key);
      await page.setViewportSize({ width: 375, height: 812 });
      try { await page.goto(url, { waitUntil: 'load', timeout: 20000 }); } catch (e) { continue; }   // failai ir klaidos - 07zn
      if (new URL(page.url()).origin !== new URL(base).origin) continue;
      visited++;
      await page.waitForTimeout(150);
      await page.waitForFunction(() => !document.querySelector('.dl.enter'), null, { timeout: 5000 }).catch(() => {});   // Dojo: kol veikėjas ateina, mygtukai dar permatomi - jų nepamatuotų
      const links = await page.$$eval('a[href]', as => as.map(a => a.href));
      for (const [w, h] of WIDTHS) {
        if (w !== 375) await page.setViewportSize({ width: w, height: h });
        await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
        const rows = await page.evaluate(audit, { w, first: w === 375 }).catch(() => []);
        rows.push(...await page.evaluate(covered, { bottom: false }).catch(() => []));
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
        rows.push(...await page.evaluate(covered, { bottom: true }).catch(() => []));
        await page.evaluate(() => window.scrollTo(0, 0));
        for (const [rule, el, text, extra] of rows) {
          const k = [rule, key, el, text].join('|');
          if (!found.has(k)) found.set(k, { rule, page: key, el, text, extra, widths: [] });
          if (!found.get(k).widths.includes(w)) found.get(k).widths.push(w);
        }
      }
      if (depth >= 2) continue;
      for (const l of links) {
        let u; try { u = new URL(l); } catch (e) { continue; }
        u.hash = '';
        if (!u.href.startsWith(base) || SKIP.test(u.href) || seen.has(shape(u.href))) continue;
        queue.push({ url: u.href, depth: depth + 1 });
      }
    }
    // Ataskaita: taisyklė → komponentas (elementas) → kiek puslapių, pavyzdžiai
    const all = [...found.values()], lines = [`${role}: patikrinta ${visited} puslapių × ${WIDTHS.length} pločiai`];
    for (const rule of [...new Set(all.map(f => f.rule))].sort()) {
      const list = all.filter(f => f.rule === rule), groups = new Map();
      for (const f of list) { if (!groups.has(f.el)) groups.set(f.el, []); groups.get(f.el).push(f); }
      lines.push(`  [${rule}] ${list.length} (${groups.size} komponentai)${HARD.includes(rule) ? '' : ' - tik ataskaita'}`);
      for (const [el, fs] of [...groups.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, 25)) {
        const pages = [...new Set(fs.map(f => f.page))];
        lines.push(`    ${el} ×${fs.length} - ${pages.slice(0, 3).join(', ')}${pages.length > 3 ? ' +' + (pages.length - 3) : ''} | „${fs[0].text}“ ${fs[0].extra} @${fs[0].widths.join('/')}`);
      }
    }
    console.log(lines.join('\n'));
    // Dojo - pagal tas pačias taisykles, kaip ir visa svetainė
    const hard = all.filter(f => HARD.includes(f.rule)).map(f => `${f.rule} ${f.page} ${f.el} „${f.text}“ ${f.extra} @${f.widths.join('/')}`);
    expect(hard.length, hard.slice(0, 60).join('\n')).toBe(0);
  });
}
