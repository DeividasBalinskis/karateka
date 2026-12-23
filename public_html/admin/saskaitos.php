<?php
// Valdymas → Sąskaitos (v2.16, Denis): sąskaitos faktūros. Juodraštis (pirkėjas, eilutės, pastaba) → „✓ Patvirtinti ir siųsti“:
// kitas numeris serijoje, PDF pirkėjui el. paštu. Patvirtintos - tik peržiūrėti, siųsti dar kartą, kopijuoti, anuliuoti.
// „Rekvizitai“ - pardavėjas, serija, pirmas numeris, mokėjimo terminas (app/invoices.php).
require dirname(__DIR__) . '/app/bootstrap.php';
$me = require_can('invoices');
$finance = billing_ready();
$tab = in_array(get('skiltis'), $finance ? ['rekvizitai','menesio','importas'] : ['rekvizitai'],true) ? get('skiltis') : 'saskaitos';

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
    $old = $id ? q_one('SELECT * FROM invoices WHERE id=? FOR UPDATE', [$id]) : null;
    if ($id && (!$old || $old['status'] !== 'draft')) { throw new DomainException(t('Sąskaita jau patvirtinta.')); }
    $payer = $member = null;
    $name = mb_substr(post('buyer_name'),0,190);
    $email = mb_strtolower(post('buyer_email'));
    if (!empty($old['period_start'])) {
        $payer = (int)$old['payer_account_id'];
        $people = billing_people(null,$payer);
        $charges = q_all('SELECT member_id FROM invoice_charges WHERE invoice_id=?', [$id]);
        if (!$charges) { throw new DomainException(t('Patikrinkite mokėtoją.')); }
        foreach ($charges as $row) {
            $who = $people[$payer . '-' . $row['member_id']] ?? null;
            if (!$who || $who['email'] !== $old['buyer_email']) { throw new DomainException(t('Patikrinkite mokėtoją.')); }
        }
        $email = $old['buyer_email'];
        $name = $old['buyer_name'];
    } elseif (billing_ready() && post('payer') !== '') {
        $p = billing_people(null,(int)post('payer'))[post('payer')] ?? null;
        if (!$p || $p['name'] !== $name || mb_strtolower($p['email']) !== $email) {
            throw new DomainException(t('Patikrinkite mokėtoją.'));
        }
        $payer = $p['id'];
        $member = $p['mid'];
    }
    if (!empty($old['payer_account_id']) && !$payer) {
        throw new DomainException(t('Patikrinkite mokėtoją.'));
    }
    $changedBuyer = $old && (string)$old['buyer_name'] !== $name && !empty($old['buyer_name']);
    if ($changedBuyer && !empty($old['buyer_email']) && ($email === mb_strtolower($old['buyer_email']) ||
        (post('send') && mb_strtolower(post('send_to')) === mb_strtolower($old['buyer_email'])))) {
        throw new DomainException(t('Pakeitus pirkėją patikrinkite el. pašto adresą.'));
    }
    if (post('action') === 'issue' && post('send') && $payer && mb_strtolower(post('send_to')) !== mb_strtolower($email)) {
        throw new DomainException(t('Patikrinkite mokėtoją.'));
    }
    $lines = !empty($old['period_start']) ? json_decode($old['items'],true,512,JSON_THROW_ON_ERROR) : invoice_lines_clean((array) ($_POST['l_text'] ?? []), (array) ($_POST['l_qty'] ?? []), (array) ($_POST['l_unit'] ?? []), (array) ($_POST['l_price'] ?? []));
    $issue = post('issue_date');
    $due = post('due_date');
    if (($issue !== '' && !billing_valid_date($issue)) || ($due !== '' && (!billing_valid_date($due) || $due < ($issue ?: date('Y-m-d'))))) {
        throw new DomainException(t('Patikrinkite sąskaitos datas.'));
    }
    $vals = [$name ?: null, mb_substr(post('buyer_code'),0,40) ?: null, mb_substr(post('buyer_vat'),0,40) ?: null,
             mb_substr(post('buyer_address'),0,255) ?: null, filter_var($email,FILTER_VALIDATE_EMAIL) ? mb_substr($email,0,190) : null,
             $issue ?: null, $due ?: null, json_encode($lines, JSON_UNESCAPED_UNICODE), invoice_total($lines), mb_substr(trim(str_replace("\r\n","\n",post('note'))),0,2000) ?: null];
    if ($id) {
        q("UPDATE invoices SET buyer_name=?, buyer_code=?, buyer_vat=?, buyer_address=?, buyer_email=?, issue_date=?, due_date=?, items=?, total=?, note=?, updated_at=NOW()
           WHERE id=? AND status='draft'", array_merge($vals, [$id]));
    } else {
        q('INSERT INTO invoices (buyer_name,buyer_code,buyer_vat,buyer_address,buyer_email,issue_date,due_date,items,total,note,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
           array_merge($vals, [(int)$me['id']]));
        $id = (int)db()->lastInsertId();
    }
    if (billing_ready()) {
        q('UPDATE invoices SET payer_account_id=?,member_id=? WHERE id=?', [$payer,$member,$id]);
    }
    return $id;
}

// Apskaitos veiksmai nepaleidžia mokėjimų ir nesiunčia laiškų.
if ($finance && get('eksportas') === 'csv') { billing_export(); }
if ($finance && is_post() && in_array(post('action'), ['ledger','payment','void_payment','generate','import','preview'], true)) {
    csrf_check();
    $id = (int)post('id');
    $back = 'admin/saskaitos.php';
    $actor = (int)$me['id'];
    try {
        if (post('action') === 'generate') {
            $gid = (int)post('group_id');
            $ym = post('month');
            $back .= '?skiltis=menesio&group_id=' . $gid . '&month=' . rawurlencode($ym) . '&fixed=' . rawurlencode(post('fixed'));
            $n = billing_atomic(fn() => billing_generate($gid,$ym,(array)($_POST['payers'] ?? []),post('revision'),$actor,post('fixed')));
            flash('ok',t('Paruošta juodraščių: {n}.', ['n'=>$n]));
            redirect('admin/saskaitos.php?b=draft');
        } elseif (post('action') === 'preview' || post('action') === 'import') {
            $back .= '?skiltis=importas';
            if (post('action') === 'preview') {
                unset($_SESSION['bank_preview']);
                $csv = post('csv');
                if (!empty($_FILES['bank']['name'])) {
                    if ($_FILES['bank']['error'] !== UPLOAD_ERR_OK || $_FILES['bank']['size'] > 100000) {
                        throw new DomainException(t('Patikrinkite failą.'));
                    }
                    $csv = (string)file_get_contents($_FILES['bank']['tmp_name']);
                }
                $rows = billing_import_preview($csv);
                $_SESSION['bank_preview'] = ['actor'=>$actor,'expires'=>time()+600,'rows'=>$rows,'ticket'=>bin2hex(random_bytes(16))];
            } else {
                $preview = $_SESSION['bank_preview'] ?? null;
                unset($_SESSION['bank_preview']);
                if (!$preview || $preview['actor'] !== $actor || $preview['expires'] < time() || $preview['ticket'] !== post('ticket')) {
                    throw new DomainException(t('Peržiūrėkite failą dar kartą.'));
                }
                $n = billing_atomic(function () use ($preview,$actor) {
                    $n = 0;
                    foreach ($preview['rows'] as $row) {
                        if ($row['skip']) {
                            $existing=(int)q_value("SELECT id FROM invoice_payments WHERE reference=? AND voided_at IS NULL FOR UPDATE",[$row['payment']['ref']]);
                            if (!$existing || $existing !== ($row['seen_id'] ?? 0)) { throw new DomainException(t('Peržiūrėkite failą dar kartą.')); }
                        } else {
                            billing_add_payment((int)$row['inv']['id'],$row['payment'],$actor);
                            $n++;
                        }
                    }
                    return $n;
                });
                flash('ok',t('Įrašyta įmokų: {n}.',['n'=>$n]));
            }
        } else {
            $back .= '?id=' . $id;
            if (post('action') === 'ledger') {
                billing_atomic(function () use ($id,$actor) {
                    $row = q_one("SELECT order_id FROM invoices WHERE id=? AND status='issued' AND ledger_by IS NULL FOR UPDATE",[$id]);
                    if (!$row) { throw new DomainException(t('Duomenys pasikeitė. Atnaujinkite puslapį.')); }
                    $paid = $row['order_id'] && q_value('SELECT status FROM shop_orders WHERE id=? FOR UPDATE',[$row['order_id']]) === 'paid';
                    $entry = $paid || trim(post('amount')) !== '' || trim(post('reference')) !== ''
                        ? billing_transfer(post('amount'),post('paid_on'),post('reference')) : null;
                    q('UPDATE invoices SET ledger_by=? WHERE id=?',[$actor,$id]);
                    if ($entry) { billing_add_payment($id,$entry,$actor); }
                });
            } elseif (post('action') === 'payment') {
                $transfer = billing_transfer(post('amount'),post('paid_on'),post('reference'));
                billing_atomic(fn() => billing_add_payment($id,$transfer,$actor));
                flash('ok',t('Įmoka įrašyta.'));
            } else {
                billing_atomic(fn() => billing_void($id,(int)post('payment_id'),post('reason'),$actor));
                flash('ok',t('Įrašas atšauktas. Pinigai banke nepervesti.'));
            }
        }
    } catch (DomainException $e) {
        flash('err',$e->getMessage());
    } catch (PDOException $e) {
        flash('err',t('Nepavyko išsaugoti. Patikrinkite duomenis.'));
    }
    redirect($back);
}

if (is_post()) {
    csrf_check();
    $id = (int) post('id');
    $inv = $id ? invoice_get($id) : null;
    try {
    switch (post('action')) {
        case 'save':
        case 'save_pdf':
            if ($inv && $inv['status'] !== 'draft') {
                break;
            }
            $id = billing_atomic(fn() => invoice_form_save($id, $me));
            if (post('action') === 'save_pdf') {   // atidaroma naujame lange - iš karto PDF
                $inv = invoice_get($id);
                header('Content-Type: application/pdf');
                header('Content-Disposition: inline; filename="' . invoice_filename($inv) . '"');
                exit(invoice_pdf($inv));
            }
            flash('ok', t('Juodraštis išsaugotas.'));
            redirect('admin/saskaitos.php?id=' . $id);
        case 'issue':   // ✓ Patvirtinti (ir siųsti)
            // Pakartotinis naujos formos paspaudimas atveria pirmąjį dokumentą.
            $ticket = post('issue_ticket');
            if (!$id && $ticket !== '' && isset($_SESSION['issued_forms'][$ticket])) {
                redirect('admin/saskaitos.php?id=' . (int)$_SESSION['issued_forms'][$ticket]);
            }
            if ((int)q_value('SELECT GET_LOCK(?, 10)', ['karateka_invoice_no']) !== 1) {
                throw new DomainException(t('Pabandykite dar kartą.'));
            }
            try {
                [$id,$err] = billing_atomic(function () use ($id,$me) {
                    $saved = invoice_form_save($id,$me);
                    return [$saved,invoice_issue($saved,$me)];
                });
                if ($ticket !== '' && preg_match('/^[a-f0-9]{32}$/D', $ticket)) {
                    $_SESSION['issued_forms'][$ticket] = $id;
                    $_SESSION['issued_forms'] = array_slice($_SESSION['issued_forms'], -32, null, true);
                }
            } finally {
                q_value('SELECT RELEASE_LOCK(?)', ['karateka_invoice_no']);
            }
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
            if (!empty($inv['payer_account_id']) && $to !== mb_strtolower($inv['buyer_email'])) {
                throw new DomainException(t('Patikrinkite mokėtoją.'));
            }
            if ($inv && $inv['status'] === 'issued' && filter_var($to, FILTER_VALIDATE_EMAIL)) {
                $ok = invoice_send($inv, $to);
                flash($ok ? 'ok' : 'err', $ok ? t('Sąskaita išsiųsta: {to}.', ['to' => $to]) : t('Nepavyko išsiųsti laiško. Atsisiųskite PDF ir išsiųskite patys.'));
            } else {
                flash('err', t('Patikrinkite el. pašto adresą.'));
            }
            redirect('admin/saskaitos.php?id=' . $id);
        case 'copy':   // nauja sąskaita tam pačiam pirkėjui (juodraštis)
            if ($inv && empty($inv['payer_account_id'])) {
                q('INSERT INTO invoices (buyer_name, buyer_code, buyer_vat, buyer_address, buyer_email, member_id, items, total, note, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                    [$inv['buyer_name'], $inv['buyer_code'], $inv['buyer_vat'], $inv['buyer_address'], $inv['buyer_email'], $inv['member_id'], $inv['items'], $inv['total'], $inv['note'], (int) $me['id']]);
                flash('ok', t('Nauja sąskaita (juodraštis) - pataisykite ir patvirtinkite.'));
                redirect('admin/saskaitos.php?id=' . (int) db()->lastInsertId());
            }
            break;
        case 'cancel':   // anuliuoti patvirtintą (numeris lieka)
            if ($inv && $inv['status'] === 'issued') {
                billing_atomic(fn() => billing_cancel($id,post('reason')));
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
    } catch (DomainException $e) {
        flash('err', $e->getMessage());
        redirect('admin/saskaitos.php' . ($id ? '?id=' . $id : '?nauja=1'));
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
    $payerOptions = $draft && $finance ? billing_people() : [];
    $bound = !empty($inv['period_start']);
    $pair = empty($inv['payer_account_id']) ? '' : $inv['payer_account_id'] . '-' . $inv['member_id'];
    if (!$open && get('narys')) {
        $matches = array_filter($payerOptions, fn($p) => (int)$p['mid'] === (int)get('narys'));
        if (count($matches) === 1) {
            $pair = array_key_first($matches);
            $inv['buyer_name'] = $matches[$pair]['name'];
            $inv['buyer_email'] = $matches[$pair]['email'];
        }
    }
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
        <?php if (!$inv['id']): ?><input type="hidden" name="issue_ticket" value="<?= bin2hex(random_bytes(16)) ?>"><?php endif; ?>
        <?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $inv['id'] ?>">
        <div class="kicker"><?= te('Pirkėjas') ?></div>
        <?php if ($bound): ?>
          <p class="bill-info"><?= icon('family') ?> <?= te('Šeimos sąskaita') ?> · <?= e(substr($inv['period_start'],0,7)) ?></p>
        <?php elseif ($finance): ?>
          <label><?= te('Mokėtojo paskyra') ?>
            <select name="payer" id="invPayer">
              <option value=""><?= te('Be paskyros · tik PDF') ?></option>
              <?php foreach ($payerOptions as $k=>$p): ?>
              <option value="<?= e($k) ?>" data-name="<?= e($p['name']) ?>" data-email="<?= e($p['email']) ?>"<?= $k===$pair ? ' selected' : '' ?>><?= e($p['name'] . ' · ' . $p['member'] . ' · ' . $p['email']) ?></option>
              <?php endforeach; ?>
            </select>
            <span class="hint"><?= te('Patvirtintą sąskaitą matys tik pasirinkta paskyra.') ?></span>
          </label>
        <?php endif; ?>
        <div class="form-row">
          <label><?= te('Vardas, pavardė ar įmonė') ?> <input name="buyer_name"<?= $bound ? ' readonly' : '' ?> maxlength="190" required list="invPeople" value="<?= e((string) $inv['buyer_name']) ?>" autocomplete="off"></label>
          <label><?= te('El. paštas') ?> <input name="buyer_email"<?= $bound ? ' readonly' : '' ?> type="email" maxlength="190" value="<?= e((string) $inv['buyer_email']) ?>"></label>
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
                <td data-l="<?= te('Pavadinimas') ?>"><input<?= $bound ? ' readonly' : '' ?> name="l_text[]" maxlength="300" value="<?= e((string) $l['text']) ?>" placeholder="<?= te('pvz. Kimono vaikams (130)') ?>" aria-label="<?= te('Pavadinimas') ?>"></td>
                <td data-l="<?= te('Kiekis') ?>"><input<?= $bound ? ' readonly' : '' ?> name="l_qty[]" inputmode="decimal" class="inv-num" value="<?= e(rtrim(rtrim(number_format((float) $l['qty'], 3, ',', ''), '0'), ',')) ?>" aria-label="<?= te('Kiekis') ?>"></td>
                <td data-l="<?= te('Mato vnt.') ?>"><input<?= $bound ? ' readonly' : '' ?> name="l_unit[]" maxlength="12" class="inv-unit" value="<?= e((string) $l['unit']) ?>" aria-label="<?= te('Mato vnt.') ?>"></td>
                <td data-l="<?= te('Kaina, €') ?>"><input<?= $bound ? ' readonly' : '' ?> name="l_price[]" inputmode="decimal" class="inv-num" value="<?= $l['price'] === '' ? '' : e(number_format((float) $l['price'], 2, ',', '')) ?>" aria-label="<?= te('Kaina, €') ?>"></td>
                <td class="inv-sum" data-l="<?= te('Suma, €') ?>"></td>
                <td><button type="button" class="icon-btn danger inv-rm"<?= $bound ? ' disabled hidden' : '' ?> aria-label="<?= te('Išimti eilutę') ?>" title="<?= te('Išimti eilutę') ?>"><?= icon('trash') ?></button></td>
              </tr>
            <?php endforeach; ?>
            </tbody>
          </table>
        </div>
        <div class="row inv-add-row"><button type="button" class="btn btn-ghost btn-sm" id="invAdd"<?= $bound ? ' disabled hidden' : '' ?>><?= icon('plus') ?> <span><?= te('Eilutė') ?></span></button>
          <span class="spacer"></span><span class="inv-total"><?= te('Iš viso') ?>: <b id="invTotal">0,00 €</b></span></div>
        <label><?= te('Pastaba') ?> <span class="hint"><?= te('rodoma sąskaitoje ir laiške') ?></span><textarea name="note" rows="2" maxlength="2000"><?= e((string) $inv['note']) ?></textarea></label>
        <div class="row" style="gap:8px; flex-wrap:wrap;">
          <button class="btn btn-ghost" type="submit" name="action" value="save" formnovalidate><?= te('Išsaugoti juodraštį') ?></button>
          <button class="btn btn-ghost" type="submit" name="action" value="save_pdf" formtarget="_blank" formnovalidate><?= te('📄 Peržiūrėti PDF') ?></button>
        </div>
        <section class="inv-issue">
          <h3><?= te('✓ Patvirtinti ir siųsti') ?></h3>
          <p class="small"><?= str_replace('{n}', '<b>' . e($seller['series'] . ' ' . t('Nr.') . ' ' . sprintf('%04d', $nextNo)) . '</b>', te('Bus suteiktas numeris {n}. Patvirtintos sąskaitos keisti nebegalima - tik anuliuoti.')) ?></p>
          <?php $verifyOrder = $finance && invoice_check_order($inv); ?>
          <?php if ($verifyOrder): ?><p class="hint"><?= te('Pirma sutikrinkite užsakymo apmokėjimą.') ?></p><?php endif; ?>
          <label class="check"><input type="checkbox" name="send" value="1" id="invSend" <?= $verifyOrder ? 'disabled' : 'checked' ?>><span><?= te('Išsiųsti PDF el. paštu') ?></span></label>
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
        function calc() {
          let cents = 0;
          tb.querySelectorAll('tr').forEach(tr => {
            const qty=tr.querySelector('[name="l_qty[]"]'), price=tr.querySelector('[name="l_price[]"]');
            const q=qty.value.trim().replace(',','.'), p=price.value.trim().replaceAll(' ','').replace(',','.');
            const empty=!p&&!tr.querySelector('[name="l_text[]"]').value.trim();
            const valid=empty || (/^\d{1,8}(?:\.\d{1,3})?$/.test(q) && Number(q)>0 && /^-?\d{1,8}(?:\.\d{1,2})?$/.test(p));
            const err=<?= json_encode(t('Patikrinkite pavadinimą, kiekį ir kainą. Kiekis turi būti didesnis už nulį.')) ?>;
            qty.setCustomValidity(valid ? '' : err);
            const n=empty ? 0 : Math.round(Number(q)*1000)*Math.round(Number(p)*100);
            const sum=valid ? Math.sign(n)*Math.round(Math.abs(n)/1000) : NaN;
            tr.querySelector('.inv-sum').textContent=valid ? money(sum/100) : '—'; cents+=sum;
          });
          document.getElementById('invTotal').textContent = Number.isFinite(cents) ? money(cents/100)+' €' : '—';
        }
        function money(v) { return v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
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
        const payer = document.getElementById('invPayer');
        let previous=nm.value;
        function resetBuyer() {
          em.value=to.value='';
          ['buyer_code','buyer_vat','buyer_address'].forEach(k=>{ if(f.elements[k]) f.elements[k].value=''; });
        }
        if(payer) payer.addEventListener('change',()=>{
          const p=payer.selectedOptions[0].dataset;
          resetBuyer();
          previous=nm.value=p.name||'';
          em.value=to.value=p.email||'';
        });
        nm.addEventListener('input',()=>{
          if(previous && previous!==nm.value) resetBuyer();
          if(payer) payer.value='';
          previous=nm.value;
        });
        nm.addEventListener('change',()=>{
          const options=Array.from(document.querySelectorAll('#invPeople option')).filter(o=>o.value===nm.value);
          if(options.length===1 && !em.value) em.value=to.value=options[0].dataset.email;
        });
        em.addEventListener('input',()=>{to.value=em.value;});
        var send = document.getElementById('invSend');
        function sendState() {
          to.disabled = !send.checked; to.required = send.checked;
          document.getElementById('invIssue').textContent=send.checked ? <?= json_encode(t('✓ Patvirtinti ir siųsti')) ?> : <?= json_encode(t('Patvirtinti')) ?>;
        }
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
        <?php if (empty($inv['payer_account_id'])): ?>
        <form method="post" class="inline"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $inv['id'] ?>"><input type="hidden" name="action" value="copy">
          <button class="btn btn-ghost btn-sm" type="submit"><?= icon('copy') ?> <span><?= te('Kopijuoti į naują') ?></span></button></form>
        <?php endif; ?>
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
        <?php if ($finance) { require APP_DIR . '/billing_views.php'; billing_history($inv,true); } ?>
        <div class="grid-2 inv-after">
          <?php if (!$finance || empty($inv['order_id']) || !empty($inv['ledger_by'])): ?>
          <form method="post" class="panel card form"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int) $inv['id'] ?>"><input type="hidden" name="action" value="send">
            <h3><?= $inv['sent_at'] ? te('✉ Siųsti dar kartą') : te('✉ Siųsti el. paštu') ?></h3>
            <input type="email" name="send_to" required maxlength="190" value="<?= e((string) ($inv['sent_to'] ?: $inv['buyer_email'])) ?>" aria-label="<?= te('Kam siųsti') ?>">
            <button class="btn btn-primary btn-sm" type="submit"><?= te('Siųsti') ?></button></form>
          <?php endif; ?>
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
<div class="page-head bill-toolbar row between">
  <h1 class="styled"><?= te('Sąskaitos') ?></h1>
  <a class="btn btn-primary" href="?nauja=1"><?= icon('plus') ?> <span><?= te('Nauja sąskaita') ?></span></a>
</div>
<nav class="top-tabs bill-tabs" aria-label="<?= te('Sąskaitos') ?>">
  <a href="<?= url('admin/saskaitos.php') ?>" class="<?= $tab === 'saskaitos' ? 'active' : '' ?>"><?= icon('receipt') ?> <?= te('Sąskaitos') ?></a>
  <?php if ($finance): ?>
  <a href="?skiltis=menesio" class="<?= $tab === 'menesio' ? 'active' : '' ?>"><?= icon('calendar') ?> <?= te('Mėnesio mokestis') ?></a>
  <a href="?skiltis=importas" class="<?= $tab === 'importas' ? 'active' : '' ?>"><?= icon('upload') ?> <?= te('Įmokų importas') ?></a>
  <?php endif; ?>
  <a href="<?= url('admin/saskaitos.php?skiltis=rekvizitai') ?>" class="<?= $tab === 'rekvizitai' ? 'active' : '' ?>"><?= icon('building') ?> <?= te('Rekvizitai') ?><?= $missing ? ' <span class="count-badge">!</span>' : '' ?></a>
</nav>
<?php if ($finance) {
    require APP_DIR . '/billing_views.php';
    if ($tab === 'menesio' || $tab === 'importas') {
        $tab === 'menesio' ? billing_month_view() : billing_import_view((int)$me['id']);
        page_end();
        exit;
    }
} ?>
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
$b = in_array(get('b'), $finance ? ['draft','issued','cancelled','due','late','paid','over','unverified','partial'] : ['draft','issued','cancelled'], true) ? get('b') : 'visos';
$q = trim((string) get('q'));
$where = $b === 'visos' ? '1' : 'status = ' . db()->quote($b);
$ledger = $finance ? 'LEFT JOIN (SELECT invoice_id, SUM(amount) received FROM invoice_payments WHERE voided_at IS NULL GROUP BY invoice_id) pay ON pay.invoice_id=i.id' : '';
if ($finance) {
    $filter = ['due'=>'total>COALESCE(received,0)', 'late'=>'total>COALESCE(received,0) AND due_date<CURDATE()',
        'partial'=>'received>0 AND total>received', 'paid'=>'total=COALESCE(received,0)', 'over'=>'total<COALESCE(received,0)'];
    if (isset($filter[$b])) { $where = "status='issued' AND ledger_by IS NOT NULL AND " . $filter[$b]; }
    if ($b==='unverified') { $where="status='issued' AND ledger_by IS NULL"; }
    billing_overview($ledger,$b);
}
$args = [];
if ($q !== '') {
    $where .= " AND (buyer_name LIKE ? OR buyer_email LIKE ? OR CONCAT(series, number) LIKE ? OR CONCAT(series, LPAD(number,GREATEST(4,CHAR_LENGTH(number)),'0')) LIKE ?)";
    $needle = '%' . str_ireplace([' ', 'Nr.', '-'], '', $q) . '%';
    $args = ['%' . $q . '%', '%' . $q . '%',$needle,$needle];
}
$lastPage = max(1, (int)ceil((int)q_value("SELECT COUNT(*) FROM invoices i $ledger WHERE $where", $args) / 50));
$page = min($lastPage, max(1,(int)get('p')));
$list = q_all("SELECT i.*" . ($finance ? ',COALESCE(received,0) received' : '') . " FROM invoices i $ledger WHERE $where ORDER BY status = 'draft' DESC, issue_date DESC, number DESC, i.id DESC LIMIT 50 OFFSET " . (($page - 1) * 50), $args);
$year = q_one("SELECT COUNT(*) AS n, COALESCE(SUM(total), 0) AS s FROM invoices WHERE status = 'issued' AND YEAR(issue_date) = YEAR(CURDATE())");
?>
<?php if ($missing): ?><div class="flash flash-err"><?= te('Prieš patvirtinant pirmą sąskaitą įrašykite rekvizitus: {l}.', ['l' => implode(', ', $missing)]) ?> <a href="<?= url('admin/saskaitos.php?skiltis=rekvizitai') ?>"><?= te('Rekvizitai →') ?></a></div><?php endif; ?>
<div class="row inv-top">
  <form method="get" class="inv-search"><input type="hidden" name="b" value="<?= e($b) ?>"><input type="search" name="q" value="<?= e($q) ?>" placeholder="<?= te('Pirkėjas ar numeris') ?>" aria-label="<?= te('Paieška') ?>"><button class="btn btn-ghost btn-sm" type="submit"><?= icon('search') ?> <span><?= te('Ieškoti') ?></span></button></form>
  <span class="spacer"></span>
  <span class="small muted"><?= te('Šiais metais patvirtinta: {n}, suma {s}', ['n' => (int) $year['n'], 's' => money_fmt((float) $year['s'])]) ?></span>
</div>
<nav class="chip-tabs" aria-label="<?= te('Būsena') ?>">
  <?php foreach (['visos' => t('Visos'), 'draft' => t('Juodraščiai'), 'issued' => t('Patvirtintos'), 'cancelled' => t('Anuliuotos')] + ($finance ? ['partial'=>t('Iš dalies apmokėta'),'unverified'=>t('Nesutikrinta')] : []) as $k => $l): ?>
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
        <td data-l="<?= te('Būsena') ?>"><?php if ($finance && $r['status']==='issued'): ?>
          <span class="badge bill-state"><?= e(billing_label($r)) ?></span>
          <?php if ($r['ledger_by'] && $r['due_date'] && $r['due_date'] < date('Y-m-d') && $r['total']>$r['received']): ?>
            <small><?= te('Vėluojama dienų') ?> · <?= (int)(new DateTimeImmutable($r['due_date']))->diff(new DateTimeImmutable('today'))->days ?></small>
          <?php endif; ?>
          <?php if ($r['ledger_by'] && $r['total'] != $r['received']): ?><small><?= e(billing_money(abs(billing_cents($r['total'])-billing_cents($r['received'])))) ?></small><?php endif; ?>
          <?php else: ?><span class="badge inv-st-<?= e($r['status']) ?>"><?= te(INVOICE_STATUS[$r['status']]) ?></span><?php endif; ?><?= $r['sent_at'] ? ' <span class="small muted" title="' . e((string) $r['sent_to']) . '">✉</span>' : '' ?></td>
        <td><a class="btn btn-ghost btn-sm" href="?id=<?= (int) $r['id'] ?>"><?= $r['status'] === 'draft' ? te('Tęsti') : te('Atidaryti') ?></a></td></tr>
    <?php endforeach; ?>
    </tbody>
  </table>
  <?php if ($lastPage > 1): $base = '?' . http_build_query(['b'=>$b,'q'=>$q]); ?>
    <nav class="bill-pager" aria-label="<?= te('Sąskaitos') ?>">
      <?php if ($page > 1): ?><a class="btn btn-ghost btn-sm" href="<?= e($base) ?>&amp;p=<?= $page-1 ?>">← <?= te('Atgal') ?></a><?php endif; ?>
      <span><?= $page ?> / <?= $lastPage ?></span>
      <?php if ($page < $lastPage): ?><a class="btn btn-ghost btn-sm" href="<?= e($base) ?>&amp;p=<?= $page+1 ?>"><?= te('Pirmyn') ?> →</a><?php endif; ?>
    </nav>
  <?php endif; ?>
  <?php endif; ?>
</div>
<?php
page_end();
