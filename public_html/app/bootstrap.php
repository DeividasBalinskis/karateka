<?php
// Įtraukiama kiekvieno narių sistemos puslapio pradžioje:
//   require __DIR__ . '/app/bootstrap.php';
declare(strict_types=1);

define('APP_DIR', __DIR__);
define('PUBLIC_DIR', dirname(__DIR__));

$GLOBALS['config'] = require PUBLIC_DIR . '/config.php';

date_default_timezone_set('Europe/Vilnius');
mb_internal_encoding('UTF-8');

require APP_DIR . '/helpers.php';
require APP_DIR . '/icons.php';
require APP_DIR . '/i18n.php';
require APP_DIR . '/translations.php';

// Klaida vietoj tuščio puslapio. Dažniausia - neimportuotas DB atnaujinimas (trūksta lentelės ar stulpelio).
set_exception_handler(function (Throwable $ex) {
    error_log((string) $ex);
    if (!headers_sent()) {
        http_response_code(500);
        header('Content-Type: text/html; charset=utf-8');
    }
    $live = config('env') === 'live';
    $missing = $ex instanceof PDOException && in_array((string) $ex->getCode(), ['42S02', '42S22'], true);
    echo '<!DOCTYPE html><html lang="lt"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Klaida</title></head>'
        . '<body style="font-family:system-ui,sans-serif;max-width:640px;margin:60px auto;padding:0 20px;line-height:1.55;color:#17140F;background:#F7F4EC">';
    if ($missing && !$live) {
        echo '<h1>Duomenų bazė neatnaujinta</h1><p>Svetainės failai naujesni nei duomenų bazė. Importuokite trūkstamus <code>db/0xx</code> failus '
            . '(kuriuos - parašyta <code>docs/pakeitimai.md</code>), o kompiuteryje paleiskite <code>tools/lokali-svetaine.ps1</code>.</p>';
    } else {
        echo '<h1>Įvyko klaida</h1><p>' . ($missing ? 'Svetainė šiuo metu atnaujinama - užsukite po kelių minučių.' : 'Bandykite dar kartą. Jei kartojasi - parašykite info@karateka.lt.') . '</p>';
    }
    if (!$live) {
        echo '<p style="font-family:monospace;font-size:13px;color:#6B6458;word-break:break-word">' . htmlspecialchars($ex->getMessage(), ENT_QUOTES, 'UTF-8') . '</p>';
    }
    echo '<p><a href="javascript:history.back()">← Atgal</a></p></body></html>';
});

if (config('env') !== 'local') {
    ini_set('display_errors', '0');
    ini_set('log_errors', '1');
}

require APP_DIR . '/db.php';
require APP_DIR . '/csrf.php';
require APP_DIR . '/mail.php';
require APP_DIR . '/tokens.php';
require APP_DIR . '/links.php';
require_once APP_DIR . '/auth.php';   // require_once: LTKF puslapiai jį įkelia patys (ltkf/inc/pagalbines.php)
require APP_DIR . '/two_factor.php';
require APP_DIR . '/device_codes.php';
require APP_DIR . '/data.php';
require APP_DIR . '/points.php';
require APP_DIR . '/public_site.php';
require APP_DIR . '/cancellations.php';
require APP_DIR . '/belts.php';
require APP_DIR . '/varzybos.php';
require APP_DIR . '/participants.php';
require APP_DIR . '/exams.php';
require APP_DIR . '/exam_protocol.php';
require APP_DIR . '/exam_signup.php';
require APP_DIR . '/justifications.php';
require APP_DIR . '/shop.php';
require APP_DIR . '/invoices.php';
require APP_DIR . '/billing.php';
require APP_DIR . '/xlsx.php';
require APP_DIR . '/themes.php';
require APP_DIR . '/tl.php';
require APP_DIR . '/sms.php';
require APP_DIR . '/lessons.php';
require APP_DIR . '/test_data.php';
require APP_DIR . '/test_people.php';
require APP_DIR . '/pickers.php';
require APP_DIR . '/mail_templates.php';
require APP_DIR . '/mail_outbox.php';
require APP_DIR . '/messages.php';
require APP_DIR . '/home.php';
require APP_DIR . '/notifications.php';
require APP_DIR . '/xp.php';
require APP_DIR . '/chat.php';
require APP_DIR . '/feedback.php';
require APP_DIR . '/review.php';
require APP_DIR . '/tournaments.php';
require APP_DIR . '/member_profile.php';
require APP_DIR . '/cleanup.php';
require APP_DIR . '/data_care.php';
require APP_DIR . '/settings.php';
require APP_DIR . '/backup.php';
require APP_DIR . '/db_update.php';
require APP_DIR . '/layout.php';
require APP_DIR . '/budo_host.php';

// HTTPS
if (config('force_https') && !is_https()) {
    header('Location: https://' . $_SERVER['HTTP_HOST'] . $_SERVER['REQUEST_URI'], true, 301);
    exit;
}

header('X-Frame-Options: SAMEORIGIN');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
if (config('force_https')) {
    header('Strict-Transport-Security: max-age=31536000');
}

budo_route();   // Budo savo adresu: puslapis atidaromas ten, kur jo vieta

// Sesija
ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');
ini_set('session.gc_maxlifetime', (string) (60 * 60 * 24 * 14));
$cookieDomain = shared_cookie_domain();   // bendras prisijungimas su Budo adresu; testo slapukas kitu vardu, kad nesimaišytų su gyva svetaine
session_name($cookieDomain !== '' && config('env') !== 'live' ? 'karateka_test_sid' : 'karateka_sid');
session_set_cookie_params([
    'lifetime' => 60 * 60 * 24 * 14,
    'path'     => (config('base_path') ?: '') . '/',
    'domain'   => $cookieDomain,
    'secure'   => (bool) config('force_https'),
    'httponly' => true,
    'samesite' => 'Lax',
]);
session_start();
session_bind();

maybe_run_cleanup();
maybe_run_backup();
// v1.93: nauja versija įkelta, o duomenų bazė dar sena - administratoriui atidarius bet kurį puslapį atnaujinama pati
if (($autoAdm = current_account()) && can('backups', $autoAdm)) {
    db_auto_update();
}
