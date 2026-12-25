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
// Tint only exposed edges using the fighter's own palette. Paint once after
// loading, in layer coordinates so the same highlights follow every pose.
function colorInk(s,shades) {
 const mix=(a,b,t)=>a.map((v,j)=>Math.round(v+(b[j]-v)*t));
 const rgb=hex=>[0,2,4].map(n=>parseInt(hex.slice(n,n+2),16));
 const ramp=s.ramp.split(' ').map(rgb);
 const dark=mix(ramp[5],[56,46,87],.6),cool=mix(ramp[4],[109,115,176],.62);

 const tint=rgb(({
   K01:'963e46',K02:'494580',K04:'484376',K05:'934d43',K06:'517133',K07:'834843',K08:'386c52',K09:'844b93',K11:'33659a',K12:'974945',K13:'a34751',K16:'9a4a38',K17:'955140',K18:'555581',K19:'863456',K21:'b74441',K22:'804990',K23:'4b406a',K24:'493d86',K25:'216361',K26:'553a93',K27:'2b538c',K28:'584475',K31:'805ca4',K32:'9f3645',K34:'58466b',K37:'354f97',S02:'ae4868',S03:'94562d',S04:'4b406c',S06:'434264'
 })[s.k]||'584875');
 const glow=mix(tint,ramp[2],.36);
 const tipInk=mix(ramp[5],[67,50,106],.46);
 const first=s.k==='K37'?[226,245,255]:mix(ramp[1],[232,251,255],.06);

  for(const [name,q] of Object.entries(s.parts)){
   if(name.startsWith('mark')||name.startsWith('drop'))continue;
   const node=document.createElement('canvas'),img=q.image;
   const w=node.width=img.width,h=node.height=img.height,ctx=node.getContext('2d',{willReadFrequently:true});
   ctx.drawImage(img,0,0);const map=ctx.getImageData(0,0,w,h),d=map.data,src=new Uint8ClampedArray(d);
   const u=Math.max(1,Math.round(s.h/49*w/q.w)),v=Math.max(1,Math.round(s.h/49*h/q.h));
   function open(x,y){return x<0||x>=w||y<0||y>=h||src[4*(y*w+x)+3]<100}
   const border=new Uint8Array(w*h),limit=Math.max(3,Math.round(u*.73));
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let j=y*w+x;
    if(src[4*j+3]===0)continue;
    border[j]=Math.min(250,1+Math.min(x?border[j-1]:0,y?border[j-w]:0));
   }
   for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){
    let j=y*w+x;
    if(border[j])border[j]=Math.min(border[j],1+(x<w-1?border[j+1]:0),1+(y<h-1?border[j+w]:0));
   }
   const ray=s.k==='K37', body=name==='body';
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const j=y*w+x,i=j*4;
    if(!src[i+3])continue;
    const r=src[i],g=src[i+1],b=src[i+2];
    let a=[r,g,b],lum=(r+g*2+b)/4;
    const X=Math.floor(x/u),Y=Math.floor(y/v),cx=X*u+Math.floor(u/2),cy=Y*v+Math.floor(v/2);
    const crest=open(cx,cy-v)||open(cx+u,cy-v),down=open(cx,cy+v)||open(cx-u,cy+v);
    if(lum<99 && r<120&&g<102&&b<142){
      if(border[j]<=limit){
       const sun=open(x+Math.floor(.45*u),y-v);
       const color=ray?(sun?[89,105,159]:[65,71,136]):(sun?mix(cool,[173,138,181],.35):dark);
       a=mix(a,color,sun?.60:.53)
      }
    }else if(lum>=80){
     const shade=down&&!crest?.21:open(cx-u,cy+2*v)&&!crest?.11:0;
     const glint=crest?.30:open(cx+u,cy-2*v)?.13:0;
     if(ray){
      if(b-r>34&&b-g>8){
        const shade=body?Y<7?.06:(X+2*(15-Y)<13?.31:X+2*(15-Y)<20?.24:X+2*(15-Y)<28?.12:.025):down?.25:.095;
        a=mix(a,[50,65,161],shade);
        if(crest||open(cx+u,cy-2*v))a=mix(a,[191,231,255],crest?.32:.13);
        if(body){
         // Two small reflected-light clusters and an offset, stepped blue shadow.
         if(Y===8&&X>=24&&X<=26||Y===9&&X>=27&&X<=28||Y===10&&X===29)a=mix(a,[216,244,255],.62);
         if(Y===12&&X>=10&&X<=12||Y===13&&X>=8&&X<=9||Y===14&&X===7)a=mix(a,[132,222,255],.77);
        }
      }else if(body&&Y<=23&&Y>=13&&lum>145){
        const k=X-2*(Y-18); if(k<12||down)a=mix(a,[149,132,199],down?.33:.20);
        else if(k<17)a=mix(a,[206,150,194],.165);else if(k<21)a=mix(a,[241,182,193],.12);
      }else if(lum>154){
        a=mix(a,[141,141,204],shade+.065);
        if(glint>0)a=mix(a,[255,249,217],.36); if(body&&Y>23&&X<19&&lum>163)a=mix(a,[136,146,209],.21)
      }
     }else{
      if(shade)a=mix(a,[67,54,119],shade);
      if(glint)a=mix(a,[255,243,210],glint);
      if(lum>124&&lum<224&&open(cx+2*u,cy-3*v)&&!open(cx+u,cy-2*v)&&!down)
       a=mix(a,[254,230,221],.10);
      // Wind Dragon. Follow the scales and the two small creases on the wing tips.
      if(s.k==='K25'){
        if(body && g>r+22){
          if(Y===9&&X>=18&&X<=20||Y===10&&X===17||Y===11&&X===16||Y===16&&X>=26&&X<=28)
            a=mix(a,[246,255,226],.67);
          if(Y===12&&X>=11&&X<=12||Y===13&&X>=8&&X<=10||Y===16&&X>=5&&X<=7)
            a=mix(a,[88,181,206],.46);
          if(Y>=17 && Y<=19 || Y>=20&&Y<24&&X<15)a=mix(a,[35,115,145],.24);
        }
        if(body && Y<9 && r>201&&g>180&&Y>2 && (X<=Y+10||X>=20&&X<=22))a=mix(a,[206,167,176],.30);
        if(name.startsWith('wing')&&lum>160){
          let side=name==='wingL'?X:13-X;
          if(Y===5&&side>=4&&side<=7||Y===6&&side>=7&&side<=9)a=mix(a,[103,211,198],.51);
        }
      }
      // Kitsune. Sun catches the brow and outer curve of the fox tail.
      if(s.k==='K13'){
        if(body && r>g+32&&Y<16){
          if(X<9||Y>=12&&X<=12)a=mix(a,[180,64,76],.23);
          if(Y===8&&X>=17&&X<=20||Y===9&&X>=20&&X<=21||Y===4&&X===23||Y===5&&X===22)
            a=mix(a,[255,224,169],.75);
          if(Y===11&&X===11 ||Y===12&&X===10||Y===11&&X===9)a=mix(a,[255,224,193],.72)
        }
        if(name==='rear'){
          if(r-g>35){
            if(X<=3||Y>=35 || Y+X>48)a=mix(a,[165,58,98],.22);
            if(Y+X>26&&Y+X<32&&X>4&&X<14)a=mix(a,[255,202,130],.27);
            if(Y===21&&X>=9&&X<=11||Y===22&&X>=7&&X<=8||Y===24&&X===6)a=mix(a,[255,218,156],.64);
          }else if(lum>170&&X<10&&Y>=13)a=mix(a,[213,134,158],X<7?.26:.12);
        }
      }
      if(body&&Y>22&&r>199&&b>169&&Math.abs(r-b)<38&&X<Math.floor(w/u/2)-1)a=mix(a,[145,133,187],.13);
     }
    }
    if(lum<103&&border[j]<=Math.round(u*.83)){
      const sunshine=open(x+Math.round(.27*u),y-v);
      a=mix(a,sunshine?glow:tint,.89);
    }
    if(body&&lum>118){
      const U=(s.x1-s.x0)/13.6,px=q.x+(x+.5)*q.w/w,py=q.y+(y+.5)*q.h/h;
      const up=(s.y0-py)/U,across=(px-s.x0)/U;
      if(up<=3.35&&up>=0&&across>=.27&&across<=13.33){
       const e=across<1.3?13:across>=12.3?-12:0;
       const target=first.map(c=>Math.min(255,Math.max(0,c+e)));
       a=mix(a,target,up<=1.35?1:up<2.35?.83:.44)
      }
    }
    d[i]=a[0];d[i+1]=a[1];d[i+2]=a[2];
   }
   ctx.putImageData(map,0,0);
   q.image=node;
  }
 const css=a=>'rgb('+a.join(',')+')';
 const fill=s.k==='K37'?shades('22214c e2f5ff a9e5ff 80c9f8 6985e5 5758bc').fill:
   s.tones.fill.map((row,i)=>row.map(c=>css(mix(c.match(/\d+/g).map(Number),
    i<4?[232,251,255]:i<7?[132,189,228]:[93,62,151],i<4?.06:i<7?.045:.14))));
 s.tones={fill,ink:css(tipInk)};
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
    // The top fill reaches the body. Only the two outside edges carry ink.
    const bridge=i===0?pen:0, y0=top+i*u-bridge;
    ctx.fillStyle=fill[i][1];ctx.fillRect(left+a*u,y0,u*b,u+bridge);
    if(b>1){
      ctx.fillStyle=fill[i][0];ctx.fillRect(left+a*u,y0,u,u+bridge);
      ctx.fillStyle=fill[i][2];ctx.fillRect(left+(a+b-1)*u,y0,u,u+bridge)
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
    if(r && !p.right){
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
    if(r){dx+=(pose.reach||0)*U;dy+=(pose.y||0)*U}
    const ang=0;
    item(hand,dx,dy,ang,.5,.5,size);
    if(p['mark'+l])item(p['mark'+l],dx,dy-amp*.12*sin(ha-.7),ang);
    if(p['drop'+l])item(p['drop'+l],dx,dy+amp*.15*cos(ha)+U*.67,ang);
   }

   ctx.restore()
 }
 return {list,ready,draw,frame,defaults,shades};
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
   colorInk(rig.list[0],rig.shades);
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
 const atHome=cv.closest('.dl-hero'),stroking=!!(atHome&&!rest&&!calm&&pat>0&&pat<1);
 // Face the pet, meet its head in screen space, then return to the idle drawing.
 if(atHome){
   const touch=stroking?Math.sin(Math.PI*pat)**2:0;
   const look=stroking && pat>.06 && pat<.94;
   if(atHome.classList.contains('sp-touch')!==look)atHome.classList.toggle('sp-touch',look);
   if(stroking){
     const beat=Math.sin(pat*Math.PI*4);
     tilt=touch*.12;lift=(13+4*beat)*touch;hand=9*touch;
     dx=(homeReach.x-.33*unit)*touch;
     dy=(homeReach.y-.28*unit)*touch;
   }
 }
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
function roomOf(key){
 return Object.hasOwn(rooms,key)?key:({dark:'space',winter:'mountains',volcano:'autumn'})[key]||'sakura';
}
// Local shade, sunlight and atmosphere follow each player's own sky.
const homes={
 sakura:    ['#796199','#ffcab0','petal','#ffd6e3'],
 nature:    ['#3b776d','#ffe296','glow','#fff6a1'],
 mountains: ['#6967a8','#ffca9d','glow','#ffe7b7'],
 aurora:    ['#53519b','#a7fff5','snow','#edffff'],
 autumn:    ['#905477','#ffb76c','petal','#ffad63'],
 sea:       ['#4567a4','#acffff','bubble','#e1ffff'],
 dunes:     ['#956674','#ffe099','glow','#ffe9b6'],
 space:     ['#604fa1','#c4dcff','star','#fefae5'],
 light:     ['#377986','#e0ffbd','bubble','#f0ffff'],
 dojo:      ['#805691','#ffd796','petal','#e5c4ff']
};
function plate(key,folder){
 return 'url("'+G.spirits.art+folder+'/'+rooms[roomOf(key)]+'.png")';
}
function ground(){
 if(root.querySelector('.spirit-hall'))return;
 const hall=document.createElement('div');hall.className='spirit-hall';hall.setAttribute('aria-hidden','true');
 hall.append(document.createElement('div'));root.prepend(hall);
}
function atmosphere(host,key){
 if(host.dataset.light===key)return;
 host.dataset.light=key;
 const [,,mood,spark]=homes[key];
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
   const [shade,sun]=homes[key], wash=c.createLinearGradient(n*.65,n*.10,n*.36,n*.86);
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
 // Peel the room away over the destination. A portrait and a panorama must
 // never be interpolated as if they were the same painting.
 f.oldView=document.createElement('span');
 Object.assign(f.oldView.style,{position:'absolute',inset:'0',backgroundImage:f.image,
   backgroundPosition:f.pos,backgroundSize:f.width,backgroundRepeat:'no-repeat'});
 hall.append(f.oldView);
 animate(f.oldView,[{opacity:1,transform:'translateX(0)'},{opacity:0,transform:'translateX(-12%)'}],565,20);
 f.oldView.style.opacity=0;
 animate(visitor,[{transform:'translateX(100%) scaleX(-1)'},{transform:'translateX(0) scaleX(-1)'}],460,555);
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
 me=roomOf(me);foe=roomOf(foe);
 root.style.setProperty('--room',plate(me,'battle'));
 root.style.setProperty('--opponent',plate(foe,'battle'));
 root.dataset.room=me;root.dataset.rival=foe;
 const hall=root.querySelector('.spirit-hall');
 atmosphere(hall,me);atmosphere(hall.firstElementChild,foe);
 root.classList.add('split-dojo');
}
const px=v=>Math.round(v)+'px';
const homeReach={x:0,y:0};
// Each drawing has its own mirror, bed, chest and cushion centres in source pixels.
// The final value is the ground plane. The hover anchor is shared across rooms.
const terrace={
 sakura:[322,92,330,123,267,122,286,136,148],
 nature:[302,89,325,113,271,119,300,130,141],
 mountains:[308,97,320,125,263,135,331,146,169],
 aurora:[357,92,310,123,358,129,285,141,152],
 autumn:[295,109,348,139,284,135,297,148,161],
 sea:[330,80,270,115,332,125,299,137,152],
 dunes:[285,93,339,119,282,126,356,138,161],
 space:[333,88,326,118,268,131,339,142,167],
 light:[310,92,266,126,319,132,246,146,154],
 dojo:[321,103,267,129,354,128,308,140,156]
};
const portrait={
 sakura:[158,193,165,211,129,210,139,218,226],
 nature:[142,193,166,208,126,212,143,219,226],
 mountains:[148,198,154,215,120,220,161,227,236],
 aurora:[177,190,147,207,176,213,134,219,225],
 autumn:[142,191,174,210,137,206,144,215,221],
 sea:[158,190,127,209,161,216,143,222,230],
 dunes:[133,194,166,208,130,215,174,220,229],
 space:[161,196,160,214,124,222,164,229,235],
 light:[151,194,128,213,156,217,116,221,230],
 dojo:[159,195,131,206,175,207,150,212,220]
};
function layout(L){
 const {$}=L,stage=L.stage(),h=stage.height,w=stage.width;
 const key=roomOf(document.body.dataset.theme);
 L.hero().home.spiritRoom=key;
 ground();
 root.classList.add('spirit-dojo');
 root.dataset.room=key;delete root.dataset.rival;root.classList.remove('split-dojo');
 const phone=matchMedia('(max-aspect-ratio:11/10)').matches;
 const short=matchMedia('(max-width:1099px) and (max-height:560px) and (orientation:landscape)').matches;
 root.style.setProperty('--room',plate(key,phone?'phone':'rooms'));
 atmosphere($('.spirit-hall'),key);
 const pan=$('.dl-pan').getBoundingClientRect();
 const wide=w>=1100||short;
 const W=phone?192:384,H=phone?384:192,view=stage.bottom;
 const scale=Math.max(w/W,(short?h:view)/H), width=W*scale, height=H*scale;
 const origin=short?(h-height)*.60:(view-height)*(phone?.50:.65)-stage.top;
 const [mx,my,bx,by,tx,ty,bedX,bedY,floor]=phone?portrait[key]:terrace[key];
 const [shade,sun]=homes[key];
 const set=(k,val)=>root.style.setProperty(k,px(val));
 // Preserve one camera per aspect ratio. Crop a little at both edges when
 // possible, never past the wall of the outermost cabin.
 const crop=Math.max(0,Math.min((width-w)*.28,(phone?1:key==='aurora'?4:12)*scale));
 document.body.style.setProperty('--sp-head',px(stage.top));
 const at=x=>w-(W-x)*scale+crop;
 set('--sp-width',width);set('--sp-height',height);set('--sp-offset',origin);set('--sp-crop',crop);
 root.style.setProperty('--sp-ink',shade);root.style.setProperty('--sp-sun',sun);
 function prop(sel,x,y,sx,sy,above=Infinity){
  const el=$(sel),bw=Math.max(44,sx*scale),bh=Math.max(44,sy*scale);
  const left=Math.round(Math.min(w-bw-1,at(x)-bw/2)),top=Math.round(Math.min(above-bh,origin+y*scale-bh/2));
  Object.assign(el.style,{left:px(left),top:px(top),width:px(bw),height:px(bh)});
  const label=el.querySelector('.lb');
  const margin=label.offsetWidth*.5+4;
  el.style.setProperty('--label-min',px(margin-left));
  el.style.setProperty('--label-max',px(w-margin-left));
  return {top,left,label,el};
 }
 const chest=prop('.dl-chest',tx,ty,phone?22:31,phone?16:21);
 const bed=prop('.spirit-bed',bx,by,phone?26:41,phone?16:20);
 prop('.dl-mirror',mx,my,phone?19:28,phone?18:26,Math.min(chest.top,bed.top)-3);
 // Translated labels may be wider than the furniture.
 const [first,last]=tx<bx?[chest,bed]:[bed,chest];
 const gap=last.label.getBoundingClientRect().left-first.label.getBoundingClientRect().right;
 if(gap<5)first.el.style.setProperty('--label-max',px(first.el.offsetWidth*.5+gap-5));
 const dressing=root.classList.contains('dress');
 const sleeping=$('.dl-fig')._ink==='miegas'&&!dressing;
 const tiny=dressing&&!wide;
 const available=tiny?Math.max(80,$('.dl-sheet').getBoundingClientRect().top-stage.top):short?h:pan.top-stage.top-10;
 const heroSize=sleeping?(phone?32:42)*scale:Math.min(available*(tiny?.55:phone?.35:.40),w*(phone?.32:.27),scale*(phone?63:76));
 const ph=Math.min(heroSize*.40,scale*30);
 const edge=wide&&root.classList.contains('has-sheet')?$('.dl-sheet').offsetWidth+28:short?pan.right+6:0;
 // Centre in the free playing area, keeping the pet behind the shoulder and
 // enough room to click the nearest chest even when the language changes.
 const margin=phone?crop:Math.min(crop,4*scale);
 const safeRight=at(phone?120:262)-crop+margin-Math.max(22,(phone?11:16)*scale)-ph*.5-5;
 const gapX=heroSize*(phone?.48:.57);
 const lane=phone?.5:Math.max(.26,Math.min(.4,.21*w/view));
 const homeX=Math.max(edge+heroSize*.48,Math.min(w*lane,safeRight-gapX));
 const cx=sleeping?at(bx):tiny?w*.50:homeX;
 const cy=sleeping?origin+by*scale-heroSize*.42:tiny?available*.57:Math.min(available-heroSize*.59,Math.max(available*.55,Math.min(origin+(phone?191:114)*scale,available*.65)));
 set('--kov',heroSize);set('--pw',ph);set('--gy',cy+heroSize*.5);set('--dx',cx-w*.5);
 set('--sp-cx',cx);set('--sp-cy',cy);
 const floats=['owlet','phoenix','bat','jellyfish','clouddragon','dragonling'].includes($('.dl-pet canvas')?.dataset.petPic);
 const friendX=Math.min(w-ph*.6,cx+gapX);
 const groundY=Math.min(available-ph*.55-8,origin+floor*scale-ph*.33);
 const friendY=tiny||floats?cy+heroSize*.25:groundY;
 homeReach.x=friendX-cx;homeReach.y=friendY-cy;
 set('--friend-x',sleeping?at(bedX):friendX);
 set('--friend-y',sleeping?origin+bedY*scale-ph*.25:friendY);
 set('--sp-ground',groundY+ph*.33-cy-heroSize*.5);
 if(root.classList.toggle('sp-sleep',sleeping)!==!!layout.rest && !still.matches){
   root.classList.add('sp-rest-motion');
   clearTimeout(layout.timer);layout.timer=setTimeout(()=>root.classList.remove('sp-rest-motion'),490);
 }
 layout.rest=sleeping;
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
