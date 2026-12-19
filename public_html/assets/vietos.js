// v2.25 Dojo vietos: viena geometrija Dojo (assets/game-ink.js A.scena), Naujienoms ir Pamokoms (assets/fono-slinktis.js), todėl atėjus į puslapį vaizdas tas pats.
// PLACES - kur nupiešta stovi kovotojas, skrynia, pagalvėlė ir lova (plačiam paveikslėliui, 2:1); PHONE - stačiam (2:3): pėdos ir orientyras, kuris visada matosi.
// camera() - kur ekrane piešinys: priklauso tik nuo lango dydžio, antraštės apačios ir vietos, ne nuo kovotojo, gyvūnėlio ar atverto lango.
// Kuri vieta rodoma - app/themes.php (CSS --vieta temai ir html[data-vieta]); gilus piešinys (--gylis: 2) - tos pačios vietos tęsinys žemyn, viršutinė pusė - kaip įprastas.
(function () {
  'use strict';
  // 12 skaičių kiekvienai, x - pločio dalis, y - aukščio dalis (tik plačiam paveikslėliui). Galutinės vietos - .ai/anim/roster/Drafts/release-anchors.json:
  // [kovotojo pėdos x, y,  skrynios vidurys x, y,  pagalvėlės vidurys x, y,  miegančiojo atrama x, y,  čiužinys kairė, viršus, plotis, aukštis]
  var PLACES = {
    '01': [.466, .799, .2175, .6461, .212, .7372, .1006, .6972, .0186, .637, .164, .0676],    // Rudens tyla Vilniuje - autumn
    // v2.32 Už krioklio - nature, naujas piešinys (places-v232/02.webp): žemas futonas, pagalvėlė, maža skrynia, be puodo
    '02': [.435, .76, .248, .684, .193, .744, .114, .722, .043, .672, .142, .056],
    '03': [.429, .765, .2515, .6657, .1922, .7744, .1167, .6727, .0372, .6065, .159, .0744],  // Šiaurės švyturys - sea
    '04': [.42, .7114, .2331, .6105, .1708, .7135, .0969, .6467, .0242, .5885, .1454, .0654], // Perlų grota - dark
    '05': [.42, .7531, .2299, .6601, .1871, .7552, .0975, .6978, .0141, .6246, .1669, .0823], // Auksinis ginkmedis - light
    '06': [.4301, .8005, .2571, .6787, .195, .797, .1034, .7338, .0163, .6505, .1742, .0936], // Dangaus prieplauka - volcano
    '07': [.42, .77, .2273, .6045, .145, .688, .088, .6061, .006, .55, .164, .063],           // Viršukalnių pastogė - mountains
    '08': [.42, .8, .2346, .6979, .1257, .7958, .1029, .7042, .0197, .655, .1663, .0552],     // Vario kopos - dunes
    '09': [.42, .776, .2383, .6925, .142, .755, .13, .7035, .058, .651, .144, .059],          // Vyšnių pakrantė - sakura
    '10': [.42, .744, .216, .675, .145, .733, .105, .645, .028, .594, .149, .078],           // Po ledu - winter (naujas nupieštas lieptas, R8)
    '11': [.42, .82, .2162, .7108, .1494, .8037, .0722, .731, 0, .6528, .1443, .0879],        // Giedras Dojo rytas - dojo
    '12': [.42, .85, .2118, .725, .156, .791, .077, .7195, .007, .659, .14, .068],            // Debesų biblioteka - aurora
    '13': [.42, .735, .2354, .5905, .145, .672, .09, .611, .014, .546, .152, .073],           // Žiedų planeta - space
    '14': [.42, .82, .2377, .695, .18, .807, .1015, .737, .021, .68, .161, .064],             // Visterijų sodas - nature, antroji (pasirenkama šiame įrenginyje)
    // R11: be lovos ir pagalvėlės - tik 4 skaičiai (pėdos, skrynios vidurys). Miega ir medituoja savo vietoje, ant nupiešto futono ir pagalvėlės (game-ink.js)
    '15': [.39, .79, .075, .63],     // Ūdros vingis - nature (nebenaudojama nuo v2.32)
    // v2.32 Mėnulio ketera - space, naujas piešinys (places-v232/16.webp), pagrindinė kosmoso vieta: plokščias kraterio dugnas, skrynia dešinėje
    '16': [.47, .79, .893, .657]
  };
  var PHONE = { feet: [.5, .67], mark: [.6, .33] };   // stačias (visos vienodai): baldų nėra
  // Plačiame: dešiniausias veidrodžio pagrindo vidurys, kuris dar stovi ant nupieštos žemės (pločio dalis; toliau - skardis, vanduo). Kitose vietose žemė siekia kraštą
  // 02 - akmens aikštelė baigiasi prie krioklio laiptelio; 16 - ne toliau kaip iki nupieštos skrynios
  var MIRROR = { '02': .64, '04': .665, '05': .66, '08': .665, '09': .705, '10': .65, '12': .69, '14': .65, '15': .63, '16': .82 };
  // R11: vietos be lovos - nupieštos skrynios plotis (pločio dalis). Kitų - .072 (game-ink.js A.scena)
  var CHEST_W = { '15': .111, '16': .065 };
  // R11: veidrodis kairėje nuo kovotojo - pagrindo vidurys ant nupieštos žemės (pločio dalis). v2.32: 16 - veidrodis vėl dešinėje (prieš skrynią), todėl čia jo nebėra
  var MIRROR_L = { '15': .24 };
  // R11: planšetė gulsčiai (skydelis apačioje) - pėdos aukščiau ant tos pačios nupieštos uolos (aukščio dalis), kad uola matytųsi virš skydelio
  var UP = { '15': .72, '16': .75 };
  // R11: ką Dojo scenoje dengia skydelis (tik 15, 16) - nustato game-langas.js layout() prieš kamerą. Naujienose ir Pamokose skydelio nėra - null.
  // {id, W, V, floor} - skydelis apačioje: pėdų aukštis ekrane (virš skydelio); {id, W, V, side: 1, hx} - skydelis dešinėje: kur stovi kovotojas (px nuo lango kairės)
  var VIEW = null;
  function view(o) { VIEW = o && o.id && CHEST_W[o.id] ? o : null; }
  function viewOf(W, V, id) { return VIEW && VIEW.id === id && VIEW.W === W && VIEW.V === V ? VIEW : null; }

  /** Nupieštų pėdų aukštis ekrane (px nuo lango viršaus): plačiame - matomo ploto po antrašte ta pati dalis, kaip piešinyje; stačiame - kaip Dojo žemė */
  function ground(W, V, top, id, tall) {
    if (tall) { var pic = Math.max(V, W * 1.5); return (V - pic) * .78 + pic * PHONE.feet[1]; }
    var g = top + (V - top) * PLACES[id][1], v = viewOf(W, V, id);
    return v && v.floor != null ? Math.min(g, v.floor) : g;   // R11: skydelis apačioje uždengtų nupieštas pėdas - stovi virš jo
  }
  /**
   * o: {W, V - lango plotis ir aukštis, top - antraštės apačia (px), id - vieta, tall - stačias ekranas}. Grąžina {x, y (kairysis viršutinis kampas), w, h, fit, floor} arba null.
   * Platus: viršus - ties antrašte, uždengia visą matomą plotą, iki 9 % suspaudžiamas į plotį, kad matytųsi svarbi dalis (x .02-.94). fit - baldai telpa, kovotojas stovi
   * savo nupieštoje vietoje (.35 pločio); netelpa (siauras gulsčias, iki 768 px) - nupiešta skrynia visa už kairiojo krašto. Stačias - visada visas ekranas, orientyras po antrašte.
   * Vietos be lovos (CHEST_W: 15, 16) - fit, kai visa nupiešta skrynia ekrane; netelpa - skrynia už to krašto, prie kurio nupiešta (16 - už dešiniojo).
   */
  function camera(o) {
    var W = o.W, V = o.V, top = Math.max(0, o.top || 0), id = o.id, y, h, w, x, a, fit = false;
    if (o.tall) {
      a = PHONE.feet; y = ground(W, V, top, id, true);
      h = Math.ceil(Math.max(V, W * 1.5, Math.min(Math.max(y / a[1], (V - y) / (1 - a[1])), (y - top) / (a[1] - PHONE.mark[1] + .04))));
      w = Math.round(h * 2 / 3);
      return { x: Math.round((W - w) * .54), y: Math.round(Math.min(0, Math.max(V - h, y - a[1] * h))), w: w, h: h, fit: false, floor: Math.round(y), tall: true };
    }
    a = PLACES[id]; if (!a) return null;
    var y0 = top + (V - top) * a[1], f = a[1], v = CHEST_W[id] ? viewOf(W, V, id) : null;
    y = ground(W, V, top, id); top = Math.max(0, Math.min(top, y - 40));
    if (v && y < y0 - .5) f = UP[id] || a[1];   // R11: pėdos virš apatinio skydelio - aukščiau ant tos pačios uolos
    h = Math.ceil(Math.max(V - top, W / 2, (y - top) / f, (V - y) / (1 - f)));
    w = Math.round(Math.max(W, Math.min(h * 2, Math.max(h * 2 * .91, W * 1.06))));
    var cw = CHEST_W[id];
    if (cw) {
      // R11: vieta be lovos. Tinka - visa nupiešta skrynia ekrane (ne arčiau 6 px nuo krašto), kovotojas - ne dešiniau .62 pločio. Skrynia svarbiau už tolimą kraštą:
      // 15 siauresniame (pvz. 1024 px) nukerpama dalis upės dešinėje, o ne skrynia
      var e0 = a[2] - cw / 2, e1 = a[2] + cw / 2, L = Math.max(W - w, 6 - e0 * w), U = Math.min(0, W - 6 - e1 * w), left = a[2] < .5;
      if (v && v.side && v.hx != null) {
        // R11 gulsčias telefonas (skydelis dešinėje): kovotojas stovi savo nupieštoje vietoje ties hx (kairėje nuo skydelio), piešinys dengia visą langą.
        // Nupiešta skrynia - visa už kairiojo krašto (15) arba visa po skydeliu (16); Inventorius ir veidrodis - mygtukai kairėje nuo kovotojo (layout())
        var hx = v.hx, need = (W - hx) / (1 - a[0]);
        if (left) need = Math.max(need, hx / Math.max(.05, a[0] - e1 - .01));
        h = Math.max(h, Math.ceil(Math.max(w, need) / 2)); w = h * 2;
        x = Math.round(Math.min(0, hx - a[0] * w));
        return { x: x, y: Math.round(y - f * h), w: w, h: h, fit: true, floor: Math.round(y), tall: false };
      }
      x = Math.round(Math.min(U, Math.max(L, W * .35 - a[0] * w)));
      // su skydeliu apačioje kovotojas dar ir ne per arti kairiojo krašto (16 siaurame skrynia nustumtų jį už krašto)
      fit = W > 768 && L <= U && x + a[0] * w <= W * .62 && (!v || x + a[0] * w >= W * .2);
      if (!fit) {
        // Netelpa (siauras gulsčias): skrynia visa už to krašto, prie kurio nupiešta (15 - kairėje, 16 - dešinėje), kad nebūtų dviejų skrynių. Inventorius ir veidrodis - mygtukai
        h = Math.ceil(Math.max(h, W / ((left ? 1 - e1 - .01 : e0 - .01) * 2))); w = Math.round(h * 2);
        x = Math.round(left ? Math.max(W - w, Math.min(0, W * .5 - a[0] * w, -(e1 + .01) * w)) : Math.min(0, Math.max(W - w, W * .5 - a[0] * w, W - (e0 - .01) * w)));
      }
      return { x: x, y: Math.round(y - f * h), w: w, h: h, fit: fit, floor: Math.round(y), tall: false };
    }
    var lo = 8 - a[8] * w;   // lova - ne arčiau 8 px nuo kairiojo krašto
    fit = W > 768 && lo + a[0] * w <= W * .62;
    if (fit) { var L0 = Math.max(W - w, -.02 * w), U0 = Math.min(0, W - .94 * w); x = Math.round(L0 > U0 ? U0 : Math.min(U0, Math.max(L0, W * .35 - a[0] * w, lo))); }
    else { h = Math.ceil(Math.max(h, W / ((1 - a[2] - .08) * 2))); w = Math.round(h * 2); x = Math.round(Math.min(0, Math.max(W - w, Math.min(W * .5 - a[0] * w, -(a[2] + .08) * w)))); }
    return { x: x, y: Math.round(y - a[1] * h), w: w, h: h, fit: fit, floor: Math.round(y), tall: false };
  }
  /** Naujienos ir Pamokos (body.fono-slinktis): ta pati kamera, kaip Dojo - --sc-* ir klasė scena (themes.css).
      Grąžina {h, deep, room} arba null (vietos nėra - kaip anksčiau). room - kiek dar likę piešinio po ekrano apačia (px): toliau slinkti negalima */
  function page() {
    var b = document.body; if (!b || !b.classList.contains('fono-slinktis')) return null;
    var cs = getComputedStyle(b), id = cs.getPropertyValue('--vieta').trim(), W = window.innerWidth, V = window.innerHeight, hd = document.querySelector('.site-header');
    var c = id && PLACES[id] ? camera({ W: W, V: V, top: hd ? hd.offsetTop + hd.offsetHeight : 0, id: id, tall: W <= V }) : null, st = b.style;
    if (!c) { b.classList.remove('scena', 'dojo-v225'); return null; }
    st.setProperty('--sc-w', c.w + 'px'); st.setProperty('--sc-h', c.h + 'px'); st.setProperty('--sc-y', c.y + 'px'); st.setProperty('--sc-x', Math.round(c.x - (W - c.w) / 2) + 'px'); st.setProperty('--sc-left', Math.round(c.x) + 'px');   // --sc-left: nuo lango kairės (slenkančiuose puslapiuose slinkties juosta jo nepaslenka)
    b.classList.add('scena', 'dojo-v225');
    var g = parseFloat(cs.getPropertyValue('--gylis')) || 1;
    return { h: c.h, deep: g > 1, room: g > 1 ? Math.max(0, Math.floor(c.y + c.h * g - V)) : 0 };
  }
  window.DojoVietos = Object.freeze({ PLACES: PLACES, PHONE: PHONE, MIRROR: MIRROR, CHEST_W: CHEST_W, MIRROR_L: MIRROR_L, ground: ground, camera: camera, page: page, view: view });
})();
