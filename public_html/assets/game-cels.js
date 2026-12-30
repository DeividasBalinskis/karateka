// Kovotojų judesiai (2026-12-18): smūgis, spyris, blokas, gautas smūgis ir glostymas - piešti kadrai (2D), o plaukai, uodegos ir diržo galai - gyvi.
// Lapai: img/zaidimas/ink-shadow/actions/cels/Kxx-strike|kick|calm.webp (4 × 2 kadrai). motion.json kiekvienam kovotojui: kadrų taškai (anchors),
// paruoštos gyvos sruogos (parts - jau perkeltos ir prisegtos) ir kiekvieno kadro tvirtinimo taškai scenoje (frames: galva, diržas, klubai, liemuo, ranka, veidas,
// galvos posūkis ir sruogų pataisos, kad šaknis liktų ant piešinio). Sruogas piešia tas pats gyvų plaukų variklis kaip namie (KaratekaLiving.Strands)
// su kovotojo gyvų duomenų tekstūra (assets/Kxx-idle-atlas.webp). K20 šešias uodegas piešia atskirai (fan) iš savo gyvų duomenų (assets/K20-idle.json).
// load(nr, lapai, gyvi) - tik reikiamam kovotojui; keep({nr: 1}) - kitus atiduoda. Be WebGL ar trūkstant failo - būsena 3: žaidimas rodo seną judesį.
// draw(ctx, o) piešia sceną W × H (scenos px): pėdos ties (PX, FLOOR), o.k - drobės px vienam scenos px, o.facing - kryptis. Grąžina rodomo kadro vardą arba false.
(function () {
  'use strict';
  var W = 824, H = 502, FLOOR = 459, PX = 397, CELL = 444, T0 = 0;   // tikros sekundės (performance.now() / 1000) - tas pats laikrodis, kaip gyvo sluoksnio sruogų
  var clamp = function (v, n) { return Math.max(-n, Math.min(n, v)); }, sat = function (x) { return Math.min(1, Math.max(0, x)); }, smooth = function (x) { x = sat(x); return x * x * (3 - 2 * x); };
  // [ūgis scenoje, pirštų galai glostant c3 ir c4 (scenos px nuo pėdų: į priekį, aukštyn), sėdinčiųjų lapo mastelis]
  var CFG = {
    K01: [361, [[162, 90], [160, 39]], 1], K02: [345, [[174, 79], [171, 46]], 1], K03: [346, [[166, 59], [152, 37]], 1], K04: [367, [[197, 101], [192, 44]], 1],
    K05: [318, [[147, 50], [163, 39]], 1], K06: [344, [[194, 115], [183, 49]], 1], K07: [373, [[144, 65], [142, 43]], 1], K08: [285, [[148, 106], [168, 38]], .97],
    K09: [350, [[144, 75], [143, 67]], 1], K11: [356, [[180, 95], [158, 62]], 1], K12: [350, [[173, 65], [178, 39]], 1], K13: [359, [[138, 70], [140, 58]], 1],
    K14: [345, [[175, 53], [185, 39]], .94], K15: [337, [[165, 90], [165, 47]], 1], K16: [329, [[179, 110], [187, 77]], 1], K17: [369, [[139, 74], [145, 52]], .94],
    K18: [374, [[167, 99], [166, 40]], 1], K19: [362, [[174, 61], [178, 42]], 1], K20: [347, [[133, 102], [161, 71]], .985], K21: [368, [[193, 100], [176, 41]], 1],
    K22: [347, [[155, 79], [153, 50]], 1.03], K23: [348, [[177, 93], [152, 54]], 1], K24: [350, [[180, 83], [176, 56]], 1], K26: [339, [[142, 80], [138, 55]], 1],
    K27: [369, [[152, 120], [147, 70]], 1.03], K28: [362, [[166, 95], [184, 74]], .92], K29: [283, [[167, 111], [169, 33]], 1.04], K30: [353, [[160, 86], [161, 62]], 1],
    K31: [308, [[147, 114], [149, 33]], .99], K32: [357, [[182, 101], [171, 60]], 1.02], K34: [355, [[180, 86], [175, 38]], 1], K35: [374, [[159, 100], [165, 63]], 1],
    K36: [366, [[181, 80], [188, 51]], 1], K37: [352, [[173, 77], [171, 63]], 1]
  };
  // Kadrų eilė judesiui: [kadras, nuo kurios fazės]. Smūgis ir spyris pataiko ties .4 (žaidimas tą akimirką sulygina - A.land). Glostymas - visa seka 2730 ms, ranka paliečia ties 760 ms
  var SEQ = {
    punch: [['s0', 0], ['s1', .08], ['s2', .31], ['s3', .40], ['s2', .64], ['s4', .70], ['s0', .80]],
    kick: [['k0', 0], ['k1', .05], ['k2', .14], ['k3', .22], ['k4', .34], ['k5', .40], ['k4', .62], ['k6', .67], ['k2', .74], ['k1', .80], ['k7', .86], ['s0', .93]],
    block: [['s5', 0], ['s6', .20], ['s5', .80], ['s0', .90]],
    hit: [['s7', 0], ['s1', .64], ['s0', .82]],
    pet: [['c0', 0], ['c1', .0586], ['c2', .1209], ['c3', .2784], ['c4', .3736], ['c3', .4487], ['c4', .5293], ['c3', .6062], ['c2', .6722], ['c1', .8791], ['c0', .9414]],
    // R10: sėdintis namie (SIT_HOME ir kiti, kurie ilsisi sėdėdami) glosto nuo c2 iki c2 - neatsistoja; prisilietimai (c3 760 ms, c4) - tie patys
    petsit: [['c2', 0], ['c3', .2784], ['c4', .3736], ['c3', .4487], ['c4', .5293], ['c3', .6062], ['c2', .6722]],
    rest: [['s0', 0]], calm: [['c0', 0]], med: [['c2', 0]], sleep: [['c7', 0]]   // ramybė tarp judesių: kovoje ir treniruojantis - kovos stovėsena, namie (kuriems nurodyta) - ramus kadras
  };
  // R9: spyris su tarpiniais kadrais b1-b4 (tarp stovėsenos ir k1) - ir keliant koją, ir grįžtant. Tik kovotojams, kurie turi RIG (žemiau); smūgis - vis tiek ties .4 (k5)
  var KICK9 = [['k0', 0], ['b1', .022], ['b2', .046], ['b3', .071], ['b4', .094], ['k1', .115], ['k2', .17], ['k3', .239], ['k4', .34], ['k5', .4], ['k4', .62], ['k6', .67],
    ['k2', .73], ['k1', .788], ['b4', .82], ['b3', .85], ['b2', .877], ['b1', .903], ['k7', .93], ['s0', .965]];
  var seqOf = function (A, s) { return A.seq && A.seq[s] || (s === 'kick' && A.kick9 ? A.kick9 : SEQ[s]); };   // ta pati eilė ir dabartiniam, ir ankstesniam judesiui; A.seq - savos (R12: K06 glostymas)
  // Galvos liepsnos sruogos (išmatuota, palyginus tikrus spyrius): [ilgis, plotis] - kiek kartų. Ilgis - nuo šaknies (šaknis lieka vietoje).
  // Taikoma vieną kartą įkeliant, tik šio kovotojo sruogų kopijoms (motion.json duomenys nekeičiami, todėl vėl įkėlus nesikaupia)
  // R17C: trečias skaičius - galų „degimas“ (numatyta .52). K04 karčiai siauresni (2.38 → 1.8: plati juosta ištempdavo tekstūrą į mėlyną dūmą, dingdavo sruogos);
  // K11 plaukai siauresni (1.62 → 1.25) ir galai degesni (.78, namie .84) - ploni kuokšteliai, ne tepinėliai
  // R17D: K16 (beždžionė) - rausva karūna aplink galvą mažesnė: sruogos neištempiamos (1.12 → 1, 1.25 → 1.05), galai degesni (.62)
  var FLAME = {
    K01: [1.59, 2.1], K03: [1.12, 1.42], K04: [1.68, 1.8], K05: [1.28, 1.8], K11: [1.23, 1.25, .78], K12: [1.43, 1.51], K13: [1.12, 1.38], K14: [1.16, 1.38], K16: [1, 1.05, .62],
    K19: [1.32, 1.56], K21: [1.22, 1.42], K23: [1.24, 1.48], K24: [1.12, 1.34], K26: [1.15, 1.3], K27: [1.28, 1.68], K30: [1.3, 1.18, .6], K32: [1.53, 1.87], K35: [1.16, 1.4]
  };
  // R17G: K30 (baltasis drakonas) - karčiai (assets/K30-idle-atlas.webp eilutės 0..5: auksas viršuje, juoda apačioje) buvo per platūs (× 1.49): auksas
  // susiliedavo į didelę dėmę ant galinio peties. Siauresni (× 1.18) ir galai degesni (.6) - atskiri balti, juodi ir auksiniai kuokštai, ilgis tas pats
  // R17C: K01 (lokys) - kovoje karčiai per reti (namie - vešlūs, pasišiaušę). Kiekviena galvos liepsnos sruoga gauna vieną dvynę: pasukta apie tą pačią šaknį
  // (pakaitomis aukštyn / žemyn - karčiai išsiskleidžia), trumpesnė ir siauresnė, kitos fazės (juda ne kartu), kita tos pačios karčių juostos eilutė (rows 0..7).
  // Be papildomų dūmų (wisps 0). motion.json nekeičiamas; kadro pataisos - kaip motinos (_i)
  // R17C2: K05 (ežys) - tas pats vešlesnių spyglių būdas (eilutės 0..6 - spygliai, 7..8 - diržas); motinų judesys nekeičiamas
  // R17D: K12 (tigras) - inventoriuje nuo pakaušio iki peties krenta vešlus oranžinis kuokštas, kovoje - tik dvi plonos sruogos. Abi gauna dvynę, pasuktą
  // žemyn (link peties); eilutės - tos pačios plaukų juostos (1 ↔ 2, map), ne uodegos ar diržo
  // R17E: K14 (tengu) - inventoriuje ilga vešli skiauterė; kiekviena galvos sruoga gauna dvynę (tos pačios skiauterės eilutės 0..3).
  // K19 (oni) - inventoriuje dideli balti karčių bangavimai krenta žemyn per nugarą ir petį, kovoje karčiai tik plaukia atgal: keturios ilgos sruogos (pick)
  // gauna dvynę, nuleistą žemyn (link nugaros ir peties, -.3 / -.44 rad), tų pačių karčių eilučių 0..5; .72 ilgio - galai nesiekia grindų (galvos sruogos be floor())
  var FULL = { K01: { turn: [.26, -.2], len: .84, w: .86, rows: 8 }, K05: { turn: [.22, -.18], len: .86, w: .86, rows: 7 },
    K12: { turn: [-.28, -.4], len: .92, w: .95, rows: 6, map: { 1: 2, 2: 1 } }, K14: { turn: [.2, -.16], len: .84, w: .82, rows: 4 },
    K19: { turn: [-.3, -.44], len: .72, w: .84, rows: 6, pick: /^K19-[1-4]$/ } };
  function twins(parts, o) {
    var add = [], j = 0;
    parts.forEach(function (s) {
      if (s.anchor !== 'head' || s.kind !== 'flame' || !Array.isArray(s.pts) || s.pts.length < 2 || (o.pick && !o.pick.test(s.id))) return;
      var a = o.turn[j++ % o.turn.length], c = Math.cos(a), sn = Math.sin(a), x = s.pts[0][0], y = s.pts[0][1];
      add.push(Object.assign({}, s, { id: s.id + 'w', pts: s.pts.map(function (p) { var u = (p[0] - x) * o.len, v = (p[1] - y) * o.len; return [x + u * c - v * sn, y + u * sn + v * c]; }),
        len: s.len * o.len, w0: s.w0 * o.w, w1: s.w1 * o.w, phase: s.phase + 3.1, seed: s.seed + 40, row: o.map ? (o.map[s.row] != null ? o.map[s.row] : s.row) : (s.row + 3) % o.rows, wisps: 0 }));
    });
    return add;
  }
  // R17D: uodegos kovoje - tik šio kovotojo sruogų kopijoms (motion.json nekeičiamas, šaknis, judesys ir kadrų pataisos tos pačios).
  // flow 0 - tekstūra neslysta išilgai (dvi paslinktos kopijos išliedavo juodus žiedus į pilką dūmą), burn 0 - galas nedega (nepermatomas, be pūkų),
  // lick 0 - lygus kraštas; w - storis (kartais); path - nauja ramios formos linija nuo tos pačios šaknies: len ilgio, n grandžių, kryptis a[0] → a[1]
  // laipsniais (180 - atgal, 90 - žemyn) per pirmą at ilgio dalį; prie grindų floor() ją paguldo (guli ant žemės, nelenda po ja).
  // K12 (tigras): ryškūs nepermatomi juodi žiedai, pilnesnė (× 1.2). K07 (kengūra): plati raumeninga uodega (× 1.6), ilgesnė (197 → 265),
  // nuo klubo lenkiasi žemyn iki grindų ir remiasi į jas ir spiriant; smaigalys - paties piešinio (siaurėja, be pūkų)
  // R17E: len - ilgis kartais nuo šaknies (forma ta pati). K18 (gervė) - kovoje skiauterės plunksnos 7 %, diržo kaspinai 19 % trumpesni nei inventoriuje
  // (assets/K18-idle.json tuo pačiu masteliu .886, kaip plotis ir uodegos plunksnos) - grąžinamas inventoriaus ilgis
  var TAIL = {
    'K12-0': { flow: 0, burn: 0, lick: 0, w: 1.2 },
    'K07-0': { flow: 0, burn: 0, lick: 0, w: 1.6, lift: 12, path: { len: 265, n: 30, a: [145, 108], at: .65 } },
    'K18-0': { len: 1.075 }, 'K18-1': { len: 1.075 }, 'K18-2': { len: 1.075 }, 'K18-3': { len: 1.075 }, 'K18-4': { len: 1.075 },
    'K18-8': { len: 1.23 }, 'K18-9': { len: 1.23 },
    // R17G: K30 - susukta uodega (K30-7, atlaso eilutė 7: juoda, balta ir auksinė juosta). Su degančiu galu (.4) ir slystančia tekstūra už kūno likdavo tik
    // keli ploni taškeliai; kaip K12 - nepermatoma, lygiais kraštais, pilnesnė (× 1.3). Forma, šaknis ir judesys - tie patys
    'K30-7': { flow: 0, burn: 0, lick: 0, w: 1.3 },
    // R17H: K35 (kvezalis) - uodegos plunksnos (K35-8..10) kovoje degdavo ir slysdavo (burn .4, flow .04, lick .06): smaragdiniai galai išsisklaidydavo,
    // uodega atrodė trumpa. Inventoriuje (assets/K35-idle.json) tos pačios plunksnos - 0, 0, 0 (ilgis tuo pačiu masteliu .728 - jau toks pat). Kaip inventoriuje
    'K35-8': { flow: 0, burn: 0, lick: 0 }, 'K35-9': { flow: 0, burn: 0, lick: 0 }, 'K35-10': { flow: 0, burn: 0, lick: 0 }
  };
  // lift - floor() guldo 12 px aukščiau: plačios uodegos piešinys juostoje žemiau linijos, todėl be to jos apačia nusileistų žemiau pėdų
  function tail(s, o) {
    var q = Object.assign({}, s);
    ['flow', 'burn', 'lick', 'lift'].forEach(function (k) { if (o[k] != null) q[k] = o[k]; });
    if (o.w) { q.w0 = s.w0 * o.w; q.w1 = s.w1 * o.w; }
    if (o.len && Array.isArray(s.pts) && s.pts.length) { var x0 = s.pts[0][0], y0 = s.pts[0][1]; q.pts = s.pts.map(function (p) { return [x0 + (p[0] - x0) * o.len, y0 + (p[1] - y0) * o.len]; }); q.len = s.len * o.len; }
    if (o.path && Array.isArray(s.pts) && s.pts.length) {
      var P = o.path, seg = P.len / P.n, x = s.pts[0][0], y = s.pts[0][1], pts = [[x, y]];
      for (var i = 1; i <= P.n; i++) { var a = (P.a[0] + (P.a[1] - P.a[0]) * smooth(Math.min(1, (i - .5) / P.n / P.at))) * Math.PI / 180; x += seg * Math.cos(a); y += seg * Math.sin(a); pts.push([x, y]); }
      q.pts = pts; q.len = P.len;
    }
    return q;
  }
  // R17F: K22 (baku) - straublys (K22-6, gyva sruoga nuo veido) buvo visas už kūno, todėl pakeltas delnas (s0, s4, b1..b4, k) uždengdavo jo vijos galą;
  // inventoriuje vija - priešais kumštį. Ta pati sruoga piešiama dviem dalimis: šaknis (iki cut + soft) - už kūno (išlenda iš snukio), likusi (nuo cut,
  // minkštai įsiliejant per soft ilgio dalį) - priešais kūną ir delną. Grandinė ta pati (tie patys taškai, fazė ir pataisa _i), todėl dalys sutampa ir juda kartu
  // R17G: nuo .22 įsiliejimas buvo ant snukio apačios (s0 - skersinė siūlė). Dabar nuo .38 (~38 px žemiau šaknies, prieš viją): per snukio kontūrą straublys
  // eina už jo (kontūras lieka nupieštas), įsilieja po snukiu, kur abi dalys sutampa; vija (nuo ~.5) - visa priekyje
  var SPLIT = { 'K22-6': { cut: .38, soft: .1 } };
  function split(parts) {
    var add = [];
    parts.forEach(function (s) {
      var o = SPLIT[s.id]; if (!o || s.front || !Array.isArray(s.pts) || s.pts.length < 4) return;
      s.upto = Math.min(1, o.cut + o.soft);
      add.push(Object.assign({}, s, { id: s.id + 'f', front: true, cut: o.cut, soft: o.soft, upto: 0 }));
    });
    return add;
  }
  function flame(s, fl) {
    if (!fl || s.anchor !== 'head' || s.kind !== 'flame' || !Array.isArray(s.pts) || !s.pts.length) return s;
    var x = s.pts[0][0], y = s.pts[0][1];
    s.pts = s.pts.map(function (p) { return [x + (p[0] - x) * fl[0], y + (p[1] - y) * fl[0]]; });
    s.len *= fl[0]; s.w0 *= fl[1]; s.w1 *= fl[1]; s.burn = fl[2] || .52; s.drag = .00037; return s;
  }

  // Uodegos mostas (kaip K25): iš anksto suskaičiuotos eilutės, tarp jų - tiesiškai
  var BANK = new Map();
  function swing(t, k) { var lag = t - k * .62, a = .21 + .55 * smooth(k * 2.35); return a * (.84 * Math.sin(2.42 * lag - 4.1 * k + .45) + .20 * Math.sin(3.2 * lag - 6.1 * k + 2.7)) + .14 * Math.sin(5.236 * lag - 1.2 * k) * (.9 - .42 * k); }
  function row(index) { var r = BANK.get(index); if (!r) { r = new Float32Array(43); for (var j = 0; j < 43; j++) r[j] = swing(index / 30, j / 42); BANK.set(index, r); if (BANK.size > 130) BANK.delete(BANK.keys().next().value); } return r; }
  function tick(t, i, n) {
    var frame = t * 30, b = Math.floor(frame), u = (i - .5) / n * 42, l = Math.floor(u);
    var read = function (x) { var r = row(x); return r[l] + (r[l + 1] - r[l]) * (u - l); }, a = read(b);
    return a + (read(b + 1) - a) * (frame - b);
  }

  var Ink = null;
  function inkClass() {   // tas pats variklis, tik uodega mosuoja, niekas nelenda po žeme, o šaknis kiekviename kadre pataisoma
    if (Ink) return Ink; var L = window.KaratekaLiving; if (!L || !L.Strands || !L.KIND) throw Error('Strands unavailable');
    var wind = L.wind;
    Ink = class extends L.Strands {
      chain(s, t, at, power) {
        if (this.lap && this.lap[s.id]) s = this.lap[s.id];   // R17B2: sėdint diržo galai - trumpi, sulenkti ant kelių (LAP)
        // R15c: prisegta sruoga (motion.json parts[].bind = [tėvo id, vieta 0..1]) - šaknis ten, kur tą akimirką yra judančios tėvo sruogos taškas, kryptis - kaip tėvo ten
        var on = s.bind && !s.transfer ? this.bound(s, t, at, power) : null;
        var fix = !on && this.adj && s._i != null && this.adj[s._i];   // šio kadro pataisa (motion.json frames[].adjustments): visas taškas pastumiamas prieš skaičiuojant
        if (on) at = on;
        if (fix) { var at0 = at; at = function (q) { var a = at0(q); return { x: a.x + fix[0], y: a.y + fix[1], r: a.r }; }; }
        if (!s.transfer) { var pts = super.chain(s, t, at, power); if (s.kind === 'cloth' || s.anchor === 'hip' || s.anchor === 'face') this.floor(pts, s.lift); return pts; }
        var a = at(t), p = s.pts, n = p.length - 1, out = [[a.x + p[0][0], a.y + p[0][1]]], seg = s.len / n;
        for (var i = 1; i <= n; i++) {
          var k = (i - .5) / n, v = at(t - k * .54), u = at(t - k * .54 - .06), prev = out[out.length - 1];
          var ang = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]) + s.transfer * tick(t + s.phase * .44, i, n) + .18 * wind(t - .55 * k, power) * k + .00125 * clamp((v.y - u.y) / .06, 180) * k - .00036 * clamp((v.x - u.x) / .06, 280) * k;
          out.push([prev[0] + seg * Math.cos(ang), prev[1] + seg * Math.sin(ang)]);
        }
        this.floor(out, s.lift); return out;
      }
      // R15c: prisegtos sruogos šaknis. Tėvas skaičiuojamas tuo pačiu laiku ir tuo pačiu tvirtinimo tašku (su savo pataisa), todėl galas niekada neatitrūksta nuo judančios ausies.
      // Posūkis - kiek tėvo grandis toje vietoje pasisuko nuo ramios formos (galvos posūkis ir siūbavimas). Praeities taškai (atsilikimui) - kaip tvirtinimo taško, tik pastumti.
      // Tėvo nėra - null: sruoga piešiama nuo savo ramios šaknies (motion.json pts[0] - jau ant tėvo)
      bound(s, t, at, power) {
        var P = s._up;
        if (P === undefined) { var id = s.bind[0]; P = s._up = (this.list || []).find(function (q) { return q.id === id && q !== s && !q.bind; }) || null; }
        if (!P || !Array.isArray(P.pts) || P.pts.length < 2 || !Array.isArray(s.pts) || !s.pts.length) return null;
        var c = this.chain(P, t, at, power), n = c.length - 1, u = sat(+s.bind[1] || 0) * n, i = Math.min(n - 1, Math.floor(u)), f = u - i, R = P.pts;
        if (n < 1 || !R[i + 1]) return null;
        var x = c[i][0] + (c[i + 1][0] - c[i][0]) * f, y = c[i][1] + (c[i + 1][1] - c[i][1]) * f;
        var a = Math.atan2(c[i + 1][1] - c[i][1], c[i + 1][0] - c[i][0]) - Math.atan2(R[i + 1][1] - R[i][1], R[i + 1][0] - R[i][0]);
        var p = s.pts[0], cs = Math.cos(a), sn = Math.sin(a), ox = x - (p[0] * cs - p[1] * sn), oy = y - (p[0] * sn + p[1] * cs), now = at(t), dx = ox - now.x, dy = oy - now.y;
        return function (q) { if (q >= t) return { x: ox, y: oy, r: a }; var v = at(q); return { x: v.x + dx, y: v.y + dy, r: a }; };
      }
      floor(q, up) {   // R17D: up - kiek px aukščiau guldoma (TAIL lift: plati uodega guli ant grindų, ne po jomis)
        var ox = q[0][0], oy = q[0][1], dir = Math.sign(q[q.length - 1][0] - ox) || -1, lift = up || 0;
        for (var i = 1; i < q.length; i++) {
          var p = q[i], x = p[0], y = p[1], dx = x - ox, dy = y - oy, v = q[i - 1], len = Math.hypot(dx, dy), f = smooth((v[1] - FLOOR + 39 + lift) / 33);
          if (dy > 0 && f > 0) { var a = Math.atan2(dy, Math.abs(dx)); a = a * (1 - f) - f * .07; dx = dir * len * Math.cos(a); dy = len * Math.sin(a); }
          p[0] = v[0] + dx; p[1] = v[1] + dy; ox = x; oy = y;
        }
      }
      ribbon(pts, s, from, to, fade) {   // gyvi duomenys žiūri į kairę: juostos piešinys apverčiamas
        if (from == null && this.lap && this.lap[s.id]) s = this.lap[s.id];   // R17C: pagrindinė juosta - LAP pločio (K11 uodegos vija; K15 - tie patys pločiai), nuotrupos - savo
        if (from == null && (s.cut || s.upto)) {   // R17F (SPLIT): tik dalis sruogos - nuo cut (įsilieja per soft) iki upto; tekstūros vieta ta pati kaip visos
          var n = pts.length - 1, i0 = s.cut ? Math.max(0, Math.min(n - 1, Math.round(s.cut * n))) : 0, i1 = s.upto ? Math.max(i0 + 1, Math.min(n, Math.round(s.upto * n))) : n;
          var f0 = i0 / n, f1 = i1 / n, soft = s.soft || 0;
          pts = pts.slice(i0, i1 + 1); from = f0; to = f1;
          if (s.cut && soft > 0) fade = function (e) { return smooth((f1 - f0) * e / soft); };
        }
        if (from == null && this.stub) {   // R17H (STUB): tik trumpa pradžia, gale švelniai išnyksta; tekstūros vieta ta pati kaip visos sruogos
          var m2 = pts.length - 1, j1 = Math.max(1, Math.min(m2, Math.round(this.stub.upto * m2))), g1 = j1 / m2, sf = this.stub.soft;
          pts = pts.slice(0, j1 + 1); from = 0; to = g1;
          fade = function (e) { return smooth((1 - e) * g1 / sf); };
        }
        var v = super.ribbon(pts, s, from, to, fade); if (s.flipV) for (var i = 3; i < v.length; i += 5) v[i] = 1 - v[i]; return v;
      }
    };
    return Ink;
  }

  var glc = null, gl = null;
  function ensureGL() {
    if (gl && !gl.isContextLost()) return gl;
    glc = document.createElement('canvas'); glc.width = glc.height = 1;
    gl = glc.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, depth: false, stencil: false });
    if (!gl) { glc = null; throw Error('WebGL unavailable'); }
    return gl;
  }
  var url = function (base, file) { var p = String(base || './').split('?'); return p[0].replace(/\/?$/, '/') + file + (p[1] ? '?' + p[1] : ''); };
  function img(src) {
    return new Promise(function (ok, no) { var i = new Image(); i.crossOrigin = 'anonymous'; i.decoding = 'async'; i.onload = function () { ok(i); }; i.onerror = function () { no(Error('image unavailable')); }; i.src = src; });
  }
  var json = function (u, what) { return fetch(u).then(function (r) { if (!r.ok) throw Error(what + ' unavailable'); return r.json(); }); };
  var MODEL = {};
  function motion(base) {
    var u = url(base, 'motion.json'); if (MODEL[u]) return MODEL[u];
    return (MODEL[u] = json(u, 'motion').catch(function (e) { delete MODEL[u]; throw e; }));
  }
  var nap = function () { return new Promise(function (r) { setTimeout(r, 0); }); };
  // R17G: kadro sruogų pataisų kopija - motion.json adjustments būna ir masyvas, ir objektas pagal sruogos numerį (pvz. K31: {"3": [4, 0]})
  function adjCopy(q) { var a = []; if (q) Object.keys(q).forEach(function (k) { a[+k] = q[k]; }); return a; }

  /** Vienas kadras 444 × 444: kraštų šydas nuvalomas (kaip studijoje; K30 spyrio rūkas ir K29 kraštai - savo ribos), išmatuojamas tvirtai nupieštas aukštis */
  function measure(im, i, nr, n) {
    var w = im.width / 4, h = im.height / 2, out = document.createElement('canvas'); out.width = out.height = CELL;
    var haze = nr === 'K30' && n === 1, thr = haze ? 193 : 128, cut = haze ? 181 : nr === 'K29' ? 100 : 74, top = haze ? 226 : 160;
    var p = out.getContext('2d', { willReadFrequently: true }); p.drawImage(im, (i % 4) * w, Math.floor(i / 4) * h, w, h, 0, 0, CELL, CELL);
    var a = p.getImageData(0, 0, CELL, CELL), d = a.data, min = CELL, max = 0, mx = 0;
    for (var j = 3; j < d.length; j += 4) { var A = d[j]; if (A >= thr) { var y = (j / (CELL * 4)) | 0, x = (j >> 2) % CELL; if (y < min) min = y; if (y > max) max = y; if (x > mx) mx = x; }
      // K24 diržo šešėliai ir blizgesys išlieka, keičiasi tik senas melsvas dažas.
      if (nr === 'K24' && A >= cut && d[j-1] > d[j-3]+19 && d[j-2] > d[j-3]+17) {
        const value = Math.max(d[j-2],d[j-1]), shadow = d[j-3];
        d[j-3] = value * .97;
        d[j-2] = shadow + (value-shadow) * .46;
        d[j-1] = shadow + (value-shadow) * .1;
      }
      // R17A: K02 lapai ant pečių ir rankovių juostos - inventoriaus sodrumo žalia (lapuose išblukę). Tik žalsvi taškai (G aiškiai virš R ir B):
      // balta, kreminė, juoda, pilka ir mėlyna nekeičiamos; šešėliai lieka (kiekvienas kanalas tamsinamas proporcingai)
      if (nr === 'K02' && A >= cut) { var gr = d[j-2] - Math.max(d[j-3], d[j-1]); if (gr > 5) { var lw = Math.min(1, (gr - 5) / 16); d[j-3] *= 1 - .5 * lw; d[j-2] *= 1 - .28 * lw; d[j-1] *= 1 - .45 * lw; } }
      if (A < cut) d[j] = 0; else if (A < top) d[j] = Math.round(A * (A - cut) / (top - cut)); }
    p.putImageData(a, 0, 0); return { out: out, min: min, max: max, mx: mx };
  }
  function bitmap(c) { return window.createImageBitmap ? createImageBitmap(c).catch(function () { return c; }) : Promise.resolve(c); }
  /** Tik nupiešta drobės dalis (x, y, w, h) - atskiras paveikslėlis, ne ištemptas */
  function cut(c, x, y, w, h) {
    var copy = function () { var v = document.createElement('canvas'); v.width = w; v.height = h; v.getContext('2d').drawImage(c, x, y, w, h, 0, 0, w, h); return v; };
    return window.createImageBitmap ? createImageBitmap(c, x, y, w, h).catch(copy) : Promise.resolve(copy());
  }

  // ---------- R9: spyrio pradžia ir grįžimas, tas pats veidas visame spyryje. Visi taškai - scenos px (824 × 502, kaip cells()) ----------
  // RIG[nr] = [liemens x, siūlė po švarko kraštu [[x, y]…], vienos pėdos kulnas x, y, kitos pėdos x, y, tarpkojis y, pėdos posūkis iki k1, (kelis x, y, sulenkimas)]
  var RIG = {
    K06: [390, [[293, 314], [321, 311], [354, 321], [380, 334], [395, 309], [410, 334], [445, 312], [477, 310], [500, 320]], 273, 428, 515, 427, 356],
    K17: [402, [[335, 336], [350, 340], [379, 347], [401, 349], [445, 341], [480, 335]], 317, 429, 478, 436, 360, -1.18],
    K09: [396, [[336, 312], [368, 305], [400, 315], [439, 305], [450, 307]], 301, 427, 486, 436, 353, -1.1],
    K03: [395, [[329, 319], [345, 314], [397, 323], [435, 313], [449, 314]], 297, 429, 490, 437, 359, -1.13, [313, 376, -0.55]],
    K07: [382, [[325, 307], [359, 320], [390, 324], [419, 318], [433, 311]], 295, 411, 437, 415, 347, 0.52],
    K18: [398, [[328, 322], [368, 315], [406, 322], [428, 310], [467, 318]], 319, 435, 465, 434, 355, 0.66],
    K26: [391, [[330, 325], [360, 329], [398, 345], [420, 341], [451, 323]], 315, 435, 459, 435, 362, -0.25, [320, 382, -0.53]],
    K37: [396, [[340, 318], [360, 315], [404, 326], [445, 316], [455, 318]], 302, 428, 491, 436, 356, -1.18],
    K11: [395, [[344, 321], [365, 315], [406, 329], [439, 319], [455, 320]], 310, 427, 482, 436, 364, -1.13],
    K01: [392, [[275, 345], [295, 361], [314, 339], [340, 336], [383, 348], [411, 350], [432, 346], [473, 326], [479, 321]], 302, 433, 473, 432, 364, -0.27],
    K02: [393, [[299, 331], [326, 323], [348, 331], [376, 352], [398, 356], [419, 352], [457, 324], [463, 319]], 303, 417, 487, 430, 364, -0.41],
    K04: [386, [[280, 325], [313, 314], [336, 317], [377, 343], [402, 347], [428, 341], [467, 317], [473, 312]], 304, 420, 472, 430, 360, -0.35],
    K05: [388, [[334, 329], [358, 323], [386, 327], [410, 326], [437, 323], [449, 333]], 326, 428, 451, 428, 366, -0.4],
    K08: [395, [[317, 323], [337, 330], [355, 350], [391, 364], [420, 359], [430, 348], [434, 336]], 330, 403, 458, 404, 376, 0],
    K12: [381, [[302, 317], [343, 305], [375, 313], [403, 318], [429, 306], [469, 317]], 318, 428, 456, 426, 346, -0.26],
    K13: [395, [[315, 341], [341, 339], [359, 342], [404, 358], [413, 365], [449, 342], [473, 333], [479, 328]], 309, 437, 469, 435, 360, -0.37],
    K27: [389, [[317, 336], [340, 341], [375, 351], [392, 355], [395, 369], [424, 362], [455, 346], [493, 329]], 297, 437, 475, 439, 356, 0.95, [337, 368, -0.54]],
    K28: [395, [[314, 317], [338, 317], [374, 332], [404, 338], [431, 333], [464, 318], [480, 317]], 307, 426, 486, 426, 357, -0.55],
    K30: [387, [[314, 321], [336, 319], [370, 332], [393, 336], [407, 335], [440, 319], [463, 321]], 308, 425, 457, 425, 347, 0.58],
    K32: [387, [[319, 315], [344, 314], [373, 327], [393, 337], [406, 338], [437, 325], [456, 316], [471, 317]], 309, 423, 469, 423, 352, -0.22],
    K34: [388, [[276, 325], [326, 320], [377, 325], [402, 341], [425, 343], [433, 338], [453, 313]], 295, 424, 485, 434, 367, -0.4],
    K35: [394, [[308, 304], [336, 302], [371, 303], [399, 295], [414, 298], [444, 322], [465, 308], [486, 308]], 308, 420, 476, 420, 341, 0.43, [322, 361, -0.52]],
    K36: [395, [[263, 348], [296, 354], [324, 360], [354, 371], [392, 368], [425, 351], [462, 333], [487, 330]], 308, 429, 462, 427, 367, 0.71],
    K14: [391, [[306, 317], [343, 313], [362, 309], [394, 323], [420, 318], [453, 326], [492, 333]], 322, 422, 472, 422, 350, -0.87],
    K15: [394, [[280, 336], [326, 334], [345, 339], [379, 357], [405, 365], [430, 363], [473, 345], [503, 343]], 310, 427, 474, 439, 372, -0.5],
    K16: [388, [[309, 337], [341, 333], [367, 323], [392, 341], [409, 347], [437, 344], [454, 338], [478, 337]], 331, 419, 459, 431, 366, -0.45],
    K19: [380, [[283, 317], [321, 312], [356, 305], [382, 304], [405, 320], [428, 322], [446, 323], [453, 317]], 310, 432, 463, 432, 355, 0.58],
    K21: [397, [[283, 318], [339, 303], [361, 304], [389, 320], [411, 328], [431, 324], [464, 309], [489, 312]], 288, 426, 502, 426, 336, -0.82],
    K22: [391, [[313, 328], [341, 327], [363, 333], [385, 346], [408, 360], [438, 335], [454, 329], [477, 331]], 323, 427, 469, 439, 368, -0.63],
    K23: [396, [[305, 331], [341, 316], [360, 319], [391, 336], [409, 341], [429, 336], [462, 321], [485, 324]], 305, 430, 487, 430, 355, -1.3, [320, 370, -0.57]],
    K24: [397, [[262, 358], [294, 353], [314, 358], [350, 375], [377, 378], [416, 370], [452, 359], [469, 345], [493, 348], [510, 356]], 312, 432, 462, 432, 380, 0.55]
  };
  var HEEL = { K06: 22, K11: 8, K17: 9, K09: 4, K03: 3, K14: 6, K16: 6, K21: 6, K22: 6, K23: 7 };   // kiek atraminis kulnas pakyla tarpiniuose kadruose
  var JOIN = { K15: 56 };   // R17H: tarpiniuose kadruose tarpas už kulno tarp kojos ir pasisukusios pėdos užpildomas iki tiek px (breakdown; tik be kelio sąnario)
  // R17I: HEM - priekinės (atraminės) kojos dalies apatinis kairysis kraštas žemiau: [px po kulnu ties rx - 15, ties cx] (buvo -2 ir -12). Tarp įstrižo kojos
  // krašto ir nesukamos pėdos (nuo ry - 4) likdavo nenupieštas trikampis, koją pasukus jis prasiverdavo (K15 b4 - įpjova kairėje dešinės čiurnos)
  // SLEEVE - liemens dalis kairiau pirmo švarko krašto taško siekia y + tiek (buvo y - 18): K08 nuleista galinė rankovė ten krenta, o koja prasideda žemiau -
  // b3, b4 per rankovę būdavo gulsčias fono plyšys
  var HEM = { K15: [4, 8] }, SLEEVE = { K08: 6 };
  // R17J: INSTEP - nesukamos pėdos dalies viršus tarp rx - 40 ir rx - 16 prasideda tiek px žemiau (ry - 4 + tiek; kraštai nuožulnūs per 6 px).
  // K15 b2-b4: pasukus koją ten kyšodavo 2 px tamsus gulsčias kelnių krašto brūkšnys (x 435-455, y 435-436) su fono trikampiu virš jo. Pirštai - žemiau, nekeičiami
  var INSTEP = { K15: 2 };
  // R17J2: ANKLE - [sritis (scenos px), šaltinio poslinkis x, y]: K15 b4 tarp pasuktos kojos apačios ir pėdos viršaus liko fono trikampis (x 444-458, y 430-437).
  // Prieš priekinę koją ta sritis užpildoma s0 blauzdos (kelnių) audiniu iš 8 px dešiniau ir 10 px aukščiau - virš kelnių apačios krašto (y 435-436) ir toliau
  // nuo diržo galų. Koja ir pėda piešiamos ant viršaus, todėl užpilda matosi tik tarpe; apačia - ties pėdos viršumi (437), pirštai nekeičiami
  var ANKLE = { K15: [[[444, 429], [460, 429], [460, 437], [444, 437]], 8, -10] };
  // FACES[nr] = [veido sritis (iš s0), poslinkiai k1..k6 [x, y], (trinama k1..k6 sritis), (trinama k5 sritis)] - kad kiekviename spyrio kadre būtų tas pats veidas ir ragai
  var FACES = {
    // R17C: viršuje į dešinę iki 520 - s0 tolimasis ragas (horn04) neapkerpamas; žemiau 140 lieka kaip buvo (s0 atvira delno pirštai - nuo ~148)
    K04: [[[300, 75], [520, 75], [520, 126], [494, 140], [483, 146], [483, 194], [455, 196], [439, 201], [430, 205], [420, 209], [412, 207], [397, 201], [379, 186], [362, 172], [347, 166], [311, 177]],
      [[54, 3], [78, -5], [80, -5], [92, -4], [71, -3], [91, -5]],
      [[292, 70], [486, 70], [486, 147], [478, 154], [478, 182], [455, 191], [435, 191], [394, 192], [356, 160], [340, 158], [318, 171], [292, 171]]],
    // R17E: viršus platesnis (į kairę iki 240, aukštyn iki 10, virš 140 - iki 482) - s0 nauji atgal nušluoti ragai (DEER17) nenukerpami; žemiau - kaip buvo
    K17: [[[240, 10], [482, 10], [482, 140], [457, 140], [457, 213], [321, 213], [321, 162], [240, 162]],
      [[49, -4], [67, -7], [83, -7], [89, -7], [72, -6], [84, -7]]],
    K24: [[[267, 65], [461, 65], [461, 201], [417, 201], [411, 191], [408, 194], [406, 202], [405, 213], [400, 209], [395, 204], [380, 200], [366, 192], [350, 188], [324, 183], [267, 183]],
      [[55, -7], [71, -9], [87, -11], [81, -11], [64, -11], [78, -11]],
      [[327, 97], [461, 97], [461, 201], [415, 201], [415, 190], [390, 188], [350, 184], [327, 186]]],
    K32: [[[318, 90], [465, 90], [465, 202], [421, 202], [415, 204], [407, 216], [398, 212], [386, 202], [370, 193], [360, 198], [340, 199], [318, 198]],
      [[55, -2], [67, -4], [86, -3], [87, -4], [65, -3], [84, -6]],
      [[310, 90], [465, 90], [465, 202], [426, 202], [419, 197], [403, 212], [386, 201], [370, 191], [358, 197], [340, 198], [310, 198]]],
    K06: [[[325, 92], [448, 92], [448, 186], [401, 186], [401, 182], [325, 182]],
      [[109, -5], [153, -10], [152, -19], [150, -18], [140, -12], [147, -11]]],
    K09: [[[325, 93], [455, 93], [455, 193], [422, 193], [422, 188], [325, 188]],
      [[64, -3], [87, -8], [104, -17], [122, -10], [102, -4], [121, -5]]],
    K03: [[[340, 96], [463, 96], [463, 203], [419, 203], [419, 196], [375, 196], [361, 195], [340, 195]],
      [[88, 3], [101, 0], [107, -2], [109, -5], [82, -7], [114, -3]]],
    K07: [[[275, 74], [434, 74], [434, 188], [397, 188], [397, 183], [361, 183], [348, 180], [275, 180]],
      [[48, 5], [73, 3], [89, 3], [92, 1], [97, 4], [102, 3]]],
    K18: [[[330, 70], [472, 70], [472, 170], [455, 170], [455, 164], [432, 164], [410, 151], [330, 151]],
      [[53, 1], [78, 2], [94, 0], [112, -5], [115, 1], [103, 1]]],
    K29: [[[275, 168], [458, 168], [458, 274], [434, 274], [424, 278], [417, 278], [403, 274], [396, 269], [383, 268], [371, 267], [362, 271], [348, 278], [341, 284], [275, 284]],
      [[-3, 5], [-5, 5], [-3, 5], [-10, 5], [-43, 9], [-10, 5]],
      [[272, 160], [458, 160], [458, 273], [439, 280], [421, 280], [405, 273], [397, 266], [383, 265], [368, 265], [358, 271], [343, 278], [332, 286], [272, 286]],
      [[268, 160], [458, 160], [458, 262], [447, 270], [405, 265], [387, 263], [368, 265], [353, 274], [340, 284], [327, 296], [268, 296]]],
    K26: [[[314, 109], [478, 109], [478, 222], [473, 227], [437, 227], [403, 217], [314, 217]],
      [[59, -2], [71, -3], [77, -4], [82, -3], [62, 1], [77, -3]]],
    K11: [[[325, 94], [471, 94], [471, 191], [439, 191], [426, 188], [325, 188]],
      [[55, -1], [85, -2], [88, -10], [88, -10], [79, -5], [97, -6]]],
    K21: [[[331, 80], [462, 80], [462, 175], [419, 175], [411, 169], [331, 169]],
      [[63, -6], [81, -9], [108, -8], [133, -13], [142, -12], [141, -14]]],
    K23: [[[330, 92], [471, 92], [471, 191], [433, 191], [415, 190], [379, 184], [330, 184]],
      [[55, 13], [81, 10], [97, 9], [95, 8], [84, 14], [100, 6]]],
    K27: [[[313, 73], [462, 73], [462, 184], [433, 184], [424, 178], [313, 178]],
      [[39, 6], [59, 5], [79, 6], [86, 5], [74, 4], [87, 5]]],
    K37: [[[293, 91], [460, 91], [460, 177], [449, 185], [449, 197], [414, 197], [403, 194], [293, 194]],
      [[60, 9], [89, 8], [114, 7], [114, 4], [103, 6], [111, 4]]],
    K01: [[[313, 85], [476, 85], [476, 190], [430, 190], [416, 197], [395, 182], [368, 169], [351, 166], [337, 171], [313, 169]],
      [[52, -7], [77, -10], [87, -10], [90, -10], [86, 1], [87, -11]],
      [[307, 85], [478, 85], [478, 176], [470, 197], [441, 198], [432, 195], [420, 192], [389, 179], [365, 165], [351, 161], [333, 166], [307, 167]]],
    K02: [[[325, 100], [468, 100], [468, 211], [424, 210], [412, 216], [381, 203], [355, 190], [349, 184], [345, 174], [325, 170]],
      [[48, -4], [80, -8], [93, -8], [100, -9], [86, -11], [98, -10]],
      [[318, 100], [469, 100], [469, 208], [428, 207], [412, 211], [380, 200], [355, 184], [350, 179], [345, 172], [318, 167]]],
    K08: [[[331, 160], [470, 160], [470, 239], [331, 239]],
      [[39, -5], [52, -11], [76, -15], [78, -10], [74, -8], [83, -9]]],
    K13: [[[330, 84], [466, 84], [466, 208], [439, 209], [428, 205], [420, 205], [384, 198], [330, 198]],
      [[46, -8], [66, -9], [82, -9], [77, -17], [50, -9], [64, -10]]],
    K20: [[[330, 92], [475, 92], [475, 199], [434, 199], [421, 198], [330, 198]],
      [[39, 2], [77, 0], [90, 1], [111, 1], [108, 3], [106, 2]]],
    K30: [[[328, 88], [468, 88], [468, 201], [430, 201], [416, 197], [328, 197]],
      [[29, -6], [49, -12], [61, -11], [69, -11], [51, -3], [78, -11]]],
    K19: [[[342, 83], [447, 83], [447, 184], [408, 184], [398, 177], [388, 163], [374, 160], [342, 163]],
      [[45, -2], [67, -10], [76, -10], [79, -9], [40, -4], [78, -7]],
      [[339, 83], [447, 83], [447, 180], [411, 180], [397, 168], [379, 158], [374, 158], [372, 173], [339, 173]]],
    K05: [[[287, 134], [450, 134], [450, 249], [425, 247], [405, 245], [388, 238], [367, 240], [349, 245], [336, 248], [287, 248]],
      [[44, -11], [53, -15], [72, -19], [71, -22], [61, -14], [71, -18]],
      [[279, 115], [451, 115], [451, 245], [426, 250], [413, 246], [406, 243], [390, 234], [366, 236], [348, 242], [330, 249], [279, 249]]],
    K16: [[[329, 118], [449, 118], [449, 221], [420, 220], [409, 221], [402, 226], [388, 221], [366, 210], [329, 212]],
      [[46, 11], [60, 10], [73, 10], [72, 6], [57, 8], [66, 5]],
      [[319, 112], [449, 112], [449, 220], [420, 220], [409, 219], [397, 222], [383, 216], [365, 209], [319, 209]]],
    K14: [[[320, 96], [476, 96], [476, 198], [468, 198], [468, 202], [450, 202], [450, 198], [436, 198], [436, 193], [357, 193], [357, 192], [320, 192]],
      [[39, 1], [61, -3], [76, -6], [82, -2], [52, 8], [77, 0]]],
    K15: [[[350, 104], [470, 104], [470, 173], [350, 173]],
      [[65, 2], [76, -3], [94, -5], [77, -5], [45, -1], [84, -5]]],
    K28: [[[308, 82], [478, 82], [478, 193], [440, 193], [440, 192], [437, 192], [437, 189], [420, 185], [386, 181], [367, 182], [351, 188], [345, 188], [341, 183], [308, 183]],
      [[54, 1], [67, -1], [78, -3], [81, -3], [66, 0], [69, -5]]],
    K35: [[[330, 70], [470, 70], [470, 166], [428, 166], [428, 163], [330, 163]],
      [[59, -3], [84, -3], [87, -5], [95, -6], [99, -6], [99, -6]]],
    K36: [[[328, 58], [559, 58], [559, 157], [470, 157], [460, 178], [429, 179], [418, 185], [406, 202], [382, 197], [355, 182], [351, 172], [353, 159], [328, 159]],
      [[35, -3], [48, -8], [70, -16], [89, -13], [94, -9], [87, -15]],
      [[328, 58], [559, 58], [559, 157], [470, 157], [460, 180], [430, 180], [422, 180], [417, 183], [406, 200], [382, 195], [357, 180], [355, 172], [355, 159], [328, 159]]]
  };
  // R11: K12 (tigras) - visi šeši spyrio veidai iš s0 su visu žandikauliu. Apačia - balti kailio plaukai tiesiai po žandikauliu (ne kimono kraštas ir ne dryžiai),
  // dešinė - iki x 453 (kumščiai lieka savi); kadro galva nutrinama 2 px aukščiau - ties kaklu lieka 2 px persidengimas. l1 - iš k1. Atskiras įrašas: pašalinus grįžta ankstesnis
  // Trinama sritis - ta pati 2 px aukščiau, tik po smakru (x 411-448) - iki y 186: ten ore nelieka senojo žandikaulio brūkšnio
  FACES.K12 = [[[330, 100], [453, 100], [453, 183], [448, 183], [409, 183], [404, 191], [393, 188], [380, 183], [367, 180], [354, 177], [338, 177], [330, 177]],
    [[29, 4], [57, 4], [90, 4], [79, 3], [54, 11], [79, 3]],
    [[330, 98], [453, 98], [453, 181], [448, 181], [448, 186], [411, 186], [411, 181], [409, 181], [404, 189], [393, 186], [380, 181], [367, 178], [354, 175], [338, 175], [330, 175]]];
  var K26_K5 = [[314, 109], [472, 109], [472, 227], [437, 227], [403, 217], [314, 217]];   // K26 k5 - siauresnė veido sritis, delnas lieka matomas
  function shape(g, pts) { g.beginPath(); for (var i = 0; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); }
  /** Tarpinis kadras tarp s0 (a) ir k1 (b), u = 0..1: kojos po švarko kraštu sukamos kaip standžios dalys, atraminis kulnas ir pirštai vietoje, liemuo pasislenka (dx, dy).
      src - s0 arba K06 sulenktos kojos kadras k1 scenoje (824 × 502), g - išvalyta scenos drobė. Grąžina [dx, dy] - liemens poslinkį */
  function breakdown(id, a, b, u, src, g, lifted) {
    var rig = RIG[id], cx = rig[0], seam = rig[1], lx = rig[2], ly = rig[3], rx = rig[4], ry = rig[5], crotch = rig[6], tilt = rig[7], knee = rig[8];
    var dx = Math.round((b.belt[0] - a.belt[0]) * u), dy = Math.round((b.belt[1] - a.belt[1]) * u - 4 * Math.sin(Math.PI * u));
    var y = seam[0][1], last = seam[seam.length - 1], end = last[1];
    var part = function (pts, ox, oy, r, px, py) { g.save(); g.translate(px, py); g.rotate(r); g.translate(-ox, -oy); shape(g, pts); g.clip(); g.drawImage(src, 0, 0); g.restore(); };
    var hipX = cx + 19, hipY = Math.min(crotch - 18, y + 13);
    var r = (id === 'K08' ? .38 : 1) * (Math.atan2(hipY + dy - ry, hipX + dx - rx) - Math.atan2(hipY - ry, hipX - rx));
    var heelY = ly - Math.round((id === 'K07' ? 27 : id === 'K08' ? 6 : 20) * u + (HEEL[id] || 0) * Math.sin(Math.PI * u)), heelX = lx + dx + Math.round((cx - lx) * .105 * u);
    var l = Math.atan2(hipY + dy - heelY, cx - 18 + dx - heelX) - Math.atan2(hipY - ly, cx - 18 - lx), turn = l;
    if (id === 'K06') {
      // Paskutinėje perkėlimo pozoje sulenktas kelis eina pirma pėdos.
      // Sulenkta koja imama iš k1. Atraminę pėdą ir galvos sruogas paliekame jų vietose.
      if (lifted) {
        part([[476,288],[573,282],[610,403],[537,430],[506,433],[503,401],[500,387],[512,369],[511,350],[502,328]],524,427,-.16,524,427);
        part([[506,426],[521,421],[542,427],[583,449],[580,470],[482,470]],0,0,0,0,0);
        part([[306,297],[475,295],[503,333],[501,366],[480,396],[446,409],[440,464],[308,474]],462,300,.065,439,298);
        part([[210,0],[763,0],[763,310],[551,310],[511,302],[461,307],[434,312],[210,310]],0,0,0,-23,-2);
        return [-23,-2];
      }
      var swing = -.05 * u, hip = cx - 23;
      var jointX = hip + dx + (lx - hip) * Math.cos(swing) - (ly - hipY) * Math.sin(swing);
      var jointY = hipY + dy + (ly - hipY) * Math.cos(swing) + (lx - hip) * Math.sin(swing);
      part([[70,y-2],[cx+6,y-19],[cx+4,crotch],[352,414],[308,413],[lx+9,ly+4],[lx-10,ly],[224,405],[70,404]], hip, hipY, swing, hip + dx, hipY + dy);
      part([[220,423],[lx-9,ly-4],[lx+8,ly-3],[lx+17,ly+13],[300,476],[212,476]], lx, ly, -.39*u, jointX, jointY);
    } else if (knee) {
      var kx = knee[0], ky = knee[1], hx = cx - 26, hy = a.belt[1] + 24, t = knee[2] * u * u * 1.22;
      var nx = hx + dx + Math.cos(t) * (kx - hx) - Math.sin(t) * (ky - hy), ny = hy + dy + Math.sin(t) * (kx - hx) + Math.cos(t) * (ky - hy);
      var sh = Math.atan2(ny - heelY, nx - heelX) - Math.atan2(ky - ly, kx - lx);
      turn += .5 * (sh - l);
      part([[70, y - 2], [cx + 6, y - 19], [cx + 4, crotch], [kx + 28, ky + 6], [kx + 16, ky + 14], [kx - 16, ky + 12], [kx - 40, ky - 1], [70, ky - 6]], hx, hy, t, hx + dx, hy + dy);
      part([[70, ky + 7], [kx - 26, ky + 1], [kx - 11, ky - 9], [kx + 9, ky - 10], [kx + 25, ky - 3], [kx + 24, ky + 12], [lx + 11, ly - 3], [lx, ly + 7], [lx - 11, ly - 3], [70, ly - 12]], lx, ly, sh, heelX, heelY);
    } else {
      // R17H: JOIN - pėda pasisuka labiau nei koja (tilt), todėl už kulno tarp kojos apačios ir pėdos viršaus atsiveria trikampis (iki R17H K15 b2-b4 - įpjova
      // prie čiurnos). Pirma, po koja ir pėda, nupiešiamas tik tas trikampis (su keliais px užlaidos į abi puses) pėdos posūkiu - jame ta pati originali blauzda;
      // koja, pėda ir visa kita - kaip buvo
      var dl = turn + (tilt || 0) * u - l;
      if (JOIN[id] && dl < -.01) {
        var jc = Math.cos(-dl), js = Math.sin(-dl), jd = JOIN[id], jr = function (x, z) { return [lx + x * jc - z * js, ly + x * js + z * jc]; };   // kojos kampu → pėdos piešinio taškas
        part([jr(4, -6), jr(-jd, -6), [lx - jd, ly + 2], [lx + 4, ly + 2]], lx, ly, turn + (tilt || 0) * u, heelX, heelY);
      }
      part([[70, y - 2], [cx + 6, y - 19], [cx + 4, crotch], [cx, ly], [lx + 10, ly], [lx, ly + 7], [lx - 10, ly], [70, ly]], lx, ly, l, heelX, heelY);
    }
    if (id !== 'K06') part([[70, ly - 3], [cx, ly - 3], [cx, 488], [70, 488]], lx, ly, turn + (tilt || 0) * u, heelX, heelY);
    if (id === 'K24') {
      // Svorį perkeliant kelis seka klubą. Po juo blauzda lieka sujungta su čiurna.
      var leg = [[391,348],[418,341],[448,335],[467,327],[483,328],[519,338],[515,362],[503,374],[496,382],[493,391],[488,398],[479,404],[465,406],[455,405],[439,406],[426,398],[421,390],[410,383],[393,374]];
      part([[418,352],[469,358],[496,377],[493,389],[489,398],[485,406],[480,423],[476,431],[465,437],[444,434],[436,415],[420,379]],rx,ry,.62*u,rx,ry);
      part([[439,374],[486,373],[485,392],[480,405],[473,417],[461,420],[446,409]],469,416,.58*u,469+dx*.53,416+dy*.56);
      part(leg,432,355,0,432+dx,355+dy-1);
    } else {
      var hem = HEM[id] || [-2, -12], ak = ANKLE[id];
      if (ak) part(ak[0].map(function (q) { return [q[0] + ak[1], q[1] + ak[2]]; }), 0, 0, 0, -ak[1], -ak[2]);   // R17J2: tarpo užpilda (taškas x, y ← šaltinio x + ak[1], y + ak[2])
      part([[cx - 7, y - 14],[608, end - 19],[680, ry - 8],[rx + 15, ry - 2],[rx, ry + 5],[rx - 15, ry + hem[0]],[cx, ry + hem[1]],[cx - 4, crotch]], rx, ry, r, rx, ry);
    }
    if (id === 'K06') {
      part([[506,430],[513,426],[520,423],[529,425],[542,433],[588,434],[588,470],[475,470],[493,442]],0,0,0,0,0);
    } else {
      var nd = INSTEP[id] || 0;
      part(nd ? [[cx, ry - 4], [rx - 46, ry - 4], [rx - 40, ry - 4 + nd], [rx - 16, ry - 4 + nd], [rx - 10, ry - 4], [610, ry - 4], [610, 492], [cx, 492]]
        : [[cx, ry - 4], [610, ry - 4], [610, 492], [cx, 492]], 0, 0, 0, 0, 0);
    }
    var low = SLEEVE[id] != null ? y + SLEEVE[id] : y - 18;
    part([[0, 0], [0, low], [seam[0][0] - 1, low]].concat(seam, [[last[0] + 1, end - 18], [825, end - 18], [825, 0]]), 0, 0, 0, dx, dy);
    return [dx, dy];
  }
  /** Spyrio kadre j (k1..k6) veidas - iš s0 (src), pastumtas per poslinkį; po juo kadro galva nutrinama. dst - kadras scenoje, g - išvalyta scenos drobė. Grąžina poslinkį arba null */
  // R17J: SEAM - K06 k1..k6 po žandikauliu buvo staigi gulsčia kaklo riba (veido srities apačia, s0 y 182). Kaklo stulpeliuose (s0 x 366-401) apatiniai 10 px
  // nebetrinami - lieka paties kadro kaklas, o s0 kaklas per juos švelniai išnyksta (1 → 0) į jį. Veidas, antenos, rankos ir kita srities dalis - kaip buvo
  var SEAM = { K06: { top: [[325, 92], [448, 92], [448, 186], [401, 186], [401, 172], [366, 172], [366, 182], [325, 182]], band: [[366, 172], [401, 172], [401, 182], [366, 182]], from: 172, to: 182 } };
  function lockFace(id, j, src, dst, g) {
    var rec = FACES[id]; if (!rec || !/^k[1-6]$/.test(j)) return null;
    var s = rec[0], erase = rec[2], o = rec[1][+j.slice(1) - 1];
    if (j === 'k5') { if (rec[3]) erase = rec[3]; if (id === 'K26') s = K26_K5; }
    if (!o) return null;
    var sm = !erase && SEAM[id] || null; if (sm) s = sm.top;
    g.save(); g.drawImage(dst, 0, 0); g.translate(o[0], o[1]);
    g.save(); if (!erase) g.translate(0, -2); shape(g, erase || s); g.clip(); g.clearRect(0, 0, W, H); g.restore();
    g.save(); shape(g, s); g.clip(); g.drawImage(src, 0, 0); g.restore();
    if (sm) {
      try {   // nepavykus - kadro kaklas lieka po s0 veidu, be perėjimo
        var t = document.createElement('canvas'); t.width = W; t.height = H;
        var tg = t.getContext('2d'); tg.translate(o[0], o[1]); shape(tg, sm.band); tg.clip(); tg.drawImage(src, 0, 0);
        tg.setTransform(1, 0, 0, 1, 0, 0); tg.globalCompositeOperation = 'destination-in';
        var fade = tg.createLinearGradient(0, sm.from + o[1], 0, sm.to + o[1]); fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(1, 'rgba(0,0,0,0)');
        tg.fillStyle = fade; tg.fillRect(0, 0, W, H);
        g.drawImage(t, -o[0], -o[1]);
        t.width = t.height = 1;
      } catch (e) { /* kaip aprašyta */ }
    }
    g.restore();
    return o;
  }
  // R9.1: kelio pakėlimas l1 (iš k1). LIFT[nr] = [šlaunies viršus x, y, kelis x, y, atraminė pėda x, y, švarko kraštas [[x, y]…], liemens dx, dy, šlaunies posūkis, blauzdos posūkis]
  var LIFT = {
    K06: [467, 314, 460, 360, 529, 431, [[428, 324], [445, 304], [490, 313], [499, 299], [531, 314], [545, 312]], 22, -9, -0.6, 0.19],
    K17: [432, 336, 429, 375, 483, 431, [[389, 339], [410, 326], [445, 337], [463, 340], [502, 337]], 10, -6, -0.54, 0.18],
    K07: [398, 319, 396, 368, 453, 409, [[351, 319], [375, 316], [405, 320], [430, 317], [464, 308], [470, 312]], 13, -7, -0.54, 0.18],
    K09: [436, 315, 441, 362, 489, 430, [[403, 317], [438, 305], [466, 308], [502, 311], [516, 316]], 12, -5, -0.51, 0.18],
    K12: [398, 313, 394, 371, 457, 424, [[363, 323], [399, 309], [432, 304], [465, 317]], 13, -6, -0.48, 0.16],
    K08: [419, 338, 391, 379, 469, 414, [[347, 371], [392, 355], [421, 347], [459, 352], [502, 350]], 10, -7, -0.18, 0.36]
  };
  // R9.1: grįžtant k6 → k3 → k2 (k3 ties .701) - šiems kovotojams tai artimesnis tiltas (palyginta kadrų siluetais)
  var RET3 = { K02: 1, K03: 1, K06: 1, K07: 1, K08: 1, K09: 1, K11: 1, K14: 1, K15: 1, K17: 1, K18: 1, K19: 1, K21: 1, K23: 1, K26: 1, K27: 1, K30: 1, K34: 1, K35: 1, K36: 1 };
  /** l1 iš k1 scenoje (src): atraminė koja pasisuka apie pėdą, spiriančios šlaunis ir blauzda pakyla, liemuo pasislenka. g - išvalyta scenos drobė. Grąžina [dx, dy] */
  function chamber(id, src, g) {
    var L = LIFT[id], x = L[0], y = L[1], kx = L[2], ky = L[3], ax = L[4], ay = L[5], edge = L[6], dx = L[7], dy = L[8], a = L[9], b = L[10], last = edge[edge.length - 1];
    var draw = function (pts, cx, cy, r, nx, ny) { g.save(); g.translate(nx, ny); g.rotate(r); g.translate(-cx, -cy); shape(g, pts); g.clip(); g.drawImage(src, 0, 0); g.restore(); };
    var swing = Math.atan2(y + dy - ay, x + dx - ax) - Math.atan2(y - ay, x - ax);
    var nx = x + dx + (kx - x) * Math.cos(a) - (ky - y) * Math.sin(a), ny = y + dy + (kx - x) * Math.sin(a) + (ky - y) * Math.cos(a);
    // atraminė pėda vietoje, šlaunis pasisuka
    var trim = { K06: [-18, -16], K07: [-4, -16], K17: [-3, -16] }[id] || [-17, -19];
    draw([[x + 14, y + trim[1]], [702, y + trim[1]], [702, ay + 4], [ax + 12, ay + 7], [ax - 11, ay + 7], [x - 11, ay + 4], [x + 23, y + 39]], ax, ay, swing, ax, ay + ({ K17: -6, K07: -6, K06: -3 }[id] || 0));
    draw([[x - 6, ay - 4], [700, ay - 4], [700, 490], [x - 6, 490]], 0, 0, 0, 0, 0);
    // spiriančios kojos blauzda ir šlaunis
    draw([[100, ky - 8], [kx - 14, ky - 18], [kx + 14, ky - 18], [kx + 24, ky - 2], [kx + 11, ky + 47], [kx + 4, 491], [100, 491]], kx, ky, b, nx, ny);
    if (id === 'K07' || id === 'K17') draw([[x - 47, y + 7], [x + 10, y + 6], [x + 7, y + 24], [x - 29, y + 26]], x, y, 0, x + dx + 2, y + dy - 12);
    draw([[x - 55, y + trim[0] + 9], [x - 24, y + trim[0]], [x + 29, y + trim[0]], [x + 22, y + 33], [kx + 20, ky + 6], [kx + 6, ky + 19], [kx - 16, ky + 15], [kx - 41, ky + 2], [190, ky]], x, y, a, x + dx, y + dy);
    draw([[0, 0], [0, y - 18], [edge[0][0] - 2, y - 18]].concat(edge, [[last[0] + 3, y - 17], [824, y - 17], [824, 0]]), 0, 0, 0, dx, dy);
    return [dx, dy];
  }

  /** 24 kadrai scenoje: smūgio ir spyrio - priekinė (atraminė) pėda vietoje, sėdintys - per vidurį, visi ant žemės. Tvirtinimo taškai - iš motion.json (frames) */
  // K06: petys, pirmasis sąnarys, antrasis sąnarys, ašmenų galas.
  // Kiekvienoje pozoje po dvi baltas grandis ir žalią geležtę, kaip inventoriuje.
  // Kaklas, juosmens vidurys, kelnių kraštas bei taškai nuo peties link ašmenų.
  const mantisStrike=[
   [211,156,218,241, 'M87 244 L163 244 L192 237 L243 238 L280 244 H358', [181,183,161,219,140,159,71,249], [242,182,278,217,308,148,375,242]],
   [189,159,188,244, 'M80 239 L145 237 L162 240 L217 242 L243 249 H326', [157,187,133,218,119,164,50,253], [214,184,244,217,271,158,337,247]],
   [192,160,197,241, 'M111 241 L165 240 L222 239 L288 244 H350', [160,187,135,210,131,157,72,245], [221,186,253,195,299,158,389,194]],
   [208,162,200,242, '', [179,180,146,209,127,162,67,245], [202,184,252,174,303,179,401,172]],
   [194,162,199,244, 'M100 257 L173 246 H228 L297 244 H333', [164,188,145,219,140,163,225,199], [225,185,252,215,295,172,271,258]],
   [193,161,195,244, 'M97 242 L173 238 L222 240 L294 242 H336', [164,188,143,214,159,142,250,195], [222,185,257,209,274,144,228,229]],
   [184,161,196,243, 'M113 245 L169 238 L223 240 H336', [155,187,134,215,146,140,250,167], [214,186,247,205,269,133,223,222]],
   [162,164,208,239, 'M54 240 L132 240 L171 236 L232 230 H389', [147,194,108,236,63,218,8,296], [206,180,246,197,290,173,365,221]]
  ];
  const mantisKick=[
   null,
   [221,140,218,221, 'M116 226 L193 217 L246 219 L304 227 H380', [194,164,172,203,149,147,76,237], [248,162,284,197,311,132,378,230]],
   [224,138,220,221, 'M112 224 L195 218 L246 219 L279 224 H368', [197,163,169,196,144,139,70,227], [250,162,285,188,309,128,379,216]],
   [220,130,227,204, 'M112 210 L204 206 L235 197 L256 184 L324 180 L367 111', [196,154,168,193,142,136,68,227], [246,152,281,185,311,123,378,205]],
   [185,132,195,211, 'M91 216 L168 215 L213 207 L243 179 L334 171 L369 114', [161,159,135,194,107,137,37,220], [213,153,242,180,278,126,351,185]],
   [138,134,166,213, 'M44 218 L142 216 L179 202 L207 178 L262 139 L284 111', [121,162,99,199,65,154,10,233], [173,150,199,183,227,128,290,173]],
   [157,132,169,211, 'M64 218 L151 213 L190 203 L229 177 L278 153 L300 110', [135,157,113,193,83,140,17,224], [187,152,210,182,242,128,304,189]]
  ];
  function mantis(t,n,i,cold,strike){
    const pose=(n?mantisKick:mantisStrike)[i];
    if(!pose)return;
    const [neck,top,belt,bottom,hem,left,right]=pose;
    const clip=(s)=>t.clip(new Path2D(s));
    const erase=(s)=>{t.save();clip(s);t.clearRect(0,0,444,444);t.restore()};
    // Imame tik pirmą ramybės kadrą, o ne gretimas atlaso pozas.
    const backdrop=(s)=>{t.save();clip(s);t.drawImage(cold,0,0,444,444,0,0,444,444);t.restore()};
    // Ištiesto smūgio priekyje atsiduria priešinga ranka, matyti pasukta originali liemenė.
    const over=!n&&i===3;
    if(over){
      erase('M90 140 H166 L165 167 L174 168 Q169 200 173 226 H90Z');
      erase('M224 166 H425 V212 H233 L227 190 H224Z');
    }else{
      const b=!n&&i===7, raised=!n&&(i===6||i===5);
      erase(hem+' L396 80 L'+(neck+52)+' 93 L'+(neck+52)+' '+top+' L'+(neck-21)+' '+top+' L'+(neck-66)+' 168 L28 168 V228 Z');
      if(raised){
        // Dviejuose blokuose senieji ašmenys kirto akis. Tas pats neuždengtas veidas iš s4.
        const offset=i===5?0:-9;
        erase('M95 80 H312 V161 H95Z');
        t.save();t.translate(offset,0);clip('M117 84 H269 V162 H125Z');
        t.drawImage(strike,0,444,444,444,0,0,444,444);t.restore();
      }
      if(!n&&(b||i===1)){
        // Ties juosmeniu anksčiau buvusią geležtę pakeičia stovėsenos klostė.
        erase(b?'M76 220 L126 222 L250 228 L395 300 H77Z':'M67 205 L124 209 L230 243 L246 265 L148 277 H77Z');
        t.clearRect(0,249,444,195);
        t.save();t.translate(b?-9:-16,0);
        clip('M70 248 L176 245 L194 243 L219 239 L255 244 L308 248 H440 V444 H0 V250Z');
        t.drawImage(strike,0,0,444,444,0,0,444,444);t.restore();
        if(b) erase('M263 178 H396 V248 H308Z');
      }
      t.save();
      // Vienas kimono piešinys nuo kaklo iki to paties kadro diržo.
      const length=Math.hypot(bottom-top,belt-neck);
      t.translate(neck,top);t.rotate(Math.atan2(neck-belt,bottom-top));t.scale(1,length/85);t.translate(-206,-150);
      backdrop('M166 177 L183 160 L195 145 H220 L242 164 Q237 184 232 202 L229 229 L232 249 L171 249 L176 229 L175 203Z');
      t.restore();
    }
    // R17B: kiekviena ranka - atskirame sluoksnyje, vienas kontūras nuo peties iki ašmenų galo (be diskų, briaunų ir pjūvių).
    // Tolimoji ranka visa - už kūno (destination-over); artimoji - priekyje, tik jos šaknis (iki ~24 px nuo peties) pakišta po liemene,
    // kaip inventoriuje, kad liktų nupieštas petys. Blokuose (s5, s6) abi priekyje; ištiestame smūgyje (s3) rankos sukeistos, ištiesta - visa priekyje
    const back=over?left:right, front=over?right:left, both=!n&&(i===5||i===6);
    // R17H: tuck - šaknies spindulys (true - 24 px). s3 ištiesta ranka - tik 16 px: lieka priekyje, bet peties diskas su tušo žiedu (kietas apskritas
    // kraštas ant švarko peties) - po švarku, ranka išnyra iš jo švelniai
    const put=(arm,seed,ahead,tuck)=>{const v=mantisArm(arm,seed),R=tuck===true?24:tuck;
      if(!ahead||tuck){t.save();t.globalCompositeOperation='destination-over';t.drawImage(v,0,0);t.restore();}
      if(!ahead)return;
      if(tuck){const g=v.getContext('2d'),r=g.createRadialGradient(arm[0],arm[1],0,arm[0],arm[1],R);
        r.addColorStop(0,'#000');r.addColorStop(.7,'#000');r.addColorStop(1,'rgba(0,0,0,0)');
        g.globalCompositeOperation='destination-out';g.fillStyle=r;g.fillRect(arm[0]-R,arm[1]-R,2*R,2*R);}
      t.drawImage(v,0,0);};
    put(back,n*8+i,both,true);put(front,n*8+i+100,true,over?16:true);
  }
  // R17B: K06 ranka iš 4 taškų [petys, 1 sąnarys, 2 sąnarys (riešas), ašmenų galas] 444 px kadre - vienas kontūras visai rankai (be diskų ir siūlių).
  // R17B2 - kaip piešta (moth-idle, c3): koto plotis natūraliai kinta (žastas siaurėja į alkūnę, dilbis storėja į riešą), kraštas - netolygus tušas
  // (šešėlio pusėje storesnis), apačioje - tušo lieja (pusšešėlis, ties sąnariais silpnesnis) su keliais kryptiniais teptuko brūkšniais, viršuje - ilgas
  // šviesus atšvaitas, raukšlelė tik giliame sulenkime. Geležtė - inventoriaus siaurėjimas 18/14/10/5/3 ties 15/30/50/70/85 %, sodresnė alyvuogių
  // žalia, tamsėja į galą; šaknyje per ~11 px pereina iš koto. Šviesa iš viršaus kairės. Atsitiktinumas pastovus (sėkla - poza), piešiama tik įkeliant
  function mantisArm([x,y,a,b,j,k,tx,ty],seed){
    const make=()=>{const c=document.createElement('canvas');c.width=c.height=444;return c;};
    const v=make(),g=v.getContext('2d'),INK='#232124';
    let s=seed*9301+49297;const rnd=()=>(s=(s*9301+49297)%233280)/233280;
    // geležtė 6 % ilgesnė už pozos tašką - tiek, kiek siekė v2.33 nupiešta (atlaso) geležtė
    const D=Math.hypot(tx-j,ty-k)||1,ux=(tx-j)/D,uy=(ty-k)/D,L=D*1.06,sg=(.48*uy-.88*ux)>0?1:-1,nx=-uy*sg,ny=ux*sg;   // +n - šviesioji pusė
    const prof=[[0,16],[.15,18],[.3,14],[.5,10],[.7,5],[.85,3],[1,.6]];
    const edge=(q,R)=>R.map(([f,w])=>{const bow=Math.sin(Math.PI*Math.min(1,f))*1.2;return[j+ux*L*f+nx*(q*w/2+bow),k+uy*L*f+ny*(q*w/2+bow)];});
    const up=edge(1,prof),lo=edge(-1,prof).reverse();
    // geležtės kontūras plonėja į smaigalį (1,6 px šaknyje -> ~0,6 px gale), kad aštrus galas liktų žalias
    const rim=prof.map(([f,w])=>[f,w+3.2*(1-.65*f)]).concat([[1.02,0]]),iup=edge(1,rim),ilo=edge(-1,rim).reverse();
    const curve=(c,R,first)=>{if(first)c.moveTo(R[0][0],R[0][1]);else c.lineTo(R[0][0],R[0][1]);
      for(let q=1;q<R.length-1;q++)c.quadraticCurveTo(R[q][0],R[q][1],(R[q][0]+R[q+1][0])/2,(R[q][1]+R[q+1][1])/2);
      c.lineTo(R[R.length-1][0],R[R.length-1][1]);};
    // kotas: petys -> alkūnė -> riešas -> 12 px į geležtę (po permatoma šaknimi). Atkarpų plotis kinta, kraštai šiek tiek banguoja
    const P=[[x,y],[a,b],[j,k],[j+ux*12,k+uy*12]],ph=rnd()*6.283,wid=[t=>18.4-2*t,t=>16.4+2.3*Math.pow(t,1.4),t=>18.7-2.7*t];
    const segs=[0,1,2].map(q=>{const A=P[q],B=P[q+1],len=Math.hypot(B[0]-A[0],B[1]-A[1])||1,dx=(B[0]-A[0])/len,dy=(B[1]-A[1])/len;
      let mx=-dy,my=dx;if(mx*.48+my*.88<0){mx=-mx;my=-my;}   // m - šešėlio (apatinė) pusė
      const n=Math.max(2,Math.ceil(len/4)),pts=[];
      for(let i=0;i<=n;i++){const t=i/n;pts.push([A[0]+dx*len*t,A[1]+dy*len*t,wid[q](t)+.45*Math.sin(7.3*t+ph+q)*Math.sin(Math.PI*t),1.55+.42*Math.sin(5.1*i+2*ph+q)]);}
      return {A,B,dx,dy,mx,my,pts};});
    const ribbon=(c,S,ink)=>{const p=S.pts;c.beginPath();
      for(let i=0;i<p.length;i++){const e=p[i][2]/2+(ink?p[i][3]:0);c.lineTo(p[i][0]+S.mx*e,p[i][1]+S.my*e);}
      for(let i=p.length-1;i>=0;i--){const e=p[i][2]/2+(ink?p[i][3]*.85:0);c.lineTo(p[i][0]-S.mx*e,p[i][1]-S.my*e);}
      c.closePath();c.fill();};
    const knobs=(c,ink)=>[[P[0],segs[0].pts[0][2]],[P[1],segs[1].pts[0][2]],[P[2],segs[2].pts[0][2]]].forEach(([q,w])=>{c.beginPath();c.arc(q[0],q[1],w/2+(ink?1.75:0),0,2*Math.PI);c.fill();});
    // 1) vienas tamsus kontūras visai rankai ir geležtei (šaknies kraštas lieka po kotu - skersinės linijos nesimato)
    g.fillStyle=INK;segs.forEach(S=>ribbon(g,S,1));knobs(g,1);
    g.beginPath();curve(g,iup,1);curve(g,ilo,0);g.closePath();g.fill();
    // 2) kotas atskiroje drobėje: popieriaus balta, tada (tik ant jos) lieja, brūkšniai, atšvaitas, grūdėtumas, raukšlelė
    const Sv=make(),h=Sv.getContext('2d');h.fillStyle='#e9e5e0';segs.forEach(S=>ribbon(h,S,0));knobs(h,0);
    h.globalCompositeOperation='source-atop';
    const T=make(),w=T.getContext('2d');
    segs.forEach((S,q)=>{
      const W=S.pts[S.pts.length>>1][2],e=W/2,cx=(S.A[0]+S.B[0])/2,cy=(S.A[1]+S.B[1])/2,a0=[S.A[0]-S.dx*e,S.A[1]-S.dy*e],b0=[S.B[0]+S.dx*e,S.B[1]+S.dy*e];
      const at=(t,o)=>[S.A[0]+(S.B[0]-S.A[0])*t+S.mx*o,S.A[1]+(S.B[1]-S.A[1])*t+S.my*o];
      // pusšešėlis: tamsiausias prie apatinio krašto, iki vidurio išnyksta; ties sąnariais - silpnesnis
      w.globalCompositeOperation='source-over';w.clearRect(0,0,444,444);
      const gr=w.createLinearGradient(cx+S.mx*e,cy+S.my*e,cx-S.mx*W*.05,cy-S.my*W*.05);
      gr.addColorStop(0,'rgba(62,56,66,.64)');gr.addColorStop(.35,'rgba(62,56,66,.36)');gr.addColorStop(1,'rgba(62,56,66,0)');
      w.fillStyle=gr;w.beginPath();w.moveTo(a0[0]+S.mx*W,a0[1]+S.my*W);w.lineTo(b0[0]+S.mx*W,b0[1]+S.my*W);w.lineTo(b0[0]-S.mx*W,b0[1]-S.my*W);w.lineTo(a0[0]-S.mx*W,a0[1]-S.my*W);w.closePath();w.fill();
      const al=w.createLinearGradient(a0[0],a0[1],b0[0],b0[1]);al.addColorStop(0,'rgba(0,0,0,.5)');al.addColorStop(.5,'#000');al.addColorStop(1,'rgba(0,0,0,.5)');
      w.globalCompositeOperation='destination-in';w.fillStyle=al;w.fillRect(0,0,444,444);
      h.drawImage(T,0,0);
      if(q===2)return;   // trumpa riešo tąsa geležtėje - tik pusšešėlis
      // 2-3 kryptiniai teptuko brūkšniai šešėlio pusėje, išilgai, galuose išnyksta
      for(let r=0,nb=2+(rnd()<.5?1:0);r<nb;r++){
        const o=W*(.1+.28*rnd()),t0=.06+.3*rnd(),t1=Math.min(.96,t0+.34+.32*rnd()),bend=(rnd()-.5)*2.4,op=(.2+.14*rnd()).toFixed(3),lw=.8+.6*rnd(),p0=at(t0,o),p1=at(t1,o);
        const st=h.createLinearGradient(p0[0],p0[1],p1[0],p1[1]);st.addColorStop(0,'rgba(58,52,62,0)');st.addColorStop(.3,'rgba(58,52,62,'+op+')');st.addColorStop(.7,'rgba(58,52,62,'+op+')');st.addColorStop(1,'rgba(58,52,62,0)');
        h.beginPath();h.moveTo(p0[0],p0[1]);h.quadraticCurveTo((p0[0]+p1[0])/2+S.mx*bend,(p0[1]+p1[1])/2+S.my*bend,p1[0],p1[1]);h.strokeStyle=st;h.lineWidth=lw;h.lineCap='round';h.stroke();
      }
      // ilgas šviesus atšvaitas šviesioje pusėje
      const h0=at(.1,-W*.24),h1=at(.9,-W*.24),hl=h.createLinearGradient(h0[0],h0[1],h1[0],h1[1]);
      hl.addColorStop(0,'rgba(255,254,250,0)');hl.addColorStop(.22,'rgba(255,254,250,.9)');hl.addColorStop(.78,'rgba(255,254,250,.9)');hl.addColorStop(1,'rgba(255,254,250,0)');
      h.beginPath();h.moveTo(h0[0],h0[1]);h.quadraticCurveTo((h0[0]+h1[0])/2-S.mx*.8,(h0[1]+h1[1])/2-S.my*.8,h1[0],h1[1]);h.strokeStyle=hl;h.lineWidth=q?2:2.3;h.lineCap='round';h.stroke();
    });
    // popieriaus grūdėtumas
    for(let q=0;q<170;q++){const f=rnd(),seg=f<.5,u=seg?f*2:(f-.5)*2,px=seg?x+(a-x)*u:a+(j-a)*u,py=seg?y+(b-y)*u:b+(k-b)*u;
      h.fillStyle=rnd()<.5?'rgba(80,74,80,.14)':'rgba(255,255,255,.24)';h.fillRect(px+(rnd()-.5)*12,py+(rnd()-.5)*12,1,1);}
    // raukšlelė - tik giliame sulenkime (kampas < 100°), vidinėje pusėje
    const crease=(A,B,C)=>{const ax=A[0]-B[0],ay=A[1]-B[1],cx=C[0]-B[0],cy=C[1]-B[1],la=Math.hypot(ax,ay)||1,lc=Math.hypot(cx,cy)||1;
      if((ax*cx+ay*cy)/(la*lc)<=-.17)return;
      let bx=ax/la+cx/lc,by=ay/la+cy/lc;const lb=Math.hypot(bx,by)||1;bx/=lb;by/=lb;const mx=B[0]+bx*5,my=B[1]+by*5;
      h.beginPath();h.moveTo(mx+by*3.6,my-bx*3.6);h.quadraticCurveTo(mx+bx*1.5,my+by*1.5,mx-by*3.6,my+bx*3.6);
      h.strokeStyle='rgba(66,60,68,.5)';h.lineWidth=1.05;h.lineCap='round';h.stroke();};
    crease(P[0],P[1],P[2]);crease(P[1],P[2],P[3]);
    g.drawImage(Sv,0,0);
    // 3) geležtė atskirai: šviesi šaknis -> sodri alyvuogių žalia -> tamsus galas, skersinis tūris, vidurio gysla; šaknis išryškėja per 11 px
    const Bv=make(),bl=Bv.getContext('2d');
    const leaf=()=>{bl.beginPath();curve(bl,up,1);curve(bl,lo,0);bl.closePath();};
    const along=bl.createLinearGradient(j,k,j+ux*L,k+uy*L);
    along.addColorStop(0,'#f7f4d1');along.addColorStop(.34,'#9fbb3e');along.addColorStop(.7,'#6a8a2c');along.addColorStop(.9,'#4a6224');along.addColorStop(1,'#33441a');
    leaf();bl.fillStyle=along;bl.fill();
    bl.save();leaf();bl.clip();
    const across=bl.createLinearGradient(j+nx*9,k+ny*9,j-nx*9,k-ny*9);across.addColorStop(0,'rgba(255,255,226,.32)');across.addColorStop(.5,'rgba(255,255,226,0)');across.addColorStop(1,'rgba(22,30,10,.4)');
    bl.fillStyle=across;bl.fillRect(0,0,444,444);
    bl.beginPath();bl.moveTo(j+ux*L*.1+nx*2,k+uy*L*.1+ny*2);bl.lineTo(j+ux*L*.78+nx*1.2,k+uy*L*.78+ny*1.2);bl.strokeStyle='rgba(250,248,214,.42)';bl.lineWidth=1.1;bl.stroke();
    bl.restore();
    const ramp=bl.createLinearGradient(j,k,j+ux*11,k+uy*11);ramp.addColorStop(0,'rgba(0,0,0,0)');ramp.addColorStop(1,'#000');
    bl.globalCompositeOperation='destination-in';bl.fillStyle=ramp;bl.fillRect(0,0,444,444);
    g.drawImage(Bv,0,0);
    return v;
  }

  // K37: tikrieji du delnai iš inventoriaus piešinio. Pirštai susigniaužia rengiantis
  // smūgiui ir po jo atsiveria. Spiriant delnas lieka virš pakelto kelio.
  const palmStrike=[
    [289,174,0,152,211,0],
    [253,176,-.04,114,224,.18],
    null, null,
    [266,172,-.15],
    [244,183,-.25],
    [245,182,-.22],
    null
  ];
  const palmKick=[null,[254,180,0,128,220,-.13],[254,171,0,138,213,-.12],[252,170,-.05,140,214,-.4],
    [246,175,-.06,139,220,-.53],[214,183,-.09,117,218,-.55],[232,168,-.1,128,216,-.5]];
  // Skirtingose pozose kinta nosies vieta ir galvos pasvirimas. Išlaikome
  // vientisą snukio liniją iš kortelės, be tik judesiuose atsirandančių ūsų.
  const muzzle37=[
    [[259,112],[230,112],[233,115],[267,115],[260,115],[229,115],[228,115],[184,103,-.42]],
    [null,[234,115],[236,113],[235,113],[227,113],[193,113],[208,113]],
    [[284,126],[289,158],[266,202],[279,203],[269,205],[289,204],[321,234],[386,312,.11]]
  ];
  function hands37(t,n,i,art){
    const [nx,ny,tilt]=muzzle37[n][i];
    t.save();t.translate(nx,ny);t.rotate(tilt||0);
    t.globalCompositeOperation='destination-out';
    const sleeping=n===2&&i===7;
    t.fill(new Path2D(sleeping?
      'M0 -2 Q2 12 -28 15 L-28 18 L19 20 L28 -16 L-3 -14Z':
      'M0 -3 Q2 12 -28 15 L-28 33 L13 33 L30 14 L30 -16 L-4 -14Z'));
    t.globalCompositeOperation='source-over';
    t.fillStyle='#efeae3';
    t.fill(new Path2D('M-34 7 Q-18 9 -5 5 Q-11 13 -34 15Z'));
    t.strokeStyle='#211f20';t.lineWidth=1.6;
    t.beginPath();t.moveTo(-31,15);t.quadraticCurveTo(3,12,0,-2);t.stroke();
    t.restore();
    if(n===2||!art)return;
    const row=(n?palmKick:palmStrike)[i];
    if(!row)return;
    const [x,y,r,a,b,d]=row;
    const part=(path,tx,ty,ang,u,v,scale)=>{
      t.save();t.translate(tx,ty);t.rotate(ang);t.scale(scale,scale);t.translate(-u,-v);
      t.clip(new Path2D(path));t.drawImage(art,0,0);t.restore();
    };
    t.save();
    t.beginPath();t.moveTo(x-6,y-11);t.lineTo(x+44,y+2);t.lineTo(x+59,y-74);t.lineTo(x+5,y-74);t.closePath();
    t.clip();t.clearRect(0,0,444,444);t.restore();
    part('M652 394 L675 360 L761 315 L781 378 L709 381 L663 427 L649 409Z',x,y,r,668,398,.66);
    if(a){
      // Uždengtą audinio raukšlę atkuria šešėlis po plaštaka.
      t.save();t.translate(a,b);t.rotate(d);
      const fold=t.createLinearGradient(22,-22,35,13);
      fold.addColorStop(0,'#1b1b20');fold.addColorStop(.5,'#393739');fold.addColorStop(1,'#0e0e14');
      t.fillStyle=fold;
      t.globalCompositeOperation='source-atop';
      t.fill(new Path2D('M4 -7 L21 -20 Q53 -43 58 -4 L56 15 L5 16Z'));
      t.restore();
      part('M594 548 Q608 525 624 532 L640 533 L680 498 L713 511 L735 512 L736 561 L614 571 L593 565Z',a,b,d,604,547,.76);
    }
  }

  // K24. Tas pats kailis ir varinis diržas kovojant, ilsintis ir inventoriuje.
  // Snukio galas ir posūkis. Spyrio veidą iš s0 perkelia lockFace.
  const wolfFace=[
    [[282,133],[248,134],[282,141],[325,149],[278,141],[265,140],[255,149],[194,120,-.61]],
    [],
    [[312,129],[314,167],[289,218],[292,221],[293,227],[315,236],[365,269],[402,347,.21]]
  ];
  // Ant viršutinės rankovės kartojame patį inventoriaus ženklą, su jo tušo kraštu.
  // Pora po jo nurodo kelio klostę. Užstotas kelias žymimas be koordinačių.
  const wolfCloth=[
    [[172,159,131,321,295,316],[144,167,119,322,290,320],[194,164,125,325,290,319],[260,167,143,319,308,321],
      [185,169,126,322,288,318],[169,170,123,322,285,320],[166,174,122,321,284,321],[136,189,125,327,286,321]],
    [null,[183,142,171,318,258,319],[185,140,225,309],[187,139,220,308],
      [146,142,191,316],[106,146,159,315],[131,143,167,317],null],
    [[181,156,135,326,288,320],[182,196,134,340,289,342],[161,251,133,381,287,381],[160,251,133,381,287,381],
      [163,246,128,379,282,379],[183,244,99,373],[229,275,93,331],[263,298,111,338]]
  ];
  function wolfTrim(t,n,i,coat){
    const [x,y,l,h,r,v]=wolfCloth[n][i];
    t.save();
    t.globalCompositeOperation='source-atop';
    t.translate(x,y);
    t.rotate(n===0&&i===3 ? .48 : n===2&&i===7 ? .65 : -.12);
    t.scale(-1,1);
    // Viršutinė dalis telpa po apykakle ir neliečia kailio.
    t.clip(new Path2D('M-28 15 L-11 -7 L-4 -14 L4 -13 L29 17 L14 16 L0 10 L-22 20Z'));
    t.drawImage(coat,372,346,66,42,-30,-16,60,37);
    t.restore();
    // Atspindžiai ties kelių klostėmis. Šviesa lieka audinio viduje.
    function fold(cx,cy,side){
      t.save();t.translate(cx,cy);t.scale(side,1);
      t.globalCompositeOperation='source-atop';
      const edge=t.createLinearGradient(-26,0,29,0);
      edge.addColorStop(0,'rgba(226,157,92,0)');
      edge.addColorStop(.63,'rgba(232,157,91,.56)');
      edge.addColorStop(1,'rgba(255,244,224,.8)');
      t.fillStyle=edge;
      t.fill(new Path2D('M-26 -8 Q-1 -5 26 -6 Q8 -4 5 -1 L13 -1 L-3 3 Q-9 -2 -26 -8 M-22 12 Q-8 7 11 2 L4 6Z'));
      t.restore();
    }
    fold(l,h,-1);
    if(r)fold(r,v,1);
  }

  function wolf24(t,n,i,coat,asleep){
    const nose=wolfFace[n][i];
    if(!nose||!coat||(n===2&&i===7&&!asleep))return;
    wolfTrim(t,n,i,coat);
    const [x,y,a=-.08]=nose;
    t.save();
    t.translate(x,y);t.rotate(a);
    t.globalCompositeOperation='destination-out';
    const sleep=n===2&&i===7;
    t.fill(new Path2D(sleep?
      'M-160 -170 H21 V0 L-12 8 L-19 -8 L-91 -48 L-135 -105Z':
      'M-156 -136 H23 L13 -14 L4 5 L-25 7 L-50 -4 L-98 -23 L-147 -24Z'));
    t.globalCompositeOperation='source-over';
    t.scale(-.84,.84);t.translate(-255,-378);
    t.clip(new Path2D('M238 220 H482 L474 362 L413 332 L422 351 L392 334 L403 347 L382 353 L395 361 L371 358 L376 371 L354 365 L362 375 L349 370 L342 377 L322 373 L310 376 L288 381 L264 392 L234 390Z'));
    t.drawImage(coat,0,0);
    if(n===2&&(i===2||i===7)&&asleep){
      // Uždengia tik atmerktą akį po antakiu.
      t.clip(new Path2D('M277 357 Q284 339 309 345 L312 359 L283 369Z'));
      t.drawImage(asleep,-11,34);
    }
    t.restore();
  }

  // R17A. Inventoriaus galva kovos kadruose - tas pats būdas kaip K24, bendras lentelei. Kadro nosies galas [x, y, posūkis] - 444 px kadre (išmatuota iš lapų).
  // Sena galva ištrinama (erase - nosies koordinatės, kailio dantukai apačioje), inventoriaus galva (idle-body, clip - jo px) dedama UŽ likusio kūno
  // (destination-over): rankos, apykaklė ir likęs kaklo kailis lieka priekyje, todėl siūlės nėra tiesios. at - inventoriaus nosies galas, k - mastelis,
  // flip - inventoriuje galva žiūri į kairę (veidrodinė). frames: [smūgis s0..s7, -, ramūs c0..c7], kadro įrašas [x, y, posūkis, savas erase, užmerktos akys];
  // null - kadras nekeičiamas (c7 miegas - nupiešta užmerktomis akimis, gulinti kita kryptimi; K02 s7 - akimirka, originalas). Spyrio k1..k6 - ta pati s0 galva scenoje (headKick).
  // eye - inventoriaus akis (jos px): užmerkiant uždengiama kailio / dėmės spalva ir nubrėžiamas voko lankas (c2 - meditacija, kaip v2.33 lapuose)
  var HEADS = {
    K03: { at: [521, 383], k: 1.1,
      clip: 'M396 316 L414 292 L432 300 L452 288 L478 318 L496 352 L512 366 L528 376 L530 392 L506 400 L488 406 L482 416 L470 408 L462 418 L452 408 L442 414 L432 404 L420 410 L404 398 L384 388 L370 364 L378 336Z',
      erase: 'M-128 -98 H12 V2 L0 8 L-12 12 L-22 16 L-30 12 L-40 18 L-50 13 L-62 18 L-74 13 L-88 16 L-102 10 L-118 8 L-130 0Z',
      // R17B2: spyrio k1..k6 (headKick) senoji galva lape ~6 px dešiniau ir ~5 px žemiau - plačiau valoma tik po snukiu ir dešiniau nosies (sena nosis ir smakras); kaklas (x < -40) - kaip erase
      kick: 'M-128 -98 H20 V6 L14 13 L6 16 L-4 20 L-14 24 L-24 27 L-32 26 L-40 20 L-50 13 L-62 18 L-74 13 L-88 16 L-102 10 L-118 8 L-130 0Z',
      eye: { at: [488, 368], r: [10, 6.5], fur: [228, 225, 220], arc: [479, 369, 488, 374, 497, 366], ink: '#262120', w: 2 },
      frames: [
        [[256, 113], [254, 120], [258, 127], [292, 130], [255, 119], [250, 105], [248, 104], [186, 83, -.62]],
        null,
        [[282, 147], [306, 185], [269, 225, 0, null, 1], [286, 232], [298, 216], [318, 224], [350, 264], null]] },
    // K02: inventoriaus galva mažiau apvali, didesnės juodos dėmės aplink akis; mastelis - galvos ir kūno santykis tarp inventoriaus ir lapų.
    // R17A3: nosies galas - 71 px po ausų viršumi (kaip s0; s3, s5, s6, c0..c6 buvo per aukštai - po nauja galva likdavo antras smakras ir burna).
    // s3 - ištrinama tik iki ištiestos rankovės viršaus; s5, s6 - aplink pakeltą kumštį (kumštis ir rankovė lieka savi, priekyje)
    K02: { at: [474, 485], k: .65, flip: 1,
      clip: 'M486 384 L500 366 L530 362 L556 372 L574 364 L604 366 L622 384 L634 412 L640 446 L636 478 L626 502 L612 516 L596 510 L584 522 L568 514 L552 524 L536 516 L520 522 L506 512 L490 504 L476 496 L466 486 L468 474 L478 454 L480 420Z',
      erase: 'M-118 -84 H12 V4 L4 12 L-6 20 L-18 16 L-28 24 L-40 18 L-52 24 L-64 16 L-76 18 L-88 8 L-100 4 L-106 -10 L-108 -40 L-118 -56Z',
      eye: { at: [527, 458], r: [12, 9], fur: [22, 21, 20], arc: [516, 457, 527, 465, 538, 456], ink: '#7a736b', w: 2.4 },
      frames: [
        [[271, 149], [242, 150], [258, 153],
          [294, 153, 0, 'M-118 -84 H12 V6 L4 10 L-10 11 L-30 12 L-50 11 L-64 8 L-76 6 L-88 2 L-100 -2 L-106 -12 L-108 -40 L-118 -56Z'],
          [270, 154],
          [248, 152, 0, 'M-118 -84 H12 V-4 L6 0 L6 12 L0 18 L-10 20 L-18 14 L-20 -4 L-56 -6 L-62 6 L-70 14 L-80 16 L-90 8 L-100 4 L-106 -10 L-108 -40 L-118 -56Z'],
          [242, 152, 0, 'M-118 -84 H12 V-4 L6 0 L6 12 L0 18 L-10 20 L-20 14 L-22 -2 L-62 -4 L-66 8 L-74 14 L-84 14 L-92 8 L-100 4 L-106 -10 L-108 -40 L-118 -56Z'],
          null],
        null,
        [[303, 145], [318, 180], [287, 224, 0, null, 1], [285, 224], [288, 225], [324, 242], [355, 279], null]] }
  };
  var headOn = function (nr) { return !!HEADS[nr]; };
  /** t - drobė, q - nosies galas [x, y, posūkis] joje, sc - kadro 444 px → drobės px (kadre 1, scenoje f / CELL) */
  function head17(t, H, art, q, sc) {
    t.save(); t.translate(q[0], q[1]); t.rotate(q[2] || 0); t.scale(sc, sc);
    t.globalCompositeOperation = 'destination-out'; t.fill(new Path2D(q[3] || H.erase));
    t.globalCompositeOperation = 'destination-over'; t.scale(H.flip ? -H.k : H.k, H.k); t.translate(-H.at[0], -H.at[1]);
    t.clip(new Path2D(H.clip)); t.drawImage(art, 0, 0);
    var E = q[4] && H.eye;
    if (E) {   // užmerktos akys: akis uždengiama minkštu kailio / dėmės lopinėliu, ant jo - voko lankas
      t.globalCompositeOperation = 'source-over';
      var gr = t.createRadialGradient(E.at[0], E.at[1], 0, E.at[0], E.at[1], 1);
      gr.addColorStop(0, 'rgb(' + E.fur + ')'); gr.addColorStop(.62, 'rgb(' + E.fur + ')'); gr.addColorStop(1, 'rgba(' + E.fur + ',0)');   // ta pati spalva - be tamsaus krašto
      t.save(); t.translate(E.at[0], E.at[1]); t.scale(E.r[0], E.r[1]); t.translate(-E.at[0], -E.at[1]);
      t.fillStyle = gr; t.beginPath(); t.arc(E.at[0], E.at[1], 1, 0, 2 * Math.PI); t.fill(); t.restore();
      t.beginPath(); t.moveTo(E.arc[0], E.arc[1]); t.quadraticCurveTo(E.arc[2], E.arc[3], E.arc[4], E.arc[5]);
      t.strokeStyle = E.ink; t.lineWidth = E.w; t.lineCap = 'round'; t.stroke();
    }
    t.restore();
  }
  /** Spyrio kadras j (k1..k6) scenoje (dst): sena galva ištrinama, įdedama ta pati visa inventoriaus galva kaip s0 (su karčiais ir kaklu, s0 mastelis),
      pastumta FACES poslinkiu (kaip lockFace, bet be s0 srities ribų - karčiai nebenukerpami). g - išvalyta scenos drobė. Grąžina poslinkį arba null */
  function headKick(nr, j, s0, dst, g, art) {
    var H = HEADS[nr], rec = FACES[nr], q = H.frames[0] && H.frames[0][0], o = rec && rec[1][+j.slice(1) - 1]; if (!q || !o || !art) return null;
    var sc = s0.f / CELL; g.drawImage(dst, 0, 0);
    head17(g, H, art, [s0.dx + q[0] * sc + o[0], s0.dy + q[1] * sc + o[1], q[2] || 0, H.kick || null], sc);
    return o;
  }

  // R17C: K04 (stumbras) - smūgio kadruose s0..s6 nėra tolimojo rago, kurį turi inventorius ir c0..c4 (spyris k1..k6 ir b1..b4 jį gauna su s0 veidu, FACES).
  // Įkeliant vieną kartą ragas paimamas iš paties c0 kadro (tas pats piešinys, mastelis ir šviesa): langelyje box - tik šviesūs rago taškai (be pavienių kailio
  // plaukelių) su 3 px minkštu kraštu (kontūras, tamsesni dryžiai). Pakišamas UŽ galvos (destination-over): matosi tik virš kaktos, kur kadras permatomas.
  // Aukštis - pagal to kadro galvos kontūrą stulpelyje x (rago pagrindas visada galvoje, be tarpo). base - rago pagrindas c0 kadre (šiek tiek aukščiau tikrojo galo).
  // frames[i] = [pagrindo x (kadro px; ~55 px dešiniau artimo rago vidurio, virš antakio), gylis po kontūru, posūkis] arba null. s7 - galva atlošta: ragas pasviręs kartu (-.4)
  // R17C2: šaknis ~5 px giliau į galvą (2 px kairiau, gylis 7 → 12) - be tarpo prie antakio; iš c0 imama tik iki 4 px po pagrindu ir tik didžiausias vientisas
  // šviesus gabalas (pats ragas) - nebelieka atskirų pilkų plaukelių, kurie kabojo po pagrindu link snukio
  // R17D: be tiesaus pjūvio apačioje - imamas visas didžiausias šviesus gabalas (natūralus apvalus rago apačios kontūras, kur jį c0 kadre dengia kailis).
  // Žemiau eilutės base - thin išmetami tik ploni (≤ 4 px) kabantys kailio plaukeliai (atvėrimas: 2 × siaurinimas, 2 × platinimas 3 × 3); storas rago kūnas lieka.
  // dx: ragas piešiamas 6 px arčiau galvos vidurio (kontūro aukštis matuojamas ties senuoju x) - šaknis nugrimzta į kaktą, neišlenda dešiniau galvos
  var HORN04 = { box: [280, 64, 58, 72], base: [296, 113], thin: 6, dx: -6,
    frames: [[269, 12, 0], [249, 12, 0], [260, 12, 0], [303, 12, 0], [260, 12, 0], [254, 12, 0], [227, 12, 0], [147, 12, -.4]] };
  function hornSrc(calm) {
    var b = HORN04.box, w = b[2], h = b[3], c = measure(calm, 0, 'K04', 2).out, g = c.getContext('2d');
    var a = g.getImageData(b[0], b[1], w, h), d = a.data, L = new Uint8Array(w * h), K = new Uint8Array(w * h), j, x, y, u, v, n = 0, split = HORN04.base[1] - b[1] - HORN04.thin;
    var near = function (M, x, y, r) { for (v = -r; v <= r; v++) for (u = -r; u <= r; u++) { var X = x + u, Y = y + v; if (X >= 0 && Y >= 0 && X < w && Y < h && M[Y * w + X]) return 1; } return 0; };
    var dense = function (x, y) { var s = 0; for (v = -1; v <= 1; v++) for (u = -1; u <= 1; u++) { var X = x + u, Y = y + v; if (X >= 0 && Y >= 0 && X < w && Y < h) s += L[Y * w + X]; } return s; };
    // tik didžiausias vientisas gabalas (8 kaimynai) - ragas; atskiri kaktos dryžių ar kailio blizgesio taškai išmetami. Grąžina taškų skaičių
    var big = function (M) {
      var lab = new Int32Array(w * h), best = 0, bestN = 0, id = 0, i;
      for (i = 0; i < w * h; i++) if (M[i] && !lab[i]) {
        var st = [i], cnt = 0; lab[i] = ++id;
        while (st.length) { var p = st.pop(), px = p % w, py = p / w | 0; cnt++;
          for (var dv = -1; dv <= 1; dv++) for (var du = -1; du <= 1; du++) { var X = px + du, Y = py + dv, q = Y * w + X; if (X >= 0 && Y >= 0 && X < w && Y < h && M[q] && !lab[q]) { lab[q] = id; st.push(q); } } }
        if (cnt > bestN) { bestN = cnt; best = id; }
      }
      for (i = 0; i < w * h; i++) M[i] = best && lab[i] === best ? 1 : 0;
      return bestN;
    };
    var ero = function (M) { var o = new Uint8Array(w * h), X, Y; for (Y = 1; Y < h - 1; Y++) for (X = 1; X < w - 1; X++) { var s = 1; for (var dv = -1; dv <= 1 && s; dv++) for (var du = -1; du <= 1; du++) if (!M[(Y + dv) * w + X + du]) { s = 0; break; } o[Y * w + X] = s; } return o; };
    var dil = function (M) { var o = new Uint8Array(w * h), X, Y; for (Y = 0; Y < h; Y++) for (X = 0; X < w; X++) o[Y * w + X] = M[Y * w + X] || near(M, X, Y, 1) ? 1 : 0; return o; };
    for (j = 0; j < w * h; j++) { var k = j * 4, lo = Math.min(d[k], d[k + 1], d[k + 2]), hi = Math.max(d[k], d[k + 1], d[k + 2]); L[j] = d[k + 3] > 170 && lo > 104 && hi - lo < 50 ? 1 : 0; }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (L[y * w + x] && dense(x, y) >= 6) K[y * w + x] = 1;
    big(K);
    var O = dil(dil(ero(ero(K))));
    for (y = Math.max(0, split + 1); y < h; y++) for (x = 0; x < w; x++) K[y * w + x] &= O[y * w + x];
    n = big(K);
    if (n < 60) { c.width = c.height = 1; return null; }   // rago nerasta - kadrai lieka originalūs
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      var e = (y * w + x) * 4, m = K[y * w + x] || near(K, x, y, 1) ? 1 : near(K, x, y, 2) ? .7 : near(K, x, y, 3) ? .35 : 0;
      if (m < 1) d[e + 3] = Math.round(d[e + 3] * m);
    }
    var out = document.createElement('canvas'); out.width = w; out.height = h; out.getContext('2d').putImageData(a, 0, 0); c.width = c.height = 1; return out;
  }
  function horn04(t, i, src) {
    var q = HORN04.frames[i]; if (!q || !src) return;
    var x = q[0], col = t.getImageData(x - 1, 0, 3, 240).data, y = -1;
    for (var r = 0; r < 240 && y < 0; r++) if (Math.max(col[r * 12 + 3], col[r * 12 + 7], col[r * 12 + 11]) >= 160) y = r;
    if (y < 0) return;
    t.save(); t.globalCompositeOperation = 'destination-over'; t.translate(x + (HORN04.dx || 0), y + q[1]); t.rotate(q[2] || 0);
    t.drawImage(src, HORN04.box[0] - HORN04.base[0], HORN04.box[1] - HORN04.base[1]); t.restore();
  }

  // R17C2: K01 (lokys) - namie kelnių kalnai aukšti (nuo kelių), kadruose likę tik maži prie čiurnų. Virš esamų viršūnių - antra, mažesnė ir aukštesnė gūbrio eilė:
  // tos pačios kadro viršūnės (ta pati kreminė spalva ir teptukas, su pilkais šlaitų dryžiais), × .62, pakeltos išilgai blauzdos (kryptis - pagal tamsaus audinio
  // vidurį dviejose eilutėse virš viršūnių), piešiamos TIK ant tamsaus kelnių audinio: esamos viršūnės, letenos, fonas nepaliečiami, švarko krašto neperžengia.
  // Tik ant žemės stovinčioms kojoms (viršūnių apačia ≤ 42 px virš pėdų) - pakelta spyrio koja nekeičiama. Kadrai: s0..s7, spyris k1..k6, pritūpus c0, c1
  var RIDGE01 = { re: /^(s[0-7]|k[1-6]|c[01])$/, k: .62, lift: .85, alpha: .9 };
  function ridge01(t, m, id) {
    var R = RIDGE01; if (!R.re.test(id)) return;
    var y0 = Math.max(0, m.max - 170), H0 = m.max - 22 - y0; if (H0 < 60) return;   // apatiniai 22 px - letenų nagai (ne kalnai)
    var a = t.getImageData(0, y0, CELL, H0), d = a.data, lo = Math.max(0, m.max - 72 - y0), x, y, j;   // viršūnių paieška - tik 72 px virš pėdų (ne rankovių kraštai)
    var L = function (k) { return .3 * d[k] + .59 * d[k + 1] + .11 * d[k + 2]; };
    var cream = function (k) { var r = d[k], g = d[k + 1], b = d[k + 2]; return d[k + 3] > 200 && r > 170 && g > 150 && b > 118 && r - b > 6 && r - b < 80; };
    var dark = function (k) { return d[k + 3] > 220 && L(k) < 105; };
    var col = new Int32Array(CELL), groups = [], s = -1, e = -1;
    for (y = lo; y < H0; y++) for (x = 0; x < CELL; x++) if (cream((y * CELL + x) * 4)) col[x]++;
    for (x = 0; x < CELL; x++) if (col[x] >= 2) { if (s >= 0 && x - e > 10) { groups.push([s, e]); s = -1; } if (s < 0) s = x; e = x; }
    if (s >= 0) groups.push([s, e]);
    var O = null, og = null;
    groups.forEach(function (G) {
      var x0 = G[0], x1 = G[1], yT = H0, yB = -1, n = 0; if (x1 - x0 < 16) return;
      for (y = lo; y < H0; y++) for (x = x0; x <= x1; x++) if (cream((y * CELL + x) * 4)) { n++; if (y < yT) yT = y; if (y > yB) yB = y; }
      var h = yB - yT + 1; if (n < 80 || h < 14 || y0 + yB < m.max - 42) return;
      var cx = (x0 + x1) / 2, mid = function (yy) { var sx = 0, c = 0; if (yy < 0) return null; for (var xx = Math.max(0, Math.round(cx - 34)); xx <= Math.min(CELL - 1, Math.round(cx + 34)); xx++) if (dark((yy * CELL + xx) * 4)) { sx += xx; c++; } return c >= 8 ? sx / c : null; };
      var ma = mid(yT - 6), mb = mid(yT - 22), ux = 0, uy = -1;
      if (ma != null && mb != null) { var vx = mb - ma, vl = Math.hypot(vx, 16); ux = Math.max(-.5, Math.min(.5, vx / vl)); uy = -Math.sqrt(1 - ux * ux); }
      var stop = -1;   // švarko kraštas virš kojos: eilutė, kur ≥ 6 iš 9 taškų aplink vidurį šviesūs (ne pavienis audinio siūlas)
      for (y = yT - 3; y >= Math.max(0, yT - 70) && stop < 0; y--) { var lit = 0; for (var xx = Math.round(cx) - 4; xx <= Math.round(cx) + 4; xx++) { var q = (y * CELL + xx) * 4; if (xx >= 0 && xx < CELL && d[q + 3] > 200 && L(q) > 125) lit++; } if (lit >= 6) stop = y; }
      var pw = x1 - x0 + 5, ph = h + 4, P = document.createElement('canvas'); P.width = pw; P.height = ph;
      var pg = P.getContext('2d'), pd = pg.createImageData(pw, ph), pp = pd.data;
      for (y = 0; y < ph; y++) for (x = 0; x < pw; x++) {
        var X = x0 - 2 + x, Y = yT - 2 + y; if (X < 0 || X >= CELL || Y < 0 || Y >= H0) continue;
        var k = (Y * CELL + X) * 4, w = d[k + 3] > 200 ? Math.max(0, Math.min(1, (L(k) - 98) / 30)) : 0; if (!w) continue;
        var o = (y * pw + x) * 4; pp[o] = d[k]; pp[o + 1] = d[k + 1]; pp[o + 2] = d[k + 2]; pp[o + 3] = Math.round(255 * w);
      }
      pg.putImageData(pd, 0, 0);
      if (!O) { O = document.createElement('canvas'); O.width = O.height = CELL; og = O.getContext('2d'); }
      var lift = R.lift * h, bx = cx + ux * lift, by = y0 + yB + uy * lift;   // naujo gūbrio apačios vidurys (kadro px)
      og.save(); og.translate(bx, by); og.scale(R.k, R.k); og.drawImage(P, -(cx - x0 + 2), -(yB - yT + 2)); og.restore();
      if (stop >= 0) og.clearRect(Math.floor(bx - R.k * pw), 0, Math.ceil(2 * R.k * pw), y0 + stop + 3);
      P.width = P.height = 1;
    });
    if (!O) return;
    var M = document.createElement('canvas'); M.width = M.height = CELL; var mg = M.getContext('2d'), md = mg.createImageData(CELL, H0), mm = md.data;
    for (j = 0; j < CELL * H0; j++) if (dark(j * 4)) mm[j * 4 + 3] = 255;
    mg.putImageData(md, 0, y0);
    og.globalCompositeOperation = 'destination-in'; og.drawImage(M, 0, 0);
    t.save(); t.globalAlpha = R.alpha; t.drawImage(O, 0, 0); t.restore();
    O.width = O.height = M.width = M.height = 1;
  }

  // R17G, R17G2: K28 (kalnų drakonas). Inventoriuje (assets/K28-idle-body.webp, K28-meditate-body.webp) - baltas kimono su baltomis rankovėmis ir juodais
  // teptuku pieštais kalnais ant kelnių; kovos kadruose rankos - tamsus kailis (prie pečių - dantytas liemenės kailio kraštas), kelnės - be kalnų.
  // Įkeliant vieną kartą, kovos ir ramybės kadruose (re; miegant c5-c7 - originalūs), tik eilutėse nuo galvos srities apačios - top iki diržo + below:
  // 1) rankovės - stori tamsūs, beveik pilki plotai (atvėrimas 11 × 11, ≥ solid tamsių: be kontūrų ir sruogų), prasideda virš diržo, arti krūtinės (liemens
  //    taškas ≤ near px - ne čiurnų kailis), ne galvos ir karčių sritis (FACES.K28 pagal kadro galvos tašką ir posūkį; pad - juosta aplink ją), ne prie auksinio
  //    diržo (± belt px - jo juodi kraštai ir apvadas lieka), spyrio k4-k6 - ne priekyje (ištiesta koja; R17H: k1-k3 - ir priekinė rankovė). Perdažoma liemenės spalva: šešėliai - vietinis vidurkis × g1,
  //    šviesūs kailio plaukai beveik išlyginami (up - audinys, ne kailis), ryškios tamsios linijos rankovės gilumoje (alkūnė, riešas) - tušo raukšlės (line, lineK)
  // 2) siūlė ir rankogalis: rankovės riba išlyginama (11 × 11 vidurkis, riba s = .5) - dantytas kailio kraštas prie peties tampa rankove, plonos tamsios jo
  //    linijos šalia - liemenės spalvos, per išlygintą ribą - viena švelni pilka linija (seam, plotis band). Prie fono (≤ edge px) - originalus kontūras,
  //    prie apykaklės (galvos srities juosta) - originalus 2 px kraštas. Perdažoma > most nupieštų eilučių taškų - kadras nekeičiamas (apsauga)
  // 3) kelnės (stovint ir atraminė spyrio koja): ties keliu - teptuko kalnai (ridge28)
  // Nepavyko - kadras lieka originalus (paveikslėlis keičiamas tik baigus skaičiuoti)
  var GI28 = { re: /^(s[0-7]|k[1-6]|c[0-4])$/, top: 60, below: 70, dark: 120, chroma: 48, open: 5, solid: .85, grow: 6, close: 3, fill: 165, near: 75, area: 500,
    zone: .3, pad: 12, belt: 5, edge: 2, ring: 2, shade: 5, g1: 1.15, up: .12, down: .45, line: 18, lineK: 1.1, deep: .9, seam: .24, band: .16, front: 75, most: .55,
    zig: /^(s[0-7]|k[1-6])$/, knee: .5, A: .9, ink: [40, 36, 38], fore: /^k[4-6]$/ };   // fore - kadrai, kuriuose priekyje ištiesta koja (k1-k3 - priekinė rankovė irgi balta)
  /** (2r + 1)² langelio suma kiekvienam taškui (integralinis vaizdas B.I - bendras; už krašto - 0) */
  function boxsum(v, w, h, r, out, B) {
    var w1 = w + 1, n1 = w1 * (h + 1), I = B.I && B.I.length >= n1 ? B.I : (B.I = new Float64Array(n1)), x, y;   // 0 eilutė ir 0 stulpelis niekada nerašomi
    for (y = 0; y < h; y++) { var row = 0, o = (y + 1) * w1, u = y * w1, s = y * w; for (x = 0; x < w; x++) { row += v[s + x]; I[o + x + 1] = I[u + x + 1] + row; } }
    for (y = 0; y < h; y++) {
      var ya = Math.max(0, y - r) * w1, yb = Math.min(h, y + r + 1) * w1;
      for (x = 0; x < w; x++) { var xa = Math.max(0, x - r), xb = Math.min(w, x + r + 1); out[y * w + x] = I[yb + xb] - I[ya + xb] - I[yb + xa] + I[ya + xa]; }
    }
    return out;
  }
  function zone28(poly, pad, y0, h) {   // galvos ir karčių sritis langelio eilutėse y0..y0 + h - 1 (pad > 0 - su juosta aplink)
    var v = document.createElement('canvas'); v.width = CELL; v.height = h; var g = v.getContext('2d', { willReadFrequently: true }), out = new Uint8Array(CELL * h);
    try {
      g.translate(0, -y0); shape(g, poly); g.fill(); if (pad) { g.lineWidth = 2 * pad; g.lineJoin = 'round'; g.stroke(); }
      var p = g.getImageData(0, 0, CELL, h).data; for (var i = 0; i < out.length; i++) out[i] = p[i * 4 + 3] > 127 ? 1 : 0;
    } finally { v.width = v.height = 1; }
    return out;
  }
  function gi28(t, m, id, Q) {
    var G = GI28, N = CELL, kick = id.charAt(0) === 'k', zig = G.zig.test(id);
    var legs = function () { if (zig) { try { ridge28(t, m, Q, kick); } catch (e) { /* be kalnų */ } } return false; };   // rankovių nerasta - kalnai vis tiek (nemirksi)
    if (!G.re.test(id)) return false;
    // tik eilutės nuo pečių iki šiek tiek žemiau diržo (rankos ramybėje nusvyra iki šlaunų) - ne visas langelis
    var zb = Math.max.apply(null, Q.zone.map(function (q) { return q[1]; })), y0 = Math.max(0, Math.round(zb - G.top)), y1 = Math.min(N - 1, Math.round(Q.belt[1] + G.below));
    if (y1 - y0 < 40) return legs();
    var h = y1 - y0 + 1, n = N * h, all = N * N, B = Q.buf, a = t.getImageData(0, y0, N, h), d = a.data, i, k, x, y, j, solid = 0;
    var f32 = function (q) { return B[q] || (B[q] = new Float32Array(all)); }, u8 = function (q) { return B[q] || (B[q] = new Uint8Array(all)); };
    var sq = function (s) { return (2 * s + 1) * (2 * s + 1) - .5; }, ch = function (k) { return Math.max(d[k], d[k + 1], d[k + 2]) - Math.min(d[k], d[k + 1], d[k + 2]); };
    var L = f32('L'), S = f32('S'), SL = f32('SL'), SC = f32('SC'), V = f32('V'), D = u8('D'), O = u8('O'), K = u8('K'), C = u8('C'), R = u8('R'), E = u8('E'), Bn = u8('Bn');
    var Z = zone28(Q.zone, 0, y0, h), Zd = zone28(Q.zone, G.pad, y0, h), T = [Q.torso[0], Q.torso[1] - y0], by = Q.belt[1] - y0;
    for (i = 0, k = 0; i < n; i++, k += 4) {
      L[i] = .3 * d[k] + .59 * d[k + 1] + .11 * d[k + 2]; if (d[k + 3] >= 128) solid++;
      D[i] = d[k + 3] >= 200 && L[i] <= G.dark && ch(k) <= G.chroma ? 1 : 0;
      E[i] = d[k + 3] < 100 ? 1 : 0;   // fonas
      C[i] = d[k] > 140 && d[k + 1] > 90 && d[k + 2] < 95 && d[k] - d[k + 2] > 90 ? 1 : 0;   // auksinis diržas
    }
    boxsum(C, N, h, G.belt, S, B); for (i = 0; i < n; i++) Bn[i] = S[i] > .5 ? 1 : 0;   // prie diržo (juodi kraštai, apvadas) - nekeičiama
    boxsum(E, N, h, G.edge, S, B); for (i = 0; i < n; i++) E[i] = S[i] > .5 ? 1 : 0;   // prie fono - silueto kontūras lieka
    boxsum(D, N, h, G.open, S, B); for (i = 0; i < n; i++) O[i] = S[i] >= G.solid * sq(G.open) ? 1 : 0;   // ≥ 85 % tamsūs (šviesūs kailio plaukai netrukdo)
    boxsum(O, N, h, G.open, S, B); for (i = 0; i < n; i++) O[i] = S[i] > .5 && D[i] && !Z[i] ? 1 : 0;   // atvėrimas: tik stori tamsūs plotai, be galvos srities
    // sujungtos dalys (8 kaimynai, be juostos prie diržo): rankovė - didelė, prasideda virš diržo, arti krūtinės, ne prie galvos srities, spyryje - ne priekyje
    var lab = B.lab || (B.lab = new Int32Array(all)), st = B.st || (B.st = new Int32Array(all)), keep = [0], nl = 0, near = G.near * G.near, any = 0;
    for (i = 0; i < n; i++) lab[i] = 0;
    for (i = 0; i < n; i++) {
      if (!O[i] || Bn[i] || lab[i]) continue;
      var sp = 0, cnt = 0, inz = 0, best = 1e12, sx = 0, my = h; nl++; lab[i] = nl; st[sp++] = i;
      while (sp) {
        var p = st[--sp], px = p % N, py = (p - px) / N, dd = (px - T[0]) * (px - T[0]) + (py - T[1]) * (py - T[1]);
        cnt++; sx += px; if (Zd[p]) inz++; if (dd < best) best = dd; if (py < my) my = py;
        for (y = Math.max(0, py - 1); y <= Math.min(h - 1, py + 1); y++) for (x = Math.max(0, px - 1); x <= Math.min(N - 1, px + 1); x++) {
          var q = y * N + x; if (O[q] && !Bn[q] && !lab[q]) { lab[q] = nl; st[sp++] = q; }
        }
      }
      keep[nl] = cnt >= G.area && best <= near && my < by - 10 && inz <= G.zone * cnt && !(G.fore.test(id) && sx / cnt > T[0] + G.front) ? 1 : 0; any |= keep[nl];
    }
    if (!any) return legs();
    for (i = 0; i < n; i++) C[i] = lab[i] && keep[lab[i]] ? 1 : 0;
    boxsum(C, N, h, G.grow, S, B); for (i = 0; i < n; i++) K[i] = S[i] > .5 && D[i] && !Z[i] && !Bn[i] ? 1 : 0;   // atgal iki kailio krašto (kuokštai)
    boxsum(K, N, h, G.close, S, B); for (i = 0; i < n; i++) C[i] = S[i] > .5 ? 1 : 0;   // uždarymas - šviesesni kailio plaukai tarp tamsių
    boxsum(C, N, h, G.close, S, B);
    var ln = 0, lm = 0;
    for (i = 0, k = 0; i < n; i++, k += 4) {
      R[i] = S[i] >= sq(G.close) && !Z[i] && !Bn[i] && d[k + 3] >= 160 && L[i] <= G.fill && ch(k) <= G.chroma ? 1 : 0;
      V[i] = R[i] ? L[i] : 0; if (R[i]) { lm += L[i]; ln++; }
    }
    if (ln < G.area || ln > G.most * solid) return legs();
    lm /= ln;
    // liemenės spalva - šviesūs, beveik pilki taškai šalia liemens taško (ne rankovė)
    var cr = 0, cg = 0, cb = 0, cn = 0;
    for (y = Math.max(0, Math.round(T[1] - 40)); y <= Math.min(h - 1, Math.round(T[1] + 40)); y++) for (x = Math.max(0, Math.round(T[0] - 40)); x <= Math.min(N - 1, Math.round(T[0] + 40)); x++) {
      i = y * N + x; k = i * 4; if (R[i] || d[k + 3] < 250 || L[i] < 150 || L[i] > 245 || ch(k) > 36) continue;
      cr += d[k]; cg += d[k + 1]; cb += d[k + 2]; cn++;
    }
    var base = cn >= 60 ? [cr / cn, cg / cn, cb / cn] : [214, 206, 206], Lc = .3 * base[0] + .59 * base[1] + .11 * base[2];
    boxsum(R, N, h, G.ring, S, B); boxsum(V, N, h, G.shade, SL, B); boxsum(R, N, h, G.shade, SC, B);
    var ring = sq(G.ring), box = (2 * G.shade + 1) * (2 * G.shade + 1);
    var paint = function (k, v, w) { var s = Math.max(40, Math.min(252, v)) / Lc; for (j = 0; j < 3; j++) d[k + j] = Math.round(d[k + j] * (1 - w) + Math.min(255, base[j] * s) * w); };
    for (i = 0, k = 0; i < n; i++, k += 4) {
      if (E[i] || d[k + 3] < 160) continue;   // siluetas - originalus kontūras
      var c = SC[i] / box, lb = SC[i] ? SL[i] / SC[i] : lm, v = Lc + G.g1 * (lb - lm);   // c - rankovės dalis 11 × 11 lange (išlyginta riba ties .5)
      if (R[i]) {
        if (Zd[i] && S[i] < ring) continue;   // prie apykaklės - originalus kraštas
        var dl = L[i] - lb, fold = c >= G.deep && dl < -G.line ? G.lineK * (-dl - G.line) : 0;   // tušo raukšlė tik rankovės gilumoje (ne dantytas kraštas)
        paint(k, v + (c >= .75 ? (dl > 0 ? G.up : G.down) * dl : 0) - fold, 1);
      } else {
        if (Zd[i] || Bn[i] || O[i] || c < .15 || ch(k) > G.chroma) continue;   // ne galva ir apykaklė, ne diržas, ne kiti stori tamsūs plotai (karčiai)
        if (c >= .5) paint(k, v, 1);   // išlygintos ribos viduje - rankovė (liemenės kailio kraštas)
        else if (L[i] < Lc - 40) paint(k, Lc, Math.min(1, (c - .15) / .35) * Math.min(1, (Lc - L[i]) / 80));   // plonos tamsios kailio krašto linijos - liemenės spalvos
      }
      var sw = 1 - Math.abs(c - .5) / G.band;   // siūlė / rankogalis - per išlygintą ribą
      if (sw > 0 && !Bn[i] && !Zd[i]) for (j = 0; j < 3; j++) d[k + j] = Math.round(d[k + j] * (1 - G.seam * sw));
    }
    t.putImageData(a, 0, y0);
    if (zig) { try { ridge28(t, m, Q, kick); } catch (e) { /* be kalnų */ } }
    return true;
  }
  // R17G2: teptuko kalnai ant kelnių (kaip inventoriuje, ne vienodi juodi trikampiai): kiekvienai klešnei ties keliu (knee) - nelygus kalnagūbris (viršūnės
  // skirtingo aukščio ir šlaitų, drebanti teptuko linija), po juo tušas, kuris apačioje retėja (sausas teptukas - įstriži ruožai, nelygus apatinis kraštas),
  // galai nusmailėja nevienodai, po aukščiausiomis viršūnėmis - plonas sniego ruožas. Dauginama ant kelnių spalvos (≤ A): raukšlės ir šešėliai matosi per raštą.
  // Tik šviesūs kelnių taškai (kontūrai ir gilios raukšlės nedažomi); raštas toks pat kiekviename kadre (viršūnės - pagal klešnės plotį, be atsitiktinumo)
  function ridge28(t, m, Q, kick) {
    var G = GI28, N = CELL, ys = Math.round(Q.belt[1] + G.knee * (m.max - Q.belt[1])), fy = Math.min(N - 1, m.max - 12), x, y;
    if (ys < 40 || ys > N - 40) return false;
    var y0 = ys - 26, h = 52, yv = ys - y0, a = t.getImageData(0, y0, N, h), d = a.data, foot = t.getImageData(0, fy, N, 1).data, row = yv * N;
    var lum = function (k) { return .3 * d[k] + .59 * d[k + 1] + .11 * d[k + 2]; };
    var tr = function (k) { var l = lum(k); return d[k + 3] >= 240 && l >= 118 && l <= 240 && Math.max(d[k], d[k + 1], d[k + 2]) - Math.min(d[k], d[k + 1], d[k + 2]) <= 40; };
    var runs = [], s = -1, e = -1;
    for (x = 0; x < N; x++) if (tr((row + x) * 4)) { if (s >= 0 && x - e > 5) { runs.push([s, e]); s = -1; } if (s < 0) s = x; e = x; }
    if (s >= 0) runs.push([s, e]);
    runs = runs.filter(function (q) {   // klešnė (ne pėda, ne ranka): 28-125 px, vidutiniškai ne balta, po ja - pėda ant žemės
      var w = q[1] - q[0] + 1, c = 0, sl = 0, xx; if (w < 28 || w > 125) return false;
      for (xx = q[0]; xx <= q[1]; xx++) sl += lum((row + xx) * 4);
      for (xx = Math.max(0, q[0] - 15); xx <= Math.min(N - 1, q[1] + 15); xx++) if (foot[xx * 4 + 3] > 200) c++;
      return sl / w <= 226 && c >= 10;
    });
    if (kick && runs.length > 1) runs = [runs.reduce(function (u, q) { return q[1] - q[0] > u[1] - u[0] ? q : u; })];   // spyryje - tik atraminė (plačiausia) klešnė
    if (!runs.length) return false;
    var hash = function (v) { var q = Math.sin(v * 127.1 + 311.7) * 43758.5453; return q - Math.floor(q); };
    var noise = function (v) { var i0 = Math.floor(v), f = v - i0; f = f * f * (3 - 2 * f); return hash(i0) * (1 - f) + hash(i0 + 1) * f; };   // tolygus 0..1
    var ease = function (q) { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); };
    runs.forEach(function (q, ri) {
      var xa = q[0] - 2, w = q[1] + 2 - xa, np = Math.max(3, Math.round(w / 19)), hh = Math.max(9, Math.min(18, w * .2)), sd = 17 * ri + 5, pk = [], j;
      for (j = 0; j < np; j++) pk.push({ u: (j + .5 + .36 * (hash(sd + j) - .5)) / np, h: hh * (j % 2 ? .5 + .3 * hash(sd + j + 40) : .78 + .22 * hash(sd + j + 80)),
        l: (.55 + .5 * hash(sd + j + 120)) / np, r: (.4 + .45 * hash(sd + j + 160)) / np });   // aukšta / žemesnė pakaitomis, šlaitai nevienodi
      var ta = .1 + .08 * hash(sd + 200), tb = .1 + .08 * hash(sd + 210);
      for (x = Math.max(0, xa); x <= Math.min(N - 1, xa + w); x++) {
        var u = (x - xa) / w, tap = ease(Math.min(u / ta, (1 - u) / tb)); if (tap <= 0) continue;   // galai nusmailėja nevienodai
        var top = 0, snow = 0;
        for (j = 0; j < np; j++) { var p = pk[j], dv = u - p.u, z = p.h * Math.pow(Math.max(0, 1 - (dv < 0 ? -dv / p.l : dv / p.r)), 1.25); if (z > top) { top = z; snow = p.h >= .75 * hh ? z / p.h : 0; } }   // įgaubti šlaitai
        var ry = yv - top - 2 * (noise(x * .45 + sd) - .5), bot = yv + 8 + 8 * noise(x * .13 + sd + 3);   // drebanti gūbrio linija, nelygus apatinis kraštas
        for (y = Math.max(0, Math.floor(ry) - 1); y <= Math.min(h - 1, Math.ceil(bot)); y++) {
          var k = (y * N + x) * 4; if (!tr(k)) continue;
          var gy = y - ry, al = G.A * Math.max(0, Math.min(1, gy + 1));
          if (y >= bot) continue;
          if (gy >= 2.2) al *= (1 - ease((y - bot + 7) / 7)) * (.82 + .18 * noise(x * .35 - y * .5 + sd));   // sausas teptukas, paskutiniai 7 px retėja
          if (snow > .55 && gy > 2.6 && gy < 2.6 + 3 * snow) al *= .3;   // sniegas po aukščiausiomis viršūnėmis
          al *= tap;
          for (var c = 0; c < 3; c++) d[k + c] = Math.round(d[k + c] * (1 - al + al * G.ink[c] / 255));
        }
      }
    });
    t.putImageData(a, 0, y0);
    return true;
  }

  // R17G, R17G2: K32 (žaibo drakonas). Žaibo ženklas inventoriuje (assets/K32-idle-body.webp) ir kovos kadruose - ant priekinės (vedančios) rankovės. s5, s6
  // (abu kumščiai prie smakro) priekinis ženklas jau nupieštas (iš dalies uždengtas dilbio, ~ scenos x 431, y 232 - nekeičiamas), bet ant galinės (kairės, plačios)
  // rankovės nupieštas antras didelis žaibas. Įkeliant vieną kartą jis išvalomas tik išmatuotame galinės rankovės vidaus plote (rect - scenos px, žiūrint į dešinę):
  // storos juodos dėmės (≥ min taškų 3 × 3 juodų šerdis), kurios visos telpa plote (± tol px); rankovės kontūras, dilbis ir riešas išeina už ploto, raukšlės
  // plonos - lieka. Dėmė (šerdis + 3 px pusiau tamsaus krašto ir prie jos prisijungę ploni juodi galai iki 6 px) užpildoma iš kraštų į vidurį aplinkiniu šviesiu
  // audiniu, viduryje - šiek tiek šviesiau (lift - švelnus atšvaitas). Nerasta - kadras nekeičiamas
  var BADGE32 = { rect: { s5: [325, 230, 346, 262], s6: [330, 234, 368, 275] }, dark: 100, chroma: 50, pad: 10, tol: 5, min: 12, lift: 7 };
  function badge32(t, r) {   // r - plotas langelio px [x0, y0, x1, y1]
    var G = BADGE32, N = CELL, x0 = Math.max(0, Math.floor(r[0] - G.pad)), y0 = Math.max(0, Math.floor(r[1] - G.pad)), x1 = Math.min(N - 1, Math.ceil(r[2] + G.pad)), y1 = Math.min(N - 1, Math.ceil(r[3] + G.pad));
    var w = x1 - x0 + 1, h = y1 - y0 + 1; if (w < 12 || h < 12) return false;
    var a = t.getImageData(x0, y0, w, h), d = a.data, n = w * h, x, y, i, k, u, v, p, px, py, q, xx, yy;
    var L = new Float32Array(n), D = new Uint8Array(n), core = new Uint8Array(n), seen = new Uint8Array(n), U = new Uint8Array(n), Z6 = new Uint8Array(n), st = [];
    for (i = 0, k = 0; i < n; i++, k += 4) {
      L[i] = .3 * d[k] + .59 * d[k + 1] + .11 * d[k + 2];
      D[i] = d[k + 3] >= 200 && L[i] <= G.dark && Math.max(d[k], d[k + 1], d[k + 2]) - Math.min(d[k], d[k + 1], d[k + 2]) <= G.chroma ? 1 : 0;
    }
    for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) {   // šerdis - visi 3 × 3 juodi (ploni kontūrai ir raukšlės jos neturi)
      i = y * w + x; if (!D[i]) continue; var ok = 1;
      for (v = -1; v <= 1 && ok; v++) for (u = -1; u <= 1; u++) if (!D[i + v * w + u]) { ok = 0; break; }
      core[i] = ok;
    }
    var bx0 = r[0] - x0 - G.tol, by0 = r[1] - y0 - G.tol, bx1 = r[2] - x0 + G.tol, by1 = r[3] - y0 + G.tol, hit = 0;
    for (i = 0; i < n; i++) {
      if (!core[i] || seen[i]) continue;
      var list = [], ax = w, ay = h, zx = -1, zy = -1; seen[i] = 1; st.push(i);
      while (st.length) {
        p = st.pop(); px = p % w; py = (p - px) / w; list.push(p);
        if (px < ax) ax = px; if (px > zx) zx = px; if (py < ay) ay = py; if (py > zy) zy = py;
        for (yy = Math.max(0, py - 1); yy <= Math.min(h - 1, py + 1); yy++) for (xx = Math.max(0, px - 1); xx <= Math.min(w - 1, px + 1); xx++) {
          q = yy * w + xx; if (core[q] && !seen[q]) { seen[q] = 1; st.push(q); }
        }
      }
      if (list.length < G.min || ax < bx0 || ay < by0 || zx > bx1 || zy > by1) continue;   // išeina už ploto - kontūras, dilbis, riešas
      hit++;
      list.forEach(function (c) {   // šerdis + 3 px (juodas brūkšnys ir pusiau tamsus kraštas); iki 6 px - tik prie jos prisijungę juodi galai (žemiau)
        var cx = c % w, cy = (c - cx) / w;
        for (var e = -6; e <= 6; e++) for (var f = -6; f <= 6; f++) {
          var X = cx + f, Y = cy + e; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; var o = Y * w + X;
          Z6[o] = 1; if (e >= -3 && e <= 3 && f >= -3 && f <= 3 && L[o] < 200) U[o] = 1;
        }
      });
    }
    if (!hit) return false;
    for (i = 0; i < n; i++) if (U[i] && D[i]) st.push(i);
    while (st.length) {   // ploni žaibo galai - juodi, prisijungę, ne toliau kaip 6 px nuo šerdies
      p = st.pop(); px = p % w; py = (p - px) / w;
      for (yy = Math.max(0, py - 1); yy <= Math.min(h - 1, py + 1); yy++) for (xx = Math.max(0, px - 1); xx <= Math.min(w - 1, px + 1); xx++) {
        q = yy * w + xx; if (!U[q] && D[q] && Z6[q]) { U[q] = 1; st.push(q); }
      }
    }
    // užpildymas iš kraštų į vidurį: šviesių nekeičiamų kaimynų vidurkis (juodi kontūrai ir raukšlės - ne šaltinis); gylis - atšvaitui
    var left = [], depth = new Uint8Array(n);
    for (i = 0; i < n; i++) if (U[i]) left.push(i);
    for (var pass = 1; pass <= 40 && left.length; pass++) {
      var set = [], next = [];
      left.forEach(function (c) {
        var cx = c % w, cy = (c - cx) / w, s0 = 0, s1 = 0, s2 = 0, cnt = 0;
        for (var Y = Math.max(0, cy - 1); Y <= Math.min(h - 1, cy + 1); Y++) for (var X = Math.max(0, cx - 1); X <= Math.min(w - 1, cx + 1); X++) {
          var o = Y * w + X, e = o * 4; if (U[o] || d[e + 3] < 200 || L[o] < 120) continue;
          s0 += d[e]; s1 += d[e + 1]; s2 += d[e + 2]; cnt++;
        }
        if (cnt >= 2) set.push([c, s0 / cnt, s1 / cnt, s2 / cnt]); else next.push(c);
      });
      if (!set.length) break;
      set.forEach(function (e) { var o = e[0] * 4; d[o] = e[1]; d[o + 1] = e[2]; d[o + 2] = e[3]; L[e[0]] = .3 * e[1] + .59 * e[2] + .11 * e[3]; U[e[0]] = 0; depth[e[0]] = pass; });
      left = next;
    }
    for (i = 0, k = 0; i < n; i++, k += 4) if (depth[i]) { var l = G.lift * Math.min(1, depth[i] / 3); for (u = 0; u < 3; u++) d[k + u] = Math.max(d[k + u], Math.min(250, d[k + u] + l)); }   // švelnus atšvaitas
    t.putImageData(a, x0, y0);
    return true;
  }

  async function cells(A, sheets, act, detail, sleeping) {
    var an = act.anchors, fr = act.frames, nr = A.nr, out = {}, e0 = measure(sheets[0], 0, nr, 0), unit = A.cfg[0] / (e0.max - e0.min + 1) * CELL, support = PX + (an.strike[0][9] - an.strike[0][0]) * unit, e1 = measure(sheets[1], 0, nr, 1);
    var horn = null; if (nr === 'K04') { try { horn = hornSrc(sheets[2]); } catch (e) { horn = null; } }   // R17C: tolimasis ragas iš c0
    var h28 = null, b28 = nr === 'K28' ? {} : null;   // R17G: K28 - s0 galvos taškas ir posūkis, bendri skaičiavimo masyvai (tik šiam įkėlimui)
    for (var n = 0; n < 3; n++) {
      var a = an[['strike', 'kick', 'calm'][n]], ratio = n === 1 ? (e0.max - e0.min + 1) / (e1.max - e1.min + 1) : n === 2 ? A.cfg[2] : 1, f = unit * ratio;
      for (var i = 0; i < 8; i++) {
        if (A.dead) return null;
        var id = 'skc'[n] + i; if (n === 1 && (i === 0 || i === 7)) continue;   // spyrio pradžia ir pabaiga - smūgio stovėsena (žemiau)
        var F = fr[id]; if (!F || !F.head || !F.belt || !F.hip) throw Error('frame unavailable');
        var m = !i && !n ? e0 : measure(sheets[n], i, nr, n), r = a[i], dx = n === 2 ? PX - r[0] * f : support - r[9] * f, dy = FLOOR - (m.max + 1) * f / CELL;
        if (n === 1 && nr === 'K14') dx -= 6;
        if (nr === 'K06' && n < 2) mantis(m.out.getContext('2d'), n, i, sheets[2], sheets[0]);
        if (nr === 'K37') hands37(m.out.getContext('2d'), n, i, detail);
        if (nr === 'K24') wolf24(m.out.getContext('2d'), n, i, detail, sleeping);
        else if (HEADS[nr] && detail && HEADS[nr].frames[n] && HEADS[nr].frames[n][i]) head17(m.out.getContext('2d'), HEADS[nr], detail, HEADS[nr].frames[n][i], 1);   // R17A: inventoriaus galva (spyrio - rig9)
        if (horn && n === 0) horn04(m.out.getContext('2d'), i, horn);   // R17C: K04 tolimasis ragas už galvos
        if (nr === 'K01') { try { ridge01(m.out.getContext('2d'), m, id); } catch (e) { /* lieka originalus kadras */ } }   // R17C2: K01 aukštesnis kalnų gūbrys ant kelnių
        // taškai lieka priklijuoti prie nupiešto kadro: diržo taškas skaičiuojamas iš to paties kadro (sutampant su studija poslinkis 0)
        var ox = dx + f * r[4] - F.belt[0], oy = dy + f * r[5] - F.belt[1], P = function (q) { return [q[0] + ox, q[1] + oy]; };
        var cv = function (q) { return [(q[0] - dx) * CELL / f, (q[1] - dy) * CELL / f]; };   // R17G: scenos taškas → šio langelio px
        if (nr === 'K28') {   // R17G: baltos rankovės ir kalnų zigzagai (GI28); galvos sritis - FACES.K28 nuo s0 galvos taško, pasukta kadro posūkiu
          var hd = P(F.head); if (!h28) h28 = { p: hd, r: +F.rot || 0 };
          var dr = (+F.rot || 0) - h28.r, cs = Math.cos(dr), sn = Math.sin(dr);
          var zone = FACES.K28[0].map(function (q) { var x = q[0] - h28.p[0], y = q[1] - h28.p[1]; return cv([hd[0] + cs * x - sn * y, hd[1] + sn * x + cs * y]); });
          try { gi28(m.out.getContext('2d'), m, id, { buf: b28, zone: zone, belt: cv(P(F.belt)), torso: cv(P(F.torso || [F.head[0] * .45 + F.hip[0] * .55, F.head[1] * .45 + F.hip[1] * .55])) }); }
          catch (e) { /* lieka originalus kadras */ }
        }
        if (nr === 'K32' && BADGE32.rect[id]) {   // R17G2: antras žaibas ant galinės rankovės - išvalomas išmatuotame plote
          try { var bq = BADGE32.rect[id], b0 = cv([bq[0], bq[1]]), b1 = cv([bq[2], bq[3]]); badge32(m.out.getContext('2d'), [b0[0], b0[1], b1[0], b1[1]]); }
          catch (e) { /* lieka originalus kadras */ }
        }
        if (id === 's3' || id === 'k5' || id === 'k4') A.reach = Math.max(A.reach || 0, dx + (m.mx + 1) * f / CELL - PX);   // kiek toli priekyje siekia kumštis ir pėda
        out[id] = { img: await bitmap(m.out), dx: dx, dy: dy, f: f, rot: +F.rot || 0, adj: F.adjustments || null, head: P(F.head), belt: P(F.belt), hip: P(F.hip),
          face: P(F.face || F.head), arm: P(F.arm || F.head), torso: P(F.torso || [F.head[0] * .45 + F.hip[0] * .55, F.head[1] * .45 + F.hip[1] * .55]) };
        await nap();
      }
    }
    out.k0 = out.k7 = out.s0;   // spyrio pradžia ir pabaiga - ta pati stovėsena kaip smūgio (pėdos nešokinėja)
    return out;
  }

  /** R9, vieną kartą įkeliant: k1..k6 su s0 veidu (FACES) ir tarpiniai b1..b4 (RIG). Paruošiama scenos drobėse, laikoma tik nupiešta dalis.
      Galva ir veidas (sruogų šaknys, posūkis, pataisos) - kaip s0 + poslinkis; kiti taškai lieka ant spiriančio kūno. Pakeisti paveikslėliai atiduodami (close) */
  async function rig9(A, c, parts) {
    var nr = A.nr, R = RIG[nr], F = FACES[nr]; if (!R && !F) return true;
    var board = function () { var v = document.createElement('canvas'); v.width = W; v.height = H; return v; }, S = board(), D = board(), O = board();
    var gS = S.getContext('2d', { willReadFrequently: true }), gD = D.getContext('2d', { willReadFrequently: true }), gO = O.getContext('2d', { willReadFrequently: true }), s0 = c.s0;
    var stage = function (g, cell) { g.clearRect(0, 0, W, H); g.drawImage(cell.img, cell.dx, cell.dy, cell.f, cell.h || cell.f); };
    var fresh = function () { gO.setTransform(1, 0, 0, 1, 0, 0); gO.clearRect(0, 0, W, H); return gO; };
    var move = function (p, o) { return [p[0] + o[0], p[1] + o[1]]; };
    var drop = function () { Object.keys(c).forEach(function (id) { var b = c[id].img; if (b && b.close) b.close(); }); };
    var put = async function (cell) {   // nupiešta O dalis - atskiras paveikslėlis savo dydžio (piešiant - be ištempimo)
      var d = gO.getImageData(0, 0, W, H).data, x0 = W, y0 = H, x1 = -1, y1 = -1;
      for (var y = 0, i = 3; y < H; y++) for (var x = 0; x < W; x++, i += 4) if (d[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
      if (x1 < 0) throw Error('empty frame');
      var w = x1 - x0 + 1, h = y1 - y0 + 1;
      return Object.assign(cell, { img: await cut(O, x0, y0, w, h), dx: x0, dy: y0, f: w, h: h });
    };
    try {
      stage(gS, s0);
      // galvos ir veido sruogų pataisos - iš s0, kitų - iš paties kadro
      var adj = function (cell) { return parts.map(function (s, i) { var q = s.anchor === 'head' || s.anchor === 'face' ? s0.adj : cell.adj; return q && q[i] || null; }); };
      if (F) for (var j = 1; j <= 6; j++) {
        var id = 'k' + j, cell = c[id]; if (!cell) continue;
        if (A.dead) { drop(); return false; }
        stage(gD, cell); var off = HEADS[nr] && A.art ? headKick(nr, id, s0, D, fresh(), A.art) : lockFace(nr, id, S, D, fresh()); if (!off) continue;
        var old = cell.img;
        c[id] = await put(Object.assign({}, cell, { head: move(s0.head, off), face: move(s0.face, off), hrot: s0.rot || 0, adj: adj(cell) }));
        if (old && old.close) old.close();
        await nap();
      }
      if (R) {
        for (var b = 1; b <= 4; b++) {
          if (A.dead) { drop(); return false; }
          var bent = nr === 'K06' && b === 4, from = bent ? c.k1 : s0;
          if (bent) stage(gD, from);
          var progress = nr === 'K06' && b === 3 ? .63 : b / 5;
          var sh = breakdown(nr, s0, c.k1, progress, bent ? D : S, fresh(), bent);
          var q = { rot: from.rot, adj: from.adj };
          if (bent) q.hrot = from.hrot;
          ['head', 'belt', 'hip', 'face', 'arm', 'torso'].forEach(function (an) { q[an] = move(from[an], sh); });
          c['b' + b] = await put(q);
          await nap();
        }
        // R9.1: l1 - kelias pakeliamas tarp k1 ir k2 (tik LIFT kovotojams); šaltinis - jau sudėtas k1 (su s0 veidu) savo vietoje scenoje
        var seq = KICK9.slice();
        if (LIFT[nr]) {
          if (A.dead) { drop(); return false; }
          var k1 = c.k1; stage(gD, k1); var ls = chamber(nr, D, fresh()), l = { rot: k1.rot, hrot: k1.hrot, adj: k1.adj };
          ['head', 'belt', 'hip', 'face', 'arm', 'torso'].forEach(function (an) { l[an] = move(k1[an], ls); });
          c.l1 = await put(l);
          seq.push(['l1', .142], ['l1', .761]);
          await nap();
        }
        if (RET3[nr]) seq.push(['k3', .701]);   // grįžtant k6 → k3 → k2 (išrinkta palyginus kadrų siluetus)
        A.kick9 = seq.sort(function (x, y) { return x[1] - y[1]; });   // vieną kartą įkeliant: ir dabartiniam, ir ankstesniam judesiui
      }
      if (A.dead) { drop(); return false; }
      return true;
    } catch (e) { drop(); throw e; }   // laikini paveikslėliai atiduodami, toliau - senas judesys (load catch)
    finally { S.width = S.height = D.width = D.height = O.width = O.height = 1; }
  }

  // R11: K26 s1 (smūgis ir gautas smūgis) - rankovėje dingsta juodas peties žiedas. Įkeliant vieną kartą: tamsus s0 žiedo tušas (tik žiedo kontūro viduje)
  // perkeliamas ant tos pačios rankovės s1 (vidurys 356,245 → 347,249, mastelis .9) ir padauginamas (multiply) tik ant nepermatomos, ne juodos s1 rankovės:
  // raukšlės matosi pro tušą, kontūras ir atlapas (juodi) nekeičiami. s1 dydis, vieta ir taškai - tie patys. Nepavyko - lieka originalus s1
  var RING26 = { at: [356, 245], to: [347, 249], k: .9,
    pts: [[338, 242], [340, 238], [345, 234], [351, 231], [359, 230], [365, 232], [370, 236], [373, 242], [373, 247], [371, 252], [367, 257], [361, 260], [354, 258], [345, 254], [339, 249]] };
  async function ring26(c) {
    var s0 = c.s0, s1 = c.s1; if (!s0 || !s0.img || !s1 || !s1.img) return;
    var R = RING26, mk = function (w, h) { var v = document.createElement('canvas'); v.width = w; v.height = h; return v; };
    var S = mk(W, H), g = S.getContext('2d', { willReadFrequently: true });
    g.drawImage(s0.img, s0.dx, s0.dy, s0.f, s0.h || s0.f);
    g.globalCompositeOperation = 'destination-in'; shape(g, R.pts); g.fill(); g.globalCompositeOperation = 'source-over';   // tik žiedo kontūro vidus
    var a = g.getImageData(0, 0, W, H), d = a.data, i;
    for (i = 0; i < d.length; i += 4) { var lum = .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]; d[i + 3] = Math.round(d[i + 3] * smooth((150 - lum) / 90)); }   // tik tamsus tušas
    g.putImageData(a, 0, 0);
    var im = s1.img, iw = im.width, ih = im.height, kx = iw / s1.f, ky = ih / (s1.h || s1.f);
    var T = mk(iw, ih), t = T.getContext('2d', { willReadFrequently: true }), M = mk(iw, ih), m = M.getContext('2d', { willReadFrequently: true });
    m.setTransform(kx * R.k, 0, 0, ky * R.k, kx * (R.to[0] - R.k * R.at[0] - s1.dx), ky * (R.to[1] - R.k * R.at[1] - s1.dy)); m.drawImage(S, 0, 0); m.setTransform(1, 0, 0, 1, 0, 0);
    t.drawImage(im, 0, 0);
    var bb = t.getImageData(0, 0, iw, ih), b = bb.data, q = m.getImageData(0, 0, iw, ih).data, any = 0;
    // tik nepermatoma ir ne juoda s1 vieta (kontūras, atlapas - juodi - lieka kaip buvo). Patamsinamos tik spalvos (kaip multiply), permatomumas - baitas į baitą tas pats
    for (i = 0; i < q.length; i += 4) {
      var qa = q[i + 3] / 255; if (!qa || b[i + 3] < 250 || .299 * b[i] + .587 * b[i + 1] + .114 * b[i + 2] < 60) continue;
      for (var ch = 0; ch < 3; ch++) b[i + ch] = Math.round(b[i + ch] * ((1 - qa) + qa * q[i + ch] / 255));
      any = 1;
    }
    if (!any) return;
    t.putImageData(bb, 0, 0);
    var out = await bitmap(T), old = s1.img;
    c.s1 = Object.assign({}, s1, { img: out }); if (old && old !== out && old.close) old.close();
    S.width = S.height = M.width = M.height = 1;
  }

  /** K20: šešios uodegos vėduoklėje, kiekviena savo spalvų, su kabančiais raišteliais (kaip studijoje). Piešiama tik šiam kovotojui, prieš kitas sruogas */
  var FAN = ['#332535', '#6c556e', '#9e859c', '#bea7b8', '#dac7d2', '#f6ebea'];
  // fold 0..1 - glostant (ranka ištiesta c2-c4) vėduoklė suglaudžiama: šonai ~24 % arčiau, pusė prie gyvūnėlio aukščiau, kraštinė - dar aukščiau; ranka ir gyvūnėlio galva matosi
  var FOLD_UP = [0, 0, 0, -22, -60, -150];
  // R17E: inventoriuje (rest/assets/K20-idle-body) virš ausų - atvira širdies anga tarp dviejų viršutinių uodegų (apačia ~21 scenos px virš ausų galų); kovoje ją
  // užpildydavo galva. Viršutinės (2, 3) pakeltos 34 px, gretimos (1, 4) - 14, kraštinės - 4 (scenos px; šaknys ties klubais tos pačios). Glostant (fold) ir gulantis (c5-c7) - kaip buvo
  var HEART20 = [4, 14, 34, 34, 14, 4];
  function fan(ctx, A, cell, t, name, wind, clearGL, put, fold) {
    var live = A.engine, K = window.KaratekaLiving.KIND, top = A.fan, sl = { c5: .23, c6: .62, c7: 1 }[name] || 0, rows = [];
    var x = cell.hip[0] * .37 + cell.belt[0] * .63 + 5 - sl * 7, y = cell.hip[1] * .45 + cell.belt[1] * .55 + 11 - sl * 8, scale = .478 - .08 * sl, power = .20 + .072 * Math.sin(t * .61);
    clearGL(); live.adj = null; live.draw(t, function () { return { x: 0, y: 0, r: 0 }; }, { wind: wind, view: [W, H], only: function () { return false; } });
    for (var i = 0; i < 6; i++) {
      var a = top[i], b = top[6 + i], side = i < 3 ? -1 : 1, r = [-226, -162, -104, 104, 162, 226][i] * scale * (1 - .24 * (fold || 0)), up = ([-44, -152, -237, -237, -152, -44][i] + FOLD_UP[i] * (fold || 0)) * scale;
      var bx = x + r, by = y + up - 6 - HEART20[i] * (1 - (fold || 0)) * (1 - sl), sway = Math.sin(t * 1.72 - .43 * i) + .6 * Math.cos(t * 2.08 - 2.1 * i) + .8 * wind; bx += sway * 4; by += side * 2.9 * sway;
      var rot = sway * .044;
      if (fold && i < 3) { bx += fold * [39, 20, 7][i]; by -= fold * [13, 0, 0][i]; rot += fold * [.12, 0, 0][i]; }   // glostant kairė grupė pasislenka link galvos (telefone kraštinė uodega neišlenda už ekrano), dešinė - kaip buvo
      if (sl > 0) { var u = i % 3, ax = i < 3 ? [-204, -159, -70][u] : [-6, 98, 143][u], ay = i < 3 ? [-82, -174, -245][u] : [-238, -225, -145][u]; bx += sl * (x + ax * scale - bx); by += sl * (y + ay * scale - by); rot += sl * -.12; }
      var part = Object.assign({}, K.snake, a, { len: a.len * scale, w0: a.w0 * scale, w1: a.w1 * scale, pts: a.pts.map(function (q) { return [(q[0] - a.pts[0][0]) * scale, (q[1] - a.pts[0][1]) * scale]; }), drag: .00016, amp: .072, lag: .57, wind: .034, phase: i * 1.3, weight: .022, flipV: false });
      var ch = live.chain(part, t, function () { return { x: bx, y: by, r: rot }; }, power);
      var len = Math.hypot(bx - x, by - y) || 1, nx = (y - by) / len, ny = (bx - x) / len, c1x = x + r * .38 - 23 * side * sl, c1y = y + up * .12, c2x = bx - .35 * (ch[6][0] - bx), c2y = by - .35 * (ch[6][1] - by);
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (var j = 0; j < 6; j++) { var off = -2 * j; ctx.strokeStyle = FAN[j]; ctx.lineWidth = (part.w0 * 1.68 + 12) * (1 - j * .158); ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(c1x + off * nx, c1y + off * ny, c2x + off * nx, c2y + off * ny, bx + off * nx, by + off * ny); ctx.stroke(); }
      for (j = 0; j < 15; j++) { var o2 = part.w0 * (.79 * Math.sin(j * 2.633 + i * .02)), v = o2 * .93; ctx.strokeStyle = j % 3 === 0 ? '#28182d44' : '#fff6f455'; ctx.lineWidth = 1.1 + .6 * Math.sin(j); ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(c1x + o2 * nx, c1y + o2 * ny, c2x + v * nx, c2y + v * ny, bx + o2 * nx, by + o2 * ny); ctx.stroke(); }
      ctx.restore();
      live.mesh(live.ribbon(ch, part, 0, 1, function (q) { return smooth(q / .14); }), part, t, { burn: .055, alpha: 1 });
      var at = 0, best = Infinity; for (j = 0; j < ch.length; j++) { var dd = Math.hypot(a.pts[j][0] - b.pts[0][0], a.pts[j][1] - b.pts[0][1]); if (dd < best) { best = dd; at = j; } }   // raištelis kabo nuo artimiausio uodegos taško
      var px = ch[at][0] + (b.pts[0][0] - a.pts[at][0]) * scale, py = ch[at][1] + (b.pts[0][1] - a.pts[at][1]) * scale;
      var cord = Object.assign({}, K.cloth, b, { pts: b.pts.map(function (q) { return [(q[0] - b.pts[0][0]) * scale, (q[1] - b.pts[0][1]) * scale]; }), len: b.len * scale, w0: b.w0 * scale, w1: b.w1 * scale, wind: .16, weight: .23, amp: .14, lag: .27, flipV: false });
      rows.push([cord, live.chain(cord, t, function () { return { x: px, y: py, r: 0 }; }, wind)]);
    }
    rows.forEach(function (q) { live.mesh(live.ribbon(q[1], q[0]), q[0], t, { burn: .01, alpha: 1 }); });
    put();
  }

  // R12: glostymas viena ranka (K06, K16, K17). c3 ↔ c4 keitė ir laisvą ranką, veidą, kimono (šuolis 4 kartus per glostymą). Dabar visą glostymą - c3 kūnas ir ta pati laisva ranka,
  // o siekiančios rankos dilbis tik standžiai pasisuka per alkūnę (ne tempimas): from - c3 (K17 pakelta, kad ranka nelįstų į gyvūnėlį), to - c4, tarp jų c3a, c3b, c3c (1/4, 2/4, 3/4).
  // K06: c3 galas 615,344 → ~609,376 (+.22 rad - glosto už ausų, ne pilvą). at - alkūnė, ax - dilbio ašis; dilbis - c3 taškai juostoje išilgai ašies: nuo s0 px (pjūvis tamsiame
  // rankogalyje) iki s1, up px aukštyn, down px žemyn; kūnas - visa kita, 2 px užeina po dilbiu (be siūlės). Alkūnės tarpas užpildomas tuo pačiu dilbio pradžios ruožu (root px),
  // pasuktu mažais žingsniais. join - tik su dilbiu sujungti taškai (kelis lieka kūne). Kas nors nepavyko - lieka c3 ↔ c4
  var BLADE = {
    K06: { at: [468, 333], ax: .0747, from: 0, to: .22, s0: 9, root: 10, s1: 178, up: 17, down: 14, soft: 3 },
    K16: { at: [492, 345], ax: 0, from: 0, to: .31, s0: 3, root: 9, s1: 104, up: 36, down: 17, soft: 2 },
    K17: { at: [474, 366], ax: .218, from: -.16, to: .06, s0: 5, root: 8, s1: 88, up: 14, down: 14, join: 1 }
  }, BID = ['c3a', 'c3b', 'c3c', 'c4'];
  /** Glostymo eilė su tarpinėmis ekspozicijomis: c3 → c4 ir atgal antroje intervalo pusėje (pirma pusė laikoma, kaip piešta), c4 ir prisilietimai - tie patys */
  function strokes(L) {
    var o = [];
    for (var i = 0; i < L.length; i++) {
      o.push(L[i]); var a = L[i][0], b = L[i + 1] && L[i + 1][0], dt = b ? L[i + 1][1] - L[i][1] : 0;
      if (a === 'c3' && b === 'c4' || a === 'c4' && b === 'c3') for (var j = 0; j < 3; j++) o.push([BID[a === 'c3' ? j : 2 - j], L[i][1] + dt * (.55 + .15 * j)]);
    }
    return o;
  }
  /** Scenos taškas p, pasuktas apie alkūnę B.at kampu a */
  function spin(B, p, a) { var x = p[0] - B.at[0], y = p[1] - B.at[1], c = Math.cos(a), s = Math.sin(a); return [B.at[0] + x * c - y * s, B.at[1] + x * s + y * c]; }
  async function blade(A, c, B) {
    var c3 = c.c3; if (!c3 || !c3.img || !c.c4) return false;
    var mk = function () { var v = document.createElement('canvas'); v.width = W; v.height = H; return v; }, keep = [], made = {};
    var S = mk(); keep.push(S);
    try {
      var g = S.getContext('2d', { willReadFrequently: true }); g.drawImage(c3.img, c3.dx, c3.dy, c3.f, c3.h || c3.f);
      var d = g.getImageData(0, 0, W, H).data, N = W * H, band = new Uint8Array(N), cx = B.at[0], cy = B.at[1], ux = Math.cos(B.ax), uy = Math.sin(B.ax), x, y, i, j, s, p;
      for (y = 0, i = 0; y < H; y++) for (x = 0; x < W; x++, i++) {
        if (!d[i * 4 + 3]) continue;
        s = (x - cx) * ux + (y - cy) * uy; p = (y - cy) * ux - (x - cx) * uy;
        if (s >= B.s0 && s <= B.s1 && p >= -B.up && p <= B.down) band[i] = 1;
      }
      var arm = band;
      if (B.join) {   // nuo ašies vidurio per nepermatomus taškus (8 kaimynai), paskui 2 px kraštas - be šešėlio buvusioje vietoje; nesujungtas kelis lieka kūne
        arm = new Uint8Array(N); var Q = new Int32Array(N), q0 = 0, q1 = 0, mid = (B.s0 + B.s1) / 2, seed = -1;
        for (j = 0; j <= Math.max(B.up, B.down) && seed < 0; j++) for (var sg = -1; sg <= 1 && seed < 0; sg += 2) { var sx = Math.round(cx + mid * ux - j * sg * uy), sy = Math.round(cy + mid * uy + j * sg * ux), sk = sy * W + sx; if (band[sk] && d[sk * 4 + 3] > 16) seed = sk; }
        if (seed < 0) return false;
        arm[seed] = 1; Q[q1++] = seed;
        while (q0 < q1) {
          var k = Q[q0++], kx = k % W, ky = (k - kx) / W;
          for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var nx = kx + dx, ny = ky + dy, nk = ny * W + nx; if (nx < 0 || ny < 0 || nx >= W || ny >= H || arm[nk] || !band[nk] || d[nk * 4 + 3] <= 16) continue; arm[nk] = 1; Q[q1++] = nk; }
        }
        for (var r = 0; r < 2; r++) { var add = []; for (i = 0; i < N; i++) if (band[i] && !arm[i]) { x = i % W; if (x > 0 && arm[i - 1] || x < W - 1 && arm[i + 1] || i >= W && arm[i - W] || i + W < N && arm[i + W]) add.push(i); } add.forEach(function (z) { arm[z] = 1; }); }
      }
      var base = g.createImageData(W, H), am = g.createImageData(W, H), rt = g.createImageData(W, H), n = 0;
      for (y = 0, i = 0; y < H; y++) for (x = 0; x < W; x++, i++) {
        var o4 = i * 4; if (!d[o4 + 3]) continue;
        s = (x - cx) * ux + (y - cy) * uy;
        if (B.soft) {   // R13: pjūvis - ne kieta linija: kūnas išnyksta, dilbis atsiranda per soft px, niekur nepiešiama dvigubai
          var w = 0;
          if (arm[i]) w = Math.max(0, Math.min(1, (s - B.s0) / B.soft));
          for (j = 0; j < 3; j++) base.data[o4 + j] = d[o4 + j]; base.data[o4 + 3] = Math.round(d[o4 + 3] * (1 - w));
          if (arm[i]) {
            n++; for (j = 0; j < 3; j++) am.data[o4 + j] = rt.data[o4 + j] = d[o4 + j]; am.data[o4 + 3] = Math.round(d[o4 + 3] * w);
            if (s < B.s0 + B.root) rt.data[o4 + 3] = Math.round(d[o4 + 3] * Math.max(0, Math.min(1, (B.s0 + B.root - s) / 3)));   // šaknies galas - švelnus, ne tamsi juostelė
          }
          continue;
        }
        if (!arm[i] || s < B.s0 + 2) for (j = 0; j < 4; j++) base.data[o4 + j] = d[o4 + j];
        if (arm[i]) { n++; for (j = 0; j < 4; j++) am.data[o4 + j] = d[o4 + j]; if (s < B.s0 + B.root) for (j = 0; j < 4; j++) rt.data[o4 + j] = d[o4 + j]; }
      }
      if (n < 400) return false;   // dilbio nerasta
      var put = function (im) { var v = mk(); keep.push(v); v.getContext('2d').putImageData(im, 0, 0); return v; }, Bs = put(base), As = put(am), Rs = put(rt), O = mk(), o = O.getContext('2d', { willReadFrequently: true }); keep.push(O);
      var turn = function (img, a) { o.save(); o.translate(cx, cy); o.rotate(a); o.translate(-cx, -cy); o.drawImage(img, 0, 0); o.restore(); };
      var list = (B.from ? [['c3', B.from]] : []).concat(BID.map(function (id, e) { return [id, B.from + (B.to - B.from) * (e + 1) / 4]; }));
      for (var e = 0; e < list.length; e++) {
        if (A.dead) return false;
        var th = list[e][1], m = Math.ceil(Math.abs(th) / .035), q;
        o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, W, H);
        if (B.soft) {   // R13: alkūnės tarpas - viena šaknies kopija kiekviename taške (didžiausias permatomumas, ne sluoksnių suma - be tamsaus pleišto), po kūnu
          // šaknies taškai - ne toliau kaip R nuo alkūnės (posūkis atstumo nekeičia): skaičiuojama tik kvadrate aplink ją, ne visoje scenoje
          var R = Math.ceil(Math.sqrt((B.s0 + B.root) * (B.s0 + B.root) + Math.max(B.up, B.down) * Math.max(B.up, B.down)) + 3);
          var bx = Math.max(0, Math.floor(cx - R)), by = Math.max(0, Math.floor(cy - R)), bw = Math.min(W, Math.ceil(cx + R)) - bx, bh = Math.min(H, Math.ceil(cy + R)) - by;
          var U = o.createImageData(bw, bh), u = U.data;
          for (q = 0; q < m; q++) {
            o.clearRect(bx, by, bw, bh); turn(Rs, th * q / m);
            var rq = o.getImageData(bx, by, bw, bh).data; for (i = 3; i < rq.length; i += 4) if (rq[i] > u[i]) { u[i - 3] = rq[i - 3]; u[i - 2] = rq[i - 2]; u[i - 1] = rq[i - 1]; u[i] = rq[i]; }
          }
          o.clearRect(bx, by, bw, bh); o.putImageData(U, bx, by); o.drawImage(Bs, 0, 0);
        } else { o.drawImage(Bs, 0, 0); for (q = 0; q < m; q++) turn(Rs, th * q / m); }
        turn(As, th);
        var px = o.getImageData(0, 0, W, H).data, x0 = W, y0 = H, x1 = -1, y1 = -1;
        for (y = 0, i = 3; y < H; y++) for (x = 0; x < W; x++, i += 4) if (px[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
        if (x1 < 0) return false;
        made[list[e][0]] = Object.assign({}, c3, { img: await cut(O, x0, y0, x1 - x0 + 1, y1 - y0 + 1), dx: x0, dy: y0, f: x1 - x0 + 1, h: y1 - y0 + 1 });   // taškai (galva, diržas, …) - c3: kūnas tas pats
        await nap();
      }
      if (A.dead) return false;
      var gone = [c.c4.img]; if (made.c3) gone.push(c.c3.img);
      Object.keys(made).forEach(function (id) { c[id] = made[id]; }); made = {}; gone.forEach(function (b) { if (b && b.close) b.close(); });
      // gyvūnėlio kakta - tarp c3 ir c4 pirštų, c4 aukštyje (game-ink.js petRoom): CFG taškai pasukti kartu su dilbiu
      var tp = CFG[A.nr] && CFG[A.nr][1], tipAt = function (a) { var z = spin(B, [PX + tp[0][0], FLOOR - tp[0][1]], a); return [Math.round(z[0] - PX), Math.round(FLOOR - z[1])]; };
      if (tp) A.tip = [tipAt(B.from), tipAt(B.to)];
      A.seq = { pet: strokes(SEQ.pet), petsit: strokes(SEQ.petsit) };
      return true;
    } finally {
      Object.keys(made).forEach(function (id) { var b = made[id].img; if (b && b.close) b.close(); });   // nepavyko - laikini paveikslėliai atiduodami
      keep.forEach(function (v) { v.width = v.height = 1; });
    }
  }

  // R13: vieno kadro pataisa iš to paties kovotojo piešinio (vieną kartą įkeliant). edit(g, stage) piešia scenoje; nauja - tik nupiešta dalis, taškai - tie patys.
  // Nepavyko arba nieko nepakeista - lieka originalas; laikina drobė sumažinama, senas paveikslėlis atiduodamas (close)
  async function mend(c, id, edit) {
    var cell = c[id]; if (!cell || !cell.img) return;
    var mk = function () { var v = document.createElement('canvas'); v.width = W; v.height = H; return v; }, keep = [], S = mk(); keep.push(S);
    var stage = function (cl) { var v = mk(); keep.push(v); v.getContext('2d').drawImage(cl.img, cl.dx, cl.dy, cl.f, cl.h || cl.f); return v; };
    try {
      var g = S.getContext('2d', { willReadFrequently: true }); g.drawImage(cell.img, cell.dx, cell.dy, cell.f, cell.h || cell.f);
      if (!edit(g, stage)) return;
      var px = g.getImageData(0, 0, W, H).data, x0 = W, y0 = H, x1 = -1, y1 = -1;
      for (var y = 0, i = 3; y < H; y++) for (var x = 0; x < W; x++, i += 4) if (px[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
      if (x1 < 0) return;
      var img = await cut(S, x0, y0, x1 - x0 + 1, y1 - y0 + 1), old = cell.img;
      c[id] = Object.assign({}, cell, { img: img, dx: x0, dy: y0, f: x1 - x0 + 1, h: y1 - y0 + 1 });
      Object.keys(c).forEach(function (n) { if (c[n] === cell) c[n] = c[id]; });   // R17D3: tas pats kadras kitu vardu (k0 = k7 = s0) - irgi naujas, ne uždarytas
      if (old && old !== img && old.close && !Object.keys(c).some(function (n) { return c[n] && c[n].img === old; })) old.close();
    } finally { keep.forEach(function (v) { v.width = v.height = 1; }); }
  }
  // R17D2-R17D3: K08 (varlė) - inventoriuje (fighters/toad-idle) kiekvienoje pėdoje 3 pirštai su apvaliomis pagalvėlėmis, kovos kadruose - 5 su plėve.
  // Be šviesos paieškos, be lenkimo ir tempimo. Kulkšnis A ir 3 pagalvėlės P (1-a, 3-ia, 5-a) - fiksuoti scenos taškai (824 × 502, .ai/anim/Batch35/R17/D1).
  // Sena pėda ištrinama geometriškai (permatoma): vėduoklė nuo kulkšnies (≥ 9 px) tarp kraštinių pirštų (+5 px) iki pagalvėlių lanko (+12 px) ir
  // diskai aplink pagalvėles. Tada nauja pėda piešiama ant viršaus nuo kulkšnies: plėvė tarp pirštų prie kulkšnies, 3 pirštai tušo kontūru,
  // apvalios pagalvėlės (tušo kontūras, tos pačios spalvos kaip senos pagalvėlės, šešėlis ir blizgesys). Pėda, kuri kitame kadre tik pasislinkusi
  // (spyrių atraminė, c3, c4) - sutapdinama su ta pačia pėda originaliame kadre (ref; tik poslinkis ±align px; nepavyko - nurodytas poslinkis).
  // k0 = k7 = s0 (tas pats kadras) - pataisomi kartu su s0. Pakeltos ir uždengtos pėdos (k2-k6 pakelta, c1, c7) - kol kas originalios.
  var FEET08 = {
    feet: {
      L: { A: [338, 402], P: [[264, 424], [294, 448], [339, 441]] },
      R: { A: [453, 402], P: [[455, 441], [501, 449], [528, 424]] },
      K1: { A: [345, 389], P: [[326, 424], [354, 446], [372, 441]] },   // k1: keliama kairė pėda
      C0L: { A: [341, 405], P: [[272, 430], [299, 450], [341, 441]] },   // c0: ramiai stovint
      C0R: { A: [454, 405], P: [[452, 441], [492, 450], [522, 431]] },
      // c2-c4: sukryžiuotos kojos, pėdos susitinka po diržu
      // keep - stačiakampiai, kurių netrinama (diržas priekyje), nauja pėda juose piešiama UŽ; disc / edge - kraštinių pagalvėlių trynimo spindulys
      // ir paraštė (R17E: 8.5 px - šlaunys virš 313,418 ir 484,420 neįpjaunamos)
      XL: { A: [382, 423], P: [[313, 418], [329, 445], [365, 450]], keep: [[386, 356, 420, 440]], disc: 8.5, edge: 8.5 },
      XR: { A: [405, 423], P: [[430, 449], [465, 444], [484, 420]], keep: [[386, 356, 420, 440]], disc: 8.5, edge: 8.5 },
      // R17D4 (matuota D1): pakeltos pėdos k2-k6 (buvo 4 pagalvėlės). c1 (rankos ant pėdų) ir c7 (pėdą dalinai dengia šlaunis) - originalūs
      K2: { A: [451, 363], P: [[410, 379], [420, 397], [427, 412]] },
      K3: { A: [534, 320], P: [[516, 340], [524, 355], [539, 368]], keep: [[430, 290, 510, 430]] },   // šlaunis ir diržo galai kairėje
      K4: { A: [581, 309], P: [[584, 340], [613, 336], [631, 319]] },
      // R17E: k5 iškelta pėda - senos 3 pagalvėlės aukščiau (iki y 229): wipe - visas stačiakampis išvalomas (ten tik sena pėda)
      K5: { A: [624, 278], P: [[660, 280], [666, 248], [659, 229]], wipe: [[634, 207, 693, 282]] },
      // R17E: k6 - pagalvėlė ne ant diržo galo (534,362), o 545,365; diržo galas ir stovinti koja - keep
      K6: { A: [554, 340], P: [[545, 365], [547, 380], [571, 381]], keep: [[430, 300, 538, 372], [430, 372, 518, 430]] }
    },
    // kadras: [[pėda, ref kadras, poslinkis, jei sutapdinti nepavyko], ...]
    frames: { s0: [['L'], ['R']], k1: [['K1'], ['R', 's0', [0, 0]]], c0: [['C0L'], ['C0R']],
      c2: [['XL'], ['XR']], c3: [['XL', 'c2', [0, 0]], ['XR', 'c2', [0, 0]]], c4: [['XL', 'c2', [0, 0]], ['XR', 'c2', [0, 0]]] },
    align: 10, fit: .5
  };
  ['s1', 's2', 's3', 's4', 's5', 's6', 's7'].forEach(function (id) { FEET08.frames[id] = [['L', 's0', [0, 0]], ['R', 's0', [0, 0]]]; });
  ['k2', 'k3', 'k4', 'k5', 'k6'].forEach(function (id) { FEET08.frames[id] = [['R', 's0', [0, 0]], ['K' + id.slice(1)]]; });   // atraminė + pakelta pėda
  // vidutinė originalo spalva nepermatomų taškų, kuriems ok(r, g, b), apskritimuose (pts, rad); per mažai - null (tada numatyta spalva)
  function tint08(s, pts, rad, ok) {
    var n = 0, R = 0, G = 0, B = 0;
    pts.forEach(function (p) {
      for (var y = Math.round(p[1] - rad); y <= p[1] + rad; y++) for (var x = Math.round(p[0] - rad); x <= p[0] + rad; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H || (x - p[0]) * (x - p[0]) + (y - p[1]) * (y - p[1]) > rad * rad) continue;
        var q = (y * W + x) * 4; if (s[q + 3] > 200 && ok(s[q], s[q + 1], s[q + 2])) { R += s[q]; G += s[q + 1]; B += s[q + 2]; n++; }
      }
    });
    return n >= 12 ? [R / n, G / n, B / n] : null;
  }
  // pėdos stačiakampis ref kadre (pagalvėlės ±12 px, nuo kulkšnies +10 px žemyn)
  function box08(F) {
    var xs = F.P.map(function (p) { return p[0]; }), ys = F.P.map(function (p) { return p[1]; });
    return [Math.max(0, Math.min.apply(null, xs) - 12), Math.max(0, Math.min(F.A[1] + 10, Math.min.apply(null, ys) - 12)), Math.min(W - 1, Math.max.apply(null, xs) + 12), Math.min(H - 1, Math.max.apply(null, ys) + 12)];
  }
  // tik poslinkis: a(x + dx, y + dy) ≈ b(x, y) stačiakampyje box (kas 2 px; alfa ir žalia). e - vidutinis skirtumas 0..2
  function align08(a, b, box, R) {
    var best = null;
    for (var dy = -R; dy <= R; dy++) for (var dx = -R; dx <= R; dx++) {
      var e = 0, n = 0;
      for (var y = box[1]; y <= box[3]; y += 2) {
        var Y = y + dy; if (Y < 0 || Y >= H) continue;
        for (var x = box[0]; x <= box[2]; x += 2) {
          var X = x + dx; if (X < 0 || X >= W) continue;
          var p = (y * W + x) * 4, q = (Y * W + X) * 4, pa = b[p + 3], qa = a[q + 3];
          if (pa < 40 && qa < 40) continue;
          n++; e += Math.abs(pa - qa) + (pa > 200 && qa > 200 ? Math.abs(b[p + 1] - a[q + 1]) : 0);
        }
      }
      if (n >= 80 && (!best || e / n < best.e)) best = { dx: dx, dy: dy, e: e / n };
    }
    if (best) best.e /= 255;
    return best;
  }
  // senos pėdos geometrinis ištrynimas d (permatoma): vėduoklė nuo kulkšnies A (≥ 9 px) tarp kraštinių pagalvėlių (+4 px) iki pagalvėlių lanko
  // (R17D4: +19 px - ir senų 2-os, 4-os pagalvėlių apačia; už kraštinių - +11 px) ir 11 px diskai aplink pagalvėles S. Spalvos nežiūrimos - ištrinama
  // viskas (seni pirštai, kontūrai, blizgesys), išskyrus keep stačiakampius (diržas, šlaunis)
  // R17E: keep stačiakampiuose netrinama nieko (diržas priekyje lieka sveikas); disc / edge - kraštinių pagalvėlių spindulys ir paraštė; wipe - išvalomi visi
  function clear08(d, A, S, opt) {
    var keep = opt.keep || [], wipe = opt.wipe || [], disc = opt.disc || 11, edge = opt.edge || 11;
    var inside = function (L, x, y) { for (var n = 0; n < L.length; n++) { var b = L[n]; if (x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]) return true; } return false; };
    wipe.forEach(function (b) {
      for (var y = Math.max(0, b[1]); y <= Math.min(H - 1, b[3]); y++) for (var x = Math.max(0, b[0]); x <= Math.min(W - 1, b[2]); x++) {
        if (inside(keep, x, y)) continue; var q = (y * W + x) * 4; d[q] = d[q + 1] = d[q + 2] = d[q + 3] = 0;
      }
    });
    var wrap = function (a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
    var mid = Math.atan2(S[1].y - A[1], S[1].x - A[0]);
    var K = S.map(function (p) { return { t: wrap(Math.atan2(p.y - A[1], p.x - A[0]) - mid), rho: Math.hypot(p.x - A[0], p.y - A[1]) }; }).sort(function (a, b) { return a.t - b.t; });
    if (K[2].t - K[0].t < .3 || K[2].t - K[0].t > 2.6 || Math.min(K[0].rho, K[1].rho, K[2].rho) < 20) return null;
    var arc = function (t) {   // pagalvėlių lankas: atstumas nuo kulkšnies tarp pagalvėlių kampų
      if (t <= K[0].t) return K[0].rho;
      if (t >= K[2].t) return K[2].rho;
      var k = t <= K[1].t ? 0 : 1, w = (t - K[k].t) / Math.max(1e-6, K[k + 1].t - K[k].t);
      return K[k].rho + (K[k + 1].rho - K[k].rho) * w;
    };
    var R = Math.ceil(Math.max(K[0].rho, K[1].rho, K[2].rho) + 21), x0 = Math.max(0, Math.floor(A[0] - R)), y0 = Math.max(0, Math.floor(A[1] - R)),
      x1 = Math.min(W - 1, Math.ceil(A[0] + R)), y1 = Math.min(H - 1, Math.ceil(A[1] + R));
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
      var ex = x - A[0], ey = y - A[1], rho = Math.hypot(ex, ey), hit = false;
      for (var j = 0; j < 3 && !hit; j++) hit = Math.hypot(x - S[j].x, y - S[j].y) <= (j === 1 ? 11 : disc);
      if (!hit && rho >= 9) {
        var t = wrap(Math.atan2(ey, ex) - mid), dl = 4 / Math.max(rho, 10);
        if (t >= K[0].t - dl && t <= K[2].t + dl) hit = rho <= (t < K[0].t ? K[0].rho + edge : t > K[2].t ? K[2].rho + edge : arc(t) + 19);
      }
      if (!hit || inside(keep, x, y)) continue;
      var q = (y * W + x) * 4;
      d[q] = d[q + 1] = d[q + 2] = d[q + 3] = 0;
    }
    return true;
  }
  // nauja pėda ant viršaus nuo kulkšnies A: plėvė tarp gretimų pirštų (iki 45 % ilgio, laisvas kraštas įlinkęs, tušo linija), 3 pirštai
  // (tušo kontūras, žalias vidus, blizgesys; šoniniai šiek tiek išlinkę į išorę, plonėja), apvalios pagalvėlės S (tušo kontūras, senų pagalvėlių spalva)
  function paint08(o, A, S, green, pad) {
    var rgb = function (c, k, add) { return 'rgb(' + c.map(function (v) { return Math.round(Math.max(0, Math.min(255, v * k + (add || 0)))); }).join(',') + ')'; };
    var paths = S.map(function (p, i) {
      var vx = p.x - A[0], vy = p.y - A[1], L = Math.hypot(vx, vy), nx = -vy / L, ny = vx / L, side = 0;
      if (i !== 1) side = (S[1].x - A[0]) * nx + (S[1].y - A[1]) * ny > 0 ? -1 : 1;   // nuo vidurinio piršto
      // R17D4: natūralesnė kreivė - lenkiasi arčiau kulkšnies (valdymo taškas 40 % ilgio), šoniniai išlinkę daugiau (9 %), vidurinis beveik tiesus
      // R17E: dar lenktesni (šoniniai 14 %, vidurinis 5 %) - ne tiesūs strypai
      if (i === 1) side = (S[0].x - A[0]) * nx + (S[0].y - A[1]) * ny > 0 ? 1 : -1;
      var bow = i === 1 ? .05 : .14, cx = A[0] + vx * .38 + nx * side * bow * L, cy = A[1] + vy * .38 + ny * side * bow * L, pts = [];
      for (var k = 0; k <= 36; k++) { var t = k / 36, w = 1 - t; pts.push([w * w * A[0] + 2 * w * t * cx + t * t * p.x, w * w * A[1] + 2 * w * t * cy + t * t * p.y, t]); }
      return pts;
    });
    // pusplotis: minkštai platėja prie kulkšnies (be kampuoto trapecijos pagrindo), plonėja link pagalvėlės
    // R17E: sąnario sustorėjimas ties viduriu, tušas kaip teptuko - storesnis viduryje, plonesnis galuose
    var INK = 'rgba(22,35,29,.9)', wid = function (t) { var u = Math.max(0, 1 - t / .18), z = (t - .56) / .13; return 1.6 + 1.1 * (1 - t) * (1 - t) + 1.5 * u * u + .4 * Math.exp(-z * z); };
    var brush = function (t) { return .9 + .7 * Math.sin(Math.PI * Math.min(1, t * 1.15)); };
    o.save(); o.globalCompositeOperation = 'source-over'; o.lineCap = 'round'; o.lineJoin = 'round';
    [[0, 1], [1, 2]].forEach(function (e) {   // plėvė: trumpa (36 %), gilus įlinkis, spalva šviesėja nuo kulkšnies, kraštas - švelni tušo linija
      var a = paths[e[0]], b = paths[e[1]], m = 13, pa = a[m], pb = b[m], k, rad = Math.max(8, Math.hypot(pa[0] - A[0], pa[1] - A[1]) * 1.15);
      var cx = (pa[0] + pb[0]) / 2 * .45 + A[0] * .55, cy = (pa[1] + pb[1]) / 2 * .45 + A[1] * .55, gw = o.createRadialGradient(A[0], A[1], 1, A[0], A[1], rad);
      gw.addColorStop(0, rgb(green, .92)); gw.addColorStop(1, rgb(green, 1.15, 8));
      o.beginPath(); o.moveTo(A[0], A[1]);
      for (k = 1; k <= m; k++) o.lineTo(a[k][0], a[k][1]);
      o.quadraticCurveTo(cx, cy, pb[0], pb[1]);
      for (k = m - 1; k >= 0; k--) o.lineTo(b[k][0], b[k][1]);
      o.closePath(); o.fillStyle = gw; o.fill();
      o.beginPath(); o.moveTo(pa[0], pa[1]); o.quadraticCurveTo(cx, cy, pb[0], pb[1]); o.strokeStyle = 'rgba(22,35,29,.5)'; o.lineWidth = 1; o.stroke();
    });
    o.fillStyle = INK; o.beginPath();   // tušo kontūras - vienas kelias, pirštai susilieja prie kulkšnies
    paths.forEach(function (pts) { pts.forEach(function (q) { var r = wid(q[2]) + brush(q[2]); o.moveTo(q[0] + r, q[1]); o.arc(q[0], q[1], r, 0, 2 * Math.PI); }); });
    o.fill();
    paths.forEach(function (pts) {   // vidus - kiekvienas pirštas su savo perėjimu: tamsesnis prie kulkšnies, šviesesnis link pagalvėlės
      var e = pts[pts.length - 1], gs = o.createLinearGradient(A[0], A[1], e[0], e[1]);
      gs.addColorStop(0, rgb(green, .8)); gs.addColorStop(1, rgb(green, 1.12, 6));
      o.fillStyle = gs; o.beginPath();
      pts.forEach(function (q) { var r = wid(q[2]); o.moveTo(q[0] + r, q[1]); o.arc(q[0], q[1], r, 0, 2 * Math.PI); });
      o.fill();
    });
    // R17E: blizgesys - du teptuko brūkšniai viršutinėje pusėje (ilgas ir trumpas prie pagalvėlės), ne ištisinė linija
    [[.16, .5, 1.1, .5], [.62, .8, .8, .35]].forEach(function (h) {
      o.lineWidth = h[2]; o.strokeStyle = 'rgba(196,232,210,' + h[3] + ')';
      paths.forEach(function (pts) {
        o.beginPath(); var first = true;
        for (var k = 1; k < pts.length - 1; k++) {
          var q = pts[k]; if (q[2] < h[0] || q[2] > h[1]) continue;
          var tx = pts[k + 1][0] - pts[k - 1][0], ty = pts[k + 1][1] - pts[k - 1][1], tl = Math.hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl;
          if (ny > 0) { nx = -nx; ny = -ny; }   // viršutinė piršto pusė
          var X = q[0] + nx * wid(q[2]) * .42, Y = q[1] + ny * wid(q[2]) * .42;
          if (first) { o.moveTo(X, Y); first = false; } else o.lineTo(X, Y);
        }
        o.stroke();
      });
    });
    S.forEach(function (p) {
      var r = 6.8, gr = o.createRadialGradient(p.x - 2.2, p.y - 2.4, .5, p.x, p.y, r);
      o.beginPath(); o.arc(p.x, p.y, r + 1.5, 0, 2 * Math.PI); o.fillStyle = '#16231d'; o.fill();
      gr.addColorStop(0, rgb(pad, 1, 22)); gr.addColorStop(.55, rgb(pad, 1)); gr.addColorStop(1, rgb(pad, .8));
      o.beginPath(); o.arc(p.x, p.y, r, 0, 2 * Math.PI); o.fillStyle = gr; o.fill();
      o.beginPath(); o.arc(p.x - 2.4, p.y - 2.6, 1.5, 0, 2 * Math.PI); o.fillStyle = 'rgba(255,255,255,.8)'; o.fill();
    });
    o.restore();
  }
  // vieno kadro pėdos (list - FEET08.frames[id]); ref - originalūs kadrai (prieš taisant)
  function feet08(g, list, ref) {
    var im = g.getImageData(0, 0, W, H), d = im.data, s = new Uint8ClampedArray(d), todo = [];
    list.forEach(function (job) {
      var F = FEET08.feet[job[0]], off = [0, 0];
      if (!F) return;
      if (job[1]) {
        var a = ref[job[1]] ? align08(s, ref[job[1]], box08(F), FEET08.align) : null;
        off = a && a.e <= FEET08.fit ? [a.dx, a.dy] : (job[2] || [0, 0]);
      }
      var A = [F.A[0] + off[0], F.A[1] + off[1]], S = F.P.map(function (p) { return { x: p[0] + off[0], y: p[1] + off[1] }; });
      // spalvos - iš senos pėdos prieš trinant: pagalvėlių vidurys, plėvė tarp kulkšnies ir pagalvėlių
      var pad = tint08(s, S.map(function (p) { return [p.x, p.y]; }), 4.5, function (r, gg, b) { return r + gg + b >= 420 && gg - r >= 8; }) || [196, 226, 207];
      var green = tint08(s, S.map(function (p) { return [(A[0] + p.x) / 2, (A[1] + p.y) / 2]; }), 10, function (r, gg, b) { return gg - r >= 16 && r + gg + b < 420 && Math.max(r, gg, b) >= 60; }) || [62, 122, 94];
      var move = function (L) { return (L || []).map(function (b) { return [b[0] + off[0], b[1] + off[1], b[2] + off[0], b[3] + off[1]]; }); }, keep = move(F.keep);
      if (clear08(d, A, S, { keep: keep, wipe: move(F.wipe), disc: F.disc, edge: F.edge })) todo.push([A, S, green, pad, keep]);
    });
    if (!todo.length) return false;
    g.putImageData(im, 0, 0);
    var O = document.createElement('canvas'); O.width = W; O.height = H; var o = O.getContext('2d');
    var boxes = function (K) { K.forEach(function (b) { g.rect(b[0], b[1], b[2] - b[0], b[3] - b[1]); }); };
    try {
      todo.forEach(function (f) {   // nauja pėda: ant viršaus, o keep stačiakampiuose (diržas, rankos, šlaunis) - už jų
        o.clearRect(0, 0, W, H); paint08(o, f[0], f[1], f[2], f[3]);
        g.save(); g.beginPath(); g.rect(0, 0, W, H); boxes(f[4]); g.clip('evenodd'); g.drawImage(O, 0, 0); g.restore();
        if (f[4].length) { g.save(); g.beginPath(); boxes(f[4]); g.clip(); g.globalCompositeOperation = 'destination-over'; g.drawImage(O, 0, 0); g.restore(); }
      });
    } finally { O.width = O.height = 1; }
    return true;
  }
  var MEND = {
    // K08 s4: ištiestoje rankoje 3 pirštų galai (s1 - 4). Nykštys su jungtimi prie delno - iš paties s1 (pagalvėlė 477,235 → 459,259, poslinkis -18,+24),
    // tik daugiakampio viduje (be žandikaulio), piešiamas UŽ s4 delnu (destination-over): s4 kontūras ir pirštai lieka viršuje, penkto piršto nėra.
    // R14: +5,+8 nuo R13 - nykštys nebe smiliaus aukštyje (neatrodo kaip ketvirtas pirštas), tarpas iki smiliaus artimesnis s0/s1; jungtis dar giliau po delnu ir riešu
    K08: async function (c) {
      await mend(c, 's4', function (g, stage) {
        if (!c.s1 || !c.s1.img) return false;
        var T = stage(c.s1), t = T.getContext('2d');
        t.globalCompositeOperation = 'destination-in'; shape(t, [[467, 225], [478, 222], [487, 228], [492, 238], [492, 250], [485, 255], [476, 249], [467, 242]]); t.fill();
        g.save(); g.globalCompositeOperation = 'destination-over'; g.drawImage(T, -18, 24); g.restore(); return true;
      });
      // R17D2: 3 pirštai pėdoje (FEET08) - nurodytuose kadruose, prieš RIG (b1..b4, l1 daromi iš jau pataisytų s0, k1).
      // ref - originalūs s0 ir c2 (prieš taisant), su jais sutapdinamos pasislinkusios pėdos kituose kadruose
      var ref = {};
      ['s0', 'c2'].forEach(function (id) {
        var cl = c[id]; if (!cl || !cl.img) return;
        var v = document.createElement('canvas'); v.width = W; v.height = H;
        var t = v.getContext('2d', { willReadFrequently: true }); t.drawImage(cl.img, cl.dx, cl.dy, cl.f, cl.h || cl.f);
        ref[id] = t.getImageData(0, 0, W, H).data; v.width = v.height = 1;
      });
      var ids = Object.keys(FEET08.frames);
      for (var n = 0; n < ids.length; n++) {
        var list = FEET08.frames[ids[n]];   // edit kviečiamas iškart (mend - prieš pirmą await), todėl list - šio kadro
        try { await mend(c, ids[n], function (g) { return feet08(g, list, ref); }); } catch (e) { /* lieka originalus kadras */ }
        await nap();
      }
    },
    // K13 s1: galinė (atraminė) pėda nuslysta 10-14 px į dešinę ir grįžta. Žemiau y 420, x 278-357 - s0 galinė kulkšnis ir pėda; y 420-425 - švelnus perėjimas
    // (kontūrai ten jau sutampa: s1 x 294-330, s0 x 297-332). Kelis, kita koja, galva ir taškai nekeičiami
    K13: function (c) {
      return mend(c, 's1', function (g, stage) {
        if (!c.s0 || !c.s0.img) return false;
        var X0 = 278, X1 = 358, Y0 = 420, F = 5, w = X1 - X0, h = H - Y0, a = g.getImageData(X0, Y0, w, h), b = stage(c.s0).getContext('2d').getImageData(X0, Y0, w, h), p = a.data, q = b.data;
        for (var y = 0, i = 0; y < h; y++) {
          var k = Math.min(1, y / F);
          for (var x = 0; x < w; x++, i += 4) {
            var aa = p[i + 3] * (1 - k), bb = q[i + 3] * k, al = aa + bb;
            if (al < .5) { p[i + 3] = 0; continue; }
            for (var j = 0; j < 3; j++) p[i + j] = Math.round((p[i + j] * aa + q[i + j] * bb) / al);
            p[i + 3] = Math.round(al);
          }
        }
        g.putImageData(a, X0, Y0); return true;
      });
    },
    // R17J2: K37 c7 (miegas lapo kadre; dabartiniame Dojo miegui rodomas kitas piešinys) - po smakru antras baltas smakras virš delno. Išmatuota scenoje
    // (824 × 502, .ai/anim/Batch35/R17/J/K37-c7.png, galvos taškas 505.35, 366.23): trinama tik ši sritis, apačia 376.7 - delno viršus nuo y 377 (x 537-542) lieka visas.
    // Kadras perpiešiamas scenoje kaip žaidime (aukšta kokybė) ir trinamas scenos px, ne 444 px langelyje (ten mastelio keitimas paliestų ir y 377); tik kovotojo paveikslėlyje.
    // Galvos taškas kitur (> 1 px) - kadras nekeičiamas. c0, c2-c4 - kaip buvo
    K37: function (c) {
      return mend(c, 'c7', function (g) {
        var cl = c.c7, hd = cl && cl.head;
        if (!cl || !cl.img || !hd || Math.abs(hd[0] - 505.35) > 1 || Math.abs(hd[1] - 366.23) > 1) return false;
        g.clearRect(0, 0, W, H); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
        g.drawImage(cl.img, cl.dx, cl.dy, cl.f, cl.h || cl.f);
        g.save(); g.globalCompositeOperation = 'destination-out';
        g.fill(new Path2D('M536 370 C551 370 567 372 571 359 L577 359 L577 376.7 L536 376.7Z'));
        g.restore(); return true;
      });
    }
  };

  // R17E: K17 (elnias). Inventoriuje (assets/K17-idle-body.webp) dideli, atgal nušluoti gintariniai ragai liepsnų galais, kovos kadruose - statūs simetriški.
  // Įkeliant vieną kartą, be lenkimo ir tempimo: seni ragai (gintariniai taškai nuo viršaus, sujungti per ≤ 2 px tarpus) su tušo kontūru ir rudu pagrindu
  // ištrinami (R17F: clear17); inventoriaus ragai (tas pats piešinys, spalvos ir tušas) dedami UŽ galvos (destination-over) - ausys, kakta, kumščiai lieka priekyje.
  // Vieta - senų ragų pagrindas (žemiausių 8 eilučių vidurys); mastelis - kūno aukštis nuo ragų pagrindo iki pėdų (s0 ir inventoriaus, foot - jo pėdos), kitiems kadrams
  // pataisytas pagal senų ragų plotą; posūkis - kiek senų ragų masė pasvirusi, palyginti su s0 (s7 galva atlošta; tilt - riba), lean - visi dar truputį atgal.
  // Kadrai frames: k1..k6 gauna s0 galvą per FACES, b1..b4 ir l1 - iš jų, c3a..c4 - iš c3. Ragų nerasta - kadras lieka originalus, be s0 - niekas nekeičiama.
  // Kaklo sruogos: inventoriaus gyvos K17-0..2 (assets/K17-idle.json, atlaso eilutės 0..2; kovoje jų nebuvo) - galvos sruogos už kūno, ta pati forma ir vieta nuo ragų
  // pagrindo kaip inventoriuje; šaknis kiekviename kadre pastumiama į priekį iki kaklo (≤ snap px, 4 px po kraštu) - nekaba ore. Kiekvienam kadrui - pataisa (adj)
  // R17F: seni ragai trinami clear17 (be likučių, iki kailio viršaus; deep - kiek žemiau žemiausio gintarinio taško ieškoma rudo pagrindo), nauji - sink px giliau
  var DEER17 = { cut: 246, foot: 513, span: 120, seed: 45, dil: 2, deep: 6, sink: 6, lean: -.08, tilt: .6, k: [.85, 1.3], snap: 80,
    frames: ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 'c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7'],
    locks: ['K17-0', 'K17-1', 'K17-2'], pace: [2.3, 2.6, 2.05], amp: .24 };
  /** Ragai drobės duomenyse d (w × h, tik eilutės < y1): gintariniai taškai, prasidedantys ne žemiau kaip seed px po aukščiausiu, ir per ≤ 2 px tarpus su jais sujungti
      (ne giliau kaip span px). Grąžina { m: kaukė, b: pagrindas [x, y], c: masės centras, n: taškų } arba null */
  function antlers17(d, w, h, y1) {
    var D = DEER17, hh = Math.min(h, y1), N = w * hh, M = new Uint8Array(N), top = -1, i, x, y;
    for (i = 0; i < N; i++) {
      var k = i * 4, r = d[k], g = d[k + 1], b = d[k + 2];
      if (d[k + 3] > 90 && r >= 80 && r >= g && r - b >= 45 && r - b >= .33 * r) { M[i] = 1; if (top < 0) top = (i / w) | 0; }
    }
    if (top < 0) return null;
    var lim = Math.min(hh, top + D.span), A = new Uint8Array(N), Q = new Int32Array(N), q0 = 0, q1 = 0;
    for (i = top * w; i < Math.min(lim, top + D.seed + 1) * w; i++) if (M[i]) { A[i] = 1; Q[q1++] = i; }
    while (q0 < q1) {
      var p = Q[q0++], px = p % w, py = (p - px) / w;
      for (y = Math.max(0, py - 2); y <= Math.min(lim - 1, py + 2); y++) for (x = Math.max(0, px - 2); x <= Math.min(w - 1, px + 2); x++) { var j = y * w + x; if (M[j] && !A[j]) { A[j] = 1; Q[q1++] = j; } }
    }
    if (q1 < 300) return null;
    var sx = 0, sy = 0, yb = 0, bx = 0, bn = 0;
    for (i = 0; i < q1; i++) { var e = Q[i], ex = e % w, ey = (e - ex) / w; sx += ex; sy += ey; if (ey > yb) yb = ey; }
    for (i = 0; i < q1; i++) { var f = Q[i], fx = f % w; if ((f - fx) / w >= yb - 8) { bx += fx; bn++; } }
    return { m: A, b: [bx / bn, yb], c: [sx / q1, sy / q1], n: q1, top: top };
  }
  /** R17F: seni ragai kadre (d - scena W × H) ištrinami be likučių: rudi / gintariniai taškai, per ≤ 3 px tarpus sujungti su ragų kauke (tamsus pagrindas, šakelės),
      ir 3 px aplink juos (tušas, blizgesys) - bet tik virš kailio: kiekviename stulpelyje iki pirmo balto 5 × 4 kailio lopo (ausis, kakta); 3 eilutės virš jo -
      tik rudi (ausies ir kaktos kontūras lieka). Balti blizgesio ruožai tarp ragų taškų (iš abiejų pusių ≤ 2 px) ir pavieniai rudi taškai virš kailio - irgi.
      Paskui maži atskiri gabalėliai dėžėje (nuolaužos, „kelmeliai“, kabanti šakelė), nesusiję su galva, ištrinami. Grąžina ištrintų taškų skaičių */
  function clear17(d, R) {
    var D = DEER17, A = R.m, N = W * H, x0 = W, x1 = -1, i, j, x, y, n = 0;
    for (i = 0; i < N; i++) if (A[i]) { x = i % W; if (x < x0) x0 = x; if (x > x1) x1 = x; }
    if (x1 < 0) return 0;
    var yb = R.b[1], Y0 = Math.max(0, R.top - 4), Y1 = Math.min(H - 1, yb + D.deep), X0 = Math.max(0, x0 - 24), X1 = Math.min(W - 1, x1 + 24);
    var brown = function (k) { var r = d[k], g = d[k + 1], b = d[k + 2]; return d[k + 3] > 30 && r >= 40 && r >= g && g >= b + 6 && r - b >= 30 && r - b >= .25 * r; };
    var fur = function (k) { var r = d[k], g = d[k + 1], b = d[k + 2]; return d[k + 3] > 200 && Math.max(r, g, b) - Math.min(r, g, b) < 30 && .3 * r + .59 * g + .11 * b > 140; };
    var F = new Uint8Array(N), Q = new Int32Array(N), q0 = 0, q1 = 0;
    for (i = 0; i < N; i++) if (A[i]) { F[i] = 1; Q[q1++] = i; }
    while (q0 < q1) {
      var p = Q[q0++], qx = p % W, qy = (p - qx) / W;
      for (y = Math.max(Y0, qy - 3); y <= Math.min(Y1, qy + 3); y++) for (x = Math.max(X0, qx - 3); x <= Math.min(X1, qx + 3); x++) { j = y * W + x; if (!F[j] && brown(j * 4)) { F[j] = 1; Q[q1++] = j; } }
    }
    var near = new Uint8Array(N);   // ≤ 3 px nuo rudų / gintarinių taškų
    for (i = 0; i < q1; i++) { var e = Q[i], ex = e % W, ey = (e - ex) / W; for (y = Math.max(Y0, ey - 3); y <= Math.min(Y1, ey + 3); y++) for (x = Math.max(X0, ex - 3); x <= Math.min(X1, ex + 3); x++) near[y * W + x] = 1; }
    var top = new Int32Array(W), yz = Math.min(H - 4, Y1 + 30);   // kailio viršus stulpelyje: pirmas 5 × 4 baltas lopas; nėra - Y1 + 1
    for (x = X0; x <= X1; x++) {
      top[x] = Y1 + 1;
      for (y = Y0; y <= yz; y++) {
        var ok = 1; for (var v = 0; v < 4 && ok; v++) for (var u = -2; u <= 2 && ok; u++) { var X = x + u; if (X < 0 || X >= W || !fur(((y + v) * W + X) * 4)) ok = 0; }
        if (ok) { top[x] = y; break; }
      }
    }
    var F2 = function (x, y) { return x >= 0 && x < W && y >= 0 && y < H && F[y * W + x]; };
    for (y = Y0; y <= Y1; y++) for (x = X0; x <= X1; x++) {
      i = y * W + x; var k = i * 4; if (!d[k + 3] || y >= top[x]) continue;
      var cut = F[i] || (y < top[x] - 3 && (brown(k) || near[i] && (!fur(k) ||
        (F2(x - 1, y) || F2(x - 2, y)) && (F2(x + 1, y) || F2(x + 2, y)) || (F2(x, y - 1) || F2(x, y - 2)) && (F2(x, y + 1) || F2(x, y + 2)))));
      if (cut) { d[k + 3] = 0; n++; }
    }
    // atskiri gabalėliai (8 kaimynai, alfa > 30) dėžėje, nesiekiantys jos apačios (Y1) ir šonų, < 1500 taškų - nuolaužos, ne galva ir ne ausis (jos tęsiasi žemyn)
    var BW = X1 - X0 + 1, BH = Y1 - Y0 + 1, L = new Uint8Array(BW * BH), S = new Int32Array(BW * BH);
    for (y = Y0; y <= Y1; y++) for (x = X0; x <= X1; x++) {
      var b0 = (y - Y0) * BW + x - X0; if (L[b0] || d[(y * W + x) * 4 + 3] <= 30) continue;
      var s0 = 0, s1 = 0, low = y, edge = 0; L[b0] = 1; S[s1++] = b0;
      while (s0 < s1) {
        var c = S[s0++], cx = c % BW, cy = (c - cx) / BW;
        if (cy + Y0 > low) low = cy + Y0; if (cx === 0 || cx === BW - 1) edge = 1;
        for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
          var nx = cx + dx, ny = cy + dy; if (nx < 0 || nx >= BW || ny < 0 || ny >= BH) continue;
          j = ny * BW + nx; if (!L[j] && d[((ny + Y0) * W + nx + X0) * 4 + 3] > 30) { L[j] = 1; S[s1++] = j; }
        }
      }
      if (!edge && low < Y1 && s1 < 1500) for (var z = 0; z < s1; z++) { var e2 = S[z], ex2 = e2 % BW; d[(((e2 - ex2) / BW + Y0) * W + ex2 + X0) * 4 + 3] = 0; n++; }
    }
    return n;
  }
  /** Kaukė A ir aplink ją r px nepermatomi ne balto kailio taškai (tušo kontūras, blizgesys) */
  function grow17(A, d, w, h, r) {
    var K = new Uint8Array(w * h);
    for (var i = 0; i < w * h; i++) {
      if (!A[i]) continue; K[i] = 1;
      var x = i % w, y = (i - x) / w;
      for (var Y = Math.max(0, y - r); Y <= Math.min(h - 1, y + r); Y++) for (var X = Math.max(0, x - r); X <= Math.min(w - 1, x + r); X++) {
        var j = Y * w + X, k = j * 4; if (K[j] || !d[k + 3]) continue;
        var lo = Math.min(d[k], d[k + 1], d[k + 2]), hi = Math.max(d[k], d[k + 1], d[k + 2]);
        if (hi - lo >= 24 || .3 * d[k] + .59 * d[k + 1] + .11 * d[k + 2] <= 165) K[j] = 1;
      }
    }
    return K;
  }
  /** Inventoriaus ragai (tik jie, su kontūru) atskiroje drobėje: { img, o: drobės kampas inventoriaus px, b: pagrindas, n } arba null */
  function src17(art) {
    var D = DEER17, w = art.naturalWidth || art.width, h = art.naturalHeight || art.height; if (!w || !h) return null;
    var v = document.createElement('canvas'); v.width = w; v.height = h;
    var g = v.getContext('2d', { willReadFrequently: true }); g.drawImage(art, 0, 0);
    var hh = Math.min(h, D.cut), a = g.getImageData(0, 0, w, hh), d = a.data, R = antlers17(d, w, hh, hh), out = null;
    if (R) {
      var K = grow17(R.m, d, w, hh, D.dil), x0 = w, y0 = hh, x1 = -1, y1 = -1;
      for (var i = 0; i < w * hh; i++) { if (!K[i]) { d[i * 4 + 3] = 0; continue; } var x = i % w, y = (i - x) / w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      g.clearRect(0, 0, w, h); g.putImageData(a, 0, 0);
      var S = document.createElement('canvas'); S.width = x1 - x0 + 1; S.height = y1 - y0 + 1;
      S.getContext('2d').drawImage(v, x0, y0, S.width, S.height, 0, 0, S.width, S.height);
      out = { img: S, o: [x0, y0], b: R.b, n: R.n };
    }
    v.width = v.height = 1; return out;
  }
  async function deer17(A, c, art, rig, parts) {
    var D = DEER17, S = art ? src17(art) : null; if (!S) return false;
    var full = rig && Array.isArray(rig.full) ? rig.full : [], locks = [];
    D.locks.forEach(function (id, j) { var s = full.find(function (q) { return q && q.id === id; }); if (s && Array.isArray(s.pts) && s.pts.length > 1 && s.len > 0) locks.push({ s: s, j: j }); });
    var n0 = parts.length, ref = null, kA = 1, got = {};
    var ang = function (R) { return Math.atan2(R.c[1] - R.b[1], R.c[0] - R.b[0]); };
    var map = function (p, b, rot, k) { var u = (p[0] - S.b[0]) * k, v = (p[1] - S.b[1]) * k, cs = Math.cos(rot), sn = Math.sin(rot); return [b[0] + u * cs - v * sn, b[1] + u * sn + v * cs]; };
    for (var j = 0; j < D.frames.length; j++) {
      var id = D.frames[j]; if (!c[id] || !c[id].img) continue;
      if (A.dead) return false;
      if (id !== 's0' && !ref) break;
      await mend(c, id, function (g) {   // edit kviečiamas iškart (mend - prieš pirmą await), todėl id - šio kadro
        var a = g.getImageData(0, 0, W, H), d = a.data, R = antlers17(d, W, H, H); if (!R) return false;
        if (id === 's0') { ref = R; kA = Math.max(D.k[0], Math.min(D.k[1], (FLOOR - R.b[1]) / (D.foot - S.b[1]))); }
        var da = ang(R) - ang(ref), rot = id === 's0' ? 0 : clamp(.85 * Math.atan2(Math.sin(da), Math.cos(da)), D.tilt), k = kA * Math.max(.88, Math.min(1.12, Math.sqrt(R.n / ref.n)));
        clear17(d, R);   // R17F: seni ragai - be likučių virš ausies ir kaktos
        var roots = locks.map(function (o) {   // kaklo sruogų šaknys - į kaklą (paties kadro taškai, be senų ragų)
          var t = map(o.s.pts[0], R.b, rot, k), x = Math.round(t[0]), y = Math.round(t[1]), s = 0;
          if (y < 0 || y >= H || x < 0) return t;
          while (s <= D.snap && x + s < W && d[(y * W + x + s) * 4 + 3] < 128) s++;
          return s <= D.snap && x + s < W ? [x + s + 4, t[1]] : t;
        });
        g.putImageData(a, 0, 0);
        g.save(); g.globalCompositeOperation = 'destination-over'; g.translate(R.b[0] - Math.sin(rot) * D.sink, R.b[1] + Math.cos(rot) * D.sink); g.rotate(rot + D.lean); g.scale(k, k);   // R17F: sink px giliau - abu pagrindai liečia kaktą
        g.drawImage(S.img, S.o[0] - S.b[0], S.o[1] - S.b[1]); g.restore();
        got[id] = roots;
        return true;
      });
      await nap();
    }
    if (!got.s0 || !locks.length || A.dead) return !!got.s0;
    // kaklo sruogos: forma - s0 (galvos taško atžvilgiu, jo posūkiu), kiekvienam kadrui - pataisa iki jo šaknies (rig9 spyriams ima s0 pataisą, BLADE - c3)
    var s0 = c.s0, r0 = -(s0.rot || 0), c0 = Math.cos(r0), z0 = Math.sin(r0);
    locks.forEach(function (o, n) {
      var t0 = got.s0[n], q0 = map(o.s.pts[0], [0, 0], 0, kA);
      o.pts = o.s.pts.map(function (p) { var q = map(p, [0, 0], 0, kA), x = t0[0] + q[0] - q0[0] - s0.head[0], y = t0[1] + q[1] - q0[1] - s0.head[1]; return [x * c0 - y * z0, x * z0 + y * c0]; });
    });
    Object.keys(got).forEach(function (id) {
      var cell = c[id], a = adjCopy(cell.adj), r = cell.rot || 0, cs = Math.cos(r), sn = Math.sin(r);
      locks.forEach(function (o, n) { var p = o.pts[0], t = got[id][n]; a[n0 + n] = [t[0] - (cell.head[0] + p[0] * cs - p[1] * sn), t[1] - (cell.head[1] + p[0] * sn + p[1] * cs)]; });
      cell.adj = a;
    });
    locks.forEach(function (o, n) {
      var s = o.s;
      parts.push({ amp: D.amp, pace: D.pace[o.j] || 2.3, waves: .95, lag: .34, drag: .00037, wind: .2, weight: -.035, flow: .085, burn: .52, lick: .1924, wisps: s.wisps || 0,
        kind: 'flame', id: s.id, w0: s.w0 * kA, w1: s.w1 * kA, row: s.row, rows: s.rows || 8, front: false, phase: s.phase || 0, seed: s.seed || 0, len: s.len * kA,
        pts: o.pts, anchor: 'head', flipV: false, _i: n0 + n });
    });
    return true;
  }

  // R17E: inventoriaus gyvos sruogos, kurių kovoje nebuvo (assets/Kxx-idle.json full[id]). K14 (tengu) - kabantys sparnų plunksnų kuokštai K14-4..6:
  // kovoje nugaros pusėje (priekyje jie būtų už sulenktos rankos ir kelnių - nesimatytų) - nuo nugaros peties ir alkūnės (torso) ir nuo nugaros klubo (hip), kabo atgal
  // ir žemyn. an - tvirtinimo taškas, off - šaknis nuo jo s0 kadre (scenos px), mirror - forma veidrodinė (inventorius žiūri į kairę, kaip galvos sruogos),
  // k - mastelis (kaip galvos sruogų), w - pločio daugiklis. Šaknis kiekviename kadre - kūne (ore: iki 60 px į priekį, tada atgal, tada žemyn), pataisa - per adj
  var EXTRA = { K14: { k: .87, w: 1.05, burn: .6, amp: .24, list: [
    { id: 'K14-4', an: 'torso', off: [-34, -6] }, { id: 'K14-5', an: 'torso', off: [-30, 16] }, { id: 'K14-6', an: 'hip', off: [-40, 6], mirror: 1 }] } };
  /** Šaknies taškas x, y kūne (nepermatomas, ≥ 128): jei ore - artimiausias kūno taškas į priekį (+4 px į vidų), atgal, žemyn; nėra - tas pats */
  function inBody(g, x, y) {
    var X = Math.round(x), Y = Math.round(y), s; if (Y < 0 || Y >= H || X < 0 || X >= W) return [x, y];
    var row = g.getImageData(0, Y, W, 1).data, on = function (q) { return q >= 0 && q < W && row[q * 4 + 3] >= 128; };
    if (on(X)) return [x, y];
    for (s = 1; s <= 60; s++) if (on(X + s)) return [X + s + 4, y];
    for (s = 1; s <= 60; s++) if (on(X - s)) return [X - s - 4, y];
    var col = g.getImageData(X, Y, 1, Math.min(60, H - Y)).data;
    for (s = 1; s < col.length / 4; s++) if (col[s * 4 + 3] >= 128) return [x, Y + s + 4];
    return [x, y];
  }
  function extra(c, rig, parts, X) {
    var full = rig && Array.isArray(rig.full) ? rig.full : [], n0 = parts.length, list = [];
    X.list.forEach(function (e) { var s = full.find(function (q) { return q && q.id === e.id; }); if (s && Array.isArray(s.pts) && s.pts.length > 1 && s.len > 0) list.push({ e: e, s: s }); });
    if (!list.length) return false;
    var v = document.createElement('canvas'); v.width = W; v.height = H; var g = v.getContext('2d', { willReadFrequently: true });
    var rk = function (an) { return an === 'torso' ? .58 : 0; };   // kaip draw(): liemuo sukasi .58 kadro posūkio, klubai - ne
    try {
      Object.keys(c).forEach(function (id) {
        var cell = c[id]; if (!/^(s[0-7]|k[1-6]|c[0-7])$/.test(id) || !cell || !cell.img) return;   // k0, k7 - tas pats s0 objektas
        g.clearRect(0, 0, W, H); g.drawImage(cell.img, cell.dx, cell.dy, cell.f, cell.h || cell.f);
        var a = adjCopy(cell.adj);
        list.forEach(function (o, n) {
          var P = cell[o.e.an]; if (!P) return;
          var r = rk(o.e.an) * (cell.rot || 0), cs = Math.cos(r), sn = Math.sin(r), x = P[0] + o.e.off[0] * cs - o.e.off[1] * sn, y = P[1] + o.e.off[0] * sn + o.e.off[1] * cs, t = inBody(g, x, y);
          a[n0 + n] = [t[0] - x, t[1] - y];
        });
        cell.adj = a;
      });
    } finally { v.width = v.height = 1; }
    list.forEach(function (o, n) {
      var s = o.s, e = o.e, p0 = s.pts[0], mx = e.mirror ? -1 : 1;
      parts.push({ amp: X.amp, pace: 2.2 + .25 * n, waves: .95, lag: .34, drag: .00054, wind: .2, weight: -.035, flow: .085, burn: X.burn, lick: .1924, wisps: s.wisps || 0,
        kind: 'flame', id: s.id, w0: s.w0 * .935 * X.w, w1: s.w1 * .935 * X.w, row: s.row, rows: s.rows || 8, front: false, phase: s.phase || 0, seed: s.seed || 0, len: s.len * X.k,
        pts: s.pts.map(function (p) { return [e.off[0] + mx * (p[0] - p0[0]) * X.k, e.off[1] + (p[1] - p0[1]) * X.k]; }), anchor: e.an, flipV: !!e.mirror, _i: n0 + n });
    });
    return true;
  }

  // R17F: K23 (rašalo drakonas). Kovoje uodega K23-6 - tos pačios formos kaip inventoriuje, bet šaknis buvo ties diržu (klubo taškas), todėl vija kildavo palei
  // nugarą iki galvos aukščio ir jos S dalis bei žiedas atsidurdavo ties petimi ir krūtine (pro tarpą tarp sulenktos rankos ir liemens atrodė priekyje).
  // Inventoriuje (assets/K23-idle.json, K23-idle-body.webp) šaknis - galinės šlaunies gale, ~30 px po diržu ir ~90 px už mazgo; vija - už nugaros, už siluetes.
  // Kiekviename stovėsenos, spyrio ir sėdėjimo kadre šaknis perkeliama ten pat: off - nuo klubo taško (s0: diržo mazgas 399.7,310.5, klubas 360,320.4;
  // kovos mastelis ~1.03 inventoriaus, kaip uodegos ilgis 270 / 265). Šaknis - m px į vidų nuo kūno galinio krašto toje eilutėje (ore - iki 60 px į priekį,
  // kūne - iki 30 px atgal): nekaba ore ir judant (klubo taškas atsilieka ≤ 17 px) neišlenda bukas galas. Forma, tekstūra, svyravimas - tie patys.
  // Gulint (c6, c7) - kaip buvo (kūnas gulsčias, klubo taškas viršuje). Pataisa - per adj
  // R17H: tarpiniai kadrai (b1..b4, l1) - savo šaknis (antras reroot po rig9; iki R17H - s0 pataisa + kadro poslinkis, o pasisukęs kūnas ten jau kitur - tarpas
  // tarp uodegos ir šlaunies). PIN - klubo šaknis nebeatsilieka nuo nupiešto klubo (draw: lx = ly = 0; iki R17H realiu laiku ≤ 17 / 14 px už kūno - k1-k3
  // tarpas 8-11 px). Inercija - ta pati: grandys seka praeities klubo taškus (at(q))
  var ROOT = { 'K23-6': { off: [-56, 21], m: 16, re: /^(s[0-7]|k[1-6]|b[1-4]|l1|c[0-5])$/ } }, PIN = { K23: 1 };
  function reroot(c, parts, only) {   // only - tik šie kadrai (po rig9 - tarpiniai)
    var list = parts.filter(function (s) { return ROOT[s.id] && s._i != null && Array.isArray(s.pts) && s.pts.length; }); if (!list.length) return false;
    var v = document.createElement('canvas'); v.width = W; v.height = H; var g = v.getContext('2d', { willReadFrequently: true });
    try {
      Object.keys(c).forEach(function (id) {
        if (only && !only.test(id)) return;
        var cell = c[id], on = list.filter(function (s) { return ROOT[s.id].re.test(id); }); if (!cell || !cell.img || !on.length) return;   // k0, k7 - tas pats s0 objektas
        g.clearRect(0, 0, W, H); g.drawImage(cell.img, cell.dx, cell.dy, cell.f, cell.h || cell.f);
        var a = adjCopy(cell.adj);
        on.forEach(function (s) {
          var o = ROOT[s.id], P = cell[s.anchor]; if (!P) return;
          var x = P[0] + o.off[0], y = P[1] + o.off[1], X = Math.round(x), Y = Math.round(y);
          if (Y >= 0 && Y < H) {   // e - kūno galinis kraštas toje eilutėje: ore - iki 60 px į priekį, kūne - iki 30 px atgal (giliau - lieka kur buvo)
            var row = g.getImageData(0, Y, W, 1).data, solid = function (q) { return q >= 0 && q < W && row[q * 4 + 3] >= 128; }, e = -1, k;
            if (!solid(X)) { for (k = 1; k <= 60; k++) if (solid(X + k)) { e = X + k; break; } }
            else { e = X; for (k = 1; k <= 30 && solid(X - k); k++) e = X - k; if (solid(e - 1)) e = -1; }
            if (e >= 0) x = e + o.m;
          }
          a[s._i] = [x - (P[0] + s.pts[0][0]), y - (P[1] + s.pts[0][1])];   // hip - be posūkio (draw: rk 0)
        });
        cell.adj = a;
      });
    } finally { v.width = v.height = 1; }
    return true;
  }

  // R17B: K15 diržo galai (motion.json K15-4, K15-5 - .ai/anim/Batch35/R17/tails15.cjs) pakelto kelio (k3-k6) ir pritūpimo (c1) kadruose piešiami už kūno:
  // nekabo ant pakelto kelio, bet neišnyksta (judesys tęsiasi). Kituose kadruose - priekyje, kaip namie (c2-c4 - trumpi, LAP)
  var UNDER = { K15: /^(k[3-6]|c1)$/ };
  // R17H: pakelto kelio kadruose (re) priekyje dar - trumpa galų pradžia nuo mazgo (upto ilgio dalies), gale švelniai išnyksta (soft): galai nedingsta visai,
  // o toliau eina už keliamo kelio (visas galas - už kūno, kaip R17B). Tekstūra, plotis, svyravimas - tų pačių sruogų
  var STUB = { K15: { re: /^k[3-6]$/, upto: .3, soft: .12 } };
  // R17B2: sukryžiuotomis kojomis (c2-c4) K15 galai priekyje, bet trumpi: nuo mazgo ~18 px žemyn ir sulenkti į priekį ant kelių (taškai - nuo diržo taško,
  // tos pačios šaknys kaip motion.json K15-4 / K15-5; tekstūra, plotis, vėjas ir svyravimas - tų pačių sruogų)
  // R17C: an - kurio taško sruogos (numatyta 'belt'); įrašas gali būti funkcija (taškai skaičiuojami įkeliant); set[id] = { w: pločio daugiklis, transfer: mosto stiprumas }
  var LAP = { K15: { re: /^c[2-4]$/,
    'K15-4': [[0.13, 8], [-0.4, 13], [-0.6, 18], [0.2, 23], [2.2, 27.3], [5.4, 30.6], [9.4, 32.6], [13.8, 33.6]],
    'K15-5': [[7.87, 8], [9.1, 12.8], [10.4, 17.5], [12.2, 22], [14.9, 25.8], [18.5, 28.7], [22.6, 30.6], [27, 31.6]] },
    // R17C: K11 (ledo drakonas) stovint (s, k, b) - uodega K11-0 buvo žiedas apie patį klubo tašką, todėl beveik visa slėpėsi už galinės šlaunies.
    // Dabar kaip inventoriuje: nuo klubo galo (po švarko kraštu) kotas į kairę ir žemyn, tada baltas žiedas ~80 px už klubo - vija aukštyn, per viršų, galas į vidų.
    // Ta pati sruoga (tekstūra, šaknis, svyravimas), tik forma. Vis dar už kūno - kelnių ledo raštas neuždengiamas. Sėdint ir pritūpus (c0..c7) - kaip buvo.
    // R17C2: pilnas purus C kaip inventoriuje - plotis × 1.15 (buvo .62 - plona virvutė), spindulys 40 → 33 (skylė ~42 px), centras arčiau klubo aukščio,
    // lankas 230° (90° → 320°): galas baigiasi viršuje dešinėje ir neužsidaro ant koto; mostas .4
    K11: { an: 'hip', re: /^(s[0-7]|k[0-7]|b[1-4]|l1)$/, set: { 'K11-0': { w: 1.15, transfer: .4 } },
      'K11-0': function () { return curl({ root: [-17, 4], c: [-79, 2], r: [40, 33], a: [90, 320], n: 26 }); } } };
  /** R17C: uodegos vija nuo klubo taško: root - šaknis, c - žiedo centras nuo šaknies, r - spindulys pradžioje ir gale, a - kampai (°, 90 - apačia, didėja pagal
      laikrodžio rodyklę ekrane), n - atkarpų skaičius. Kotas - kreivė iki žiedo apačios (ateina horizontaliai); taškai tolygūs (grandinė ilgį dalija po lygiai) */
  function curl(o) {
    var R = o.root, C = [R[0] + o.c[0], R[1] + o.c[1]], B = [C[0], C[1] + o.r[0]], Q = [B[0] + .45 * (R[0] - B[0]), B[1]], dense = [], j;
    for (j = 0; j <= 20; j++) { var u = j / 20, v = 1 - u; dense.push([v * v * R[0] + 2 * u * v * Q[0] + u * u * B[0], v * v * R[1] + 2 * u * v * Q[1] + u * u * B[1]]); }
    for (j = 1; j <= 60; j++) { var k = j / 60, a = (o.a[0] + (o.a[1] - o.a[0]) * k) * Math.PI / 180, r = o.r[0] + (o.r[1] - o.r[0]) * k; dense.push([C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)]); }
    var acc = [0]; for (j = 1; j < dense.length; j++) acc.push(acc[j - 1] + Math.hypot(dense[j][0] - dense[j - 1][0], dense[j][1] - dense[j - 1][1]));
    var L = acc[acc.length - 1], out = [], i = 0;
    for (j = 0; j <= o.n; j++) {
      var d = L * j / o.n; while (i < acc.length - 2 && acc[i + 1] < d) i++;
      var f = (d - acc[i]) / (acc[i + 1] - acc[i] || 1); out.push([dense[i][0] + (dense[i + 1][0] - dense[i][0]) * f, dense[i][1] + (dense[i + 1][1] - dense[i][1]) * f]);
    }
    return out;
  }
  var ACT = {};
  /** Įkelia vieno kovotojo lapus ir sruogų tekstūrą. base - lapų aplankas (…/actions/cels/?v=), live - gyvų duomenų (…/assets/?v=). Pažadas: true - paruošta */
  function load(nr, base, live) {
    if (!CFG[nr]) return Promise.resolve(false);
    var A = ACT[nr]; if (A) return A.promise;
    A = ACT[nr] = { nr: nr, state: 1, cfg: CFG[nr] };
    A.promise = (async function () {
      try {
        var M = await motion(base), act = M.actors && M.actors[nr];
        if (!act || !act.anchors || !act.frames || !Array.isArray(act.parts)) throw Error('anchors unavailable');
        var got = await Promise.all([img(url(live, nr + '-idle-atlas.webp')), img(url(base, nr + '-strike.webp')), img(url(base, nr + '-kick.webp')), img(url(base, nr + '-calm.webp')),
          nr === 'K20' ? json(url(live, nr + '-idle.json'), 'rig') : nr === 'K17' || EXTRA[nr] ? json(url(live, nr + '-idle.json'), 'rig').catch(() => null) : null,   // R17E: K17 kaklo sruogos, EXTRA
          nr === 'K37' ? img(url(live, 'K37-idle-still.webp')).catch(() => null) :
            nr === 'K24' || nr === 'K17' || headOn(nr) ? img(url(live, nr + '-idle-body.webp')).catch(() => null) : null,
          nr === 'K24' ? img(url(live, 'K24-meditate-body.webp')).catch(() => null) : null]);
        if (A.dead) return false;
        if (nr === 'K20') { var full = got[4] && got[4].full; if (!full || full.length < 12) throw Error('tails unavailable'); A.fan = full; }
        var g = ensureGL(), parts = act.parts.map(function (s, i) { var q = flame(Object.assign({}, s, { _i: i }), FLAME[nr]); return TAIL[q.id] ? tail(q, TAIL[q.id]) : q; });   // kopijos: taškų masyvas pakeičiamas nauju, ne perrašomas; R17D: TAIL
        if (FULL[nr]) parts = parts.concat(twins(parts, FULL[nr]));   // R17C: K01 vešlesni karčiai (dvynės - po motinų, jau ištemptos kaip jos)
        parts = parts.concat(split(parts));   // R17F: K22 straublio vija priešais delną (SPLIT)
        if (!parts.length && !A.fan) throw Error('no strands');
        var c = await cells(A, got.slice(1, 4), act, got[5], got[6]); if (!c || A.dead) return false;
        if (nr === 'K26') { try { await ring26(c); } catch (e) { /* lieka originalus s1 */ } }   // R11: peties žiedas s1 kadre
        if (MEND[nr]) { try { await MEND[nr](c); } catch (e) { /* lieka originalus kadras */ } }   // R13: K08 nykštys s4, K13 galinė pėda s1
        if (nr === 'K17') { try { await deer17(A, c, got[5], got[4], parts); } catch (e) { /* lieka originalūs kadrai */ } }   // R17E: inventoriaus ragai ir kaklo sruogos (prieš BLADE ir rig9)
        if (EXTRA[nr]) { try { extra(c, got[4], parts, EXTRA[nr]); } catch (e) { /* be papildomų sruogų */ } }   // R17E: K14 kabantys plunksnų kuokštai
        if (parts.some(function (s) { return ROOT[s.id]; })) { try { reroot(c, parts); } catch (e) { /* šaknis - kaip buvo */ } }   // R17F: K23 uodega nuo galinės šlaunies
        if (BLADE[nr] && !parts.some(function (s) { return s.anchor === 'arm'; })) { try { await blade(A, c, BLADE[nr]); } catch (e) { /* lieka c3 ↔ c4 */ } }   // R12: glosto viena ranka (K06, K16, K17)
        A.art = HEADS[nr] ? got[5] : null;   // R17A: inventoriaus galva spyrio kadrams (tik įkeliant)
        var rigged = await rig9(A, c, parts); A.art = null;
        if (!rigged) return false;   // R9: tas pats veidas spyryje ir tarpiniai kadrai
        if (parts.some(function (s) { return ROOT[s.id]; })) { try { reroot(c, parts, /^(b[1-4]|l1)$/); } catch (e) { /* kaip s0 */ } }   // R17H: tarpinių kadrų šaknis - nuo jų pačių šlaunies
        A.has = {}; parts.forEach(function (s) { A.has[s.anchor + (s.front ? 1 : 0)] = 1; if (UNDER[nr] && s.anchor === 'belt') A.has.belt0 = 1; });
        if (LAP[nr]) {   // R17B2: trumpos sulenktos tų pačių galų formos sėdėjimui; R17C: K11 uodegos vija stovint (kitas taškas, taškai skaičiuojami)
          var LP = LAP[nr], lan = LP.an || 'belt';
          A.lap = {}; parts.forEach(function (s) {
            var q = LP[s.id]; if (typeof q === 'function') q = q(s); if (!q || s.anchor !== lan) return;
            var o = Object.assign({}, s, { pts: q, len: q.reduce(function (m, p, i) { return i ? m + Math.hypot(p[0] - q[i - 1][0], p[1] - q[i - 1][1]) : 0; }, 0) }), z = LP.set && LP.set[s.id];
            if (z && z.w) { o.w0 = s.w0 * z.w; o.w1 = s.w1 * z.w; }
            if (z && z.transfer != null && s.transfer) o.transfer = z.transfer;
            A.lap[s.id] = o;
          });
          if (!Object.keys(A.lap).length) A.lap = null;
        }
        A.cells = c; A.engine = new (inkClass())(g, got[0], parts); A.gl = g; A.state = 2; return true;
      } catch (e) { A.state = 3; A.error = e && e.message || String(e); return false; }
    })();
    return A.promise;
  }
  function release(nr) {
    var A = ACT[nr]; if (!A) return; delete ACT[nr]; A.dead = 1;
    if (A.engine && A.gl === gl && gl && !gl.isContextLost()) { try { gl.deleteTexture(A.engine.tex); gl.deleteBuffer(A.engine.buf); gl.deleteProgram(A.engine.p); } catch (e) { } }
    if (A.cells) Object.keys(A.cells).forEach(function (id) { var b = A.cells[id].img; if (b && b.close) b.close(); });
    A.cells = A.engine = A.fan = null; if (!Object.keys(ACT).length && glc) glc.width = glc.height = 1;
  }
  /** Palieka tik nurodytus (dar besikraunantys nepaliečiami) */
  function keep(set) { Object.keys(ACT).forEach(function (nr) { if (!(set && set[nr]) && ACT[nr].state !== 1) release(nr); }); }

  /** o: {nr, seq: punch|kick|block|hit|pet|rest|calm, phase(s) → 0..1, time, t0 (s), k, facing, reduced, prev - ankstesnė seka {seq, t0, phase} arba null} */
  function draw(ctx, o) {
    var A = ACT[o.nr], S = A && seqOf(A, o.seq); if (!A || A.state !== 2 || !S || A.gl !== gl || !gl || gl.isContextLost()) return false;
    var t = o.time - T0, t0 = (o.t0 || o.time) - T0, pv = o.prev && seqOf(A, o.prev.seq) && typeof o.prev.phase === 'function' ? o.prev : null;
    var rotOf = function (e, an) { return an === 'head' && e.hrot != null ? e.hrot : (e.rot || 0); };   // R9: spyryje galva sukasi kaip s0 veidas, liemuo - kaip kūnas
    var base = function (seq) { return seq === 'med' || seq === 'petsit' ? 'c2' : seq === 'sleep' ? 'c7' : seq === 'pet' || seq === 'calm' ? 'c0' : 's0'; };
    var pick = function (L, ph, q) { var p = o.impact && q === t ? .4 : ph(q + T0), id = L[0][0]; for (var i = 1; i < L.length && L[i][1] <= p; i++) id = L[i][0]; return id; };
    // iki šios sekos - ankstesnė (jos gale ramus kadras): sruogos atsilieka tolygiai ir pasibaigus judesiui, ir prasidedant kitam
    var key = function (q) { if (q >= t0) return pick(S, o.phase, q); if (!pv) return base(o.seq); return q < pv.t0 - T0 ? base(pv.seq) : pick(seqOf(A, pv.seq), pv.phase, q); };
    var name = key(t), cell = A.cells[name]; if (!cell) return false;
    // sruogų laikrodis vienas visam laikui (ne nuo judesio pradžios) - tarp judesių ir ramybėje nešokinėja; sumažinus judesį - lėtesnis
    var k = o.k, f = o.facing < 0 ? -1 : 1, w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k)), red = !!o.reduced, tt = red ? t * .4 : t, wind = -.7 + .23 * Math.sin(tt * 1.52);
    if (glc.width < w) glc.width = w; if (glc.height < h) glc.height = h;
    var clearGL = function () { var y0 = glc.height - h; gl.viewport(0, y0, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST); };
    // Both layers already have the exact physical canvas dimensions. Avoid
    // resampling a full WebGL texture for fractional logical coordinates.
    var put = function () {
      ctx.save(); ctx.setTransform(f, 0, 0, 1, f > 0 ? 0 : w, 0);
      ctx.drawImage(glc, 0, 0, w, h, 0, 0, w, h); ctx.restore();
    };
    // Šaknys kaip K25 (game-k25.js dynamics): 7 laiko taškai ±111 ms (svoriai 1,3,6,8,6,3,1), tik praeitis (iki t). Šaknis prie nupiešto taško - ne toliau nei 7/4 px
    // (plaukai), 17/14 (klubai - uodega), diržas - prisegtas; atsilikimas × .38 / .31. Posūkis tolygus tuo pačiu vidurkiu. Skaičiuojama vieną kartą kiekvienam laiko taškui
    var W7 = [1, 3, 6, 8, 6, 3, 1], memo = {}, avg = function (q, an) {
      var mk = an + Math.round(q * 1e4), v = memo[mk]; if (v) return v; var sx = 0, sy = 0, sr = 0;
      for (var j = -3; j <= 3; j++) { var e = A.cells[key(Math.min(q + j * .037, t))], p = e[an], w = W7[j + 3] / 28; sx += w * p[0]; sy += w * p[1]; sr += w * rotOf(e, an); }
      return (memo[mk] = [sx, sy, sr]);
    };
    var pass = function (front) {
      var painted = false; A.engine.adj = cell.adj;
      ['head', 'hip', 'belt', 'face', 'arm', 'torso'].forEach(function (an) {
        if (!A.has[an + (front ? 1 : 0)]) return;
        if (an === 'belt' && (/^c[5-7]$/.test(name) || (name === 'k3' && o.nr === 'K12'))) return;   // diržo galai paslėpti ten pat, kur studijoje
        var x = cell[an], rk = an === 'head' ? 1 : an === 'torso' ? .58 : 0, pin = an === 'hip' && PIN[o.nr];   // R17H: PIN - klubo šaknis prisegta
        var lx = pin ? 0 : an === 'hip' ? 17 : an === 'belt' ? 0 : 7, ly = pin ? 0 : an === 'hip' ? 14 : an === 'belt' ? 0 : 4, at;   // galva ir veidas - v2.26 švelnus atsilikimas (≤ 7/4 px; visiškai prisegus spyrių siluetai išsiskyrė labiau)
        if (red) { var r0 = rk * rotOf(cell, an); at = function () { return { x: x[0], y: x[1], r: r0 }; }; }
        else {
          // šaknies posūkis - lygiai nupieštos galvos (neatitrūksta); galai seka tolygų posūkių vidurkį
          var p0 = avg(t, an), rx = x[0] + clamp(p0[0] - x[0], lx), ry = x[1] + clamp(p0[1] - x[1], ly), r1 = rk * rotOf(cell, an);
          at = function (q) { if (q >= t) return { x: rx, y: ry, r: r1 }; var v = avg(q, an); return { x: rx + .38 * (v[0] - p0[0]), y: ry + .31 * (v[1] - p0[1]), r: r1 + rk * (v[2] - p0[2]) }; };
        }
        var under = an === 'belt' && UNDER[o.nr] && UNDER[o.nr].test(name);   // R17B: šiuose kadruose diržo galai - už kūno
        var stub = under && front && STUB[o.nr] && STUB[o.nr].re.test(name) ? STUB[o.nr] : null;   // R17H: ir priekyje - trumpa pradžia nuo mazgo
        if (under && front && !stub) return;
        if (!painted) { clearGL(); painted = true; }
        A.engine.lap = A.lap && an === (LAP[o.nr].an || 'belt') && LAP[o.nr].re.test(name) ? A.lap : null;   // R17B2: sėdint - trumpi ant kelių; R17C: K11 uodegos vija stovint
        A.engine.stub = stub;
        A.engine.draw(tt, at, { wind: wind, view: [W, H], only: function (s) { return s.anchor === an && (stub ? !!s.front : under ? !front : !!s.front === front); } });
        A.engine.lap = null; A.engine.stub = null;
      });
      if (painted) put();
    };
    ctx.save(); ctx.setTransform(f * k, 0, 0, k, f > 0 ? 0 : w, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    if (A.fan) {   // glostant: sklandžiai suglaudžiama įeinant į c2 ir išskleidžiama grįžtant į c1 (pagal glostymo fazę); kovoje ir ramiai - kaip buvo
      var pt = o.seq === 'pet' || o.seq === 'petsit', pp = pt ? o.phase(t + T0) : 0, fold = pt ? smooth((pp - .06) / .09) * (1 - smooth((pp - .80) / .10)) : 0;
      fan(ctx, A, cell, tt, name, wind, clearGL, put, fold);
    }
    pass(false);
    ctx.drawImage(cell.img, cell.dx, cell.dy, cell.f, cell.h || cell.f);   // R9 kadrai - savo pločio ir aukščio (h), kiti kvadratiniai; vienas kūnas: smūgio akimirką be blankių ankstesnių kadrų (jie rodė antrą galvą ir kūną)
    pass(true);
    ctx.restore();
    return name;
  }
  window.KaratekaCels = Object.freeze({
    ids: Object.keys(CFG), load: load, draw: draw, keep: keep, release: release,
    state: function (nr) { return ACT[nr] ? ACT[nr].state : 0; }, error: function (nr) { return ACT[nr] && ACT[nr].error || ''; },
    count: function () { return Object.keys(ACT).length; }, tip: function (nr) { return ACT[nr] && ACT[nr].tip || (CFG[nr] ? CFG[nr][1] : null); }, reach: function (nr) { return ACT[nr] && ACT[nr].reach || 0; },
    stage: function (nr) { return CFG[nr] ? { W: W, H: H, PX: PX, FLOOR: FLOOR, height: CFG[nr][0] } : null; }
  });
})();
