// Floating Spirits. Draw each fighter from the same layers in the mirror and on the floor.
(function(A,G){
'use strict';
if(!A || !G || !G.spirits) return;
function makeSpirits(spec){
 const pi=Math.PI,sin=Math.sin,cos=Math.cos,rad=pi/180;
 const wrap=n=>(n%28+28)%28;
 const defaults={lift:4,left:2.3,right:2.5,delay:48,lead:36,wings:2.6,angle:6,wingLag:12,raise:0,wingSize:100,wingGap:0,gap:0,arms:0,swing:2.3,tip:6,offset:0,tail:1};
 function shades(str){
  const [ink,...ramp]=str.split(' ').map(v=>[0,2,4].map(j=>parseInt(v.slice(j,j+2),16)));
  const css=a=>'rgb('+a.join(',')+')';
  let fill=Array.from({length:11},(_,i)=>{
    const t=i*.4, j=t|0;
    const c=ramp[j].map((v,b)=>v+(ramp[Math.min(j+1,4)][b]-v)*(t-j));
    return [13,0,-12].map(shift=>css(c.map(v=>Math.max(0,Math.min(255,Math.round(v+shift))))))
  });
  return {ink:css(ink),fill};
 }
 const list=spec.art.map(d=>{
   const parts={};
   for(const [key,x,y,w,h,src] of d.parts){const image=new Image();image.src=src;parts[key]={image,x,y,w,h}}
   const unit=(d.x1-d.x0)/13.6;
   return {...d,k:d.id,parts,unit,tones:shades(d.ramp),settings:{...defaults}}
 });
 const ready=Promise.all(list.flatMap(s=>Object.values(s.parts).map(p=>p.image.decode())));
 function frame(n,d){
   const f=wrap(n),step=spec.steps[d][f%14];
   let rows=[[0,13],[0,13]];
   for(let j=0;j<18;j+=2){
    let x=step.charCodeAt(j)-65,w=step.charCodeAt(j+1)-65;
    rows.push([f<14?x:13-x-w,w])
   }
   // The flat belt and the last three cells of the flick are the approved drawings.
   // Hold short runs on the inside of the bend. Mirrored edits 14 frames apart.
   const j=f%14,mir=f>=14;
   const set=(idx,lo,hi)=>{rows[idx+2]=[mir?12-hi:lo,hi-lo+1]};
   const neck=[[2,10,2,9,3,9],[2,10,2,9,3,9],[2,10,3,10,3,9],[3,10,3,10,4,9],[3,11,4,10,4,10],[4,11,4,11,5,10],[4,11,5,11,5,10],[4,11,5,11,5,10],[4,11,5,11,5,11],[4,11,5,11,5,11],[4,11,5,11,5,11],[4,11,5,11,5,11],[4,11,4,10,5,10],[3,10,4,10,4,10]][j];
   set(2,neck[0],neck[1]);set(3,neck[2],neck[3]);set(4,neck[4],neck[5]);
   return rows
 }
 function wisp(ctx,s,n,x,y,u){
   const c=s.settings,z=c.tail?wrap(n+c.offset):0;
   const pix=frame(z,c.tip),left=Math.round(x-6.5*u),top=Math.round(y),pen=Math.max(1,Math.round(u*.30));
   const {ink,fill}=s.tones;
   ctx.fillStyle=ink;
   for(let i=0;i<11;i++){
    const [a,b]=pix[i];if(b)ctx.fillRect(left+a*u-pen,top+i*u-pen,u*b+pen*2,u+pen*2);
   }
   for(let i=0;i<11;i++){
    const [a,b]=pix[i];if(!b)continue;
    ctx.fillStyle=fill[i][1];ctx.fillRect(left+a*u,top+i*u,u*b,u);
    if(b>1){
      ctx.fillStyle=fill[i][0];ctx.fillRect(left+a*u,top+i*u,u,u);
      ctx.fillStyle=fill[i][2];ctx.fillRect(left+(a+b-1)*u,top+i*u,u,u)
    }
   }
 }
 const tile=document.createElement('canvas');tile.width=136;tile.height=116;
 const brush=tile.getContext('2d');
 function draw(ctx,s,x,y,side,time=0,pose={}){
   const {w,h,parts:p,root,settings:c,k}=s,alt=false;
   const n=wrap(Math.floor(time+1e-6)),a=wrap(time)*pi/14,U=h*.01,bob=c.lift*U*sin(a);
   const scale=side/Math.max(w,h)*(1-(k==='K21'?.002:0)*Math.max(0,c.wingSize-100))*({K11:.91,K32:.88,K30:.93,K25:.97,K34:.97,S03:.98}[k]||1);
   const left=Math.round(x-w*scale/2),top=Math.round(y+scale*(bob-h/2));
   ctx.save();ctx.imageSmoothingEnabled=false;
   const item=(t,dx,dy,degrees=0,px=.5,py=.5,size=1)=>{
      const ax=Math.round(left+(t.x+dx+t.w*px)*scale),ay=Math.round(top+(t.y+dy+t.h*py)*scale);
      ctx.save();ctx.translate(ax,ay);if(degrees)ctx.rotate(degrees*rad);
      const dw=Math.round(t.w*scale*size),dh=Math.round(t.h*scale*size);
      ctx.drawImage(t.image,-Math.round(dw*px),-Math.round(dh*py),dw,dh);
      ctx.restore()
   };
   const delay=a-.16;
   const rear=c.swing*U;
   if(p.rear)item(p.rear,({K20:12,K03:11,K17:11,K07:17,K13:17,K12:13,K16:6,K24:8,S06:7}[k]||0),0,(k==='K13'?.48:1)*rear*50/p.rear.w*sin(delay-.53),.97,(s.root-p.rear.y-7)/p.rear.h);
   if(p.fan)item(p.fan,-14,0,-rear*50/p.fan.w*sin(delay-.53),.03,.39);
   if(p.foam)item(p.foam,0,-U*sin(a-.8));

   for(const r of [0,1]){
    let sign=r?1:-1,l=r?'R':'L',wing=p['wing'+l];
    if(!wing)continue;
    const wh=a-c.wingLag*rad;
    let [base,spread,tilt]=({K11:[-14.5,r?17:10,1],K25:[-5,7.5,1],K30:[-6.1,r?11:8,1],K18:[-2.5,2,1],K21:[-3,alt?5:4,1],K32:[-15.3,r?19:16,1],S03:[alt?-10:s.id==='S03-honey'?-9:-6,alt?13.5:s.id==='S03-honey'?11:3.3,1],S04:[-8,8,1]})[k]||[0,0,1];
    let wx=sign*(spread+c.wingGap-(({K11:[3,2],K32:[2,1.1],K25:[5.5,3.8],K21:[3,3],K30:[2,1.3],K18:[3.5,4],S03:[0,1.3],S04:[3.5,3]})[k]?.[r]||0))*U,wy=U*(base-c.raise+c.wings*sin(wh)),ang=c.angle*sign*tilt*sin(wh-.42);
    if(r && !p.right){wx+=(pose.reach||0)*U;wy+=(pose.y||0)*U}
    if(k==='K26'){
      const xp=r?(alt?337:339):(alt?133:140),yp=r?178:181;
      item(wing,sign*(c.wingGap+2.3)*U,(-c.raise+c.wings*.45*sin(wh))*U,ang*.83,(xp-wing.x)/wing.w,(yp-wing.y)/wing.h,c.wingSize/100);
    }else{
      const size=['K11','K32','K30'].includes(k)?.93:k==='S03'?(s.id==='S03-honey'?1.46:alt?1:1.34) :1;
      item(wing,wx,wy,ang,r?.1:.9,.6,size*c.wingSize/100);
      if(p['mark'+l])item(p['mark'+l],wx+sign*U*1.1,wy+ang*sign*.8-U*.9,ang);
    }
   }

   const x0=left+Math.round(p.body.x*scale),y0=top+Math.round(p.body.y*scale);
   const base=top+Math.round(s.y0*scale);
   const bw=Math.round(p.body.w*scale),bh=Math.round(p.body.h*scale);
   const p1=x0+Math.round((s.x0-p.body.x)*bw/p.body.w),p2=x0+Math.round((s.x1-p.body.x)*bw/p.body.w);
   brush.clearRect(0,0,136,116);wisp(brush,s,n,68,3,10);
   ctx.drawImage(tile,p1,base-Math.max(1,Math.round(3*(p2-p1)/136)),p2-p1,Math.round(116*(p2-p1)/136));
   ctx.drawImage(p.body.image,x0,y0,bw,k==='K09'?bh:base-y0);
   for(const r of [0,1]){
    let sign=r?1:-1,l=r?'R':'L',hand=p[r?'right':'left'];if(!hand)continue;
    const ha=a-(c.delay+(r?0:c.lead))*rad;
    const [rise,gap,amount,size]=({
      K11:[-13.7,0,1,1],K32:[-14.2,0,1,1],K09:[.6,0,.58,.88],
      K23:[-.2,.6,.87,1],K06:[1,1,1,1],K02:[r?11:0,3,.83,1],
      K34:[1.2,9,.78,.96],K24:[-.2,1,.62,.94],S06:[1,0,.8,.93],
      K03:[0,1.2,.73,1],K16:[-.8,0,.68,.94],K20:[r?-3.6:-2.6,r?6:3,.51,.91],
      K13:[0,0,.7,.92],K12:[0,.2,.77,1],K07:[0,0,.9,.95],K31:[1,0,.55,.92],
      K08:[1,1,.8,1],K27:[3.2,1,.75,.97],K28:[2,1.3,.7,.98],K19:[1,0,.72,1],K22:[.4,0,.6,1],K05:[r?0:1.75,r?1:.8,.56,.91],K01:[1,1,.83,1],K17:[r?0:-.5,.5,.5,.92],K26:[.6,0,.9,1]
    })[k]||[0,.65,1,1];
    const closer=({K11:[7.6,6.6],K32:[6.5,7.4],K09:[.6,.6],K34:[4,4],K06:[6.5,6.8],K20:[1.7,.45],K22:[3,3],K27:[2,1.6],K19:[3,3],K28:[1.7,1.7],K02:[1.5,1.5],K03:[3,3],K13:[1.6,2.7],K12:[2,1],K17:[2,2],K07:[3.2,2.2],K26:[2.3,1.7],K05:[2,1],K23:[3.5,4.2],K31:[1.5,1.5],S06:[1,2.8],K01:[2.9,2.2],K08:[4.1,4.1]})[k]?.[r]??3;
    const amp=(r?c.right:c.left)*U*amount;
    let dx=sign*((gap+c.gap-closer)*U+amp*.16*cos(ha)),dy=(rise-c.arms)*U+amp*(1.22*sin(ha)-.38*sin(a));
    if(k==='K09')dx-=r?3:2;
    if(r){dx+=(pose.reach||0)*U;dy+=(pose.y||0)*U}
    const ang=0;
    item(hand,dx,dy,ang,.5,.5,size);
    if(p['mark'+l])item(p['mark'+l],dx,dy-amp*.12*sin(ha-.7),ang);
    if(p['drop'+l])item(p['drop'+l],dx,dy+amp*.15*cos(ha)+U*.67,ang);
   }

   ctx.restore()
 }
 return {list,ready,draw,frame,defaults};
}

const root=document.getElementById('dl'), {base,ids,rooms}=G.spirits;
const cached=new Map(), ready=new Map();
const still=matchMedia('(prefers-reduced-motion: reduce)');
const load=file=>fetch(base+file+'.json').then(r=>{if(!r.ok)throw Error(file);return r.json()});
let poses;
function prepare(id){
 if(!cached.has(id)){
  if(!poses)poses=load('steps').catch(err=>{poses=null;throw err});
  cached.set(id,Promise.all([poses,load(id)]).then(async ([steps,art])=>{
   const rig=makeSpirits({steps,art:[art]});
   await rig.ready;
   ready.set(id,rig);
  }).catch(()=>{cached.delete(id);ready.set(id,false)}));
 }
}
addEventListener('online',()=>{for(const [id,rig] of ready)if(!rig)ready.delete(id)});
const zones={galva:[.54,.34,.19,.16],krutine:[.52,.52,.15,.08],pilvas:[.52,.64,.14,.08],kojos:[.5,.76,.1,.07]};
const clamp=x=>Math.max(0,Math.min(x,1));
function hero(cv,t,st,want,shift,shield,splash,zzz){
 const id=ids[cv.dataset.ink];
 if(!id)return false;
 const rig=ready.get(id);
 if(rig===false)return false;
 if(!rig){prepare(id);return true}
 const calm=still.matches, unit=cv._w;
 cv.dataset.spirit=id;
 const n=Math.max(150,Math.min(640,want));
 if(cv.width!==n||cv.height!==n){cv.width=n;cv.height=n}
 const c=cv.getContext('2d');c.clearRect(0,0,n,n);
 const s=rig.list[0], inBattle=!!cv.closest('.gl-f');
 const rest=st==='miegas', seated=st==='meditacija'||st==='sit';
 const train=st==='treniruote'&&!calm;
 const seconds=(t%2800)/100;
 let a=cv._act, dx=0,dy=0, tilt=0, hand=0, lift=0, block=false;
 if(a&&t-a.t0>=a.up+a.wait+a.go+a.hold+a.back)a=cv._act=null;
 if(!a&&train&&t%2200<700)a={n:'punch',strike:true,t0:t-t%2200,up:120,wait:50,go:90,hold:90,back:350};
 if(a){
   const elapsed=t-a.t0,contact=a.up+a.wait+a.go,returning=clamp((elapsed-contact-a.hold)/Math.max(1,a.back));
   const w=Math.sin(Math.PI*.5*clamp((elapsed-a.up-a.wait)/Math.max(1,a.go)))*(.5+.5*Math.cos(Math.PI*returning));
   const start=clamp(elapsed/Math.max(1,a.up))*(1-w)*(1-returning);
   if(a.strike){
    dx=(a.step||0)*w;tilt=.075*w-.045*start;hand=10*w;lift=(a.n==='punch'?-9:9)*w;
   }else if(a.n==='win')dy=-unit*.09*w;
   else if(a.n==='hit'||a.n==='lose'||a.n==='dodge')tilt=-.17*w;
   else block=a.n==='block';
 }
 const pat=cv._spiritPat && clamp((t-cv._spiritPat)/1050);
 if(pat>0&&pat<1){const p=Math.sin(pat*Math.PI);tilt=p*.12;lift=p*7;hand=p*6}
 if(calm)dx=dy=tilt=hand=lift=0;
 shift(cv,dx,dx?'3':'',dy);
 const size=n*(inBattle ? (innerWidth<=600 ? .51 : .62) : rest ? .72 : .84);
 c.save();c.imageSmoothingEnabled=false;
 c.translate(n*.50,n*(inBattle?.535:rest?.60:.49));c.rotate(tilt);
 rig.draw(c,s,0,0,size,calm||rest?0:seated?seconds*.5+(Math.floor(t/2800)%2)*14:seconds,{reach:hand,y:lift});
 c.restore();
 if(rest)zzz(c,n,.79,.25,calm?0:t,.85);
 if(block)shield(c,n,n*.72,n*.51,120,400,.8);
 const m=cv._mark;
 if(m&&t-m.t0>=m.ms)cv._mark=null;
 else if(m){
   const z=m.at||zones[m.z]||zones.krutine;
   if(m.k==='block')shield(c,n,z[0]*n,z[1]*n,t-m.t0,m.ms,1);
   else splash(c,n,z[0]*n,z[1]*n,t-m.t0,m.k==='crit'?1.3:1,3)
 }
 cv._fade=0;
 return true
}
function roomOf(key){return Object.hasOwn(rooms,key)?key:'sakura'}
function plate(key,layer){return 'url("'+base+layer+'/'+rooms[roomOf(key)]+'.png")'}
function ground(){
 if(root.querySelector('.spirit-hall'))return;
 const hall=document.createElement('div');hall.className='spirit-hall';hall.setAttribute('aria-hidden','true');
 hall.append(document.createElement('div'));root.prepend(hall);
}
function battle(me,foe){
 ground();
 me=roomOf(me);foe=roomOf(({dark:'nature',volcano:'autumn'})[foe]||foe);
 root.style.setProperty('--room',plate(me,'battle'));
 root.style.setProperty('--opponent',plate(foe,'battle'));
 root.dataset.room=me;root.dataset.rival=foe;
 root.classList.toggle('split-dojo',me!==foe)
}
const px=v=>Math.round(v)+'px';
function layout(L){
 const {$}=L, home=$('.dl-home'),stage=L.stage(),h=stage.height;
 const key=roomOf(L.hero().home.spiritRoom);
 ground();
 root.classList.add('spirit-dojo');
 root.dataset.room=key;delete root.dataset.rival;root.classList.remove('split-dojo');
 root.style.setProperty('--room',plate(key,'battle'));
 const on=sel=>{let b=$(sel);if(!b){b=document.createElement('div');b.className=sel.slice(1)+' spirit-decor';b.setAttribute('aria-hidden','true');home.prepend(b)}return b};
 const pan=$('.dl-pan').getBoundingClientRect();
 const short=matchMedia('(max-width:1099px) and (max-height:560px) and (orientation:landscape)').matches;
 const w=short?Math.max(stage.width*.47,pan.left-root.getBoundingClientRect().left):stage.width;
 const mobile=!short&&w<770&&h>w*.72, wide=w>=1100||short;
 const floor=Math.max(128,wide?h:pan.top-stage.top-10),height=Math.min(floor,w*.66);
 const scale=mobile?Math.min(w/267,floor/182):Math.min(w/448,height/215);
 const top=floor*.635;
 const box=(el,x,y,bw,bh)=>Object.assign(el.style,{left:px(x),top:px(y),width:px(bw),height:px(bh)});
 function prop(el,x,y,sx,sy,sw,sh){
  const unit=Math.max(.6,scale);
  const a=Math.round(448*unit),b=Math.round(224*unit);
  box(el,x,y,sw*unit,sh*unit);
  el.style.backgroundImage=plate(key,'decor');
  el.style.backgroundSize=a+'px '+b+'px';
  el.style.backgroundPosition=px(-sx*unit)+' '+px(-sy*unit)
 }
 const bx=mobile?6:w*.022,by=top+scale*2;
 prop(on('.spirit-bed'),bx,by,7,132,70,44);
 prop(on('.spirit-chair'),bx+71*scale,by-4*scale,78,128,34,44);
 prop(on('.spirit-rest'),bx+10*scale,by+46*scale,17,178,48,27);
 prop($('.dl-chest'),bx+62*scale,by+39*scale,69,171,41,33);
 prop($('.dl-mirror'),w-54*scale,by-20*scale,394,112,45,71);
 const fig=$('.dl-fig'),state=fig._ink;
 const dressing=root.classList.contains('dress');
 const sleeping=state==='miegas'&&!dressing;
 const tiny=dressing&&!wide;
 const available=tiny?Math.max(80,$('.dl-sheet').getBoundingClientRect().top-stage.top):floor;
 const heroSize=sleeping?scale*58:Math.min(tiny?available*.56:floor*.49,mobile?w*.38:Math.max(99,scale*94));
 const cx=sleeping?bx+35*scale:tiny?w*.50:w*(mobile?.433:.364);
 const cy=sleeping?by+5*scale:tiny?available*.59:mobile?floor*.45:top+scale*4;
 const ph=Math.min(heroSize*.58,scale*54);
 const set=(k,v)=>root.style.setProperty(k,px(v));
 set('--kov',heroSize);set('--pw',ph);set('--gy',cy+heroSize*.5);set('--dx',cx-w*.5);
 set('--sp-floor',floor);set('--sp-cx',cx);set('--sp-cy',cy);
 set('--friend-x',sleeping?bx+34*scale:cx+heroSize*.73);
 set('--friend-y',sleeping?by+65*scale:mobile&&!tiny?top+ph*.25:cy+heroSize*.36);
 root.classList.toggle('sp-sleep',sleeping);
 const link=$('.sp-room');
 if(link)link.textContent=G.catalog.places225.find(q=>q[0]===key)[2]
}
A.spirits={hero,zones,layout,battle,roomOf};
A.box=()=>[.12,.09,.88,.90];
A.zones=()=>zones;
A.heel=()=>.15;
A.lies=()=>false;
A.friends=(fighter,friend)=>A.petAct(friend,'cheer');
})(window.GameArt,window.GAME);
