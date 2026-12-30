<?php
// Testams: karate kovos v3 taisyklės (app/game_types.php) - ginklai rankose, skydas, ilgas ginklas, kovotojo savybė. Tikros serverio taisyklės, be duomenų bazės ir be naršyklės.
//   php tests/setup/kovos-v3.php   → paskutinė eilutė - JSON: [[kas tikrinta, ar gerai, kas gauta], …]; skaito e2e/07zzf-dojo-kovos-budai.spec.js
if (PHP_SAPI !== 'cli') {
    exit;
}
$noise = [];
set_error_handler(function (int $no, string $msg, string $file, int $line) use (&$noise): bool { $noise[] = $msg . ' ' . basename($file) . ':' . $line; return true; });
if (!function_exists('t')) {
    function t(string $s, array $p = []): string
    {
        foreach ($p as $k => $v) {
            $s = str_replace('{' . $k . '}', (string) $v, $s);
        }
        return $s;
    }
}
require dirname(__DIR__, 2) . '/public_html/app/game_fight.php';
require dirname(__DIR__, 2) . '/public_html/app/game_types.php';

$out = [];
$ok = function (string $what, bool $is, $got = '') use (&$out) { $out[] = [$what, $is, json_encode($got, JSON_UNESCAPED_UNICODE)]; };
const HANDS = ['bare' => [], 'one' => ['s_desine' => 's_kardas'], 'pagalys' => ['s_desine' => 's_pagalys'], 'dual' => ['s_desine' => 's_pagalys', 's_kaire' => 's_pagalys'],
               'staff' => ['s_desine' => 's_lazda'], 'shield' => ['s_desine' => 's_kardas', 's_kaire' => 's_lenta'], 'puodas' => ['s_desine' => 's_kardas', 's_galva' => 's_puodas']];
/** Kovotojas su pradinio rinkinio daiktais rankose; be atsitiktinumų, jei $luck nenurodo kitaip. $species - kieno savybė, $buddy - gyvūnėlis */
$side = function (string $hands, array $luck = [], string $species = '', string $buddy = ''): array {
    $s = gt_side(gt_kit_of([]), ['name' => $hands, 'buddy' => $buddy]);
    $s['gear'] = gt_gear(['id' => 0, 'equipped' => HANDS[$hands], 'species' => $species], array_fill_keys(array_keys(GT_KIT), 2));
    $s['pow'] = $luck + ['dodge' => 0, 'crit' => 0, 'counter' => 0] + gt_gear_pow($s['pow'], $s['gear']);
    return $s;
};
// Išimtas K10 (beetle) be game.php: gt_gear veikia ir duoda pakaitalo (Kitsunės) savybę; kiti raktai - savo, nežinomas - jokios
$perk = function (string $sp): string { return gt_gear(['id' => 0, 'equipped' => HANDS['one'], 'species' => $sp], array_fill_keys(array_keys(GT_KIT), 2))['perk']; };
$ok('retired K10 fights with the Kitsune perk without game.php', $perk('beetle') === $perk('kitsune') && $perk('kitsune') === (GT_PERKS['kitsune'] ?? ''), [$perk('beetle'), $perk('kitsune')]);
$ok('other fighters keep their own perk, unknown gets none', $perk('turtle') === (GT_PERKS['turtle'] ?? '') && $perk('nobody') === '' && $perk('') === '', [$perk('turtle'), $perk('nobody')]);
/** Vienas ėjimas: pasirinkimai eina per tą patį patikrinimą, kaip iš naršyklės */
$turn = function (array $st, array $a, array $b): array {
    $st['picks'] = ['a' => gt_fight_choice($st, 'a', $a), 'b' => gt_fight_choice($st, 'b', $b)];
    return gt_fight_resolve($st);
};
/** Mažiausias ir didžiausias iš daugelio */
$range = function (callable $one, int $n = 500): array {
    $v = [];
    for ($i = 0; $i < $n; $i++) {
        $v[] = $one();
    }
    return [min($v), max($v)];
};
$r = function (float $lo, float $hi, float $k): array { return [(int) round($lo * $k), (int) round($hi * $k)]; };
$H = GT_HIT;
$single = $r($H[0], $H[1], GT_ONE_K);
$free = ['att' => 'kizami', 'def' => 'pilvas'];   // smūgis į galvą; blokas pilvas - galva atvira

// 1. Nauja kova - v3, taisyklės užšąla pradžioje
$st = gt_fight_state($side('one'), $side('dual'));
$ok('a new fight is v3 and keeps its rule numbers', $st['v'] === 3 && $st['r']['hit'] === GT_HIT && $st['r']['zones'] === 1 && $st['r']['k'] === ['one' => GT_ONE_K, 'dual' => GT_DUAL_K, 'staff' => GT_STAFF_K, 'shield' => GT_SHIELD_K] && $st['r']['kiai'] === GT_KIAI && $st['r']['turns'] === GT_TURNS && $st['r']['cap'] === GT_CRIT_CAP && $st['r']['perk'] === GT_PERK_V && $st['r']['pet'] === GT_PET_V, $st['r']);
$ok('every bot fight and every friend fight is v3', gt_fight_state($side('one'), gt_fight_bot('normal'))['v'] === 3);

// 2. Ką gali pasirinkti: pagal tai, kas rankose
$c = function (string $hands, array $p) use ($side): ?array { return gt_fight_choice(gt_fight_state($side($hands), $side('one')), 'a', $p); };
$ok('empty hands, one weapon, staff: a strike and a block, nothing more', $c('bare', $free + ['ki' => 0]) === $free + ['ki' => 0] && $c('one', $free) === $free + ['ki' => 0] && $c('staff', $free) === $free + ['ki' => 0]);
$ok('without two weapons a second strike is refused', $c('one', $free + ['att2' => 'barai']) === null && $c('staff', $free + ['att2' => 'barai']) === null && $c('shield', $free + ['att2' => 'barai']) === null);
$ok('two weapons: the second strike is needed and must go elsewhere', $c('dual', $free) === null && $c('dual', $free + ['att2' => 'kizami']) === null && $c('dual', $free + ['att2' => 'xx']) === null && $c('dual', $free + ['att2' => 'barai']) === $free + ['ki' => 0, 'att2' => 'barai']);
$ok('shield: one more place outside the block, falling back to the next zone', $c('shield', $free + ['def2' => 'galva']) === $free + ['ki' => 0, 'def2' => 'galva'] && $c('shield', $free) === $free + ['ki' => 0, 'def2' => 'kojos']
    && $c('shield', $free + ['def2' => 'pilvas']) === null && $c('shield', $free + ['def2' => 'kojos']) !== null && $c('shield', $free + ['def2' => 'nugara']) === null);
$ok('only a shield can guard one more place', $c('one', $free + ['def2' => 'galva']) === null && $c('dual', $free + ['att2' => 'barai', 'def2' => 'galva']) === null && $c('staff', $free + ['def2' => 'galva']) === null);
$st = gt_fight_state($side('dual'), $side('one'));
$ok('Kiai only when it is ready', gt_fight_choice($st, 'a', $free + ['att2' => 'barai', 'ki' => 1])['ki'] === 0 && gt_fight_choice(['ki' => ['a' => GT_KIAI]] + $st, 'a', $free + ['att2' => 'barai', 'ki' => 1])['ki'] === 1);
$ok('the browser cannot add anything else', gt_fight_choice($st, 'a', $free + ['att2' => 'barai', 'pet' => 99, 'v' => 99, 'k' => 9]) === $free + ['ki' => 0, 'att2' => 'barai']);

// 3. Smūgių dydžiai: tikros ribos iš daugelio ėjimų
$one = function (string $a, string $b, array $pa, array $pb, string $x = 'a', int $i = 0, array $luck = [], array $more = []) use ($side, $turn): ?array {
    $st = gt_fight_state($side($a, $luck), $side($b, $luck));
    $st = array_replace_recursive($st, $more);
    return $turn($st, $pa, $pb)['last']['blows'][$x][$i] ?? null;
};
$d = function (string $a, string $b, array $pa, array $pb, string $x = 'a', int $i = 0, array $luck = [], array $more = []) use ($one, $range): array {
    return $range(function () use ($one, $a, $b, $pa, $pb, $x, $i, $luck, $more): int { return $one($a, $b, $pa, $pb, $x, $i, $luck, $more)['d']; });
};

$ok('one weapon (sword): the blow is ' . $single[0] . '-' . $single[1], ($q = $d('one', 'one', $free, $free)) === $single, $q);
$ok('one stick: +1', ($q = $d('pagalys', 'one', $free, $free)) === $r($H[0] + 1, $H[1] + 1, GT_ONE_K), $q);
$ok('empty hands: unarmed strike without item bonuses', ($q = $d('bare', 'bare', $free, $free)) === $single, $q);
$dual = $free + ['att2' => 'maegeri'];   // galva ir pilvas; pilvo blokas sulaiko antrą
$ok('two weapons: the first blow is ×' . GT_DUAL_K . ' with its own +1', ($q = $d('dual', 'one', $free + ['att2' => 'gyaku'], $free)) === $r($H[0] + 1, $H[1] + 1, GT_DUAL_K), [$q, $r($H[0] + 1, $H[1] + 1, GT_DUAL_K)]);
$ok('two weapons: the second blow too, at another place', ($q = $d('dual', 'one', $free + ['att2' => 'gyaku'], $free, 'a', 1)) === $r($H[0] + 1, $H[1] + 1, GT_DUAL_K) && $one('dual', 'one', $free + ['att2' => 'gyaku'], $free)['att'] === 'kizami' && $one('dual', 'one', $free + ['att2' => 'gyaku'], $free, 'a', 1)['att'] === 'gyaku', $q);
$t2 = $turn(gt_fight_state($side('dual'), $side('one')), $dual, $free);
$ok('two weapons: each blow meets the block on its own', ($t2['last']['blows']['a'][0]['k'] ?? '') === 'hit' && ($t2['last']['blows']['a'][1]['k'] ?? '') === 'block' && $t2['last']['blows']['a'][1]['d'] === 0 && $t2['last']['blow']['a'] === $t2['last']['blows']['a'][0]['d'] && $t2['last']['kind']['a'] === 'hit', $t2['last']['blows']['a']);
$ok('long staff: one blow ×' . GT_STAFF_K . ' with its own +2', ($q = $d('staff', 'one', $free, $free)) === $r($H[0] + 2, $H[1] + 2, GT_STAFF_K) && count($t = $turn(gt_fight_state($side('staff'), $side('one')), $free, $free)['last']['blows']['a']) === 1, [$q, $r($H[0] + 2, $H[1] + 2, GT_STAFF_K)]);
$sh = ['att' => 'kizami', 'def' => 'krutine', 'def2' => 'galva'];   // b: blokas krūtinė, skydas - galva
$ok('a blow into the shield lands, but ×' . GT_SHIELD_K, ($q = $d('one', 'shield', $free, $sh)) === $r($H[0], $H[1], GT_ONE_K * GT_SHIELD_K) && ($e = $one('one', 'shield', $free, $sh))['k'] === 'hit' && !empty($e['sh']), [$q, $e ?? '']);
$ok('the main block still stops the whole blow', ($e = $one('one', 'shield', ['att' => 'gyaku', 'def' => 'pilvas'], $sh))['k'] === 'block' && $e['d'] === 0, $e);
$ok('a place outside the block and the shield gets the full blow', ($q = $d('one', 'shield', ['att' => 'barai', 'def' => 'pilvas'], $sh)) === $single, $q);
$st = $turn(gt_fight_state($side('one', ['counter' => 100]), $side('shield', ['counter' => 100])), $free, $sh);
$ok('a blow into the shield never brings a counter blow', $st['last']['back']['a'] === 0 && !empty($st['last']['blows']['a'][0]['sh']), $st['last']['back']);
$ok('Kiai: ×' . GT_CRIT . ' and cannot be dodged', ($q = $d('one', 'one', $free + ['ki' => 1], $free, 'a', 0, ['dodge' => 100], ['ki' => ['a' => GT_KIAI]])) === $r($H[0], $H[1], GT_ONE_K * GT_CRIT), $q);
$ok('crit and Kiai together never above ×' . GT_CRIT_CAP . ' (here the cap is set to 2)', ($q = $d('one', 'one', $free + ['ki' => 1], $free, 'a', 0, ['crit' => 100], ['ki' => ['a' => GT_KIAI], 'r' => ['cap' => 2]])) === $r($H[0], $H[1], GT_ONE_K * 2), $q);
$st = $turn(gt_fight_state($side('dual', ['crit' => 100]), $side('one')), $free + ['att2' => 'gyaku'], $free);
$ok('only the first blow that lands can be a crit', array_column($st['last']['blows']['a'], 'k') === ['crit', 'hit'], array_column($st['last']['blows']['a'], 'k'));
$st = $turn(gt_fight_state($side('dual'), $side('one', ['counter' => 100])), ['att' => 'kizami', 'att2' => 'gyaku', 'def' => 'galva'], ['att' => 'kizami', 'def' => 'galva']);
$ok('one full block: second strike still lands, one counter', array_column($st['last']['blows']['a'], 'k') === ['block', 'hit'] && $st['last']['back']['a'] === GT_COUNTER, [$st['last']['blows']['a'], $st['last']['back']]);
$ok('a pot on the head takes 1 off every blow taken', ($q = $d('dual', 'puodas', $free + ['att2' => 'gyaku'], $free)) === array_map(function ($v) { return $v - 1; }, $r($H[0] + 1, $H[1] + 1, GT_DUAL_K)), $q);
$st = gt_fight_state($side('staff'), $side('one'));
$st['r']['k']['staff'] = 2;
$ok('the fight keeps the numbers it began with (rules are read from the fight, not from today\'s constants)', ($q = $range(function () use ($st, $turn, $free): int { return $turn($st, $free, $free)['last']['blow']['a']; })) === [2 * ($H[0] + 2), 2 * ($H[1] + 2)], $q);

// Visos 4 pagrindinės zonos × 3 galimos skydo zonos × 4 taikiniai. Fiksuota žala.
$bad = [];
foreach (array_keys(GT_ZONES) as $def) {
    foreach (array_keys(GT_ZONES) as $extra) {
        if ($extra === $def) {
            continue;
        }
        foreach (GT_ATTACKS as $att => $zone) {
            $st = gt_fight_state($side('bare'), $side('shield', ['counter' => 100]));
            $st['r']['hit'] = [20, 20];
            $st['r']['k']['one'] = 1;
            $st = $turn($st, ['att' => $att, 'def' => 'galva'], ['att' => 'kizami', 'def' => $def, 'def2' => $extra]);
            $b = $st['last']['blows']['a'][0];
            if ($b['d'] !== ($def === $zone ? 0 : ($extra === $zone ? 10 : 20))
                || !empty($b['sh']) !== ($extra === $zone)
                || $st['last']['back']['a'] !== ($def === $zone ? GT_COUNTER : 0)
                || $st['ki']['b'] !== ($def === $zone ? 1 : 0)) {
                $bad[] = [$def, $extra, $zone, $b];
            }
        }
    }
}
$ok('all 48 shield combinations: one full block, one half, two open, no extra counter or Ki', !$bad, $bad);
$ok('invalid zone payload is rejected', $c('one', ['att' => ['kizami'], 'def' => 'galva']) === null);
$ok('shield fallback wraps from legs to head', $c('shield', ['att' => 'gyaku', 'def' => 'kojos'])['def2'] === 'galva');
$old = gt_fight_state($side('dual'), $side('shield', ['counter' => 100]));
unset($old['r']['zones'], $old['r']['k']['one']);
$old['r']['k']['shield'] = .92;
$ok('earlier v3 shield remains optional and may not overlap the second full zone', !isset(gt_fight_choice($old, 'b', $free)['def2']) && gt_fight_choice($old, 'b', $free + ['def2' => 'kojos']) === null);
$old = $turn($old, $free + ['att2' => 'gyaku'], ['att' => 'barai', 'def' => 'galva']);
$ok('earlier v3 retains both blocked zones and a single counter', array_column($old['last']['blows']['a'], 'k') === ['block', 'block'] && $old['last']['back']['a'] === GT_COUNTER, $old['last']);
$old = gt_fight_state($side('one'), $side('shield'));
unset($old['r']['zones'], $old['r']['k']['one']);
$old['r']['hit'] = [20, 20];
$old['r']['k']['shield'] = .9;
$old = $turn($old, $free, $sh);
$ok('earlier v3 retains old single and shield multipliers', $old['last']['blow']['a'] === 18, $old['last']);

// 4. Kovotojų savybės: vieną kartą, ne tuo pačiu smūgiu, kaip savo gyvūnėlio pagalba
$st = gt_fight_state($side('one', [], 'icepanda'), $side('one', [], 'kitsune'));
$ok('Toughness gives +' . GT_PERK_V . ' lives at the start, Quick Kiai one point', $st['hp']['a'] === GT_HP + GT_PERK_V &&$st['max']['a'] === $st['hp']['a'] && $st['ki']['b'] === 1 && $st['perk']['a']['at'] === 1 && $st['perk']['b']['at'] === 1 && count($st['log']) === 2, [$st['hp'], $st['ki'], $st['perk'], $st['log']]);
$st = $turn(gt_fight_state($side('one', [], 'stone'), $side('one', [], 'turtle')), $free, $free);
$e = $st['last']['blows'];
$ok('Mighty start +' . GT_PERK_V . ' on the first blow that lands; Toughness −' . GT_PERK_V . ' on the first blow taken (here the same blow)', ($e['a'][0]['perk'] ?? []) === ['a', 'b'] && empty($e['b'][0]['perk']) && array_column($st['last']['perk'], 'k') === ['smugis', 'globa'] && $st['perk']['a']['at'] === 1 && $st['perk']['b']['at'] === 1, [$e, $st['last']['perk']]);
$ok('the perk numbers are exact', ($q = $d('one', 'one', $free, $free, 'a', 0, [], ['perk' => ['a' => ['k' => 'smugis', 'v' => GT_PERK_V, 'at' => 0]]])) === [$single[0] + GT_PERK_V, $single[1] + GT_PERK_V], $q);
$st = gt_fight_state($side('one', [], 'stone', 'owlet'), $side('one', [], '', 'axolotl'));   // savo gyvūnėlis smogia stipriau tuo pačiu pirmu smūgiu
$st = $turn($st, $free, $free);
$a1 = $st['last']['blows']['a'][0];
$st = $turn($st, $free, $free);
$a2 = $st['last']['blows']['a'][0];
$ok('the perk never fires on the same blow as its own pet - it waits for the next one', ($a1['pet'] ?? []) === ['a'] && empty($a1['perk']) && ($a2['perk'] ?? []) === ['a'] && $st['perk']['a']['at'] === 2 && $st['pets']['a']['at'] === 1, [$a1, $a2]);
$st = gt_fight_state($side('one', [], 'phoenix'), $side('one'));
$st = $turn($st, $free, $free);
$ok('Recovery: +' . GT_PERK_V . ' lives after the first blow taken', $st['hp']['a'] === GT_HP - $st['last']['blow']['b'] + GT_PERK_V && array_column($st['last']['perk'], 'k') === ['gydo'], [$st['hp'], $st['last']['blow'], $st['last']['perk']]);
$st = $turn(gt_fight_state($side('one'), $side('one', [], 'hedgehog')), ['att' => 'kizami', 'def' => 'pilvas'], ['att' => 'kizami', 'def' => 'galva']);
$ok('Strike back: the first right block hurts the attacker by ' . GT_PERK_V, $st['last']['blows']['a'][0]['k'] === 'block' && $st['last']['blows']['a'][0]['perk'] === ['b'] && $st['last']['dmg']['a'] === $st['last']['blow']['b'] + GT_PERK_V, [$st['last']['blows'], $st['last']['dmg']]);
$st = $turn($st, ['att' => 'kizami', 'def' => 'pilvas'], ['att' => 'kizami', 'def' => 'galva']);
$ok('and only once', !$st['last']['perk'] && $st['last']['dmg']['a'] === $st['last']['blow']['b'], $st['last']['dmg']);

foreach ([['turtle', 'axolotl', 'perk', 'pets'], ['phoenix', 'puppy', 'pets', 'perk']] as [$who, $buddy, $first, $next]) {
    $st = gt_fight_state($side('one', [], $who, $buddy), $side('one', [], '', 'owlet'));
    $st = $turn($st, $free, $free);
    $wait = $st[$first]['a']['at'] === 1 && $st[$next]['a']['at'] === 0;
    $st = $turn($st, $free, $free);
    $ok('defensive aid and healing wait for distinct incoming hits: ' . $who, $wait && $st[$next]['a']['at'] === 2, $st['last']);
}

// 5. Kovos, pradėtos iki v3, baigiamos pagal v2: nei antro smūgio, nei skydo, nei daugiklių
$v2 = function (string $a, string $b) use ($side): array {
    $st = gt_fight_state($side($a), $side($b));
    $st['v'] = 2;
    unset($st['r'], $st['perk']);
    return $st;
};
$q = $range(function () use ($v2, $turn, $free): int { return $turn($v2('staff', 'shield'), $free, ['att' => 'kizami', 'def' => 'krutine', 'def2' => 'galva'])['last']['blow']['a']; });
$st = $turn($v2('dual', 'one'), $free + ['att2' => 'gyaku'], $free);
$ok('a v2 fight: the choice is only a strike and a block (no second strike, no shield)', gt_fight_choice($v2('dual', 'one'), 'a', $free + ['att2' => 'gyaku']) === $free + ['ki' => 0] && gt_fight_choice($v2('shield', 'one'), 'a', $free + ['def2' => 'galva']) === $free + ['ki' => 0]);
$ok('a v2 fight: a staff hits like empty hands and a shield does not guard (' . GT_HIT[0] . '-' . GT_HIT[1] . ')', $q === GT_HIT, $q);
$ok('a v2 fight: one blow each, no per-blow list, no perks', !isset($st['last']['blows']) && !isset($st['last']['perk']) && !isset($st['perk']) && $st['v'] === 2 && $st['turn'] === 2, $st['last']);
$st = $v2('dual', 'one');
$st['picks'] = ['a' => fight_auto_pick($st, 'a', false), 'b' => fight_auto_pick($st, 'b', false)];
$ok('a v2 fight: when time runs out the old choice is made', !isset($st['picks']['a']['att2']) && count($st['picks']['a']) === 3, $st['picks']);

// 6. Kompiuteris: rankos pagal lygį, pasirinkimai visada tinkami
$seen = ['easy' => [], 'normal' => [], 'hard' => []];
$bad = [];
foreach (['easy', 'normal', 'hard'] as $lvl) {
    for ($i = 0; $i < 90; $i++) {
        $bot = gt_fight_bot($lvl);
        $g = $bot['gear'];
        $seen[$lvl][$g['style']] = ($seen[$lvl][$g['style']] ?? 0) + 1;
        $typed = $g['sq']['desine'];
        if ($lvl === 'easy' && ($g['style'] !== 'one' || $g['hit']['desine'] !== 1 || $typed !== 's_pagalys')) {
            $bad[] = [$lvl, $g];
        }
        if ($lvl === 'hard' && (strpos($typed, 'i_ginklas_') !== 0 || ($typed === 'i_ginklas_vanduo') !== ($g['style'] === 'staff') || !in_array($typed, $bot['on'], true))) {
            $bad[] = [$lvl, $g, $bot['on']];
        }
        if ($lvl === 'normal' && (strpos($typed, 's_') !== 0 || count($bot['on']) !== 2)) {
            $bad[] = [$lvl, $g, $bot['on']];
        }
        if (($g['perk'] ?? '') !== GT_PERKS[gt_bot_art($lvl)['species']]) {
            $bad[] = [$lvl, 'perk', $g['perk']];
        }
    }
}
$ok('easy: one stick; normal: sword and shield, two sticks or a staff; hard: its own weapon in hand', !$bad && array_keys($seen['easy']) === ['one'] && count($seen['normal']) === 3 && count($seen['hard']) === 3 && !array_diff(array_keys($seen['normal'] + $seen['hard']), ['shield', 'dual', 'staff']), [$seen, array_slice($bad, 0, 2)]);
$bad = [];
$picks = 0;
foreach (['easy', 'normal', 'hard'] as $lvl) {
    for ($f = 0; $f < 30; $f++) {
        $st = gt_fight_state(gt_fight_bot($lvl), gt_fight_bot($lvl === 'easy' ? 'hard' : 'easy'));
        $st['bot'] = $lvl;
        while (!$st['end']) {
            $st['picks'] = ['a' => gt_fight_pick($st, 'a', $lvl), 'b' => fight_auto_pick($st, 'b', false)];
            foreach (['a', 'b'] as $x) {
                $picks++;
                $p = $st['picks'][$x];
                $style = $st['sides'][$x]['gear']['style'];
                if (gt_fight_choice($st, $x, $p) !== $p || ($style === 'dual') !== isset($p['att2']) || ($style === 'shield') !== isset($p['def2'])) {
                    $bad[] = [$style, $p];
                }
            }
            $st = gt_fight_resolve($st);
        }
    }
}
$ok("$picks choices of the computer and of a late player: always valid, two weapons always strike twice, a shield always guards one more place", !$bad, array_slice($bad, 0, 3));

// 7. Žurnalas: abu smūgiai ir skydas žodžiais
$st = $turn(gt_fight_state($side('dual'), $side('shield')), ['att' => 'kizami', 'att2' => 'barai', 'def' => 'galva'], ['att' => 'gyaku', 'def' => 'krutine', 'def2' => 'galva']);
$lines = array_values(array_filter($st['log'], function (array $l): bool { return $l['s'] === 'a' && in_array($l['k'], ['hit', 'crit', 'block', 'miss'], true); }));
$ok('the log tells both blows, the second one "with the second weapon", and the shield', count($lines) === 2 && strpos($lines[1]['t'], 'Antru ginklu:') === 0 && strpos($lines[0]['t'], 'skyd') !== false && $lines[0]['d'] === $st['last']['blows']['a'][0]['d'], $lines);
$st = gt_fight_state($side('one', [], 'stone'), $side('one', [], 'icepanda'));
$st = $turn($st, $free, $free);
$ok('the log tells when a perk helped', count(array_filter($st['log'], function (array $l): bool { return $l['k'] === 'perk'; })) === 2 && strpos(json_encode($st['log'], JSON_UNESCAPED_UNICODE), 'Galinga pradžia') !== false, $st['log']);

// 8. Tikros kovos: visi būdai prieš visus, gyvybės ribose, kiekvienas gyvūnėlis ir savybė - ne daugiau kaip kartą
$bad = [];
$builds = ['bare', 'one', 'dual', 'staff', 'shield', 'puodas'];
$games = 0;
foreach ($builds as $a) {
    foreach ($builds as $b) {
        for ($i = 0; $i < 6; $i++, $games++) {
            $sp = array_keys(GT_PERKS);
            $st = gt_fight_state($side($a, ['dodge' => 8, 'crit' => 10, 'counter' => 12], $sp[random_int(0, count($sp) - 1)], 'owlet'), $side($b, ['dodge' => 8, 'crit' => 10, 'counter' => 12], $sp[random_int(0, count($sp) - 1)], 'crab'));
            $n = ['a' => 0, 'b' => 0];
            while (!$st['end'] && $st['turn'] < 40) {
                $st['picks'] = ['a' => gt_fight_pick($st, 'a', 'normal'), 'b' => gt_fight_pick($st, 'b', 'hard')];
                $st = gt_fight_resolve($st);
                foreach ($st['last']['perk'] as $p) {
                    $n[$p['s']]++;
                }
                foreach (['a', 'b'] as $x) {
                    if ($st['hp'][$x] > $st['max'][$x] || $st['hp'][$x] < 0 || count($st['last']['blows'][$x]) !== ($st['sides'][$x]['gear']['style'] === 'dual' ? 2 : 1)) {
                        $bad[] = ['hp or blows', $a, $b, $st['hp'], $st['last']['blows']];
                    }
                }
            }
            foreach (['a', 'b'] as $x) {
                if ($n[$x] > 1 || ($n[$x] && !$st['perk'][$x]['at'])) {
                    $bad[] = ['perk', $a, $b, $x, $n[$x], $st['perk'][$x]];
                }
            }
        }
    }
}
$ok("$games whole fights of every kind against every kind: lives within bounds, the right number of blows, each perk at most once", !$bad, array_slice($bad, 0, 3));
require_once dirname(__DIR__, 2) . '/public_html/app/game_board.php';
require_once dirname(__DIR__, 2) . '/public_html/app/game_duels.php';
$kit = array_map(fn ($item) => $item[2], GT_KIT);
$ok('starter set has all slots and a pair of tonfas', $kit['s_trumpas'] === 2 && $kit['s_dvirankis'] === 1 && count(GT_KIT_DRESS) === 5);
foreach (GT_KIT_DRESS as $slot => $key) {
    $ok('starter fits ' . $slot, gt_gear_fits($key, $slot));
}
$hold = ['s_kunas'=>'s_liemene','s_galva'=>'s_salmas'];
foreach (GT_START_HANDS as $style => $items) {
    $outfit = gt_start_hands($hold, $kit, $style);
    $mode = gt_gear(['id'=>0,'equipped'=>$outfit], $kit);
    $ok('starter hands ' . $style, $mode['style'] === $style && array_intersect_assoc($hold, $outfit) === $hold);
}
$ok('no partial or forged presets', gt_start_hands([], ['s_trumpas'=>1], 'dual') === null && gt_start_hands([], [], 'unknown') === null);
$pair = gt_gear(['id' => 0, 'equipped' => ['s_desine'=>'s_trumpas','s_kaire'=>'s_trumpas']], $kit);
$ok('two short swords each give one point', $pair['style'] === 'dual' && $pair['hit'] === ['desine'=>1, 'kaire'=>1]);
$player = ['pet'=>'bunny', 'petName'=>'Test', 'left'=>1, 'again'=>1];
$round = ['state'=>gt_board_state($player,$player),'status'=>'active'];
$round['state']['board'] = array_fill(0, BOARD_H, array_fill(0, BOARD_W, 3));
$round['state']['board'][0][0] = $round['state']['board'][0][1] = 0;
$round['state']['wall'] = ['side'=>'a','col'=>1,'n'=>1];
$ok('bunny needs two legal columns', isset(gt_board_move($round, 'a', ['pet'=>1])['error']));
$round['state']['wall'] = null;
$bunny = gt_board_move($round, 'a', ['pet'=>1]);
$bunny = gt_board_move($bunny, 'a', ['col'=>0]);
$ok('second drop has a legal destination',gt_free_columns($bunny['state']) === [1]);
$double = ['state'=>gt_board_state($player, array_replace($player,['pet'=>'phoenix'])), 'status'=>'active'];
$double = gt_board_move($double,'a',['pet'=>1]);
$double = gt_board_move($double,'a',['col'=>1]);
$afterFirst = $double['state']['board'];
$double = gt_board_move($double,'a',['col'=>4]);
$double = gt_board_move($double,'b',['pet'=>1]);
$ok('Phoenix undoes the second Bunny token, not both', $double['state']['board'] === $afterFirst && $double['state']['turn'] === 'b');
$round['state']['sides']['a']['pet']='puppy';
$guard = gt_board_move($round, 'a', ['pet'=>1, 'c'=>0]);
$guard['state']['sides']['a']['left']=1;
$ok('a bonus guard cannot replace a pending guard', gt_board_targets($guard['state'],'a')===[] && isset(gt_board_move($guard,'a',['pet'=>1,'c'=>1])['error']));
$ok('a stale action cannot add a second piece', isset(gt_board_move($guard,'a',['col'=>1,'seq'=>0])['error']));
$guard = gt_board_move($guard, 'a', ['col'=>1, 'seq'=>1]);
$ok('blocked opponent passes once', $guard['state']['turn']==='a' && $guard['state']['wall']===null && gt_free_columns($guard['state']) === [0]);
$end = gt_board_move($guard,'a',['col'=>0]);
$ok('the last token ends the game', $end['status']==='done');

// Taškinė sistema: patikros eina per tikrus pasirinkimus ir viso ėjimo rezultatą.
$points = function (array $a, array $b): array {
    $s = gt_fight_state($a, $b, true);
    foreach (['a','b'] as $x) {
        foreach (['dodge','counter','crit'] as $stat) {
            $s['sides'][$x]['pow'][$stat] = 0;
        }
    }
    return $s;
};
$build = static function (array $types, int $stars=3, array $loans=[]) use ($points,$side): array {
    $actor = $side('bare');
    $wear = array_combine(array_slice(array_keys(GT_SLOTS),0,count($types)),array_map(fn($t)=>[$t,$stars],$types));
    $actor = gt_side(gt_kit_of($wear),[]) + $actor;
    $actor['lent'] = $loans;
    return $points($actor,$side('bare'));
};
foreach ([1,2,3] as $rank) {
    $mix = $build(['vejas','vejas','zeme','zaibas'],$rank);
    $ok('a complete mixed kit gets one point at rank '.$rank, $mix['max']['a']===8 && $mix['sides']['a']['gear']['guardPoint']);
}
foreach (['ugnis','vanduo'] as $element) {
    $loans = [$element==='ugnis'?'ginklas':'kimono','raistis','amuletas'];
    $loan = $build([$element,'zeme',$element,'vejas'],3,$loans);
    $ok('a balanced pair can be borrowed: '.$element, $loan['sides']['a']['gear']['guardPoint'] && $loan['sides']['a']['gear']['fx']['hp']===1);
}
foreach ([['vejas','vejas','zeme'],['vejas','vejas','vejas','vejas'],['vejas','zeme','vejas','zeme'],['ugnis','ugnis','vanduo','vejas']] as $excluded) {
    $checkKit = $build($excluded);
    $ok('no stacked guard bonus on '.implode('/',$excluded), !$checkKit['sides']['a']['gear']['guardPoint']);
}
$allLoan = $build(array_slice(array_keys(GT_TYPES),0,4),3,array_keys(GT_SLOTS));
$ok('four defaults have no guard point',!$allLoan['sides']['a']['gear']['guardPoint']);
$before = $mix;
$before['hp']['a'] = $before['max']['a'] = 7;
unset($before['sides']['a']['gear']['guardPoint']);
$ok('existing mixed fight does not change maximum after a turn',$turn($before,$free,$free)['max']['a']===7);
$p = $points($side('bare'),$side('bare'));
$ok('new Spirit fights start at seven, existing rules still use the frozen maximum', $p['hp'] === ['a'=>7,'b'=>7] && (gt_fight_state($side('bare'),$side('bare'))['max']['a'] > 7));
for ($j=1; $j<=3; $j++) {
    $p = $turn($p,$free,$free);
    $ok('basic hit takes one and charges a Ki point, round '.$j, $p['hp']['b']===7-$j && $p['ki']['a']===$j);
}
$p = $turn($p,$free+['ki'=>1],$free);
$ok('spending three Ki adds one and empties the gauge', $p['hp']['b']===2 && $p['ki']['a']===0);
$p = $points($side('staff'),$side('shield'));
$p['ki']['a'] = 3;
$p = $turn($p,$free+['ki'=>1],$sh);
$receipt = array_values(array_filter($p['log'], fn ($r)=> $r['s']==='a' && isset($r['parts'])))[0] ?? [];
$ok('round recap adds up to two points and captures the real Ki spend',
    ($receipt['parts'] ?? []) === ['hit'=>1, 'ki'=>2, 'shield'=>-1]
    && array_sum($receipt['parts'])===$receipt['d'] && $receipt['totals']===[7,6,3,0]);
$ok('heavy Kiai hits for 3 minus one shield point', $p['hp']['b']===5 && $p['last']['blows']['a'][0]['sh']===1);
$p = $turn($points($side('one'),$side('shield')),$free,$sh);
$ok('shield absorption is not a direct block and does not charge either fighter', $p['hp']['b']===7 && $p['ki']===['a'=>0,'b'=>1] && $p['last']['blows']['a'][0]['k']==='block');
$p = $turn($points($side('dual'),$side('shield')),$free+['att2'=>'barai'],$sh);
$ok('after a shield absorption a backup strike lands without charging Ki', $p['hp']['b']===6 && $p['ki']['a']===0 && array_column($p['last']['blows']['a'],'k')===['block','hit']);
$p = $turn($points($side('dual'),$side('bare')),$free+['att2'=>'barai'],$free);
$ok('the second weapon never doubles a successful first hit', $p['hp']['b']===6 && count($p['last']['blows']['a'])===1 && $p['ki']['a']===1);
$fast = $side('bare');
$fast['gear']['perk']='kiai';
$tank = $side('bare');
$tank['gear']['perk']='gyvybes';
$tank['pts']['vanduo']=2;
$tank['pts']['ugnis']=2;
$p = $points($fast,$tank);
$ok('fast fighters start with a full Ki gauge, HP perk agrees with displayed HP', $p['ki']['a']===3 && $p['max']['b']===9 && $p['sides']['b']['pow']['hp']===9);
$p = $turn($p,$free,$free);
$ok('two fire stars share a single boosted hit', $p['hp']['a']===5 && $p['sides']['b']['fireLeft']===0);
$p = $turn($p,$free,$free);
$ok('fire is not a permanent damage increase', $p['hp']['a']===4);
$empty = gt_board_state($player,$player);
foreach (['kitten','dragonling','crab','pandacub'] as $pet) {
    $empty['sides']['a']['pet'] = $pet;
    $ok($pet.' has no legal pet move on an empty board', gt_board_targets($empty,'a')===[]);
}
$deck = array_slice(array_keys(gt_cards()), 0, 4);
[$c0, $c1, $c2, $c3] = $deck;
$dup = gt_duel_state(['hand'=>[$c0, $c1, $c0], 'pile'=>[$c3]], ['hand'=>[$c2], 'pile'=>[]]);
$badpick = gt_duel_pick(['status'=>'active','state'=>$dup], 'a', $c0, 1, 1);
$ok('reject an index which does not hold the chosen card', isset($badpick['error']));
$dup['sides']['a']['chosenSlot'] = 2;
$dup['picks'] = ['a'=>$c0,'b'=>$c2];
$ok('a private hand slot stays hidden from opponents and spectators',
    !isset(gt_view_filter($dup,'kortos','b')['sides']['a']['chosenSlot']) && !isset(gt_view_filter($dup,'kortos',null)['sides']['a']['chosenSlot']));
$dealt = gt_duel_resolve($dup);
$ok('when two cards match, replace only the chosen one', $dealt['sides']['a']['hand'] === [$c0,$c1,$c3] && !isset($dealt['sides']['a']['chosenSlot']));
$empty['sides']['a']['pet']='kitten';
$empty['board'][BOARD_H-1][1]=1;
$ok('kitten can start from either column, only on the correct turn', count(gt_board_targets($empty,'a'))===4 && gt_board_targets($empty,'b')===[]);
$loan = $side('shield');
$loan['gear']['sq']['kunas'] = 's_kimono';
$loan['lent'] = ['kimono'];
$loan['pts']['vanduo'] = 3;
$p = $points($loan,$side('bare'));
$ok('a temporary element replaces the same-slot starter bonus, no double HP', $p['hp']['a']===8 && $p['sides']['a']['gear']['style']==='shield');
$left = $side('one');
$left['gear']['sq']['desine'] = '';
$left['gear']['sq']['kaire'] = 's_kardas';
$left['lent'] = ['ginklas'];
$right = $left;
$right['gear']['sq']['desine'] = 's_kardas';
$right['gear']['sq']['kaire'] = '';
$p = gt_fight_state($left, $right, true);
$ok('a single borrowed weapon follows either hand and gives identical power',
    $p['sides']['a']['pow'] === $p['sides']['b']['pow'] && $p['sides']['a']['gear']['borrowed'] === ['kaire'=>'ginklas']);
$p = $points($side('bare'), $side('bare'));
$p['hp'] = ['a'=>1, 'b'=>1];
$p['ki']['a'] = 3;
$p = $turn($p, $free+['ki'=>1], $free);
$ok('a simultaneous knockout is a draw, even when one strike is stronger',
    $p['hp'] === ['a'=>0,'b'=>0] && ($p['end']['winner'] ?? -1) === 0 && $p['last']['blow']['a'] > $p['last']['blow']['b']);
$full = $side('bare');
$full['on'] = array_map(fn($q)=>'i_'.$q.'_ugnis',array_keys(GT_SLOTS));
$full['pts']['ugnis']=12;
$p = $points($full,$side('bare'));
$ok('four matching items grant one health separately from their two fire hits', $p['hp']['a']===8 && $p['sides']['a']['fireLeft']===2);
$full['combo']='vanduo+zaibas';
$full['pts']['ugnis']=0;
$p = $points($full,$side('bare'));
for($j=0; $j<3; $j++) $p=$turn($p,$free,$free);
$ok('rain adds one on turn three without a hidden heal', $p['hp']['a']===4 && $p['hp']['b']===3);
$publicState=gt_view_filter($p,'kova','b');
$ok('both players see who spent a combo without the private battle memory', $publicState['sides']['a']['comboUsed'] && !$publicState['sides']['b']['comboUsed'] && !isset($publicState['mem']));
$ok('no PHP warnings', !$noise, array_slice(array_unique($noise), 0, 5));
echo PHP_EOL . json_encode($out, JSON_UNESCAPED_UNICODE);
