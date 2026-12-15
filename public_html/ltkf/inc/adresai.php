<?php
// LTKF adresai ir „juodraščio“ žymė - viena vieta (D6 4 dalis). Be kitų failų: naudoja ir puslapiai (pagalbines.php), ir redaguoti.php.
//
// LTKF veikia dviem adresais iš to paties kodo ir tos pačios duomenų bazės:
//   1) klubo svetainės aplanke /ltkf/ (test.karateka.lt/ltkf/) - nuorodos į klubą ir Budo santykinės („../“), kaip visada;
//   2) savo adresu (ltkf.lt) - tos pačios „../“ nuorodos išsiunčiant pakeičiamos pilnais adresais (ltkf_nuorodos).
// Redaguojama tik 1) adresu: ten veikia klubo prisijungimas ir redaktorių nuorodos.
//
// Nebūtini klubo svetainės config.php laukai (tikros reikšmės - tik serveryje):
//   'site_url'    => 'https://klubo-adresas.lt',   // jau yra; čia iš ltkf.lt veda nuorodos į klubo svetainę, nuotraukas ir failus
//   'ltkf_url'    => 'https://ltkf-adresas.lt',    // jau yra; savas LTKF adresas. Tuščia - LTKF tik aplanke /ltkf/
//   'ltkf_draft'  => false,                        // false - duomenys tikri: be juostos „Juodraštis“ ir žymių „Pavyzdys“.
//                                                  // Nėra - juodraštis, o oficialioje svetainėje (env = live) LTKF nerodoma visiems, net jei Valdyme pažymėta „Vieša“
// Budo adresas - ne čia: Valdymas → Nustatymai → „Budo adresas“ (site_settings budo_url, app/budo_host.php). Tuščias - varžybų puslapiai klubo svetainėje.
// Jei LTKF failai guli atskirame domeno aplanke (domains/ltkf.lt/public_html), klubo svetainė randama šalia (domains/karateka.lt/public_html);
// kitur - inc/nustatymai.local.php (neįkeliamas į git): <?php return ['klubo_dir' => '/kelias/iki/public_html'];

/** Klubo svetainės failų aplankas (config.php, app/, uploads/) */
function ltkf_klubo_dir(): string
{
    static $dir = null;
    if ($dir === null) {
        $dir = dirname(__DIR__, 2);
        if (!is_file($dir . '/app/auth.php')) {
            $vietinis = is_file(__DIR__ . '/nustatymai.local.php') ? require __DIR__ . '/nustatymai.local.php' : [];
            foreach ([(string) ($vietinis['klubo_dir'] ?? ''), dirname(__DIR__, 3) . '/karateka.lt/public_html'] as $d) {
                if ($d !== '' && @is_file($d . '/app/auth.php')) {
                    $dir = $d;
                    break;
                }
            }
        }
    }
    return $dir;
}

/** Klubo svetainės config.php arba [] */
function ltkf_config(): array
{
    static $c = null;
    if ($c === null) {
        $c = @include ltkf_klubo_dir() . '/config.php';
        $c = is_array($c) ? $c : [];
    }
    return $c;
}

/** Adreso vardas be „www.“ ir prievado: „https://www.ltkf.lt/“ → „ltkf.lt“ */
function ltkf_vardas(string $url): string
{
    return (string) preg_replace('/^www\./', '', strtolower((string) parse_url($url, PHP_URL_HOST)));
}

/** Ar atidaryta savo adresu (ltkf.lt), o ne klubo svetainės aplanke /ltkf/ */
function ltkf_savas_adresas(): bool
{
    $savas = ltkf_vardas((string) (ltkf_config()['ltkf_url'] ?? ''));
    if ($savas !== '' && $savas !== ltkf_vardas((string) (ltkf_config()['site_url'] ?? '')) && $savas === ltkf_vardas('http://' . ($_SERVER['HTTP_HOST'] ?? ''))) {
        return true;
    }
    return basename(dirname((string) ($_SERVER['SCRIPT_NAME'] ?? '/ltkf/index.php'))) !== 'ltkf';
}

/** Kelias iki klubo svetainės: „../“ arba „https://karateka.lt/“ */
function ltkf_klubo_url(): string
{
    $u = rtrim((string) (ltkf_config()['site_url'] ?? ''), '/');
    return ltkf_savas_adresas() && $u !== '' ? $u . rtrim((string) (ltkf_config()['base_path'] ?? ''), '/') . '/' : '../';
}

/** Puslapio „../“ nuorodos (meniu, partneriai, rezultatai, redaktorių nuotraukos ir failai) → tikri adresai. Aplanke /ltkf/ be Budo adreso - nekeičiama. */
function ltkf_nuorodos(string $html): string
{
    $keisti = function (string $re, string $i) use (&$html) {
        $html = (string) preg_replace_callback($re, function ($m) use ($i) { return $m[1] . htmlspecialchars($i, ENT_QUOTES, 'UTF-8'); }, $html);
    };
    $budo = function_exists('ltkf_setting') ? rtrim(trim(ltkf_setting('budo_url', '')), '/') : '';
    if (preg_match('~^https?://[^/\s]+$~', $budo)) {
        $keisti('~(\shref=")\.\./(?=varzyb[ou][a-z-]*\.php)~', $budo . '/');
    }
    if (ltkf_klubo_url() !== '../') {
        $keisti('~(\s(?:href|src)="|url\()\.\./~', ltkf_klubo_url());
    }
    return $html;
}

/** Ar LTKF dar juodraštis: taip, kol klubo config.php aiškiai neparašyta 'ltkf_draft' => false */
function ltkf_juodrastis(): bool
{
    return (ltkf_config()['ltkf_draft'] ?? true) !== false;
}
