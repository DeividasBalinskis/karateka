<?php
// Grupės ir jų savaitinis tvarkaraštis
require dirname(__DIR__) . '/app/bootstrap.php';
$me = require_can('members');

$id = (int) (get('id') ?: post('id'));
$errors = [];

function group_from_post(array &$errors): array
{
    $g = [
        'name'       => post('name'),
        'category'   => post('category'),
        'location'   => location_from_post('location') ?: null,
        'sort_order' => (int) post('sort_order'),
        'is_active'  => !empty($_POST['is_active']) ? 1 : 0,
        'place_type' => isset(PLACE_TYPES[post('place_type')]) ? post('place_type') : 'kita',
        'label'      => post('label') ?: null,
        'price_note' => mb_substr(post('price_note'), 0, 120) ?: null,
        'color'      => preg_match('/^#[0-9a-fA-F]{6}$/', post('color')) && !post('color_auto') ? strtoupper(post('color')) : null,
    ];
    if ($g['name'] === '') {
        $errors[] = t('Įveskite grupės pavadinimą.');
    }
    if (!isset(GROUP_CATEGORIES[$g['category']])) {
        $errors[] = t('Pasirinkite kategoriją.');
    }
    $_POST['location'] = $g['location'];   // kad klaidos atveju forma išlaikytų pasirinkimą
    return $g;
}

/** Kaina už apsilankymą ir mėnesio riba (db/038; be jo - praleidžiama) */
function group_save_visit_price(int $id): void
{
    if (!can('schedule') || !isset($_POST['price_visit'], $_POST['price_cap'])) { return; }
    $num = function (string $k): ?float { $v = str_replace(',', '.', trim((string) post($k))); return is_numeric($v) && (float) $v > 0 ? round((float) $v, 2) : null; };
    try {
        q('UPDATE training_groups SET price_visit = ?, price_cap = ? WHERE id = ?', [$num('price_visit'), $num('price_cap'), $id]);
    } catch (PDOException $ex) {
    }
}

if (is_post()) {
    csrf_check();
    $action = post('action');

    if ($action === 'create') {
        $g = group_from_post($errors);
        if (!$errors) {
            q('INSERT INTO training_groups (name, category, location, sort_order, is_active, place_type, label, price_note, color) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', array_values($g));
            $newId = (int) db()->lastInsertId();
            group_save_visit_price($newId);
            flash('ok', t('Grupė sukurta. Pridėkite tvarkaraštį.'));
            redirect('admin/grupes.php?id=' . $newId);
        }
    }
    if ($action === 'update' && $id) {
        $g = group_from_post($errors);
        if (!$errors) {
            q('UPDATE training_groups SET name = ?, category = ?, location = ?, sort_order = ?, is_active = ?, place_type = ?, label = ?, price_note = ?, color = ? WHERE id = ?', array_merge(array_values($g), [$id]));
            group_save_visit_price($id);
            flash('ok', t('Išsaugota.'));
            redirect('admin/grupes.php?id=' . $id);
        }
    }
    if ($action === 'move_members' && $id) {
        $target = (int) post('target');
        $ids = array_map('intval', (array) ($_POST['members'] ?? []));
        if (!$ids || !q_value('SELECT 1 FROM training_groups WHERE id = ?', [$target])) {
            flash('err', t('Pažymėkite narius ir pasirinkite grupę.'));
        } else {
            foreach ($ids as $mid) {
                q('UPDATE members SET group_id = ? WHERE id = ? AND group_id = ?', [$target, $mid, $id]);
            }
            flash('ok', (t('Perkelta narių:') . ' ') . count($ids));
        }
        redirect('admin/grupes.php?id=' . $id);
    }
    if ($action === 'add_member' && $id) {
        q('UPDATE members SET group_id = ? WHERE id = ? AND status = "active"', [$id, (int) post('member_id')]);
        flash('ok', t('Narys pridėtas į grupę.'));
        redirect('admin/grupes.php?id=' . $id);
    }
    if ($action === 'delete_group' && $id) {
        if (q_value('SELECT 1 FROM members WHERE group_id = ? AND status <> "inactive" LIMIT 1', [$id])) {
            flash('err', t('Grupėje yra narių - pirmiausia perkelkite juos į kitą grupę.'));
            redirect('admin/grupes.php?id=' . $id);
        }
        q('DELETE FROM training_groups WHERE id = ?', [$id]);
        flash('ok', t('Grupė ištrinta.'));
        redirect('admin/grupes.php');
    }
}

function group_form(array $g, string $action): void
{ ?>
    <input type="hidden" name="action" value="<?= $action ?>">
    <label><?= te('Pavadinimas') ?> <input type="text" name="name" value="<?= e($g['name'] ?? '') ?>" required></label>
    <div class="form-row">
      <label><?= te('Kategorija') ?>
        <select name="category" required>
          <?php foreach (array_map('t', GROUP_CATEGORIES) as $k => $label): ?>
            <option value="<?= $k ?>" <?= ($g['category'] ?? '') === $k ? 'selected' : '' ?>><?= $label ?></option>
          <?php endforeach; ?>
        </select>
      </label>
      <label><?= te('Eiliškumas') ?> <span class="hint"><?= te('mažesnis - aukščiau') ?></span><input type="number" name="sort_order" value="<?= (int) ($g['sort_order'] ?? 0) ?>"></label>
    </div>
    <?= location_field('location', $g['location'] ?? null) ?>
    <div class="form-row">
      <label><?= te('Vietos tipas') ?> <span class="hint"><?= te('pagrindinio puslapio sąrašui') ?></span>
        <select name="place_type">
          <?php foreach (array_map('t', PLACE_TYPES) as $k => $pl): ?><option value="<?= $k ?>" <?= ($g['place_type'] ?? 'kita') === $k ? 'selected' : '' ?>><?= $pl ?></option><?php endforeach; ?>
        </select>
      </label>
      <label><?= te('Žymė svetainėje') ?> <span class="hint"><?= te('nebūtina, pvz. „pažengę“') ?></span><input type="text" name="label" value="<?= e($g['label'] ?? '') ?>" maxlength="60"></label>
    </div>
    <label><?= te('Šios grupės kaina') ?> <span class="hint"><?= te('nebūtina - jei kitokia nei kategorijos (pvz. mokykloje), rodoma prie vietos tvarkaraščio') ?></span>
      <input type="text" name="price_note" value="<?= e($g['price_note'] ?? '') ?>" maxlength="120" placeholder="<?= te('pvz. 45 €/mėn. (1 kartą per savaitę)') ?>"></label>
    <?php if (can('schedule')): ?><fieldset class="fee-set">
      <legend><?= te('Mokestis pagal lankomumą') ?> <span class="hint"><?= te('nebūtina - pvz. darželiui: 6 € už kiekvieną lankytą treniruotę, per mėnesį ne daugiau kaip 35 €') ?></span></legend>
      <div class="form-row">
        <label><?= te('Kaina už treniruotę (€)') ?><input type="text" inputmode="decimal" name="price_visit" value="<?= e(isset($g['price_visit']) && $g['price_visit'] !== null ? rtrim(rtrim((string) $g['price_visit'], '0'), '.') : '') ?>" placeholder="6"></label>
        <label><?= te('Daugiausia per mėnesį (€)') ?><input type="text" inputmode="decimal" name="price_cap" value="<?= e(isset($g['price_cap']) && $g['price_cap'] !== null ? rtrim(rtrim((string) $g['price_cap'], '0'), '.') : '') ?>" placeholder="35"></label>
      </div>
      <p class="hint"><?= te('Suma kaupiasi pagal pažymėtą lankomumą („✓ Buvo“) ir matoma „Treniruotė“ puslapyje prie kiekvieno nario.') ?></p>
    </fieldset><?php endif; ?>
    <div class="color-field">
      <label><?= te('Spalva') ?> <span class="hint"><?= te('grupės kvadratas „Treniruotė“ puslapyje') ?></span>
        <input type="color" name="color" value="<?= e(isset($g['id']) ? group_color($g) : '#2F6B5A') ?>"></label>
      <div class="color-swatches" aria-hidden="true"><?php foreach (GROUP_COLORS as $c): ?><button type="button" style="background:<?= $c ?>" data-color="<?= $c ?>" title="<?= $c ?>"></button><?php endforeach; ?></div>
      <label class="check small"><input type="checkbox" name="color_auto" value="1" <?= empty($g['color']) ? 'checked' : '' ?>><span><?= te('Parinkti automatiškai') ?></span></label>
    </div>
    <script>document.querySelectorAll('.color-swatches').forEach(function (s) { s.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var f = s.closest('.color-field'); f.querySelector('input[type=color]').value = b.dataset.color; f.querySelector('input[name=color_auto]').checked = false; }); });</script>
    <label class="check"><input type="checkbox" name="is_active" value="1" <?= ($g['is_active'] ?? 1) ? 'checked' : '' ?>><span><?= te('Aktyvi grupė') ?></span></label>
<?php }

if ($id) {
    $g = q_one('SELECT * FROM training_groups WHERE id = ?', [$id]);
    if (!$g) {
        not_found();
    }
    if ($errors && post('action') === 'update') {
        $g = array_merge($g, $_POST);
    }
    $slots = group_schedule($id);
    $members = q_all('SELECT * FROM members WHERE group_id = ? AND status = "active" ORDER BY last_name, first_name', [$id]);

    page_start($g['name'], ['admin' => true]);
    ?>
    <a class="small" href="<?= url('admin/grupes.php') ?>"><?= te('← Visos grupės') ?></a>
    <h1 class="styled" style="margin-top:8px;"><?= e($g['name']) ?></h1>
    <?= form_errors($errors) ?>
    <div class="grid-2">
      <div class="panel card">
        <?php // Tvarkaraštis ir kainos keičiami vienoje vietoje - Nustatymai → Tvarkaraštis ir kainos ?>
        <div class="row between" style="flex-wrap:wrap; gap:8px;"><h2 style="margin:0;"><?= te('Tvarkaraštis') ?></h2>
          <?php if (can('schedule')): ?><a class="small" href="<?= url('admin/tvarkarastis.php#' . e($g['category'])) ?>"><?= te('✎ Keisti tvarkaraštį ir kainą') ?></a><?php endif; ?></div>
        <?php if (!$slots): ?><p class="muted small"><?= te('Laikų dar nėra.') ?></p><?php endif; ?>
        <?php foreach ($slots as $s): ?>
          <div class="schedule-line">
            <span><?= e(weekday_names()[(int) $s['weekday']]) ?><?= $s['note'] ? ' <span class="muted small">· ' . e($s['note']) . '</span>' : '' ?></span>
            <span class="schedule-time"><?= $s['start_time'] ? e(fmt_time($s['start_time']) . '–' . fmt_time($s['end_time'])) : '' ?></span>
          </div>
        <?php endforeach; ?>
        <?php if (!can('schedule')): ?><p class="hint"><?= te('Tvarkaraštį keičia administratorius.') ?></p><?php endif; ?>
      </div>
      <div class="stack">
        <form method="post" class="panel card form">
          <?= csrf_field() ?>
          <input type="hidden" name="id" value="<?= $id ?>">
          <h2><?= te('Grupės duomenys') ?></h2>
          <?php group_form($g, 'update'); ?>
          <div class="row">
            <button class="btn btn-ghost" type="submit"><?= te('Išsaugoti') ?></button>
            <?php if (!$members): ?>
              <button class="btn btn-danger" type="submit" name="action" value="delete_group" formnovalidate onclick="return confirm('Ištrinti grupę kartu su jos tvarkaraščiu?')"><?= te('Ištrinti grupę') ?></button>
            <?php else: ?>
              <span class="hint"><?= te('Grupės su nariais ištrinti negalima - perkelkite narius arba išjunkite grupę.') ?></span>
            <?php endif; ?>
          </div>
        </form>
        <div class="panel card">
          <h2><?= te('Nariai (') ?><?= count($members) ?>)</h2>
          <?php if (!$members): ?><p class="muted small"><?= te('Aktyvių narių nėra.') ?></p><?php endif; ?>
          <?php if ($members): ?>
            <form method="post" class="form" id="moveForm">
              <?= csrf_field() ?>
              <input type="hidden" name="id" value="<?= $id ?>">
              <input type="hidden" name="action" value="move_members">
              <label class="check small" style="font-weight:600;"><input type="checkbox" onclick="document.querySelectorAll('#moveForm .pick').forEach(function(c){c.checked=this.checked}.bind(this))"><span><?= te('Pažymėti visus') ?></span></label>
              <ul class="list small">
                <?php foreach ($members as $m): ?>
                  <li class="row" style="gap:10px;">
                    <input type="checkbox" class="pick" name="members[]" aria-label="<?= e($m['first_name'] . ' ' . $m['last_name']) ?>" value="<?= (int) $m['id'] ?>" style="width:24px; height:24px; accent-color:var(--accent);">
                    <span><a href="<?= url('admin/nariai.php?id=' . (int) $m['id']) ?>"><?= e($m['first_name'] . ' ' . $m['last_name']) ?></a> <span class="muted">· <?= age_on($m['birth_date']) ?> m.</span> <?= belt_chip($m['belt_level'] !== null ? (int) $m['belt_level'] : null) ?></span>
                  </li>
                <?php endforeach; ?>
              </ul>
              <label><?= te('Perkelti pažymėtus į') ?>
                <select name="target" required><?= group_options(null) ?></select>
              </label>
              <div><button class="btn btn-primary" type="submit"><?= te('Perkelti') ?></button></div>
            </form>
          <?php endif; ?>
          <?php $others = q_all('SELECT m.id, m.first_name, m.last_name, g.name AS group_name FROM members m LEFT JOIN training_groups g ON g.id = m.group_id
                                  WHERE m.status = "active" AND (m.group_id IS NULL OR m.group_id <> ?) ORDER BY m.last_name, m.first_name', [$id]); ?>
          <?php if ($others): ?>
            <hr class="divider">
            <form method="post" class="form">
              <?= csrf_field() ?>
              <input type="hidden" name="id" value="<?= $id ?>">
              <input type="hidden" name="action" value="add_member">
              <label><?= te('Pridėti narį į šią grupę') ?>
                <select name="member_id" required>
                  <option value=""><?= te('— pasirinkite narį —') ?></option>
                  <?php foreach ($others as $o): ?>
                    <option value="<?= (int) $o['id'] ?>"><?= e($o['last_name'] . ' ' . $o['first_name']) ?> (<?= e($o['group_name'] ?: t('be grupės')) ?>)</option>
                  <?php endforeach; ?>
                </select>
              </label>
              <div><button class="btn btn-ghost" type="submit"><?= te('Pridėti') ?></button></div>
            </form>
          <?php endif; ?>
        </div>
      </div>
    </div>
    <?php
    page_end();
    exit;
}

$groups = q_all('SELECT g.*, (SELECT COUNT(*) FROM members m WHERE m.group_id = g.id AND m.status = "active") AS members
                   FROM training_groups g ORDER BY g.is_active DESC, g.sort_order, g.name');

page_start(t('Grupės'), ['admin' => true]);
?>
<div class="page-head"><h1 class="styled"><?= te('Grupės ir tvarkaraštis') ?></h1></div>
<?= form_errors($errors) ?>
<div class="grid-2">
  <div class="panel card">
    <ul class="list">
      <?php foreach ($groups as $g): ?>
        <li class="row between">
          <span>
            <a href="?id=<?= (int) $g['id'] ?>"><span class="group-dot" style="background:<?= e(group_color($g)) ?>"></span><strong><?= e($g['name']) ?></strong></a>
            <?php if (!$g['is_active']): ?><span class="badge">neaktyvi</span><?php endif; ?>
            <div class="muted small"><?= e($g['location'] ?? '') ?></div>
          </span>
          <span class="badge"><?= (int) $g['members'] ?> nar.</span>
        </li>
      <?php endforeach; ?>
    </ul>
  </div>
  <form method="post" class="panel card form" id="nauja-grupe">
    <?= csrf_field() ?>
    <h2><?= te('Nauja grupė') ?></h2>
    <p class="hint"><?= te('Pvz. „Teisėjams“ ar „Seminaras“: užtenka pavadinimo ir kategorijos, vietą ir tvarkaraštį galima pridėti vėliau.') ?></p>
    <?php group_form(post('action') === 'create' ? $_POST : [], 'create'); ?>
    <div><button class="btn btn-primary" type="submit"><?= te('Sukurti') ?></button></div>
  </form>
</div>
<?php
page_end();
