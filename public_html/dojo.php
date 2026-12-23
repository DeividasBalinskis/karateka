<?php
// „Dojo“ - vaikų žaidimas: įprastas svetainės puslapis su tuo pačiu meniu, o po antrašte - scena su kovotoju ir gyvūnėliu,
// inventorius ir trys žaidimai: karate kova, „Keturi iš eilės“, kortų dvikova. Pikselių stiliuje - senasis puslapis (game_dojo_html).
// ?h=ID - kurio herojaus pasaulis (tėvams - vaikų, treneriui - savo ir vaikų).
require __DIR__ . '/app/bootstrap.php';
require_once APP_DIR . '/game_ui.php';

$a = require_login();
if (!is_active_account($a) || !game_allowed($a)) {
    redirect('paskyra.php');
}
account_self_name_sync($a);   // #158: paskyros vardas - ir nariui, ir personažui
$mine = game_my_heroes($a);
$hero = $mine[0];
foreach ($mine as $h) {
    if ((int) $h['id'] === (int) get('h')) {
        $hero = $h;
    }
}

if (game_style() === 'tusas') {   // tušo stilius: žaidimai tame pačiame puslapyje (?m=ID - žaidimas, ?z=kova|keturi|kortos - pasirinkti priešininką)
    $open = [];
    if ((int) get('m')) {
        require_once APP_DIR . '/game_fight.php';
        $m = fight_match((int) get('m'));
        foreach ($mine as $h) {
            if ($m && fight_side_of($m, (int) $h['id'])) {
                $hero = $h;
                $open = ['match' => (int) $m['id']];
            }
        }
    } elseif (in_array(get('z'), ['kova', 'keturi', 'kortos'], true)) {
        $open = ['open' => 'play', 'game' => get('z')];
    } elseif (in_array(get('skiltis'), ['play','xp','top'], true)) {
        $open = ['open' => get('skiltis')];
    }
    page_start(t('Dojo'), ['noindex' => true, 'app' => true, 'native' => true, 'section' => 'zaidimas', 'body' => 'dl-page']);
    echo game_window_html($hero, $mine, $open);
    page_end();
    exit;
}

page_start(t('Dojo'), ['noindex' => true, 'section' => 'zaidimas', 'body' => game_body_class(true)]);
?>
<div class="game-page">
  <?= game_dojo_html($hero, $mine) ?>
</div>
<?php page_end();
