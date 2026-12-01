// UX ir dizaino standartas (docs/standartai.md 8 ir 11.4) visuose puslapiuose, kuriuos randa kiekviena rolė (meniu ir nuorodos, 2 lygiai).
// Kiekvienas puslapis įkeliamas telefono pločiu (375) ir tikrinamas 375 / 768 / 1280 / 1440 / 2560 px:
//   scroll   - slinkimas į šoną (8.5)                     hidden  - elementas su „hidden“ vis tiek rodomas (8.9)
//   target   - liečiama vieta < 44×44 iki 1366 px (8.6)    font16  - formos laukelio tekstas < 16 px telefone (8.6; iPhone priartina)
//   cover    - plaukiojantis elementas uždengia pagrindinį mygtuką ir jo neatidengsi paslinkęs (8.8)
//   clip     - mygtuko tekstas nukirptas                   name    - mygtukas ar nuoroda be pavadinimo (ekrano skaitytuvui)
//   label    - laukelis be pavadinimo                       img     - neįsikėlęs paveikslėlis
//   text     - ekrane „undefined“, „NaN“, „[object Object]“
//   contrast - teksto kontrastas < 3:1 (sunku perskaityti); contrast-soft - < 4,5:1 (WCAG AA mažam tekstui, tik ataskaitai)
//   header   - antraštė telefone aukštesnė nei 160 px (8.4)
// HARD - taisyklės, dėl kurių testas krenta; kitos - tik ataskaitoje (CI žurnale, sugrupuotos pagal komponentą).
const { test, expect } = require('@playwright/test');
const { login } = require('./helpers');

const HARD = ['scroll', 'hidden', 'img', 'text', 'cover', 'clip', 'name', 'label', 'font16', 'target', 'contrast', 'header'];
const WIDTHS = [[375, 812], [768, 1024], [1280, 800], [1440, 900], [2560, 1440]];
const SKIP = /atsijungti|logout|trinti|istrinti|delete|download|atsisiusti|eksport|export|\.zip|\.xlsx|\.csv|\.pdf|\.docx|\.ics|\.png|\.jpe?g|\.webp|\.svg|\.mp4|\.json|uploads\/|[?&](k|c|token|key|raktas|lang|kalba|tema|theme|action|veiksmas|zymeti|as|pdf)=|-api\.php|pulsas\.php|arena\.php|kodas\.php\?|varzybos-sso\.php|kalba\.php|testas\.php/i;
const roles = [
  ['info@karateka.lt', 'admin', ['index.php', 'admin/', 'admin/nustatymai.php', 'admin/varzybos.php', 'paskyra.php', 'ltkf/', 'parduotuve.php', 'admin/parduotuve.php', 'admin/saskaitos.php', 'admin/federacija.php'], 260],
  ['treneris@karateka.test', 'coach', ['index.php', 'admin/', 'admin/nustatymai.php', 'paskyra.php'], 120],
  ['tevai@karateka.test', 'parent', ['index.php', 'paskyra.php'], 80],
  ['narys@karateka.test', 'member', ['index.php', 'paskyra.php'], 80],
  [null, 'guest', ['index.php', 'varzybos.php', 'renginiai.php', 'ltkf/', 'kontaktai.php', 'tvarkarastis.php'], 80],
];

function shape(u) {
  const x = new URL(u);
  const q = [...x.searchParams.entries()].map(([k, v]) => k + '=' + (/^\d+$/.test(v) ? 'N' : v)).sort().join('&');
  return x.pathname + (q ? '?' + q : '');
}

// Naršyklėje: vieno pločio patikra. Grąžina [[taisyklė, elementas, tekstas, papildomai], ...]
function audit({ w, first }) {
  const out = [];
  const desc = el => { if (!el || !el.tagName) return ''; let s = el.tagName.toLowerCase(); if (el.id) s += '#' + el.id; const cl = [...el.classList].filter(c => !/^(on|open|active|is-|has-)/.test(c)).slice(0, 2); if (cl.length) s += '.' + cl.join('.'); return s; };
  const txt = el => (el && ((el.innerText || '').trim() || el.value || el.getAttribute('aria-label') || el.title || el.getAttribute('name') || '') || '').replace(/\s+/g, ' ').slice(0, 32);
  const add = (rule, el, extra) => out.push([rule, desc(el), el ? txt(el) : '', extra || '']);
  const shown = el => {
    if (!el.getClientRects().length) return false;
    const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false;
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
      if (r.width < 43.5 || r.height < 43.5) add('target', el, Math.round(r.width) + '×' + Math.round(r.height));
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
  if (first) {
    // text, img, name, label - nuo pločio nepriklauso
    const t = (document.body.innerText || '').match(/.{0,30}(\bundefined\b|\bNaN\b|\[object Object\]).{0,30}/);
    if (t) add('text', null, t[0]);
    for (const el of document.querySelectorAll('img')) if (shown(el) && el.complete && el.naturalWidth === 0) add('img', el, (el.getAttribute('src') || '').slice(-60));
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
      const cs = getComputedStyle(el), bg = bgOf(el); if (!bg || cs.textShadow !== 'none') continue;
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
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (r.width < 2 || y < 0 || y >= innerHeight || x < 0 || x >= innerWidth || (bottom && y < innerHeight / 2)) continue;
    const hit = document.elementFromPoint(x, y);
    if (!hit || el.contains(hit) || hit.contains(el)) continue;
    let p = hit, fixed = null;
    while (p && p !== document.documentElement) { const pos = getComputedStyle(p).position; if (pos === 'fixed' || pos === 'sticky') { fixed = p; break; } p = p.parentElement; }
    if (fixed && !fixed.contains(el) && !fixed.closest('[aria-live], .toast, #celebrate')) out.push(['cover', desc(el), (el.innerText || el.value || '').trim().slice(0, 32), 'po ' + desc(fixed)]);
  }
  return out;
}

for (const [email, role, start, max] of roles) {
  test(`UX standard on every page for ${role} (375-2560 px)`, async ({ browser }) => {
    test.setTimeout(20 * 60 * 1000);
    const page = await login(browser, email, 375, 812);
    const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:8088/').href;
    page.on('dialog', d => d.dismiss().catch(() => {}));
    const seen = new Set(), queue = start.map(p => ({ url: new URL(p, base).href, depth: 0 })), found = new Map();
    let visited = 0;
    while (queue.length && visited < max) {
      const { url, depth } = queue.shift();
      const key = shape(url);
      if (seen.has(key)) continue;
      seen.add(key);
      await page.setViewportSize({ width: 375, height: 812 });
      try { await page.goto(url, { waitUntil: 'load', timeout: 20000 }); } catch (e) { continue; }   // failai ir klaidos - 07zn
      if (new URL(page.url()).origin !== new URL(base).origin) continue;
      visited++;
      await page.waitForTimeout(150);
      const links = await page.$$eval('a[href]', as => as.map(a => a.href));
      for (const [w, h] of WIDTHS) {
        if (w !== 375) await page.setViewportSize({ width: w, height: h });
        await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
        const rows = await page.evaluate(audit, { w, first: w === 375 }).catch(() => []);
        rows.push(...await page.evaluate(covered, { bottom: false }).catch(() => []));
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
        rows.push(...await page.evaluate(covered, { bottom: true }).catch(() => []));
        await page.evaluate(() => window.scrollTo(0, 0));
        for (const [rule, el, text, extra] of rows) {
          const k = [rule, key, el, text].join('|');
          if (!found.has(k)) found.set(k, { rule, page: key, el, text, extra, widths: [] });
          if (!found.get(k).widths.includes(w)) found.get(k).widths.push(w);
        }
      }
      if (depth >= 2) continue;
      for (const l of links) {
        let u; try { u = new URL(l); } catch (e) { continue; }
        u.hash = '';
        if (!u.href.startsWith(base) || SKIP.test(u.href) || seen.has(shape(u.href))) continue;
        queue.push({ url: u.href, depth: depth + 1 });
      }
    }
    // Ataskaita: taisyklė → komponentas (elementas) → kiek puslapių, pavyzdžiai
    const all = [...found.values()], lines = [`${role}: patikrinta ${visited} puslapių × ${WIDTHS.length} pločiai`];
    for (const rule of [...new Set(all.map(f => f.rule))].sort()) {
      const list = all.filter(f => f.rule === rule), groups = new Map();
      for (const f of list) { if (!groups.has(f.el)) groups.set(f.el, []); groups.get(f.el).push(f); }
      lines.push(`  [${rule}] ${list.length} (${groups.size} komponentai)${HARD.includes(rule) ? '' : ' - tik ataskaita'}`);
      for (const [el, fs] of [...groups.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, 25)) {
        const pages = [...new Set(fs.map(f => f.page))];
        lines.push(`    ${el} ×${fs.length} - ${pages.slice(0, 3).join(', ')}${pages.length > 3 ? ' +' + (pages.length - 3) : ''} | „${fs[0].text}“ ${fs[0].extra} @${fs[0].widths.join('/')}`);
      }
    }
    console.log(lines.join('\n'));
    const hard = all.filter(f => HARD.includes(f.rule)).map(f => `${f.rule} ${f.page} ${f.el} „${f.text}“ ${f.extra} @${f.widths.join('/')}`);
    expect(hard.length, hard.slice(0, 60).join('\n')).toBe(0);
  });
}
