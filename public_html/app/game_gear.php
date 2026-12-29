<?php
// Dojo apranga (Deividas 2026-12-17 07:39 ir 07:44): virš kovotojo penki permatomi langeliai - galva, kimono, ant krūtinės, dešinė ir kairė ranka - ir atskirai gyvūnėlis.
// Daiktai skirstomi į ginklus (vienos rankos, ilgi dvirankiai, skydai) ir apsaugą (galvai, kūnui).
// Ženklų („5 tipų“) daiktai lieka savo vietose t_<vieta>, kaip ir anksčiau: raištis ant galvos, kimono, medalionas ant krūtinės, ginklas dešinėje rankoje.
// Pradinis rinkinys - s_<langelis>. Langelyje - vienas daiktas: užsidėjus kitą, ankstesnis nusiimamas.
// Pradinių daiktų negalima išmainyti (game_trade leidžia tik i_, c_, p_), jų nėra ir dovanose - todėl jų negalima nei padauginti, nei prarasti.
// Čia nėra GAME_* konstantų viršuje: failą skaito ir taisyklių testai be duomenų bazės.

const GT_SQUARES = ['galva' => 'Galva', 'kunas' => 'Kimono', 'krutine' => 'Ant krūtinės', 'desine' => 'Dešinė ranka', 'kaire' => 'Kairė ranka'];
const GT_SQUARE_SLOT = ['galva' => 'raistis', 'kunas' => 'kimono', 'krutine' => 'amuletas', 'desine' => 'ginklas'];   // langelis => ženklų daikto vieta (kairėje - tik pradiniai)
// Pradinis rinkinys: raktas => [rūšis, pavadinimas, kiek duodama, ką duoda]. Rūšys: one - vienos rankos ginklas, two - ilgas dvirankis, shield - skydas, head - galvai, chest - ant krūtinės
// Ką duoda: hit - smūgis stipresnis (tos rankos smūgiui), crit - itin stiprus smūgis %, hp - gyvybės, armor - kiekvienas gautas smūgis silpnesnis, dodge - išsisukti %
const GT_KIT = [
    's_pagalys'  => ['one', 'Pagalys', 2, ['hit' => 1]],
    's_kardas'   => ['one', 'Medinis kardas', 1, ['crit' => 3]],
    's_trumpas'  => ['one', 'Tonfa', 2, ['hit' => 1]],
    's_dvirankis'=> ['two', 'Naginata', 1, ['crit' => 3]],
    's_kimono'   => ['body', 'Mokinio kimono', 1, ['hp' => 2]],
    's_liemene'  => ['body', 'Treniruočių liemenė', 1, ['armor' => 1]],
    's_salmas'   => ['head', 'Mokinio šalmas', 1, ['dodge' => 2]],
    's_lazda'    => ['two', 'Ilga lazda', 1, ['hit' => 2]],
    's_lenta'    => ['shield', 'Lentos skydas', 1, []],
    's_kibiras'  => ['head', 'Kibiras', 1, ['hp' => 3]],
    's_puodas'   => ['head', 'Puodas', 1, ['armor' => 1]],
    's_amuletas' => ['chest', 'Medinis amuletas', 1, ['dodge' => 2]],
];
const GT_KIT_DRESS = ['desine' => 's_kardas', 'kaire' => 's_lenta', 'galva' => 's_salmas', 'kunas' => 's_kimono', 'krutine' => 's_amuletas'];   // vieną kartą - tik į tuščius langelius
// Tik rankos. Abi pozicijos tikrinamos kartu prieš įrašant rinkinį.
const GT_START_HANDS = [
    'shield' => ['s_kardas', 's_lenta'],
    'dual' => ['s_trumpas', 's_trumpas'],
    'staff' => ['s_dvirankis', ''],
    'one' => ['s_kardas', ''],
];

function gt_start_hands(array $eq, array $have, string $style): ?array
{
    if (!isset(GT_START_HANDS[$style])) {
        return null;
    }
    [$right, $left] = GT_START_HANDS[$style];
    if ($right === $left && ($have[$right] ?? 0) < 2) {
        return null;
    }
    $put = gt_gear_put($eq, $have, 'desine', $right);
    return $put === null ? null : gt_gear_put($put, $have, 'kaire', $left);
}

const GT_TWO_HANDED = ['i_ginklas_vanduo'];   // ženklų ginklas, laikomas abiem rankom (Upės lazda)
const GT_KIND_SQUARES = ['one' => ['desine', 'kaire'], 'two' => ['desine'], 'shield' => ['kaire'], 'head' => ['galva'], 'body' => ['kunas'], 'chest' => ['krutine']];
// Kovos būdas pagal tai, kas rankose. Ką kiekvienas reiškia karate kovoje - GT_STYLE_SAY (skaičiai - game_types.php: GT_DUAL_K, GT_STAFF_K, GT_SHIELD_K)
const GT_STYLES = ['bare' => 'Tuščiomis rankomis', 'one' => 'Vienas ginklas', 'dual' => 'Du ginklai', 'staff' => 'Ilgas ginklas', 'shield' => 'Ginklas ir skydas'];
const GT_STYLE_SAY = [
    'bare'   => 'Vienas smūgis ir vienas blokas',
    'one'    => 'Vienas smūgis ir vienas blokas',
    'dual'   => 'Du smūgiai į skirtingas vietas, kiekvienas silpnesnis',
    'staff'  => 'Vienas stipresnis smūgis, abi rankos užimtos',
    'shield' => 'Saugai dar vieną vietą: smūgis ten silpnesnis',
];

/** Daikto rūšis: one, two, shield, head, body, chest ('' - ne aprangos daiktas) */
function gt_gear_kind(string $k): string
{
    if (isset(GT_KIT[$k])) {
        return GT_KIT[$k][0];
    }
    $it = gt_items()[$k] ?? null;
    if (!$it) {
        return '';
    }
    return ['ginklas' => in_array($k, GT_TWO_HANDED, true) ? 'two' : 'one', 'raistis' => 'head', 'kimono' => 'body', 'amuletas' => 'chest'][$it['slot']];
}

/** Ar daiktas tinka į langelį. Ženklų daiktai - tik į savo vietą (ginklas - į dešinę ranką) */
function gt_gear_fits(string $k, string $sq): bool
{
    $kind = gt_gear_kind($k);
    if ($kind === '' || !in_array($sq, GT_KIND_SQUARES[$kind], true)) {
        return false;
    }
    return isset(GT_KIT[$k]) || (GT_SQUARE_SLOT[$sq] ?? '') === gt_items()[$k]['slot'];
}

/** Turimi aprangos daiktai [raktas => kiekis]: ženklų (i_) ir pradiniai (s_) */
function gt_gear_owned(int $heroId): array
{
    $have = q('SELECT item_key, qty FROM game_items WHERE hero_id = ? AND (item_key LIKE "i\_%" OR item_key LIKE "s\_%")', [$heroId])->fetchAll(PDO::FETCH_KEY_PAIR);
    return array_map('intval', array_intersect_key($have, gt_items() + GT_KIT));
}

/**
 * Kas kiekviename langelyje, kovos būdas ir ką duoda pradiniai daiktai. Neturimas ar netinkantis daiktas tiesiog nerodomas (duomenys lieka).
 * → sq [langelis => raktas], style, fx [hp, armor, dodge, crit, counter], hit [desine, kaire] - kiekvienos rankos smūgio priedas, perk - kovotojo savybė
 */
function gt_gear(array $hero, ?array $have = null): array
{
    $eq = (array) ($hero['equipped'] ?? []);
    $have = $have ?? gt_gear_owned((int) $hero['id']);
    $sq = [];
    foreach (array_keys(GT_SQUARES) as $s) {
        $t = isset(GT_SQUARE_SLOT[$s]) ? (string) ($eq['t_' . GT_SQUARE_SLOT[$s]] ?? '') : '';
        $k = $t !== '' && !empty($have[$t]) && gt_gear_fits($t, $s) ? $t : '';
        if ($k === '') {
            $x = (string) ($eq['s_' . $s] ?? '');
            $k = isset(GT_KIT[$x]) && !empty($have[$x]) && gt_gear_fits($x, $s) ? $x : '';
        }
        $sq[$s] = $k;
    }
    if (gt_gear_kind($sq['desine']) === 'two' || ($sq['kaire'] !== '' && $sq['kaire'] === $sq['desine'] && ($have[$sq['kaire']] ?? 0) < 2)) {
        $sq['kaire'] = '';   // dvirankis užima abi rankas; tą patį daiktą į abi rankas - tik turint du
    }
    $r = gt_gear_kind($sq['desine']);
    $l = gt_gear_kind($sq['kaire']);
    $style = $r === 'two' ? 'staff' : ($l === 'shield' ? 'shield' : ($r === 'one' && $l === 'one' ? 'dual' : ($r === 'one' || $l === 'one' ? 'one' : 'bare')));
    $fx = ['hp' => 0, 'armor' => 0, 'dodge' => 0, 'crit' => 0, 'counter' => 0];
    $hit = ['desine' => 0, 'kaire' => 0];
    foreach ($sq as $s => $k) {
        foreach (GT_KIT[$k][3] ?? [] as $f => $v) {
            if ($f === 'hit') {
                $hit[$s] += $v;
            } else {
                $fx[$f] += $v;
            }
        }
    }
    if ($style !== 'dual') {   // viena ranka smūgiuoja: jos priedas, o vienintelis ginklas kairėje - tas pats
        $hit = ['desine' => $hit['desine'] + ($style === 'one' ? $hit['kaire'] : 0), 'kaire' => 0];
    }
    return ['sq' => $sq, 'style' => $style, 'fx' => $fx, 'hit' => $hit, 'perk' => GT_PERKS[game_ink_shown((string) ($hero['species'] ?? ''))] ?? ''];   // išimto kovotojo - jo pakaitalo
}

/** Pradinių daiktų gyvybės ir šansai - prie kovos galios. Smūgio priedas lieka kiekvienai rankai atskirai (gt_gear hit) */
function gt_gear_pow(array $pow, array $g): array
{
    foreach (['hp', 'crit', 'dodge', 'counter'] as $f) {
        $pow[$f] += (int) ($g['fx'][$f] ?? 0);
    }
    return $pow;
}

/** Užsidėti ar nusiimti: $k - daiktas arba '' (nusiimti). Grąžina pakeistą equipped arba null, jei negalima */
function gt_gear_put(array $eq, array $have, string $sq, string $k): ?array
{
    if (!isset(GT_SQUARES[$sq])) {
        return null;
    }
    $slot = GT_SQUARE_SLOT[$sq] ?? '';
    if ($k === '') {
        unset($eq['s_' . $sq]);
        if ($slot !== '') {
            unset($eq['t_' . $slot]);
        }
        return $eq;
    }
    if (empty($have[$k]) || !gt_gear_fits($k, $sq)) {
        return null;
    }
    $other = $sq === 'desine' ? 'kaire' : ($sq === 'kaire' ? 'desine' : '');
    if ($other !== '' && ($have[$k] ?? 0) < 2) {   // vienintelis daiktas pereina iš kitos rankos
        $o = $other === 'desine' ? (string) (($eq['t_ginklas'] ?? '') ?: ($eq['s_desine'] ?? '')) : (string) ($eq['s_kaire'] ?? '');
        if ($o === $k) {
            unset($eq['s_' . $other]);
        }
    }
    if (isset(GT_KIT[$k])) {
        $eq['s_' . $sq] = $k;
        if ($slot !== '') {
            unset($eq['t_' . $slot]);   // langelyje vienas daiktas
        }
    } else {
        $eq['t_' . $slot] = $k;
        unset($eq['s_' . $sq]);
    }
    $kind = gt_gear_kind($k);
    if ($kind === 'two') {
        unset($eq['s_kaire']);   // dvirankis: kairė ranka atsilaisvina
    } elseif ($sq === 'kaire') {
        $r = (string) (($eq['t_ginklas'] ?? '') ?: ($eq['s_desine'] ?? ''));
        if (gt_gear_kind($r) === 'two') {   // į kairę ką nors paėmus, dvirankis padedamas
            unset($eq['t_ginklas'], $eq['s_desine']);
        }
    }
    return $eq;
}

/**
 * Pradinis rinkinys kiekvienam kovotojui (vieną kartą, saugu kartoti): du pagaliai, kardas, lazda, lenta, kibiras, puodas, medinis amuletas.
 * Pirmą kartą užsideda į tuščius langelius - jau užsidėtų daiktų neliečia. Vėliau nusiimtas lieka nusiimtas.
 */
function gt_gear_kit(array $hero): void
{
    $hid = (int) $hero['id'];
    $keys = array_keys(GT_KIT);
    $got = (int) q_value('SELECT COUNT(*) FROM game_items WHERE hero_id = ? AND item_key IN (' . implode(', ', array_fill(0, count($keys), '?')) . ')', array_merge([$hid], $keys));
    if ($got < count($keys)) {
        foreach (GT_KIT as $k => $it) {
            q('INSERT IGNORE INTO game_items (hero_id, item_key, qty, source) VALUES (?, ?, ?, "kit")', [$hid, $k, $it[2]]);
        }
    }
    $raw = (string) q_value('SELECT equipped FROM game_heroes WHERE id = ?', [$hid]);
    $eq = json_decode($raw, true) ?: [];
    if (!empty($eq['s_rinkinys'])) {
        return;
    }
    $g = gt_gear(['id' => $hid, 'equipped' => $eq, 'species' => $hero['species'] ?? '']);
    foreach (GT_KIT_DRESS as $s => $k) {
        if ($g['sq'][$s] === '' && !($s === 'kaire' && gt_gear_kind($g['sq']['desine']) === 'two')) {
            $eq['s_' . $s] = $k;
        }
    }
    $eq['s_rinkinys'] = 1;
    q('UPDATE game_heroes SET equipped = ? WHERE id = ? AND COALESCE(equipped, "") = ?', [json_encode($eq), $hid, $raw]);   // jei tuo pat metu kas nors pakeitė - nieko nerašo, kitą kartą bandys vėl
}

/** Naršyklei: langeliai, kovos būdas, priedai ir visi aprangos daiktai su grupėmis */
function gt_gear_catalog(): array
{
    $kit = [];
    foreach (GT_KIT as $k => $it) {
        $kit[$k] = [$it[0], t($it[1]), $it[3]];
    }
    return ['hands' => GT_START_HANDS, 'squares' => array_map('t', GT_SQUARES), 'kit' => $kit, 'two' => GT_TWO_HANDED, 'styles' => array_map('t', GT_STYLES), 'styleSay' => array_map('t', GT_STYLE_SAY),
            'perks' => GT_PERKS, 'perkV' => GT_PERK_V, 'perkSay' => array_map(function ($p) { return [t($p[0]), t($p[1])]; }, GT_PERK_SAY)];
}
