<?php
// Piktogramos (linijinės SVG, spalva - kaip teksto) ir failo laukas. Naudojimas: icon('download') mygtuke prieš tekstą.
// Vienas rinkinys visoms naujoms sąsajoms vietoj atsitiktinių simbolių (⬇, 🗑, ✕).

const ICONS = [
    'download' => '<path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/>',
    'upload'   => '<path d="M12 20V9"/><path d="m7 14 5-5 5 5"/><path d="M5 4h14"/>',
    'trash'    => '<path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13"/><path d="M9 7V4h6v3"/>',
    'plus'     => '<path d="M12 5v14M5 12h14"/>',
    'check'    => '<path d="m5 12 5 5 9-10"/>',
    'x'        => '<path d="M6 6l12 12M18 6 6 18"/>',
    'copy'     => '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/>',
    'search'   => '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    'image'    => '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 17-5-5-9 8"/>',
    'comment'  => '<path d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-8l-5 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/>',
    'file'     => '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
    'video'    => '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>',
    'tag'      => '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
    'bulb'     => '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    'chevron'  => '<path d="m6 9 6 6 6-6"/>',
    'arrow-right' => '<path d="M5 12h14M13 6l6 6-6 6"/>',
    'arrow-left'  => '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    'sparkle'  => '<path d="M12 3l1.8 4.7L18.5 9l-4.7 1.8L12 15.5l-1.8-4.7L5.5 9l4.7-1.3z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/>',
    'eye'      => '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    'menu'     => '<path d="M4 7h16M4 12h16M4 17h16"/>',
    'users'    => '<circle cx="9" cy="8" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 5a3.5 3.5 0 0 1 0 6.500M18 14.500a6 6 0 0 1 3 5.500"/>',
    'history'  => '<path d="M4 12a8 8 0 1 0 2.500-5.800L4 8.500"/><path d="M4 4v4.500h4.500"/><path d="M12 8v4.500l3 2"/>',
    'broadcast' => '<circle cx="12" cy="12" r="2"/><path d="M8 16a5.500 5.500 0 0 1 0-8M16 8a5.500 5.500 0 0 1 0 8M5 19a10 10 0 0 1 0-14M19 5a10 10 0 0 1 0 14"/>',
    'external' => '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    'sliders'  => '<path d="M4 8h9M19 8h1M4 16h1M11 16h9"/><circle cx="16" cy="8" r="2.500"/><circle cx="8" cy="16" r="2.500"/>',
    'dojo'     => '<path d="M3 4.500c6 1.800 12 1.800 18 0M5 10h14M7.500 6v15M16.500 6v15"/>',
    'palette'  => '<path d="M12 3a9 9 0 1 0 0 18c1.500 0 2-1 1.500-2.200-.6-1.600.4-2.800 2-2.800H18a3 3 0 0 0 3-3c0-5.500-4-10-9-10z"/><circle cx="8" cy="10" r="1"/><circle cx="12.500" cy="7.500" r="1"/><circle cx="16.500" cy="10.500" r="1"/>',
    'key'      => '<circle cx="8" cy="15" r="4"/><path d="m11 12 8-8M16 7l3 3"/>',
    'logout'   => '<path d="M10 4H5v16h5"/><path d="M14 8l4 4-4 4M18 12H9"/>',
    'edit'     => '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13 7 4 4"/>',
    'home'     => '<path d="M3 11 12 4l9 7"/><path d="M6 9.500V20h12V9.500"/><path d="M10 20v-6h4v6"/>',
    'gi'       => '<path d="M9 4 4 6.500 2.500 13H6v7h12v-7h3.500L20 6.500 15 4"/><path d="m9 4 6 8M15 4l-6 8"/><path d="M6 14.500h12"/>',
    'list'     => '<path d="M8 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2"/><path d="M9 3h6v4H9z"/><path d="M8.500 12h7M8.500 16h5"/>',
    'calendar' => '<path d="M4 6h16v14H4z"/><path d="M4 10.500h16M8 3v5M16 3v5"/>',
    'book'     => '<path d="M12 6c-2-1.500-5-2-9-2v14c4 0 7 .500 9 2 2-1.500 5-2 9-2V4c-4 0-7 .500-9 2z"/><path d="M12 6v14"/>',
    'mail'     => '<path d="M3 6h18v12H3z"/><path d="m3 7 9 7 9-7"/>',
    'star'     => '<path d="m12 3 2.700 5.800 6.300.800-4.600 4.300 1.200 6.200L12 17l-5.600 3.100 1.200-6.200L3 9.600l6.300-.800z"/>',
    'help'     => '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.700.300-1 .800-1 1.700M12 16.800v.200"/>',
    'link'     => '<path d="M10 14a4 4 0 0 0 6 .500l3-3a4 4 0 0 0-5.700-5.700L12 7"/><path d="M14 10a4 4 0 0 0-6-.500l-3 3a4 4 0 0 0 5.700 5.700L12 17"/>',
    'cart'     => '<path d="M3 4h2.500L8 15h10l2.500-8H6.200"/><circle cx="9" cy="19" r="1.500"/><circle cx="17" cy="19" r="1.500"/>',
    'receipt'  => '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    'bank'     => '<path d="M3 9 12 4l9 5z"/><path d="M5 9v9M10 9v9M14 9v9M19 9v9M3 20h18"/>',
    'cup'      => '<path d="M8 4h8v6a4 4 0 0 1-8 0z"/><path d="M8 6H4c0 3 1.500 5 4 5M16 6h4c0 3-1.500 5-4 5M12 14v5M8 20h8"/>',
    'tent'     => '<path d="M12 5 3 20h18z"/><path d="m12 11-4 9h8z"/><path d="M12 5l1.500-2"/>',
    'cap'      => '<path d="M12 5 2 10l10 5 10-5z"/><path d="M6 12.500V17c2 1.700 10 1.700 12 0v-4.500M22 10v5"/>',
    'pin'      => '<path d="M9 3h6l-1 6 3 3H7l3-3z"/><path d="M12 12v9"/>',
    'family'   => '<circle cx="7.500" cy="7" r="3"/><circle cx="17" cy="11" r="2.200"/><path d="M2.500 20a5 5 0 0 1 10 0M13.500 20a3.500 3.500 0 0 1 7 0"/>',
    // Budo meniu: tvarkaraštis, rezultatai, „Daugiau“, klubas, dalyvis, tinklas, sekretoriatas, viešas puslapis, kalba, skirtukų tvarka
    'schedule' => '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/><path d="M7 14h2m4 0h4M7 17h2"/>',
    'trophy'   => '<path d="M7 3h10v6a5 5 0 0 1-10 0z"/><path d="M7 5H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4"/><path d="M12 14v4m-4 3h8m-7 0v-3h6v3"/>',
    'apps'     => '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    'building' => '<path d="M3 21h18M5 21V7l7-4 7 4v14"/><path d="M9 10h1m4 0h1m-6 4h1m4 0h1M10 21v-4h4v4"/>',
    'person'   => '<circle cx="12" cy="7.5" r="4"/><path d="M4.5 21v-1a7.5 6 0 0 1 15 0v1"/>',
    'bracket'  => '<path d="M3 4h5v6H3m0 4h5v6H3"/><path d="M8 7h6v10H8m6-5h7"/>',
    'badge'    => '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M9 3h6v4H9z"/><circle cx="9" cy="12" r="2"/><path d="M6 17a3 3 0 0 1 6 0m3-5h3m-3 4h3"/>',
    'globe'    => '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
    'language' => '<path d="M3 5h12M9 3v2m4 0c-1 6-4 10-10 13"/><path d="M5 9c1.5 3 4 5.5 7 7"/><path d="m13 21 4-10 4 10m-6.5-4h5"/>',
    'order'    => '<path d="M4 6h12M4 12h8M4 18h10"/><path d="M19 10v10m-3-3 3 3 3-3"/>',
];

/** Meniu ženkliukai: emoji → linijinė piktograma. Ko čia nėra, lieka emoji. */
const SIGN_ICONS = ['🏠' => 'home', '🥋' => 'gi', '📋' => 'list', '📅' => 'calendar', '👥' => 'users', '✅' => 'check', '💡' => 'bulb', '🔎' => 'search', '📄' => 'file', '🛒' => 'cart',
    '🧾' => 'receipt', '✉️' => 'mail', '⭐' => 'star', '❓' => 'help', '📒' => 'book', '🏛️' => 'bank', '🔗' => 'link', '⚙️' => 'sliders', '🚪' => 'logout', '👪' => 'family', '🏆' => 'cup',
    '🎓' => 'cap', '⛺' => 'tent', '📌' => 'pin', '📝' => 'edit', '✏️' => 'edit', '💬' => 'comment', '📘' => 'book'];

function sign_icon(string $emoji): string
{
    return isset(SIGN_ICONS[$emoji]) ? icon(SIGN_ICONS[$emoji]) : $emoji;
}

/** Inline SVG piktograma; $label - tekstas ekrano skaitytuvui, kai mygtukas be teksto */
function icon(string $name, string $label = ''): string
{
    $paths = ICONS[$name] ?? ICONS['file'];
    return '<svg class="ico" viewBox="0 0 24 24" ' . ($label !== '' ? 'role="img" aria-label="' . e($label) . '"' : 'aria-hidden="true"') . ' focusable="false">' . $paths . '</svg>';
}

/** Failo laukas: rėmelis „Pasirinkite arba nutempkite čia“, vietoj naršyklės „Choose File“ (standartai 8.6) */
function file_drop(string $name, string $accept, string $title, string $hint = '', bool $multiple = false): string
{
    return '<label class="file-drop"><input type="file" name="' . e($name) . '" accept="' . e($accept) . '"' . ($multiple ? ' multiple' : '') . '>'
        . '<span class="fd-ico">' . icon('upload') . '</span><span class="fd-text"><b>' . e($title) . '</b>'
        . '<span class="fd-hint">' . e($hint !== '' ? $hint : t('arba nutempkite čia')) . '</span><span class="fd-name" aria-live="polite"></span></span></label>';
}
