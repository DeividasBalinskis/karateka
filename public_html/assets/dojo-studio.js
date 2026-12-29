// The studio borrows the actual game renderer. Only the detached preview
// canvases receive overrides, so scrubbing never advances the player's game.
(()=>{
'use strict';
const $=id=>document.getElementById(id), {csrf,fields,drafts,texts}=window.STUDIO;
const A=window.GameArt,{rooms,ids,art}=window.GAME.spirits,$canvas=$('screen'),ctx=$canvas.getContext('2d');
const cfg={room:'sakura',actor:'icedragon',pet:'puppy',camera:innerWidth<720?'2':'1'};
const current=()=>[cfg.actor,cfg.pet,cfg.room].join(':'),choice=['actor','pet','room'];
const c=()=>document.createElement('canvas'),hero=c(),pet=c(),air=c(),no=()=>{};
let slow=false,compare=false,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,t=0,last=0,mode='',generation=0,room=null,dirty=true;
let unsaved=false,pending=false,rating=0,layout='dock',autoCamera=true;
const frames=()=>mode==='treniruote'?88:28;
const def={},draft={};
function select(group,id,value){
 for(const el of $(group).children)el.setAttribute('aria-pressed',String(el.dataset[id]===String(value)));
}
function status(msg){$('state').textContent=texts[msg];$('save').disabled=pending||!unsaved}
function original(on){compare=on;$('compare').setAttribute('aria-pressed',String(on));dirty=true}
function change(){original(false);unsaved=true;status('dirty')}
function pickLayout(id){
 layout=id;select('layouts','layout',id);
 const url=new URL($('try').href);url.searchParams.set('studio',id);
 for(const key of ['cell','opacity','drawer'])url.searchParams.set(key,draft[key]);
 $('try').href=url;
}
function rate(n){
 rating=n;select('rating','rate',n);
 for(const b of $('rating').children)b.classList.toggle('filled',+b.dataset.rate<=n);
}
for(const btn of $('rating').children)btn.onclick=()=>{rate(rating===+btn.dataset.rate?0:+btn.dataset.rate);change()};
for(const btn of $('layouts').children)btn.onclick=()=>{pickLayout(btn.dataset.layout);change()};
for(const [,vars] of fields){
 const group=document.createElement('section');group.hidden=!!$('fields').children.length;
 $('fields').append(group);
 for(const [k,[name,min,max,d,step=1]] of Object.entries(vars)){
   const row=document.createElement('label'),o=document.createElement('output'),input=document.createElement('input');
   row.textContent=name;def[k]=d;input.id=k;o.id=k+'-o';
   Object.assign(input,{type:'range',min,max,step});row.htmlFor=k;
   row.append(o,input);group.append(row);
   input.oninput=()=>{o.value=draft[k]=+input.value;pickLayout(layout);change()};
 }
}
for(const btn of $('tabs').children)btn.onclick=()=>{
 select('tabs','group',btn.dataset.group);
 [...$('fields').children].forEach((el,i)=>el.hidden=i!==+btn.dataset.group);
};
function values(d){
 for(const key of Object.keys(def))$(key).value=$(key+'-o').value=draft[key]=d[key]??def[key];
}
function library(){
 $('library').length=1;
 for(const [key,d] of Object.entries(drafts)){
  const labels=key.split(':').map((v,i)=>[...$(choice[i]).options].find(o=>o.value===v)?.text);
  $('library').add(new Option((d.rating?d.rating+'★  ':'')+labels.join(' / '),key));
 }
 $('library').value=drafts[current()]?current():'';
}
async function load(){
 const seq=++generation,pic=new Image(),id=parseInt(rooms[cfg.room],10);
 $('loading').textContent='…';$('loading').hidden=false;room=null;
 hero._spiritRest=null;hero._act=null;delete hero.dataset.spirit;
 hero.dataset.ink=cfg.actor;pet.dataset.petPic=cfg.pet;
 $('png').disabled=true;
 try{
  pic.src=art+'rooms/'+rooms[cfg.room]+'.png';
  const [parts]=await Promise.all([A.spirits.parts(ids[cfg.actor]),pic.decode()]);
  if(seq!==generation)return;
  for(const k of ['right','left','lead','delay','arms','gap','paw'])$(k).disabled=!parts.includes('right');
  for(const k of ['wingLag','angle','raise','wingSize','wingGap'])$(k).disabled=!parts.includes('wingR');
  for(const k of ['friend','space'])$(k).disabled=cfg.pet==='none';
  $('dl').dataset.room=cfg.room;$('dl').dataset.localLight=id;
  room={id,pic,weather:A.weather.create(air,pic,id)};dirty=true;prevRoom=0;
  $('loading').hidden=true;$('png').disabled=false;
 }catch{if(seq===generation)$('loading').textContent=texts.load}
}
function switchTo(key){
 if(pending||unsaved&&!confirm(texts.leave)){
  for(const name of choice)$(name).value=cfg[name];library();return;
 }
 key.split(':').forEach((v,i)=>$(choice[i]).value=cfg[choice[i]]=v);
 const d=drafts[key];
 def.cell=innerWidth>=1780&&innerHeight>=720?66:56;values(d?.settings||def);rate(d?.rating||0);pickLayout(d?.layout||'dock');
 mode=d?.mode==='idle'?'':d?.mode||'';
 select('modes','mode',mode||'idle');$('frame').max=frames()-1;
 t=d?.elapsed??0;
 playback(!!d||matchMedia('(prefers-reduced-motion: reduce)').matches);
 $('notes').value=d?.notes||'';unsaved=false;original(false);library();status(d?'saved':'new');load();
}
for(const id of choice)$(id).onchange=()=>switchTo(choice.map(name=>$(name).value).join(':'));
$('library').onchange=()=>{if($('library').value)switchTo($('library').value)};
$('camera').onchange=()=>{autoCamera=false;cfg.camera=$('camera').value;dirty=true};
$('camera').value=cfg.camera;
addEventListener('resize',()=>{if(autoCamera){$('camera').value=cfg.camera=innerWidth<720?'2':'1';dirty=true}});
$('notes').oninput=change;
$('reset').onclick=()=>{values(def);pickLayout('dock');change()};
$('compare').onclick=()=>original(!compare);
const payload=()=>({settings:{...draft},notes:$('notes').value,layout,rating,mode:mode||'idle',frame:1+Math.floor(t/100)%frames(),elapsed:Math.floor(t)});
$('save').onclick=async()=>{
 if(!unsaved||pending)return;
 const key=current(),data=JSON.stringify(payload());
 pending=true;status('saving');
 try{
  const res=await fetch(location.pathname,{method:'POST',body:new URLSearchParams({_csrf:csrf,key,draft:data,revision:drafts[key]?.revision||0})});
  if(res.status===409){status('conflict');return}
  if(!res.ok||res.redirected)throw Error();
  drafts[key]=await res.json();library();
  const snapshot=JSON.parse(data);
  const next=payload();
  if(!paused){next.frame=snapshot.frame;next.elapsed=snapshot.elapsed}
  if(data===JSON.stringify(next))unsaved=false;
  status(unsaved?'dirty':'saved');
 }catch{status('failed')}
 finally{pending=false;$('save').disabled=!unsaved}
};
addEventListener('beforeunload',event=>{if(unsaved){event.preventDefault();event.returnValue=true}});
function download(name,url){const a=document.createElement('a');a.href=url;a.download=name;a.click()}
function json(name,data){
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
 download(name+'.json',url);setTimeout(()=>URL.revokeObjectURL(url),20000);
}
$('export').onclick=()=>json('Dojo',{key:current(),...payload()});
$('all').onclick=()=>json('Dojo-Studio',{...drafts,[current()]:payload()});
$('png').onclick=()=>download(current().replaceAll(':','-')+'.png',$canvas.toDataURL());
function playback(state){paused=state;$('play').textContent=paused?texts.play:texts.pause;dirty=true}
function frame(n){playback(true);t=100*(Math.floor(t/(100*frames()))*frames()+Number(n));if(t<0)t+=frames()*100;change()}
$('frame').oninput=()=>frame($('frame').value);$('next').onclick=()=>frame(Math.floor(t/100)%frames()+1);$('prev').onclick=()=>frame(Math.floor(t/100)%frames()-1);
$('play').onclick=()=>{playback(!paused);if(paused)change()};
$('slow').onclick=()=>{slow=!slow;$('slow').setAttribute('aria-pressed',String(slow));playback(false)};
for(const btn of $('modes').children)btn.onclick=()=>{
 const id=btn.dataset.mode;mode=id==='idle'?'':id;select('modes','mode',id);
 hero._act=null;hero._spiritRest=null;t=0;$('frame').max=frames()-1;playback(false);change();
};
let prevWeather=-1,prevRoom=0;
function tick(now){
 const d=compare?def:draft;if(!paused)t+=Math.min(100,now-last)*d.speed/(slow?400:100);last=now;
 requestAnimationFrame(tick);
 if(!room||(!dirty&&paused&&hero.dataset.spirit===ids[cfg.actor]))return;
 dirty=false;
 const {id,pic,weather}=room,[mx,my,bx,by,tx,ty,px,py,fy]=A.spirits.terrace[cfg.room];
 const n=Math.floor(t/100)%frames();$('frame').value=n;$('count').value=(n+1)+' / '+frames();
 const asleep=mode==='miegas',size=d.size*1.26,h=d.friend*.65,x=asleep?2*bx:810,y=asleep?by*2-size*.15:fy*2-size*.495;
 const fx=asleep?2*px:x+size*.67+d.space,fy2=asleep?py*2-h*.31:A.spiritPet.flies(cfg.pet)?y+size*.19:fy*2-h*.33;
 const zoom=+cfg.camera,origin=Math.min(1200-1200/zoom,Math.max(0,x-500/zoom));
 ctx.save();ctx.scale(zoom,zoom);ctx.translate(-origin,-Math.min(400-400/zoom,Math.max(0,y-180/zoom)));
 ctx.imageSmoothingEnabled=false;ctx.drawImage(pic,0,0);
 if(paused||prevRoom!==id||Math.abs(t-prevWeather)>59||!prevRoom){weather(t/1000);prevWeather=t;prevRoom=id}
 ctx.drawImage(air,0,0);
 hero._w=size;pet._w=h;hero._studio=d;
 if(paused)hero._spiritRest=null;
 hero._act=null;
 if(['punch','block','hit'].includes(mode))hero._act={n:mode,strike:mode==='punch',t0:t-(t%1400),up:160,wait:60,go:120,hold:180,back:360};
 let rx=0,ry=0;
 const shift=(_,dx,z,dy)=>{rx=dx;ry=dy};
 A.spirits.hero(hero,t,mode,Math.round(size*2),shift,no,no,no);
 if(cfg.pet!=='none')A.spiritPet(pet,t,mode,no,no,no,()=>1);
 for(const [canvas,cx,cy,w] of [[hero,x-rx,y+ry,size],[pet,fx,fy2,h]]){
   if(canvas===pet&&cfg.pet==='none'||canvas===hero&&canvas.dataset.spirit!==ids[cfg.actor])continue;
   if(!asleep){ctx.fillStyle='#24154945';ctx.beginPath();ctx.ellipse(cx,fy*2,w*.23,w*.032,0,0,7);ctx.fill()}
   ctx.save();ctx.translate(Math.round(cx),Math.round(cy));ctx.scale(-1,1);ctx.drawImage(canvas,-Math.round(w/2),-Math.round(w/2),Math.round(w),Math.round(w));ctx.restore()
 }
 ctx.restore()
}

switchTo(Object.keys(drafts)[0]||current());playback(paused);requestAnimationFrame(tick);
})();
