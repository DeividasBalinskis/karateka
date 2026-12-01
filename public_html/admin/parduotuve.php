<?php
// Valdymas → Parduotuvė (v2.16, Denis): prekės ir kategorijos - pridėti, keisti, išimti, perkelti į kitą vietą (tempti ⠿ arba ↑ ↓),
// užsakymai (būsena, pastaba, sąskaita faktūra) ir nustatymai (atidaryta lankytojams, tekstas viršuje).
require dirname(__DIR__) . '/app/bootstrap.php';
require_once APP_DIR . '/images.php';
$me = require_can('shop');
$tab = in_array(get('skiltis'), ['uzsakymai', 'nustatymai'], true) ? get('skiltis') : 'prekes';

if (!shop_ready()) {
    page_start(t('Parduotuvė'), ['admin' => true]);
    echo '<div class="panel card"><h1>' . te('Parduotuvė') . '</h1><p class="muted">' . te('Parduotuvė veiks, kai bus atnaujinta duomenų bazė (Šiandien → „Atnaujinkite duomenų bazę“).') . '</p></div>';
    page_end();
    exit;
}

// Vieta: kategorijų tvarka ir kiekvienos kategorijos prekės (tempiant ⠿ ar ↑ ↓) - išsaugoma iš karto
if (is_post() && get('tvarka')) {
    header('Content-Type: application/json; charset=utf-8');
    if (!csrf_ok()) {
        http_response_code(400);
        exit(json_encode(['ok' => false]));
    }
    $in = json_decode((string) file_get_contents('php://input'), true) ?: [];
    $known = array_map('intval', array_column(shop_categories(), 'id'));
    foreach (array_values((array) ($in['cats'] ?? [])) as $i => $cid) {
        if (in_array((int) $cid, $known, true)) {
            q('UPDATE shop_categories SET sort = ? WHERE id = ?', [$i + 1, (int) $cid]);
        }
    }
    foreach ((array) ($in['items'] ?? []) as $cid => $list) {
        $cid = (int) $cid;
        if ($cid !== 0 && !in_array($cid, $known, true)) {
            continue;
        }
        foreach (array_values((array) $list) as $i => $iid) {
            q('UPDATE shop_items SET category_id = ?, sort = ?, updated_at = NOW() WHERE id = ? AND deleted_at IS NULL', [$cid ?: null, $i + 1, (int) $iid]);
        }
    }
    exit(json_encode(['ok' => true]));
}

if (is_post()) {
    csrf_check();
    $back = 'admin/parduotuve.php';
    switch (post('action')) {
        case 'samples':
            if (!shop_items(false)) {
                $n = shop_add_samples();
                flash('ok', t('Pridėta pavyzdinių prekių: {n}. Įrašykite kainas, nuotraukas ir pataisykite, kas netinka.', ['n' => $n]));
            }
            break;
        case 'cat_save':
            $name = mb_substr(trim(post('name')), 0, 80);
            if ($name === '') {
                flash('err', t('Įrašykite kategorijos pavadinimą.'));
                break;
            }
            $icon = mb_substr(trim(post('icon')), 0, 8) ?: null;
            if ($cid = (int) post('id')) {
                q('UPDATE shop_categories SET name = ?, icon = ? WHERE id = ?', [$name, $icon, $cid]);
            } else {
                q('INSERT INTO shop_categories (name, icon, sort) VALUES (?, ?, ?)', [$name, $icon, 1 + (int) q_value('SELECT COALESCE(MAX(sort), 0) FROM shop_categories')]);
                $cid = (int) db()->lastInsertId();
            }
            flash('ok', t('Kategorija išsaugota.'));
            $back .= '#k' . $cid;
            break;
        case 'cat_delete':
            $cid = (int) post('id');
            if ((int) q_value('SELECT COUNT(*) FROM shop_items WHERE category_id = ? AND deleted_at IS NULL', [$cid])) {
                flash('err', t('Kategorijoje dar yra prekių - pirma jas perkelkite ar ištrinkite.'));
            } else {
                q('UPDATE shop_items SET category_id = NULL WHERE category_id = ?', [$cid]);   // ištrintos prekės lieka be kategorijos (grąžinus - „Be kategorijos“)
                q('DELETE FROM shop_categories WHERE id = ?', [$cid]);
                flash('ok', t('Kategorija ištrinta.'));
            }
            break;
        case 'item_save':
            $id = (int) post('id');
            $old = $id ? shop_item($id) : null;
            $name = mb_substr(trim(post('name')), 0, 120);
            $price = shop_parse_price(post('price'));
            $oldPrice = shop_parse_price(post('old_price'));
            if ($name === '' || $price === false || $oldPrice === false) {
                flash('err', $name === '' ? t('Įrašykite prekės pavadinimą.') : t('Patikrinkite kainą (pvz. 35 arba 35,50).'));
                redirect('admin/parduotuve.php?preke=' . ($id ?: 'nauja') . '&kat=' . (int) post('category_id'));
            }
            $cid = (int) post('category_id');
            $cid = in_array($cid, array_map('intval', array_column(shop_categories(), 'id')), true) ? $cid : null;
            $photos = $old ? shop_photos($old) : [];
            // Nuotraukos: išimti pažymėtas, perrikiuoti (pirmoji - pagrindinė), pridėti naujas
            $keep = array_values(array_intersect((array) ($_POST['photo_order'] ?? []), $photos));
            foreach (array_diff($photos, $keep) as $gone) {
                @unlink(SHOP_DIR . '/' . $gone);
                @unlink(SHOP_DIR . '/thumb_' . $gone);
            }
            $photos = $keep;
            $errs = [];
            foreach (uploaded_files('photos') as $f) {
                if (count($photos) >= 8) {
                    break;
                }
                try {
                    $photos[] = save_uploaded_image($f, SHOP_DIR);
                } catch (RuntimeException $ex) {
                    $errs[] = $ex->getMessage();
                }
            }
            $vals = [$cid, $name, mb_substr(trim(post('summary')), 0, 255) ?: null, mb_substr(trim(str_replace("\r\n", "\n", post('description'))), 0, 5000) ?: null,
                     $price, $oldPrice, mb_substr(trim(post('sizes')), 0, 500) ?: null, isset(SHOP_STOCK[post('stock')]) ? post('stock') : 'in',
                     $photos ? json_encode($photos) : null, post('is_visible') === '1' ? 1 : 0, post('is_featured') === '1' ? 1 : 0];
            if ($old) {
                q('UPDATE shop_items SET category_id = ?, name = ?, summary = ?, description = ?, price = ?, old_price = ?, sizes = ?, stock = ?, photos = ?, is_visible = ?, is_featured = ?, updated_at = NOW() WHERE id = ?',
                    array_merge($vals, [$id]));
            } else {
                $vals[] = 1 + (int) q_value('SELECT COALESCE(MAX(sort), 0) FROM shop_items WHERE category_id <=> ?', [$cid]);
                q('INSERT INTO shop_items (category_id, name, summary, description, price, old_price, sizes, stock, photos, is_visible, is_featured, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', $vals);
                $id = (int) db()->lastInsertId();
            }
            tr_auto_entity('shop', 0);   // jei įjungtas automatinis vertimas - EN / RU atsiranda patys
            flash($errs ? 'err' : 'ok', $errs ? implode(' ', $errs) : t('Prekė išsaugota.'));
            redirect($errs ? 'admin/parduotuve.php?preke=' . $id : 'admin/parduotuve.php#p' . $id);
        case 'item_toggle':   // 👁 rodoma / paslėpta
            q('UPDATE shop_items SET is_visible = 1 - is_visible, updated_at = NOW() WHERE id = ?', [(int) post('id')]);
            $back .= '#p' . (int) post('id');
            break;
        case 'item_copy':
            if ($it = shop_item((int) post('id'))) {
                q('INSERT INTO shop_items (category_id, name, summary, description, price, old_price, sizes, stock, is_visible, is_featured, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?)',
                    [$it['category_id'], mb_substr($it['name'] . ' ' . t('(kopija)'), 0, 120), $it['summary'], $it['description'], $it['price'], $it['old_price'], $it['sizes'], $it['stock'], (int) $it['sort'] + 1]);
                $nid = (int) db()->lastInsertId();
                flash('ok', t('Nukopijuota (paslėpta, be nuotraukų) - pataisykite ir parodykite.'));
                redirect('admin/parduotuve.php?preke=' . $nid);
            }
            break;
        case 'item_delete':
            q('UPDATE shop_items SET deleted_at = NOW() WHERE id = ?', [(int) post('id')]);
            flash('ok', t('Prekė ištrinta. Ją galima grąžinti apačioje („Ištrintos prekės“).'));
            break;
        case 'item_restore':
            q('UPDATE shop_items SET deleted_at = NULL, is_visible = 0 WHERE id = ?', [(int) post('id')]);
            flash('ok', t('Prekė grąžinta (paslėpta) - patikrinkite ir parodykite.'));
            $back .= '#p' . (int) post('id');
            break;
        case 'order_status':
            $oid = (int) post('id');
            shop_order_status($oid, post('status'));
            if (post('staff_note') !== '' || isset($_POST['staff_note'])) {
                q('UPDATE shop_orders SET staff_note = ? WHERE id = ?', [mb_substr(trim(post('staff_note')), 0, 2000) ?: null, $oid]);
            }
            flash('ok', t('Užsakymas atnaujintas.'));
            redirect('admin/parduotuve.php?skiltis=uzsakymai' . (get('b') ? '&b=' . rawurlencode(get('b')) : '') . '#u' . $oid);
        case 'order_invoice':   // sąskaita faktūra iš užsakymo (juodraštis - peržiūrėti ir patvirtinti Sąskaitose)
            if (can('invoices', $me) && invoices_ready() && ($o = shop_order_get((int) post('id')))) {
                $iid = $o['invoice_id'] && q_value('SELECT 1 FROM invoices WHERE id = ?', [(int) $o['invoice_id']]) ? (int) $o['invoice_id'] : invoice_from_order($o, $me);
                redirect('admin/saskaitos.php?id=' . $iid);
            }
            break;
        case 'settings':
            set_site_setting('shop_open', post('shop_open') === '1' ? '1' : '0');
            set_site_setting('shop_info', mb_substr(trim(str_replace("\r\n", "\n", post('shop_info'))), 0, 1000));
            flash('ok', post('shop_open') === '1' ? t('Parduotuvė atidaryta lankytojams.') : t('Parduotuvė uždaryta lankytojams - ją matote tik jūs.'));
            redirect('admin/parduotuve.php?skiltis=nustatymai');
    }
    redirect($back);
}

$cats = shop_categories();
$catIds = array_map('intval', array_column($cats, 'id'));
$newOrders = shop_new_orders_count();

/** Viena prekė sąraše: ⠿, nuotrauka, pavadinimas, kaina, ženkliukai, veiksmai */
function shop_admin_row(array $it, array $cats): string
{
    $ph = shop_photos($it);
    $cat = null;
    foreach ($cats as $c) {
        if ((int) $c['id'] === (int) $it['category_id']) {
            $cat = $c;
        }
    }
    $sz = shop_sizes($it);
    ob_start(); ?>
    <li class="sa-item<?= (int) $it['is_visible'] ? '' : ' is-hidden' ?>" data-id="<?= (int) $it['id'] ?>" id="p<?= (int) $it['id'] ?>">
      <span class="sa-drag" title="<?= te('Tempkite į kitą vietą ar kategoriją') ?>" aria-hidden="true">⠿</span>
      <?= $ph ? '<img class="sa-ph" src="' . e(shop_photo_url($ph[0])) . '" alt="">' : '<span class="sa-ph sa-ic" aria-hidden="true">' . e(shop_icon($cat)) . '</span>' ?>
      <span class="sa-t"><a href="?preke=<?= (int) $it['id'] ?>"><b><?= e($it['name']) ?></b></a>
        <span class="small muted"><?= $it['price'] !== null ? e(shop_money($it['price'])) : te('be kainos') ?><?= $sz ? ' · ' . e(implode(', ', $sz)) : '' ?></span>
        <span class="sa-badges"><?php if (!(int) $it['is_visible']): ?><span class="badge"><?= te('paslėpta') ?></span><?php endif; ?>
          <?php if ($it['stock'] !== 'in'): ?><span class="badge badge-warn"><?= te(SHOP_STOCK[$it['stock']]) ?></span><?php endif; ?>
          <?php if ((int) $it['is_featured']): ?><span class="badge badge-pink">⭐</span><?php endif; ?>
          <?php if ($it['price'] === null && (int) $it['is_visible']): ?><span class="badge badge-warn"><?= te('įrašykite kainą') ?></span><?php endif; ?></span></span>
      <span class="sa-act">
        <button type="button" class="icon-btn" data-mv="-1" title="<?= te('Aukščiau') ?>" aria-label="<?= te('Aukščiau') ?>">↑</button>
        <button type="button" class="icon-btn" data-mv="1" title="<?= te('Žemiau') ?>" aria-label="<?= te('Žemiau') ?>">↓</button>
        <form method="post" class="inline"><?= csrf_field() ?><input type="hidden" name="action" value="item_toggle"><input type="hidden" name="id" value="<?= (int) $it['id'] ?>">
          <button class="btn btn-ghost btn-sm" type="submit" title="<?= (int) $it['is_visible'] ? te('Paslėpti nuo pirkėjų') : te('Rodyti pirkėjams') ?>"><span><?= (int) $it['is_visible'] ? te('Slėpti') : te('Rodyti') ?></span></button></form>
        <a class="btn btn-ghost btn-sm" href="?preke=<?= (int) $it['id'] ?>"><span><?= te('Keisti') ?></span></a>
      </span>
    </li>
    <?php
    return (string) ob_get_clean();
}

// ---------- Vienos prekės forma ----------
if (($pp = get('preke')) !== '') {
    $it = $pp === 'nauja' ? null : shop_item((int) $pp);
    if ($pp !== 'nauja' && (!$it || $it['deleted_at'] !== null)) {
        not_found();
    }
    $it = $it ?: ['id' => 0, 'category_id' => (int) get('kat') ?: ($catIds[0] ?? null), 'name' => '', 'summary' => '', 'description' => '', 'price' => null, 'old_price' => null,
                  'sizes' => '', 'stock' => 'in', 'photos' => null, 'is_visible' => 1, 'is_featured' => 0];
    $photos = shop_photos($it);
    page_start($it['id'] ? t('Keisti prekę') : t('Nauja prekė'), ['admin' => true]);
    ?>
    <p class="small"><a href="<?= url('admin/parduotuve.php') . ($it['id'] ? '#p' . (int) $it['id'] : '') ?>"><?= te('← Visos prekės') ?></a></p>
    <div class="page-head"><h1 class="styled"><?= $it['id'] ? e($it['name']) : te('Nauja prekė') ?></h1></div>
    <form method="post" enctype="multipart/form-data" class="panel card form shop-item-form" id="shopItem">
      <?= csrf_field() ?><input type="hidden" name="action" value="item_save"><input type="hidden" name="id" value="<?= (int) $it['id'] ?>">
      <div class="form-row">
        <label><?= te('Pavadinimas') ?> <input name="name" required maxlength="120" value="<?= e($it['name']) ?>" placeholder="<?= te('pvz. Kimono vaikams') ?>"></label>
        <label><?= te('Kategorija (vieta parduotuvėje)') ?>
          <select name="category_id"><option value="0"><?= te('Be kategorijos') ?></option>
            <?php foreach ($cats as $c): ?><option value="<?= (int) $c['id'] ?>"<?= (int) $c['id'] === (int) $it['category_id'] ? ' selected' : '' ?>><?= e(shop_icon($c) . ' ' . $c['name']) ?></option><?php endforeach; ?></select></label>
      </div>
      <label><?= te('Trumpai') ?> <span class="hint"><?= te('viena eilutė po pavadinimu') ?></span><input name="summary" maxlength="255" value="<?= e((string) $it['summary']) ?>" placeholder="<?= te('pvz. Baltas karate kimono, medvilnė') ?>"></label>
      <label><?= te('Aprašymas') ?> <span class="hint"><?= te('rodoma paspaudus „Daugiau“') ?></span><textarea name="description" rows="4" maxlength="5000"><?= e((string) $it['description']) ?></textarea></label>
      <div class="form-row">
        <label><?= te('Kaina, €') ?> <span class="hint"><?= te('tuščia - „Kaina tikslinama“') ?></span><input name="price" inputmode="decimal" maxlength="10" value="<?= e($it['price'] !== null ? str_replace('.', ',', rtrim(rtrim((string) $it['price'], '0'), '.')) : '') ?>"></label>
        <label><?= te('Sena kaina, €') ?> <span class="hint"><?= te('nebūtina - rodoma perbraukta') ?></span><input name="old_price" inputmode="decimal" maxlength="10" value="<?= e($it['old_price'] !== null ? str_replace('.', ',', rtrim(rtrim((string) $it['old_price'], '0'), '.')) : '') ?>"></label>
        <label><?= te('Ar yra') ?> <select name="stock"><?php foreach (SHOP_STOCK as $k => $l): ?><option value="<?= $k ?>"<?= $it['stock'] === $k ? ' selected' : '' ?>><?= te($l) ?></option><?php endforeach; ?></select></label>
      </div>
      <label><?= te('Dydžiai') ?> <span class="hint"><?= te('per kablelį; tuščia - be dydžio') ?></span><input name="sizes" maxlength="500" value="<?= e((string) $it['sizes']) ?>" placeholder="<?= te('pvz. 110, 120, 130, 140 arba XS, S, M, L') ?>"></label>
      <div class="sa-photos">
        <div class="kicker"><?= te('Nuotraukos') ?> <span class="hint"><?= te('pirmoji - pagrindinė; iki 8') ?></span></div>
        <?php if ($photos): ?>
          <ul class="sa-photo-list" id="saPhotos">
            <?php foreach ($photos as $ph): ?>
              <li><img src="<?= e(shop_photo_url($ph)) ?>" alt=""><input type="hidden" name="photo_order[]" value="<?= e($ph) ?>">
                <span class="sa-photo-act"><button type="button" class="icon-btn" data-ph="-1" aria-label="<?= te('Į priekį') ?>" title="<?= te('Į priekį') ?>">←</button><button type="button" class="icon-btn danger" data-ph="x" aria-label="<?= te('Išimti') ?>" title="<?= te('Išimti') ?>"><?= icon('trash') ?></button></span></li>
            <?php endforeach; ?>
          </ul>
        <?php endif; ?>
        <?= file_drop('photos[]', '.jpg,.jpeg,.png,.webp', t('Pridėti nuotraukų'), t('JPG, PNG ar WEBP - galima nutempti čia'), true) ?>
      </div>
      <div class="row" style="gap:16px; flex-wrap:wrap;">
        <label class="check"><input type="checkbox" name="is_visible" value="1"<?= (int) $it['is_visible'] ? ' checked' : '' ?>><span><?= te('Rodyti pirkėjams') ?></span></label>
        <label class="check"><input type="checkbox" name="is_featured" value="1"<?= (int) $it['is_featured'] ? ' checked' : '' ?>><span><?= te('⭐ Rekomenduojame (ir parduotuvės viršuje)') ?></span></label>
      </div>
      <div class="row" style="gap:8px; flex-wrap:wrap;">
        <button class="btn btn-primary" type="submit"><?= te('Išsaugoti') ?></button>
        <a class="btn btn-ghost" href="<?= url('admin/parduotuve.php') ?>"><?= te('Atšaukti') ?></a>
        <?php if ($it['id']): ?>
          <button class="btn btn-ghost" type="submit" form="itCopy"><?= icon('copy') ?> <span><?= te('Kopijuoti') ?></span></button>
          <button class="btn btn-ghost danger-text" type="submit" form="itDel"><?= icon('trash') ?> <span><?= te('Ištrinti') ?></span></button>
        <?php endif; ?>
      </div>
    </form>
    <?php if ($it['id']): ?>
      <form method="post" id="itCopy" hidden><?= csrf_field() ?><input type="hidden" name="action" value="item_copy"><input type="hidden" name="id" value="<?= (int) $it['id'] ?>"></form>
      <form method="post" id="itDel" hidden onsubmit="return confirm(this.dataset.q)" data-q="<?= e(t('Ištrinti prekę „{n}“? Ją bus galima grąžinti.', ['n' => $it['name']])) ?>"><?= csrf_field() ?><input type="hidden" name="action" value="item_delete"><input type="hidden" name="id" value="<?= (int) $it['id'] ?>"></form>
    <?php endif; ?>
    <script>
    (function () {   // nuotraukos: ← į priekį (pirmoji - pagrindinė), išimti
      var ul = document.getElementById('saPhotos'); if (!ul) return;
      ul.addEventListener('click', function (e) {
        var b = e.target.closest('[data-ph]'); if (!b) return;
        var li = b.closest('li');
        if (b.dataset.ph === 'x') { li.remove(); } else if (li.previousElementSibling) { ul.insertBefore(li, li.previousElementSibling); }
      });
    })();
    </script>
    <?php
    page_end();
    exit;
}

page_start(t('Parduotuvė'), ['admin' => true]);
?>
<div class="page-head">
  <h1 class="styled"><?= te('Parduotuvė') ?></h1>
  <p><?= te('Prekės, jų kategorijos ir vieta parduotuvėje, užsakymai.') ?></p>
</div>
<nav class="top-tabs" aria-label="<?= te('Parduotuvė') ?>">
  <a href="<?= url('admin/parduotuve.php') ?>" class="<?= $tab === 'prekes' ? 'active' : '' ?>"><?= te('Prekės') ?></a>
  <a href="<?= url('admin/parduotuve.php?skiltis=uzsakymai') ?>" class="<?= $tab === 'uzsakymai' ? 'active' : '' ?>"><?= te('Užsakymai') ?><?= $newOrders ? ' <span class="count-badge">' . $newOrders . '</span>' : '' ?></a>
  <a href="<?= url('admin/parduotuve.php?skiltis=nustatymai') ?>" class="<?= $tab === 'nustatymai' ? 'active' : '' ?>"><?= te('Nustatymai') ?></a>
</nav>

<?php if ($tab === 'nustatymai'): ?>
  <form method="post" class="panel card form">
    <?= csrf_field() ?><input type="hidden" name="action" value="settings">
    <label class="check"><input type="checkbox" name="shop_open" value="1"<?= shop_open() ? ' checked' : '' ?>><span><b><?= te('Parduotuvė atidaryta lankytojams') ?></b> - <?= te('meniu atsiranda „Parduotuvė“ (vaikų prisijungimams - ne)') ?></span></label>
    <label><?= te('Tekstas parduotuvės viršuje') ?> <span class="hint"><?= te('pvz. kaip atsiimti ir apmokėti; tuščia - bendras tekstas') ?></span>
      <textarea name="shop_info" rows="3" maxlength="1000" placeholder="<?= te('Išsirinkite prekes ir pateikite užsakymą - susisieksime dėl dydžio, apmokėjimo ir atsiėmimo.') ?>"><?= e((string) site_setting('shop_info', '')) ?></textarea></label>
    <div><button class="btn btn-primary" type="submit"><?= te('Išsaugoti') ?></button> <a class="btn btn-ghost" href="<?= url('parduotuve.php') ?>"><?= te('Peržiūrėti parduotuvę →') ?></a></div>
    <p class="small muted"><?= te('Apie naują užsakymą pranešama administratoriams (🔔 ir „Reikia padaryti“). Pirkėjas gauna patvirtinimą el. paštu, jei jį įrašė. Mokėjimo internetu dar nėra.') ?></p>
  </form>
<?php page_end(); exit; endif; ?>

<?php if ($tab === 'uzsakymai'):
    $b = in_array(get('b'), ['aktyvus', 'done', 'cancelled', 'visi'], true) ? get('b') : ($newOrders ? 'new' : 'aktyvus');
    $where = ['new' => "status = 'new'", 'aktyvus' => "status IN ('new', 'confirmed', 'paid')", 'done' => "status = 'done'", 'cancelled' => "status = 'cancelled'", 'visi' => '1'][$b];
    $orders = q_all("SELECT * FROM shop_orders WHERE $where ORDER BY created_at DESC LIMIT 200"); ?>
  <nav class="chip-tabs sa-filter" aria-label="<?= te('Užsakymų būsena') ?>">
    <?php foreach (['new' => t('Nauji') . ($newOrders ? ' (' . $newOrders . ')' : ''), 'aktyvus' => t('Neatiduoti'), 'done' => t('Atiduoti'), 'cancelled' => t('Atšaukti'), 'visi' => t('Visi')] as $k => $l): ?>
      <a class="chip-tab<?= $b === $k ? ' active' : '' ?>" href="?skiltis=uzsakymai&amp;b=<?= $k ?>"><?= e($l) ?></a>
    <?php endforeach; ?>
  </nav>
  <?php if (!$orders): ?><div class="panel card"><p class="muted" style="margin:0;"><?= te('Užsakymų nėra.') ?></p></div><?php endif; ?>
  <?php foreach ($orders as $o): $o['lines'] = json_decode((string) $o['items'], true) ?: []; ?>
    <article class="panel card sa-order<?= $o['status'] === 'new' ? ' is-new' : '' ?>" id="u<?= (int) $o['id'] ?>">
      <div class="row between sa-order-h">
        <div><b><?= te('Užsakymas Nr. {n}', ['n' => shop_order_no($o)]) ?></b> <span class="badge shop-st-<?= e($o['status']) ?>"><?= te(SHOP_ORDER_STATUS[$o['status']]) ?></span>
          <div class="small muted"><?= e(fmt_date(substr((string) $o['created_at'], 0, 10), true)) ?> <?= e(substr((string) $o['created_at'], 11, 5)) ?></div></div>
        <b class="sa-order-sum"><?= e(money_fmt((float) $o['total'])) ?></b>
      </div>
      <p class="sa-who"><b><?= e($o['name']) ?></b>
        <?= $o['phone'] ? ' · <a href="tel:' . e(preg_replace('/[^0-9+]/', '', (string) $o['phone'])) . '">' . e($o['phone']) . '</a>' : '' ?>
        <?= $o['email'] ? ' · <a href="mailto:' . e($o['email']) . '">' . e($o['email']) . '</a>' : '' ?></p>
      <?php if ($o['note']): ?><p class="sa-note">💬 <?= nl2br(e($o['note'])) ?></p><?php endif; ?>
      <table class="table shop-lines"><tbody>
        <?php foreach ($o['lines'] as $l): ?><tr><td><?= e($l['name']) ?><?= $l['size'] !== '' ? ' <span class="muted">(' . e($l['size']) . ')</span>' : '' ?></td><td class="num">× <?= (int) $l['qty'] ?></td><td class="num"><?= e(money_fmt($l['qty'] * $l['price'])) ?></td></tr><?php endforeach; ?>
      </tbody></table>
      <form method="post" class="sa-order-f">
        <?= csrf_field() ?><input type="hidden" name="action" value="order_status"><input type="hidden" name="id" value="<?= (int) $o['id'] ?>">
        <label class="sa-snote"><?= te('Pastaba sau') ?> <input name="staff_note" maxlength="2000" value="<?= e((string) $o['staff_note']) ?>" placeholder="<?= te('pvz. sumokėjo grynais, atiduoti antradienį') ?>"></label>
        <div class="row sa-order-btns">
          <?php foreach (['confirmed' => '✓ ' . t('Patvirtinti'), 'paid' => '💶 ' . t('Apmokėta'), 'done' => '📦 ' . t('Atiduota')] as $st => $lbl): ?>
            <button class="btn btn-sm <?= $o['status'] === $st ? 'btn-primary' : 'btn-ghost' ?>" type="submit" name="status" value="<?= $st ?>"><span><?= e($lbl) ?></span></button>
          <?php endforeach; ?>
          <?php if ($o['status'] !== 'cancelled'): ?><button class="btn btn-sm btn-ghost danger-text" type="submit" name="status" value="cancelled" onclick="return confirm(this.dataset.q)" data-q="<?= e(t('Atšaukti užsakymą Nr. {n}?', ['n' => shop_order_no($o)])) ?>"><span><?= te('Atšaukti') ?></span></button>
          <?php else: ?><button class="btn btn-sm btn-ghost" type="submit" name="status" value="new"><span><?= te('Grąžinti į naujus') ?></span></button><?php endif; ?>
          <?php if (can('invoices', $me) && invoices_ready()): ?>
            <button class="btn btn-sm btn-ghost" type="submit" name="action" value="order_invoice"><span><?= $o['invoice_id'] ? te('🧾 Sąskaita') : te('🧾 Išrašyti sąskaitą') ?></span></button>
          <?php endif; ?>
        </div>
      </form>
    </article>
  <?php endforeach; ?>
<?php page_end(); exit; endif; ?>

<?php // ---------- Prekės: kategorijos ir jų prekės (vieta - tempiant ⠿ arba ↑ ↓) ----------
$items = shop_items(false);
$deleted = q_all('SELECT * FROM shop_items WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC LIMIT 50');
$byCat = [];
foreach ($items as $it) {
    $cid = in_array((int) $it['category_id'], $catIds, true) ? (int) $it['category_id'] : 0;
    $byCat[$cid][] = $it;
}
?>
<div class="panel card sa-top">
  <span><?= te('Lankytojams') ?>: <?= shop_open() ? '<b class="ok-text">' . te('atidaryta') . '</b>' : '<b>' . te('🔒 uždaryta') . '</b> <span class="small muted">(' . te('mato tik administratorius') . ')</span>' ?></span>
  <span class="spacer"></span>
  <a class="btn btn-ghost btn-sm" href="<?= url('admin/parduotuve.php?skiltis=nustatymai') ?>"><?= shop_open() ? te('Nustatymai') : te('Atidaryti lankytojams') ?></a>
  <a class="btn btn-ghost btn-sm" href="<?= url('parduotuve.php') ?>"><?= te('Peržiūrėti parduotuvę →') ?></a>
  <?php if ($items): ?><a class="btn btn-ghost btn-sm" href="<?= url('admin/vertimai.php?e=shop') ?>"><?= te('🌐 Vertimai (EN / RU)') ?></a><?php endif; ?>
  <a class="btn btn-primary btn-sm" href="?preke=nauja"><?= icon('plus') ?> <span><?= te('Nauja prekė') ?></span></a>
</div>
<?php if (!$items && !$cats): ?>
  <div class="panel card sa-empty">
    <p><?= te('Parduotuvė tuščia. Galite pradėti nuo pavyzdžių (kimono, diržai, apsaugos, klubo atributika - be kainų) ir juos pataisyti, arba pridėti savo prekes.') ?></p>
    <form method="post" class="inline"><?= csrf_field() ?><input type="hidden" name="action" value="samples"><button class="btn btn-primary" type="submit"><?= te('+ Pridėti pavyzdines prekes') ?></button></form>
  </div>
<?php endif; ?>
<p class="small muted sa-hint"><?= te('Vieta parduotuvėje: tempkite ⠿ (ar spauskite ↑ ↓) - prekę galima perkelti ir į kitą kategoriją. Kategorijų tvarka - ↑ ↓ prie pavadinimo. Išsaugoma iš karto.') ?> <span id="saSaved" class="small" aria-live="polite"></span></p>
<div id="saBoard" data-save="<?= e(url('admin/parduotuve.php?tvarka=1')) ?>" data-csrf="<?= e(csrf_token()) ?>">
  <?php foreach (array_merge($cats, isset($byCat[0]) ? [['id' => 0, 'name' => t('Be kategorijos'), 'icon' => '📦']] : []) as $c): $cid = (int) $c['id']; $list = $byCat[$cid] ?? []; ?>
    <section class="panel card sa-cat" data-cat="<?= $cid ?>" id="k<?= $cid ?>">
      <div class="sa-cat-h">
        <h2><?= e(shop_icon($c)) ?> <?= e($c['name']) ?> <span class="small muted">(<?= count($list) ?>)</span></h2>
        <?php if ($cid): ?>
          <span class="sa-act">
            <button type="button" class="icon-btn" data-cmv="-1" title="<?= te('Kategorija aukščiau') ?>" aria-label="<?= te('Kategorija aukščiau') ?>">↑</button>
            <button type="button" class="icon-btn" data-cmv="1" title="<?= te('Kategorija žemiau') ?>" aria-label="<?= te('Kategorija žemiau') ?>">↓</button>
            <details class="sa-cat-edit"><summary class="btn btn-ghost btn-sm"><?= te('Pervadinti') ?></summary>
              <form method="post" class="sa-cat-form"><?= csrf_field() ?><input type="hidden" name="action" value="cat_save"><input type="hidden" name="id" value="<?= $cid ?>">
                <input name="icon" maxlength="8" value="<?= e((string) $c['icon']) ?>" class="sa-icon-in" aria-label="<?= te('Ženkliukas') ?>" placeholder="🥋">
                <input name="name" maxlength="80" required value="<?= e($c['name']) ?>" aria-label="<?= te('Pavadinimas') ?>">
                <button class="btn btn-primary btn-sm" type="submit"><?= te('Išsaugoti') ?></button></form>
              <?php if (!$list): ?><form method="post" class="inline" onsubmit="return confirm(this.dataset.q)" data-q="<?= e(t('Ištrinti kategoriją „{n}“?', ['n' => $c['name']])) ?>"><?= csrf_field() ?><input type="hidden" name="action" value="cat_delete"><input type="hidden" name="id" value="<?= $cid ?>"><button class="btn btn-ghost btn-sm danger-text" type="submit"><?= icon('trash') ?> <span><?= te('Ištrinti kategoriją') ?></span></button></form><?php endif; ?>
            </details>
          </span>
        <?php endif; ?>
      </div>
      <ul class="sa-list" data-cat="<?= $cid ?>">
        <?php foreach ($list as $it) { echo shop_admin_row($it, $cats); } ?>
      </ul>
      <?php if ($cid): ?><a class="btn btn-ghost btn-sm sa-add" href="?preke=nauja&amp;kat=<?= $cid ?>"><?= icon('plus') ?> <span><?= te('Prekė šioje kategorijoje') ?></span></a><?php endif; ?>
    </section>
  <?php endforeach; ?>
</div>
<details class="panel card sa-newcat"<?= $cats ? '' : ' open' ?>>
  <summary><b><?= te('+ Nauja kategorija') ?></b></summary>
  <form method="post" class="sa-cat-form" style="margin-top:10px;"><?= csrf_field() ?><input type="hidden" name="action" value="cat_save">
    <input name="icon" maxlength="8" class="sa-icon-in" placeholder="🥋" aria-label="<?= te('Ženkliukas') ?>">
    <input name="name" maxlength="80" required placeholder="<?= te('pvz. Apsaugos') ?>" aria-label="<?= te('Pavadinimas') ?>">
    <button class="btn btn-primary btn-sm" type="submit"><?= te('Pridėti') ?></button></form>
</details>
<?php if ($deleted): ?>
  <details class="panel card">
    <summary><b><?= te('Ištrintos prekės') ?></b> <span class="small muted">(<?= count($deleted) ?>)</span></summary>
    <ul class="list small" style="margin-top:8px;">
      <?php foreach ($deleted as $d): ?>
        <li class="row between"><span><?= e($d['name']) ?> <span class="muted"><?= e(fmt_date(substr((string) $d['deleted_at'], 0, 10))) ?></span></span>
          <form method="post" class="inline"><?= csrf_field() ?><input type="hidden" name="action" value="item_restore"><input type="hidden" name="id" value="<?= (int) $d['id'] ?>"><button class="btn btn-ghost btn-sm" type="submit"><?= te('Grąžinti') ?></button></form></li>
      <?php endforeach; ?>
    </ul>
  </details>
<?php endif; ?>
<script src="<?= e(asset_url('assets/shop-admin.js')) ?>" defer></script>
<?php
page_end();
