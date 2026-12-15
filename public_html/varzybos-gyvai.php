<?php
// Varžybos gyvai (prieiga tik su nuorodos raktu ?k=):
//  - žiūrovams telefone: kas vyksta ant kiekvieno tatamio, kas eina toliau, kategorijų laikai, rezultatai;
//  - ?ekranas=1&tatami=N - tatamio ekranas salėje (televizorius, antras monitorius): kova, balai, laikrodis.
// Duomenys: kovos skydelis (tournament_live) ir varžybų santrauka (tournaments.results), atnaujinama kas 1-3 s (?json=1).
require __DIR__ . '/app/bootstrap.php';

$t = tournament_by_token((string) get('k'), 'share');
if (!$t) {
    link_dead((bool) get('json'));   // C3: viena „Nuoroda neveikia“ žinutė (v2.12: POST šis puslapis nebepriima)
}

if (get('json')) {
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    $r = tournament_results($t);
    // Tinklai: visa amžiaus grupė (visos jos rungtys) - kas su kuo kovoja
    if (get('group') !== '') {
        $list = [];
        foreach ((array) ($r['categories'] ?? []) as $c) {
            if (!empty($c['count']) && (string) ($c['group'] ?? '') === (string) get('group') && isset($r['brackets'][(string) $c['id']])) {
                $list[] = $r['brackets'][(string) $c['id']] + ['tatami' => (string) ($c['tatami'] ?? '')];
            }
        }
        exit(json_encode(['ok' => true, 'cats' => $list], JSON_UNESCAPED_UNICODE));
    }
    // Paieška „Rask save“: kuriose grupėse dalyvis, ant kurio tatamio ir kada grupė prasideda
    if (get('find') !== '') {
        $fold = function (string $x): string {
            $x = mb_strtolower($x);
            return strtr($x, ['ą' => 'a', 'č' => 'c', 'ę' => 'e', 'ė' => 'e', 'į' => 'i', 'š' => 's', 'ų' => 'u', 'ū' => 'u', 'ž' => 'z']);
        };
        $q = $fold(trim((string) get('find')));
        $where = [];
        foreach ((array) ($r['areas'] ?? []) as $a) {
            foreach ((array) ($a['cats'] ?? []) as $c) {
                $where[(string) ($c['id'] ?? '')] = ['area' => (string) ($a['name'] ?? ''), 'start' => (string) ($c['start'] ?? '')];
            }
        }
        $found = [];
        // „Rask save“ ir pagal pavardę (sprendimas 2026-11-20): pilnas vardas iš varžybų būsenos → kaip jis rodomas viešai („Jonas P.“)
        $byFull = [];
        if (mb_strlen($q) >= 2) {
            foreach ((array) (tournament_state($t)['people'] ?? []) as $p) {
                $full = trim((string) ($p['name'] ?? ''));
                if ($full === '' || strpos($fold($full . ' ' . (string) ($p['club'] ?? '')), $q) === false) {
                    continue;
                }
                $parts = preg_split('/\s+/u', $full);
                $short = count($parts) > 1 ? $parts[0] . ' ' . mb_substr(end($parts), 0, 1) . '.' : $full;
                foreach ([$full, $short] as $shown) {
                    $byFull[$fold($shown . '|' . (string) ($p['club'] ?? ''))] = true;
                }
            }
        }
        if (mb_strlen($q) >= 2) {
            foreach ((array) ($r['categories'] ?? []) as $c) {
                $b = $r['brackets'][(string) ($c['id'] ?? '')] ?? null;
                if (!$b) {
                    continue;
                }
                $names = [];
                foreach ((array) ($b['people'] ?? []) as $p) {
                    $names[] = [(string) ($p['n'] ?? ''), (string) ($p['c'] ?? '')];
                }
                foreach ((array) ($b['groups'] ?? []) as $g) {
                    foreach ((array) ($g['rows'] ?? []) as $p) {
                        $names[] = [(string) ($p['n'] ?? ''), (string) ($p['c'] ?? '')];
                    }
                    foreach ((array) ($g['matches'] ?? []) as $m) {
                        $names[] = [(string) ($m['a'] ?? ''), (string) ($m['ac'] ?? '')];
                        $names[] = [(string) ($m['b'] ?? ''), (string) ($m['bc'] ?? '')];
                    }
                }
                foreach ($names as [$n, $club]) {
                    if ($n === '' || $n === '…' || (strpos($fold($n . ' ' . $club), $q) === false && !isset($byFull[$fold($n . '|' . $club)]))) {
                        continue;
                    }
                    $k = $n . '|' . $club;
                    $found[$k] = $found[$k] ?? ['name' => $n, 'club' => $club, 'cats' => []];
                    $w = $where[(string) $c['id']] ?? ['area' => (string) ($c['tatami'] ?? ''), 'start' => ''];
                    $found[$k]['cats'][(string) $c['id']] = ['id' => (string) $c['id'], 'name' => (string) $c['name'], 'disc' => (string) ($c['discipline'] ?? ''),
                        'area' => $w['area'], 'start' => $w['start'], 'finished' => !empty($c['finished'])];
                }
            }
        }
        $out = array_map(function ($f) { $f['cats'] = array_values($f['cats']); return $f; }, array_slice(array_values($found), 0, 30));
        exit(json_encode(['ok' => true, 'found' => $out], JSON_UNESCAPED_UNICODE));
    }
    // v2.18 Sekami dalyviai (Denis: „randi dalyvį ir seki, kada jam startai“): kiekvienam - jo grupės, kita kova (numeris, ratas,
    // priešininkas), sužaistos kovos ir vieta. Kiek kovų liko iki jo ir „Dabar“ - telefone, iš tatamio eilės. ?follow=[["Vardas P.","Klubas"],…]
    if (get('follow') !== '') {
        $fold = function (string $x): string {
            return strtr(mb_strtolower(trim($x)), ['ą' => 'a', 'č' => 'c', 'ę' => 'e', 'ė' => 'e', 'į' => 'i', 'š' => 's', 'ų' => 'u', 'ū' => 'u', 'ž' => 'z']);
        };
        $where = [];
        foreach ((array) ($r['areas'] ?? []) as $a) {
            foreach ((array) ($a['cats'] ?? []) as $c) {
                $where[(string) ($c['id'] ?? '')] = ['area' => (string) ($a['name'] ?? ''), 'areaId' => (int) ($a['id'] ?? 0), 'start' => (string) ($c['start'] ?? '')];
            }
        }
        $want = json_decode((string) get('follow'), true);
        $out = [];
        foreach (array_slice(is_array($want) ? $want : [], 0, 40) as $w) {
            if (!is_array($w) || !isset($w[0]) || trim((string) $w[0]) === '') {
                continue;
            }
            $n = (string) $w[0];
            $club = (string) ($w[1] ?? '');
            $fn = $fold($n);
            $fc = $fold($club);
            $is = function ($x, $y) use ($fold, $fn, $fc) { return $fold((string) $x) === $fn && $fold((string) $y) === $fc; };
            $cats = [];
            foreach ((array) ($r['categories'] ?? []) as $c) {
                $b = $r['brackets'][(string) ($c['id'] ?? '')] ?? null;
                if (!$b) {
                    continue;
                }
                $in = false;
                $next = null;
                $hist = [];
                $kata = null;
                foreach ((array) ($b['people'] ?? []) as $p) {
                    $in = $in || $is($p['n'] ?? '', $p['c'] ?? '');
                }
                foreach ((array) ($b['groups'] ?? []) as $g) {
                    foreach ((array) ($g['rows'] ?? []) as $p) {
                        if ($is($p['n'] ?? '', $p['c'] ?? '')) {
                            $in = true;
                            $kata = $kata ?? ['t' => (string) ($g['t'] ?? ''), 's' => (string) ($p['s'] ?? ''), 'k' => (string) ($p['k'] ?? '')];
                        }
                    }
                    foreach ((array) ($g['matches'] ?? []) as $m) {
                        $side = $is($m['a'] ?? '', $m['ac'] ?? '') ? 'a' : ($is($m['b'] ?? '', $m['bc'] ?? '') ? 'b' : '');
                        if ($side === '') {
                            continue;
                        }
                        $in = true;
                        $o = $side === 'a' ? 'b' : 'a';
                        $opp = ['opp' => (string) ($m[$o] ?? ''), 'oppc' => (string) ($m[$o . 'c'] ?? '')];
                        if ((string) ($m['w'] ?? '') === '') {
                            $next = $next ?? ['no' => (string) ($m['no'] ?? ''), 't' => (string) ($m['t'] ?? ''), 'aka' => $side === 'a'] + $opp;
                        } else {
                            // Balai - dalyvio pusės pirmi („3:1“ laimėjus, nors jis SHIRO)
                            $sc = (string) ($m['s'] ?? '');
                            if ($side === 'b' && preg_match('/^(\S+?)\s*([:–-])\s*(\S+)$/u', $sc, $mm)) {
                                $sc = $mm[3] . $mm[2] . $mm[1];
                            }
                            $hist[] = ['t' => (string) ($m['t'] ?? ''), 'won' => $m['w'] === $side, 's' => $sc] + $opp;
                        }
                    }
                }
                if (!$in) {
                    continue;
                }
                $place = 0;
                foreach ((array) ($b['places'] ?? []) as $pl) {
                    if ($is($pl['n'] ?? '', $pl['c'] ?? '')) {
                        $place = (int) ($pl['p'] ?? 0);
                    }
                }
                $wh = $where[(string) $c['id']] ?? ['area' => (string) ($c['tatami'] ?? ''), 'areaId' => 0, 'start' => ''];
                $cats[] = ['id' => (string) $c['id'], 'name' => (string) $c['name'], 'disc' => (string) ($c['discipline'] ?? ''), 'area' => $wh['area'], 'areaId' => $wh['areaId'],
                    'start' => $wh['start'], 'finished' => !empty($c['finished']), 'drawn' => !empty($b['groups']), 'place' => $place, 'next' => $next,
                    'hist' => array_slice($hist, -4), 'kata' => $kata];
            }
            $out[] = ['n' => $n, 'c' => $club, 'cats' => $cats];
        }
        exit(json_encode(['ok' => true, 'people' => $out], JSON_UNESCAPED_UNICODE));
    }
    // Viena grupė (atidarius iš sąrašo): kovos pagal ratus ir vietos
    if (get('cat') !== '') {
        $b = $r['brackets'][(string) get('cat')] ?? null;
        exit(json_encode(['ok' => (bool) $b, 'bracket' => $b], JSON_UNESCAPED_UNICODE));
    }
    $cats = [];
    foreach ((array) ($r['categories'] ?? []) as $c) {
        if (empty($c['count'])) {
            continue;
        }
        // v2.17: count ir tatami - kategorijų sąrašui (skirtukas „Kategorijos“) ir skaičiams viršuje
        $cats[] = ['id' => (string) ($c['id'] ?? ''), 'name' => $c['name'], 'disc' => $c['discipline'], 'done' => (int) $c['done'], 'total' => (int) $c['total'], 'finished' => !empty($c['finished']),
                   'count' => (int) $c['count'], 'tatami' => (string) ($c['tatami'] ?? ''),
                   'group' => (string) ($c['group'] ?? ''), 'groupName' => (string) ($c['groupName'] ?? $c['name']),
                   'places' => array_map(function ($p) { return ['place' => (int) $p['place'], 'name' => varz_public_name($p), 'club' => $p['club']]; }, (array) ($c['places'] ?? []))];
    }
    // Apdovanojimų būsenos (apdovanojama / apdovanota) - kad ir dalyviai matytų, kur renginio eiga
    $aw = tournament_awards((int) $t['id']);
    $areas = (array) ($r['areas'] ?? []);
    $cams = varz_cams_live();   // v1.99: tatamiai su priskirtu telefonu - žiūrovams „📹 Žiūrėti gyvai“
    foreach ($areas as &$a) {
        if (isset($cams[(int) ($a['id'] ?? 0)])) {
            $a['cam'] = varz_cam_view_url(varz_cam_id(varz_cam_key(), (int) $a['id']));
        }
        foreach ($a['cats'] as &$c) {
            $c['aw'] = $aw[(string) ($c['id'] ?? '')]['st'] ?? '';
        }
        unset($c);
    }
    unset($a);
    // v2.07: tatamis su telefonu, kurio dar nėra santraukoje (naujos varžybos, dar neišsaugotos) - žiūrovai vis tiek mato „📹 Žiūrėti gyvai“
    $extra = [];
    if ($cams) {
        $have = array_flip(array_map(function ($a) { return (int) ($a['id'] ?? 0); }, $areas));
        $st = json_decode((string) ($t['state'] ?? ''), true);
        foreach ((array) ($st['areas'] ?? []) as $sa) {
            $id = (int) ($sa['id'] ?? 0);
            if ($id && isset($cams[$id]) && !isset($have[$id])) {
                $extra[] = ['id' => $id, 'name' => (string) ($sa['name'] ?? ($id . ' TATAMIS')), 'cam' => varz_cam_view_url(varz_cam_id(varz_cam_key(), $id))];
            }
        }
    }
    exit(json_encode(['ok' => true, 'now' => (int) round(microtime(true) * 1000), 'title' => $t['title'], 'areas' => $areas, 'cams' => $extra,
        'live' => (object) tournament_live_get((int) $t['id']), 'medals' => $r['medals'] ?? [], 'cats' => $cats,
        'people' => (int) ($r['people'] ?? 0), 'clubs' => (int) ($r['clubs'] ?? 0)], JSON_UNESCAPED_UNICODE));
}

$screen = (bool) get('ekranas');
// Juosta (?juosta=1&tatami=N): permatomas fonas, apačioje - kova, balai ir laikas. v1.99: naudojama Transliacijos puslapio peržiūroje ant telefono
// vaizdo. v2.12: ± (pavyzdinė kova) ištrinti - juosta rodo tikrą kovą arba kas kovoja dabar.
$bar = !$screen && (bool) get('juosta');
$shareTok = (string) get('k');   // ta pati nuoroda, kuria atidaryta (C3)
$cfg = ['json' => url('varzybos-gyvai.php?k=' . $shareTok . '&json=1'), 'id' => (int) $t['id'], 'screen' => $screen, 'bar' => $bar, 'area' => (int) get('tatami'),
        'title' => $t['title']];
if ($bar): ?><!doctype html>
<html lang="lt">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title><?= e($t['title']) ?> · Juosta · <?= e(VARZ_NAME) ?></title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@600;700;800;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="<?= e(asset_url('assets/temos.css')) ?>"><link rel="stylesheet" href="<?= e(asset_url('assets/varzybos.css')) ?>">
<?= tl_script() ?>
</head>
<body class="gv-bar-body">
<main id="gyvai" aria-live="polite"></main>
<script>window.GYVAI = <?= json_encode($cfg, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP) ?>;</script>
<script src="<?= e(asset_url('assets/varzybos-gyvai.js')) ?>"></script>
</body>
</html>
<?php exit; endif;
$dates = fmt_date($t['starts_on'], true) . ($t['ends_on'] ? ' – ' . fmt_date($t['ends_on'], true) : '');
?><!doctype html>
<html lang="lt">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title><?= e($t['title']) ?> · <?= $screen ? 'Ekranas' : 'Gyvai' ?> · <?= e(VARZ_NAME) ?></title>
<link rel="icon" type="image/png" sizes="32x32" href="<?= url('favicon-32.png?v=2') ?>">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="<?= e(asset_url('assets/temos.css')) ?>"><link rel="stylesheet" href="<?= e(asset_url('assets/varzybos.css')) ?>">
<?php if (!$screen): ?><link rel="stylesheet" href="<?= e(asset_url('assets/widgets.css')) ?>">
<link rel="stylesheet" href="<?= e(asset_url('assets/varzybos-gyvai.css')) ?>"><?php endif; ?>
<?= $screen ? '' : tl_script() ?>
</head>
<body<?= $screen ? ' class="vz scr"' : theme_body_attrs(budo_theme(), 'vz vz-public gyvai') ?>>
<?php if (!$screen): ?>
<header class="vz-top">
  <div class="vz-top-row">
    <div class="vz-prod"><span class="vz-brand"><span class="vz-logo" aria-hidden="true"></span><span class="vz-word"><?= e(VARZ_NAME) ?></span></span></div>
    <div class="vz-title">
      <h1><?= e($t['title']) ?></h1>
      <div class="sub"><?= e($dates) ?><?= $t['location'] ? ' · ' . e($t['location']) : '' ?><?php if ($t['starts_on'] <= date('Y-m-d') && date('Y-m-d') <= ($t['ends_on'] ?: $t['starts_on'])): /* tik varžybų dieną */ ?> · <span class="live-dot" aria-hidden="true"></span> gyvai<?php endif; ?></div>
    </div>
    <div class="vz-top-right"><?= render_lang_switch(tl_lang()) ?></div>
  </div>
</header>
<?php endif; ?>
<?php if (!$screen):
    $stream = tournament_stream($t); ?>
<?php /* v2.17 (Denis: „pažiūrėk kaip pas juos“ - kumitetechnology, tg-app): skaičiai viršuje, „Rask save“ su ☆ (Mano sąrašas šiame telefone),
         trys skirtukai - Dabar (tatamiai), Kategorijos (visos, su paieška), Rezultatai; grupė atsidaro per visą ekraną su medžiu ir linijomis */ ?>
<main class="gv-main">
<div id="gv-stats" class="gv-stats"></div>
<section class="panel gv-find">
  <label class="gv-find-l" for="gv-q">🔎 Rask save</label>
  <input type="search" class="sel" id="gv-q" placeholder="Vardas, pavardė arba klubas" autocomplete="off" aria-label="Ieškoti dalyvio">
  <p class="muted small gv-find-hint" id="gv-find-hint">Surask save ar savo vaiką ir spausk „☆ Sekti“ - čia matysi, kada ir ant kurio tatamio kova, su kuo ir kiek kovų liko iki jos.</p>
  <div id="gv-found" aria-live="polite"></div>
  <div id="gv-my"></div>
</section>
<nav class="gv-tabs" id="gv-tabs" aria-label="Skiltys">
  <button type="button" class="on" data-tab="now" aria-pressed="true">📡 Dabar</button>
  <button type="button" data-tab="cats" aria-pressed="false">📋 Kategorijos</button>
  <button type="button" data-tab="res" aria-pressed="false">🏅 Rezultatai</button>
</nav>
<div class="gv-pane" data-pane="now">
<?php if ($stream): ?>
<section class="panel gv-stream" id="gv-stream">
  <h2>🎥 Transliacija<?php if ($stream['at']): ?> <span class="muted small"><?= $stream['soon'] ? 'prasidės ' : '' ?><?= e(fmt_date(date('Y-m-d', $stream['at']))) ?> <?= e(date('H:i', $stream['at'])) ?></span><?php endif; ?></h2>
  <?php if ($stream['embed']): ?>
    <div class="gv-video"><iframe src="<?= e($stream['embed']) ?>" title="Transliacija" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>
  <?php elseif ($stream['soon']): ?>
    <p class="gv-soon">Transliacija prasidės <b><?= e(fmt_date(date('Y-m-d', $stream['at']))) ?> <?= e(date('H:i', $stream['at'])) ?></b>.</p>
  <?php endif; ?>
  <p><a class="btn" href="<?= e($stream['url']) ?>" target="_blank" rel="noopener">▶ Žiūrėti YouTube ↗</a></p>
</section>
<?php endif; ?>
<div id="gyvai"><p class="muted">Kraunama…</p></div>
</div>
<div class="gv-pane" data-pane="cats" hidden><div id="gv-cats"></div></div>
<div class="gv-pane" data-pane="res" hidden><div id="gv-res"></div></div>
</main>
<?php else: ?>
<main id="gyvai" aria-live="polite"><p class="muted">Kraunama…</p></main>
<?php endif; ?>
<script>window.GYVAI = <?= json_encode($cfg, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP) ?>;</script>
<script src="<?= e(asset_url('assets/varzybos-gyvai.js')) ?>"></script>
<?php if (!$screen): /* v2.12: 💡 ir žiūrovų puslapyje (Denis) */ ?><?= feedback_widget_html() ?><script src="<?= e(asset_url('assets/varzybos-virsus.js')) ?>" defer></script><script src="<?= e(asset_url('assets/site.js')) ?>" defer></script><?php endif; ?>
</body>
</html>
