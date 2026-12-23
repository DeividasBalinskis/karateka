<?php
// v2.16 (Denis): sąskaitos faktūros - Valdymas → Sąskaitos (admin/saskaitos.php). Juodraštis → „✓ Patvirtinti ir siųsti“:
// suteikiamas kitas numeris serijoje (be tarpų), sąskaita užrakinama, PDF siunčiamas pirkėjui el. paštu.
// Patvirtinta sąskaita netrinama - tik anuliuojama (numeris lieka). Pardavėjo rekvizitai - „Rekvizitai“ skiltyje (nustatymas invoice_seller);
// jie įrašomi į sąskaitą patvirtinimo metu, todėl vėliau pakeitus rekvizitus senos sąskaitos nesikeičia.
// PVM neskaičiuojamas (sąskaita be PVM) - ar klubas PVM mokėtojas, reikia patikslinti (docs/handoff.md).

const INVOICE_STATUS = ['draft' => 'Juodraštis', 'issued' => 'Patvirtinta', 'cancelled' => 'Anuliuota'];

function invoices_ready(): bool
{
    static $ok = null;
    if ($ok === null) {
        try {
            q_value('SELECT 1 FROM invoices LIMIT 1');
            $ok = true;
        } catch (PDOException $ex) {
            $ok = false;   // dar neimportuotas db/066
        }
    }
    return $ok;
}

/** Pardavėjo rekvizitai: išsaugoti (invoice_seller), o ko nėra - iš pagrindinio puslapio „Kontaktai“ (pavadinimas, kodas, sąskaita, el. paštas, telefonas) */
function invoice_seller(): array
{
    $d = ['name' => '', 'code' => '', 'vat' => '', 'address' => '', 'iban' => '', 'bank' => '', 'email' => '', 'phone' => '',
          'series' => 'KA', 'start' => 1, 'due_days' => 14, 'issuer' => '', 'footer' => ''];
    foreach (function_exists('home_page') ? home_page() : [] as $b) {
        if (($b['type'] ?? '') !== 'contacts') {
            continue;
        }
        foreach ((array) ($b['d']['items'] ?? []) as $it) {
            $v = trim((string) ($it['value'] ?? ''));
            switch ((string) ($it['mark'] ?? '')) {
                case 'V': $d['name'] = trim((string) ($it['label'] ?? '')); break;
                case '#': $d['code'] = $v; break;
                case '$': $d['iban'] = $v; break;
                case '@': $d['email'] = $v; break;
                case 'T': $d['phone'] = $v; break;
            }
        }
    }
    $saved = json_decode((string) site_setting('invoice_seller', ''), true);
    foreach (is_array($saved) ? $saved : [] as $k => $v) {
        if (array_key_exists($k, $d) && $v !== '' && $v !== null) {
            $d[$k] = is_int($d[$k]) ? (int) $v : (string) $v;
        }
    }
    return $d;
}

/** Ko trūksta, kad sąskaitą būtų galima patvirtinti */
function invoice_seller_missing(array $s): array
{
    $miss = [];
    foreach (['name' => t('pavadinimas'), 'code' => t('įmonės kodas'), 'address' => t('adresas'), 'iban' => t('banko sąskaita'), 'series' => t('Serija')] as $k => $l) {
        if (trim((string) $s[$k]) === '') {
            $miss[] = $l;
        }
    }
    return $miss;
}

function invoice_get(int $id): ?array
{
    $i = invoices_ready() ? q_one('SELECT * FROM invoices WHERE id = ?', [$id]) : null;
    if ($i) {
        $i['lines'] = json_decode((string) $i['items'], true) ?: [];
        $i['seller_data'] = json_decode((string) $i['seller'], true) ?: [];
    }
    return $i;
}

/** Eilutės iš formos: [{text, qty, unit, price}] - tuščios praleidžiamos */
function invoice_lines_clean(array $text, array $qty, array $unit, array $price): array
{
    $out = [];
    foreach ($text as $i => $t) {
        $t = mb_substr(trim((string) $t), 0, 300);
        $q = str_replace(',', '.', trim((string) ($qty[$i] ?? '')));
        $p = str_replace([' ', ','], ['', '.'], trim((string) ($price[$i] ?? '')));
        if ($t === '' && $p === '') {
            continue;
        }
        if ($t === '' || !preg_match('/^\d{1,8}(?:\.\d{1,3})?$/D', $q) || (float)$q <= 0 ||
            !preg_match('/^-?\d{1,8}(?:\.\d{1,2})?$/D', $p) || abs($q * $p) >= 100000000) {
            throw new DomainException(t('Patikrinkite pavadinimą, kiekį ir kainą. Kiekis turi būti didesnis už nulį.'));
        }
        $out[] = ['text' => $t, 'qty' => (float)$q, 'unit' => mb_substr(trim((string) ($unit[$i] ?? '')),0,12) ?: t('vnt.'), 'price' => (float)$p];
    }
    if (abs(invoice_total($out)) >= 100000000) {
        throw new DomainException(t('Per didelė suma.'));
    }
    return $out;
}

function invoice_total(array $lines): float
{
    $s = 0.0;
    foreach ($lines as $l) {
        $s += round((float) $l['qty'] * (float) $l['price'], 2);
    }
    return round($s, 2);
}

/** „KA Nr. 0007“ (juodraščiui - „be numerio“) */
function invoice_no(array $inv): string
{
    return $inv['number'] ? trim((string) $inv['series'] . ' ' . t('Nr.') . ' ' . sprintf('%04d', (int) $inv['number'])) : t('be numerio');
}

function invoice_filename(array $inv): string
{
    return 'saskaita-' . ($inv['number'] ? preg_replace('/[^A-Za-z0-9]+/', '', (string) $inv['series']) . '-' . sprintf('%04d', (int) $inv['number']) : 'juodrastis-' . (int) $inv['id']) . '.pdf';
}

/** Suma pinigais sąskaitoje: 1 250,50 */
function invoice_money(float $v): string
{
    return number_format($v, 2, ',', ' ');
}

/**
 * Patvirtinti: kitas numeris serijoje (užraktas - du žmonės vienu metu negaus to paties), data, terminas, pardavėjo rekvizitai.
 * Grąžina klaidos tekstą arba null.
 */
function invoice_issue(int $id, array $me): ?string
{
    $inv = invoice_get($id);
    if (!$inv || $inv['status'] !== 'draft') {
        return t('Sąskaita jau patvirtinta.');
    }
    $s = invoice_seller();
    if ($miss = invoice_seller_missing($s)) {
        return t('Pirmiausia įrašykite rekvizitus („Rekvizitai“): {l}.', ['l' => implode(', ', $miss)]);
    }
    if (trim((string) $inv['buyer_name']) === '' || !$inv['lines'] || invoice_total($inv['lines']) <= 0) {
        return t('Įrašykite pirkėją ir bent vieną eilutę su kaina.');
    }
    $series = mb_substr(trim((string) $s['series']), 0, 10);
    $num = max((int) q_value('SELECT COALESCE(MAX(number), 0) FROM invoices WHERE series = ?', [$series]), (int) $s['start'] - 1) + 1;
    $issue = $inv['issue_date'] ?: date('Y-m-d');
    $due = $inv['due_date'] ?: date('Y-m-d', strtotime($issue . ' +' . max(0, (int) $s['due_days']) . ' days'));
    $seller = $s;
    if (trim((string) $seller['issuer']) === '') {
        $seller['issuer'] = trim($me['first_name'] . ' ' . $me['last_name']);
    }
    $changed = q("UPDATE invoices SET status = 'issued', series = ?, number = ?, issue_date = ?, due_date = ?, seller = ?, total = ?, issued_by = ?, issued_at = NOW(), updated_at = NOW()
       WHERE id = ? AND status = 'draft'", [$series, $num, $issue, $due, json_encode($seller, JSON_UNESCAPED_UNICODE), invoice_total($inv['lines']), (int) $me['id'], $id]);
    if (!$changed->rowCount()) { return t('Sąskaita jau patvirtinta.'); }
    if (billing_ready() && !invoice_check_order($inv, true)) { q('UPDATE invoices SET ledger_by=? WHERE id=?',[(int)$me['id'],$id]); }
    return null;
}

// Užsakymo žyma nėra įmoka. Jau apmokėto, atiduoto arba atšaukto užsakymo
// neskelbiame šeimai kaip skolos, kol administratorius nepatikrino įrašo.
function invoice_check_order(array $inv, bool $lock = false): bool
{
    if (empty($inv['order_id'])) { return false; }
    $status = q_value('SELECT status FROM shop_orders WHERE id=?' . ($lock ? ' FOR UPDATE' : ''), [(int)$inv['order_id']]);
    return !in_array($status, ['new','confirmed'], true);
}

/** Siųsti PDF pirkėjui el. paštu (pirkėjo kalba nežinoma - ta, kuria dabar naršoma) */
function invoice_send(array $inv, string $to): bool
{
    if (!empty($inv['order_id']) && billing_ready() && empty($inv['ledger_by'])) {
        throw new DomainException(t('Pirma sutikrinkite užsakymo apmokėjimą.'));
    }
    if (!empty($inv['payer_account_id'])) {
        $a = q_one('SELECT id,email,status FROM accounts WHERE id=?', [(int)$inv['payer_account_id']]);
        if (!$a || mb_strtolower($to) !== mb_strtolower((string)$inv['buyer_email'])
            || mb_strtolower($to) !== mb_strtolower((string)$a['email']) || !billing_family($a,(int)$inv['id'])) {
            throw new DomainException(t('Patikrinkite mokėtoją.'));
        }
    }
    $note = trim((string) $inv['note']);
    [$subject, $body] = mail_tpl('invoice', ['no' => invoice_no($inv), 'total' => money_fmt((float) $inv['total']), 'due' => (string) $inv['due_date'], 'note' => $note]);
    $ok = send_mail($to, $subject, $body, [['name' => invoice_filename($inv), 'type' => 'application/pdf', 'data' => invoice_pdf($inv)]]);
    if ($ok) {
        q('UPDATE invoices SET sent_at = NOW(), sent_to = ? WHERE id = ?', [mb_substr($to, 0, 190), (int) $inv['id']]);
    }
    return $ok;
}

/** Juodraštis iš parduotuvės užsakymo */
function invoice_from_order(array $o, array $me): int
{
    $lines = [];
    foreach ($o['lines'] as $l) {
        $lines[] = ['text' => $l['name'] . ($l['size'] !== '' ? ' (' . $l['size'] . ')' : ''), 'qty' => (int) $l['qty'], 'unit' => t('vnt.'), 'price' => (float) $l['price']];
    }
    q('INSERT INTO invoices (buyer_name, buyer_email, order_id, items, total, note, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [$o['name'], $o['email'], (int) $o['id'], json_encode($lines, JSON_UNESCAPED_UNICODE), invoice_total($lines),
         t('Užsakymas Nr. {n}', ['n' => shop_order_no($o)]), (int) $me['id']]);
    $id = (int) db()->lastInsertId();
    q('UPDATE shop_orders SET invoice_id = ? WHERE id = ?', [$id, (int) $o['id']]);
    return $id;
}

/** Suma žodžiais: 85.5 → „Aštuoniasdešimt penki eurai 50 ct“ */
function amount_words_lt(float $v): string
{
    $v = round(abs($v), 2);
    $eur = (int) floor($v);
    $ct = (int) round(($v - $eur) * 100);
    $ones = ['', 'vienas', 'du', 'trys', 'keturi', 'penki', 'šeši', 'septyni', 'aštuoni', 'devyni'];
    $teens = ['dešimt', 'vienuolika', 'dvylika', 'trylika', 'keturiolika', 'penkiolika', 'šešiolika', 'septyniolika', 'aštuoniolika', 'devyniolika'];
    $tens = ['', '', 'dvidešimt', 'trisdešimt', 'keturiasdešimt', 'penkiasdešimt', 'šešiasdešimt', 'septyniasdešimt', 'aštuoniasdešimt', 'devyniasdešimt'];
    $form = function (int $n, array $w) {   // [1, 2-9, 0 ir 10-20] - linksnis pagal skaičių
        $u = $n % 10;
        $t = $n % 100;
        return ($u === 0 || ($t >= 11 && $t <= 19)) ? $w[2] : ($u === 1 ? $w[0] : $w[1]);
    };
    $three = function (int $n) use ($ones, $teens, $tens, $form): array {
        $out = [];
        if ($n >= 100) {
            $h = intdiv($n, 100);
            $out[] = ($h > 1 ? $ones[$h] . ' ' : '') . $form($h, ['šimtas', 'šimtai', 'šimtų']);
            $n %= 100;
        }
        if ($n >= 10 && $n < 20) {
            $out[] = $teens[$n - 10];
        } else {
            if ($n >= 20) {
                $out[] = $tens[intdiv($n, 10)];
            }
            if ($n % 10) {
                $out[] = $ones[$n % 10];
            }
        }
        return $out;
    };
    $words = [];
    if ($eur === 0) {
        $words[] = 'nulis';
    }
    $mil = intdiv($eur, 1000000);
    $th = intdiv($eur % 1000000, 1000);
    $rest = $eur % 1000;
    if ($mil) {
        $words = array_merge($words, $three($mil), [$form($mil, ['milijonas', 'milijonai', 'milijonų'])]);
    }
    if ($th) {
        $words = array_merge($words, $th === 1 ? [] : $three($th), [$form($th, ['tūkstantis', 'tūkstančiai', 'tūkstančių'])]);
    }
    $words = array_merge($words, $three($rest));
    $txt = implode(' ', array_filter($words)) . ' ' . $form($eur, ['euras', 'eurai', 'eurų']) . ' ' . sprintf('%02d', $ct) . ' ct';
    return mb_strtoupper(mb_substr($txt, 0, 1)) . mb_substr($txt, 1);
}

/** Sąskaita faktūra PDF (A4) */
function invoice_pdf(array $inv): string
{
    require_once APP_DIR . '/pdf.php';
    $s = $inv['seller_data'] ?: invoice_seller();
    $lines = $inv['lines'];
    $p = pdf_new();
    pdf_page($p);
    $L = 18;
    $R = 192;
    $ink = [23, 20, 15];
    $muted = [107, 100, 88];
    // Antraštė
    pdf_text($p, $L, 24, (string) $s['name'], 15, true, 'L', 0, $ink);
    pdf_text($p, 110, 20, 'SĄSKAITA FAKTŪRA', 16, true, 'R', $R - 110, $ink);
    $no = $inv['number'] ? 'Serija ' . $inv['series'] . ' Nr. ' . sprintf('%04d', (int) $inv['number']) : 'JUODRAŠTIS - be numerio';
    pdf_text($p, 110, 27, $no, 11, true, 'R', $R - 110, $inv['number'] ? $ink : [176, 40, 40]);
    pdf_text($p, 110, 33, 'Data: ' . ($inv['issue_date'] ?: date('Y-m-d')), 10, false, 'R', $R - 110, $ink);
    if ($inv['due_date'] || $inv['number']) {
        pdf_text($p, 110, 38, 'Apmokėti iki: ' . (string) $inv['due_date'], 10, false, 'R', $R - 110, $ink);
    }
    if ($inv['status'] === 'cancelled') {
        pdf_text($p, 110, 44, 'ANULIUOTA', 12, true, 'R', $R - 110, [176, 40, 40]);
    }
    pdf_line($p, $L, 48, $R, 48, 0.4, [200, 194, 182]);
    // Pardavėjas ir pirkėjas
    $block = function (float $x, string $title, array $rows) use (&$p, $muted, $ink) {
        pdf_text($p, $x, 56, $title, 8, true, 'L', 0, $muted);
        $y = 62;
        foreach ($rows as $i => $r) {
            if (trim((string) $r) === '') {
                continue;
            }
            foreach (pdf_wrap((string) $r, 82, $i === 0 ? 10.5 : 9, $i === 0) as $ln) {
                pdf_text($p, $x, $y, $ln, $i === 0 ? 10.5 : 9, $i === 0, 'L', 0, $ink);
                $y += $i === 0 ? 5.2 : 4.6;
            }
        }
        return $y;
    };
    $y1 = $block($L, 'PARDAVĖJAS', [(string) $s['name'], $s['code'] ? 'Įmonės kodas: ' . $s['code'] : '', $s['vat'] ? 'PVM mokėtojo kodas: ' . $s['vat'] : '',
        (string) $s['address'], $s['iban'] ? 'A. s.: ' . $s['iban'] : '', (string) $s['bank'], $s['email'] ? 'El. paštas: ' . $s['email'] : '', $s['phone'] ? 'Tel.: ' . $s['phone'] : '']);
    $y2 = $block(110, 'PIRKĖJAS', [(string) $inv['buyer_name'], $inv['buyer_code'] ? 'Kodas: ' . $inv['buyer_code'] : '', $inv['buyer_vat'] ? 'PVM mokėtojo kodas: ' . $inv['buyer_vat'] : '',
        (string) $inv['buyer_address'], $inv['buyer_email'] ? 'El. paštas: ' . $inv['buyer_email'] : '']);
    $y = max($y1, $y2, 90) + 6;
    // Lentelė
    $cols = [[$L, 10, 'Nr.', 'L'], [$L + 10, 86, 'Pavadinimas', 'L'], [$L + 96, 18, 'Kiekis', 'R'], [$L + 114, 18, 'Mato vnt.', 'C'], [$L + 132, 21, 'Kaina, €', 'R'], [$L + 153, 21, 'Suma, €', 'R']];
    $head = function (float $y) use (&$p, $cols, $L, $R, $ink) {
        pdf_rect($p, $L, $y - 5, $R - $L, 7.5, [241, 237, 228]);
        foreach ($cols as [$x, $w, $t, $a]) {
            pdf_text($p, $x + ($a === 'L' ? 1.5 : 0), $y, $t, 8.5, true, $a, $w - ($a === 'R' ? 1.5 : 0), $ink);
        }
        return $y + 7;
    };
    $y = $head($y);
    foreach ($lines as $i => $l) {
        $wrap = pdf_wrap((string) $l['text'], 83, 9.5);
        $h = count($wrap) * 4.6 + 2.4;
        if ($y + $h > 262) {
            pdf_page($p);
            $y = $head(24);
        }
        $qty = rtrim(rtrim(number_format((float) $l['qty'], 3, ',', ' '), '0'), ',');
        pdf_text($p, $L + 1.5, $y, (string) ($i + 1), 9.5, false, 'L', 0, $ink);
        foreach ($wrap as $k => $ln) {
            pdf_text($p, $L + 11.5, $y + $k * 4.6, $ln, 9.5, false, 'L', 0, $ink);
        }
        pdf_text($p, $L + 96, $y, $qty, 9.5, false, 'R', 16.5, $ink);
        pdf_text($p, $L + 114, $y, (string) $l['unit'], 9.5, false, 'C', 18, $ink);
        pdf_text($p, $L + 132, $y, invoice_money((float) $l['price']), 9.5, false, 'R', 19.5, $ink);
        pdf_text($p, $L + 153, $y, invoice_money(round((float) $l['qty'] * (float) $l['price'], 2)), 9.5, false, 'R', 19.5, $ink);
        $y += $h;
        pdf_line($p, $L, $y - 3.2, $R, $y - 3.2, 0.15, [214, 208, 196]);
    }
    if ($y > 236) {
        pdf_page($p);
        $y = 30;
    }
    $total = invoice_total($lines);
    $y += 3;
    pdf_text($p, $L + 96, $y, 'Iš viso mokėti:', 11, true, 'L', 0, $ink);
    pdf_text($p, $L + 132, $y, invoice_money($total) . ' €', 11, true, 'R', 40.5, $ink);
    $y += 7;
    foreach (pdf_wrap('Suma žodžiais: ' . amount_words_lt($total), $R - $L, 9.5) as $ln) {
        pdf_text($p, $L, $y, $ln, 9.5, false, 'L', 0, $ink);
        $y += 4.8;
    }
    if ($inv['number']) {
        pdf_text($p, $L, $y + 1, 'Mokėjimo paskirtis: sąskaita ' . $inv['series'] . ' Nr. ' . sprintf('%04d', (int) $inv['number']), 9.5, false, 'L', 0, $ink);
        $y += 6;
    }
    if (trim((string) $inv['note']) !== '') {
        $y += 2;
        foreach (pdf_wrap('Pastaba: ' . trim((string) $inv['note']), $R - $L, 9.5) as $ln) {
            pdf_text($p, $L, $y, $ln, 9.5, false, 'L', 0, $ink);
            $y += 4.8;
        }
    }
    $y = max($y + 14, 236);
    if ($y > 270) {
        pdf_page($p);
        $y = 40;
    }
    // Parašų linijos prasideda po užrašu (šrifto plotis skiriasi - skaičiuojama)
    $lab1 = 'Sąskaitą išrašė: ';
    $lab2 = 'Sąskaitą priėmė: ';
    pdf_text($p, $L, $y, $lab1 . ((string) ($s['issuer'] ?? '')), 9.5, false, 'L', 0, $ink);
    pdf_line($p, $L + pdf_width($lab1, 9.5) + 0.5, $y + 1.2, $L + 82, $y + 1.2, 0.2, [150, 144, 132]);
    pdf_text($p, 110, $y, $lab2, 9.5, false, 'L', 0, $ink);
    pdf_line($p, 110 + pdf_width($lab2, 9.5) + 0.5, $y + 1.2, $R, $y + 1.2, 0.2, [150, 144, 132]);
    if (trim((string) ($s['footer'] ?? '')) !== '') {
        foreach (pdf_wrap((string) $s['footer'], $R - $L, 8.5) as $k => $ln) {
            pdf_text($p, $L, 284 + $k * 4.2, $ln, 8.5, false, 'L', 0, $muted);
        }
    }
    return pdf_output($p, 'Sąskaita faktūra ' . invoice_no($inv));
}
