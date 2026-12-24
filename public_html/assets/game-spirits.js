// Floating Spirits. Draw each fighter from the same layers in the mirror and on the floor.
(function(A,G){
'use strict';
if(!A || !G || !G.spirits) return;
// Pixel attachments keep a fixed connection under the belt, even at turnarounds.
// Each arc is drawn on the same small grid. The last bend follows the tip of the curl.
function monkeyTail(t,time){
 const out=t.frames||(t.frames=[]), n=Math.floor(time)%28;
 if(out[n])return out[n];
 const tile=document.createElement('canvas');tile.width=36;tile.height=26;
 const b=tile.getContext('2d'),a=n*Math.PI/14;
 const pts=[[35,13],[29,15],[23,19],[15,21],[9,20],[5,17],[3,12],[3,7],[6,4],[10,3],[14,5],[15,9],[13,12],[10,12],[9,10]].map(([x,y],i)=>{
    const f=Math.min(1,i/6);return [x+f*Math.cos(a-i*.065),y+f*1.35*Math.sin(a-i*.065)];
 });
 // Quadratic spans through the midpoints of successive control edges.
 const path=[];
 for(let i=0;i<pts.length;i++){
    const m=pts[i],l=pts[i-1]||m,r=pts[i+1]||m;
    for(let j=0;j<=12;j++){
     const v=j/12;path.push(m.map((z,k)=>Math.round(z+(.5*(1-v)**2)*(l[k]-z)+(.5*v*v)*(r[k]-z))));
    }
 }
 for(const [color,off,w] of [['#391e34',-2,5],['#bd653d',-1,3],['#df8950',-1,2],['#ffb76e',-1,1]]){
    b.fillStyle=color;
    for(const [x,y] of path)b.fillRect(x+off,y+off,w,w);
 }
 out[n]=tile;return tile;
}
function monkeyPaw(right){
 const tile=document.createElement('canvas');tile.width=11;tile.height=10;
 const b=tile.getContext('2d'),cols={i:'#36172c',a:'#f6aa60',b:'#ffda96',c:'#cb673c',d:'#fff1be'};
 const rows=['..ii.ii....','.ibbiabi...','ibddbbabi..','ibbbabaaii.','ibbaaaaiabi','icaaaiibabi','icaaabaaaai','.icaaaaaci.','..iccccci..','...iiiii...'];
 rows.forEach((s,y)=>[...s].forEach((k,x)=>{if(cols[k]){b.fillStyle=cols[k];b.fillRect(right?10-x:x,y,1,1)}}));
 return tile;
}
// Re-ink only the dark pixels touching air, once at native resolution. Leave
// the eyes and kimono lines alone, and preserve the pixel grid and alpha.
function skyRim(part){
 const src=part.image,b=document.createElement('canvas');
 b.width=src.width;b.height=src.height;
 const c=b.getContext('2d');c.drawImage(src,0,0);
 const img=c.getImageData(0,0,b.width,b.height),d=img.data,row=b.width*4;
 for(let i=0;i<d.length;i+=4){
   if(!d[i+3]||d[i]>81||d[i+1]>67||d[i+2]>102)continue;
   const sky=i<row||d[i-row+3]<120, outer=sky||i%row===0||(i+4)%row===0||d[i-1]<120||d[i+7]<120||i+row>=d.length||d[i+row+3]<120;
   if(!outer)continue;
   const t=sky?.34:.17;
   d[i]+=(153-d[i])*t;d[i+1]+=(119-d[i+1])*t;d[i+2]+=(154-d[i+2])*t;
 }
 c.putImageData(img,0,0);part.image=b;
}
function prepareLayers(s){
 const p=s.parts;
 for(const part of Object.values(p))skyRim(part);
 if(s.k==='K07'){delete p.rear;return}
 if(s.k==='K16'){p.left.image=monkeyPaw(false);p.right.image=monkeyPaw(true);return}
 // Rejoin the feelers under the jelly's bell. The shading spans both pieces
 // and the outside silhouette is untouched.
 if(s.k==='K31'){
    const q=p.body,b=document.createElement('canvas');b.width=q.w;b.height=q.h;
    const c=b.getContext('2d');c.drawImage(q.image,0,0);
    c.globalCompositeOperation='source-atop';
    for(const [x,y,w,col] of [[68,172,40,'#bde6fa'],[67,182,40,'#b8e3fc'],[64,192,29,'#c7d7ff'],[55,202,25,'#d7cfff']]){
     c.fillStyle=col;c.fillRect(x,y,w,11);c.fillRect(q.w-x-w,y,w,11);
    }
    q.image=b;
 }
}
// Eyelids in the painted body's local 200-unit coordinate system. Narrow far
// eyes have a shorter lid. Never paint across an outer contour or a muzzle.
const lids={
 K01:[[70,65,101,88,'ad4b3b'],[139,65,162,87,'ad493e']],
 K02:[[60,68,95,96,'4e385b'],[137,68,163,96,'473456']],
 K04:[[94,78,118,97,'423649'],[141,81,153,95,'403649']],
 K05:[[133,87,153,109,'ffe5b5']],
 K06:[[81,76,119,102,'dcf78d'],[153,77,172,99,'dcf78d']],
 K07:[[99,74,132,101,'bf8550'],[166,74,175,89,'c1895e']],
 K08:[[57,16,92,42,'fcde68'],[168,16,190,39,'f6cf5a']],
 K09:[[82,65,100,92,'f9eeff'],[125,64,140,92,'f5ddff']],
 K11:[[110,86,142,106,'d0f0ff']],
 K12:[[113,64,137,86,'fff6db'],[171,62,185,82,'fff3d4']],
 K13:[[101,68,126,94,'ff996a'],[153,72,168,94,'ff9d6f']],
 K16:[[119,87,146,108,'ffd094'],[166,86,178,108,'ffce91']],
 K17:[[96,90,129,116,'ffb869']],
 K18:[[78,30,106,46,'413951']],
 K19:[[79,99,98,118,'eb5058'],[127,99,142,118,'e85455']],
 K21:[[121,65,146,80,'dc4447']],
 K22:[[85,76,100,92,'e5cbff'],[122,76,135,92,'e5cbff']],
 K23:[[126,81,154,108,'f9f8ff']],
 K24:[[120,66,145,86,'7e83c1']],
 K25:[[107,81,131,97,'8debd9'],[160,84,172,97,'89e5d7']],
 K26:[[79,82,109,108,'845bd0'],[153,81,176,105,'9058ca']],
 K27:[[99,96,124,118,'2078e6']],
 K28:[[96,74,122,99,'685b74']],
 K31:[[101,53,119,79,'f3bde5'],[135,53,152,79,'f3bde5']],
 K32:[[117,81,146,102,'f95844']],
 K34:[[110,60,125,75,'bdb5ce'],[145,56,159,73,'bcb8d0']],
 K37:[[105,65,123,93,'90acf7'],[146,66,161,92,'97b9ff']],
 S02:[[111,48,126,72,'ffe3f1'],[152,47,160,70,'ffdbeb']],
 S03:[[66,77,89,102,'ffdf64'],[130,77,153,102,'ffdd66']],
 S04:[[84,79,118,105,'544165'],[145,78,170,102,'584362']],
 S06:[[96,68,123,94,'3e3554'],[145,69,168,95,'443653']]
};
function closedEyes(s){
 if(s.closed)return s.closed;
 const p=s.parts.body,b=document.createElement('canvas');
 b.width=p.w;b.height=p.h;
 const c=b.getContext('2d');c.drawImage(p.image,0,0,b.width,b.height);
 c.globalCompositeOperation='source-atop';
 for(const [x,y,r,d,paint] of lids[s.k]||[]){
   const left=Math.round(x*b.width/200),top=Math.round(y*b.height/200);
   const w=Math.round((r-x)*b.width/200),h=Math.round((d-y)*b.height/200);
   const pen=Math.max(2,Math.round(b.width*.018)),edge=Math.round(w*.22);
   const colour='#'+paint, level=top+Math.floor(h*.55);
   c.fillStyle=colour;c.fillRect(left,top,w,h);
   c.fillStyle=['K02','K04','K18','S04','S06'].includes(s.k)?'#ede3ff':'#341e3b';
   c.fillRect(left,level,edge,pen);c.fillRect(left+w-edge,level,edge,pen);
   c.fillRect(left+edge,level+pen-1,w-2*edge,pen);
 }
 return s.closed=b;
}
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
  return {ink:css(ink.map((v,i)=>Math.round(v*.8+[153,119,154][i]*.2))),fill};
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
   const scale=side/Math.max(w,h)*(1-(k==='K21'?.002:0)*Math.max(0,c.wingSize-100))*({K11:.91,K32:.88,K30:.93,K25:.97,K34:.97,S03:.929}[k]||1);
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
   if(k==='K16')item({...p.rear,image:monkeyTail(p.rear,n)},7,7);
   else if(p.rear)item(p.rear,({K20:12,K03:11,K17:11,K07:17,K13:17,K12:13,K16:6,K24:8,S06:7}[k]||0),0,(k==='K13'?.48:1)*rear*50/p.rear.w*sin(delay-.53),.97,(s.root-p.rear.y-7)/p.rear.h);
   if(p.fan)item(p.fan,-14,0,-rear*50/p.fan.w*sin(delay-.53),.03,.39);
   if(p.foam)item(p.foam,0,-U*sin(a-.8));

   for(const r of [0,1]){
    let sign=r?1:-1,l=r?'R':'L',wing=p['wing'+l];
    if(!wing)continue;
    const wh=a-c.wingLag*rad;
    let [base,spread,tilt]=({K11:[-14.5,r?17:10,1],K25:[-5,7.5,1],K30:[-6.1,r?11:8,1],K18:[-2.5,2,1],K21:[-3,alt?5:4,1],K32:[-15.3,r?19:16,1],S03:[alt?-10:s.id==='S03-honey'?-9:-6,alt?13.5:s.id==='S03-honey'?11:3.3,1],S04:[-8,8,1]})[k]||[0,0,1];
    let wx=sign*(spread+c.wingGap-(({K11:[3,2],K32:[2,1.1],K25:[5.5,3.8],K21:[3,3],K30:[2,1.3],K18:[3.5,4],S03:[0,1.3],S04:[3.5,3]})[k]?.[r]||0))*U,wy=U*(base-c.raise+c.wings*sin(wh)),ang=c.angle*sign*tilt*sin(wh-.42);
    if((pose.pat?!r:r) && !(pose.pat?p.left:p.right)){
      const carry=k==='S03'?.05:k==='K21'?.32:k==='K25'?.46:.8;
      wx+=(pose.reach||0)*U*carry;wy+=(pose.y||0)*U*(.5+carry*.5);
    }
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
   ctx.drawImage(pose.rest?closedEyes(s):p.body.image,x0,y0,bw,k==='K09'?bh:base-y0);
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
    if(pose.pat?!r:r){dx+=(pose.reach||0)*U;dy+=(pose.y||0)*U}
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
   prepareLayers(rig.list[0]);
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
    const [slope,rise,high]=({mawashi:[-.055,-.065,-15],sweep:[.105,.042,12],yoko:[.025,-.012,3]})[a.n]||[.075,0,-8];
    const arm=s.parts.right?1:.69;
    dx=(a.step||0)*w;dy=rise*unit*w;
    tilt=slope*w-.045*start;hand=(10*w-2*start)*arm;lift=high*w*arm;
   }else if(a.n==='win')dy=-unit*.09*w;
   else if(a.n==='hit'||a.n==='lose'||a.n==='dodge')tilt=-.17*w;
   else block=a.n==='block';
 }
 const pat=cv._spiritPat && clamp((t-cv._spiritPat)/1050);
 const stroking=!inBattle&&!calm&&pat>0&&pat<1;
 if(stroking){const p=Math.sin(pat*Math.PI);tilt=-p*.12;lift=p*7;hand=-p*6}
 if(calm)dx=dy=tilt=hand=lift=0;
 shift(cv,dx,dx?'3':'',dy);
 const size=n*(inBattle ? (innerWidth<=600 ? .436 : .62) : rest ? .72 : .84);
 c.save();c.imageSmoothingEnabled=false;
 c.translate(n*.50,n*(inBattle?.535:rest?.60:.49));c.rotate(tilt);
 rig.draw(c,s,0,0,size,calm||rest?0:seated?seconds*.5+(Math.floor(t/2800)%2)*14:seconds,{reach:hand,y:lift,pat:stroking,rest:rest||seated});
 c.restore();
 light(c,n,cv);
 if(rest)zzz(c,n,.79,.25,calm?0:t,1.3);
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
// Coordinates are measured on the 544 x 272 room plates. Keep scenery, targets
// and local light together so a room change also lights its visitors.
const homes={
 sakura:    [38,149,44,208,113,219,'#796199','#ffcab0','petal','#ffd6e3'],
 nature:    [47,123,60,192,125,199,'#3b776d','#ffe296','glow','#fff6a1'],
 mountains: [37,130,54,198,117,210,'#6967a8','#ffca9d','glow','#ffe7b7'],
 aurora:    [54,118,49,183,110,195,'#53519b','#a7fff5','snow','#edffff'],
 autumn:    [38,137,53,198,119,205,'#905477','#ffb76c','petal','#ffad63'],
 sea:       [49,116,46,192,101,200,'#4567a4','#acffff','bubble','#e1ffff'],
 dunes:     [40,129,48,195,106,199,'#956674','#ffe099','glow','#ffe9b6'],
 space:     [49,123,62,195,120,208,'#604fa1','#c4dcff','star','#fefae5'],
 light:     [56,126,60,196,119,199,'#377986','#e0ffbd','bubble','#f0ffff'],
 dojo:      [55,123,54,194,120,212,'#805691','#ffd796','petal','#e5c4ff']
};
function plate(key,phone=false,wide=matchMedia('(min-aspect-ratio:21/10)').matches){
 const folder=phone?G.spirits.panorama+'phone/':wide?G.spirits.panorama:G.spirits.art+'rooms/';
 return 'url("'+folder+rooms[roomOf(key)]+'.png")';
}
function ground(){
 if(root.querySelector('.spirit-hall'))return;
 const hall=document.createElement('div');hall.className='spirit-hall';hall.setAttribute('aria-hidden','true');
 hall.append(document.createElement('div'));root.prepend(hall);
}
function atmosphere(host,key){
 if(host.dataset.light===key)return;
 host.dataset.light=key;
 const [,,,,,,,,mood,spark]=homes[key];
 host.style.setProperty('--spark',spark);
 host.dataset.weather=mood;
 host.querySelectorAll(':scope > i').forEach(el=>el.remove());
 for(let i=0;i<18;i++){
  const mote=document.createElement('i');
  const top=mood==='petal'||mood==='snow'?3+i%5:mood==='bubble'?42+i*19%32:8+i*23%59;
  mote.style.cssText='left:'+(28+i*29%70)+'%;top:'+top+'%;--span:'+(7+i*13%9)+'s;animation-delay:-'+(i*5.73)+'s';
  host.append(mote);
 }
}
// Light is painted over opaque pixels only. The ink remains dark. The card,
// moving spirit and pet use the same local light, including the visiting side.
const lamps=new WeakMap();
function light(c,n,cv){
 const key=roomOf(cv.closest('.gl-f.op')?root.dataset.rival:root.dataset.room);
 let lamp=lamps.get(c);
 if(!lamp||lamp.key!==key||lamp.n!==n||lamp.id!==cv.dataset.spirit){
   const [,,,,,,shade,sun]=homes[key], wash=c.createLinearGradient(n*.65,n*.10,n*.36,n*.86);
   // Brighter cool skylight on night maps, deeper violet reflected shade on warm fur.
   const night=key==='space'||key==='aurora',warm=['K13','K16','K07','K32','K05','K21'].includes(cv.dataset.spirit);
   wash.addColorStop(0,sun+(night?'46':'32'));wash.addColorStop(.44,sun+(night?'1e':'0d'));
   wash.addColorStop(.7,shade+(warm?'32':'20'));wash.addColorStop(1,shade+(warm?'55':'3b'));
   lamp={key,n,wash,id:cv.dataset.spirit};lamps.set(c,lamp);
 }
 c.save();c.globalCompositeOperation='source-atop';c.fillStyle=lamp.wash;c.fillRect(0,0,n,n);c.restore();
}
// Only a fresh match from home gets the flight. Resizes, server updates, resuming
// an existing duel and late joins always use the settled scene immediately.
let approach=null;
function settle(){
 root.classList.remove('sp-joining','sp-flight');
 if(!approach)return;
 clearTimeout(approach.timer);
 approach.oldView?.remove();
 for(const a of approach.effects)a.cancel();
 approach=null;
}
function depart(){
 settle();
 const home=root.querySelector('.dl-hero canvas[data-spirit]');
 if(!home||still.matches||document.hidden||root.classList.contains('in-game')||root.classList.contains('in-mini'))return;
 const hall=root.querySelector('.spirit-hall'), rect=hall.getBoundingClientRect();
 const box=home.getBoundingClientRect();
 if(!box.width||!rect.height)return;
 approach={art:home.dataset.spirit,scale:root.classList.contains('sp-sleep')?.72:.84,
   image:getComputedStyle(hall).backgroundImage,pos:getComputedStyle(hall).backgroundPosition,
   width:getComputedStyle(hall).backgroundSize,height:rect.height,effects:[]};
 root.classList.add('sp-joining');
}
function arrive(match){
 const f=approach, own=root.querySelector('.gl-f.my .gl-h'), foe=root.querySelector('.gl-f.op .gl-h');
 const from=root.querySelector('.dl-hero canvas'), to=own?.querySelector('canvas');
 if(!f||!from||!to||!foe||match.game!=='kova'||match.status!=='active'||match.state.last||
    (!match.state.bot&&match.left!=null&&match.left<12)||document.hidden||still.matches||
    f.art!==ids[to.dataset.ink]||!own.animate){
   settle();return 0;
 }
 const hall=root.querySelector('.spirit-hall'), visitor=hall.firstElementChild;
 if(!visitor){settle();return 0}
 const a=from.getBoundingClientRect(), b=to.getBoundingClientRect();
 if(!a.width||!b.width){settle();return 0}
 root.classList.remove('sp-joining');
 root.classList.add('sp-flight');
 const startScale=a.width*f.scale/(b.width*(innerWidth<=600?.436:.62));
 const dx=a.left+a.width*.5-b.left-b.width*.5;
 const dy=a.top+a.height*.49-b.top-b.height*.535;
 const rise=Math.min(78,Math.max(28,Math.abs(dx)*.24),b.top+b.height*.14);
 const animate=(node,frames,duration,delay=0,easing='cubic-bezier(.36,0,.2,1)')=>{
   f.effects.push(node.animate(frames,{duration,delay,easing,fill:'backwards'}));
 };
 // Follow the painted centre, since the battle canvas includes room for a strike.
 const arc=(x,y,k,h)=>Array.from({length:25},(_,i)=>{
   const t=i/24, scale=1+(k-1)*(1-t);
   return {transformOrigin:'50% 53.5%',transform:'translate('+x*(1-t)+'px,'+(y*(1-t)-Math.sin(Math.PI*t)*h)+'px) scale('+scale+')'};
 });
 animate(own,arc(dx,dy,startScale,rise),565,40);
 // The entire home is reflected. Negative x on its nested layer moves
 // the other player's scenic half in from the viewer's right.
 // Peel the room away over the destination. A portrait and a panorama must
 // never be interpolated as if they were the same painting.
 f.oldView=document.createElement('span');
 Object.assign(f.oldView.style,{position:'absolute',inset:'0',backgroundImage:f.image,
   backgroundPosition:f.pos,backgroundSize:f.width,backgroundRepeat:'no-repeat'});
 hall.append(f.oldView);
 animate(f.oldView,[{opacity:1,transform:'translateX(0)'},{opacity:0,transform:'translateX(-12%)'}],565,20);
 f.oldView.style.opacity=0;
 animate(visitor,[{transform:'translateX(-50%) scaleX(-1)'},{transform:'translateX(0) scaleX(-1)'}],460,555);
 animate(foe,arc(root.getBoundingClientRect().right-foe.getBoundingClientRect().left+6,10,1,rise*.55),460,555);
 f.timer=setTimeout(settle,1200);
 return 1200;
}
addEventListener('resize',()=>{if(approach)settle()});
still.addEventListener('change',settle);
document.addEventListener('visibilitychange',()=>{if(document.hidden)settle()});
for(const event of ['pointerdown','keydown','focusin'])root.addEventListener(event,()=>{
 if(root.classList.contains('sp-flight'))settle();
},true);
function battle(me,foe){
 ground();
 me=roomOf(me);foe=roomOf(({dark:'nature',volcano:'autumn'})[foe]||foe);
 root.style.setProperty('--room',plate(me));
 root.style.setProperty('--opponent',plate(foe));
 root.dataset.room=me;root.dataset.rival=foe;
 const hall=root.querySelector('.spirit-hall');
 atmosphere(hall,me);atmosphere(hall.firstElementChild,foe);
 root.classList.add('split-dojo');
}
const px=v=>Math.round(v)+'px';
// Coordinates refer to the unreflected pixels of each drawing. The four pairs
// are the mirror, bed, chest and pet cushion. Each crop is a separate painting.
const panorama={
 sakura:[40,145,49,202,119,209,46,229],nature:[53,121,63,181,137,188,128,216],
 mountains:[45,130,68,198,134,208,74,228],aurora:[58,127,54,184,114,195,55,210],
 autumn:[39,131,62,193,131,199,57,223],sea:[68,118,63,187,130,189,64,211],
 dunes:[48,134,58,194,127,196,32,222],space:[53,116,54,184,125,194,36,212],
 light:[65,120,67,185,136,188,62,213],dojo:[60,125,73,195,141,203,65,228]
};
const portrait={
 sakura:[32,290,38,331,88,338,34,350],nature:[32,275,44,315,88,320,26,334],
 mountains:[32,274,49,328,98,332,39,346],aurora:[36,271,39,313,89,317,35,327],
 autumn:[28,282,41,326,82,329,37,344],sea:[36,272,44,318,94,320,24,338],
 dunes:[40,295,44,341,93,343,23,361],space:[36,278,44,323,90,331,27,345],
 light:[35,276,40,316,81,318,32,330],dojo:[42,285,45,330,96,339,39,353]
};
const pads={sakura:[42,239],nature:[50,192],mountains:[56,229],aurora:[50,211],autumn:[52,229],sea:[45,224],dunes:[23,227],space:[34,228],light:[63,219],dojo:[47,234]};
function layout(L){
 const {$}=L,stage=L.stage(),h=stage.height,w=stage.width;
 const key=roomOf(document.body.dataset.theme);
 L.hero().home.spiritRoom=key;
 ground();
 root.classList.add('spirit-dojo');
 root.dataset.room=key;delete root.dataset.rival;root.classList.remove('split-dojo');
 const phone=matchMedia('(max-aspect-ratio:9/10)').matches;
 const short=matchMedia('(max-width:1099px) and (max-height:560px) and (orientation:landscape)').matches;
 const ultra=short||matchMedia('(min-aspect-ratio:21/10)').matches;
 root.style.setProperty('--room',plate(key,phone,ultra));
 atmosphere($('.spirit-hall'),key);
 const pan=$('.dl-pan').getBoundingClientRect();
 const wide=w>=1100||short;
 const W=phone?240:ultra?816:544,H=phone?480:272,view=stage.bottom;
 const scale=Math.max(w/W,(short?h*1.14:view)/H), width=W*scale, height=H*scale;
 const origin=short?(h-height)*.46:(view-height)*(phone?(view<700?1:.70):.75)-stage.top;
 const [mx,my,bx,by,tx,ty,bedX,bedY]=phone?portrait[key]:ultra?panorama[key]:[...homes[key].slice(0,6),...pads[key]];
 const [,,,,,,shade,sun]=homes[key];
 const set=(k,val)=>root.style.setProperty(k,px(val));
 set('--sp-width',width);set('--sp-height',height);set('--sp-offset',origin);
 root.style.setProperty('--sp-ink',shade);root.style.setProperty('--sp-sun',sun);
 function prop(sel,x,y,sx,sy){
  const el=$(sel),bw=Math.max(44,sx*scale),bh=Math.max(44,sy*scale);
  Object.assign(el.style,{left:px(w-x*scale-bw/2),top:px(origin+y*scale-bh/2),width:px(bw),height:px(bh)});
 }
 prop('.dl-chest',tx,ty,phone?36:44,phone?29:37);
 prop('.dl-mirror',mx,my,phone?34:42,phone?44:58);
 prop('.spirit-bed',bx,by,phone?44:60,phone?27:36);
 const dressing=root.classList.contains('dress');
 const sleeping=$('.dl-fig')._ink==='miegas'&&!dressing;
 const tiny=dressing&&!wide;
 const available=tiny?Math.max(80,$('.dl-sheet').getBoundingClientRect().top-stage.top):short?h:pan.top-stage.top-10;
 const heroSize=sleeping?(phone?46:58)*scale:Math.min(available*(tiny?.55:phone?.35:.40),w*.36,scale*(phone?78:90));
 // The opening is on the left of the cabin. Only the scenery is reflected.
 const panelEdge=dressing&&wide?$('.dl-sheet').getBoundingClientRect().right+heroSize*.5+14:0;
 const cx=sleeping?w-bx*scale:tiny?w*.50:phone?w*.306:short?w*.625:Math.max(panelEdge,w*.36,w-(ultra?235:192)*scale);
 const cy=sleeping?origin+by*scale-heroSize*.42:tiny?available*.57:Math.min(available-heroSize*.60,origin+(phone?267:166)*scale);
 const ph=Math.min(heroSize*.49,scale*45);
 set('--kov',heroSize);set('--pw',ph);set('--gy',cy+heroSize*.5);set('--dx',cx-w*.5);
 set('--sp-cx',cx);set('--sp-cy',cy);
 const floats=['owlet','phoenix','bat','jellyfish','clouddragon','dragonling'].includes($('.dl-pet canvas')?.dataset.petPic);
 const limit=phone?(key==='space'?180:191):ultra?274:({sakura:267,mountains:242,dunes:245,space:257,light:257})[key];
 const pawLimit=limit&&!floats&&!tiny?limit*scale:Infinity;
 const friendX=Math.max(panelEdge?panelEdge-heroSize*.5+ph*.55:0,ph*.62,cx-heroSize*.68,w-pawLimit);
 const groundY=Math.min(available-ph*.5-5,origin+(phone?351:ultra?207:231)*scale);
 set('--friend-x',sleeping?w-bedX*scale:friendX);
 set('--friend-y',sleeping?origin+bedY*scale-ph*.25:tiny||floats?cy+heroSize*.32:groundY);
 set('--sp-ground',groundY+ph*.33-cy-heroSize*.5);
 root.classList.toggle('sp-sleep',sleeping);
 const link=$('.sp-room');
 if(link)link.textContent=G.catalog.places225.find(q=>q[0]===key)[2]
}
A.spirits={hero,zones,layout,battle,roomOf,light,depart,arrive,settle};
A.box=()=>[.12,.09,.88,.90];
A.zones=()=>zones;
A.heel=()=>.15;
A.lies=()=>false;
A.friends=(fighter,friend)=>A.petAct(friend,'cheer');
})(window.GameArt,window.GAME);
