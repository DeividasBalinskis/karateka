<?php
// Testams: gyvūnėlių pagalba karate kovoje (app/game_types.php) - tikros serverio taisyklės, be duomenų bazės ir be naršyklės.
//   php tests/setup/gyvuneliu-pagalba.php   → paskutinė eilutė - JSON: [[kas tikrinta, ar gerai, kas gauta], …]; skaito e2e/07zzc-dojo-kovos-daiktai.spec.js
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
/** Kovotojas be daiktų ir be atsitiktinumų: išsisukimo, itin stipraus ir atsakomojo smūgio šansai - tik tokie, kokie nurodyti */
$side = function (string $buddy, array $luck = []): array {
    $s = gt_side(gt_kit_of([]), ['name' => $buddy === '' ? 'be' : $buddy, 'buddy' => $buddy]);
    $s['pow'] = $luck + ['dodge' => 0, 'crit' => 0, 'counter' => 0] + $s['pow'];
    return $s;
};
// Šis failas tikrina v2 gyvūnėlių taisykles (smūgis 20-26). Naujos kovos - v3, todėl v2 kova sukuriama aiškiai, kaip e2e/07zzc legacy(): be 'r', 'perk' ir rankų, v = 2, Kiai 0, žurnalas tuščias
$legacy = function (array $st): array {
    unset($st['r'], $st['perk'], $st['sides']['a']['gear'], $st['sides']['b']['gear']);
    $st['v'] = 2;
    $st['ki'] = ['a' => 0, 'b' => 0];
    $st['log'] = [];
    return $st;
};
$fight = function (string $a, string $b, array $luck = []) use ($side, $legacy): array { return $legacy(gt_fight_state($side($a, $luck), $side($b, $luck))); };
$fight3 = function (string $a, string $b, array $luck = []) use ($side): array { return gt_fight_state($side($a, $luck), $side($b, $luck)); };   // dabartinė v3 kova
/** Vienas ėjimas, abu smūgiuoja į galvą: $a, $b - ar to kovotojo smūgis pasiekia (kitaip jį sulaiko blokas) */
$turn = function (array $st, bool $a = true, bool $b = true, int $ki = 0): array {
    $st['picks'] = ['a' => ['att' => 'kizami', 'def' => $b ? 'pilvas' : 'galva', 'ki' => $ki], 'b' => ['att' => 'kizami', 'def' => $a ? 'pilvas' : 'galva', 'ki' => $ki]];
    return gt_fight_resolve($st);
};
/** Tikros smūgio ribos: mažiausias ir didžiausias iš daugelio */
$range = function (callable $one): array {
    $v = [];
    for ($i = 0; $i < 500; $i++) {
        $v[] = $one();
    }
    return [min($v), max($v)];
};
$helped = function (array $st): array { return array_map(function (array $p): string { return $p['s'] . ' ' . $p['k'] . ' ' . $p['v']; }, $st['last']['pet']); };

// 1. Dydis: pagalba visada lygiai 3 gyvybės ir abiem pusėms vienoda (a - kas pakvietė, b - priešininkas ar kompiuteris)
foreach (['a', 'b'] as $x) {
    $blow = function (string $me, string $foe, int $ki = 0) use ($x, $fight, $turn, $range): array {
        return $range(function () use ($x, $me, $foe, $ki, $fight, $turn): int {
            $st = $x === 'a' ? $fight($me, $foe) : $fight($foe, $me);
            $st['ki'] = ['a' => GT_KIAI, 'b' => GT_KIAI];
            return $turn($st, true, true, $ki)['last']['blow'][$x];
        });
    };
    $ok("$x: a blow without pets is 20-26", ($r = $blow('', '')) === [20, 26], $r);
    $ok("$x: a striking pet adds exactly 3", ($r = $blow('owlet', 'axolotl')) === [23, 29], $r);
    $ok("$x: a guarding pet takes off exactly 3", ($r = $blow('axolotl', 'puppy')) === [17, 23], $r);
    $ok("$x: strike against guard cancel out", ($r = $blow('foxcub', 'kitten')) === [20, 26], $r);
    $ok("$x: a Kiai blow is multiplied, the pet's 3 are not", ($r = $blow('owlet', 'axolotl', 1)) === [33, 42], $r);
}
// 1b. Dabartinės (v3) kovos: tas pats gyvūnėlio +3, tik smūgis × GT_ONE_K (viena ranka): 24-31; pagalba - tik pirmame pataikiusiame ėjime
foreach (['a', 'b'] as $x) {
    $blow3 = function (string $me, string $foe) use ($x, $fight3, $turn, $range): array {
        return $range(function () use ($x, $me, $foe, $fight3, $turn): int {
            return $turn($x === 'a' ? $fight3($me, $foe) : $fight3($foe, $me))['last']['blow'][$x];
        });
    };
    $ok("$x v3: a blow without pets is 24-31", ($r = $blow3('', '')) === [24, 31], $r);
    $ok("$x v3: a striking pet adds exactly 3", ($r = $blow3('owlet', 'axolotl')) === [27, 34], $r);
    $ok("$x v3: a guarding pet takes off exactly 3", ($r = $blow3('axolotl', 'puppy')) === [21, 28], $r);
    $ok("$x v3: strike against guard cancel out", ($r = $blow3('foxcub', 'kitten')) === [24, 31], $r);
}
$bad = [];
for ($i = 0; $i < 120; $i++) {
    $st = $turn($fight3('owlet', 'puppy'));
    $first = [$st['v'], count($st['last']['pet']), $st['pets']['a']['at'], $st['pets']['b']['at']];
    $st = $turn($st);
    if ($first !== [3, 2, 1, 1] || $st['last']['pet'] || min($st['last']['blow']) < 24 || max($st['last']['blow']) > 31) {
        $bad[] = [$first, $helped($st), $st['last']['blow']];
    }
}
$ok('v3: both are helped in the first turn, once, and never again', !$bad, array_slice($bad, 0, 2));

$st = $turn($fight('axolotl', 'crab'));
$ok('healing gives back exactly 3, after the blow', $st['hp']['a'] === $st['max']['a'] - $st['last']['blow']['b'] + 3 && $st['hp']['b'] === $st['max']['b'] - $st['last']['blow']['a'] + 3 && $helped($st) === ['a gydo 3', 'b gydo 3'], [$st['hp'], $st['last']['blow'], $helped($st)]);

// 2. Vieną kartą per kovą: kituose ėjimuose nebėra nei pagalbos, nei kitokio smūgio
foreach ([['owlet', 'foxcub'], ['puppy', 'bunny'], ['axolotl', 'octopus'], ['dragonling', 'turtle'], ['pandacub', 'bat']] as [$a, $b]) {
    $bad = [];
    for ($i = 0; $i < 120; $i++) {
        $st = $turn($fight($a, $b));
        $first = [count($st['last']['pet']), $st['pets']['a']['at'], $st['pets']['b']['at']];
        $st = $turn($st);
        $blow = $st['last']['blow'];
        if ($first !== [2, 1, 1] || $st['last']['pet'] || $st['pets']['a']['at'] !== 1 || $st['pets']['b']['at'] !== 1 || min($blow) < 20 || max($blow) > 26) {
            $bad[] = [$first, $helped($st), $blow];
        }
    }
    $ok("$a against $b: each helps in the first turn and never again", !$bad, array_slice($bad, 0, 2));
}

// 3. Tik nuo paprasto pataikiusio smūgio: ne nuo bloko, ne nuo atsakomojo, ne nuo išsisukimo. Pagalba nedingsta - palaukia
$st = $turn($fight('owlet', 'puppy', ['counter' => 100]), false, false);
$ok('two blocks and two counter blows: nobody is helped, a block still stops everything', $st['last']['kind'] === ['a' => 'block', 'b' => 'block'] && !$st['last']['pet'] && $st['hp'] === ['a' => 100 - GT_COUNTER, 'b' => 100 - GT_COUNTER] && $st['pets']['a']['at'] + $st['pets']['b']['at'] === 0, [$st['last'], $st['hp']]);
$st = $turn($st, true, false);
$ok('the help waits for the first blow that lands', $helped($st) === ['a jega 3', 'b globa 3'] && $st['pets']['a']['at'] === 2 && $st['pets']['b']['at'] === 2, [$helped($st), $st['pets']]);
$st = $turn($fight('owlet', 'axolotl', ['dodge' => 100]));
$ok('a dodge: nobody is helped', $st['last']['kind'] === ['a' => 'miss', 'b' => 'miss'] && !$st['last']['pet'], $st['last']);

// 4. Eilė: smūgis pagal eilę (a, tada b), prie jo - pirma puolančio, tada gynėjo pagalba, o gyvybės grįžta pačiame gale
$ok('order: strike of the attacker, then guard of the defender', ($r = $helped($turn($fight('owlet', 'puppy')))) === ['a jega 3', 'b globa 3'], $r);
$ok('order: the same when the second one attacks', ($r = $helped($turn($fight('puppy', 'owlet')))) === ['b jega 3', 'a globa 3'], $r);
$ok('order: healing comes last', ($r = $helped($turn($fight('axolotl', 'owlet')))) === ['b jega 3', 'a gydo 3'] && ($q = $helped($turn($fight('puppy', 'crab')))) === ['a globa 3', 'b gydo 3'], [$r, $q ?? '']);

// 5. Gyvybės grįžta tik tam, kas dar stovi: nuo pralaimėjimo negelbsti
$bad = [];
$fell = $stood = 0;
for ($i = 0; $i < 400; $i++) {
    $st = $fight('owlet', 'axolotl');
    $st['hp']['b'] = 26;   // su pagalba smūgis 23-29: kartais parkrenta, kartais ne
    $st = $turn($st);
    $left = 26 - $st['last']['blow']['a'];
    $left > 0 ? $stood++ : $fell++;
    if ($left > 0 ? $st['hp']['b'] !== $left + 3 || $st['end'] : $st['hp']['b'] !== 0 || $st['pets']['b']['at'] || ($st['end']['winner'] ?? 0) !== 1) {
        $bad[] = [$left, $st['hp'], $st['end']];
    }
}
$ok('a fighter who fell is not healed back', !$bad && $fell > 20 && $stood > 20, [$fell, $stood, array_slice($bad, 0, 2)]);

// 6. Abiem arba nė vienam; senos kovos (be lauko „pets“) baigiamos kaip pradėtos
$st = $fight('owlet', '');
$ok('one without a pet: nobody is helped', $st['pets'] === null && !$turn($st)['last']['pet'] && ($r = $range(function () use ($fight, $turn): int { return $turn($fight('owlet', ''))['last']['blow']['a']; })) === [20, 26], $r ?? '');
$old = function () use ($fight): array {
    $st = $fight('owlet', 'puppy');
    unset($st['pets'], $st['sides']['a']['st'], $st['sides']['b']['st']);
    return $st;
};
$st = $turn($turn($old()));
$ok('a fight started before the change is played to its old rules', !array_key_exists('pets', $st) && !$st['last']['pet'] && ($r = $range(function () use ($old, $turn): int { return $turn($old())['last']['blow']['a']; })) === [20, 26], $r ?? '');
foreach (['easy', 'normal', 'hard'] as $lvl) {
    $bot = gt_fight_bot($lvl);
    $ok("the computer ($lvl) has a pet, so both are helped", (gt_fight_state($side('owlet'), $bot)['pets']['b']['v'] ?? 0) === GT_PET_V && gt_fight_state($side(''), $bot)['pets'] === null, $bot['buddy']);
}
$ok('every pet has exactly one kind of help', !array_diff(GT_PETS, array_keys(GT_PET_AID)) && !array_diff(GT_PET_AID, array_keys(GT_PET_SAY)));

// 7. Naršyklė apie gyvūnėlį nieko pasakyti negali: iš jos imama tik smūgis, blokas ir Kiai
$ok('the browser can only choose a strike, a block and Kiai', gt_fight_choice($fight('owlet', 'puppy'), 'a', ['att' => 'kizami', 'def' => 'galva', 'ki' => 1, 'pet' => 99, 'pets' => ['a' => ['v' => 99, 'at' => 0]]]) === ['att' => 'kizami', 'def' => 'galva', 'ki' => 0]);
$ok('the fight log says who was helped and how much', count($r = array_values(array_filter($turn($fight('owlet', 'axolotl'))['log'], function (array $l): bool { return $l['k'] === 'pet'; }))) === 2 && strpos($r[0]['t'], 'Smūgis +3') !== false && strpos($r[1]['t'], 'Gyvybės +3') !== false, $r);

// 8. Tikros kovos: visi 18 × 18, atsitiktiniai daiktai ir ėjimai
$bad = [];
$types = array_keys(GT_TYPES);
$wear = function () use ($types): array {
    $w = [];
    foreach (array_keys(GT_SLOTS) as $slot) {
        if (random_int(0, 3)) {
            $w[$slot] = [$types[random_int(0, 4)], random_int(1, 3)];
        }
    }
    return $w;
};
$games = 0;
foreach (array_keys(GT_PETS) as $a) {
    foreach (array_keys(GT_PETS) as $b) {
        for ($i = 0; $i < 4; $i++, $games++) {
            $st = gt_fight_state(gt_side(gt_kit_of($wear()), ['name' => 'a', 'buddy' => $a]), gt_side(gt_kit_of($wear()), ['name' => 'b', 'buddy' => $b]));
            $n = ['a' => [], 'b' => []];
            while (!$st['end'] && $st['turn'] < 40) {
                $st['picks'] = ['a' => gt_fight_pick($st, 'a', 'normal'), 'b' => gt_fight_pick($st, 'b', 'normal')];
                $st = gt_fight_resolve($st);
                foreach ($st['last']['pet'] as $p) {
                    $n[$p['s']][] = [$p['v'], $st['last']['turn']];
                }
                foreach (['a', 'b'] as $x) {
                    if ($st['hp'][$x] > $st['max'][$x] || $st['hp'][$x] < 0) {
                        $bad[] = ['hp', $a, $b, $st['hp'], $st['max']];
                    }
                }
            }
            foreach (['a', 'b'] as $x) {
                if (count($n[$x]) > 1 || ($n[$x] && ($n[$x][0][0] > GT_PET_V || $n[$x][0][0] < 1 || $n[$x][0][1] !== $st['pets'][$x]['at'])) || (!$n[$x] && $st['pets'][$x]['at'])) {
                    $bad[] = [$a, $b, $x, $n[$x], $st['pets'][$x]];
                }
            }
        }
    }
}
$ok("$games whole fights, every pet against every pet: at most one help each, never more than 3, lives stay within bounds", !$bad, array_slice($bad, 0, 3));

// 9. Pusiausvyra: kuria rūšis bebūtų draugas, laimima po lygiai (be daiktų, vienodas žaidimo būdas)
foreach ([['owlet', 'puppy'], ['owlet', 'axolotl'], ['puppy', 'axolotl']] as [$a, $b]) {
    $win = 0;
    for ($i = 0; $i < 5000; $i++) {
        $st = $i % 2 ? gt_fight_state(gt_side(gt_kit_of([]), ['name' => '', 'buddy' => $a]), gt_side(gt_kit_of([]), ['name' => '', 'buddy' => $b])) : gt_fight_state(gt_side(gt_kit_of([]), ['name' => '', 'buddy' => $b]), gt_side(gt_kit_of([]), ['name' => '', 'buddy' => $a]));
        while (!$st['end']) {
            $st['picks'] = ['a' => gt_fight_pick($st, 'a', 'normal'), 'b' => gt_fight_pick($st, 'b', 'normal')];
            $st = gt_fight_resolve($st, true);
        }
        $win += $st['end']['winner'] === 0 ? .5 : ($st['end']['winner'] === ($i % 2 ? 1 : 2) ? 1 : 0);
    }
    $p = round($win / 50, 1);
    $ok(GT_PET_AID[GT_PETS[$a]] . ' against ' . GT_PET_AID[GT_PETS[$b]] . ': ' . $p . ' % won, 45-55 wanted', $p >= 45 && $p <= 55, $p);
}
$ok('no PHP warnings', !$noise, array_slice(array_unique($noise), 0, 5));
echo PHP_EOL . json_encode($out, JSON_UNESCAPED_UNICODE);
