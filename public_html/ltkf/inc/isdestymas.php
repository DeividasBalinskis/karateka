<?php
// Puslapio rėmas: viršus su meniu ir apačia. puslapis_pradzia('Klubai', 'klubai') ... puslapis_pabaiga()

require_once __DIR__ . '/pagalbines.php';
require_once __DIR__ . '/redagavimas.php';

// D6 3 dalis: svetainės būsena (Valdymas → LTKF svetainė → Būsena): išjungta / juodraštis / vieša (ltkf_mode, inc/pagalbines.php)
if (!ltkf_can_view(ltkf_mode())) {
    http_response_code(404);
    exit('Puslapis nerastas.');
}
if (ltkf_mode() !== 'public') {
    header('X-Robots-Tag: noindex, nofollow');   // juodraštis ir išjungta - paieškose nerodoma
}

const MENIU = [
    'index'       => ['Pradžia', 'index.php'],
    'apie'        => ['Apie', 'apie.php'],
    'klubai'      => ['Klubai', 'klubai.php'],
    'kalendorius' => ['Kalendorius', 'kalendorius.php'],
    'rezultatai'  => ['Rezultatai', 'rezultatai.php'],
    'teisejai'    => ['Teisėjai', 'teisejai.php'],
    'dokumentai'  => ['Dokumentai', 'dokumentai.php'],
    'naujienos'   => ['Naujienos', 'naujienos.php'],
    'kontaktai'   => ['Kontaktai', 'kontaktai.php'],
];

// Kitos svetainės - viršuje ir apačioje. „../“ išsiunčiant tampa tikru adresu: klubo svetainės (site_url) arba Budo (budo_url) - inc/adresai.php
const KITOS_SVETAINES = [
    ['Karateka', 'Karate klubo svetainė', '../index.php'],
    ['Budo', 'Varžybų sistema ir rezultatai', '../varzybu-rezultatai.php'],
];

function kitos_svetaines(): string
{
    $h = '';
    foreach (KITOS_SVETAINES as [$vardas, $kas, $href]) {
        $h .= '<a class="site-link" href="' . e($href) . '"><b>' . e($vardas) . '</b><small>' . e($kas) . '</small>'
            . '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3h8v8M13 3 3.5 12.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></a>';
    }
    return $h;
}

function logotipas(int $size = 44): string
{
    // Laikinas ženklas - tikras federacijos logotipas bus įkeltas vėliau
    return '<svg class="logo-mark" width="' . $size . '" height="' . $size . '" viewBox="0 0 48 48" aria-hidden="true">'
        . '<circle cx="24" cy="24" r="22.5" fill="none" stroke="currentColor" stroke-width="2"/>'
        . '<circle cx="24" cy="24" r="17" fill="none" stroke="currentColor" stroke-width="1" opacity=".55"/>'
        . '<path d="M14 31 L24 13 L34 31" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>'
        . '<path d="M18 26 H30" stroke="currentColor" stroke-width="2.4"/>'
        . '<rect x="11" y="34" width="8.6" height="2.6" fill="#F2B705"/><rect x="19.7" y="34" width="8.6" height="2.6" fill="#00704A"/><rect x="28.4" y="34" width="8.6" height="2.6" fill="#C1272D"/>'
        . '</svg>';
}

/** Lankytojo kalba (slapukas „kalba“, LT | EN | RU viršuje) - puslapiai rašomi lietuviškai, EN / RU verčia assets/tl.js */
function ltkf_kalba(): string
{
    $c = (string) ($_COOKIE['kalba'] ?? '');
    return in_array($c, ['lt', 'en', 'ru'], true) ? $c : 'lt';
}

function ltkf_vertimas(): string
{
    $l = ltkf_kalba();
    $f = __DIR__ . '/lang/' . $l . '.json';
    return $l === 'lt' || !is_file($f) ? '' : '<script>window.TL=' . str_replace('</', '<\/', (string) file_get_contents($f)) . ';</script><script src="assets/tl.js?v=1" defer></script>';
}

function ltkf_kalbos(): string
{
    $cur = ltkf_kalba();
    $b = rawurlencode((string) ($_SERVER['REQUEST_URI'] ?? '/'));
    $h = '<span class="lang-sw" aria-label="Kalba">';
    foreach (['lt' => 'Lietuvių', 'en' => 'English', 'ru' => 'Русский'] as $k => $name) {
        $h .= '<a href="kalba.php?l=' . $k . '&amp;b=' . $b . '" lang="' . $k . '" title="' . $name . '"' . ($k === $cur ? ' class="on" aria-current="true"' : '') . '>' . strtoupper($k) . '</a>';
    }
    return $h . '</span>';
}

/** Vieša svetainė gali būti atidaroma dviem adresais (ltkf.lt ir karateka.lt/ltkf/) - paieškoms nurodomas pagrindinis (config.php ltkf_url) */
function ltkf_kanoninis(): string
{
    $u = rtrim((string) (karateka_config()['ltkf_url'] ?? ''), '/');
    if ($u === '' || ltkf_mode() !== 'public') {
        return '';
    }
    $f = basename((string) ($_SERVER['SCRIPT_NAME'] ?? 'index.php'));
    $q = array_filter(array_intersect_key($_GET, ['p' => 1, 'id' => 1, 'renginys' => 1]), 'is_string');
    return '<link rel="canonical" href="' . e($u . '/' . ($f === 'index.php' ? '' : $f) . ($q ? '?' . http_build_query($q) : '')) . '">';
}

function puslapis_pradzia(string $title, string $active = '', array $opt = []): void
{
    ob_start();   // puslapis surenkamas, kad prieš išsiunčiant būtų pritaikyti redaktorių pakeitimai (inc/redagavimas.php)
    $full = $title === '' ? n('pavadinimas') : $title . ' – ' . n('trumpas');
    $nu = ltkf_nust();
    $heroCss = '';
    if (!empty($nu['hero_img']) || !empty($nu['hero_color'])) {
        // Redaktoriaus nuotrauka arba tamsi spalva - šviesus tekstas; šviesi spalva - įprastas tamsus
        $hex = preg_match('/^#[0-9a-f]{6}$/i', (string) ($nu['hero_color'] ?? '')) ? (string) $nu['hero_color'] : '#ffffff';
        $tamsu = !empty($nu['hero_img']) || (0.299 * hexdec(substr($hex, 1, 2)) + 0.587 * hexdec(substr($hex, 3, 2)) + 0.114 * hexdec(substr($hex, 5, 2))) < 140;
        $heroCss = '<style>.hero{' . (!empty($nu['hero_color']) && preg_match('/^#[0-9a-f]{6}$/i', $nu['hero_color']) ? 'background-color:' . $nu['hero_color'] . ';' : '')
            . (!empty($nu['hero_img']) ? 'background-image:linear-gradient(90deg,rgba(10,20,40,.78),rgba(10,20,40,.35)),url(' . e($nu['hero_img']) . ');background-size:cover;background-position:center;' : '') . '}'
            . ($tamsu ? '.hero-text{color:#fff}.hero .lead{color:#DCE5EE}.hero-text .eyebrow{color:#F2B705}' : '') . '.hero-fig{display:none !important}</style>';
    }
    $lang = $opt['lang'] ?? 'lt';
    ?><!doctype html>
<html lang="<?= e($lang) ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= e($full) ?></title>
<?php if (ltkf_mode() !== 'public'): ?><meta name="robots" content="noindex, nofollow"><?php endif; ?>
<?= ltkf_kanoninis() ?>
<meta name="description" content="<?= e($opt['description'] ?? 'Lietuvos tradicinio karate federacija: klubai, varžybų kalendorius, rezultatai, teisėjai ir dokumentai.') ?>">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Roboto+Condensed:wght@500;600;700&family=Source+Sans+3:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="assets/ltkf.css?v=<?= (int) @filemtime(dirname(__DIR__) . '/assets/ltkf.css') ?>">
<?= $heroCss ?>
<?= $opt['head'] ?? '' ?>
<?= $lang === 'lt' ? ltkf_vertimas() : '' ?>
</head>
<body>
<style>
.karateka-bar{position:relative; z-index:1000; display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; padding:8px 16px;
  background:#17140F; color:#F7F4EC; font:600 13px/1.3 system-ui, -apple-system, 'Segoe UI', sans-serif;}
.karateka-bar a{color:#F7F4EC; text-decoration:none; padding:5px 10px; border-radius:8px; background:rgba(255,255,255,0.12);}
.karateka-bar a:hover{background:rgba(255,255,255,0.22);}
.karateka-bar span{opacity:.75; font-weight:500;}
</style>
<?php $karatekaAdminas = karateka_adminas(); ?>
<?php $ltkfModeText = ltkf_laukia_config() ? 'LTKF svetainė - juodraštis: pažymėta „Vieša“, bet serverio config.php dar laiko juodraštį (ltkf_draft)' : ['off' => 'LTKF svetainė išjungta - mato tik administratorius ir redaktoriai', 'draft' => 'LTKF svetainė - juodraštis (paieškose nerodomas)', 'public' => 'LTKF svetainė - vieša'][ltkf_mode()]; ?>
<?php if ($karatekaAdminas): ?><div class="karateka-bar"><a href="../index.php">← karateka.lt</a><span><?= e($ltkfModeText) ?></span><a href="../admin/ltkf-perziura.php" title="Būsena (išjungta / juodraštis / vieša), peržiūros ir redaktorių nuorodos">⚙ Būsena ir nuorodos</a></div>
<?php elseif (ltkf_mode() !== 'public' && !ltkf_savas_adresas()): ?><div class="karateka-bar"><span><?= ltkf_mode() === 'off' ? e($ltkfModeText) : 'LTKF svetainės juodraštis peržiūrai. Pastabas palikite per 💡 apačioje kairėje.' ?></span></div><?php endif; ?>
<?php if (n('demo')): ?>
<div class="demo-bar">Juodraštis susitikimui. Vietos, pažymėtos <span class="chip chip-demo">Pavyzdys</span> ar [laužtiniuose skliaustuose], laukia tikrų duomenų.</div>
<?php endif; ?>
<header class="site-header">
  <div class="wrap header-row">
    <a class="brand" href="index.php"><?= logotipas(52) ?><span class="brand-text"><b><?= e(n('trumpas')) ?></b><small><?= e(n('pavadinimas')) ?></small></span></a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="main-nav">Meniu</button>
    <nav id="main-nav" class="main-nav" aria-label="Pagrindinis meniu">
      <?php $here = basename((string) ($_SERVER['SCRIPT_NAME'] ?? '')) . (isset($_GET['p']) ? '?p=' . $_GET['p'] : ''); ?>
      <?php foreach (ltkf_meniu() as [$label, $href]): ?>
        <a href="<?= e($href) ?>"<?= $href === $here || ($active !== '' && $href === $active . '.php') ? ' aria-current="page"' : '' ?>><?= e($label) ?></a>
      <?php endforeach; ?>
      <div class="sites">
        <button class="sites-btn" type="button" aria-expanded="false" aria-controls="kitos-svetaines">Kitos svetainės<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="m2 4 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></button>
        <p class="sites-h">Kitos svetainės</p>
        <div class="sites-list" id="kitos-svetaines"><?= kitos_svetaines() ?></div>
      </div>
      <?= ltkf_kalbos() /* tiesiai meniu viduje - prieš jį redaktorius įterpia „＋ Punktas“ */ ?>
    </nav>
  </div>
</header>
<main>
<?php
}

function puslapis_pabaiga(): void
{
    ?>
</main>
<?php if ($partneriai = partneriai()): ?>
<section class="partners-band" aria-labelledby="partneriai-h">
  <div class="wrap">
    <div class="partners-head"><p class="eyebrow" id="partneriai-h">Partneriai</p><span class="partners-rule" aria-hidden="true"></span></div>
    <div class="partners-grid">
      <?php foreach ($partneriai as [$vardas, $logo, $nuoroda]): $inner = '<img src="' . e($logo) . '" alt="' . e($vardas) . '" loading="lazy"><span>' . e($vardas) . '</span>'; ?>
        <?= $nuoroda ? '<a class="partner-card" href="' . e($nuoroda) . '"' . (preg_match('~^https?:~', $nuoroda) ? ' target="_blank" rel="noopener"' : '') . '>' . $inner . '</a>' : '<div class="partner-card">' . $inner . '</div>' ?>
      <?php endforeach; ?>
    </div>
  </div>
</section>
<?php endif; ?>
<footer class="site-footer">
  <div class="wrap footer-grid">
    <div class="footer-brand"><?= logotipas(52) ?><div><b><?= e(n('pavadinimas')) ?></b><p>Vienija tradicinio karate klubus Lietuvoje: varžybos, teisėjai, egzaminai, rinktinė.</p></div></div>
    <div><h2>Federacija</h2><a href="apie.php">Apie mus</a><a href="klubams.php">Klubams: narystė</a><a href="dokumentai.php">Dokumentai</a></div>
    <div><h2>Sportas</h2><a href="kalendorius.php">Kalendorius</a><a href="rezultatai.php">Rezultatai</a><a href="teisejai.php">Teisėjai</a></div>
    <div><h2>Kontaktai</h2><span><?= e(n('el_pastas')) ?></span><span><?= e(n('telefonas')) ?></span><a href="kontaktai.php">Rekvizitai</a></div>
    <div class="footer-sites"><h2>Kitos svetainės</h2><?= kitos_svetaines() ?></div>
  </div>
  <div class="wrap footer-bottom">© <?= date('Y') ?> <?= e(n('pavadinimas')) ?> · <a href="en.php" lang="en">English</a></div>
</footer>
<script src="assets/ltkf.js?v=<?= (int) @filemtime(dirname(__DIR__) . '/assets/ltkf.js') ?>" defer></script>
<?php if (!ltkf_savas_adresas()):   // Atsiliepimų langas - tas pats kaip karateka.lt (tame pačiame adrese ta pati sesija); paimamas iš ../atsiliepimas.php ?>
<link rel="stylesheet" href="../assets/widgets.css?v=<?= (int) @filemtime(ltkf_klubo_dir() . '/assets/widgets.css') ?>">
<script>window.FB_REMOTE = '../atsiliepimas.php?widget=1&site=ltkf';</script>
<script src="../assets/feedback.js?v=<?= (int) @filemtime(ltkf_klubo_dir() . '/assets/feedback.js') ?>" defer></script>
<?php endif; ?>
<?= ltkf_editor_ui(ltkf_slug()) ?>
</body>
</html>
<?php
    echo ltkf_finish((string) ob_get_clean());
}

/** Pritaiko redaktorių pakeitimus surinktam puslapiui: <main> - puslapio tekstai, skiltys, blokai; apačia - bendri tekstai */
function ltkf_finish(string $html): string
{
    $edit = ltkf_edit_mode();
    $slug = ltkf_slug();
    $a = strpos($html, '<main>');
    $b = strrpos($html, '</main>');
    if ($a !== false && $b !== false && $b > $a) {
        $inner = substr($html, $a + 6, $b - $a - 6);
        $html = substr($html, 0, $a + 6) . ltkf_apply($inner, ltkf_page($slug), $edit, true) . substr($html, $b);
    }
    // Partnerių juosta - bendra visiems puslapiams (tekstai redaguojami kaip poraštė)
    $pa = strpos($html, '<section class="partners-band"');
    if ($pa !== false) {
        $pb = strpos($html, '</section>', $pa);
        $ps = strpos($html, '>', $pa) + 1;
        if ($pb !== false && $ps < $pb) {
            $html = substr($html, 0, $ps) . ltkf_apply(substr($html, $ps, $pb - $ps), ltkf_page('_bendri'), $edit, false) . substr($html, $pb);
        }
    }
    $fa = strpos($html, '<footer class="site-footer">');
    $fb = strpos($html, '</footer>', (int) $fa);
    if ($fa !== false && $fb !== false) {
        $inner = substr($html, $fa + 28, $fb - $fa - 28);
        $html = substr($html, 0, $fa + 28) . ltkf_apply($inner, ltkf_page('_bendri'), $edit, false) . substr($html, $fb);
    }
    if ($edit) {
        $html = str_replace('<body>', '<body class="ltkf-edit">', $html);
    }
    return ltkf_nuorodos($html);   // savo adresu (ltkf.lt) „../“ → klubo svetainė, varžybų puslapiai → Budo (inc/adresai.php)
}

/** Renginio kortelė: datos ženklas, tipas, pavadinimas, vieta, veiksmas */
function renginio_kortele(array $r): string
{
    $t = strtotime($r['nuo']);
    $tipas = RENGINIU_TIPAI[$r['tipas']] ?? 'Renginys';
    $praejo = ($r['iki'] ?: $r['nuo']) < date('Y-m-d');
    $href = !empty($r['is_sistemos']) ? $r['nuoroda'] : 'renginys.php?id=' . urlencode($r['id']);
    $ext = !empty($r['is_sistemos']) ? ' target="_blank" rel="noopener"' : '';
    $veiksmas = '';
    if (!$praejo && !empty($r['registracija'])) {
        $veiksmas = '<span class="chip chip-open">Registracija atidaryta</span>';
    } elseif ($praejo && (!empty($r['rezultatai']) || !empty($r['is_sistemos']))) {
        $veiksmas = '<span class="chip">Rezultatai</span>';
    }
    $sist = !empty($r['is_sistemos']) ? ' <span class="chip chip-sys" title="Duomenys iš varžybų sistemos">Iš varžybų sistemos</span>' : '';
    return '<a class="event-card tipas-' . e($r['tipas']) . ($praejo ? ' is-past' : '') . '" href="' . e($href) . '"' . $ext . '>'
        . '<span class="date-badge"><b>' . (int) date('j', $t) . '</b><small>' . MENESIAI_TRUMP[(int) date('n', $t) - 1] . '</small></span>'
        . '<span class="event-body"><span class="event-type">' . e($tipas) . '</span>'
        . '<span class="event-title">' . e($r['pavadinimas']) . pavyzdys($r) . $sist . '</span>'
        . '<span class="event-meta">' . e(datos_lt($r['nuo'], $r['iki'] ?? null)) . ($r['vieta'] ? ' · ' . e($r['vieta']) : '') . '</span></span>'
        . ($veiksmas ? '<span class="event-action">' . $veiksmas . '</span>' : '')
        . '</a>';
}

function naujienos_kortele(array $a): string
{
    return '<a class="news-card" href="naujiena.php?id=' . urlencode($a['id']) . '">'
        . '<span class="news-date">' . e(data_lt($a['data'])) . '</span>'
        . '<span class="news-title">' . e($a['pavadinimas']) . pavyzdys($a) . '</span>'
        . '<span class="news-sum">' . e($a['santrauka']) . '</span></a>';
}
