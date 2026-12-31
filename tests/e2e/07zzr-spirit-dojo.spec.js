// Same signed-in game window as on test. The separate local opt-in keeps older art checks useful.
const { test, expect } = require('@playwright/test');
const { sql, login, noJsErrors, gameStyle } = require('./helpers');
const fs = require('node:fs'), path = require('node:path');
const dir = path.join(__dirname, '..', '..', '.ai', 'shots');
test.use({ trace: 'off', screenshot: 'off', video: 'off' });
test('Floating Dojo · one model per fighter, saved rooms and split battles', async ({ browser }) => {
  test.setTimeout(220000);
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
  const contacts = async (choice,back=false,immediate=false)=>{
    const launch=p.locator('#'+choice+'Fab');
    await expect(launch).toBeVisible();
    await launch.click();
    const card=p.locator('#'+choice+'Panel');
    await expect(card).toBeVisible();
    await expect(p.locator('#dl')).not.toHaveAttribute('inert','');
    if (!immediate) await snap('contact-'+choice+'-'+p.viewportSize().width);
    if(back)await p.goBack();else await p.keyboard.press('Escape');
    await expect(card).toBeHidden();
    await expect(p.locator('#dl')).not.toHaveAttribute('inert','');
    await expect(p.locator('#dl')).not.toHaveAttribute('data-contact-back','');
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await expect(launch).toBeFocused();
  };
  // A diagonal transfer can spend longer than the old dismissal delay
  // over scenery between the hand and helmet. Only controls capture clicks.
  const crossGap = async (panel,attr) => {
    const hand=panel.locator('['+attr+'="desine"]'),head=panel.locator('['+attr+'="galva"]');
    await hand.hover();
    await p.waitForTimeout(140);
    const [a,b]=await Promise.all([hand.boundingBox(),head.boundingBox()]);
    await p.mouse.move((a.x+b.x)/2+(a.width+b.width)/4,(a.y+b.y)/2+(a.height+b.height)/4,{steps:10});
    await p.waitForTimeout(610);
    await expect(head).toBeVisible();
    await head.hover({timeout:2000});
    await expect(panel.locator('.sp-hand-rule')).toBeVisible();
    await p.waitForTimeout(125);
  };
  const failed = [];
  p.on('response', r => {if (r.url().includes('/spirits/') && r.status() >= 400) failed.push(r.status())});
  const ready = () => p.waitForSelector('.dl-hero canvas[data-spirit]');
  await p.goto('dojo.php?spirits=1');
  await p.waitForFunction(()=>window.DL && DL.hero());
  const saved = await p.evaluate(()=>({id:DL.hero().id,theme:document.body.dataset.theme,species:DL.hero().species}));
  const outfit=sql('SELECT HEX(equipped) FROM game_heroes WHERE id='+Number(saved.id));
  const home = sql('SELECT HEX(home) FROM game_heroes WHERE id='+Number(saved.id));
  const account = Number(sql("SELECT id FROM accounts WHERE role='admin' AND status='active' ORDER BY id LIMIT 1"));
  const choice = sql("SELECT IFNULL(HEX(theme),'NULL') FROM accounts WHERE id="+account);
  const close = async () => {await p.locator('.dl-sheet .dl-x').click();await expect(p.locator('.dl-sheet')).toBeHidden()};
  try {
    // Temporarily hidden art should have a working preview, without replacing
    // the member's saved theme. Check both the website and the game.
    sql("UPDATE accounts SET theme='space' WHERE id="+account);
    await p.goto('dojo.php?spirits=1');
    await p.waitForFunction(()=>window.DL && DL.hero());
    await expect(p.locator('body')).toHaveAttribute('data-theme','dojo');
    expect(await p.evaluate(()=>GameArt.spirits.roomOf('dark'))).toBe('dojo');
    expect(sql("SELECT theme FROM accounts WHERE id="+account)).toBe('space');
    expect(await p.evaluate(async()=>{
      const body=new URLSearchParams({_csrf:GAME.csrf,scope:'me',theme:'aurora'});
      return (await fetch('tema.php',{method:'POST',body})).status;
    })).toBe(400);
    expect(sql("SELECT theme FROM accounts WHERE id="+account)).toBe('space');
    if (await p.evaluate(()=>!GameArt.inkId(DL.hero().species))) {
      await p.locator('[data-start="kitsune"]').click();
      await p.locator('[data-startok]').click();
    }
    await ready();
    await expect(p.locator('#dl')).not.toHaveClass(/\benter\b/);
    if (!await p.evaluate(()=>DL.seen('dojo'))) {
      const completed=p.waitForResponse(r=>r.request().postData()?.includes('"tut":"dojo"'));
      await p.locator('.dl-skip').click();
      await (await completed).finished();
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    }
    // Hold a real response in transit. A second press and Escape must not
    // roll a second reward, hide the current one or leave an empty screen.
    const demo=Number(saved.id);
    sql("INSERT INTO game_boxes (hero_id,reason,title) VALUES ("+demo+",'ui_test_box','Dojo')");
    const giftId=Number(sql("SELECT id FROM game_boxes WHERE hero_id="+demo+" AND reason='ui_test_box'"));
    await api({hero:1});
    await p.evaluate(id=>{const h=DL.hero();h.boxes=h.boxes.filter(b=>Number(b.id)===id);DL.home()},giftId);
    let posts=0;
    const intercept=async route=>{
      const req=route.request();
      if(req.method()!=='POST'||req.postDataJSON().action!=='box')return route.continue();
      posts++;
      const response=await route.fetch();
      expect((await response.json()).ok).toBe(true);
      await new Promise(resolve=>setTimeout(resolve,690));
      await route.abort('failed');
    };
    await p.route('**/zaidimas.php',intercept);
    await expect(p.locator('.bs-goal')).toContainText('/3');
    const parcel=p.locator('.sp-parcel');
    for (const [width,height] of [[320,568],[568,320],[768,1024],[1440,900]]) {
      await p.setViewportSize({width,height});
      await parcel.click({trial:true});
      await expect.poll(()=>parcel.evaluate(b=>{
        const home=b.closest('.dl-home'), rect=b.getBoundingClientRect();
        const deck=home.getBoundingClientRect().top+parseFloat(getComputedStyle(home).getPropertyValue('--landing'));
        const sign=home.querySelector('.sp-trade').getBoundingClientRect();
        const overlap=Math.min(rect.right,sign.right)-Math.max(rect.left,sign.left)>1 &&
          Math.min(rect.bottom,sign.bottom)-Math.max(rect.top,sign.top)>1;
        return Math.abs(rect.bottom-deck)<2 && !overlap;
      })).toBe(true);
    }
    await snap('waiting-gift');
    await p.locator('.sp-parcel[data-s="gift"]').click();
    if(await p.evaluate(()=>!DL.hero().pets.length)){
      await p.locator('[data-first]').first().click();
      await p.locator('[data-buddy]').click();
      await expect(p.locator('.dl-sheet')).toBeHidden();
      await p.waitForSelector('[data-openbox]');
      expect(posts).toBe(0);
    }
    await snap('gift');
    await p.locator('[data-openbox]').click();
    await p.keyboard.press('Escape');
    await expect(p.locator('.gf [data-later]')).toBeDisabled();
    await expect(p.locator('.gf [data-openbox]')).toBeDisabled();
    await expect(p.locator('[data-nextgift]')).toBeVisible();
    await p.unroute('**/zaidimas.php',intercept);
    await snap('unwrap');
    expect(posts).toBe(1);
    expect((await api({action:'box',id:giftId})).ok).toBe(false);
    expect((await api({receipt:'box',id:giftId})).ok).toBe(true);
    await p.locator('[data-nextgift]').click();
    if(await p.locator('.dl-over [data-later]').isVisible())await p.locator('.dl-over [data-later]').click();
    expect(await p.evaluate(()=>Object.keys(GAME.catalog.ink).length)).toBe(31);
    expect(await p.evaluate(()=>GAME.anim.length)).toBe(29);
    expect(await p.evaluate(()=>Object.values(GAME.spirits.ids))).toEqual(expect.arrayContaining(['K08','K16']));
    expect(await p.evaluate(()=>Object.values(GAME.spirits.ids).filter(x=>['K03','K20','K30'].includes(x)))).toEqual([]);
    await expect(p.locator('.spirit-chair')).toHaveCount(0);
    await p.evaluate(()=>{DL.hero().pet={species:'crab'};DL.home()});
    await p.locator('.dl-pet .dl-hit').click();
    await expect(p.locator('.dl-hero')).toHaveClass(/sp-touch/);
    await expect(p.locator('.dl-pet')).toHaveClass(/sp-happy/);
    if(fs.existsSync(dir))await p.screenshot({path:path.join(dir,'spirit30-stroke.png')});
    await expect(p.locator('.dl-hero')).not.toHaveClass(/sp-touch/);
    await expect(p.locator('.dl-pet')).not.toHaveClass(/sp-happy/);
    const beforeRest=await p.locator('.dl-hero').boundingBox();
    await p.locator('.spirit-bed').click();
    await expect(p.locator('#dl')).toHaveClass(/sp-sleep/);
    await expect(p.locator('.spirit-bed')).toHaveAccessibleName(/Pabusti|Wake up|Проснуться/);
    await expect(p.locator('#dl')).not.toHaveClass(/sp-rest-motion/);
    // Use the same pet after the state response to check the cushion anchor.
    await p.evaluate(()=>{DL.hero().pet={species:'crab'};DL.home()});
    await p.waitForSelector('.dl-pet canvas');
    await snap('rest');
    const resting=await p.evaluate(()=>{
      const pos=s=>document.querySelector(s).getBoundingClientRect();
      const p=pos('.dl-pet'),b=pos('.spirit-bed'),f=pos('.dl-hero');
      return Math.abs(f.left+f.width*.5-b.left-b.width*.5)<4 && p.top+p.height*.5>b.top && p.bottom<pos('.dl-pan').top;
    });
    expect(resting).toBe(true);
    expect((await p.locator('.dl-hero').boundingBox()).width).toBeCloseTo(beforeRest.width,0);
    await p.locator('.spirit-bed').click();
    await expect(p.locator('#dl')).not.toHaveClass(/sp-sleep/);
    await expect(p.locator('.spirit-bed')).toHaveAccessibleName(/Miegoti|Sleep|Спать/);
    await p.evaluate(()=>{DL.hero().pet=null;DL.home()});
    // The equipment drawer changes sides when a small phone rotates.
    // The character being dressed must stay on the free side, under the slots.
    for(const [width,height] of [[320,568],[568,320],[640,360],[844,390]]){
      await p.setViewportSize({width,height});
      await p.locator('.dl-chest').click();
      await expect(p.locator('.dl-sheet')).toHaveAttribute('data-tab','items');
      await expect.poll(async()=>{
        const actor=await p.locator('.dl-hero canvas').boundingBox();
        const slots=await p.locator('.dl-eq').boundingBox();
        const drawer=await p.locator('.dl-sheet').boundingBox();
        if(!actor||!slots||!drawer)return false;
        const x=actor.x+actor.width/2,y=actor.y+actor.height/2;
        return x>0&&x<width&&y<height&&y>slots.y+slots.height&&(width>height?x<drawer.x:y<drawer.y);
      },{message:'Visible character next to the chest at '+width+'×'+height}).toBe(true);
      const equipment=p.locator('.dl-eq button[data-sq]:visible');
      await expect(equipment).toHaveCount(5);
      for (const slot of await equipment.all()) await slot.click({trial:true,timeout:3000});
      await snap('wear-'+width);
      await close();
      if(width===320||width===568){
        await p.locator('.sp-room').click();
        const destination=await p.locator('#dl').getAttribute('data-room')==='cinder'?'spore':'cinder';
        await p.locator('.sp-site[data-pick="'+destination+'"]').click();
        await expect(p.locator('.iv-l .pv-d h3')).toBeInViewport({ratio:.95});
        await expect(p.locator('.iv-l [data-use="'+destination+'"]')).toBeInViewport({ratio:.95});
        await close();
      }
    }
    for(const width of [1440,375]){
      await p.setViewportSize({width,height:width===375?812:900});
      await p.waitForTimeout(380);
      await snap('home-'+width);
      await p.locator('.dl-hero .dl-hit').hover();
      await expect(p.locator('.sp-outfit')).toHaveClass(/shown/);
      await snap('equipment-'+width);
      if(width>=1440)await crossGap(p.locator('.sp-outfit'),'data-ring');
      await expect(p.locator('[data-ring="desine"]')).toHaveAccessibleDescription(/1/);
      for(const q of ['galva','desine','kaire','kunas','krutine'])await p.locator('[data-ring="'+q+'"]').click({trial:true,timeout:2500});
      await p.keyboard.press('Escape');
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
      await expect(p.locator('.iv-t button')).toHaveCount(2);
      await snap('mirror-'+width);
      if(width===1440){
        const paper=await p.locator('.dl-sheet').boundingBox();
        expect((await p.locator('.dl-hero').boundingBox()).x).toBeGreaterThan(paper.x+paper.width);
      }
      await contacts('chat',true);
      await expect(p.locator('.dl-sheet')).toBeVisible();
      await expect(p.locator('.dl-sheet')).toHaveAttribute('data-tab','chars');
      await contacts('fb');
      await expect(p.locator('.dl-sheet')).toBeVisible();
      await expect(p.locator('.iv-r [data-pick]')).toHaveCount(31);
      await expect(p.locator('[data-anf],[data-pending],[data-rvn],[data-rvl]')).toHaveCount(0);
      await p.locator('[data-big]').click();
      await expect(p.locator('[data-skin][data-g=fighter]')).toHaveCount(31);
      await p.locator('[data-skstep="1"]').click();
      await snap('gallery-'+width);
      await p.locator('.dl-sheet [data-goback]').click();
      await expect(p.locator('.iv-r [data-pick]:visible')).toHaveCount(31);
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
      await expect(p.locator('.dl-sheet')).toHaveAttribute('data-tab','items');
      await expect(p.locator('.iv-t button')).toHaveCount(2);
      await snap('chest-'+width);
      if(width===1440){
        await p.locator('.dl-chest').click();
        await expect(p.locator('.dl-sheet')).toBeHidden();
        await p.locator('.sp-trade').click();
        await expect(p.locator('.dl-sheet')).toHaveAttribute('data-tab','trade');
        await snap('trade-'+width);
        await p.locator('.sp-trade').click();
        await expect(p.locator('.dl-sheet')).toBeHidden();
        await p.locator('.dl-chest').click();
        await p.locator('.iv-t [data-s="cards"]').click();
        const deck=await p.evaluate(()=>DL.hero().gt.deck);
        const pin=p.locator('.dl-sheet [data-pin]');
        await expect(pin).toBeVisible();
        if (await pin.getAttribute('aria-pressed')==='true') await p.locator('[data-deck]:not([aria-selected=true])').first().click();
        const key=await pin.getAttribute('data-pin');
        await pin.click();
        await expect(p.locator('.sp-feature')).toHaveAttribute('data-feature',key);
        await close();
        const chest=await p.locator('.dl-chest').boundingBox();
        const card=await p.locator('.sp-feature').boundingBox();
        expect(card.x).toBeGreaterThanOrEqual(chest.x);
        expect(card.x+card.width).toBeLessThanOrEqual(chest.x+chest.width);
        expect(card.y+card.height).toBeLessThanOrEqual(chest.y+chest.height);
        await snap('featured');
        const fresh=await api({hero:1});
        expect(fresh.hero.gt.featured).toBe(key);
        expect(fresh.hero.gt.deck).toEqual(deck);
        await p.locator('.sp-feature').click();
        await expect(pin).toHaveAttribute('aria-pressed','true');
        await p.setViewportSize({width:667,height:375});
        await p.locator('[data-deck]:not([aria-selected=true])').first().click();
        const second=await pin.getAttribute('data-pin');
        expect(second).not.toBe(key);
        await pin.click();
        await expect(p.locator('.sp-feature')).toHaveAttribute('data-feature',second);
        await snap('cards-landscape');
        expect((await api({hero:1})).hero.gt.deck).toEqual(deck);
        await p.setViewportSize({width,height:900});
        await pin.click();
        await expect(p.locator('.sp-feature')).toBeHidden();
        expect((await api({hero:1})).hero.gt.featured).toBe('');
        await close();
        await p.locator('.dl-chest').click();
      }
      if(width===375){
        const jump=p.locator('.iv-items [data-items-list]');
        await expect(jump).toBeInViewport();
        await jump.click();
        const item=p.locator('.iv-items .gd [data-pick="s_trumpas"]');
        await expect(item).toBeInViewport();
        await item.click();
        await expect(p.locator('.pv-g [data-gput="s_trumpas"]').first()).toBeInViewport();
        await expect(p.locator('.pv-d .sp-compare').first()).toBeInViewport();
        expect(await p.locator('.iv-items').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
        await snap('swap-375');
      }
      if(width===1440){
        const kit=await p.evaluate(()=>DL.hero().gt.owned);
        expect(kit.s_trumpas).toBe(2);
        for(const k of ['s_dvirankis','s_kardas','s_lenta','s_kimono','s_liemene','s_salmas'])expect(kit[k]).toBe(1);
        const equip=async (slot,k)=>{
          await p.locator('.dl-eq [data-sq="'+slot+'"]').click();
          const item=p.locator('.iv-r [data-pick="'+k+'"]');
          if(await item.getAttribute('aria-pressed')!=='true')await item.click();
          await p.locator('[data-gput="'+k+'"][data-gsq="'+slot+'"]').click();
          await expect.poll(()=>p.evaluate(slot=>DL.hero().gt.gear.sq[slot],slot)).toBe(k);
        };
        await p.locator('.sp-start summary').click();
        await snap('styles');
        for(const style of ['one','staff','shield']){
          await p.locator('[data-hands="'+style+'"]').click();
          await expect.poll(()=>p.evaluate(()=>DL.hero().gt.gear.style)).toBe(style);
        }
        await equip('desine','s_trumpas');await equip('kaire','s_trumpas');
        expect(await p.evaluate(()=>DL.hero().gt.gear.style)).toBe('dual');
        await equip('desine','s_dvirankis');
        expect(await p.evaluate(()=>DL.hero().gt.gear.sq.kaire)).toBe('');
        await equip('kaire','s_lenta');
        expect(await p.evaluate(()=>DL.hero().gt.gear.sq.desine)).toBe('');
        await equip('desine','s_kardas');
        // A three-piece fixture with the missing fourth in the bag.
        // Suggestions are a preview only, even when opened by keyboard.
        await close();
        const previous=await p.evaluate(()=>DL.hero().gt);
        const snapshot=await p.evaluate(()=>{
          const g=DL.hero().gt;
          Object.assign(g.gear.sq,{galva:'i_raistis_ugnis',kunas:'i_kimono_ugnis',krutine:'i_amuletas_vanduo'});
          const keys=['i_raistis_ugnis','i_kimono_ugnis','i_amuletas_vanduo','i_ginklas_vanduo'];
          for(const k of keys)g.owned[k]=1;
          return g.gear.sq;
        });
        await p.locator('.dl-chest').click();
        await p.locator('.sp-ideas summary').click();
        const idea=p.locator('[data-preview-set=i_ginklas_vanduo]');
        await expect(idea).toBeVisible();
        await snap('idea');
        await idea.press('Enter');
        await expect(p.locator('.pv-d .sp-compare')).toContainText(await p.evaluate(()=>GAME.gt.combos['ugnis+vanduo'][0]));
        await expect(p.locator('.pv-g [data-gput=i_ginklas_vanduo]')).toBeVisible();
        expect(await p.evaluate(()=>DL.hero().gt.gear.sq)).toEqual(snapshot);
        await snap('idea-comparison');
        await p.evaluate(g=>{DL.hero().gt=g},previous);
      }
      await close();
      for (const [choice,back] of [['chat',true],['fb',false]]) {
        await contacts(choice,back,true);
        await expect(p.locator('.dl-sheet')).toBeHidden();
      }
      // Open the other panel in the microtask between closing and history traversal.
      await p.locator('#fbFab').click();
      await expect(p.locator('#dl')).toHaveAttribute('data-contact-open', 'fb');
      await p.evaluate(() => {
        document.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true, cancelable:true}));
        queueMicrotask(() => document.getElementById('chatFab').click());
      });
      await expect(p.locator('#chatPanel')).toBeVisible();
      await expect(p.locator('#dl')).not.toHaveAttribute('data-contact-back','');
      expect(await p.evaluate(()=>history.state?.spiritPanel)).toBe('chat');
      await p.goBack();
      await expect(p.locator('#chatPanel')).toBeHidden();
      await expect(p.locator('#chatFab')).toBeFocused();
      await expect(p.locator('.dl-hero')).toBeVisible();
      await p.locator('.dl-mirror').click();
      await p.locator('.iv-r [data-pick="moth"]').click();
      await p.locator('[data-big]').click();
      await p.locator('.sk-m [data-trial="moth"]').click();
      await expect(p.locator('.dl-sheet')).toBeHidden();
      await expect(p.locator('.dl-hero canvas')).toHaveAttribute('data-spirit','K06');
      await expect(p.locator('.sp-room')).toBeVisible();
      await p.locator('.dl-hero .dl-hit').hover();
      await expect(p.locator('.sp-outfit.shown')).toHaveCount(0);
      await snap('trial-'+width);
      await p.locator('.dl-try [data-trstep="1"]').click();
      await expect(p.locator('.dl-hero canvas')).not.toHaveAttribute('data-spirit','K06');
      await p.locator('.dl-try [data-trial]').click();
      await p.locator('.sp-room').click();
      await expect(p.locator('.dl-sheet')).toHaveAttribute('data-tab','places');
      await expect(p.locator('.iv-r [data-pick]')).toHaveCount(15);
      await snap('places-'+width);
      const room=width===1440?'mist':'sea';
      await p.locator('.iv-r [data-pick="'+room+'"]').click();
      const savedTheme=p.waitForResponse(r=>r.url().includes('tema.php') && r.request().method()==='POST' && r.request().postData()?.includes(room));
      await p.locator('button[data-use="'+room+'"]').click();
      expect((await savedTheme).ok()).toBe(true);
      await expect(p.locator('#dl')).toHaveAttribute('data-room',room);
      await close();
      expect(sql('SELECT theme FROM accounts WHERE id='+account)).toBe(room);
      await p.goto('pamokos.php');
      await expect(p.locator('body')).toHaveAttribute('data-theme',room);
      await expect(p.locator('.theme-pick[data-scope=me] .tp-sw')).toHaveCount(15);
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
    // The collection is for choosing. Notes stay in the separate admin gallery.
    for(const [tab,k] of [['chars','shark'],['places','sea'],['pets','owlet']]){
      await p.evaluate(tab=>DL.open(tab),tab);
      const spot=p.locator('[data-pick="'+k+'"]');
      await spot.click();
      await expect(p.locator('[data-rvn],[data-rvl]')).toHaveCount(0);
      await expect(spot).toHaveAttribute('aria-pressed','true');
      if(tab==='places'){
        await spot.hover();
        await expect(spot.locator('.sp-peek img')).toBeInViewport({ratio:.95});
        expect(await spot.evaluate(el=>getComputedStyle(el.closest('.iv-r')).maskImage)).toBe('none');
        await expect(p.locator('.iv-l [data-use=sea]')).toBeVisible();
        await snap('map-hover');
      }else{
        await p.locator('[data-big]').click();
        const savedResponse=()=>p.waitForResponse(r=>r.url().includes('tema.php') && r.request().method()==='POST' && r.status()===200);
        const note='Local review '+tab;
        const saved=savedResponse();
        await p.locator('.sk [data-rvn]').fill(note);await saved;
        await p.locator('.sk [data-rvl]').check();
        await expect(p.locator('.rv-s')).toHaveAttribute('data-st','ok');
        await p.reload();await ready();
        await p.evaluate(([tab,k])=>DL.open(tab,{sel:k}),[tab,k]);
        await p.locator('[data-big]').click();
        await expect(p.locator('.sk [data-rvn]')).toHaveValue(note);
        await expect(p.locator('.sk [data-rvl]')).toBeChecked();
        await p.locator('[data-skstep="1"]').click();
        await p.locator('[data-skstep="-1"]').click();
        await expect(p.locator('.sk [data-rvn]')).toHaveValue(note);
        await p.locator('.sk [data-rvn]').fill('');
        const clearing=savedResponse();
        await p.locator('.sk [data-rvl]').uncheck();await clearing;
      }
      await close();
    }
    // Exercise the shipped painter without screen shake, shields or hit sparks.
    // None of those effects should be able to disguise a missing pose.
    const actionCheck=await p.evaluate(async()=>{
      const no=()=>{},frames=Object.entries(GAME.spirits.ids).map(([species,id])=>{
        const cv=document.createElement('canvas');
        cv.dataset.ink=species;cv._w=200;
        const draw=(name='',state='')=>{
          cv._spiritRest=null;
          cv._act=name?{n:name,strike:name==='punch',t0:200,up:150,wait:50,go:100,hold:90,back:310}:null;
          GameArt.spirits.hero(cv,500,state,200,no,no,no,no);
        };
        draw();
        return {id,cv,draw};
      });
      for(let j=0;j<120&&frames.some(f=>!f.cv.dataset.spirit);j++){
        await new Promise(r=>setTimeout(r,50));
        frames.filter(f=>!f.cv.dataset.spirit).forEach(f=>f.draw());
      }
      const problems=[];
      // Check the rendered alpha, so a change of species or art scale
      // cannot push a raised ear, wing or sickle through the crop.
      function touchesFrame(cv){
        const n=cv.width,d=cv.getContext('2d').getImageData(0,0,n,n).data;
        const solid=(x,y)=>d[4*(y*n+x)+3]>180;
        for(let i=0;i<n;i++)if(solid(0,i)||solid(n-1,i)||solid(i,0)||solid(i,n-1))return true;
        return false;
      }
      for(const pet of ['bunny','squirrel','jellyfish','owlet','dragonling','clouddragon']){
        const sprite=document.createElement('canvas');
        sprite._w=96/Math.min(2,devicePixelRatio||1);
        sprite.dataset.petPic=pet;
        for(const t of [0,700,1400,2100]){
          sprite._act={n:'hurt',ms:200,t0:t-100};
          const ok=GameArt.spiritPet(sprite,t,'',no,no,no,()=>1);
          if(!ok||touchesFrame(sprite))problems.push(pet+' hit reaction at '+t);
        }
      }
      for(const {id,cv,draw} of frames){
        if(cv.dataset.spirit!==id){problems.push(id+' unavailable');continue}
        const pixels=()=>cv.getContext('2d').getImageData(0,0,200,200).data;
        const silhouettes=new Set();
        for(const [name,state] of [['',''],['','meditacija'],['','miegas'],['block',''],['punch','']]){
          draw(name,state);
          const data=pixels();
          let sum=0;
          for(let j=3;j<data.length;j+=4)if(data[j]>127)sum+=j;
          if(!sum||silhouettes.has(sum))problems.push(id+' '+(name||state)+' silhouette');
          silhouettes.add(sum);
        }
        if(id==='K06'){
          for(const t of [500,2500,2600,2700,7000,7120]){
            cv._act=null;
            GameArt.spirits.hero(cv,t,'treniruote',275,no,no,no,no);
            if(touchesFrame(cv))problems.push('Mantis training at '+t);
          }
        }
        // The three light tips of Baku's fist stand vertically on the
        // leading edge at contact. Its downward idle paw cannot pass this.
        if(id==='K22'){
          const stage=document.getElementById('dl'),room=stage.dataset.room;
          for(const theme of Object.keys(GAME.spirits.rooms)){
            stage.dataset.room=theme;
            draw('punch');
            const data=pixels(),ys=[];
            for(let y=80;y<120;y++)for(let x=178;x<190;x++){
              const i=4*(y*200+x);
              if(data[i+3]>200&&data[i]>212&&data[i+1]>175)ys.push(y);
            }
            if(!ys.length||Math.max(...ys)-Math.min(...ys)<17)problems.push('Baku hoof did not turn in '+theme);
          }
          stage.dataset.room=room;
          // Both floating paws must have daylight between them and the belt
          // throughout the cycle, including on a saved meditation pose.
          for(const state of ['','meditacija']){
            const offsets=new Set();
            for(let f=0;f<28;f++){
              cv._act=null;cv._spiritRest=null;
              GameArt.spirits.hero(cv,100*f,state,200,no,no,no,no);
              const rgba=pixels(),groups=[];
              for(let x=0;x<200;x++){
                let top=200;
                for(let y=111;y<148;y++)if(rgba[(y*200+x)*4+3]>127){top=y;break}
                if(top===200)continue;
                const prev=groups.at(-1);
                if(!prev||x>prev.end+1)groups.push({start:x,end:x,y:top});
                else{prev.end=x;prev.y=Math.min(prev.y,top)}
              }
              const [left,body,right]=groups.filter(g=>g.end-g.start>6);
              if(!right||body.start-left.end<7||right.start-body.end<7){
                problems.push('Baku paws touch the belt or are missing in '+(state||'hover')+' frame '+f);
                break;
              }
              offsets.add(left.y-right.y);
            }
            if(offsets.size<3)problems.push('Baku paws move in lockstep in '+(state||'hover'));
          }
        }
      }
      return problems;
    });
    expect(actionCheck).toEqual([]);
    // A missing cropped scene must not go unnoticed until the first battle.
    const decoded=await p.evaluate(async()=>{
      const {art,rooms}=GAME.spirits;
      return Promise.all(Object.values(rooms).flatMap(name=>['rooms','phone','scenic/battle','thumb'].map(async view=>{
        const image=new Image();
        image.src=art+view+'/'+name+'.png';await image.decode();
        return [image.naturalWidth,image.naturalHeight];
      })));
    });
    expect(await p.evaluate(()=>Object.keys(GAME.spirits.rooms))).toEqual(["sakura","mountains","autumn","sea","dojo","lighthouse","mist","sundial","starwell","maple","thyme","northern","raingate","spore","cinder"]);
    const cameras={"sakura":[0,552,400],"mountains":[54,540,400],"autumn":[0,533,400],"sea":[0,526,400],"dojo":[238,518,282],"lighthouse":[15,540,400],"mist":[0,545,400],"sundial":[0,482,400],"starwell":[0,555,400],"maple":[35,539,400],"thyme":[0,493,400],"northern":[12,555,400],"raingate":[0,550,400],"spore":[0,574,400],"cinder":[0,552,400]};
    expect(decoded).toEqual(Object.values(cameras).flatMap(([,w,h])=>[[1200,400],[320,640],[w,h],[300,100]]));
    // Battle must actually show the outdoor landmark in the home panorama.
    // Compare the two rasters at reduced scale, independently of the weather mask.
    const scenery=await p.evaluate(async cameras=>{
      const {art,rooms}=GAME.spirits;
      async function sample(path,x,w,h){
        const i=new Image();i.src=art+path+'.png';await i.decode();
        const c=document.createElement('canvas');c.width=c.height=64;
        const g=c.getContext('2d');g.imageSmoothingQuality='high';
        g.drawImage(i,x,0,w,h,0,0,64,64);return g.getImageData(0,0,64,64).data;
      }
      return Promise.all(Object.entries(rooms).map(async([key,file])=>{
        const a=await sample('rooms/'+file,...cameras[key]),b=await sample('scenic/battle/'+file,0,...cameras[key].slice(1));
        return a.reduce((n,v,i)=>n+Math.abs(v-b[i]),0)/a.length;
      }));
    },cameras);
    expect(Math.max(...scenery)).toBeLessThan(3);
    // Room art remains clickable all the way through the entire catalog.
    for(const [width,height] of [[3840,1080],[3440,1440],[2560,1080],[1440,900],[1024,768],[1024,600],[960,540],[667,375],[768,1024],[375,812],[375,667],[320,568]]){
      await p.setViewportSize({width,height});
      await p.evaluate(()=>{DL.hero().pet={species:'crab'};DL.home()});
      await p.waitForSelector('.dl-pet canvas');
      await snap('size-'+width+'-'+height);
      if(fs.existsSync(dir) && [320,375,1440].includes(width) && height!==667){
        const prev=await p.evaluate(()=>document.body.dataset.theme);
        const use=k=>p.evaluate(k=>{document.body.dataset.theme=k;GameArt.spirits.layout(DL)},k);
        for(const key of await p.evaluate(()=>Object.keys(GAME.spirits.rooms))){
          await use(key);
          await p.waitForTimeout(100);
          await p.screenshot({path:path.join(dir,'spirit42-'+width+'-'+key+'.png')});
        }
        await use(prev);
      }
      const blocked=await p.evaluate(async()=>{
        const prev=document.body.dataset.theme,blocked=[];
        const centres=new Set();
        for(const key of Object.keys(GAME.spirits.rooms)){
          document.body.dataset.theme=key;
          GameArt.spirits.layout(DL);
          const room=getComputedStyle(document.querySelector('#dl'));
          const pet=document.querySelector('.dl-pet').getBoundingClientRect();
          const board=document.querySelector('.dl-pan').getBoundingClientRect();
          const hero=document.querySelector('.dl-hero').getBoundingClientRect();
          centres.add([Math.round(hero.left+hero.width/2),Math.round(hero.top+hero.height/2)].join('/'));
          const centre=document.elementFromPoint(hero.left+hero.width/2,hero.top+hero.height/2);
          if(!document.querySelector('.dl-hero').contains(centre))blocked.push(key+' fighter behind controls');
          if(pet.left+pet.width/2<=hero.left+hero.width/2)blocked.push(key+' companion on wrong side');
          if(pet.bottom>board.top+2 && pet.left<board.right && pet.right>board.left)blocked.push(key+' pet');
          const ratio=matchMedia('(max-aspect-ratio:11/10)').matches?.5:3;
          const hall=getComputedStyle(document.querySelector('.spirit-hall'));
          if(!hall.backgroundImage.includes('/'+(ratio===3?'rooms':'phone')+'/'+GAME.spirits.rooms[key]+'.png'))blocked.push(key+' art');
          if(hall.transform!=='none')blocked.push(key+' cabin on wrong side');
          const w=parseFloat(room.getPropertyValue('--sp-width')),h=parseFloat(room.getPropertyValue('--sp-height'));
          if(Math.abs(w/h-ratio)>.01)blocked.push('stretched');
          const x=600-(document.querySelector('#dl').clientWidth+parseFloat(room.getPropertyValue('--sp-crop'))-parseFloat(room.getPropertyValue('--friend-x')))*600/w;
          const unit=w/(ratio===3?600:192);
          const heroX=(hero.left+hero.width/2-pet.left-pet.width/2)/unit+(ratio===3?x:x*192/600);
          if(ratio===3 && (heroX<398||heroX>442||x<416||x>481))blocked.push(key+' pair off the terrace');
          if(ratio!==3 && (heroX<38||heroX>77))blocked.push(key+' outside the phone landing');
          for(const el of document.querySelectorAll('.dl-prop')){
            const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
            if(!hit||!el.contains(hit))blocked.push(key+' '+el.className);
            const label=el.querySelector('.lb').getBoundingClientRect();
            const target=document.elementFromPoint(label.left+label.width/2,label.top+label.height/2);
            if(!el.contains(target)||label.right>innerWidth||label.left<0)blocked.push(key+' label '+el.className);
          }
        }
        document.body.dataset.theme=prev;GameArt.spirits.layout(DL);
        if(centres.size!==1)blocked.push('inconsistent hover point');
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
    const savedMode=await p.evaluate(()=>DL.hero().gt.state.now);
    await p.locator('.bs-goal').click();
    await expect(p.locator('.mn-route')).toHaveJSProperty('open',true);
    await expect(p.locator('[data-practice]')).toHaveCount(3);
    await snap('practice-375');
    await p.locator('[data-practice="meditacija"]').click();
    await expect(p.locator('.dl-mini[data-g="meditacija"] .mn-k')).toBeVisible();
    await snap('breathe-375');
    await p.locator('.mn-k [data-bm="go"]').click();
    await expect(p.locator('.mn-a')).toBeFocused();
    await p.locator('#fbFab').click();
    await p.locator('#fbText').pressSequentially('a 1 4');
    await expect(p.locator('#fbText')).toHaveValue('a 1 4');
    await p.locator('#fbText').fill('');
    await p.keyboard.press('Escape');
    await expect(p.locator('#fbPanel')).toBeHidden();
    await expect(p.locator('.mn-a')).toBeFocused();
    await p.locator('.mn-top [data-bm="quit"]').click();
    await expect(p.locator('.dl-mini')).toHaveCount(0);
    expect(await p.evaluate(()=>DL.hero().gt.state.now)).toBe(savedMode);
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
    const landscape=await p.locator('.spirit-hall').evaluate(el=>[
      getComputedStyle(el).transform,
      getComputedStyle(el,'::before').backgroundImage.includes('/scenic/battle/'+GAME.spirits.rooms.sea+'.png'),
      getComputedStyle(el.firstElementChild).backgroundImage.includes('/scenic/battle/'+GAME.spirits.rooms.dojo+'.png'),
      Math.abs(el.firstElementChild.offsetWidth-el.clientWidth/2)<=1
    ]);
    expect(landscape).toEqual(['none',true,true,true]);
    const skies=p.locator('.sp-weather[data-view="battle"]');
    await expect(skies).toHaveCount(2);
    await expect.poll(()=>skies.evaluateAll(nodes=>nodes.every(c=>c.width>1&&c.height>1))).toBe(true);
    await p.emulateMedia({reducedMotion:'reduce'});
    await expect(skies.first()).toBeHidden();
    await p.emulateMedia({reducedMotion:'no-preference'});
    await p.waitForTimeout(380);
    if (await p.locator('.dl-skip').isVisible()) await p.locator('.dl-skip').click();
    for(const width of [320,375,2373,1440]){
      await p.setViewportSize({width,height:width===375?812:width===320?568:900});
      await p.waitForTimeout(800);
      const l=await p.locator('.gl-f.my canvas.ink-hero[data-spirit]').boundingBox();
      const r=await p.locator('.gl-f.op canvas.ink-hero[data-spirit]').boundingBox();
      expect(l.x+l.width/2).toBeLessThan(width/2);
      expect(r.x+r.width/2).toBeGreaterThan(width/2);
      await snap('battle-'+width);
      const meters=p.locator('.gl-top .hb[role=meter]');
      await expect(meters).toHaveCount(2);
      expect(await meters.evaluateAll(a=>a.every(m=>+m.getAttribute('aria-valuemax')<25))).toBe(true);
      const scores=p.locator('.gl-top [data-readout]');
      await expect(scores).toHaveCount(2);
      await scores.first().click();
      await expect(p.locator('.kv-readout .sp-power')).toHaveCount(2);
      await expect(p.locator('.kv-readout')).not.toContainText(/undefined|NaN|\{n\}/);
      await snap('points-'+width);
      await p.keyboard.press('Escape');
      await expect(p.locator('.kv-readout')).toBeHidden();
      expect(await meters.evaluateAll(a=>a.every(m=>+m.getAttribute('aria-valuenow')>0&&+m.getAttribute('aria-valuemax')>=+m.getAttribute('aria-valuenow')))).toBe(true);
      const crop=await p.locator('.spirit-hall').evaluate(el=>{
        const bg=getComputedStyle(el,'::before'),c=el.querySelector(':scope>.sp-weather');
        return [parseFloat(bg.height),c.getBoundingClientRect().height,el.clientHeight];
      });
      expect(crop[1]).toBeCloseTo(crop[0],0);
      expect(crop[0]).toBeGreaterThan(crop[2]*.55);
      for(const side of ['my','op']){
        const fighter=p.locator('.gl-f.'+side+' .gl-h');
        const panel=p.locator('.kg.'+side);
        await fighter.hover();
        await expect(panel.locator('.sp-power')).toBeVisible();
        if(width>=1440)expect((await panel.locator("[data-kg]").first().boundingBox()).width).toBeGreaterThan(50);
        await expect(fighter).toHaveAttribute('aria-expanded','true');
        await expect(panel.locator('.sp-power')).not.toContainText(/NaN|undefined/);
        if(width<=375){
          const hp=await p.locator('.gl-top').boundingBox(),card=await panel.locator('.sp-power').boundingBox();
          expect(card.y).toBeGreaterThanOrEqual(hp.y+hp.height-1);
          const grid=await p.locator('.kv').boundingBox();
          expect(card.x+card.width<=grid.x || card.x>=grid.x+grid.width || card.y+card.height<=grid.y).toBeTruthy();
          const gear=await panel.locator('[data-kg]').first().boundingBox();
          expect(gear.y+gear.height).toBeLessThan((await p.locator('.kv').boundingBox()).y);
        }
        await snap('gear-'+width+'-'+side);
        if(width>=1440)await crossGap(panel,'data-kg');
        await panel.locator('[data-kg]').first().hover();
        await expect(p.locator('.kg-c')).toBeVisible();
        await p.keyboard.press('Escape');
        await expect(p.locator('.kg-c')).toBeHidden();
        await p.keyboard.press('Escape');
        await expect(panel).toBeHidden();
        await p.waitForTimeout(410); // The cleared slot can uncover the same fighter.
        await expect(fighter).toHaveAttribute('aria-expanded','false');
        await p.mouse.move(1,1);
      }
    }
    await contacts('chat',true);
    await p.goForward();
    await expect(p.locator('#chatPanel')).toBeVisible();
    await p.goBack();
    await expect(p.locator('#chatPanel')).toBeHidden();
    await expect(p.locator('.gl-ask')).toBeHidden();
    await expect(p.locator('#dl')).toHaveClass(/in-game/);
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
    await expect(p.locator('.sp-recap')).toBeVisible();
    await p.locator('.kv [data-att]').last().click();
    await expect(p.locator('.kv [data-att]').last()).toHaveAttribute('aria-pressed','true');
    await expect(p.locator('.sp-recap')).toBeVisible();
    await snap('select-next');
    await p.locator('.kv-log summary').click();
    await expect(p.locator('.kv-log .sp-round').first()).toBeInViewport();
    await expect(p.locator('.kv-log .sp-round .my').first()).toContainText('Ki');
    await expect(p.locator('.kv-log .sp-round .op').first()).toContainText('Ki');
    await snap('last-points');
    await p.locator('.kv-log summary').click();
    noJsErrors(p);
    expect(failed).toEqual([]);
  } finally {
    const match=Number(new URL(p.url()).searchParams.get('m'));
    if (match) await api({action:'forfeit',match});
    if(choice==='NULL'||/^[a-f0-9]*$/i.test(choice))sql('UPDATE accounts SET theme='+(choice==='NULL'?'NULL':"UNHEX('"+choice+"')")+' WHERE id='+account);
    if (/^[a-f0-9]+$/i.test(home) && /^[a-z0-9-]+$/.test(saved.species)) {
      if(/^[a-f0-9]+$/i.test(outfit))sql("UPDATE game_heroes SET equipped=UNHEX('"+outfit+"') WHERE id="+Number(saved.id));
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
    expect(await p.evaluate(()=>[GAME.admin,GAME.anim,Object.keys(GAME.spirits.rooms).length])).toEqual([false,null,15]);
    if (await p.evaluate(()=>!GameArt.inkId(DL.hero().species))) {
      await p.locator('[data-start="kitsune"]').click();
      await p.locator('[data-startok]').click();
    }
    await p.waitForSelector('.dl-hero canvas[data-spirit]');
    if (!await p.evaluate(()=>DL.seen('dojo'))) {
      const tip=p.locator('.dl-tut:not(.hid) p');
      await expect(tip).toBeVisible();
      await p.locator('.dl-hero .dl-hit').click();
      if (await p.evaluate(()=>!DL.hero().pets.length)) {
        const before=await tip.textContent();
        for(const target of ['.dl-chest','.dl-mirror']){
          await p.locator(target).click();
          if(target==='.dl-mirror')await expect(p.locator('[data-first]').first()).toBeVisible();
          await p.locator('.dl-x').click();
          await expect(tip).toBeVisible();
          await expect(tip).toHaveText(before);
        }
        await p.locator('.dl-mirror').click();
        await p.locator('[data-first]').first().click();
        await p.locator('[data-buddy]').click();
        await expect(p.locator('.dl-sheet')).toBeHidden();
        await expect(tip).not.toHaveText(before);
        if(await p.evaluate(()=>DL.hero().boxes.length>0)){
          await p.locator('.sp-parcel[data-s=gift]').click();
          await p.locator('[data-later]').click();
        }
        await p.locator('.dl-chest').click();
        await expect(tip).toBeVisible();
        await p.locator('.dl-x').click();
      }
      await p.locator('.dl-skip').click();
    }
    await p.locator('.dl-mirror').click();
    await expect(p.locator('.dl-sheet')).toHaveAttribute('data-tab','chars');
    await expect(p.locator('[data-pending],[data-anf],.dl-sheet .an,[data-rvn],[data-rvl]')).toHaveCount(0);
    const openChat = async () => {
      await p.locator('#chatFab').click();
      await expect(p.locator('#chatPanel')).toBeVisible();
    };
    await openChat();
    const draft=p.locator('#chatPanel .chat-form textarea');
    await draft.fill('Local draft');
    await p.goBack();
    await expect(p.locator('#chatPanel')).toBeHidden();
    await expect(p.locator('.dl-sheet')).toBeVisible();
    await openChat();
    await expect(draft).toHaveValue('Local draft');
    await p.keyboard.press('Escape');
    await expect(p.locator('#dl')).not.toHaveAttribute('inert','');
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

test('Floating Dojo · family chat follows the selected child and keeps drafts separate', async ({browser})=>{
  gameStyle('tusas');
  const prev = sql("SELECT value FROM site_settings WHERE name='game_access'");
  sql("INSERT INTO site_settings (name,value) VALUES ('game_access','all') ON DUPLICATE KEY UPDATE value='all'");
  try {
    const p=await login(browser,'tevai@karateka.test',375,812);
    p.setDefaultTimeout(11000);
    await p.goto('dojo.php?spirits=1');
    const choices=p.locator('#chatPanel .chat-member select');
    const ids=await choices.locator('option').evaluateAll(nodes=>nodes.map(n=>n.value));
    expect(ids.length).toBeGreaterThan(1);
    const h=Number(sql("SELECT id FROM game_heroes WHERE member_id="+Number(ids[1])));
    expect(h).toBeGreaterThan(0);
    await p.goto('dojo.php?spirits=1&h='+h);
    await p.locator('#chatFab').click();
    await expect(choices).toHaveValue(ids[1]);
    const field=p.locator('#chatPanel .chat-form textarea');
    await field.fill('Second');
    await choices.selectOption(ids[0]);
    await expect(field).toHaveValue('');
    await field.fill('First');
    await choices.selectOption(ids[1]);
    await expect(field).toHaveValue('Second');

    // Hold the send locally so a second Enter and a quick family switch overlap.
    let release, sends=0;
    const hold=new Promise(resolve=>{release=resolve});
    await p.route('**/zinute.php',async route=>{
      sends++;
      await hold;
      await route.fulfill({json:{ok:true}});
    });
    try {
      await field.evaluate(ta=>{ta.form.requestSubmit();ta.form.requestSubmit()});
      await expect.poll(()=>sends).toBe(1);
      await choices.selectOption(ids[0]);
      await expect(field).toHaveValue('First');
      await expect(p.locator('#chatPanel .chat-form button')).toBeEnabled();
      release();
      await choices.selectOption(ids[1]);
      await expect(field).toHaveValue('');
      expect(sends).toBe(1);
    } finally {release();}
    await p.keyboard.press('Escape');
    await expect(p.locator('#chatPanel')).toBeHidden();
    await p.waitForFunction(()=>window.DL && DL.hero());
    if (await p.evaluate(()=>!GameArt.inkId(DL.hero().species))) {
      await p.locator('[data-start="kitsune"]').click();
      await p.locator('[data-startok]').click();
    }
    await p.waitForSelector('.dl-hero canvas[data-spirit]');
    if (!await p.evaluate(()=>DL.seen('dojo'))) await p.locator('.dl-skip').click();
    await p.locator('.dl-play').click();
    const games=await p.locator('.mr .dl-ln').evaluateAll(nodes=>nodes.map(a=>a.href));
    expect(games).toHaveLength(2);
    for(const url of games) {
      expect(new URL(url).searchParams.get('h')).toBe(String(h));
      await p.goto(url);
      await expect(p.locator('.fa-top a').first()).toHaveAttribute('href',new RegExp('[?&]h='+h+'$'));
    }
    noJsErrors(p);
    await p.context().close();
  } finally {
    if (/^[a-z_]+$/.test(prev)) sql("UPDATE site_settings SET value='"+prev+"' WHERE name='game_access'");
    else sql("DELETE FROM site_settings WHERE name='game_access'");
  }
});

test('Floating Dojo · a late profile does not replace a second one or close the game', async ({browser})=>{
  gameStyle('tusas');
  const admin=sql("SELECT email FROM accounts WHERE role='admin' AND status='active' ORDER BY id LIMIT 1");
  const p=await login(browser,admin,1440,900);
  p.setDefaultTimeout(11000);
  let release;
  const waitForFirst = new Promise(resolve=>{release=resolve});
  try {
    await p.goto('dojo.php?spirits=1');
    await p.locator('#chatFab').click();
    const rows=p.locator('.chat-list .chat-person');
    await rows.first().click();
    const profile=p.locator('#chatPanel .chat-card');
    const api='**/pokalbis.php?profile=*';
    let count=0;
    await p.route(api,async route=>{
      const first=++count===1;
      if(first)await waitForFirst;
      await route.fulfill({json:{ok:true,html:first?'First':'Second'}});
    });
    const first=p.waitForRequest(api);
    await profile.click();
    const request=await first;
    const modal=p.locator('.mp-modal');
    await modal.locator('.mp-close').click();
    await rows.nth(1).click();
    await profile.click();
    await expect(modal.locator('.mp-body')).toHaveText('Second');
    release();
    await (await request.response()).finished();
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await expect(modal.locator('.mp-body')).toHaveText('Second');
    await p.keyboard.press('Escape');
    await expect(modal).toBeHidden();
    await expect(p.locator('#chatPanel')).toBeVisible();
    await p.keyboard.press('Escape');
    await expect(p.locator('#dl')).not.toHaveAttribute('inert','');
    noJsErrors(p);
  } finally {
    release();
    await p.context().close();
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
      const theme=i?'mountains':'autumn';
      expect(await p.evaluate(t=>ThemePick.mine(t,true),theme)).toBe(true);
      await expect(p.locator('#dl')).toHaveAttribute('data-room',theme);
    }
    const [a,b]=windows;
    const request={action:'invite',to:await b.evaluate(()=>DL.hero().id),game:'kova'};
    let first=await api(a,request);
    expect(first.ok).toBe(true);
    match=Number(first.id);
    expect((await api(b,{action:'cancel',id:match})).ok).toBe(false);
    expect((await api(a,{match})).match.status).toBe('invited');
    sql("UPDATE game_matches SET deadline=DATE_SUB(NOW(),INTERVAL 1 SECOND) WHERE id="+match);
    expect((await api(b,{action:'accept',id:match})).ok).toBe(false);
    expect((await api(a,{match})).match.status).toBe('cancelled');
    const inv=await api(a,request);
    expect(inv.ok).toBe(true);match=Number(inv.id);
    expect(await a.evaluate(()=>ThemePick.mine('sakura',true))).toBe(true);
    await b.goto('dojo.php?m='+match);
    await expect(b.locator('.gl-wait [data-g=decline]')).toBeVisible();
    await expect(b.locator('.gl-wait [data-g=cancel]')).toHaveCount(0);
    await b.locator('.gl-wait [data-g=accept]').click();
    await expect(b.locator('.gl-f.my canvas.ink-hero[data-spirit]')).toBeVisible();
    for(const [i,p] of windows.entries()){
      const view=(await api(p,{match})).match;
      expect(view.side).toBe(i?'b':'a');
      expect(view.vieta).toEqual({a:'autumn',b:'mountains'});
      expect(view.state.rooms).toBeUndefined();
      await p.emulateMedia({reducedMotion:'reduce'});
      await p.goto('dojo.php?m='+match);
      await expect(p.locator('#dl')).toHaveAttribute('data-room',i?'mountains':'autumn');
      await expect(p.locator('#dl')).toHaveAttribute('data-rival',i?'autumn':'mountains');
      await expect(p.locator('.gl-f.my canvas.ink-hero[data-spirit]')).toBeVisible();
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
test('Floating Dojo · game three pays the other side immediately even when they do not reconnect', async ({ browser }) => {
  gameStyle('tusas');
  const admin = sql("SELECT email FROM accounts WHERE role='admin' AND status='active' ORDER BY id LIMIT 1");
  const p = await login(browser, admin, 1280, 800);
  let rival, me, before;
  try {
    await p.goto('dojo.php?spirits=1');
    await p.waitForFunction(()=>window.DL && DL.hero());
    me=Number(await p.evaluate(()=>DL.hero().id));
    before=sql('SELECT rating_power,losses FROM game_heroes WHERE id='+me).split(/\s+/).map(Number);
    rival=Number(sql("INSERT INTO game_heroes (name,species) VALUES ('Weekly fixture','kitsune'); SELECT LAST_INSERT_ID()"));
    const boxes=()=>Number(sql("SELECT COUNT(*) FROM game_boxes WHERE hero_id="+rival+" AND reason=CONCAT('wk:',YEARWEEK(CURDATE(),3))"));
    const state=Buffer.from(JSON.stringify({v:3,turn:1,rooms:{a:'sakura',b:'sakura'},sides:{a:{name:'A'},b:{name:'B',art:{species:'bison'}}},log:[]})).toString('hex');
    sql("INSERT INTO game_matches(game,a_hero,status,state,updated_at) VALUES ('keturi',"+rival+",'done','{}',NOW()),('kortos',"+rival+",'done','{}',NOW())");
    const id=Number(sql("INSERT INTO game_matches(game,a_hero,b_hero,status,state) VALUES ('kova',"+me+","+rival+",'active',UNHEX('"+state+"')); SELECT LAST_INSERT_ID()"));
    expect(boxes()).toBe(0);
    const leave=()=>p.evaluate(match=>DL.api({action:'forfeit',match}),id);
    const result=await leave();
    expect(result.match.winner).toBe(2);
    expect(result.match.state.rating.b).toBeGreaterThan(0);
    expect(boxes()).toBe(1);
    await leave();
    expect(boxes()).toBe(1);
    expect(Number(sql('SELECT wins FROM game_heroes WHERE id='+rival))).toBe(1);
    // The other tab has already switched to Kitsune. Credit the Bison from the match.
    expect(JSON.parse(sql('SELECT char_wins FROM game_heroes WHERE id='+rival))).toEqual({bison:1});
  } finally {
    await p.context().close();
    if(rival){
      sql('DELETE FROM game_matches WHERE a_hero='+rival+' OR b_hero='+rival);
      sql('DELETE FROM game_heroes WHERE id='+rival+' AND member_id IS NULL AND account_id IS NULL');
      sql('UPDATE game_heroes SET rating_power='+before[0]+',losses='+before[1]+' WHERE id='+me);
    }
  }
});
