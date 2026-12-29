<?php
// Studio drafts are private to one administrator and separate from shared art reviews.
const STUDIO_REV = 'dojo_studio_v1';
const STUDIO_LAYOUTS = ['dock','rail','split','stack','reverse','classic'];

function studio_key(string $key): bool
{
    $parts = explode(':', $key);
    return count($parts) === 3 && isset(SPIRIT_IDS[$parts[0]], SPIRIT_ROOMS[$parts[2]])
        && ($parts[1] === 'none' || isset(GT_PETS[$parts[1]]));
}

function studio_menu_fields(): array
{
    return [
        'cell'=>[t('Langelių dydis kompiuteryje'),44,72,56],
        'opacity'=>[t('Langelių fono ryškumas (%)'),25,90,58],
        'drawer'=>[t('Inventoriaus dešinė riba (%)'),30,45,38],
    ];
}

function studio_fields(): array
{
    // One source of truth for the UI, the reset values and the server validator.
    return [
        [t('Scena'), [
            'size'=>[t('Kovotojo dydis'),70,130,100], 'friend'=>[t('Gyvūnėlio dydis'),65,155,100],
            'space'=>[t('Atstumas iki gyvūnėlio'),-18,44,0], 'speed'=>[t('Greitis (%)'),10,170,100],
        ]],
        [t('Meniu'), studio_menu_fields()],
        [t('Sklandymas'), [
            'lift'=>[t('Pakilimo aukštis'),0,9,4,.25], 'gap'=>[t('Atstumas tarp rankų'),-7,8,0,.5],
            'arms'=>[t('Rankų aukštis'),-10,10,0,.5], 'offset'=>[t('Uodegos poslinkis'),-13,14,0],
        ]],
        [t('Rankos'), [
            'paw'=>[t('Plaštakų dydis'),75,130,100], 'right'=>[t('Dešinės rankos mostas'),0,6,2.5,.1],
            'left'=>[t('Kairės rankos mostas'),0,6,2.3,.1], 'delay'=>[t('Rankų vėlavimas (°)'),0,180,48],
            'lead'=>[t('Kairės rankos vėlavimas (°)'),0,150,36],
        ]],
        [t('Sparnai'), [
            'wingGap'=>[t('Atstumas tarp sparnų'),-6,9,0,.5], 'wingSize'=>[t('Sparnų dydis'),75,122,100],
            'raise'=>[t('Sparnų aukštis'),-9,9,0,.5], 'angle'=>[t('Sparnų kampas (°)'),0,24,6],
            'wingLag'=>[t('Sparnų vėlavimas (°)'),0,180,12],
        ]],
    ];
}

function studio_validate($input): ?array
{
    if (!is_array($input) || count($input) !== 7
        || !in_array($input['mode'] ?? null, ['idle','meditacija','miegas','treniruote','punch','block','hit'],true)
        || !is_int($input['elapsed'] ?? null) || $input['elapsed'] < 0 || $input['elapsed'] > 8640000000
        || ($input['frame'] ?? null) !== 1 + intdiv($input['elapsed'], 100) % ($input['mode'] === 'treniruote' ? 88 : 28)
        || !is_array($input['settings'] ?? null)
        || !in_array($input['layout'] ?? '', STUDIO_LAYOUTS, true)
        || !is_int($input['rating'] ?? null) || $input['rating'] < 0 || $input['rating'] > 5) { return null; }
    $note = design_note_clean($input['notes'] ?? null);
    if ($note === null || mb_strlen($note) > 1200) { return null; }
    $settings = [];
    foreach (studio_fields() as [, $fields]) {
        foreach ($fields as $id => $field) {
            $v = $input['settings'][$id] ?? null;
            if (!(is_int($v) || is_float($v)) || !is_finite($v) || $v < $field[1] || $v > $field[2]) { return null; }
            $ticks = ($v - $field[1]) / ($field[4] ?? 1);
            if (abs($ticks - round($ticks)) > 1e-6) { return null; }
            $settings[$id] = $v;
        }
    }
    if (count($input['settings']) !== count($settings)) { return null; }
    return ['settings'=>$settings, 'notes'=>$note, 'layout'=>$input['layout'], 'rating'=>$input['rating'], 'mode'=>$input['mode'], 'frame'=>$input['frame'], 'elapsed'=>$input['elapsed']];
}

function studio_drafts(int $aid): array
{
    $drafts = [];
    foreach (q_all('SELECT change_id,comment FROM review_marks WHERE rev=? AND account_id=? ORDER BY updated_at DESC,id DESC', [STUDIO_REV,$aid]) as $r) {
        $key = $r['change_id'];
        if (!studio_key($key)) { continue; }
        $row = json_decode((string)$r['comment'], true);
        if (!is_array($row)) { continue; }
        $revision = $row['revision'] ?? 0;
        unset($row['revision']);
        $d = studio_validate($row);
        if ($d) { $drafts[$key] = $d + ['revision'=>(int)$revision]; }
    }
    return $drafts;
}

function studio_save(int $aid): void
{
    header('Content-Type: application/json; charset=utf-8');
    $key = post('key');
    $raw = post('draft');
    $base = post('revision');
    $draft = strlen($raw) < 12000 ? studio_validate(json_decode($raw, true, 6)) : null;
    if (!studio_key($key) || !$draft || !ctype_digit($base) || strlen($base) > 10) { http_response_code(422); exit; }
    $args = [STUDIO_REV, $key, $aid];
    $old = q_one('SELECT comment FROM review_marks WHERE rev=? AND change_id=? AND account_id=?', $args);
    $prev = $old ? json_decode($old['comment'],true) : [];
    if ((int)$base !== ($prev['revision'] ?? 0)) { http_response_code(409); exit; }
    $draft['revision'] = (int)$base + 1;
    $json = json_encode($draft, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    if ($old) {
        $stmt = q('UPDATE review_marks SET comment=?,updated_at=NOW() WHERE rev=? AND change_id=? AND account_id=? AND BINARY comment=?',
            array_merge([$json], $args, [$old['comment']]));
        if (!$stmt->rowCount()) { http_response_code(409); exit; }
    } else {
        try {
            q('INSERT INTO review_marks(rev,change_id,account_id,comment) VALUES(?,?,?,?)', array_merge($args,[$json]));
        } catch (PDOException $e) {
            if (($e->errorInfo[1] ?? 0) !== 1062) { throw $e; }
            http_response_code(409); exit;
        }
    }
    echo $json;
    exit;
}
