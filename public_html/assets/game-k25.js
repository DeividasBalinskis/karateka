(function(api){
"use strict";
const window={};
// Living strands: hair that burns away like a candle flame, a tail that moves like a snake.
// One ribbon per strand. Nothing here changes the body drawing and nothing repeats: there is no loop to see.
//
// How it works, root -> tip:
//   1. SHAPE   every strand is a chain of N short links of constant length. Each link has only a direction, so a strand can never stretch, shrink or tear.
//   2. WAVE    a wave travels from the root to the tip and never back. Small at the root, large at the tip. Every strand has its own phase and pace.
//   3. LAG     link i feels what the root did i * lag seconds ago. Walking, stopping and turning reach the tip late by themselves.
//   4. FLOW    the painted strokes slide towards the tip for ever: two copies of the same picture, half a period apart, each one invisible at the moment it jumps back.
//   5. BURN    moving noise eats the tip, small wisps break off, rise and go out.
// Everything is a pure function of time t: the same t always gives the same picture (easy to test, no explosions after a slow frame).
(function (root) {
  'use strict';
  const VS = `attribute vec2 p; attribute vec3 q; uniform vec2 size; varying vec3 v; void main(){ v=q; gl_Position=vec4(p/size*vec2(2.,-2.)+vec2(-1.,1.),0.,1.); }`;
  const FS = `precision highp float; varying vec3 v; uniform sampler2D tex; uniform vec4 row; uniform float clock,cycle,flow,burn,seed,alpha; uniform vec2 wob;
  float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  vec4 take(float s,float y){ return texture2D(tex,vec2(row.x+clamp(s,.004,.996)*row.y,row.z+clamp(y,.01,.99)*row.w)); }
  vec4 sampleInk(float t){
    float s=v.x, y=v.y;                                                          // s: 0 root .. 1 tip, y: across
    y+=(n(vec2(s*5.-t*1.1,seed))-.5)*wob.x*s+(n(vec2(s*13.-t*2.3,seed+7.))-.5)*wob.y*s*s;   // the edge licks like a flame
    float a=fract(.5+t*flow/.16), b=fract(a+.5), k=abs(2.*a-1.);                  // two-phase flow, flow 0 = the picture as painted
    vec4 c=mix(take(s-.16*(a-.5),y),take(s-.16*(b-.5),y),k);
    float e=n(vec2(s*6.-t*1.5,y*3.+seed))*.65+n(vec2(s*15.-t*2.6,y*6.+seed))*.35;   // noise that travels outwards
    float hot=smoothstep(.42,1.02,s)*burn; c*=mix(1.,smoothstep(hot-.22,hot+.1,e),step(.001,burn));
    return c*alpha*v.z;
  }
  void main(){
    vec4 c=sampleInk(clock);
    if(cycle>0.0 && clock>cycle-1.6)c=mix(c,sampleInk(clock-cycle), smoothstep(cycle-1.6,cycle,clock));
    gl_FragColor=c;
  }`;
  function program(gl) {
    const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    gl.linkProgram(p); return p;
  }
  // smooth random value without a visible period, -1 .. 1
  const drift = (t, k) => (Math.sin(t * .61 + k * 1.7) + Math.sin(t * .37 + k * 4.1) * .8 + Math.sin(t * 1.03 + k * 2.3) * .5) / 2.3;
  /** One wind for the whole picture: hair, tails, belts, leaves, mist. Positive blows to the right. */
  const wind = (t, power) => power * (.62 + .38 * drift(t, 3));

  class Strands {
    constructor(gl, sheet, list) {
      this.gl = gl; this.p = program(gl); this.list = list; this.u = {}; for (const n of ['size', 'tex', 'row', 'clock', 'cycle', 'flow', 'burn', 'seed', 'alpha', 'wob']) this.u[n] = gl.getUniformLocation(this.p, n);
      this.tex = this.texture(sheet); this.buf = gl.createBuffer(); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    texture(img) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; }
    /** Points of one strand at time t. at(t) gives where its root is: {x, y, r} */
    chain(s, t, at, power) {
      const P = s.pts, N = P.length - 1, now = at(t), cs = Math.cos(now.r || 0), sn = Math.sin(now.r || 0), w = wind(t, power), out = [];
      let x = now.x + P[0][0] * cs - P[0][1] * sn, y = now.y + P[0][0] * sn + P[0][1] * cs; out.push([x, y]);
      const L = s.len / N;
      for (let i = 1; i <= N; i++) {
        const k = i / N, past = t - k * s.lag, a = at(past), b = at(past - .04), vx = (a.x - b.x) / .04, vy = (a.y - b.y) / .04;     // what the root did a moment ago
        let dx = (P[i][0] - P[i - 1][0]) / L, dy = (P[i][1] - P[i - 1][1]) / L; const rx = dx * cs - dy * sn; dy = dx * sn + dy * cs; dx = rx;
        const g = Math.pow(k, 1.25), sway = s.amp * g * Math.sin(s.pace * t - s.waves * 6.283 * k + s.phase) + s.amp * .45 * g * Math.sin(s.pace * 1.73 * t - s.waves * 10.4 * k + s.phase * 2.1);
        const c = Math.cos(sway), z = Math.sin(sway); [dx, dy] = [dx * c - dy * z, dx * z + dy * c];
        dx += (w * s.wind - vx * s.drag) * g; dy += (s.weight - vy * s.drag) * g;                                                   // wind, pull against the movement, gravity
        const m = Math.hypot(dx, dy) || 1; x += dx / m * L; y += dy / m * L; out.push([x, y]);
      }
      return out;
    }
    ribbon(pts, s, from = 0, to = 1, fade = null) {
      const C = 6, n = pts.length, v = [], row = [];
      for (let i = 0; i < n; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, k = from + (to - from) * i / (n - 1), r = [];
        for (let j = 0; j <= C; j++) { const y = j / C, o = y < .5 ? (2 * y - 1) * s.w0 : (2 * y - 1) * s.w1; r.push([pts[i][0] - dy / m * o, pts[i][1] + dx / m * o, k, y, fade ? fade(i / (n - 1)) : 1]); } row.push(r);
      }
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < C; j++) { const a = row[i][j], b = row[i + 1][j], c = row[i][j + 1], d = row[i + 1][j + 1]; v.push(...a, ...b, ...c, ...c, ...b, ...d); }
      return new Float32Array(v);
    }
    mesh(v, s, t, o) {
      const gl = this.gl, u = this.u; gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, v, gl.DYNAMIC_DRAW);
      const p = gl.getAttribLocation(this.p, 'p'), q = gl.getAttribLocation(this.p, 'q'); gl.enableVertexAttribArray(p); gl.enableVertexAttribArray(q); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 20, 0); gl.vertexAttribPointer(q, 3, gl.FLOAT, false, 20, 8);
      gl.uniform4f(u.row, 0, 1, (s.row + .015) / s.rows, .97 / s.rows); gl.uniform1f(u.clock, t); gl.uniform1f(u.cycle, this.repeat||0); gl.uniform1f(u.flow, s.flow); gl.uniform1f(u.burn, o.burn); gl.uniform1f(u.seed, s.seed); gl.uniform1f(u.alpha, o.alpha); gl.uniform2f(u.wob, s.lick, s.lick * .7); gl.drawArrays(gl.TRIANGLES, 0, v.length / 5);
    }
    /** at(t): the root of this group (head for hair, hips for a tail). view: [width, height] in drawing pixels */
    draw(t, at, o) {
      const gl = this.gl; gl.useProgram(this.p); gl.uniform2f(this.u.size, o.view[0], o.view[1]); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.uniform1i(this.u.tex, 0);
      for (const s of this.list) {
        if (o.only && !o.only(s)) continue; const pts = this.chain(s, t, at, o.wind); this.mesh(this.ribbon(pts, s), s, t, { burn: s.burn, alpha: s.alpha ?? 1 });
        for (let k = 0; k < s.wisps; k++) this.wisp(s, t, at, o, k);
      }
    }
    /** A small piece of the tip that breaks off, floats on, gets thin and goes out. Born again and again at its own moment. */
    wisp(s, t, at, o, k) {
      const life = 1.15 + .5 * ((k * 37 + s.seed * 11) % 10) / 10, at0 = t / life + k / s.wisps + s.seed * .37, age = at0 - Math.floor(at0), born = t - age * life, gen = Math.floor(at0);
      const rnd = n => { const v = Math.sin((gen * 12.9898 + k * 78.233 + s.seed * 37.7 + n * 4.1)) * 43758.5453; return v - Math.floor(v); };
      const pts = this.chain(s, born, at, o.wind), N = pts.length - 1, i = Math.round(N * (.62 + .24 * rnd(1))), len = Math.max(5, Math.round(N * .2)), seg = pts.slice(Math.max(0, i - len), i + 1), a = pts[i - 1], b = pts[i], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const go = 26 + 34 * rnd(2), mx = (b[0] - a[0]) / m * go * age + wind(t, o.wind) * 46 * age, my = (b[1] - a[1]) / m * go * age - 16 * age * age, rise = Math.sin(age * 5 + rnd(3) * 6) * 4 * age, thin = { ...s, w0: s.w0 * (.55 - .35 * age), w1: s.w1 * (.55 - .35 * age) };
      const moved = seg.map((p, j) => { const e = j / (seg.length - 1); return [p[0] + mx * (1 + .25 * e), p[1] + my + rise * e]; });
      this.mesh(this.ribbon(moved, thin, .6, .95, e => Math.sin(Math.PI * Math.min(1, Math.max(0, e)))), thin, t, { burn: .35 + .5 * age, alpha: .62 * Math.sin(Math.PI * Math.pow(age, .6)) });
    }
  }
  // Two behaviours, nothing else to tune at first
  const KIND = {
    flame: { amp: .30, pace: 2.5, waves: .95, lag: .34, drag: .0042, wind: .28, weight: -.05, flow: .085, burn: .95, lick: .26, wisps: 2 },   // hair, mane, feathers, flame tails
    snake: { amp: .27, pace: 1.55, waves: .80, lag: .42, drag: .0023, wind: .10, weight: .03, flow: 0, burn: 0, lick: 0, wisps: 0 },          // tails, trunks, tentacles, long ears
    cloth: { amp: .13, pace: 2.1, waves: .60, lag: .22, drag: .0050, wind: .16, weight: .35, flow: 0, burn: 0, lick: 0, wisps: 0 },            // belt ends, ribbons
  };
  root.Strands = Strands; root.STRAND_KIND = KIND; root.strandWind = wind;
})(typeof window !== 'undefined' ? window : globalThis);



/* Gate 2. Painted, immutable strips from an idle master. Use in front of strands.js.
   Each chain keeps its total length; configure once per model. The tint applies
   only to coloured ink. White, shadows and the rest of the sprite are unchanged. */
(function(host){
  const mix=(a,b,t)=>a+(b-a)*t, smooth=k=>k*k*(3-2*k);
  function configure(rows,tuning={}){
    return rows.map(source=>{
      const c={...tuning[source.kind],...tuning[source.id]},p=source.pts[0];
      const factor=c.length??1,width=c.width??1,turn=c.rotate??0;
      const pts=source.pts.map(([x,y])=>[
        p[0]+(c.x||0)+factor*((x-p[0])*Math.cos(turn)-(y-p[1])*Math.sin(turn)),
        p[1]+(c.y||0)+factor*((x-p[0])*Math.sin(turn)+(y-p[1])*Math.cos(turn))]);
      const row={...source,pts,len:source.len*factor,w0:source.w0*width,w1:source.w1*width};
      for(const field of ['pace','lag','wind','drag','flow','lick','burn','wisps','weight','amp','ink','phase','waves'])if(c[field]!==undefined)row[field]=c[field];
      return row
    })
  }
  function applyInk(image,rows){
    const c=document.createElement('canvas');c.width=image.width;c.height=image.height;
    const g=c.getContext('2d');g.drawImage(image,0,0);
    for(const s of rows){
      if(!s.ink && s.id!=='f')continue;
      const y=Math.floor(s.row*c.height/s.rows),buf=g.getImageData(0,y,c.width,Math.floor(c.height/s.rows)),a=buf.data;
      // The last lock borders the collar. Leave the garment outside its UV mask.
      if(s.id==='f'){
        for(let i=0;i<a.length;i+=4){
          const x=(i/4%c.width)/c.width,z=Math.floor(i/4/c.width)/buf.height;
          if(x<.40)a[i+3]*=Math.max(0,Math.min(1,(z-.585+.65*Math.max(0,x-.25))*13));
        }
      }
      if(!s.ink){g.putImageData(buf,0,y);continue}
      const rgb=s.ink.match(/[0-9a-f]{2}/gi).map(q=>parseInt(q,16));
      for(let i=0;i<a.length;i+=4){
        const lo=Math.min(a[i],a[i+1],a[i+2]),sat=Math.max(a[i],a[i+1],a[i+2])-lo;
        if(sat<16)continue;
        for(let j=0;j<3;j++)a[i+j]=lo+sat*rgb[j]/Math.max(...rgb);
      }
      g.putImageData(buf,0,y)
    }
    return c
  }
  class Stream extends host.Strands{
    constructor(gl,image,rows,tuning){
      const list=configure(rows,tuning);
      super(gl,applyInk(image,list),list);this.full=list;
      this.calm=list.map(s=>({...s,amp:s.amp*.28,wisps:0,lick:s.lick*.20,flow:s.flow*.16,burn:s.burn*.2}));
    }
    chain(s,t,at,power){
      let pts=super.chain(s,t,at,power),sec=this.repeat;
      // This joining pass is for looping movies only. Keep the live wind aperiodic.
      if(sec&&t>sec-1.6){
        const w=smooth(Math.min(1,(t-sec+1.6)/1.6)),b=super.chain(s,t-sec,at,power);
        const length=s.len/(pts.length-1),out=[pts[0]];
        for(let j=1;j<pts.length;j++){
          const [x,y]=[0,1].map(k=>mix(pts[j][k]-pts[j-1][k],b[j][k]-b[j-1][k],w));
          const f=length/Math.hypot(x,y);out.push([out[j-1][0]+f*x,out[j-1][1]+f*y])
        }
        pts=out
      }
      if(this.inspect&&!this.wisping)this.inspect(s,pts);
      return pts
    }
    wisp(s,t,at,o,k){
    this.wisping=true;
    const c=this.repeat;this.wispOpacity=c?Math.min(1,t*3,(c-t)*3):1;
    try{super.wisp(s,t,at,o,k)}finally{this.wisping=false}
    }
    mesh(v,s,t,o){super.mesh(v,s,t,this.wisping?{...o,alpha:o.alpha*this.wispOpacity}:o)}
  }
  host.InkStrips={configure,Stream,applyInk}
})(window);


const {InkStrips,strandWind}=window;
const clip01=x=>Math.max(0,Math.min(1,x)),ease=x=>clip01(x)**2*(3-2*clip01(x));
const mix=(x,y,k)=>x+(y-x)*k, TAU=2*Math.PI;

class LivingInk extends InkStrips.Stream {
 chain(s,t,at,power){
   if(s.id!=='t')return super.chain(s,t,at,power);
   const p=at(t),r=[p.x+s.pts[0][0],p.y+s.pts[0][1]],n=42,L=s.len/n,pts=[r];
   const calm=this.list===this.calm;
   const sample=(sec,k)=>{
     const lag=sec-k*.62,wind=strandWind(lag,power);
     const past=at(t-k*.62),b=at(t-k*.62-.06);
     const vx=(past.x-b.x)/.06,vy=(past.y-b.y)/.06;
     const amp=(calm?.22:1)*(.21+.55*ease(k*2.35));
     // Pull out of the pelvis, dip, turn upward, then roll off the tip.
     return Math.PI-.33+.60*Math.sin(Math.PI*k)-.18*k+
       amp*(.84*Math.sin(2.42*lag-4.1*k+.45)+.20*Math.sin(3.2*lag-6.1*k+2.7))+
       .14*Math.sin(5.236*lag-1.2*k)*(.9-.42*k)+
       .25*wind*k+.0013*Math.max(-220,Math.min(220,vy))*k-.00036*(vx-165)*k+(p.bend||0);
   };
   for(let i=1;i<=n;i++){
     const k=(i-.5)/n,u=pts.at(-1),repeat=this.repeat;
     let a=sample(t,k);
     if(repeat&&t>repeat-1.6)a=mix(a,sample(t-repeat,k),ease((t-repeat+1.6)/1.6));
     const h=Math.min(1,Math.max(0,(u[1]-(p.ground||9999)+80)/83));a=mix(a,Math.max(Math.PI+.15,a),ease(h));
     pts.push([u[0]+L*Math.cos(a),u[1]+L*Math.sin(a)])
   }
   if(this.inspect&&!this.wisping)this.inspect(s,pts);
   this.lastTail=pts;return pts
 }
 plume(t,at,opt){
   const s=this.list.find(o=>o.id==='t'),spine=this.chain(s,t,at,opt.wind),calm=this.list===this.calm;
   if(calm)return;
   for(const [name,j,len,dir,width,alpha] of [['c',23,178,1,10,.88],['a',26,165,-1,12,.94],['d',28,140,.18,7,.80]]){
      const lock=this.list.find(r=>r.id===name),u={...lock,w0:width,w1:width*1.25,lick:.18,burn:.92,flow:.096};
      const z=[spine[j]],count=23;
      for(let i=1;i<=count;i++){
        const f=i/count,index=Math.min(41,j+i-1),a=spine[index],b=spine[index+1],k=1.94*t-6*f+dir;
        let wob=Math.sin(k);
        if(this.repeat&&t>this.repeat-1.6)wob=mix(wob,Math.sin(k-1.94*this.repeat),ease((t-this.repeat+1.6)/1.6));
        let v=(Math.atan2(b[1]-a[1],b[0]-a[0])+TAU)%TAU;v=mix(v,Math.PI,ease((f-.28)*1.6)*.52)+dir*(.23-.13*f)+wob*.35*f;
        const p=z.at(-1);
        z.push([p[0]+len/count*Math.cos(v),p[1]+len/count*Math.sin(v)])
      }
      this.mesh(this.ribbon(z,u,0,1,f=>ease(f*4)*(1-ease((f-.73)*3.7))),u,t,{alpha,burn:u.burn})
   }
 }
}





// clockShift: real time minus film time now. flow -1 while the film runs backwards (R12: standing up after petting), film0 - film time now
let clockShift=0,flow=1,film0=0;
function breath(t,f){
 t=film0+clockShift+flow*(t-film0);
 if(!['E0','M','D7'].includes(f.id))return 0;
 const rest=f.id==='D7',omega=rest?1.54:1.88;
 return -(rest?1.35:2.55)*(.5-.5*Math.cos(t*omega+.16*Math.sin(.82*t)));
}
function pointAt(t,key){const f=held||cels[pick(t).id],p=f[key];return [p[0],p[1]+(key==='head'?breath(t,f):0)]}
function dynamics(t,layer,f){
 const key={tail:'hip',hair:'head',cord:'belt'}[layer],root={hair:[401,300],tail:[356,466],cord:[406,395]}[layer];
 const a=f[key],lookup=new Map(),ang=layer==='hair'?f.rotate:0;
 const avg=raw=>{
   const sums=[0,0];let total=0;
   for(let j=-3;j<=3;j++){
    const p=pointAt(raw+j*.037,key),w=[1,3,6,8,6,3,1][j+3];sums[0]+=w*p[0];sums[1]+=w*p[1];total+=w
   }return sums.map(n=>n/total)
 };
 const p=avg(t),r=Math.cos(ang),u=Math.sin(ang);
 const clamp=(x,limit)=>Math.min(limit,Math.max(-limit,x));
 // The painted roots remain hidden. Only the exposed lengths carry inertia.
 const x=a[0]+clamp(p[0]-a[0],layer==='tail'?17:layer==='hair'?7:0);
 const y=a[1]+(layer==='hair'?breath(t,f):0)+clamp(p[1]-a[1],layer==='tail'?14:layer==='hair'?4:0)*(layer==='hair'&&breath(t,f)?0:1);
 return raw=>{
   if(lookup.has(raw))return lookup.get(raw);
   const v=avg(film0+flow*(raw-clockShift-film0)),a0={x:(x+.38*(v[0]-p[0]))/m.unit-root[0]*r+root[1]*u,y:(y+.31*(v[1]-p[1]))/m.unit-root[1]*r-root[0]*u,r:ang,ground:(G-6)/m.unit,bend:['D5','D6','D7','F7'].includes(f.id)?.07:0};
   lookup.set(raw,a0);return a0
 }
}

function flourish(g,t,beat){
 const hit=timeline.find(s=>s.id===(beat==='punch'?'A5':'B2')),age=t-hit.t;
 if(age<-.018||age>.113)return;
 const u=ease((age+.018)/.131);
 g.save();
 const kick=beat==='kick',end=kick?[677,143]:[580,236];
 g.translate(end[0],end[1]);g.rotate(kick?-.81:.096);
 for(let i=0;i<6;i++){
   const drift=u*19+3*Math.sin(i*17),y=(i-2.5)*5.4,reach=85+i*8-32*u;
   g.globalAlpha=(1-u)*(.68-.05*i);g.fillStyle=i===3?'#15746d':'#111d26';
   g.beginPath();g.moveTo(-2-drift,y);g.quadraticCurveTo(-45-drift,y-3.5,-reach,y+5+(kick?14:1));g.quadraticCurveTo(-56-drift,y+1.6,-2-drift,y);g.fill()
 }
 g.restore()
}



function bed(g,t,f,reduced,painted){const c=g,s0=0,sleep=1;if(sleep>.001){
  c.save();c.globalAlpha=sleep;c.translate(0,G-4+7*(1-sleep));
  if(!painted){const pad=c.createLinearGradient(0,-6,0,16);pad.addColorStop(0,'#e7e4cf');pad.addColorStop(.59,'#a9bcb7');pad.addColorStop(1,'#789695');
  c.beginPath();c.roundRect(202,-5,402,19,10);c.fillStyle=pad;c.fill();
  c.lineWidth=1.6;c.strokeStyle='#475859';c.stroke();c.beginPath();c.moveTo(206,4);c.quadraticCurveTo(418,7,601,3);c.strokeStyle='#586f6c';c.stroke();
  for(let x of [227,567]){c.fillStyle='#284d51';c.fillRect(x,-5,6,18);c.fillStyle='#d2c49a';c.fillRect(x+7,-5,2,18)}
  }c.restore();
  if(!reduced&&f.id==='D7')for(let j=0;j<6;j++){
   const elapsed=t-s0-.74-.57*j;if(elapsed<0)continue;const a=(elapsed%(6*.57))/1.56;if(a<0||a>1)continue;
   c.save();c.globalAlpha=Math.min(1,a*8,(1-a)*5)*.84;c.translate(547+11*Math.sin(a*4+j*.7),388-100*a);
   c.rotate(.1*Math.sin(6*a));c.font='italic 600 '+(13+11*a)+'px Georgia';c.fillStyle='#326469';c.fillText('z',0,0);c.restore()
  }
 }
}


// Single shared renderer. Destination ownership (clearing, scaling, pets) stays with the game.
const CW=848,CH=512,G=459,PX=424,m={unit:.85};
let active=null,held=null,timeline=[],cels={};
const stamps={punch:'A5',kick:'B2',block:'B7',hit:'C1'};
const pick=t=>{let i=0;while(i+1<timeline.length&&timeline[i+1].t<=t+1e-8)i++;return timeline[i]};
function atPhase(state,action,p,red){
  // Map game contact to 40% while keeping the film's relative exposure times.
  if((state==='fight'||state==='train')&&Object.hasOwn(stamps,action)){
    const steps=timeline.filter(s=>s.action===action);
    const a=steps[0].t,b=steps[steps.length-1].t,hit=steps.find(s=>s.id===stamps[action]).t;
    const t=p<=.4?a+(hit-a)*p/.4:hit+(b-hit)*(p-.4)/.6;
    return red?{id:p>=.35&&p<=.6?stamps[action]:'A7'}:{t};
  }
  if(state==='pet'){
    if(red)return {id:'G4'};
    // The film has the seated hold before G4. Skip most of that hold here.
    const sit=timeline.find(s=>s.action==='sit').t;
    const seat=timeline.find(s=>s.id==='M').t;
    const [a,b]=timeline.filter(s=>s.id==='G7').map(s=>s.t+s.d/2);
    const start=timeline.find(s=>s.id==='G4').t;
    const end=timeline.find(s=>s.label==='sleep').t;
    // R12: action 'sit' - already seated (meditating): M, the two strokes, back to M. Otherwise sits down and afterwards stands up again
    const down=action==='sit';
    if(p<.14)return down?{id:'M'}:{t:sit+(seat-sit)*p/.14};
    if(p<.16)return {id:'M'};
    if(p<.4)return {t:start+(a-start)*(p-.16)/.24};
    if(p<.65)return {t:a+(b-a)*(p-.4)/.25};
    if(down)return {t:b+(end-.001-b)*(p-.65)/.35};
    // Standing start: the hand comes back (G7, G6, G5, G4 - the still G4 hold shortened), M, then the real sit keys in reverse
    // (M, C6, C5, E4, C4) to the stance it started from: E0, in training C4 (next to A7 in the film)
    const g4=timeline.filter(s=>s.id==='G4').pop().t,mp=timeline.filter(s=>s.id==='M').pop().t;
    if(p<.80)return {t:b+(g4+.1-b)*(p-.65)/.15};
    if(p<.86)return {t:mp-.1+.2*(p-.80)/.06};
    const lo=action==='train'?sit+.001:sit-.06;
    return {t:seat-(seat-lo)*(p-.86)/.14,dir:-1};
  }
  if(!red&&((state==='meditate'&&action==='sit')||(state==='sleep'&&action==='lie'))){
    const from=timeline.find(s=>s.label===state).t;
    const to=timeline.find(s=>s.id===(state==='meditate'?'M':'D7')).t;
    return {t:from+(to-from)*p};
  }
  // R12: training rest A7, like fight - every beat ends on A7 (A3 is replaced by A7 in the film, see load())
  return {id:state==='sleep'?'D7':state==='meditate'?'M':state==='fight'||state==='train'?'A7':'E0'};
}
function fresh(r){
  if(active!==r||!r.meta||!r.gl||r.gl.isContextLost())return false;
  try{
    r.S=new LivingInk(r.gl,r.sheet,r.meta.rows,r.meta.settings);
    if(!r.gl.getProgramParameter(r.S.p,r.gl.LINK_STATUS)||r.gl.getError()!==r.gl.NO_ERROR)throw Error('WebGL');
    return r.ready=true;
  }catch{r.S=null;r.ready=false;return false}
}
function release(){
  const r=active;if(!r)return;
  active=null;held=null;cels={};timeline=[];
  r.ready=false;r.abort.abort();
  if(r.S&&r.gl&&!r.gl.isContextLost()){
    r.gl.deleteBuffer(r.S.buf);r.gl.deleteTexture(r.S.tex);r.gl.deleteProgram(r.S.p);
  }
  if(r.gl)r.gl.getExtension('WEBGL_lose_context')?.loseContext();
  if(r.stage)r.stage.width=r.stage.height=1;
  r.stage=r.S=r.gl=r.meta=r.atlas=r.sheet=null;
}
async function load(r){
  try{
    const base=new URL(r.base||'./',document.baseURI);
    if(!base.pathname.endsWith('/'))base.pathname+='/';
    const stage=r.stage=document.createElement('canvas');
    stage.width=CW;stage.height=CH;
    const gl=r.gl=stage.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true,premultipliedAlpha:true});
    if(!gl)return false;
    stage.addEventListener('webglcontextlost',e=>{e.preventDefault();r.ready=false;r.S=null});
    stage.addEventListener('webglcontextrestored',()=>fresh(r));
    const at=n=>{const u=new URL(n,base);u.search=base.search;return u.href};   // base ?v= - prie visų trijų failų
    const image=async n=>{const img=new Image();img.src=at(n);await img.decode();return img};
    const [meta,atlas,sheet]=await Promise.all([
      fetch(at('k25.json'),{signal:r.abort.signal}).then(response=>{if(!response.ok)throw Error('JSON');return response.json()}),
      image('k25.webp'),image('k25-ink.png')
    ]);
    if(active!==r||atlas.naturalWidth!==meta.size[0]||atlas.naturalHeight!==meta.size[1]||!meta.timeline.every(s=>meta.cels[s.id]))return false;
    Object.assign(r,{meta,atlas,sheet});timeline=meta.timeline.map(s=>s.id==='A3'?{...s,id:'A7'}:s.action==='sit'&&s.id==='F6'?{...s,id:'C6'}:s);cels=meta.cels;
    tailor(atlas,cels);
    return fresh(r);
  }catch{return false}
}
function preload(base=''){
  if(active&&active.base===base)return active.ready?Promise.resolve(true):active.loading;
  release();
  const r=active={base,ready:false,abort:new AbortController()};
  return r.loading=load(r);
}
// Vienkartiniai piešti K25 kelnių kontūrai. Koordinatės toje pačioje 848 × 512 scenoje
// kaip atlasas. Atskirai apvestas kiekvienas atramos ir lenkimosi kampas. Pėdos, delnai,
// diržas ir ant audinio likę balti potėpiai išlaiko savo vietas. Nėra mastelio kaitos.
const rearLift=[
  'M661 252 Q606 277 578 292 C549 306 522 307 526 338 C530 362 539 379 527 397 Q518 421 504 435 L505 438 H565 V330 L666 280Z',
  'M470 326 Q477 344 492 363 C499 377 481 399 481 421 Q481 433 477 435 L469 438 H442 V322Z'
];
const pantCuts={
  G1:[
    'M502 313 Q528 351 524 383 C517 401 515 421 501 437 H540 V314Z',
    'M464 360 Q485 373 480 397 Q477 427 474 436 L465 437 L458 411Z',
    'M411 349 Q419 365 404 379 Q389 392 370 396 L367 377 L392 351Z',
    'M381 418 Q448 401 459 366 L467 367 L454 406 L399 426 L383 426Z'
  ],
  G2:[
    'M516 320 C511 338 529 352 519 380 Q517 414 500 437 H538 V317Z',
    'M462 394 Q478 394 476 410 L474 434 L462 435Z',
    'M441 368 Q457 351 456 341 L445 332 L426 315 L417 361Z',
    'M444 392 Q465 397 480 398 L474 405 L443 402Z'
  ],
  G3:[
    'M532 337 Q519 345 521 367 Q520 402 501 435 L534 436 V344Z',
    'M459 333 C481 356 492 362 480 393 Q474 409 475 434 H453 V331Z'
  ],
  E2:[
    'M571 289 Q524 314 524 330 C526 357 541 367 502 436 H569 V326Z',
    'M463 312 C479 333 491 352 484 387 Q478 411 479 432 L463 432Z'
  ],
  B2:[...rearLift],
  B3:[...rearLift],
  C4:[
    'M321 336 Q304 363 334 400 Q345 420 359 428 L355 449 L289 425 V333Z',
    'M375 423 Q370 404 364 383 Q361 370 392 356 L423 366 L405 424Z',
    'M424 357 C445 365 466 369 464 380 Q454 411 455 428 H429Z',
    'M461 315 C522 355 497 386 481 433 H524 V341 L498 330Z'
  ],
  E4:[
    'M305 349 Q301 396 366 435 V448 L286 449Z',
    'M387 429 Q381 418 376 394 Q374 384 389 377 L405 378 L393 433Z',
    'M417 376 Q447 384 453 394 Q442 414 440 425 L419 426Z',
    'M516 376 Q493 418 460 433 L461 438 L513 441 L534 398Z'
  ]
};
// R17I: D4 (gulantis, galva nuleista) - po tikru žandikauliu atlase matėsi antras, mažesnis baltas snukis (x 473-491, y 307-314). Ištrinamas tik jis.
// R17I2: viena tolydi apatinio žandikaulio linija - nuo gerklės (454,316) įgaubtu lanku į žandikaulį, jo apačia (~475,307) iki snukio galo (488,300);
// po ja viskas iki y 324 ir iki x 503 (ir antro snukio nuotrupos dešiniau galo) ištrinama. Be stataus krašto ties gerkle. Plona tušo linija - tik
// palei šią liniją ant likusių taškų; tikras žandikaulis, akis, kaklas, karčiai ir kūnas nekeičiami
const muzzleCuts={
  D4:{cut:'M454 316 Q460 296 468 302 Q475 311 481 305 L488 300 L503 300 L503 324 L465 324Z',
    jaw:'M454 316 Q460 296 468 302 Q475 311 481 305 L488 300'}
};
// R17I: spyrio kadruose (slimStripes) baltos kelnių juostos 2-3 kartus storesnės nei stovėsenoje (A7 - plonos linijos). Juostų forma (R16) lieka -
// tik ryškumas link kraštų švelniai nuslopinamas į aplinkinio audinio spalvą; ryški lieka siaura vidurinė linija, tušo tekstūra išlieka (tik
// mažesnis kontrastas kraštuose). Tik eilutės y 300-430 ir tik juostos: 6-18 px storio, iš visų pusių apsuptos tamsaus audinio. Pėdos, kailis,
// uodega (aplink - fonas ar spalva), per storos dėmės ir ruožai, siekiantys y 300 / 430 ar kadro šoną (švarkas, čiurnos), nekeičiami
const slimStripes=['G1','G2','G3','E2','B2','B3'];
// R17I2: pėdos (scenos x0, y0, x1, y1 su ≥ 6 px atsarga) nedažomos: ruožas, bent vienu tašku siekiantis langą, paliekamas visas kaip buvo
// (G2, G3 - pakelta pėda, G1 - galinė pėda, E2 - sulenktos kojos pėda; atraminės pėdos - žemiau y 430)
const slimKeep={G1:[[346,392,400,431]],G2:[[409,366,451,432]],G3:[[522,314,572,391]],E2:[[600,279,664,322]]};
function slim(state,boxes=[]){
  const c=state.cloth,ctx=c&&c.getContext('2d');if(!ctx)return 0;
  const y0=Math.max(0,300-state.y),y1=Math.min(c.height-1,430-state.y),W=c.width,H=y1-y0+1;if(H<16||W<16)return 0;
  const img=ctx.getImageData(0,y0,W,H),d=img.data,n=W*H,A=new Uint8Array(n),L=new Float32Array(n),M=new Uint8Array(n);
  // ar sluoksnio taškas (stulpelis, eilutė juostoje) - pėdos lange (scenos koordinatės)
  const foot=(x,row)=>{const X=state.x+x,Y=state.y+y0+row;for(const q of boxes)if(X>=q[0]&&X<=q[2]&&Y>=q[1]&&Y<=q[3])return true;return false};
  for(let i=0,k=0;i<n;i++,k+=4){
    const r=d[k],gr=d[k+1],b=d[k+2];
    A[i]=d[k+3];L[i]=.3*r+.59*gr+.11*b;
    M[i]=A[i]>=200&&L[i]>=150&&Math.max(r,gr,b)-Math.min(r,gr,b)<=45?1:0;
  }
  // smulkios (iki 2 px) tušo dėmelės juostos viduje - juostos dalis, ne kraštas (uždarymas 3 × 3)
  const E=new Uint8Array(n),S=new Uint8Array(n);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    let v=0;
    for(let b=Math.max(0,y-1);b<=Math.min(H-1,y+1)&&!v;b++)for(let a=Math.max(0,x-1);a<=Math.min(W-1,x+1);a++)if(M[b*W+a]){v=1;break}
    E[y*W+x]=v;
  }
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const i=y*W+x;let v=E[i]&&A[i]>=200?1:0;
    for(let b=Math.max(0,y-1);b<=Math.min(H-1,y+1)&&v;b++)for(let a=Math.max(0,x-1);a<=Math.min(W-1,x+1);a++)if(!E[b*W+a]){v=0;break}
    S[i]=v;
  }
  // D - atstumas iki artimiausio ne juostos taško (1 / 1,4); už eilučių 300-430 - ne kraštas
  const D=new Float32Array(n);
  for(let i=0;i<n;i++)D[i]=S[i]?1e6:0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const i=y*W+x;if(!S[i])continue;let v=D[i];
    if(x>0)v=Math.min(v,D[i-1]+1);
    if(y>0){v=Math.min(v,D[i-W]+1);if(x>0)v=Math.min(v,D[i-W-1]+1.4);if(x<W-1)v=Math.min(v,D[i-W+1]+1.4)}
    D[i]=v;
  }
  for(let y=H-1;y>=0;y--)for(let x=W-1;x>=0;x--){
    const i=y*W+x;if(!S[i])continue;let v=D[i];
    if(x<W-1)v=Math.min(v,D[i+1]+1);
    if(y<H-1){v=Math.min(v,D[i+W]+1);if(x<W-1)v=Math.min(v,D[i+W+1]+1.4);if(x>0)v=Math.min(v,D[i+W-1]+1.4)}
    D[i]=v;
  }
  // sujungti ruožai (8 kryptys): storiausia vieta, ar siekia eilučių 300 / 430 ar kadro šono
  const lab=new Int32Array(n),mx=[0],edge=[0],stack=[];let nl=0;
  for(let i=0;i<n;i++){
    if(!S[i]||lab[i])continue;
    lab[i]=++nl;stack.push(i);let m=0,e=0;
    while(stack.length){
      const p=stack.pop(),px=p%W,py=(p-px)/W;
      if(D[p]>m)m=D[p];
      if(px===0||py===0||px===W-1||py===H-1||foot(px,py))e=1;
      for(let b=Math.max(0,py-1);b<=Math.min(H-1,py+1);b++)for(let a=Math.max(0,px-1);a<=Math.min(W-1,px+1);a++){
        const q=b*W+a;if(S[q]&&!lab[q]){lab[q]=nl;stack.push(q)}
      }
    }
    mx[nl]=m;edge[nl]=e;
  }
  if(!nl)return 0;
  // kas aplink kiekvieną ruožą 1,5-4,5 px atstumu: tamsus audinys (juosta) ar fonas / spalva (pėda, kailis, uodega)
  const O=new Float32Array(n),F=new Int32Array(n);
  for(let i=0;i<n;i++){O[i]=S[i]?0:1e6;F[i]=S[i]?lab[i]:0}
  const near=(i,j,w)=>{if(O[j]+w<O[i]){O[i]=O[j]+w;F[i]=F[j]}};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const i=y*W+x;if(S[i])continue;
    if(x>0)near(i,i-1,1);
    if(y>0){near(i,i-W,1);if(x>0)near(i,i-W-1,1.4);if(x<W-1)near(i,i-W+1,1.4)}
  }
  for(let y=H-1;y>=0;y--)for(let x=W-1;x>=0;x--){
    const i=y*W+x;if(S[i])continue;
    if(x<W-1)near(i,i+1,1);
    if(y<H-1){near(i,i+W,1);if(x<W-1)near(i,i+W+1,1.4);if(x>0)near(i,i+W-1,1.4)}
  }
  const ring=new Float32Array(nl+1),clear=new Float32Array(nl+1),dark=new Float32Array(nl+1),tone=new Float32Array(3*(nl+1));
  for(let i=0;i<n;i++){
    if(S[i]||O[i]<1.5||O[i]>4.5)continue;
    const l=F[i];if(!l)continue;
    ring[l]++;
    if(A[i]<128)clear[l]++;
    else if(L[i]<90){dark[l]++;for(let j=0;j<3;j++)tone[3*l+j]+=d[4*i+j]}
  }
  const ok=new Uint8Array(nl+1);
  // juostos galai remiasi į kojos kontūrą (už jo - fonas), todėl trumpai juostai foną gali sudaryti iki ~1/3 aplinkos; pėdai - daugiau nei pusę
  for(let l=1;l<=nl;l++)ok[l]=!edge[l]&&mx[l]>=3&&mx[l]<=9&&ring[l]>=12&&clear[l]<=.42*ring[l]&&dark[l]>=.5*ring[l]?1:0;
  // ryškumo nuolydis: išorinis ketvirtis pusės storio - 30 % baltumo, nuo trijų ketvirčių iki vidurio - visas baltumas
  let changed=0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const i=y*W+x,l=lab[i];if(!l||!ok[l]||foot(x,y))continue;
    let R=0;
    for(let b=Math.max(0,y-6);b<=Math.min(H-1,y+6);b++)for(let a=Math.max(0,x-6);a<=Math.min(W-1,x+6);a++){
      const q=b*W+a;if(lab[q]===l&&D[q]>R)R=D[q];
    }
    if(R<2.5)continue;
    const t=Math.min(1,Math.max(0,(D[i]/R-.25)/.5)),f=.3+.7*t*t*(3-2*t);if(f>.995)continue;
    const k=4*i,cnt=dark[l];
    for(let j=0;j<3;j++){const cloth=tone[3*l+j]/cnt;d[k+j]=Math.round(cloth+(d[k+j]-cloth)*f)}
    changed++;
  }
  if(changed)ctx.putImageData(img,0,y0);
  return changed;
}
function tailor(atlas,frames){
  for(const [id,lines] of Object.entries(pantCuts)){
    const state=frames[id];
    if(!state)continue;
    const {x,y,u,v,w,h}=state,layer=document.createElement('canvas');
    layer.width=w;layer.height=h;
    const g=layer.getContext('2d');
    g.drawImage(atlas,u,v,w,h,0,0,w,h);
    g.translate(-x,-y);
    g.lineJoin='round';
    for(const line of lines){
      const path=new Path2D(line);
      g.globalCompositeOperation='source-atop';
      g.strokeStyle='rgba(18,18,24,.36)';g.lineWidth=7;g.stroke(path);
      g.strokeStyle='rgba(17,15,20,.78)';g.lineWidth=3.1;g.stroke(path);
      g.globalCompositeOperation='destination-out';g.fill(path);
    }
    state.cloth=layer;
  }
  // R17I: po kelnių kontūrų - D4 antras snukis ir spyrio juostų nuolydis. Klaida čia nestabdo K25: kadras lieka toks, koks buvo
  for(const [id,o] of Object.entries(muzzleCuts)){
    const state=frames[id];
    if(!state)continue;
    try{
      const {x,y,u,v,w,h}=state,layer=document.createElement('canvas');
      layer.width=w;layer.height=h;
      const g=layer.getContext('2d');
      if(state.cloth)g.drawImage(state.cloth,0,0);else g.drawImage(atlas,u,v,w,h,0,0,w,h);
      g.translate(-x,-y);
      g.globalCompositeOperation='destination-out';g.fill(new Path2D(o.cut));
      g.globalCompositeOperation='source-atop';g.lineCap='round';g.strokeStyle='rgba(20,18,22,.55)';g.lineWidth=2.2;g.stroke(new Path2D(o.jaw));
      state.cloth=layer;
    }catch{/* lieka kaip atlase */}
  }
  for(const id of slimStripes){
    const state=frames[id];
    if(state&&state.cloth){try{slim(state,slimKeep[id])}catch{/* juostos lieka kaip buvo */}}
  }
}
function body(g,f,d,atlas){
  const {x,y,w,h}=f;
  const u=f.cloth?0:f.u,v=f.cloth?0:f.v;
  if(f.cloth)atlas=f.cloth;
  if(!d){g.drawImage(atlas,u,v,w,h,x,y,w,h);return}
  const top=Math.round(f.belt[1]+(f.id==='D7'?18:-3))-y;
  g.drawImage(atlas,u,v,w,top+4,x,y+d,w,top+4);
  g.drawImage(atlas,u,v+top,w,h-top,x,y+top,w,h-top);
}
function draw(g,opt={}){
  const {base='',x=0,y=0,size=0,state='idle',action='',reduced=false,facing=1}=opt;
  if(!g||!(size>0)||![size,x,y].every(Number.isFinite))return false;
  if(!active||base!==active.base){preload(base);return false}
  const r=active;
  if(!r.ready||!r.S||r.gl.isContextLost())return false;
  const time=reduced||!Number.isFinite(opt.time)?0:opt.time;
  const phase=Number.isFinite(opt.phase)?clip01(opt.phase):0;
  const {id,t=0,dir=1}=atPhase(state,action,phase,reduced);
  const f=id?cels[id]:cels[pick(t).id];
  held=id?f:null;clockShift=time-t;flow=id?1:dir;film0=t;
  const {S,gl,stage}=r,s=size/760;
  g.save();
  try{
    g.translate(x,y);g.scale(facing<0?-s:s,s);g.translate(-PX,-G);
    if(state==='sleep')bed(g,time+.74,f,reduced,opt.paintedBed===true);
    if(!reduced&&!id&&(action==='punch'||action==='kick'))flourish(g,t,action);
    const layer=l=>{
      const at=dynamics(t,l,f),o={view:[CW/m.unit,CH/m.unit],wind:reduced?0:-.86,only:s=>s.layer===l};
      S.draw(time,at,o);if(l==='tail')S.plume(time,at,o)
    };
    S.list=reduced?S.calm:S.full;gl.clear(gl.COLOR_BUFFER_BIT);
    layer('tail');layer('hair');g.drawImage(stage,0,0,CW,CH);
    body(g,f,reduced?0:breath(t,f),r.atlas);
    if(!['E5','D5','D6','D7','F7'].includes(f.id)){
      gl.clear(gl.COLOR_BUFFER_BIT);layer('cord');g.drawImage(stage,0,0,CW,CH)
    }
    return true;
  }catch{r.ready=false;return false}
  finally{g.restore();held=null}
}
api.KaratekaK25=Object.freeze({preload,draw,release});

})(window);
