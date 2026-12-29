<?php
require dirname(__DIR__) . '/app/bootstrap.php';
require_once APP_DIR . '/game.php';
require_once APP_DIR . '/game_studio.php';
header('Cache-Control: private, no-store');
header('X-Robots-Tag: noindex, nofollow');
if (!club_ideas_environment()) { http_response_code(404); exit; }
$me = require_can('design');
if (!game_allowed($me) || !can('dojo_admin') || !game_spirits()) { forbidden(); }
if (!review_ready()) { http_response_code(503); exit; }
$aid = (int)$me['id'];
if (is_post()) {
    if (!csrf_ok()) { http_response_code(403); exit; }
    studio_save($aid);
}

$cfg = ['admin'=>true];
spirit_window($cfg);
$names = game_ink_live();
$layouts = [
    'dock'=>t('Centre'), 'rail'=>t('Įrankiai šone'), 'split'=>t('Du kampai'),
    'stack'=>t('Dvi eilės'), 'reverse'=>t('Veiksmai kairėje'), 'classic'=>t('Ankstesnis meniu'),
];
$data = [
    'csrf'=>csrf_token(), 'fields'=>studio_fields(), 'drafts'=>(object)studio_drafts($aid),
    'texts'=>['play'=>t('Leisti'), 'pause'=>t('Pristabdyti'), 'new'=>t('Naujas derinys'),
        'dirty'=>t('Yra neišsaugotų pakeitimų'), 'saving'=>t('Saugoma…'), 'saved'=>t('Išsaugota'),
        'conflict'=>t('Kitur išsaugota naujesnė versija. Atsisiųsk savo kopiją ir atnaujink puslapį.'),
        'failed'=>t('Nepavyko išsaugoti. Bandyk dar kartą arba atsisiųsk kopiją.'),
        'load'=>t('Nepavyko įkelti piešinio. Bandyk dar kartą.'),
        'leave'=>t('Atmesti neišsaugotus pakeitimus?')],
];
$modes = ['idle'=>t('Ramybė'),'meditacija'=>t('Medituoti'),'miegas'=>t('Miegoti'),'punch'=>t('Smūgis'),
    'block'=>t('Blokas'),'hit'=>t('Gautas smūgis'),'treniruote'=>t('Treniruotis')];
$jsonFlags = JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_THROW_ON_ERROR;
?><!doctype html>
<html lang="<?= e(current_lang()) ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Dojo Studio · Karateka</title>
<link rel="stylesheet" href="<?= e(asset_url('assets/dojo-studio.css')) ?>">
</head>
<body id="dl">
<header><div><a href="<?= e(url('dojo.php')) ?>">‹ <?= te('Grįžti į Dojo') ?></a><h1>Dojo Studio</h1></div>
<label><?= te('Mano juodraščiai') ?><select id="library"><option value="">—</option></select></label>
<div class="actions"><button id="compare" aria-pressed="false"><?= te('Originalas') ?></button>
<button id="reset"><?= te('Atkurti pradinius nustatymus') ?></button></div></header>
<main>
<section class="choices">
<label><?= te('Vieta') ?><select id="room"><?php foreach (SPIRIT_ROOMS as $key=>[$file,$label]): ?>
<option value="<?= e($key) ?>"><?= e(substr($file,0,2)) ?> · <?= te($label) ?></option><?php endforeach; ?></select></label>
<label><?= te('Kovotojas') ?><select id="actor"><?php foreach (SPIRIT_IDS as $key=>$id): ?>
<option value="<?= e($key) ?>"><?= e($id) ?> · <?= te($names[$key]) ?></option><?php endforeach; ?></select></label>
<label><?= te('Gyvūnėlis') ?><select id="pet"><option value="none"><?= te('Be gyvūnėlio') ?></option>
<?php foreach (GT_PETS as $key=>$_): ?><option value="<?= e($key) ?>"><?= te(GAME_PETS[$key][0]) ?></option><?php endforeach; ?></select></label>
<label><?= te('Vaizdas') ?><select id="camera"><option value="1"><?= te('Visa scena') ?></option><option value="2">2×</option><option value="3">3×</option></select></label>
</section>
<div class="workbench">
<section class="viewer">
<div id="stage"><canvas id="screen" width="1200" height="400" aria-label="<?= te('Kovotojo peržiūra') ?>"></canvas>
<span id="loading" role="status">…</span></div>
<div class="playback"><button id="play">Ⅱ</button><button id="prev" aria-label="<?= te('Ankstesnis kadras') ?>">‹</button>
<input id="frame" type="range" min="0" max="27" value="0" aria-label="<?= te('Kadras') ?>">
<button id="next" aria-label="<?= te('Kitas kadras') ?>">›</button><output id="count"></output>
<button id="slow" aria-pressed="false">¼×</button></div>
<nav id="modes"><?php foreach ($modes as $k=>$label): ?><button data-mode="<?= e($k) ?>" aria-pressed="<?= $k === 'idle' ? 'true' : 'false' ?>"><?= e($label) ?></button><?php endforeach; ?></nav>
<article class="layouts"><h2><?= te('Dojo meniu') ?></h2>
<p><?= te('Pasirink išdėstymą ir išbandyk jį savo Dojo. Kiti žaidėjai pakeitimų nematys.') ?></p>
<nav id="layouts"><?php foreach ($layouts as $id=>$name): ?>
<button data-layout="<?= e($id) ?>" aria-pressed="false"><span aria-hidden="true"><i></i><i></i><i></i><i></i></span><?= e($name) ?></button>
<?php endforeach; ?></nav>
<a id="try" href="<?= e(url('dojo.php')) ?>" target="_blank" rel="noopener"><?= te('Išbandyti Dojo') ?> ↗</a></article>
</section>
<section class="adjust">
<div id="tabs"><?php foreach ($data['fields'] as $i=>[$label]): ?><button data-group="<?= $i ?>" aria-pressed="<?= !$i ? 'true' : 'false' ?>"><?= e($label) ?></button><?php endforeach; ?></div>
<div id="fields"></div>
<div class="note"><label for="notes"><?= te('Tavo pastaba') ?></label>
<div id="rating" role="group" aria-label="<?= te('Įvertinimas') ?>"><?php for ($i=1;$i<=5;$i++): ?><button data-rate="<?= $i ?>" aria-label="<?= $i ?>/5" aria-pressed="false">★</button><?php endfor; ?></div></div>
<textarea id="notes" rows="3" maxlength="1200"></textarea>
<p><?= te('Nustatymai ir pastaba saugomi tik tau, atskirai kiekvienam deriniui.') ?></p>
<div class="actions"><button id="save"><?= te('Išsaugoti') ?></button><span id="state" role="status"></span></div>
<div class="actions"><button id="png"><?= te('Kadras') ?> ↓ PNG</button><button id="export"><?= te('Šis derinys') ?> ↓ JSON</button><button id="all"><?= te('Visi') ?> ↓ JSON</button></div>
</section>
</div></main>
<script>window.GameArt={};window.GAME=<?= json_encode(['spirits'=>$cfg['spirits']],$jsonFlags) ?>;window.STUDIO=<?= json_encode($data,$jsonFlags) ?>;</script>
<?php foreach (['game-spirit-pets','game-spirit-weather','game-spirits','dojo-studio'] as $file): ?>
<script src="<?= e(asset_url('assets/'.$file.'.js')) ?>"></script>
<?php endforeach; ?>
</body></html>
