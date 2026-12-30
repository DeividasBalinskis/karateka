(function(){'use strict';
const kit={},OX=0,OY=0,clamp01=x=>Math.min(1,Math.max(0,x)),J={breath:{rate:1.5,reducedRate:.9}};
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
  const FS = `precision highp float; varying vec3 v; uniform sampler2D tex; uniform vec4 row; uniform float t,flow,burn,seed,alpha; uniform vec2 wob;
  float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  vec4 take(float s,float y){ return texture2D(tex,vec2(row.x+clamp(s,.004,.996)*row.y,row.z+clamp(y,.01,.99)*row.w)); }
  void main(){
    float s=v.x, y=v.y;                                                          // s: 0 root .. 1 tip, y: across
    y+=(n(vec2(s*5.-t*1.1,seed))-.5)*wob.x*s+(n(vec2(s*13.-t*2.3,seed+7.))-.5)*wob.y*s*s;   // the edge licks like a flame
    float a=fract(.5+t*flow/.16), b=fract(a+.5), k=abs(2.*a-1.);                  // two-phase flow, flow 0 = the picture as painted
    vec4 c=mix(take(s-.16*(a-.5),y),take(s-.16*(b-.5),y),k);
    float e=n(vec2(s*6.-t*1.5,y*3.+seed))*.65+n(vec2(s*15.-t*2.6,y*6.+seed))*.35;   // noise that travels outwards
    float hot=smoothstep(.42,1.02,s)*burn; c*=mix(1.,smoothstep(hot-.22,hot+.1,e),step(.001,burn));
    gl_FragColor=c*alpha*v.z;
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
      this.gl = gl; this.p = program(gl); this.list = list; this.u = {}; for (const n of ['size', 'tex', 'row', 't', 'flow', 'burn', 'seed', 'alpha', 'wob']) this.u[n] = gl.getUniformLocation(this.p, n);
      this.ap = gl.getAttribLocation(this.p, 'p'); this.aq = gl.getAttribLocation(this.p, 'q');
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
      const C = 2, n = pts.length, v = [], row = [];
      for (let i = 0; i < n; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, k = from + (to - from) * i / (n - 1), r = [];
        for (let j = 0; j <= C; j++) { const y = j / C, o = y < .5 ? (2 * y - 1) * s.w0 : (2 * y - 1) * s.w1; r.push([pts[i][0] - dy / m * o, pts[i][1] + dx / m * o, k, y, fade ? fade(i / (n - 1)) : 1]); } row.push(r);
      }
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < C; j++) { const a = row[i][j], b = row[i + 1][j], c = row[i][j + 1], d = row[i + 1][j + 1]; v.push(...a, ...b, ...c, ...c, ...b, ...d); }
      return new Float32Array(v);
    }
    mesh(v, s, t, o) {
      const gl = this.gl, u = this.u; gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, v, gl.DYNAMIC_DRAW);
      const p = this.ap, q = this.aq; gl.enableVertexAttribArray(p); gl.enableVertexAttribArray(q); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 20, 0); gl.vertexAttribPointer(q, 3, gl.FLOAT, false, 20, 8);
      gl.uniform4f(u.row, 0, 1, (s.row + .015) / s.rows, .97 / s.rows); gl.uniform1f(u.t, t); gl.uniform1f(u.flow, s.flow); gl.uniform1f(u.burn, o.burn); gl.uniform1f(u.seed, s.seed); gl.uniform1f(u.alpha, o.alpha); gl.uniform2f(u.wob, s.lick, s.lick * .7); gl.drawArrays(gl.TRIANGLES, 0, v.length / 5);
    }
    /** at(t): the root of this group (head for hair, hips for a tail). view: [width, height] in drawing pixels */
    draw(t, at, o) {
      const gl = this.gl; gl.useProgram(this.p); gl.uniform2f(this.u.size, o.view[0], o.view[1]); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.uniform1i(this.u.tex, 0);
      for (const s of this.list) {
        if (o.only && !o.only(s)) continue; const simAt = s.rootAt || at; const pts = this.chain(s, t, simAt, o.wind); this.mesh(this.ribbon(pts, s), s, t, { burn: s.burn, alpha: s.alpha ?? 1 });
        for (let k = 0; k < s.wisps; k++) this.wisp(s, t, simAt, o, k);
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
})(kit);

class Rig extends kit.Strands {
    chain(s, t, at, power) {
      const pts = super.chain(s, t, at, power), F = s.floor;
      if (!F) return pts;
      const L = s.len / (pts.length - 1), out = [pts[0]];
      for (let i = 1; i < pts.length; i++) {
        const vx = pts[i][0] - pts[i - 1][0], vy = pts[i][1] - pts[i - 1][1], q = out[i - 1];
        let x = q[0] + vx, y = q[1] + vy;
        // Follow a smooth ground tangent. Never choose a different side at vx=0.
        const u=i/(pts.length-1), cord=s.layer==='cord';
        const fy=F.y+OY+F.k*(q[0]-OX-F.cx)**2, gap=fy-q[1];
        const radius=cord?19:42;
        let a=Math.atan2(vx,vy);
        let k=clamp01(1-gap/radius);
        k=k*k*(3-2*k);
        if(k>0 && (cord||u>.68)){
          const side=cord?s.side:1;
          let turn=side*1.61-a;
          if(turn>Math.PI)turn-=2*Math.PI;
          if(turn< -Math.PI)turn+=2*Math.PI;
          a+=turn*k;
          x=q[0]+L*Math.sin(a);y=q[1]+L*Math.cos(a);
        }
        out.push([x, y]);
      }
      return out;
    }
  }
  function dyAt(P, y, t, red) {
    const [top, bot] = P.chest, A = -P.breathPx * Math.sin(t * (red ? J.breath.reducedRate : J.breath.rate));
    return y <= top ? A : y >= bot ? 0 : A * (bot - y) / (bot - top);
  }
  /** Root group offset for strands.js. Strand time = real time * scale, so the root stays glued to the breathing body. */
  const rootAt = (P, y, scale, red) => tt => ({ x: OX, y: OY + dyAt(P, y, tt / scale, red), r: 0 });

  // ---------- WebGL ----------
  const BV = 'attribute vec2 p; attribute vec2 q; uniform vec2 size; varying vec2 v; void main(){ v=q; gl_Position=vec4(p/size*vec2(2.,-2.)+vec2(-1.,1.),0.,1.); }';
  const BF = 'precision mediump float; varying vec2 v; uniform sampler2D tex; uniform float alpha; void main(){ gl_FragColor=texture2D(tex,v)*alpha; }';
  function drawBody(P, t, red) {
    const W = P.W, H = P.H, ys = P.ys, v = new Float32Array((ys.length - 1) * 24); let n = 0;
    for (let k = 0; k < ys.length - 1; k++) {
      const ya = ys[k], yb = ys[k + 1], Y0 = ya + dyAt(P, ya, t, red) + OY, Y1 = yb + dyAt(P, yb, t, red) + OY, X0 = OX, X1 = OX + W, v0 = ya / H, v1 = yb / H;
      v.set([X0, Y0, 0, v0, X1, Y0, 1, v0, X0, Y1, 0, v1, X0, Y1, 0, v1, X1, Y0, 1, v0, X1, Y1, 1, v1], n); n += 24;
    }
    gl.useProgram(bp.p); gl.bindBuffer(gl.ARRAY_BUFFER, bp.buf); gl.bufferData(gl.ARRAY_BUFFER, v, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(bp.ap); gl.enableVertexAttribArray(bp.aq); gl.vertexAttribPointer(bp.ap, 2, gl.FLOAT, false, 16, 0); gl.vertexAttribPointer(bp.aq, 2, gl.FLOAT, false, 16, 8);
    gl.uniform2f(bp.size, W, H); gl.uniform1f(bp.alpha, 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, P.tex); gl.uniform1i(bp.tex, 0);
    gl.drawArrays(gl.TRIANGLES, 0, n / 4);
  }

const ids = Object.freeze({"stone":"K01","K01":"K01","icepanda":"K02","K02":"K02","swolf-white":"K03","K03":"K03","bison":"K04","K04":"K04","hedgehog":"K05","K05":"K05","moth":"K06","K06":"K06","kangaroo":"K07","K07":"K07","toad":"K08","K08":"K08","weasel":"K09","K09":"K09","beetle":"K10","K10":"K10","icedragon":"K11","K11":"K11","scat":"K12","K12":"K12","kitsune":"K13","K13":"K13","ghost":"K14","K14":"K14","turtle":"K15","K15":"K15","frog":"K16","K16":"K16","deer":"K17","K17":"K17","crane":"K18","K18":"K18","oni":"K19","K19":"K19","kitsune9":"K20","K20":"K20","phoenix":"K21","K21":"K21","baku":"K22","K22":"K22","tree":"K23","K23":"K23","swolf":"K24","K24":"K24","shark":"K25","K25":"K25","moonwolf":"K26","K26":"K26","wdragon":"K27","K27":"K27","ram":"K28","K28":"K28","octo":"K29","K29":"K29","gdragon":"K30","K30":"K30","medusa":"K31","K31":"K31","lava":"K32","K32":"K32","gorilla":"K34","K34":"K34","quetzal":"K35","K35":"K35","narwhal":"K36","K36":"K36","manta":"K37","K37":"K37"});
const mounts=new WeakMap();
const feet={"K01":[1166,970,583,873,777],"K02":[1198,1000,599,900,798],"K03":[850,710,425,639,566],"K04":[754,630,377,567,503],"K05":[740,620,370,558,493],"K06":[710,590,355,531,473],"K07":[706,590,353,531,471],"K08":[738,620,369,558,492],"K09":[758,630,379,567,505],"K10":[710,590,355,531,473],"K11":[768,640,384,576,512],"K12":[766,640,383,576,511],"K13":[790,660,395,594,526],"K14":[712,590,356,531,475],"K15":[1086,910,543,819,724],"K16":[682,570,341,513,454],"K17":[688,570,344,513,459],"K18":[754,630,377,567,502],"K19":[1158,970,579,873,772],"K20":[1558,1300,779,1170,1039],"K21":[838,700,419,630,558],"K22":[1158,970,579,873,772],"K23":[730,610,365,549,486],"K24":[720,600,360,540,480],"K25":[804,670,402,603,536],"K26":[784,650,392,585,523],"K27":[806,670,403,603,537],"K28":[758,630,379,567,505],"K29":[828,690,414,621,552],"K30":[806,670,403,603,537],"K31":[810,680,405,612,540],"K32":[710,590,355,531,473],"K34":[928,770,464,693,618],"K35":[862,720,431,648,575],"K36":[946,790,473,711,631],"K37":[1094,910,547,819,729]};
let cv, gl, bp, instances=0;
function getGL() {
  if(gl && !gl.isContextLost())return;
  cv=document.createElement('canvas');
  gl=cv.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,depth:false,stencil:false});
  if(!gl)throw Error('WebGL unavailable');
  const p=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,BV],[gl.FRAGMENT_SHADER,BF]]){
    const sh=gl.createShader(type);
    gl.shaderSource(sh,src);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(p,sh);gl.deleteShader(sh);
  }
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  bp={p,buf:gl.createBuffer(),ap:gl.getAttribLocation(p,'p'),aq:gl.getAttribLocation(p,'q'),size:gl.getUniformLocation(p,'size'),alpha:gl.getUniformLocation(p,'alpha'),tex:gl.getUniformLocation(p,'tex')};
}
function load(src) {
  return new Promise((ok,fail)=>{
    const image=new Image();
    image.crossOrigin='anonymous';image.decoding='async';
    image.onload=()=>ok(image);image.onerror=()=>fail(Error('image unavailable'));
    image.src=src;
  });
}
function mount(canvas,id,pose='idle',assetBaseUrl='./'){
  const nr=Object.prototype.hasOwnProperty.call(ids,id)&&ids[id];
  if(!nr||!['idle','meditate'].includes(pose))throw TypeError('Unknown Karateka fighter or pose');
  mounts.get(canvas)?.();
  const ctx=canvas.getContext('2d',{alpha:true});
  if(!ctx)throw Error('Supply a 2D canvas');
  const [dirUrl,query]=String(assetBaseUrl||'./').split('?'), q=query?'?'+query:'';   // „…/?v=123“ - versija prie kiekvieno failo
  const url=new URL(dirUrl.replace(/\/?$/,'/')+'assets/',document.baseURI).href;
  const file=url+nr+'-'+pose, k25=nr==='K25', ext=k25?'.png':'.webp';
  let power=-1.1667,t=performance.now()/1000,epoch=0,stopped=false,paused=false,visible=true,frame=0,still,P,S;
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  let reduced=media.matches;
  const abort=new AbortController();
  // A Dojo hero is rendered into a square cell about the same foot pivot as the still.
  // Non-game previews keep their full uncropped source frame.
  const [inkW,inkH,footX,footY,unit]=feet[nr];
  function scaleInGame(){
    const d=canvas.dataset;
    return d.ink && Number(d.unit)>0 && Number.isFinite(+d.x) && Number.isFinite(+d.y)
      ? Number(d.unit)*canvas.width/unit:0;
  }
  function paint(source){
    if(!source||stopped)return;
    const W=canvas.width,H=canvas.height,s=Math.min(W/source.width,H/source.height);
    const w=source.width*s,h=source.height*s;
    ctx.save();ctx.resetTransform();ctx.clearRect(0,0,W,H);
    const z=scaleInGame();
    if(z){
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(source,W*Number(canvas.dataset.x)-z*footX,H*Number(canvas.dataset.y)-z*footY,z*inkW,z*inkH);
      if(canvas.dataset.cover!=='1')canvas.dataset.cover='1';
    }else ctx.drawImage(source,(W-w)*.5,(H-h)*.5,w,h);
    ctx.restore();
  }
  function draw(){
    if(!S||!P||stopped||!canvas.width||!canvas.height)return;
    if(S.gl!==gl||gl.isContextLost()){release();paint(still);return}
    const s=Math.min(1.5,scaleInGame()||Math.min(canvas.width/P.W,canvas.height/P.H));
    const w=Math.max(1,Math.round(P.W*s)),h=Math.max(1,Math.round(P.H*s));
    if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h;
    const scale=reduced?.4:1,tq=t*scale,params={view:[P.W,P.H],wind:power};
    gl.viewport(0,0,w,h); gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    S.list=reduced?P.reduced:P.full;
    S.draw(tq,null,{...params,only:x=>!x.front&&x.layer==='tail'});
    S.draw(tq,null,{...params,only:x=>!x.front&&x.layer!=='tail'});
    drawBody(P,t,reduced);
    if(nr==='K20'){
      const shifts=[];
      for(const s of S.list)if(s.bind){
        const [i,k]=s.bind,parent=S.list[i];
        if(!shifts[i]){
          const [x,y]=parent.pts[k],now=S.chain(parent,tq,parent.rootAt,power)[k];
          const past=S.chain(parent,tq-.06,parent.rootAt,power)[k];
          const dx=now[0]-x,dy=now[1]-y,vx=(now[0]-past[0])/.06,vy=(now[1]-past[1])/.06;
          shifts[i]=at=>({x:dx+vx*(at-tq),y:dy+vy*(at-tq),r:0});
        }
        s.rootAt=shifts[i];
      }
    }
    S.draw(tq,null,{...params,only:x=>x.front});
    paint(cv);
  }
  // R12: kol žaidimas sluoksnį slepia (visibility:hidden - rodomas judesys kadrais), nepiešiama, tik laikrodis eina toliau.
  // Vos parodžius - nupiešiama iškart (prieš ekrano atnaujinimą), todėl nei pasenusio kadro, nei sustojimo
  let hid=false;
  const mo=typeof MutationObserver!=='undefined'?new MutationObserver(changes=>{
    if(stopped)return;
    // Pakeitus drobės matmenis naršyklė išvalo pikselius. Be WebGL nėra kito kadro, kuris grąžintų piešinį.
    if(!S && still && changes.some(c=>c.attributeName==='width'||c.attributeName==='height'))paint(still);
    if(hid&&canvas.style.visibility!=='hidden'){hid=false;if(!paused)t=performance.now()/1000-epoch;draw();schedule()}
  }):null;
  mo?.observe(canvas,{attributes:true,attributeFilter:['style','width','height']});
  function tick(now){
    frame=0;if(!S||paused||!visible||stopped||document.hidden)return;
    t=now/1000-epoch;
    if(canvas.style.visibility==='hidden'){hid=true;schedule();return}
    hid=false;draw();schedule();
  }
  function schedule(){
    if(S&&visible&&!paused&&!document.hidden&&!stopped&&!frame)frame=requestAnimationFrame(tick);
  }
  function onPref(){
    reduced=media.matches;draw();
  }
  function release(){
    cancelAnimationFrame(frame);frame=0;
    if(!S)return;
    const g=S.gl;
    g.deleteTexture(S.tex);g.deleteTexture(P.tex);g.deleteBuffer(S.buf);g.deleteProgram(S.p);S=null;
    if(--instances===0){cv.width=1;cv.height=1}
  }
  const io=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(es=>{visible=es[es.length-1].isIntersecting;schedule()}):null;
  io?.observe(canvas);
  function dispose(){
    if(stopped)return;
    stopped=true;delete canvas.dataset.cover;abort.abort();release();io?.disconnect();mo?.disconnect();still=P=null;
    document.removeEventListener('visibilitychange',schedule);
    media.removeEventListener('change',onPref);mounts.delete(canvas);
    ctx.clearRect(0,0,canvas.width,canvas.height);
  }
  mounts.set(canvas,dispose);
  document.addEventListener('visibilitychange',schedule);
  media.addEventListener('change',onPref);
  dispose.setWind=x=>{if(Number.isFinite(x)){power=Math.max(-3,Math.min(3,x));draw()}};
  dispose.seek=x=>{if(Number.isFinite(x)){t=x;paused=true;cancelAnimationFrame(frame);frame=0;draw()}};
  dispose.play=()=>{if(paused)epoch=performance.now()/1000-t;paused=false;schedule()};
  dispose.setReduced=flag=>{reduced=Boolean(flag);draw()};
  const fallback=load(file+'-still.webp'+q).then(image=>{
    if(!stopped){still=image;if(!S)paint(still)}
  }).catch(()=>{});
  dispose.ready=(async()=>{
    try{
      const meta=fetch(file+'.json'+q,{signal:abort.signal}).then(r=>{if(!r.ok)throw Error('Rig unavailable');return r.json()});
      const [m,body,atlas]=await Promise.all([meta,load(file+'-body'+ext+q),load((k25?url+'K25-atlas.png':file+'-atlas.webp')+q)]);
      if(stopped)return 'static';
      getGL();
      if(body.width!==m.W||body.height!==m.H||!m.full.length)throw Error('Rig size mismatch');
      P=m;
      P.ys=[0,...P.chest,P.H];
      const prepare=(s,red)=>{
        const root=P.anchors?.[({hair:'headRoot',tail:'hip',cord:'beltKnot'})[s.layer]]?.[1]??s.pts[0][1];
        const spec={...kit.STRAND_KIND[s.kind],...s,front:s.front??s.layer==='cord',rootAt:rootAt(P,root,red?.4:1,red)};
        if(red)Object.assign(spec,{amp:spec.amp*.6,wisps:0});
        return spec;
      };
      P.reduced=m.full.map(s=>prepare(s,true));
      P.full=m.full.map(s=>prepare(s,false));
      S=new Rig(gl,atlas,P.full);instances++;
      P.tex=S.texture(body);
      if(!paused)t=performance.now()/1000-epoch;
      draw();schedule();return 'live';
    }catch(error){
      release();
      await fallback;paint(still);
      if(!stopped)dispose.error=error.message;
      return 'static';
    }
  })();
  return dispose;
}
// Strands ir KIND - tas pats gyvų plaukų variklis kovotojų judesių kadrams (assets/game-cels.js)
window.KaratekaLiving=Object.freeze({mount,wind:kit.strandWind,Strands:kit.Strands,KIND:kit.STRAND_KIND});


})();
