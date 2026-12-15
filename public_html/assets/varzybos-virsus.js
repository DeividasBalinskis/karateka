// Budo viršaus meniu visuose puslapiuose: „BUDO“ (kitos sistemos), varžybų pasirinkimas ir kalba (<details>).
// Atidarius vieną, kitas užsidaro; užsidaro ir paspaudus šalia ar Esc (žymeklis grįžta ant mygtuko). Rodyklės ↑ ↓ - per sąrašą.
(function () {
  function open() { return [].slice.call(document.querySelectorAll('.vz-top details[open]')); }
  document.addEventListener('click', function (e) { open().forEach(function (d) { if (!d.contains(e.target)) d.open = false; }); });
  document.addEventListener('keydown', function (e) {
    var d = open()[0]; if (!d) return;
    if (e.key === 'Escape') { d.open = false; d.querySelector('summary').focus(); e.preventDefault(); return; }   // „Daugiau“ stalčius lieka atidarytas
    var step = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!step || !d.contains(e.target)) return;
    var links = [].slice.call(d.querySelectorAll('a')), at = links.indexOf(document.activeElement);
    e.preventDefault(); links[(at < 0 ? (step > 0 ? 0 : links.length - 1) : at + step + links.length) % links.length].focus();
  });
})();
