<?php
// Žaidėjo Dojo ir svetainės vietos. Inventoriaus raktai išlieka tie patys.
const SPIRIT_ROOMS = [
    'sakura' => ['01-Spring-Tide', 'Pavasario potvynis'],
    'nature' => ['02-Firefly-Grove', 'Jonvabalių giraitė'],
    'mountains' => ['03-Above-the-Sky', 'Virš debesų'],
    'aurora' => ['04-Aurora-Observatory', 'Pašvaistės observatorija'],
    'autumn' => ['05-Maple-Bathhouse', 'Klevų pirtis'],
    'sea' => ['06-Pearl-Palace', 'Perlų rūmai'],
    'dunes' => ['07-Amber-Mesa', 'Gintarinė plynaukštė'],
    'space' => ['08-Moon-Dojo', 'Mėnulio dojo'],
    'light' => ['09-Jade-Falls', 'Nefrito kriokliai'],
    'dojo' => ['10-Wisteria-Rooftops', 'Visterijų stogai'],
];
const SPIRIT_IDS = [
    'stone'=>'K01', 'icepanda'=>'K02', 'bison'=>'K04', 'hedgehog'=>'K05',
    'moth'=>'K06', 'kangaroo'=>'K07', 'toad'=>'K08', 'weasel'=>'K09', 'icedragon'=>'K11', 'scat'=>'K12',
    'kitsune'=>'K13', 'ghost'=>'S04', 'turtle'=>'S03', 'frog'=>'K16', 'deer'=>'K17', 'crane'=>'K18',
    'oni'=>'K19', 'phoenix'=>'K21', 'baku'=>'K22', 'tree'=>'K23', 'swolf'=>'K24',
    'shark'=>'K25', 'moonwolf'=>'K26', 'wdragon'=>'K27', 'ram'=>'K28',
    'medusa'=>'K31', 'lava'=>'K32', 'gorilla'=>'K34', 'quetzal'=>'S02', 'narwhal'=>'S06', 'manta'=>'K37',
];
const SPIRIT_APPROVED = ['S03','K26','K21','K32','K11','K25','K09','K18','K23','K06','K01','K02','K05','K19','K22','K24','K27','K28','S06',
    'K34','K04','S02','S04','K31','K13','K37','K12','K17','K07'];
// Same combat trait while an archived fighter is out of rotation. No saved choice is rewritten.
const SPIRIT_RETIRED = ['octo'=>'icepanda','swolf-white'=>'hedgehog','kitsune9'=>'phoenix','gdragon'=>'shark'];
const SPIRIT_REVIEW = 'spirits29';

function game_spirits(): bool
{
    if (!function_exists('config')) {
        return false;
    }
    $env = config('env');
    $preview = $env === 'test' || ($env === 'local' && !empty($_SESSION['preview_spirits']));
    return $preview && site_setting('game_style', 'tusas') !== 'pikseliai';
}

function spirit_theme(string $key): string
{
    if (isset(SPIRIT_ROOMS[$key])) {
        return $key;
    }
    return ['dark' => 'space', 'volcano' => 'autumn', 'winter' => 'mountains'][$key] ?? 'sakura';
}

function spirit_window(array &$cfg): void
{
    $base = url('img/zaidimas/spirits/r27/');
    $art = url('img/zaidimas/spirits/r29/');
    $cfg['spirits'] = ['base' => $base, 'art' => $art, 'panorama' => url('img/zaidimas/spirits/r30/'), 'ids' => SPIRIT_IDS, 'rooms' => []];
    $cfg['catalog']['places225'] = [];
    foreach (SPIRIT_ROOMS as $k => [$file, $name]) {
        $cfg['spirits']['rooms'][$k] = $file;
        $cfg['catalog']['places225'][] = [$k, $k, t($name), '', $art . 'rooms/' . $file . '.png'];
    }
    $cfg['gt']['book']['places'] = count(SPIRIT_ROOMS);
    $cfg['gt']['book']['pets'] = count(GT_PETS);
    $cfg['gt']['book']['chars'] = count(SPIRIT_IDS);
    $cfg['anim'] = $cfg['admin'] ? array_keys(array_intersect(SPIRIT_IDS, SPIRIT_APPROVED)) : null;
}
