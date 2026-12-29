// Round 49. Each pet is drawn right-facing in the same local coordinates
// as its fighter. The room mirrors the pair together, exactly once.
(function(A){
'use strict';
const quiet=matchMedia('(prefers-reduced-motion: reduce)');
const flying=new Set(['owlet','phoenix','bat','jellyfish','clouddragon','dragonling']);
const designs={
 foxcub:'ff935c be4255 fff0cd',kitten:'9397d7 514678 fff0d8',puppy:'ffb359 b26046 fff0ce',
 bunny:'f8e4ff af8dd0 fff7ec',squirrel:'ed874f a24147 ffe7b4',tanuki:'a397ae 483c5f fff2da',
 pandacub:'fdf5ec 393357 deeaff',hedgehog:'b56e7c 643758 fff1ca',
 dragonling:'73e0c3 2b7594 fff0a7',clouddragon:'83d7ff 526bb3 fff4dd',
 turtle:'89e3a9 2c8278 fff0b2',bat:'8072ac 453364 f5d9ef',
 owlet:'eeeaff 786ca0 fffff5',phoenix:'ff994a d54558 ffeb8c',
 axolotl:'ffb2cb c45588 ffeae1',octopus:'ff8d8a b53475 ffdbb7',
 crab:'ff7655 b13452 ffd6a1',jellyfish:'ffa7ee 7859b8 b3fbff'
};
const tiles=new Map(),W=112;
function sprite(id,blink,beat,rest){
 const key=id+Number(blink)+':'+beat+':'+Number(rest);
 if(tiles.has(key))return tiles.get(key);
 const [main,dark,pale]=designs[id].split(' ').map(s=>'#'+s);
 const c=document.createElement('canvas');c.width=c.height=W;
 const g=c.getContext('2d',{willReadFrequently:true});g.lineJoin=g.lineCap='round';g.scale(2,2);
 const ink='#392642',rose='#ff96a1',white='#fffcde',honey='#ffd16a',sky='#a2e8ff';
 const mix=(a,b,f)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-f)+parseInt(b.slice(i,i+2),16)*f).toString(16).padStart(2,'0')).join('');
 const edge=mix(dark,ink,.69);
 function ramp(y,h,base,shade=mix(base,dark,.52),highlight=mix(base,white,.49)){
   const r=g.createLinearGradient(31,y,h<10?30:24,y+h);
   for(const [u,color] of [[0,highlight],[.16,mix(highlight,base,.54)],[.32,base],[.54,mix(base,shade,.17)],[.70,mix(base,shade,.49)],[.86,shade],[1,mix(shade,edge,.22)]]){
     r.addColorStop(u,color);if(u<1)r.addColorStop(u+.128,color)
   }
   return r
 }
 function paint(a,fill,line=1.35,color=edge){
   if(line){g.lineWidth=line*1.52;g.strokeStyle=color;g.stroke(a)}
   if(fill){g.fillStyle=fill;g.fill(a)}
 }
 const path=(d,...a)=>paint(new Path2D(d),...a);
 const curve=(d,color,size)=>{g.strokeStyle=color;g.lineWidth=size;g.stroke(new Path2D(d))};
 const dot=(x,y,r,s,fill,line=0,tilt=0)=>{
    let a=new Path2D();a.ellipse(x,y,r,s,tilt,0,Math.PI*2);paint(a,fill,line)
 };
 const pix=(x,y,w,h,t)=>{g.fillStyle=t;g.fillRect(x,y,w,h)};
 const blinkEye=(x,y)=>curve('M'+(x-2)+' '+y+'q2 2 4 0',ink,1.55);
 function eye(x,y,r=2.8){
   if(blink)return blinkEye(x,y);
   dot(x,y,r+.24,r*1.22,ink);
   pix(Math.round(x)-1,Math.round(y+1),2,1,'#71516f');
   pix(Math.round(x)-1,Math.round(y-2),2,2,'#fffced');
   pix(Math.round(x)+.5,Math.round(y)+1,1,1,'#c7caee');
 }
 function face(x,y,space=7,kind='nose'){
   for(const i of [-1,1]){
     const xx=x+space*i;
     dot(xx+i*1.5,y+4,2.38,1.3,rose+'c8');
     eye(xx,y,i===1?2.54:2.86)
   }
   if(kind==='nose'){
      dot(x+.45,y+2,1.83,1.3,ink);
      curve('M'+(x-2)+' '+(y+4)+'q1 1 2 0q1 1 2 0',ink,.85)
   }else if(kind==='beak')path('M'+(x-2)+' '+(y+2)+'l3 4 2 -4Z',honey,.76);
   else if(kind==='pout')dot(x,y+3,1.65,1.9,pale,1);
   else curve('M'+(x-1.6)+' '+(y+2)+'q1.6 2 3.2 0',ink,1.2);
 }
 const gloss=(x,y)=>{pix(x,y,4,1,white);pix(x-1,y+1,3,1,white);pix(x-3,y+3,1,1,white)};
 const flip=(i,x,f)=>{g.save();g.translate(x,0);g.scale(i,1);f();g.restore()};
 const fur=ramp(12,26,main),cream=ramp(15,25,pale,mix(pale,dark,.26));
 function feet(x,y,t=main){
   for(const i of [-1,1]){
     dot(x+6*i,y,4.2,2.88,ramp(y-3,6,t,mix(t,dark,.32)),1.12);
     pix(x+6*i+1,y,1,2,mix(t,dark,.58));
   }
 }
 function tummy(x=29){
   dot(x,38,10,9,ramp(29,18,main),1.2);
   dot(x+2,39,6.6,6,ramp(33,11,pale,mix(pale,dark,.34)));
   path('M'+(x-8)+' 35l3 2 6 1 4 -1 -2 2 -6 1 -4 -2Z',edge+'38',0);
   feet(x,45,pale);
 }
 if(id==='octopus'||id==='jellyfish'){
   const jelly=id==='jellyfish';
   // An eight-arm rosette, or a bell, oral arms and two trailing filaments.
   const tentacles=jelly?6:8;
   for(let j=0;j<tentacles;j++){
     let u=j/(tentacles-1),sg=u<.5?-1:1;
     const x=12+32*u,y=33+Math.round(2*Math.sin(j));
     const endY=(jelly?42:44)+Math.round((jelly?3:1.55)*Math.sin(j*4.12))+beat*sg;
     const tip=x+sg*((j===0||j===tentacles-1)?5:2)+beat;
     const mid=x+Math.sin(j*3+1)*3+beat*1.45;
     const d='M'+x+' '+y+' C'+mid+' 43 '+(tip-sg*2)+' '+(endY+3)+' '+tip+' '+(endY-1)+'q'+sg*1.2+' -2 0 -3';
     const width=jelly?(j===0||j===5?1.4:3.2):4.5;
     curve(d,edge,width+2.18);curve(d,ramp(32,16,jelly?sky:main,jelly?dark:'#d95075'),width);
     if(!jelly){dot(tip,endY-1,1.29,1.16,pale);dot(x+sg,40,1.08,1.02,pale)}
   }
   if(jelly){
     path('M7 29 C8 0 46 -1 49 29 Q48 35 42 32 Q38 37 32 34 Q26 38 21 34 Q14 37 13 33 Q6 35 7 29Z',ramp(7,28,main,sky,'#fff2fc'));
     path('M8 29 Q15 25 22 29 Q34 24 48 29 Q43 29 41 32 Q31 28 24 32 Q16 29 8 31Z','#eeeeffab',0);
     for(const [x,y] of [[17,17],[35,14],[38,16],[13,21]])dot(x,y,1.2,1.35,white+'a5');
     path('M10 28Q11 14 26 10L21 14L18 15Q13 23 14 26ZM32 11Q43 13 45 26L42 25L40 19Z','#bfa5e253',0);
    pix(20,15,2,1,'#fff8df');pix(33,13,1.5,1.5,'#fffbe9');
    face(31,24,7,'smile');gloss(21,12);
   }else{
     // Paired swimming fins meet a broad, softly pointed mantle.
     path('M15 20Q0 9 5 23Q7 30 14 29L15 34Q8 38 10 42Q13 46 20 40Q30 46 37 40Q48 45 45 37L43 31Q56 24 51 18Q48 14 43 20C40 1 19 3 15 20Z',ramp(8,35,'#ff9b84','#d55172','#ffd4b7'));
     path('M7 20Q8 23 14 24L13 28Q8 27 7 20M44 24L50 20L45 28Z','#ffbf99',0);
     path('M14 30Q17 36 27 36Q39 36 44 29Q44 41 32 40Q20 42 14 30Z','#ffd4a5',0);
     gloss(22,12);dot(18,19,1.2,1.2,'#ffe5ae');dot(38,17,1.45,1.45,'#ffd899');dot(34,14,1.2,1.2,'#ffeede');dot(36,20,1,1,'#ffdeb4');
     path('M15 22L20 16L18 22L18 28L20 32L18 31L16 28Z','#ae3a6c52',0);
    pix(33,18,2,1.5,'#ffd9a9');pix(35,19.5,1,1,'#ffecbc');
    face(31,26,7,'pout');
   }
 }else if(id==='crab'){
   for(const i of [-1,1])flip(i,28,()=>{
     for(let j=0;j<3;j++){
       const d='M12 '+(33+j*3)+'q'+(12-j*2)+' -2 '+(10-j*3)+' 6';
       curve(d,edge,4);curve(d,main,1.9);
     }
     curve('M11 33Q19 37 19 24',edge,6);curve('M11 33Q19 37 19 24',main,3.8);
     g.translate(0,rest?6:i*beat*1.5);
     path('M19 26C11 25 11 17 15 15L19 19Q20 13 23 12C26 20 26 26 19 26Z',ramp(12,15,main));
     path('M14 20L17 23L23 22L21 25L17 25Z',dark+'a6',0);
     pix(22,16,1.5,3,white);pix(20,18,1,1,pale);
   });
   dot(28,33,16,10,ramp(22,20,main),1.3);dot(29,38,10,4,pale);
   for(const i of [-1,1])dot(30+7*i,25,4,5,pale,1);
   face(30,26,7,'smile');gloss(17,30);
 }else if(id==='axolotl'){
   tummy(28);
   for(const i of [-1,1])flip(i,28,()=>{
      for(let j=0;j<3;j++){
        const d='M10 28Q21 27 '+(20+j%2*4)+' '+(13+j*10+beat*i);
        curve(d,edge,6);curve(d,ramp(12,26,'#ff7097',dark),4.3);
        dot(20+j%2*4,13+10*j+beat*i,2.4,2.95,'#ff8aaa');
        pix(19+4*(j%2),14+j*10+beat*i,2,2,'#ffd1b6')
      }
   });
   dot(28,26,17,12,ramp(11,28,pale,main),1.24);
   gloss(23,16);face(31,26,7,'smile')
 }else if(id==='turtle'){
   for(const x of [17,30])dot(x,40,4.2,6,ramp(34,12,main),1.25);
   feet(24,45);path('M4 35Q6 14 23 16Q37 17 38 36Q25 44 4 35Z',ramp(15,26,'#a5d565','#237863'));
   curve('M7 30L15 27L20 34L19 39M15 27L17 19M30 19L27 27L20 34',dark,1.4);
   path('M8 29L15 21L14 26ZM17 26L22 19L27 20L22 21L20 26Z','#e7f997',0);
   path('M6 32L14 29L17 36L12 36L10 34Z',dark+'72',0);
   dot(37,28,13,12,ramp(15,25,main),1.25);
   dot(39,34,8,4,pale);face(39,28,5.6,'smile');gloss(33,19);
 }else if(['bat','owlet','phoenix'].includes(id)){
   const owl=id==='owlet',bat=id==='bat';
   for(const i of [-1,1])flip(i,28,()=>{
     g.translate(0,beat*2);
     if(bat){
       path('M7 29Q14 15 25 19Q22 25 25 33Q17 27 16 37Q11 32 9 39L6 35Z',ramp(16,23,'#bc8ad5',dark));
       path('M13 25L21 20L20 24L16 26L14 28ZM20 25L22 29L19 28Z',pale+'9c',0);
       curve('M9 29L22 20L16 32M22 20L23 28',dark,1.3);
     }else{
       path('M9 25Q20 23 24 16Q27 21 22 27L25 26Q25 32 20 33L22 33Q19 40 9 38Z',fur);
       path('M12 27L19 24L22 21L21 25L16 28ZM13 34L17 34L16 36Z',white+'ac',0);
       curve('M13 30L22 26M15 34L21 33',pale,1.44)
     }
   });
   if(!owl&&!bat){
      path('M20 33Q6 40 6 45Q10 42 14 45Q24 49 26 37Z',ramp(31,20,main,dark));
      path('M21 19Q14 8 24 7L24 12L32 7L31 11L39 8L36 18Z',ramp(3,14,honey,dark));
   }
   dot(28,36,9,10,fur,1.2);dot(29,38,6,6,pale);feet(28,43,bat?main:honey);
   if(bat)for(const i of [-1,1])flip(i,28,()=>{
     path('M5 18Q9 5 17 6Q19 21 12 23Z',fur);path('M9 18L15 10L13 18Z',rose,0)
   });
   dot(28,25,15,12,fur,1.3);
   for(const i of [-1,1]){
     if(owl)dot(30+6*i,25,6.6,7,pale,.61);
     else path('M'+(30+i*3)+' 22l'+(i*7)+' -3l'+(-i*2)+' 3Z',pale,0);
   }
   if(owl){
     for(const [x,y] of [[22,16],[29,14],[34,16],[24,39],[31,39]])curve('M'+x+' '+y+'l1.5 1 1.5 -1',dark,1.1)
   }
   face(30,26,6.7,bat?'nose':'beak');
 }else if(['clouddragon','dragonling'].includes(id)){
   const air=id==='clouddragon';
   const d='M25 42C12 51 3 '+(35+beat*2)+' 11 '+(26+beat*2);
   curve(d,edge,8);curve(d,ramp(24,22,main),5.6);
   dot(10,26+beat*2,4,4,pale,1);
   if(!air)path('M25 34Q14 23 6 20Q9 11 19 14Q23 19 25 34Z',fur);
   tummy(30);
   for(const i of [-1,1])flip(i,31,()=>{
      path('M5 19Q10 16 10 5Q17 11 11 21Z',ramp(5,14,honey,'#ee987d'),1.2);
      path('M9 22L20 16L17 23L20 25L10 28Z',fur,1.24);
   });
   if(air){
     for(let j=0;j<5;j++)dot(16+6*j,19-6*Math.sin(j*.68),5,5,cream,1);
   }
   path('M17 25Q18 14 31 14Q43 14 44 24Q52 24 50 31Q48 37 31 36Q16 36 17 25Z',ramp(14,22,main));
   path('M23 32Q28 29 36 29Q43 26 49 29Q51 36 36 35Q27 35 23 32Z',pale,0);
   path('M18 27L22 25L22 22L25 20L23 28L25 31L20 30Z',dark+'65',0);
   path('M31 19L33 17L35 19L33 20ZM36 17L37 16L39 18L38 19Z',pale,0);
   eye(29,24);eye(41,24,2.4);pix(45,28,2,1,edge);pix(43,32,4,1,dark);gloss(27,17);
 }else if(id==='hedgehog'){
   path('M12 43L5 38L9 36L3 30L7 29L5 20L11 21L11 14L18 15L21 9L25 14L30 10L33 17L39 16L42 25L33 43Z',ramp(10,34,main,dark));
   for(const [x,y] of [[10,24],[14,19],[15,26],[18,30],[9,32],[20,20],[23,14],[13,36],[27,19]])curve('M'+x+' '+y+'l2 3',pale,1.2);
   feet(27,45,pale);path('M19 36C19 14 39 15 43 27L51 34Q49 40 39 41Q26 51 19 36Z',cream);
   dot(24,24,4,4,main,1);dot(24,25,2,2,rose);eye(33,31);eye(43,30,1.9);dot(49,34,2.4,2,ink);dot(29,36,3,1.7,rose);
   dot(22,44,3.8,3.2,'#c98d76',1);dot(34,44,3.7,3.1,'#d7a278',1);
   g.translate(0,beat);path('M15 13Q10 2 22 11Q29 3 35 8Q31 14 23 12L19 15Z',ramp(5,12,'#bed969','#459981'),1.1);
 }else{
   const dog=id==='puppy',cat=id==='kitten',fox=id==='foxcub',bun=id==='bunny',squirrel=id==='squirrel',panda=id==='pandacub',raccoon=id==='tanuki';
   g.save();g.translate(0,beat);
   if(dog){
     const d='M25 42Q12 48 10 39Q8 31 16 32Q20 34 15 37';
     curve(d,edge,9);curve(d,main,6.6);curve('M13 33Q17 32 16 36',pale,5.2);
   }else if(squirrel){
     path('M25 43C8 51 -2 29 6 14C12 2 24 8 21 15Q19 21 14 17C9 15 13 11 15 13Q10 11 10 18C10 24 18 23 16 31Q20 39 25 31Z',ramp(9,35,main,dark));
     curve('M10 31Q3 18 11 11',pale,2.1)
   }else if(fox){
     path('M25 42Q3 49 4 20Q13 29 19 28L27 35Z',ramp(23,18,main));
     path('M5 23L15 29L11 31L14 36L8 34Z',pale,0);
   }else if(cat||raccoon){
     const d='M23 42Q6 48 7 33Q5 25 9 23';
     curve(d,edge,raccoon?11:7);curve(d,main,raccoon?8.6:4.7);
     if(raccoon){curve('M5 34L11 33M9 44L14 39',dark,3.8)}
     else curve('M7 28Q6 24 9 23',pale,4.7)
   }else if(bun)dot(16,39,5,5,pale,1);
   g.restore();
   const X=bun?26:panda?27:30;
   tummy(X);
   for(const i of [-1,1])flip(i,X,()=>{
     const gray=raccoon||panda;
     if(dog){
       path('M3 16Q6 6 14 8Q18 8 18 15L14 23L6 25Z',ramp(7,18,main,dark));
       path('M4 15L9 10L14 9L9 19L5 22Z',ramp(10,12,dark,edge),.68);
     }else if(squirrel){
       dot(12,13,5.3,6,ramp(7,12,main,dark),1.25);
       dot(12,14,2.7,3.8,pale)
     }else if(gray){
       dot(11,14,5.6,5.6,ramp(8,12,dark,edge),1.38);dot(11,14,3,3,panda?'#aab0cb':rose)
     }else if(bun){
       g.translate(beat,0);
       dot(7,14,4.3,11.8,cream,1.14,.28);
       dot(7,14,1.87,8,rose,0,.28)
     }else{
       const tip=dog?5:fox?4:8;
       path('M4 17Q9 '+(tip+2)+' 14 '+tip+'Q17 8 14 24Z',ramp(5,16,main),1.45);
       path('M7 16L13 '+(tip+4)+'L13 20Z',fox?dark:rose,0);
       if(fox)path('M10 10L14 5L15 12L13 10Z',edge,0)
     }
   });
   const faceY=bun?29:25;
   dot(X,faceY-1,15.3,bun?10.3:12.3,fur,1.43);
   g.save();g.translate(X,faceY-25);
   path('M-14 25L-12 21L-9 19L-10 23L-9 26L-11 25L-9 30L-11 29Z',dark+'6d',0);
   path('M4 15L9 17L10 19L7 18ZM9 20L11 20L12 22L10 21Z',pale+'95',0);
   if(!bun)path('M-13 28L-7 32L-1 33L9 32L6 34L-3 35L-9 33Z',edge+'36',0);
   g.restore();
   if(squirrel){path('M23 15L19 9L27 12L27 8L34 13L36 16Z',ramp(7,11,main,dark),.85);pix(26,12,4,1,pale)}
   if(fox||cat){
     path('M'+(X-13)+' 26l-4 2Q'+(X-12)+' 35 '+X+' 35Q'+(X+12)+' 36 '+(X+15)+' 28Q'+(X+7)+' 28 '+(X+2)+' 26L'+(X-3)+' 29Z',cream,0);
   }
   if(dog){
     path('M27 15Q31 12 34 15L36 24Q41 28 45 26Q44 36 32 36Q19 35 17 27Q25 28 29 24Z',cream,0);
     path('M17 25L22 24L20 26L25 26L22 28L18 28Z',mix(main,dark,.32),0);
     path('M37 18L41 20L40 21L36 20Z',pale,0)
   }
   if(panda||raccoon){
     for(const i of [-1,1]){
       dot(X+2+i*6.8,faceY,4.9,5.75,dark,0,-.55*i);
       dot(X+2+i*6.8,faceY,3.9,4.1,panda?'#655780':'#615579');
       dot(X+10*i,38,3,4,dark,1.12,-.33*i)
     }
   }
   if(cat)for(let i=-1;i<=1;i++)path('M'+(X+i*5)+' 14l4 0 -2 5Z',dark,0);
   if(squirrel){
     dot(X+3,30,7,5,pale);
     path('M23 35Q32 37 39 33L33 41L30 40L28 42Z',pale,0);
   }
   face(X+2.5,faceY,6.6);gloss(X-5,faceY-9);
   if(cat||bun||fox)for(const i of [-1,1])for(let j of [0,1])curve('M'+(X+10*i)+' '+(faceY+4+j*2)+'l'+6*i+' '+(j?1:-1),edge,.78);
   if(dog){
     dot(33,28,2.4,1.8,edge);
     pix(32,27,2,1,'#9689ab');dot(33,31,1.6,2.25,'#ea707b',.65);
     pix(27,30,1,1,dark);pix(25,29,1,1,dark);pix(39,29,1,1,dark);
   }
   if(dog){
     path('M23 36Q32 40 40 36L33 44Z',ramp(36,8,'#49c4bf','#4771a7'),1);
     pix(31,39,3,1,'#b7fff2');
   }
   if(fox)path('M24 13l6 1 -3 3Z',pale,0)
 }
 // Two samples per design unit. Keep the same visible footprint and use
 // the extra pixel steps for the small eyes and reflected light.
 const buf=g.getImageData(0,0,W,W),p=buf.data;
 // Resolve coverage once on the same ink grid as the fighters.
 const pigment=[1,3,5].map(i=>parseInt(mix(ink,dark,.31).slice(i,i+2),16));
 const solid=i=>p[i+3]>=121;
 for(let i=0;i<p.length;i+=4){
   p[i+3]=solid(i)?255:0;
   if(!p[i+3])continue;
   const x=(i/4)%W,top=!solid(i-4*W),bottom=!solid(i+4*W);
   const border=top||bottom||!x||x===W-1||!solid(i-4)||!solid(i+4);
   const bright=!solid(i-8*W)&&!bottom;
   const under=!solid(i+8*W);
   const bias=border?(top?.31:.57):0;
   const cool=under&&!bright?[-14,-11,6]:bright?[15,9,7]:[0,0,0];
   for(let j=0;j<3;j++){
     const ink=pigment[j];
     p[i+j]=Math.round(((1-bias)*p[i+j]+bias*ink+cool[j])/8)*8;
   }
 }
 g.putImageData(buf,0,0);tiles.set(key,c);return c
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
 shift(cv,offset*cv._w*face(cv),'',0);
 c.save();c.translate(Math.round(.5*n),Math.round((.5+sway-jump+(rest?.05:0))*n));
 const pad=id==='crab'||id==='octopus'||id==='phoenix'||id==='bat'?.93:1;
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
