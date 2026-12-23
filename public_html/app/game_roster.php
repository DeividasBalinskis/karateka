<?php
require_once __DIR__ . '/game_spirits.php';
// Dojo kovotojai ir gyvūnėliai „Ink Shadow“ stiliumi (2026-12-17): 36 kovotojai po du piešinius (stovi, medituoja) ir 18 gyvūnėlių.
// Piešiniai: img/zaidimas/ink-shadow/fighters/<raktas>-idle.webp ir -meditate.webp, pets/<raktas>.webp. Matai - iš meno vadovo sąrašo (manifest.json):
// abu kovotojo piešiniai vienodo dydžio, pėdos ir mastelis sutampa, skiriasi tik matoma dalis.
// Čia nėra funkcijų iš game.php ir nieko iš duomenų bazės: failą skaito ir taisyklių testai be duomenų bazės (išimtis - GAME_INK_RETIRED ir game_ink_shown, žr. apačioje).

// raktas => [plotis, aukštis, pėdų taškas x, y, mastelio vienetas, stovinčio matoma dalis [x, y, w, h], medituojančio [x, y, w, h]]
const GAME_ROSTER = [
    'stone'       => [1166, 970, 583, 873, 777, [346, 331, 515, 547], [296, 328, 547, 550]],
    'icepanda'    => [1198, 1000, 599, 900, 798, [329, 370, 495, 535], [336, 359, 508, 548]],
    'swolf-white' => [850, 710, 425, 639, 566, [226, 298, 388, 345], [184, 254, 422, 389]],
    'bison'       => [754, 630, 377, 567, 503, [188, 201, 351, 370], [194, 215, 348, 356]],
    'hedgehog'    => [740, 620, 370, 558, 493, [170, 214, 363, 347], [165, 226, 339, 337]],
    'moth'        => [710, 590, 355, 531, 473, [183, 183, 330, 357], [192, 189, 329, 350]],
    'kangaroo'    => [706, 590, 353, 531, 471, [241, 112, 320, 422], [168, 177, 342, 358]],
    'toad'        => [738, 620, 369, 558, 492, [162, 260, 368, 301], [216, 288, 310, 273]],
    'weasel'      => [758, 630, 379, 567, 505, [156, 171, 374, 404], [166, 207, 359, 369]],
    'beetle'      => [710, 590, 355, 531, 473, [183, 163, 309, 375], [190, 172, 318, 366]],
    'icedragon'   => [768, 640, 384, 576, 512, [179, 171, 388, 409], [170, 209, 363, 370]],
    'scat'        => [766, 640, 383, 576, 511, [210, 195, 343, 390], [192, 226, 365, 358]],
    'kitsune'     => [790, 660, 395, 594, 526, [209, 210, 367, 385], [184, 229, 377, 374]],
    'ghost'       => [712, 590, 356, 531, 475, [188, 164, 361, 369], [179, 213, 340, 321]],
    'turtle'      => [1086, 910, 543, 819, 724, [292, 331, 561, 491], [301, 346, 511, 475]],
    'frog'        => [682, 570, 341, 513, 454, [153, 131, 358, 383], [169, 207, 319, 317]],
    'deer'        => [688, 570, 344, 513, 459, [174, 131, 340, 383], [190, 119, 311, 397]],
    'crane'       => [754, 630, 377, 567, 502, [254, 151, 283, 422], [208, 195, 330, 373]],
    'oni'         => [1158, 970, 579, 873, 772, [328, 299, 499, 576], [296, 297, 519, 579]],
    'kitsune9'    => [1558, 1300, 779, 1170, 1039, [341, 396, 854, 778], [354, 454, 855, 719]],
    'phoenix'     => [838, 700, 419, 630, 558, [197, 241, 400, 392], [213, 228, 403, 407]],
    'baku'        => [1158, 970, 579, 873, 772, [337, 290, 499, 586], [320, 278, 502, 597]],
    'tree'        => [730, 610, 365, 549, 486, [187, 211, 343, 341], [179, 206, 322, 346]],
    'swolf'       => [720, 600, 360, 540, 480, [229, 266, 323, 276], [213, 235, 312, 315]],
    'shark'       => [804, 670, 402, 603, 536, [194, 167, 327, 438], [192, 244, 355, 361]],
    'moonwolf'    => [784, 650, 392, 585, 523, [187, 286, 395, 300], [246, 253, 334, 341]],
    'wdragon'     => [806, 670, 403, 603, 537, [211, 183, 350, 421], [196, 257, 353, 348]],
    'ram'         => [758, 630, 379, 567, 505, [208, 151, 341, 418], [218, 238, 312, 334]],
    'octo'        => [828, 690, 414, 621, 552, [217, 313, 415, 310], [236, 297, 350, 327]],
    'gdragon'     => [806, 670, 403, 603, 537, [246, 200, 366, 417], [227, 227, 376, 390]],
    'medusa'      => [810, 680, 405, 612, 540, [219, 237, 358, 386], [222, 276, 354, 340]],
    'lava'        => [710, 590, 355, 531, 473, [183, 136, 360, 408], [186, 174, 372, 372]],
    'gorilla'     => [928, 770, 464, 693, 618, [187, 196, 565, 499], [170, 208, 581, 487]],
    'quetzal'     => [862, 720, 431, 648, 575, [226, 142, 440, 514], [169, 138, 466, 523]],
    'narwhal'     => [946, 790, 473, 711, 631, [200, 177, 515, 537], [223, 191, 517, 522]],
    'manta'       => [1094, 910, 547, 819, 729, [245, 225, 539, 597], [242, 285, 542, 580]],
];

// Išimti kovotojai (2026-12-18: K10): jų nebėra sąraše, pasirinkime, dovanose, bandymuose ir skaičiuose (35).
// Išsaugoti duomenys nekeičiami: kas jį jau turi, mato pradinį kovotoją (reikšmė), kol pats išsirinks kitą. Raktas, piešiniai ir matai (GAME_ROSTER - jo eilė duoda K numerius) lieka.
// Čia, o ne game.php: jų reikia ir taisyklėms be duomenų bazės (game_gear.php gt_gear, game_types.php), kurias skaito testai ir įrankiai
const GAME_INK_RETIRED = ['beetle' => 'kitsune'];

/** Kaip rodomas ir kokias savybes turi kovotojas: išimto - jo pakaitalo (K10 → Kitsunė), kitų - tas pats raktas. Išsaugotas įrašas nekeičiamas */
function game_ink_shown(string $sp): string
{
    if ($sp === 'octo' && game_spirits()) {
        return 'icepanda'; // Ta pati gyvybių savybė, saugomas pasirinkimas lieka.
    }
    return GAME_INK_RETIRED[$sp] ?? $sp;
}

// v2.33. Peržiūrėta kovos išvaizda, judesiai ir perėjimai telefone bei kompiuteryje.
// Komandos vertinimas, atskiras nuo vartotojo patvirtinimo. Raktai iš GAME_ROSTER.
// Rodoma tik administratoriui testavimo aplinkoje (app/game_ui.php, Dojo → veidrodis), vaikams ir oficialioje svetainėje - niekada. Kiti pažymėti „Tobulinama“.
// v2.34: K06 (moth), K15 (turtle), K25 (shark), K37 (manta) grąžinti į „Tobulinama“, kol greito judesio išvaizda bus peržiūrėta dar kartą
// (tik žymė; prieiga, kovotojai ir pažanga nekeičiami)
const GAME_ANIM_READY = ['icepanda', 'swolf-white', 'phoenix', 'octo'];
// raktas => [plotis, aukštis, pėdų taškas x, y, mastelio vienetas, matoma dalis [x, y, w, h]]
const GAME_ROSTER_PETS = [
    'foxcub'      => [940, 780, 470, 702, 627, [231, 185, 511, 520]],
    'clouddragon' => [940, 780, 470, 702, 627, [233, 187, 471, 517]],
    'dragonling'  => [940, 780, 470, 702, 627, [255, 246, 517, 460]],
    'kitten'      => [940, 780, 470, 702, 627, [208, 212, 517, 493]],
    'puppy'       => [940, 780, 470, 702, 627, [200, 201, 521, 505]],
    'squirrel'    => [1714, 1430, 857, 1287, 881, [554, 665, 766, 633]],
    'axolotl'     => [940, 780, 470, 702, 627, [123, 304, 510, 401]],
    'tanuki'      => [940, 780, 470, 702, 627, [224, 276, 518, 429]],
    'bunny'       => [768, 640, 384, 576, 512, [95, 198, 446, 380]],
    'owlet'       => [768, 640, 384, 576, 512, [199, 114, 397, 464]],
    'bat'         => [768, 640, 384, 576, 512, [144, 169, 519, 413]],
    'phoenix'     => [768, 640, 384, 576, 512, [136, 120, 485, 460]],
    'hedgehog'    => [768, 640, 384, 576, 512, [136, 160, 467, 434]],
    'pandacub'    => [940, 780, 470, 702, 627, [240, 276, 579, 427]],
    'turtle'      => [768, 640, 384, 576, 512, [153, 220, 507, 357]],
    // R15b: naujas teptuku pieštas krabas - .ai/anim/Batch35/R15/r15b-pack.cjs jį tolygiai įrašo į šią dėžutę (apačia - pėdos, per vidurį)
    'crab'        => [768, 640, 384, 576, 512, [154, 179, 460, 397]],
    'octopus'     => [1718, 1430, 859, 1287, 1145, [404, 495, 944, 793]],
    'jellyfish'   => [768, 640, 384, 576, 512, [202, 83, 457, 497]],
];

// Kiekvieno kovotojo savybė kovoje (Deividas 2026-12-17: „kiekvienas personažas turi savo prikoliuką“). Šeši vienodo dydžio būdai po šešis kovotojus,
// kad nė vienas nebūtų stipresnis - tik kitoks. Suveikia vieną kartą per kovą (gyvybės - nuo pradžios), niekada tuo pačiu smūgiu kaip gyvūnėlio pagalba.
const GT_PERK_V = 4;
const GT_PERK_SAY = [   // būdas => [pavadinimas, ką daro; {n} - GT_PERK_V]
    'smugis'  => ['Galinga pradžia','Pirmas tikslus smūgis +{n}'],
    'globa'   => ['Tvirtumas', 'Pirmas gautas smūgis −{n}'],
    'gyvybes' => ['Ištvermė', 'Kovą pradeda su +{n} gyvybių'],
    'gydo'    => ['Atsigavimas', 'Po pirmo gauto smūgio +{n} gyvybių'],
    'kiai'    => ['Greitas Kiai', 'Kovą pradeda su vienu susikaupimo tašku'],
    'atsakas' => ['Atkirtis', 'Pirmas teisingas blokas atsako {n} žalos'],
];
const GT_PERKS = [
    'stone' => 'smugis', 'bison' => 'smugis', 'gorilla' => 'smugis', 'lava' => 'smugis', 'oni' => 'smugis', 'scat' => 'smugis',
    'turtle' => 'globa', 'beetle' => 'globa', 'icedragon' => 'globa', 'narwhal' => 'globa', 'ram' => 'globa', 'tree' => 'globa',
    'icepanda' => 'gyvybes', 'baku' => 'gyvybes', 'toad' => 'gyvybes', 'medusa' => 'gyvybes', 'octo' => 'gyvybes', 'manta' => 'gyvybes',
    'phoenix' => 'gydo', 'crane' => 'gydo', 'deer' => 'gydo', 'quetzal' => 'gydo', 'wdragon' => 'gydo', 'kitsune9' => 'gydo',
    'kitsune' => 'kiai', 'moth' => 'kiai', 'ghost' => 'kiai', 'shark' => 'kiai', 'weasel' => 'kiai', 'gdragon' => 'kiai',
    'hedgehog' => 'atsakas', 'frog' => 'atsakas', 'kangaroo' => 'atsakas', 'swolf' => 'atsakas', 'moonwolf' => 'atsakas', 'swolf-white' => 'atsakas',
];
