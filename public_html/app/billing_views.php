<?php
function billing_overview(string $ledger, string $filter): void
{
    $totals = q_one("SELECT SUM(GREATEST(0,total-COALESCE(received,0))) due,
        SUM(IF(due_date<CURDATE(),GREATEST(0,total-COALESCE(received,0)),0)) late,
        SUM(IF(total=received,total,0)) paid, SUM(GREATEST(0,COALESCE(received,0)-total)) `over`
        FROM invoices i $ledger WHERE status='issued' AND ledger_by IS NOT NULL");
    ?>
    <div class="bill-toolbar"><h2><?= te('Įmokų suvestinė') ?></h2>
      <a class="btn btn-ghost btn-sm" href="?eksportas=csv"><?= icon('download') ?> <?= te('Visos išrašytos · CSV') ?></a></div>
    <div class="bill-metrics">
    <?php foreach (['due'=>[t('Nesumokėta'),'bank'], 'late'=>[t('Iš jų vėluoja'),'history'],
            'paid'=>[t('Visiškai apmokėta'),'check'], 'over'=>[t('Permokos'),'receipt']] as $key=>[$title,$ic]): ?>
        <a href="?b=<?= $key ?>" class="bill-metric"<?= $key===$filter ? ' aria-current="true"' : '' ?>>
          <span><?= icon($ic) ?> <?= e($title) ?></span><strong><?= e(billing_money(billing_cents($totals[$key]))) ?></strong>
        </a>
    <?php endforeach; ?>
    </div>
    <?php
}

function billing_history(array $inv, bool $admin): void
{
    $id = (int)$inv['id'];
    if ($admin && empty($inv['ledger_by'])) {
        ?>
        <form class="panel card form" method="post"><?= csrf_field() ?>
          <input type="hidden" name="id" value="<?= $id ?>"><input type="hidden" name="action" value="ledger">
          <h3><?= te('Nesutikrinta') ?></h3>
          <?php $paid = !empty($inv['order_id']) && q_value('SELECT status FROM shop_orders WHERE id=?',[(int)$inv['order_id']]) === 'paid'; ?>
          <p><?= te('Sąskaita į skolą neįtraukta. Palyginkite su banko išrašu. Jei jau gavote įmoką, įrašykite ją čia.') ?></p>
          <?php if ($paid): ?><b><?= te('Užsakymas pažymėtas kaip apmokėtas. Įrašykite gautą įmoką.') ?></b><?php endif; ?>
          <div class="bill-form">
            <label><?= te('Įmokos data') ?><input type="date" name="paid_on" max="<?= date('Y-m-d') ?>" <?= $paid ? 'required' : '' ?>></label>
            <label><?= te('Gauta, €') ?><input name="amount" inputmode="decimal" maxlength="11" <?= $paid ? 'required' : '' ?>></label>
            <label><?= te('Pavedimo numeris') ?><input name="reference" maxlength="96" autocomplete="off" <?= $paid ? 'required' : '' ?>></label>
          </div>
          <button type="submit" class="btn btn-ghost"><?= te('Įtraukti į apskaitą') ?></button>
        </form>
        <?php return;
    }
    $all = q_all("SELECT * FROM invoice_payments WHERE invoice_id=? ORDER BY paid_on DESC,id DESC", [$id]);
    $sum = 0;
    foreach ($all as $row) {
        if (!$row['voided_at']) { $sum += billing_cents($row['amount']); }
    }
    $left = billing_cents($inv['total']) - $sum;
    ?>
    <section class="panel card bill-history">
      <div class="bill-toolbar"><h3><?= icon('bank') ?> <?= te('Mokėjimai') ?></h3>
        <span class="badge bill-state"><?= e(billing_label($inv + ['received'=>$sum/100])) ?></span>
      </div>
      <div class="bill-amounts"><span><?= te('Gauta') ?> <b><?= e(billing_money($sum)) ?></b></span>
         <span><?= $left < 0 ? te('Permoka') : te('Liko mokėti') ?> <b><?= e(billing_money(abs($left))) ?></b></span></div>
      <?php foreach ($all as $row): if (!$admin && $row['voided_at']) { continue; } ?>
        <div class="bill-entry">
          <span><?= e($row['paid_on']) ?></span><b><?= e(billing_money(billing_cents($row['amount']))) ?></b>
          <?php if ($admin): ?>
            <span class="muted"><?= e($row['reference']) ?></span>
            <?php if ($row['voided_at']): ?>
              <span class="danger-text"><?= te('Atšaukta') ?> · <?= e($row['void_reason']) ?></span>
            <?php else: ?>
              <details><summary><?= te('Taisyti') ?></summary>
                <form method="post" class="form"><?= csrf_field() ?>
                  <input type="hidden" name="action" value="void_payment">
                  <input type="hidden" name="payment_id" value="<?= (int)$row['id'] ?>"><input type="hidden" name="id" value="<?= $id ?>">
                  <label><?= te('Taisymo priežastis') ?><input name="reason" required maxlength="255"></label>
                  <button class="btn btn-ghost danger-text" type="submit"><?= te('Atšaukti įrašą') ?></button>
                  <small><?= te('Tai nepakeis pavedimo banke.') ?></small>
                </form>
              </details>
            <?php endif; ?>
          <?php endif; ?>
        </div>
      <?php endforeach; ?>
      <?php if ($admin): ?>
        <form method="post" class="form bill-form"><?= csrf_field() ?>
          <input type="hidden" name="id" value="<?= $id ?>"><input type="hidden" name="action" value="payment">
          <label><?= te('Įmokos data') ?><input type="date" name="paid_on" required max="<?= date('Y-m-d') ?>" value="<?= date('Y-m-d') ?>"></label>
          <label><?= te('Gauta, €') ?><input name="amount" inputmode="decimal" maxlength="11" required value="<?= $left>0 ? number_format($left/100,2,',','') : '' ?>"></label>
          <label><?= te('Pavedimo numeris') ?><input name="reference" maxlength="96" required autocomplete="off"></label>
          <button type="submit" class="btn btn-primary"><?= icon('plus') ?> <?= te('Įrašyti įmoką') ?></button>
        </form>
        <p class="small muted"><?= te('Įrašykite tik banke gautą sumą. Tas pats pavedimo numeris negali kartotis.') ?></p>
      <?php endif; ?>
    </section>
    <?php
}

function billing_month_view(): void
{
    $gid = (int)get('group_id');
    $ym = get('month') ?: date('Y-m');
    $fixed = get('fixed');
    $groups = q_all('SELECT id,name FROM training_groups WHERE is_active=1 ORDER BY sort_order,name');
    ?>
    <section class="panel card">
      <h2><?= te('Mėnesio mokestis') ?></h2>
      <p class="muted"><?= te('Vienas juodraštis šeimai grupėje. Palikite sumą tuščią skaičiavimui pagal lankomumą arba įrašykite fiksuotą sumą vienam nariui.') ?></p>
      <form class="form bill-form" method="get">
        <input type="hidden" name="skiltis" value="menesio">
        <label><?= te('Grupė') ?><select name="group_id" required><option value=""><?= te('Pasirinkite') ?></option>
          <?php foreach ($groups as $g): ?><option value="<?= (int)$g['id'] ?>"<?= (int)$g['id']===$gid ? ' selected' : '' ?>><?= e($g['name']) ?></option><?php endforeach; ?>
        </select></label>
        <label><?= te('Mėnuo') ?><input type="month" name="month" value="<?= e($ym) ?>" max="<?= date('Y-m') ?>" required></label>
        <label><?= te('Fiksuota suma, €') ?><input type="text" name="fixed" value="<?= e($fixed) ?>" inputmode="decimal" placeholder="<?= te('Pagal lankomumą') ?>"></label>
        <button type="submit" class="btn btn-primary"><?= te('Skaičiuoti') ?></button>
      </form>
    </section>
    <?php
    if (!$gid) { return; }
    try { $plan = billing_plan($gid,$ym,$fixed); }
    catch (DomainException $e) {
        echo '<p class="panel card">' . e($e->getMessage()) . ' <a href="' . e(url('admin/grupes.php?id=' . $gid)) . '">' . te('Grupės') . '</a></p>';
        return;
    }
    ?>
    <form method="post" class="panel card form bill-batch">
      <?= csrf_field() ?><input type="hidden" name="action" value="generate"><input type="hidden" name="month" value="<?= e($ym) ?>">
      <input type="hidden" name="fixed" value="<?= e($fixed) ?>">
      <input type="hidden" name="group_id" value="<?= $gid ?>"><input type="hidden" name="revision" value="<?= hash('sha256',serialize($plan)) ?>">
      <h3><?= e($plan['group']['name']) ?> · <?= e($ym) ?></h3>
      <p><?= $fixed!=='' ? te('Fiksuota suma, €') : te('Kaina už treniruotę (€)') ?> <b><?= invoice_money($plan['rate']['price']) ?></b>
        <?php if ($plan['rate']['cap']): ?> · <?= te('Daugiausia per mėnesį (€)') ?> <b><?= invoice_money($plan['rate']['cap']) ?></b><?php endif; ?></p>
      <p class="small muted"><?= $fixed!=='' ? te('Matote dabartinius grupės narius. Pasirinkite tik tuos, kurie šį mėnesį turi mokėti.') : te('Taikoma šiuo metu nustatyta kaina. Prieš kurdami juodraščius patikrinkite laikotarpį ir gavėjus.') ?></p>
      <?php if (!$plan['rows']): ?><p><?= $fixed!=='' ? te('Narių nėra.') : te('Šį mėnesį nepažymėta apsilankymų.') ?></p><?php endif; ?>
      <?php $some=false; foreach ($plan['rows'] as $mid=>$r): ?>
        <div class="bill-batch-row">
          <div><b><?= e($r['name']) ?></b><div class="small muted"><?= $fixed==='' ? te('Apsilankymai') . ' · ' . (int)$r['visits'] : '' ?><?= $r['moved'] ? ' · ' . te('Grupė pasikeitė') : '' ?></div></div>
          <?php if ($r['existing']): ?>
            <a href="?id=<?= (int)$r['existing'] ?>"><?= te('Atidaryti ankstesnę sąskaitą') ?></a>
          <?php else: ?>
            <b><?= e(billing_money(billing_cents($r['sum']))) ?></b>
            <?php if (!$r['options']): ?><span class="danger-text"><?= te('Patikrinkite mokėtoją.') ?></span>
            <?php else: $some=true; ?>
              <select name="payers[<?= (int)$mid ?>]" aria-label="<?= e(t('Mokėtojas') . ' · ' . $r['name']) ?>">
                <option value=""><?= te('Praleisti') ?></option>
                <?php foreach ($r['options'] as $payer=>$p): ?>
                  <option value="<?= (int)$payer ?>"<?= count($r['options'])===1 && !$r['moved'] && $fixed==='' ? ' selected' : '' ?>><?= e($p['name'] . ' · ' . $p['email']) ?></option>
                <?php endforeach; ?>
              </select>
            <?php endif; ?>
          <?php endif; ?>
        </div>
      <?php endforeach; ?>
      <?php if ($some): ?><button class="btn btn-primary" type="submit"><?= te('Kurti juodraščius') ?></button><?php endif; ?>
    </form>
    <?php
}

function billing_import_view(int $actor): void
{
    $preview = $_SESSION['bank_preview'] ?? null;
    if ($preview && ($preview['actor'] !== $actor || $preview['expires'] < time())) {
        unset($_SESSION['bank_preview']);
        $preview = null;
    }
    ?>
    <section class="panel card">
      <h2><?= te('Įmokų importas') ?></h2>
      <p><?= te('Paruoškite iki 200 įplaukų pagal pavyzdį. Tinka tik EUR. Stulpelius atskirkite kabliataškiais.') ?></p>
      <p><a download="karateka-imokos.csv" href="data:text/csv;charset=utf-8,%EF%BB%BFpavedimas%3Bdata%3Beur%3Bserija%3Bnumeris%0D%0A"><?= icon('download') ?> <?= te('Atsisiųsti tuščią CSV šabloną') ?></a></p>
      <form method="post" enctype="multipart/form-data" class="form">
        <?= csrf_field() ?><input type="hidden" name="action" value="preview">
        <label><?= te('CSV failas') ?><input type="file" name="bank" accept=".csv,text/csv"></label>
        <label><?= te('Arba įklijuokite eilutes su antrašte') ?>
        <textarea name="csv" dir="ltr" rows="4" placeholder="pavedimas;data;eur;serija;numeris&#10;TR-01;<?= date('Y-m-d') ?>;35,00;KA;0001"></textarea></label>
        <button class="btn btn-ghost" type="submit"><?= icon('eye') ?> <?= te('Peržiūrėti įmokas') ?></button>
      </form>
    </section>
    <?php if ($preview): ?>
    <form method="post" class="panel card form">
      <?= csrf_field() ?><input type="hidden" name="action" value="import"><input type="hidden" name="ticket" value="<?= e($preview['ticket']) ?>">
      <h2><?= te('Patikrinkite įmokas') ?></h2>
      <?php $sum=0; foreach ($preview['rows'] as $r): $p=$r['payment']; if (!$r['skip']) { $sum+=billing_cents($p['amount']); } ?>
        <div class="bill-entry">
          <span><?= e($p['date'] . ' · ' . $p['ref']) ?></span>
          <span><?= e(billing_reference($r['inv']) . ' · ' . $r['inv']['buyer_name']) ?></span>
          <b><?= e(billing_money(billing_cents($p['amount']))) ?></b>
          <?php if ($r['skip']): ?><span><?= te('Jau įrašyta') ?></span><?php endif; ?>
        </div>
      <?php endforeach; ?>
      <?php if ($sum > 0): ?><button type="submit" class="btn btn-primary"><?= te('Patvirtinti įmokas') ?> · <?= e(billing_money($sum)) ?></button><?php endif; ?>
    </form>
    <?php endif;
}
