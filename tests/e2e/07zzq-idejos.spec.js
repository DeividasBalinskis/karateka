const {test, expect} = require('@playwright/test');
const {login,sql,noJsErrors} = require('./helpers');
const root='admin/idejos.php', guide=root+'?gidas=1', photo=root+'?foto=cert';
test('club guide and 36 ideas: private to active admins, shared across devices, stale edits rejected', async ({browser})=>{
  const owner='info@karateka.lt', second='idejos-admin@karateka.test', tester='idejos-tester@karateka.test';
  const wipe=()=>sql(`DELETE FROM accounts WHERE email IN ('${second}','${tester}')`);
  wipe();
  try{
    for(const [email,limited] of [[second,0],[tester,1]]) {
      sql(`INSERT INTO accounts (email,password_hash,first_name,last_name,role,status,email_verified_at,approved_at,is_tester)
        SELECT '${email}',password_hash,'E2E','Second','admin','active',NOW(),NOW(),${limited} FROM accounts WHERE email='${owner}'`);
    }
    const a=await login(browser,owner,375,812);
    const b=await login(browser,second,1440,900);
    const guest=await browser.newPage({baseURL:new URL(a.url()).origin});
    try{
      for (const route of [root,guide,photo]) expect([302,303]).toContain((await guest.request.get(route,{maxRedirects:0})).status());
      for (const file of ['app/ideju_turinys.php','app/ideju_vaizdai.php']) {
        const resp = await guest.request.get(file);
        expect(!resp.ok() || (await resp.body()).length===0).toBeTruthy();
      }
    } finally {await guest.close()}
    for(const mail of [tester,'treneris@karateka.test','tevai@karateka.test']){
      const p=await login(browser,mail,375,812);
      for(const path of [root,guide,photo]) expect((await p.request.get(path)).status()).toBe(403);
      await expect(p.locator('a[href*="idejos.php"]')).toHaveCount(0);
    }
    await a.goto('admin/parengtis.php');
    await a.click('a[href$="admin/idejos.php"]');
    await b.goto(root);
    for(const p of [a,b]){
      await expect(p.locator('.ir-card:visible')).toHaveCount(36);
      expect(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    }
    const stale=await a.context().newPage();
    await stale.goto(root);
    const save = async (p,key,click)=>{
      const [r]=await Promise.all([p.waitForResponse(r=>r.url().includes('idejos.php')&&r.request().method()==='POST'),click()]);
      expect(r.status()).toBe(200);
      await expect(p.locator(key+' [role=status]')).toHaveText('Išsaugota.');
    };
    await save(a,'#i01',()=>a.click('#i01 .ir-like span'));
    await a.click('#i01 summary');
    await save(a,'#i01',()=>a.fill('#i01 textarea','<b>Klubas 069</b>'));
    await stale.click('#i01 .ir-like span');
    await expect(stale.locator('#i01 [data-bad]')).toBeVisible();
    await b.reload();
    await expect(b.locator('#i01 .ir-others')).toContainText('<b>Klubas 069</b>');
    await expect(b.locator('#i01 .ir-others p b')).toHaveCount(0);
    await expect(b.locator('#i01 input[name=liked]')).not.toBeChecked();
    await save(b,'#i01',()=>b.click('#i01 .ir-like span'));
    await a.reload();
    await a.selectOption('#ir-filter','both');
    await expect(a.locator('.ir-card:visible')).toHaveCount(1);
    await expect(a.locator('#i01 .ir-others')).toContainText('E2E');
    await a.click('nav.ir-tabs a[href*="gidas"]');
    await expect(a.locator('.ir-card')).toHaveCount(4);
    expect(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    for(const url of await a.locator('.ir-photo img').evaluateAll(imgs=>imgs.map(i=>i.src))){
      const r=await a.request.get(url);
      expect(r.headers()['content-type']).toBe('image/png');
      expect(r.headers()['cache-control']).toContain('no-store');
      expect((await r.body()).subarray(1,4).toString()).toBe('PNG');
    }
    await a.click('#g03 .ir-form summary');
    await save(a,'#g03',()=>a.fill('#g03 textarea','Test 069'));
    await b.goto(guide);
    await expect(b.locator('#g03 .ir-others')).toContainText('Test 069');
    const req=await b.locator('#g03 form').evaluate(f=>Object.fromEntries(new FormData(f)));
    expect((await b.request.post(guide,{form:{...req,key:'i99'}})).status()).toBe(422);
    expect((await b.request.post(guide,{form:{...req,note:'x'.repeat(1201)}})).status()).toBe(422);
    expect((await b.request.post(guide,{form:{key:'g03',revision:'0',liked:'1'}})).ok()).toBeFalsy();
    noJsErrors(a);noJsErrors(b);
  }finally{
    wipe();sql(`DELETE FROM club_idea_marks WHERE item_key IN ('g03','i01') AND account_id=(SELECT id FROM accounts WHERE email='${owner}')`);
  }
});
