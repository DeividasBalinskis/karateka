<?php
// Karate kovos balansas: visi daiktų rinkiniai kovoja su visais trimis žaidimo būdais. Tikslas - kiekvienas laimi 45-55 %.
// php tools/zaidimo-balansas.php [kovų porai, numatyta 60]   (duomenų bazės nereikia)
if (!function_exists('t')) {
    function t(string $s, array $p = []): string { return $s; }
}
require __DIR__ . '/../public_html/app/game_fight.php';
require __DIR__ . '/../public_html/app/game_types.php';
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
