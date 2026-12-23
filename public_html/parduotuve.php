<?php
// Parduotuvė (v2.16, Denis): kimono, diržai, apsaugos ir kt. pagal kategorijas ta tvarka, kurią nustatė administratorius.
// Krepšelis - šiame įrenginyje (assets/shop.js); užsakymas pateikiamas formoje, kaina tikrinama serveryje (app/shop.php).
// Mokėjimo internetu nėra - treneris susisiekia. Kol parduotuvė neatidaryta lankytojams, ją mato tik administratorius.
require __DIR__ . '/app/bootstrap.php';
$me = current_account();
$staff = can('shop', $me);
if (is_kid_login($me) || !shop_ready() || (!shop_open() && !$staff)) {
    not_found();
}

// Užsakymo pateikimas
if (is_post()) {
    csrf_check();
    $started = trial_form_started((string) ($_POST['ft'] ?? ''));
    if (post('website') !== '' || $started === null || time() - $started < 3) {   // spąstai robotams (kaip „Išbandyti“ formoje)
        error_log('parduotuve.php: atmesta kaip robotas (ip ' . client_ip() . ')');
        redirect('parduotuve.php');
    }
    $ip = client_ip();
    if ((int) q_value("SELECT COUNT(*) FROM form_submissions WHERE form = 'shop' AND ip = ? AND created_at > NOW() - INTERVAL 1 HOUR", [$ip]) >= SHOP_PER_HOUR && !$staff) {
        flash('err', t('Per daug užsakymų per trumpą laiką. Pabandykite vėliau arba parašykite mums.'));
        redirect('parduotuve.php#uzsakymas');
    }
    try {
        $o = shop_order_place((array) (json_decode(post('cart'), true) ?: []),
            ['name' => post('name'), 'phone' => post('phone'), 'email' => post('email'), 'note' => post('note')], $me);
        q("INSERT INTO form_submissions (form, ip, email) VALUES ('shop', ?, ?)", [$ip, (string) ($o['email'] ?? '')]);
        redirect('parduotuve.php?uzsakymas=' . $o['token']);
    } catch (RuntimeException $ex) {
        $_SESSION['shop_form'] = ['name' => post('name'), 'phone' => post('phone'), 'email' => post('email'), 'note' => post('note')];
        flash('err', $ex->getMessage());
        redirect('parduotuve.php#uzsakymas');
    }
}

// Ačiū: užsakymas pagal asmeninę nuorodą
if (($tok = get('uzsakymas')) !== '') {
    $o = preg_match('/^[a-f0-9]{24}$/', $tok) ? q_one('SELECT * FROM shop_orders WHERE token = ?', [$tok]) : null;
    if (!$o) {
        not_found();
    }
    $o['lines'] = json_decode((string) $o['items'], true) ?: [];
    page_start(t('Užsakymas Nr. {n}', ['n' => shop_order_no($o)]), ['noindex' => true, 'section' => 'parduotuve', 'narrow' => true]);
    ?>
    <div class="shop-page">
      <div class="panel card shop-thanks">
        <div class="kicker"><?= te('Parduotuvė') ?></div>
        <h1 class="styled"><?= te('Ačiū! Užsakymas Nr. {n}', ['n' => shop_order_no($o)]) ?></h1>
        <p><?= te('Susisieksime dėl dydžio, apmokėjimo ir atsiėmimo.') ?><?= $o['email'] ? ' ' . te('Patvirtinimą išsiuntėme el. paštu.') : '' ?></p>
        <p><span class="badge shop-st-<?= e($o['status']) ?>"><?= te(SHOP_ORDER_STATUS[$o['status']] ?? $o['status']) ?></span> <span class="small muted"><?= e(fmt_date(substr((string) $o['created_at'], 0, 10), true)) ?></span></p>
        <table class="table shop-lines">
          <tbody>
          <?php foreach ($o['lines'] as $l): ?>
            <tr><td><?= e(tr_text($l['name'])) ?><?= $l['size'] !== '' ? ' <span class="muted">(' . e($l['size']) . ')</span>' : '' ?></td><td class="num">× <?= (int) $l['qty'] ?></td><td class="num"><?= e(money_fmt($l['qty'] * $l['price'])) ?></td></tr>
          <?php endforeach; ?>
          </tbody>
          <tfoot><tr><th colspan="2"><?= te('Iš viso') ?></th><th class="num"><?= e(money_fmt((float) $o['total'])) ?></th></tr></tfoot>
        </table>
        <p><a class="btn btn-ghost" href="<?= url('parduotuve.php') ?>"><?= te('← Į parduotuvę') ?></a></p>
      </div>
    </div>
    <script>try { localStorage.removeItem('karateka-krepselis-v1'); } catch (e) {}</script>
    <?php
    page_end();
    exit;
}

$cats = shop_categories();
$items = shop_items(true);
$byCat = [];
foreach ($items as $it) {
    $byCat[(int) $it['category_id']][] = $it;
}
$catIds = array_map('intval', array_column($cats, 'id'));
$loose = [];
foreach ($byCat as $cid => $list) {
    if (!in_array($cid, $catIds, true)) {
        $loose = array_merge($loose, $list);   // be kategorijos - pabaigoje „Kita“
    }
}
$featured = array_values(array_filter($items, function ($it) { return (int) $it['is_featured'] === 1; }));
$catById = [];
foreach ($cats as $c) {
    $catById[(int) $c['id']] = $c;
}
$data = [];
foreach ($items as $it) {
    $ph = shop_photos($it);
    $data[(int) $it['id']] = ['n' => tr_text($it['name']), 'p' => $it['price'] !== null ? (float) $it['price'] : null, 'sz' => shop_sizes($it),
        'st' => $it['stock'], 'ph' => $ph ? shop_photo_url($ph[0]) : '', 'ic' => shop_icon($catById[(int) $it['category_id']] ?? null)];
}
$form = $_SESSION['shop_form'] ?? [];
unset($_SESSION['shop_form']);
$prefill = ['name' => $form['name'] ?? ($me ? trim($me['first_name'] . ' ' . $me['last_name']) : ''), 'email' => $form['email'] ?? ($me && !is_kid_login($me) ? (string) $me['email'] : ''),
            'phone' => $form['phone'] ?? (string) ($me['phone'] ?? ''), 'note' => $form['note'] ?? ''];
$info = trim((string) site_setting('shop_info', ''));

/** Prekės kortelė */
function shop_card(array $it, array $catById): string
{
    $ph = shop_photos($it);
    $sizes = shop_sizes($it);
    $cat = $catById[(int) $it['category_id']] ?? null;
    $canBuy = $it['price'] !== null && $it['stock'] !== 'out';
    ob_start(); ?>
    <article class="shop-card<?= (int) $it['is_featured'] ? ' is-featured' : '' ?>" data-id="<?= (int) $it['id'] ?>">
      <div class="shop-ph">
        <?php if ($ph): ?><img src="<?= e(shop_photo_url($ph[0])) ?>" alt="<?= e(tr_text($it['name'])) ?>" loading="lazy" data-main>
        <?php else: ?><span class="shop-ph-ic" aria-hidden="true"><?= e(shop_icon($cat)) ?></span><?php endif; ?>
        <?php if ($it['stock'] !== 'in'): ?><span class="shop-badge st-<?= e($it['stock']) ?>"><?= te(SHOP_STOCK[$it['stock']]) ?></span><?php endif; ?>
        <?php if ((int) $it['is_featured']): ?><span class="shop-badge st-star"><?= te('⭐ Rekomenduojame') ?></span><?php endif; ?>
      </div>
      <div class="shop-body">
        <h3><?= e(tr_text($it['name'])) ?></h3>
        <?php if ($it['summary']): ?><p class="shop-sum"><?= e(tr_text($it['summary'])) ?></p><?php endif; ?>
        <div class="shop-price"><?= $it['price'] !== null ? '<b>' . e(shop_money($it['price'])) . '</b>' : '<span class="muted">' . te('Kaina tikslinama') . '</span>' ?>
          <?= $it['old_price'] !== null && $it['price'] !== null && (float) $it['old_price'] > (float) $it['price'] ? '<s>' . e(shop_money($it['old_price'])) . '</s>' : '' ?></div>
        <?php if (trim((string) $it['description']) !== '' || count($ph) > 1): ?>
          <details class="shop-more"><summary><?= te('Daugiau') ?></summary>
            <?php if (trim((string) $it['description']) !== ''): ?><div class="shop-desc"><?= nl2br(e(tr_text($it['description']))) ?></div><?php endif; ?>
            <?php if (count($ph) > 1): ?><div class="shop-thumbs"><?php foreach ($ph as $i => $p): ?><button type="button" class="shop-thumb<?= $i === 0 ? ' on' : '' ?>" data-src="<?= e(shop_photo_url($p)) ?>" aria-label="<?= te('Nuotrauka') ?> <?= $i + 1 ?>"><img src="<?= e(shop_photo_url($p)) ?>" alt="" loading="lazy"></button><?php endforeach; ?></div><?php endif; ?>
          </details>
        <?php endif; ?>
        <div class="shop-buy">
          <?php if ($sizes): ?><select class="shop-size" aria-label="<?= te('Dydis') ?>"<?= $canBuy ? '' : ' disabled' ?>><option value=""><?= te('Dydis') ?></option><?php foreach ($sizes as $s): ?><option><?= e($s) ?></option><?php endforeach; ?></select><?php endif; ?>
          <button type="button" class="btn btn-primary shop-add"<?= $canBuy ? '' : ' disabled' ?>><?= $it['stock'] === 'out' ? te('Nėra') : te('Į krepšelį') ?></button>
        </div>
      </div>
    </article>
    <?php
    return (string) ob_get_clean();
}

page_start(t('Parduotuvė'), ['description' => t('Klubo parduotuvė: kimono, diržai, apsaugos ir kita karate įranga.'), 'section' => 'parduotuve']);
?>
<div class="shop-page">
  <div class="page-head">
    <h1 class="styled"><?= te('Parduotuvė') ?></h1>
    <p><?= $info !== '' ? nl2br(e(tr_text($info))) : te('Išsirinkite prekes ir pateikite užsakymą - susisieksime dėl dydžio, apmokėjimo ir atsiėmimo.') ?></p>
  </div>
  <?php if ($staff): ?>
    <div class="staff-bar"><span class="staff-bar-label"><?= te('Administratoriui') ?></span>
      <a class="btn btn-sm btn-primary" href="<?= url('admin/parduotuve.php') ?>"><?= te('✎ Tvarkyti prekes') ?></a>
      <a class="btn btn-sm btn-ghost" href="<?= url('admin/parduotuve.php?skiltis=uzsakymai') ?>"><?= te('Užsakymai') ?><?= ($nn = shop_new_orders_count()) ? ' <span class="count-badge">' . $nn . '</span>' : '' ?></a>
    </div>
    <?php if (!shop_open()): ?><div class="flash flash-info"><?= te('Parduotuvė lankytojams dar uždaryta - ją matote tik jūs.') ?> <a href="<?= url('admin/parduotuve.php?skiltis=nustatymai') ?>"><?= te('Atidaryti lankytojams →') ?></a></div><?php endif; ?>
  <?php endif; ?>

  <?php if (!$items): ?>
    <div class="panel card"><p class="muted" style="margin:0;"><?= te('Prekių dar nėra.') ?></p></div>
  <?php else: ?>
    <nav class="shop-cats" aria-label="<?= te('Kategorijos') ?>">
      <?php if ($featured): ?><a href="#rekomenduojame"><?= te('⭐ Rekomenduojame') ?></a><?php endif; ?>
      <?php foreach ($cats as $c): if (!empty($byCat[(int) $c['id']])): ?><a href="#k<?= (int) $c['id'] ?>"><?= e(shop_icon($c)) ?> <?= e(tr_text($c['name'])) ?></a><?php endif; endforeach; ?>
      <?php if ($loose): ?><a href="#kita"><?= te('Kita') ?></a><?php endif; ?>
    </nav>
    <?php if ($featured): ?>
      <section class="shop-sec" id="rekomenduojame"><h2><?= te('⭐ Rekomenduojame') ?></h2><div class="shop-grid"><?php foreach ($featured as $it) { echo shop_card($it, $catById); } ?></div></section>
    <?php endif; ?>
    <?php foreach ($cats as $c): if (!empty($byCat[(int) $c['id']])): ?>
      <section class="shop-sec" id="k<?= (int) $c['id'] ?>"><h2><?= e(shop_icon($c)) ?> <?= e(tr_text($c['name'])) ?></h2>
        <div class="shop-grid"><?php foreach ($byCat[(int) $c['id']] as $it) { echo shop_card($it, $catById); } ?></div></section>
    <?php endif; endforeach; ?>
    <?php if ($loose): ?>
      <section class="shop-sec" id="kita"><h2><?= te('Kita') ?></h2><div class="shop-grid"><?php foreach ($loose as $it) { echo shop_card($it, $catById); } ?></div></section>
    <?php endif; ?>
  <?php endif; ?>

  <section class="panel card shop-order" id="uzsakymas" hidden>
    <h2><?= te('🛒 Krepšelis') ?></h2>
    <ul class="shop-cart" id="shopCart"></ul>
    <p class="shop-total"><?= te('Iš viso') ?>: <b id="shopTotal">0 €</b></p>
    <form method="post" class="form shop-form" id="shopForm">
      <?= trial_form_guard() ?>
      <input type="hidden" name="cart" id="shopCartField">
      <div class="form-row">
        <label><?= te('Vardas, pavardė') ?> <input name="name" required maxlength="120" autocomplete="name" value="<?= e($prefill['name']) ?>"></label>
        <label><?= te('Telefonas') ?> <input name="phone" type="tel" maxlength="40" autocomplete="tel" value="<?= e($prefill['phone']) ?>"></label>
        <label><?= te('El. paštas') ?> <input name="email" type="email" maxlength="190" autocomplete="email" value="<?= e($prefill['email']) ?>"></label>
      </div>
      <label><?= te('Pastaba') ?> <textarea name="note" rows="2" maxlength="2000" placeholder="<?= te('pvz. kam (vaiko vardas), ūgis, diržo spalva, kada patogu atsiimti') ?>"><?= e($prefill['note']) ?></textarea></label>
      <p class="small muted"><?= te('Telefonas arba el. paštas - kad galėtume susisiekti dėl užsakymo.') ?> <a href="<?= url('privatumas.php') ?>"><?= te('Privatumo politika') ?></a></p>
      <p class="shop-err" id="shopErr" role="alert" hidden></p>
      <button class="btn btn-primary" type="submit"><?= te('Pateikti užsakymą') ?></button>
    </form>
  </section>
  <div class="shop-cartbar" id="shopBar" hidden>
    <span class="shop-cartbar-t">🛒 <b id="shopBarN">0</b> · <b id="shopBarSum">0 €</b></span>
    <a class="btn btn-primary" href="#uzsakymas"><?= te('Užsakyti') ?></a>
  </div>
</div>
<script>window.SHOP = <?= json_encode(['items' => $data ?: new stdClass(), 'T' => [
    'size' => t('Pasirinkite dydį.'), 'added' => t('Įdėta į krepšelį ✓'), 'remove' => t('Išimti'), 'empty' => t('Krepšelis tuščias.'), 'contact' => t('Įrašykite telefoną arba el. paštą.'),
    'gone' => t('Šios prekės nebėra - išimta iš krepšelio.')]], JSON_UNESCAPED_UNICODE | JSON_HEX_TAG) ?>;</script>
<script src="<?= e(asset_url('assets/shop.js')) ?>" defer></script>
<?php
page_end();
