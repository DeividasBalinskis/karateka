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
    const f=Math.min(1,i/6);return [x+f*Math.cos(a-i*.095),y+f*1.45*Math.sin(a-i*.095)];
 });
 // Quadratic spans through the midpoints of successive control edges.
 const path=[];
 for(let i=0;i<pts.length;i++){
    const m=pts[i],l=pts[i-1]||m,r=pts[i+1]||m;
    for(let j=0;j<=12;j++){
     const v=j/12;path.push(m.map((z,k)=>Math.round(z+(.5*(1-v)**2)*(l[k]-z)+(.5*v*v)*(r[k]-z))));
    }
 }
 for(const [color,off,w] of [['#704259',-2,5],['#be6155',-1,3],['#ed945e',-1,2],['#ffd390',-1,1]]){
    b.fillStyle=color;
    for(const [x,y] of path)b.fillRect(x+off,y+off,w,w);
 }
 out[n]=tile;return tile;
}
function monkeyPaw(right){
 const tile=document.createElement('canvas');tile.width=11;tile.height=10;
 const b=tile.getContext('2d'),cols={i:'#704054',a:'#f6aa60',b:'#ffda96',c:'#ca6758',d:'#fff1be'};
 const rows=['..ii.ii....','.ibbibbi...','ibddbbabi..','ibbbabaaii.','ibbaaaaiabi','iccaaiibabi','icaaabaaaai','.icaaaaaci.','..iccccci..','...iiiii...'];
 rows.forEach((s,y)=>[...s].forEach((k,x)=>{if(cols[k]){b.fillStyle=cols[k];b.fillRect(right?10-x:x,y,1,1)}}));
 return tile;
}
function prepareLayers(s){
 const p=s.parts;
 if(s.k==='K06'){
    // Two painted, diagonal strokes on each side. Split in the transparent
    // gap once so the strokes can follow the sickle at different distances.
    for(const side of ['L','R']){
      const m=p['mark'+side];
      m.trails=[0,1].map(layer=>{
        const tile=document.createElement('canvas');
        tile.width=m.w;tile.height=m.h;
        const g=tile.getContext('2d');g.drawImage(m.image,0,0);
        const map=g.getImageData(0,0,m.w,m.h);
        for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){
          const i=4*(y*m.w+x)+3;
          if(map.data[i]<60||Number(y+(side==='L'?x:m.w-1-x)*.58>44)!==layer)map.data[i]=0;
        }
        g.putImageData(map,0,0);return {...m,image:tile};
      });
    }
 }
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
// Stepped light planes are painted once, in the coordinates of each part.
// A few short marks at the temples follow the head even during a strike.
// Coordinates use the same local 200-unit system as the eyes.
const facets={
 fur:{marks:[[0,0,3],[1,1,3],[3,2,2],[0,3,2],[1,4,2]],heads:{
   K01:[38,92],K02:[38,101],K04:[58,80],K05:[89,102],K07:[57,91],K09:[48,95],
   K12:[59,87],K13:[55,87],K16:[78,93],K17:[58,87],K24:[72,85],K34:[65,87],S06:[61,105]}},
 scales:{marks:[[0,1,2],[1,2,2],[3,0,2],[4,1,2],[4,4,2],[5,5,2]],heads:{
   K11:[73,84],K23:[86,82],K25:[63,88],K26:[41,92],K27:[54,90],K28:[57,98],K32:[62,90]}},
 gleam:{marks:[[0,3,1],[1,2,1],[2,1,3],[4,0,3],[8,1,1]],heads:{
   K06:[87,47],K08:[80,59],K18:[65,9],K19:[40,92],K21:[80,78],K22:[32,81],
   K31:[93,17],K37:[76,43],S02:[70,32],S03:[81,47],S04:[55,83]}}
};
function relief(s,name,q,plate,join){
 const strength=s.settings.detail??.94;
 if(!strength)return;
 const {width:w,height:h,data:d}=plate;
 const body=name==='body',eyes=body?lids[s.k]||[]:[];
 const stepX=Math.max(1,Math.round(s.h/108*w/q.w)),stepY=Math.max(1,Math.round(s.h/108*h/q.h));
 const cols=Math.ceil(w/stepX),rows=Math.ceil(h/stepY);
 const l=new Int16Array(rows*cols).fill(-1),dots=new Set();
 const at=(x,y)=>x>=0&&y>=0&&x<cols&&y<rows?l[y*cols+x]:-1;
 if(body)for(const {marks,heads} of Object.values(facets)){
    if(!heads[s.k])continue;
    const [a,b]=heads[s.k];
    for(const [x,y,n] of marks){
       const i=(Math.round(b*rows/200)+y)*cols+Math.round(a*cols/200)+x;
       for(let j=0;j<n;j++)dots.add(i+j);
    }
 }
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    const i=4*(Math.min(h-1,Math.floor((y+.5)*stepY))*w+Math.min(w-1,Math.floor((x+.5)*stepX)));
    if(d[i+3]>185)l[y*cols+x]=(d[i]+d[i+1]*2+d[i+2])/4;
 }
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    const v=at(x,y);
    if(v<59)continue;
    const X=(x+.5)*200/cols,Y=(y+.5)*200/rows;
    if(eyes.some(([x0,y0,x1,y1])=>X>=x0-4&&X<=x1+4&&Y>=y0-4&&Y<=y1+4))continue;
    // The local key light points right before the fighter is mirrored at home.
    const facing=at(x+1,y-2),foot=at(x-1,y+2),base=at(x-2,y+4);
    const crest=facing<0||at(x,y-1)<0;
    const under=foot<0||at(x-1,y+1)<0;
    const cloth=body&&Y>145;
    let amount=under?-.48:crest?.58:base<0?-.32:at(x+2,y-4)<0?.28:
       foot<v-46&&foot>15?-.19:facing<v-45&&facing>12?.23:0;
    if(!amount&&body)amount=Y>105&&at(x-2,y+7)<0?-.18:at(x+3,y-7)<0?.14:0;
    const dot=y*cols+x;
    if(dots.has(dot)&&!under)amount=v>211?-.28:.69;
    else if(dots.has(dot-cols)&&v<185&&v>68)amount=-.33;
    // Ivory catches light even on the underside of the turned hoof.
    if(s.k==='K22'&&(name==='left'||name==='right')&&v>193)amount=Math.max(amount,.27);
    if(s.k==='S06'&&name==='left'&&v<140&&Y>104&&under)amount=.38;
    if(s.k==='K26'&&v>158&&(Y<50||!body)&&!crest)amount-=.23;
    if(s.k==='K31'&&['left','right'].includes(name)&&v>119&&Y<47)amount+=.22;
    if(cloth&&v>150&&Y<175&&X>77&&X<127){
       if(Y<151||Y>167&&X<98)amount=-.35;
       else if(Math.abs(X+Y-263)<4)amount=.66;
    }
    // Side plane, reflected fill and larger highlights stay fixed in the
    // drawing. A separate world-space light is applied after compositing.
    if(!cloth&&v>80){
      const kx=(X-110)/110,ky=(Y-64)/94;
      const d=(kx-.20)**2+(ky+.18)**2;
      if(body&&Y<137){
        amount+=d>1.0?-.145:d>.72?-.087:d<.22?.139:d<.46?.058:0;
        if(Y>115&&Math.abs(kx)<.66)amount-=.082;
      }else if(!body)amount+=Y<48?.12:Y>143?-.095:0;
    }
    const honey=body&&s.k==='S03'&&Y<135;
    const stripe=honey&&((X<66&&X>49)||(X>134&&X<154))&&Y>=36&&Y<70;
    if(s.k==='K02'&&body&&v>170){
      if(Y>113&&Y<129)amount-=.12;
      if(Y>=39&&Y<46&&X>87&&X<112||Y>45&&Y<51&&X>=111&&X<121)amount=.72;
    }
    // Readable clusters at game scale. Leave the eyes, symbols, and join
    // alone. Local colour travels with the head, guard, wing or paw.
    let plane;
    if(body&&Y<140){
      if(s.k==='K01'){
        if(Y>60&&Y<126&&X<43+Math.max(0,Y-90)*.91&&v<192){
          amount-=.29;plane=[90,33,61];
        }else if(Y>=32&&Y<47&&X>=60&&X<88-(Y-32)*1.45&&v>90)amount+=.41;
        if(Y>102&&Y<121&&X>=79&&X<103&&v>180){plane=[199,103,84];amount=-.32}
      }else if(s.k==='K02'){
        if(v>192&&((X<52+(91-Y)*.4&&Y>46&&Y<89)||(Y>116+Math.min(X,200-X)*.13&&X>40&&X<164))){
          amount-=.22;plane=[106,119,189];
        }
        if(Y<31&&X<65&&v>75&&v<200&&((X+Y>57&&X+Y<67)||(X+Y>75&&X+Y<81))){
          amount=.55;plane=[193,231,245];
        }
      }else if(s.k==='K06'){
        if(X>=76&&X<132&&Y>104+(X-76)*.36&&Y<136&&v>125){amount-=.34;plane=[46,102,77]}
        if(Y>56&&Y<71&&X>=94+(Y-56)*.7&&X<146-(Y-56)*1.9&&v>145){amount=.58;plane=[255,251,205]}
      }else if(v>95&&!dots.has(dot)){
        // A broad lower plane with a broken reflected edge, not stipple.
        const span=X<97?X:196-X;
        if(Y>92&&Y<139&&span<55+(Y-92)*.55&&base>=0)amount-=.098;
        if(Y<85&&X>107&&facing<0&&foot>=0)amount+=.13;
      }
    }else if(name==='left'||name==='right'){
      if(s.k==='K06'){
        const side=name==='left'?X:200-X;
        if(side<108&&v>80){
          if(v<160){amount-=.32;plane=[19,68,80]}
          else if(at(x+(name==='left'?-2:2),y)<121){amount=.63;plane=[255,253,187]}
        }
      }else if(v>76){
        if(Y>126+Math.abs(X-100)*.36&&Y<183)amount-=.21;
        if(X>88&&X<132&&Y>32&&Y<49&&v<188)amount+=.29;
      }
    }
    // The hem has a single fabric fold, with a reflected note of the wearer's
    // colour. Work in belt coordinates so the surface follows each model.
    if(body&&v>150){
      const U=(s.x1-s.x0)/13.6;
      const i=Math.round((q.x+q.w*X/200-s.x0)/U*2), j=Math.round((s.y0-q.y-q.h*Y/200)/U*2);
      if(j>=12&&j<24&&i>=1&&i<=26){
        if(i+j>36&&i<21){amount=-.39;plane=[117,92,139]}
        else if(i+j<28&&i<14){amount=-.31;plane=[94,87,159]}
        else if(i>=15&&i<=21&&j>13&&j<17){amount=.52;plane=[255,240,179]}
      }
    }
    if(body&&Y<137&&v>78){
      if(s.k==='K01'){
        // Dappled honey on the left tuft, ochre along the brow and sideburn.
        if(X>51&&X<78&&Y>41&&Y<65&&v<192&&X+Y>=106&&X+Y<114){amount=.36;plane=[255,170,102]}
        if(Y>70&&Y<122&&X<49&&v<161){
          if(X>33&&X<48&&((Y>=77&&Y<84)||(Y>=94&&Y<100))){plane=[243,157,113];amount=.35}
          else if(X<34&&X+Y<117){plane=[72,29,79];amount=-.44}
        }
        if(X>128&&X<154&&Y>110&&Y<119&&v>199){plane=[255,237,157];amount=.46}
      }else if(s.k==='K02'){
        // Reflect the cold ear crystals in the white patches of the cheeks.
        const side=Math.min(X,201-X);
        if(side<51&&Y>=81&&Y<105&&v>174&&Y+side>121){plane=[123,167,209];amount=-.39}
        if(Y>111&&Y<120&&side>34&&side<54&&v>130){plane=[255,216,190];amount=.48}
        if(Y>=127&&Y<=134&&v>154&&X>77&&X<131){plane=[116,141,209];amount=-.32}
        if(v>217&&Y>41&&Y<61&&X<96&&X+Y>118&&X+Y<130){plane=[163,200,223];amount=-.29}
      }else if(s.k==='K06'){
        // A shield-shaped face. Light across the crown, leaf-green cheek.
        const d=Y-68;
        if(d>0&&Y<116&&X>73&&X<96+d*.5&&v>133){
          const inset=96+d*.5-X;
          if(inset<6){amount=.48;plane=[242,255,170]}
          else{amount=-.4;plane=[40,147,108]}
        }
        if(Y>77&&Y<105&&X>135&&X<144&&v>188){amount=.64;plane=[255,255,202]}
        if(Y>=106&&Y<116&&Math.abs(X-134)<4+(Y-106)*.9&&v>158){amount=-.20;plane=[49,143,84]}
      }
    }
    if((name==='left'||name==='right')&&s.k==='K06'&&v>80){
      const z=name==='left'?X:200-X;
      if(z>8&&z<66+Math.abs(Y-104)*.3&&v>149){
        if(z<37&&Y>54){amount=.74;plane=[255,255,204]}
        else if(Y>73&&Y<144){amount=-.39;plane=[68,152,91]}
      }
    }
    if(!amount&&!stripe)continue;
    const bright=amount>0, cold=v>170;
    const tint=bright?(cold?[255,253,230]:[255,226,194]):(cold?[100,102,161]:[45,38,86]);
    for(let b=y*stepY;b<Math.min(h,(y+1)*stepY);b++)for(let a=x*stepX;a<Math.min(w,(x+1)*stepX);a++){
       const i=(b*w+a)*4;
       // Keep the existing ramp into the moving tail, even in strong light.
       if(d[i+3]<185||join?.[i/4])continue;
       const lum=(d[i]+2*d[i+1]+d[i+2])*.25;
       if(lum<57||Math.abs(v-lum)>37)continue;
       if(stripe&&d[i]-d[i+2]>65&&Math.abs((Y+.48*Math.abs(X-101))%13-6)<3){
          for(let j=0;j<3;j++)d[i+j]=d[i+j]*.44+[177,94,58][j]*.56;
       }else{
          const pigment=plane||(honey&&d[i]-d[i+2]>55&&!bright?[192,87,46]:tint);
          for(let j=0;j<3;j++)d[i+j]+=Math.min(.76,Math.abs(amount)*strength)*(pigment[j]-d[i+j]);
       }
    }
 }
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
 // One species-tinted line. The atmosphere lights the fill, never a second bright outline.
 const ink=mix(tint,[56,46,74],.45);
 const glow=mix(ink,ramp[2],s.k==='K16'?.31:.21);
 const tipInk=mix(mix(ramp[5],[67,50,106],.46),ramp[3],.19);
 // Compute one ramp for the static collar and its animated continuation.
 const tones=s.k==='K37'?shades('22214c e2f5ff a9e5ff 80c9f8 6985e5 5758bc'):s.tones;
 const rgbRows=tones.fill.map((row,i)=>row.map(c=>{
   const base=c.match(/\d+/g).map(Number);
   return mix(base,i<4?ramp[3]:ramp[4],i<4?.19:i<7?.14:.05).map((v,j,all)=>{
     const avg=(all[0]+2*all[1]+all[2])/4;
     return Math.max(0,Math.min(255,Math.round(v+.19*(v-avg))));
   })
 }));
 // Add height at the shoulder of the curl. Leave the existing colour stops on the flick.
 rgbRows.splice(2,0,rgbRows[1].map((c,i)=>mix(c,rgbRows[2][i],.5)));
 const first=rgbRows[0][1];

  for(const [name,q] of Object.entries(s.parts)){
   if(name.startsWith('mark')||name.startsWith('drop'))continue;
   const node=document.createElement('canvas'),img=q.image;
   const w=node.width=img.width,h=node.height=img.height,ctx=node.getContext('2d',{willReadFrequently:true});
   ctx.drawImage(img,0,0);const map=ctx.getImageData(0,0,w,h),d=map.data,src=new Uint8ClampedArray(d);
   // Stray pale speck in the unrotated far blade, in its own local pixels.
   if(s.k==='K06'&&name==='right'){
     for(let y=20;y<25;y++)for(let x=69;x<75;x++){
       const i=(y*w+x)*4;
       if(src[i]>238&&src[i+1]>240&&src[i+2]>188){
         src.set([211,235,129],i);d.set([211,235,129],i);
       }
     }
   }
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
   const join=body?new Uint8Array(w*h):null;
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
       a=mix(a,mix(color,[86,76,108],.24),sun?.72:.69)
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
      // Shared cool bounce below the cheeks, warm light on the upper facets.
      // Keep ink, eyes and the painted belt seam outside the light pass.
      if(body&&Y<24&&lum>117&&lum<250){
        if(!crest&&(down||open(cx-u,cy+2*v)))a=mix(a,[107,102,167],lum>200?.19:.14);
        else if(crest&&Y<16&&X>8)a=mix(a,[255,246,216],.22);
      }
      // Copper side planes on the monkey's fur and honey light on the crest.
      if(s.k==='K16'&&r>b+21){
        const ridge=Y+Math.floor((X+1)/2);
        if(body && Y<17){
          if(ridge===17||ridge===21||crest)a=mix(a,[255,213,147],.39);
          else if(Y>=12||X<13)a=mix(a,[157,79,99],.20);
        }else if(down||X<6)a=mix(a,[152,76,108],.22);
        else if(crest||Y===5)a=mix(a,[255,217,167],.33);
      }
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
      a=mix(a,sunshine?glow:mix(ink,[113,97,145],s.k==='K16'?.34:.14),.87);
    }
    // The light catches the bison's upper hoof, leaving its dark outline intact.
    if(s.k==='K04'&&(name==='left'||name==='right')&&border[j]>limit&&y<h*.54&&lum>45&&lum<165)
      a=mix(a,[151,165,204],y<h*.33?.33:.17);
    if(body&&lum>118){
      const U=(s.x1-s.x0)/13.6,px=q.x+(x+.5)*q.w/w,py=q.y+(y+.5)*q.h/h;
      const up=(s.y0-py)/U,across=(px-s.x0)/U;
      if(up<=3.35&&up>=0&&across>=.27&&across<=13.33){
       join[j]=1;
       const e=across<1.3?13:across>=12.3?-12:0;
       const target=first.map(c=>Math.min(255,Math.max(0,c+e)));
       a=mix(a,target,up<=1.35?1:up<2.35?.83:.44)
      }
    }
    d[i]=a[0];d[i+1]=a[1];d[i+2]=a[2];
   }
   if(body){
     // Use the animation's actual width in source coordinates. A wide base
     // otherwise leaves two dark tabs at the edge of the first moving row.
     const half=Math.max(s.w,s.h)*wispWidth/fit(s.k)/2;
     const center=(s.x0+s.x1)/2,old=(s.x1-s.x0)/2,unit=half/6.8;
     if(old>half+1){
       for(let y=h-1;y>=0;y--){
         const up=s.y0-q.y-(y+.5)*(s.k==='K09'?q.h:s.y0-q.y)/h;
         if(up>unit*(s.k==='K08'?2.65:2.15))break;
         for(let x=0;x<w;x++){
           const off=q.x+(x+.5)*q.w/w-center, dist=Math.abs(off);
           if(dist>old+unit||dist<half-unit*1.35&&up>=0)continue;
           const j=y*w+x;
           join[j]=1;
           if(up<0||dist>=half)d[j*4+3]=0;
           else d.set([...(dist>=half-.30*unit?tipInk:rgbRows[0][off<0?0:2]),255],j*4);
         }
       }
     }
   }
   relief(s,name,q,map,join);
   ctx.putImageData(map,0,0);
   q.image=node;
  }
 const css=a=>'rgb('+a.join(',')+')';
 const fill=rgbRows.map(row=>row.map(css));
 s.tones={fill,ink:css(tipInk)};
}
// The clothing and head keep their own proportions. All 31 spirits share
// one tail tile size and the same vertical travel, independent of ear span.
const wispWidth=.255, tailW=136, tailH=126;
const fit=k=>({K01:.94,K02:.91,K04:.97,K05:.94,K08:.96,K11:.95,K19:.96,
 K22:.96,K32:.91,K30:.93,K25:.97,K34:.97,S02:.96,S03:.929,S06:.97}[k]||1);
const reachZone=()=>innerWidth<=600?.204:.30;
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
   rows.splice(2,0,[0,13]);
   return rows
 }
 function wisp(ctx,s,n,x,y,u){
   const c=s.settings,z=c.tail?wrap(n+c.offset):0;
   const pix=frame(z,c.tip),left=Math.round(x-6.5*u),top=Math.round(y),pen=Math.max(1,Math.round(u*.30));
   const {ink,fill}=s.tones;
   ctx.fillStyle=ink;
   for(let i=0;i<pix.length;i++){
    const [a,b]=pix[i];if(b)ctx.fillRect(left+a*u-pen,top+i*u-pen,u*b+pen*2,u+pen*2);
   }
   for(let i=0;i<pix.length;i++){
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
 const tile=document.createElement('canvas');tile.width=tailW;tile.height=tailH;
 const brush=tile.getContext('2d');
 // Degrees turn the striking surface of each drawing toward local +X.
 // The canvas is mirrored for home and player two only after painting.
 const wrist={
   K01:85,K02:65,K04:-88,K05:85,K06:-74,K07:46,K08:78,K09:60,
   K11:-85,K12:-54,K13:64,K16:-12,K17:-14,K19:76,K22:-90,K23:-48,
   K24:-58,K26:-8,K27:12,K28:79,K31:26,K32:-84,K34:-80,K37:18,S02:32,S06:62
 };
 // Weight of the folded wrist, forward reach and rest spacing, by anatomy.
 // x and y are percentages of each fighter's own height, relative to the belt.
 const palms={
   K01:[11,11,48],K02:[10.5,9,38],K04:[10,9,-38],K05:[9,10,57],
   K06:[27,11,16],K07:[10,10,48],K08:[15,7,60],K09:[9,9,55],
   K11:[8,8,-54],K12:[9,8,-42],K13:[9,8,42],K16:[9,7,16],K17:[9,8,0],
   K19:[11,9,50],K22:[10,9,-38],K23:[10,10,-22],K24:[11,9,-42],
   K26:[9,9,0],K27:[11,8,9],K28:[12,10,47],K31:[8,8,18],
   K32:[8,8,-50],K34:[11,9,-49],K37:[12,10,28],S02:[13,8,24],S06:[10,8,50]
 };
 // Extra lateral clearance and vertical offset per hand, in 1/100 of
 // character height. Leave space under ears, above tails and below quills.
 const air={
   K05:[2,4,9,3],K06:[2,2,2,2],K07:[5,5],K08:[2,3],K09:[0,0,1,1],
   K11:[3,3,2,2],K12:[1.6,4],K13:[2,4,-5,0],K16:[1,4,-2,0],
   K28:[5,5],K31:[2,2,5,5],K32:[3,3,2,2],K34:[2,2],S06:[-2,4,-4,0]
 };
 function draw(ctx,s,x,y,side,time=0,pose={}){
   const {w,h,parts:p,root,settings:c,k}=s,alt=false;
   const {sit=0,nap=0,wind=0,drive=0,guard=0,flinch=0,cheer=0,low=0,pat=0}=pose;
   const rest=sit+nap;
   const n=wrap(Math.floor(time+1e-6)),a=wrap(time)*pi/14,U=h*.01;
   const bob=c.lift*.01*side*sin(a)*(1-.67*sit-.85*nap)*(1-drive);
   const scale=side/Math.max(w,h)*(1-(k==='K21'?.002:0)*Math.max(0,c.wingSize-100))*fit(k);
   const retreat=pose.arena?0:({K05:6,K09:7,K12:4,K13:6,K16:6,K23:4,K26:4,K27:4})[k]||0;
   const left=Math.round(x-w*scale/2-retreat*drive*scale*U),top=Math.round(y+bob-scale*h/2);
   const belt=(s.x0+s.x1)/2;
   ctx.save();ctx.imageSmoothingEnabled=false;
   const item=(t,dx,dy,degrees=0,px=.5,py=.5,size=1,joint=null)=>{
      const ax=Math.round(left+(t.x+dx+t.w*px)*scale),ay=Math.round(top+(t.y+dy+t.h*py)*scale);
      ctx.save();
      const pivot=joint||[ax,ay];
      ctx.translate(pivot[0],pivot[1]);if(degrees)ctx.rotate(degrees*rad);
      const dw=Math.round(t.w*scale*size),dh=Math.round(t.h*scale*size);
      ctx.drawImage(t.image,ax-pivot[0]-Math.round(dw*px),ay-pivot[1]-Math.round(dh*py),dw,dh);
      ctx.restore();
      return pivot
   };
   const delay=a-.16, guards=[];
   const rear=c.swing*U;
   if(k==='K16')item({...p.rear,image:monkeyTail(p.rear,n)},7,7,nap*50,nap?.97:.5,nap?(s.root-p.rear.y-7)/p.rear.h:.5);
   else if(p.rear)item(p.rear,({K20:12,K03:11,K17:11,K07:17,K13:17,K12:13,K16:6,K24:8,S06:7}[k]||0),0,(k==='K13'?.48:1)*rear*50/p.rear.w*sin(delay-.53)+nap*49,.97,(s.root-p.rear.y-7)/p.rear.h);
   if(p.fan)item(p.fan,-14,0,-rear*50/p.fan.w*sin(delay-.53),.03,.39);
   if(p.foam&&!nap){
     // The actual bubble is centred at (28,28) inside an 87 x 93 cel.
     // Start just behind the bell, then break into a few glints at the apex.
     const q=p.foam, cycle=wrap(time+5)/28;
     const transform=ctx.getTransform();
     for(let j=0;j<2;j++){
       const f=(cycle+j*.53)%1,px=28/87,py=28/93;
       const dx=U*(-j*7+2.7*sin(f*6+j)),dy=U*(12-17*f);
       const cy=transform.b*(left+(q.x+q.w*px+dx)*scale)+transform.d*(top+(q.y+q.h*py+dy)*scale)+transform.f;
       const power=(1-nap)*Math.min(1,f*9,Math.max(0,(cy-6*U*scale-2)/(3*U*scale)));
       if(!power)continue;
       ctx.save();ctx.globalAlpha*=power;
       if(f<.78)item(q,dx,dy,0,px,py,(j?.47:.79)*(.61+f*.67));
       else{
          const k=(f-.78)/.22;
          ctx.globalAlpha*=1-k;ctx.fillStyle='#fffbec';
          for(let n=0;n<6;n++){
            const angle=n*pi/3,r=U*(3+6*k)*(j?.61:1);
            const sx=Math.round(left+(q.x+q.w*px+dx+r*Math.cos(angle))*scale);
            const sy=Math.round(top+(q.y+q.h*py+dy+r*sin(angle))*scale);
            const row=transform.b*sx+transform.d*sy+transform.f;
            if(row>=3&&row<ctx.canvas.height-3)
              ctx.fillRect(sx,sy,Math.max(1,Math.round(U*scale)),Math.max(1,Math.round(U*scale)));
          }
       }
       ctx.restore();
     }
   }

   for(const r of [0,1]){
    let sign=r?1:-1,l=r?'R':'L',wing=p['wing'+l];
    if(!wing)continue;
    const wh=a-c.wingLag*rad;
    let [base,spread,tilt]=({K11:[-14.5,r?17:10,1],K25:[-5,7.5,1],K30:[-6.1,r?11:8,1],K18:[-2.5,2,1],K21:[-3,alt?5:4,1],K32:[-15.3,r?19:16,1],S03:[alt?-10:s.id==='S03-honey'?-9:-6,alt?13.5:s.id==='S03-honey'?11:3.3,1],S04:[-8,8,1]})[k]||[0,0,1];
    let wx=sign*(spread+c.wingGap-(({K11:[3,2],K32:[2,1.1],K25:[5.5,3.8],K21:[3,3],K30:[2,1.3],K18:[3.5,4],S03:[0,1.3],S04:[3.5,3]})[k]?.[r]||0))*U,wy=U*(base-c.raise+c.wings*sin(wh)),ang=c.angle*sign*tilt*sin(wh-.42);
    // Wing-only fighters sweep with the whole wing. Dragons with forepaws
    // counterbalance their strike with the wings and fold them when resting.
    const wingOnly=!p.right, open=wingOnly?1:.5;
    const spreadPose=guard*.5+cheer*.64+flinch*.28;
    const fold=sit*(k==='S03'?1:wingOnly?.72:.58);
    const sweep=({K18:145,K21:136,K25:151,S03:133,S04:171})[k]||0;
    const relax=({K18:62,K21:58,K25:57,S03:62,S04:41,K11:32,K32:29,K26:24})[k]||38;
    const stress=1-rest*.81-drive*.89;

    ang=ang*stress+sign*(relax*fold-35*spreadPose-14*wind+10*flinch)
       +(wingOnly?(r?23*pat+28*drive:(sweep+(pose.arc||0))*drive):sign*drive*18);
    wx+=sign*U*(-fold*3+spreadPose*1.6-open*wind*4-(r?1:3)*drive-guard*6);
    wy+=U*(-c.wings*sin(wh)*(1-stress)+4*fold-spreadPose*10-wind*4+low*8);
    if(wingOnly&&k!=='S03'){
      wx+=sign*U*(2.5+.95*cos(wh))*(c.reach??1)*(1-nap)*(1-guard)*(1-drive);
    }
    if(wingOnly&&r){
      wx+=U*pat*4;
      wy+=U*pat*(pose.y||0);
      // Fold the guard down against the far shoulder, out of the attack arc.
      wx+=(belt-wing.x-wing.w*.1-5*U-wx)*drive;
      wy+=(s.y0-wing.y-wing.h*.6-7*U-wy)*drive;
      ang+=(73-ang)*drive;
    }
    if(wingOnly&&r&&flinch){
      wx-=(k==='S03'?14:8)*U*flinch;
      wy+=U*10*flinch;
      ang+=46*flinch;
    }
    if(wingOnly&&!r&&drive){
      // Strike with the back wing. Its root crosses under the chin before the tip opens.
      const trim=k==='S03'?8:k==='K21'?5:k==='K25'&&pose.arc<0?4:0;
      const reach=Math.min(pose.arena?68:40,pose.targetX)-trim;
      wx+=(w*.5+U*reach-wing.w*1.50-wing.x-wx)*drive;
      wy+=(h*.5+U*(pose.targetY+(k==='S03'?4:0))-wing.h*.53-wing.y-wy)*drive+U*9*sin(pi*drive);
    }
    // Fold from the wing root toward the back. Do not let a wing drift
    // above the pillow or sit across the striking hand at contact.
    const tuck=nap||(!wingOnly&&r?drive:0);
    if(tuck){
      wx+=((belt-wing.x-wing.w*(r?.1:.9))+sign*U*5-wx)*tuck;
      wy+=(s.y0-wing.y-wing.h*.6-U*11-wy)*tuck;
      ang+=(sign*(wingOnly?44:23)-ang)*tuck;
    }
    if(wingOnly&&guard){
      wx+=(belt-wing.x-wing.w*(r?.1:.9)+U*(r?21:-9)-wx)*guard;
      wy+=(s.y0-wing.y-wing.h*.6-U*(r?15:11)-wy)*guard;
      ang+=((r?-37:28)-ang)*guard;
    }
    if(k==='K26'){
      wx+=sign*2.3*U;wy-=c.wings*.55*sin(wh)*U;
      const xp=r?(alt?337:339):(alt?133:140),yp=r?178:181;
      item(wing,wx,wy,ang*.83,(xp-wing.x)/wing.w,(yp-wing.y)/wing.h,c.wingSize/100);
    }else{
      const size=['K11','K32','K30'].includes(k)?.93:k==='S03'?(s.id==='S03-honey'?1.46:alt?1:1.34) :1;
      // Raise the leading wing across the breast to parry.
      const show=wingOnly&&(guard>.42||(!r&&drive>.15));
      const paint=()=>{
        const pivot=item(wing,wx,wy,ang,r?.1:.9,.6,size*c.wingSize/100);
        if(p['mark'+l]&&!guard&&!nap)item(p['mark'+l],wx+sign*U*1.1,wy+(drive||wind||sit?0:ang*sign*.8)-U*.9,ang,.5,.5,1,drive||wind||sit?pivot:null);
      };
      if(show)guards.push(paint);else paint();
    }
   }

   const x0=left+Math.round(p.body.x*scale),y0=top+Math.round(p.body.y*scale);
   const base=top+Math.round(s.y0*scale);
   const bw=Math.round(p.body.w*scale),bh=Math.round(p.body.h*scale);
   const p1=x0+Math.round((s.x0-p.body.x)*bw/p.body.w),p2=x0+Math.round((s.x1-p.body.x)*bw/p.body.w);
   brush.clearRect(0,0,tile.width,tile.height);wisp(brush,s,n,68,3,10);
   // Do not resize a tail to match an unusually narrow or wide jacket.
   // The top three solid rows meet the hem, aligned at the belt midpoint.
   const tw=Math.round(side*wispWidth),th=Math.round(tile.height*tw/tile.width);
   // Report the painted joint, including the integer pixel snapping used by
   // the belt. Motion (lift, jab and recoil) must survive the change of rig.
   pose.pin=[Math.round((p1+p2-tw)/2)+tw*.5+retreat*drive*scale*U,base-bob];
   ctx.drawImage(tile,Math.round((p1+p2-tw)/2),base-Math.max(1,Math.round(4*tw/tailW)),tw,th);
   ctx.drawImage(pose.rest?closedEyes(s):p.body.image,x0,y0,bw,k==='K09'?bh:base-y0);
   for(const paint of guards)paint();
   // Local +X always points at the rival. The back hand crosses in front of the guard.
   for(const r of drive||wind?[1,0]:[0,1]){
    let sign=r?1:-1,l=r?'R':'L',hand=p[r?'right':'left'];if(!hand)continue;
    const ha=a-(c.delay+(r?0:c.lead))*rad;
    const [rise,gap,amount,size]=({
      K11:[-13.7,0,1,1.16],K32:[-14.2,0,1,1.16],K09:[.6,0,.58,.88],
      K23:[-.2,.6,.87,1],K06:[1,1,1,1],K02:[r?11:0,3,.83,1],
      K34:[1.2,6,.78,.96],K24:[-.2,1,.62,.94],S06:[1,0,.8,.93],
      K03:[0,1.2,.73,1],K16:[-.8,0,.68,.94],K20:[r?-3.6:-2.6,r?6:3,.51,.91],
      K13:[0,0,.7,.92],K12:[0,.2,.77,1],K07:[0,0,.9,.95],K31:[1,0,.55,.92],
      K08:[1,1,.8,1],K27:[3.2,1,.75,.97],K28:[2,1.3,.7,.98],K19:[1,0,.72,1],K22:[.4,0,.6,1],K05:[r?0:1.75,r?1:.8,.56,.91],K01:[1,1,.83,1],K17:[r?0:-.5,.5,.5,.92],K26:[.6,0,.9,1]
    })[k]||[0,.65,1,1];
    // Each silhouette needs clear air between a resting hand and the gi.
    // These are fractions of body height, applied before contact and sleep targets.
    const spacing=({
      K01:[2,3],K02:[1,1],K04:[3,4],K05:[3.5,2],K06:[-2,-3],K07:[2,3],
      K08:[1,1],K09:[3,3],K11:[-2,-1],K12:[3,4],K13:[3,2],K16:[0,2],
      K17:[2,2],K19:[1,2],K22:[3,3],K23:[1,1],K24:[1,3],K26:[3,3],
      K27:[3,3],K28:[3,3],K31:[2,2],K32:[-2,-2],K34:[-3,-3],K37:[2,2],
      S02:[1,1],S06:[4,3]
    })[k]?.[r]??2;
    const space=air[k], reach=c.reach??1;
    const free=space?.[r]??4, offset=space?.[r+2]??0;
    const amp=(r?c.right:c.left)*U*amount;
    const arc=(k==='K09'||(!r&&p.rear))?.20:.58;
    // Ease toward the belt for close inspection without pushing through the tail.
    const tuckIn=(k==='K09'?3:5)*Math.max(0,1-reach);
    let dx=sign*((gap+c.gap+spacing+free*reach-tuckIn)*U+amp*(.31+arc*reach)*cos(ha));
    let dy=(rise-c.arms+offset*reach)*U+amp*((1.30+.24*reach)*sin(ha)-.38*sin(a));
    if(k==='K09')dx-=r?3:2;
    const [apart,height,turn]=palms[k];
    const center=hand.x+hand.w*.5, level=hand.y+hand.h*.5;
    let ang=amp ? sign*2.8*cos(ha-.35)*(1-drive)*(1-nap)*(1-guard) : 0;
    function toward(weight,X,Y,theta){
      if(!weight)return;
      dx+=(belt+X*U-center-dx)*weight;
      dy+=(s.y0+Y*U-level-dy)*weight;
      ang+=(theta-ang)*weight;
    }
    const blade=k==='K06';
    // In meditation the palms turn up but stay airborne. Keep the two
    // phases and each drawing's clearance instead of collapsing at the belt.
    const restful=(center-belt+dx)/U;
    const floor=blade?31:k==='K09'?18:23;
    const openPalm=Math.max(floor,Math.abs(restful)*.89);
    const spread=apart+(openPalm-apart)*Math.min(reach,1);
    const tailLift=!r?({K12:6,K13:7,K16:8,K17:5,S06:6})[k]||0:0;
    toward(sit,sign*(spread+.48*cos(ha)),-height+offset*.55-tailLift+amount*2.35*sin(ha),sign*turn*.78);
    toward(nap,sign*apart*.91-2,blade?-5:-height-4+sin(a)*.4,sign*turn*.6);
    if(r){
      if(blade){
        toward(wind,33,-11,11);
        toward(drive,27,-1,30);
      }else{
        toward(wind,18,-20,turn*.38);
        toward(drive,15,k==='K12'||k==='K13'?-11:-22,turn*.7);
      }
      toward(pat,blade?33:30,pose.y-11,wrist[k]*.5);
    }else{
      if(blade){
        // The sickle goes over the brow. Keep the elbow tucked and let the
        // sharpened tip arrive first. The wrist opens later on the way back.
        const ready=pose.chamber||0,high=sin(pi*drive);
        // The training canvas is tighter above the tip and ahead of the wrist.
        // Leave the battle target and contact timing alone.
        const endX=Math.min(pose.arena?65:44,pose.targetX-(pose.arena?7:9))+(w*.5-belt)/U;
        const endY=pose.targetY+(h*.5-s.y0)/U-15;
        toward(ready,-33,-48,32);
        if(drive){
          toward(drive,endX,endY,117+pose.arc*.52);
          dy-=U*high*((pose.arena?39:36)+endY*.45);
          dx+=U*high*(pose.recovery?2:6);
          ang+=high*(pose.recovery?6:15);
        }
      }else{
        toward(pose.chamber,-25,-6,-turn*.55);
        if(drive){
          const target=Math.min(pose.arena?68:k==='K23'?38:46,pose.targetX)+retreat;
          toward(drive,target+(w*.5-belt)/U,pose.targetY+(h*.5-s.y0)/U,(k==='K23'?-125:wrist[k])+pose.arc);
          dy+=11*sin(pi*drive)*U;
        }
      }
      toward(pat,-22,-9,-turn*.5);
    }
    // A staggered guard leaves the eyes and muzzle visible.
    toward(guard,r?(blade?27:23):(blade?-25:1),r?-24:-10,r?turn*.55:-turn);
    toward(flinch,sign*(blade?32:27),-5,sign*(blade?10:29));
    toward(cheer,sign*(blade?31:30),-36,-sign*(blade?57:33));
    toward(low,sign*(blade?22:14),1,sign*17);
    // The rear blade passes behind the feelers, never through an eye.
    const overhead=blade&&!r&&pose.chamber;
    if(overhead){ctx.save();ctx.globalCompositeOperation='destination-over'}
    const pivot=item(hand,dx,dy,ang,.5,.5,(k==='K09'?size*.88:size)*(c.paw??100)/100);
    const mark=p['mark'+l];
    if(mark?.trails&&!(rest||guard||cheer||pat||low)){
      const pull=pose.chamber||0;
      for(const [j,stroke] of mark.trails.entries()){
        const sweep=drive*(1-drive)*4;
        const lag=(j?1.3:2.6)*(pose.recovery?-1:1);
        const theta=ang*(1-.38*pull)-sweep*lag*2;
        const x=dx+U*(sign*.44*sin(ha-j*.72)+(!r?pull*5-sweep*lag:0));
        const y=dy+U*((r?2:8)*pull+(.56+j*.32)*sin(ha-j*.74));
        item(stroke,x,y,theta,.5,.5,1-.16*pull,pivot);
      }
    }else if(!blade&&mark&&!(rest||guard||drive||wind||cheer||pat))item(mark,dx,dy-amp*.12*sin(ha-.7),ang,.5,.5,1,pivot);
    if(overhead)ctx.restore();
    if(p['drop'+l])item(p['drop'+l],dx,dy+amp*.15*cos(ha)+U*.67,ang,.5,.5,1,pivot);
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
// The last frame stays in place during the new art request. A swap can be
// superseded without carrying the previous pose, hit marker or a pending timer.
function keepFrame(old,cv){
 if(!old||!cv||!old.width||!old.height)return;
 cv.width=old.width;cv.height=old.height;
 cv.getContext('2d').drawImage(old,0,0);
 cv.style.translate=old.style.translate;
 cv._tx=old._tx;cv._ty=old._ty;
}
function arrival(host){
 host.querySelector('.sp-puff')?.remove();
 const p=document.createElement('span');p.className='sp-puff';p.setAttribute('aria-hidden','true');
 for(let i=0;i<8;i++){
   const angle=i*Math.PI/4+.21,bit=document.createElement('i');
   bit.style.setProperty('--x',Math.round(Math.cos(angle)*245)+'%');
   bit.style.setProperty('--y',Math.round(Math.sin(angle)*175-62)+'%');
   bit.style.setProperty('--lag',(i%3)*15+'ms');
   p.append(bit);
 }
 host.append(p);
 setTimeout(()=>p.remove(),400);
}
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
// A burst in the local pixel grid, emitted only on confirmed contact.
function burst(c,n,x,y,time,crit,calm){
 const t=calm?.35:Math.min(1,time/245), u=Math.max(1,Math.round(n/138));
 if(t>=1)return;
 c.save();
 c.translate(Math.round(x),Math.round(y));
 c.globalAlpha=1-t*t;
 for(let j=0;j<(crit?11:7);j++){
   const h=j*2.4,r=(1-(1-t)**3)*(5+j%4*2)*u;
   const X=Math.round(Math.cos(h)*r/u)*u,Y=Math.round(Math.sin(h)*r/u+3*t*t)*u;
   c.fillStyle=j%3===0?'#fff5ce':crit?'#ff9b71':'#ffce86';
   c.fillRect(X,Y,u*(1+j%2),u);
   if(!(j%3)){c.fillRect(X-u,Y,3*u,u);c.fillRect(X,Y-u,u,3*u)}
 }
 c.restore();
}
function hero(cv,t,st,want,shift,shield,splash,zzz){
 const id=ids[cv.dataset.ink];
 if(!id)return false;
 const rig=ready.get(id);
 if(rig===false)return false;
 if(!rig){prepare(id);return true}
 const calm=!cv._studio&&still.matches, unit=cv._w;
 cv.dataset.spirit=id;
 const n=Math.max(150,Math.min(640,want));
 if(cv.width!==n||cv.height!==n){cv.width=n;cv.height=n}
 const c=cv.getContext('2d');c.clearRect(0,0,n,n);
 const source=rig.list[0];
 const s=cv._studio?{...source,settings:{...source.settings,...cv._studio}}:source, inBattle=!!cv.closest('.gl-f');
 const facing=cv.closest('.gl-f.op')?-1:1;
 const rest=st==='miegas', seated=st==='meditacija'||st==='sit';
 const atHome=cv.closest('.dl-hero'), pat=cv._spiritPat && clamp((t-cv._spiritPat)/1050);
 if(pat===1||rest||cv._act)cv._spiritPat=0;
 const stroking=!!(atHome&&cv._spiritPat&&!calm&&pat>0&&pat<1);
 const touch=stroking?Math.sin(Math.PI*pat)**2:0;
 if(atHome)atHome.classList.toggle('sp-touch',stroking&&pat>.06&&pat<.94);
 if(rest&&cv._act)cv._act=null;
 const train=st==='treniruote'&&!calm&&!stroking&&!root.classList.contains('in-mini');
 const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
 let a=cv._act,dx=0,dy=0,tilt=0,block=false;
 if(a&&t-a.t0>=a.up+a.wait+a.go+a.hold+a.back)a=cv._act=null;
 if(!a&&train&&t%2200<940){
   const n=['punch','yoko','mawashi','sweep'][Math.floor(t/2200)%4];
   a={n,strike:true,t0:t-t%2200,up:180,wait:60,go:150,hold:150,back:400};
 }
 let mode=rest?2:seated?1:0;
 let r=cv._spiritRest;
 if(!r||r.actor!==id){
   r=cv._spiritRest={actor:id,mode,sit:+seated,nap:+rest,start:t-500,oldSit:+seated,oldNap:+rest};
   if(atHome){
     const prev=atHome._spirit;
     if(prev){
        r.last=prev.last;r.clock=prev.clock;
        if(prev.actor!==id&&!calm&&!root.classList.contains('in-game'))arrival(atHome);
     }
     atHome._spirit=r;
   }
 }
 if(r.mode!==mode){
   r.oldSit=r.sit;r.oldNap=r.nap;r.mode=mode;r.start=t;
 }
 const blend=calm?1:ease((t-r.start)/440);
 r.sit=r.oldSit+(+seated-r.oldSit)*blend;
 r.nap=r.oldNap+(+rest-r.oldNap)*blend;
 const sit=r.sit*(1-touch), nap=r.nap;
 const seconds=(t%2800)/100;
 // Integrate the slower rest rhythm so the tail continues from its current cel.
 if(r.clock==null||t<r.last||t-r.last>500)r.clock=seconds;
 else r.clock=(r.clock+(t-r.last)*(1-.56*sit-.82*nap)/100)%28;
 r.last=t;
 const pose={arena:inBattle,sit,nap,pat:touch,y:13+4*Math.sin((pat||0)*Math.PI*4),rest:sit+nap>.46};
 const size=n*(inBattle ? (innerWidth<=600 ? .436 : .588) : .84);
 let centre=.49+(inBattle?.045:.015*nap);
 if(inBattle){
   const host=cv.closest('.gl-f'), zoom=size/n*fit(id)/Math.max(s.w,s.h);
   const pin=innerWidth<=600?.758:.819;
   // The front seam is measured on the same painted belt used for the
   // hover height, independent of how much canvas the wings or tail use.
   cv._spContact=Math.max(.035,Math.min(.15,(s.x1-s.w*.5)*zoom));
   if(host.closest('.g-kova'))centre=pin-(s.y0-s.h/2)*zoom-size/n*wispWidth*(tailH-4)/tailW-.041;
   cv._spCentre=centre;
   if(host._pin!==pin || host._pinId!==id){
     host._pin=pin;host._pinId=id;
     host.style.setProperty('--sp-pin',100*pin+'%');
     host.style.setProperty('--sp-foot',100*(.5+facing*(s.x0+s.x1-s.w)*.5*zoom)+'%');
   }
 }
 if(a){
   const elapsed=Math.max(0,t-a.t0),contact=a.up+a.wait+a.go;
   const returning=clamp((elapsed-contact-a.hold)/Math.max(1,a.back));
   const release=1-ease(returning);
   const v=ease(elapsed/Math.max(1,contact))*release;
   if(sit){pose.sit=sit*(1-v);pose.rest=pose.sit>.46}
   if(a.strike){
     // Anticipation, an accelerating arc, a steady impact and a longer recovery.
     const start=Math.min(a.up+a.wait,Math.max(a.up,contact-150));
     const extension=ease((elapsed-start)/Math.max(1,contact-start));
     const drive=extension*release,wind=ease(elapsed/Math.max(1,a.up))*(1-extension);
     const [pitch,rise,angle,goal,bow]=({
       mawashi:[-.10,-.071,-20,.34,10],sweep:[.145,.052,18,.76,-10],
       yoko:[.046,.015,8,.64,6]})[a.n]||[.063,0,0,.52,-8];
     const approach=ease(elapsed/Math.max(1,contact)) * release;
     dx=(a.x0||0)*(1-approach)*(1-returning)+(a.step||0)*approach;
     dy=rise*unit*drive;
     tilt=pitch*drive-.082*wind;
     const S=size/n*fit(id)*s.h/Math.max(s.w,s.h);
     const tx=inBattle?reachZone()/S:.45;
     const ty=inBattle?(goal-centre-rise)/S:(goal-.52)*.95;
     pose.targetX=(tx*Math.cos(pitch)+ty*Math.sin(pitch))*100;
     pose.targetY=(ty*Math.cos(pitch)-tx*Math.sin(pitch))*100+bow*Math.sin(Math.PI*drive);
     Object.assign(pose,{wind,drive,recovery:returning,arc:angle,chamber:ease(elapsed/Math.max(1,a.up))*release});
   }else if(a.n==='win'){dy=-unit*.068*v;pose.cheer=v}
   else if(a.n==='hit'){
     const impact=ease(elapsed/55)*(1-ease((elapsed-78)/295));
     tilt=-.21*impact;dx=-facing*unit*.068*impact;dy=-unit*.016*impact;pose.flinch=impact
   }
   else if(a.n==='lose'){tilt=-.27*v;dy=unit*.06*v;pose.low=v;pose.rest=v>.6}
   else if(a.n==='dodge'){tilt=-.24*v;dx=-facing*unit*.096*v;dy=-unit*.06*v;pose.guard=v*.8}
   else if(a.n==='block'){block=true;pose.guard=v;tilt=-.056*v}
 }
 if(stroking){
    tilt=touch*.12;dx=(homeReach.x-.33*unit)*touch;dy=(homeReach.y-.28*unit)*touch;
 }
 if(calm)dx=dy=tilt=0;
 const moving=!!dx;
 c.save();c.imageSmoothingEnabled=false;
 const breath=Math.sin(t*Math.PI/2150);
 const liftTail=({K13:.018,K12:.015,K24:.015,K16:.022,S06:.015})[id]||0;
 c.translate(n*.50,n*(centre-liftTail*nap+(calm?0:nap*.008*breath)));
 c.rotate(tilt*(id==='K31'?.48:id==='S03'?.66:1)-nap*(s.parts.rear?.99:1.28)+sit*.025);
 rig.draw(c,s,0,0,size,calm?0:cv._studio?(t*(1-.56*sit-.82*nap)/100)%28:r.clock,pose);
 c.restore();
 if((atHome||cv._studio)&&pose.pin){
   const gain=(1-nap)*(1-touch)*unit;
   const flipped=cv._studio||(!atHome.classList.contains('sp-touch')&&!root.querySelector('.dl-mini[data-g="treniruote"]'));
   dx+=(flipped?1:-1)*pose.pin[0]/n*gain;
   dy+=(.18-pose.pin[1]/n)*gain;
 }
 shift(cv,dx,moving?'3':'',dy);
 light(c,n,cv);
 if(nap>.85)zzz(c,n,.79,.25,calm?0:t,1.3);
 if(block&&pose.guard>.25)shield(c,n,n*.72,n*.51,120,400,.8);
 const m=cv._mark;
 if(m&&t-m.t0>=m.ms)cv._mark=null;
 else if(m){
   const z=m.at||zones[m.z]||zones.krutine;
   if(m.k==='block')shield(c,n,z[0]*n,z[1]*n,t-m.t0,m.ms,1);
   else if(m.k==='hit'||m.k==='crit')burst(c,n,(z[0]-facing*dx/(unit||1))*n,(z[1]-dy/(unit||1))*n,t-m.t0,m.k==='crit',calm);
   else splash(c,n,z[0]*n,z[1]*n,t-m.t0,1,3)
 }
 cv._fade=0;
 return true
}
function roomOf(key){
 return Object.hasOwn(rooms,key)?key:({dark:'dojo',space:'dojo',winter:'mountains',aurora:'mountains',volcano:'autumn',dunes:'sea'})[key]||'sakura';
}
// Local shade, sunlight and atmosphere follow each player's own sky.
const sceneLight={
  1:['#754c97','#ffcc9b',.85],3:['#476ba6','#ffeecc',.72],5:['#92606d','#ffdc82',.77],
  6:['#4765ad','#fff6c1',.70],10:['#5358a2','#ffbc9b',.64],
  11:['#5c6999','#ffd69b',.93],12:['#7162a6','#ffe3aa',.86],13:['#864fa3','#ffbc86',.91],
  14:['#3263ad','#b5fff0',.83],15:['#855698','#ffc280',.81],16:['#804e8b','#ffe39b',.81],
  17:['#414aa8','#95ffef',.62],18:['#515aa2','#ffdfbb',.82],19:['#6746b0','#ffb47c',.82],
  20:['#604696','#ffb994',.89]
};
const homes={
 lighthouse:[...sceneLight[11].slice(0,2),'glow','#fff2c7'],
 mist:[...sceneLight[12].slice(0,2),'glow','#fdffca'],
 sundial:[...sceneLight[13].slice(0,2),'star','#fff6cf'],
 starwell:[...sceneLight[14].slice(0,2),'glow','#9dffff'],
 maple:[...sceneLight[15].slice(0,2),'petal','#ff9263'],
 thyme:[...sceneLight[16].slice(0,2),'glow','#fffaaf'],
 northern:[...sceneLight[17].slice(0,2),'snow','#ecfaff'],
 raingate:[...sceneLight[18].slice(0,2),'glow','#fffbd6'],
 spore:[...sceneLight[19].slice(0,2),'star','#ffe9b7'],
 cinder:[...sceneLight[20].slice(0,2),'glow','#ffcf9b'],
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
function landscape(key,view){
 return G.spirits.art+(view==='battle'?'scenic/':'')+view+'/'+rooms[roomOf(key)]+'.png'+(view==='battle'?'?v=51':'');
}
function plate(key,folder){
 return 'url("'+landscape(key,folder)+'")';
}
function airAndWater(host,key,view){
 const file=rooms[roomOf(key)];
 if(file)A.weather?.mount(host,landscape(key,view),parseInt(file,10),view);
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
  mote.style.cssText='left:calc(var(--open-air,100%) * '+((8+i*29%88)/100)+');top:'+top+'%;--span:'+(7+i*13%9)+'s;animation-delay:-'+(i*5.73)+'s';
  host.append(mote);
 }
}
// Light is painted over opaque pixels only. The ink remains dark. The card,
// moving spirit and pet use the same local light, including the visiting side.

const lamps=new WeakMap();
function light(c,n,cv){
 const key=roomOf(cv.closest('.gl-f.op')?root.dataset.rival:root.dataset.room);
 const id=cv.dataset.spirit||cv.dataset.petPic;
 const loc=+(cv.closest('.gl-f.op')?root.dataset.guestLight:root.dataset.localLight)||0;
 const setInk=(loc===11||loc===20)&&!!cv.dataset.petPic&&!cv.closest('.gl-f');
 let lamp=lamps.get(c);
 if(!lamp||lamp.loc!==loc||lamp.key!==key||lamp.n!==n||lamp.id!==id||lamp.setInk!==setInk){
   // Coordinates are local. At home the canvas reflects the sprite about X.
   const [shade,sun]=sceneLight[loc]||homes[key], keyX=sceneLight[loc]?.[2]??({sakura:.87,nature:.46,mountains:.67,aurora:.73,
     autumn:.91,sea:.8,dunes:.33,space:.66,light:.59,dojo:.88})[key]??.7;
   const wash=c.createLinearGradient(n*keyX,n*.13,n*(1-keyX*.85),n*.9);
   const night=loc?[10,14,17,19,20].includes(loc):key==='space'||key==='dojo',ice=loc===17||key==='aurora';
   const bat=night&&(id==='bat'||id==='S04');
   // These two decks silhouette a hovering pet against the sunlit cliffs.
   const darkFriend=night&&setInk&&id==='bat';
   const warm=['K13','K16','K07','K32','K05','K21'].includes(id);
   const pale=['K02','K31','K11','K18','K09','jellyfish','owlet'].includes(id);
   const foliage=(key==='nature'||key==='light')&&['K06','K08','K25'].includes(id);
   // Strongest on the crown and underside. The eyes and belt keep their ink.
   wash.addColorStop(0,sun+(night?'37':'2e'));
   wash.addColorStop(.38,sun+'0d');
   wash.addColorStop(.58,shade+(night?'16':'10'));
   wash.addColorStop(1,shade+(night||warm?'3b':'34'));
   // A narrow band of reflected sky at the top and a cool occlusion shade
   // just inside the lower contour. Both follow the actual animated silhouette.
   const mask=document.createElement('canvas');
   mask.width=mask.height=n;
   const edge=mask.getContext('2d');
   const deep=ice||pale?'#473c80':foliage?'#29354c':night?'#242049':'#36264d';
   const pen=Math.max(1,Math.round(n*(cv.dataset.petPic ? (bat ? .019 : .012) : .007)));
   const rim=edge.createLinearGradient(0,.1*n,0,.92*n);
   rim.addColorStop(0,sun+(darkFriend?'67':setInk?'14':bat?'52':night?'38':'32'));
   rim.addColorStop(.48,darkFriend?'#e4d7f75a':setInk?'#2a234137':bat?'#d8c6f03a':sun+(night?'20':'18'));
   rim.addColorStop(1,shade+'25');
   lamp={loc,key,n,id,setInk,wash,edge,pen,rim,dx:keyX<.5?-pen:pen,shadow:setInk?'#2317358a':bat?'#b9a2dd42':deep+(foliage||pale?'52':night?'49':'3e')};
   lamps.set(c,lamp);
 }
 const {wash,edge,pen,rim,dx,shadow}=lamp;
 c.save();c.globalCompositeOperation='source-atop';c.fillStyle=wash;c.fillRect(0,0,n,n);
 // Draw into a detached buffer. No pixel readback, exterior stroke or blur.
 function contour(dx,dy,paint){
   edge.globalCompositeOperation='copy';edge.drawImage(cv,0,0);
   edge.globalCompositeOperation='destination-out';edge.drawImage(cv,dx,dy);
   edge.globalCompositeOperation='source-in';edge.fillStyle=paint;edge.fillRect(0,0,n,n);
   c.drawImage(edge.canvas,0,0);
 }
 contour(-dx,pen,rim);
 contour(dx,-pen,shadow);
 c.restore();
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
 approach={art:home.dataset.spirit,box,scale:.84,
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
 const a=f.box, b=to.getBoundingClientRect();
 if(!a.width||!b.width){settle();return 0}
 root.classList.remove('sp-joining');
 root.classList.add('sp-flight');
 const startScale=a.width*f.scale/(b.width*(innerWidth<=600?.436:.588));
 const dx=a.left+a.width*.5-b.left-b.width*.5;
 const centre=to._spCentre||.535;
 const dy=a.top+a.height*.49-b.top-b.height*centre;
 const rise=Math.min(78,Math.max(28,Math.abs(dx)*.24),b.top+b.height*.14);
 const animate=(node,frames,duration,delay=0,easing='cubic-bezier(.36,0,.2,1)')=>{
   f.effects.push(node.animate(frames,{duration,delay,easing,fill:'backwards'}));
 };
 // Follow the painted centre, since the battle canvas includes room for a strike.
 const arc=(x,y,k,h)=>Array.from({length:25},(_,i)=>{
   const t=i/24, scale=1+(k-1)*(1-t);
   return {transformOrigin:'50% '+(centre*100)+'%',transform:'translate('+x*(1-t)+'px,'+(y*(1-t)-Math.sin(Math.PI*t)*h)+'px) scale('+scale+')'};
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
// Sampled from the top and bottom of each arena. The edges extend into
// the HUD on tall phones instead of magnifying the middle of the scene.
const horizon={"sakura":["#835184","#404555"],"mountains":["#4168aa","#535541"],"autumn":["#595ea2","#604d34"],"sea":["#3259a7","#245868"],"dojo":["#1a205b","#484a75"],"lighthouse":["#6581af","#47484c"],"mist":["#575041","#6b6056"],"sundial":["#313d8a","#62444b"],"starwell":["#5b5962","#23496c"],"maple":["#83435a","#4a4542"],"thyme":["#645d5f","#735e40"],"northern":["#1a2d64","#1b2953"],"raingate":["#606051","#575b5c"],"spore":["#353a5c","#24334c"],"cinder":["#6b5eaa","#43334d"]};
function battle(me,foe){
 ground();
 me=roomOf(me);foe=roomOf(foe);
 root.style.setProperty('--room',plate(me,'battle'));
 root.style.setProperty('--opponent',plate(foe,'battle'));
 root.dataset.localLight=parseInt(rooms[me],10);root.dataset.guestLight=parseInt(rooms[foe],10);
 root.dataset.room=me;root.dataset.rival=foe;
 const hall=root.querySelector('.spirit-hall');
 atmosphere(hall,me);atmosphere(hall.firstElementChild,foe);
 airAndWater(hall,me,'battle');airAndWater(hall.firstElementChild,foe,'battle');
 for(const [side,key] of [['my',me],['op',foe]]){
   const [sky,ground]=horizon[key];
   root.style.setProperty('--sky-'+side,sky);
   root.style.setProperty('--ground-'+side,ground);
   root.style.setProperty('--pin-'+side,homes[key][0]);
   root.style.setProperty('--rim-'+side,homes[key][1]);
 }
 root.classList.add('split-dojo');
}
const px=v=>Math.round(v)+'px';
const homeReach={x:0,y:0};
// Desktop panoramas use 600 × 200 map units. Each point refers to the
// Centre of mirror, bed, chest and pet cushion, then the playable floor.
// The scene scrolls to put that floor at the same height under both actors.
const terrace={
 lighthouse:[561.5,91.5,560,117.5,512.5,126.5,533.5,134.5,145.5],
 mist:[549,91,562,121.5,509.5,129.5,530,140,149.5],
 sundial:[555.5,93,561.5,121,507,130,531,138.5,145],
 starwell:[559.5,90.5,564,116.5,506,121.5,524,132.5,143],
 maple:[561.5,97,564.5,127,500,134,530.5,142,147],
 thyme:[551.5,98.5,563,124.5,505,131,524.5,142.5,145],
 northern:[555,97,562,121,512.5,128,530,135,144.5],
 raingate:[554.5,99,561.5,124,508.5,129.5,527.5,140.5,147],
 spore:[555.5,92,562.5,118,507.5,122.5,526.5,133,140],
 cinder:[549,97,558.5,118,505,123,522.5,134.5,142],
 sakura:[557,105,564,133,514,133,529,145,156],
 mountains:[538,108,546,135,502,139,558,147,159],
 autumn:[546,116,578,141,539,137,548,147,154],
 sea:[573,96,526,124,572,127,550,136,149],
 dojo:[555,112,511,132,580,131,544,139,151]
};
const portrait={
 lighthouse:[164,184,169,202,132,205,144,214,220],
 mist:[162,184,168,202,128,205,141,214,220],
 sundial:[162,178,164,198,128,201,141,209,217],
 starwell:[159,178,161,198,120,201,135,209,217],
 maple:[166,179,168,198,131,201,144,210,218],
 thyme:[163,179,163,198,126,201,141,210,218],
 northern:[163,194,167,210,131,214,143,222,230],
 raingate:[163,194,166,210,131,214,143,222,230],
 spore:[156,170,160,188,119,192,133,201,209],
 cinder:[164,170,166,188,127,192,141,201,209],
 sakura:[158,193,165,211,127,211,138,218,226],
 mountains:[148,198,154,215,121,220,161,227,240],
 autumn:[142,191,171,210,138,207,144,215,225],
 sea:[158,190,127,209,161,216,143,222,231],
 dojo:[159,196,131,207,175,208,151,213,222]
};
 // The artwork has different clasp heights and widths. Offsets measure
 // each painted lock from its hotspot, in landscape and portrait pixels.
 const mounts={
   sakura:    [0,-1.5,26, .5,-2,18], mountains:[1,-3,26, .5,-1,18],
   autumn:    [0,-1.7,23,-1.5,-1,18], sea:     [0,-2.5,23,-1.5,-2,18],
   dojo:      [1,-4,21, 1,-2.5,16],  lighthouse:[.5,-4,34, 0,-1,21],
   mist:      [0,-1,28, -1,-1.5,21], sundial:  [.5,-3,29, 0,-2,21],
   starwell:  [0,-3,32, -1.5,-2,22], maple:    [0,-4,28, .5,-1,21],
   thyme:     [0,-2,32, 0,-1,21],    northern: [-.5,-6,32, .5,0,20],
   raingate:  [1,-3,30,-.5,-1,20],   spore:    [.5,-3,30, .5,0,21],
   cinder:    [0,-3,29, .5,-.5,21]
 };

// The glass is part of the room painting. Its lit rim follows the frame
// even when the 44px touch target is larger or has to shift above the bed.
// Entries: centre offset x/y and width/height on each artboard.
const mirrors={
  sakura:    [1,0,29,33,  0,.5,20,20], mountains:[0,-.5,27,27, 0,-.5,19,19],
  autumn:    [0,0,24,21,  0,0,18,14],   sea:     [-1,-1,29,32, 0,0,23,24],
  dojo:      [0,-1,16,35, 0,-1,11,22],  lighthouse:[0,0,33,33, 0,0,22,22],
  mist:      [5,2,31,31,  0,0,21,21],   sundial: [0,0,34,35,  0,0,23,23],
  starwell:  [-1,-1,35,35,-1,0,24,24],  maple:   [0,1,29,30,  0,0,23,23],
  thyme:     [0,0,34,35,  0,0,23,24],   northern:[0,-1,30,31, 0,0,22,22],
  raingate:  [1,0,32,32,  0,0,23,23],   spore:   [0,0,33,33,  0,0,24,24],
  cinder:    [0,0,30,30,  0,0,23,23]
};
function layout(L){
 const {$}=L,stage=L.stage(),h=stage.height,w=stage.width;
 const key=roomOf(document.body.dataset.theme);
 L.hero().home.spiritRoom=key;
 ground();
 root.classList.add('spirit-dojo');
 root.dataset.localLight=parseInt(rooms[key],10);delete root.dataset.guestLight;
 root.dataset.room=key;delete root.dataset.rival;root.classList.remove('split-dojo');
 const phone=matchMedia('(max-aspect-ratio:11/10)').matches;
 const short=matchMedia('(max-width:1099px) and (max-height:560px) and (orientation:landscape)').matches;
 root.style.setProperty('--room',plate(key,phone?'phone':'rooms'));
 atmosphere($('.spirit-hall'),key);
 airAndWater($('.spirit-hall'),key,phone?'phone':'rooms');
 A.weather?.mount($('.spirit-hall').firstElementChild,null);
 const pan=$('.dl-pan').getBoundingClientRect();
 const wide=w>=1100||short;
 // The navigation bar isn't part of the landscape. Measure the actual
 // stage for a full-height panorama, keeping a single uniform pixel scale.
 const W=phone?192:600,H=phone?384:200;
 const [mx,my,bx,by,tx,ty,bedX,bedY,floor]=phone?portrait[key]:terrace[key];
 // Keep the horizon still between activities. On panoramic displays allow
 // more sky above the mountain and cabin roofs. Avoid the controls below.
 const unit=Math.max(w/W,h/H);
 const surface=phone?Math.max(h-149*unit,Math.min(h*.59,h-218)):
    Math.min(h*.82,h*.62+Math.max(0,w-h*1.72)*.102);
 // Lock scale and origin relative to the terrain, including on an ultrawide.
 // Fit the extremes of all plates, so changing rooms cannot move a spirit.
 const scale=phone ? Math.max(unit,surface/209,(h-surface)/144) : Math.max(w/W,Math.min(w/517,h/178),h/302);
 const width=W*scale,height=H*scale,origin=surface-floor*scale;
 const [shade,sun]=homes[key];
 if(!phone)root.style.setProperty('--sp-edge',plate(key,'edge'));
 const hall=$('.spirit-hall');
 const set=(k,val)=>root.style.setProperty(k,px(val));
 // Leave the far edge of the cabin in frame, even in the ice room.
 const crop=Math.max(0,Math.min((width-w)*.16,(phone?1:5)*scale));
 document.body.style.setProperty('--sp-head',px(stage.top));
 const at=x=>w-(W-x)*scale+crop;
 set('--sp-width',width);set('--sp-height',height);set('--sp-offset',origin);set('--sp-crop',crop);
 set('--sp-night-top',Math.max(0,origin));set('--sp-night-bottom',Math.max(0,h-origin-height));
 hall.style.setProperty('--open-air',px(Math.max(0,at(phone?84:456))));
 hall.classList.toggle('framed',!phone&&(origin>0||height+origin<h));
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
 const panel=$('.sp-feature'),mount=mounts[key],index=phone?3:0;
 const x=tx+mount[index],lockY=ty+mount[index+1],wood=mount[index+2];
 // The lid and the card have separate hit areas. The enamel extends up
 // over the lock, so the painting and the fitted brass frame read as one.
 const chest=prop('.dl-chest',x,lockY,wood,phone?16:21);
 if(panel){
   const w=chest.el.offsetWidth, bh=chest.el.offsetHeight;
   const size=Math.round(Math.max(12,Math.min(wood*scale*.282,bh*.32))),height=Math.round(size*1.25);
   const target=Math.max(22,size+6);
   Object.assign(panel.style,{left:px(chest.left+(w-target)*.5),top:px(chest.top+Math.ceil(bh*.5)+1),
     width:px(target),height:px(Math.min(Math.floor(bh*.5)-1,Math.max(20,height)))});
   panel.style.setProperty('--pin-w',px(size));
   panel.style.setProperty('--pin-h',px(height));
 }
 const bed=prop('.spirit-bed',bx,by,phone?26:41,phone?16:20);
 const mirror=prop('.dl-mirror',mx,my,phone?19:28,phone?18:26,Math.min(chest.top,bed.top)-3);
 const glass=mirrors[key],j=phone?4:0;
 const gx=at(mx+glass[j])-mirror.left,gy=origin+(my+glass[j+1])*scale-mirror.top;
 const gw=glass[j+2]*scale,gh=glass[j+3]*scale;
 for(const [name,value] of Object.entries({x:gx-gw/2,y:gy-gh/2,w:gw,h:gh})){
   mirror.el.style.setProperty('--glass-'+name,px(value));
 }
 // Translated labels may be wider than the furniture.
 const [first,last]=tx<bx?[chest,bed]:[bed,chest];
 const gap=last.label.getBoundingClientRect().left-first.label.getBoundingClientRect().right;
 if(gap<5)first.el.style.setProperty('--label-max',px(first.el.offsetWidth*.5+gap-5));
 const dressing=root.classList.contains('dress');
 const sleeping=$('.dl-fig')._ink==='miegas'&&!dressing;
 const tiny=dressing&&!wide;
 const available=tiny?Math.max(80,$('.dl-sheet').getBoundingClientRect().top-stage.top):short?h:pan.top-stage.top-10;
 // Reserve enough runway on portrait screens for the entry arc. Size the
 // pair together so changing companion or entering a rest pose never shifts it.
 const heroSize=Math.min(available*(tiny?.55:phone?.35:.32),w*(phone?.255:.218),scale*63);
 const ph=Math.min(heroSize*.515,scale*32);
 const edge=wide&&root.classList.contains('has-sheet')?$('.dl-sheet').getBoundingClientRect().right-root.getBoundingClientRect().left+12:short?pan.right+6:0;
 // Register the projection of the hover on the usable shelf. Both hands
 // clear the pet. The pet stays in front of the first furniture hit area.
 // Include a curled monkey tail at full training reach and a bat's open wings.
 const gapX=heroSize*.845;
 const lane=phone ? at(66) : Math.max(at(415),Math.min(w*.61,at(434)));
 const safeRight=at(phone?124:500)-Math.max(22,(phone?11:16)*scale)-ph*.5-5;
 const homeX=Math.max(edge+heroSize*.48,Math.min(lane,safeRight-gapX));
 // On a rotated phone the panel occupies the right, and the gear row
 // goes above the fighter. Reserve that row even at the smallest height.
 const sideDress=short&&dressing;
 const stageX=sideDress?Math.max(0,$('.dl-sheet').getBoundingClientRect().left-root.getBoundingClientRect().left)/2:w*.5;
 const gearY=Math.min(available-heroSize*.48-3,Math.max(available*.57,(available+77)*.5));
 const cx=sleeping?Math.min(w-heroSize*.41,at(bx)):(tiny||sideDress)?stageX:homeX;
 const cy=sleeping?origin+by*scale-heroSize*.15:(tiny||sideDress)?gearY:Math.min(available-heroSize*.51,surface-heroSize*.495);
 set('--kov',heroSize);set('--pw',ph);set('--gy',cy+heroSize*.5);set('--dx',cx-w*.5);
 set('--sp-cx',cx);set('--sp-cy',cy);
 const petId=$('.dl-pet canvas')?.dataset.petPic;
 const floats=A.spiritPet?.flies(petId);
 const friendX=Math.min(w-ph*.6,cx+gapX+(dressing&&wide?ph*.76:0));
 const aboveBoard=friendX-ph*.5<pan.right&&friendX+ph*.5>pan.left;
 const groundY=Math.min((aboveBoard?pan.top-stage.top:h)-ph*.53-2,surface-ph*.33);
 // Leave room between the trailing tentacles and the vase in the portrait cave.
 const drift=phone&&key==='sea'&&petId==='jellyfish' ? .03 : .229;
 const friendY=tiny||floats?cy+heroSize*drift:groundY;
 root.classList.toggle('sp-air-pet',floats);
 homeReach.x=friendX-cx;homeReach.y=friendY-cy;
 set('--friend-x',sleeping?at(bedX):friendX);
 set('--friend-y',sleeping?origin+bedY*scale-ph*.31:friendY);
 set('--sp-ground',surface-cy-heroSize*.47);
 if(root.classList.toggle('sp-sleep',sleeping)!==!!layout.rest && !still.matches){
   root.classList.add('sp-rest-motion');
   clearTimeout(layout.timer);layout.timer=setTimeout(()=>root.classList.remove('sp-rest-motion'),490);
 }
 layout.rest=sleeping;
 // The foot of each prop sits on the same board, including raised decks.
 // The travel chart and trading sign share the landing with unopened gifts.
 const ledge=phone?3:Math.max(4,at(297));
 const span=(homeX-heroSize*.56-ledge)/4.3;
 const post=Math.floor(Math.max(44,Math.min(78,scale*(phone?23:22),phone?78:span)));
 const giftSize=Math.max(44,Math.min(77,heroSize*.38,post*1.14));
 const pier=!phone&&!short&&span>=44;
 L.placeObjects?.(key,pier);
 set('--parcel',giftSize);
 set('--parcel-x', Math.max(ledge+(pier?post*3.12:phone||short?0:post*1.12),homeX-heroSize*.55-giftSize));
 set('--post',post); set('--landing',surface+1);set('--post-x',ledge);
 root.classList.toggle('sp-pier',pier);

 document.body.style.setProperty('--sp-widgets',px(Math.ceil(Math.max(8,h-(pan.top-stage.top)+9))));
 const link=$('.sp-room');
 if(link){
   link.querySelector('span').textContent=G.catalog.places225.find(q=>q[0]===key)[2];
   if(link.offsetWidth)root.style.setProperty('--room-tools',px(link.offsetWidth+26));
 }
}
async function parts(id){
 if(!Object.values(ids).includes(id))throw Error();
 prepare(id);await cached.get(id);
 return Object.keys(ready.get(id).list[0].parts);
}
A.spirits={parts,keepFrame,terrace,hero,burst,reachZone,zones,layout,battle,roomOf,light,depart,arrive,settle};
A.box=()=>[.12,.09,.88,.90];
A.zones=()=>zones;
A.heel=()=>.15;
A.lies=()=>false;
A.friends=(fighter,friend)=>A.petAct(friend,'cheer');
})(window.GameArt,window.GAME);
