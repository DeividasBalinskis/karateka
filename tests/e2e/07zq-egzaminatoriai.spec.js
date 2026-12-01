// v2.16 (Denis): keli egzaminatoriai viename protokole - kiekvienas vertina atskirai, protokole - jų balų vidurkis;
// Federacijai išsiunčiama ir viso protokolo kopija (Federacijos registrai → 📄 Protokolai).
const { test } = require('@playwright/test');
const { sql, login, nav, day, check, noJsErrors } = require('./helpers');

test('several examiners: each scores separately, the protocol shows the average; LTKF gets the protocol', async ({ browser }) => {
  sql(`INSERT INTO events (type, title, starts_on, start_time) VALUES ('exam', 'E2E keli egzaminatoriai', '${day(12)}', '10:00')`);
  const ev = +sql("SELECT MAX(id) FROM events WHERE title = 'E2E keli egzaminatoriai'");
  const a = await login(browser, 'info@karateka.lt', 1440, 900);
  await a.goto(`admin/egzamino-protokolas.php?id=${ev}`);
  await a.evaluate(() => { try { localStorage.clear(); } catch (e) {} });

  // Pirmas egzaminatorius sukuriamas pats (iš antraštės); dalyvis gauna 6.4
  check('one examiner at the start', sql(`SELECT COUNT(*) FROM exam_examiners WHERE event_id = ${ev}`) === '1');
  await a.click('.prot-add summary');
  await a.fill('.prot-add-form input[name=name]', 'Egzaminuojamas Pirmas');
  await nav(a, () => a.click('.prot-add-form button[type=submit]'));
  const row = +sql(`SELECT id FROM exam_protocol_rows WHERE event_id = ${ev} AND name = 'Egzaminuojamas Pirmas'`);
  check('participant starts at 6.4', sql(`SELECT kihon FROM exam_protocol_rows WHERE id = ${row}`) === '6.4');
  check('one chip, no average chip', await a.locator('#protEx .ex-chip').count() === 1 && await a.locator('#protEx .ex-avg').count() === 0);

  // Vienas egzaminatorius: + → 6.5 ir protokole, ir jo baluose
  const kihon = a.locator(`tr[data-row="${row}"] .pi-score[data-f=kihon]`);
  await a.locator(`tr[data-row="${row}"] td:has(.pi-score[data-f=kihon]) .sc-b[data-d="1"]`).click();
  await a.waitForFunction(() => /Išsaugota/.test(document.getElementById('protSaved').textContent));
  check('single examiner: row value 6.5', sql(`SELECT kihon FROM exam_protocol_rows WHERE id = ${row}`) === '6.5');

  // Antras egzaminatorius: visiems iš karto 6.4, vidurkis (6.5 + 6.4) / 2
  await a.click('.prot-ex-add summary');
  await a.fill('.prot-ex-form input[name=ex_name]', 'Petras Egzaminatorius');
  await a.fill('.prot-ex-form input[name=ex_license]', 'L-77');
  await nav(a, () => a.click('.prot-ex-form button[type=submit]'));
  check('two examiners', sql(`SELECT COUNT(*) FROM exam_examiners WHERE event_id = ${ev}`) === '2');
  check('average after adding', sql(`SELECT kihon FROM exam_protocol_rows WHERE id = ${row}`) === '6.45');
  check('average chip appears', await a.locator('#protEx .ex-avg').count() === 1);
  check('the new examiner is selected', /Petras/.test(await a.textContent('#protEx .ex-chip.on')));
  check('his own score shown (6.4)', await kihon.inputValue() === '6.4');

  // Jis įrašo 7 → vidurkis 6.75
  await kihon.fill('7');
  await kihon.press('Tab');
  await a.waitForFunction(() => /Išsaugota/.test(document.getElementById('protSaved').textContent));
  await a.waitForTimeout(300);
  check('average 6.75', sql(`SELECT kihon FROM exam_protocol_rows WHERE id = ${row}`) === '6.75');

  // Σ Vidurkis: tik rodomas, po juo - abiejų balai
  await a.click('#protEx .ex-avg');
  check('average shown', await kihon.inputValue() === '6.75');
  check('read only in average', await kihon.evaluate(i => i.readOnly));
  check('each examiner under the average', (await a.locator(`tr[data-row="${row}"] td:has(.pi-score[data-f=kihon]) .sc-each`).textContent()).trim() === '6.5 · 7');
  await a.reload();
  check('choice kept on this device', /Vidurkis/.test(await a.textContent('#protEx .ex-chip.on')));
  check('print shows two examiners', await a.locator('.prot-sign').count() === 2);

  // Excel / CSV: kiekvieno egzaminatoriaus balai atskirai
  const csv = await (await a.request.get(`admin/egzamino-protokolas.php?id=${ev}&csv=1`)).text();
  check('CSV has each examiner', csv.includes('Kihon (2)') && csv.includes('Petras Egzaminatorius'), csv.slice(-300));

  // Federacijai: registras + protokolo kopija
  await nav(a, () => a.click('.prot-fed button[type=submit]'));
  check('protocol copy stored', sql(`SELECT people FROM federation_protocols WHERE event_id = ${ev}`) === '1');
  await a.goto('admin/federacija.php?skiltis=protokolai');
  check('listed in Protokolai', (await a.textContent('.fed-prots')).includes('E2E keli egzaminatoriai'));
  await nav(a, () => a.click(`.fed-prots a[href="?protokolas=${ev}"] >> nth=0`));
  const body = await a.textContent('.fed-prot');
  check('copy shows participant, average and examiners', body.includes('Egzaminuojamas Pirmas') && body.includes('6.75') && body.includes('Petras Egzaminatorius') && body.includes('6.5 · 7'), body.slice(0, 400));
  const pid = sql(`SELECT person_id FROM federation_exams WHERE row_id = ${row}`);
  await a.goto(`admin/federacija.php?p=${pid}`);
  check('person history opens the sent copy', await a.locator(`a[href*="protokolas=${ev}"]`).count() === 1);

  // Išimti antrą egzaminatorių - vidurkis vėl 6.5
  await a.goto(`admin/egzamino-protokolas.php?id=${ev}`);
  await a.evaluate(() => { document.getElementById('daugiau').open = true; });
  await nav(a, () => a.locator('.prot-ex-row button.danger-text').click());
  check('back to one examiner', sql(`SELECT COUNT(*) FROM exam_examiners WHERE event_id = ${ev}`) === '1');
  check('average recalculated', sql(`SELECT kihon FROM exam_protocol_rows WHERE id = ${row}`) === '6.5');

  // Treneris irgi gali vertinti (exam_protocols)
  const c = await login(browser, 'treneris@karateka.test', 1280, 900);
  await c.goto(`admin/egzamino-protokolas.php?id=${ev}`);
  check('coach sees the examiner bar', await c.locator('#protEx').count() === 1);

  sql(`DELETE FROM federation_protocols WHERE event_id = ${ev}`);
  sql(`DELETE FROM federation_exams WHERE event_id = ${ev}`);
  sql(`DELETE FROM events WHERE id = ${ev}`);
  noJsErrors(a, c);
});

test('old protocol: its examiner becomes number 1 and its scores stay', async ({ browser }) => {
  sql(`INSERT INTO events (type, title, starts_on) VALUES ('exam', 'E2E senas protokolas', '${day(13)}')`);
  const ev = +sql("SELECT MAX(id) FROM events WHERE title = 'E2E senas protokolas'");
  sql(`INSERT INTO exam_protocols (event_id, examiner_name, examiner_license) VALUES (${ev}, 'Senas Egzaminatorius', 'S-1')`);
  sql(`INSERT INTO exam_protocol_rows (event_id, number, num_date, seq, name, kihon, kata, kumite) VALUES (${ev}, 'E2E-SENAS-1', '${day(13)}', 901, 'Senas Dalyvis', '7.3', '6.9', '8')`);
  const row = +sql(`SELECT id FROM exam_protocol_rows WHERE event_id = ${ev}`);
  const a = await login(browser, 'info@karateka.lt', 1440, 900);
  await a.goto(`admin/egzamino-protokolas.php?id=${ev}`);
  check('examiner 1 from the header', sql(`SELECT name FROM exam_examiners WHERE event_id = ${ev}`) === 'Senas Egzaminatorius');
  check('scores copied to examiner 1', sql(`SELECT GROUP_CONCAT(CONCAT(col, '=', value) ORDER BY col) FROM exam_scores WHERE row_id = ${row}`) === 'kata=6.9,kihon=7.3,kumite=8');
  check('protocol unchanged', sql(`SELECT CONCAT(kihon, '/', kata, '/', kumite) FROM exam_protocol_rows WHERE id = ${row}`) === '7.3/6.9/8');
  check('page shows the old scores', await a.locator(`tr[data-row="${row}"] .pi-score[data-f=kihon]`).inputValue() === '7.3');
  sql(`DELETE FROM events WHERE id = ${ev}`);
  noJsErrors(a);
});
