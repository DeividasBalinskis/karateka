const {test, expect} = require('@playwright/test');
const {login,sql,noJsErrors,gameStyle} = require('./helpers');
const fs=require('node:fs'),path=require('node:path');
const studio='admin/dojo-studio.php';
const dir=path.resolve(__dirname,'../../.ai/shots');
test.use({ trace:'off',screenshot:'off',video:'off' });
test('Studio · test administrator only, per-account, conflict safe, same rigs in all 15 rooms', async ({browser})=>{
  test.setTimeout(210000);gameStyle('tusas');
  const owner=sql("SELECT email FROM accounts WHERE role='admin' AND is_tester=0 AND status='active' ORDER BY id LIMIT 1");
  const second='studio-admin@karateka.test',limited='studio-tester@karateka.test';
  const wipe=()=>sql(`DELETE FROM accounts WHERE email IN ('${second}','${limited}')`);
  wipe();
  try{
    for(const [mail,flag] of [[second,0],[limited,1]])sql(`INSERT INTO accounts(email,password_hash,first_name,last_name,role,status,email_verified_at,approved_at,is_tester)
      SELECT '${mail}',password_hash,'E2E','Studio','admin','active',NOW(),NOW(),${flag} FROM accounts WHERE email='${owner}'`);
    const p=await login(browser,second,1440,900);
    const guest=await browser.newPage({baseURL:new URL(p.url()).origin});
    try{
      expect([302,303]).toContain((await guest.request.get(studio,{maxRedirects:0})).status());
    }finally{await guest.close()}
    for(const mail of [limited,'treneris@karateka.test','tevai@karateka.test']){
      const page=await login(browser,mail,375,812);
      try{
        expect((await page.request.get(studio)).status()).toBe(403);
        expect((await page.request.post(studio,{form:{draft:'{}'}})).status()).toBe(403);
      }finally{await page.context().close()}
    }
    await p.goto('dojo.php?spirits=1');
    const snap=async n=>{if(fs.existsSync(dir))await p.screenshot({path:path.join(dir,'spirit51-'+n+'.png')})};
    await p.waitForFunction(()=>window.DL && DL.hero());
    if (await p.evaluate(()=>!GameArt.inkId(DL.hero().species))) {
      await p.locator('[data-start="kitsune"]').click();
      await p.locator('[data-startok]').click();
    }
    await p.waitForSelector('.dl-hero canvas[data-spirit]');
    await expect(p.locator('#dl')).not.toHaveClass(/\benter\b/);
    if (!await p.evaluate(()=>DL.seen('dojo'))) {
      const completed=p.waitForResponse(r=>r.request().postData()?.includes('"tut":"dojo"'));
      await p.locator('.dl-skip').click();
      await (await completed).finished();
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    }
    await snap('home');
    await p.locator('.sp-studio').click({timeout:8000});
    await p.waitForURL('**/admin/dojo-studio.php');
    await expect(p.locator('#loading')).toBeHidden({timeout:9000});
    await expect(p.locator('#actor option')).toHaveCount(31);
    await expect(p.locator('#room option')).toHaveCount(15);
    await expect(p.locator('#pet option')).toHaveCount(19);
    await expect(p.locator('[data-layout]')).toHaveCount(6);
    await expect(p.locator('#fields input')).toHaveCount(21);
    await p.selectOption('#room','starwell');
    await p.selectOption('#pet','octopus');
    await expect(p.locator('#loading')).toBeHidden();
    const render=async()=>{
      await expect(p.locator('#loading')).toBeHidden();
      await p.evaluate(()=>new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(res))));
    };
    for(const key of await p.locator('#room option').evaluateAll(nodes=>nodes.map(el=>el.value))){
      await p.selectOption('#room',key);await render();
      expect(await p.evaluate(()=>document.getElementById('screen').getContext('2d').getImageData(165,200,1,1).data[3])).toBe(255);
    }
    await p.selectOption('#room','starwell');await render();
    await p.click('[data-mode="treniruote"]');await p.locator('#frame').fill('69');
    await expect(p.locator('#count')).toHaveText('70 / 88');
    const beforeFrame=await p.locator('#screen').evaluate(c=>c.toDataURL());
    await p.locator('#frame').fill('75');
    await expect(p.locator('#count')).toHaveText('76 / 88');
    expect(await p.locator('#screen').evaluate(c=>c.toDataURL()!=='' )).toBe(true);
    expect((await p.locator('#screen').evaluate(c=>c.toDataURL()))!==beforeFrame).toBe(true);
    await p.click('[data-mode="block"]');await p.locator('#frame').fill('27');await p.click('#next');
    await expect(p.locator('#count')).toHaveText('1 / 28');
    await p.locator('#frame').fill('4');
    await p.locator('#size').fill('111');
    await p.click('[data-group="4"]');
    await p.locator('#wingSize').fill('105');
    await p.click('[data-group="1"]');await p.locator('#cell').fill('64');
    await p.locator('#drawer').fill('43');await p.click('[data-layout="rail"]');await p.click('[data-rate="4"]');
    const note='★ Žaibas </script><b>彡</b>';
    await snap('studio');
    await p.fill('#notes',note);
    const save=()=>p.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith(studio));
    const reply=save();await p.click('#save');expect((await reply).status()).toBe(200);
    await expect(p.locator('#save')).toBeDisabled();
    await p.reload();await expect(p.locator('#notes')).toHaveValue(note);
    await expect(p.locator('#size')).toHaveValue('111');await expect(p.locator('#wingSize')).toHaveValue('105');
    await expect(p.locator('#count')).toHaveText('5 / 28');
    expect(await p.evaluate(()=>Object.values(STUDIO.drafts)[0].elapsed)).toBe(3200);
    await expect(p.locator('[data-mode="block"]')).toHaveAttribute('aria-pressed','true');
    await expect(p.locator('#try')).toHaveAttribute('href',/studio=rail&cell=64&opacity=58&drawer=43/);
    const check=await p.evaluate(async()=>{
      const key=Object.keys(STUDIO.drafts)[0],{revision,...d}=STUDIO.drafts[key],draft=JSON.stringify(d);
      async function send(override){
        const body=new URLSearchParams({_csrf:STUDIO.csrf,key,revision,draft,...override});
        return (await fetch(location.pathname,{method:'POST',body})).status;
      }
      return [await send({_csrf:'invalid'}),await send({key:'../:puppy:mist'}),await send({revision:0}),
        await send({draft:JSON.stringify({...d,settings:{...d.settings,size:800}})}),await send({draft:JSON.stringify({...d,layout:'unknown'})})];
    });
    expect(check).toEqual([403,422,409,422,422]);
    await p.selectOption('#actor','icepanda');
    await expect(p.locator('#notes')).toHaveValue('');
    await expect(p.locator('#loading')).toBeHidden();
    await expect(p.locator('#wingSize')).toBeDisabled();
    await p.selectOption('#library','icedragon:octopus:starwell');
    await expect(p.locator('#notes')).toHaveValue(note);
    await p.setViewportSize({width:320,height:568});
    expect(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await p.setViewportSize({width:375,height:812});
    await expect(p.locator('#loading')).toBeHidden();
    await p.evaluate(()=>scrollTo(0,0));await snap('studio375');
    expect(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await p.goto(await p.locator('#try').getAttribute('href'));
    expect(await p.locator('#dl').evaluate(el=>el.style.getPropertyValue('--slot-size'))).toBe('64px');
    await expect(p.locator('#dl')).toHaveAttribute('data-layout','rail');
    for(const layout of ['dock','rail','split','stack','reverse','classic']){
      for(const [width,height] of [[1440,900],[375,812],[320,568]]){
        await p.setViewportSize({width,height});
        await p.goto('dojo.php?studio='+layout);
        await expect(p.locator('#dl')).toHaveAttribute('data-layout',layout);
        await expect(p.locator('.dl-hero canvas[data-spirit]')).toBeVisible();
        await p.waitForTimeout(360);
        await snap('layout-'+layout+(width===320?'-small':width<720?'-phone':''));
        const buttons=p.locator('.dl-tools button:visible, .sp-room:visible, .sp-studio:visible, .sp-trade:visible, .sp-parcel:visible, .sp-feature:visible, .dl-prop:visible, .dl-pan button:visible');
        const bad=await buttons.evaluateAll(els=>els.filter(b=>{
          const r=b.getBoundingClientRect();
          return r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight||
               !b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
        }).map(b=>b.className));
        expect.soft(bad,layout+' '+width).toEqual([]);
      }
    }
    noJsErrors(p);
    const other=await login(browser,owner,375,812);
    await other.goto('dojo.php?spirits=1');
    await other.goto(studio);
    expect(await other.evaluate(()=>Object.values(STUDIO.drafts).some(d=>d.notes.startsWith('★ Žaibas')))).toBe(false);
    await other.context().close();await p.context().close();
  }finally{wipe()}
});
