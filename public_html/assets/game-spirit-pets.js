// Each pet is drawn right-facing in the same local coordinates
// as its fighter. The room mirrors the pair together, exactly once.
(function(A){
'use strict';
const quiet=matchMedia('(prefers-reduced-motion: reduce)');
const flying=new Set(['owlet','phoenix','bat','jellyfish','clouddragon','dragonling']);
const designs={
 foxcub:'ff935c be4255 fff0cd',kitten:'9397d7 514678 fff0d8',puppy:'ffb359 b26046 fff0ce',
 bunny:'f8e4ff af8dd0 fff7ec',squirrel:'da7444 803349 ffe7b4',tanuki:'a397ae 483c5f fff2da',
 pandacub:'fdf5ec 393357 deeaff',hedgehog:'b56e7c 643758 fff1ca',
 dragonling:'73e0c3 2b7594 fff0a7',clouddragon:'83d7ff 526bb3 fff4dd',
 turtle:'89e3a9 2c8278 fff0b2',bat:'8072ac 453364 f5d9ef',
 owlet:'eeeaff 786ca0 fffff5',phoenix:'ff994a d54558 ffeb8c',
 axolotl:'ffb2cb c45588 ffeae1',octopus:'ff8d8a b53475 ffdbb7',
 crab:'ff7655 b13452 ffd6a1',jellyfish:'ffa7ee 7859b8 b3fbff'
};
// Draw cut paper-like stepped planes on a 48 cell grid. Two samples per
// cell leave room for the thin coloured contours used by the fighters.
const tiles=new Map(),W=96;
const padding={
  crab:.93,octopus:.93,phoenix:.93,bat:.93,jellyfish:.91,
  owlet:.96,bunny:.96,squirrel:.96,dragonling:.94,clouddragon:.94
};
function sprite(id,blink,beat,rest){
 const key=id+Number(blink)+':'+beat+':'+Number(rest);
 if(tiles.has(key))return tiles.get(key);
 const c=document.createElement('canvas');c.width=c.height=W;
 const g=c.getContext('2d',{willReadFrequently:true});g.scale(2,2);
 const [fur,deep,cream]=designs[id].split(' ').map(x=>'#'+x);
 const ink='#393151',white='#fffbec',rose='#ff9da0',gold='#ffd46c',iris='#28223f',blue='#4ba8bb';
 const blend=(a,b,f)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-f)+parseInt(b.slice(i,i+2),16)*f).toString(16).padStart(2,'0')).join('');
 const shade=blend(fur,deep,.53),light=blend(fur,white,.58),line=blend(ink,deep,.22);
 // A shape has a lit crest, a broad base tone and a reflected lower plane.
 function shape(points,col=fur,edge=true,model=true){
   const p=new Path2D();let top=50,bottom=0;
   for(let j=0;j<points.length;j+=2){
     const x=points[j],y=points[j+1];top=Math.min(top,y);bottom=Math.max(bottom,y);
     if(!j)p.moveTo(x,y);else p.lineTo(x,y)
   }
   p.closePath();
   if(edge){g.lineJoin='round';g.lineWidth=1.65;g.strokeStyle=line;g.stroke(p)}
   g.fillStyle=col;g.fill(p);
   if(!model)return;
   g.save();g.clip(p);
   const h=bottom-top;
   for(const [pct,target,amount] of [[.14,'#fff6d8',.39],[.66,'#554475',.24],[.87,'#403261',.38]]){
     const y=Math.round(top+pct*h);
     g.fillStyle=blend(col,target,amount);
     g.beginPath();g.moveTo(-2,y+5);g.lineTo(22,y+1);g.lineTo(30,y);g.lineTo(51,y-5);
     g.lineTo(51,pct<.2?-5:52);g.lineTo(-2,pct<.2?-5:52);g.fill();
   }
   g.restore();
 }
 const mark=(col,x,y,w=1,h=1)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
 const patch=(p,color)=>shape(p,color,false,false);
 function pair(fn,axis=24){
   for(const sign of [1,-1]){
     g.save();if(sign<0){g.translate(2*axis,0);g.scale(-1,1)}fn(sign);g.restore()
   }
 }
 function face(x,y,gap=11,muzzle='smile'){
   for(const at of [x-gap/2,x+gap/2]){
     const a=Math.round(at);
     mark(rose,a+(at<x?-4.5:1.5),y+3,3,1.5);
     if(blink){
       mark(iris,a-1.5,y+1,3,1);
       for(const dx of [-2,1.5])mark(iris,a+dx,y+(rest?0:2),1,1);
     }else{
       mark(iris,a-1.5,y-3,3,6);mark(iris,a-2.5,y-2,5,4);
       mark('#947898',a-1.5,y+1,2.5,1.5);mark(white,a-.5,y-2,2,2);
     }
   }
   if(muzzle==='bill'){shape([x-2,y+1,x+2,y+1,x,y+4],gold);return}
   if(muzzle==='nose'){
     patch([x-1.5,y+1,x+1.5,y+1,x,y+3],iris);
     mark(iris,x-2,y+3,2,1);mark(iris,x+1,y+3,1.5,1)
   }else if(muzzle==='smile'){
     mark(iris,x-1,y+2,2,1);mark(iris,x-2,y+1,1,1);mark(iris,x+1,y+1,1,1)
   }
 }
 function bib(col=blue){
   shape([14,27,18,26,33,27,35,34,32,41,20,42,14,39,13,35],fur);
   shape([19,31,26,29,32,32,32,38,28,41,22,40],cream,false);
   shape([19,30,17,36,9,38,11,35,8,33],col);
   shape([14,28,34,28,33,32,27,35,20,34,15,32],col);
   shape([25,33,28,32,30,34,28,37,25,36],gold);
   mark(white,27,33);
 }
 function feet(paw=cream){
   pair(()=>{shape([15,40,17,38,20,38,22,40,22,42,21,43,16,43,15,42],paw);
     mark(blend(paw,ink,.38),16,41,1,1.5);mark(blend(paw,ink,.38),19,41,1,1.5)},25);
 }
 function wings(col,membrane,bird){
   pair(()=>{
     g.save();g.translate(0,-beat*2);
     if(bird){
       shape([18,30,11,24,2,15,2,23,5,27,3,27,8,32,6,32,12,36,19,36],col);
       patch([3,18,10,26,15,28,10,27,4,23],membrane);
       patch([5,27,14,30,15,32,9,30],membrane);
     }else{
       shape([16,28,10,19,2,14,4,22,2,32,8,30,11,36,17,34],col);
       patch([5,18,11,23,15,30,9,25,5,28,7,23],membrane);
       patch([9,27,14,30,12,33],membrane)
     }
     g.restore();
   });
 }
 function plush(){
   const fox=id==='foxcub',panda=id==='pandacub',pup=id==='puppy',hare=id==='bunny',squirrel=id==='squirrel',cat=id==='kitten';
   if(hare)shape([13,29,9,28,5,31,5,36,9,39,15,38,18,34],white);
   if(squirrel){
     // The brush curls up beyond the ear, unlike the pup's short wag.
     shape([21,37,13,31,16,19,18,11-beat,15,7-beat,8,6-beat,3,11-beat,1,18,3,29,8,36,15,40],fur);
     patch([10,8-beat,14,9-beat,16,12-beat,13,16,12,12,8,14,6,22,4,19,5,12],light);
     patch([4,24,7,28,8,34,5,31],cream)
   }else if(pup){
     shape([21,37,13,27,15,19-beat,10,14-beat,5,15-beat,2,21-beat,4,31,8,36,15,40],fur);
     patch([5,18,9,16,13,19,10,21,8,20,6,26,8,31,5,29],light);
   }else if(cat){
     shape([19,37,13,36,9,32,8,20-beat,6,18-beat,3,19-beat,3,30,6,37,13,41,20,41]);
     patch([3,20,6,18,8,20,8,25,3,26],cream);
   }else if(!panda&&!hare){
     shape([20,34,12,28,2,19-2*beat,2,30,5,36,12,40,20,40],fur);
     if(fox)patch([2,20-2*beat,10,27,7,27,7,31,3,30],cream);
     else patch([2,26,8,25,11,28,3,31,6,36,13,30,16,32,9,39,6,36,3,31],deep)
   }
   bib(cat||hare?'#d5587d':panda?'#599ed2':blue);feet(panda?deep:cream);
   pair(sign=>{
     const h=sign*beat;
     if(hare){
       shape([15,20,8,7+h,9,4+h,13,4+h,18,7+h,21,18]);
       patch([16,15,11,7+h,12,5+h,15,8+h,19,16],rose)
     }else if(fox||cat){
       shape([10,22,8,5+h,13,7+h,21,15],fur);
       patch([12,18,10,8+h,17,15],deep);patch([12,17,11,11+h,15,15],rose)
     }else if(squirrel){
       shape([12,18,10,12+h,11,7+h,14,9+h,14,5+h,20,13,18,17]);
       patch([13,15,13,10+h,18,14],cream)
     }else if(pup){
       shape([18,14,12,10,7,12+h,4,21+h,7,25+h,14,22],deep);
       patch([6,20+h,9,13,13,12,10,15],shade)
     }else{
       shape([10,20,7,15+h,8,10+h,12,7+h,16,7+h,21,12,18,19],panda?deep:fur);
       patch([10,15+h,11,11+h,15,10+h,18,14],panda?'#94c9f0':rose);
       mark(white,13,9+h,2)
     }
   },25);
   const points=[9,20,13,15,20,12,30,12,36,14,40,19,41,24,43,26,39,27,40,29,32,31,20,31,12,29,8,26,10,25,7,24];
   if(!fox&&!cat)points.splice(12,10,41,25,38,29,33,31);
   if(panda||hare||pup)points.splice(0,12,10,21,13,16,18,12,23,11,30,11,36,14,39,18,41,23);
   shape(points,fur);
   if(fox||cat||squirrel){
     patch([9,25,18,25,24,27,28,24,33,26,41,24,38,29,32,30,20,30,12,28],cream);
     if(cat)patch([18,13,22,13,21,18,25,12,29,12,27,17,25,13,21,18],deep);
     if(squirrel){
       patch([11,20,12,17,19,14,23,14,17,17],cream);
       patch([23,13,27,13,30,19,26,17],deep)
     }
   }else if(panda||id==='tanuki'){
     pair(()=>{
       shape(panda?[14,24,16,19,21,18,24,21,23,25,18,27,15,26]:[10,20,18,19,26,21,27,23,18,27,12,25],deep,false);
       mark('#94adc9',17,20,2)
     },27);
     if(!panda)patch([25,26,28,23,32,26,38,27,32,30,24,30,17,27],cream)
   }else if(pup){
     patch([24,13,30,13,29,19,31,24,39,25,36,29,30,31,21,30,15,27,24,23],cream)
   }
   if(!hare&&!panda)patch([16,15,20,10,20,13,25,9,24,13,30,11,28,15],fur);
   mark(white,29,14,3);mark(light,32,15,2);
   face(27,22,12,'nose');
   if(pup){mark(iris,25,23,4,1.5);mark('#ee7982',26,26,2,2)}
   if(squirrel){mark(white,26,25,2.5,2);mark(shade,27,25,.5,2)}
   if(cat)mark(rose,26,23,2,1);
   if(cat||hare)pair(()=>{mark(line,9,25,5,.75);mark(line,8,27,5,.75)},25);
 }
 function burrow(){
   const shell=id==='turtle';
   if(shell){
     shape([3,32,5,21,11,15,20,13,28,16,34,25,32,36,13,38,5,36],deep);
     patch([6,24,10,17,14,16,16,23,11,28],fur);
     patch([16,16,22,15,27,17,24,23,18,22],light);
     patch([6,26,10,29,9,34,4,32],shade);
     patch([13,29,17,25,23,26,23,34,12,34],fur);
     shape([3,32,13,34,28,32,32,36,21,38,7,37],cream);
   }else{
     shape([3,36,7,32,2,30,7,25,3,22,10,18,7,13,17,13,18,7,24,11,28,6,30,12,36,10,35,16,40,17,37,35,26,41,12,40],deep);
     patch([6,29,14,25,8,31,14,33,7,35,13,28],shade);
     patch([12,16,20,17,21,12,24,16,18,20],fur);
     patch([6,22,14,19,10,23],light);
     shape([19,14,14,10-beat,13,5-beat,21,7-beat,23,12,27,9,31,9,28,14],blue)
   }
   feet(shell?fur:deep);
   shape([14,27,17,21,22,17,32,16,38,18,41,24,shell?41:45,28,shell?39:41,32,35,35,29,37,20,35,15,32],shell?fur:cream);
   if(shell)patch([16,29,25,31,33,30,40,27,39,30,35,34,31,36,23,35],cream);
   else {
     patch([16,24,21,19,31,16,26,22,23,19],shade);
     shape([16,23,14,19,16,16,20,16,22,19,21,23],fur);mark(rose,17,18,3,3);
     mark(deep,38,30,4);mark(deep,37,29);
     shape([41,27,45,26,46,28,44,30,41,30],ink,false)}
   mark(white,31,18,4,1.5);face(31,26,10,shell?'smile':'')
 }
 function sky(){
   const owl=id==='owlet',flame=id==='phoenix',bat=id==='bat',cloud=id==='clouddragon',wyrm=!bat&&!owl&&!flame;
   if(wyrm||flame){
     shape([27,38,18,41,10,40,4,37,2,30+beat,10,34,21,33],shade);
     patch([3,33+beat,11,37,19,37,15,40,9,39],cream)
   }
   wings(bat?deep:fur,bat?'#d18cee':cream,flame||owl);
   bib(flame?deep:cloud?'#937fcc':blue);
   if(!wyrm)feet(owl||flame?gold:shade);
   if(bat){
     pair(()=>{shape([12,20,9,5+beat,14,8,21,15]);patch([14,16,11,9+beat,18,15],rose)});
   }else if(flame){
     shape([17,16,10,11,9,5,17,9,17,3-beat,22,8,29,2-beat,28,9,35,8,31,15],deep);
     patch([18,14,19,8,23,11,27,7,26,14],gold)
   }else if(wyrm){
     pair(()=>{
       shape(cloud?[17,16,13,12,12,6,16,10,20,11,21,15]:[16,17,12,10,12,4,16,8,20,7,18,11,22,15],cloud?cream:gold);
     });
     shape([10,24,6,20,11,19,7,13,13,14,16,10,18,17],shade);
   }
   shape([10,26,10,20,14,14,21,12,30,12,36,15,39,20,39,23,wyrm?44:39,26,39,30,31,32,21,32,14,30],fur);
   if(owl){
     pair(()=>shape([12,21,17,17,22,18,26,21,25,28,18,30,13,27],white,false),25);
     patch([12,17,10,10,20,14,25,18,31,14,38,11,37,17,29,16,25,20,18,16],shade)
   }else if(wyrm){
     patch([18,28,27,28,34,25,42,25,44,27,38,30,31,31,24,31],cream);
     mark(deep,39,26);mark(deep,36,26);
     patch([8,20,15,20,19,24,16,26,12,25],light);
     if(cloud)shape([17,15,16,11,18,9,21,9,22,10,22,6,25,4,29,5,30,8,34,8,36,11,34,14,31,15,28,13,28,16,25,17,22,14],cream);
     else patch([20,13,24,9,24,12,29,9,28,13,24,16],light)
   }else if(flame)patch([13,19,20,17,24,20,30,16,38,19,30,18,25,23],gold);
   else patch([13,18,20,17,25,20,31,16,37,17,31,18,25,22],light);
   mark(white,31,15,2);face(wyrm?29:26,wyrm?22:23,11,wyrm?'':bat?'nose':'bill');
   if(wyrm)mark(line,35,29,5);
   if(bat){mark(white,24,27,1,1.5);mark(white,28,27,1,1.5)}
 }
 function tide(){
   if(id==='axolotl'){
     bib('#bd689e');feet(cream);
     pair(()=>{
       shape([13,24,7,27,4,32+beat,8,32+beat,15,27,16,14,10,7-beat,6,6-beat,7,12,12,18,4,15,2,19,6,22],deep);
       patch([6,20,4,17,13,20,12,22],rose);mark(cream,8,10-beat,2,3);mark(rose,6,28+beat,2,2);
     });
     shape([9,21,12,16,17,13,24,12,32,13,37,16,40,22,39,26,35,30,28,32,18,31,10,27],light);
     patch([10,25,17,28,29,29,38,26,34,30,26,31,15,30],fur);
     mark(white,29,15,4,1.5);face(26,22);
   }else if(id==='crab'){
     pair(()=>{
       for(let j=0;j<3;j++){
         const x=j*4,y=j*2;
         shape([15+x,29+y,7+x,31+y,5+x,37+y,10+x,34+y,17+x,34+y],shade)
       }
       shape([14,30,7,27,3,21-beat,8,18-beat,12,24,17,25],deep);
       shape([8,25-beat,3,22-beat,1,15-beat,5,9-beat,6,15-beat,9,17-beat,11,11-beat,14,16-beat,13,21-beat],fur);
       patch([3,17-beat,4,13-beat,6,19-beat,10,20-beat,5,21-beat],light)
     });
     shape([9,27,13,19,18,15,28,14,36,17,40,23,39,31,34,35,29,37,20,37,13,34],fur);
     patch([12,30,19,31,32,31,39,29,33,35,28,36,19,36],cream);
     mark(white,22,17,5,1.5);mark(cream,28,16,2);face(26,24,13);
   }else{
     const bell=id==='jellyfish';
     pair(sign=>{
       const y=beat*sign;
       if(bell)shape([13,23,9,28,6,34+y,6,39+y,4,41+y,2,39+y,3,42+y,6,42+y,8,40+y,8,35+y,12,31,16,29],cream);
       else {
         shape([15,23,10,29,7,32+y,4,31+y,5,27+y,7,29+y,6,25+y,3,25+y,1,29+y,2,35+y,6,38+y,11,37+y,16,32],fur);
         mark(cream,3,30+y,1,3);mark(white,5,34+y,2);
       }
       shape([16,24,11,33,11,38+y,16,41+y,21,38+y,20,35+y,16,36+y,17,32,23,28],bell?cream:fur);
       shape([20,25,18,33,19,41-y,22,42-y,23,37,25,30],bell?light:shade);
       mark(white,13,36+y,2);if(!bell)mark(cream,7,35+y,2)
     });
     shape([7,26,10,16,15,10,21,8,30,8,36,12,39,17,42,26,38,29,34,28,31,30,25,29,20,30,15,28,12,29],fur);
     if(bell)patch([8,25,16,24,25,26,32,24,41,24,40,27,37,28,34,27,30,29,25,28,20,29,15,27,11,28],cream);
     else shape([24,24,26,22,29,22,31,24,29,27,26,27],cream);
     patch([13,17,16,12,23,10,24,12,18,14],light);
     mark(white,17,13,3,2);mark(cream,29,11,2,2);mark(white,32,13,1.5);
     face(27,20,11,bell?'smile':'');if(!bell){mark(deep,26,24,3,1.5);mark(cream,13,23,2,1);mark(cream,16,24);mark(cream,36,23)}
   }
 }
 if(rest){g.translate(0,5);g.scale(1,.88)}
 if(['turtle','hedgehog'].includes(id))burrow();
 else if(['octopus','jellyfish','crab','axolotl'].includes(id))tide();
 else if(flying.has(id))sky();
 else plush();
 // Snap all coverage once. Never leave a fringe of half-transparent pixels.
 const data=g.getImageData(0,0,W,W);
 for(let i=3;i<data.data.length;i+=4)data.data[i]=data.data[i]>116?255:0;
 g.putImageData(data,0,0);tiles.set(key,c);return c
}
A.spiritPet=function(cv,t,state,shift,zzz,hearts,face){
 const id=cv.dataset.petPic;
 if(!Object.hasOwn(designs,id))return false;
 cv.dataset.spiritPet=id;
 const n=Math.max(60,Math.min(480,Math.round(cv._w*Math.min(2,devicePixelRatio||1))));
 if(cv.width!==n||cv.height!==n)cv.width=cv.height=n;
 const c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,n,n);
 const rest=state==='miegas',calm=quiet.matches,fly=flying.has(id),p=(t/2800+id.length*.14)*2*Math.PI;
 const a=cv._act,play=a&&a.ms>0?(t-a.t0)/a.ms:1;
 if(a&&play>=1)cv._act=null;
 const action=play>=0&&play<1?a.n:'',f=action&&!calm?Math.sin(play*Math.PI):0;
 const happy=action==='pat'&&!rest&&play>.28;
 // Keep the heart above the painted pixel grid, including at the smallest size.
 const home=cv.closest('.dl-pet');
 if(home&&home.classList.contains('sp-happy')!==happy)home.classList.toggle('sp-happy',happy);
 const blink=rest||happy||!!cv._hearts||(!calm&&t%3900<130);
 const beat=calm||rest?0:Math.round(Math.sin(p*(id==='bat'?3:1.0))*.78);
 const sway=calm||rest?0:(fly?.046:.009)*Math.sin(p);
 const jump=['cheer','hop','way'].includes(action)?.08*f:action==='cast'?.12*f:0;
 const offset=action==='strike'?.29*f:action==='hurt'?-.16*f:0;
 shift(cv,offset*cv._w*face(cv),'',-jump*cv._w);
 c.save();c.translate(Math.round(.5*n),Math.round((.5+sway+(rest?.05:0))*n));
 // Reserve the rotated silhouette in every pose, including at the peak
  // of a hit. Switching padding mid-action would make the pet shrink.
  const pad=padding[id]||1;
 const size=Math.round(n*pad);
 if(action==='hurt')c.rotate(-.16*f);
 c.drawImage(sprite(id,blink,beat,rest),-Math.floor(size/2),-Math.floor(size/2),size,size);c.restore();
 if(id==='jellyfish'&&!rest&&!calm){
   const f=(t/2300)%1, x=.22*n+Math.sin(f*6)*.032*n,y=(.44-.32*f)*n;
   c.save();c.globalAlpha=Math.min(1,f*7,(1-f)*7);c.strokeStyle='#ddffff';c.lineWidth=Math.max(1,n/68);c.beginPath();
   if(f<.78)c.arc(x,y,n*(.022+f*.044),0,Math.PI*2);
   else for(let j=0;j<5;j++){const a=j*Math.PI*.4;const r=n*(.06+(f-.78)*.2);c.moveTo(x+r*.68*Math.cos(a),y+r*.68*Math.sin(a));c.lineTo(x+r*Math.cos(a),y+r*Math.sin(a))}
   c.stroke();c.restore();
 }
 A.spirits.light(c,n,cv);
 if(action==='guard'){c.strokeStyle='#fff3c8';c.lineWidth=Math.max(1,n/36);c.beginPath();c.arc(.5*n,.5*n,.44*n,0,Math.PI*2);c.stroke()}
 if(rest)zzz(c,n,.78,.26,calm?0:t,.85);
 if(cv._hearts)hearts(c,n,cv,t);
 cv._done=false;
 return true;
};
A.spiritPet.flies=id=>flying.has(id);
})(window.GameArt);
