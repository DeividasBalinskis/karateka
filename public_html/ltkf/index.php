<?php
require __DIR__ . '/inc/isdestymas.php';

$busimi = busimi_renginiai();
$artimiausias = $busimi[0] ?? null;
$klubai = turinys('klubai');
$naujienos = array_slice(turinys('naujienos'), 0, 3);
$paskutiniai = karateka_rezultatai();   // naujausios varžybos iš varžybų sistemos
$paskutiniai = $paskutiniai ? [array_key_first($paskutiniai), reset($paskutiniai)] : null;
$dokumentai = array_slice(array_values(array_filter(array_map(function ($g) { return $g[0] ?? null; }, turinys('dokumentai')))), 0, 4);   // po pirmą iš kiekvienos grupės

puslapis_pradzia('', 'index');
// Skilčių (<section>) eilės nekeisti ir naujas dėti tik gale: pagal jų numerį išsaugoti redaktorių paslėpimai, fonai ir blokai
?>
<section class="hero">
  <div class="hero-top">
    <div class="wrap hero-grid">
      <div class="hero-text">
        <p class="eyebrow">Lietuvos tradicinio karate federacija</p>
        <h1>Tradicinis karate Lietuvoje – vienoje vietoje</h1>
        <p class="lead">Federacija vienija klubus, rengia varžybas ir seminarus, ruošia teisėjus ir rūpinasi vienoda egzaminų programa.</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="kalendorius.php">Varžybų kalendorius</a>
          <a class="btn btn-ghost" href="klubai.php">Rasti klubą</a>
        </div>
      </div>
    </div>
    <?php /* Sportininkų siluetai: tas pats piešinys, filtras nuima teptuko kraštus ir liniją po kojomis - jie stovi ant vėliavos linijos */ ?>
    <div class="hero-fig" aria-hidden="true"><svg viewBox="0 0 1176 654" focusable="false"><filter id="siluetas" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 .66  0 0 0 0 .74  0 0 0 0 .82  -9 0 9 4 -.9"/><feMorphology operator="dilate" radius="2.6"/><feMorphology operator="erode" radius="2.2"/><feGaussianBlur stdDeviation=".9"/><feComponentTransfer result="sviesu"><feFuncA type="linear" slope="4" intercept="-1.4"/></feComponentTransfer><feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 .055  0 0 0 0 .165  0 0 0 0 .278  -9 0 9 4.5 -3.1"/><feGaussianBlur stdDeviation=".7"/><feComponentTransfer result="tamsu"><feFuncA type="linear" slope="3" intercept="-.9"/></feComponentTransfer><feMerge><feMergeNode in="sviesu"/><feMergeNode in="tamsu"/></feMerge></filter><image href="img/kumite.webp" width="1176" height="689" filter="url(#siluetas)"/></svg></div>
  </div>
  <?php if ($artimiausias): ?>
  <aside class="next-event" aria-label="Artimiausias renginys">
    <div class="wrap next-row">
      <p class="eyebrow">Artimiausias renginys</p>
      <h2><?= e($artimiausias['pavadinimas']) ?><?= pavyzdys($artimiausias) ?></h2>
      <p class="next-meta"><?= e(datos_lt($artimiausias['nuo'], $artimiausias['iki'] ?? null)) ?><br><?= e($artimiausias['vieta']) ?></p>
      <?php $d = (int) floor((strtotime($artimiausias['nuo']) - strtotime(date('Y-m-d'))) / 86400); ?>
      <p class="countdown"><b><?= $d ?></b> <?= $d % 10 === 1 && $d % 100 !== 11 ? 'diena' : (($d % 10 === 0 || ($d % 100 >= 11 && $d % 100 <= 19)) ? 'dienų' : 'dienos') ?> iki pradžios</p>
      <a class="btn btn-light" href="<?= !empty($artimiausias['is_sistemos']) ? e($artimiausias['nuoroda']) : 'renginys.php?id=' . e(urlencode($artimiausias['id'])) ?>">Daugiau</a>
    </div>
  </aside>
  <?php endif; ?>
</section>

<section class="wrap quick">
  <a class="quick-card" href="kalendorius.php"><span class="q-num"><?= count($busimi) ?></span><b>Renginiai</b><span>Varžybos, seminarai, egzaminai</span></a>
  <a class="quick-card" href="klubai.php"><span class="q-num"><?= count($klubai) ?></span><b>Klubai</b><span>Sąrašas ir žemėlapis</span></a>
  <a class="quick-card" href="rezultatai.php"><span class="q-num">↗</span><b>Rezultatai</b><span>Vietos ir medalių lentelės</span></a>
  <a class="quick-card" href="dokumentai.php"><span class="q-num">§</span><b>Taisyklės</b><span>Kata, kumite, fukugo, enbu</span></a>
</section>

<section class="wrap section split">
  <div class="section-head"><h2>Kalendorius</h2><a href="kalendorius.php">Visi renginiai →</a></div>
  <div class="event-list">
    <?php foreach (array_slice($busimi, 0, 4) as $r): ?><?= renginio_kortele($r) ?><?php endforeach; ?>
    <?php if (!$busimi): ?><p class="empty">Šiuo metu tokių renginių nėra.</p><?php endif; ?>
  </div>
</section>

<?php if ($paskutiniai): [$rk, $rz] = $paskutiniai; ?>
<section class="wrap section split">
  <div class="section-head"><h2>Naujausi rezultatai</h2><a href="rezultatai.php?renginys=<?= e(urlencode($rk)) ?>">Visi rezultatai →</a></div>
  <div class="latest-results">
    <div class="latest-head">
      <span class="eyebrow"><?= e(data_lt($rz['data'])) ?><?= !empty($rz['vyksta']) ? ' · vyksta' : '' ?></span>
      <h3><?= e($rz['pavadinimas']) ?><?= pavyzdys($rz) ?></h3>
      <span class="chip chip-sys">Iš varžybų sistemos</span>
    </div>
    <ol class="latest-podium">
      <?php foreach (array_slice($rz['klubai'], 0, 5) as $i => $k): ?>
        <li class="lp<?= $i < 3 ? $i + 1 : '' ?>"><span class="lp-n"><?= $i + 1 ?></span><b><?= e($k['klubas']) ?></b>
          <span class="lp-m"><span class="m-g"><?= (int) $k['a'] ?></span><span class="m-s"><?= (int) $k['s'] ?></span><span class="m-b"><?= (int) $k['b'] ?></span></span></li>
      <?php endforeach; ?>
    </ol>
  </div>
</section>
<?php endif; ?>

<section class="wrap section two-col news-join">
  <div>
    <div class="section-head"><h2>Naujienos</h2><a href="naujienos.php">Visos →</a></div>
    <div class="news-list"><?php foreach ($naujienos as $a): ?><?= naujienos_kortele($a) ?><?php endforeach; ?><?php if (!$naujienos): ?><p class="empty">Naujienų dar nėra.</p><?php endif; ?></div>
  </div>
  <div class="join-box">
    <p class="eyebrow">Klubams</p>
    <h2>Tapkite federacijos nariu</h2>
    <p>Jūsų sportininkai dalyvauja federacijos varžybose, treneriai – seminaruose, teisėjai gauna kvalifikaciją, o mokiniai laiko egzaminus pagal vieną programą.</p>
    <a class="btn btn-light" href="klubams.php">Kaip įstoti</a>
  </div>
</section>

<section class="wrap section halves">
  <div>
    <div class="section-head"><h2>Teisėjams</h2><a class="to" href="teisejai.php">Teisėjų sąrašas</a></div>
    <p class="half-text">Geros varžybos prasideda nuo teisėjų. Federacija juos moko, tikrina ir kelia kvalifikaciją.</p>
  </div>
  <div>
    <div class="section-head"><h2>Dokumentai</h2><a class="to" href="dokumentai.php">Visi</a></div>
    <ul class="doc-list">
      <?php foreach ($dokumentai as $d): ?>
        <li><span class="doc-icon" aria-hidden="true">PDF</span><span><?= e($d['pavadinimas']) ?></span>
          <?php if ($d['failas']): ?><a class="btn btn-small" href="<?= e($d['failas']) ?>" target="_blank" rel="noopener">Atsisiųsti</a><?php else: ?><span class="chip">Bus įkelta</span><?php endif; ?></li>
      <?php endforeach; ?>
    </ul>
  </div>
</section>
<?php puslapis_pabaiga();
