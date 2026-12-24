// Same signed-in game window as on test. The separate local opt-in keeps older art checks useful.
const { test, expect } = require('@playwright/test');
const { sql, login, noJsErrors, gameStyle } = require('./helpers');
const fs = require('node:fs'), path = require('node:path');
const dir = path.join(__dirname, '..', '..', '.ai', 'shots');
test.use({ trace: 'off', screenshot: 'off', video: 'off' });
test('Floating Dojo · one model per fighter, saved rooms and split battles', async ({ browser }) => {
  test.setTimeout(150000);
  gameStyle('tusas');
  const admin = sql("SELECT email FROM accounts WHERE role='admin' AND status='active' ORDER BY id LIMIT 1");
  const p = await login(browser, admin, 1440, 900);
  p.setDefaultTimeout(11000);
  const api = d => p.evaluate(d => DL.api(d), d);
  const snap = async name => {
    if (!fs.existsSync(dir)) return;
    await p.waitForTimeout(380);
    await p.screenshot({path: path.join(dir,'spirit30-'+name+'.png')});
  };
  const failed = [];
  p.on('response', r => {if (r.url().includes('/spirits/') && r.status() >= 400) failed.push(r.status())});
  const ready = () => p.waitForSelector('.dl-hero canvas[data-spirit]');
  await p.goto('dojo.php?spirits=1');
  await p.waitForFunction(()=>window.DL && DL.hero());
  const saved = await p.evaluate(()=>({id:DL.hero().id,theme:document.body.dataset.theme,species:DL.hero().species}));
  const home = sql('SELECT HEX(home) FROM game_heroes WHERE id='+Number(saved.id));
  const account = Number(sql("SELECT id FROM accounts WHERE role='admin' AND status='active' ORDER BY id LIMIT 1"));
  const choice = sql("SELECT IFNULL(HEX(theme),'NULL') FROM accounts WHERE id="+account);
  const close = async () => {await p.locator('.dl-sheet .dl-x').click();await expect(p.locator('.dl-sheet')).toBeHidden()};
  try {
    if (await p.evaluate(()=>!GameArt.inkId(DL.hero().species))) {
      await p.locator('[data-start="kitsune"]').click();
      await p.locator('[data-startok]').click();
    }
    await ready();
    await expect(p.locator('#dl')).not.toHaveClass(/\benter\b/);
    if (!await p.evaluate(()=>DL.seen('dojo'))) await p.locator('.dl-skip').click();
    expect(await p.evaluate(()=>Object.keys(GAME.catalog.ink).length)).toBe(31);
    expect(await p.evaluate(()=>GAME.anim.length)).toBe(29);
    expect(await p.evaluate(()=>Object.values(GAME.spirits.ids))).toEqual(expect.arrayContaining(['K08','K16']));
    expect(await p.evaluate(()=>Object.values(GAME.spirits.ids).filter(x=>['K03','K20','K30'].includes(x)))).toEqual([]);
    await expect(p.locator('.spirit-chair')).toHaveCount(0);
    await p.locator('.spirit-bed').click();
    await expect(p.locator('#dl')).toHaveClass(/sp-sleep/);
    await snap('rest');
    await p.locator('.spirit-bed').click();
    await expect(p.locator('#dl')).not.toHaveClass(/sp-sleep/);
    for(const width of [1440,375]){
      await p.setViewportSize({width,height:width===375?812:900});
      await p.waitForTimeout(380);
      await snap('home-'+width);
      const board=await p.locator('.dl-pan').boundingBox();
      expect(Math.abs(board.x+board.width/2-width/2)).toBeLessThan(3);
      await p.locator('.dl-lv').click();
      await expect(p.locator('.dl-sheet')).toHaveAttribute('data-s','xp');
      await expect(p.locator('.sp-level progress')).toBeVisible();
      await snap('level-'+width);
      await close();
      const midpoint=selector=>p.locator(selector).evaluate(el=>{const r=el.getBoundingClientRect();return r.left+r.width/2});
      for (const prop of ['.dl-mirror','.dl-chest','.spirit-bed']) expect(await midpoint(prop)).toBeGreaterThan(width/2);
      await p.locator('.dl-mirror').click();
      await expect(p.locator('.dl-sheet')).toHaveAttribute('data-tab','chars');
      if(width===1440)expect(await midpoint('.dl-sheet')).toBeLessThan(width/2);
      await expect(p.locator('.iv-r [data-pick]')).toHaveCount(31);
      expect(await p.locator('.iv-l .pv-d h3').evaluate(h=>h.getBoundingClientRect().height>12 && h.getBoundingClientRect().top>=h.closest('.iv-l').getBoundingClientRect().top)).toBe(true);
      await snap('mirror-'+width);
      await p.locator('[data-anf]').click();
      await expect(p.locator('.iv-r [data-pick]:visible')).toHaveCount(29);
      await p.locator('[data-pending]').click();
      await expect(p.locator('.iv-r [data-pick]:visible')).toHaveCount(2);
      await expect(p.locator('.iv-r [aria-pressed="true"][data-pick]:visible')).toHaveCount(1);
      await p.locator('[data-big]').click();
      await expect(p.locator('[data-skin][data-g=fighter]')).toHaveCount(2);
      await p.locator('[data-skstep="1"]').click();
      await expect(p.locator(width===1440?'.dl-hero canvas':'.sk-p canvas')).toHaveAttribute('data-spirit',/K08|K16/);
      await snap('review-'+width);
      await p.locator('.dl-sheet [data-goback]').click();
      await expect(p.locator('.iv-r [data-pick]:visible')).toHaveCount(2);
      await p.locator('[data-pending]').click();
      for(const [key,id] of (width===1440 ? [['icedragon','K11'],['moth','K06'],['turtle','S03']] : [['shark','K25']])) {
        await p.locator('.iv-r [data-pick="'+key+'"]').click();
        await p.locator('button[data-use="'+key+'"]:enabled').click();
        await expect(p.locator('.dl-hero canvas')).toHaveAttribute('data-spirit',id);
        await expect(p.locator('.iv-r [data-pick="'+key+'"] canvas')).toHaveAttribute('data-spirit',id);
      }
      await close();
      await p.locator('.dl-chest').click();
      await expect(p.locator('.dl-sheet')).toHaveAttribute('data-s','inv');
      await expect(p.locator('.dl-sheet')).toHaveAttribute('data-side','l');
      await snap('chest-'+width);
      await close();
      await p.locator('.sp-room').click();
      await expect(p.locator('.dl-sheet')).toHaveAttribute('data-tab','places');
      await expect(p.locator('.iv-r [data-pick]')).toHaveCount(10);
      await snap('places-'+width);
      const room=width===1440?(saved.theme==='space'?'aurora':'space'):'sea';
      await p.locator('.iv-r [data-pick="'+room+'"]').click();
      const savedTheme=p.waitForResponse(r=>r.url().includes('tema.php') && r.request().method()==='POST' && r.request().postData()?.includes(room));
      await p.locator('button[data-use="'+room+'"]').click();
      expect((await savedTheme).ok()).toBe(true);
      await expect(p.locator('#dl')).toHaveAttribute('data-room',room);
      await close();
      expect(sql('SELECT theme FROM accounts WHERE id='+account)).toBe(room);
      await p.goto('pamokos.php');
      await expect(p.locator('body')).toHaveAttribute('data-theme',room);
      await expect(p.locator('.theme-pick[data-scope=me] .tp-sw')).toHaveCount(10);
      expect(await p.evaluate(()=>getComputedStyle(document.body,'::before').backgroundImage)).toContain('/spirits/');
      await snap('lessons-'+width);
      await p.goto('dojo.php');await ready();
      if (!await p.evaluate(()=>DL.seen('dojo'))) await p.locator('.dl-skip').click();
      await expect(p.locator('#dl')).toHaveAttribute('data-room',room);
      expect(await p.evaluate(()=>document.body.dataset.theme)).toBe(room);
      const invalid = await api({action:'save',data:{home:{spiritRoom:'unknown'}}});
      expect(invalid.hero.home.spiritRoom).toBe(room);
      await snap('changed-'+width);
    }
    // Admin can annotate all three kinds with the same gestures. Reload proves a server-side write.
    for(const [tab,k,kind] of [['chars','shark','fighter'],['places','sea','place'],['pets','owlet','pet']]){
      await p.evaluate(tab=>DL.open(tab),tab);
      await p.locator('[data-pick="'+k+'"]').click();
      await expect(p.locator('[data-rvn]')).toBeVisible();
      const savedResponse=()=>p.waitForResponse(r=>r.url().includes('tema.php') && r.request().method()==='POST' && r.status()===200);
      const note='Local review '+kind;
      const savedNote=savedResponse();
      await p.locator('[data-rvn]').fill(note);await savedNote;
      await p.locator('[data-rvl]').check();
      await expect(p.locator('.rv-s')).toHaveAttribute('data-st','ok');
      await snap('notes-'+tab);
      await p.reload();await ready();
      await p.evaluate(([tab,k])=>DL.open(tab,{sel:k}),[tab,k]);
      await expect(p.locator('[data-rvn]')).toHaveValue(note);
      await expect(p.locator('[data-rvl]')).toBeChecked();
      await p.locator('[data-big]').click();
      await expect(p.locator('.sk [data-rvn]')).toHaveValue(note);
      if(kind==='place'){
        await expect(p.locator('.sk-p img')).toBeVisible();
        await snap('review-room');
      }
      await p.locator('[data-skstep="1"]').click();
      await p.locator('[data-skstep="-1"]').click();
      await expect(p.locator('.sk [data-rvn]')).toHaveValue(note);
      await p.locator('.sk [data-rvn]').fill('');
      const clearing=savedResponse();
      await p.locator('.sk [data-rvl]').uncheck();await clearing;await close();
    }
    // Room art remains clickable all the way through the entire catalog.
    for(const [width,height] of [[3440,1440],[2560,1080],[1440,900],[1024,768],[768,1024],[375,812],[375,667],[320,568]]){
      await p.setViewportSize({width,height});
      await p.evaluate(()=>{DL.hero().pet={species:'crab'};DL.home()});
      await p.waitForSelector('.dl-pet canvas');
      await snap('size-'+width+'-'+height);
      const blocked=await p.evaluate(async()=>{
        const prev=document.body.dataset.theme,blocked=[];
        for(const key of Object.keys(GAME.spirits.rooms)){
          document.body.dataset.theme=key;
          GameArt.spirits.layout(DL);
          const room=getComputedStyle(document.querySelector('#dl'));
          const pet=document.querySelector('.dl-pet').getBoundingClientRect();
          const board=document.querySelector('.dl-pan').getBoundingClientRect();
          if(pet.bottom>board.top+2 && pet.left<board.right && pet.right>board.left)blocked.push(key+' pet');
          const ratio=matchMedia('(max-aspect-ratio:9/10)').matches?.5:matchMedia('(min-aspect-ratio:21/10)').matches?3:2;
          const w=parseFloat(room.getPropertyValue('--sp-width')),h=parseFloat(room.getPropertyValue('--sp-height'));
          if(Math.abs(w/h-ratio)>.01)blocked.push('stretched');
          const x=(document.querySelector('#dl').clientWidth-parseFloat(room.getPropertyValue('--friend-x')))*544/w;
          if(ratio===2&&key==='mountains'&&!(x>0&&x<=244))blocked.push('pet off the mountain terrace');
          for(const el of document.querySelectorAll('.dl-prop')){
            const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
            if(!hit||!el.contains(hit))blocked.push(key+' '+el.className);
          }
        }
        document.body.dataset.theme=prev;GameArt.spirits.layout(DL);
        return blocked;
      });
      expect.soft(blocked.length,width+'x'+height+' '+blocked.join(', ')).toBe(0);
    }
    await p.evaluate(()=>{DL.hero().pet=null;DL.home()});
    await p.setViewportSize({width:812,height:375});
    await p.waitForTimeout(600);
    await snap('landscape');
    expect(await p.evaluate(()=>{
      const a=document.querySelector('.dl-tools').getBoundingClientRect(),b=document.querySelector('.sp-room').getBoundingClientRect();
      return b.right<=a.left || a.bottom<=b.top;
    })).toBe(true);
    await p.locator('.dl-mirror').click();
    await expect(p.locator('.dl-sheet')).toHaveAttribute('data-tab','chars');
    await close();
    await p.setViewportSize({width:375,height:812});
    const ids=await p.evaluate(async()=>{
      const result=[];
      const div=document.createElement('div');
      div.style.cssText='position:absolute;inset:0;display:grid;grid-template-columns:repeat(6,54px);align-content:start';
      document.getElementById('dl').append(div);
      for(const k of Object.keys(GAME.catalog.ink)) div.insertAdjacentHTML('beforeend',DL.heroPic({species:k}));
      const arr=Array.from(div.querySelectorAll('canvas'));
      for(const c of arr)c.style.width=c.style.height='54px';
      for(let j=0;j<90 && arr.some(c=>!c.dataset.spirit);j++) await new Promise(r=>setTimeout(r,100));
      for(const c of arr){
        const pix=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        if(pix.some((v,i)=>i%4===3&&v>0))result.push(c.dataset.spirit);
      }
      div.remove();return result
    });
    expect(new Set(ids).size).toBe(31);
    await p.emulateMedia({reducedMotion:'no-preference'});
    await p.locator('.dl-play').click();
    await p.locator('[data-game="kova"]').click();
    await p.evaluate(()=>{
      const sample=()=>{
        const me=document.querySelector('.gl-f.my .gl-h'),op=document.querySelector('.gl-f.op .gl-h');
        if(!me||!op)return;
        const x=el=>{const r=el.getBoundingClientRect();return Math.round(r.left+r.width/2)};
        const visible=getComputedStyle(document.querySelector('.kv')).visibility==='visible';
        window.flight.push([x(me),x(op),visible]);
      };
      window.flight=[];
      window.timeline=setInterval(sample,35);
    });
    await p.locator('[data-bot="normal"]').click();
    await p.waitForSelector('.gl-f.my .gl-h');
    await p.waitForTimeout(335);
    if(fs.existsSync(dir))await p.screenshot({path:path.join(dir,'spirit30-flight.png')});
    await p.waitForTimeout(280);
    if(fs.existsSync(dir))await p.screenshot({path:path.join(dir,'spirit30-arrival.png')});
    await p.waitForSelector('.kv [data-att]');
    await expect(p.locator('#dl')).toHaveAttribute('data-rival','dojo');
    await expect(p.locator('#dl')).toHaveAttribute('data-room','sea');
    expect(await p.locator('.spirit-hall>div').evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).a)).toBe(-1);
    await expect(p.locator('#dl')).not.toHaveClass(/sp-flight/);
    const flight=await p.evaluate(()=>{clearInterval(window.timeline);return window.flight});
    const moving=flight.filter(f=>!f[2]);
    expect(moving.length).toBeGreaterThan(2);
    expect(moving[0][0]-moving.at(-1)[0]).toBeGreaterThan(15);
    expect(moving[0][1]-moving.at(-1)[1]).toBeGreaterThan(50);
    expect(await p.locator('.spirit-hall').evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).a)).toBe(-1);
    await p.waitForTimeout(380);
    if (await p.locator('.dl-skip').isVisible()) await p.locator('.dl-skip').click();
    for(const width of [375,1440]){
      await p.setViewportSize({width,height:width===375?812:900});
      await p.waitForTimeout(800);
      const l=await p.locator('.gl-f.my canvas.ink-hero[data-spirit]').boundingBox();
      const r=await p.locator('.gl-f.op canvas.ink-hero[data-spirit]').boundingBox();
      expect(l.x+l.width/2).toBeLessThan(width/2);
      expect(r.x+r.width/2).toBeGreaterThan(width/2);
      await snap('battle-'+width);
    }
    await p.locator('.kv [data-att]').first().click();
    await p.locator('.kv [data-def]').first().click();
    const gear=await p.evaluate(()=>DL.hero().gt.gear.style);
    if(gear==='dual') await p.locator('.kv [data-att]').nth(1).click();
    if(gear==='shield') await p.locator('.kv [data-def]').nth(1).click();
    await expect(p.locator('[data-go]')).toBeEnabled();
    const turn=p.waitForResponse(r=>r.url().includes('zaidimas.php') && r.request().method()==='POST' && r.request().postDataJSON().action==='turn');
    await p.locator('[data-go]').click();
    expect((await (await turn).json()).ok).toBe(true);
    await expect(p.locator('.dl-game')).not.toHaveClass(/\bbusy\b/);
    await expect(p.locator('.gl-f.my canvas.ink-hero[data-spirit]')).toBeVisible();
    await snap('turn');
    noJsErrors(p);
    expect(failed).toEqual([]);
  } finally {
    const match=Number(new URL(p.url()).searchParams.get('m'));
    if (match) await api({action:'forfeit',match});
    if(choice==='NULL'||/^[a-f0-9]*$/i.test(choice))sql('UPDATE accounts SET theme='+(choice==='NULL'?'NULL':"UNHEX('"+choice+"')")+' WHERE id='+account);
    if (/^[a-f0-9]+$/i.test(home) && /^[a-z0-9-]+$/.test(saved.species)) {
      sql("UPDATE game_heroes SET home=UNHEX('"+home+"'),species='"+saved.species+"' WHERE id="+Number(saved.id));
    }
    await p.context().close();
  }
});

test('Floating Dojo · a member sees the rooms and no design review controls', async ({ browser }) => {
  gameStyle('tusas');
  const prev = sql("SELECT value FROM site_settings WHERE name='game_access'");
  sql("INSERT INTO site_settings (name,value) VALUES ('game_access','all') ON DUPLICATE KEY UPDATE value='all'");
  try {
    const p = await login(browser, 'narys@karateka.test', 375, 812);
    await p.goto('dojo.php?spirits=1');
    await p.waitForFunction(()=>window.DL && DL.hero());
    expect(await p.evaluate(()=>[GAME.admin,GAME.anim,Object.keys(GAME.spirits.rooms).length])).toEqual([false,null,10]);
    if (await p.evaluate(()=>!GameArt.inkId(DL.hero().species))) {
      await p.locator('[data-start="kitsune"]').click();
      await p.locator('[data-startok]').click();
    }
    await p.waitForSelector('.dl-hero canvas[data-spirit]');
    if (!await p.evaluate(()=>DL.seen('dojo'))) await p.locator('.dl-skip').click();
    await p.locator('.dl-mirror').click();
    await expect(p.locator('.dl-sheet')).toHaveAttribute('data-tab','chars');
    await expect(p.locator('[data-pending],[data-anf],.dl-sheet .an,[data-rvn],[data-rvl]')).toHaveCount(0);
    expect(await p.evaluate(()=>!!window.SpiritNotes)).toBe(false);
    expect(await p.evaluate(async()=>{
      const body=new URLSearchParams({_csrf:GAME.csrf,action:'review',scope:'spirits29',kind:'place',id:'sakura',like:'1',note:''});
      return (await fetch('tema.php',{method:'POST',body})).status;
    })).toBe(403);
    noJsErrors(p);
    await p.context().close();
  } finally {
    if (/^[a-z_]+$/.test(prev)) sql("UPDATE site_settings SET value='"+prev+"' WHERE name='game_access'");
    else sql("DELETE FROM site_settings WHERE name='game_access'");
  }
});

test('Floating Dojo · two screens keep the landscapes each player brought into battle', async ({browser})=>{
  test.setTimeout(80000);
  gameStyle('tusas');
  const admin=sql("SELECT email FROM accounts WHERE role='admin' AND status='active' ORDER BY id LIMIT 1");
  const players=[admin,'jaunuolis@karateka.test'];
  const before=players.map(mail=>sql("SELECT IFNULL(HEX(theme),'NULL') FROM accounts WHERE email='"+mail.replace(/'/g,"''")+"'"));
  const access=sql("SELECT value FROM site_settings WHERE name='game_access'");
  const windows=[];
  let match;
  const api=(p,d)=>p.evaluate(d=>DL.api(d),d);
  try{
    sql("INSERT INTO site_settings (name,value) VALUES ('game_access','all') ON DUPLICATE KEY UPDATE value='all'");
    for(const [i,mail] of players.entries()){
      const p=await login(browser,mail,i?375:1440,i?812:900);
      windows.push(p);
      await p.goto('dojo.php?spirits=1');
      await p.waitForFunction(()=>window.DL && DL.hero());
      const theme=i?'aurora':'autumn';
      expect(await p.evaluate(t=>ThemePick.mine(t,true),theme)).toBe(true);
      await expect(p.locator('#dl')).toHaveAttribute('data-room',theme);
    }
    const [a,b]=windows;
    const inv=await api(a,{action:'invite',to:await b.evaluate(()=>DL.hero().id),game:'kova'});
    expect(inv.ok).toBe(true);match=Number(inv.id);
    expect(await a.evaluate(()=>ThemePick.mine('dunes',true))).toBe(true);
    expect((await api(b,{action:'accept',id:match})).ok).toBe(true);
    for(const [i,p] of windows.entries()){
      const view=(await api(p,{match})).match;
      expect(view.side).toBe(i?'b':'a');
      expect(view.vieta).toEqual({a:'autumn',b:'aurora'});
      expect(view.state.rooms).toBeUndefined();
      await p.emulateMedia({reducedMotion:'reduce'});
      await p.goto('dojo.php?m='+match);
      await expect(p.locator('#dl')).toHaveAttribute('data-room',i?'aurora':'autumn');
      await expect(p.locator('#dl')).toHaveAttribute('data-rival',i?'autumn':'aurora');
      await expect(p.locator('.gl-f.my canvas')).toBeVisible();
      await expect(p.locator('#dl')).not.toHaveClass(/sp-flight/);
      noJsErrors(p);
    }
  }finally{
    if(match)sql("UPDATE game_matches SET status='cancelled' WHERE id="+match+" AND status IN ('invited','active')");
    for(const p of windows)await p.context().close();
    for(const [i,value] of before.entries())if(value==='NULL'||/^[a-f0-9]*$/i.test(value))sql('UPDATE accounts SET theme='+(value==='NULL'?'NULL':"UNHEX('"+value+"')")+" WHERE email='"+players[i].replace(/'/g,"''")+"'");
    if(/^[a-z_]+$/.test(access))sql("UPDATE site_settings SET value='"+access+"' WHERE name='game_access'");
    else sql("DELETE FROM site_settings WHERE name='game_access'");
  }
});
