/* Ink Shadow companion study. No DOM, image loading, game state, RAF or effects.
 * Angles are degrees. Authoring grid 400x400 within each original visible box.
 * Hinges rotate in actual image coordinates so lengths remain unchanged. */
(function(host){
'use strict';
const paper='#fff9ed',cool='#f9f8fa',char='#16151c',ink='#141119';
const eye=(x,y,w,h,base=paper,t=0,lid=ink)=>({x,y,w,h,base,t,lid});
// Hinge, mask, ambient swing, pet response, rest angle, rate, lag, child hinges.
const joint=(x,y,path,a,p,s,r=1,lag=0,children=[])=>({x,y,path,a,p,s,r,lag,children});
const rig=(period,eyes,...parts)=>({period,eyes,parts});
const specs={
 foxcub:rig(3.92,[eye(334,77,13,9)],
  joint(309,173,[-8,-8,408,-8,408,207,378,185,334,178,303,165,250,171,209,127,82,132],1.45,-4,8,1,0,[
   joint(258,99,[63,44,187,39,243,79,259,99,228,123,74,134],4,6,9,.68,-.57)]),
  joint(205,308,[-8,141,148,136,188,132,237,172,244,227,217,264,210,302,170,317,102,329,72,381,-8,380],1.65,1.8,.7,.73,-1.2)),
 clouddragon:rig(4.33,[eye(313,80,12,8,cool,.19)],
  joint(175,152,[-6,-8,408,-8,408,139,220,150,184,147,168,158,168,226,123,217,88,231,-6,215],1.9,-4,8,1,0,[
   joint(248,45,[102,-8,246,-8,240,41,204,52,136,59,102,60],4.7,6,-6,.76,-1.45)]),
  joint(214,314,[-8,225,129,213,208,292,225,312,202,343,234,405,-8,405],3.7,5,-1.3,.82,-1.15)),
 dragonling:rig(3.68,[eye(340,90,11,8,cool,.34)],
  joint(326,160,[8,-8,408,-8,408,163,362,157,324,159,295,173,243,159,246,112,239,87,211,66,106,51,8,84],1.8,-3.3,7),
  joint(247,174,[-8,88,104,52,183,58,223,75,243,111,233,162,270,195,234,217,191,227,150,254,123,228,114,221,69,226,83,187,-8,171],2.65,2,-2.7,.87,-.47),
  joint(163,309,[-8,181,70,180,93,191,89,217,111,225,164,252,184,257,156,309,119,370,-8,395],2.1,2.2,0,.68,-1.18)),
 kitten:rig(3.65,[eye(292,81,13,9,'#ede6ed',.26)],
  joint(265,159,[-8,-8,408,-8,408,131,302,154,270,149,212,164,170,134,166,83,-8,81],1.45,-5.7,9,1,0,[
   joint(210,66,[-8,0,119,0,177,32,193,68,174,89,-8,77],4,5,-6,.83,-.25)]),
  joint(318,235,[348,154,404,143,404,293,323,281,320,240],3.5,-6,8,.77,-.7),
  joint(82,351,[-8,86,137,83,184,151,156,214,105,275,96,340,66,366,-8,367],4.4,-5.7,-1,.71,-1.2)),
 puppy:rig(3.38,[eye(331,94,16,14,'#efe7dc',-.17)],
  joint(302,170,[-8,-8,408,-8,408,182,339,170,312,159,236,203,197,173,176,145,129,134,-8,139],1.5,-4.5,8,1,0,[
   joint(235,77,[-8,24,164,22,224,53,235,77,206,93,142,113,-8,126],4,7,-4,.79,-.56)]),
  joint(136,291,[-8,160,146,140,189,163,199,217,158,244,114,303,99,351,113,391,109,410,-8,410],2.5,2.45,.8,1.42,-.45)),
 squirrel:rig(3.01,[eye(315,81,16,16,char,0,paper)],
  joint(294,151,[183,-8,408,-8,408,144,341,157,296,145,252,159,210,149],1.52,-3.2,7),
  joint(193,316,[-8,67,197,64,222,141,224,217,202,243,182,302,147,385,141,408,-8,405],1.45,1.6,.6,.62,-1.1),
  joint(300,241,[333,172,358,146,408,146,408,285,361,282,305,250],2.6,-4.8,2.4,1,-.38)),
 axolotl:rig(4.07,[eye(342,112,17,17,cool,.18)],
  joint(288,197,[0,-8,408,-8,408,206,336,198,290,184,236,206,185,204,133,158,66,156,8,159],1.32,-3,6,1,0,[
   joint(281,75,[66,-8,250,-8,287,68,261,64,190,41,125,30,66,68],5.4,3,-7,.89,-.5),
   joint(248,144,[54,164,82,125,133,100,211,118,250,128,239,181,212,182,179,155,121,152],4.1,5,0,.89,-1.67)]),
  joint(175,319,[-8,144,54,165,122,161,185,206,194,251,169,298,128,359,54,387,-8,381],2,2,-1,.74,-.98)),
 tanuki:rig(4.17,[eye(340,88,14,15,char,.03,paper)],
  joint(310,162,[191,-8,408,-8,408,168,335,157,294,155,257,164,219,162,205,104,197,86],1.76,-4.2,6.6),
  joint(150,237,[-8,10,169,6,200,102,205,127,204,196,160,213,130,243,104,304,120,375,107,407,-8,404],1.6,1.6,.6,.68,-1.03)),
 bunny:rig(3.94,[eye(342,100,16,15)],
  joint(299,182,[-8,-8,408,-8,408,169,352,184,302,177,255,184,170,216,122,244,76,293,59,321,57,364,31,373,-8,369],1.4,-4.3,5.3,1,0,[
   joint(292,77,[-8,-8,315,-8,301,63,288,78,201,81,154,91,85,80,-8,141],1.8,2.2,-4.1,.71,-.27),
   joint(278,115,[-8,142,93,91,179,93,273,87,266,122,208,175,127,229,66,300,51,366,-8,369],1.45,3.9,-2.5,.71,-1.32)])),
 owlet:rig(4.24,[eye(308,86,21,15,'#fff5df',.08)],
  joint(267,151,[8,-8,408,-8,408,151,341,155,279,138,202,151,130,144,61,161,29,174],1.82,-4.8,7.3,1,0,[
   joint(256,57,[11,37,115,-8,256,-8,265,54,176,69,125,124,27,147],3,4,-3,.72,-1.53)]),
  joint(185,211,[-8,180,128,166,182,194,208,242,137,315,82,367,67,409,-8,410],1.68,2,.4,.82,-.67)),
 bat:rig(3.67,[eye(287,122,14,13,'#c6b7a4',.15)],
  joint(251,187,[91,-8,312,-8,324,74,330,116,328,147,306,177,254,182,214,178,193,134,178,82,112,39],1.5,-4.4,7),
  joint(197,235,[-8,55,103,63,172,79,187,172,206,212,194,267,134,337,106,407,-8,407],2.51,4.7,-1,.87,-.73),
  joint(301,222,[340,111,397,95,406,409,303,403,312,328,306,257,298,211],-3.1,-4.6,1,.87,-.96)),
 phoenix:rig(4.04,[eye(331,90,14,11)],
  joint(308,165,[-8,-8,408,-8,408,163,343,165,310,150,266,184,219,179,194,147,160,136,90,134,69,166,43,186,26,202,-8,202],1.82,-5.1,7,1,0,[
   joint(276,72,[71,-8,256,-8,278,47,262,79,192,65,121,63,60,73],3.3,4.4,-2,.68,-.89)]),
  joint(162,290,[-8,215,37,206,80,154,142,139,203,177,170,235,142,308,161,370,139,402,-8,402],1.4,1.6,.3,.77,-1.6)),
 hedgehog:rig(3.43,[eye(328,170,15,12)],
  joint(278,199,[213,122,309,112,407,145,406,251,337,259,296,235,229,199,210,155],1.44,-2.3,3.8),
  joint(221,101,[0,-8,308,-8,296,69,279,91,214,78,144,61,61,68,-8,86],1.3,1.4,-1,.78,-1.06)),
 pandacub:rig(4.44,[eye(279,112,12,17,char,.14,paper)],
  joint(219,192,[112,-8,411,-8,409,243,349,240,278,218,221,184,169,159,141,128,126,104],1.5,-3.3,4,1,0,[
   joint(307,186,[308,169,338,122,407,109,407,247,340,245,316,201],4.7,5.3,-1.1,.94,-1.45)]),
  joint(241,266,[258,220,341,223,341,332,236,319,226,276],2.7,-5,4,1,-.38)),
 turtle:rig(5.26,[eye(338,49,16,19,paper,-.19)],
  joint(293,153,[253,-8,411,-8,412,157,327,176,287,145,263,107,260,74],1.66,-3.3,6.8),
  joint(223,208,[166,223,219,182,258,199,266,259,236,338,216,411,88,411,101,347],3.7,3.2,1.9,.86,-.97),
  joint(312,225,[272,227,320,192,406,214,407,413,310,399,281,294],-3.4,-5.5,-1.8,.86,-.47)),
 // R15b: naujas teptuku pieštas krabas (pets/crab.webp, .ai/anim/Batch35/R15/r15b-pack.cjs). Juda tik žnyplės - kiekviena apie savo riešą;
 // glostomas abi trumpai praskečia į šonus, miegant nuleidžia į vidų. Akys ant stiebelių - tik voko mirktelėjimas
 crab:rig(3.74,[eye(183.5,148.6,13.4,15.5,'#a4592e'),eye(249.9,148.1,12.9,15,'#a4592e')],
  joint(77.9,177,[-8,-8,212.9,-8,212.9,60.4,184.9,84.1,150.6,120.3,122.5,157.4,101.6,184.3,76.6,194.6,48.1,189.4,25.8,168.8,-8,148.1],1.4,-5,3.5,1,0),
  joint(328.7,186.3,[215.6,33.5,276.2,8.8,408,8.8,408,170.3,370.6,199.7,338.5,202.8,311.8,189.4,289.5,161.5,263.7,122.3,237,96.5,215.6,75.9],-1.3,5,-3.5,.94,-.55)),
 octopus:rig(4.15,[eye(214,118,20,20,'#dfd5c6',.06),eye(273,106,6,14,'#413141',.2,paper)],
  joint(178,166,[49,-8,301,-8,300,145,263,161,205,155,135,166,91,143,60,101],1.02,-1.95,2.4),
  joint(253,206,[274,134,410,96,408,236,351,236,293,222,247,188],-5.3,-4.2,3.8,.82,-.38),
  joint(92,167,[-8,29,60,37,77,120,117,161,94,179,-8,141],4.6,6,-3,.86,-1.37),
  joint(116,245,[-8,225,47,234,88,236,132,227,97,278,45,346,-8,349],4.4,7,1.9,.77,-2.1),
  joint(268,259,[249,233,326,247,363,232,414,229,412,365,347,337,284,291],-3.5,-4,1,.77,-.21)),
 jellyfish:rig(4.76,[eye(266,82,20,15,paper,.04)],
  joint(193,129,[-8,-8,408,-8,408,171,333,146,265,131,171,124,80,186,25,202,-8,198],.98,-1.5,2.1),
  joint(112,201,[-8,214,74,207,136,182,117,224,56,280,29,312,25,342,-8,346],5.2,6,1.6,.81,-.19),
  joint(166,230,[12,341,42,303,79,284,154,215,196,188,195,222,147,305,136,390,90,405,13,401],3.8,4.4,.51,.81,-1.35),
  joint(315,186,[296,151,384,158,412,200,412,406,310,394,339,271,327,238],-4,-6,-2,.81,-2.2))
};
const sat=x=>Math.min(1,Math.max(0,x)),smooth=x=>sat(x)**2*(3-2*sat(x));
function prepare(id,image,r,make){
  const spec=specs[id];if(!spec||!image||!r||!make)return null;
  const [x0,y0,bw,bh]=r[5],ratio=Math.min(1,512/Math.max(bw,bh));
  const w=Math.round(bw*ratio),h=Math.round(bh*ratio),sx=w/400,sy=h/400;
  const surface=(a,b)=>{const cv=make(a,b);cv.width=a;cv.height=b;return cv;};
  const source=surface(w,h),init=source.getContext('2d');
  init.imageSmoothingQuality='high';
  init.drawImage(image,x0,y0,bw,bh,0,0,w,h);
  function lid(e){
    // Re-ink the eyelid over the iris. Clip it to the original silhouette.
    const x=Math.floor((e.x-e.w-8)*sx),y=Math.floor((e.y-e.h-8)*sy);
    const ww=Math.ceil(2*(e.w+8)*sx),hh=Math.ceil(2*(e.h+8)*sy),cv=surface(ww,hh),g=cv.getContext('2d');
    g.save();g.translate(e.x*sx-x,e.y*sy-y);g.scale(sx,sy);g.rotate(e.t);
    g.beginPath();g.ellipse(0,0,e.w+2,e.h+2,0,0,Math.PI*2);g.fillStyle=e.base;g.fill();
    g.beginPath();g.moveTo(-e.w*.85,-.13*e.h);g.quadraticCurveTo(-.07*e.w,.54*e.h,.85*e.w,-.15*e.h);
    g.strokeStyle=e.lid;g.lineWidth=Math.min(e.h*.72,Math.max(5.3,e.w*.34));g.lineCap='round';g.stroke();g.restore();
    g.globalCompositeOperation='destination-in';g.drawImage(source,-x,-y);
    return {cv,x,y};
  }
  function layer(cv,def,x,y,eyes,order){
    const g=cv.getContext('2d'),kids=[];
    for(const j of def.children||[]){
      const points=[];
      for(let i=0;i<j.path.length;i+=2)points.push([j.path[i]*sx,j.path[i+1]*sy]);
      const pad=9,u=Math.max(0,Math.floor(Math.min(...points.map(p=>p[0])))-pad),v=Math.max(0,Math.floor(Math.min(...points.map(p=>p[1])))-pad);
      const wd=Math.min(w,Math.ceil(Math.max(...points.map(p=>p[0])))+pad)-u;
      const ht=Math.min(h,Math.ceil(Math.max(...points.map(p=>p[1])))+pad)-v;
      const part=surface(wd,ht),q=part.getContext('2d');
      function trace(c,ox,oy){
        c.beginPath();for(const [a,b] of points)c.lineTo(a-ox,b-oy);c.closePath();
      }
      trace(q,u,v);q.fillStyle='#000';q.fill();q.lineWidth=10;q.lineJoin='round';q.stroke();
      q.globalCompositeOperation='source-in';q.drawImage(cv,x-u,y-v);q.globalCompositeOperation='source-over';
      trace(g,x,y);
      const next=eyes.filter(e=>g.isPointInPath(e.x*sx-x,e.y*sy-y));
      eyes=eyes.filter(e=>!next.includes(e));
      g.save();g.globalCompositeOperation='destination-out';g.fillStyle='#000';g.fill();g.restore();
      kids.push(layer(part,j,u,v,next,order+1));
    }
    return {cv,x,y,def,kids,lids:eyes.map(lid)};
  }
  // Lid masks must sample the uncut source. Keep a second copy only during preparation.
  const base=surface(w,h);base.getContext('2d').drawImage(source,0,0);
  const root=layer(base,{children:spec.parts},0,0,spec.eyes,0);
  function draw(c,n,t,o={}){
    const still=!!o.still,sleep=o.pose==='sleep',calm=sleep||o.pose==='meditate',pat=sat(o.pet||0);
    const pace=(still?0:t/1000)/spec.period,cycle=pace*2*Math.PI+(o.phase||0);
    const blink=((pace*.74+.31+(o.phase||0))%1+1)%1;
    const closed=calm?1:Math.max(pat,still?0:smooth(1-Math.abs(blink-.69)/.022));
    const k=(o.fit||.8)*n/r[4],gain=still?0:(sleep?.32:calm?.58:1);
    c.save();if(o.flip)c.scale(-1,1);
    c.translate((x0-r[2])*k,(y0-r[3])*k);c.scale(k*bw/w,k*bh/h);
    function paint(node){
      const a=node.def;c.save();
      if(a.path){
        const ph=cycle*a.r+a.lag;
        const breath=gain*(a.r===1?1-.78*pat:1)*(.82*Math.sin(ph)-.18*Math.cos(2*ph+.27));
        const angle=(a.a*breath+a.p*pat*(sleep?.35:1)+(sleep?a.s:calm?a.s*.35:0))*Math.PI/180;
        c.translate(a.x*sx,a.y*sy);c.rotate(angle);c.translate(-a.x*sx,-a.y*sy);
      }
      c.drawImage(node.cv,node.x,node.y);
      if(closed>0&&node.lids.length){
        c.save();c.globalAlpha*=closed;for(const e of node.lids)c.drawImage(e.cv,e.x,e.y);c.restore();
      }
      for(const child of node.kids)paint(child);c.restore();
    }
    paint(root);c.restore();
  }
  return {draw};
}
// GameArt pat action uses offsets from a monotonic t0, in ms.
function contact(a,t,still=false){
  if(!a||a.n!=='pat')return 0;
  const dt=t-a.t0;
  if(![dt,a.c0,a.c1].every(Number.isFinite)||dt<0)return 0;
  if(still)return +(dt>=a.c0&&dt<=a.c1);
  return smooth((dt-a.c0+150)/150)*smooth((a.c1+220-dt)/220);
}
// Crown UV in each original visible art box, measured on the touched pose.
// Offset from the planted pivot in canvas-size units, including the requested fit.
const crowns={"foxcub":[0.835,0.14014],"clouddragon":[0.77,0.1333],"dragonling":[0.8725,0.1749],"kitten":[0.7125,0.11955],"puppy":[0.6475,0.14366],"squirrel":[0.77,0.10841],"axolotl":[0.7925,0.16349],"tanuki":[0.8675,0.11304],"bunny":[0.8225,0.15263],"owlet":[0.8025,0.09109],"bat":[0.7625,0.25843],"phoenix":[0.805,0.13797],"hedgehog":[0.89,0.37604],"pandacub":[0.7125,0.13804],"turtle":[0.81,0],"crab":[0.541,0.445],"octopus":[0.435,0.00306],"jellyfish":[0.545,0.01757]};
function head(id,r,flip=false,fit=.8){
  const u=crowns[id];if(!u||!r||!r[5])return null;
  const [x,y,w,h]=r[5],k=fit/r[4];
  return [(x+u[0]*w-r[2])*k*(flip?-1:1),(y+u[1]*h-r[3])*k];
}
// specs - tik peržiūrai (r15b-pack.cjs piešia akių vokus ir žnyplių kontūrus ant krabo)
const api={prepare,contact,head,ids:Object.keys(specs),specs};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else host.PetMotion=api;
})(globalThis);
