<?php
// Gyvūnėlių ir kortų balansas: botai žaidžia tarpusavyje. Tikslas - nė vienas gyvūnėlis ar kaladė nelaimi daugiau kaip 55 %.
// php tools/zaidimo-balansas-stalo.php keturi|kortos [partijų]   (duomenų bazės nereikia)
function t(string $s, array $p = []): string { return $s; }
const GAME_PETS = [];
require __DIR__ . '/../public_html/app/game_fight.php';
require __DIR__ . '/../public_html/app/game_board.php';
require __DIR__ . '/../public_html/app/game_types.php';
require __DIR__ . '/../public_html/app/game_duels.php';
$what = $argv[1] ?? 'keturi';
$n = (int) ($argv[2] ?? 60);
$win = $tot = $used = [];
if ($what === 'keturi') {
    $pets = array_keys(GT_POWERS);
    $side = function (string $p): array { return ['name' => '', 'pet' => $p, 'petName' => '', 'left' => $p === 'owlet' ? 3 : 1, 'again' => 0]; };
    $first = $games = 0;
    foreach ($pets as $p) {
        for ($i = 0; $i < $n; $i++) {
            $o = $pets[random_int(0, count($pets) - 1)];
            $s = $i % 2 ? 'a' : 'b';   // pusę partijų pradeda
            $m = ['status' => 'active', 'state' => gt_board_state($side($s === 'a' ? $p : $o), $side($s === 'a' ? $o : $p)), 'winner' => null];
            $hit = 0;
            for ($k = 0; $k < 90 && $m['status'] === 'active'; $k++) {
                $x = $m['state']['turn'];
                // truputis klaidų, kad partijos būtų įvairios (kaip žmonių)
                $mv = $m['state']['hint'] ? ['col' => $m['state']['hint']['col']] : (random_int(1, 100) <= 12 ? ['col' => random_int(0, 6)] : gt_board_think($m['state'], $x, 'normal'));
                $r = gt_board_move($m, $x, $mv);
                if (isset($r['error'])) {
                    $r = gt_board_move($m, $x, ['col' => gt_best_col($m['state']['board'], $x === 'a' ? 1 : 2, 1, ($m['state']['wall']['side'] ?? '') === $x ? $m['state']['wall']['col'] : $m['state']['twoCol'])]);
                }
                if (isset($r['error'])) { break; }
                $hit += $x === $s && !empty($mv['pet']) ? 1 : 0;
                $m = $r;
            }
            $w = $m['winner'];
            $win[$p] = ($win[$p] ?? 0) + ($w === ($s === 'a' ? 1 : 2) ? 1 : ($w ? 0 : .5));
            $tot[$p] = ($tot[$p] ?? 0) + 1;
            $used[$p] = ($used[$p] ?? 0) + ($hit ? 1 : 0);
            $first += $w === 1 ? 1 : 0;
            $games++;
        }
    }
    foreach ($pets as $p) { printf("%-11s laimi %4.1f%%  galia panaudota %3.0f%%\n", $p, 100 * $win[$p] / $tot[$p], 100 * $used[$p] / $tot[$p]); }
    printf("pradedantis laimi %.0f%%\n", 100 * $first / $games);
    exit;
}
// Kortos: kuris tipas kokį skaičių turi (120 kaladžių) ir kas laimi raundus
$types = array_keys(GT_TYPES);
$decks = [];
$perm = function (array $left, array $done) use (&$perm, &$decks) {
    if (!$left) { $decks[] = $done; return; }
    foreach ($left as $i => $v) { $l = $left; unset($l[$i]); $perm($l, array_merge($done, [$v])); }
};
$perm([1, 2, 3, 4, 5], []);
$by = [];
foreach (gt_cards() as $k => $c) { if ($c['r'] === 1) { $by[$c['type']][$c['num']] = $k; } }
$mk = function (array $d) use ($types, $by): array { $o = []; foreach ($d as $i => $num) { $o[] = $by[$types[$i]][$num]; } return ['deck' => $o]; };
$rw = $rt = $why = [];
$draw = $rounds = $games = 0;
$sm = $st0 = 0;
foreach ($decks as $i => $d) {
    for ($g = 0; $g < $n; $g++) {
        $lv = ['easy', 'normal', 'hard'][$g % 3];
        $st = gt_duel_state($mk($d), $mk($decks[random_int(0, 119)]));
        while (!$st['end']) {
            $st['picks'] = ['a' => gt_duel_think($st, 'a', $lv), 'b' => gt_duel_think($st, 'b', $lv)];
            $st = gt_duel_resolve($st);
            foreach (['a', 'b'] as $x) {
                $c = gt_cards()[$st['last'][$x]];
                $rt[$c['type']] = ($rt[$c['type']] ?? 0) + 1;
                $rw[$c['type']] = ($rw[$c['type']] ?? 0) + ($st['last']['w'] === $x ? 1 : ($st['last']['w'] === '' ? .5 : 0));
                $why[$c['type']] = ($why[$c['type']] ?? 0) + (in_array('rule', $st['last']['why'][$x], true) ? 1 : 0);
            }
        }
        $w = $st['end']['winner'];
        $win[$i] = ($win[$i] ?? 0) + ($w === 1 ? 1 : ($w ? 0 : .5));
        $draw += $w === 0 ? 1 : 0;
        $rounds += $st['round'] - 1;
        $games++;
    }
}
arsort($win);
$show = function (int $i) use ($decks, $win, $n, $types) { return sprintf('%4.1f%% ', 100 * $win[$i] / $n) . implode(' ', array_map(function ($t, $v) { return $t . $v; }, $types, $decks[$i])); };
$keys = array_keys($win);
echo implode("\n", array_map($show, array_merge(array_slice($keys, 0, 5), array_slice($keys, -5)))), "\n";
foreach ($types as $t) { printf("%-7s raundų laimi %4.1f%%, taisyklė suveikia %3.0f%%\n", $t, 100 * $rw[$t] / $rt[$t], 100 * $why[$t] / $rt[$t]); }
foreach ($types as $j => $t) { echo $t, ' '; foreach ([1, 2, 3, 4, 5] as $v) { $s = $c = 0; foreach ($decks as $i => $d) { if ($d[$j] === $v) { $s += $win[$i]; $c += $n; } } printf(' %d:%4.1f', $v, 100 * $s / $c); } echo "\n"; }
printf("lygiųjų %.1f%%, raundų %.2f\n", 100 * $draw / $games, $rounds / $games);
// Ar protingas laimi prieš lengvą
foreach (['easy', 'normal', 'hard'] as $l) { $w = 0; for ($g = 0; $g < 1500; $g++) { $st = gt_duel_state($mk($decks[random_int(0, 119)]), $mk($decks[random_int(0, 119)])); while (!$st['end']) { $st['picks'] = ['a' => gt_duel_think($st, 'a', 'normal'), 'b' => gt_duel_think($st, 'b', $l)]; $st = gt_duel_resolve($st); } $w += $st['end']['winner'] === 1 ? 1 : ($st['end']['winner'] ? 0 : .5); } printf("vidutinis prieš %s: %.0f%%\n", $l, $w / 15); }
