<?php
// Dojo būsenos: ką kovotojas veikia namie (treniruojasi, medituoja, miega arba vaikšto) ir mažas žaidimas kiekvienai.
// Veiksmai - zaidimas.php (state, mini_start, mini_end), vaizdas - assets/game-busenos.js. Lentelė - db/067 game_minis.
// Tai tik žaidimas: apie tikrą miegą ar sveikatą nieko neklausiama ir nesaugoma.

const GAME_STATES = ['treniruote', 'meditacija', 'miegas'];
const GAME_MINI_SEC = ['treniruote' => 28, 'meditacija' => 30, 'miegas' => 28];   // žaidimo trukmė; su 3-2-1 iš tikrųjų praeina bent 2 s daugiau
const GAME_MINI_OLD = 900;         // vėliau nei po 15 min. rezultatas nebepriimamas
const GAME_MINI_MAX = 100;         // daugiausia taškų viename žaidime
const GAME_MINI_STARS = [45, 75];  // 2 ir 3 žvaigždutės; 1 - kad žaidė iki galo

function game_state_set(array $hero, string $state): array
{
    $home = $hero['home'];
    $home['state'] = in_array($state, GAME_STATES, true) ? $state : '';
    q('UPDATE game_heroes SET home = ? WHERE id = ?', [json_encode($home), (int) $hero['id']]);
    return ['ok' => true];
}

/** Ką rodo Dojo: dabartinė būsena, geriausi rezultatai, kas šią savaitę jau sužaista, papildomi XP */
function game_state_view(array $hero): array
{
    $best = [];
    $week = array_fill_keys(GAME_STATES, false);
    try {
        $rows = q_all('SELECT state, MAX(score) AS score, MAX(stars) AS stars, MAX(YEARWEEK(finished_at, 3) = YEARWEEK(CURDATE(), 3)) AS wk
                         FROM game_minis WHERE hero_id = ? AND finished_at IS NOT NULL GROUP BY state', [(int) $hero['id']]);
    } catch (PDOException $ex) {
        $rows = [];   // dar neimportuotas db/067
    }
    foreach ($rows as $r) {
        if (isset($week[$r['state']])) {
            $best[$r['state']] = [(int) $r['score'], (int) $r['stars']];
            $week[$r['state']] = (bool) $r['wk'];
        }
    }
    $cap = game_bonus_cap();
    return ['now' => (string) ($hero['home']['state'] ?? ''), 'best' => $best ?: new stdClass(), 'week' => $week,
            'thresholds' => GAME_MINI_STARS, 'duration' => GAME_MINI_SEC,
            'bonus' => ['on' => $cap > 0, 'cap' => $cap, 'got' => $cap && $hero['member_id'] ? game_bonus_got((int) $hero['member_id']) : 0]];
}

function game_mini_stars(int $score): int
{
    return 1 + ($score >= GAME_MINI_STARS[0] ? 1 : 0) + ($score >= GAME_MINI_STARS[1] ? 1 : 0);
}

/** Pradžia: laiką žino serveris, sėkla - kad kaskart būtų kitaip. Nebaigti seni įrašai nieko nereiškia. */
function game_mini_start(array $hero, string $state): array
{
    if (!in_array($state, GAME_STATES, true)) {
        return ['ok' => false, 'error' => t('Negalima.')];
    }
    $seed = random_int(1, 2147483647);
    q('INSERT INTO game_minis (hero_id, state, seed) VALUES (?, ?, ?)', [(int) $hero['id'], $state, $seed]);
    return ['ok' => true, 'id' => (int) db()->lastInsertId(), 'seed' => $seed, 'sec' => GAME_MINI_SEC[$state]];
}

/**
 * Pabaiga: naršyklė atsiunčia tik rezultatą, visa kita sprendžia serveris - ar tai šio kovotojo žaidimas, ar dar nebaigtas,
 * ar praėjo tiek laiko, kiek jis trunka. Baigti galima vieną kartą.
 */
function game_mini_end(array $hero, array $in): array
{
    $hid = (int) $hero['id'];
    $id = (int) ($in['id'] ?? 0);
    $row = q_one('SELECT state, finished_at, TIMESTAMPDIFF(SECOND, started_at, NOW()) AS age FROM game_minis WHERE id = ? AND hero_id = ?', [$id, $hid]);
    if (!$row || $row['finished_at'] !== null || !isset(GAME_MINI_SEC[$row['state']])) {
        return ['ok' => false, 'error' => t('Šis žaidimas jau baigtas.')];
    }
    if ((int) $row['age'] < GAME_MINI_SEC[$row['state']] || (int) $row['age'] > GAME_MINI_OLD) {
        return ['ok' => false, 'error' => t('Šis žaidimas neįskaitytas. Pabandyk dar kartą.')];
    }
    $state = (string) $row['state'];
    $score = is_numeric($in['score'] ?? null) ? (int) max(0, min(GAME_MINI_MAX, (float) $in['score'])) : 0;
    $stars = game_mini_stars($score);
    if (!q_value('SELECT GET_LOCK(?, 5)', ['karateka_mini_' . $hid])) {
        return ['ok' => false];
    }
    try {
        [$done, $before, $xp] = game_atomic(function () use ($hero, $hid, $state, $score, $stars, $id) {
            q_value('SELECT id FROM game_heroes WHERE id = ? FOR UPDATE', [$hid]);
            $before = (int) q_value('SELECT COALESCE(MAX(score), 0) FROM game_minis WHERE hero_id = ? AND state = ? AND finished_at IS NOT NULL', [$hid, $state]);
            $done = q('UPDATE game_minis SET finished_at = NOW(), score = ?, stars = ? WHERE id = ? AND hero_id = ? AND finished_at IS NULL', [$score, $stars, $id, $hid])->rowCount();
            $xp = $done ? game_bonus_give($hero, $state, $id, $stars) : 0;
            if ($done && game_mini_week($hid)) {
                gt_week_box($hero);
            }
            return [$done, $before, $xp];
        });
    } finally {
        q_value('SELECT RELEASE_LOCK(?)', ['karateka_mini_' . $hid]);
    }
    if (!$done) {
        return ['ok' => false, 'error' => t('Šis žaidimas jau baigtas.')];
    }
    return ['ok' => true, 'stars' => $stars, 'score' => $score, 'best' => $score > $before, 'xp' => $xp];
}

/** Dvasių Dojo skaičiuojamas kiekvienas baigtas bandymas. Kitur galioja trijų skirtingų žaidimų taisyklė. */
function game_mini_week(int $heroId): int
{
    try {
        if (game_spirits()) {
            return min(GT_WEEK_GAMES, (int) q_value('SELECT COUNT(*) FROM game_minis WHERE hero_id = ? AND finished_at IS NOT NULL AND YEARWEEK(finished_at, 3) = YEARWEEK(CURDATE(), 3)', [$heroId]));
        }
        $n = (int) q_value('SELECT COUNT(DISTINCT state) FROM game_minis WHERE hero_id = ? AND finished_at IS NOT NULL AND YEARWEEK(finished_at, 3) = YEARWEEK(CURDATE(), 3)', [$heroId]);
    } catch (PDOException $ex) {
        return 0;   // dar neimportuotas db/067
    }
    return $n >= count(GAME_STATES) ? 1 : 0;
}

// ---------- Papildomi XP: išjungta, kol nustatymas game_bonus_week yra 0 ----------

/** Kiek XP per savaitę daugiausia galima gauti už mažus žaidimus (0 - neduodama) */
function game_bonus_cap(): int
{
    return max(0, min(3, (int) site_setting('game_bonus_week', '0')));
}

/** Kiek jų narys šią savaitę jau gavo */
function game_bonus_got(int $memberId): int
{
    return (int) q_value('SELECT COALESCE(SUM(pa.points), 0) FROM point_awards pa JOIN point_categories pc ON pc.id = pa.category_id
                           WHERE pa.member_id = ? AND pc.code = "game_bonus" AND YEARWEEK(pa.awarded_on, 3) = YEARWEEK(CURDATE(), 3)', [$memberId]);
}

/** 1 XP: bent 2 žvaigždutės, narys per 7 dienas buvo treniruotėje, už tą patį žaidimą kartą per dieną, per savaitę - ne daugiau nustatytos ribos */
function game_bonus_give(array $hero, string $state, int $miniId, int $stars): int
{
    $cap = game_bonus_cap();
    $mid = (int) $hero['member_id'];
    if ($cap < 1 || $stars < 2 || !$mid
        || !q_value('SELECT 1 FROM attendance WHERE member_id = ? AND present = 1 AND training_date BETWEEN CURDATE() - INTERVAL 7 DAY AND CURDATE() LIMIT 1', [$mid])) {
        return 0;
    }
    // Skaičiuojama ir skiriama po vieną: du langai vienu metu ribos neperžengs
    if (!q_value('SELECT GET_LOCK(?, 5)', ['karateka_bonus_' . $mid])) {
        return 0;
    }
    $xp = 0;
    try {
        if (game_bonus_got($mid) < $cap && !q_value('SELECT 1 FROM game_minis WHERE hero_id = ? AND state = ? AND xp > 0 AND DATE(finished_at) = CURDATE() LIMIT 1', [(int) $hero['id'], $state])) {
            award_points($mid, category_by_code('game_bonus'), (string) q_value('SELECT CURDATE()'), null, null, (int) (current_account()['id'] ?? 0), 1);
            q('UPDATE game_minis SET xp = 1 WHERE id = ?', [$miniId]);
            $xp = 1;
        }
    } finally {
        q_value('SELECT RELEASE_LOCK(?)', ['karateka_bonus_' . $mid]);
    }
    return $xp;
}
