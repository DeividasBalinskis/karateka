/* Dojo garsai: sava bambuko fleitos (šakuhači) melodija ir minkšti veiksmų garsai. Viskas skaičiuojama naršyklėje, garso failų nėra.
     DojoSound.on            ar įjungta (įsimenama: localStorage „dojo-garsas“)
     DojoSound.toggle()      įjungia arba išjungia, grąžina naują būseną
     DojoSound.play(vardas)  trumpas garsas: tap open close swing hit crit block miss kiai card draw combo win lose drop gift trade star step breath
     DojoSound.theme(tema)   rami temos melodija ir fonas; '' - švelniai nutyla
     DojoSound.volume        bendras garsumas 0-1 (pradžioje tyliai: .16)
   Naršyklė leidžia garsą tik po pirmo paspaudimo, todėl viskas sukuriama tada. Nėra AudioContext - niekas nesugenda, tiesiog tylu. */
(function () {
  'use strict';
  var AC = window.AudioContext || window.webkitAudioContext, KEY = 'dojo-garsas', on = true, vol = .16, th = '', ctx = null, master, fx, music, wet, echo, white, busy = [], band = null, off = 0;
  try { on = localStorage.getItem(KEY) !== '0'; } catch (e) { /* privatus langas - tiesiog neįsimena */ }
  var rnd = function (a, b) { return a + Math.random() * (b - a); }, pick = function (l) { return l[Math.floor(Math.random() * l.length)]; };

  // ---------- Stalas: garsai → kompresorius → garsumas; aidas (sukurtas impulsas) ir tylus atkartojimas fleitai ----------
  function gain(v, to) { var g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
  function filter(type, f, q, to) { var n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q || .7; if (to) n.connect(to); return n; }
  function build() {
    ctx = new AC(); master = gain(0, ctx.destination);
    var c = ctx.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 7; c.knee.value = 12; c.attack.value = .004; c.release.value = .22; c.connect(master);
    var warm = filter('lowpass', 5200, .3, c), shelf = filter('highshelf', 2300, .7, warm); shelf.gain.value = -8; fx = gain(.95, shelf); music = gain(.62, c);   // veiksmų garsai - šilti: aštrūs viršūnių dažniai prislopinti, kad ausiai būtų malonu
    var sr = ctx.sampleRate, i, d, len = Math.floor(sr * 2), imp = ctx.createBuffer(2, Math.floor(sr * 2.2), sr); white = ctx.createBuffer(1, len, sr); d = white.getChannelData(0); for (i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    for (var ch = 0; ch < 2; ch++) { d = imp.getChannelData(ch); var lp = 0; for (i = 0; i < d.length; i++) { var u = i / d.length; lp += (Math.random() * 2 - 1 - lp) * (.55 - .42 * u); d[i] = lp * Math.pow(1 - u, 3.2) * (i < sr * .012 ? i / (sr * .012) : 1); } }
    var rev = ctx.createConvolver(); rev.buffer = imp; wet = gain(1, rev); rev.connect(gain(.55, c));
    var dl = ctx.createDelay(1), fb = gain(.30), soft = filter('lowpass', 1700, .5); dl.delayTime.value = .46; echo = gain(.30, dl); dl.connect(soft); soft.connect(fb); fb.connect(dl); soft.connect(gain(.6, c)); soft.connect(gain(.35, rev));
  }
  function level(v, s) { var t = ctx.currentTime, g = master.gain; g.cancelScheduledValues(t); g.setTargetAtTime(v, t, s || .08); }
  /** Pirmas paspaudimas (arba grįžimas į kortelę): pažadina garsą */
  function wake() {
    if (!AC || !on || document.hidden) return;
    try { clearTimeout(off); if (!ctx) build(); if (ctx.state !== 'running') { var p = ctx.resume(); if (p && p.catch) p.catch(function () {}); } level(vol, .12); if (th && !band && mus) start(th); } catch (e) { AC = null; ctx = null; }
  }
  function hush() { if (!ctx) return; level(0, .07); clearTimeout(off); off = setTimeout(function () { stop(.01); if (ctx && ctx.state === 'running') ctx.suspend(); }, 450); }
  ['pointerdown', 'keydown'].forEach(function (n) { addEventListener(n, function () { if (on && (!ctx || ctx.state !== 'running')) wake(); }, { passive: true, capture: true }); });
  document.addEventListener('visibilitychange', function () { if (!ctx) return; if (document.hidden) hush(); else if (on) wake(); });

  // ---------- Kas skamba: tonas, triukšmo gūsis, medis, styga ----------
  function env(g, t, a, d, v) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.gain.setValueAtTime(0, t + a + d + .005); }
  function out(to, w) { var g = gain(1, to || fx); if (w) g.connect(gain(w, wet)); return g; }
  function tone(f, o) {   // o: f2 - kur nuslysta, a, d, g, type, w - kiek aido, at - kada
    var t = ctx.currentTime + (o.at || 0) + .005, s = ctx.createOscillator(), g = gain(0, out(o.to, o.w)); s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t); if (o.f2) s.frequency.exponentialRampToValueAtTime(o.f2, t + (o.slide || o.d));
    env(g, t, o.a || .008, o.d, o.g); s.connect(g); s.start(t); s.stop(t + (o.a || .008) + o.d + .06);
  }
  function air(f, o) {   // triukšmas pro filtrą: vėjas, popierius, kvėpavimas
    var t = ctx.currentTime + (o.at || 0) + .005, s = ctx.createBufferSource(), g = gain(0, out(o.to, o.w)), q = filter(o.type || 'bandpass', f, o.q || 1, g); s.buffer = white; s.loop = true;
    if (o.f2) { q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(o.f2, t + (o.a || .009) + o.d * .7); } env(g, t, o.a || .009, o.d, o.g); s.connect(q); s.start(t, Math.random() * 1.5); s.stop(t + (o.a || .009) + o.d + .06);
  }
  function wood(f, g, at, w) { tone(f, { f2: f * .93, d: .085, g: g, at: at, w: w == null ? .10 : w }); tone(f * 2.71, { f2: f * 2.6, d: .035, g: g * .35, at: at }); air(f * 3.2, { d: .018, g: g * .5, q: .8, at: at }); }
  function drum(f, g, d, at) { tone(f * 1.9, { f2: f, slide: .07, d: d, g: g, at: at, w: .16 }); air(320, { type: 'lowpass', d: .05, g: g * .7, at: at }); }
  function pluck(f, g, at, d) { tone(f * 1.012, { f2: f, slide: .05, d: d || .75, g: g, type: 'triangle', at: at, w: .45 }); tone(f * 2, { d: (d || .75) * .45, g: g * .22, at: at, w: .3 }); air(f * 2.5, { d: .02, g: g * .25, at: at }); }
  var YO = [0, 2, 5, 7, 9], note = function (root, sc, i) { var n = sc.length, o = Math.floor(i / n); return root * Math.pow(2, o + sc[i - o * n] / 12); }, p5 = function (i) { return note(440, YO, i); };

  var SND = {   // r - kiekvieną kartą truputį kitaip
    tap: function (r) { wood(610 * r, .22); },
    ok: function (r) { pluck(p5(1)*r,.16,0,.32); pluck(p5(3)*r,.13,.09,.43); },
    pat: function (r) { tone(420*r,{ f2:660*r,d:.16,g:.17 }); tone(530*r,{ f2:820*r,at:.09,d:.19,g:.12 }); },
    open: function (r) { air(420, { f2: 1500 * r, a: .05, d: .20, g: .16, q: .9 }); pluck(p5(0) * r, .15, .03, .5); pluck(p5(3) * r, .13, .11, .6); },
    close: function (r) { air(1300 * r, { f2: 380, a: .03, d: .18, g: .14, q: .9 }); wood(430 * r, .16, .07); },
    hit: function (r) { drum(92*r,.54,.17); wood(405*r,.24,.006); tone(760*r,{f2:290*r,d:.094,g:.16,at:.01}); },
    crit: function (r) { drum(60 * r, .82, .42); air(1300 * r, { f2: 380, d: .13, g: .28, q: .5 }); wood(270 * r, .34, .004); pluck(p5(5) * r, .13, .05, .9); pluck(p5(7) * r, .10, .10, .9); },
    swing: function (r) { air(640 * r, { f2: 1350 * r, a: .03, d: .09, g: .11, q: 1.2 }); },   // staigus šuolis prieš smūgį - tylus oras
    // Pataikė - vienas žemas dūžis lygiai smūgio akimirką; blokas - aštrus medis, po 60 ms atsako antras, aukštesnis; pro šalį - tik oras, truputį vėliau
    block: function (r) { wood(520 * r, .50, 0, .2); wood(835 * r, .34, .060, .25); drum(118 * r, .24, .09); },
    miss: function (r) { air(520 * r, { f2: 1900 * r, a: .07, d: .20, g: .26, q: 1.6, at: .035 }); },
    kiai: function (r) { air(480 * r, { f2: 1250 * r, a: .05, d: .38, g: .36, q: 1.1, w: .40 }); drum(66 * r, .85, .42, .02); drum(88 * r, .35, .20, .19); },
    card: function (r) { air(1900 * r, { f2: 1100, a: .012, d: .06, g: .22, q: .7 }); wood(520 * r, .12, .04); },
    draw: function (r) { air(1200 * r, { f2: 2300 * r, a: .06, d: .13, g: .16, q: .9 }); },
    combo: function (r) { [0, 2, 3, 5].forEach(function (k, i) { pluck(p5(k) * r, .20, i * .075, .9); }); air(900, { f2: 2600, a: .16, d: .28, g: .08, q: 1 }); },
    win: function () { [0, 2, 3, 5, 7].forEach(function (k, i) { pluck(p5(k), .22, [0, .13, .26, .42, .62][i], i > 3 ? 1.5 : .8); }); drum(82, .34, .3, .62); },
    lose: function () { [5, 3, 2, 3].forEach(function (k, i) { pluck(p5(k) / 2, .20, [0, .2, .42, .72][i], i > 2 ? 1.5 : .8); }); },
    drop: function (r) { wood(345 * r, .46, 0, .16); wood(372 * r, .18, .085); wood(390 * r, .07, .14); },
    gift: function (r) { wood(480 * r, .20); [5, 7, 8, 10].sort(function () { return Math.random() - .5; }).forEach(function (k, i) { tone(p5(k) * r, { a: .012, d: .7, g: .10, at: .06 + i * .07, w: .6 }); }); },
    trade: function (r) { pluck(p5(1) * r, .16, 0, .5); pluck(p5(4) * r, .16, .09, .5); air(700, { f2: 1600, a: .04, d: .14, g: .10, at: .02 }); pluck(p5(3) * r, .16, .22, .7); },
    star: function (r) { tone(p5(8) * r, { a: .006, d: .9, g: .14, w: .6 }); tone(p5(10) * r, { a: .006, d: .7, g: .07, at: .05, w: .6 }); },
    step: function (r) { air(230 * r, { type: 'lowpass', a: .012, d: .07, g: .30 }); tone(88 * r, { d: .06, g: .12 }); },
    perfect: function (r) { SND.hit(r); pluck(p5(3), .16, .055, .27); pluck(p5(5), .13, .14, .42); },
    release: function (r) { air(870 * r, { f2: 410 * r, a: .12, d: .88, g: .11, q: .9 }); },
    breath: function (r) { air(620 * r, { f2: 900 * r, a: .55, d: .75, g: .13, q: .8 }); }
  };
  [0,2,3,5].forEach(function (degree,i) {
    SND['catch'+i]=function(){
      var f=band ? note(band.root,band.sc,degree+5) : p5(degree);
      tone(f,{a:.012,d:.42,g:.14,w:.32});
      tone(f*1.5,{at:.05,d:.32,g:.07,w:.25});
    };
    SND['kata'+i]=function(){ wood(325+60*i,.12); pluck(p5(degree),.18,0,.34); };
  });
  var LONG = { win: 2200, lose: 2200, gift: 1100, combo: 1100, breath: 1300, crit: 900, star: 900 };
  function play(name) {
    var f = Object.prototype.hasOwnProperty.call(SND, name) && SND[name]; if (!f || !on || !ctx || document.hidden) return;
    var t = Date.now(); busy = busy.filter(function (x) { return x.end > t; }); if (busy.length >= (/^(hit|block|miss|crit|win|lose|kata)/.test(name) ? 6 : 4) || busy.some(function (x) { return x.n === name && t - x.at < 35; })) return;   // daugiau kaip šeši kartu - jau triukšmas
    busy.push({ n: name, at: t, end: t + (LONG[name] || 320) }); try { f(rnd(.965, 1.035)); } catch (e) { /* garsas - ne svarbiausia */ }
  }

  // ---------- Temos: dermė, pagrindinis tonas (Hz), dūžis (s), šviesumas, fonas ----------
  var IN = [0, 1, 5, 7, 8], HIRA = [0, 2, 3, 7, 8], RITSU = [0, 2, 5, 7, 10], MINYO = [0, 3, 5, 7, 10], IWATO = [0, 1, 5, 6, 10];
  var TH = {
    light: [YO, 293.7, .86, .62, 'vejas', .5], nature: [YO, 261.6, .84, .60, 'krioklys', 1], mountains: [RITSU, 220, 1.08, .48, 'vejas', 1], sea: [MINYO, 246.9, 1.0, .52, 'vanduo', 1],
    dunes: [IWATO, 233.1, 1.05, .50, 'vejas', .8], sakura: [IN, 293.7, .95, .60, 'vejas', .45], autumn: [HIRA, 220, 1.02, .46, 'svirpliai', .8], winter: [HIRA, 261.6, 1.22, .42, 'vejas', 1.1],
    dojo: [RITSU, 196, 1.12, .50, 'krioklys', .7], dark: [IN, 196, 1.16, .40, 'svirpliai', 1], aurora: [YO, 329.6, 1.24, .46, 'ugesys', .6], space: [RITSU, 174.6, 1.45, .36, 'ugesys', 1], volcano: [IN, 164.8, 1.12, .42, 'ugnis', 1]
  };
  /** Viena fleitos gaida: du tonai, pro filtrą einantis kvėpavimas, pradžioje tonas „atsiremia“ iš apačios, vėliau - lėtas virpesys */
  function flute(b, f, at, d, g) {
    var t = at, o = gain(0), lp = filter('lowpass', 900 + 2600 * b.br, .4, o), s1 = ctx.createOscillator(), s2 = ctx.createOscillator(), lfo = ctx.createOscillator(), dep = gain(0), br = ctx.createBufferSource(), bg = gain(0), bf = filter('bandpass', f * 1.02, 5, bg), b2 = filter('bandpass', f * 2.6, 1.2, bg), g2 = gain(.28, lp), bend = pick([.945, .965, .97, 1.025]), end = t + d;
    o.connect(b.bus); s1.type = 'sine'; s2.type = 'triangle'; s1.connect(lp); s2.connect(g2); bg.connect(lp); lfo.frequency.value = rnd(4.3, 5.3); lfo.connect(dep); dep.connect(s1.frequency); dep.connect(s2.frequency);
    [s1, s2].forEach(function (s) { s.frequency.setValueAtTime(f * bend, t); s.frequency.exponentialRampToValueAtTime(f, t + Math.min(.20, d * .3)); s.frequency.setValueAtTime(f, end - .16); s.frequency.exponentialRampToValueAtTime(f * .985, end + .25); });
    dep.gain.setValueAtTime(0, t); dep.gain.setValueAtTime(0, t + Math.min(.5, d * .4)); dep.gain.linearRampToValueAtTime(d > 1 ? f * .0085 : f * .003, t + d * .85);
    var a = Math.min(.16, d * .3); o.gain.setValueAtTime(.0001, t); o.gain.linearRampToValueAtTime(g, t + a); o.gain.linearRampToValueAtTime(g * .72, t + a + (d - a) * .35); o.gain.linearRampToValueAtTime(g * .88, t + d * .72); o.gain.setTargetAtTime(.0001, end - .05, .13);
    bg.gain.setValueAtTime(0, t - .03 < 0 ? 0 : t); bg.gain.linearRampToValueAtTime(1.5, t + .05); bg.gain.linearRampToValueAtTime(.55, t + .28); bg.gain.setTargetAtTime(.0001, end - .02, .10);
    br.buffer = white; br.loop = true; br.connect(bf); br.connect(b2); [s1, s2, lfo].forEach(function (s) { s.start(t); s.stop(end + .9); }); br.start(t, Math.random()); br.stop(end + .9);
  }
  /** Frazė: klausimas baigiasi kvinta, atsakymas - pagrindiniu tonu. Dalis frazių pakartoja ankstesnį motyvą kitame aukštyje */
  // Match accents share the room's flute, tonic, scale and music bus.
  // Schedule one bar ahead against the audio clock, independent of frame rate.
  var match = '';
  function pulse(b) {
    if (b.dead || !ctx) return;
    var step = match === 'kova' ? .284 : .337, tick = ctx.currentTime;
    var startAt = Math.max(b.next || 0, tick + .045), bar = b.bar++ % 8;
    var pattern = [[0,2,3,1],[0,2,5,3],[-1,1,3,2],[0,3,2,0],[0,2,3,5],[1,2,4,3],[2,1,0,-1],[0,3,1,0]][bar];
    pattern.forEach(function (degree,i) {
      var at = startAt - tick + i * 2 * step;
      var f = note(b.root, b.sc, degree);
      tone(f/2, {type:'triangle',g:i%2 ? .087 : .12,d:.36,at:at,to:b.bus});
      if (i===0 || i===2) tone(164,{f2:77,slide:.085,d:.24,g:.21,at:at,to:b.bus});
      if (i!==2) tone(f*2,{g:.052,d:.18,at:at+step,to:b.bus});
      if (bar%2===0 && (i===0||i===3)) {
        // Keep the response warm when the room has a higher tonic.
        flute(b,f<305?f*2:f,startAt+i*2*step,step*(i?1.5:2.8),.095);
      } else if (bar%2 && i===1) {
        tone(f,{type:'triangle',g:.078,d:.43,at:at,to:b.bus});
      }
    });
    b.next=startAt+8*step;
    b.tm=setTimeout(function(){pulse(b);},Math.max(60,(b.next-ctx.currentTime-.18)*1000));
  }
  function phrase(b) {
    if (b.dead || !ctx) return; var n = 3 + Math.floor(rnd(0, 4)), m = b.motif && Math.random() < .42 ? b.motif.slice() : null, i, at = ctx.currentTime + .15, pos, sum = 0;
    if (!m) { m = []; for (i = 0; i < n; i++) m.push([pick([-2, -1, -1, 1, 1, 2, 3]), pick([.5, .75, 1, 1, 1.5, 2])]); b.motif = m; }
    pos = b.pos = Math.max(0, Math.min(6, (b.pos || 0) + pick([-1, 0, 0, 1, 2]))); b.ask = !b.ask;
    m.forEach(function (q, k) {
      pos += q[0]; if (pos < -2) pos += 3; if (pos > 8) pos -= 3; var d = q[1] * b.beat * rnd(.94, 1.08); flute(b, note(b.root, b.sc, pos), at, d * .96, rnd(.26, .34)); if (d > b.beat && Math.random() < .25) flute(b, note(b.root, b.sc, pos + 1), at - .0 + d * .97, .13, .16); at += d + (Math.random() < .18 ? b.beat * .5 : .02);
    });
    var last = b.ask ? (pos > 4 ? 8 : 3) : (pos > 3 ? 5 : 0), ld = b.beat * rnd(2.6, 3.8); flute(b, note(b.root, b.sc, last), at, ld, .32); at += ld; b.pos = last > 4 ? 3 : 1;
    sum = at - ctx.currentTime; b.tm = setTimeout(function () { phrase(b); }, (sum + rnd(b.ask ? 1.8 : 3.6, b.ask ? 3.6 : 8)) * 1000);
  }
  function bed(b, kind, k) {   // tylus fonas: vėjas, vanduo, svirpliai arba žemas ūžesys
    var t = ctx.currentTime, keep = function (n) { b.src.push(n); return n; }, lfo = function (hz, depth, par) { var o = keep(ctx.createOscillator()), g = gain(depth, par); o.frequency.value = hz; o.connect(g); o.start(t); };
    if (kind === 'vejas' || kind === 'vanduo') {
      var sea = kind === 'vanduo', s = keep(ctx.createBufferSource()), g = gain((sea ? .085 : .050) * k, b.bus), q = filter(sea ? 'lowpass' : 'bandpass', sea ? 520 : 430, sea ? .4 : .9, g); s.buffer = white; s.loop = true; s.connect(q); s.start(t, Math.random());
      lfo(sea ? .11 : .07, (sea ? .055 : .026) * k, g.gain); lfo(sea ? .083 : .043, sea ? 210 : 190, q.frequency);
    } else if (kind === 'krioklys' || kind === 'ugnis') {   // krioklys - tolygus švelnus šniokštimas; ugnikalnis - labai žemas dundėjimas ir retas žarijų spragtelėjimas
      var hot = kind === 'ugnis', ws = keep(ctx.createBufferSource()), wg = gain((hot ? .20 : .040) * k, b.bus), wq = filter('lowpass', hot ? 120 : 950, .3, wg); ws.buffer = white; ws.loop = true; ws.connect(wq); ws.start(t, Math.random()); lfo(hot ? .05 : .09, (hot ? .07 : .008) * k, wg.gain);
      if (hot) { var ember = function () { if (b.dead) return; for (var i = 0, n = 1 + Math.floor(rnd(0, 3)); i < n; i++) air(rnd(800, 1500), { a: .004, d: .025, g: .028 * k, q: 1.3, at: i * rnd(.07, .18), to: b.bus, w: .3 }); b.tk = setTimeout(ember, rnd(1800, 5600)); }; b.tk = setTimeout(ember, 1600); }
    } else if (kind === 'ugesys') { var h = gain(.055 * k, b.bus); [.5, .5015, .75].forEach(function (m, i) { var o = keep(ctx.createOscillator()), g2 = gain(i > 1 ? .35 : 1, h); o.frequency.value = b.root * m * (b.root > 250 ? .5 : 1); o.connect(g2); o.start(t); }); lfo(.06, .022 * k, h.gain); }
    else { var chirp = function () { if (b.dead) return; var f = rnd(3500, 4100), n = 2 + Math.floor(rnd(0, 3)); for (var i = 0; i < n; i++) tone(f, { a: .012, d: .035, g: .020 * k, at: i * .075, to: b.bus, w: .1 }); b.tk = setTimeout(chirp, rnd(1300, 4200)); }; b.tk = setTimeout(chirp, 900); }
  }
  function start(name) {
    var rooms = {lighthouse:'sea',mist:'nature',sundial:'dunes',starwell:'space',maple:'autumn',thyme:'light',northern:'aurora',raingate:'nature',spore:'space',cinder:'dark'};
    var q = TH[name] || TH[rooms[name]] || TH.light; stop(.9); var b = band = { sc: q[0], root: q[1], beat: q[2], br: q[3], src: [], bus: gain(0, music) }; b.bus.connect(gain(.42, wet)); b.bus.connect(gain(.5, echo));
    b.bus.gain.setValueAtTime(0, ctx.currentTime); b.bus.gain.linearRampToValueAtTime(1, ctx.currentTime + 2.2); bed(b, q[4], q[5]); if (match) { b.bar=0; pulse(b); return; } b.tm = setTimeout(function () { phrase(b); }, 1200);
  }
  function stop(s) {
    var b = band; band = null; if (!b || !ctx) return; b.dead = true; clearTimeout(b.tm); clearTimeout(b.tk); var t = ctx.currentTime, g = b.bus.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, s / 3 || .01);
    setTimeout(function () { b.src.forEach(function (n) { try { n.stop(); } catch (e) { /* jau sustojo */ } }); try { b.bus.disconnect(); } catch (e) { /* jau atjungta */ } }, s * 1000 * 2 + 200);
  }

  // Muzika (fleita ir vietos fonas) - atskiras jungiklis (v2.25): pati neįsijungia, kol jos neįjungi; įsimenama „dojo-muzika“. Veiksmų garsus valdo on/toggle
  var MKEY = 'dojo-muzika', mus = false; try { mus = localStorage.getItem(MKEY) === '1'; } catch (e) { /* neįsimena */ }
  window.DojoSound = {
    mode: function (game) {
      if (match === game) return;
      match = game;
      if (band && th && on && mus && !document.hidden) {
        try { start(th); } catch (e) { stop(.1); }
      }
    },
    get on() { return on; },
    get music() { return mus; },
    musicToggle: function () { mus = !mus; try { localStorage.setItem(MKEY, mus ? '1' : '0'); } catch (e) { /* neįsimena */ } if (mus) { if (!on) { on = true; try { localStorage.setItem(KEY, '1'); } catch (e) { /* neįsimena */ } } wake(); if (ctx && th && !band) { try { start(th); } catch (e) { /* tyla */ } } } else stop(1.2); return mus; },
    get volume() { return vol; },
    set volume(v) { vol = Math.max(0, Math.min(1, +v || 0)); if (ctx && on && !document.hidden) level(vol, .05); },
    toggle: function () { on = !on; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { /* neįsimena */ } if (on) wake(); else hush(); return on; },
    play: play,
    theme: function (name) { name = name == null ? '' : String(name); if (name === th && (band || !ctx || !on || !mus)) return; th = name; if (!ctx || !on || !mus || document.hidden) return; try { if (name) start(name); else stop(1.2); } catch (e) { /* tyla */ } }
  };
})();
