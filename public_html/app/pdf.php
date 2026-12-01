<?php
// v2.16: mažas PDF kūrėjas be bibliotekų (sąskaitoms faktūroms, app/invoices.php). A4, koordinatės - milimetrais nuo viršutinio kairiojo kampo.
// Šriftas įdedamas į failą: DejaVu Sans (app/fonts/, tik reikalingos raidės - tools/pdf-sriftas/mazinti.py): lotynų, lietuvių, kirilica, €, kabutės.
// Be įdėto šrifto (standartinis Helvetica) dalis peržiūros programų nerodė ą č ę ė į ų ū - todėl Helvetica lieka tik atsarginis variantas,
// jei šrifto failų nėra: WinAnsi koduotė + lietuviškos raidės laisvose vietose (/Differences).

const PDF_DIFF = '129 /aogonek 131 /uogonek 134 /umacron 135 /Aogonek 136 /Ccaron 137 /Eogonek 139 /Edotaccent 141 /ccaron 143 /eogonek 144 /edotaccent 152 /Iogonek 153 /Umacron 155 /Uogonek 157 /iogonek';
const PDF_LT = ['ą' => 0x81, 'č' => 0x8D, 'ę' => 0x8F, 'ė' => 0x90, 'į' => 0x9D, 'ų' => 0x83, 'ū' => 0x86,
                'Ą' => 0x87, 'Č' => 0x88, 'Ę' => 0x89, 'Ė' => 0x8B, 'Į' => 0x98, 'Ų' => 0x9B, 'Ū' => 0x99];
const PDF_WIN = ['€' => 0x80, '‚' => 0x82, '„' => 0x84, '…' => 0x85, 'Š' => 0x8A, 'Ž' => 0x8E, '‘' => 0x91, '’' => 0x92, '“' => 0x93, '”' => 0x94,
                 '•' => 0x95, '–' => 0x96, '—' => 0x97, 'š' => 0x9A, 'ž' => 0x9E, 'Ÿ' => 0x9F];
const PDF_W = [
    'F1' => [
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
    1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
    333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584, 350,
    556, 556, 222, 556, 333, 1000, 556, 667, 722, 667, 667, 667, 1000, 500, 611, 556, 556, 222, 222, 333, 333, 350, 556, 1000, 278, 722, 500, 722, 944, 222, 500, 667,
    278, 333, 556, 556, 556, 556, 260, 556, 333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 556, 537, 278, 333, 333, 365, 556, 834, 834, 834, 611,
    667, 667, 667, 667, 667, 667, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611,
    556, 556, 556, 556, 556, 556, 889, 500, 556, 556, 556, 556, 278, 278, 278, 278, 556, 556, 556, 556, 556, 556, 556, 584, 611, 556, 556, 556, 556, 500, 556, 500,
    ],
    'F2' => [
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611,
    975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556,
    333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584, 350,
    556, 556, 278, 611, 500, 1000, 611, 722, 722, 667, 667, 667, 1000, 556, 611, 556, 556, 278, 278, 500, 500, 350, 556, 1000, 278, 722, 556, 722, 944, 278, 500, 667,
    278, 333, 556, 556, 556, 556, 280, 556, 333, 737, 370, 556, 584, 333, 737, 333, 400, 584, 333, 333, 333, 611, 556, 278, 333, 333, 365, 556, 834, 834, 834, 611,
    722, 722, 722, 722, 722, 722, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, 722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611,
    556, 556, 556, 556, 556, 556, 889, 556, 556, 556, 556, 556, 278, 278, 278, 278, 611, 611, 611, 611, 611, 611, 611, 584, 611, 611, 611, 611, 611, 556, 611, 556,
    ],
];

/** Įdedamas šriftas: F1 - paprastas, F2 - pusjuodis; null - failų nėra (tada Helvetica) */
function pdf_font(string $id): ?array
{
    static $fonts = [];
    if (!array_key_exists($id, $fonts)) {
        $base = APP_DIR . '/fonts/' . ($id === 'F2' ? 'dejavu-sans-bold' : 'dejavu-sans');
        $f = is_file($base . '.php') && is_file($base . '.ttf') && function_exists('gzcompress') ? require $base . '.php' : null;
        if (is_array($f)) {
            $f['file'] = $base . '.ttf';
        }
        $fonts[$id] = is_array($f) ? $f : null;
    }
    return $fonts[$id];
}

/** Tekstas → įdėto šrifto raidės [[glyph id, plotis, unicode]]; nežinoma raidė - lotyniška (iconv) arba „?“ */
function pdf_glyphs(string $s, array $font): array
{
    $map = $font['map'];
    $out = [];
    foreach (preg_split('//u', $s, -1, PREG_SPLIT_NO_EMPTY) as $ch) {
        $cp = mb_ord($ch);
        if ($cp === 9 || $cp === 10 || $cp === 13) {
            $cp = 32;
        }
        if (!isset($map[$cp])) {
            $t = function_exists('iconv') ? @iconv('UTF-8', 'ASCII//TRANSLIT', $ch) : false;
            if (is_string($t) && $t !== '' && preg_match('/^[\x20-\x7E]+$/', $t)) {
                foreach (str_split($t) as $c) {
                    $out[] = [$map[ord($c)][0], $map[ord($c)][1], ord($c)];
                }
                continue;
            }
            $cp = 63;
        }
        $out[] = [$map[$cp][0], $map[$cp][1], $cp];
    }
    return $out;
}

/** UTF-8 tekstas → baitai šriftui (atsarginis Helvetica variantas) */
function pdf_enc(string $s): string
{
    $out = '';
    foreach (preg_split('//u', $s, -1, PREG_SPLIT_NO_EMPTY) as $ch) {
        $o = mb_ord($ch);
        if ($o >= 32 && $o < 127) {
            $out .= $ch;
        } elseif (isset(PDF_LT[$ch])) {
            $out .= chr(PDF_LT[$ch]);
        } elseif (isset(PDF_WIN[$ch])) {
            $out .= chr(PDF_WIN[$ch]);
        } elseif ($o >= 0xA0 && $o <= 0xFF) {
            $out .= chr($o);
        } elseif ($o === 9 || $o === 10 || $o === 13) {
            $out .= ' ';
        } else {
            $t = function_exists('iconv') ? @iconv('UTF-8', 'ASCII//TRANSLIT', $ch) : false;
            $out .= is_string($t) && $t !== '' && preg_match('/^[\x20-\x7E]+$/', $t) ? $t : '?';
        }
    }
    return $out;
}

function pdf_new(): array
{
    return ['pages' => [], 'cur' => -1, 'used' => ['F1' => [], 'F2' => []]];
}

function pdf_page(array &$p): void
{
    $p['pages'][] = '';
    $p['cur'] = count($p['pages']) - 1;
}

function pdf_k(): float
{
    return 72 / 25.4;
}

function pdf_num(float $v): string
{
    return rtrim(rtrim(number_format($v, 3, '.', ''), '0'), '.');
}

/** Teksto plotis mm (dydis - punktais) */
function pdf_width(string $s, float $size, bool $bold = false): float
{
    $w = 0;
    if ($font = pdf_font($bold ? 'F2' : 'F1')) {
        foreach (pdf_glyphs($s, $font) as $g) {
            $w += $g[1];
        }
        return $w * $size / 1000 / pdf_k();
    }
    $tab = PDF_W[$bold ? 'F2' : 'F1'];
    foreach (str_split(pdf_enc($s)) as $b) {
        $w += $tab[ord($b)];
    }
    return $w * $size / 1000 / pdf_k();
}

/** Tekstas: $align L / R / C; R ir C - lygiuojama $x pločio $w ribose */
function pdf_text(array &$p, float $x, float $y, string $s, float $size = 10, bool $bold = false, string $align = 'L', float $w = 0, array $rgb = [0, 0, 0]): void
{
    if ($s === '') {
        return;
    }
    if ($align === 'R') {
        $x = $x + $w - pdf_width($s, $size, $bold);
    } elseif ($align === 'C') {
        $x = $x + ($w - pdf_width($s, $size, $bold)) / 2;
    }
    $k = pdf_k();
    $fid = $bold ? 'F2' : 'F1';
    if ($font = pdf_font($fid)) {
        // Įdėtas šriftas: kiekviena raidė - 2 baitų glyph id (Identity-H); panaudotos raidės įsimenamos pločiams ir ToUnicode
        $str = '<';
        foreach (pdf_glyphs($s, $font) as [$gid, $gw, $cp]) {
            $str .= sprintf('%04X', $gid);
            $p['used'][$fid][$gid] = [$gw, $cp];
        }
        $str .= '>';
    } else {
        $str = '(';
        foreach (str_split(pdf_enc($s)) as $b) {
            $o = ord($b);
            $str .= $o > 126 ? sprintf('\\%03o', $o) : (in_array($b, ['(', ')', '\\'], true) ? '\\' . $b : $b);
        }
        $str .= ')';
    }
    $p['pages'][$p['cur']] .= sprintf("BT %s %s %s rg /%s %s Tf %s %s Td %s Tj ET\n", pdf_num($rgb[0] / 255), pdf_num($rgb[1] / 255), pdf_num($rgb[2] / 255),
        $fid, pdf_num($size), pdf_num($x * $k), pdf_num((297 - $y) * $k), $str);
}

/** Teksto eilutės, kad tilptų į $w mm */
function pdf_wrap(string $s, float $w, float $size, bool $bold = false): array
{
    $out = [];
    foreach (preg_split("/\r?\n/", $s) as $para) {
        $line = '';
        foreach (preg_split('/\s+/u', trim($para)) as $word) {
            $try = $line === '' ? $word : $line . ' ' . $word;
            if ($line !== '' && pdf_width($try, $size, $bold) > $w) {
                $out[] = $line;
                $line = $word;
            } else {
                $line = $try;
            }
        }
        $out[] = $line;
    }
    return $out;
}

function pdf_line(array &$p, float $x1, float $y1, float $x2, float $y2, float $lw = 0.2, array $rgb = [0, 0, 0]): void
{
    $k = pdf_k();
    $p['pages'][$p['cur']] .= sprintf("%s %s %s RG %s w %s %s m %s %s l S\n", pdf_num($rgb[0] / 255), pdf_num($rgb[1] / 255), pdf_num($rgb[2] / 255), pdf_num($lw * $k),
        pdf_num($x1 * $k), pdf_num((297 - $y1) * $k), pdf_num($x2 * $k), pdf_num((297 - $y2) * $k));
}

function pdf_rect(array &$p, float $x, float $y, float $w, float $h, array $fill): void
{
    $k = pdf_k();
    $p['pages'][$p['cur']] .= sprintf("%s %s %s rg %s %s %s %s re f\n", pdf_num($fill[0] / 255), pdf_num($fill[1] / 255), pdf_num($fill[2] / 255),
        pdf_num($x * $k), pdf_num((297 - $y - $h) * $k), pdf_num($w * $k), pdf_num($h * $k));
}

/** Visas PDF failas */
function pdf_output(array $p, string $title = ''): string
{
    $objs = [];
    $font = function (string $base) {
        return '<< /Type /Font /Subtype /Type1 /BaseFont /' . $base . ' /Encoding << /Type /Encoding /BaseEncoding /WinAnsiEncoding /Differences [' . PDF_DIFF . '] >> >>';
    };
    $objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    $objs[3] = $font('Helvetica');
    $objs[4] = $font('Helvetica-Bold');
    $n = 5;
    // Įdėtas šriftas (Type0 / CIDFontType2, Identity-H): šrifto failas, pločiai ir ToUnicode (kad tekstą būtų galima kopijuoti ir ieškoti)
    foreach (['F1' => 3, 'F2' => 4] as $fid => $obj) {
        $f = pdf_font($fid);
        if (!$f) {
            continue;
        }
        $used = $p['used'][$fid] ?? [];
        ksort($used);
        $cid = $n++;
        $desc = $n++;
        $file = $n++;
        $uni = $n++;
        $w = '';
        $bf = [];
        foreach ($used as $gid => [$gw, $cp]) {
            $w .= $gid . ' [' . $gw . '] ';
            $bf[] = sprintf('<%04X> <%04X>', $gid, $cp);
        }
        $objs[$obj] = '<< /Type /Font /Subtype /Type0 /BaseFont /' . $f['name'] . ' /Encoding /Identity-H /DescendantFonts [' . $cid . ' 0 R] /ToUnicode ' . $uni . ' 0 R >>';
        $objs[$cid] = '<< /Type /Font /Subtype /CIDFontType2 /BaseFont /' . $f['name'] . ' /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >>'
            . ' /FontDescriptor ' . $desc . ' 0 R /DW ' . (int) $f['missing'] . ' /W [' . trim($w) . '] /CIDToGIDMap /Identity >>';
        $objs[$desc] = '<< /Type /FontDescriptor /FontName /' . $f['name'] . ' /Flags 32 /FontBBox [' . implode(' ', array_map('intval', $f['bbox'])) . ']'
            . ' /ItalicAngle 0 /Ascent ' . (int) $f['ascent'] . ' /Descent ' . (int) $f['descent'] . ' /CapHeight ' . (int) $f['cap']
            . ' /StemV ' . ($fid === 'F2' ? 120 : 80) . ' /FontFile2 ' . $file . ' 0 R >>';
        $ttf = (string) file_get_contents($f['file']);
        $z = gzcompress($ttf, 9);
        $objs[$file] = '<< /Length ' . strlen($z) . ' /Length1 ' . strlen($ttf) . " /Filter /FlateDecode >>\nstream\n" . $z . "\nendstream";
        $cmap = "/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n"
            . "/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n";
        foreach (array_chunk($bf, 100) as $chunk) {
            $cmap .= count($chunk) . " beginbfchar\n" . implode("\n", $chunk) . "\nendbfchar\n";
        }
        $cmap .= "endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend";
        $objs[$uni] = '<< /Length ' . strlen($cmap) . " >>\nstream\n" . $cmap . "\nendstream";
    }
    $kids = [];
    foreach ($p['pages'] as $content) {
        $pageId = $n++;
        $contId = $n++;
        $kids[] = $pageId . ' 0 R';
        $objs[$pageId] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' . $contId . ' 0 R >>';
        $objs[$contId] = '<< /Length ' . strlen($content) . " >>\nstream\n" . $content . "\nendstream";
    }
    $objs[2] = '<< /Type /Pages /Kids [' . implode(' ', $kids) . '] /Count ' . count($kids) . ' >>';
    $info = $n;
    $objs[$info] = '<< /Producer (karateka.lt) /Title <' . strtoupper(bin2hex("\xFE\xFF" . mb_convert_encoding($title, 'UTF-16BE', 'UTF-8'))) . '> >>';
    ksort($objs);
    $out = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
    $offs = [];
    foreach ($objs as $id => $body) {
        $offs[$id] = strlen($out);
        $out .= $id . " 0 obj\n" . $body . "\nendobj\n";
    }
    $xref = strlen($out);
    $max = max(array_keys($objs));
    $out .= "xref\n0 " . ($max + 1) . "\n0000000000 65535 f \n";
    for ($i = 1; $i <= $max; $i++) {
        $out .= isset($offs[$i]) ? sprintf("%010d 00000 n \n", $offs[$i]) : "0000000000 65535 f \n";
    }
    return $out . "trailer\n<< /Size " . ($max + 1) . " /Root 1 0 R /Info " . $info . " 0 R >>\nstartxref\n" . $xref . "\n%%EOF\n";
}
