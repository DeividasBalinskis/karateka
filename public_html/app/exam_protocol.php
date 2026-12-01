<?php
// Egzamino protokolas internete (db/031) - pagal LTKA protokolo formą (egz_prot_TUSCIAS_naujesnis.docx):
// antraštė (organizacija, „Egzaminas ___ KYU“, data ir vieta, egzaminatorius ir licencijos Nr.) ir lentelė:
// Nr., vardas pavardė, gimimo data, įvertinimas (Kihon, Kata, Kumite, Testas), seminarai ir stovyklos, pastabos, Išlaikė / Neišlaikė.
// Kiekvienas dalyvis gauna unikalų numerį MM-mm-dd-eilė (26-11-11-01); neatvykęs ištrinamas „minkštai“ - numeris daugiau nepriskiriamas.

const EXAM_ORG_DEFAULT = 'LIETUVOS TRADICINIO KARATE DO FEDERACIJA';
const EXAM_ROW_FIELDS = ['name', 'birth_date', 'kyu', 'kihon', 'kata', 'kumite', 'test', 'seminars', 'notes', 'result', 'club'];
const EXAM_BUILTIN_COLS = ['kihon', 'kata', 'kumite', 'test'];
// #133 (Denis): balas 6,3 ar mažesnis - tas langelis raudonas; neišlaikius - raudona visa eilutė
const EXAM_LOW_SCORE = 6.3;

/** #166: balai, kuriuos naujas protokolo dalyvis gauna iš karto (Denis, 2026-11-22) */
const EXAM_SCORE_START = '6.4';

function exam_protocol_ready(): bool
{
    static $ok = null;
    if ($ok === null) {
        try {
            q_value('SELECT 1 FROM exam_protocols LIMIT 1');
            $ok = true;
        } catch (PDOException $ex) {
            $ok = false;   // dar neimportuotas db/031
        }
    }
    return $ok;
}

/** Protokolo antraštė (pirmą kartą - su numatytais: organizacija ir egzaminatorius kaip paskutinį kartą) */
function exam_protocol(array $event): array
{
    $p = q_one('SELECT * FROM exam_protocols WHERE event_id = ?', [(int) $event['id']]);
    if ($p) {
        return $p;
    }
    $last = json_decode((string) site_setting('exam_protocol_defaults', '{}'), true) ?: [];
    $place = fmt_date($event['starts_on'], true) . ($event['location'] ? ', ' . $event['location'] : '');
    q('INSERT IGNORE INTO exam_protocols (event_id, org_name, place_text, examiner_name, examiner_license) VALUES (?, ?, ?, ?, ?)',
        [(int) $event['id'], $last['org'] ?? EXAM_ORG_DEFAULT, mb_substr($place, 0, 190), $last['examiner'] ?? null, $last['license'] ?? null]);
    return q_one('SELECT * FROM exam_protocols WHERE event_id = ?', [(int) $event['id']]);
}

function exam_protocol_rows(int $eventId, bool $deleted = false): array
{
    return q_all('SELECT * FROM exam_protocol_rows WHERE event_id = ? AND deleted_at IS ' . ($deleted ? 'NOT ' : '') . 'NULL ORDER BY seq, id', [$eventId]);
}

/** v2.08 (#179): kas yra protokole - vardai iš protokolo eilučių ir užsiregistravę per svetainę (dar neįkelti) */
function exam_protocol_people(int $eventId): array
{
    $names = [];
    try {
        foreach (q_all('SELECT name FROM exam_protocol_rows WHERE event_id = ? AND deleted_at IS NULL ORDER BY seq, id', [$eventId]) as $r) {
            $names[] = (string) $r['name'];
        }
    } catch (PDOException $ex) {
        // dar neimportuotas db/031
    }
    foreach (q_all('SELECT m.first_name, m.last_name FROM event_participants ep JOIN members m ON m.id = ep.member_id
                    WHERE ep.event_id = ? AND ep.status IN ("going", "late")
                      AND NOT EXISTS (SELECT 1 FROM exam_protocol_rows r WHERE r.event_id = ep.event_id AND r.member_id = ep.member_id AND r.deleted_at IS NULL)
                    ORDER BY m.last_name, m.first_name', [$eventId]) as $r) {
        $names[] = trim($r['first_name'] . ' ' . $r['last_name']);
    }
    return $names;
}

/** Naujas dalyvis su kitu laisvu numeriu tai datai (ištrintų numeriai irgi užimti) */
function exam_protocol_add(array $event, array $row): int
{
    $examiners = exam_examiners($event);   // v2.16: egzaminatoriai sukuriami prieš pirmą dalyvį - kiekvienas gauna pradinius balus
    $rid = exam_protocol_insert($event, $row);
    exam_scores_seed($rid, $examiners);
    return $rid;
}

function exam_protocol_insert(array $event, array $row): int
{
    $date = $event['starts_on'];
    for ($try = 0; $try < 5; $try++) {
        $seq = (int) q_value('SELECT COALESCE(MAX(seq), 0) + 1 FROM exam_protocol_rows WHERE num_date = ?', [$date]);
        $number = date('y-m-d', strtotime($date)) . '-' . sprintf('%02d', $seq);
        try {
            // #166 (Denis): naujas dalyvis protokole iš karto gauna balus 6.4 (kihon, kata, kumite) - keičiama − / +
            q('INSERT INTO exam_protocol_rows (event_id, number, num_date, seq, member_id, name, birth_date, kyu, kihon, kata, kumite, test, seminars) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                [(int) $event['id'], $number, $date, $seq, $row['member_id'] ?? null, mb_substr((string) $row['name'], 0, 160), $row['birth_date'] ?? null,
                 $row['kyu'] ?? null, $row['kihon'] ?? EXAM_SCORE_START, $row['kata'] ?? EXAM_SCORE_START, $row['kumite'] ?? EXAM_SCORE_START, $row['test'] ?? null, $row['seminars'] ?? null]);
            $rid = (int) db()->lastInsertId();
            if (!empty($row['club'])) {
                try {
                    q('UPDATE exam_protocol_rows SET club = ? WHERE id = ?', [mb_substr((string) $row['club'], 0, 120), $rid]);
                } catch (PDOException $ex) {
                }
            }
            return $rid;
        } catch (PDOException $ex) {
            if ((int) $ex->errorInfo[1] !== 1062) {
                throw $ex;   // ne dublikatas - tikra klaida
            }
        }
    }
    throw new RuntimeException(t('Nepavyko suteikti numerio - bandykite dar kartą.'));
}

/** Nario eilutė: laikomas kyu (kitas diržas), testo rezultatas, seminarai ir stovyklos per 12 mėn. iki egzamino */
function exam_protocol_member_row(array $event, array $m): array
{
    $next = next_belt($m['belt_level'] !== null ? (int) $m['belt_level'] : null);
    $test = '';
    if ($st = exam_test_status($m)) {
        $test = $st['best'] !== null ? $st['best'] . ' %' . ($st['passed'] ? ' ✓' : '') : '';
    }
    $sem = q_all('SELECT e.type, COUNT(*) AS n FROM event_participants ep JOIN events e ON e.id = ep.event_id
                   WHERE ep.member_id = ? AND e.type IN ("seminar", "camp") AND e.starts_on <= ? AND e.starts_on >= DATE_SUB(?, INTERVAL 12 MONTH)
                     AND (ep.attended = 1 OR (ep.attended IS NULL AND ep.status IN ("going", "late")))
                   GROUP BY e.type', [(int) $m['id'], $event['starts_on'], $event['starts_on']]);
    $parts = [];
    foreach ($sem as $r) {
        $parts[] = ($r['type'] === 'camp' ? t('stovyklos') : t('seminarai')) . ': ' . (int) $r['n'];
    }
    return ['member_id' => (int) $m['id'], 'name' => $m['first_name'] . ' ' . $m['last_name'], 'birth_date' => $m['birth_date'], 'club' => VARZ_HOME_CLUB,
            'kyu' => $next && isset(BELTS[$next]) ? BELTS[$next][0] : null, 'test' => $test ?: null, 'seminars' => $parts ? implode(', ', $parts) : null];
}

/** Įtraukia renginio dalyvius (užsiregistravę ar su rezultatu), kurių protokole dar nėra. Grąžina, kiek įtraukta. */
function exam_protocol_add_participants(array $event): int
{
    $have = array_map('intval', q('SELECT member_id FROM exam_protocol_rows WHERE event_id = ? AND member_id IS NOT NULL', [(int) $event['id']])->fetchAll(PDO::FETCH_COLUMN));
    $ids = array_map('intval', q('SELECT member_id FROM event_participants WHERE event_id = ? AND status IN ("going", "late")', [(int) $event['id']])->fetchAll(PDO::FETCH_COLUMN));
    $ids = array_values(array_unique(array_merge($ids, array_map('intval', array_keys(event_results($event))))));
    $n = 0;
    foreach ($ids as $mid) {
        if (in_array($mid, $have, true)) {
            continue;
        }
        $m = q_one('SELECT * FROM members WHERE id = ?', [$mid]);
        if ($m) {
            exam_protocol_add($event, exam_protocol_member_row($event, $m));
            $n++;
        }
    }
    return $n;
}

/** Protokolas lentele (eilutės) - Excel (.xlsx) ir CSV failams */
function exam_protocol_table(array $event): array
{
    $p = exam_protocol($event);
    $out = [];
    $out[] = [t('EGZAMINO PROTOKOLAS')];
    $out[] = [(string) $p['org_name']];
    $out[] = array_merge([t('Egzaminas') . ' ' . ((string) $p['kyu_label'] ?: '___') . ' KYU', t('Egzamino data ir vieta') . ': ' . (string) $p['place_text']],
        !empty($event['start_time']) ? [t('Pradžios laikas') . ': ' . fmt_time($event['start_time'])] : []);
    $out[] = [];
    $cols = exam_cols($p);
    $fed = fed_numbers_for_event((int) $event['id']);
    $out[] = array_merge(['Nr.', t('Vardas Pavardė'), t('Gimimo data'), t('Klubas'), 'Kyu'], array_column($cols, 1), [t('Seminarai, stovyklos'), t('Pastabos'), t('Išlaikė / Neišlaikė')]);
    foreach (exam_protocol_rows((int) $event['id']) as $r) {
        $out[] = array_merge([$fed[(int) $r['id']] ?? $r['number'], $r['name'], (string) $r['birth_date'], (string) ($r['club'] ?? ''), (string) $r['kyu']],
            array_map(function ($c) use ($r) { return exam_cell($r, $c[0]); }, $cols),
            [(string) $r['seminars'], (string) $r['notes'], $r['result'] === 'passed' ? t('Išlaikė') : ($r['result'] === 'failed' ? t('Neišlaikė') : '')]);
    }
    $out[] = [];
    $examiners = exam_examiners($event, $p);
    if (!$examiners) {
        $examiners = [['id' => 0, 'name' => $p['examiner_name'], 'license' => $p['examiner_license']]];
    }
    foreach ($examiners as $i => $x) {
        $out[] = [(count($examiners) > 1 ? ($i + 1) . '. ' : '') . t('Egzaminatorius') . ': ' . (string) $x['name'], t('Licencijos Nr.') . ': ' . (string) $x['license']];
    }
    // v2.16: kelių egzaminatorių balai atskirai (protokole - jų vidurkis)
    if (count($examiners) > 1) {
        $sc = exam_scores_for_event((int) $event['id']);
        $scoreCols = exam_score_cols($p);
        $out[] = [];
        $out[] = [t('Egzaminatorių balai (protokole - vidurkis)')];
        $head = ['Nr.', t('Vardas Pavardė')];
        foreach ($scoreCols as [$k, $label]) {
            foreach ($examiners as $i => $x) {
                $head[] = $label . ' (' . ($i + 1) . ')';
            }
        }
        $out[] = $head;
        foreach (exam_protocol_rows((int) $event['id']) as $r) {
            $line = [$fed[(int) $r['id']] ?? $r['number'], $r['name']];
            foreach ($scoreCols as [$k, $label]) {
                foreach ($examiners as $x) {
                    $line[] = (string) ($sc[(int) $r['id']][(int) $x['id']][$k] ?? '');
                }
            }
            $out[] = $line;
        }
    }
    return $out;
}

/** Protokolas CSV (Excel: UTF-8, kabliataškiai) */
function exam_protocol_csv(array $event): string
{
    $out = fopen('php://temp', 'w+');
    fwrite($out, "\xEF\xBB\xBF");
    foreach (exam_protocol_table($event) as $r) {
        fputcsv($out, $r, ';', '"', '');
    }
    rewind($out);
    $csv = (string) stream_get_contents($out);
    fclose($out);
    return $csv;
}

function exam_protocol_filename(array $event): string
{
    return 'egzamino-protokolas-' . $event['starts_on'] . '.csv';
}


// ---------- Įvertinimo stulpeliai: galima pridėti, pervadinti, išimti (db/037) ----------

/** [[raktas, pavadinimas]]: kihon, kata, kumite, test - lentelės laukai; x1, x2... - papildomi (eilutės „extra“) */
function exam_cols(array $p): array
{
    $c = json_decode((string) ($p['cols'] ?? ''), true);
    if (!is_array($c) || !$c) {
        return [['kihon', 'Kihon'], ['kata', 'Kata'], ['kumite', 'Kumite'], ['test', t('Testas')]];
    }
    $out = [];
    foreach ($c as $x) {
        if (is_array($x) && isset($x[0], $x[1]) && preg_match('/^(kihon|kata|kumite|test|x\d{1,3})$/', (string) $x[0])) {
            $out[] = [(string) $x[0], mb_substr(trim((string) $x[1]), 0, 40) ?: (string) $x[0]];
        }
    }
    return $out;
}

function exam_cols_save(int $eventId, array $cols): bool
{
    try {
        q('UPDATE exam_protocols SET cols = ?, updated_at = NOW() WHERE event_id = ?', [json_encode(array_values($cols), JSON_UNESCAPED_UNICODE), $eventId]);
        return true;
    } catch (PDOException $ex) {
        return false;   // dar neimportuotas db/037
    }
}

/** Langelio reikšmė (įprastas laukas ar papildomas stulpelis) */
function exam_cell(array $r, string $key): string
{
    if (in_array($key, EXAM_BUILTIN_COLS, true)) {
        return (string) ($r[$key] ?? '');
    }
    $x = json_decode((string) ($r['extra'] ?? ''), true);
    return is_array($x) ? (string) ($x[$key] ?? '') : '';
}

function exam_set_extra(array $row, string $key, ?string $v): void
{
    $x = json_decode((string) ($row['extra'] ?? ''), true);
    $x = is_array($x) ? $x : [];
    if ($v === null || $v === '') {
        unset($x[$key]);
    } else {
        $x[$key] = $v;
    }
    q('UPDATE exam_protocol_rows SET extra = ? WHERE id = ?', [$x ? json_encode($x, JSON_UNESCAPED_UNICODE) : null, (int) $row['id']]);
}

// ---------- Federacijos registras (db/037): kiekvienas laikęs - nuolatinis numeris 26.11.15-1, niekada nesikartoja ----------

function fed_ready(): bool
{
    static $ok = null;
    if ($ok === null) {
        try {
            q_value('SELECT 1 FROM federation_people LIMIT 1');
            $ok = true;
        } catch (PDOException $ex) {
            $ok = false;
        }
    }
    return $ok;
}

/** Federacijos numeriai pagal protokolo eilutę: [row_id => fed_no] */
function fed_numbers_for_event(int $eventId): array
{
    if (!fed_ready()) {
        return [];
    }
    $out = [];
    foreach (q_all('SELECT fe.row_id, fp.fed_no FROM federation_exams fe JOIN federation_people fp ON fp.id = fe.person_id WHERE fe.event_id = ?', [$eventId]) as $r) {
        $out[(int) $r['row_id']] = $r['fed_no'];
    }
    return $out;
}

/** Naujas žmogus registre: numeris = data (yy.mm.dd) + tos dienos eilės numeris */
function fed_person_create(string $date, array $row): int
{
    $pre = date('y.m.d', strtotime($date));
    for ($try = 0; $try < 8; $try++) {
        $n = 1 + (int) q_value("SELECT COALESCE(MAX(CAST(SUBSTRING_INDEX(fed_no, '-', -1) AS UNSIGNED)), 0) FROM federation_people WHERE fed_no LIKE ?", [$pre . '-%']);
        try {
            q('INSERT INTO federation_people (fed_no, name, birth_date, club, member_id) VALUES (?, ?, ?, ?, ?)',
                [$pre . '-' . $n, mb_substr((string) $row['name'], 0, 160), $row['birth_date'] ?: null, $row['club'] ?? null, $row['member_id'] ?: null]);
            return (int) db()->lastInsertId();
        } catch (PDOException $ex) {
            if ((int) $ex->errorInfo[1] !== 1062) {
                throw $ex;
            }
        }
    }
    throw new RuntimeException(t('Nepavyko suteikti numerio - bandykite dar kartą.'));
}

/** Siųsti protokolą Federacijai: visi laikę įrašomi į registrą (esamiems - tas pats numeris). Grąžina [nauji, jau buvę] */
function fed_send_protocol(array $event): array
{
    $new = $old = 0;
    $p = exam_protocol($event);
    $cols = exam_cols($p);
    foreach (exam_protocol_rows((int) $event['id']) as $r) {
        $pid = 0;
        if ($r['member_id']) {
            $pid = (int) q_value('SELECT id FROM federation_people WHERE member_id = ? ORDER BY id LIMIT 1', [(int) $r['member_id']]);
        }
        if (!$pid) {
            $pid = (int) q_value('SELECT id FROM federation_people WHERE LOWER(name) = LOWER(?) AND (birth_date <=> ? OR birth_date IS NULL OR ? IS NULL) ORDER BY id LIMIT 1',
                [trim((string) $r['name']), $r['birth_date'] ?: null, $r['birth_date'] ?: null]);
        }
        if ($pid) {
            $old++;
            q('UPDATE federation_people SET member_id = COALESCE(member_id, ?), birth_date = COALESCE(birth_date, ?), club = COALESCE(?, club) WHERE id = ?',
                [$r['member_id'] ?: null, $r['birth_date'] ?: null, $r['club'] ?: null, $pid]);
        } else {
            $new++;
            $pid = fed_person_create($event['starts_on'], $r);
        }
        $scores = [];
        foreach ($cols as [$k, $label]) {
            $scores[$label] = exam_cell($r, $k);
        }
        q('INSERT INTO federation_exams (person_id, event_id, row_id, exam_date, kyu, result, scores) VALUES (?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE person_id = VALUES(person_id), kyu = VALUES(kyu), result = VALUES(result), scores = VALUES(scores)',
            [$pid, (int) $event['id'], (int) $r['id'], $event['starts_on'], $r['kyu'] ?: null, $r['result'] ?: null, json_encode($scores, JSON_UNESCAPED_UNICODE)]);
    }
    q('UPDATE exam_protocols SET fed_sent_at = NOW() WHERE event_id = ?', [(int) $event['id']]);
    fed_protocol_store($event);
    return [$new, $old];
}

// ---------- Federacijai - ir viso protokolo kopija (db/064, v2.16, Denis: „įsikelia ir protokolas“) ----------

function fed_protocols_ready(): bool
{
    static $ok = null;
    if ($ok === null) {
        try {
            q_value('SELECT 1 FROM federation_protocols LIMIT 1');
            $ok = true;
        } catch (PDOException $ex) {
            $ok = false;   // dar neimportuotas db/064
        }
    }
    return $ok;
}

/** Protokolas, koks jis yra dabar: antraštė, stulpeliai, egzaminatoriai, dalyviai su balais (vidurkis ir kiekvieno egzaminatoriaus) */
function fed_protocol_snapshot(array $event): array
{
    $p = exam_protocol($event);
    $cols = exam_cols($p);
    $examiners = exam_examiners($event, $p) ?: [['id' => 0, 'name' => $p['examiner_name'], 'license' => $p['examiner_license']]];
    $sc = count($examiners) > 1 ? exam_scores_for_event((int) $event['id']) : [];
    $fed = fed_numbers_for_event((int) $event['id']);
    $rows = [];
    foreach (exam_protocol_rows((int) $event['id']) as $r) {
        $scores = $by = [];
        foreach ($cols as [$k]) {
            $scores[] = exam_cell($r, $k);
        }
        foreach ($sc ? $examiners : [] as $x) {
            $one = [];
            foreach ($cols as [$k]) {
                $one[] = $k === 'test' ? '' : (string) ($sc[(int) $r['id']][(int) $x['id']][$k] ?? '');
            }
            $by[] = $one;
        }
        $rows[] = ['row' => (int) $r['id'], 'fed_no' => (string) ($fed[(int) $r['id']] ?? ''), 'number' => (string) $r['number'], 'name' => (string) $r['name'],
                   'birth_date' => (string) $r['birth_date'], 'club' => (string) ($r['club'] ?? ''), 'kyu' => (string) $r['kyu'], 'scores' => $scores, 'by' => $by,
                   'seminars' => (string) $r['seminars'], 'notes' => (string) $r['notes'], 'result' => (string) $r['result']];
    }
    $ex = [];
    foreach ($examiners as $x) {
        $ex[] = ['name' => (string) $x['name'], 'license' => (string) $x['license']];
    }
    return ['title' => (string) $event['title'], 'date' => (string) $event['starts_on'], 'time' => fmt_time($event['start_time'] ?? null), 'org' => (string) $p['org_name'],
            'kyu_label' => (string) $p['kyu_label'], 'place' => (string) $p['place_text'], 'cols' => array_column($cols, 1), 'examiners' => $ex, 'rows' => $rows];
}

/** Įrašyti (ar atnaujinti) Federacijai išsiųsto protokolo kopiją */
function fed_protocol_store(array $event): void
{
    if (!fed_protocols_ready()) {
        return;
    }
    $s = fed_protocol_snapshot($event);
    $passed = count(array_filter($s['rows'], function ($r) { return $r['result'] === 'passed'; }));
    $a = current_account();
    $by = $a ? mb_substr(trim($a['first_name'] . ' ' . $a['last_name']), 0, 120) : null;
    q('INSERT INTO federation_protocols (event_id, exam_date, title, people, passed, data, sent_count, first_sent_at, sent_at, sent_by) VALUES (?, ?, ?, ?, ?, ?, 1, NOW(), NOW(), ?)
       ON DUPLICATE KEY UPDATE exam_date = VALUES(exam_date), title = VALUES(title), people = VALUES(people), passed = VALUES(passed), data = VALUES(data),
                               sent_count = sent_count + 1, sent_at = NOW(), sent_by = VALUES(sent_by)',
        [(int) $event['id'], $event['starts_on'], mb_substr((string) $event['title'], 0, 190), count($s['rows']), $passed, json_encode($s, JSON_UNESCAPED_UNICODE), $by]);
}

function fed_protocol_get(int $eventId): ?array
{
    if (!fed_protocols_ready()) {
        return null;
    }
    $r = q_one('SELECT * FROM federation_protocols WHERE event_id = ?', [$eventId]);
    if (!$r) {
        return null;
    }
    $r['snap'] = json_decode((string) $r['data'], true) ?: [];
    return $r;
}

/** Išsiųsta kopija lentele - Excel failui (tokia pati forma kaip exam_protocol_table) */
function fed_protocol_table(array $s): array
{
    $out = [[t('EGZAMINO PROTOKOLAS')], [(string) ($s['org'] ?? '')],
        array_merge([t('Egzaminas') . ' ' . (($s['kyu_label'] ?? '') ?: '___') . ' KYU', t('Egzamino data ir vieta') . ': ' . (string) ($s['place'] ?? '')],
            !empty($s['time']) ? [t('Pradžios laikas') . ': ' . $s['time']] : []), []];
    $out[] = array_merge(['Nr.', t('Vardas Pavardė'), t('Gimimo data'), t('Klubas'), 'Kyu'], (array) ($s['cols'] ?? []), [t('Seminarai, stovyklos'), t('Pastabos'), t('Išlaikė / Neišlaikė')]);
    foreach ((array) ($s['rows'] ?? []) as $r) {
        $out[] = array_merge([$r['fed_no'] ?: $r['number'], $r['name'], $r['birth_date'], $r['club'], $r['kyu']], (array) $r['scores'],
            [$r['seminars'], $r['notes'], $r['result'] === 'passed' ? t('Išlaikė') : ($r['result'] === 'failed' ? t('Neišlaikė') : '')]);
    }
    $out[] = [];
    $ex = (array) ($s['examiners'] ?? []);
    foreach ($ex as $i => $x) {
        $out[] = [(count($ex) > 1 ? ($i + 1) . '. ' : '') . t('Egzaminatorius') . ': ' . $x['name'], t('Licencijos Nr.') . ': ' . $x['license']];
    }
    if (count($ex) > 1) {
        $out[] = [];
        $out[] = [t('Egzaminatorių balai (protokole - vidurkis)')];
        $head = ['Nr.', t('Vardas Pavardė')];
        foreach ((array) $s['cols'] as $ci => $label) {
            foreach ($ex as $i => $x) {
                $head[] = $label . ' (' . ($i + 1) . ')';
            }
        }
        $out[] = $head;
        foreach ((array) $s['rows'] as $r) {
            $line = [$r['fed_no'] ?: $r['number'], $r['name']];
            foreach ((array) $s['cols'] as $ci => $label) {
                foreach ($ex as $i => $x) {
                    $line[] = (string) ($r['by'][$i][$ci] ?? '');
                }
            }
            $out[] = $line;
        }
    }
    return $out;
}

// ---------- Keli egzaminatoriai (db/064, v2.16, Denis): kiekvienas vertina atskirai, protokole - jų balų vidurkis ----------

function exam_examiners_ready(): bool
{
    static $ok = null;
    if ($ok === null) {
        try {
            q_value('SELECT 1 FROM exam_scores LIMIT 1');
            $ok = true;
        } catch (PDOException $ex) {
            $ok = false;   // dar neimportuotas db/064
        }
    }
    return $ok;
}

/** Stulpeliai, kuriuos vertina egzaminatoriai: visi įvertinimo stulpeliai, išskyrus „Testas“ (jis - iš teorijos testo) */
function exam_score_cols(array $p): array
{
    return array_values(array_filter(exam_cols($p), function ($c) { return $c[0] !== 'test'; }));
}

/** Raktai, kurių balai saugomi kiekvienam egzaminatoriui (rodomi stulpeliai + kihon, kata, kumite) */
function exam_score_keys(array $p): array
{
    return array_values(array_unique(array_merge(['kihon', 'kata', 'kumite'], array_column(exam_score_cols($p), 0))));
}

/**
 * Protokolo egzaminatoriai [{id, sort, name, license}] eilės tvarka.
 * Pirmą kartą: protokolo egzaminatorius tampa „1“ ir esami balai - jo balais (niekas nepasikeičia).
 * Naujam protokolui (be dalyvių) - visi egzaminatoriai, kaip paskutiniame išsaugotame protokole.
 */
function exam_examiners(array $event, ?array $p = null): array
{
    if (!exam_examiners_ready() || !exam_protocol_ready()) {
        return [];
    }
    $id = (int) $event['id'];
    $list = q_all('SELECT * FROM exam_examiners WHERE event_id = ? ORDER BY sort, id', [$id]);
    if ($list) {
        return $list;
    }
    $p = $p ?? exam_protocol($event);
    $lock = 'karateka_exam_ex_' . $id;
    q_value('SELECT GET_LOCK(?, 5)', [$lock]);
    try {
        $list = q_all('SELECT * FROM exam_examiners WHERE event_id = ? ORDER BY sort, id', [$id]);
        if ($list) {
            return $list;
        }
        $rows = q_all('SELECT * FROM exam_protocol_rows WHERE event_id = ?', [$id]);
        $people = [[(string) $p['examiner_name'], (string) $p['examiner_license']]];
        if (!$rows) {
            $last = json_decode((string) site_setting('exam_protocol_defaults', '{}'), true) ?: [];
            foreach (array_slice((array) ($last['examiners'] ?? []), 1) as $x) {
                if (is_array($x) && trim((string) ($x[0] ?? '')) !== '') {
                    $people[] = [mb_substr(trim((string) $x[0]), 0, 120), mb_substr(trim((string) ($x[1] ?? '')), 0, 60)];
                }
            }
        }
        foreach ($people as $i => [$name, $lic]) {
            q('INSERT INTO exam_examiners (event_id, sort, name, license) VALUES (?, ?, ?, ?)', [$id, $i + 1, $name !== '' ? $name : null, $lic !== '' ? $lic : null]);
            if ($i === 0) {
                // esami balai - pirmojo egzaminatoriaus
                $first = (int) db()->lastInsertId();
                foreach ($rows as $r) {
                    foreach (exam_score_keys($p) as $k) {
                        $v = exam_cell($r, $k);
                        if ($v !== '') {
                            q('INSERT IGNORE INTO exam_scores (row_id, examiner_id, col, value) VALUES (?, ?, ?, ?)', [(int) $r['id'], $first, $k, mb_substr($v, 0, 20)]);
                        }
                    }
                }
            }
        }
    } finally {
        q_value('SELECT RELEASE_LOCK(?)', [$lock]);
    }
    return q_all('SELECT * FROM exam_examiners WHERE event_id = ? ORDER BY sort, id', [$id]);
}

/** Naujam dalyviui - pradiniai balai kiekvienam egzaminatoriui (#166: kihon, kata, kumite po 6.4) */
function exam_scores_seed(int $rowId, array $examiners): void
{
    if (!$examiners) {
        return;
    }
    $r = q_one('SELECT * FROM exam_protocol_rows WHERE id = ?', [$rowId]);
    foreach ($examiners as $x) {
        foreach (['kihon', 'kata', 'kumite'] as $k) {
            if ($r && (string) $r[$k] !== '') {
                q('INSERT IGNORE INTO exam_scores (row_id, examiner_id, col, value) VALUES (?, ?, ?, ?)', [$rowId, (int) $x['id'], $k, (string) $r[$k]]);
            }
        }
    }
}

/**
 * Dalyviai, kurie neturi nė vieno egzaminatoriaus balo (įrašyti ne per exam_protocol_add, pvz. senesnės versijos ar importo),
 * gauna savo protokolo balus kaip pirmojo egzaminatoriaus balus - kitaip egzaminatoriaus vaizde jų langeliai būtų tušti.
 */
function exam_scores_fill(array $event, array $examiners, array $p): void
{
    if (!$examiners) {
        return;
    }
    $first = (int) $examiners[0]['id'];
    $rows = q_all('SELECT r.* FROM exam_protocol_rows r WHERE r.event_id = ? AND NOT EXISTS
                   (SELECT 1 FROM exam_scores s JOIN exam_examiners x ON x.id = s.examiner_id WHERE s.row_id = r.id AND x.event_id = r.event_id)', [(int) $event['id']]);
    foreach ($rows as $r) {
        foreach (exam_score_keys($p) as $k) {
            $v = exam_cell($r, $k);
            if ($v !== '') {
                q('INSERT IGNORE INTO exam_scores (row_id, examiner_id, col, value) VALUES (?, ?, ?, ?)', [(int) $r['id'], $first, $k, mb_substr($v, 0, 20)]);
            }
        }
    }
}

/** Naujas egzaminatorius: visiems dalyviams - pradiniai balai (#166), vidurkis perskaičiuojamas */
function exam_examiner_add(array $event, string $name, string $license): int
{
    $p = exam_protocol($event);
    exam_examiners($event, $p);
    $sort = 1 + (int) q_value('SELECT COALESCE(MAX(sort), 0) FROM exam_examiners WHERE event_id = ?', [(int) $event['id']]);
    q('INSERT INTO exam_examiners (event_id, sort, name, license) VALUES (?, ?, ?, ?)',
        [(int) $event['id'], $sort, mb_substr(trim($name), 0, 120) ?: null, mb_substr(trim($license), 0, 60) ?: null]);
    $xid = (int) db()->lastInsertId();
    $keys = array_intersect(['kihon', 'kata', 'kumite'], array_column(exam_score_cols($p), 0));
    foreach (q_all('SELECT * FROM exam_protocol_rows WHERE event_id = ?', [(int) $event['id']]) as $r) {
        foreach ($keys as $k) {
            q('INSERT IGNORE INTO exam_scores (row_id, examiner_id, col, value) VALUES (?, ?, ?, ?)', [(int) $r['id'], $xid, $k, EXAM_SCORE_START]);
        }
        exam_avg_update((int) $r['id'], $p);
    }
    return $xid;
}

/** Išimti egzaminatorių kartu su jo balais (pirmojo - ne); vidurkis perskaičiuojamas */
function exam_examiner_remove(array $event, int $examinerId): bool
{
    $list = exam_examiners($event);
    if (count($list) < 2 || (int) $list[0]['id'] === $examinerId || !in_array($examinerId, array_map('intval', array_column($list, 'id')), true)) {
        return false;
    }
    q('DELETE FROM exam_examiners WHERE id = ? AND event_id = ?', [$examinerId, (int) $event['id']]);
    $p = exam_protocol($event);
    foreach (q_all('SELECT id FROM exam_protocol_rows WHERE event_id = ?', [(int) $event['id']]) as $r) {
        exam_avg_update((int) $r['id'], $p);
    }
    return true;
}

/** Protokolo egzaminatoriai iš kito protokolo (tos pačios dienos „+ Protokolas šiai datai“) */
function exam_examiners_copy(array $from, array $to): void
{
    $src = exam_examiners($from);
    if (!$src || !exam_examiners_ready()) {
        return;
    }
    exam_protocol($to);
    if (q_value('SELECT 1 FROM exam_examiners WHERE event_id = ? LIMIT 1', [(int) $to['id']])) {
        return;
    }
    foreach ($src as $i => $x) {
        q('INSERT INTO exam_examiners (event_id, sort, name, license) VALUES (?, ?, ?, ?)', [(int) $to['id'], $i + 1, $x['name'], $x['license']]);
    }
    q('UPDATE exam_protocols SET examiner_name = ?, examiner_license = ? WHERE event_id = ?', [$src[0]['name'], $src[0]['license'], (int) $to['id']]);
}

/** Visi protokolo balai: [row_id => [examiner_id => [stulpelis => balas]]] */
function exam_scores_for_event(int $eventId): array
{
    if (!exam_examiners_ready()) {
        return [];
    }
    $out = [];
    foreach (q_all('SELECT s.row_id, s.examiner_id, s.col, s.value FROM exam_scores s JOIN exam_examiners x ON x.id = s.examiner_id WHERE x.event_id = ?', [$eventId]) as $s) {
        $out[(int) $s['row_id']][(int) $s['examiner_id']][$s['col']] = (string) $s['value'];
    }
    return $out;
}

/** Vidurkis: 2 skaičiai po kablelio, be nereikalingų nulių (6.45, 6.4, 7) */
function exam_avg_fmt(float $v): string
{
    return rtrim(rtrim(number_format(round($v, 2), 2, '.', ''), '0'), '.');
}

/** Vieno egzaminatoriaus balas; tuščias - išimamas iš vidurkio */
function exam_score_set(int $rowId, int $examinerId, string $col, ?string $value): void
{
    if ($value === null || $value === '') {
        q('DELETE FROM exam_scores WHERE row_id = ? AND examiner_id = ? AND col = ?', [$rowId, $examinerId, $col]);
    } else {
        q('INSERT INTO exam_scores (row_id, examiner_id, col, value) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)',
            [$rowId, $examinerId, $col, mb_substr($value, 0, 20)]);
    }
}

/**
 * Perskaičiuoja dalyvio balus protokole: kiekvienam stulpeliui - egzaminatorių balų vidurkis (tušti neįskaičiuojami).
 * Ne skaičius (pvz. „neatliko“) - rodomas, jei jis vienintelis. Grąžina [stulpelis => reikšmė protokole].
 */
function exam_avg_update(int $rowId, array $p): array
{
    $row = q_one('SELECT * FROM exam_protocol_rows WHERE id = ?', [$rowId]);
    if (!$row) {
        return [];
    }
    $vals = [];
    foreach (q_all('SELECT s.col, s.value FROM exam_scores s JOIN exam_examiners x ON x.id = s.examiner_id WHERE s.row_id = ? AND x.event_id = ? ORDER BY x.sort, x.id',
        [$rowId, (int) $row['event_id']]) as $s) {
        $vals[$s['col']][] = (string) $s['value'];
    }
    $out = [];
    $extra = json_decode((string) ($row['extra'] ?? ''), true);
    $extra = is_array($extra) ? $extra : [];
    foreach (exam_score_keys($p) as $k) {
        $list = array_values(array_filter($vals[$k] ?? [], 'strlen'));
        $nums = array_map(function ($v) { return (float) str_replace(',', '.', $v); }, array_filter($list, function ($v) { return is_numeric(str_replace(',', '.', $v)); }));
        $v = $nums ? exam_avg_fmt(array_sum($nums) / count($nums)) : ($list ? mb_substr($list[0], 0, 60) : null);
        $out[$k] = (string) $v;
        if (in_array($k, EXAM_BUILTIN_COLS, true)) {
            q("UPDATE exam_protocol_rows SET $k = ? WHERE id = ?", [$v, $rowId]);
        } elseif ($v === null) {
            unset($extra[$k]);
        } else {
            $extra[$k] = $v;
        }
    }
    q('UPDATE exam_protocol_rows SET extra = ? WHERE id = ?', [$extra ? json_encode($extra, JSON_UNESCAPED_UNICODE) : null, $rowId]);
    return $out;
}

