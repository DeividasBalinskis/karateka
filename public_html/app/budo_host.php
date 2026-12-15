<?php
// Budo savo adresu (pvz. budo.karateka.lt): tas pats kodas, ta pati duomenų bazė ir prisijungimas, tik kitas adresas.
// Įjungiama: Valdymas → Nustatymai → „Budo adresas“ (site_settings „budo_url“). Tuščia - viskas veikia kaip iki šiol.
// Kitame adrese guli tik du failai - deploy/budo/ (jie parodo į šios svetainės aplanką).

/** Puslapiai, kurie veikia abiejuose adresuose: prisijungimas, įrenginio kodas, kalba, išvaizda */
const BUDO_SHARED = ['prisijungti.php', 'atsijungti.php', 'irenginys.php', 'kodas.php', 'slaptazodis.php', 'kalba.php', 'tema.php', 'sriftas.php', 'admin-rezimas.php'];

/** Budo adresas be brūkšnio gale; '' - neįjungta */
function budo_url(): string
{
    static $u = null;
    if ($u === null) {
        $u = budo_url_clean((string) site_setting('budo_url', ''));
    }
    return $u;
}

/** Tinkamas adresas (https://vardas, be kelio) arba '' */
function budo_url_clean(string $v): string
{
    $v = strtolower(rtrim(trim($v), '/'));
    return preg_match('#^https?://[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?$#', $v) ? $v : '';
}

function host_of(string $url): string
{
    return strtolower((string) preg_replace('#^https?://([^/]+).*$#', '$1', $url));
}

/** Ar dabar atidarytas Budo adresas */
function is_budo_host(): bool
{
    return budo_url() !== '' && strtolower((string) ($_SERVER['HTTP_HOST'] ?? '')) === host_of(budo_url());
}

/** Ar kelias - Budo puslapis (varzybos-….php, varzybu-….php, admin/varzybos.php …) */
function is_budo_page(string $path): bool
{
    return (bool) preg_match('#^/?(admin/)?varzyb[ou][a-z-]*\.php#', $path);
}

/** Bendra abiejų adresų dalis slapukui (test.karateka.lt ir budo.karateka.lt → karateka.lt), kad prisijungti reikėtų vieną kartą. '' - nebendras */
function shared_cookie_domain(): string
{
    if (budo_url() === '') {
        return '';
    }
    $a = array_reverse(explode('.', (string) preg_replace('/:\d+$/', '', host_of((string) config('site_url')))));
    $b = array_reverse(explode('.', (string) preg_replace('/:\d+$/', '', host_of(budo_url()))));
    $same = [];
    foreach ($a as $i => $part) {
        if (($b[$i] ?? '') !== $part) {
            break;
        }
        array_unshift($same, $part);
    }
    return count($same) >= 2 && !is_numeric(end($same)) ? implode('.', $same) : '';
}

/** Atidarytas puslapis priklauso kitam adresui - nukreipti ten. Tik paprastas puslapio atidarymas: siuntimai ir užklausos lieka vietoje. */
function budo_route(): void
{
    if (budo_url() === '' || ($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET' || !in_array($_SERVER['HTTP_SEC_FETCH_DEST'] ?? 'document', ['document', ''], true)
        || strpos((string) ($_SERVER['HTTP_ACCEPT'] ?? ''), 'text/html') === false) {
        return;
    }
    $page = ltrim((string) $_SERVER['SCRIPT_NAME'], '/');
    $here = host_of((string) config('site_url')) === strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
    $to = '';
    if (is_budo_host()) {
        $to = is_budo_page($page) || in_array($page, BUDO_SHARED, true) ? '' : rtrim((string) config('site_url'), '/');
    } elseif ($here && is_budo_page($page)) {
        $to = budo_url();
    }
    if ($to !== '') {
        header('Location: ' . $to . $_SERVER['REQUEST_URI'], true, 302);
        exit;
    }
}

/** Ar tas adresas tikrai rodo į šią svetainę (kitaip įjungus Budo neatsidarytų). Grąžina klaidą arba '' */
function budo_url_problem(string $url): string
{
    if ($url === '') {
        return t('Adresas turi būti pilnas, pvz. https://budo.karateka.lt');
    }
    $ctx = stream_context_create(['http' => ['timeout' => 8, 'ignore_errors' => true], 'ssl' => ['verify_peer' => true]]);
    $got = (string) @file_get_contents($url . '/?budo-patikra=1', false, $ctx);
    return trim($got) === 'budo:' . sha1((string) realpath(PUBLIC_DIR)) ? '' : t('Tas adresas dar neparuoštas: jame nėra dviejų Budo failų arba jie rodo į kitą svetainę.');
}

/** Prisijungimas galioja tik toje pačioje sistemoje (test ir gyva svetainė serveryje gali laikyti sesijas vienoje vietoje) */
function session_bind(): void
{
    $db = (array) config('db');
    $mine = substr(sha1(($db['name'] ?? '') . '|' . config('env')), 0, 12);
    if (!empty($_SESSION['account_id']) && ($_SESSION['sys'] ?? $mine) !== $mine) {
        session_abort();   // svetima sesija lieka nepaliesta, čia pradedama nauja
        session_id((string) session_create_id());
        session_start();
    }
    if (($_SESSION['sys'] ?? '') !== $mine) {
        $_SESSION['sys'] = $mine;
    }
}
