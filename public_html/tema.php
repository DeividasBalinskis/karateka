<?php
// Temos keitimas (assets/theme-pick.js): tema išsaugoma paskyrai; sekretoriato ir bandymo nuorodos (be paskyros) - tik savo naršyklėje
require __DIR__ . '/app/bootstrap.php';
header('Content-Type: application/json; charset=utf-8');
if (!is_post()) {
    http_response_code(405);
    exit(json_encode(['ok' => false]));
}
csrf_check();
if (post('action') === 'like') {   // v1.95: „👍 Patinka“ temai ar šriftui (administratoriai)
    $kind = (string) post('kind');
    $id = (string) post('id');
    if (!can('design') || !in_array($kind, ['theme', 'font'], true) || !($kind === 'theme' ? (isset(THEMES[$id]) || (game_spirits() && isset(SPIRIT_ROOMS[$id]))) : isset(FONTS[$id]))) {
        http_response_code(403);
        exit(json_encode(['ok' => false]));
    }
    design_like_set($kind, $id, (int) current_account()['id'], post('on') === '1');
    exit(json_encode(['ok' => true]));
}
if (post('action') === 'review') {   // v2.22: kovotojo, gyvūnėlio ar temos vertinimas - „Patinka“ ir pastaba (administratoriai, assets/design-notes.js)
    $deny = function (int $code, string $error = '') { http_response_code($code); exit(json_encode(['ok' => false, 'error' => $error], JSON_UNESCAPED_UNICODE)); };
    if (!can('design')) {
        $deny(403);
    }
    $kind = post('kind');
    $id = post('id');
    $note = design_note_clean($_POST['note'] ?? null);
    $allowed = design_items();
    $scope = (string) post('scope');
    if ($scope !== '') {
        if ($scope !== SPIRIT_REVIEW || !game_spirits() || !club_ideas_environment()) {
            $deny(403);
        }
        $allowed = ['fighter' => SPIRIT_IDS, 'pet' => GT_PETS, 'place' => SPIRIT_ROOMS];
    }
    if ($note === null || !isset($allowed[$kind][$id]) || !review_ready()) {
        $deny(400);
    }
    if (mb_strlen($note) > DESIGN_NOTE_MAX) {   // per ilga - pasakoma, o ne tyliai nukerpama
        $deny(422, t('Pastaba per ilga: daugiausia {n} ženklų.', ['n' => DESIGN_NOTE_MAX]));
    }
    design_review_set($kind, $id, (int) current_account()['id'], $kind !== 'theme' && post('like') === '1', $note, $scope === '' ? DESIGN_REV : SPIRIT_REVIEW);
    exit(json_encode(['ok' => true]));
}
$theme = (string) post('theme');
if ((post('scope') === 'me' && game_spirits()) ? !isset(SPIRIT_ROOMS[$theme]) : !isset(THEMES[$theme])) {
    http_response_code(400);
    exit(json_encode(['ok' => false, 'error' => 'Tokios temos nėra.']));
}
if (post('scope') === 'me' || post('scope') === 'budo') {
    // Savo tema - išsaugoma paskyrai ir galioja visur: karateka.lt, Valdyme, Dojo, Budo. Pažymėjus varnelę - ir numatytoji
    // visiems lankytojams (karateka.lt - administratorius, viešiems Budo puslapiams - kas veda varžybas)
    $a = current_account();
    if (!$a) {
        http_response_code(401);   // baigėsi prisijungimas - parodoma, kad neišsaugota
        exit(json_encode(['ok' => false]));
    }
    try {
        q('UPDATE accounts SET theme = ? WHERE id = ?', [$theme, (int) $a['id']]);
    } catch (PDOException $ex) {
        // dar neimportuotas db/037
    }
    if (post('all') === '1' && post('scope') === 'me' && can('design')) {
        set_site_setting('site_theme', $theme);
    }
    if (post('all') === '1' && post('scope') === 'budo' && can('budo')) {
        varz_ui_save(['theme' => $theme]);
    }
} elseif (post('scope') === 'site') {
    if (!can('design')) {
        http_response_code(403);
        exit(json_encode(['ok' => false, 'error' => t('Temą keičia administratorius.')]));
    }
    set_site_setting('site_theme', $theme);
} else {
    if (!can('budo')) {
        exit(json_encode(['ok' => true, 'local' => true]));   // bandantysis - tik savo lange
    }
    varz_ui_save(['theme' => $theme]);
}
exit(json_encode(['ok' => true]));
