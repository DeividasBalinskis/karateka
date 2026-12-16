/* Dojo piešinių kirpimas naršyklėje (kai kompiuteryje nėra Python): tos pačios taisyklės kaip lapai.py.
   Vykdo testas tests/e2e/07zz1-dojo-piesiniai.spec.js, kai šalia yra originalai (.ai/pictures). Funkcija KIRPTI.* gyvena puslapyje.
   Originalas: grynai žalias fonas, diržas ar skarelė - ryškiai rožinė (atskiras sluoksnis „-d“, kurį svetainė nudažo). */
window.KIRPTI = (function () {
  'use strict';
  const FOOT = .95, HIP = .43;
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('nėra ' + src.slice(0, 60))); i.src = src; });
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;

  /** Žalias fonas → skaidrus be žalio krašto; rožinė → pilkas sluoksnis. Grąžina du paveikslus (RGBA) */
  function cut(im, Z, least, plain) {   // least - mažiausia rožinė dėmė (originalo px): kovotojo diržas matosi ir mažais lopinėliais tarp klosčių; plain - piešinyje žalios nėra, todėl ir pro ploną audinį prasišviečiantis fonas nužalinamas
    const W = im.naturalWidth * Z, H = im.naturalHeight * Z, c = canvas(W, H), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, W, H);
    const D = x.getImageData(0, 0, W, H), p = D.data, N = W * H, a = new Float32Array(N);
    let cr = 0, cg = 0, cb = 0; for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) { const k = (j * W + i) * 4; cr += p[k]; cg += p[k + 1]; cb += p[k + 2]; } cr /= 144; cg /= 144; cb /= 144;
    const full = Math.max(60, cg - Math.max(cr, cb));
    for (let k = 0; k < N; k++) { const i = k * 4, key = p[i + 1] - Math.max(p[i], p[i + 2]); a[k] = clamp(1 - (key - full * .20) / (full * .46)); }
    // prie krašto (5 px) - be žalio atspindžio; viduje žydra ir žalsva lieka
    const near = new Uint8Array(N), R = 2 * Z; for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) { const k = y * W + X; if (a[k] < .98) { const y0 = Math.max(0, y - R), y1 = Math.min(H - 1, y + R), x0 = Math.max(0, X - R), x1 = Math.min(W - 1, X + R); if (near[k] === 2) continue; for (let v = y0; v <= y1; v += 2) for (let u = x0; u <= x1; u += 2) near[v * W + u] = near[v * W + u] || 1; near[k] = 1; } }
    const strong = new Uint8Array(N);
    for (let k = 0; k < N; k++) {
      const i = k * 4, al = a[k]; if (al > .02 && al < .99) { const q = Math.max(al, .2); p[i] = Math.max(0, Math.min(255, (p[i] - cr * (1 - al)) / q)); p[i + 1] = Math.max(0, Math.min(255, (p[i + 1] - cg * (1 - al)) / q)); p[i + 2] = Math.max(0, Math.min(255, (p[i + 2] - cb * (1 - al)) / q)); }
      if (near[k] || plain) { const rest = p[i + 1] - Math.max(p[i], p[i + 2]); if (rest > 0) p[i + 1] -= rest; }
      if (al > .1 && Math.min(p[i], p[i + 2]) - p[i + 1] > 92 && p[i + 1] < 72 && p[i] > 120 && p[i] - p[i + 2] > 20 && p[i] - p[i + 2] < 175) strong[k] = 1;
    }
    // tik didelės rožinės dėmės yra diržas ar skarelė (ne violetinis kailis)
    const lab = new Int32Array(N), size = [0], st = new Int32Array(N); let n = 0;
    for (let k = 0; k < N; k++) { if (!strong[k] || lab[k]) continue; n++; let s = 0, q = 0; st[q++] = k; lab[k] = n; while (q) { const v = st[--q]; s++; const X = v % W; if (X > 0 && strong[v - 1] && !lab[v - 1]) { lab[v - 1] = n; st[q++] = v - 1; } if (X < W - 1 && strong[v + 1] && !lab[v + 1]) { lab[v + 1] = n; st[q++] = v + 1; } if (v >= W && strong[v - W] && !lab[v - W]) { lab[v - W] = n; st[q++] = v - W; } if (v < N - W && strong[v + W] && !lab[v + W]) { lab[v + W] = n; st[q++] = v + W; } } size.push(s); }
    const min = (least || 90) * Z * Z, close = new Uint8Array(N), G = 5 * Z, isBelt = size.map(s => s > min);
    // mažos dėmelės prie pat skarelės (iki ~36 px) - irgi skarelė, tik atskirtos klostės ar plauko
    const B8 = 8 * Z, gw = Math.ceil(W / B8), gh = Math.ceil(H / B8), core = new Uint8Array(gw * gh), zone = new Uint8Array(gw * gh), cellOf = k => Math.floor(Math.floor(k / W) / B8) * gw + Math.floor((k % W) / B8);
    for (let k = 0; k < N; k++) if (lab[k] && isBelt[lab[k]]) core[cellOf(k)] = 1;
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) if (core[j * gw + i]) for (let v = Math.max(0, j - 4); v <= Math.min(gh - 1, j + 4); v++) for (let u = Math.max(0, i - 4); u <= Math.min(gw - 1, i + 4); u++) zone[v * gw + u] = 1;
    for (let k = 0; k < N; k++) if (lab[k] && !isBelt[lab[k]] && size[lab[k]] > 2 * Z * Z && zone[cellOf(k)]) isBelt[lab[k]] = true;
    // blyškesni diržo blyksniai, kurie liečiasi su diržu, - irgi diržas (kitaip šalia nudažyto diržo lieka rožinių brūkšnių)
    let head = 0, tail = 0; const far = new Uint8Array(N); for (let k = 0; k < N; k++) if (lab[k] && isBelt[lab[k]]) st[tail++] = k;
    while (head < tail) { const v = st[head++], X = v % W; if (far[v] > 30 * Z) continue; for (let e = 0; e < 4; e++) { const u = e === 0 ? v - 1 : e === 1 ? v + 1 : e === 2 ? v - W : v + W; if (e === 0 && !X || e === 1 && X === W - 1 || u < 0 || u >= N || lab[u] && isBelt[lab[u]]) continue; const i = u * 4; if (a[u] > .4 && p[i] > 120 && p[i] - p[i + 2] > 12 && Math.min(p[i], p[i + 2]) - p[i + 1] > 50) { lab[u] = lab[v]; far[u] = far[v] + 1; st[tail++] = u; } } }
    for (let k = 0; k < N; k++) if (lab[k] && isBelt[lab[k]]) { const X = k % W, Y = (k - X) / W; if (close[k] === 2) continue; for (let v = Math.max(0, Y - G); v <= Math.min(H - 1, Y + G); v++) { const b = v * W; for (let u = Math.max(0, X - G); u <= Math.min(W - 1, X + G); u++) if (!close[b + u]) close[b + u] = 1; } close[k] = 2; }
    const B = new ImageData(W, H), q = B.data, lums = [];
    for (let k = 0; k < N; k++) if (close[k] === 2) lums.push(Math.max(p[k * 4], p[k * 4 + 2]) / 255 * .72 + p[k * 4 + 1] / 255 * .28);
    lums.sort((m, o) => m - o); const top = lums.length ? lums[Math.floor(lums.length * .75)] : 1;
    for (let k = 0; k < N; k++) {
      const i = k * 4, ex = Math.min(p[i], p[i + 2]) - p[i + 1]; let mg = 0;
      if (close[k]) {
        mg = clamp((ex - 16) / 40); const lum = clamp((Math.max(p[i], p[i + 2]) / 255 * .72 + p[i + 1] / 255 * .28) / top) * 238, g = (p[i] + p[i + 1] + p[i + 2]) / 3;
        q[i] = q[i + 1] = q[i + 2] = lum; q[i + 3] = a[k] * mg * 255;
        if (mg < 1 && ex > 4) { p[i] -= (ex - 4) * .9; p[i + 2] -= (ex - 4) * .9; }
        if (mg > 0) for (let h = 0; h < 3; h++) p[i + h] = g * mg + p[i + h] * (1 - mg);
      }
      p[i + 3] = a[k] * 255;
    }
    x.putImageData(D, 0, 0); const d = canvas(W, H); d.getContext('2d').putImageData(B, 0, 0); return { a: c, d, alpha: a, W, H };
  }

  /** Langeliai - ten, kur tarp figūrų tikrai tuščia (ne lygiomis dalimis): vertikalus tarpas ieškomas kiekvienoje eilutėje atskirai */
  function parts(s, cols, rows) {
    const { W, H, alpha } = s, on = (x, y) => alpha[y * W + x] > .24, gap = (v, mid, reach) => { let best = null, run = null; const lo = Math.max(0, Math.floor(mid - reach)), hi = Math.min(v.length - 1, Math.ceil(mid + reach)); let min = 1e9; for (let i = lo; i <= hi; i++) min = Math.min(min, v[i]); for (let i = lo; i <= hi + 1; i++) { if (i <= hi && v[i] <= min + .5) { if (!run) run = [i, i]; run[1] = i; } else if (run) { const sc = (run[1] - run[0]) - Math.abs((run[0] + run[1]) / 2 - mid) * .15; if (!best || sc > best[2]) best = [run[0], run[1], sc]; run = null; } } return Math.round((best[0] + best[1]) / 2); };
    const ry = new Float64Array(H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on(x, y)) ry[y]++;
    const ys = [0]; for (let i = 1; i < rows; i++) ys.push(gap(ry, H * i / rows, H * .09)); ys.push(H); const out = [];
    for (let j = 0; j < rows; j++) { const cx = new Float64Array(W); for (let y = ys[j]; y < ys[j + 1]; y++) for (let x = 0; x < W; x++) if (on(x, y)) cx[x]++; const xs = [0]; for (let i = 1; i < cols; i++) xs.push(gap(cx, W * i / cols, W * .075)); xs.push(W); for (let i = 0; i < cols; i++) out.push(box(s, xs[i], ys[j], xs[i + 1], ys[j + 1])); }
    return out;
  }
  /** Figūros pagal jų pačių kontūrą, ne pagal tinklelį: kiekvienas taškas priklauso artimiausiai iš jų, todėl kaimyno uodega ar koja į langelį nepatenka ir niekas nenupjaunama.
      Jei dvi figūros susiliečia, jos atskiriamos vingiuota linija ten, kur mažiausiai piešinio. Grąžina langelius; s.own - kieno kuris taškas (pusės raiškos) */
  function figures(s, cols, rows) {
    const { W, H, alpha } = s, G = 2, w = W / G | 0, h = H / G | 0, m = new Uint8Array(w * h), lab = new Int32Array(w * h), st = new Int32Array(w * h); let comps, main, cuts = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (alpha[(y * G + 1) * W + x * G + 1] > .30) m[y * w + x] = 1;
    const label = () => {
      lab.fill(0); comps = [null]; for (let k = 0; k < w * h; k++) if (m[k] && !lab[k]) { const c = { id: comps.length, n: 0, x: 0, y: 0, l: w, r: 0, t: h, b: 0 }; let q = 0; st[q++] = k; lab[k] = c.id; while (q) { const v = st[--q], X = v % w, Y = (v - X) / w; c.n++; c.x += X; c.y += Y; if (X < c.l) c.l = X; if (X > c.r) c.r = X; if (Y < c.t) c.t = Y; if (Y > c.b) c.b = Y; for (let e = -1; e < 2; e++) for (let d = -1; d < 2; d++) { const a = X + d, b = Y + e; if (a < 0 || b < 0 || a >= w || b >= h) continue; const u = b * w + a; if (m[u] && !lab[u]) { lab[u] = c.id; st[q++] = u; } } } c.x /= c.n; c.y /= c.n; comps.push(c); }
      const big = comps.slice(1).sort((a, b) => b.n - a.n), least = big[0].n * .12; main = Array(cols * rows).fill(null); for (const c of big) { if (c.n < least) break; const i = Math.min(cols - 1, c.x * cols / w | 0) + cols * Math.min(rows - 1, c.y * rows / h | 0); if (!main[i]) main[i] = c; }
    };
    label();
    for (let turn = 0; turn < 3 && main.some(c => !c); turn++) {   // susilietusios figūros
      for (let j = 0; j < rows; j++) for (let i = 1; i < cols; i++) { const x0 = Math.round(w * i / cols), R = Math.round(w * .05), c = main[j * cols + i - 1] || main[j * cols + i]; if (!c || main[j * cols + i - 1] && main[j * cols + i] || c.l > x0 - w * .06 || c.r < x0 + w * .06) continue;
        const t = Math.round(h * j / rows), b = Math.round(h * (j + 1) / rows), n = 2 * R + 1, cost = new Float32Array((b - t) * n); for (let y = t; y < b; y++) for (let u = 0; u < n; u++) { const at = (y - t) * n + u, v = m[y * w + x0 - R + u] + Math.abs(u - R) / R * .02; cost[at] = v + (y === t ? 0 : Math.min(cost[at - n], u ? cost[at - n - 1] + .01 : 1e9, u < n - 1 ? cost[at - n + 1] + .01 : 1e9)); }
        let u = 0; for (let k = 0; k < n; k++) if (cost[(b - t - 1) * n + k] < cost[(b - t - 1) * n + u]) u = k; for (let y = b - 1; y >= t; y--) { for (let d = -1; d < 2; d++) m[y * w + x0 - R + u + d] = 0; if (y === t) break; const p = (y - 1 - t) * n; let v = u; if (u && cost[p + u - 1] < cost[p + v]) v = u - 1; if (u < n - 1 && cost[p + u + 1] < cost[p + v]) v = u + 1; u = v; } cuts++; }
      label();
    }
    if (main.some(c => !c)) throw new Error('figūrų ne ' + cols * rows + ': ' + main.map(c => c ? c.n : 0).join());
    const own = new Int8Array(w * h).fill(-1), who = new Int8Array(comps.length).fill(-1); main.forEach((c, i) => { who[c.id] = i; }); let head = 0, tail = 0; const fifo = new Int32Array(w * h);
    for (let k = 0; k < w * h; k++) if (lab[k] && who[lab[k]] >= 0) { own[k] = who[lab[k]]; fifo[tail++] = k; }
    while (head < tail) { const v = fifo[head++], X = v % w; for (const [u, ok] of [[v - 1, X > 0], [v + 1, X < w - 1], [v - w, v >= w], [v + w, v < w * h - w]]) if (ok && own[u] < 0) { own[u] = own[v]; fifo[tail++] = u; } }
    const votes = comps.map(() => new Int32Array(cols * rows)); for (let k = 0; k < w * h; k++) if (lab[k] && who[lab[k]] < 0) votes[lab[k]][own[k]]++; const give = votes.map((v, id) => id && who[id] < 0 ? v.indexOf(Math.max(...v)) : who[id] || 0); for (let k = 0; k < w * h; k++) if (lab[k]) own[k] = give[lab[k]] < 0 ? own[k] : give[lab[k]];   // atskira sruogelė - visa vienos figūros
    s.own = own; s.ow = w; s.og = G; const P = 8;
    return main.map((c, i) => { let l = c.l, r = c.r, t = c.t, b = c.b; for (const e of comps) if (e && e !== c && e.n > 10 && give[e.id] === i) { l = Math.min(l, e.l); r = Math.max(r, e.r); t = Math.min(t, e.t); b = Math.max(b, e.b); } l *= G; t *= G; r = (r + 1) * G; b = (b + 1) * G; return { i, l, t, r, b, w: r - l, h: b - t, x0: Math.max(0, l - P), y0: Math.max(0, t - P), x1: Math.min(W, r + P), y1: Math.min(H, b + P), cuts }; });
  }
  /** Tik savo taškai: kaimyno sruogos langelyje nelieka */
  function only(s, src, c) { const q = canvas(c.x1 - c.x0, c.y1 - c.y0), D = src.getContext('2d', { willReadFrequently: true }).getImageData(c.x0, c.y0, q.width, q.height), p = D.data; for (let y = 0; y < q.height; y++) for (let x = 0; x < q.width; x++) if (s.own[Math.min(s.own.length - 1, ((c.y0 + y) / s.og | 0) * s.ow + ((c.x0 + x) / s.og | 0))] !== c.i) p[(y * q.width + x) * 4 + 3] = 0; q.getContext('2d').putImageData(D, 0, 0); return q; }
  /** Kiek kartų kitame lape figūra nupiešta mažesnė: galva iš pirmos pozos (A) ieškoma kito lapo figūrose (B, tas pats žvilgsnis) įvairiais dydžiais. Grąžina [kiek didinti, panašumas] */
  function sizeOf(A, B) {
    const gray = (src, x0, y0, w, h, W, H) => { const c = canvas(Math.max(1, Math.round(W)), Math.max(1, Math.round(H))), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.fillStyle = '#7A7A7A'; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, x0, y0, w, h, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height).data, o = new Float32Array(c.width * c.height); for (let i = 0; i < o.length; i++) o[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11; return { o, w: c.width, h: c.height }; };
    const N = 46, hh = A.height * .27, d = A.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, A.width, Math.round(hh)).data; let l = A.width, r = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 120) { const X = (i >> 2) % A.width; l = Math.min(l, X); r = Math.max(r, X); }
    l = Math.max(l, r - hh * 1.5); const q = N / (r - l), T = gray(A, l, 0, r - l, hh, N, hh * q), n = T.o.length, mt = T.o.reduce((a, b) => a + b) / n; let st = 0; for (const v of T.o) st += (v - mt) ** 2; let best = [1, -1];
    for (const b of B) for (let k = .78; k <= 1.28; k += .02) { const S = gray(b, 0, 0, b.width, b.height * .5, b.width * q * k, b.height * .5 * q * k); for (let Y = 0; Y <= S.h - T.h; Y++) for (let X = 0; X <= S.w - T.w; X++) { let s = 0, ss = 0, c = 0; for (let y = 0; y < T.h; y++) for (let x = 0; x < T.w; x++) { const v = S.o[(Y + y) * S.w + X + x]; s += v; ss += v * v; c += v * T.o[y * T.w + x]; } const e = (c - s * mt) / Math.sqrt(Math.max(1, ss - s * s / n) * st); if (e > best[1]) best = [k, e]; } }
    return [+best[0].toFixed(2), +best[1].toFixed(3)];
  }
  function box(s, x0, y0, x1, y1) { const { W, alpha } = s; let l = x1, r = x0, t = y1, b = y0; const cy = new Uint16Array(y1 - y0), cx = new Uint16Array(x1 - x0); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (alpha[y * W + x] > .35) { cy[y - y0]++; cx[x - x0]++; } for (let y = y0; y < y1; y++) if (cy[y - y0] > 3) { t = Math.min(t, y); b = Math.max(b, y + 1); } for (let x = x0; x < x1; x++) if (cx[x - x0] > 3) { l = Math.min(l, x); r = Math.max(r, x + 1); } return { x0, y0, x1, y1, l, t, r, b, w: r - l, h: b - t }; }
  /** Diržo mazgo vieta (viršutinė jo dalis) */
  function hip(s, c) { const d = s.d.getContext('2d', { willReadFrequently: true }).getImageData(c.x0, c.y0, c.x1 - c.x0, c.y1 - c.y0), w = d.width, xs = [], rows = new Uint16Array(d.height), on = (x, y) => d.data[(y * w + x) * 4 + 3] > 120; for (let y = 0; y < d.height; y++) for (let x = 0; x < w; x++) if (on(x, y)) rows[y]++; const top = Math.max(0, rows.findIndex(n => n > 0 && n >= Math.max(...rows) * .4));   // pavienė dėmelė virš diržo - dar ne diržas
    for (let y = top; y < Math.min(d.height, top + c.h * .09); y++) for (let x = 0; x < w; x++) if (on(x, y)) xs.push(x); xs.sort((a, b) => a - b); return xs.length ? c.x0 + xs[xs.length >> 1] : (c.l + c.r) / 2; }

  // ---------- Spalvoti pieštukai: alyvinė, ledo žydra ir persikinė ten, kur šviesa pereina į šešėlį ----------
  const PEN = [[176, 160, 226], [134, 190, 232], [246, 178, 146]];
  function pencils(cv, seed) {
    const W = cv.width, H = cv.height, x = cv.getContext('2d', { willReadFrequently: true }), D = x.getImageData(0, 0, W, H), p = D.data, small = canvas(W >> 2, H >> 2), q = small.getContext('2d', { willReadFrequently: true }); q.imageSmoothingQuality = 'high'; q.filter = 'blur(3px)'; q.drawImage(cv, 0, 0, W >> 2, H >> 2);
    const S = q.getImageData(0, 0, W >> 2, H >> 2).data, w4 = W >> 2, h4 = H >> 2;
    for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) {
      const i = (y * W + X) * 4; if (p[i + 3] < 200) continue; const k = (Math.min(h4 - 1, y >> 2) * w4 + Math.min(w4 - 1, X >> 2)) * 4, m = (S[k] + S[k + 1] + S[k + 2]) / 3 / Math.max(.2, S[k + 3] / 255), mid = clamp(1 - Math.abs(m - 128) / 92); if (mid < .06) continue;
      const u = X * .78 + y * .62 + 3.2 * Math.sin(y * .021 + seed), v = u / 6.2, f = v - Math.floor(v), band = Math.floor(v / 5), wob = .5 + .5 * Math.sin(X * .13 - y * .17 + band * 1.7); if (f > .40 + .16 * wob) continue;   // pieštuko brūkšniai įstrižai
      const c = PEN[((Math.floor((X + y * .4) / 90) + Math.floor(y / 130) + seed) % 3 + 3) % 3], l = (p[i] + p[i + 1] + p[i + 2]) / 3, al = mid * (.5 + .5 * wob) * (l > 120 ? .58 : .42);
      for (let h = 0; h < 3; h++) p[i + h] = l > 120 ? p[i + h] * (1 - al) + p[i + h] * c[h] / 235 * al : p[i + h] * (1 - al) + (p[i + h] + (c[h] - p[i + h]) * .62) * al;
    }
    x.putImageData(D, 0, 0);
  }
  const url = (c, q) => c.toDataURL('image/webp', q);

  /** Kovotojo lapas: langeliai po 600 px, stovinčio ūgis .78 (tall - raguotiems ir ausytiems daugiau, kad kūnas liktų kitų dydžio), pėdos ant .95, diržo mazgas ant .43. Kiti lapai (poilsis, glostymas) - tuo pačiu kūno dydžiu: jis randamas pagal galvą */
  async function fighter(o) {
    const C = 600, res = {}, meta = {}, done = {}; let K = 0, face = null;
    for (const sh of o.sheets) {
      let s = done.src === sh.src ? done.s : null; if (!s) { const im = await load(sh.src); s = cut(im, 2, 5, o.plain); s.all = figures(s, 4, 2); done.src = sh.src; done.s = s; }
      const all = s.all, use = sh.cells.map(i => all[i]);
      if (!K) { const h = [0, 1, 6].map(i => use[i].h).sort((a, b) => a - b)[1]; K = C * .78 * (o.tall || 1) / h; face = only(s, s.a, use[0]); }
      else if (!s.k) { const z = sizeOf(face, [2, 3].map(i => only(s, s.a, all[i]))); s.k = z[1] > .62 ? z[0] : 1; meta.life = z; }
      const k = K * (sh.k || s.k || 1), A = canvas(C * 4, C * Math.ceil(use.length / 4)), D = canvas(A.width, A.height), xa = A.getContext('2d'), xd = D.getContext('2d'); xa.imageSmoothingQuality = xd.imageSmoothingQuality = 'high';
      meta[sh.name] = use.map((c, i) => {
        const n = Math.max(C / k, c.h / (FOOT - .012)), q = C / n, lie = (sh.lie || []).indexOf(i) >= 0,   /* ragai telpa: aukšta poza truputį mažesnė */ hx = lie ? (c.l + c.r) / 2 + n * (HIP - .5) : hip(s, c); let left = hx - HIP * n; const top = c.b - FOOT * n;
        left += Math.max(0, c.r + n * .010 - (left + n)); left -= Math.max(0, left - (c.l - n * .010)); const X = (i % 4) * C, Y = (i >> 2) * C;
        [[s.a, xa], [s.d, xd]].forEach(([src, x]) => { x.save(); x.beginPath(); x.rect(X, Y, C, C); x.clip(); x.drawImage(only(s, src, c), X + (c.x0 - left) * q, Y + (c.y0 - top) * q, (c.x1 - c.x0) * q, (c.y1 - c.y0) * q); x.restore(); });
        const at = (x, y) => [+((x - left) / n).toFixed(3), +((y - top) / n).toFixed(3)], a0 = at(c.l, c.t), a1 = at(c.r, c.b); let hy = 0, hn = 0; for (let y = c.t; y < c.b; y++) for (let x = c.r - Math.round(n * .035); x < c.r; x++) if (s.alpha[y * s.W + x] > .5 && y < c.t + c.h * .92) { hy += y; hn++; }
        return { l: a0[0], t: a0[1], r: a1[0], b: a1[1], hip: at(hx, 0)[0], tip: hn ? at(c.r, hy / hn) : null };   // tip - toliausiai dešinėn siekiantis taškas (ranka, pėda)
      });
      if (o.pencil) pencils(A, o.seed || 0);
      res[sh.name] = [url(A, .86), url(D, .78)];
      if (!sh.name) { const m = canvas(260, 260), md = canvas(260, 260); [[A, m], [D, md]].forEach(([f, t]) => { const x = t.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(f, C * .02, C * .12, C * .86, C * .86, 0, 0, 260, 260); }); res['-m'] = [url(m, .86), url(md, .84)]; }
    }
    return { res, meta };
  }
  /** Gyvūnėliai: lapas 4 x 3 (ramus, veikia, miega, glostomas) → kiekvienam 4 langeliai po 440 px tuo pačiu masteliu */
  async function pets(src, keys) {
    const P = 440, s = cut(await load(src), 2), all = parts(s, 4, keys.length), out = {};
    keys.forEach((key, j) => {
      const c4 = all.slice(j * 4, j * 4 + 4), w = c4[0].w, h = c4[0].h, k = P * Math.min(.95 / Math.max(...c4.map(c => c.w)), .91 / Math.max(...c4.map(c => c.h)), .90 / Math.sqrt(w * h)), A = canvas(P * 4, P), D = canvas(P * 4, P), xa = A.getContext('2d'), xd = D.getContext('2d'); xa.imageSmoothingQuality = xd.imageSmoothingQuality = 'high';
      const meta = c4.map((c, i) => {
        const n = P / k, left = (c.l + c.r) / 2 - n / 2, top = c.b - FOOT * n, X = i * P; [[s.a, xa], [s.d, xd]].forEach(([f, x]) => { x.save(); x.beginPath(); x.rect(X, 0, P, P); x.clip(); x.drawImage(f, c.x0, c.y0, c.x1 - c.x0, c.y1 - c.y0, X + (c.x0 - left) * k, (c.y0 - top) * k, (c.x1 - c.x0) * k, (c.y1 - c.y0) * k); x.restore(); });
        return { l: +((c.l - left) / n).toFixed(3), t: +((c.t - top) / n).toFixed(3), r: +((c.r - left) / n).toFixed(3), b: +((c.b - top) / n).toFixed(3) };
      });
      out[key] = { a: url(A, .88), d: url(D, .80), meta };
    });
    return out;
  }
  /** Judesio pėdsakai: 2 x 3 potėpiai; juodas fonas ir švytėjimas - skaidrūs, lieka tik tušas ir pieštukai */
  async function trails(src) {
    const im = await load(src), W = im.naturalWidth, H = im.naturalHeight, c = canvas(W, H), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const D = x.getImageData(0, 0, W, H), p = D.data; let soft = 0, solid = 0; for (let i = 3; i < p.length; i += 64) { if (p[i] < 250) soft++; if (p[i] > 250) solid++; }
    const hasAlpha = soft > solid * .05, b = canvas(W, H), bx = b.getContext('2d', { willReadFrequently: true }); bx.filter = 'blur(22px)'; bx.drawImage(im, 0, 0); const S = bx.getImageData(0, 0, W, H).data;
    for (let i = 0; i < p.length; i += 4) {
      const l = (p[i] + p[i + 1] + p[i + 2]) / 3, g = (S[i] + S[i + 1] + S[i + 2]) / 3, a0 = p[i + 3] / 255; let a;
      if (hasAlpha) a = clamp((a0 - .42) / .46); else { const dif = Math.abs(l - g); a = clamp((dif - 10) / 46); }
      p[i + 3] = a * 255;
    }
    x.putImageData(D, 0, 0); const A = canvas(512 * 2, 256 * 3), xa = A.getContext('2d'); xa.imageSmoothingQuality = 'high'; const cw = W / 2, ch = H / 3, info = [];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { let l = 1e9, r = 0, t = 1e9, bt = 0; for (let y = Math.round(j * ch); y < (j + 1) * ch; y++) for (let X = Math.round(i * cw); X < (i + 1) * cw; X++) if (p[(y * W + X) * 4 + 3] > 70) { l = Math.min(l, X); r = Math.max(r, X); t = Math.min(t, y); bt = Math.max(bt, y); } if (r <= l) continue; info.push([r - l, bt - t]); xa.drawImage(c, l, t, r - l, bt - t, i * 512, j * 256, 512, 256); }
    return { a: url(A, .86), info, hasAlpha };
  }
  async function place(src, w) { const im = await load(src), h = Math.round(w * im.naturalHeight / im.naturalWidth), c = canvas(w, h), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, w, h); return url(c, .86); }
  async function thumb(src, w, h) { const im = await load(src), c = canvas(w, h), x = c.getContext('2d'), k = Math.max(w / im.naturalWidth, h / im.naturalHeight); x.imageSmoothingQuality = 'high'; x.drawImage(im, (w - im.naturalWidth * k) / 2, (h - im.naturalHeight * k) * .5, im.naturalWidth * k, im.naturalHeight * k); return url(c, .84); }
  /** Ar paveiksle yra tiesi siūlė per visą plotį: eilutė, kurioje daug kur spalva staiga pasikeičia, nors virš ir po ja keičiasi palengva. Grąžina [kokia pločio dalis, kokiame aukštyje] */
  async function seamOf(src) {
    const im = await load(src), w = 960, h = Math.round(w * im.naturalHeight / im.naturalWidth), c = canvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, N = 120, row = [];
    for (let y = 0; y < h; y++) { const r = new Float32Array(N * 3); for (let u = 0; u < w; u++) { const q = Math.min(N - 1, u * N / w | 0) * 3, i = (y * w + u) * 4; for (let k = 0; k < 3; k++) r[q + k] += d[i + k] * N / w; } row.push(r); }
    const dif = (a, b, u) => Math.abs(row[a][u * 3] - row[b][u * 3]) + Math.abs(row[a][u * 3 + 1] - row[b][u * 3 + 1]) + Math.abs(row[a][u * 3 + 2] - row[b][u * 3 + 2]); let best = [0, 0];
    for (let y = Math.round(h * .45); y < h * .96; y++) { let n = 0; for (let u = 0; u < N; u++) { const e = dif(y - 1, y + 1, u); if (e > 26 && e > 2.2 * Math.max(dif(y - 4, y - 2, u), dif(y + 2, y + 4, u))) n++; } if (n / N > best[0]) best = [+(n / N).toFixed(2), +(y / h).toFixed(4)]; }
    return best;
  }
  /** Užtaiso tiesią siūlę (originalas suklijuotas iš dviejų dalių): virš jos žemė palengva ir nelygiai pereina į tą, kuri yra po siūle, todėl linijos nelieka. Takas eina kiaurai - jo neliečia */
  function mend(c, v, road) {   // road - per siūlę eina šviesus takas, jį palikti
    const W = c.width, H = c.height, x = c.getContext('2d', { willReadFrequently: true }), y0 = Math.round(v * H), S = Math.round(H * .075), top = y0 - S, D = x.getImageData(0, top, W, 2 * S + 12), p = D.data, q = new Uint8ClampedArray(p), at = (X, Y) => ((Y - top) * W + X) * 4, way = new Float32Array(W), R = Math.round(W * .014);
    for (let X = 0; X < W; X++) { let r = 0, g = 0; for (let k = 4; k < 16; k++) { const i = at(X, y0 - k), j = at(X, y0 + k); r += q[i] + q[j]; g += q[i + 1] + q[j + 1]; } way[X] = road && r > g * 1.07 ? 1 : 0; }
    const path = X => { let s = 0, n = 0; for (let k = -R; k <= R; k += 2) { const u = X + k; if (u >= 0 && u < W) { s += way[u]; n++; } } return clamp(s / n * 2.2); }, soft = v => v * v * (3 - 2 * v);
    for (let X = 0; X < W; X++) {
      const free = 1 - path(X), tuft = .5 + .5 * Math.sin(X / W * 53 + 1.7 * Math.sin(X / W * 131)), fine = .5 + .5 * Math.sin(X / W * 820 + 2 * Math.sin(X / W * 310)); if (free <= 0) continue;
      for (let Y = top; Y < y0 + 4; Y++) {
        const t = (Y - top) / S, a = free * (t > .97 ? 1 : soft(clamp(t * 1.5 - .34 + (tuft - .5) * .34 + (fine - .5) * .16))), i = at(X, Y), j = at(X, y0 + 5 + Math.abs(y0 - Y)); if (a <= 0) continue;
        for (let k = 0; k < 3; k++) p[i + k] = q[i + k] * (1 - a) + q[j + k] * a;
      }
    }
    x.putImageData(D, 0, top);
  }
  /** Vieta iš poros (viename lape kairėje plati, dešinėje telefono dalis): iškerpa x0..x1, padidina ir lengvai paaštrina. Niekas neatspindima. zeme - apatinio krašto spalva (telefone ji tęsiasi žemiau piešinio) */
  async function half(src, x0, x1, w, seam, road) {   // seam - tiesios siūlės aukštis originale (0..1), jei tokia yra
    const im = await load(src), sw = (x1 || im.naturalWidth) - x0, sh = im.naturalHeight, h = Math.round(w * sh / sw), c = canvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(im, x0, 0, sw, sh, 0, 0, w, h); if (seam) mend(c, seam, road);
    const b = canvas(w, h), y = b.getContext('2d', { willReadFrequently: true }); y.filter = 'blur(' + (1.15 * w / sw).toFixed(2) + 'px)'; y.drawImage(c, 0, 0); const D = x.getImageData(0, 0, w, h), p = D.data, s = y.getImageData(0, 0, w, h).data;
    for (let i = 0; i < p.length; i += 4) for (let k = 0; k < 3; k++) p[i + k] = p[i + k] + (p[i + k] - s[i + k]) * .6;
    let r = 0, g = 0, l = 0, n = 0; for (let Y = Math.round(h * .985); Y < h; Y++) for (let X = 0; X < w; X += 3) { const i = (Y * w + X) * 4; r += p[i]; g += p[i + 1]; l += p[i + 2]; n++; }
    x.putImageData(D, 0, 0); return { a: url(c, .84), size: [w, h], src: [sw, sh], zeme: '#' + [r, g, l].map(v => Math.round(v / n).toString(16).padStart(2, '0')).join('') };
  }
  async function halfThumb(src, x1, w, h) { const im = await load(src), c = canvas(w, h), x = c.getContext('2d'), k = Math.max(w / x1, h / im.naturalHeight); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, x1, im.naturalHeight, (w - x1 * k) / 2, (h - im.naturalHeight * k) * .5, x1 * k, im.naturalHeight * k); return url(c, .84); }
  /** Gyva aplinka: 4 x 3 gyviai ir daiktai → lapas po 320 px langelį, kiekvienas per vidurį. meta - tikras plotis ir aukštis (langelio dalimis) */
  async function wild(src) {
    const N = 320, s = cut(await load(src), 2), all = parts(s, 4, 3), A = canvas(N * 4, N * 3), x = A.getContext('2d'); x.imageSmoothingQuality = 'high';
    const meta = all.map((c, i) => { const k = N * .94 / Math.max(c.w, c.h), X = (i % 4) * N + (N - c.w * k) / 2, Y = Math.floor(i / 4) * N + (N - c.h * k) / 2; x.save(); x.beginPath(); x.rect((i % 4) * N, Math.floor(i / 4) * N, N, N); x.clip(); x.drawImage(s.a, c.l - 2, c.t - 2, c.w + 4, c.h + 4, X - 2 * k, Y - 2 * k, (c.w + 4) * k, (c.h + 4) * k); x.restore(); return [+(c.w * k / N).toFixed(3), +(c.h * k / N).toFixed(3)]; });
    return { a: url(A, .88), meta };
  }
  return { fighter, figures, sizeOf, pets, trails, place, thumb, half, halfThumb, seamOf, wild };
})();
