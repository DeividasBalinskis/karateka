<?php
// XP: skirti XP keliems nariams iš karto, už ką XP skiriama (automatiškai ir treneriui skiriant), reitingas ir paskutiniai skyrimai.
// XP ir taškai - tas pats: iš sezono XP skaičiuojamas reitingas, iš visų kada nors surinktų - nario lygis.
require dirname(__DIR__) . '/app/bootstrap.php';
$me = require_can('xp');

if (is_post()) {
    csrf_check();
    $action = post('action');

    // Skirti XP pažymėtiems (grupės ir atskiri nariai); kategoriją galima sukurti čia pat
    if ($action === 'give') {
        $picked = member_tree_from_post();
        $ids = $picked['members'];
        if ($picked['groups']) {
            $ids = array_merge($ids, array_map('intval', q('SELECT id FROM members WHERE status = "active" AND group_id IN (' . implode(',', $picked['groups']) . ')')->fetchAll(PDO::FETCH_COLUMN)));
        }
        $points = (int) post('points');
        $date = post('awarded_on') ?: date('Y-m-d');
        $cat = null;
        if (post('category_id') === 'new' && can('xp_settings') && post('new_name') !== '') {
            q('INSERT INTO point_categories (name, points, sort_order) VALUES (?, ?, 100)', [mb_substr(post('new_name'), 0, 120), max(1, $points)]);
            $cat = q_one('SELECT * FROM point_categories WHERE id = ?', [(int) db()->lastInsertId()]);
        } elseif (post('category_id') !== 'new') {
            $cat = q_one('SELECT * FROM point_categories WHERE id = ? AND is_active = 1', [(int) post('category_id')]);
        }
        if (!$cat) {
            flash('err', t('Pasirinkite, už ką skiriate taškus (arba įrašykite naujos kategorijos pavadinimą).'));
        } elseif ($points < 1 || $points > 1000) {
            flash('err', t('Taškų turi būti nuo 1 iki 1000.'));
        } elseif (!DateTime::createFromFormat('!Y-m-d', $date)) {
            flash('err', t('Netinkama data.'));
        } elseif (!$ids) {
            flash('err', t('Pažymėkite narius ar grupes, kuriems skiriate taškus.'));
        } else {
            $n = award_xp_to_members($ids, $cat, $points, $date, post('note') ?: null, (int) $me['id']);
            flash('ok', t('Skirta +{xp} taškų ({cat}): {n} nar.', ['xp' => $points, 'cat' => $cat['name'], 'n' => $n]));
        }
        redirect('admin/taskai.php#skirti');
    }

    // XP vienam nariui iš reitingo („+XP“ prie vardo). Atsakymas JSON.
    if ($action === 'xp_one') {
        header('Content-Type: application/json; charset=utf-8');
        $cat = q_one('SELECT * FROM point_categories WHERE id = ? AND is_active = 1', [(int) post('category_id')]);
        $pts = (int) post('points');
        if (!$cat || isset(XP_AUTO_RULES[(string) $cat['code']]) || $pts < 1 || $pts > 1000) {
            exit(json_encode(['ok' => false, 'error' => t('Pasirinkite, už ką, ir kiek taškų (1-1000).')], JSON_UNESCAPED_UNICODE));
        }
        if ($cat['code'] === 'other' && trim((string) post('note')) === '') {   // #141: „Kita“ - būtinas komentaras
            exit(json_encode(['ok' => false, 'error' => t('Parašykite, už ką skiriate taškus.')], JSON_UNESCAPED_UNICODE));
        }
        if (!award_xp_to_members([(int) post('member_id')], $cat, $pts, date('Y-m-d'), post('note') ?: null, (int) $me['id'])) {
            exit(json_encode(['ok' => false, 'error' => t('Narys nerastas.')], JSON_UNESCAPED_UNICODE));
        }
        exit(json_encode(['ok' => true, 'points' => $pts, 'line' => '✨ +' . $pts . ' ' . t('taškai') . ' · ' . $cat['name'] . (post('note') !== '' ? ' · ' . mb_strimwidth(post('note'), 0, 80, '…') : '')], JSON_UNESCAPED_UNICODE));
    }

    if ($action === 'save_categories' && can('xp_settings')) {
        foreach ((array) ($_POST['name'] ?? []) as $id => $name) {
            $name = is_string($name) ? trim($name) : '';
            if ($name === '') {
                continue;
            }
            q('UPDATE point_categories SET name = ?, points = ?, is_active = ? WHERE id = ?',
                [$name, (int) ($_POST['points'][$id] ?? 0), !empty($_POST['active'][$id]) ? 1 : 0, (int) $id]);
        }
        if (post('xp_level_base') !== '') {
            set_site_setting('xp_level_base', (string) max(1, min(1000, (int) post('xp_level_base'))));
        }
        if (post('xp_level_step') !== '') {
            set_site_setting('xp_level_step', (string) max(0, min(1000, (int) post('xp_level_step'))));
        }
        if (post('xp_level_every') !== '') {
            set_site_setting('xp_level_every', (string) max(1, min(50, (int) post('xp_level_every'))));
        }
        flash('ok', t('Taškų vertės išsaugotos. Jos galioja naujiems skyrimams.'));
    }

    // Dojo maži žaidimai: daugiausia papildomų taškų per savaitę (0 - neduodama)
    if ($action === 'save_dojo' && can('xp_settings') && can('dojo')) {
        $cap = max(0, min(3, (int) post('game_bonus_week')));
        set_site_setting('game_bonus_week', (string) $cap);
        flash('ok', $cap ? t('Išsaugota. Už mažus žaidimus - daugiausia {n} tšk. per savaitę.', ['n' => $cap]) : t('Išsaugota. Už mažus žaidimus taškų neduodama.'));
        redirect('admin/taskai.php#dojo-xp');
    }

    if ($action === 'add_category' && can('xp_settings') && post('new_name') !== '') {
        q('INSERT INTO point_categories (name, points, sort_order) VALUES (?, ?, 100)', [post('new_name'), (int) post('new_points')]);
        flash('ok', t('Kategorija pridėta.'));
    }

    if ($action === 'delete_award') {
        q('DELETE FROM point_awards WHERE id = ?', [(int) post('award_id')]);
        flash('ok', t('Taškai pašalinti.'));
    }
    redirect('admin/taskai.php');
}

[$from, $to, $seasonLabel] = season_bounds();
$categories = q_all('SELECT * FROM point_categories WHERE code IS NULL OR code <> "game_bonus" ORDER BY sort_order, id');   // Dojo taškai - atskirame langelyje, testuotojai jų nemato

// Dojo maži žaidimai: skaičiai, pagal kuriuos sprendžiama, ar už juos duoti taškų
$dojo = null;
if (can('xp_settings') && can('dojo')) {
    require_once dirname(__DIR__) . '/app/game.php';
    try {
        $dojo = q_one('SELECT COUNT(*) AS games, COUNT(DISTINCT gm.hero_id) AS heroes FROM game_minis gm WHERE gm.finished_at >= CURDATE() - INTERVAL 28 DAY')
            + ['avg' => (float) q_value('SELECT COALESCE(AVG(x.s), 0) / 4 FROM (SELECT pa.member_id, SUM(pa.points) AS s FROM point_awards pa JOIN point_categories pc ON pc.id = pa.category_id
                                           WHERE pa.awarded_on > CURDATE() - INTERVAL 28 DAY AND pa.awarded_on <= CURDATE() AND (pc.code IS NULL OR pc.code <> "game_bonus") GROUP BY pa.member_id) x'),
               'given' => (int) q_value('SELECT COALESCE(SUM(pa.points), 0) FROM point_awards pa JOIN point_categories pc ON pc.id = pa.category_id WHERE pc.code = "game_bonus" AND pa.awarded_on > CURDATE() - INTERVAL 28 DAY'),
               'cap' => game_bonus_cap()];
    } catch (PDOException $ex) {
        $dojo = null;   // dar neimportuotas db/067
    }
}
$autoCats = array_values(array_filter($categories, function ($c) { return isset(XP_AUTO_RULES[(string) $c['code']]); }));
$handCats = array_values(array_filter($categories, function ($c) { return !isset(XP_AUTO_RULES[(string) $c['code']]); }));
$giveCats = manual_xp_categories();

// Iš Treniruotės: pažymėta grupė (?g=) arba renginio dalyviai (?e=), data (?d=)
$selGroups = get('g') ? [(int) get('g')] : [];
$selMembers = get('e') ? array_map('intval', q('SELECT member_id FROM event_participants WHERE event_id = ? AND (status IN ("going", "late") OR attended = 1)', [(int) get('e')])->fetchAll(PDO::FETCH_COLUMN)) : [];
$giveDate = DateTime::createFromFormat('!Y-m-d', (string) get('d')) ? get('d') : date('Y-m-d');

// Lankomumo XP būna labai daug - jų čia nerodome
$recent = q_all('SELECT pa.*, pc.name AS category_name, m.first_name, m.last_name, e.title AS event_title
                   FROM point_awards pa
                   JOIN point_categories pc ON pc.id = pa.category_id
                   JOIN members m ON m.id = pa.member_id
                   LEFT JOIN events e ON e.id = pa.event_id
                  WHERE pc.code IS NULL OR pc.code NOT IN ("attendance", "game_bonus")
                  ORDER BY pa.created_at DESC, pa.id DESC LIMIT 30');

page_start(t('Aktyvumo taškai'), ['admin' => true]);
?>
<div class="page-head">
  <h1 class="styled"><?= te('Aktyvumo taškai (XP) ir reitingas') ?></h1>
  <p><?= e($seasonLabel) ?> (<?= e(fmt_date($from, true)) ?> – <?= e(fmt_date($to, true)) ?>).
    <?= te('Aktyvumo taškai: iš sezono taškų skaičiuojamas reitingas, iš visų kada nors surinktų - nario lygis.') ?></p>
</div>

<?php if ($giveCats): ?>
<form method="post" class="panel card form xp-give" id="skirti">
  <?= csrf_field() ?>
  <input type="hidden" name="action" value="give">
  <h2><?= te('✨ Skirti taškus') ?></h2>
  <p class="hint"><?= te('Už tai, kas nesiskaičiuoja automatiškai: pagalba treneriui, treniruotės vedimas, teisėjavimas... Pažymėkite kelis vaikus ar visą grupę - taškų gaus kiekvienas, o paskyroje matys, už ką.') ?></p>
  <div class="form-row xp-give-row">
    <label><?= te('Už ką') ?>
      <select name="category_id" id="giveCat">
        <?php foreach ($giveCats as $c): ?><option value="<?= (int) $c['id'] ?>" data-points="<?= (int) $c['points'] ?>"><?= e($c['name']) ?></option><?php endforeach; ?>
        <?php if (can('xp_settings')): ?><option value="new" data-points="5"><?= te('+ Nauja kategorija…') ?></option><?php endif; ?>
      </select></label>
    <label class="xp-new" hidden><?= te('Naujos kategorijos pavadinimas') ?> <input type="text" name="new_name" maxlength="120" placeholder="<?= te('pvz. Pagalba renginyje') ?>"></label>
    <label><?= te('Taškų kiekvienam') ?> <input type="number" name="points" id="givePts" min="1" max="1000" value="<?= (int) $giveCats[0]['points'] ?>" required></label>
    <label><?= te('Data') ?> <input type="date" name="awarded_on" value="<?= e($giveDate) ?>"></label>
  </div>
  <label><?= te('Komentaras') ?> <span class="hint"><?= te('nebūtina; mato narys ir tėvai') ?></span><input type="text" name="note" maxlength="190" placeholder="<?= te('pvz. Padėjo vesti apšilimą') ?>"></label>
  <div class="kicker" style="margin-top:6px;"><?= te('Kam') ?></div>
  <?= member_tree_field($selGroups, $selMembers, ['hint' => t('Pažymėkite visą grupę arba išskleiskite ▸ ir pasirinkite tik kelis.')]) ?>
  <div><button class="btn btn-primary" type="submit"><?= te('Skirti taškus') ?></button></div>
</form>
<script>
(function () {
  var sel = document.getElementById('giveCat'), pts = document.getElementById('givePts'), nw = document.querySelector('.xp-new');
  sel.addEventListener('change', function () {
    pts.value = sel.selectedOptions[0].dataset.points || 5;
    nw.hidden = sel.value !== 'new';
    nw.querySelector('input').required = sel.value === 'new';
  });
})();
</script>
<?php endif; ?>

<div class="grid-2">
  <div class="stack">
    <?= render_staff_ranking(true) ?>
    <div class="panel card">
      <h2><?= te('Paskutiniai skyrimai') ?></h2>
      <?php if (!$recent): ?><p class="muted small"><?= te('Taškų dar neskirta.') ?></p><?php endif; ?>
      <ul class="list small">
        <?php foreach ($recent as $r): ?>
          <li class="row between">
            <span>
              <strong><?= e($r['first_name'] . ' ' . $r['last_name']) ?></strong> +<?= (int) $r['points'] ?> <?= te('taškai') ?>
              <div class="muted"><?= e($r['category_name']) ?><?= $r['event_title'] ? ' · ' . e($r['event_title']) : '' ?><?= $r['note'] ? ' · ' . e($r['note']) : '' ?> · <?= e(fmt_date($r['awarded_on'])) ?></div>
            </span>
            <form method="post" class="inline-form" onsubmit="return confirm('Pašalinti šiuos taškus?')">
              <?= csrf_field() ?><input type="hidden" name="action" value="delete_award"><input type="hidden" name="award_id" value="<?= (int) $r['id'] ?>">
              <button class="btn btn-danger btn-sm" type="submit" aria-label="<?= te('Pašalinti') ?>">✕</button>
            </form>
          </li>
        <?php endforeach; ?>
      </ul>
    </div>
  </div>

  <div class="stack">
    <form method="post" class="panel card form" id="kategorijos">
      <?= csrf_field() ?>
      <input type="hidden" name="action" value="save_categories">
      <h2><?= te('Už ką skiriami taškai') ?></h2>
      <p class="hint"><?= te('Pakeista vertė galioja tik naujiems skyrimams - anksčiau skirti taškai nesikeičia.') ?><?= can('xp_settings') ? '' : (' ' . t('Keisti gali administratorius.')) ?></p>
      <label class="xp-setting"><?= te('Pirmas lygis kainuoja') ?>
        <input type="number" name="xp_level_base" min="1" max="1000" value="<?= xp_level_base() ?>" <?= can('xp_settings') ? '' : 'disabled' ?>> <?= te('taškų') ?>
      </label>
      <label class="xp-setting"><?= te('Toliau lygis brangsta') ?>
        <input type="number" name="xp_level_step" min="0" max="1000" value="<?= xp_level_step() ?>" <?= can('xp_settings') ? '' : 'disabled' ?>> <?= te('taškų') ?>
      </label>
      <label class="xp-setting"><?= te('Kas kiek lygių brangsta') ?>
        <input type="number" name="xp_level_every" min="1" max="50" value="<?= xp_level_every() ?>" <?= can('xp_settings') ? '' : 'disabled' ?>>
      </label>
      <p class="hint"><?= te('Kiek taškų iš viso reikia: {list}.', ['list' => implode(', ', array_map(function ($l) { return t('{n} lygis', ['n' => $l]) . ' - ' . xp_level_start($l); }, [5, 10, 20, 30, 50]))]) ?></p>
      <?php foreach ([[t('Skiriama automatiškai'), $autoCats, true], [t('Skiria treneris (✨ Skirti taškus, „+ Taškai“ treniruotėje, nario kortelėje)'), $handCats, false]] as [$title, $list, $isAuto]): ?>
        <div class="kicker" style="margin-top:10px;"><?= e($title) ?></div>
        <table class="table xp-rules">
          <thead><tr><th><?= te('Kategorija') ?></th><th style="width:96px;"><?= te('Taškai') ?></th><th style="width:40px;" title="<?= te('Aktyvi') ?>">✓</th></tr></thead>
          <tbody>
            <?php foreach ($list as $c): ?>
              <tr>
                <td><input type="text" name="name[<?= (int) $c['id'] ?>]" aria-label="<?= te('Kategorija') ?>" value="<?= e($c['name']) ?>" <?= can('xp_settings') ? '' : 'disabled' ?>>
                  <?php if ($isAuto): ?><div class="hint xp-when"><?= e(t(XP_AUTO_RULES[$c['code']])) ?></div><?php endif; ?></td>
                <?php if ($c['code'] === 'skill'): ?>
                  <td><input type="hidden" name="points[<?= (int) $c['id'] ?>]" value="0"><a class="small" href="<?= url('admin/programa.php') ?>" title="<?= te('Kiekvienas programos punktas turi savo aktyvumo taškus') ?>"><?= te('prie punkto') ?></a></td>
                <?php else: ?>
                  <td><input type="number" name="points[<?= (int) $c['id'] ?>]" aria-label="<?= e(t('Taškai') . ': ' . $c['name']) ?>" value="<?= (int) $c['points'] ?>" <?= can('xp_settings') ? '' : 'disabled' ?>></td>
                <?php endif; ?>
                <td><input type="checkbox" name="active[<?= (int) $c['id'] ?>]" aria-label="<?= e(t('Aktyvi') . ': ' . $c['name']) ?>" value="1" <?= $c['is_active'] ? 'checked' : '' ?> <?= can('xp_settings') ? '' : 'disabled' ?>></td>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
      <?php endforeach; ?>
      <?php if (can('xp_settings')): ?><div><button class="btn btn-primary" type="submit"><?= te('Išsaugoti vertes') ?></button></div><?php endif; ?>
    </form>

    <?php if (can('xp_settings')): ?>
      <form method="post" class="panel card form">
        <?= csrf_field() ?>
        <input type="hidden" name="action" value="add_category">
        <h2><?= te('Nauja kategorija') ?></h2>
        <div class="form-row" style="grid-template-columns:2fr 1fr;">
          <label><?= te('Pavadinimas') ?> <input type="text" name="new_name" required placeholder="<?= te('pvz. Pagalba renginyje') ?>"></label>
          <label><?= te('Taškai') ?> <input type="number" name="new_points" value="5" required></label>
        </div>
        <div><button class="btn btn-ghost" type="submit"><?= te('Pridėti') ?></button></div>
      </form>
    <?php endif; ?>

    <?php if ($dojo): ?>
      <form method="post" class="panel card form" id="dojo-xp">
        <?= csrf_field() ?>
        <input type="hidden" name="action" value="save_dojo">
        <h2><?= te('Dojo maži žaidimai') ?></h2>
        <p class="hint"><?= te('Mato tik administratorius. Pradžioje taškų už mažus žaidimus neduodama - pirmiausia pažiūrėkite skaičius.') ?></p>
        <ul class="list small">
          <li><?= te('Už klubo veiklą narys vidutiniškai gauna {n} tšk. per savaitę (paskutinės 4 savaitės).', ['n' => str_replace('.', ',', (string) round($dojo['avg'], 1))]) ?></li>
          <li><?= te('Maži žaidimai baigti {n} k., žaidė kovotojų: {m}.', ['n' => (int) $dojo['games'], 'm' => (int) $dojo['heroes']]) ?></li>
          <li><?= te('Už juos skirta taškų: {n}.', ['n' => (int) $dojo['given']]) ?></li>
          <?php if ($dojo['avg'] > 0): ?><li><?= te('Jei riba būtų 1, narys gautų daugiausia {p} % daugiau nei dabar.', ['p' => (int) round(100 / $dojo['avg'])]) ?></li><?php endif; ?>
        </ul>
        <label class="xp-setting"><?= te('Daugiausia taškų per savaitę') ?>
          <input type="number" name="game_bonus_week" min="0" max="3" value="<?= (int) $dojo['cap'] ?>"> <span class="hint"><?= te('0 - neduodama') ?></span>
        </label>
        <p class="hint"><?= te('Gauna tik tas, kas per paskutines 7 dienas buvo treniruotėje.') ?></p>
        <div><button class="btn btn-primary" type="submit"><?= te('Išsaugoti') ?></button></div>
      </form>
    <?php endif; ?>
  </div>
</div>
<?php
page_end();
