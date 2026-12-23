<?php
// Viena šeima, vienas ryšio tikrinimas tiek sąrašui, tiek PDF.
require __DIR__ . '/app/bootstrap.php';
$a = require_login();
if (!billing_eligible($a)) { not_found(); }
header('Cache-Control: private, no-store');
if (get('pdf') !== '') {
    $id = (int)get('pdf');
    $inv = billing_family($a,$id)[0] ?? null;
    if (!$inv) { not_found(); }
    $inv['lines'] = json_decode($inv['items'],true) ?: [];
    $inv['seller_data'] = json_decode($inv['seller'],true) ?: [];
    header('Content-Type: application/pdf');
    header('Content-Disposition: inline; filename="' . invoice_filename($inv) . '"');
    exit(invoice_pdf($inv));
}
require APP_DIR . '/billing_views.php';
$rows = billing_family($a);
$total = $extra = $late = 0;
foreach ($rows as $r) {
    $left = billing_cents($r['total']) - billing_cents($r['received']);
    $total += max(0,$left);
    $extra += max(0,-$left);
    if ($r['due_date'] && $r['due_date'] < date('Y-m-d')) { $late += max(0,$left); }
}
page_start(t('Mokėjimai'), ['account'=>'mokejimai','noindex'=>true]);
?>
<div class="page-head"><h1 class="styled"><?= te('Mokėjimai') ?></h1></div>
<div class="bill-family">
  <div class="bill-intro">
    <div><span><?= te('Liko mokėti') ?></span><strong><?= e(billing_money($total)) ?></strong></div>
    <?php if ($late): ?><div><?= te('Iš jų vėluoja') ?><strong><?= e(billing_money($late)) ?></strong></div><?php endif; ?>
    <?php if ($extra): ?><div><?= te('Permoka') ?><strong><?= e(billing_money($extra)) ?></strong></div><?php endif; ?>
    <p><?= te('Pavedimas bus matomas klubui patvirtinus įmoką.') ?></p>
  </div>
  <?php if (!$rows): ?>
    <article class="panel card"><h2><?= te('Sąskaitų nėra.') ?></h2>
      <p><?= te('Čia matysite klubui patvirtinus jūsų paskyrai skirtą sąskaitą.') ?></p></article>
  <?php endif; ?>
  <?php foreach ($rows as $r):
    $id=(int)$r['id'];
    $left=billing_cents($r['total'])-billing_cents($r['received']);
    $seller=json_decode($r['seller'],true) ?: [];
  ?>
  <article class="panel card bill-doc">
    <div class="bill-toolbar"><div><small class="muted"><?= e($r['issue_date']) ?></small>
      <h2><?= e(invoice_no($r)) ?></h2></div>
      <a class="btn btn-ghost btn-sm" href="?pdf=<?= $id ?>" target="_blank" rel="noopener"><?= icon('file') ?> <?= te('Atidaryti PDF') ?></a></div>
    <?php foreach (json_decode($r['items'],true) ?: [] as $item): ?>
      <div class="bill-entry"><span><?= e($item['text']) ?></span><b><?= e(invoice_money($item['qty']*$item['price'])) ?> €</b></div>
    <?php endforeach; ?>
    <?php if ($left>0): ?>
      <details class="bill-transfer">
        <summary><?= icon('bank') ?> <?= te('Mokėti pavedimu') ?> · <?= e(billing_money($left)) ?></summary>
        <dl>
        <?php foreach ([t('Gavėjas')=>$seller['name'] ?? '', 'IBAN'=>$seller['iban'] ?? '',t('Suma')=>billing_money($left),
          t('Mokėjimo paskirtis')=>billing_reference($r),t('Apmokėti iki')=>$r['due_date']] as $label=>$value): ?>
          <div><dt><?= e($label) ?></dt><dd><span><?= e((string)$value) ?></span>
              <?php if ($value && $label!==t('Apmokėti iki')): ?>
                <button hidden type="button" class="bill-copy"<?= $label===t('Suma') ? ' data-amount="'.e(number_format($left/100,2,',','')).'"' : '' ?> title="<?= te('Kopijuoti') ?>" aria-label="<?= e(t('Kopijuoti').' · '.$label) ?>"><?= icon('copy') ?></button>
              <?php endif; ?>
            </dd></div>
        <?php endforeach; ?>
        </dl>
        <p class="small"><?= te('Atlikite pavedimą savo banke. Kiekvienai sąskaitai naudokite atskirą pavedimą.') ?></p>
      </details>
    <?php endif; ?>
    <?php billing_history($r,false); ?>
  </article>
  <?php endforeach; ?>
</div>
<script>
  if (navigator.clipboard && navigator.clipboard.writeText) {
    document.querySelectorAll('.bill-copy').forEach(button=>{
      button.hidden=false;
      button.addEventListener('click',async ()=>{
        const field=button.previousElementSibling;
        try {
          await navigator.clipboard.writeText(button.dataset.amount || field.textContent);
          const icon=button.querySelector('svg');
          button.textContent=<?= json_encode(t('Nukopijuota')) ?>;
          button.disabled=true;
          setTimeout(()=>{button.replaceChildren(icon); button.disabled=false;},1600);
        } catch(e) { window.getSelection().selectAllChildren(field); }
      });
    });
  }
</script>
<?php page_end();
