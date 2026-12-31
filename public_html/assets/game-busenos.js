/* Dojo būsenos ir maži žaidimai: treniruotė „Taikiniai“, meditacija „Kvėpavimas“, miegas „Sapnai“. Serveris - app/game_states.php.
   DojoStates.bar(el) - trys pasirinkimai Dojo skydelyje; DojoStates.start(būsena) - žaidimas virš scenos; DojoStates.close() - uždaro.
   Laikas skaičiuojamas kadrais: paslėpus langą žaidimas pats sustoja. Taškus (0-100) skaičiuoja naršyklė, žvaigždutes ir dovanas - serveris. */
(function () {
  'use strict';
  const DL = window.DL;
  if (!DL) { window.DojoStates = { bar: function () {}, start: function () {}, close: function () {} }; return; }
  const T = DL.T, root = DL.root, A = DL.A, KEYS = ['treniruote', 'meditacija', 'miegas'];
  const still = !!window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const snd = n => { try { if (window.DojoSound && DojoSound.play) DojoSound.play(n); } catch (e) { /* be garso irgi gerai */ } };
  const ico = d => '<svg viewBox="0 0 24 24" class="px-ic ink-ic" aria-hidden="true">' + d + '</svg>';
  const IC = {
    treniruote: ico('<circle cx="8.500" cy="4.500" r="2.300"/><path d="M9 8l1 6.500M9.300 10.200 14 9.500l6.500-1M9.200 10 5.500 13M10 14.500 6 20.500M10 14.500l4.500 1.500.500 4.500"/>'),
    meditacija: ico('<circle cx="12" cy="4.800" r="2.300"/><path d="M12 8.800c-2.600 0-3.700 2-4.100 4.400L5.500 15.500M12 8.800c2.600 0 3.700 2 4.100 4.400l2.400 2.300M3.500 19.800c3-3 14-3 17 0M12 17.500c-.8 1.400-2.500 2.400-4.800 2.900M12 17.500c.8 1.400 2.500 2.400 4.800 2.900"/>'),
    miegas: ico('<path d="M19.500 14.700A8.300 8.300 0 1 1 9.600 4.600a7 7 0 0 0 9.900 10.100z"/><path d="M14.500 4h5l-5 5.500h5"/>')
  };
  const BACK = ico('<path d="M14 5l-7 7 7 7"/>'), PLAY = ico('<path d="M7 4.500v15l12.500-7.500z" fill="currentColor"/>'), OK = ico('<path d="m5 12.500 4.500 4.500L19 7.500"/>');
  const SHORT = { treniruote: T('Sportas'), meditacija: T('Ramybė'), miegas: T('Miegas') };
  const ACTION = { treniruote: T('Treniruotis'), meditacija: T('Medituoti'), miegas: T('Miegoti') };
  const NAME = { treniruote: T('Treniruojasi'), meditacija: T('Medituoja'), miegas: T('Miega') };
  const stars = (n, cls) => '<span class="st' + (cls ? ' ' + cls : '') + '" role="img" aria-label="' + n + ' ' + T('žvaigždutės iš 3') + '">' + '<i class="on"></i>'.repeat(n) + '<i></i>'.repeat(3 - n) + '</span>';
  const view = () => { const g = DL.hero().gt; return g.state || (g.state = {}); };
  const bestOf = k => (view().best || {})[k] || [0, 0], weekOf = k => !!(view().week || {})[k], weekN = () => KEYS.filter(weekOf).length;

  // ---------- Trys pasirinkimai skydelyje ----------
  let box = null, posed = '', sent = 0, want = '';
  /** Kovotojo poza - tik kai pasikeičia būsena arba pats kovotojas */
  function pose() {
    const k = M?.k || view().now || '', H = DL.hero(), key = k ? k + H.species + H.belt : ''; if (key === posed) return; posed = key;
    const f = root.querySelector('.dl-fig'); if (f && A.state) A.state(f, k);
  }
  const goalHint = () => T('Baik 3 žaidimus per savaitę. Gali kartoti tą patį.');
  function activityGoal(el,now,wk){
    let row=el.querySelector('.bs-goal');
    if(!row){
      row=document.createElement('button');
      row.type='button';row.className='bs-goal';row.dataset.miniGoals='';
      row.setAttribute('aria-haspopup','dialog');
      el.prepend(row);
    }
    row.innerHTML='<i aria-hidden="true">'+(IC[now]||DL.A.icon('dovana'))+'</i><span>'+T('Trumpi žaidimai')+
      '<small>'+T('Dovana')+' <b>'+wk[0]+'/'+wk[1]+'</b></small></span><i aria-hidden="true">›</i>';
    row.title=goalHint();
    row.setAttribute('aria-label',T('Trumpi žaidimai')+'. '+T('Savaitės dovana · {a} iš {b}',{a:wk[0],b:wk[1]})+'. '+row.title);
    const bed = root.querySelector('.spirit-bed');
    if (bed) {
      const label = now === 'miegas' ? T('Pabusti') : ACTION.miegas;
      bed.setAttribute('aria-label', label);
      bed.querySelector('.lb').textContent = label;
    }
  }
  function bar(el) {
    el = el || box; if (!el) return; box = el; const st = view(), now = st.now || '';
    const wk=DL.hero().gt.week;
    const key = JSON.stringify([now, st.best, st.week,wk]);
    if (el._key !== key) {
      el._key = key;
      el.classList.add('bs');
      if(A.spirits){
        activityGoal(el,now,wk);
      }else{
        if (!el._bs) {
          el._bs = 1;
          el.innerHTML = '<div class="bs-r">' + KEYS.map(k => '<button type="button" class="bs-b" data-state="' + k + '" aria-pressed="false"><span class="bs-i">' + IC[k] + '<span class="bs-ok">' + OK + '</span></span><b>' + NAME[k] + '</b><span class="bs-s" aria-hidden="true"></span></button>').join('') + '</div>' +
            '<button type="button" class="bs-go" hidden>' + PLAY + '<span><b>' + T('Žaisti') + ':</b> <em></em></span></button>';
          el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.mini) start(b.dataset.mini); else if (b.dataset.state) choose(b.dataset.state); });
        }
        KEYS.forEach(k => {
          const b = el.querySelector('[data-state="' + k + '"]'), s = bestOf(k)[1], w = weekOf(k);
          const label = now === k ? NAME[k] : ACTION[k];
          const title = b.querySelector('b'); title.textContent = label; title.dataset.short = SHORT[k];
          b.setAttribute('aria-pressed', now === k); b.setAttribute('aria-label', label + (s ? ', ' + s + ' ' + T('žvaigždutės iš 3') : '') + (w ? ', ' + T('šią savaitę sužaista') : ''));
          b.querySelector('.bs-s').innerHTML = '<span class="st">' + '<i class="on"></i>'.repeat(s) + '<i></i>'.repeat(3 - s) + '</span><i class="bs-w' + (w ? ' on' : '') + '"></i>';
        });
        const go = el.querySelector('.bs-go'); go.hidden = !now; el.classList.toggle('has', !!now);
        if (now) { go.dataset.mini = now; go.querySelector('em').textContent = GAMES[now].n; } else delete go.dataset.mini;
      }
    }
    pose();
  }
  /** Pasirinkti; antras paspaudimas - vėl laisvas. Matosi iškart, serveris įrašo po to */
  function choose(k) {
    if(!KEYS.includes(k))return;
    const was = view().now || '', next = was === k ? '' : k, n = ++sent; view().now = want = next; snd('tap'); bar();
    DL.api({ action: 'state', state: next }).then(r => { if (n !== sent) view().now = want; else if (!r.ok) view().now = was; bar(); });   // atėjo senesnis atsakymas - lieka paskutinis pasirinkimas
  }

  // ---------- Bendra žaidimams ----------
  const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };   // iš sėklos - kaskart kitaip
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = u => .5 - Math.cos(Math.PI * clamp(u, 0, 1)) / 2;
  /** Kur kovotojas ir kiek vietos aplink (px nuo scenos kampo) */
  function place() {
    const s = root.getBoundingClientRect(), h = (root.querySelector('.dl-hero') || root).getBoundingClientRect(), tall = s.width <= 768 && s.height > s.width;
    const x = h.left - s.left, y = h.top - s.top, right = x + h.width * .86;
    const free = tall ? { x: 0, y: Math.min(y + h.height, s.height - 250), w: s.width } : { x: Math.min(right, s.width * .62), y: 64, w: 0 };
    free.w = free.w || s.width - free.x; free.h = s.height - free.y;
    return { W: s.width, H: s.height, tall, hero: { x, y, w: h.width, h: h.height, cx: x + h.width * .43, head: y + h.height * .22 }, free };
  }
  const fighter = () => root.querySelector('.dl-hero');
  const later = (m, f, ms) => setTimeout(() => { if (M === m && m.box.isConnected) f(); }, ms);

  const GAMES = {
    // Keturi taikiniai tose pačiose vietose kaip kovoje. Žiedas susitraukia: kuo tiksliau, tuo daugiau (3, 2, 1)
    treniruote: {
      n: T('Taikiniai'), say: T('Spausk taikinį, kai žiedas jį paliečia.'),
      make(m) {
        const Z = ['galva', 'krutine', 'pilvas', 'kojos'], MOVE = { galva: 'mawashi', krutine: 'punch', pilvas: 'yoko', kojos: 'sweep' }, LBL = [T('Galva'), T('Krūtinė'), T('Pilvas'), T('Kojos')];
        const N = 12, gap = m.sec / N, list = []; let was = -1, sum = 0, t = 0, cur = null, seen = 0, hitN = 0, perfect = 0;
        for (let i = 0; i < N; i++) { let z = Math.floor(m.rnd() * 4); if (z === was) z = (z + 1 + Math.floor(m.rnd() * 3)) % 4; was = z; list.push({ z, at: i * gap + m.rnd() * 240, ring: 1650 - i * 34 }); }
        m.area.innerHTML = Z.map((z, i) => '<button type="button" class="mn-t" data-z="' + i + '" aria-label="' + LBL[i] + '"><i class="mn-ring"></i><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="p" cx="50" cy="50" r="45"/><path class="i" d="M50 8c25 0 43 18 42 43-1 24-19 41-43 41C25 92 7 74 8 50 9 27 26 9 46 8"/><circle class="o" cx="50" cy="50" r="24"/><circle class="c" cx="50" cy="50" r="9"/></svg><kbd>' + (i + 1) + '</kbd></button>').join('');
        const pads = Array.from(m.area.children), rings = pads.map(p => p.querySelector('.mn-ring')), post = document.createElement('i'); post.className = 'mn-post'; m.area.prepend(post);
        // Stulpas su taikiniais stovi prieš kovotoją; telefone jis arčiau mūsų - didesnis, kad patogu nykščiui. Kur žema (gulsčias telefonas) - taikiniai pakaitomis
        function lay() {
          const p = place(), h = p.hero, d = Math.round(p.tall ? clamp(p.W * .21, 72, 92) : clamp(h.h * .19, 58, 110)), step = Math.min(Math.max(h.h * .2, d + 8), (p.H - d - 76) / 3), zig = Math.sqrt(Math.max(0, (d + 6) * (d + 6) - step * step));
          const x = Math.min(h.x + h.w * 1.04, p.W - d / 2 - (p.tall ? 16 : 28)), y = Math.max(62 + d / 2, Math.min(h.y + h.h * .2, p.H - 14 - d / 2 - step * 3)), w = Math.round(d * .2);
          pads.forEach((b, i) => { b.style.width = b.style.height = d + 'px'; b.style.left = Math.round(x - (i % 2 ? 0 : zig) - d / 2) + 'px'; b.style.top = Math.round(y + step * i - d / 2) + 'px'; });
          post.style.cssText = 'width:' + w + 'px;left:' + Math.round(x - zig / 2 - w / 2) + 'px;top:' + Math.round(y - d * .6) + 'px;height:' + Math.round(step * 3 + d * 1.25) + 'px';
        }
        const off = z => { pads[z].classList.remove('lit'); rings[z].style.transform = ''; };
        function hit(z) {
          const c = cur; if (!c || c.z !== z) { if (m.t > 0 && pads[z].animate && !still) pads[z].animate([{ transform: 'none' }, { transform: 'scale(.95)' }, { transform: 'none' }], 160); return; }
          const d = Math.abs(t - c.at - c.ring), p = d <= 190 ? 3 : d <= 430 ? 2 : 1; cur = null; sum += p; hitN++; if (p === 3) perfect++; off(z); pads[z].classList.add('tap'); snd('tap');
          const a = A.act(fighter(), MOVE[Z[z]], { hold: 120, to: pads[z] }) || {};
          later(m, () => { pads[z].classList.remove('tap'); snd(p === 3 ? 'perfect' : 'hit'); pads[z].insertAdjacentHTML('beforeend', '<span class="mn-b b' + p + '"><i></i><i></i><i></i></span>'); const b = pads[z].lastChild; setTimeout(() => b.remove(), 800); }, a.hit || 0);
        }
        m.on(m.area, 'pointerdown', e => { const b = e.target.closest('.mn-t'); if (b) { e.preventDefault(); hit(+b.dataset.z); } });
        m.on(m.area, 'click', e => { const b = e.target.closest('.mn-t'); if (b && !e.detail) hit(+b.dataset.z); });   // Enter ant taikinio
        lay();
        return {
          lay, score: () => sum / (N * 3) * 100,
          summary: () => T('Pataikyta {h} iš {n} · tiksliai laiku {p}',{h:hitN, n:N, p:perfect}),
          key(e) { const z = { 1: 0, 2: 1, 3: 2, 4: 3, ArrowUp: 0, ArrowRight: 1, ArrowLeft: 2, ArrowDown: 3 }[e.key]; if (z == null) return false; if (!e.repeat) hit(z); return true; },
          step(time) {
            t = time; const c = list[seen]; if (c && t >= c.at) { seen++; cur = c; pads[c.z].classList.add('lit'); }
            if (!cur) return; const u = (t - cur.at) / cur.ring; if (t > cur.at + cur.ring + 430) { off(cur.z); cur = null; snd('miss'); return; }
            rings[cur.z].style.transform = 'scale(' + (u < 1 ? 2.5 - 1.5 * u : 1 - Math.min(.12, (u - 1) * .5)).toFixed(3) + ')';
          }
        };
      }
    },
    // Penki įkvėpimai: ratas auga - laikai, mažėja - paleidi. Klaidų nėra, tik taškai už buvimą kartu
    meditacija: {
      n: T('Kvėpavimas'), say: T('Laikyk, kol ratas auga, ir paleisk, kai jis mažėja.'),
      make(m) {
        const N = 5, one = m.sec / N, B = Array.from({ length: N }, () => ({ up: one * (.47 + m.rnd() * .09), n: [0, 0], ok: [0, 0] })); let held = false, word = '', last = -1, turn = m.rnd() * 360;
        m.area.innerHTML = '<div class="mn-o"><svg viewBox="-120 -120 240 240" aria-hidden="true"><circle class="g" r="100"/><g class="sp">' + Array.from({ length: 14 }, (x, i) => { const a = i / 14 * 6.283 + m.rnd(), r = 96 + m.rnd() * 18; return '<circle cx="' + (Math.cos(a) * r).toFixed(1) + '" cy="' + (Math.sin(a) * r).toFixed(1) + '" r="' + (1.4 + m.rnd() * 2).toFixed(1) + '"/>'; }).join('') + '</g>' +
          '<g class="c"><circle class="f" r="92"/><path class="e" d="M-6-95C50-98 95-55 95-1 95 53 52 95-2 95-56 95-95 52-94-2-93-40-72-72-40-86"/><path class="e2" d="M18-88C62-78 88-44 88-2 88 46 48 88 0 88"/></g></svg><b class="mn-w"></b><span class="mn-n" aria-hidden="true">' + '<i></i>'.repeat(N) + '</span></div>';
        const $ = s => m.area.querySelector(s), o = $('.mn-o'), c = $('.c'), sp = $('.sp'), w = $('.mn-w'), dots = m.area.querySelectorAll('.mn-n i');
        const hold = v => { if (held === v) return; held = v; o.classList.toggle('held', v); if (v) snd('tap'); };
        m.on(m.box, 'pointerdown', e => { if (e.target.closest('button')) return; e.preventDefault(); hold(true); });
        ['pointerup', 'pointercancel', 'blur'].forEach(n => m.on(window, n, () => hold(false)));
        const lay = () => { const p = place(), f = p.free, d = Math.round(Math.min(f.w - 24, f.h - (p.tall ? 24 : 60), p.tall ? 330 : 460)); o.style.cssText = '--d:' + d + 'px;width:' + d + 'px;height:' + d + 'px;left:' + Math.round(f.x + (f.w - d) / 2) + 'px;top:' + Math.round(f.y + (f.h - d) / 2) + 'px'; };
        lay();
        return {
          lay, summary: () => {
            const ratio = i => Math.round(100 * B.reduce((s,b)=>s+b.ok[i],0) / Math.max(1,B.reduce((s,b)=>s+b.n[i],0)));
            return T('Laikymas {a} % · paleidimas {b} %',{a:ratio(0),b:ratio(1)});
          },
          score: () => B.reduce((s, b) => s + 20 * Math.sqrt((b.n[0] ? b.ok[0] / b.n[0] : 0) * (b.n[1] ? b.ok[1] / b.n[1] : 0)), 0),
          key(e, up) { if (e.key !== ' ' && e.key !== 'Enter') return false; if (up) hold(false); else if (!e.repeat) hold(true); return true; },
          step(t, dt) {
            const i = Math.min(N - 1, Math.floor(t / one)), b = B[i], u = t - i * one, up = u < b.up, v = up ? u : u - b.up, len = up ? b.up : one - b.up, s = up ? ease(v / len) : 1 - ease(v / len);
            if (v > 420 && len - v > 140) { b.n[up ? 0 : 1] += dt; if (held === up) b.ok[up ? 0 : 1] += dt; }   // keičiantis krypčiai - laiko sureaguoti
            const say = up ? T('Laikyk') : T('Paleisk'); if (say !== word) { word = say; w.textContent = say; o.classList.toggle('up', up); snd(up ? 'breath' : 'release'); }
            o.classList.toggle('in', held === up); c.setAttribute('transform', 'scale(' + (.52 + .48 * s).toFixed(3) + ')');
            sp.setAttribute('transform', 'rotate(' + (still ? turn : turn + t / 160).toFixed(1) + ') scale(' + (1.2 - .2 * s).toFixed(3) + ')');
            if (i !== last) { last = i; dots.forEach((d, n) => d.classList.toggle('on', n < i)); }
          }
        };
      }
    },
    // Sapnai kyla nuo miegančio kovotojo: žvaigždės, mėnuliai, gervės - gaudomi, pilki dygliuoti debesys - praplaukia
    miegas: {
      n: T('Sapnai'), say: T('Gaudyk gražius sapnus, o pilkus debesis praleisk.'),
      make(m) {
        const PIC = {
          star: '<path d="M32 6l8 17 18 2.500-13 13 3.500 18.500L32 48l-16.500 9L19 38.500 6 25.500 24 23z"/>', moon: '<path d="M40 7a25.500 25.500 0 1 0 17 35A21.500 21.500 0 0 1 40 7z"/>',
          crane: '<path d="M30 35 11 9l27 18zM30 35 48 7l-5 25zM27 39 4 31l19 15zM41 36l14-15 6 5-9 2-9 15zM23 46l8-12 12 9-8 10z"/>',
          cloud: '<path d="M14 45 5 48l6-9-7-7 10-2 1-11 9 5 7-11 6 10 11-6-.5 11L59 30l-8 8 8 8-11-1z"/><path class="z" d="M22 35c1.500 2 4.500 2 6 0M36 35c1.500 2 4.500 2 6 0"/>'
        }, SAY = { star: T('Žvaigždė'), moon: T('Mėnulis'), crane: T('Gervė'), cloud: T('Debesis') };
        const GOOD = 14, BAD = 6, N = GOOD + BAD, LIFE = still ? 7600 : 6800, list = []; let got = 0, bad = 0, seen = 0, p = place(), kb = false;
        const kinds = Array.from({ length: N }, (x, i) => i < BAD ? 'cloud' : ['star', 'moon', 'crane'][i % 3]); for (let i = N - 1; i > 0; i--) { const j = Math.floor(m.rnd() * (i + 1)), x = kinds[i]; kinds[i] = kinds[j]; kinds[j] = x; }
        if (kinds[0] === 'cloud') { const j = kinds.findIndex(k => k !== 'cloud'); kinds[0] = kinds[j]; kinds[j] = 'cloud'; }   // pirmas visada gražus
        let lane = m.rnd(); kinds.forEach((k, i) => { lane = (lane + .28 + m.rnd() * .34) % 1; list.push({ k, at: (i + m.rnd() * .5) * (m.sec - 5600) / N, x: lane, s: m.rnd() * 6, el: null }); });
        const lay = () => { p = place(); p.d = p.tall ? 76 : 96; };
        function at(it, t) {
          const u = (t - it.at) / LIFE, to = p.d / 2 + 8 + it.x * (p.W - p.d - 16), from = p.tall ? to : p.hero.cx + (it.x - .5) * p.hero.w * .5, y0 = p.tall ? p.H + p.d * .4 : Math.min(p.H - p.d * .6, p.hero.y + p.hero.h * .86);
          return { u, x: from + (to - from) * Math.sin(Math.min(1, u * 1.5) * Math.PI / 2) + (still ? 0 : Math.sin(t / 900 + it.s) * 12), y: y0 - (y0 - p.d * .5 - 52) * u };
        }
        function take(it) {
          if (!it.el || it.out) return; it.out = 1; const el = it.el, b = it.k === 'cloud', q = at(it, m.t), focus = document.activeElement === el; if (b) { bad++; snd('miss'); } else { snd('catch' + (got % 4)); got++; }
          el.classList.add(b ? 'puff' : 'got'); el.style.opacity = '0'; el.style.transform = 'translate(' + Math.round((b ? q.x : p.hero.cx) - p.d / 2) + 'px,' + Math.round((b ? q.y : p.hero.head) - p.d / 2) + 'px) scale(' + (b ? 1.25 : .3) + ')';
          if (focus && kb) move(0, -1, it); setTimeout(() => el.remove(), 420);
        }
        const live = () => list.filter(i => i.el && !i.out);
        function move(dx, dy, from) {   // rodyklės - prie artimiausio sapno ta kryptimi
          const all = live(), cur = from || all.find(i => i.el === document.activeElement); if (!all.length) return; let best = null, min = 1e9; const c = cur ? at(cur, m.t) : { x: p.W / 2, y: p.H / 2 };
          all.forEach(i => { if (i === cur) return; const q = at(i, m.t), ax = q.x - c.x, ay = q.y - c.y, f = ax * dx + ay * dy, d = Math.hypot(ax, ay) + (cur && !from && f <= 0 ? 4000 : 0) + Math.abs(ax * dy - ay * dx) * .8; if (d < min) { min = d; best = i; } });
          if (best) best.el.focus({ preventScroll: true });
        }
        m.on(m.area, 'pointerdown', e => { const b = e.target.closest('.mn-d'); if (b) { e.preventDefault(); kb = false; take(b._it); } });
        m.on(m.area, 'click', e => { const b = e.target.closest('.mn-d'); if (b && !e.detail) take(b._it); });
        lay();
        return {
          lay, score: () => Math.max(0, got / GOOD * 100 - bad * 6),
          summary: () => T('Sapnai {g} iš {n} · debesys −{bad}',{g:got,n:GOOD,bad:bad*6}),
          key(e) { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return false; kb = true; move(d[0], d[1]); return true; },
          step(t) {
            while (list[seen] && t >= list[seen].at) {
              const it = list[seen++], el = document.createElement('button'); el.type = 'button'; el.className = 'mn-d k-' + it.k; el._it = it; it.el = el; el.setAttribute('aria-label', SAY[it.k]); el.style.width = el.style.height = p.d + 'px';
              el.innerHTML = '<svg viewBox="0 0 64 64" aria-hidden="true">' + PIC[it.k] + '</svg>'; m.area.appendChild(el);
            }
            live().forEach(it => { const q = at(it, t); if (q.u >= 1) { const f = kb && document.activeElement === it.el; it.out = 1; it.el.remove(); if (f) move(0, 1, it); return; } it.el.style.transform = 'translate(' + (q.x - p.d / 2).toFixed(1) + 'px,' + (q.y - p.d / 2).toFixed(1) + 'px) scale(' + Math.min(1, .35 + q.u * 5).toFixed(2) + ')'; it.el.style.opacity = q.u > .9 ? ((1 - q.u) * 10).toFixed(2) : ''; });
          }
        };
      }
    }
  };

  // ---------- Žaidimo langas: pradžia, 3-2-1, žaidimas, rezultatas ----------
  let M = null;
  function practice() {
    const [n,max]=DL.hero().gt.week;
    const dots=Array.from({length:max},(_,i)=>'<i class="'+(i<n?'on':'')+'"></i>').join('');
    return '<div class="sp-quest">'+A.icon('dovana')+'<div><b>'+
      (n>=max?T('Savaitės dovana uždirbta.'):T('Savaitės dovana · {a} iš {b}',{a:n,b:max}))+
      '</b><span class="wk-d" aria-hidden="true">'+dots+'</span><small>'+goalHint()+'</small></div></div>'+
      '<details class="mn-route" open><summary>'+T('Pasirink veikėjo pozą arba pradėk žaidimą.')+'</summary>'+
      '<div>'+KEYS.map(k=>'<section><button class="dl-b" type="button" data-pose="'+k+'" aria-pressed="'+(view().now===k)+'">'+IC[k]+
        '<span><small>'+T('Poza')+'</small><b>'+(view().now===k?NAME[k]:ACTION[k])+'</b></span></button>'+
        '<button class="dl-b" type="button" data-practice="'+k+'">'+PLAY+
        '<span><b>'+GAMES[k].n+'</b><small>'+T('{n} sek.',{n:view().duration?.[k]||28})+'</small></span>'+stars(bestOf(k)[1])+'</button></section>').join('')+
      '</div></details><p class="wk-tip">'+T('Tinka trumpi žaidimai, kovos, keturių žaidimas ir kortų dvikovos. Laimėti nebūtina.')+'</p>';
  }
  function start(k) {
    if (!GAMES[k] || M || root.classList.contains('in-game')) return; if (DL.infoHide) DL.infoHide(); if (DL.tutEnd) DL.tutEnd();
    const b = document.createElement('div'), g = GAMES[k]; b.className = 'dl-mini'; b.dataset.g = k; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.setAttribute('aria-label', g.n);
    b.innerHTML = '<div class="mn-a" role="group" tabindex="-1" aria-label="' + g.n + '"></div><div class="mn-c" aria-hidden="true"></div><div class="mn-top"><button type="button" class="dl-b mn-q" data-bm="quit">' + BACK + T('Atgal') + '</button><i class="mn-p" aria-hidden="true"><u></u></i></div><div class="mn-k" aria-live="polite"></div>';
    root.appendChild(b); root.classList.add('in-mini'); if (DL.step) DL.step();   // telefono „Atgal“ uždaro žaidimą, o ne puslapį
    const m = M = { k, box: b, area: b.querySelector('.mn-a'), card: b.querySelector('.mn-k'), num: b.querySelector('.mn-c'), line: b.querySelector('.mn-p u'), t: 0, run: false, off: [] };
    pose();
    m.on = (el, n, f) => { el.addEventListener(n, f); m.off.push(() => el.removeEventListener(n, f)); };
    b.addEventListener('click', e => { e.stopPropagation(); const x = e.target.closest('[data-bm]'); if (!x || x.disabled || m.lock > performance.now()) return; const d = x.dataset.bm; if (d === 'quit') quit(); else if (d === 'go') go(x); });
    b.addEventListener('contextmenu', e => { if (m.run) e.preventDefault(); });
    card('<i class="mn-i">' + IC[k] + '</i><h2>' + g.n + '</h2><p>' + g.say + '</p><div class="mn-f"><button type="button" class="dl-b pri" data-bm="go">' + PLAY + T('Žaisti') + '</button></div>', '[data-bm="go"]');
  }
  function card(html, focus, wait) {
    const m = M, f = () => { const x = m.card.querySelector(focus); if (x && !root.dataset.contactOpen) x.focus({ preventScroll: true }); }; m.card.innerHTML = html; m.card.hidden = false; m.lock = wait ? performance.now() + wait : 0; if (wait) later(m, f, wait); else f();
  }
  function go(btn) {
    const m = M; if (!m || m.run || m.wait) return; m.wait = 1; btn.disabled = true;
    DL.api({ action: 'mini_start', state: m.k }).then(r => {
      m.wait = 0; if (M !== m) return; if (!r.ok) { btn.disabled = false; return; }
      clear(m); m.id = r.id; m.sec = r.sec * 1000; m.rnd = rng(r.seed); m.t = -2400; m.last = 0; m.n = 0; m.run = true; m.card.hidden = true; m.line.style.transform = 'scaleX(0)';
      m.box.classList.remove('play', 'end'); m.game = GAMES[m.k].make(m); if (!root.dataset.contactOpen) m.area.focus({ preventScroll: true }); requestAnimationFrame(t => frame(m, t));
    });
  }
  function clear(m) { m.off.forEach(f => f()); m.off = []; m.area.innerHTML = ''; m.game = null; m.num.textContent = ''; }
  function frame(m, now) {
    if (M !== m || !m.run) return; if (root.classList.contains('in-game')) return quit(true);   // draugas pakvietė į kovą
    if (root.inert || root.dataset.contactOpen) { m.last = 0; requestAnimationFrame(t => frame(m, t)); return; }
    const dt = m.last ? clamp(now - m.last, 0, 100) : 0; m.last = now; m.t += dt; if (!(m.f = ((m.f || 0) + 1) % 20)) m.game.lay();   // kovotojas gali dar eiti į vietą
    if (m.t < 0) { const n = Math.ceil(-m.t / 800); if (n !== m.n) { m.n = n; m.num.innerHTML = '<b>' + n + '</b>'; snd('tap'); } }
    else {
      if (m.n) { m.n = 0; m.num.textContent = ''; m.box.classList.add('play'); m.game.lay(); }
      m.line.style.transform = 'scaleX(' + Math.min(1, m.t / m.sec).toFixed(4) + ')'; if (m.t >= m.sec) return finish(m); m.game.step(m.t, dt);
    }
    requestAnimationFrame(t => frame(m, t));
  }
  function finish(m) {
    m.summary = m.game.summary();
    const score = Math.round(m.game.score()); m.run = false; clear(m); m.box.classList.remove('play'); m.box.classList.add('end');
    const previous = bestOf(m.k)[0];
    // A finish or receipt can land after the player has already pressed Escape.
    const closed = reply => {
      if (M === m) return false;
      if (A.spirits && reply.ok && !M && !root.matches('.has-sheet,.in-game')) DL.home();
      return true;
    };
    const recover = async () => {
      const saved = await DL.api({ receipt: 'mini', id: m.id }, true);
      if (closed(saved)) return true;
      if (!saved.ok) return false;
      result(m, { ...saved, best: saved.score > previous });
      return true;
    };
    const send = async retry => {
      const r = await DL.api({ action: 'mini_end', id: m.id, score }, true);
      if (closed(r)) return;
      if (r.ok) return result(m, r);
      if (retry && !r.error) {
        return later(m, async () => { if (!await recover()) send(false); }, 1200);
      }
      // The first response can arrive after the initial receipt lookup.
      if (!retry && await recover()) return;
      if (r.error) DL.toast(r.error);
      result(m, r);
    };
    send(true);
  }
  function result(m, r) {
    const n = r.ok ? r.stars : 0, w = weekN(), b = bestOf(m.k)[1], btn = '<div class="mn-f"><button type="button" class="dl-b" data-bm="quit">' + T('Baigti') + '</button><button type="button" class="dl-b pri" data-bm="go">' + T('Dar kartą') + '</button></div>';
    if (!r.ok) return card('<h2>' + T('Nepavyko išsaugoti') + '</h2>' + btn, '[data-bm="go"]');
    const next = view().thresholds?.[n-1];
    const total = DL.hero().gt.week;
    const weekDone = total && total[0] >= total[1];
    const report = '<div class="mn-report"><strong>'+Number(r.score)+' / 100</strong><small>'+m.summary+'</small>'+
      (next>r.score?'<small>'+T('Iki kitos žvaigždutės trūksta {n} tšk.',{n:next-r.score})+'</small>':'')+'</div>';
    snd(n > 1 ? 'win' : 'star'); if (m.k === 'treniruote' && n > 1) A.act(fighter(), 'win', { hold: 500 });
    card('<h2>' + (r.best && n > 1 ? T('Naujas rekordas!') : n > 2 ? T('Puikiai!') : T('Šaunu!')) + '</h2>' + stars(n, 'big') + report + (r.best ? '' : '<p class="mn-best">' + T('Tavo geriausias') + ' ' + stars(b) + '</p>') + (r.xp ? '<p class="mn-xp">+' + r.xp + ' XP</p>' : '') +
      '<div class="mn-wk">' + (A.spirits && total ? Array.from({length:total[1]},(_,i)=>'<span class="'+(i<total[0]?'on':'')+'">'+A.icon('dovana')+'</span>').join('') : KEYS.map(k => '<span class="' + (weekOf(k) ? 'on' : '') + '">' + IC[k] + '<i class="bs-w' + (weekOf(k) ? ' on' : '') + '"></i></span>').join('')) + '</div><p>' + T('Šią savaitę: {a} iš 3', { a: A.spirits && total ? total[0] : w }) + '<small>' + (weekDone ? T('Savaitės dovana uždirbta.') : A.spirits ? goalHint() : w > 2 ? T('Visi trys kartu yra vienas baigtas žaidimas savaitės dovanai.') : T('Sužaisk visus tris ir būsi arčiau savaitės dovanos.')) + '</small></p>' + btn, '[data-bm="quit"]', 600);
  }
  /** Išeiti: anksčiau laiko - nieko negauni ir nieko neprarandi */
  function quit(quiet) {
    const m = M; if (!m) return; M = null; m.run = false; clear(m); m.box.remove(); root.classList.remove('in-mini'); DL.home(); bar(); if (quiet) return;
    const b = root.querySelector('.bs-goal') || root.querySelector('[data-mini="' + m.k + '"]') || root.querySelector('[data-state="' + m.k + '"]'); if (b) b.focus({ preventScroll: true });
  }
  document.addEventListener('keydown', e => {
    if (!M || root.inert || root.dataset.contactOpen || e.target.closest?.('#chatFab,#chatPanel,#fb')) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return quit(); }
    if (M.run && M.game && !(e.target.closest && e.target.closest('.mn-top')) && M.game.key && M.game.key(e)) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  document.addEventListener('keyup', e => { if (!root.inert && !root.dataset.contactOpen && !e.target.closest?.('#chatFab,#chatPanel,#fb') && M && M.run && M.game && M.k === 'meditacija' && !(e.target.closest && e.target.closest('.mn-top')) && M.game.key(e, true)) e.preventDefault(); }, true);
  addEventListener('resize', () => { if (M && M.game) M.game.lay(); });

  window.DojoStates = { bar, start, close: quit, practice, choose };
})();
