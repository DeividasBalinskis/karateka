<?php
require_once __DIR__ . '/game_spirits.php';
// Temos (vienas sąrašas karateka.lt, Budo ir Dojo): vietos piešinys (img/temos/vieta-*.webp, „-m“ - mažas, pasirinkimui) ir spalvos (assets/temos.css). Tamsiosioms - klasė theme-dark.
// karateka.lt tema - site_settings „site_theme“ (keičia adminas viršuje, 🎨), Taikos - „taika_ui“ (keičia treneriai Taikoje, 🎨 ir pradžioje, ir varžybose).

// id => [ženkliukas, pavadinimas, tamsi, mažas paveikslėlis]
const THEMES = [
    'light'     => ['☀️', 'Šviesi', false, 'vieta-light-m.webp'],
    'nature'    => ['🌿', 'Gamta', false, 'vieta-nature-m.webp'],
    'mountains' => ['🏔️', 'Kalnai', false, 'vieta-mountains-m.webp'],
    'sea'       => ['🌊', 'Jūra', false, 'vieta-sea-m.webp'],
    'dunes'     => ['🏜️', 'Kopos', false, 'vieta-dunes-m.webp'],
    'sakura'    => ['🌸', 'Sakura', false, 'vieta-sakura-m.webp'],
    'autumn'    => ['🍂', 'Ruduo', false, 'vieta-autumn-m.webp'],
    'winter'    => ['❄️', 'Žiema', false, 'vieta-winter-m.webp'],
    'dojo'      => ['🥋', 'Dojo', false, 'vieta-dojo-m.webp'],
    'dark'      => ['🌙', 'Tamsi', true, 'vieta-dark-m.webp'],
    'aurora'    => ['🌌', 'Pašvaistė', true, 'vieta-aurora-m.webp'],
    'space'     => ['🪐', 'Kosmosas', true, 'vieta-space-m.webp'],
    'volcano'   => ['🌋', 'Vulkanas', true, 'vieta-volcano-m.webp'],
];

/** Temos spalva pasirinkimo paveikslėlyje - tokia pat, kaip --p-fill assets/temos.css */
const THEME_ACCENTS = ['light' => '#2F6B5A', 'nature' => '#2F7D4F', 'mountains' => '#2F5D8A', 'sea' => '#1E6F9E', 'dunes' => '#B4572E', 'sakura' => '#B4436F',
    'autumn' => '#B5541F', 'winter' => '#2F5263', 'dojo' => '#7A4E2C', 'dark' => '#2C7562', 'aurora' => '#1C7F5E', 'space' => '#6353C9', 'volcano' => '#BC410F'];

/** Popieriaus spalva po piešiniu - tokia pat, kaip --p-bg assets/temos.css */
const THEME_PAPER = ['light' => '#F5F0E4', 'nature' => '#F0F1E1', 'mountains' => '#EAEFF3', 'sea' => '#E7F0F2', 'dunes' => '#F7ECD9', 'sakura' => '#FBF1F1', 'autumn' => '#F6ECDB',
    'winter' => '#EDF1F4', 'dojo' => '#F3EADA', 'dark' => '#15171C', 'aurora' => '#081420', 'space' => '#0B0D1C', 'volcano' => '#150C0A'];

/** v1.95: šriftų bandymas (tik administratoriams, „Aa“ šalia 🎨) - id => [pavadinimas, antraščių šriftas, teksto šriftas].
 *  Visi - Google Fonts su lietuviškomis ir rusiškomis raidėmis. Pasirinkimas - slapuke „sriftas“ (tik šiame įrenginyje). */
const FONTS = [
    'default'    => ['Dabartinis', 'Space Grotesk', 'Inter'],
    'inter'      => ['Inter visur', 'Inter', 'Inter'],
    'manrope'    => ['Manrope', 'Manrope', 'Manrope'],
    'montserrat' => ['Montserrat + Open Sans', 'Montserrat', 'Open Sans'],
    'nunito'     => ['Nunito (minkštas)', 'Nunito', 'Nunito'],
    'rubik'      => ['Rubik', 'Rubik', 'Rubik'],
    'unbounded'  => ['Unbounded + Golos', 'Unbounded', 'Golos Text'],
    'exo'        => ['Exo 2 (sportinis)', 'Exo 2', 'Exo 2'],
    'oswald'     => ['Oswald + Source Sans', 'Oswald', 'Source Sans 3'],
    'onest'      => ['Onest', 'Onest', 'Onest'],
    'fira'       => ['Fira Sans', 'Fira Sans', 'Fira Sans'],
    'playfair'   => ['Playfair + Lora (klasika)', 'Playfair Display', 'Lora'],
    'comfortaa'  => ['Comfortaa + Nunito (vaikams)', 'Comfortaa', 'Nunito'],
];

function font_current(): string
{
    $f = (string) ($_COOKIE['sriftas'] ?? 'default');
    return isset(FONTS[$f]) && can('design') ? $f : 'default';
}

/** Google Fonts adresas šriftams (be dabartinių - jie jau kraunami) */
function font_google_url(array $ids): string
{
    $fam = [];
    foreach ($ids as $id) {
        foreach ([FONTS[$id][1], FONTS[$id][2]] as $f) {
            if (!in_array($f, ['Space Grotesk', 'Inter'], true)) {
                $fam[$f] = 'family=' . str_replace(' ', '+', $f) . ':wght@400;500;600;700';
            }
        }
    }
    return $fam ? 'https://fonts.googleapis.com/css2?' . implode('&', $fam) . '&display=swap' : '';
}

/** <head>: pasirinktas šriftas - jo failai ir perrašymas (sriftas.php) */
function font_head_html(): string
{
    $f = font_current();
    if ($f === 'default') {
        return '';
    }
    $g = font_google_url([$f]);
    return ($g !== '' ? '<link href="' . e($g) . '" rel="stylesheet">' : '')
        . '<link rel="stylesheet" href="' . e(url('sriftas.php?f=' . $f . '&v=' . (string) @filemtime(PUBLIC_DIR . '/assets/app.css') . (string) @filemtime(PUBLIC_DIR . '/sriftas.php'))) . '">';
}

// ---------- v1.95: „👍 Patinka“ temoms ir šriftams (administratoriai; matoma ir diegimas-api.php) ----------
function design_likes(): array
{
    $d = json_decode((string) site_setting('design_likes', ''), true);
    return is_array($d) ? $d + ['theme' => [], 'font' => []] : ['theme' => [], 'font' => []];
}

function design_like_set(string $kind, string $id, int $accountId, bool $on): void
{
    $d = design_likes();
    $list = array_values(array_diff(array_map('intval', (array) ($d[$kind][$id] ?? [])), [$accountId]));
    if ($on) {
        $list[] = $accountId;
    }
    if ($list) {
        $d[$kind][$id] = $list;
    } else {
        unset($d[$kind][$id]);
    }
    set_site_setting('design_likes', json_encode($d));
}

/** Kas pažymėjo „patinka“: [kind => [id => ['Vardas', ...]]] */
function design_likes_named(): array
{
    $d = design_likes();
    $ids = [];
    foreach ($d as $items) {
        foreach ((array) $items as $list) {
            $ids = array_merge($ids, array_map('intval', (array) $list));
        }
    }
    $names = $ids ? q('SELECT id, first_name FROM accounts WHERE id IN (' . implode(',', array_unique($ids)) . ')')->fetchAll(PDO::FETCH_KEY_PAIR) : [];
    $out = ['theme' => [], 'font' => []];
    foreach ($d as $kind => $items) {
        foreach ((array) $items as $id => $list) {
            $out[$kind][$id] = array_values(array_filter(array_map(function ($x) use ($names) { return $names[(int) $x] ?? null; }, (array) $list)));
        }
    }
    return $out;
}

// ---------- v2.22: dizaino vertinimas - „Patinka“ ir pastaba kiekvienam kovotojui ir gyvūnėliui, pastaba temai (tik administratoriai) ----------
// Saugoma lentelėje review_marks (db/060) atskiru sąrašu: rev = „dizainas“, change_id = „fighter:kitsune“. Vienam žmogui ir dalykui - viena eilutė,
// todėl du greiti išsaugojimai vienas kito neperrašo. Temų „👍“ lieka, kur buvo (design_likes).
const DESIGN_REV = 'dizainas';
const DESIGN_NOTE_MAX = 1000;

/** Ką galima vertinti: [rūšis => [id => pavadinimas]] */
function design_items(): array
{
    require_once APP_DIR . '/game.php';
    return ['fighter' => array_map('t', game_ink_live()), 'pet' => array_map(function ($k) { return t(GAME_PETS[$k][0] ?? $k); }, array_combine(array_keys(GT_PETS), array_keys(GT_PETS))),
            'theme' => array_map(function ($x) { return t($x[1]); }, THEMES)];
}

/** Sutvarko pastabos tekstą: vienodos eilučių pabaigos, be valdymo ženklų. null - ne tekstas (tada nieko nekeičiame) */
function design_note_clean($note): ?string
{
    if (!is_string($note) || !mb_check_encoding($note, 'UTF-8')) {
        return null;
    }
    return trim((string) preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', '', str_replace(["\r\n", "\r"], "\n", $note)));
}

/** Išsaugo vieno administratoriaus vertinimą. Nei „Patinka“, nei pastabos - eilutė ištrinama */
function design_review_set(string $kind, string $id, int $accountId, bool $like, string $note, string $rev = DESIGN_REV): void
{
    $key = [$rev, $kind . ':' . $id, $accountId];
    if (!$like && $note === '') {
        q('DELETE FROM review_marks WHERE rev = ? AND change_id = ? AND account_id = ?', $key);
        return;
    }
    q('INSERT INTO review_marks (rev, change_id, account_id, mark, comment) VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE mark = VALUES(mark), comment = VALUES(comment), updated_at = NOW()', array_merge($key, [$like ? 'good' : null, $note !== '' ? $note : null]));
}

/** Visi vertinimai: [['kind','id','me' (paskyros id),'who','like','note','at'], ...] */
function design_reviews(string $rev = DESIGN_REV): array
{
    if (!review_ready()) {
        return [];
    }
    return array_map(function ($r) {
        [$kind, $id] = explode(':', $r['change_id'], 2) + [1 => ''];
        return ['kind' => $kind, 'id' => $id, 'me' => (int) $r['account_id'], 'who' => (string) $r['first_name'], 'like' => $r['mark'] === 'good', 'note' => (string) $r['comment'], 'at' => (string) $r['updated_at']];
    }, q_all('SELECT m.change_id, m.account_id, m.mark, m.comment, m.updated_at, a.first_name FROM review_marks m JOIN accounts a ON a.id = m.account_id
              WHERE m.rev = ? ORDER BY m.change_id, a.first_name, m.account_id', [$rev]));
}

/** Vertinimų duomenys naršyklei (assets/design-notes.js): mano ir kitų administratorių. null - neleidžiama arba dar be db/060 */
function design_review_cfg(string $rev = DESIGN_REV): ?array
{
    if (!can('design') || !review_ready()) {
        return null;
    }
    $me = (int) current_account()['id'];
    $out = ['api' => url('tema.php'), 'csrf' => csrf_token(), 'me' => $me, 'max' => DESIGN_NOTE_MAX, 'mine' => [], 'others' => []];
    if ($rev !== DESIGN_REV) {
        $out['scope'] = $rev;
    }
    foreach (design_reviews($rev) as $r) {
        $key = $r['kind'] . ':' . $r['id'];
        if ($r['me'] === $me) {
            $out['mine'][$key] = ['like' => $r['like'], 'note' => $r['note']];
        } else {
            $out['others'][$key][] = ['who' => $r['who'], 'like' => $r['like'], 'note' => $r['note']];
        }
    }
    return ['mine' => (object) $out['mine'], 'others' => (object) $out['others']] + $out;
}

/** Vertinimų eilė puslapiui - tik administratoriams (kitiems - nieko). Įterpiama prieš theme-pick.js */
function design_notes_script(string $rev = DESIGN_REV): string
{
    $cfg = design_review_cfg($rev);
    return $cfg ? '<script src="' . e(asset_url('assets/design-notes.js')) . '" data-cfg="' . e(json_encode($cfg, JSON_UNESCAPED_UNICODE)) . '" defer></script>' : '';
}

/** „👍“ varnelė (tik administratoriui) */
function design_like_html(string $kind, string $id, array $named, int $me): string
{
    $who = $named[$kind][$id] ?? [];
    $mine = in_array($me, array_map('intval', (array) (design_likes()[$kind][$id] ?? [])), true);
    return '<label class="dl-like' . ($mine ? ' on' : '') . '" title="' . e(t('Patinka')) . ($who ? ': ' . e(implode(', ', $who)) : '') . '">'
        . '<input type="checkbox" class="dl-chk" data-kind="' . e($kind) . '" data-id="' . e($id) . '"' . ($mine ? ' checked' : '') . '> 👍'
        . ($who ? '<span class="dl-who">' . e(implode(', ', $who)) . '</span>' : '') . '</label>';
}

/** „Aa“ - šrifto pasirinkimas (tik administratoriams): paspaudus - pritaikoma visam puslapiui šiame įrenginyje */
function font_picker_html(): string
{
    if (!can('design')) {
        return '';
    }
    $cur = font_current();
    $named = design_likes_named();
    $me = (int) (current_account()['id'] ?? 0);
    $html = '<div class="font-pick" data-api="' . e(url('tema.php')) . '" data-csrf="' . e(csrf_token()) . '" data-fonts="' . e(font_google_url(array_keys(FONTS))) . '">'
        . '<button type="button" class="fp-btn" aria-expanded="false" title="' . e(t('Šriftas (bandymui)')) . '">Aa</button>'
        . '<div class="fp-panel" hidden role="group" aria-label="' . e(t('Šriftas')) . '"><div class="tp-title">' . e(t('Šriftas - bandymui (tik šiame įrenginyje)')) . '</div><div class="fp-list">';
    foreach (FONTS as $id => [$name, $head, $body]) {
        $html .= '<div class="fp-item' . ($id === $cur ? ' on' : '') . '"><button type="button" class="fp-sw" data-font-id="' . e($id) . '" aria-pressed="' . ($id === $cur ? 'true' : 'false') . '">'
            . '<span class="fp-name" style="font-family:\'' . e($head) . '\', sans-serif">' . e(t($name)) . '</span>'
            . '<span class="fp-sample" style="font-family:\'' . e($body) . '\', sans-serif">Karate-do · Ąčęėįšųūž · Каратэ 123</span></button>'
            . design_like_html('font', $id, $named, $me) . '</div>';
    }
    return $html . '</div></div></div>';
}

function site_theme(): string
{
    $t = (string) site_setting('site_theme', 'light');
    return isset(THEMES[$t]) || (game_spirits() && isset(SPIRIT_ROOMS[$t])) ? $t : 'light';
}

/** Kokia tema rodoma: prisijungusiam - jo pasirinkta (išsaugota paskyrai), kitiems - svetainės.
 *  v2.32: prisijungusiam - viena iš dviejų žaidėjų vietų (place_theme). Išsaugota paskyros tema ir svetainės numatytoji nekeičiamos; Budo - budo_theme() */
function current_theme(): string
{
    $a = current_account();
    $t = (string) ($a['theme'] ?? '');
    if (game_spirits()) {
        return spirit_theme(isset(THEMES[$t]) || isset(SPIRIT_ROOMS[$t]) ? $t : site_theme());
    }
    if (!$a) {
        return site_theme();
    }
    return place_theme(isset(THEMES[$t]) ? $t : site_theme());
}

function theme_is_dark(string $t): bool
{
    return !empty(THEMES[SPIRIT_ROOMS[$t][2] ?? $t][2]);
}

/** body atributai: data-theme ir tamsiai temai - klasė theme-dark */
function theme_body_attrs(string $t, string $class = ''): string
{
    $cls = trim($class . (theme_is_dark($t) ? ' theme-dark' : ''));
    return ' class="' . e($cls) . '" data-theme="' . e($t) . '"';
}

/**
 * v2.25 Dojo vietos - img/zaidimas/ink-shadow/places-v225/NN.webp (1774 x 887, 2:1): numeris => [tema, pavadinimas].
 * v2.32: nebenaudojamos ir nerenkamos (failai lieka diske) - žaidėjams tik PLACES_PLAY (02 ir 16 su naujais piešiniais, žemiau). Sąrašas lieka dėl pavadinimų vertimų.
 * Vieta - tik paveikslėlis ir pavadinimas: spalvos, suvenyrai ir taisyklės lieka temos. Kur Dojo scenoje stovi kovotojas, skrynia, pagalvėlė ir lova - assets/vietos.js.
 */
const PLACES_V225 = [
    '01' => ['autumn', 'Rudens tyla Vilniuje'], '02' => ['nature', 'Už krioklio'], '03' => ['sea', 'Šiaurės švyturys'], '04' => ['dark', 'Perlų grota'],
    '05' => ['light', 'Auksinis ginkmedis'], '06' => ['volcano', 'Dangaus prieplauka'], '07' => ['mountains', 'Viršukalnių pastogė'], '08' => ['dunes', 'Vario kopos'],
    '09' => ['sakura', 'Vyšnių pakrantė'], '10' => ['winter', 'Po ledu'], '11' => ['dojo', 'Giedras Dojo rytas'], '12' => ['aurora', 'Debesų biblioteka'],
    '13' => ['space', 'Žiedų planeta'], '14' => ['nature', 'Visterijų sodas'], '15' => ['nature', 'Ūdros vingis'], '16' => ['space', 'Mėnulio ketera'],
];

/**
 * v2.32 (R15b): žaidėjai renkasi tik iš dviejų naujų vietų - 02 (gamta, krioklys rūke) ir 16 (kosmosas, Mėnulio krateris; nebe antroji).
 * Piešiniai - img/zaidimas/ink-shadow/places-v232/ (NN.webp 1774 x 887, NN-m.webp 1024 x 1536, NN-s.webp 480 x 240; .ai/anim/Batch35/R15/r15b-pack.cjs).
 * Kitos 14 vietų (places-v225/, PLACES_V225 viršuje) lieka diske, bet niekur nerodomos ir nerenkamos. Kiekviena tema rodo vieną iš dviejų (place_theme).
 */
const PLACES_PLAY = ['02' => ['nature', 'Už krioklio'], '16' => ['space', 'Mėnulio ketera']];

/** Žaidėjo tema iš dviejų: 'nature' (02) arba 'space' (16). Senos temos - pagal šviesumą (šviesios - 02, tamsios - 16); išsaugota reikšmė nekeičiama */
function place_theme(string $t): string
{
    foreach (PLACES_PLAY as [$th]) {
        if ($t === $th) {
            return $t;
        }
    }
    return theme_is_dark($t) ? 'space' : 'nature';
}

/**
 * Įkeltos vietos: [numeris, tema, pavadinimas, antroji (visada 0), platus NN.webp, status NN-m.webp, plytelė NN-s.webp, vietos draugas (visada '')] - kiekvienas su savo versija (failo data).
 * Tik PLACES_PLAY. Plataus failo nėra - tos temos vieta nerodoma (lieka ankstesnis temos fonas); stataus ar plytelės nėra - ''.
 */
function places_v225(): array
{
    static $list = null;
    if ($list !== null) {
        return $list;
    }
    $list = [];
    $dir = __DIR__ . '/../img/zaidimas/ink-shadow/places-v232/';
    $src = function (string $name) use ($dir): string {
        return is_file($dir . $name) ? url('img/zaidimas/ink-shadow/places-v232/' . $name) . '?v=' . filemtime($dir . $name) : '';
    };
    foreach (PLACES_PLAY as $id => [$th, $name]) {
        // raktas '16' PHP masyve tampa skaičiumi - visur tekstas '16', kaip '02'
        $id = sprintf('%02d', (int) $id);
        $wide = $src($id . '.webp');
        if (!isset(THEMES[$th]) || $wide === '') {
            continue;
        }
        $list[] = [$id, $th, t($name), 0, $wide, $src($id . '-m.webp'), $src($id . '-s.webp'), ''];
    }
    return $list;
}

/**
 * Fonas Dojo pasauliuose (body.dojo-world, prieš pirmą kadrą - body.dl-page) ir Naujienose bei Pamokose (body.fono-slinktis): kiekviena tema - viena iš dviejų vietų (place_theme), todėl
 * ir su sena išsaugota tema iš karto rodomas naujas piešinys, be ankstesnio. Gulsčias ekranas - platus NN.webp, stačias (plotis <= aukštis, kaip game-ink.js) - NN-m.webp.
 * --vieta - kuri vieta rodoma (assets/vietos.js: ta pati kamera Dojo, Naujienose ir Pamokose). Gilių piešinių ir slinkimo nebėra (--gylis: 1), html[data-vieta] nenaudojamas.
 */
function spirit_themes_head(): string
{
    if (!game_spirits()) {
        return '';
    }
    $style = '';
    foreach (SPIRIT_ROOMS as $id => [$file]) {
        $room = url(SPIRIT_SCENES . 'rooms/' . $file . '.png');
        $phone = url(SPIRIT_SCENES . 'phone/' . $file . '.png');
        $style .= 'body[data-theme="' . $id . '"]{--room-img:url("' . e($room) . '");--room-phone:url("' . e($phone) . '")}';
    }
    return '<link rel="stylesheet" href="' . e(asset_url('assets/spirit-themes.css')) . '"><style>' . $style . '</style>';
}

function places_v225_head(): string
{
    if (game_spirits()) {
        return spirit_themes_head();
    }
    $wide = '';
    $tall = '';
    foreach (places_v225() as [$id, $th, , , $src, $srcM]) {
        $of = [];
        foreach (array_keys(THEMES) as $k) {
            if (place_theme($k) === $th) {
                $of[] = '[data-theme="' . $k . '"]';
            }
        }
        // .dl-page:not(.scena) - Dojo puslapis dar prieš game-ink.js (pirmas piešimas jau su nauju piešiniu, ne su senu temos); kovoje (be dojo-world) - kaip buvo
        $sel = 'body:is(.dojo-world,.fono-slinktis,.dl-page:not(.scena)):is(' . implode(',', $of) . ')';
        $wide .= $sel . '{--fonas:url("' . $src . '");--vieta:' . $id . ';--gylis:1}';
        $tall .= $srcM !== '' ? $sel . '{--fonas:url("' . $srcM . '");--vieta:' . $id . ';--gylis:1}' : '';
    }
    if ($wide === '') {
        return '';
    }
    return '<style>@media (orientation:landscape){' . $wide . '}' . ($tall !== '' ? '@media (orientation:portrait){' . $tall . '}' : '') . '</style>';
}

/** Vietos piešinys kiekvienai temai (Dojo naršyklei, GAME.catalog.placeOf): tema => vietos numeris */
function places_of_themes(): array
{
    $ids = [];
    foreach (places_v225() as [$id, $th]) {
        $ids[$th] = $id;
    }
    $out = [];
    foreach (array_keys(THEMES) as $k) {
        if (isset($ids[place_theme($k)])) {
            $out[$k] = $ids[place_theme($k)];
        }
    }
    return $out;
}

/** Budo puslapių tema: prisijungusiam - jo paskyros (ta pati, kaip karateka.lt), kitiems - numatytoji Budo („taika_ui“) */
function budo_theme(): string
{
    $t = (string) (current_account()['theme'] ?? '');
    return isset(THEMES[$t]) ? $t : varz_ui()['theme'];
}

/**
 * Temos pasirinkimas: 🎨 mygtukas ir visos temos iš karto (paveikslėliai), be išskleidžiamo sąrašo.
 * $scope: 'me' (karateka.lt) ir 'budo' (Budo) - paskyrai; 'site' - visai svetainei; 'device' - tik šiam įrenginiui (sekretoriatas be paskyros).
 */
function theme_picker_html(string $scope, string $current, string $btnClass = ''): string
{
    $html = '<div class="theme-pick" data-scope="' . e($scope) . '" data-api="' . e(url('tema.php')) . '" data-csrf="' . e(csrf_token()) . '">'
        . '<button type="button" class="tp-btn ' . e($btnClass) . '" aria-expanded="false" title="' . e(t('Tema')) . '">' . icon('palette') . ($scope === 'budo' || $scope === 'device' ? '<span class="tp-lbl">' . e(t('Tema')) . '</span>' : '') . '</button>'
        . '<div class="tp-panel" hidden role="group" aria-label="' . e(t('Tema')) . '"><div class="tp-title">' . e($scope === 'me' || $scope === 'budo' ? t('Mano tema (išsaugoma paskyrai)') : ($scope === 'site' ? t('Svetainės tema (visiems)') : ($scope === 'device' ? t('Tema šiame įrenginyje') : t('Budo tema (visoms varžyboms)')))) . '</div><div class="tp-grid">';
    // Pikselių kambarių pastabos lieka Dojo, atskirai nuo senųjų temų.
    $likes = $scope === 'me' && !game_spirits() && can('design');
    $named = $likes ? design_likes_named() : [];
    $me = (int) (current_account()['id'] ?? 0);
    // v2.32: žaidėjo tema („me“) - tik dvi vietos (PLACES_PLAY), vietos pavadinimu ir naujo piešinio plytele. Budo, įrenginio ir svetainės - visos 13, kaip buvo
    $list = THEMES;
    $tiles = [];
    if ($scope === 'me' && game_spirits()) {
        $list = [];
        foreach (SPIRIT_ROOMS as $id => [$file, $name]) {
            $base = SPIRIT_ROOMS[$id][2] ?? $id;
            $list[$id] = [THEMES[$base][0], $name, THEMES[$base][2], ''];
            $tiles[$id] = url(SPIRIT_SCENES . 'thumb/' . $file . '.png');
        }
    } elseif ($scope === 'me') {
        $list = [];
        foreach (PLACES_PLAY as [$th, $pname]) {
            $list[$th] = [THEMES[$th][0], $pname, THEMES[$th][2], THEMES[$th][3]];
        }
        foreach (places_v225() as [, $th, , , $wide, , $tile]) {
            $tiles[$th] = $tile !== '' ? $tile : $wide;
        }
    }
    foreach ($list as $id => [$icon, $name, $dark, $scene]) {
        $palette = SPIRIT_ROOMS[$id][2] ?? $id;
        $bg = THEME_PAPER[$palette] . " url('" . ($tiles[$id] ?? url('img/temos/' . $scene)) . "') center/cover no-repeat";
        $btn = '<button type="button" class="tp-sw' . ($id === $current ? ' on' : '') . '" data-theme-id="' . $id . '" data-dark="' . ($dark ? 1 : 0) . '" aria-pressed="' . ($id === $current ? 'true' : 'false') . '">'
            . '<span class="tp-prev" style="background:' . e($bg) . '; --sw:' . e(THEME_ACCENTS[$palette] ?? 'transparent') . '"></span><span class="tp-name">' . e(t($name)) . '</span></button>';
        $html .= $likes ? '<div class="tp-item">' . $btn . design_like_html('theme', $id, $named, $me) . '</div>' : $btn;
    }
    if ($scope === 'budo' && can('budo')) {
        $html .= '</div><label class="tp-all small"><input type="checkbox" class="tp-all-chk"> ' . e(t('Ir numatytoji viešiems Budo puslapiams')) . '</label><div>';
    }
    if ($scope === 'me' && can('design')) {
        $html .= '</div><label class="tp-all small"><input type="checkbox" class="tp-all-chk"> ' . e(t('Ir numatytoji visiems lankytojams')) . '</label><div>';
    }
    if ($likes && review_ready()) {   // v2.22: pastaba apie dabar pasirinktą temą (assets/design-notes.js)
        $html .= '</div><div class="tp-note"><label><span>' . te('Pastaba apie temą') . ': <b></b></span><textarea rows="2" maxlength="' . DESIGN_NOTE_MAX . '" placeholder="' . te('Kas gerai, ką pakeisti?') . '"></textarea></label>'
            . '<p class="tp-ns" role="status"></p><ul></ul></div><div>';
    }
    return $html . '</div><p class="tp-err" role="alert" hidden>' . e(t('Temos išsaugoti nepavyko. Patikrinkite ryšį ir pasirinkite dar kartą.')) . '</p></div></div>';
}
