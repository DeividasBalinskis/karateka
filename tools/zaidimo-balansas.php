<?php
// Karate kovos balansas: visi daiktų rinkiniai kovoja su visais trimis žaidimo būdais. Tikslas - kiekvienas laimi 45-55 %.
// php tools/zaidimo-balansas.php [kovų porai, numatyta 60]   (duomenų bazės nereikia)
// php tools/zaidimo-balansas.php zonos [kovų porai, numatyta 2000]: visas pradinis rinkinys, PvP su paskola ir trys robotai.
// Kovos būdai pagal rankas (v3): php tools/zaidimo-balansas.php budai [kovų porai, numatyta 10000] - kiekvienas su kiekvienu ir kovotojų savybės;
//   php tools/zaidimo-balansas.php derinti [kovų taškui, numatyta 4000] - kaip keičiasi, keičiant GT_DUAL_K, GT_STAFF_K, GT_SHIELD_K (prieš vieną ginklą)
if (!function_exists('t')) {
    function t(string $s, array $p = []): string { return $s; }
}
require __DIR__ . '/../public_html/app/game_fight.php';
require __DIR__ . '/../public_html/app/game_types.php';
if (in_array($argv[1] ?? '', ['budai', 'derinti', 'zonos'], true)) {
    $n = max(100, (int) ($argv[2] ?? ($argv[1] === 'budai' ? 10000 : ($argv[1] === 'zonos' ? 2000 : 4000))));
    $have = array_fill_keys(array_keys(GT_KIT), 2);
    $hands = ['bare' => [], 'one' => ['s_desine' => 's_kardas'], 'pagalys' => ['s_desine' => 's_pagalys'], 'dual' => ['s_desine' => 's_pagalys', 's_kaire' => 's_pagalys'],
              'staff' => ['s_desine' => 's_lazda'], 'shield' => ['s_desine' => 's_kardas', 's_kaire' => 's_lenta']];
    if ($argv[1] === 'zonos') {
        // Tie patys pradiniai daiktai kaip gt_gear_kit. PvP trūkstamoms vietoms skolinami 3 žvaigždučių ženklai kaip gt_kit.
        $slots = array_combine(array_keys(GT_SLOTS), array_map(function ($type) { return [$type, 3]; }, array_slice(array_keys(GT_TYPES), 0, count(GT_SLOTS))));
        $species = array_keys(GT_PERKS);
        $starter = function (string $style, bool $loan) use ($slots, $species, $hands, $have): array {
            $who = $species[random_int(0, count($species) - 1)];
            $pet = GT_PET_START[random_int(0, count(GT_PET_START) - 1)];
            $s = gt_side(gt_kit_of($loan ? $slots : []), ['name' => $who, 'buddy' => $pet]);
            $eq = $hands[$style] + ['s_galva' => 's_kibiras', 's_krutine' => 's_amuletas'];
            $s['gear'] = gt_gear(['id' => 0, 'equipped' => $eq, 'species' => $who], $have);
            $s['pow'] = gt_gear_pow($s['pow'], $s['gear']);
            return $s;
        };
        $styles = ['pagalys', 'dual', 'staff', 'shield'];
        $rows = [];
        foreach ($styles as $i => $style) {
            foreach (array_merge(array_slice($styles, $i + 1), ['easy', 'normal', 'hard']) as $other) {
                $loan = in_array($other, $styles, true);
                $score = $ties = $rounds = 0;
                for ($j = 0; $j < $n; $j++) {
                    $a = $starter($style, $loan);
                    $b = $loan ? $starter($other, true) : gt_fight_bot($other);
                    $me = $j % 2 ? 'b' : 'a';
                    $st = $me === 'a' ? gt_fight_state($a, $b) : gt_fight_state($b, $a);
                    while (!$st['end']) {
                        if ($st['turn'] > GT_TURNS) {
                            throw new RuntimeException('Nebaigta kova');
                        }
                        foreach (['a', 'b'] as $side) {
                            // Atsitiktinis žaidėjas pasirenka Kiai, kai tik gali. Roboto elgesys lieka tikras.
                            $human = $loan || $side === $me;
                            $pick = gt_fight_pick($st, $side, $human ? 'easy' : $other);
                            if ($human) {
                                $pick['ki'] = (int) ($st['ki'][$side] >= $st['r']['kiai']);
                            }
                            if (gt_fight_choice($st, $side, $pick) !== $pick) {
                                throw new RuntimeException('Netinkamas pasirinkimas');
                            }
                            $st['picks'][$side] = $pick;
                        }
                        $st = gt_fight_resolve($st, true);
                        $rounds++;
                    }
                    $winner = $st['end']['winner'];
                    $ties += (int) ($winner === 0);
                    $score += $winner === 0 ? .5 : (int) ($winner === ($me === 'a' ? 1 : 2));
                }
                $rows[$style][$other] = ['score' => round(100 * $score / $n, 2), 'draws' => $ties, 'rounds' => round($rounds / $n, 2)];
            }
        }
        echo json_encode(['games' => $n * 18, 'n' => $n, 'k' => gt_fight_rules()['k'], 'rows' => $rows], JSON_THROW_ON_ERROR) . PHP_EOL;
        exit;
    }
    $mk = function (string $b, string $species = '') use ($hands, $have): array {   // be ženklų daiktų - tik rankos ir (jei nurodytas kovotojas) jo savybė
        $s = gt_side(gt_kit_of([]), ['name' => $b]);
        $s['gear'] = gt_gear(['id' => 0, 'equipped' => $hands[$b], 'species' => $species], $have);
        $s['pow'] = gt_gear_pow($s['pow'], $s['gear']);
        return $s;
    };
    /** Kiek % laimi $a prieš $b (lygiosios - pusė). Pusę kovų $a stovi pirmas, pusę - antras. $k - kiti rankų daugikliai (derinant) */
    $rate = function (array $a, array $b, int $n, array $k = []): float {
        $w = 0;
        for ($i = 0; $i < $n; $i++) {
            $st = $i % 2 ? gt_fight_state($b, $a) : gt_fight_state($a, $b);
            $st['r']['k'] = $k + $st['r']['k'];
            while (!$st['end']) {
                $st['picks'] = ['a' => gt_fight_pick($st, 'a', 'normal'), 'b' => gt_fight_pick($st, 'b', 'normal')];
                $st = gt_fight_resolve($st, true);
            }
            $w += $st['end']['winner'] === 0 ? .5 : ($st['end']['winner'] === ($i % 2 ? 2 : 1) ? 1 : 0);
        }
        return 100 * $w / $n;
    };
    $t0 = microtime(true);
    if ($argv[1] === 'derinti') {   // aplink dabartines konstantas: −0,04 … +0,04
        foreach (['dual' => GT_DUAL_K, 'staff' => GT_STAFF_K, 'shield' => GT_SHIELD_K] as $b => $now) {
            foreach ([-.04, -.02, 0, .02, .04] as $step) {
                printf("%-7s k=%.2f prieš vieną ginklą: %5.1f%%\n", $b, $now + $step, $rate($mk($b), $mk('one'), $n, [$b => $now + $step]));
            }
        }
    } else {
        printf("Kovų porai: %d. GT_ONE_K %.2f, GT_DUAL_K %.2f, GT_STAFF_K %.2f, GT_SHIELD_K %.2f. Lentelėje - kiek %% laimi eilutė prieš stulpelį\n", $n, GT_ONE_K, GT_DUAL_K, GT_STAFF_K, GT_SHIELD_K);
        $names = ['bare', 'one', 'dual', 'staff', 'shield'];
        $tab = [];
        foreach ($names as $i => $x) {
            foreach (array_slice($names, $i + 1) as $y) {
                $tab[$x][$y] = $rate($mk($x), $mk($y), $n);
                $tab[$y][$x] = 100 - $tab[$x][$y];
            }
        }
        echo str_pad('', 8) . implode('', array_map(function ($y) { return str_pad($y, 8, ' ', STR_PAD_LEFT); }, $names)) . "\n";
        foreach ($names as $x) {
            echo str_pad($x, 8) . implode('', array_map(function ($y) use ($tab, $x) { return str_pad($x === $y ? '-' : sprintf('%.1f', $tab[$x][$y]), 8, ' ', STR_PAD_LEFT); }, $names)) . "\n";
        }
        printf("pagalys prieš kardą (vienas ginklas): %.1f%%\n", $rate($mk('pagalys'), $mk('one'), $n));
        $perk = [];
        foreach (['smugis' => 'stone', 'globa' => 'turtle', 'gyvybes' => 'icepanda', 'gydo' => 'phoenix', 'kiai' => 'kitsune', 'atsakas' => 'hedgehog'] as $k => $sp) {   // savybė prieš be savybės: abu su kardu ir skydu (pradinis rinkinys)
            printf("savybė %-8s prieš be savybės: %.1f%%\n", $k, $perk[$k] = $rate($mk('shield', $sp), $mk('shield'), $n));
        }
        printf("laikas %.0f s\n", microtime(true) - $t0);
        echo json_encode(['n' => $n, 'one' => GT_ONE_K, 'k' => [GT_DUAL_K, GT_STAFF_K, GT_SHIELD_K], 'tab' => $tab, 'perk' => $perk]) . "\n";   // paskutinė eilutė - testui
        exit;
    }
    printf("laikas %.0f s\n", microtime(true) - $t0);
    exit;
}
$n = max(1, (int) ($argv[1] ?? 60));
$types = array_keys(GT_TYPES);
$kits = [];
// 70 pasiskirstymų: kiek kurio tipo iš keturių daiktų
$rec = function (array $c, int $i, int $left) use (&$rec, &$kits, $types) {
    if ($i === 4) { $c[$types[4]] = $left; $kits[] = $c; return; }
    for ($k = 0; $k <= $left; $k++) { $rec([$types[$i] => $k] + $c, $i + 1, $left - $k); }
};
$rec([], 0, 4);
$sides = [];
foreach ($kits as $c) {
    $w = [];
    foreach ($types as $t) { for ($i = 0; $i < $c[$t]; $i++) { $w[array_keys(GT_SLOTS)[count($w)]] = [$t, 3]; } }
    $sides[] = gt_side(gt_kit_of($w), ['name' => '', 'c' => $c]);
}
$styles = ['easy', 'normal', 'hard'];
$play = function (array $a, array $b, string $la, string $lb): array {
    $st = gt_fight_state($a, $b);
    while (!$st['end']) {
        $st['picks'] = ['a' => gt_fight_pick($st, 'a', $la), 'b' => gt_fight_pick($st, 'b', $lb)];
        $st = gt_fight_resolve($st, true);
    }
    return [$st['end']['winner'], $st['turn'] - 1];
};
$win = $tot = array_fill(0, count($sides), 0);
$turns = $games = $draw = 0;
$field = (int) ($argv[2] ?? 40);   // kiekvienas rinkinys - prieš tiek atsitiktinių kitų (visi prieš visus per ilgai)
foreach ($sides as $i => $a) {
    for ($f = 0; $f < $field; $f++) {
        $j = random_int(0, count($sides) - 1);
        for ($k = 0; $k < $n; $k++) {
            $s = $styles[$k % 3];
            [$w, $t] = $play($a, $sides[$j], $s, $s);
            $win[$i] += $w === 1 ? 1 : ($w === 0 ? .5 : 0); $tot[$i]++;
            $turns += $t; $games++; $draw += $w === 0 ? 1 : 0;
        }
    }
}
$rows = [];
$grp = [];
foreach ($sides as $i => $s) {
    $p = 100 * $win[$i] / $tot[$i];
    $c = $s['c']; $sh = array_filter($c); arsort($sh);
    $shape = implode('+', $sh);
    $rows[] = [$p, $shape, implode(' ', array_map(function ($t, $q) { return $t . ':' . $q; }, array_keys($sh), $sh)), $s['combo']];
    $grp['forma ' . $shape][] = $p;
    foreach ($sh as $t => $q) { $grp[$t . ' ' . $q][] = $p; }
    if ($s['combo']) { $grp['derinys ' . $s['combo']][] = $p; }
}
usort($rows, function ($a, $b) { return $b[0] <=> $a[0]; });
printf("kovų %d, vidutiniškai ėjimų %.2f, lygiųjų %.1f%%\n", $games, $turns / $games, 100 * $draw / $games);
foreach (array_merge(array_slice($rows, 0, 8), array_slice($rows, -8)) as $r) { printf("%5.1f%%  %-10s %s %s\n", ...$r); }
ksort($grp);
foreach ($grp as $g => $v) { printf("%-24s %5.1f%% (%d)\n", $g, array_sum($v) / count($v), count($v)); }
$out = count(array_filter($rows, function ($r) { return $r[0] < 45 || $r[0] > 55; }));
echo "už 45-55 % ribų: $out iš " . count($rows) . "\n";
// Kolekcija prieš kompiuterį: be daiktų ir su pilnu rinkiniu
foreach ($styles as $l) {
    foreach (['be daiktų' => gt_side(gt_kit_of([]), ['name' => '']), 'rinkinys' => gt_side(gt_kit_of(['ginklas' => ['ugnis', 3], 'raistis' => ['ugnis', 3], 'kimono' => ['vanduo', 3], 'amuletas' => ['vanduo', 3]]), ['name' => ''])] as $nm => $me) {
        $w = 0;
        for ($k = 0; $k < 2000; $k++) { $b = gt_fight_state($me, gt_fight_bot($l)); while (!$b['end']) { $b['picks'] = ['a' => gt_fight_pick($b, 'a', 'normal'), 'b' => gt_fight_pick($b, 'b', $l)]; $b = gt_fight_resolve($b, true); } $w += $b['end']['winner'] === 1 ? 1 : 0; }
        printf("prieš %-7s %-10s laimi %.0f%%\n", $l, $nm, $w / 20);
    }
}
