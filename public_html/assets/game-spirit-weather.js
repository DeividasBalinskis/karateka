// Motion follows painted pixels. Registration is in the source image, before
// the camera crop. Water never samples the cabin, banks or platforms.
(function (A) {
'use strict';
if (!A) return;
const wide={
 1:["M420 0H890L856 98L770 112L720 79L550 144L514 77L454 65Z M117 169L170 131H301L245 181Z","M131 232H944V298H604L556 312V343L587 354V400H393L444 379L289 329L245 296L167 264Z M646 337H677V383H646Z M602 380H853V400H602Z M738 336H799V375H738Z"],
 3:["M110 0H936L890 139L692 165L465 90L350 14L208 99L90 135Z","M400 253L674 248L728 225H817L795 237H914L888 301L616 317L518 346L454 361L436 341L491 327L404 307L393 285L443 279Z"],
 5:["M0 0H905L868 130L661 132L631 82L583 126L413 133L259 115H0Z","M99 264L217 243L174 268L354 288L485 320L383 335L344 353L259 348L187 322L157 308L117 281Z"],
 6:["M293 0H900L841 119L770 147L689 125L640 164L425 187L346 154L285 104Z","M422 194H852L856 208H940L907 248L572 267L531 299L481 312L610 319L598 344H681L662 396H461L388 349L364 321L365 305L399 276Z M134 197L364 200L403 212L317 226Z M62 253L160 233L292 253L190 274Z M152 319L271 318L340 340L444 396H288L214 374Z M719 355L854 347L798 390H707Z",[[390,227,10,94],[411,216,3,28],[359,303,3,24]]],
 10:["M430 0H984L842 121L792 189L601 167L588 148L383 175L448 135L523 99Z"],
 11:["M0 0H218L190 95L128 172H0Z M260 0H933L626 84L453 128L338 86L317 28Z","M0 192H141L75 230L18 232L0 264Z M109 242L346 250L525 232L586 218L706 231L773 248L709 278L613 282L573 302L486 306L462 334L414 327L378 301L282 315L226 292L180 282L148 240Z M181 316L275 312L307 337L491 344L472 379L391 370L286 346Z M219 368L257 374L238 389L202 375Z"],
 12:["M390 0H883L766 76L634 39L461 110L424 73H311Z","M240 287L368 279L480 286L425 300H266Z M440 318H506L536 326L455 337L419 332Z M233 362L316 352L391 364L350 383H264Z",[[359,137,24,141],[391,309,39,20],[427,366,24,28,0,1]]],
 13:["M0 0H906V99L645 134L482 92L429 41L366 98L196 142L0 124Z","M320 327H431L380 348L464 358L441 377L299 346Z",[[222,229,13,51,13],[262,236,10,42,6],[277,292,19,30,7],[314,292,6,25]]],
 14:["","M233 211L912 214V277H578V308H548L395 396H233L120 361L88 329L192 325L308 322L266 296L233 287L220 245L193 249Z M372 399L571 309H591V400Z M638 339L683 302H730L777 332V400H634Z M816 329L855 307L902 315L944 341V400H810Z M586 360H899V400H586Z",[[131,245,13,51],[144,307,8,14]]],
 15:["M442 0H733L695 66L579 97L502 37L434 81L384 79Z M823 0H915L890 50H833Z","M213 309L321 290H383L475 311L506 328L593 324L589 356L578 357L554 339L471 350L447 372H393V400H312L264 363L224 344L290 333L272 308Z M192 312L220 307L212 341H203Z"],
 16:["M395 0H966L884 118L694 129L600 166L487 132L369 117L325 67Z","M561 171H605L595 182L639 184L618 204L557 197Z M585 214L566 226L619 239L585 254L602 242L554 226Z"],
 17:["M196 0H963L896 136L765 166L559 219L466 215L392 154H336L287 116L215 82Z","M163 276L233 264L460 253L468 226H933V269H577V399H266L208 359L194 322L157 299Z M576 369H897V400H576Z"],
 18:["M451 0H897L872 61L716 70L584 41L555 30L462 68Z M335 147L423 103L546 94L534 113L417 136Z","M454 294L438 305L452 309L428 318L499 335L482 349L422 365L503 388L517 394L390 399L382 362L466 344L406 308Z",[[244,107,30,51,16,1]]],
 19:["M473 0H850L899 41L751 135L625 138L528 91L512 99Z","M151 290H230L436 268L428 284L548 285L595 270L568 247H908V270H596L612 312H648V352L710 353V315H835V350H906L948 383H756L725 400H209L266 375L303 370L291 341L178 345L149 321Z",[[429,223,10,40],[568,164,24,47],[607,221,8,21]]],
 20:["M0 0H874L790 130L641 110L544 77L328 81L173 145L111 112L0 132Z","M249 198H487L703 206L816 227L711 271L546 290L513 346L424 319L353 295L237 287L302 267L201 265L140 241L321 234L277 218Z M166 240L115 247L214 277L233 270Z M217 363L294 348L371 362L310 381Z"]
};
const narrow={
 1:['M12 116H155L167 171L65 233H12Z','M0 334H163V365H0Z M0 467H66V503H0Z'],
 3:['M49 85H248L215 154L100 192L59 179Z','M59 354H140V382H59Z'],
 5:['M0 65H238L186 144L32 190Z','M86 350H103V366H86Z',[[92,489,19,23]]],
 6:['M0 47H230L153 145L0 209Z','M6 344H123V374H6Z M16 476H119V506H16Z',[[15,310,5,24]]],
 10:['M50 72H219L195 132L52 176Z','M124 338H138V349H124Z'],
 11:["M0 0H319V71L205 133L230 174L117 203L69 160L39 214H0Z","M0 257H131L57 328L126 345H0Z M36 394H68V473H36Z M0 498L139 478L42 538H0Z"],
 12:["M5 0H162L92 91L251 55L211 93L176 110L155 84L105 122L57 94H0Z","M40 327H117V344H66Z M47 399H76V460H35Z M0 470H121L6 565Z",[[60,139,14,77,2],[92,242,14,30],[87,290,15,28]]],
 13:["M74 43L218 0H320V157L211 135L152 92L91 151L53 154Z","M52 309H110V318H54Z M58 513H114V534H58Z",[[73,459,29,39],[154,558,47,37]]],
 14:["","M148 223H153L126 254L83 256L76 230Z M0 302H89L41 351H0Z M53 390H88V472H53Z M0 486H78V509H0Z",[[64,237,10,31]]],
 15:["M102 95L121 60L224 96L197 115L163 79Z","M94 331H144V355H94Z M99 412H142V447H99Z M111 506H154V532H111Z",[[120,301,17,26,-6],[114,458,41,33,5]]],
 16:["M50 0H103L156 115H264V149H6L43 123L31 57L66 59Z"],
 17:["M0 0H256L252 73L177 191L84 180L0 199Z","M0 340H157V372H0Z M0 457H101L35 516L90 567L0 606Z"],
 18:["M136 154L199 32L299 79L290 103Z M115 244L150 281L104 333L64 318Z","",[[123,235,5,21,0,true],[57,468,6,79,6,true]]],
 19:["M0 24H36L50 100H138L114 156L0 143Z","M0 301H77L52 340H0Z M46 389H78V434H46Z M0 490H91L63 547L0 537Z",[[77,241,10,35]]],
 20:["M0 42L151 0L175 92L117 119L44 187H0Z","M0 226L73 225L0 261Z M0 305L41 302L36 340H0Z M0 464L47 489L0 564Z"]
};
// Battle window [left, width, height], aligned with the top of the
// 1200 x 400 panorama. Masks use the same coordinates as the room.
const crops={"1":[0,552,400],"3":[54,540,400],"5":[0,533,400],"6":[0,526,400],"10":[238,518,282],"11":[15,540,400],"12":[0,545,400],"13":[0,482,400],"14":[0,555,400],"15":[35,539,400],"16":[0,493,400],"17":[12,555,400],"18":[0,550,400],"19":[0,574,400],"20":[0,552,400]};
const layer=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')};
// All effects are evaluated from the same clock. A screen that leaves
// combat and comes back picks up the weather without restarting the cycle.
function create(canvas,image,id,view='rooms',custom){
 const spec=custom||(view==='phone'?narrow:wide)[id];
 if(!spec)return null;
 const [sky,water,falls=[]]=spec,w=canvas.width=image.naturalWidth,h=canvas.height=image.naturalHeight;
 const out=canvas.getContext('2d'), phone=view==='phone', duel=view==='battle';
 const scale=duel?w/crops[id][1]:1, offset=duel?-crops[id][0]*scale:0;
 // Precompute the matte once. A stationary feather hides the edge of moving
 // cloud banks. Only horizontal rows inside the reflection may shimmer.
 function mask(d,r){
   if(!d)return;
   const a=layer(w,h),b=layer(w,h);
   a.setTransform(scale,0,0,scale,offset,0);a.fill(new Path2D(d));
   if(d===water&&!phone){
     a.globalCompositeOperation='destination-out';
     const occlusion=+id===17?[[277,331,70,21],[359,308,48,13]]:+id===19?[[349,364,35,16]]:[];
     for(const [x,y,rx,ry] of occlusion){a.beginPath();a.ellipse(x,y,rx,ry,0,0,Math.PI*2);a.fill()}
   }
   b.filter='blur('+r+'px)';b.drawImage(a.canvas,0,0);
   return b.canvas;
 }
 // Coordinates are painted-world pixels. Each effect is drawn from its own
 // clock, not a crop of the scene. The only sampled surface is water.
 const scene=+id, skyMask=mask(sky,5), lake=mask(water,.78), work=layer(w,h);
 const {sin,cos,PI,round,floor,abs,max,min}=Math;
 let seed=scene*3701+877;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function stamp(color){
   const b=layer(72,72),g=b.createRadialGradient(36,36,0,36,36,36);
   g.addColorStop(0,color);g.addColorStop(.58,color+'57');g.addColorStop(1,color+'00');
   b.fillStyle=g;b.fillRect(0,0,72,72);return b.canvas;
 }
 const warm=stamp('#ffb655'),mist=stamp('#fffafb'),ice=stamp('#98eaff'),pink=stamp('#fc91e6'),violet=stamp('#544482'),smoke=stamp('#776699');
 const origin=g=>g.setTransform(scale,0,0,scale,offset,0);
 const glow=(g,src,x,y,rx,ry,alpha)=>{
    g.globalAlpha=min(1,max(0,alpha));g.drawImage(src,x-rx,y-ry,2*rx,2*ry);
 };
 function glint(g,x,y,size,ink,alpha){
   x=round(x);y=round(y);const s=round(size);
   g.fillStyle=ink;g.globalAlpha=alpha;
   g.fillRect(x-s,y,s*2+1,1);g.fillRect(x,y-s,1,2*s+1);
   if(s>=3){g.globalAlpha=alpha*.68;g.fillRect(x-1,y-1,3,3)}
 }
 function composite(mat,a=0,b=h,amount=1){
   work.setTransform(1,0,0,1,0,0);
   work.globalAlpha=1;
   work.globalCompositeOperation='destination-in';work.drawImage(mat,0,0);
   work.globalCompositeOperation='source-over';out.globalAlpha=amount;
   out.drawImage(work.canvas,0,a,w,b-a,0,a,w,b-a);out.globalAlpha=1;
 }
 const night=[10,13,17,19].includes(scene);
 // A bank is a collection of irregular lobes. Each has a different rate of
 // growth. Density falls to zero before a lobe can be reused at the horizon.
 const breeze=[3,11,16,20].includes(scene)?1:-1;
 const cells=Array.from({length:phone?5:12},(_,i)=>{
   const span=(phone?49:95)+random()*(phone?45:142);
   const length=32+random()*17;
   const lobes=Array.from({length:8+floor(random()*9)},(_,j)=>{
     let x=random()-.5;const height=(.95-x*x*3.4)*(.46+.54*random());
     return [x,height,.12+random()*.19,random()*7];
   });
   return {span,lobes,length,hgt:(.108+.14*random())*span,x:phone?135:35+(i+.1)*77+random()*80,y:(phone?90:11)+(i*47%115),phase:random()};
 });
 // Turbulent density maps with an irregular windward edge and a shadow
 // calculated from nearby coverage along the direction of sunlight.
 const clamp=x=>max(0,min(1,x)),smooth=x=>x*x*(3-2*x);
 const noise=new Float32Array(256*256);
 for(let i=0;i<noise.length;i++)noise[i]=random();
 function fnoise(x,y){
   const j=floor(x),k=floor(y);
   const p=(j&255)+256*(k&255),d=smooth(x-j),e=smooth(y-k);
   return (1-e)*((1-d)*noise[p]+d*noise[(p+1)&65535])+e*((1-d)*noise[(p+256)&65535]+d*noise[(p+257)&65535]);
 }
 for(const [j,c] of cells.entries()){
   const W=192,H=72; c.puff=layer(W,H);
   const src=c.puff.createImageData(W,H),v=new Float32Array(W*H);
   const cold=night?[84,77,162]:[147,149,201],hot=night?[251,169,208]:scene===3?[251,254,255]:[255,226,194];
   const tilt=(.05+random()*.15)*breeze;
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){
     const a=x*.021+j*11+sin(y*.05)*.2,b=(y+tilt*(x-90))*.04;
     const amp=.49*fnoise(a,b)+.25*fnoise(2.4*a,2.4*b)+.16*fnoise(a*5,b*5)+.07*fnoise(a*10,b*10)+.03*fnoise(a*23,b*23);
     const dd=((x-94)/93)**2+((b-1.6)/1.42)**2;
     const density=clamp((amp-.36-.29*dd)*3.6)*clamp((H-y)/13)*clamp(y/8)*clamp(min(x,W-x)/23);
     v[y*W+x]=density;
     if(!density)continue;
     const light=clamp(.65+(density-(v[(y-7)*W+x-5]||0))*.78+.32*(1.16-b));
     const index=4*(y*W+x);
     for(let q=0;q<3;q++)src.data[index+q]=cold[q]+(hot[q]-cold[q])*light;
     src.data[index+3]=255*smooth(density);
   }
   c.puff.putImageData(src,0,0);
 }
 function skyAt(t){
   work.clearRect(0,0,w,h);origin(work);
   for(const [j,c] of cells.entries()){
     const u=(t/c.length+c.phase)%1;
     const x=c.x+breeze*(u-.5)*(phone?160:440),y=c.y+sin(t*.19+j)*4;
     const amount=sin(u*PI)**2*(night?.38:.73);
     const z=1+.14*sin(t*.32+j);
     work.globalAlpha=amount;
     work.drawImage(c.puff.canvas,x-c.span*z*.79,y-c.hgt,c.span*z*1.58,c.hgt*1.96);
     for(const [l,a,r,d] of c.lobes){
       const b=.64+.36*sin(d+t*.5);
       glow(work,mist,x+l*c.span*z*.8,y-a*c.hgt*.45,c.span*r*.76,c.hgt*.54*b,amount*(.038+.029*b))
     }
   }
   if(scene===17)curtain(t,false);
   if(night)for(let j=0;j<90;j++){
     const x=(j*273.63+30)%1000,y=(j*17.78+9)%139;
     const a=(.5+.5*sin(j*3.24+t*(.69+(j%8)*.16)))**3;
     if(a<.11)continue;
     if(j%4===0)glow(work,ice,x,y,7,7,.65*a);
     glint(work,x,y,a*(j%4?0:2),'#fff7dd',a);
   }
   if(scene===13&&!phone)for(let i=0;i<2;i++){
      const v=(t*.144+i*.63)%1;if(v>.17)continue;
      const x=805-262*v/.17+i*54,y=2+105*v/.17;
      for(let j=0;j<33;j++){
        work.globalAlpha=(1-j/33)**2*sin(v*PI/.17);
        work.fillStyle='#ffde9e';work.fillRect(round(x+2*j),round(y-j*.8),3,1)
      }
      glow(work,warm,x,y,12,8,sin(v*PI/.17));
   }
   if(scene===17&&!phone){
     work.globalCompositeOperation='destination-out';work.globalAlpha=1;
     const phase=work.createRadialGradient(358,66,23,358,66,32);
     phase.addColorStop(0,'black');phase.addColorStop(1,'#0000');work.fillStyle=phase;work.fillRect(325,33,66,66);
   }
   composite(skyMask);
 }
 // Aurora generated as rays above two folded curtains. Duplicate the light
 // field below the horizon at much lower strength with wave phase distortion.
 const veils=['#63ffce','#ba88ff'].map((h,i)=>{
    const b=layer(4,120),g=b.createLinearGradient(0,0,0,120);
    for(const [u,col] of [[0,'#883eff00'],[.46,h+'4c'],[.85,h+'b9'],[.94,i?'#f899ec':'#b0ffd5'],[1,h+'00']])g.addColorStop(u,col);
    b.fillStyle=g;b.fillRect(0,0,4,120);return b.canvas
 });
 function curtain(t,reflection){
   // Aurora stays suspended over the fjord. Slow, correlated folds,
   // diffuse high rays and a fainter reflection share the same light field.
   const span=phone?260:740,start=phone?-8:198;
   for(let j=1;j>=0;j--)for(let x=start;x<start+span;x+=2){
     const u=(x-start)/span,fade=sin(PI*u)**1.35;
     const fold=u*8.9+.38*sin(t*.23+u*5)+.28*sin(t*.36-u*13)+j*.66;
     const y=(phone?83:96)+27*sin(fold-2)+10*cos(fold*1.72+t*.2)-j*17;
     const ray=.74+.13*cos(fold*12+t*.9)+.09*sin(fold*19-t*.61);
     const length=116+18*cos(fold*1.4+t*.22)+9*sin(t*.6+fold*9);
     const power=fade*ray*(.64+.23*sin(fold*2-t*.47))*(j?.54:1);
     if(!reflection){
       work.globalAlpha=power;
       work.drawImage(veils[j],x,y-length,2,length);
     }else{
       work.globalAlpha=power*.048*clamp((565-x)/96);
       work.drawImage(j?pink:ice,x-15,200+.35*y+6*sin(x*.047+t),30,144);
     }
   }
 }
 // Pick real locations once. Thin streams get their own shimmer and tiny
 // ponds do not have to compete with the whole screen for sparkle samples.
 let first=h,last=0;
 const spots=[];
 if(lake){
   const data=lake.getContext('2d').getImageData(0,0,w,h).data;
   let count=0;
   for(let j=0;j<data.length;j+=4){
     if(data[j+3]<170)continue;
     const y=floor(j/(w*4));first=min(first,y);last=y+1;
     const slot=count<440?count:floor(random()*(count+1));count++;
     if(slot<440)spots[slot]=[(j/4)%w,y,random(),1.1+2.7*random(),random()];
   }
   spots.length=min(spots.length,round(16+count/300));
 }
 function waterAt(t){
   work.clearRect(0,0,w,h);
   // Counterpropagating waves refract the reflections by a different amount
   // along each row and break them into travelling specular fragments.
   for(let y=first;y<last;y++){
      const k=(y-first)/(last-first),d=(.88+1.6*k)*(phone?.45:1);
      const shift=round((sin(.501*y+t*2)+.55*cos(y*.24-1.42*t)+.6*sin(.09*y+t*1.28))*d);
      const iy=max(0,min(h-1,y+round((.59+.35*k)*sin(.28*y-1.6*t))));
      work.drawImage(image,0,iy,w,1,shift,y,w,1);
   }
   if(scene===17&&!phone)curtain(t,true);
   if(scene===11&&!phone){
     for(let i=0;i<126;i++){
       const q=(t*.47+i*.697)%1,x=406+((i*61)%259)-q*13;
       const y=276-35*max(0,(x-395)/270)**1.39+q*8+3*sin(x*.13+t);
       work.globalAlpha=sin(q*PI)**2*.67;work.fillStyle='#fefffa';
       work.fillRect(round(x),round(y),round(4+3*cos(i)),i%2+1);
     }
   }
   const gold=[1,5,11,13,15,19,20].includes(scene);
   for(const [x,y,v,s,c] of spots){
     const p=(t/s+v)%1;const a=sin(PI*p)**2;
     const pos=round(x+9*(p-.5)+3*cos(2*t+.45*y));
     const len=round((phone?7:22)*a*(.2+.8*c));
     work.globalAlpha=(.15+.22*c)*a;work.fillStyle=gold?'#fff5b9':'#c5fbff';
     work.fillRect(pos-(len>>1),y,len,1);
     if(c>.74){work.fillRect(pos+2,y+2,round(len*.3),1);if(c>.92)glint(work,pos,y,a*2,'#fffbee',a*.96)}
     work.globalAlpha=.135*a;work.fillStyle='#293577';work.fillRect(pos-5,y+1,len,1);
   }
   composite(lake,first,last,.77)
 }
 const drift=({
   1:[[530,190,154,16]],3:[[319,101,110,16],[549,181,137,19]],5:[[287,157,150,15]],
   6:[[543,177,150,13]],10:[[692,252,116,22],[458,272,153,16]],
   11:[[561,140,159,12]],12:[[379,260,131,22],[708,222,194,44],[771,380,137,36]],
   13:[[401,221,155,24]],14:[[385,201,156,14]],15:[[762,229,187,45],[449,109,125,18]],
   16:[[480,134,166,19]],17:[[499,211,172,10]],
   18:[[471,238,93,33],[721,246,195,32],[737,385,181,23]],19:[[700,232,181,23]],
   20:[[604,163,120,21]]
 })[scene]||[];
 const plumes=({
   3:[[75,182,32,55,7]],15:[[185,261,-23,80,14],[529,296,29,60,14]],
   16:[[383,163,23,37,5]],20:[[480,101,96,132,27],[1127,54,30,72,8]]
 })[scene]||[];
 const lamps=({
   1:[[302,205,27,23],[213,174,109,78]],3:[[328,64,68,39]],5:[[316,44,138,84],[629,101,24,12]],
   6:[[438,175,102,57]],10:[[203,221,48,37],[575,165,65,21]],11:[[242,54,45,36],[64,168,77,64]],
   12:[[193,101,121,84]],13:[[422,93,43,21]],14:[[297,47,146,67,0],[584,161,80,57,1],[142,160,79,56,2]],
   15:[[104,227,39,39],[232,144,99,68]],16:[[106,130,114,77],[322,208,88,31]],
   17:[[187,207,36,21],[340,220,35,20],[358,66,74,57,1]],18:[[283,72,90,55]],
   19:[[260,106,131,60],[393,166,65,42,1],[536,251,26,23,2],[140,213,35,19],[91,326,58,27,2],[266,317,42,24],[395,306,25,24,1]],
   20:[[480,105,73,28],[55,151,84,66]]
 })[scene]||[];
 function vapor(t,x,y,dx,height,r,dark){
   for(let j=0;j<26;j++){
     const v=(t/(5.2+1.6*sin(j*4))+j*.381966)%1,b=sin(v*PI)**1.35;
     const radius=r*(.26+v*(.85+.22*sin(t*1.41+j)));
     const x0=x+dx*v*v+.51*r*sin(9*v-t*1.21+x)*v;
     const x1=x0+radius*.67*cos(v*5.36+j),y1=y-height*v+radius*.35*sin(5*v+j);
     glow(out,dark?smoke:mist,x1,y1,radius,radius*1.21,.41*b);
     glow(out,dark?pink:mist,x1-radius*.44,y1-radius*.56,radius*.79,radius*.64,.21*b);
     if(dark&&v<.55)glow(out,warm,x1,y1,radius*.95,radius*1.14,(.55-v)*.5);
   }
 }
 function waterfall(t,x,y,width,height,curve=0,behind=false){
   // Continuous threads begin at the lip and stretch under acceleration.
   // Their density travels down the same paths, so there are no falling blocks.
   const fade=min(1,height/50),plunge=x+curve;
   const band=max(2,round(width*.37));
   for(let j=0;j<band;j++){
     const u=(j+.5)/band-.5,phase=j*3.821;
     out.fillStyle=j%4?'#ecffff':'#9ec1eb';
     for(let v=0;v<height;v+=3){
       const f=v/height,flight=Math.sqrt(f+.05);
       const ripple=sin(14*flight-t*(4.4+.12*j)+phase);
       const a=.5+.36*ripple+.13*cos(26*flight-t*9+j);
       out.globalAlpha=a*(j%4?.64:.42)*min(1,v/5+.09,(height-v)/7);
       const sx=x+curve*Math.sqrt(f)+u*width*(1+.25*f)+f*sin(t*2+j+flight*4)*1.3;
       out.fillRect(round(sx),y+v,max(1,round(width/band*.72)),min(3,height-v))
     }
   }
   if(behind)return;
   const r=max(width*.84,6),yy=y+height;
   for(let j=0;j<19;j++){
     const u=(j*.618+t/(1.36+(j%5)*.24))%1;
     const side=sin(j*315.6);
     const z=r*(.32+.92*u);
     glow(out,mist,plunge+r*(.26+1.42*u)*side,yy-z*u*(.88+.77*fade),z,z*.83,.42*sin(PI*u)**1.18);
     const q=(j*.723+1.21*t)%1;
     out.fillStyle='#fffbec';out.globalAlpha=.94*sin(PI*q);
     out.fillRect(round(plunge+r*side*q*1.56),round(yy-(2+fade*11)*(1+sin(j)*.7)*q*(1-q)*4),1,1);
   }
   for(let j=0;j<3;j++){
     const v=(t*.66+j/3)%1;
     out.strokeStyle='#e2faff';out.globalAlpha=sin(PI*v)*.47;out.lineWidth=1;
     out.beginPath();out.ellipse(plunge,yy+1+2*v,r*(.28+1.49*v),r*(.035+.19*v),0,0,PI*2);out.stroke();
   }
 }
 const pollen=Array.from({length:scene===19?108:53},(_,i)=>[random()*904,random(),random(),random(),random()]);
 function air(t){
   for(const [j,[x,y,rx,ry]] of drift.entries()){
     const u=t*.41+j*2;
     glow(out,mist,x+.31*rx*sin(u*.64),y+5*sin(u),rx,ry,.22+.109*cos(u));
     glow(out,mist,x-.39*rx*cos(u*.78),y-6,rx*.83,ry*.78,.15+.121*sin(u));
   }
   for(const [x,y,dx,h,r] of plumes)vapor(t,x,y,dx,h,r,scene===20&&x<800);
   for(const [j,[x,y,w,h,tint]] of lamps.entries()){
     const wave=sin(t*(scene===19?1.98:.91)+1.4*j)+.42*cos(t*2.39+j);
     glow(out,tint===2?pink:tint===1?ice:warm,x,y,w*(1+.14*wave),h,(scene===19?.33:.20)+.12*wave)
   }
   if(scene===14||scene===5){
     out.save();out.translate(scene===14?286:308,scene===14?21:40);out.rotate(-.43+.058*sin(t*.58));
     for(let i=0;i<5;i++){
       glow(out,i%2?mist:warm,i*34-83,100,11+3*i,130,.26+.177*sin(t*.88+i));
     }
     out.restore();
   }
   if(scene===16){
     // The four sail frames turn together on the painted central cap.
     out.save();out.globalAlpha=.95;out.translate(272.4,141.3);out.scale(.89,1);
     out.rotate(t*.22+.048*sin(t*.71)-.73);
     for(let j=0;j<4;j++){
       out.rotate(PI/2);out.fillStyle='#774337';out.fillRect(-1.25,0,2.5,54);
       out.fillStyle='#ffe2a1';out.fillRect(-1.07,0,.8,53);
       out.fillStyle='#ffecc2a3';out.fillRect(1,14,7,39);
       out.fillStyle='#8c533a';out.fillRect(7.7,14,.91,40);
       out.fillRect(3.8,14,.7,39);
       for(let v=14;v<55;v+=5)out.fillRect(-1.5,v,10,1.04)
     }
     out.fillStyle='#64392c';out.beginPath();out.arc(0,0,4.2,0,PI*2);out.fill();
     out.fillStyle='#ffd38e';out.fillRect(-1.4,-1.4,2.8,2.8);out.restore();
     // A slant of light crosses the rear of the terrace.
     out.save();out.beginPath();out.moveTo(506,302);out.lineTo(562,273);out.lineTo(673,245);out.lineTo(894,245);out.lineTo(932,267);out.lineTo(932,301);out.closePath();out.clip();
     const g=out.createLinearGradient(775,237,775,283);
     g.addColorStop(0,'#61407968');g.addColorStop(1,'#755f9100');out.globalAlpha=.78;out.fillStyle=g;out.fillRect(500,237,450,72);
     glow(out,warm,663+52*sin(t*.4),275,154,26,.17+.08*sin(.81*t));out.restore()
   }
   if(scene===11){
     const u=sin(t*.93);glow(out,mist,242,54,19,15,.34+.3*u);
     out.save();out.translate(242,54);out.rotate(.24*cos(t*.93));
     glow(out,warm,u*97,0,abs(u)*156,11,.19*abs(u));out.restore()
   }
   if(scene===13)glint(out,424+round(27*cos(t*.62)),94+round(25*sin(t*.62)),4,'#fff6b8',(.5+.5*cos(t*2.46))**2);
   if(scene===14)for(const [i,[x,y]] of [[40,20],[94,109],[151,59],[314,95],[208,165],[142,267],[238,293],[168,234]].entries()){
     let a=(.5+.5*sin(i*3.9+t*1.83))**4;glow(out,ice,x,y,21,17,.8*a);glint(out,x,y,5*a,'#fffdf9',a)
   }
   const leaf=[1,5,15].includes(scene);
   for(const [j,[x,v,d,e,p]] of pollen.entries()){
     const f=(t/(4.7+6.6*d)+v)%1;
     if(leaf&&j%2){
       const xx=x*.71+113*f+24*sin(f*9+v*12),yy=60*p+334*f+13*sin(7*f+j);
       const a=sin(PI*f)**.77;
       out.globalAlpha=.91*a;out.fillStyle=scene===1?'#ffcddd':scene===5?'#ffcd58':'#ff793d';
       out.fillRect(round(xx),round(yy),round(1+abs(sin(t*2+j))*4),2);
       out.fillStyle=scene===1?'#dc73a7':'#ce5755';out.fillRect(round(xx-1),round(yy+1),2,1);continue;
     }
     const right=x>585,xx=scene===20&&j<18?480+64*f+23*sin(j+f*6):x+13*sin(t*.7+j)+19*f;
     const yy=scene===20&&j<18?102-f*91:scene===19?(j%2?243:363)-f*178-63*p:
       scene===17?338*f+32*p:scene===14?272-198*f+57*sin(j):358-96*f-167*p;
     const fade=sin(f*PI)**1.6*(.61+.39*cos(2*t+j))*(right?.57:1);
     if(fade<.08||xx>960)continue;
     glow(out,scene===14||scene===17?ice:warm,xx,yy,7,7,.81*fade);
     glint(out,xx,yy,(scene===19?2.45:1.55)*fade,'#fff9d8',fade)
   }
 }
 return function(t){
   out.clearRect(0,0,w,h);
   if(skyMask)skyAt(t);
   if(lake&&last>first)waterAt(t);
   out.save();origin(out);
   if(!phone)air(t);
   else {
     if(scene===20)vapor(t,138,150,56,59,12,true);
     if(scene===15)vapor(t,42,339,18,57,15,false);
     if(scene===11)glow(out,warm,74,181,30,17,.4+.28*cos(t*1.3));
     if(scene===19||scene===14){
       for(const [x,y] of scene===19?[[48,181],[86,214],[250,501],[33,258]]:[[44,158],[129,65],[81,288]]){
         glow(out,scene===19?warm:ice,x,y,27,18,.27+.13*cos(t*1.7+x));
         glint(out,x+6*sin(t+x),y-13+9*cos(t*.6+y),1.8,'#ffffcd',.4+.38*sin(t+x));
       }
     }
   }
   for(const fall of falls)waterfall(t,...fall);
   out.restore();
 };
}
const live=new Map(),quiet=matchMedia('(prefers-reduced-motion: reduce)');
let job=0;
function tick(){
 job=0;
 if(document.hidden||quiet.matches)return;
 const t=performance.now()/1000;
 for(const [node,rec] of live){
   if(!node.isConnected){live.delete(node);continue}
   if(rec.draw&&node.offsetWidth)rec.draw(t);
 }
 if(live.size)job=setTimeout(tick,40);
}
function resume(){if(!job)tick()}
function mount(host,url,id,view){
 const node=host.querySelector(':scope > .sp-weather')||document.createElement('canvas');
 if(!url){live.delete(node);node.remove();return}
 if(live.get(node)?.url===url)return;
 node.className='sp-weather';node.dataset.view=view;node.width=1;
 if(!node.parentNode)host.insertBefore(node,host.querySelector(':scope > i'));
 const state={url},img=new Image();live.set(node,state);
 img.onload=()=>{
   if(live.get(node)!==state)return;
   state.draw=create(node,img,id,view);
   resume();
 };
 img.onerror=()=>{if(live.get(node)===state)mount(host,null)};
 img.src=url;
}
document.addEventListener('visibilitychange',resume);
quiet.addEventListener('change',resume);
A.weather={create,mount,crops};
})(window.GameArt);
