<?php
// v2.16 (Denis): klubo parduotuvė (parduotuve.php) - kimono, diržai, apsaugos ir kt. Prekes, kategorijas ir jų vietą (tvarką)
// tvarko administratorius: Valdymas → Parduotuvė (admin/parduotuve.php). Pirkėjas susideda krepšelį ir pateikia užsakymą;
// mokėjimo internetu dar nėra - treneris susisiekia dėl dydžio, apmokėjimo ir atsiėmimo. Iš užsakymo - sąskaita faktūra (app/invoices.php).
// Parduotuvė lankytojams rodoma tik įjungus (nustatymas shop_open); kol išjungta - ją mato tik administratorius.

const SHOP_DIR = PUBLIC_DIR . '/uploads/parduotuve';
const SHOP_STOCK = ['in' => 'Yra', 'order' => 'Užsakoma', 'out' => 'Nėra'];
const SHOP_ORDER_STATUS = ['new' => 'Naujas', 'confirmed' => 'Patvirtintas', 'paid' => 'Apmokėtas', 'done' => 'Atiduotas', 'cancelled' => 'Atšauktas'];
const SHOP_MAX_QTY = 20;
const SHOP_PER_HOUR = 5;   // daugiausia užsakymų per valandą iš vieno IP

function shop_ready(): bool
{
    static $ok = null;
    if ($ok === null) {
        try {
            q_value('SELECT 1 FROM shop_orders LIMIT 1');
            $ok = true;
        } catch (PDOException $ex) {
            $ok = false;   // dar neimportuotas db/065
        }
    }
    return $ok;
}

/** Ar parduotuvė atidaryta lankytojams (nustatymas; nėra - uždaryta) */
function shop_open(): bool
{
    return site_setting('shop_open', '0') === '1';
}

/** Meniu nuoroda: tik atidarius, ne vaiko prisijungimui (vaikams - be pinigų, standartai 7.6) */
function shop_nav_visible(?array $a): bool
{
    return shop_ready() && shop_open() && !is_kid_login($a);
}

function shop_categories(): array
{
    return shop_ready() ? q_all('SELECT * FROM shop_categories ORDER BY sort, id') : [];
}

/** Prekės (be ištrintų); $public - tik matomos lankytojams */
function shop_items(bool $public = true): array
{
    if (!shop_ready()) {
        return [];
    }
    return q_all('SELECT * FROM shop_items WHERE deleted_at IS NULL' . ($public ? ' AND is_visible = 1' : '') . ' ORDER BY sort, id');
}

function shop_item(int $id): ?array
{
    return shop_ready() ? q_one('SELECT * FROM shop_items WHERE id = ?', [$id]) : null;
}

function shop_photos(array $item): array
{
    $p = json_decode((string) ($item['photos'] ?? ''), true);
    return is_array($p) ? array_values(array_filter($p, function ($x) { return is_string($x) && preg_match('/^[a-f0-9]{24}\.jpg$/', $x); })) : [];
}

function shop_photo_url(string $name, bool $thumb = true): string
{
    return url('uploads/parduotuve/' . ($thumb ? 'thumb_' : '') . $name);
}

/** Dydžiai: „110, 120, 130“ → ['110', '120', '130'] */
function shop_sizes(array $item): array
{
    $out = [];
    foreach (preg_split('/[,;\n]+/', (string) ($item['sizes'] ?? '')) as $s) {
        $s = trim($s);
        if ($s !== '' && !in_array($s, $out, true)) {
            $out[] = mb_substr($s, 0, 30);
        }
    }
    return $out;
}

function shop_money(?string $v): string
{
    return $v === null || $v === '' ? '' : money_fmt((float) $v);
}

/** Kategorijos ženkliukas (jei neįrašytas - 🛍) */
function shop_icon(?array $cat): string
{
    $i = trim((string) ($cat['icon'] ?? ''));
    return $i !== '' ? $i : '🛍';
}

/** Kainos tekstas (iš skaičių, įrašytų su kableliu ar tašku): null - tuščia, false - neteisinga */
function shop_parse_price(string $v)
{
    $v = str_replace([' ', '€', ','], ['', '', '.'], trim($v));
    if ($v === '') {
        return null;
    }
    return is_numeric($v) && (float) $v >= 0 && (float) $v < 100000 ? round((float) $v, 2) : false;
}

/** Nauji (dar nepatvirtinti) užsakymai - darbų skaičius meniu */
function shop_new_orders_count(): int
{
    if (!shop_ready() || !can('shop')) {
        return 0;
    }
    return (int) q_value("SELECT COUNT(*) FROM shop_orders WHERE status = 'new'");
}

function shop_order_get(int $id): ?array
{
    $o = shop_ready() ? q_one('SELECT * FROM shop_orders WHERE id = ?', [$id]) : null;
    if ($o) {
        $o['lines'] = json_decode((string) $o['items'], true) ?: [];
    }
    return $o;
}

function shop_order_no(array $o): string
{
    return sprintf('%04d', (int) $o['id']);
}

/**
 * Pateikti užsakymą: krepšelis [{id, size, qty}] tikrinamas serveryje (kaina, dydis, ar prekė yra), kaina - iš duomenų bazės.
 * Grąžina užsakymą arba išmeta RuntimeException su klaida pirkėjui.
 */
function shop_order_place(array $cart, array $who, ?array $account): array
{
    $lines = [];
    $total = 0.0;
    foreach (array_slice($cart, 0, 50) as $c) {
        $it = is_array($c) ? shop_item((int) ($c['id'] ?? 0)) : null;
        if (!$it || $it['deleted_at'] !== null || !(int) $it['is_visible']) {
            throw new RuntimeException(t('Kai kurių prekių jau nėra. Atnaujinkite puslapį ir peržiūrėkite krepšelį.'));
        }
        if ($it['price'] === null || $it['stock'] === 'out') {
            throw new RuntimeException(t('Prekės „{n}“ dabar užsakyti negalima.', ['n' => $it['name']]));
        }
        $sizes = shop_sizes($it);
        $size = trim((string) ($c['size'] ?? ''));
        if ($sizes && !in_array($size, $sizes, true)) {
            throw new RuntimeException(t('Pasirinkite dydį: {n}.', ['n' => $it['name']]));
        }
        $qty = max(1, min(SHOP_MAX_QTY, (int) ($c['qty'] ?? 1)));
        $lines[] = ['id' => (int) $it['id'], 'name' => (string) $it['name'], 'size' => $sizes ? $size : '', 'qty' => $qty, 'price' => (float) $it['price']];
        $total += $qty * (float) $it['price'];
    }
    if (!$lines) {
        throw new RuntimeException(t('Krepšelis tuščias.'));
    }
    $name = mb_substr(trim((string) ($who['name'] ?? '')), 0, 120);
    $phone = mb_substr(trim((string) ($who['phone'] ?? '')), 0, 40);
    $email = mb_strtolower(mb_substr(trim((string) ($who['email'] ?? '')), 0, 190));
    if ($name === '' || ($phone === '' && $email === '')) {
        throw new RuntimeException(t('Įrašykite vardą, pavardę ir telefoną arba el. paštą.'));
    }
    if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        throw new RuntimeException(t('Patikrinkite el. pašto adresą.'));
    }
    if ($phone !== '' && !preg_match('/^\+?[0-9 ()\-]{6,20}$/', $phone)) {
        throw new RuntimeException(t('Patikrinkite telefono numerį.'));
    }
    $token = bin2hex(random_bytes(12));
    q('INSERT INTO shop_orders (token, account_id, name, phone, email, note, items, total) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [$token, $account ? (int) $account['id'] : null, $name, $phone ?: null, $email ?: null, mb_substr(trim((string) ($who['note'] ?? '')), 0, 2000) ?: null,
         json_encode($lines, JSON_UNESCAPED_UNICODE), round($total, 2)]);
    $o = shop_order_get((int) db()->lastInsertId());
    // Administratoriams - darbas (kol užsakymas naujas), pirkėjui - patvirtinimas el. paštu
    notify_admins('shop_order', t('Naujas užsakymas Nr. {n}', ['n' => shop_order_no($o)]), $name . ' · ' . money_fmt((float) $o['total']), 'admin/parduotuve.php?skiltis=uzsakymai#u' . (int) $o['id'], null, (int) $o['id']);
    if ($email !== '') {
        mail_send_tpl($email, 'shop_order', ['name' => $name, 'no' => shop_order_no($o), 'items' => shop_order_text($o), 'total' => money_fmt((float) $o['total']),
            'link' => abs_url('parduotuve.php?uzsakymas=' . $token)]);
    }
    return $o;
}

/** Užsakymo prekės tekstu (laiškui): „Kimono vaikams (130) × 1 - 35 €“ */
function shop_order_text(array $o): string
{
    $out = [];
    foreach ($o['lines'] as $l) {
        $out[] = '• ' . tr_text($l['name']) . ($l['size'] !== '' ? ' (' . $l['size'] . ')' : '') . ' × ' . (int) $l['qty'] . ' - ' . money_fmt($l['qty'] * $l['price']);
    }
    return implode("\n", $out);
}

/** Užsakymo būsena pasikeitė - darbas „naujas užsakymas“ baigtas */
function shop_order_status(int $id, string $status): void
{
    if (!isset(SHOP_ORDER_STATUS[$status])) {
        return;
    }
    q('UPDATE shop_orders SET status = ?, updated_at = NOW() WHERE id = ?', [$status, $id]);
    if ($status !== 'new') {
        q('UPDATE notifications SET done_at = NOW() WHERE type = "shop_order" AND ref_id = ? AND done_at IS NULL', [$id]);
    }
}

/** Pavyzdinės prekės (be kainų, kad nieko neišgalvotume) - tuščiai parduotuvei, kad būtų nuo ko pradėti */
function shop_add_samples(): int
{
    $cats = [
        ['🥋', 'Kimono', [
            ['Kimono vaikams', 'Baltas karate kimono, medvilnė', '110, 120, 130, 140, 150, 160'],
            ['Kimono suaugusiems', 'Baltas karate kimono, medvilnė', '160, 170, 180, 190, 200'],
        ]],
        ['🎗️', 'Diržai', [
            ['Diržas', 'Spalva - pagal laipsnį (diržo spalvą įrašykite pastaboje)', '220, 240, 260, 280'],
        ]],
        ['🥊', 'Apsaugos', [
            ['Kumščių apsaugos (pirštinės)', 'Varžyboms ir treniruotėms', 'XS, S, M, L, XL'],
            ['Blauzdų ir pėdų apsaugos', 'Varžyboms ir treniruotėms', 'XS, S, M, L, XL'],
            ['Dantų apsauga', '', 'Vaikų, Suaugusiųjų'],
            ['Kirkšnies apsauga', '', 'S, M, L'],
        ]],
        ['👕', 'Klubo atributika', [
            ['Klubo marškinėliai', 'Su klubo logotipu', '122, 134, 146, 158, S, M, L, XL'],
            ['Sportinis krepšys', '', ''],
        ]],
    ];
    $n = 0;
    $sortC = (int) q_value('SELECT COALESCE(MAX(sort), 0) FROM shop_categories');
    foreach ($cats as [$icon, $cname, $items]) {
        q('INSERT INTO shop_categories (name, icon, sort) VALUES (?, ?, ?)', [$cname, $icon, ++$sortC]);
        $cid = (int) db()->lastInsertId();
        foreach ($items as $i => [$name, $sum, $sizes]) {
            q('INSERT INTO shop_items (category_id, name, summary, sizes, sort, is_visible) VALUES (?, ?, ?, ?, ?, 1)', [$cid, $name, $sum ?: null, $sizes ?: null, $i + 1]);
            $n++;
        }
    }
    return $n;
}
