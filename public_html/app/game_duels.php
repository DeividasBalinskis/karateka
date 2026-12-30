<?php
// Dojo „5 tipų“ sistemos žaidimai prie stalo (2026-12-15):
//   „Keturi iš eilės“ su gyvūnėliu - kiekvienas iš 10 gyvūnėlių moka savo veiksmą, vieną kartą per partiją (kartais - dar kartą),
//   „Kortų dvikova“ - 10 kortų krūvelė (5 savos ir 5 paprastos), rankoje trys, abu renkasi slapta, laimi pirmas surinkęs 3 taškus.
// Lenta, laimėjimo tikrinimas ir boto mąstymas - iš game_board.php. Karate kova - game_types.php.

// ---------- Gyvūnėlių veiksmai ----------
// [pavadinimas, ką daro (vaikui), ar po veiksmo dar meti savo žetoną]
const GT_POWERS = [
    'foxcub'     => ['Gudrus nagas', 'Nuima vieną priešininko žetoną', false],
    'dragonling' => ['Ugnies banga', 'Sudegina visą apatinę eilę', true],
    'puppy'      => ['Sargas', 'Du ėjimus saugo stulpelį nuo priešininko', true],
    'turtle'     => ['Akmuo', 'Padeda akmenį, o ant jo - tavo žetoną', false],
    'axolotl'    => ['Iš apačios', 'Įstumia tavo žetoną po stulpeliu', false],
    'pandacub'   => ['Mainai', 'Sukeičia tavo ir gretimą priešininko žetoną', false],
    'bunny'      => ['Dvigubas šuolis', 'Meti du žetonus į skirtingus stulpelius', true],
    'kitten'     => ['Išdykėlis', 'Sukeičia vietomis du gretimus stulpelius', false],
    'owlet'      => ['Įžvalga', 'Parodo geriausią ėjimą, tris kartus', true],
    'phoenix'    => ['Atgimimas', 'Atšaukia paskutinį įmestą žetoną', true],
    'squirrel'   => ['Riešutas', 'Nuima viršutinį pasirinkto stulpelio žetoną', false],
    'hedgehog'   => ['Urvas', 'Išstumia apatinį stulpelio žetoną, kiti nukrenta žemyn', false],
    'crab'       => ['Į šoną', 'Pastumia visą apatinę eilę per vieną langelį', false],
    'tanuki'     => ['Persirengėlis', 'Vieną priešininko žetoną paverčia akmeniu', false],
    'bat'        => ['Aukštyn kojom', 'Apverčia visą stulpelį', false],
    // Nuo 2026-12-16 - tokio pat stiprumo kaip voveriuko, lapiuko ir šuniuko
    'clouddragon' => ['Debesų gūsis', 'Nupučia viršutinį pasirinkto stulpelio žetoną', false],
    'octopus'     => ['Čiuptuvas', 'Paima vieną priešininko žetoną', false],
    'jellyfish'   => ['Dilgėlė', 'Du ėjimus neleidžia priešininkui į stulpelį', true],
];
const GT_GUARDS = ['puppy', 'jellyfish'];   // saugo stulpelį du priešininko ėjimus
const GT_POWER_AGAIN = 20;   // % - gyvūnėlis „įsismagina“ ir galia lieka dar kartui (vieną kartą per partiją)

function gt_board_side(array $hero): array
{
    $p = $hero['pet_id'] ? q_one('SELECT species, name FROM game_pets WHERE id = ?', [(int) $hero['pet_id']]) : null;
    $sp = $p && isset(GT_POWERS[$p['species']]) ? $p['species'] : 'owlet';
    return ['hero' => (int) $hero['id'], 'name' => game_public_name($hero), 'pet' => $sp, 'petName' => $p['name'] ?? t(GAME_PETS[$sp][0]), 'left' => $sp === 'owlet' ? 3 : 1, 'again' => 0,
            'art' => ['species' => $hero['species'], 'belt' => game_belt($hero), 'name' => $hero['name']]];
}

function gt_board_state(array $a, array $b): array
{
    return ['v' => 2, 'board' => array_fill(0, BOARD_H, array_fill(0, BOARD_W, 0)), 'turn' => 'a', 'sides' => ['a' => $a, 'b' => $b], 'wall' => null, 'two' => 0, 'twoCol' => -1, 'moves' => 0,
            'last' => null, 'line' => null, 'hint' => null, 'past' => [], 'log' => [], 'fx' => null, 'seq' => [], 'reactions' => [], 'deadline' => time() + GT_TABLE_SEC, 'end' => null];
}

function gt_board_bot(string $lvl): array
{
    $pets = array_keys(GT_POWERS);
    $sp = ['easy' => 'owlet', 'normal' => ['foxcub', 'puppy', 'turtle', 'bunny'][random_int(0, 3)], 'hard' => $pets[random_int(0, count($pets) - 1)]][$lvl];
    $art = gt_bot_art($lvl);
    return ['hero' => 0, 'bot' => $lvl, 'name' => $art['name'], 'pet' => $sp, 'petName' => t(GAME_PETS[$sp][0]), 'left' => $lvl === 'easy' ? 0 : 1, 'again' => 0, 'art' => $art];
}

/**
 * Veiksmas lentoje. $mv: 't' => [eil, stulp], 't2' => [eil, stulp], 'c' => stulpelis, 'c2' => stulpelis.
 * Grąžina naują lentą, eilutę su klaida, arba null, jei lenta nesikeičia (sargas, dvigubas, įžvalga, atgimimas - tvarko gt_board_move).
 */
function gt_power_board(array $b, string $pet, array $mv, int $p)
{
    $o = 3 - $p;
    $c = (int) ($mv['c'] ?? -1);
    $c2 = (int) ($mv['c2'] ?? -1);
    $col = function (int $x): bool { return $x >= 0 && $x < BOARD_W; };
    switch ($pet) {
        case 'foxcub':
        case 'octopus':
            [$r, $k] = array_map('intval', (array) ($mv['t'] ?? []) + [-1, -1]);
            if (($b[$r][$k] ?? 0) !== $o) {
                return t('Pasirink priešininko žetoną.');
            }
            $b[$r][$k] = 0;
            return board_gravity($b);
        case 'dragonling':
            $b[BOARD_H - 1] = array_fill(0, BOARD_W, 0);
            return board_gravity($b);
        case 'turtle':
            if (!$col($c) || board_drop_row($b, $c) < 1) {
                return t('Pasirink stulpelį, kuriame yra dvi laisvos vietos.');
            }
            $b[board_drop_row($b, $c)][$c] = 3;
            $b[board_drop_row($b, $c)][$c] = $p;
            return $b;
        case 'axolotl':
            if (!$col($c) || board_drop_row($b, $c) < 0) {
                return t('Stulpelis pilnas.');
            }
            for ($r = 0; $r < BOARD_H - 1; $r++) {
                $b[$r][$c] = $b[$r + 1][$c];
            }
            $b[BOARD_H - 1][$c] = $p;
            return $b;
        case 'pandacub':
            [$r, $k] = array_map('intval', (array) ($mv['t'] ?? []) + [-1, -1]);
            [$r2, $k2] = array_map('intval', (array) ($mv['t2'] ?? []) + [-1, -1]);
            if (($b[$r][$k] ?? 0) !== $p || ($b[$r2][$k2] ?? 0) !== $o || max(abs($r - $r2), abs($k - $k2)) !== 1) {
                return t('Pasirink savo ir gretimą priešininko žetoną.');
            }
            $b[$r][$k] = $o;
            $b[$r2][$k2] = $p;
            return $b;
        case 'kitten':
            if (!$col($c) || !$col($c2) || abs($c - $c2) !== 1) {
                return t('Pasirink du gretimus stulpelius.');
            }
            for ($r = 0; $r < BOARD_H; $r++) {
                [$b[$r][$c], $b[$r][$c2]] = [$b[$r][$c2], $b[$r][$c]];
            }
            return $b;
        case 'squirrel':
        case 'clouddragon':
        case 'hedgehog':
        case 'bat':
            $tok = $col($c) ? array_values(array_filter(array_column($b, $c))) : [];   // stulpelio žetonai nuo viršaus
            if (count($tok) < ($pet === 'bat' ? 2 : 1)) {
                return $pet === 'bat' ? t('Pasirink stulpelį, kuriame yra bent du žetonai.') : t('Pasirink stulpelį, kuriame yra žetonų.');
            }
            $tok = in_array($pet, ['squirrel', 'clouddragon'], true) ? array_slice($tok, 1) : ($pet === 'hedgehog' ? array_slice($tok, 0, -1) : array_reverse($tok));
            foreach (array_pad($tok, -BOARD_H, 0) as $r => $v) {
                $b[$r][$c] = $v;
            }
            return $b;
        case 'crab':
            array_unshift($b[BOARD_H - 1], array_pop($b[BOARD_H - 1]));
            return board_gravity($b);
        case 'tanuki':
            [$r, $k] = array_map('intval', (array) ($mv['t'] ?? []) + [-1, -1]);
            if (($b[$r][$k] ?? 0) !== $o) {
                return t('Pasirink priešininko žetoną.');
            }
            $b[$r][$k] = 3;
            return $b;
    }
    return null;
}

/** Skaičiuojama vienodai žaidėjui, botui ir pasibaigus laikui. */
function gt_free_columns(array $st): array
{
    $wall = ($st['wall']['side'] ?? '') === $st['turn'] ? $st['wall']['col'] : -1;
    $used = $st['two'] === 1 ? $st['twoCol'] : -1;
    return array_values(array_filter(range(0, BOARD_W - 1), static function ($c) use ($st, $wall, $used) {
        return $c !== $wall && $c !== $used && board_drop_row($st['board'], $c) >= 0;
    }));
}

/** Mutating powers share the same legal destinations for people and bots.
 * Each candidate is checked before a power can spend its charge. */
function gt_board_candidates(array $st, string $side): Generator
{
    $p = $side === 'a' ? 1 : 2;
    $o = 3 - $p;
    $b = $st['board'];
    $S = $st['sides'][$side];
    $free = gt_free_columns($st);
    switch ($S['pet']) {
        case 'foxcub':
        case 'octopus':
        case 'tanuki':
        case 'pandacub':
            for ($r = 0; $r < BOARD_H; $r++) {
                for ($c = 0; $c < BOARD_W; $c++) {
                    if ($S['pet'] !== 'pandacub' && $b[$r][$c] === $o) {
                        yield ['t' => [$r, $c]];
                    }
                    if ($S['pet'] === 'pandacub' && $b[$r][$c] === $p) {
                        foreach ([[0, 1], [1, 0], [1, 1], [1, -1], [0, -1], [-1, 0], [-1, -1], [-1, 1]] as [$dr, $dc]) {
                            if (($b[$r + $dr][$c + $dc] ?? 0) === $o) {
                                yield ['t' => [$r, $c], 't2' => [$r + $dr, $c + $dc]];
                            }
                        }
                    }
                }
            }
            break;
        case 'dragonling':
        case 'crab':
            yield [];
            break;
        case 'turtle':
        case 'axolotl':
        case 'squirrel':
        case 'clouddragon':
        case 'hedgehog':
        case 'bat':
            foreach (in_array($S['pet'], ['turtle', 'axolotl'], true) ? $free : range(0, BOARD_W - 1) as $c) {
                yield ['c' => $c];
            }
            break;
        case 'kitten':
            for ($c = 0; $c < BOARD_W - 1; $c++) {
                yield ['c' => $c, 'c2' => $c + 1];
            }
            break;
    }
}

function gt_board_targets(array $st, string $side): array
{
    $S = $st['sides'][$side];
    if (($st['turn'] ?? '') !== $side || $st['end'] || !$S['left'] || $st['two'] || !empty($st['wallNext'])) {
        return [];
    }
    $sp = $S['pet'];
    if (in_array($sp, GT_GUARDS, true)) {
        $columns = [];
        foreach ($st['board'][0] as $c => $v) {
            if (!$v) {
                $columns[] = ['c' => $c];
            }
        }
        return $columns;
    }
    if ($sp === 'bunny' || $sp === 'owlet' || $sp === 'phoenix') {
        $valid = $sp === 'phoenix' ? $st['past'] && $st['last'] : count(gt_free_columns($st)) >= ($sp === 'bunny' ? 2 : 1);
        return $valid ? [['pet' => 1]] : [];
    }
    $p = $side === 'a' ? 1 : 2;
    $moves = [];
    foreach (gt_board_candidates($st, $side) as $mv) {
        $new = gt_power_board($st['board'], $sp, $mv, $p);
        if (is_array($new) && $new !== $st['board'] && !board_win($new, $p)) {
            $moves[] = $mv;
            if ($sp === 'kitten') {
                $moves[] = ['c' => $mv['c2'], 'c2' => $mv['c']];
            }
        }
    }
    return $moves;
}

function gt_skip_blocked(array &$st): bool
{
    if (!empty($st['end']) || gt_free_columns($st)) {
        return false;
    }
    $st['turn'] = $st['turn'] === 'a' ? 'b' : 'a';
    $st['wall'] = null;
    $st['two'] = 0;
    $st['twoCol'] = -1;
    $st['hint'] = null;
    return true;
}

/** Ėjimas: ['pet' => 1, …] - gyvūnėlio veiksmas, ['col' => n] - žetonas. Klaida - ['error' => …] */
function gt_board_move(array $m, string $side, array $mv): array
{
    $st = $m['state'];
    // A replayed phone tap must not make a second move after the bot replies.
    $lastSeq = !empty($st['seq']) ? end($st['seq'])['n'] : 0;
    if ((isset($mv['seq']) && (int) $mv['seq'] !== $lastSeq) ||
        $m['status'] !== 'active' || $st['end'] || $st['turn'] !== $side) {
        return ['error' => t('Ne jūsų ėjimas.')];
    }
    $p = $side === 'a' ? 1 : 2;
    $o = 3 - $p;
    $opp = $side === 'a' ? 'b' : 'a';
    $S = $st['sides'][$side];
    $b = $st['board'];
    $st['fx'] = null;
    $pass = true;
    if (!empty($mv['pet'])) {
        $sp = $S['pet'];
        if ($S['left'] < 1 || $st['two'] || !empty($st['wallNext'])) {
            return ['error' => t('Gyvūnėlis jau padėjo.')];
        }
        $act = GT_POWERS[$sp];
        if (in_array($sp, GT_GUARDS, true)) {
            $c = (int) ($mv['c'] ?? -1);
            if ($c < 0 || $c >= BOARD_W) {
                return ['error' => t('Pasirink stulpelį.')];
            }
            if (board_drop_row($b, $c) < 0) {
                return ['error' => t('Stulpelis pilnas.')];
            }
            $st['wallNext'] = ['side' => $opp, 'col' => $c, 'n' => 2];
        } elseif ($sp === 'bunny') {
            if (count(gt_free_columns($st)) < 2) {
                return ['error' => t('Reikia dviejų laisvų stulpelių.')];
            }
            $st['two'] = 2;
        } elseif ($sp === 'owlet') {
            $st['hint'] = ['side' => $side, 'col' => gt_best_col($b, $p, 4, $st['wall'] && $st['wall']['side'] === $side ? $st['wall']['col'] : -1)];
        } elseif ($sp === 'phoenix') {
            if (!$st['past'] || !$st['last']) {
                return ['error' => t('Dar nėra ką atsukti.')];
            }
            $b = $st['past'][count($st['past']) - 1];
            $st['past'] = [];
            $st['last'] = null;
            $st['wall'] = null;
        } else {
            if (in_array($sp, ['turtle', 'axolotl'], true) && !in_array((int) ($mv['c'] ?? -1), gt_free_columns($st), true)) {
                return ['error' => t('Pasirink laisvą stulpelį.')];
            }
            $nb = gt_power_board($b, $sp, $mv, $p);
            if ($nb === $b) {
                return ['error' => t('Ši galia čia nieko nepakeis.')];
            }
            if (!is_array($nb)) {
                return ['error' => (string) $nb];
            }
            if (board_win($nb, $p)) {
                return ['error' => t('Galia negali pati sudėti keturių. Pabandyk kitaip.')];
            }
            $st['past'][] = $b;
            $b = $nb;
            $st['last'] = null;
        }
        $S['left']--;
        $pass = !$act[2];
        $st['fx'] = ['s' => $side, 'pet' => $sp, 'again' => 0];
        $st['log'][] = $S['petName'] . ': ' . t($act[0]);
        if ($S['left'] === 0 && !$S['again'] && random_int(1, 100) <= GT_POWER_AGAIN) {   // įsismagino
            $S['left'] = 1;
            $S['again'] = 1;
            $st['fx']['again'] = 1;
        }
        $st['sides'][$side] = $S;
    } else {
        $c = (int) ($mv['col'] ?? -1);
        if ($c < 0 || $c >= BOARD_W) {
            return ['error' => t('Pasirink stulpelį.')];
        }
        if ($st['wall'] && $st['wall']['side'] === $side && $st['wall']['col'] === $c) {
            return ['error' => t('Šį stulpelį saugo gyvūnėlis.')];
        }
        if ($st['two'] === 1 && $st['twoCol'] === $c) {
            return ['error' => t('Antrą žetoną mesk į kitą stulpelį.')];
        }
        $r = board_drop_row($b, $c);
        if ($r < 0) {
            return ['error' => t('Stulpelis pilnas.')];
        }
        // Feniksas atšaukia tik paskutinį žetoną, net jei kiškis įmetė du.
        $st['past'][] = $b;
        $b[$r][$c] = $p;
        $st['last'] = [$r, $c];
        $st['hint'] = null;
        if ($st['two'] === 2) {
            $st['two'] = 1;
            $st['twoCol'] = $c;
            $pass = false;
        } else {
            $st['two'] = 0;
        }
    }
    $st['past'] = array_slice($st['past'], -2);
    $st['board'] = $b;
    // Paskutiniai žingsniai iš eilės (kas, lenta po jo, galia ar žetonas) - kad naršyklė parodytų juos po vieną
    $st['seq'] = array_slice(array_merge($st['seq'] ?? [], [['n' => ($st['seq'] ?? []) ? end($st['seq'])['n'] + 1 : 1, 's' => $side, 'b' => implode('', array_map('implode', $b)),
        'fx' => $st['fx'], 'at' => $st['fx'] ? null : $st['last']]]), -6);
    $win = board_win($b, $p);
    $winO = $win ? null : board_win($b, $o);
    if ($win || $winO) {
        $st['line'] = $win ?: $winO;
        $st['end'] = ['winner' => ($win ? $p : $o) === 1 ? 1 : 2];
    } elseif (count(array_filter($b[0])) === BOARD_W || $st['moves'] > 70) {
        $st['end'] = ['winner' => 0];
    }
    if ($pass && !$st['end']) {
        $st['moves']++;
        // Šuniukas saugo stulpelį du priešininko ėjimus
        if (!empty($st['wallNext'])) {
            $st['wall'] = $st['wallNext'];
        } elseif ($st['wall'] && $st['wall']['side'] === $side) {
            $st['wall'] = --$st['wall']['n'] > 0 ? $st['wall'] : null;
        }
        unset($st['wallNext']);
        $st['turn'] = $opp;
        gt_skip_blocked($st);
    }
    $st['deadline'] = time() + GT_TABLE_SEC + GT_SHOW_SEC;
    $st['log'] = array_slice($st['log'], -20);
    $m['state'] = $st;
    if ($st['end']) {
        $m['status'] = 'done';
        $m['winner'] = $st['end']['winner'];
    }
    return $m;
}

/** Botas mąsto už savo pusę (p = 1 arba 2): lenta apverčiama, nes board_best_col skaičiuoja už antrą */
function gt_best_col(array $b, int $p, int $depth, int $blocked): int
{
    if ($p === 1) {
        foreach ($b as $r => $row) {
            foreach ($row as $c => $v) {
                $b[$r][$c] = $v === 1 ? 2 : ($v === 2 ? 1 : $v);
            }
        }
    }
    return board_best_col($b, $depth, $blocked);
}

/** Kaip gera lenta pusei $p, kai eina priešininkas */
function gt_board_value(array $b, int $p): float
{
    if (board_win($b, $p)) {
        return 900;
    }
    if (board_win($b, 3 - $p)) {
        return -900;
    }
    for ($c = 0; $c < BOARD_W; $c++) {   // ar priešininkas laimi kitu ėjimu
        $r = board_drop_row($b, $c);
        if ($r >= 0) {
            $t = $b;
            $t[$r][$c] = 3 - $p;
            if (board_win($t, 3 - $p)) {
                return -500;
            }
        }
    }
    return ($p === 2 ? 1 : -1) * board_eval($b);
}

/** Boto ėjimas: ar verta panaudoti gyvūnėlį, kitaip - žetonas */
function gt_board_think(array $st, string $side, string $lvl): array
{
    $p = $side === 'a' ? 1 : 2;
    $b = $st['board'];
    $S = $st['sides'][$side];
    $blocked = $st['wall'] && $st['wall']['side'] === $side ? $st['wall']['col'] : -1;
    if ($st['two'] === 1) {
        $blocked = $st['twoCol'];
    }
    $free = gt_free_columns($st);
    if ($lvl === 'easy' && $free && random_int(1, 100) <= 45) {
        return ['col' => $free[random_int(0, count($free) - 1)]];
    }
    $depth = ['easy' => 1, 'normal' => 2, 'hard' => 4][$lvl];
    $col = gt_best_col($b, $p, $depth, $blocked);
    if ($free && !in_array($col, $free, true)) {
        $col = $free[0];
    }
    $after = $b;
    if (board_drop_row($b, $col) >= 0) {
        $after[board_drop_row($b, $col)][$col] = $p;
    }
    $plain = gt_board_value($after, $p);
    if ($S['left'] < 1 || $st['two'] || $st['moves'] < 6 || $plain >= 900 || ($lvl === 'normal' && random_int(1, 100) <= 40)) {
        return ['col' => $col];
    }
    $o = 3 - $p;
    $best = $plain + 14;
    $pick = ['col' => $col];
    foreach (gt_board_candidates($st, $side) as $mv) {
        $nb = gt_power_board($b, $S['pet'], $mv, $p);
        if (is_array($nb) && $nb !== $b && !board_win($nb, $p) && ($v = gt_board_value($nb, $p)) > $best) {
            $best = $v;
            $pick = ['pet' => 1] + $mv;
        }
    }
    switch ($S['pet']) {
        case 'puppy':
        case 'jellyfish':   // saugo stulpelį, kuriame priešininkas laimėtų - arba kuriame turėtų gintis nuo manęs
            foreach (range(0, BOARD_W - 1) as $c) {
                $r = board_drop_row($after, $c);
                if ($r >= 0) {
                    $t = $after;
                    $t[$r][$c] = $o;
                    $t2 = $after;
                    $t2[$r][$c] = $p;
                    if (board_win($t, $o) || board_win($t2, $p)) {
                        return ['pet' => 1, 'c' => $c];
                    }
                }
            }
            break;
        case 'bunny':
            foreach ($free as $c) {
                $t = $b;
                $t[board_drop_row($b, $c)][$c] = $p;
                foreach ($free as $c2) {
                    if ($c2 > $c) {
                        $t2 = $t;
                        $t2[board_drop_row($t, $c2)][$c2] = $p;
                        if (gt_board_value($t2, $p) > $best + 20) {
                            return ['pet' => 1];
                        }
                    }
                }
            }
            break;
        case 'phoenix':
            if ($st['past'] && $st['last'] && ($plain <= -500 || gt_board_value(end($st['past']), $p) > $plain + 12)) {
                return ['pet' => 1];
            }
            break;
        case 'owlet':
            return ['pet' => 1];
    }
    return $pick;
}

/** Po žaidėjo ėjimo - boto ėjimai (gali būti keli: veiksmas ir žetonas) */
function gt_board_play(array $m, string $side, array $mv): array
{
    $r = gt_board_move($m, $side, $mv);
    if (isset($r['error'])) {
        return $r;
    }
    $m = $r;
    $bot = $m['state']['bot'] ?? '';
    for ($i = 0; $bot && $i < 4 && $m['status'] === 'active' && $m['state']['turn'] === 'b'; $i++) {
        $fx = $m['state']['fx'];
        $r = gt_board_move($m, 'b', $m['state']['hint'] ? ['col' => $m['state']['hint']['col']] : gt_board_think($m['state'], 'b', $bot));
        if (isset($r['error'])) {
            $r = gt_board_move($m, 'b', ['col' => gt_best_col($m['state']['board'], 2, 1, $m['state']['wall']['col'] ?? -1)]);
        }
        if (isset($r['error'])) {
            $ok = gt_free_columns($m['state']);
            $r = $ok ? gt_board_move($m, 'b', ['col' => $ok[0]]) : $r;
        }
        if (isset($r['error'])) {
            break;
        }
        $m = $r;
        $m['state']['fx'] = $m['state']['fx'] ?? $fx;
    }
    gt_store_round($m);
    return $m;
}

/** Laikas baigėsi (žaidžiant su draugu) - žetonas įmetamas už nesirenkantį, kad kitas nelauktų be galo */
function gt_board_tick(array $m): array
{
    $st = $m['state'];
    if ($m['status'] !== 'active' || !empty($st['end'])) {
        return $m;
    }
    // Older saved rounds can already be waiting for an impossible drop.
    if (gt_skip_blocked($m['state'])) {
        $m['state']['deadline'] = time() + GT_TABLE_SEC;
        fight_store($m);
        $st = $m['state'];
    }
    $x = $st['turn'];
    if (!empty($st['bot']) ? $x !== 'b' : time() <= (int) ($st['deadline'] ?? PHP_INT_MAX)) {
        return $m;
    }
    $free = gt_free_columns($st);
    if (!$free) {
        return $m;
    }
    $m['state']['auto'][$x] = ($st['auto'][$x] ?? 0) + 1;
    $r = gt_board_play($m, $x, ['col' => $free[random_int(0, count($free) - 1)]]);
    return isset($r['error']) ? $m : $r;
}

// ---------- Kortų dvikova (v2, 2026-12-16) ----------
// Krūvelėje 10 kortų: penkios pasirinktos ir penkios paprastos. Rankoje trys. Abu deda po vieną, atverčia kartu, didesnė suma laimi, tada abu paima po naują.
// Maišo, dalija ir tikrina tik serveris; naršyklė gauna savo ranką, o visa kita - tik skaičiais (gt_view_filter).

const GT_DUEL_WIN = 3;      // tiek taškų - pergalė
const GT_DUEL_HAND = 3;     // tiek kortų rankoje
// Visi priedai vienodi (+2), kad vaikui užtektų vienos taisyklės:
// ženklas įveikia ženklą | kortos sąlyga „jei …“ | „Laiptai“ - skaičius vienetu didesnis už tavo praeitos kortos | „Dvyniai“ - toks pat ženklas kaip tavo praeitos
const GT_DUEL_ADD = ['beat' => 2, 'rule' => 2, 'lad' => 2, 'twin' => 2];

/** Sumaišo penkias savo ir penkias paprastas kortas: trys - į ranką, kitos - į užverstą krūvelę */
function gt_duel_deal(array $side, array $own): array
{
    $pile = array_merge(array_values($own), gt_start_deck());
    shuffle($pile);
    $hand = array_splice($pile, 0, GT_DUEL_HAND);
    return $side + ['hand' => $hand, 'pile' => $pile];
}

function gt_duel_side(array $hero): array
{
    $buddy = $hero['pet_id'] ? (string) q_value('SELECT species FROM game_pets WHERE id = ?', [(int) $hero['pet_id']]) : '';   // čia nepadeda - tik sėdi šalia
    return gt_duel_deal(['hero' => (int) $hero['id'], 'name' => game_public_name($hero), 'buddy' => isset(GT_PETS[$buddy]) ? $buddy : '', 'art' => ['species' => $hero['species'], 'belt' => game_belt($hero), 'name' => $hero['name']]], gt_deck($hero));
}

function gt_duel_bot(string $lvl): array
{
    $nums = [1, 2, 3, 4, 5];
    shuffle($nums);
    $r = ['easy' => 1, 'normal' => 2, 'hard' => 4][$lvl];
    $deck = [];
    foreach (array_keys(GT_TYPES) as $j => $type) {
        foreach (gt_cards() as $k => $c) {
            if ($c['type'] === $type && $c['r'] === $r && $c['num'] === $nums[$j]) {
                $deck[] = $k;
            }
        }
    }
    $art = gt_bot_art($lvl);
    return gt_duel_deal(['hero' => 0, 'bot' => $lvl, 'name' => $art['name'], 'buddy' => ['easy' => 'owlet', 'normal' => 'puppy', 'hard' => 'dragonling'][$lvl], 'art' => $art], $deck);
}

function gt_duel_state(array $a, array $b): array
{
    return ['v' => 2, 'round' => 1, 'sides' => ['a' => $a, 'b' => $b], 'picks' => ['a' => null, 'b' => null], 'used' => ['a' => [], 'b' => []], 'pts' => ['a' => 0, 'b' => 0], 'pot' => 1,
            'add' => GT_DUEL_ADD, 'prev' => '', 'last' => null, 'log' => [], 'reactions' => [], 'deadline' => time() + GT_TABLE_SEC, 'end' => null];
}

/** Kortos vertė prieš kitą kortą: [suma, [priežastys]]. $x - kieno korta; $st['prev'] - kas laimėjo praeitą raundą. */
function gt_card_value(array $my, array $op, string $x, array $st): array
{
    $why = [];
    $n = $my['num'];
    $add = ($st['add'] ?? []) + GT_DUEL_ADD;
    if (GT_BEATS[$my['type']] === $op['type']) {
        $n += $add['beat'];
        $why[] = 'beat';
    }
    $y = $x === 'a' ? 'b' : 'a';
    $rule = ['ugnis' => $st['prev'] === $x, 'vanduo' => $st['prev'] === $y, 'zeme' => $op['num'] >= 4, 'vejas' => $my['num'] < $op['num'],
             'zaibas' => $st['round'] > 1 && $st['pts']['a'] === $st['pts']['b']][$my['type']];
    if ($rule) {
        $n += $add['rule'];
        $why[] = 'rule';
    }
    $used = $st['used'][$x];
    if ($used) {   // derinys su savo praeita korta
        $was = gt_cards()[end($used)];
        if ($my['num'] === $was['num'] + 1) {
            $n += $add['lad'];
            $why[] = 'lad';
        }
        if ($my['type'] === $was['type']) {
            $n += $add['twin'];
            $why[] = 'twin';
        }
    }
    return [$n, $why];
}

function gt_duel_resolve(array $st): array
{
    $c = gt_cards();
    $ka = $st['picks']['a'];
    $kb = $st['picks']['b'];
    [$na, $wa] = gt_card_value($c[$ka], $c[$kb], 'a', $st);
    [$nb, $wb] = gt_card_value($c[$kb], $c[$ka], 'b', $st);
    $w = $na === $nb ? '' : ($na > $nb ? 'a' : 'b');
    $st['last'] = ['a' => $ka, 'b' => $kb, 'n' => ['a' => $na, 'b' => $nb], 'why' => ['a' => $wa, 'b' => $wb], 'w' => $w, 'pot' => $st['pot'], 'round' => $st['round']];
    if ($w) {
        $st['pts'][$w] += $st['pot'];
        $st['pot'] = 1;
    } else {
        $st['pot']++;   // lygu - kitas raundas vertas daugiau
    }
    $st['prev'] = $w;
    foreach (['a' => $ka, 'b' => $kb] as $x => $k) {   // korta - prie sužaistų, į jos vietą rankoje - nauja iš savo krūvelės
        $hand = $st['sides'][$x]['hand'];
        $at = $st['sides'][$x]['chosenSlot'] ?? null;
        if ($at === null || ($hand[$at] ?? null) !== $k) {
            $at = (int) array_search($k, $hand, true);
        }
        unset($st['sides'][$x]['chosenSlot']);
        $new = array_shift($st['sides'][$x]['pile']);
        if ($new === null) {
            array_splice($hand, $at, 1);
        } else {
            $hand[$at] = $new;
        }
        $st['sides'][$x]['hand'] = $hand;
        $st['used'][$x][] = $k;
    }
    $st['picks'] = ['a' => null, 'b' => null];
    $st['round']++;
    $st['deadline'] = time() + GT_TABLE_SEC + GT_SHOW_SEC;
    if (max($st['pts']) >= GT_DUEL_WIN || !$st['sides']['a']['hand'] || !$st['sides']['b']['hand']) {   // trys taškai arba kortos baigėsi
        $st['end'] = ['winner' => $st['pts']['a'] === $st['pts']['b'] ? 0 : ($st['pts']['a'] > $st['pts']['b'] ? 1 : 2)];
    }
    return $st;
}

/**
 * Boto korta: lengvas - bet kuri; kiti skaičiuoja prieš viską, ką priešininkas dar gali turėti. Į jo ranką nežiūri - žino tik tai, ką mato ir žmogus:
 * kiekvieno ženklo ir kiekvieno skaičiaus krūvelėje po du, o sužaistos kortos guli atverstos.
 */
function gt_duel_think(array $st, string $side, string $lvl): string
{
    $hand = $st['sides'][$side]['hand'];
    if ($lvl === 'easy' || ($lvl === 'normal' && random_int(1, 100) <= 45)) {
        return $hand[random_int(0, count($hand) - 1)];
    }
    $cards = gt_cards();
    $o = $side === 'a' ? 'b' : 'a';
    $types = array_merge(array_keys(GT_TYPES), array_keys(GT_TYPES));
    $nums = [1, 2, 3, 4, 5, 1, 2, 3, 4, 5];
    foreach ($st['used'][$o] as $k) {
        if (($i = array_search($cards[$k]['type'], $types, true)) !== false) {
            unset($types[$i]);
        }
        if (($i = array_search($cards[$k]['num'], $nums, true)) !== false) {
            unset($nums[$i]);
        }
    }
    $best = [];
    foreach (array_unique($hand) as $k) {
        $s = 0;
        $n = 0;
        foreach ($types as $t) {
            foreach ($nums as $num) {
                $op = ['type' => $t, 'num' => $num];
                $s += gt_card_value($cards[$k], $op, $side, $st)[0] <=> gt_card_value($op, $cards[$k], $o, $st)[0];
                $n++;
            }
        }
        $best[$k] = $s / max(1, $n) - $cards[$k]['num'] * .06 + random_int(0, 30) / 100;   // didelių kortų nešvaisto ir nėra visai nuspėjamas
    }
    arsort($best);
    return (string) array_key_first($best);
}

/** Iki 2026-12-16 pradėtas žaidimas (v1, kitos taisyklės) tiesiog atšaukiamas: niekas nelaimi ir nepralaimi */
function gt_duel_old(array $m): array
{
    $m['status'] = 'cancelled';
    fight_store($m);
    return $m;
}

function gt_duel_pick(array $m, string $side, string $card, int $round = 0, ?int $slot = null): array
{
    $st = $m['state'];
    if ($m['status'] === 'active' && ($st['v'] ?? 1) < 2) {
        return gt_duel_old($m);
    }
    if ($m['status'] !== 'active' || $st['end'] || !empty($st['picks'][$side]) || ($round && $round !== (int) $st['round'])) {   // raundas jau kitas - laikas ką tik baigėsi
        return $m;
    }
    $hand = $st['sides'][$side]['hand'];
    if (!in_array($card, $hand, true) || ($slot !== null && ($hand[$slot] ?? null) !== $card)) {
        return ['error' => t('Šios kortos rankoje nėra.')];
    }
    if ($slot !== null) {
        $st['sides'][$side]['chosenSlot'] = $slot;
    }
    $st['picks'][$side] = $card;
    if (!empty($st['bot'])) {
        $st['picks']['b'] = gt_duel_think($st, 'b', $st['bot']);
    }
    $m['state'] = $st;
    fight_store($m);
    return gt_duel_tick($m);
}

/** Laikas baigėsi - parenkama bet kuri korta (prieš kompiuterį laiką skaičiuoja naršyklė); abu pasirinko - raundas skaičiuojamas */
function gt_duel_tick(array $m): array
{
    $st = $m['state'];
    if ($m['status'] !== 'active' || !empty($st['end'])) {
        return $m;
    }
    if (($st['v'] ?? 1) < 2) {
        return gt_duel_old($m);
    }
    foreach (['a', 'b'] as $x) {
        if (empty($st['picks'][$x]) && empty($st['bot']) && time() > (int) $st['deadline']) {
            $st['picks'][$x] = gt_duel_think($st, $x, 'easy');
            $st['auto'][$x] = ($st['auto'][$x] ?? 0) + 1;
        }
    }
    if (empty($st['picks']['a']) || empty($st['picks']['b'])) {
        return $m;
    }
    $m['state'] = gt_duel_resolve($st);
    if ($m['state']['end']) {
        $m['status'] = 'done';
        $m['winner'] = $m['state']['end']['winner'];
    }
    gt_store_round($m);
    return $m;
}

// ---------- Bendra visiems trims ----------

/** Dovanos ir suvenyrai turi išsisaugoti kartu su galutiniu rezultatu.
 *  Jei nepavyko, žaidimas liks aktyvus ir paskutinį ėjimą galima pakartoti. */
function gt_store_round(array $m): void
{
    if ($m['status'] !== 'done' || ($m['state']['v'] ?? 1) < 2) {
        fight_store($m);
        return;
    }
    game_atomic(function () use ($m) {
        q_all('SELECT id FROM game_heroes WHERE id IN (?, ?) ORDER BY id FOR UPDATE', [(int) $m['a_hero'], (int) $m['b_hero']]);
        fight_store($m);
        gt_finish($m);
    });
}

/** Baigtas žaidimas: savaitės dovana abiem, ne tik laimėtojui */
function gt_finish(array $m): void
{
    foreach (array_filter(['a' => (int) $m['a_hero'], 'b' => (int) $m['b_hero']]) as $x => $hid) {
        if ($h = game_hero_row($hid)) {
            gt_week_box($h);
            if (($m['state']['end']['forfeit'] ?? '') !== $x) {   // pasidavęs žaidimo nebaigė
                gt_souvenir($hid, $m['state']['rooms'][$x] ?? null);
            }
            if ($m['game'] === 'kova' && (int) $m['winner'] === ((int) $m['a_hero'] === $hid ? 1 : 2)) {
                game_char_win($hid, $m['state']['sides'][$x]['art']['species'] ?? null);
            }
        }
    }
}

/** Žaidimas su treniruočių partneriu */
function gt_start_bot(array $hero, string $game, string $lvl): int
{
    $lvl = in_array($lvl, ['easy', 'normal', 'hard'], true) ? $lvl : 'easy';
    if ($game === 'keturi') {
        $st = gt_board_state(gt_board_side($hero), gt_board_bot($lvl));
    } elseif ($game === 'kortos') {
        $st = gt_duel_state(gt_duel_side($hero), gt_duel_bot($lvl));
    } else {
        $game = 'kova';
        $st = gt_new_fight(gt_fight_side($hero, false), gt_fight_bot($lvl));
    }
    $st['bot'] = $lvl;
    if (game_spirits()) {
        $st['rooms'] = ['a' => current_theme()];
    }
    q('INSERT INTO game_matches (game, mode, a_hero, b_hero, status, state, updated_at) VALUES (?, ?, ?, NULL, "active", ?, NOW())',
        [$game, $game === 'kova' ? 'power' : 'fair', (int) $hero['id'], json_encode($st, JSON_UNESCAPED_UNICODE)]);
    return (int) db()->lastInsertId();
}

/** Priimtas draugo kvietimas */
function gt_begin(array $m): array
{
    $ha = game_hero_row((int) $m['a_hero']);
    $hb = game_hero_row((int) $m['b_hero']);
    // An invite can be accepted in the site header before the first Dojo visit.
    if (game_spirits()) {
        foreach (['a' => $ha, 'b' => $hb] as $who => $player) {
            if (empty($player['equipped']['s_rinkinys'])) {
                gt_start($player);
                gt_gear_kit($player);
                if ($who === 'a') {
                    $ha = game_hero_row((int) $player['id']);
                } else {
                    $hb = game_hero_row((int) $player['id']);
                }
            }
        }
    }
    $host = $m['state']['rooms']['a'] ?? null;
    $m['state'] = $m['game'] === 'keturi' ? gt_board_state(gt_board_side($ha), gt_board_side($hb))
        : ($m['game'] === 'kortos' ? gt_duel_state(gt_duel_side($ha), gt_duel_side($hb)) : gt_new_fight(gt_fight_side($ha, true), gt_fight_side($hb, true)));
    if (game_spirits()) {
        $m['state']['rooms'] = ['a' => $host ?? gt_place($ha), 'b' => current_theme()];
    }
    $m['status'] = 'active';
    fight_store($m);
    return $m;
}

/** Ko žiūrintysis neturi matyti: priešininko rankos, krūvelių eilės (net savo - tik kiek liko), įžvalgos, praeities lentos */
function gt_view_filter(array $st, string $game, ?string $side): array
{
    if ($game === 'kortos') {
        foreach (['a', 'b'] as $x) {
            $S = $st['sides'][$x] ?? [];
            $S['handN'] = count($S['hand'] ?? []);
            $S['pileN'] = count($S['pile'] ?? []);
            unset($S['pile'], $S['deck']);
            if ($x !== $side) {
                unset($S['hand'], $S['chosenSlot']);
            }
            $st['sides'][$x] = $S;
        }
    }
    if ($game === 'keturi') {
        if (($st['v'] ?? 1) === 2 && $side && isset($st['sides'][$side]['pet'])) {
            $st['targets'] = gt_board_targets($st, $side);
        }
        $st['canBack'] = !empty($st['past']) && !empty($st['last']);
        unset($st['past']);
        if (($st['hint']['side'] ?? '') !== $side) {
            $st['hint'] = null;
        }
    }
    if ($game === 'kova' && !empty($st['r']['life'])) {
        foreach (['a','b'] as $x) {
            $st['sides'][$x]['comboUsed'] = !empty($st['mem'][$x]['c']);
        }
    }
    unset($st['mem']);
    return $st;
}
