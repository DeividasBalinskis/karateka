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
// Kortos (v2): penkios savos (120 derinių, kuris tipas kokį skaičių turi) ir penkios paprastos, rankoje trys. Tikslas - nė vienas tipas ir
// nė viena paprasta gudrybė nelaimi daugiau kaip ~60 %, o pradinė kaladė prieš bet kurią kitą - bent 40 %
$types = array_keys(GT_TYPES);
$decks = [];
$perm = function (array $left, array $done) use (&$perm, &$decks) {
    if (!$left) { $decks[] = $done; return; }
    foreach ($left as $i => $v) { $l = $left; unset($l[$i]); $perm($l, array_merge($done, [$v])); }
};
$perm([1, 2, 3, 4, 5], []);
$by = [];
foreach (gt_cards() as $k => $c) { if ($c['r'] === 1) { $by[$c['type']][$c['num']] = $k; } }
$mk = function (array $d) use ($types, $by): array { $o = []; foreach ($d as $i => $num) { $o[] = $by[$types[$i]][$num]; } return gt_duel_deal([], $o); };
$rw = $rt = $why = $trick = [];
$draw = $rounds = $games = 0;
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
                foreach (['lad', 'twin'] as $w) {
                    $trick[$w] = ($trick[$w] ?? 0) + (in_array($w, $st['last']['why'][$x], true) ? 1 : 0);
                }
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
printf("lygiųjų %.1f%%, raundų %.2f, Laiptai suveikia %.0f%%, Dvyniai %.0f%%\n", 100 * $draw / $games, $rounds / $games, 100 * $trick['lad'] / array_sum($rt), 100 * $trick['twin'] / array_sum($rt));

/** Paprastos vaiko gudrybės: visada didžiausia, visada mažiausia, visada ten, kur matyti priedas; kiti - kaip kompiuteris */
$plan = function (array $st, string $x, string $how): string {
    if (!in_array($how, ['didžiausia', 'mažiausia', 'su priedu'], true)) {
        return gt_duel_think($st, $x, $how);
    }
    $best = [];
    foreach ($st['sides'][$x]['hand'] as $k) {
        $c = gt_cards()[$k];
        $sure = gt_card_value($c, ['type' => $c['type'], 'num' => $c['num']], $x, $st)[0] - ($c['type'] === 'zeme' && $c['num'] >= 4 ? GT_DUEL_ADD['rule'] : 0);   // priešininko korta nežinoma - tik tai, kas jau tikra
        $best[$k] = ($how === 'mažiausia' ? -$c['num'] : ($how === 'didžiausia' ? $c['num'] : $sure)) + random_int(0, 9) / 100;
    }
    arsort($best);
    return (string) array_key_first($best);
};
$match = function (string $how, string $bot, ?int $deck = null) use ($mk, $decks, $plan): float {
    $w = 0;
    for ($g = 0; $g < 1500; $g++) {
        $s = $g % 2 ? 'a' : 'b';
        $o = $s === 'a' ? 'b' : 'a';
        $d = [$s => $mk($decks[$deck ?? random_int(0, 119)]), $o => $mk($decks[random_int(0, 119)])];
        $st = gt_duel_state($d['a'], $d['b']);
        while (!$st['end']) {
            $st['picks'] = [$s => $plan($st, $s, $how), $o => $plan($st, $o, $bot)];
            $st = gt_duel_resolve($st);
        }
        $win = $st['end']['winner'];
        $w += $win === 0 ? .5 : ($win === ($s === 'a' ? 1 : 2) ? 1 : 0);
    }
    return $w / 15;
};
foreach (['easy', 'normal', 'hard', 'didžiausia', 'mažiausia', 'su priedu'] as $how) {
    printf("%-12s prieš lengvą %3.0f%%, vidutinį %3.0f%%, sunkų %3.0f%%\n", $how, $match($how, 'easy'), $match($how, 'normal'), $match($how, 'hard'));
}
$start = (int) array_search(array_map(function ($k) { return gt_cards()[$k]['num']; }, gt_start_deck()), $decks, true);   // ta pati kaladė kaip paprastųjų penketukas
printf("pradinė kaladė (%s) prieš bet kurią: vidutiniai %.0f%%, sunkūs %.0f%%\n", implode(' ', $decks[$start]), $match('normal', 'normal', $start), $match('hard', 'hard', $start));
