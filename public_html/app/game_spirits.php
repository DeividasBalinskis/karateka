<?php
// Žaidėjo Dojo ir svetainės vietos. Inventoriaus raktai išlieka tie patys.
const SPIRIT_SCENES = 'img/zaidimas/spirits/r50/';
const SPIRIT_ROOMS = [
    'sakura' => ['01-Cherry-Basin', 'Vyšnių slėnis'],
    'mountains' => ['03-High-Pass', 'Kalnų perėja'],
    'autumn' => ['05-Golden-Bell', 'Aukso varpas'],
    'sea' => ['06-Pearl-Stairs', 'Perlų laiptai'],
    'dojo' => ['10-Indigo-Keep', 'Indigo tvirtovė'],
    'lighthouse' => ['11-Lighthouse-Sound', 'Švyturio sąsiauris', 'sea', 'Švyturio stiklas'],
    'mist' => ['12-Mist-Terraces', 'Miglos terasos', 'nature', 'Orchidėjos žiedas'],
    'sundial' => ['13-Sun-Dial', 'Saulės laikrodis', 'dunes', 'Žalvario žiedas'],
    'starwell' => ['14-Starwell', 'Žvaigždžių šulinys', 'space', 'Ametisto šukė'],
    'maple' => ['15-Maple-Steam', 'Klevų versmės', 'autumn', 'Gintarinis klevas'],
    'thyme' => ['16-Thyme-Valley', 'Čiobrelių slėnis', 'light', 'Čiobrelių šakelė'],
    'northern' => ['17-Northern-Crossing', 'Šiaurės perėja', 'aurora', 'Ledo žvaigždė'],
    'raingate' => ['18-Rain-Gate', 'Lietaus vartai', 'nature', 'Bambuko žiedas'],
    'spore' => ['19-Spore-Light', 'Švytinti giria', 'space', 'Švytinti spora'],
    'cinder' => ['20-Cinder-Coast', 'Žarijų krantas', 'dark', 'Lavos akmenėlis'],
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
    // Older choices and match snapshots keep their original keys in storage.
    return ['dark' => 'dojo', 'space' => 'dojo', 'aurora' => 'mountains', 'dunes' => 'sea',
        'volcano' => 'autumn', 'winter' => 'mountains'][$key] ?? 'sakura';
}

function spirit_window(array &$cfg): void
{
    $base = url('img/zaidimas/spirits/r27/');
    $art = url(SPIRIT_SCENES);
    $cfg['spirits'] = ['base' => $base, 'art' => $art, 'ids' => SPIRIT_IDS, 'rooms' => []];
    $cfg['catalog']['places225'] = [];
    $cfg['gt']['places'] = [];
    foreach (SPIRIT_ROOMS as $k => [$file, $name]) {
        $cfg['spirits']['rooms'][$k] = $file;
        $cfg['gt']['places'][$k] = [t($name), t(SPIRIT_ROOMS[$k][3] ?? GT_PLACES[$k])];
        $cfg['catalog']['places225'][] = [$k, $k, t($name), '', $art . 'rooms/' . $file . '.png', '', $art . 'thumb/' . $file . '.png'];
    }
    $cfg['gt']['book']['places'] = count(SPIRIT_ROOMS);
    $cfg['gt']['book']['pets'] = count(GT_PETS);
    $cfg['gt']['book']['chars'] = count(SPIRIT_IDS);
    $cfg['anim'] = $cfg['admin'] ? array_keys(array_intersect(SPIRIT_IDS, SPIRIT_APPROVED)) : null;
}
