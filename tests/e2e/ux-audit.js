// UX ir dizaino patikra naršyklėje (docs/standartai.md 8 ir 11.4) - naudoja e2e/07zu-ux-standartas.spec.js ir ekranai/visi-puslapiai.spec.js.
// Taisyklių paaiškinimas - 07zu failo viršuje.

// Naršyklėje: vieno pločio patikra. Grąžina [[taisyklė, elementas, tekstas, papildomai], ...]
function audit({ w, first }) {
  const out = [];
  const desc = el => { if (!el || !el.tagName) return ''; let s = el.tagName.toLowerCase(); if (el.id) s += '#' + el.id; const cl = [...el.classList].filter(c => !/^(on|open|active|is-|has-)/.test(c)).slice(0, 2); if (cl.length) s += '.' + cl.join('.'); return s; };
  const txt = el => (el && ((el.innerText || '').trim() || el.value || el.getAttribute('aria-label') || el.title || el.getAttribute('name') || '') || '').replace(/\s+/g, ' ').slice(0, 32);
  const add = (rule, el, extra) => out.push([rule, desc(el), el ? txt(el) : '', extra || '']);
  // Matomas: nupieštas, ne „visibility: hidden“, ne permatomas, ne suskleistame <details> (jo turinys turi vietą, bet nerodomas)
  const shown = el => {
    if (!el.getClientRects().length) return false;
    if (el.checkVisibility && !el.checkVisibility({ contentVisibilityAuto: true, opacityProperty: true, visibilityProperty: true })) return false;
    const r = el.getBoundingClientRect(); if (r.width <= 1 || r.height <= 1) return false;   // 1 px - tekstas tik ekrano skaitytuvui
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity < 0.05) return false;
    return !el.closest('[hidden], [aria-hidden="true"], #celebrate');
  };

  // scroll: kas kyšo už ekrano dešinės (giliausias elementas ne slenkančiame konteineryje)
  const ov = document.documentElement.scrollWidth - innerWidth;
  if (ov > 2) {
    let worst = null, wr = innerWidth + 2;
    for (const el of document.body.querySelectorAll('*')) {
      const r = el.getBoundingClientRect(); if (r.width <= 0 || r.right < wr) continue;
      let p = el.parentElement, inner = false;
      while (p && p !== document.body) { const o = getComputedStyle(p).overflowX; if (o !== 'visible') { inner = true; break; } p = p.parentElement; }
      if (!inner) { worst = el; wr = r.right; }
    }
    add('scroll', worst, ov + 'px');
  }
  // hidden: „hidden“ atributas, bet kita taisyklė jį rodo
  for (const el of document.querySelectorAll('[hidden]')) if (getComputedStyle(el).display !== 'none' && el.getClientRects().length && !el.parentElement.closest('[hidden]')) add('hidden', el);
  // target: liečiamos vietos iki 1366 px (varnelė - kartu su savo užrašu)
  if (w <= 1366) {
    for (const el of document.querySelectorAll('button, [role=button], a.btn, summary, select, input[type=checkbox], input[type=radio], input[type=submit], input[type=button], nav a')) {
      if (el.disabled || !shown(el)) continue;
      let r = el.getBoundingClientRect();
      if (el.matches('input[type=checkbox], input[type=radio]')) { const lab = el.closest('label') || (el.id && document.querySelector('label[for="' + CSS.escape(el.id) + '"]')); if (lab && shown(lab)) r = lab.getBoundingClientRect(); }
      // abu matmenys < 24 px - per maža bet kuriam pirštui (WCAG 2.2 AA; plati, bet žema eilutė turi vietos aplink); 24-44 px - standarto 8.6 tikslas (C5), kol kas tik ataskaitoje
      if (r.width < 23.5 && r.height < 23.5) add('target-min', el, Math.round(r.width) + '×' + Math.round(r.height));
      else if (r.width < 43.5 || r.height < 43.5) add('target', el, Math.round(r.width) + '×' + Math.round(r.height));
    }
  }
  // font16: telefone ir planšetėje formos laukeliai su < 16 px tekstu - iPhone, paspaudus laukelį, priartina visą puslapį
  if (w < 1100) {
    for (const el of document.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=hidden]):not([type=submit]):not([type=button]):not([type=range]):not([type=color]):not([type=file]):not([type=image]), select, textarea')) {
      if (el.disabled || el.readOnly || !shown(el)) continue;
      const fs = parseFloat(getComputedStyle(el).fontSize); if (fs < 15.5) add('font16', el, fs + 'px');
    }
  }
  // clip: mygtuko tekstas netelpa ir nukerpamas
  for (const el of document.querySelectorAll('.btn, button, summary.btn')) {
    if (!shown(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 2 && cs.textOverflow !== 'ellipsis') add('clip', el, el.scrollWidth + '>' + el.clientWidth);
  }
  // header: antraštė telefone ne aukštesnė nei 160 px (puslapio viršuje)
  if (w === 375 && scrollY === 0) {
    const h = document.querySelector('body > header, .site-header, .vz-top');
    if (h && shown(h)) { const b = h.getBoundingClientRect().bottom; if (b > 160) add('header', h, Math.round(b) + 'px'); }
  }
  // uneven: greta esantys mygtukai su ženkliuku (ar 1-2 raidėmis) nevienodo dydžio; cards: kortelės vienoje tinklelio eilutėje nevienodo aukščio (.p-col - dalyvių sąrašai greta, jų ilgis natūraliai skiriasi)
  const boxed = el => { const cs = getComputedStyle(el); return cs.borderTopWidth !== '0px' || cs.boxShadow !== 'none' || !/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor) || cs.backgroundImage !== 'none'; };
  const rowOf = list => { const rows = []; for (const el of list) { const r = el.getBoundingClientRect(), row = rows.find(q => Math.abs(q.mid - (r.top + r.height / 2)) < 6 || Math.abs(q.top - r.top) < 3); if (row) row.els.push([el, r]); else rows.push({ mid: r.top + r.height / 2, top: r.top, els: [[el, r]] }); } return rows.filter(q => q.els.length > 1); };
  for (const box of document.querySelectorAll('body *')) {
    if (box.children.length < 2 || box.children.length > 40 || box.closest('svg, table, [hidden]')) continue;
    const cs = getComputedStyle(box); if (cs.display !== 'flex' && cs.display !== 'grid' && cs.display !== 'inline-flex') continue;
    const kids = [...box.children].filter(shown);
    const btn = kids.map(k => k.matches('button, a, summary') ? k : k.querySelector(':scope > summary, :scope > button, :scope > a')).filter(b => b && shown(b) && boxed(b) && (b.innerText || '').trim().length <= 2);
    for (const { els } of rowOf(btn)) { const h = els.map(e => e[1].height), g = els.map(e => e[1].width); if (Math.max(...h) - Math.min(...h) > 2 || Math.max(...g) - Math.min(...g) > 6) add('uneven', els.find(e => e[1].height === Math.min(...h))[0], els.map(e => Math.round(e[1].width) + '×' + Math.round(e[1].height)).join(', ')); }
    if (cs.display === 'grid' && kids.length > 1 && new Set(kids.map(k => k.className.toString().split(' ')[0] + k.tagName)).size === 1 && boxed(kids[0])) {
      if (!kids[0].matches('.p-col')) for (const { els } of rowOf(kids)) { const h = els.map(e => e[1].height), g = els.map(e => e[1].width); if (Math.max(...g) - Math.min(...g) < 4 && Math.max(...h) - Math.min(...h) > 3) add('cards', els[0][0], h.map(Math.round).join(', ')); }
    }
  }
  // over: tekstą uždengia kitas to paties puslapio elementas (ženkliukas ant skaičiaus, juosta ant antraštės); slenkančių vietų kraštai ir plaukiojantys mygtukai neskaičiuojami
  {
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), done = new Set();
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const el = n.parentElement; if (!el || done.has(el) || n.textContent.trim().length < 1 || el.closest('script, style, noscript, option, svg, [aria-hidden="true"]') || !shown(el)) continue;
      done.add(el); const own = el.getBoundingClientRect(); if (own.width < 3 || own.height < 3 || getComputedStyle(el).clipPath !== 'none') continue;   // tik ekrano skaitytuvui
      const g = document.createRange(); g.selectNodeContents(n);
      for (const r of [...g.getClientRects()].slice(0, 2)) {
        if (r.width < 4 || r.height < 4 || r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth) continue;
        let bad = 0, who = null; const pts = [[.12, .5], [.5, .5], [.88, .5]];
        for (const [fx, fy] of pts) {
          const t = document.elementFromPoint(r.left + r.width * fx, r.top + r.height * fy); if (!t || t === el || el.contains(t) || t.contains(el)) continue;
          let q = t, fix = false; while (q && q !== document.body) { const p = getComputedStyle(q).position; if (p === 'fixed' || p === 'sticky') { fix = true; break; } q = q.parentElement; }
          let sc = el, cut = false; while (sc && sc !== document.body) { const o = getComputedStyle(sc); if (o.overflow !== 'visible') { const b = sc.getBoundingClientRect(); if (r.left + r.width * fx > b.right || r.left + r.width * fx < b.left || r.top + r.height * fy > b.bottom || r.top + r.height * fy < b.top) { cut = true; break; } } sc = sc.parentElement; }
          let paints = false;   // permatoma nuoroda per visą kortelę teksto neuždengia
          for (let z = t; z && !z.contains(el); z = z.parentElement) { const o = getComputedStyle(z); if (z.matches('img, svg, canvas, video, svg *') || o.backgroundImage !== 'none' || !/^(rgba\(.*, 0\)|.*\/ 0\)|transparent)$/.test(o.backgroundColor) || [...z.childNodes].some(k => k.nodeType === 3 && k.textContent.trim())) { paints = true; break; } }
          if (fix || cut || !paints || getComputedStyle(t).opacity === '0') continue; bad++; who = t;
        }
        if (bad) { add('over', el, 'po ' + desc(who)); break; }
      }
    }
  }
  // floats: plaukiojantys mygtukai ekrane (8.8 - ne daugiau vieno; B4 - telefone vienas)
  const fl = [...document.querySelectorAll('body *')].filter(el => { const cs = getComputedStyle(el); if (cs.position !== 'fixed') return false; const r = el.getBoundingClientRect(); return r.width > 20 && r.width <= 200 && r.height > 20 && r.height <= 120 && r.bottom > 0 && r.top < innerHeight && el.matches('button, a, [role=button]') && shown(el); });
  if (fl.length > 1) add('floats', fl[0], fl.length + ': ' + fl.map(desc).join(', ').slice(0, 120));
  if (first) {
    // text, img, name, label - nuo pločio nepriklauso
    const t = (document.body.innerText || '').match(/.{0,30}(\bundefined\b|\bNaN\b|\[object Object\]).{0,30}/);
    if (t) add('text', null, t[0]);
    // uploads/ - narių įkelti failai; testų bazėje jų nėra (tik įrašai), todėl jie neskaičiuojami
    for (const el of document.querySelectorAll('img')) if (shown(el) && el.complete && el.naturalWidth === 0 && !/\/uploads\//.test(el.src)) add('img', el, (el.getAttribute('src') || '').slice(-60));
    const label = el => (el.innerText || '').trim() || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.title || el.value ||
      [...el.querySelectorAll('img[alt], [aria-label], svg title, title')].map(x => x.getAttribute('alt') || x.getAttribute('aria-label') || x.textContent).join('').trim();
    for (const el of document.querySelectorAll('button, a[href], [role=button], summary')) if (shown(el) && !label(el)) add('name', el, (el.getAttribute('href') || '').slice(-40));
    for (const el of document.querySelectorAll('input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=image]), select, textarea')) {
      if (!shown(el)) continue;
      const ok = el.closest('label') || (el.id && document.querySelector('label[for="' + CSS.escape(el.id) + '"]')) || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.title || el.placeholder;
      if (!ok) add('label', el);
    }
  }
  // contrast: teksto ir fono santykis (fonas - pirmas nepermatomas protėvis; su paveikslėliu ar gradientu - praleidžiama)
  if (w === 375 || w === 1440) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true }), memo = {};
    const rgba = c => { if (memo[c]) return memo[c]; cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return (memo[c] = [d[0], d[1], d[2], d[3] / 255]); };
    const over = (top, bot) => { const a = top[3] + bot[3] * (1 - top[3]); if (a === 0) return [0, 0, 0, 0]; return [0, 1, 2].map(i => (top[i] * top[3] + bot[i] * bot[3] * (1 - top[3])) / a).concat(a); };
    const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
    const bgOf = el => {
      let acc = [0, 0, 0, 0];
      for (let e = el; e; e = e.parentElement) {
        if (e === document.body && e.classList.contains('scena')) return null;   // Dojo: tekstas ant piešinio ir rūko - kontrastą pagal taškus matuoja overPicture() (07zx)
        const cs = getComputedStyle(e);
        if (cs.backgroundImage !== 'none' || +cs.opacity < 0.95 || cs.filter !== 'none' || cs.mixBlendMode !== 'normal') return null;
        const c = rgba(cs.backgroundColor);
        if (c[3] > 0) { acc = acc[3] ? over(acc, c) : c; if (acc[3] > 0.98) return acc; }
      }
      return over(acc, [255, 255, 255, 1]);
    };
    const seen = new Set(), walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      if (!el || seen.has(el) || n.textContent.trim().length < 2) continue;
      seen.add(el);
      if (el.closest('script, style, noscript, option, [disabled], .disabled, input, textarea, select') || !shown(el)) continue;
      const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.right < 0 || r.left > innerWidth) continue;
      const cs = getComputedStyle(el); if (parseFloat(cs.fontSize) < 4) continue;   // tekstas paslėptas (pvz. kalendoriaus taškas telefone)
      // Mygtukas su piešiniu po tekstu (teptuko potėpis): fono spalvos čia nėra - tikrą kontrastą pagal taškus matuoja overPicture() (07zx)
      const host = el.closest('button, a'), mx = r.left + r.width / 2, my = r.top + r.height / 2;
      if (host && [...host.querySelectorAll(':scope > svg, :scope > img, :scope > canvas')].some(x => { const q = x.getBoundingClientRect(); return getComputedStyle(x).position === 'absolute' && q.left <= mx && q.right >= mx && q.top <= my && q.bottom >= my; })) continue;
      const bg = bgOf(el); if (!bg || cs.textShadow !== 'none') continue;
      const fg = over(rgba(cs.color), bg), l1 = lum(fg), l2 = lum(bg), ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      const size = parseFloat(cs.fontSize), big = size >= 24 || (size >= 18.6 && +cs.fontWeight >= 700);
      if (ratio < 3) add('contrast', el, ratio.toFixed(2) + ' ' + cs.color + ' / ' + `rgb(${bg.slice(0, 3).map(Math.round)})`);
      else if (ratio < 4.5 && !big) add('contrast-soft', el, ratio.toFixed(2));
    }
  }
  return out;
}

// cover: pagrindinis mygtukas po plaukiojančiu elementu - puslapio viršuje ir apačioje (apačioje - tik apatinėje ekrano pusėje: viršų atidengsi paslinkęs)
function covered({ bottom }) {
  const out = [];
  const desc = el => { let s = el.tagName.toLowerCase(); if (el.id) s += '#' + el.id; const cl = [...el.classList].slice(0, 2); if (cl.length) s += '.' + cl.join('.'); return s; };
  for (const el of document.querySelectorAll('button[type=submit], input[type=submit], .btn-primary')) {
    if (el.disabled || !el.getClientRects().length || el.closest('[hidden], [aria-hidden="true"], #celebrate')) continue;
    if (el.checkVisibility && !el.checkVisibility({ contentVisibilityAuto: true, opacityProperty: true, visibilityProperty: true })) continue;
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    // viršuje - tik viršutinė ekrano pusė (apatinę atidengsi paslinkęs), apačioje - tik apatinė
    if (r.width < 2 || y < 0 || y >= innerHeight || x < 0 || x >= innerWidth || (bottom ? y < innerHeight / 2 : y > innerHeight / 2)) continue;
    const hit = document.elementFromPoint(x, y);
    if (!hit || el.contains(hit) || hit.contains(el)) continue;
    let p = hit, fixed = null;
    while (p && p !== document.documentElement) { const pos = getComputedStyle(p).position; if (pos === 'fixed' || pos === 'sticky') { fixed = p; break; } p = p.parentElement; }
    if (fixed && !fixed.contains(el) && !fixed.closest('[aria-live], .toast, #celebrate')) out.push(['cover', desc(el), (el.innerText || el.value || '').trim().slice(0, 32), 'po ' + desc(fixed)]);
  }
  return out;
}

// over-picture: tikras teksto kontrastas virš piešinio - tekstas paslepiamas, nufotografuojama, kas po juo, ir palyginama su teksto spalva.
// Grąžina ['2.1 „tekstas“', …] - mažiau už min (didelis tekstas - 3). Netikrinamas nukirptas („…“), uždengtas ir animuojamas tekstas.
async function overPicture(page, min = 4) {
  const list = await page.evaluate(() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
    const rgba = c => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
    const out = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const text = n.nodeValue.trim(), el = n.parentElement; if (text.length < 2 || !el || el.closest('svg, [aria-hidden="true"], [disabled]')) continue;
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity < .1 || cs.webkitTextFillColor === 'rgba(0, 0, 0, 0)' || cs.textShadow !== 'none') continue;
      const g = document.createRange(); g.selectNodeContents(n); const r = g.getClientRects()[0]; if (!r || r.width < 4 || r.height < 4 || r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth) continue;
      const open = [.06, .5, .94].every(f => { const t = document.elementFromPoint(r.left + r.width * f, r.top + r.height / 2); return t && (t === el || el.contains(t) || t.contains(el)); }); if (!open) continue;
      if (el.scrollWidth > el.clientWidth + 1 && cs.overflowX !== 'visible') continue;
      out.push({ text: text.slice(0, 40), x: r.left, y: r.top, w: r.width, h: r.height, c: rgba(cs.color), big: parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.6 && +cs.fontWeight >= 700) });
    }
    const st = document.createElement('style'); st.id = 'ux-hide'; st.textContent = '*{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;transition:none!important}'; document.head.append(st);
    return out;
  });
  const png = (await page.screenshot()).toString('base64');
  return page.evaluate(async ([png, list, min]) => {
    document.getElementById('ux-hide').remove();
    const im = new Image(); im.src = 'data:image/png;base64,' + png; await im.decode(); const k = im.width / innerWidth, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }, L = (r, g, b) => .2126 * f(r) + .7152 * f(g) + .0722 * f(b), bad = [];
    for (const t of list) {
      const d = x.getImageData(Math.round(t.x * k), Math.round(t.y * k), Math.max(1, Math.round(t.w * k)), Math.max(1, Math.round(t.h * k))).data, a = t.c[3], rs = [];
      for (let i = 0; i < d.length; i += 28) { const bg = L(d[i], d[i + 1], d[i + 2]), fg = L(t.c[0] * a + d[i] * (1 - a), t.c[1] * a + d[i + 1] * (1 - a), t.c[2] * a + d[i + 2] * (1 - a)); rs.push((Math.max(bg, fg) + .05) / (Math.min(bg, fg) + .05)); }
      rs.sort((p, q) => p - q); const v = rs[Math.floor(rs.length * .08)]; if (v < (t.big ? 3 : min)) bad.push(v.toFixed(1) + ' „' + t.text + '“');
    }
    return bad;
  }, [png, list, min]);
}

function shape(u) {
  const x = new URL(u);
  const q = [...x.searchParams.entries()].map(([k, v]) => k + '=' + (/^\d+$/.test(v) ? 'N' : v)).sort().join('&');
  return x.pathname + (q ? '?' + q : '');
}

const SKIP = /atsijungti|logout|trinti|istrinti|delete|download|atsisiusti|eksport|export|\.zip|\.xlsx|\.csv|\.pdf|\.docx|\.ics|\.png|\.jpe?g|\.webp|\.svg|\.mp4|\.json|uploads\/|[?&](k|c|token|key|raktas|lang|kalba|tema|theme|action|veiksmas|zymeti|as|pdf)=|-api\.php|pulsas\.php|arena\.php|kodas\.php\?|varzybos-sso\.php|kalba\.php|testas\.php/i;

module.exports = { audit, covered, overPicture, shape, SKIP };
