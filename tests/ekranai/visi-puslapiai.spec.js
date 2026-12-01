// Visų puslapių nuotraukos projekto ataskaitai: kiekviena rolė apeina meniu ir nuorodas (2 lygiai), kiekvienas puslapis -
// vienas paveikslėlis (kompiuteris 1440 ir telefonas 375 greta) ir faktai (pavadinimas, įkėlimo laikas, JS klaidos, UX patikra).
// Puslapis fotografuojamas tos rolės, kuri jį randa pirma: svečias → narys → tėvai → adminas → treneris.
// Išvestis: ekranai-out/visi/NNN-*.jpg ir ekranai-out/visi/manifest.json. Paleisti: Actions → „Ekrano nuotraukos“, spec ekranai/visi-puslapiai.spec.js
const { test } = require('@playwright/test');
const path = require('path');
const fs = require('fs');
const { sql, login, nav, closeCelebrate } = require('../e2e/helpers');
const { audit, covered, shape, SKIP } = require('../e2e/ux-audit');

const OUT = path.join(__dirname, '..', 'ekranai-out', 'visi');
const MAN = path.join(OUT, 'manifest.json');
fs.mkdirSync(OUT, { recursive: true });
const readMan = () => { try { return JSON.parse(fs.readFileSync(MAN, 'utf8')); } catch (e) { return { pages: [] }; } };
const roles = [
  [null, 'svečias', ['index.php', 'tvarkarastis.php', 'kontaktai.php', 'renginiai.php', 'naujienos.php', 'pamokos.php', 'varzybos.php', 'ltkf/', 'registracija.php', 'prisijungti.php', 'uzklausa.php', 'privatumas.php'], 70],
  ['narys@karateka.test', 'narys', ['paskyra.php', 'index.php', 'egzaminas.php', 'klausimai.php'], 40],
  ['tevai@karateka.test', 'tėvai', ['paskyra.php', 'index.php'], 40],
  ['info@karateka.lt', 'adminas', ['admin/', 'admin/nustatymai.php', 'admin/varzybos.php', 'admin/parduotuve.php', 'admin/saskaitos.php', 'admin/federacija.php', 'admin/egzaminai.php', 'admin/testavimas.php', 'parduotuve.php', 'paskyra.php', 'ltkf/'], 210],
  ['treneris@karateka.test', 'treneris', ['admin/', 'admin/nustatymai.php', 'paskyra.php'], 40],
];

test.setTimeout(30 * 60 * 1000);

test('setup: test competition and shop samples', async ({ browser }) => {
  fs.writeFileSync(MAN, JSON.stringify({ made: new Date().toISOString(), pages: [] }));
  const a = await login(browser, 'info@karateka.lt', 1440, 900);
  await a.goto('admin/varzybos.php');
  await nav(a, () => a.click('text=🎲 Sukurti test varžybas')).catch(() => {});
  const tid = +sql('SELECT MAX(id) FROM tournaments');
  if (tid) { await a.goto(`admin/varzybu-sistema.php?id=${tid}`); await a.waitForTimeout(2500); }
  await a.goto('admin/parduotuve.php');
  await nav(a, () => a.click('form:has(input[value=samples]) button[type=submit]')).catch(() => {});
  sql("UPDATE shop_items SET price = 35 WHERE name = 'Kimono vaikams'");
  sql("UPDATE shop_items SET price = 55 WHERE name = 'Kimono suaugusiems'");
  sql("UPDATE shop_items SET price = 8 WHERE name = 'Diržas'");
});

for (const [email, role, start, max] of roles) {
  test(`pages for ${role}`, async ({ browser }) => {
    const man = readMan(), done = new Set(man.pages.map(p => p.shape));
    const page = await login(browser, email, 375, 812);
    const comp = await page.context().newPage();
    page.on('dialog', d => d.dismiss().catch(() => {}));
    const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:8088/').href;
    const seen = new Set(), queue = start.map(p => ({ url: new URL(p, base).href, depth: 0 }));
    let visited = 0;
    while (queue.length && visited < max) {
      const { url, depth } = queue.shift();
      const key = shape(url);
      if (seen.has(key)) continue;
      seen.add(key);
      const shots = {}, facts = { role, shape: key, href: url.replace(base, ''), js: [], ux: {}, uxItems: [] };
      let links = [];
      for (const [w, h] of [[375, 812], [1440, 900]]) {
        await page.setViewportSize({ width: w, height: h });
        page.jsErrors.length = 0;
        let res = null;
        try { res = await page.goto(url, { waitUntil: 'load', timeout: 20000 }); } catch (e) { facts.error = e.message.split('\n')[0]; break; }
        if (new URL(page.url()).origin !== new URL(base).origin) { facts.error = 'kita svetainė'; break; }
        if (w === 375) {
          facts.status = res ? res.status() : 0;
          facts.final = page.url().replace(base, '');
          links = await page.$$eval('a[href]', as => as.map(a => a.href));
        }
        await closeCelebrate(page);
        await page.waitForTimeout(350);
        if (w === 1440) {
          Object.assign(facts, await page.evaluate(() => ({
            title: document.title, h1: ((document.querySelector('h1') || {}).innerText || '').trim().slice(0, 90),
            ms: Math.round((performance.getEntriesByType('navigation')[0] || {}).duration || 0),
            nodes: document.getElementsByTagName('*').length,
          })));
        }
        const rows = await page.evaluate(audit, { w, first: w === 375 }).catch(() => []);
        rows.push(...await page.evaluate(covered, { bottom: false }).catch(() => []));
        for (const [rule, el, text, extra] of rows) {
          facts.ux[rule] = (facts.ux[rule] || 0) + 1;
          if (facts.uxItems.length < 12 && rule !== 'contrast-soft') facts.uxItems.push(`${rule} @${w}: ${el} „${text}“ ${extra}`.trim());
        }
        facts.js.push(...page.jsErrors.map(e => `@${w}: ${e}`.slice(0, 160)));
        shots[w] = (await page.screenshot({ type: 'png' })).toString('base64');
      }
      // Tas pats puslapis jau nufotografuotas kitos rolės, arba nukreipė į prisijungimą / kitur - nuorodos vis tiek imamos
      const finalShape = facts.final ? shape(new URL(facts.final, base).href) : key;
      const dup = done.has(key) || (finalShape !== key && done.has(finalShape)) || /prisijungti\.php/.test(facts.final || '') && email;
      if (!facts.error && shots[375] && shots[1440] && !dup) {
        visited++;
        const n = String(readMan().pages.length + 1).padStart(3, '0');
        const file = `${n}-${key.replace(/^\//, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 60) || 'index'}.jpg`;
        await comp.setViewportSize({ width: 1329, height: 650 });
        await comp.setContent(`<html><body style="margin:0;padding:10px;display:flex;gap:10px;background:#d9d6cf">
          <img src="data:image/png;base64,${shots[1440]}" style="width:1008px;height:630px;display:block;border-radius:4px">
          <img src="data:image/png;base64,${shots[375]}" style="width:291px;height:630px;display:block;border-radius:4px"></body></html>`);
        await comp.waitForTimeout(100);
        fs.writeFileSync(path.join(OUT, file), await comp.screenshot({ type: 'jpeg', quality: 72 }));
        facts.file = file;
        const m = readMan(); m.pages.push(facts); fs.writeFileSync(MAN, JSON.stringify(m, null, 1));
        done.add(key); if (finalShape !== key) done.add(finalShape);
      }
      if (depth >= 2) continue;
      for (const l of links) {
        let u; try { u = new URL(l); } catch (e) { continue; }
        u.hash = '';
        if (!u.href.startsWith(base) || SKIP.test(u.href) || seen.has(shape(u.href))) continue;
        queue.push({ url: u.href, depth: depth + 1 });
      }
    }
    console.log(`${role}: nufotografuota ${visited}, liko eilėje ${queue.length}`);
  });
}
