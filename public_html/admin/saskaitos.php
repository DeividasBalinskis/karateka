<?php
// Valdymas → Sąskaitos (v2.16, Denis): sąskaitos faktūros. Juodraštis (pirkėjas, eilutės, pastaba) → „✓ Patvirtinti ir siųsti“:
// kitas numeris serijoje, PDF pirkėjui el. paštu. Patvirtintos - tik peržiūrėti, siųsti dar kartą, kopijuoti, anuliuoti.
// „Rekvizitai“ - pardavėjas, serija, pirmas numeris, mokėjimo terminas (app/invoices.php).
require dirname(__DIR__) . '/app/bootstrap.php';
$me = require_can('invoices');
$tab = get('skiltis') === 'rekvizitai' ? 'rekvizitai' : 'saskaitos';

if (!invoices_ready()) {
    page_start(t('Sąskaitos'), ['admin' => true]);
    echo '<div class="panel card"><h1>' . te('Sąskaitos') . '</h1><p class="muted">' . te('Sąskaitos veiks, kai bus atnaujinta duomenų bazė (Šiandien → „Atnaujinkite duomenų bazę“).') . '</p></div>';
    page_end();
    exit;
}

// PDF (peržiūra naršyklėje)
if (($pid = (int) get('pdf')) && ($inv = invoice_get($pid))) {
    header('Content-Type: application/pdf');
    header('Content-Disposition: ' . (get('atsisiusti') ? 'attachment' : 'inline') . '; filename="' . invoice_filename($inv) . '"');
    header('Cache-Control: no-store');
    exit(invoice_pdf($inv));
}

/** Juodraščio laukai iš formos */
function invoice_form_save(int $id, array $me): int
{
    $lines = invoice_lines_clean((array) ($_POST['l_text'] ?? []), (array) ($_POST['l_qty'] ?? []), (array) ($_POST['l_unit'] ?? []), (array) ($_POST['l_price'] ?? []));
    $date = function (string $k) { $v = trim(post($k)); return preg_match('/^\d{4}-\d{2}-\d{2}$/', $v) ? $v : null; };
    $email = mb_strtolower(trim(post('buyer_email')));
    $vals = [mb_substr(trim(post('buyer_name')), 0, 190) ?: null, mb_substr(trim(post('buyer_code')), 0, 40) ?: null, mb_substr(trim(post('buyer_vat')), 0, 40) ?: null,
             mb_substr(trim(post('buyer_address')), 0, 255) ?: null, filter_var($email, FILTER_VALIDATE_EMAIL) ? mb_substr($email, 0, 190) : null,
             $date('issue_date'), $date('due_date'), json_encode($lines, JSON_UNESCAPED_UNICODE), invoice_total($lines), mb_substr(trim(str_replace("\r\n", "\n", post('note'))), 0, 2000) ?: null];
    if ($id) {
        q("UPDATE invoices SET buyer_name = ?, buyer_code = ?, buyer_vat = ?, buyer_address = ?, buyer_email = ?, issue_date = ?, due_date = ?, items = ?, total = ?, note = ?, updated_at = NOW()
           WHERE id = ? AND status = 'draft'", array_merge($vals, [$id]));
        return $id;
    }
    q('INSERT INTO invoices (buyer_name, buyer_code, buyer_vat, buyer_address, buyer_email, issue_date, due_date, items, total, note, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        array_merge($vals, [(int) $me['id']]));
    return (int) db()->lastInsertId();
}

if (is_post()) {
    csrf_check();
    $id = (int) post('id');
    $inv = $id ? invoice_get($id) : null;
    switch (post('action')) {
        case 'save':
        case 'save_pdf':
            if ($inv && $inv['status'] !== 'draft') {
                break;
            }
            $id = invoice_form_save($id, $me);
            if (post('action') === 'save_pdf') {   // atidaroma naujame lange - iš karto PDF
                $inv = invoice_get($id);
                header('Content-Type: application/pdf');
                header('Content-Disposition: inline; filename="' . invoice_filename($inv) . '"');
                exit(invoice_pdf($inv));
            }
            flash('ok', t('Juodraštis išsaugotas.'));
            redirect('admin/saskaitos.php?id=' . $id);
        case 'issue':   // ✓ Patvirtinti (ir siųsti)
            if ($inv && $inv['status'] === 'draft') {
                $id = invoice_form_save($id, $me);
            } elseif (!$inv) {
                $id = invoice_form_save(0, $me);
            }
            $err = invoice_issue($id, $me);
            if ($err !== null) {
                flash('err', $err);
                redirect('admin/saskaitos.php?id=' . $id);
            }
            $inv = invoice_get($id);
            $to = mb_strtolower(trim(post('send_to')));
            if (post('send') === '1' && filter_var($to, FILTER_VALIDATE_EMAIL)) {
                $ok = invoice_send($inv, $to);
                flash($ok ? 'ok' : 'err', $ok ? t('Sąskaita {n} patvirtinta ir išsiųsta: {to}.', ['n' => invoice_no($inv), 'to' => $to])
                    : t('Sąskaita {n} patvirtinta, bet laiško išsiųsti nepavyko. Atsisiųskite PDF ir išsiųskite patys.', ['n' => invoice_no($inv)]));
            } else {
                flash('ok', t('Sąskaita {n} patvirtinta.', ['n' => invoice_no($inv)]) . (post('send') === '1' ? ' ' . t('Laiškas neišsiųstas - patikrinkite el. pašto adresą.') : ''));
            }
            redirect('admin/saskaitos.php?id=' . $id);
        case 'send':
            $to = mb_strtolower(trim(post('send_to')));
            if ($inv && $inv['status'] === 'issued' && filter_var($to, FILTER_VALIDATE_EMAIL)) {
                $ok = invoice_send($inv, $to);
                flash($ok ? 'ok' : 'err', $ok ? t('Sąskaita išsiųsta: {to}.', ['to' => $to]) : t('Nepavyko išsiųsti laiško. Atsisiųskite PDF ir išsiųskite patys.'));
            } else {
                flash('err', t('Patikrinkite el. pašto adresą.'));
            }
            redirect('admin/saskaitos.php?id=' . $id);
        case 'copy':   // nauja sąskaita tam pačiam pirkėjui (juodraštis)
            if ($inv) {
                q('INSERT INTO invoices (buyer_name, buyer_code, buyer_vat, buyer_address, buyer_email, member_id, items, total, note, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                    [$inv['buyer_name'], $inv['buyer_code'], $inv['buyer_vat'], $inv['buyer_address'], $inv['buyer_email'], $inv['member_id'], $inv['items'], $inv['total'], $inv['note'], (int) $me['id']]);
                flash('ok', t('Nauja sąskaita (juodraštis) - pataisykite ir patvirtinkite.'));
                redirect('admin/saskaitos.php?id=' . (int) db()->lastInsertId());
            }
            break;
        case 'cancel':   // anuliuoti patvirtintą (numeris lieka)
            if ($inv && $inv['status'] === 'issued') {
                q("UPDATE invoices SET status = 'cancelled', cancelled_at = NOW(), cancel_reason = ?, updated_at = NOW() WHERE id = ?", [mb_substr(trim(post('reason')), 0, 255) ?: null, $id]);
                flash('ok', t('Sąskaita {n} anuliuota. Numeris lieka užimtas.', ['n' => invoice_no($inv)]));
            }
            redirect('admin/saskaitos.php?id=' . $id);
        case 'delete':   // juodraštį (be numerio) galima ištrinti
            if ($inv && $inv['status'] === 'draft') {
                q("DELETE FROM invoices WHERE id = ? AND status = 'draft'", [$id]);
                if ($inv['order_id']) {
                    q('UPDATE shop_orders SET invoice_id = NULL WHERE id = ? AND invoice_id = ?', [(int) $inv['order_id'], $id]);
                }
                flash('ok', t('Juodraštis ištrintas.'));
            }
            redirect('admin/saskaitos.php');
        case 'seller':
            $s = [];
            foreach (['name' => 160, 'code' => 40, 'vat' => 40, 'address' => 255, 'iban' => 40, 'bank' => 80, 'email' => 190, 'phone' => 40, 'series' => 10, 'issuer' => 120, 'footer' => 500] as $k => $len) {
                $s[$k] = mb_substr(trim(str_replace("\r\n", "\n", post($k))), 0, $len);
            }
            $s['start'] = max(1, (int) post('start'));
            $s['due_days'] = max(0, min(365, (int) post('due_days')));
            set_site_setting('invoice_seller', json_encode($s, JSON_UNESCAPED_UNICODE));
            flash('ok', t('Rekvizitai išsaugoti. Jie bus įrašyti į kitas patvirtintas sąskaitas.'));
            redirect('admin/saskaitos.php?skiltis=rekvizitai');
    }
    redirect('admin/saskaitos.php');
}

$seller = invoice_seller();
$missing = invoice_seller_missing($seller);
$nextNo = max((int) q_value('SELECT COALESCE(MAX(number), 0) FROM invoices WHERE series = ?', [$seller['series']]), (int) $seller['start'] - 1) + 1;

// ---------- Viena sąskaita ----------
$open = get('id') !== '' ? invoice_get((int) get('id')) : null;
if (get('id') !== '' && !$open) {
    not_found();
}
if ($open || get('nauja')) {
    $inv = $open ?: ['id' => 0, 'status' => 'draft', 'series' => null, 'number' => null, 'issue_date' => null, 'due_date' => null, 'buyer_name' => '', 'buyer_code' => '', 'buyer_vat' => '',
                     'buyer_address' => '', 'buyer_email' => '', 'lines' => [], 'note' => '', 'total' => 0, 'order_id' => null, 'sent_at' => null, 'sent_to' => null, 'seller_data' => []];
    if (!$open && ($mid = (int) get('narys'))) {   // iš nario (tėvų paskyros el. paštas)
        if ($m = q_one('SELECT * FROM members WHERE id = ?', [$mid])) {
            $inv['buyer_name'] = trim($m['first_name'] . ' ' . $m['last_name']);
        }
    }
    $draft = $inv['status'] === 'draft';
    $lines = $inv['lines'] ?: [['text' => '', 'qty' => 1, 'unit' => t('vnt.'), 'price' => '']];
    $people = $draft ? q_all("SELECT first_name, last_name, email FROM accounts WHERE status = 'active' AND email NOT LIKE '%@" . KID_LOGIN_DOMAIN . "' ORDER BY first_name, last_name LIMIT 600") : [];
    page_start($draft ? ($open ? t('Sąskaita (juodraštis)') : t('Nauja sąskaita')) : t('Sąskaita') . ' ' . invoice_no($inv), ['admin' => true]);
    ?>
    <p class="small"><a href="<?= url('admin/saskaitos.php') ?>"><?= te('← Visos sąskaitos') ?></a><?php if (!empty($inv['order_id'])): ?> · <a href="<?= url('admin/parduotuve.php?skiltis=uzsakymai&b=visi#u' . (int) $inv['order_id']) ?>"><?= te('Užsakymas Nr. {n}', ['n' => sprintf('%04d', (int) $inv['order_id'])]) ?></a><?php endif; ?></p>
    <div class="page-head inv-head">
      <h1 class="styled"><?= te('Sąskaita faktūra') ?> <span class="inv-no"><?= e(invoice_no($inv)) ?></span></h1>
      <span class="badge inv-st-<?= e($inv['status']) ?>"><?= te(INVOICE_STATUS[$inv['status']]) ?></span>
      <?php if ($inv['sent_at']): ?><span class="small muted"><?= te('Išsiųsta') ?> <?= e(substr((string) $inv['sent_at'], 0, 16)) ?> · <?= e((string) $inv['sent_to']) ?></span><?php endif; ?>
    </div>
    <?php if ($draft): ?>
      <?php if ($missing): ?><div class="flash flash-err"><?= te('Prieš patvirtinant įrašykite rekvizitus: {l}.', ['l' => implode(', ', $missing)]) ?> <a href="<?= url('admin/saskaitos.php?skiltis=rekvizitai') ?>"><?= te('Rekvizitai →') ?></a></div><?php endif; ?>
      <form method="post" class="panel card form inv-form" id="invForm">
        <?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $inv['id'] ?>">
        <div class="kicker"><?= te('Pirkėjas') ?></div>
        <div class="form-row">
          <label><?= te('Vardas, pavardė ar įmonė') ?> <input name="buyer_name" maxlength="190" required list="invPeople" value="<?= e((string) $inv['buyer_name']) ?>" autocomplete="off"></label>
          <label><?= te('El. paštas') ?> <input name="buyer_email" type="email" maxlength="190" value="<?= e((string) $inv['buyer_email']) ?>"></label>
        </div>
        <datalist id="invPeople"><?php foreach ($people as $pp): ?><option value="<?= e(trim($pp['first_name'] . ' ' . $pp['last_name'])) ?>" data-email="<?= e($pp['email']) ?>"><?= e($pp['email']) ?></option><?php endforeach; ?></datalist>
        <div class="form-row">
          <label><?= te('Kodas') ?> <span class="hint"><?= te('įmonės ar asmens - nebūtina') ?></span><input name="buyer_code" maxlength="40" value="<?= e((string) $inv['buyer_code']) ?>"></label>
          <label><?= te('PVM mokėtojo kodas') ?> <span class="hint"><?= te('nebūtina') ?></span><input name="buyer_vat" maxlength="40" value="<?= e((string) $inv['buyer_vat']) ?>"></label>
        </div>
        <label><?= te('Adresas') ?> <span class="hint"><?= te('nebūtina') ?></span><input name="buyer_address" maxlength="255" value="<?= e((string) $inv['buyer_address']) ?>"></label>
        <div class="form-row">
          <label><?= te('Sąskaitos data') ?> <span class="hint"><?= te('tuščia - patvirtinimo diena') ?></span><input type="date" name="issue_date" value="<?= e((string) $inv['issue_date']) ?>"></label>
          <label><?= te('Apmokėti iki') ?> <span class="hint"><?= te('tuščia - po {n} d.', ['n' => (int) $seller['due_days']]) ?></span><input type="date" name="due_date" value="<?= e((string) $inv['due_date']) ?>"></label>
        </div>
        <div class="kicker" style="margin-top:8px;"><?= te('Prekės ir paslaugos') ?></div>
        <div class="table-scroll">
          <table class="inv-lines" id="invLines">
            <thead><tr><th><?= te('Pavadinimas') ?></th><th><?= te('Kiekis') ?></th><th><?= te('Mato vnt.') ?></th><th><?= te('Kaina, €') ?></th><th><?= te('Suma, €') ?></th><th></th></tr></thead>
            <tbody>
            <?php foreach ($lines as $l): ?>
              <tr>
                <td data-l="<?= te('Pavadinimas') ?>"><input name="l_text[]" maxlength="300" value="<?= e((string) $l['text']) ?>" placeholder="<?= te('pvz. Kimono vaikams (130)') ?>" aria-label="<?= te('Pavadinimas') ?>"></td>
                <td data-l="<?= te('Kiekis') ?>"><input name="l_qty[]" inputmode="decimal" class="inv-num" value="<?= e(rtrim(rtrim(number_format((float) $l['qty'], 3, ',', ''), '0'), ',')) ?>" aria-label="<?= te('Kiekis') ?>"></td>
                <td data-l="<?= te('Mato vnt.') ?>"><input name="l_unit[]" maxlength="12" class="inv-unit" value="<?= e((string) $l['unit']) ?>" aria-label="<?= te('Mato vnt.') ?>"></td>
                <td data-l="<?= te('Kaina, €') ?>"><input name="l_price[]" inputmode="decimal" class="inv-num" value="<?= $l['price'] === '' ? '' : e(number_format((float) $l['price'], 2, ',', '')) ?>" aria-label="<?= te('Kaina, €') ?>"></td>
                <td class="inv-sum" data-l="<?= te('Suma, €') ?>"></td>
                <td><button type="button" class="icon-btn danger inv-rm" aria-label="<?= te('Išimti eilutę') ?>" title="<?= te('Išimti eilutę') ?>"><?= icon('trash') ?></button></td>
              </tr>
            <?php endforeach; ?>
            </tbody>
          </table>
        </div>
        <div class="row inv-add-row"><button type="button" class="btn btn-ghost btn-sm" id="invAdd"><?= icon('plus') ?> <span><?= te('Eilutė') ?></span></button>
          <span class="spacer"></span><span class="inv-total"><?= te('Iš viso') ?>: <b id="invTotal">0,00 €</b></span></div>
        <label><?= te('Pastaba') ?> <span class="hint"><?= te('rodoma sąskaitoje ir laiške') ?></span><textarea name="note" rows="2" maxlength="2000"><?= e((string) $inv['note']) ?></textarea></label>
        <div class="row" style="gap:8px; flex-wrap:wrap;">
          <button class="btn btn-ghost" type="submit" name="action" value="save" formnovalidate><?= te('Išsaugoti juodraštį') ?></button>
          <button class="btn btn-ghost" type="submit" name="action" value="save_pdf" formtarget="_blank" formnovalidate><?= te('📄 Peržiūrėti PDF') ?></button>
        </div>
        <section class="inv-issue">
          <h3><?= te('✓ Patvirtinti ir siųsti') ?></h3>
          <p class="small"><?= str_replace('{n}', '<b>' . e($seller['series'] . ' ' . t('Nr.') . ' ' . sprintf('%04d', $nextNo)) . '</b>', te('Bus suteiktas numeris {n}. Patvirtintos sąskaitos keisti nebegalima - tik anuliuoti.')) ?></p>
          <label class="check"><input type="checkbox" name="send" value="1" id="invSend" checked><span><?= te('Išsiųsti PDF el. paštu') ?></span></label>
          <input type="email" name="send_to" id="invTo" maxlength="190" value="<?= e((string) $inv['buyer_email']) ?>" placeholder="<?= te('pirkėjo el. paštas') ?>" aria-label="<?= te('Kam siųsti') ?>">
          <button class="btn btn-primary" type="submit" name="action" value="issue" id="invIssue"<?= $missing ? ' disabled' : '' ?>><?= te('✓ Patvirtinti ir siųsti') ?></button>
        </section>
      </form>
      <?php if ($open): ?>
        <form method="post" class="inv-del" onsubmit="return confirm(this.dataset.q)" data-q="<?= e(t('Ištrinti šį juodraštį?')) ?>"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $inv['id'] ?>"><input type="hidden" name="action" value="delete">
          <button class="btn btn-ghost btn-sm danger-text" type="submit"><?= icon('trash') ?> <span><?= te('Ištrinti juodraštį') ?></span></button></form>
      <?php endif; ?>
      <script>
      (function () {
        var f = document.getElementById('invForm'), tb = document.querySelector('#invLines tbody');
        function num(v) { v = String(v || '').replace(/\s/g, '').replace(',', '.'); return v !== '' && !isNaN(v) ? parseFloat(v) : 0; }
        function money(v) { return (Math.round(v * 100) / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
        function calc() {
          var t = 0;
          tb.querySelectorAll('tr').forEach(function (tr) {
            var s = Math.round(num(tr.querySelector('[name="l_qty[]"]').value || 1) * num(tr.querySelector('[name="l_price[]"]').value) * 100) / 100;
            tr.querySelector('.inv-sum').textContent = money(s); t += s;
          });
          document.getElementById('invTotal').textContent = money(t) + ' €';
        }
        f.addEventListener('input', calc);
        document.getElementById('invAdd').addEventListener('click', function () {
          var tr = tb.querySelector('tr').cloneNode(true);
          tr.querySelectorAll('input').forEach(function (i) { i.value = i.name === 'l_qty[]' ? '1' : (i.name === 'l_unit[]' ? <?= json_encode(t('vnt.')) ?> : ''); });
          tb.appendChild(tr); tr.querySelector('input').focus(); calc();
        });
        tb.addEventListener('click', function (e) {
          var b = e.target.closest('.inv-rm'); if (!b) return;
          var tr = b.closest('tr');
          if (tb.querySelectorAll('tr').length > 1) tr.remove(); else tr.querySelectorAll('input').forEach(function (i) { if (i.name !== 'l_unit[]') i.value = i.name === 'l_qty[]' ? '1' : ''; });
          calc();
        });
        // Pirkėjas iš sąrašo - el. paštas užpildomas pats
        var nm = f.buyer_name, em = f.buyer_email, to = document.getElementById('invTo');
        nm.addEventListener('change', function () {
          var o = Array.prototype.filter.call(document.querySelectorAll('#invPeople option'), function (x) { return x.value === nm.value; })[0];
          if (o && !em.value) { em.value = o.dataset.email; }
          if (!to.value) to.value = em.value;
        });
        em.addEventListener('change', function () { if (!to.dataset.touched) to.value = em.value; });
        to.addEventListener('input', function () { to.dataset.touched = '1'; });
        var send = document.getElementById('invSend');
        function sendState() { to.disabled = !send.checked; to.required = send.checked; }
        send.addEventListener('change', sendState); sendState();
        document.getElementById('invIssue').addEventListener('click', function (e) {
          var q = <?= json_encode(t('Patvirtinti sąskaitą {n}?', ['n' => $seller['series'] . ' ' . t('Nr.') . ' ' . sprintf('%04d', $nextNo)])) ?> + (send.checked && to.value ? ' ' + <?= json_encode(t('PDF bus išsiųstas: {to}.')) ?>.replace('{to}', to.value) : '') + ' ' + <?= json_encode(t('Patvirtintos sąskaitos keisti nebegalima.')) ?>;
          if (!confirm(q)) e.preventDefault();
        });
        calc();
      })();
      </script>
    <?php else: $s = $inv['seller_data']; ?>
      <div class="row inv-actions">
        <a class="btn btn-primary btn-sm" href="?pdf=<?= (int) $inv['id'] ?>" target="_blank" rel="noopener"><span><?= te('📄 PDF') ?></span></a>
        <a class="btn btn-ghost btn-sm" href="?pdf=<?= (int) $inv['id'] ?>&amp;atsisiusti=1"><?= icon('download') ?> <span><?= te('Atsisiųsti') ?></span></a>
        <form method="post" class="inline"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $inv['id'] ?>"><input type="hidden" name="action" value="copy">
          <button class="btn btn-ghost btn-sm" type="submit"><?= icon('copy') ?> <span><?= te('Kopijuoti į naują') ?></span></button></form>
      </div>
      <article class="panel card inv-view<?= $inv['status'] === 'cancelled' ? ' is-cancelled' : '' ?>">
        <div class="inv-parties">
          <div><div class="kicker"><?= te('Pardavėjas') ?></div><b><?= e((string) ($s['name'] ?? '')) ?></b>
            <div class="small"><?= e(implode(' · ', array_filter([$s['code'] ?? '' ? t('Įmonės kodas') . ': ' . $s['code'] : '', (string) ($s['address'] ?? ''), $s['iban'] ?? '' ? 'A. s.: ' . $s['iban'] : '']))) ?></div></div>
          <div><div class="kicker"><?= te('Pirkėjas') ?></div><b><?= e((string) $inv['buyer_name']) ?></b>
            <div class="small"><?= e(implode(' · ', array_filter([(string) $inv['buyer_code'], (string) $inv['buyer_address'], (string) $inv['buyer_email']]))) ?></div></div>
          <div><div class="kicker"><?= te('Datos') ?></div><?= e((string) $inv['issue_date']) ?><div class="small"><?= te('Apmokėti iki') ?> <?= e((string) $inv['due_date']) ?></div></div>
        </div>
        <table class="table shop-lines inv-view-lines">
          <thead><tr><th><?= te('Pavadinimas') ?></th><th class="num"><?= te('Kiekis') ?></th><th class="num"><?= te('Kaina, €') ?></th><th class="num"><?= te('Suma, €') ?></th></tr></thead>
          <tbody><?php foreach ($inv['lines'] as $l): ?><tr><td><?= e((string) $l['text']) ?></td><td class="num"><?= e(rtrim(rtrim(number_format((float) $l['qty'], 3, ',', ' '), '0'), ',') . ' ' . $l['unit']) ?></td><td class="num"><?= e(invoice_money((float) $l['price'])) ?></td><td class="num"><?= e(invoice_money(round((float) $l['qty'] * (float) $l['price'], 2))) ?></td></tr><?php endforeach; ?></tbody>
          <tfoot><tr><th colspan="3"><?= te('Iš viso mokėti') ?></th><th class="num"><?= e(invoice_money((float) $inv['total'])) ?> €</th></tr></tfoot>
        </table>
        <p class="small muted"><?= e(amount_words_lt((float) $inv['total'])) ?></p>
        <?php if ($inv['note']): ?><p class="small"><?= te('Pastaba') ?>: <?= nl2br(e((string) $inv['note'])) ?></p><?php endif; ?>
        <?php if ($inv['status'] === 'cancelled'): ?><p class="danger-text"><b><?= te('Anuliuota') ?></b> <?= e(substr((string) $inv['cancelled_at'], 0, 10)) ?><?= $inv['cancel_reason'] ? ': ' . e((string) $inv['cancel_reason']) : '' ?></p><?php endif; ?>
      </article>
      <?php if ($inv['status'] === 'issued'): ?>
        <div class="grid-2 inv-after">
          <form method="post" class="panel card form"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $inv['id'] ?>"><input type="hidden" name="action" value="send">
            <h3><?= $inv['sent_at'] ? te('✉ Siųsti dar kartą') : te('✉ Siųsti el. paštu') ?></h3>
            <input type="email" name="send_to" required maxlength="190" value="<?= e((string) ($inv['sent_to'] ?: $inv['buyer_email'])) ?>" aria-label="<?= te('Kam siųsti') ?>">
            <button class="btn btn-primary btn-sm" type="submit"><?= te('Siųsti') ?></button></form>
          <form method="post" class="panel card form" onsubmit="return confirm(this.dataset.q)" data-q="<?= e(t('Anuliuoti sąskaitą {n}? Numeris liks užimtas, sąskaita bus pažymėta „Anuliuota“.', ['n' => invoice_no($inv)])) ?>">
            <?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $inv['id'] ?>"><input type="hidden" name="action" value="cancel">
            <h3><?= te('Anuliuoti') ?></h3>
            <input name="reason" maxlength="255" placeholder="<?= te('priežastis (nebūtina)') ?>" aria-label="<?= te('Priežastis') ?>">
            <button class="btn btn-ghost btn-sm danger-text" type="submit"><?= te('Anuliuoti sąskaitą') ?></button></form>
        </div>
      <?php endif; ?>
    <?php endif; ?>
    <?php
    page_end();
    exit;
}

page_start(t('Sąskaitos'), ['admin' => true]);
?>
<div class="page-head">
  <h1 class="styled"><?= te('Sąskaitos') ?></h1>
  <p><?= te('Sąskaitos faktūros: išrašykite juodraštį, patvirtinkite (suteikiamas numeris) ir išsiųskite pirkėjui PDF.') ?></p>
</div>
<nav class="top-tabs" aria-label="<?= te('Sąskaitos') ?>">
  <a href="<?= url('admin/saskaitos.php') ?>" class="<?= $tab === 'saskaitos' ? 'active' : '' ?>"><?= te('Sąskaitos') ?></a>
  <a href="<?= url('admin/saskaitos.php?skiltis=rekvizitai') ?>" class="<?= $tab === 'rekvizitai' ? 'active' : '' ?>"><?= te('Rekvizitai') ?><?= $missing ? ' <span class="count-badge">!</span>' : '' ?></a>
</nav>
<?php if ($tab === 'rekvizitai'): ?>
  <form method="post" class="panel card form inv-seller">
    <?= csrf_field() ?><input type="hidden" name="action" value="seller">
    <p class="small muted" style="margin-top:0;"><?= te('Pardavėjo duomenys sąskaitoje. Tušti laukai užpildomi iš pagrindinio puslapio „Kontaktai“. Į sąskaitą įrašomi patvirtinimo metu - vėliau pakeitus, senos sąskaitos nesikeičia.') ?></p>
    <div class="form-row">
      <label><?= te('Pavadinimas') ?> <input name="name" maxlength="160" value="<?= e($seller['name']) ?>"></label>
      <label><?= te('Įmonės kodas') ?> <input name="code" maxlength="40" value="<?= e($seller['code']) ?>"></label>
      <label><?= te('PVM mokėtojo kodas') ?> <span class="hint"><?= te('jei yra') ?></span><input name="vat" maxlength="40" value="<?= e($seller['vat']) ?>"></label>
    </div>
    <label><?= te('Adresas') ?> <input name="address" maxlength="255" value="<?= e($seller['address']) ?>" placeholder="<?= te('gatvė, namas, miestas') ?>"></label>
    <div class="form-row">
      <label><?= te('Banko sąskaita (IBAN)') ?> <input name="iban" maxlength="40" value="<?= e($seller['iban']) ?>"></label>
      <label><?= te('Bankas') ?> <input name="bank" maxlength="80" value="<?= e($seller['bank']) ?>"></label>
    </div>
    <div class="form-row">
      <label><?= te('El. paštas') ?> <input name="email" type="email" maxlength="190" value="<?= e($seller['email']) ?>"></label>
      <label><?= te('Telefonas') ?> <input name="phone" maxlength="40" value="<?= e($seller['phone']) ?>"></label>
    </div>
    <div class="form-row">
      <label><?= te('Serija') ?> <input name="series" maxlength="10" value="<?= e($seller['series']) ?>"></label>
      <label><?= te('Pirmas numeris') ?> <span class="hint"><?= te('jei tęsiate ankstesnę numeraciją') ?></span><input name="start" type="number" min="1" value="<?= (int) $seller['start'] ?>"></label>
      <label><?= te('Mokėjimo terminas, d.') ?> <input name="due_days" type="number" min="0" max="365" value="<?= (int) $seller['due_days'] ?>"></label>
    </div>
    <label><?= te('Sąskaitą išrašė') ?> <span class="hint"><?= te('tuščia - kas patvirtina') ?></span><input name="issuer" maxlength="120" value="<?= e($seller['issuer']) ?>"></label>
    <label><?= te('Tekstas sąskaitos apačioje') ?> <span class="hint"><?= te('nebūtina') ?></span><textarea name="footer" rows="2" maxlength="500"><?= e($seller['footer']) ?></textarea></label>
    <div><button class="btn btn-primary" type="submit"><?= te('Išsaugoti') ?></button> <span class="small muted"><?= te('Kitas numeris: {n}', ['n' => $seller['series'] . ' ' . t('Nr.') . ' ' . sprintf('%04d', $nextNo)]) ?></span></div>
  </form>
<?php page_end(); exit; endif; ?>
<?php
$b = in_array(get('b'), ['draft', 'issued', 'cancelled'], true) ? get('b') : 'visos';
$q = trim((string) get('q'));
$where = $b === 'visos' ? '1' : 'status = ' . db()->quote($b);
$args = [];
if ($q !== '') {
    $where .= ' AND (buyer_name LIKE ? OR buyer_email LIKE ? OR CONCAT(series, number) LIKE ?)';
    $args = ['%' . $q . '%', '%' . $q . '%', '%' . str_replace([' ', 'Nr.', '-'], '', $q) . '%'];
}
$list = q_all("SELECT * FROM invoices WHERE $where ORDER BY status = 'draft' DESC, issue_date DESC, number DESC, id DESC LIMIT 300", $args);
$year = q_one("SELECT COUNT(*) AS n, COALESCE(SUM(total), 0) AS s FROM invoices WHERE status = 'issued' AND YEAR(issue_date) = YEAR(CURDATE())");
?>
<?php if ($missing): ?><div class="flash flash-err"><?= te('Prieš patvirtinant pirmą sąskaitą įrašykite rekvizitus: {l}.', ['l' => implode(', ', $missing)]) ?> <a href="<?= url('admin/saskaitos.php?skiltis=rekvizitai') ?>"><?= te('Rekvizitai →') ?></a></div><?php endif; ?>
<div class="row inv-top">
  <a class="btn btn-primary" href="?nauja=1"><?= icon('plus') ?> <span><?= te('Nauja sąskaita') ?></span></a>
  <form method="get" class="inv-search"><input type="hidden" name="b" value="<?= e($b) ?>"><input type="search" name="q" value="<?= e($q) ?>" placeholder="<?= te('Pirkėjas ar numeris') ?>" aria-label="<?= te('Paieška') ?>"><button class="btn btn-ghost btn-sm" type="submit"><?= icon('search') ?> <span><?= te('Ieškoti') ?></span></button></form>
  <span class="spacer"></span>
  <span class="small muted"><?= te('Šiais metais patvirtinta: {n}, suma {s}', ['n' => (int) $year['n'], 's' => money_fmt((float) $year['s'])]) ?></span>
</div>
<nav class="chip-tabs" aria-label="<?= te('Būsena') ?>">
  <?php foreach (['visos' => t('Visos'), 'draft' => t('Juodraščiai'), 'issued' => t('Patvirtintos'), 'cancelled' => t('Anuliuotos')] as $k => $l): ?>
    <a class="chip-tab<?= $b === $k ? ' active' : '' ?>" href="?b=<?= $k ?><?= $q !== '' ? '&amp;q=' . rawurlencode($q) : '' ?>"><?= e($l) ?></a>
  <?php endforeach; ?>
</nav>
<div class="panel card">
  <?php if (!$list): ?><p class="muted" style="margin:0;"><?= te('Sąskaitų nėra.') ?></p><?php else: ?>
  <table class="table cards inv-list">
    <thead><tr><th><?= te('Numeris') ?></th><th><?= te('Data') ?></th><th><?= te('Pirkėjas') ?></th><th class="num"><?= te('Suma') ?></th><th><?= te('Būsena') ?></th><th></th></tr></thead>
    <tbody>
    <?php foreach ($list as $r): ?>
      <tr><td data-l="<?= te('Numeris') ?>"><a href="?id=<?= (int) $r['id'] ?>"><b><?= e(invoice_no($r)) ?></b></a></td>
        <td data-l="<?= te('Data') ?>"><?= e((string) ($r['issue_date'] ?: substr((string) $r['created_at'], 0, 10))) ?></td>
        <td data-l="<?= te('Pirkėjas') ?>"><?= e((string) $r['buyer_name'] ?: '—') ?></td>
        <td data-l="<?= te('Suma') ?>" class="num"><?= e(money_fmt((float) $r['total'])) ?></td>
        <td data-l="<?= te('Būsena') ?>"><span class="badge inv-st-<?= e($r['status']) ?>"><?= te(INVOICE_STATUS[$r['status']]) ?></span><?= $r['sent_at'] ? ' <span class="small muted" title="' . e((string) $r['sent_to']) . '">✉</span>' : '' ?></td>
        <td><a class="btn btn-ghost btn-sm" href="?id=<?= (int) $r['id'] ?>"><?= $r['status'] === 'draft' ? te('Tęsti') : te('Atidaryti') ?></a></td></tr>
    <?php endforeach; ?>
    </tbody>
  </table>
  <?php endif; ?>
</div>
<?php
page_end();
