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
  function cut(im, Z, least) {   // least - mažiausia rožinė dėmė (originalo px): kovotojo diržas matosi ir mažais lopinėliais tarp klosčių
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
      if (near[k]) { const rest = p[i + 1] - Math.max(p[i], p[i + 2]); if (rest > 0) p[i + 1] -= rest; }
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
  function box(s, x0, y0, x1, y1) { const { W, alpha } = s; let l = x1, r = x0, t = y1, b = y0; const cy = new Uint16Array(y1 - y0), cx = new Uint16Array(x1 - x0); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (alpha[y * W + x] > .35) { cy[y - y0]++; cx[x - x0]++; } for (let y = y0; y < y1; y++) if (cy[y - y0] > 3) { t = Math.min(t, y); b = Math.max(b, y + 1); } for (let x = x0; x < x1; x++) if (cx[x - x0] > 3) { l = Math.min(l, x); r = Math.max(r, x + 1); } return { x0, y0, x1, y1, l, t, r, b, w: r - l, h: b - t }; }
  /** Diržo mazgo vieta (viršutinė jo dalis) */
  function hip(s, c) { const d = s.d.getContext('2d', { willReadFrequently: true }).getImageData(c.x0, c.y0, c.x1 - c.x0, c.y1 - c.y0), w = d.width, xs = []; let top = -1; for (let y = 0; y < d.height; y++) for (let x = 0; x < w; x++) if (d.data[(y * w + x) * 4 + 3] > 120) { if (top < 0) top = y; if (y < top + c.h * .09) xs.push(x); } xs.sort((a, b) => a - b); return xs.length ? c.x0 + xs[xs.length >> 1] : (c.l + c.r) / 2; }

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

  /** Kovotojo lapas: cells 600 px, stovinčio ūgis k*600, pėdos ant .95, diržo mazgas ant .43. more - kiti lapai (poilsis, glostymas) tuo pačiu masteliu */
  async function fighter(o) {
    const C = 600, res = {}, meta = {}; let K = 0;
    for (const sh of o.sheets) {
      const im = await load(sh.src), s = cut(im, 2, 5), all = parts(s, 4, 2), use = sh.cells.map(i => all[i]);
      if (!K) { const h = [0, 1, 6].map(i => use[i].h).sort((a, b) => a - b)[1]; K = C * .78 / h; }
      const k = K * (sh.k || 1), A = canvas(C * 4, C * Math.ceil(use.length / 4)), D = canvas(A.width, A.height), xa = A.getContext('2d'), xd = D.getContext('2d'); xa.imageSmoothingQuality = xd.imageSmoothingQuality = 'high';
      meta[sh.name] = use.map((c, i) => {
        const n = C / k, lie = (sh.lie || []).indexOf(i) >= 0, hx = lie ? (c.l + c.r) / 2 + n * (HIP - .5) : hip(s, c); let left = hx - HIP * n; const top = c.b - FOOT * n;
        left += Math.max(0, c.r + n * .010 - (left + n)); left -= Math.max(0, left - (c.l - n * .010)); const X = (i % 4) * C, Y = (i >> 2) * C;
        [[s.a, xa], [s.d, xd]].forEach(([src, x]) => { x.save(); x.beginPath(); x.rect(X, Y, C, C); x.clip(); x.drawImage(src, c.x0, c.y0, c.x1 - c.x0, c.y1 - c.y0, X + (c.x0 - left) * k, Y + (c.y0 - top) * k, (c.x1 - c.x0) * k, (c.y1 - c.y0) * k); x.restore(); });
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
  /** Vieta iš poros (viename lape kairėje plati, dešinėje telefono dalis): iškerpa x0..x1, padidina ir lengvai paaštrina. Niekas neatspindima. zeme - apatinio krašto spalva (telefone ji tęsiasi žemiau piešinio) */
  async function half(src, x0, x1, w) {
    const im = await load(src), sw = (x1 || im.naturalWidth) - x0, sh = im.naturalHeight, h = Math.round(w * sh / sw), c = canvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(im, x0, 0, sw, sh, 0, 0, w, h);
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
  return { fighter, pets, trails, place, thumb, half, halfThumb, wild };
})();
