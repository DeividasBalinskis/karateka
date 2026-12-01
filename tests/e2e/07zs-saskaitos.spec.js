// v2.16 (Denis): sąskaitos faktūros - rekvizitai, juodraštis su eilutėmis, „✓ Patvirtinti ir siųsti“ (numeris, PDF el. paštu),
// patvirtintos keisti negalima, anuliuoti (numeris lieka), juodraštį galima ištrinti. Treneris sąskaitų nemato.
const { test } = require('@playwright/test');
const { sql, login, nav, check, noJsErrors, flashes } = require('./helpers');

async function mails(to) {
  try {
    const r = await fetch('http://127.0.0.1:8025/api/v1/search?query=' + encodeURIComponent('to:' + to));
    return r.ok ? (await r.json()).messages || [] : null;
  } catch (e) { return null; }
}

test('invoices: draft, confirm and send a PDF, numbering, cancel', async ({ browser }) => {
  sql("DELETE FROM site_settings WHERE name = 'invoice_seller'");
  const a = await login(browser, 'info@karateka.lt', 1440, 900);

  // Be adreso patvirtinti negalima
  await a.goto('admin/saskaitos.php');
  check('asks for seller details', /įrašykite rekvizitus/i.test(await flashes(a)) || /rekvizitus/.test(await a.textContent('main')));
  await a.goto('admin/saskaitos.php?skiltis=rekvizitai');
  check('name and code prefilled from Kontaktai', (await a.inputValue('input[name=name]')) !== '' && (await a.inputValue('input[name=code]')) !== '');
  await a.fill('input[name=address]', 'Testo g. 1, Vilnius');
  await a.fill('input[name=series]', 'E2E');
  await a.fill('input[name=start]', '7');
  await nav(a, () => a.click('form.inv-seller button[type=submit]'));
  check('seller saved', /Testo g\. 1/.test(sql("SELECT value FROM site_settings WHERE name = 'invoice_seller'")));

  // Juodraštis: dvi eilutės, suma skaičiuojama iš karto
  await a.goto('admin/saskaitos.php?nauja=1');
  await a.fill('input[name=buyer_name]', 'Jonas Pirkėjas');
  await a.fill('input[name=buyer_email]', 'saskaita@example.test');
  await a.locator('input[name="l_text[]"]').first().fill('Kimono vaikams (130)');
  await a.locator('input[name="l_price[]"]').first().fill('35,50');
  await a.click('#invAdd');
  await a.locator('input[name="l_text[]"]').nth(1).fill('Diržas');
  await a.locator('input[name="l_qty[]"]').nth(1).fill('2');
  await a.locator('input[name="l_price[]"]').nth(1).fill('8');
  check('total on screen', (await a.textContent('#invTotal')).includes('51,50'));
  await nav(a, () => a.click('button[value=save]'));
  const id = +sql("SELECT MAX(id) FROM invoices WHERE buyer_name = 'Jonas Pirkėjas'");
  check('draft saved without a number', sql(`SELECT CONCAT(status, '|', IFNULL(number, '-'), '|', total) FROM invoices WHERE id = ${id}`) === 'draft|-|51.50');
  const draftPdf = await a.request.get(`admin/saskaitos.php?pdf=${id}`);
  check('draft PDF', draftPdf.headers()['content-type'] === 'application/pdf' && (await draftPdf.body()).slice(0, 5).toString() === '%PDF-');
  // Lietuviškos raidės: šriftas įdėtas į failą (be jo dalis peržiūros programų nerodė ą č ę ė į ų ū)
  const pdfText = (await draftPdf.body()).toString('latin1');
  check('PDF embeds the font (LT letters show everywhere)', /\/FontFile2 \d+ 0 R/.test(pdfText) && pdfText.includes('/Identity-H') && pdfText.includes('/ToUnicode'));

  // Patvirtinti ir siųsti
  check('next number shown', (await a.textContent('.inv-issue')).includes('E2E Nr. 0007'));
  await nav(a, () => a.click('#invIssue'));
  check('issued with number 7', sql(`SELECT CONCAT(status, '|', series, '|', number, '|', issue_date = CURDATE(), '|', due_date > issue_date) FROM invoices WHERE id = ${id}`) === 'issued|E2E|7|1|1');
  check('sent', sql(`SELECT sent_to FROM invoices WHERE id = ${id}`) === 'saskaita@example.test', await flashes(a));
  const m = await mails('saskaita@example.test');
  if (m !== null) check('e-mail with the PDF', m.some(x => /Sąskaita faktūra E2E Nr\. 0007/.test(x.Subject) && x.Attachments >= 1), JSON.stringify(m.map(x => [x.Subject, x.Attachments])));
  check('read only now', await a.locator('input[name="l_text[]"]').count() === 0 && (await a.textContent('.inv-view')).includes('Penkiasdešimt vienas euras 50 ct'));

  // Patvirtintos keisti negalima (net siunčiant formą)
  const tok = await a.evaluate(() => (document.querySelector('input[name=_csrf]') || {}).value || '');
  await a.request.post('admin/saskaitos.php', { form: { _csrf: tok, id: String(id), action: 'save', buyer_name: 'Kitas', 'l_text[]': 'x', 'l_price[]': '1' } });
  check('issued invoice unchanged', sql(`SELECT buyer_name FROM invoices WHERE id = ${id}`) === 'Jonas Pirkėjas');

  // Kopija → kitas numeris 8
  await nav(a, () => a.click('form:has(input[value=copy]) button'));
  const id2 = +sql(`SELECT MAX(id) FROM invoices WHERE buyer_name = 'Jonas Pirkėjas'`);
  check('copy is a draft', id2 > id && sql(`SELECT status FROM invoices WHERE id = ${id2}`) === 'draft');
  await a.uncheck('#invSend');
  await nav(a, () => a.click('#invIssue'));
  check('next number 8, not sent', sql(`SELECT CONCAT(number, '|', IFNULL(sent_at, '-')) FROM invoices WHERE id = ${id2}`) === '8|-');

  // Anuliuoti - numeris lieka
  await a.goto(`admin/saskaitos.php?id=${id}`);
  await a.fill('input[name=reason]', 'Klaida sumoje');
  await nav(a, () => a.click('form:has(input[value=cancel]) button[type=submit]'));
  check('cancelled, number kept', sql(`SELECT CONCAT(status, '|', number) FROM invoices WHERE id = ${id}`) === 'cancelled|7');

  // Juodraštį galima ištrinti
  await a.goto('admin/saskaitos.php?nauja=1');
  await a.fill('input[name=buyer_name]', 'Trinamas Juodraštis');
  await nav(a, () => a.click('button[value=save]'));
  const id3 = +sql("SELECT MAX(id) FROM invoices WHERE buyer_name = 'Trinamas Juodraštis'");
  await nav(a, () => a.click('.inv-del button'));
  check('draft deleted', sql(`SELECT COUNT(*) FROM invoices WHERE id = ${id3}`) === '0');

  // Sąrašas
  await a.goto('admin/saskaitos.php?b=issued');
  check('list shows number 8', (await a.textContent('.inv-list')).includes('E2E Nr. 0008'));

  // Treneris sąskaitų nemato
  const c = await login(browser, 'treneris@karateka.test', 1280, 900);
  const r = await c.goto('admin/saskaitos.php');
  check('coach has no access', r.status() === 403 || /neturite teisės|Nėra teisės/i.test(await c.textContent('body')));
  check('no menu item for the coach', await c.locator('a[href*="admin/saskaitos.php"]').count() === 0);

  sql(`DELETE FROM invoices WHERE buyer_name = 'Jonas Pirkėjas'`);
  sql("DELETE FROM site_settings WHERE name = 'invoice_seller'");
  noJsErrors(a);
});
