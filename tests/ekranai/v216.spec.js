// v2.16 ekranai: keli egzaminatoriai, Federacijai išsiųstas protokolas, parduotuvė (lankytojui ir administratoriui), užsakymai,
// sąskaitos (sąrašas, juodraštis, rekvizitai, PDF), komandinio kumite kovos skydelis (#187).
// Nuotraukos: ekranai-out/v216-<vardas>-<plotis>.png (375, 1280, 1440, 2560 px); PDF - ekranai-out/v216-saskaita.pdf.
const { test } = require('@playwright/test');
const path = require('path');
const fs = require('fs');
const { sql, login, nav, day } = require('../e2e/helpers');

const OUT = path.join(__dirname, '..', 'ekranai-out');
fs.mkdirSync(OUT, { recursive: true });
const SIZES = [[375, 812], [1280, 800], [1440, 900], [2560, 1440]];
const saved = (p) => p.waitForFunction(() => /Išsaugota/.test((document.querySelector('.save-state') || {}).textContent || ''), null, { timeout: 15000 }).catch(() => {});
const shot = async (p, name, w, full = true) => { await p.waitForTimeout(400); await p.screenshot({ path: path.join(OUT, `v216-${name}-${w}.png`), fullPage: full }); };

test.setTimeout(300000);

test('v2.16 screens', async ({ browser }) => {
  const a = await login(browser, 'info@karateka.lt', 1440, 900);

  // ---------- Egzamino protokolas: 2 dalyviai, 2 egzaminatoriai; išsiųstas Federacijai ----------
  sql(`INSERT INTO events (type, title, starts_on, start_time) VALUES ('exam', 'Egzaminas 8-5 kyu', '${day(12)}', '10:00')`);
  const ev = +sql("SELECT MAX(id) FROM events WHERE title = 'Egzaminas 8-5 kyu'");
  await a.goto(`admin/egzamino-protokolas.php?id=${ev}`);
  for (const n of ['Jonas Jonaitis', 'Ona Onaitė']) {
    await a.click('.prot-add summary');
    await a.fill('.prot-add-form input[name=name]', n);
    await nav(a, () => a.click('.prot-add-form button[type=submit]'));
  }
  await a.click('.prot-ex-add summary');
  await a.fill('.prot-ex-form input[name=ex_name]', 'Petras Egzaminatorius');
  await a.fill('.prot-ex-form input[name=ex_license]', 'L-77');
  await nav(a, () => a.click('.prot-ex-form button[type=submit]'));
  const r1 = +sql(`SELECT id FROM exam_protocol_rows WHERE event_id = ${ev} AND name = 'Jonas Jonaitis'`);
  const k = a.locator(`tr[data-row="${r1}"] .pi-score[data-f=kihon]`);
  await k.fill('7.2'); await k.press('Tab');
  await a.waitForFunction(() => /Išsaugota/.test(document.getElementById('protSaved').textContent)).catch(() => {});
  await nav(a, () => a.click('.prot-fed button[type=submit]'));

  // ---------- Parduotuvė: pavyzdinės prekės, kainos, viena nuotrauka, užsakymas ----------
  await a.goto('admin/parduotuve.php');
  await nav(a, () => a.click('form:has(input[value=samples]) button[type=submit]'));
  sql("UPDATE shop_items SET price = 35 WHERE name = 'Kimono vaikams'");
  sql("UPDATE shop_items SET price = 55, old_price = 65, is_featured = 1 WHERE name = 'Kimono suaugusiems'");
  sql("UPDATE shop_items SET price = 8 WHERE name = 'Diržas'");
  sql("UPDATE shop_items SET price = 25, stock = 'order' WHERE name LIKE 'Kumščių%'");
  sql("UPDATE shop_items SET price = 20 WHERE name = 'Sportinis krepšys'");
  sql("UPDATE shop_items SET stock = 'out' WHERE name = 'Kirkšnies apsauga'");
  const kim = +sql("SELECT id FROM shop_items WHERE name = 'Kimono vaikams'");
  await a.goto(`admin/parduotuve.php?preke=${kim}`);
  await a.setInputFiles('#shopItem input[type=file]', path.join(__dirname, '../../public_html/img/apie-1.jpg')).catch(() => {});
  await nav(a, () => a.click('#shopItem button[type=submit]:has-text("Išsaugoti")')).catch(() => {});
  const items = JSON.stringify([{ id: kim, name: 'Kimono vaikams', size: '130', qty: 1, price: 35 }, { id: 0, name: 'Diržas', size: '240', qty: 1, price: 8 }]);
  sql(`INSERT INTO shop_orders (token, name, phone, email, note, items, total) VALUES ('${'a'.repeat(24)}', 'Rūta Pirkėja', '+37060000000', 'ruta@example.test', 'Ugnei, 128 cm, atsiimsime antradienį', '${items}', 43)`);

  // ---------- Sąskaitos: rekvizitai, juodraštis ----------
  const seller = JSON.stringify({ name: 'Sporto klubas „Karateka“', code: '300000000', address: 'Testo g. 1, Vilnius', iban: 'LT00 0000 0000 0000 0000', series: 'KA', start: 1, due_days: 14 });
  sql(`INSERT INTO site_settings (name, value) VALUES ('invoice_seller', '${seller}') ON DUPLICATE KEY UPDATE value = VALUES(value)`);
  const lines = JSON.stringify([{ text: 'Kimono vaikams (130)', qty: 1, unit: 'vnt.', price: 35 }, { text: 'Diržas (240)', qty: 1, unit: 'vnt.', price: 8 }, { text: 'Treniruotės, gruodis', qty: 1, unit: 'mėn.', price: 40 }]);
  sql(`INSERT INTO invoices (buyer_name, buyer_email, buyer_address, items, total, note) VALUES ('Rūta Pirkėja', 'ruta@example.test', 'Vilniaus g. 5, Vilnius', '${lines}', 83, 'Užsakymas Nr. 0001')`);
  const inv = +sql("SELECT MAX(id) FROM invoices");
  const pdf = await a.request.get(`admin/saskaitos.php?pdf=${inv}`);
  fs.writeFileSync(path.join(OUT, 'v216-saskaita.pdf'), await pdf.body());

  // ---------- Budo: komandinis kumite, komandose po 4 ----------
  await a.goto('admin/varzybos.php');
  await nav(a, () => a.click('text=🎲 Sukurti test varžybas'));
  const tid = +sql('SELECT MAX(id) FROM tournaments');
  await a.goto(`admin/varzybu-sistema.php?id=${tid}`);
  await saved(a); await a.waitForTimeout(1500);
  const st = JSON.parse(sql(`SELECT state FROM tournaments WHERE id = ${tid}`));
  const ki = st.categories.findIndex((c) => c.team && c.competitors.length >= 2 && c.draw && c.draw.slots);
  let teamCat = null;
  if (ki >= 0) {
    teamCat = st.categories[ki];
    const adds = teamCat.competitors.map((comp) => {
      const t = st.teams[comp.id];
      const extra = Object.keys(st.people).find((id) => !t.members.includes(id) && st.people[id].club === t.club) || Object.keys(st.people).find((id) => !t.members.includes(id));
      return `'$.teams.${comp.id}.members', '${extra}'`;
    });
    sql(`UPDATE tournaments SET state = JSON_ARRAY_APPEND(JSON_SET(state, '$.categories[${ki}].discipline', 'kumite', '$.categories[${ki}].draw.results', JSON_OBJECT(), '$.categories[${ki}].draw.scores', JSON_OBJECT()), ${adds.join(', ')}) WHERE id = ${tid}`);
  }

  for (const [w, h] of SIZES) {
    const p = await login(browser, 'info@karateka.lt', w, h);
    await p.goto(`admin/egzamino-protokolas.php?id=${ev}`);
    await p.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
    await p.reload();
    await shot(p, 'protokolas-vidurkis', w);
    await p.locator('#protEx .ex-chip:not(.ex-avg)').nth(1).click().catch(() => {});
    await shot(p, 'protokolas-egzaminatorius2', w, false);
    await p.goto(`admin/federacija.php?skiltis=protokolai`);
    await shot(p, 'federacija-protokolai', w, false);
    await p.goto(`admin/federacija.php?protokolas=${ev}`);
    await shot(p, 'federacija-protokolas', w);

    await p.goto('parduotuve.php');
    await shot(p, 'parduotuve', w);
    const bag = p.locator('.shop-card', { hasText: 'Sportinis krepšys' }).locator('.shop-add');
    if (await bag.count()) await bag.click();
    const kc = p.locator('.shop-card', { hasText: 'Kimono vaikams' });
    if (await kc.locator('.shop-size').count()) { await kc.locator('.shop-size').selectOption({ index: 2 }); await kc.locator('.shop-add').click(); }
    await shot(p, 'parduotuve-krepselis', w, false);
    await p.goto('parduotuve.php#uzsakymas');
    await p.waitForTimeout(300);
    await shot(p, 'parduotuve-forma', w, false);
    await p.goto(`parduotuve.php?uzsakymas=${'a'.repeat(24)}`);
    await shot(p, 'parduotuve-aciu', w, false);
    await p.goto('admin/parduotuve.php');
    await shot(p, 'admin-prekes', w);
    await p.goto(`admin/parduotuve.php?preke=${kim}`);
    await shot(p, 'admin-preke', w);
    await p.goto('admin/parduotuve.php?skiltis=uzsakymai');
    await shot(p, 'admin-uzsakymai', w);
    await p.goto('admin/parduotuve.php?skiltis=nustatymai');
    await shot(p, 'admin-parduotuve-nustatymai', w, false);

    await p.goto('admin/saskaitos.php');
    await shot(p, 'saskaitos', w, false);
    await p.goto(`admin/saskaitos.php?id=${inv}`);
    await shot(p, 'saskaita-juodrastis', w);
    await p.goto('admin/saskaitos.php?skiltis=rekvizitai');
    await shot(p, 'saskaitos-rekvizitai', w);

    if (teamCat) {
      await p.goto(`admin/varzybu-sistema.php?id=${tid}`);
      await saved(p);
      await p.click('#tab-live');
      if (await p.locator('#run').isVisible()) await p.click('#run-back');
      if (await p.locator('#area-pick.ask [data-my-area="all"]').count()) await p.click('#area-pick.ask [data-my-area="all"]');
      await p.locator(`[data-open-cat="${teamCat.id}"]`).first().click().catch(() => {});
      await p.waitForSelector('#run:not([hidden])', { timeout: 8000 }).catch(() => {});
      const bo = p.locator('#draw-view .bout-open').first();
      if (await bo.count()) {
        await bo.click();
        await p.waitForSelector('#bout:not([hidden]) .bt-round', { timeout: 8000 }).catch(() => {});
        await p.click('#bout [data-pt="a|2"]').catch(() => {});
        await p.click('#bt-next').catch(() => {});
        await shot(p, 'komandinis-kumite', w, false);
      }
    }
    await p.close();
  }
});
