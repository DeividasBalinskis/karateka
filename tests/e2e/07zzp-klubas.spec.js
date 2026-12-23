const { test, expect } = require('@playwright/test');
const { sql, login, nav, closeCelebrate, noJsErrors } = require('./helpers');

test('club: parent navigation, learning, calendar and games', async ({ browser }) => {
  const p = await login(browser, 'tevai@karateka.test', 375, 812);
  await p.goto('paskyra.php'); await closeCelebrate(p);
  await p.click('.mt-member a[href*="mokymasis"]');
  await expect(p.locator('.learn-grid a')).toHaveCount(4);
  const family = p.locator('.member-tabs a');
  if (await family.count()) await family.last().click();
  const next = await p.locator('.learn-grid a[href*="egzaminas"][href$="#testai"]').getAttribute('href');
  const member = new URL(next,p.url()).searchParams.get('m');
  await p.goto('paskyra.php');
  await expect(p.locator('.member-tabs a.active')).toHaveAttribute('href',new RegExp('m='+member+'$'));
  await p.click('.mt-member .m-more summary');
  const more=p.locator('.mt-member .m-sheet');
  await expect(more.locator('a[href$="klausimai.php"]')).toBeVisible();
  await expect(more.locator('a[href$="dojo.php"], a[href$="naujienos.php"]')).toHaveCount(0);
  await more.locator('a[href$="#seima"]').click();
  await expect(p.locator('#seima .member-tabs a.active')).toHaveAttribute('href',new RegExp('m='+member+'$'));
  await p.click('.family-tabs a[href="#prisijungimas-vaikui"]');
  await expect(p.locator('#prisijungimas-vaikui')).toBeInViewport();
  await p.click('.mt-member a[href*="uzduotys"]');
  await expect(p.locator('.learn-links a[href$="#testai"]')).toHaveAttribute('href',next);
  await p.goto('egzaminas.php');
  await expect(p.locator('.learn-links a[href$="#testai"]')).toHaveAttribute('href',next);
  await p.click('.learn-links a[href*="mokymasis"]');
  await p.click('.learn-grid a[href*="pamokos"]');
  await expect(p.locator('.learn-links a[href$="#testai"]')).toHaveAttribute('href',next);
  await p.click('.learn-links a[href$="#testai"]');
  await expect(p.locator('#testai')).toBeVisible();
  await p.click('.mt-member a[href*="naujienos"]');
  await expect(p.locator('a[href$="renginiai.php?vaizdas=kalendorius"]').first()).toBeVisible();
  await expect(p.locator('.club-actions a[href$="renginiai.php"]')).toBeVisible();
  await p.click('.mt-member .m-more summary');
  await p.click('.m-sheet a[href*="mokejimai"]');
  await expect(p.locator('.bill-intro')).toBeVisible();
  await p.goto('paskyra.php');
  if (await p.locator('.club-games').count()) {
    for (const section of ['top','xp','play']) {
      await p.click('.club-games a[href$="'+ section +'"]');
      await expect(p.locator('.dl-body:visible,.dl-over.start:visible').first()).toBeVisible();
      if (await p.locator('.dl-over.start').isVisible()) {
        await p.locator('.dl-over [data-start]').first().click();
        await p.click('.dl-over [data-startok]');
      }
      await expect(p.locator('.dl-body')).toBeVisible();
      await p.goto('paskyra.php');
    }
  }
  noJsErrors(p);
});

test('club: capped family bill, partial transfer, CSV preview, duplicates, permission changes', async ({ browser }) => {
  const a = await login(browser, 'info@karateka.lt', 1440, 900);
  const p = await login(browser, 'tevai@karateka.test', 375, 812);
  const aid = Number(sql("SELECT id FROM accounts WHERE email='tevai@karateka.test'"));
  const mid = Number(sql(`SELECT m.id FROM members m JOIN account_members am ON am.member_id=m.id
    WHERE am.account_id=${aid} AND am.relation='parent' AND m.status='active' AND m.group_id IS NOT NULL LIMIT 1`));
  const gid = Number(sql(`SELECT group_id FROM members WHERE id=${mid}`));
  const old = sql(`SELECT CONCAT(IFNULL(price_visit,'NULL'),',',IFNULL(price_cap,'NULL')) FROM training_groups WHERE id=${gid}`).split(',');
  const month = '2006-04';
  const sid = sql("SELECT HEX(value) FROM site_settings WHERE name='invoice_seller'");
  const go = path => a.goto('admin/saskaitos.php' + path);
  const submit = selector => nav(a, () => a.click(selector));
  const count = () => +sql("SELECT COUNT(*) FROM invoice_payments WHERE reference LIKE 'T-CLUB-%' AND voided_at IS NULL");
  try {
    sql(`UPDATE training_groups SET price_visit=6,price_cap=35 WHERE id=${gid}`);
    for (let i=1;i<=6;++i) sql(`INSERT INTO attendance (member_id, training_date, group_id, present) VALUES (${mid},'${month}-0${i}',${gid},1)`);
    await go('?skiltis=rekvizitai');
    await a.fill('input[name=address]', 'Testo g. 2');
    await a.fill('input[name=series]', 'CLUB');
    await submit('form.inv-seller button[type=submit]');
    const path = '?skiltis=menesio&month=' + month + '&group_id=' + gid;
    await go(path);
    await a.selectOption('select[name="payers['+mid+']"]',String(aid));
    const generate='.bill-batch button[type=submit]';
    sql(`UPDATE training_groups SET price_cap=34 WHERE id=${gid}`);
    await submit(generate);
    expect(sql(`SELECT COUNT(*) FROM invoice_charges WHERE member_id=${mid} AND period_start='${month}-01'`)).toBe('0');
    sql(`UPDATE training_groups SET price_cap=35 WHERE id=${gid}`);
    await go(path);
    await a.selectOption('select[name="payers['+mid+']"]',String(aid));
    await submit(generate);
    const id = Number(sql(`SELECT invoice_id FROM invoice_charges WHERE member_id=${mid} AND period_start='${month}-01'`));
    expect(id).toBeGreaterThan(0);
    expect(sql(`SELECT total FROM invoices WHERE id=${id}`)).toBe('35.00');
    const pdf = () => p.request.get('mokejimai.php?pdf='+id);
    expect((await pdf()).status()).toBe(404);
    await go(path);
    await expect(a.locator(generate)).toHaveCount(0);
    const fixed='?skiltis=menesio&month=2006-05&group_id='+gid+'&fixed=25,90';
    await go(fixed);
    const payer='select[name="payers['+mid+']"]';
    await expect(a.locator(payer)).toHaveValue('');
    await a.selectOption(payer,String(aid));
    await submit(generate);
    expect(sql(`SELECT CONCAT(basis,'/',amount) FROM invoice_charges WHERE member_id=${mid} AND period_start='2006-05-01'`)).toBe('fixed/25.90');
    await go('?id='+id);
    await a.uncheck('#invSend');
    await a.locator('[name="l_price[]"]').first().evaluate(i=>{i.value='50'});
    await submit('#invIssue');
    expect(sql(`SELECT CONCAT(status,'/',total) FROM invoices WHERE id=${id}`)).toBe('issued/35.00');
    expect((await pdf()).headers()['content-type']).toBe('application/pdf');
    sql(`UPDATE invoices SET ledger_by=NULL WHERE id=${id}`);
    await go('?b=due');
    await expect(a.locator('.inv-list a[href="?id='+id+'"]')).toHaveCount(0);
    await go('?b=unverified');
    await expect(a.locator('.inv-list')).toContainText('Nesutikrinta');
    await go('?id='+id);
    await submit('form:has(input[value=ledger]) button');
    await p.goto('mokejimai.php');
    await expect(p.locator('.bill-transfer').first()).toContainText('35,00');
    const c = await login(browser, 'treneris@karateka.test', 1440, 900);
    expect((await c.request.get('mokejimai.php?pdf='+id)).status()).toBe(404);
    expect((await c.request.get('admin/saskaitos.php?eksportas=csv')).status()).toBe(403);
    const payment = async () => {
      await a.fill('input[name=amount]', '12,50');
      await a.fill('input[name=reference]', 'T-CLUB-01');
      await submit('.bill-history .bill-form button');
    };
    await payment(); await payment();
    expect(count()).toBe(1);
    await p.reload();
    await expect(p.locator('.bill-transfer').first()).toContainText('22,50');
    await expect(p.locator('.bill-copy[data-amount="22,50"]')).toHaveCount(1);
    await go('?b=partial');
    await expect(a.locator('.inv-list a.btn[href="?id='+id+'"]')).toBeVisible();
    const date=sql('SELECT CURDATE()'), num=sql('SELECT number FROM invoices WHERE id='+id);
    const csv = 'pavedimas;data;eur;serija;numeris\nT-CLUB-01;'+date+';12,50;CLUB;'+num+'\nT-CLUB-02;'+date+';25;CLUB;'+num;
    const preview = async () => {
      await go('?skiltis=importas');
      await a.fill('textarea[name=csv]',csv);
      await submit('form:has(textarea[name=csv]) button');
    };
    await preview();
    expect(count()).toBe(1);
    const second=await a.context().newPage();
    await second.goto(new URL('?id='+id,a.url()).href);
    await second.click('.bill-history summary');
    await second.fill('.bill-history input[name=reason]','E2E korekcija');
    await nav(second,()=>second.click('.bill-history details button'));
    expect(count()).toBe(0);
    await submit('form:has(input[name=ticket]) button');
    expect(count()).toBe(0);
    await go('?id='+id);
    await payment();
    await preview();
    await submit('form:has(input[name=ticket]) button');
    expect(count()).toBe(2);
    await preview();
    await expect(a.locator('form:has(input[name=ticket]) button')).toHaveCount(0);
    await go('?b=over');
    await expect(a.locator('.inv-list')).toContainText('CLUB');
    await p.reload();
    await expect(p.locator('.bill-intro')).toContainText('2,50');
    const exportFile = await a.request.get('admin/saskaitos.php?eksportas=csv');
    expect(await exportFile.text()).toContain('CLUB');
    await go('?id='+id);
    await a.fill('form:has(input[value=cancel]) input[name=reason]','E2E');
    await submit('form:has(input[value=cancel]) button');
    expect(sql('SELECT status FROM invoices WHERE id='+id)).toBe('issued');
    // A paid shop order must never be shown as outstanding between issuing and reconciliation.
    const oid=Number(sql("INSERT INTO shop_orders(token,name,items,total,status) VALUES('CLUB-068-ORDER','E2E','[]',9,'paid'); SELECT LAST_INSERT_ID()"));
    const shop=Number(sql(`INSERT INTO invoices(buyer_name,items,total,order_id,created_by) VALUES ('','[]',9,${oid},${aid}); SELECT LAST_INSERT_ID()`));
    await go('?id='+shop);
    await a.selectOption('#invPayer',aid+'-'+mid);
    await a.fill('input[name="l_text[]"]','E2E Order');
    await a.fill('input[name="l_price[]"]','9');
    await expect(a.locator('#invSend')).toBeDisabled();
    await submit('#invIssue');
    expect(sql('SELECT CONCAT(status,ledger_by IS NULL,sent_at IS NULL) FROM invoices WHERE id='+shop)).toBe('issued11');
    expect((await p.request.get('mokejimai.php?pdf='+shop)).status()).toBe(404);
    await expect(a.locator('form:has(input[value=send])')).toHaveCount(0);
    const verify=a.locator('form:has(input[value=ledger])');
    await verify.locator('[name=paid_on]').fill('2006-04-04');
    await verify.locator('[name=amount]').fill('9');
    await verify.locator('[name=reference]').fill('T-CLUB-SHOP');
    await submit('form:has(input[value=ledger]) button');
    expect((await p.request.get('mokejimai.php?pdf='+shop)).headers()['content-type']).toBe('application/pdf');
    await p.goto('mokejimai.php');
    await expect(p.locator('.bill-transfer')).toHaveCount(0);
    sql(`DELETE FROM account_members WHERE account_id=${aid} AND member_id=${mid}`);
    expect((await pdf()).status()).toBe(404);
    noJsErrors(a); noJsErrors(p);
  } finally {
    sql(`INSERT IGNORE INTO account_members(account_id,member_id,relation) VALUES (${aid},${mid},'parent')`);
    sql(`DELETE FROM attendance WHERE member_id=${mid} AND training_date BETWEEN '${month}-01' AND '${month}-06'`);
    sql(`UPDATE training_groups SET price_visit=${old[0]},price_cap=${old[1]} WHERE id=${gid}`);
    sql("DELETE FROM invoice_payments WHERE reference LIKE 'T-CLUB-%'");
    sql("DELETE FROM invoices WHERE order_id IN (SELECT id FROM shop_orders WHERE token='CLUB-068-ORDER'); DELETE FROM shop_orders WHERE token='CLUB-068-ORDER'");
    sql(`DELETE FROM invoices WHERE period_start IN ('${month}-01','2006-05-01') AND payer_account_id=${aid}`);
    sql(sid ? "UPDATE site_settings SET value=UNHEX('"+sid+"') WHERE name='invoice_seller'" : "DELETE FROM site_settings WHERE name='invoice_seller'");
  }
});

test('club: owner checklist, PSD backdrop, print only passed students, prevent unauthorised access', async ({ browser }) => {
  const a=await login(browser,'info@karateka.lt',1440,900);
  const c=await login(browser,'treneris@karateka.test',1440,900);
  const path='admin/sertifikatai.php';
  const hub='admin/parengtis.php';
  const ev=sql("INSERT INTO events(type,title,starts_on) VALUES('exam','E2E certificate',CURDATE()); SELECT LAST_INSERT_ID()");
  try {
    expect((await c.request.get(hub)).status()).toBe(403);
    expect((await c.request.get(path+'?fonas=1')).status()).toBe(403);
    await a.goto(hub);
    await expect(a.locator('#cert a.setup-needed')).toBeVisible();
    await nav(a,()=>a.click('#access button'));
    await expect(a.locator('#access button')).toHaveAttribute('aria-pressed','true');
    await nav(a,()=>a.click('#access button'));
    await a.click('#cert a.setup-needed');
    // Synthetic 8 bit RGB, three channels of repeated bytes, no private design.
    const width=640,height=905,head=Buffer.alloc(40);
    head.write('8BPS'); head.writeUInt16BE(1,4); head.writeUInt16BE(3,12);
    head.writeUInt32BE(height,14); head.writeUInt32BE(width,18);
    head.writeUInt16BE(8,22); head.writeUInt16BE(3,24); head.writeUInt16BE(1,38);
    const sizes=Buffer.alloc(2*height*3),pixels=Buffer.alloc(height*3*10);
    for(let i=0;i<height*3;i++) {
      sizes.writeUInt16BE(10,i*2);
      for(let j=0;j<5;j++) {pixels[i*10+2*j]=129;pixels[i*10+2*j+1]=230+i%17;}
    }
    const upload=buffer=>a.setInputFiles('#artFile',{name:'blank.psd',mimeType:'image/vnd.adobe.photoshop',buffer});
    await upload(head);
    await expect(a.locator('#certState')).toContainText('PNG');
    await upload(Buffer.concat([head,sizes,pixels]));
    await expect(a.locator('#certForm button')).toBeEnabled();
    const label=a.locator('#sample [data-field=name]');
    await label.scrollIntoViewIfNeeded();
    const rect=await label.boundingBox();
    const px=rect.x+rect.width/2, py=rect.y+rect.height/2;
    await a.mouse.move(px,py);
    await a.mouse.down(); await a.mouse.move(px,py-30,{steps:5}); await a.mouse.up();
    expect(Number(await a.inputValue('[name=name_y]'))).toBeLessThan(40);
    await a.fill('[name=name_y]','36');
    await nav(a,()=>a.click('#certForm button'));
    await expect(a.locator('[name=name_y]')).toHaveValue('36');
    expect((await a.request.get(path+'?fonas=1')).headers()['content-type']).toBe('image/jpeg');
    expect((await a.request.get(path+'?fonas=2')).status()).toBe(404);
    await a.goto(hub);
    await expect(a.locator('#cert form button')).toBeVisible();
    sql(`INSERT INTO exam_protocol_rows(event_id,number,num_date,seq,name,kyu,result,created_at)
      VALUES (${ev},'CL-901',CURDATE(),901,'E2E Very Long Name Test','2 kyu','passed',NOW()),
             (${ev},'CL-902',CURDATE(),902,'E2E Excluded','1 kyu','failed',NOW())`);
    sql(`UPDATE exam_protocol_rows SET kyu='' WHERE event_id=${ev} AND seq=901`);
    await a.goto(path+'?id='+ev);
    await expect(a.locator('#certPrint')).toHaveCount(0);
    await expect(a.locator('.flash-err')).toContainText('CL-901');
    sql(`UPDATE exam_protocol_rows SET kyu='2 kyu' WHERE event_id=${ev} AND seq=901`);
    await a.goto(path+'?id='+ev);
    await expect(a.locator('.cert-roll .cert-page')).toHaveCount(1);
    await expect(a.locator('.cert-roll')).toContainText('Very Long Name');
    await expect(a.locator('.cert-roll')).not.toContainText('Excluded');
    await a.evaluate(()=>{window.print=()=>{};});
    await a.click('#certPrint');
    await a.emulateMedia({media:'print'});
    await expect(a.locator('#certForm')).toBeHidden();
    await expect(a.locator('.cert-roll')).toBeVisible();
    const pdf=await a.pdf({preferCSSPageSize:true});
    expect(pdf.slice(0,5).toString()).toBe('%PDF-');
    expect((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length).toBe(1);
    await a.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
    await a.emulateMedia({media:'screen'});
    await a.fill('[name=name_x]','45');
    await expect(a.locator('#certPrint')).toBeDisabled();
    await a.evaluate(()=>window.dispatchEvent(new Event('beforeprint')));
    await a.emulateMedia({media:'print'});
    await expect(a.locator('.cert-roll')).toBeHidden();
    noJsErrors(a);
  } finally {
    sql("DELETE FROM club_certificate WHERE id=1; DELETE FROM club_checks WHERE item_key='access'");
    sql(`DELETE FROM exam_protocol_rows WHERE event_id=${ev}; DELETE FROM events WHERE id=${ev}`);
  }
});

test('club: assign a manual invoice explicitly, clean up a changed recipient and find an older draft', async ({ browser }) => {
  const a=await login(browser,'info@karateka.lt',1440,900);
  const aid=Number(sql("SELECT id FROM accounts WHERE email='tevai@karateka.test'"));
  const mid=Number(sql(`SELECT m.id FROM members m JOIN account_members am ON am.member_id=m.id
    WHERE am.account_id=${aid} AND am.relation='parent' AND m.status='active' LIMIT 1`));
  const tag='TestManual-068';
  try {
    await a.goto('admin/saskaitos.php?nauja=1');
    await a.selectOption('#invPayer',aid+'-'+mid);
    await expect(a.locator('#invTo')).toHaveValue('tevai@karateka.test');
    await a.fill('input[name=buyer_address]','E2E');
    await a.fill('input[name=buyer_name]',tag);
    await expect(a.locator('#invPayer')).toHaveValue('');
    await expect(a.locator('#invTo')).toHaveValue('');
    await expect(a.locator('input[name=buyer_address]')).toHaveValue('');
    await a.selectOption('#invPayer',aid+'-'+mid);
    await a.fill('textarea[name=note]',tag);
    await a.fill('input[name="l_text[]"]','Test');
    await a.fill('input[name="l_price[]"]','4,61');
    await nav(a,()=>a.click('button[value=save]'));
    await expect(a.locator('#invPayer')).toHaveValue(aid+'-'+mid);
    const id=Number(sql(`SELECT id FROM invoices WHERE payer_account_id=${aid} AND member_id=${mid} AND note='${tag}' AND status='draft'`));
    expect(id).toBeGreaterThan(0);
    await a.fill('input[name=buyer_email]','other@example.test');
    await nav(a,()=>a.click('button[value=save]'));
    expect(sql('SELECT buyer_email FROM invoices WHERE id='+id)).toBe('tevai@karateka.test');
    sql(`INSERT INTO invoices(buyer_name,items,total,note,created_by) SELECT '${tag}','[]',0,'${tag}',${aid} FROM seq_1_to_51`);
    await a.goto('admin/saskaitos.php?b=draft&q='+tag);
    await expect(a.locator('.inv-list tbody tr')).toHaveCount(50);
    await a.click('.bill-pager a');
    await expect(a.locator('.inv-list tbody tr')).toHaveCount(1);
    await expect(a.locator('input[type=search][name=q]')).toHaveValue(tag);
    noJsErrors(a);
  } finally {
    sql("DELETE FROM invoices WHERE note='TestManual-068' AND status='draft'");
  }
});
