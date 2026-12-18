// Naujienos ir Pamokos (body.fono-slinktis): fono piešinys lėtai slenka kartu su puslapiu - viršuje matosi dangus, apačioje žemė.
// Piešinį ketvirčiu aukštesnį už ekraną padaro themes.css (apačios atsarga - padding); čia kartą per kadrą nustatomas tik jo poslinkis --fs-y.
// Atsargos nėra (mažiau judesio, sena naršyklė) - nieko nedaroma, piešinys stovi vietoje.
// v2.25 Dojo vieta (assets/vietos.js page()): tas pats vaizdas, kaip Dojo, ir stovi vietoje; gilus piešinys (--gylis: 2) - slenkant leidžiamasi jo apatine puse,
// iki vienos scenos aukščio (trumpame puslapyje - mažiau). Kamera perskaičiuojama tik pasikeitus langui, slenkant - tik poslinkis.
(function () {
  var b = document.body;
  if (!b || !b.classList.contains('fono-slinktis') || !window.requestAnimationFrame) return;
  var GREITIS = 0.5;   // ne greičiau nei pusė teksto greičio: trumpame puslapyje piešinys nuslenka tik dalį, ilgame - iki pat žemės
  var GREITIS_SC = 0.8;   // gilus Dojo vietos piešinys: beveik kartu su tekstu, bet vis tiek atsilieka (gylis)
  var atsarga = 0, ilgis = 0, buvo = '', laukia = false, matuoti = true, greitis = GREITIS;
  var mq = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

  function kadras() {
    laukia = false;
    if (matuoti) {   // kiek piešinys aukštesnis už ekraną ir kiek slenka puslapis
      matuoti = false;
      var sc = window.DojoVietos ? window.DojoVietos.page() : null;
      // Dojo vieta: iki likusio piešinio apačios (ekrano apačioje piešinys nesibaigia), greičiau nei senas - įprasto ilgio pamokoje pasiekiama daugiau apačios
      atsarga = sc ? (sc.deep && !(mq && mq.matches) ? sc.room : 0) : parseFloat(getComputedStyle(b, '::before').paddingBottom) || 0;
      greitis = sc ? GREITIS_SC : GREITIS;
      ilgis = Math.max(0, (document.scrollingElement || document.documentElement).scrollHeight - window.innerHeight);
    }
    var s = Math.min(Math.max(window.pageYOffset || 0, 0), ilgis), r = window.devicePixelRatio || 1;
    var y = ilgis > 0 ? Math.round(s * Math.min(atsarga / ilgis, greitis) * r) / r : 0;   // iki ekrano taško - piešinys neišsilieja
    var v = atsarga > 0 && y ? -y + 'px' : '';   // viršuje (y = 0) kintamasis išvalomas, ne '0px'
    if (v === buvo) return;
    buvo = v;
    if (v) b.style.setProperty('--fs-y', v); else b.style.removeProperty('--fs-y');
  }
  function kadre() { if (!laukia) { laukia = true; requestAnimationFrame(kadras); } }
  function permatuok() { matuoti = true; kadre(); }

  kadras();   // iš karto: grįžus į puslapio vidurį piešinys jau savo vietoje
  window.addEventListener('scroll', kadre, { passive: true });
  window.addEventListener('resize', permatuok);
  window.addEventListener('orientationchange', permatuok);
  window.addEventListener('pageshow', permatuok);
  if (window.ResizeObserver) new ResizeObserver(permatuok).observe(b);   // puslapis pailgėjo ar sutrumpėjo (paveikslėliai, atsiskleidę blokai)
  if (window.MutationObserver) {   // kita tema ar antroji vieta (html[data-vieta]) - kita vieta, todėl ir kamera
    new MutationObserver(permatuok).observe(b, { attributes: true, attributeFilter: ['data-theme'] });
    new MutationObserver(permatuok).observe(document.documentElement, { attributes: true, attributeFilter: ['data-vieta'] });
  }
  if (mq) { if (mq.addEventListener) mq.addEventListener('change', permatuok); else if (mq.addListener) mq.addListener(permatuok); }   // „mažiau judesio“ įjungtas ar išjungtas
})();
