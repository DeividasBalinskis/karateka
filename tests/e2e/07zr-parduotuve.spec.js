// v2.16 (Denis): parduotuvė - administratorius prideda kategoriją ir prekę (kaina, dydžiai, nuotrauka), keičia vietą (↑ ↓),
// atidaro parduotuvę lankytojams; svečias telefone įsideda į krepšelį ir pateikia užsakymą; administratorius jį patvirtina; sąskaita iš užsakymo.
const path = require('path');
const { test } = require('@playwright/test');
const { sql, login, nav, check, noJsErrors, flashes, BASE_URL } = require('./helpers');

async function mails(to) {
  try {
    const r = await fetch('http://127.0.0.1:8025/api/v1/search?query=' + encodeURIComponent('to:' + to));
    return r.ok ? (await r.json()).messages || [] : null;
  } catch (e) { return null; }   // be Mailpit - laiškų nepatikrinsime
}

test('shop: admin adds and places items, a guest orders on a phone, admin confirms', async ({ browser }) => {
  sql("DELETE FROM site_settings WHERE name IN ('shop_open', 'shop_info')");
  const a = await login(browser, 'info@karateka.lt', 1440, 900);

  // Kategorija ir dvi prekės
  await a.goto('admin/parduotuve.php');
  await a.evaluate(() => { const d = document.querySelector('.sa-newcat'); if (d) d.open = true; });
  await a.fill('.sa-newcat input[name=name]', 'E2E kategorija');
  await a.fill('.sa-newcat input[name=icon]', '🥋');
  await nav(a, () => a.click('.sa-newcat button[type=submit]'));
  const cat = +sql("SELECT MAX(id) FROM shop_categories WHERE name = 'E2E kategorija'");
  check('category created', cat > 0);

  await a.goto(`admin/parduotuve.php?preke=nauja&kat=${cat}`);
  await a.fill('#shopItem input[name=name]', 'E2E kimono');
  await a.fill('#shopItem input[name=summary]', 'Baltas, medvilnė');
  await a.fill('#shopItem input[name=price]', '35,50');
  await a.fill('#shopItem input[name=sizes]', '120, 130');
  await a.setInputFiles('#shopItem input[type=file]', path.join(__dirname, '../../public_html/img/apie-1.jpg'));
  await nav(a, () => a.click('#shopItem button[type=submit]:has-text("Išsaugoti")'));
  const kimono = +sql("SELECT MAX(id) FROM shop_items WHERE name = 'E2E kimono'");
  check('item saved with price, sizes and a photo', sql(`SELECT CONCAT(price, '|', sizes, '|', category_id, '|', photos LIKE '%.jpg%') FROM shop_items WHERE id = ${kimono}`) === `35.50|120, 130|${cat}|1`);

  await a.goto(`admin/parduotuve.php?preke=nauja&kat=${cat}`);
  await a.fill('#shopItem input[name=name]', 'E2E diržas');
  await a.fill('#shopItem input[name=price]', '8');
  await nav(a, () => a.click('#shopItem button[type=submit]:has-text("Išsaugoti")'));
  const belt = +sql("SELECT MAX(id) FROM shop_items WHERE name = 'E2E diržas'");

  // Vieta: diržas ↑ - pirmas kategorijoje (išsaugoma iš karto)
  const order = () => sql(`SELECT GROUP_CONCAT(id ORDER BY sort, id) FROM shop_items WHERE category_id = ${cat} AND deleted_at IS NULL`);
  check('kimono first', order() === `${kimono},${belt}`, order());
  await a.click(`#p${belt} [data-mv="-1"]`);
  await a.waitForFunction(() => /Išsaugota/.test(document.getElementById('saSaved').textContent));
  check('belt moved up', order() === `${belt},${kimono}`, order());
  await a.reload();
  check('place kept after reload', (await a.locator(`.sa-list[data-cat="${cat}"] .sa-item`).first().getAttribute('data-id')) === String(belt));

  // Svečias: kol uždaryta - nėra
  const g = await login(browser, null, 375, 812);
  const closed = await g.goto('parduotuve.php');
  check('closed shop is not public', closed.status() === 404);

  // Atidaryti lankytojams
  await a.goto('admin/parduotuve.php?skiltis=nustatymai');
  await a.check('input[name=shop_open]');
  await a.fill('textarea[name=shop_info]', 'Atsiimsite treniruotėje.');
  await nav(a, () => a.click('form:has(input[value=settings]) button[type=submit]'));
  check('opened', sql("SELECT value FROM site_settings WHERE name = 'shop_open'") === '1');

  // Svečias telefone: krepšelis ir užsakymas
  await g.goto('parduotuve.php');
  check('shop text', (await g.textContent('.page-head')).includes('Atsiimsite treniruotėje.'));
  const card = g.locator(`.shop-card[data-id="${kimono}"]`).first();
  await card.locator('.shop-add').click();
  check('size is required', await card.locator('.shop-size.need').count() === 1);
  await card.locator('.shop-size').selectOption('130');
  await card.locator('.shop-add').click();
  await card.locator('.shop-add').click();
  check('cart bar shows 2 items', (await g.textContent('#shopBar')).replace(/\s+/g, ' ').includes('2 · 71 €'), await g.textContent('#shopBar'));
  const noScroll = await g.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
  check('no sideways scroll on a phone', noScroll);
  // „Užsakyti“ juosta pasislepia, kai užsakymo forma jau matoma (trumpame puslapyje - iš karto), todėl - tiesiai prie formos
  if (await g.locator('#shopBar').isVisible()) await g.click('#shopBar a'); else await g.locator('#uzsakymas').scrollIntoViewIfNeeded();
  await g.locator('#shopCart [data-q="-1"]').click();
  check('quantity −1', (await g.textContent('#shopTotal')).includes('35,5 €'));
  await g.reload();
  check('cart kept on the device', (await g.textContent('#shopTotal')).includes('35,5 €'));
  await g.fill('#shopForm input[name=name]', 'Pirkėjas Testinis');
  await g.fill('#shopForm input[name=phone]', '+37060000001');
  await g.fill('#shopForm input[name=email]', 'pirkejas@example.test');
  await g.fill('#shopForm textarea[name=note]', 'Vaikui Jonui');
  await g.waitForTimeout(3100);   // forma pildoma bent 3 s (apsauga nuo robotų)
  await nav(g, () => g.click('#shopForm button[type=submit]'));
  check('thank you page', /Ačiū! Užsakymas Nr\./.test(await g.textContent('.shop-thanks')));
  const o = sql("SELECT CONCAT(id, '|', total, '|', status, '|', items LIKE '%\"size\":\"130\"%') FROM shop_orders WHERE name = 'Pirkėjas Testinis' ORDER BY id DESC LIMIT 1").split('|');
  check('order saved with the server price', o[1] === '35.50' && o[2] === 'new' && o[3] === '1', o.join('|'));
  const oid = +o[0];
  check('cart emptied after the order', await g.evaluate(() => localStorage.getItem('karateka-krepselis-v1')) === null);
  check('admin to-do', sql(`SELECT COUNT(*) FROM notifications WHERE type = 'shop_order' AND ref_id = ${oid} AND done_at IS NULL`) !== '0');
  const m = await mails('pirkejas@example.test');
  if (m !== null) check('buyer got a confirmation', m.some(x => /Užsakymas Nr\./.test(x.Subject)), JSON.stringify(m.map(x => x.Subject)));

  // Paslėpta prekė - pirkėjai nemato
  await a.goto('admin/parduotuve.php');
  await nav(a, () => a.click(`#p${belt} form:has(input[value=item_toggle]) button`));
  await g.goto('parduotuve.php');
  check('hidden item not shown', await g.locator(`.shop-card[data-id="${belt}"]`).count() === 0 && await g.locator(`.shop-card[data-id="${kimono}"]`).count() >= 1);
  check('menu link for guests', await g.locator('a.nav-page[href*="parduotuve.php"], a[href*="parduotuve.php"]').count() >= 1);

  // Užsakymai: patvirtinti
  await a.goto('admin/parduotuve.php?skiltis=uzsakymai');
  const box = a.locator(`#u${oid}`);
  check('order listed with phone and note', (await box.textContent()).includes('+37060000001') && (await box.textContent()).includes('Vaikui Jonui'));
  await nav(a, () => box.locator('button[value=confirmed]').click());
  check('confirmed', sql(`SELECT status FROM shop_orders WHERE id = ${oid}`) === 'confirmed');
  check('to-do closed', sql(`SELECT COUNT(*) FROM notifications WHERE type = 'shop_order' AND ref_id = ${oid} AND done_at IS NULL`) === '0');

  // Sąskaita iš užsakymo - juodraštis su eilute
  await nav(a, () => a.locator(`#u${oid} button[value=order_invoice]`).click());
  check('invoice draft from the order', /saskaitos\.php\?id=\d+/.test(a.url()) && await a.locator('input[name="l_text[]"]').first().inputValue() === 'E2E kimono (130)');
  const inv = +sql(`SELECT invoice_id FROM shop_orders WHERE id = ${oid}`);
  check('order linked to the invoice', inv > 0);

  // Ištrinti ir grąžinti
  await a.goto(`admin/parduotuve.php?preke=${kimono}`);
  await nav(a, () => a.click('button[form=itDel]'));
  check('soft deleted', sql(`SELECT deleted_at IS NOT NULL FROM shop_items WHERE id = ${kimono}`) === '1');
  await a.evaluate(() => document.querySelectorAll('details').forEach(d => { if (/Ištrintos prekės/.test(d.textContent)) d.open = true; }));
  await nav(a, () => a.locator(`form:has(input[value=item_restore]):has(input[value="${kimono}"]) button`).click());
  check('restored (hidden)', sql(`SELECT CONCAT(deleted_at IS NULL, is_visible) FROM shop_items WHERE id = ${kimono}`) === '10');

  sql(`DELETE FROM invoices WHERE id = ${inv}`);
  sql(`DELETE FROM notifications WHERE type = 'shop_order' AND ref_id = ${oid}`);
  sql(`DELETE FROM shop_orders WHERE id = ${oid}`);
  sql(`DELETE FROM shop_items WHERE category_id = ${cat}`);
  sql(`DELETE FROM shop_categories WHERE id = ${cat}`);
  sql("DELETE FROM form_submissions WHERE form = 'shop'");
  sql("DELETE FROM site_settings WHERE name IN ('shop_open', 'shop_info')");
  noJsErrors(a, g);
});

test('shop: the server checks the cart (price from the database, hidden items refused)', async ({ browser }) => {
  sql("INSERT INTO site_settings (name, value) VALUES ('shop_open', '1') ON DUPLICATE KEY UPDATE value = '1'");
  sql("INSERT INTO shop_items (name, price, sizes, is_visible) VALUES ('E2E slapta prekė', 10, NULL, 0), ('E2E matoma prekė', 12, NULL, 1)");
  const hidden = +sql("SELECT MAX(id) FROM shop_items WHERE name = 'E2E slapta prekė'");
  const shown = +sql("SELECT MAX(id) FROM shop_items WHERE name = 'E2E matoma prekė'");
  const g = await login(browser, null, 1280, 900);
  await g.goto('parduotuve.php');
  await g.evaluate(([h]) => localStorage.setItem('karateka-krepselis-v1', JSON.stringify([{ id: h, size: '', qty: 1 }])), [hidden]);
  await g.reload();
  check('hidden item dropped from the cart in the browser', await g.locator('#shopBar').isHidden());
  // Tiesiogiai į serverį su paslėpta preke
  await g.evaluate(([h, s]) => localStorage.setItem('karateka-krepselis-v1', JSON.stringify([{ id: s, size: '', qty: 1 }])), [hidden, shown]);
  await g.reload();
  await g.fill('#shopForm input[name=name]', 'Apgavikas Testinis');
  await g.fill('#shopForm input[name=email]', 'apgavikas@example.test');
  await g.waitForTimeout(3100);
  await g.evaluate(h => { document.getElementById('shopForm').addEventListener('submit', () => { document.getElementById('shopCartField').value = JSON.stringify([{ id: h, size: '', qty: 1, price: 0.01 }]); }); }, hidden);
  await nav(g, () => g.click('#shopForm button[type=submit]'));
  check('refused', /Kai kurių prekių jau nėra/.test(await flashes(g)), await flashes(g));
  check('no order saved', sql("SELECT COUNT(*) FROM shop_orders WHERE name = 'Apgavikas Testinis'") === '0');
  sql(`DELETE FROM shop_items WHERE id IN (${hidden}, ${shown})`);
  sql("DELETE FROM form_submissions WHERE form = 'shop'");
  sql("DELETE FROM site_settings WHERE name = 'shop_open'");
  noJsErrors(g);
});
