// Žaidimo stiliaus variantai: vienas skeletas (kamae → oi-zuki → kamae), keturi piešimo būdai, du lygiai (paprastas / legendinis).
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var P = {
    kamae: { head: [118, 58], neck: [116, 80], pel: [104, 158], sh: [114, 90], le: [142, 114], lh: [166, 100], re: [94, 124], rh: [124, 120], lk: [140, 198], lf: [166, 248], rk: [82, 202], rf: [56, 248] },
    zuki: { head: [128, 60], neck: [123, 82], pel: [104, 160], sh: [121, 92], le: [162, 94], lh: [204, 92], re: [92, 120], rh: [98, 144], lk: [152, 198], lf: [180, 248], rk: [80, 204], rf: [42, 250] }
  };
  var KEYS = Object.keys(P.kamae), CYCLE = 2.6, TAU = Math.PI * 2;
  function lerp(a, b, k) { return a + (b - a) * k; }
  function lp(a, b, k) { return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; }
  function easeOut(k) { return 1 - Math.pow(1 - k, 3); }
  function easeIO(k) { return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  function punch(t) { var u = t % CYCLE; if (u < 1) return 0; if (u < 1.14) return easeOut((u - 1) / .14); if (u < 1.75) return 1; if (u < 2.15) return 1 - easeIO((u - 1.75) / .4); return 0; }
  function pose(t) {
    var k = punch(t), J = {}, bob = Math.sin(t * TAU / CYCLE * 2) * 1.2 * (1 - k);
    KEYS.forEach(function (n) { J[n] = lp(P.kamae[n], P.zuki[n], k); if (n !== 'lf' && n !== 'rf') J[n][1] += bob; });
    J.k = k; return J;
  }
  function noise(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function perp(a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [-dy / L, dx / L]; }
  function at(a, b, f) { return lp(a, b, f); }
  function line(c, pts, w, col) {
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke();
  }
  function torso(J, wTop, wBot, ext) {
    var a = J.neck, b = J.pel, p = perp(a, b), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, b2 = [b[0] + dx / L * ext, b[1] + dy / L * ext];
    return [[a[0] + p[0] * wTop, a[1] + p[1] * wTop], [a[0] - p[0] * wTop, a[1] - p[1] * wTop], [b2[0] - p[0] * wBot, b2[1] - p[1] * wBot], [b2[0] + p[0] * wBot, b2[1] + p[1] * wBot]];
  }
  function fillPoly(c, pts, fill, stroke, w) {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = w || 2; c.lineJoin = 'round'; c.stroke(); }
  }
  function belt(c, J, f, half, w, col, tails, t, tcol) {
    var a = J.neck, b = J.pel, m = at(a, b, f), p = perp(a, b);
    line(c, [[m[0] + p[0] * half, m[1] + p[1] * half], [m[0] - p[0] * half, m[1] - p[1] * half]], w, col);
    if (!tails) return;
    var k = [m[0] - p[0] * (half - 4), m[1] - p[1] * (half - 4)], sw = Math.sin(t * 3.2) * 2.5;
    line(c, [k, [k[0] + 4 + sw, k[1] + 9], [k[0] + 3 + sw * 1.6, k[1] + 19]], w * .62, tcol || col);
    line(c, [k, [k[0] + 9 + sw, k[1] + 8], [k[0] + 11 + sw * 1.4, k[1] + 17]], w * .62, tcol || col);
  }
  var tex = {};
  function texture(key, base, dark, light, fibers) {
    if (tex[key]) return tex[key];
    var cv = document.createElement('canvas'); cv.width = 240; cv.height = 280; var c = cv.getContext('2d');
    c.fillStyle = base; c.fillRect(0, 0, 240, 280);
    for (var i = 0; i < 1400; i++) { c.fillStyle = noise(i) < .5 ? dark : light; c.globalAlpha = .05 + noise(i + 7) * .08; c.fillRect(noise(i + 1) * 240, noise(i + 2) * 280, 1 + noise(i + 3) * 1.5, 1); }
    if (fibers) { c.globalAlpha = .08; c.strokeStyle = dark; c.lineWidth = .6; for (var j = 0; j < 60; j++) { var x = noise(j + 30) * 240, y = noise(j + 60) * 280; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 8, y + noise(j) * 6 - 3, x + 4 + noise(j + 5) * 14, y + noise(j + 9) * 8 - 4); c.stroke(); } }
    c.globalAlpha = 1; tex[key] = cv; return cv;
  }

  // ---------- A. Tušas (sumi-e) ----------
  function brush(c, a, b, w0, w1, col, seed) {
    var L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.ceil(L / 1.5)), pp = perp(a, b);
    c.fillStyle = col;
    for (var i = 0; i <= n; i++) {
      var f = i / n, w = lerp(w0, w1, f) * (.88 + .24 * noise(seed + i * .37)), j = (noise(seed * 3 + i) - .5) * .9;
      c.beginPath(); c.arc(lerp(a[0], b[0], f) + pp[0] * j, lerp(a[1], b[1], f) + pp[1] * j, Math.max(.4, w / 2), 0, TAU); c.fill();
    }
  }
  function enso(c, cx, cy, r, col, t) {
    c.fillStyle = col; var a0 = 3.6, a1 = 3.6 + TAU * .86;
    for (var a = a0; a < a1; a += .018) {
      var f = (a - a0) / (a1 - a0), w = 2 + 13 * Math.pow(Math.sin(Math.PI * Math.min(1, f * 1.15)), .7) * (.85 + .3 * noise(a * 40));
      var rr = r + (noise(a * 13) - .5) * 2.2;
      c.beginPath(); c.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, w / 2, 0, TAU); c.fill();
    }
  }
  function drawInk(c, J, leg, t) {
    c.drawImage(texture('paper', '#F3ECDD', '#7A6A55', '#FFFFFF', true), 0, 0);
    var ink = 'rgba(24,21,19,.9)';
    if (leg) { c.globalAlpha = .9; enso(c, 116, 150, 96, '#B3302A', t); c.globalAlpha = 1; }
    // galvos raištis (hachimaki) - plaikstosi už galvos
    if (leg) {
      var pts = [], h = J.head; for (var i = 0; i < 9; i++) pts.push([h[0] - 12 - i * 5.5, h[1] - 6 + i * 1.6 + Math.sin(t * 6 + i * .7) * (1 + i * .45)]);
      for (var s = 0; s < pts.length - 1; s++) brush(c, pts[s], pts[s + 1], 4.2 - s * .4, 3.8 - s * .4, '#B3302A', 900 + s);
    }
    brush(c, J.pel, J.rk, 9, 7, ink, 11); brush(c, J.rk, J.rf, 7, 3, ink, 12);
    brush(c, J.sh, J.re, 7, 6, ink, 13); brush(c, J.re, J.rh, 6, 4, ink, 14);
    brush(c, J.neck, J.pel, 12, 10, ink, 15);
    brush(c, J.pel, J.lk, 9, 7, ink, 16); brush(c, J.lk, J.lf, 7, 3, ink, 17);
    brush(c, J.sh, J.le, 7, 6, ink, 18); brush(c, J.le, J.lh, 6, 3.5, ink, 19);
    // galva - netaisyklingas tušo taškas
    c.fillStyle = ink; c.beginPath();
    for (var q = 0; q <= 22; q++) { var an = q / 22 * TAU, r = 13 + (noise(q + 40) - .5) * 2.4; c[q ? 'lineTo' : 'moveTo'](J.head[0] + Math.cos(an) * r, J.head[1] + Math.sin(an) * r); }
    c.fill();
    var m = at(J.neck, J.pel, .82), p = perp(J.neck, J.pel);
    brush(c, [m[0] + p[0] * 13, m[1] + p[1] * 13], [m[0] - p[0] * 13, m[1] - p[1] * 13], 6, 5, leg ? '#111' : '#C9A227', 50);
    if (leg) {
      // kintsugi - auksinės įtrūkimų linijos
      c.save(); c.shadowColor = 'rgba(212,175,55,.8)'; c.shadowBlur = 4;
      line(c, [at(J.neck, J.pel, .1), [at(J.neck, J.pel, .3)[0] - 3, at(J.neck, J.pel, .3)[1]], [at(J.neck, J.pel, .5)[0] + 2, at(J.neck, J.pel, .5)[1]], at(J.neck, J.pel, .7)], 1.6, '#D4AF37');
      line(c, [at(J.sh, J.le, .2), [at(J.sh, J.le, .6)[0], at(J.sh, J.le, .6)[1] + 2], at(J.le, J.lh, .5)], 1.4, '#D4AF37');
      line(c, [at(J.pel, J.lk, .3), [at(J.pel, J.lk, .7)[0] + 2, at(J.pel, J.lk, .7)[1]], at(J.lk, J.lf, .4)], 1.4, '#D4AF37');
      c.restore();
      if (J.k > .3) { c.fillStyle = 'rgba(24,21,19,' + (J.k * .8) + ')'; for (var d = 0; d < 12; d++) { c.beginPath(); c.arc(J.lh[0] + 8 + noise(d) * 26, J.lh[1] + (noise(d + 20) - .5) * 26, .8 + noise(d + 40) * 2.4, 0, TAU); c.fill(); } }
      c.fillStyle = '#B3302A'; c.fillRect(196, 236, 28, 28); c.fillStyle = '#FBEFE8'; c.font = 'bold 19px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('空', 210, 251);
    }
  }

  // ---------- B. Gi linija ----------
  function drawGi(c, J, leg, t) {
    var bg = c.createLinearGradient(0, 0, 0, 280); bg.addColorStop(0, '#F4F2EE'); bg.addColorStop(1, '#E6E2DA');
    c.fillStyle = bg; c.fillRect(0, 0, 240, 280); c.fillStyle = 'rgba(31,42,68,.12)'; c.fillRect(0, 252, 240, 2);
    var ink = '#1F2A44', gi = leg ? '#1C1A24' : '#FFFFFF', trim = leg ? '#D9A441' : '#1F2A44', bl = leg ? '#0E0E12' : '#F2C230';
    if (leg) {
      // devynios lapės uodegos - aura
      var O = [J.pel[0] - 8, J.pel[1] - 26];
      for (var i = 0; i < 9; i++) {
        var a = (196 + i * 18) * Math.PI / 180 + Math.sin(t * 1.6 + i) * .07, len = 88 + noise(i) * 30, tip = [O[0] + Math.cos(a) * len, O[1] + Math.sin(a) * len], pp = [-Math.sin(a), Math.cos(a)], mid = at(O, tip, .5);
        var g = c.createLinearGradient(O[0], O[1], tip[0], tip[1]); g.addColorStop(0, 'rgba(255,150,50,.42)'); g.addColorStop(1, 'rgba(255,80,40,0)');
        c.fillStyle = g; c.beginPath(); c.moveTo(O[0], O[1]); c.quadraticCurveTo(mid[0] + pp[0] * 13, mid[1] + pp[1] * 13, tip[0], tip[1]); c.quadraticCurveTo(mid[0] - pp[0] * 13, mid[1] - pp[1] * 13, O[0], O[1]); c.fill();
      }
      for (var s = 0; s < 16; s++) { var y = 262 - ((t * 26 + noise(s + 9) * 260) % 230); c.fillStyle = 'rgba(230,176,60,' + (.35 + noise(s) * .5) + ')'; c.beginPath(); c.arc(50 + noise(s) * 150, y, 1 + noise(s + 3) * 1.6, 0, TAU); c.fill(); }
    }
    function limb(pts, ow, iw) { line(c, pts, ow, trim); line(c, pts, iw, gi); }
    function foot(k, f) { var d = f[0] > k[0] ? 1 : -1; line(c, [f, [f[0] + 9, f[1] + 1]], 7, ink); }
    limb([J.pel, J.rk, J.rf], 17, 12); foot(J.rk, J.rf);
    limb([J.sh, J.re, at(J.re, J.rh, .55)], 15, 10); line(c, [at(J.re, J.rh, .55), J.rh], 6, ink); c.fillStyle = ink; c.beginPath(); c.arc(J.rh[0], J.rh[1], 5.5, 0, TAU); c.fill();
    fillPoly(c, torso(J, 15, 14, 16), gi, trim, 2.5);
    var nk = J.neck, pv = perp(J.neck, J.pel), v = at(J.neck, J.pel, .42);
    line(c, [[nk[0] + pv[0] * 9, nk[1] + pv[1] * 9], v, [nk[0] - pv[0] * 9, nk[1] - pv[1] * 9]], 2.4, trim);
    belt(c, J, .82, 15, 7, bl, true, t, leg ? '#0E0E12' : bl);
    if (leg) { var m = at(J.neck, J.pel, .82); line(c, [[m[0] + pv[0] * 15, m[1] + pv[1] * 15 - 2.2], [m[0] - pv[0] * 15, m[1] - pv[1] * 15 - 2.2]], 1.2, '#D9A441'); }
    limb([J.pel, J.lk, J.lf], 17, 12); foot(J.lk, J.lf);
    limb([J.sh, J.le, at(J.le, J.lh, .55)], 15, 10); line(c, [at(J.le, J.lh, .55), J.lh], 6, ink); c.fillStyle = ink; c.beginPath(); c.arc(J.lh[0], J.lh[1], 5.5, 0, TAU); c.fill();
    c.fillStyle = ink; c.beginPath(); c.arc(J.head[0], J.head[1], 14, 0, TAU); c.fill();
    if (leg) {
      line(c, [[J.head[0] - 13, J.head[1] - 5], [J.head[0] + 13, J.head[1] - 7]], 4.5, '#C8372D');
      var tl = []; for (var q = 0; q < 7; q++) tl.push([J.head[0] - 13 - q * 6, J.head[1] - 5 + q * 1.5 + Math.sin(t * 7 + q * .8) * (1 + q * .5)]);
      line(c, tl, 3.4, '#C8372D');
      line(c, [[J.head[0] + 6, J.head[1] - 1], [J.head[0] + 11, J.head[1] - 1]], 2, '#FFE9A8');
    }
  }

  // ---------- C. Popieriaus karpinys ----------
  function drawPaper(c, J, leg, t) {
    c.drawImage(texture('kraft', '#D7C29E', '#6E5636', '#F5E9D2', true), 0, 0);
    var face = leg ? null : '#F6F0E2', ink = '#3A2E22';
    function piece(fn) { c.save(); c.shadowColor = 'rgba(70,45,20,.38)'; c.shadowBlur = 4; c.shadowOffsetX = 2; c.shadowOffsetY = 3; fn(); c.restore(); }
    function foil(a, b) { var g = c.createLinearGradient(a[0], a[1], b[0], b[1]); g.addColorStop(0, '#B07F25'); g.addColorStop(.5, '#F6DB8A'); g.addColorStop(1, '#A9771F'); return g; }
    function cap(a, b, w) { piece(function () { line(c, [a, b], w, face || foil(a, b)); }); }
    function brad(p) { c.fillStyle = '#B08A3C'; c.beginPath(); c.arc(p[0], p[1], 3, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,240,200,.9)'; c.beginPath(); c.arc(p[0] - .8, p[1] - .8, 1, 0, TAU); c.fill(); }
    if (leg) {
      // origami gervė
      var y = 60 + Math.sin(t * 2) * 5, x = 196;
      piece(function () { fillPoly(c, [[x - 22, y + 4], [x, y - 2], [x + 14, y - 14], [x + 6, y + 2], [x + 20, y + 6], [x, y + 8]], '#C8372D'); fillPoly(c, [[x - 6, y + 2], [x + 2, y - 26 + Math.sin(t * 4) * 6], [x + 8, y + 1]], '#E0574B'); });
      for (var k = 0; k < 10; k++) { c.fillStyle = ['#C8372D', '#F6DB8A', '#2B3A67'][k % 3]; c.save(); c.translate(30 + noise(k) * 180, (t * 18 + noise(k + 5) * 280) % 280); c.rotate(t + k); c.fillRect(-3, -2, 6, 4); c.restore(); }
    }
    cap(J.pel, J.rk, 13); cap(J.rk, J.rf, 11); cap(J.sh, J.re, 11); cap(J.re, J.rh, 9);
    piece(function () { fillPoly(c, torso(J, 15, 14, 12), leg ? '#2B3A67' : '#FBF7EE'); });
    if (leg) {
      c.save(); fillPoly(c, torso(J, 15, 14, 12), null); c.clip(); c.strokeStyle = 'rgba(246,219,138,.75)'; c.lineWidth = .8;
      for (var i = -10; i < 20; i++) { c.beginPath(); c.moveTo(i * 10, 0); c.lineTo(i * 10 + 120, 280); c.moveTo(i * 10 + 120, 0); c.lineTo(i * 10, 280); c.stroke(); }
      c.restore();
    }
    var nk = J.neck, pv = perp(J.neck, J.pel), v = at(J.neck, J.pel, .4);
    fillPoly(c, [[nk[0] + pv[0] * 10, nk[1] + pv[1] * 10], v, [nk[0] - pv[0] * 10, nk[1] - pv[1] * 10]], leg ? '#F6DB8A' : '#E3D6BC');
    piece(function () { belt(c, J, .82, 15, 7, leg ? '#151515' : '#EFC338', true, t); });
    cap(J.pel, J.lk, 13); cap(J.lk, J.lf, 11); cap(J.sh, J.le, 11); cap(J.le, J.lh, 9);
    [J.re, J.rk, J.lk, J.le, J.sh, J.pel].forEach(brad);
    piece(function () { c.fillStyle = leg ? '#F6E7C6' : '#F6F0E2'; c.beginPath(); c.arc(J.head[0], J.head[1], 14, 0, TAU); c.fill(); });
    c.fillStyle = ink; c.beginPath(); c.arc(J.head[0] + 6, J.head[1] - 1, 1.6, 0, TAU); c.fill();
    if (leg) piece(function () { line(c, [[J.head[0] - 14, J.head[1] - 6], [J.head[0] + 13, J.head[1] - 8]], 4, '#C8372D'); line(c, [[J.head[0] - 14, J.head[1] - 6], [J.head[0] - 26, J.head[1] - 1 + Math.sin(t * 5) * 3]], 3, '#C8372D'); });
  }

  // ---------- D. Šešėlis su diržu ----------
  function silhouette(c, J, col, dx, dy, beltCol, leg, t) {
    c.save(); c.translate(dx, dy);
    line(c, [J.pel, J.rk, J.rf], 14, col); line(c, [J.sh, J.re, J.rh], 11, col);
    fillPoly(c, torso(J, 14, 13, 8), col, col, 2);
    line(c, [J.pel, J.lk, J.lf], 14, col); line(c, [J.sh, J.le, J.lh], 11, col);
    c.fillStyle = col; c.beginPath(); c.arc(J.head[0], J.head[1], 15, 0, TAU); c.fill();
    if (beltCol) belt(c, J, .82, 14, 6, beltCol, true, t);
    c.restore();
  }
  function drawShadow(c, J, leg, t) {
    var g = c.createLinearGradient(0, 0, 0, 280);
    if (leg) { g.addColorStop(0, '#24183A'); g.addColorStop(.7, '#6B2A52'); g.addColorStop(1, '#8E3B4C'); } else { g.addColorStop(0, '#F8DDB0'); g.addColorStop(.75, '#F0A574'); g.addColorStop(1, '#E58A62'); }
    c.fillStyle = g; c.fillRect(0, 0, 240, 280);
    c.fillStyle = leg ? '#E5484D' : '#FFF2D9'; c.globalAlpha = leg ? .9 : .85; c.beginPath(); c.arc(150, 128, 70, 0, TAU); c.fill(); c.globalAlpha = 1;
    c.fillStyle = leg ? '#140E1E' : '#3A2430'; c.fillRect(0, 250, 240, 30);
    var dark = leg ? '#0B0812' : '#211A2B';
    if (leg) {
      if (J.k > .05 && J.k < 1 || (punch(t - .1) < 1 && J.k === 1)) { [.05, .1].forEach(function (d, i) { var Q = pose(t - d); c.globalAlpha = .28 - i * .12; line(c, [Q.sh, Q.le, Q.lh], 11, '#F2C14E'); }); c.globalAlpha = 1; }
      silhouette(c, J, '#F2C14E', -2, -1.5, null, leg, t);
      for (var s = 0; s < 14; s++) { var y = 250 - ((t * 22 + noise(s + 4) * 250) % 220); c.fillStyle = 'rgba(242,193,78,' + (.3 + noise(s) * .5) + ')'; c.fillRect(40 + noise(s + 1) * 170, y, 1.6, 1.6); }
    }
    silhouette(c, J, dark, 0, 0, leg ? '#C8372D' : '#F4F1EA', leg, t);
    if (leg) { c.save(); c.shadowColor = '#FF4D4D'; c.shadowBlur = 8; line(c, [[J.head[0] + 5, J.head[1] - 2], [J.head[0] + 11, J.head[1] - 2]], 2.2, '#FF6B6B'); c.restore(); }
    else line(c, [[J.head[0] + 6, J.head[1] - 2], [J.head[0] + 10, J.head[1] - 2]], 1.6, 'rgba(255,255,255,.7)');
  }

  var STYLES = { ink: drawInk, gi: drawGi, paper: drawPaper, shadow: drawShadow };
  var items = [].slice.call(document.querySelectorAll('canvas[data-stick]')).map(function (cv) {
    var dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = 240 * dpr; cv.height = 280 * dpr;
    return { cv: cv, c: cv.getContext('2d'), dpr: dpr, fn: STYLES[cv.dataset.stick], leg: cv.dataset.tier === 'leg', on: true, off: (+cv.dataset.off || 0) };
  });
  function frame(it, t) { it.c.setTransform(it.dpr, 0, 0, it.dpr, 0, 0); it.c.clearRect(0, 0, 240, 280); it.fn(it.c, pose(t), it.leg, t); }
  if (reduce) { items.forEach(function (it) { frame(it, 1.4); }); return; }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { items.forEach(function (it) { if (it.cv === e.target) it.on = e.isIntersecting; }); }); });
    items.forEach(function (it) { io.observe(it.cv); });
  }
  items.forEach(function (it) { frame(it, 1.4); });
  var t0 = performance.now();
  (function loop(now) { var t = (now - t0) / 1000; items.forEach(function (it) { if (it.on) frame(it, t + it.off); }); requestAnimationFrame(loop); })(t0);
})();
