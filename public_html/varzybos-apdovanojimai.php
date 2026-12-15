<?php
// Apdovanojimų planšetė (prieiga tik su slapta nuoroda ?k=, admin → „📡 Transliacija ir registracija“ → „🏅 Apdovanojimų planšetė“).
// #122: kiekviena baigta rungtis atsiranda viršuje pati (anksčiausiai baigtos pirmos) su prizininkais; „✓ Apdovanota“ - nukeliama žemyn
// į „Jau apdovanota“ (klaidoms atsekti, „↺ Grąžinti“); sistemoje rungtis pažymima „Užbaigta ir apdovanota“.
// Duomenys: varžybų santrauka (tournaments.results - prizininkai su pilnais vardais) ir būsenos (db/033 tournament_awards).
require __DIR__ . '/app/bootstrap.php';

// C3: nuoroda - app/links.php (rūšis 'awards'). Planšetė gali keisti, todėl pirmiausia paklausia vardo; vardas įrašomas prie pažymėtų grupių.
$k = (string) get('k');
$link = link_find('awards', $k);
$t = $link ? tournament_get((int) $link['owner_id']) : null;
if (!$t) {
    link_dead((bool) get('json') || is_post());
}
$me = current_account();
$who = $me && can('budo', $me) ? varz_who($me) : link_name($link);
$nameErr = '';
if (is_post() && post('action') !== '') {
    csrf_check();
    if (post('action') === 'end') {
        link_name_clear($link);
        varz_html_head('Apdovanojimai', 'vz-public vz-demo-start');
        echo '<main class="vzh demo-start"><div class="panel demo-card"><h2>Darbas baigtas</h2><p class="muted">Šioje planšetėje apdovanojimų prieiga baigta. Norėdami tęsti, vėl atidarykite nuorodą.</p></div></main></body></html>';
        exit;
    }
    $name = trim((string) post('name'));
    $nameErr = link_name_check($name);
    if ($nameErr === '') {
        link_name_set($link, $name);
        redirect('varzybos-apdovanojimai.php?k=' . $k);
    }
}

if (get('json') || is_post()) {
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    if (is_post()) {
        if (!csrf_ok()) {   // C1: kiekvienas POST - su sesijos žetonu (window.APD.csrf)
            http_response_code(400);
            exit(json_encode(['ok' => false, 'error' => 'Puslapis per ilgai buvo atidarytas - atnaujinkite jį.'], JSON_UNESCAPED_UNICODE));
        }
        // Planšetė: „Užbaigti“ (apdovanota) arba „Grąžinti“ (vėl laukia apdovanojimo). Siųsti gali tik sekretoriatas.
        if ($who === '') {
            http_response_code(403);
            exit(json_encode(['ok' => false, 'error' => 'Įrašykite savo vardą (perkraukite puslapį).'], JSON_UNESCAPED_UNICODE));
        }
        $in = json_decode((string) file_get_contents('php://input'), true) ?: [];
        $st = ($in['status'] ?? '') === 'done' ? 'done' : 'sent';
        $have = tournament_awards((int) $t['id']);
        $fin = [];   // baigtos rungtys (#122: jas galima apdovanoti ir be „Siųsti apdovanojimams“)
        foreach ((array) (tournament_results($t)['categories'] ?? []) as $c) {
            if (!empty($c['finished'])) {
                $fin[(string) ($c['id'] ?? '')] = true;
            }
        }
        foreach (array_slice((array) ($in['cats'] ?? []), 0, 100) as $cid) {
            if (isset($have[(string) $cid]) || isset($fin[(string) $cid])) {
                tournament_award_set((int) $t['id'], (string) $cid, $st, $who);
            }
        }
    }
    $r = tournament_results($t);
    $cats = [];
    foreach ((array) ($r['categories'] ?? []) as $c) {
        if (empty($c['count'])) {
            continue;
        }
        $cats[] = ['id' => (string) ($c['id'] ?? ''), 'name' => (string) $c['name'], 'disc' => (string) $c['discipline'], 'done' => (int) $c['done'], 'total' => (int) $c['total'],
                   'finished' => !empty($c['finished']), 'group' => (string) ($c['group'] ?? ('c' . ($c['id'] ?? ''))), 'groupName' => (string) ($c['groupName'] ?? $c['name']),
                   'tatami' => (string) ($c['tatami'] ?? ''),
                   'places' => array_map(function ($p) { return ['place' => (int) $p['place'], 'name' => (string) $p['name'], 'club' => (string) $p['club']]; }, (array) ($c['places'] ?? []))];
    }
    exit(json_encode(['ok' => true, 'cats' => $cats, 'awards' => (object) tournament_awards((int) $t['id'])], JSON_UNESCAPED_UNICODE));
}

$cfg = ['api' => url('varzybos-apdovanojimai.php?k=' . $k), 'title' => $t['title'], 'csrf' => csrf_token()];
if ($who === '') {   // vardas - pirmiausia (taisyklė 6)
    varz_html_head('Apdovanojimai · ' . $t['title'], 'vz-public vz-demo-start');
    ?>
<main class="vzh demo-start">
  <form method="post" class="panel demo-card" id="apd-name">
    <?= csrf_field() ?>
    <h2>🏅 Apdovanojimai</h2>
    <p><b><?= e($t['title']) ?></b> · <?= e(fmt_date($t['starts_on'], true)) ?></p>
    <p class="muted small">Įrašykite savo vardą - jis bus matomas prie apdovanotų grupių. Paskyros nereikia.</p>
    <?php if ($nameErr): ?><div class="flash flash-err"><?= e($nameErr) ?></div><?php endif; ?>
    <label>Jūsų vardas <input class="sel" type="text" name="name" maxlength="80" required autofocus placeholder="pvz. Tomas"></label>
    <button class="btn btn-primary" type="submit" name="action" value="name">Pradėti →</button>
  </form>
</main>
<?= feedback_widget_html() /* v2.12: 💡 ir Budo puslapiuose be paskyros (Denis) */ ?><script src="<?= e(asset_url('assets/site.js')) ?>" defer></script>
</body>
</html>
<?php
    exit;
}
varz_html_head('Apdovanojimai · ' . $t['title'], 'vz-public apd');
?>
<header class="vz-top">
  <div class="vz-top-row">
    <div class="vz-prod"><span class="vz-brand"><span class="vz-logo" aria-hidden="true"></span><span class="vz-word"><?= e(VARZ_NAME) ?></span></span></div>
    <div class="vz-title">
      <h1>Apdovanojimai</h1>
      <div class="sub"><?= e($t['title']) ?> · <?= e(fmt_date($t['starts_on'], true)) ?></div>
    </div>
    <div class="vz-top-right"><span class="vz-who" title="Kas apdovanoja"><?= icon('person') ?><span><?= e($who) ?></span></span>
    <?php if (!($me && can('budo', $me))): ?><form method="post" class="inline-form"><?= csrf_field() ?><button class="vz-link" type="submit" name="action" value="end" id="apd-end" title="Baigti darbą"><?= icon('logout') ?><span>Baigti darbą</span></button></form><?php endif; ?>
    <?= render_lang_switch(tl_lang()) ?></div>
  </div>
</header>
<main id="apd" aria-live="polite"><p class="muted">Kraunama…</p></main>
<script>window.APD = <?= json_encode($cfg, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP) ?>;</script>
<script src="<?= e(asset_url('assets/varzybos-apdovanojimai.js')) ?>"></script>
<?= feedback_widget_html() /* v2.12: 💡 ir Budo puslapiuose be paskyros (Denis) */ ?><script src="<?= e(asset_url('assets/varzybos-virsus.js')) ?>" defer></script><script src="<?= e(asset_url('assets/site.js')) ?>" defer></script>
</body>
</html>
