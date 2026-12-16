<?php
// Dojo mainai (Inventorius → Mainai). Taisyklės, kad niekas nieko neprarastų netyčia:
//   1. Mainams galima dėti tik atliekamus dalykus: pats daiktas, korta ar gyvūnėlis visada lieka, žvaigždutės nesumažėja.
//   2. Draugą randi tik parašęs tikslų jo vardą žaidime, ir tik jei jis pats įsijungė mainus. Žaidėjų sąrašo nėra.
//   3. Matai tik tai, ką draugas pats padėjo mainams. Keičiama tos pačios rūšies: korta į kortą, daiktas į daiktą.
//   4. Įvyksta tik kitam sutikus - abi pusės vienu metu (viena duomenų bazės operacija) arba visai ne.
// Veiksmai - zaidimas.php (trade_…), vaizdas - assets/game-langas.js. Lentelės - db/067.

const TRADE_OFFERS = 12;      // tiek dalykų galima laikyti mainams vienu metu
const TRADE_ASKS = 5;         // tiek išsiųstų prašymų gali laukti atsakymo
const TRADE_DAYS = 7;         // neatsakytas prašymas po tiek dienų nebegalioja
const TRADE_FINDS = 20;       // tiek paieškų per 10 minučių - kad vardų nebūtų galima spėlioti

/** Rūšis pagal raktą: i - daiktas, c - korta, p - gyvūnėlis; '' - ne mainų dalykas */
function trade_kind(string $key): string
{
    $k = substr($key, 0, 1);
    return $k === 'p' ? (strpos($key, 'p_') === 0 && isset(GT_PETS[substr($key, 2)]) ? 'p' : '') : (isset((gt_items() + gt_cards())[$key]) ? $k : '');
}

/** Kiek vienetų atlieka: pats daiktas ir jo žvaigždutės lieka. Gyvūnėliai mainams (p_…) ir taip yra tik atliekami. */
function trade_spare(string $key, int $qty): int
{
    if (trade_kind($key) === 'p') {
        return max(0, $qty);
    }
    $keep = 0;
    foreach (GT_STARS as $need) {
        $keep = $qty >= $need ? $need : $keep;
    }
    return $keep ? $qty - $keep : 0;
}

/** Visi atliekami dalykai [raktas => kiek]. $lock - eilutės užrakinamos iki operacijos pabaigos */
function trade_spares(int $heroId, bool $lock = false): array
{
    $out = [];
    foreach (q_all('SELECT item_key, qty FROM game_items WHERE hero_id = ? AND (item_key LIKE "i\_%" OR item_key LIKE "c\_%" OR item_key LIKE "p\_%")' . ($lock ? ' FOR UPDATE' : ''), [$heroId]) as $r) {
        $k = (string) $r['item_key'];
        if (trade_kind($k) !== '' && ($n = trade_spare($k, (int) $r['qty'])) > 0) {
            $out[$k] = $n;
        }
    }
    return $out;
}

/** Ką kovotojas dabar siūlo: tik tai, kas pažymėta ir tikrai atlieka */
function trade_offers(int $heroId): array
{
    $spare = trade_spares($heroId);
    return array_values(array_filter(q('SELECT item_key FROM game_offers WHERE hero_id = ? ORDER BY created_at, item_key', [$heroId])->fetchAll(PDO::FETCH_COLUMN),
        function ($k) use ($spare) { return isset($spare[$k]); }));
}

/** Vardas palyginimui: be didžiųjų raidžių, taškų ir dvigubų tarpų */
function trade_name(string $s): string
{
    return trim(preg_replace('/[\s.]+/u', ' ', mb_strtolower($s)));
}

function trade_expire(): void
{
    q('UPDATE game_trades SET status = "expired", answered_at = NOW() WHERE status = "asked" AND created_at < DATE_SUB(NOW(), INTERVAL ' . TRADE_DAYS . ' DAY)');
}

/** Kaip draugas matomas mainuose: vardas žaidime, lygis, kovotojas ir tik tai, ką pats siūlo */
function trade_card(array $hero): array
{
    return ['id' => (int) $hero['id'], 'name' => game_public_name($hero), 'level' => game_level($hero), 'species' => $hero['species'], 'belt' => game_belt($hero), 'offers' => trade_offers((int) $hero['id'])];
}

/** Kovotojai, kurie patys įsijungė mainus (aktyvių narių ir paskyrų) */
function trade_open_heroes(string $where, array $params): array
{
    return array_map('game_hero_decode', q_all('SELECT h.* FROM game_heroes h LEFT JOIN members m ON m.id = h.member_id LEFT JOIN accounts a ON a.id = h.account_id
                                                 WHERE h.trades = 1 AND (m.status = "active" OR a.status = "active") AND ' . $where, $params));
}

/** Viskas, ko reikia skilčiai „Mainai“ */
function trade_view(array $hero): array
{
    $hid = (int) $hero['id'];
    trade_expire();
    $row = function (array $t) use ($hid) {
        $mine = (int) $t['a_hero'] === $hid;
        $o = game_hero_row((int) $t[$mine ? 'b_hero' : 'a_hero']);
        return ['id' => (int) $t['id'], 'mine' => $mine, 'who' => $o ? game_public_name($o) : '?', 'give' => $t[$mine ? 'a_item' : 'b_item'], 'get' => $t[$mine ? 'b_item' : 'a_item'],
                'status' => $t['status'], 'd' => fmt_date(substr((string) ($t['answered_at'] ?: $t['created_at']), 0, 10))];
    };
    $wait = array_map($row, q_all('SELECT * FROM game_trades WHERE status = "asked" AND (a_hero = ? OR b_hero = ?) ORDER BY id DESC', [$hid, $hid]));
    // Draugai, su kuriais jau žaidei ar keiteisi ir kurie įsijungė mainus - jų vardo rašyti nereikia
    $met = q('SELECT DISTINCT IF(a_hero = ?, b_hero, a_hero) FROM game_matches WHERE status IN ("active", "done") AND b_hero IS NOT NULL AND (a_hero = ? OR b_hero = ?)
              UNION SELECT DISTINCT IF(a_hero = ?, b_hero, a_hero) FROM game_trades WHERE status = "done" AND (a_hero = ? OR b_hero = ?)', [$hid, $hid, $hid, $hid, $hid, $hid])->fetchAll(PDO::FETCH_COLUMN);
    $met = array_slice(array_values(array_diff(array_map('intval', $met), [$hid, 0])), 0, 60);
    return ['on' => !empty($hero['trades']), 'name' => game_public_name($hero), 'spare' => trade_spares($hid) ?: new stdClass(), 'offers' => trade_offers($hid), 'max' => TRADE_OFFERS,
            'in' => array_values(array_filter($wait, function ($t) { return !$t['mine']; })), 'out' => array_values(array_filter($wait, function ($t) { return $t['mine']; })),
            'done' => array_map($row, q_all('SELECT * FROM game_trades WHERE status = "done" AND (a_hero = ? OR b_hero = ?) ORDER BY answered_at DESC, id DESC LIMIT 5', [$hid, $hid])),
            'friends' => $met ? array_map('trade_card', trade_open_heroes('h.id IN (' . implode(',', $met) . ') ORDER BY h.updated_at DESC LIMIT 12', [])) : []];
}

/** Kiek prašymų laukia mano atsakymo (Dojo pranešimui) */
function trade_waiting(array $heroIds): array
{
    if (!$heroIds) {
        return [];
    }
    return array_map(function ($t) {
        $a = game_hero_row((int) $t['a_hero']);
        return ['id' => (int) $t['id'], 'hero' => (int) $t['b_hero'], 'from' => $a ? game_public_name($a) : '?'];
    }, q_all('SELECT id, a_hero, b_hero FROM game_trades WHERE status = "asked" AND b_hero IN (' . implode(',', array_map('intval', $heroIds)) . ') AND created_at >= DATE_SUB(NOW(), INTERVAL ' . TRADE_DAYS . ' DAY) ORDER BY id LIMIT 5'));
}

/** Įsijungti ar išsijungti; pažymėti ar nuimti dalyką. Išsijungus laukiantys prašymai atšaukiami. */
function trade_set(array $hero, array $in): array
{
    $hid = (int) $hero['id'];
    if (array_key_exists('on', $in)) {
        q('UPDATE game_heroes SET trades = ? WHERE id = ?', [$in['on'] ? 1 : 0, $hid]);
        if (!$in['on']) {
            q('UPDATE game_trades SET status = "cancelled", answered_at = NOW() WHERE status = "asked" AND (a_hero = ? OR b_hero = ?)', [$hid, $hid]);
        }
    }
    if (isset($in['offer'])) {
        $k = (string) $in['offer'];
        if (q('DELETE FROM game_offers WHERE hero_id = ? AND item_key = ?', [$hid, $k])->rowCount()) {
            q('UPDATE game_trades SET status = "cancelled", answered_at = NOW() WHERE status = "asked" AND ((a_hero = ? AND a_item = ?) OR (b_hero = ? AND b_item = ?))', [$hid, $k, $hid, $k]);   // nebesiūlai - prašymai nebegalioja
            return ['ok' => true];
        }
        if (empty(trade_spares($hid)[$k])) {
            return ['ok' => false, 'error' => t('Mainams tinka tik tie, kurių turi atliekamų.')];
        }
        if (count(trade_offers($hid)) >= TRADE_OFFERS) {
            return ['ok' => false, 'error' => t('Mainams galima padėti daugiausia {n}.', ['n' => TRADE_OFFERS])];
        }
        q('INSERT IGNORE INTO game_offers (hero_id, item_key) VALUES (?, ?)', [$hid, $k]);
    }
    return ['ok' => true];
}

/** Draugo paieška: tik tikslus vardas žaidime ir tik tie, kurie patys įsijungė mainus */
function trade_find(array $hero, string $name): array
{
    $now = time();
    $_SESSION['trade_finds'] = array_values(array_filter((array) ($_SESSION['trade_finds'] ?? []), function ($x) use ($now) { return $x > $now - 600; }));
    if (count($_SESSION['trade_finds']) >= TRADE_FINDS) {
        return ['ok' => false, 'error' => t('Per daug paieškų. Pabandyk po kelių minučių.')];
    }
    $_SESSION['trade_finds'][] = $now;
    $want = trade_name($name);
    if (mb_strlen($want) < 3) {
        return ['ok' => false, 'error' => t('Parašyk visą draugo vardą žaidime.')];
    }
    $out = [];
    foreach (trade_open_heroes('h.id <> ?', [(int) $hero['id']]) as $h) {
        if (trade_name(game_public_name($h)) === $want) {
            $out[] = trade_card($h);
        }
    }
    return ['ok' => true, 'found' => array_slice($out, 0, 5)];
}

/** Paprašyti mainų: duodu savo atliekamą, prašau draugo pasiūlyto */
function trade_ask(array $hero, int $to, string $give, string $want): array
{
    $hid = (int) $hero['id'];
    trade_expire();
    $friend = trade_open_heroes('h.id = ?', [$to])[0] ?? null;
    if (empty($hero['trades'])) {
        return ['ok' => false, 'error' => t('Pirmiausia įsijunk mainus.')];
    }
    if (!$friend || $to === $hid) {
        return ['ok' => false, 'error' => t('Šis draugas dabar nesikeičia.')];
    }
    if (trade_kind($give) === '' || trade_kind($give) !== trade_kind($want)) {
        return ['ok' => false, 'error' => t('Keičiama tos pačios rūšies: korta į kortą, daiktas į daiktą, gyvūnėlis į gyvūnėlį.')];
    }
    if ($give === $want) {
        return ['ok' => false, 'error' => t('Tai tas pats daiktas.')];
    }
    if (empty(trade_spares($hid)[$give])) {
        return ['ok' => false, 'error' => t('Mainams tinka tik tie, kurių turi atliekamų.')];
    }
    if (!in_array($want, trade_offers($to), true)) {
        return ['ok' => false, 'error' => t('Draugas šito nebesiūlo.')];
    }
    if (q_value('SELECT COUNT(*) FROM game_trades WHERE status = "asked" AND a_hero = ?', [$hid]) >= TRADE_ASKS) {
        return ['ok' => false, 'error' => t('Palauk, kol draugai atsakys į ankstesnius prašymus.')];
    }
    if (q_value('SELECT 1 FROM game_trades WHERE status = "asked" AND a_hero = ? AND b_hero = ?', [$hid, $to])) {
        return ['ok' => false, 'error' => t('Šio draugo jau paprašei. Palauk atsakymo.')];
    }
    q('INSERT IGNORE INTO game_offers (hero_id, item_key) VALUES (?, ?)', [$hid, $give]);
    q('INSERT INTO game_trades (a_hero, b_hero, a_item, b_item) VALUES (?, ?, ?, ?)', [$hid, $to, $give, $want]);
    return ['ok' => true, 'id' => (int) db()->lastInsertId()];
}

/** Vienas vienetas iš vieno kitam. Kviečiama tik operacijos viduje, kai atliekamas kiekis jau patikrintas ir užrakintas. */
function trade_move(int $from, int $to, string $key): void
{
    q('UPDATE game_items SET qty = qty - 1 WHERE hero_id = ? AND item_key = ? AND qty >= 1', [$from, $key]);
    q('DELETE FROM game_items WHERE hero_id = ? AND item_key = ? AND qty <= 0', [$from, $key]);
    if (trade_kind($key) === 'p') {
        gt_pet_give(game_hero_row($to), substr($key, 2), 'trade');
        return;
    }
    q('INSERT INTO game_items (hero_id, item_key, qty, source) VALUES (?, ?, 1, "trade") ON DUPLICATE KEY UPDATE qty = qty + 1', [$to, $key]);
}

/** Atsakymas. Sutikus abu dalykai pasikeičia vietomis viena operacija; jei kas nors pasikeitė - nevyksta niekas. */
function trade_answer(array $hero, int $id, bool $yes): array
{
    $hid = (int) $hero['id'];
    trade_expire();
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $t = q_one('SELECT * FROM game_trades WHERE id = ? AND b_hero = ? FOR UPDATE', [$id, $hid]);
        if (!$t || $t['status'] !== 'asked') {
            $pdo->rollBack();
            return ['ok' => false, 'error' => t('Šis prašymas nebegalioja.')];
        }
        $a = (int) $t['a_hero'];
        if (!$yes) {
            q('UPDATE game_trades SET status = "declined", answered_at = NOW() WHERE id = ?', [$id]);
            $pdo->commit();
            return ['ok' => true, 'status' => 'declined'];
        }
        // Eilutės rakinamos visada ta pačia tvarka (mažesnis numeris pirmas) - dveji mainai vienu metu neužstringa
        $spare = [];
        foreach ([min($a, $hid), max($a, $hid)] as $h) {
            $spare[$h] = trade_spares($h, true);
        }
        $on = (int) q_value('SELECT COUNT(*) FROM game_heroes WHERE id IN (?, ?) AND trades = 1', [$a, $hid]) === 2;
        if (!$on || empty($spare[$a][$t['a_item']]) || empty($spare[$hid][$t['b_item']])) {
            q('UPDATE game_trades SET status = "expired", answered_at = NOW() WHERE id = ?', [$id]);
            $pdo->commit();
            return ['ok' => false, 'error' => t('Mainai neįvyko: vienas iš jūsų to daikto nebeturi atliekamo.')];
        }
        trade_move($a, $hid, (string) $t['a_item']);
        trade_move($hid, $a, (string) $t['b_item']);
        q('UPDATE game_trades SET status = "done", answered_at = NOW() WHERE id = ?', [$id]);
        foreach ([[$a, $t['a_item']], [$hid, $t['b_item']]] as [$h, $k]) {   // nebeatlieka - nebesiūloma, kiti to paties prašymai nebegalioja
            if (empty(trade_spares($h)[$k])) {
                q('DELETE FROM game_offers WHERE hero_id = ? AND item_key = ?', [$h, $k]);
                q('UPDATE game_trades SET status = "expired", answered_at = NOW() WHERE status = "asked" AND ((a_hero = ? AND a_item = ?) OR (b_hero = ? AND b_item = ?))', [$h, $k, $h, $k]);
            }
        }
        $pdo->commit();
        return ['ok' => true, 'status' => 'done', 'got' => (string) $t['a_item']];
    } catch (Throwable $ex) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $ex;
    }
}

/** Atšaukti savo prašymą, kol draugas neatsakė */
function trade_cancel(array $hero, int $id): array
{
    $n = q('UPDATE game_trades SET status = "cancelled", answered_at = NOW() WHERE id = ? AND a_hero = ? AND status = "asked"', [$id, (int) $hero['id']])->rowCount();
    return $n ? ['ok' => true] : ['ok' => false, 'error' => t('Šis prašymas nebegalioja.')];
}
