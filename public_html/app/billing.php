<?php
// Sąskaitos ir įplaukos. Prieiga prie PDF nustatoma tik pagal aiškų paskyrų ryšį.
function billing_ready(): bool
{
    static $ready;
    if (!isset($ready)) {
        try {
            $ready = (bool) q_value("SELECT 1 FROM db_versija WHERE failas = '068_mokejimai.sql'");
        } catch (PDOException $e) {
            $ready = false;
        }
    }
    return $ready;
}

function billing_adult(array $account): bool
{
    if (!is_active_account($account) || is_kid_login($account)) {
        return false;
    }
    return empty($account['self_id']) || ((int) $account['precision_self'] === 0
        && valid_birth_date((string) $account['dob_self']) && age_on($account['dob_self']) >= 18);
}

function billing_eligible(array $a): bool
{
    if (!billing_ready() || !is_active_account($a) || is_kid_login($a)) {
        return false;
    }
    static $memo = [];
    $id = (int) $a['id'];
    if (!isset($memo[$id])) {
        $member = q_one("SELECT m.id self_id, m.birth_date dob_self, m.birth_precision precision_self FROM members m
            JOIN account_members am ON am.member_id=m.id WHERE am.account_id=? AND am.relation='self'", [$id]);
        $memo[$id] = $member ? billing_adult($a + $member) : account_is_parent($a);
    }
    return $memo[$id];
}

/** Įgaliotas suaugęs asmuo ir konkretus narys. Du bendravardžiai nėra ta pati šeima. */
function billing_people(?int $gid = null, ?int $aid = null): array
{
    $sql = "SELECT a.id, a.first_name, a.last_name, a.email, a.status, m.id mid, m.group_id, m.first_name child_first,
                   m.last_name child_last, me.id self_id, me.birth_precision precision_self, me.birth_date dob_self
              FROM account_members am JOIN accounts a ON am.account_id=a.id JOIN members m ON m.id=am.member_id
              LEFT JOIN account_members s ON s.account_id=a.id AND s.relation='self'
              LEFT JOIN members me ON me.id=s.member_id
             WHERE a.status='active' AND m.status='active'";
    $params = [];
    if ($gid !== null) { $sql .= ' AND m.group_id=?'; $params[] = $gid; }
    if ($aid !== null) { $sql .= ' AND a.id=?'; $params[] = $aid; }
    $people = [];
    foreach (q_all($sql . ' ORDER BY a.last_name,a.first_name,m.first_name,m.id,a.id', $params) as $p) {
        if (billing_adult($p)) {
            $p['name'] = trim($p['first_name'] . ' ' . $p['last_name']);
            $p['member'] = trim($p['child_first'] . ' ' . $p['child_last']);
            $people[$p['id'] . '-' . $p['mid']] = $p;
        }
    }
    return $people;
}

function billing_cents($value): int
{
    return (int) round((float) $value * 100);
}

function billing_money(int $cents): string
{
    return invoice_money($cents / 100) . ' €';
}

function billing_reference(array $inv): string
{
    return $inv['series'] . ' Nr. ' . sprintf('%04d', $inv['number']);
}

function billing_received(int $id): int
{
    return billing_cents(q_value('SELECT COALESCE(SUM(amount),0) FROM invoice_payments WHERE invoice_id=? AND voided_at IS NULL', [$id]));
}

function billing_label(array $r): string
{
    if ($r['status'] !== 'issued') {
        return t(INVOICE_STATUS[$r['status']]);
    }
    if (empty($r['ledger_by'])) { return t('Nesutikrinta'); }
    $left = billing_cents($r['total']) - billing_cents($r['received']);
    if ($left < 0) { return t('Permoka'); }
    if (!$left) { return t('Apmokėta'); }
    if ($r['due_date'] && $r['due_date'] < date('Y-m-d')) { return t('Vėluoja'); }
    return (float) $r['received'] > 0 ? t('Iš dalies apmokėta') : t('Laukiama įmokos');
}

// Gavėjo sąrašas ir atsisiuntimas visada naudoja tą pačią užklausą.
// Nutraukus bent vieną iš ryšių bendras dokumentas neberodomas.
function billing_family(array $a, ?int $id = null): array
{
    if (!billing_eligible($a)) { return []; }
    $sql = "SELECT i.*, (SELECT COALESCE(SUM(p.amount),0) FROM invoice_payments p
                WHERE p.invoice_id=i.id AND p.voided_at IS NULL) received
            FROM invoices i
            WHERE i.payer_account_id=? AND i.status='issued' AND i.ledger_by IS NOT NULL
              AND (i.member_id IS NOT NULL OR EXISTS (SELECT 1 FROM invoice_charges c WHERE c.invoice_id=i.id))
              AND (i.member_id IS NULL OR EXISTS (SELECT 1 FROM account_members m
                  WHERE m.account_id=i.payer_account_id AND m.member_id=i.member_id))
              AND NOT EXISTS (SELECT 1 FROM invoice_charges c WHERE c.invoice_id=i.id AND NOT EXISTS
                  (SELECT 1 FROM account_members m WHERE m.account_id=i.payer_account_id AND m.member_id=c.member_id))";
    $params = [(int) $a['id']];
    if ($id !== null) { $sql .= ' AND i.id=?'; $params[] = $id; }
    return q_all($sql . ' ORDER BY i.issue_date DESC,i.id DESC', $params);
}

function billing_valid_date(string $value): bool
{
    $date = DateTimeImmutable::createFromFormat('!Y-m-d', $value);
    return $date && $date->format('Y-m-d') === $value && $value >= '1000-01-01';
}

function billing_atomic(callable $fn)
{
    $db = db();
    $db->beginTransaction();
    try {
        $result = $fn();
        $db->commit();
        return $result;
    } catch (Throwable $e) {
        if ($db->inTransaction()) { $db->rollBack(); }
        throw $e;
    }
}

function billing_transfer(string $value, string $date, string $ref): array
{
    $amount = str_replace(',', '.', trim($value));
    if (!preg_match('/^\d{1,8}(?:\.\d{1,2})?$/D', $amount) || billing_cents($amount) < 1
        || !billing_valid_date($date) || $date > date('Y-m-d')
        || !preg_match('~^[\pL\pN][\pL\pN./:_ -]{0,95}$~uD', trim($ref))) {
        throw new DomainException(t('Patikrinkite sumą, įmokos datą ir pavedimo numerį.'));
    }
    return ['amount' => $amount, 'date' => $date, 'ref' => trim($ref)];
}

function billing_add_payment(int $id, array $payment, int $actor): void
{
    $r = q_one("SELECT status,ledger_by FROM invoices WHERE id=? FOR UPDATE", [$id]);
    if (!$r || $r['status'] !== 'issued' || !$r['ledger_by']) {
        throw new DomainException(t('Pasirinkite patvirtintą sąskaitą.'));
    }
    try {
        q('INSERT INTO invoice_payments(invoice_id,amount,paid_on,reference,created_by) VALUES(?,?,?,?,?)',
          [$id, $payment['amount'], $payment['date'], $payment['ref'], $actor]);
    } catch (PDOException $e) {
        if (($e->errorInfo[1] ?? null) == 1062) {
            throw new DomainException(t('Toks pavedimas jau įrašytas.'));
        }
        throw $e;
    }
}

function billing_void(int $id, int $paymentId, string $reason, int $actor): void
{
    if (trim($reason) === '') { throw new DomainException(t('Nurodykite taisymo priežastį.')); }
    q_one('SELECT id FROM invoices WHERE id=? FOR UPDATE', [$id]);
    $saved = q("UPDATE invoice_payments SET voided_at=NOW(),voided_by=?,void_reason=?
           WHERE id=? AND invoice_id=? AND voided_at IS NULL", [$actor,mb_substr(trim($reason),0,255),$paymentId,$id]);
    if (!$saved->rowCount()) { throw new DomainException(t('Įmokos įrašas jau pasikeitė.')); }
}

function billing_cancel(int $id, string $reason): void
{
    $inv = q_one('SELECT * FROM invoices WHERE id=? FOR UPDATE', [$id]);
    if (!$inv || $inv['status'] !== 'issued' || (billing_ready() && billing_received($id) !== 0)) {
        throw new DomainException(t('Negalima anuliuoti sąskaitos su įmokomis.'));
    }
    if (billing_ready()) { q('UPDATE invoice_charges SET active=NULL WHERE invoice_id=?', [$id]); }
    q("UPDATE invoices SET status='cancelled',cancelled_at=NOW(),cancel_reason=?,updated_at=NOW() WHERE id=?",
        [mb_substr(trim($reason),0,255) ?: null,$id]);
}

// Kiekvienai šeimai vienas juodraštis grupėje. Nesant vienareikšmio mokėtojo sprendžia administratorius.
function billing_plan(int $gid, string $ym, string $fixed = ''): array
{
    if (!billing_valid_date($ym . '-01') || $ym > date('Y-m')) {
        throw new DomainException(t('Pasirinkite mėnesį.'));
    }
    $group = q_one('SELECT * FROM training_groups WHERE id=? AND is_active=1', [$gid]);
    if ($fixed !== '') {
        $fixed = str_replace(',','.',$fixed);
        if (!preg_match('/^\d{1,6}(?:\.\d{1,2})?$/D',$fixed) || billing_cents($fixed) <= 0) {
            throw new DomainException(t('Patikrinkite sumą.'));
        }
    }
    $rate = $fixed !== '' ? ['price'=>(float)$fixed,'cap'=>null] : ($group ? group_visit_price($group) : null);
    if (!$group || !$rate) {
        throw new DomainException(t('Pirmiausia nustatykite grupės treniruotės kainą.'));
    }
    $covered = q('SELECT member_id, invoice_id FROM invoice_charges WHERE group_id=? AND period_start=? AND active=1',
        [$gid,$ym . '-01'])->fetchAll(PDO::FETCH_KEY_PAIR);
    $options = [];
    foreach (billing_people() as $p) { $options[$p['mid']][$p['id']] = $p; }
    $rows = [];
    if ($fixed !== '') {
        // Dabartinė sudėtis gali nesutapti su istorine. Mokėtojai visada pasirenkami ranka.
        foreach (q_all("SELECT id,first_name,last_name FROM members WHERE group_id=? AND status='active' ORDER BY id", [$gid]) as $m) {
            $mid = (int)$m['id'];
            $rows[$mid] = ['name'=>trim($m['first_name'].' '.$m['last_name']), 'visits'=>0, 'sum'=>$rate['price'],
                'moved'=>false, 'existing'=>$covered[$mid] ?? null, 'options'=>$options[$mid] ?? []];
        }
        return ['group'=>$group,'rate'=>$rate,'rows'=>$rows,'month'=>$ym,'basis'=>'fixed'];
    }
    foreach (group_month_fees($group,$ym) as $mid=>$fee) {
        $people = $options[$mid] ?? [];
        $moved = $people && (int)reset($people)['group_id'] !== $gid;
        $rows[$mid] = $fee + ['moved'=>$moved, 'existing' => $covered[$mid] ?? null, 'options' => $options[$mid] ?? []];
    }
    if ($rows) {
        foreach (q_all("SELECT DISTINCT m.id,m.first_name,m.last_name FROM members m JOIN attendance a ON m.id=a.member_id
            WHERE a.group_id=? AND a.training_date BETWEEN ? AND LAST_DAY(?) AND a.present=1 ORDER BY m.last_name,m.first_name",
            [$gid,$ym . '-01',$ym . '-01']) as $m) {
            $rows[$m['id']]['name'] = trim($m['first_name'] . ' ' . $m['last_name']);
        }
    }
    ksort($rows);
    return ['group'=>$group, 'rate'=>$rate, 'rows'=>$rows, 'month'=>$ym,'basis'=>'attendance'];
}

function billing_generate(int $gid, string $ym, array $selection, string $revision, int $actor, string $fixed): int
{
    q_one('SELECT id FROM training_groups WHERE id=? FOR UPDATE', [$gid]);
    $plan = billing_plan($gid,$ym,$fixed);
    if ($revision !== hash('sha256', serialize($plan))) {
        throw new DomainException(t('Duomenys pasikeitė. Peržiūrėkite sumas dar kartą.'));
    }
    $families = [];
    foreach ($selection as $mid => $payer) {
        if (!$payer) { continue; }
        $r = $plan['rows'][$mid] ?? null;
        if (!is_string($payer) || !$r || $r['existing'] || !isset($r['options'][$payer])) {
            throw new DomainException(t('Patikrinkite mokėtoją.'));
        }
        $families[$payer][$mid] = $r;
    }
    if (!$families) { throw new DomainException(t('Pasirinkite bent vieną mokėtoją.')); }
    foreach ($families as $payer=>$family) {
        $lines = [];
        foreach ($family as $mid=>$r) {
            $p = $r['options'][$payer];
            $flat = $plan['basis']==='fixed';
            $lines[] = ['text'=>($flat ? t('Mėnesio mokestis') : t('Treniruotės')) . ' · ' . $ym . ' · ' . $r['name'] . ($flat ? '' : ' (' . $r['visits'] . ')'),
                'qty'=>1, 'unit'=>t('mėn.'), 'price'=>round($r['sum'],2)];
        }
        q("INSERT INTO invoices(payer_account_id,period_start,buyer_name,buyer_email,items,total,created_by) VALUES(?,?,?,?,?,?,?)",
           [$payer,$ym . '-01',$p['name'],$p['email'],json_encode($lines, JSON_UNESCAPED_UNICODE),invoice_total($lines),$actor]);
        $id = (int) db()->lastInsertId();
        foreach ($family as $mid=>$r) {
            q("INSERT INTO invoice_charges(invoice_id,member_id,group_id,period_start,visits,price,cap,amount,basis) VALUES(?,?,?,?,?,?,?,?,?)",
                [$id,$mid,$gid,$ym . '-01',$r['visits'],$plan['rate']['price'],$plan['rate']['cap'],$r['sum'],$plan['basis']]);
        }
    }
    return count($families);
}

// Sąmoningai priimame tik suderinto formato EUR įplaukas. Neatpažintų numerių nespėjame.
function billing_import_preview(string $csv): array
{
    $csv = trim(preg_replace('/^\xEF\xBB\xBF/', '', $csv));
    $lines = preg_split('/\R/u', $csv);
    if (!$lines || count($lines) > 201 || strlen($csv) > 100000 || trim(array_shift($lines)) !== 'pavedimas;data;eur;serija;numeris' || !$lines) {
        throw new DomainException(t('Patikrinkite antraštę ir eilučių skaičių. Vienu kartu iki 200 įmokų.'));
    }
    $rows = $seen = [];
    foreach ($lines as $l) {
        $parts = array_map('trim', str_getcsv($l, ';', '"', ''));
        if (count($parts) !== 5 || !preg_match('/^\d{1,10}$/D', $parts[4])) {
            throw new DomainException(t('Patikrinkite CSV eilutę.') . ' ' . (count($rows)+2));
        }
        [$ref,$date,$eur,$series,$no] = $parts;
        $payment = billing_transfer($eur,$date,$ref);
        $inv = q_one("SELECT id,series,number,buyer_name,total FROM invoices WHERE status='issued' AND ledger_by IS NOT NULL AND series=? AND number=?", [$series,(int) $no]);
        if (!$inv) { throw new DomainException(t('Nerasta patvirtinta sąskaita.') . ' ' . (count($rows)+2)); }
        $old = q_one('SELECT * FROM invoice_payments WHERE reference=? AND voided_at IS NULL', [$ref]);
        if (isset($seen[mb_strtolower($ref)]) || ($old && ($old['voided_at'] || (int)$old['invoice_id'] !== (int)$inv['id']
              || billing_cents($old['amount']) !== billing_cents($payment['amount']) || $old['paid_on'] !== $date))) {
            throw new DomainException(t('Nesutampa arba kartojasi pavedimo numeris.') . ' ' . $ref);
        }
        $seen[mb_strtolower($ref)] = true;
        $rows[] = ['inv'=>$inv, 'payment'=>$payment, 'skip'=>(bool)$old,'seen_id'=>(int)($old['id'] ?? 0)];
    }
    return $rows;
}

function billing_export(): void
{
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="karateka-' . date('Y-m-d') . '.csv"');
    header('Cache-Control: no-store');
    $f = fopen('php://output','wb');
    fwrite($f,"\xEF\xBB\xBF");
    fputcsv($f, [t('Numeris'),t('Pirkėjas'),t('Data'),t('Apmokėti iki'),t('Suma'),t('Gauta'),t('Likutis'),t('Būsena')],';','"','');
    $safe = static fn($s) => preg_match('/^[\pZ\s\x00-\x1F]*[=+@-]/u', (string)$s) ? "'" . $s : $s;
    $rows = q("SELECT i.*, COALESCE(p.received,0) received FROM invoices i LEFT JOIN
         (SELECT invoice_id,SUM(amount) received FROM invoice_payments WHERE voided_at IS NULL GROUP BY invoice_id) p ON p.invoice_id=i.id
         WHERE i.status='issued' ORDER BY i.issue_date DESC,i.id DESC");
    while ($r = $rows->fetch()) {
        fputcsv($f, [$safe(billing_reference($r)), $safe($r['buyer_name']), $r['issue_date'], $r['due_date'],
            number_format($r['total'],2,',',''),$r['ledger_by'] ? number_format($r['received'],2,',','') : '',
            $r['ledger_by'] ? number_format($r['total']-$r['received'],2,',','') : '',billing_label($r)],';','"','');
    }
    fclose($f);
    exit;
}
