<?php
// Budo adresas (budo.karateka.lt). Čia guli tik šis failas ir .htaccess - visas kodas, duomenų bazė ir nuotraukos lieka pagrindinėje svetainėje.
// Paleidus naują karateka.lt gyvai, pakeičiama tik ši eilutė (test.karateka.lt → karateka.lt):
$svetaine = 'test.karateka.lt';

$baze = getenv('BUDO_SVETAINE') ?: dirname(__DIR__, 2) . '/' . $svetaine . '/public_html';
$saknis = realpath($baze);
$kelias = ltrim(rawurldecode((string) parse_url((string) $_SERVER['REQUEST_URI'], PHP_URL_PATH)), '/');

if ($saknis === false || !is_file($saknis . '/app/bootstrap.php')) {
    http_response_code(503);
    header('Content-Type: text/plain; charset=utf-8');
    exit('Budo adresas dar neparuostas: nerandu svetaines aplanko ' . $svetaine . '.');
}
if (isset($_GET['budo-patikra'])) {   // klausia Valdymas → Nustatymai → „Budo adresas“ prieš įjungdamas
    header('Content-Type: text/plain; charset=utf-8');
    exit('budo:' . sha1($saknis));
}
if ($kelias === '') {
    $kelias = 'varzybu-rezultatai.php';
}

$failas = realpath($saknis . '/' . $kelias);
$viduje = $failas !== false && is_file($failas) && strpos($failas, $saknis . DIRECTORY_SEPARATOR) === 0;
$trumpas = $viduje ? str_replace('\\', '/', substr($failas, strlen($saknis) + 1)) : '';
$galune = strtolower(pathinfo($trumpas, PATHINFO_EXTENSION));

// Puslapiai: tik šakninio aplanko ir admin/ (app/ ir config.php - niekada)
if ($viduje && $galune === 'php' && $trumpas !== 'config.php' && preg_match('#^(admin/)?[a-z0-9-]+\.php$#', $trumpas)) {
    $_SERVER['SCRIPT_NAME'] = $_SERVER['PHP_SELF'] = '/' . $trumpas;
    $_SERVER['SCRIPT_FILENAME'] = $failas;
    $_SERVER['DOCUMENT_ROOT'] = $saknis;
    chdir(dirname($failas));
    unset($svetaine, $baze, $saknis, $kelias, $viduje, $trumpas, $galune);
    require $failas;
    return;
}

// Failai: stiliai, scenarijai, paveikslėliai
$tipai = ['css' => 'text/css; charset=utf-8', 'js' => 'text/javascript; charset=utf-8', 'svg' => 'image/svg+xml', 'png' => 'image/png', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg',
    'webp' => 'image/webp', 'gif' => 'image/gif', 'ico' => 'image/x-icon', 'woff2' => 'font/woff2', 'woff' => 'font/woff', 'webmanifest' => 'application/manifest+json',
    'mp3' => 'audio/mpeg', 'mp4' => 'video/mp4', 'pdf' => 'application/pdf'];
if (!$viduje || !isset($tipai[$galune]) || !preg_match('#^(assets/|img/|uploads/(?!kopijos/)|[^/]+$)#', $trumpas) || strpos('/' . $trumpas, '/.') !== false) {
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    exit('Tokio puslapio nera.');
}
$laikas = (int) filemtime($failas);
$zyme = '"' . dechex($laikas) . '-' . dechex((int) filesize($failas)) . '"';
header('Content-Type: ' . $tipai[$galune]);
header('X-Content-Type-Options: nosniff');
header('ETag: ' . $zyme);
header('Last-Modified: ' . gmdate('D, d M Y H:i:s', $laikas) . ' GMT');
header('Cache-Control: public, max-age=' . (isset($_GET['v']) ? '31536000, immutable' : '3600'));
if (trim((string) ($_SERVER['HTTP_IF_NONE_MATCH'] ?? '')) === $zyme) {
    http_response_code(304);
    exit;
}
if (in_array($galune, ['css', 'js', 'svg'], true) && function_exists('ob_gzhandler') && !ini_get('zlib.output_compression')) {
    ob_start('ob_gzhandler');
} else {
    header('Content-Length: ' . filesize($failas));
}
if ($_SERVER['REQUEST_METHOD'] !== 'HEAD') {
    readfile($failas);
}
