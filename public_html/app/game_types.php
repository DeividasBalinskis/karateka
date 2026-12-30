<?php
// Dojo sistema „5 tipai“ (2026-12-15): trys kolekcijos - trys žaidimai, ir kiekvienos galia veikia kitaip:
//   daiktai      → Karate kova        (viena savybė - viena spalva: jėga, atsakas, gyvybės, vikrumas, taiklumas),
//   gyvūnėliai   → „Keturi iš eilės“  (vienas veiksmas per partiją); karate kovoje - maža pagalba vieną kartą, visiems vienodo dydžio,
//   kortos       → Kortų dvikova      (taisyklė, kuri suveikia tik esant sąlygai).
// Tipai visur tie patys. Retumas keičia tik išvaizdą, stiprumą - žvaigždutės (vienodi daiktai susideda patys).
// Veikia, kai piešimo stilius - tušas (game_style). Senieji daiktai, ginklai ir pikselių sistema lieka duomenyse ir grįžta perjungus stilių.
require_once __DIR__ . '/game_roster.php';   // 36 kovotojai ir 18 gyvūnėlių: piešinių matai, kovotojų savybės (GT_PERKS)
require_once __DIR__ . '/game_gear.php';     // apranga: penki langeliai, pradinis rinkinys, kovos būdas pagal rankas

const GT_TYPES = [   // raktas => [pavadinimas, spalva popieriuje (kontrastas ≥ 5:1), ką daro kovoje - vaikui, galininkas („Ugnis įveikia Vėją“)]
    'ugnis'  => ['Ugnis', '#AD352C', 'Smūgiuoju stipriau', 'Ugnį'],
    'zeme'   => ['Žemė', '#80552C', 'Užblokavęs atsakau smūgiu', 'Žemę'],
    'vanduo' => ['Vanduo', '#205784', 'Turiu daugiau gyvybių', 'Vandenį'],
    'vejas'  => ['Vėjas', '#1B705F', 'Išsisuku nuo smūgio', 'Vėją'],
    'zaibas' => ['Žaibas', '#815A00', 'Pataikau itin stipriai', 'Žaibą'],
];
const GT_TURN_SEC = 30;            // karate kova: tiek laiko vienam ėjimui (2026-12-15); prieš kompiuterį tą patį laiką skaičiuoja naršyklė
const GT_TABLE_SEC = 45;           // „Keturi iš eilės“ (tik su draugu) ir kortos: čia reikia perskaityti kortas ar parinkti kelis langelius, todėl ilgiau
const GT_SHOW_SEC = 5;             // tiek trunka parodyti praėjusį ėjimą - pridedama prie laiko, kad rinktis liktų visas
const GT_SLOTS = ['ginklas' => 'Ginklas', 'raistis' => 'Raištis', 'kimono' => 'Kimono', 'amuletas' => 'Medalionas'];
const GT_ITEM_NAMES = [   // eilė kaip GT_TYPES
    'ginklas'   => ['Liepsnos nunčakai', 'Uolų tonfos', 'Upės lazda', 'Vėjo vėduoklė', 'Griaustinio sai'],
    'raistis'   => ['Žarijų raištis', 'Uolų raištis', 'Lietaus raištis', 'Brizo raištis', 'Blyksnio raištis'],
    'kimono'    => ['Saulės kimono', 'Kalnų kimono', 'Upės kimono', 'Debesų kimono', 'Audros kimono'],
    'amuletas'  => ['Žibinto medalionas', 'Nefrito medalionas', 'Perlo medalionas', 'Aitvaro medalionas', 'Žvaigždės medalionas'],
];
const GT_STARS = [1, 3, 6];        // kiek vienodų reikia 1, 2 ir 3 žvaigždutėms

// ---------- Karate kova - kaip combats.ru, tik paprasčiau (Deividas, 2026-12-15) ----------
// Blokas saugo vieną iš keturių vietų. Senose kovose GT_BLOCKS saugo dvi gretimas. Nepavykus blokuoti dar galima išsisukti;
// jei ne - pataikyta, o kartais ir itin stipriai. Daiktai keičia tik šansus, jėgą ir gyvybes. Skaičiai suderinti tools/zaidimo-balansas.php:
// visi rinkiniai prieš visus laimi 45-55 %.
const GT_ZONES = ['galva' => 'Galva', 'krutine' => 'Krūtinė', 'pilvas' => 'Pilvas', 'kojos' => 'Kojos'];   // eilė svarbi senų kovų blokams ir numatytajai skydo vietai
const GT_AT = ['galva' => 'į galvą', 'krutine' => 'į krūtinę', 'pilvas' => 'į pilvą', 'kojos' => 'į kojas'];
const GT_ATTACKS = ['kizami' => 'galva', 'gyaku' => 'krutine', 'maegeri' => 'pilvas', 'barai' => 'kojos'];   // smūgio raktas => kur
const GT_ATTACK_NAMES = ['kizami' => 'Mawashi geri', 'gyaku' => 'Gyaku zuki', 'maegeri' => 'Yoko geri', 'barai' => 'Ashi barai'];   // ką daro kovotojas (raktai - seni, kad tiktų vykstančios kovos)
const GT_BLOCKS = ['galva' => ['galva', 'krutine'], 'krutine' => ['krutine', 'pilvas'], 'pilvas' => ['pilvas', 'kojos'], 'kojos' => ['kojos', 'galva']];
const GT_HP = 100;
const GT_HIT = [20, 26];
const GT_TURNS = 15;               // jei per tiek ėjimų niekas nelaimėjo - laimi tas, kam liko daugiau gyvybių
const GT_CRIT = 1.5;               // itin stiprus smūgis ir Kiai
const GT_CRIT_CAP = 2.25;          // v3: itin stiprus kartu su Kiai - ne daugiau kaip tiek kartų
const GT_COUNTER = 12;             // atsakomasis smūgis po teisingo bloko
const GT_KIAI = 3;                 // tiek susikaupimo taškų (pataikei ar užblokavai) reikia vienam Kiai
// Kovos būdas pagal rankas (game_gear.php gt_gear, Deividas 2026-12-17): du ginklai - du smūgiai į skirtingas vietas, kiekvienas × GT_DUAL_K;
// ilgas dvirankis - vienas smūgis × GT_STAFF_K; skydas - dar viena saugoma vieta, smūgis ten × GT_SHIELD_K. Taikoma tik naujoms kovoms (v3).
// Palyginimas: php tools/zaidimo-balansas.php budai. Vienas smūgis laisva ranka arba vienu ginklu
// gauna tą patį daugiklį, ginklo priedai taikomi atskirai. Puolant su skydu daugiklis yra 1.
const GT_ONE_K = 1.18;
const GT_DUAL_K = .63;
const GT_STAFF_K = 1.14;
const GT_SHIELD_K = .5;
const GT_BASE = ['zeme' => 10, 'vejas' => 6, 'zaibas' => 8];   // šansai be daiktų, %
const GT_PER_POINT = ['ugnis' => .65, 'zeme' => 5.5, 'vanduo' => 2.6, 'vejas' => 2.6, 'zaibas' => 5.5];   // ką duoda vienas tipo taškas (daugiausia 12)
const GT_COMBOS = [   // slapti deriniai 2 + 2 (tvarka nesvarbi): [pavadinimas, kas nutinka vieną kartą per kovą, dydis]
    'ugnis+zeme'    => ['Ugnikalnis', 'Du kartus užblokuotas, trečią smūgį kerti stipriau', 10],
    'ugnis+vanduo'  => ['Garai', 'Pirmas tikslus smūgis grąžina gyvybių', 8],
    'ugnis+vejas'   => ['Gaisras', 'Pataikęs du kartus iš eilės, antrą kartą kerti stipriau', 10],
    'ugnis+zaibas'  => ['Fejerverkas', 'Pirmas itin stiprus smūgis trenkia dar kartą', 6],
    'zeme+vanduo'   => ['Molis', 'Kai lieka visai mažai gyvybių, atsiranda skydas', 10],
    'zeme+vejas'    => ['Dulkių audra', 'Išsisukai - kitas priešininko smūgis silpnesnis', 10],
    'zeme+zaibas'   => ['Perkūno akmuo', 'Pirmas teisingas blokas trenkia atgal', 8],
    'vanduo+vejas'  => ['Rūkas', 'Pirmas išsisukimas grąžina gyvybių', 8],
    'vanduo+zaibas' => ['Liūtis', 'Trečią ėjimą pavagi gyvybių', 3],
    'vejas+zaibas'  => ['Blykstė', 'Priešininkui pirmą kartą išsisukus, jį vis tiek pasiekia žaibas', 10],
];

// ---------- Gyvūnėliai: tipas ir veiksmas „Keturi iš eilės“ ----------
const GT_PETS = ['foxcub' => 'ugnis', 'dragonling' => 'ugnis', 'puppy' => 'zeme', 'turtle' => 'zeme', 'axolotl' => 'vanduo', 'pandacub' => 'vanduo',
                 'bunny' => 'vejas', 'kitten' => 'vejas', 'owlet' => 'zaibas', 'phoenix' => 'zaibas',
                 'squirrel' => 'ugnis', 'hedgehog' => 'zeme', 'crab' => 'vanduo', 'tanuki' => 'vejas', 'bat' => 'zaibas',
                 'clouddragon' => 'vejas', 'octopus' => 'vanduo', 'jellyfish' => 'zaibas'];
const GT_PET_START = ['foxcub', 'puppy', 'pandacub', 'bunny', 'owlet'];   // pirmą draugą vaikas renkasi iš šių - po vieną kiekvieno tipo
const GT_PET_FLY = ['owlet', 'phoenix', 'bat', 'dragonling', 'jellyfish', 'octopus'];   // skraido ar plūduriuoja, o ne stovi ant žemės
// Kovotojo mėgstamiausias gyvūnėlis: kartu jie džiaugiasi (širdelės, bendras judesys). Galios neduoda - tik draugystė. Rasti galima dovanoje arba išmainyti.
const GT_FAVORITE = ['kitsune' => 'foxcub', 'swolf' => 'puppy', 'scat' => 'kitten', 'ghost' => 'owlet', 'tree' => 'tanuki', 'shark' => 'jellyfish', 'moonwolf' => 'bat', 'lava' => 'dragonling',
                     'stone' => 'hedgehog', 'turtle' => 'turtle', 'frog' => 'crab', 'deer' => 'squirrel', 'wdragon' => 'octopus', 'ram' => 'hedgehog', 'weasel' => 'bunny', 'crane' => 'axolotl',
                     'oni' => 'tanuki', 'phoenix' => 'phoenix', 'moth' => 'squirrel', 'kitsune9' => 'phoenix', 'gdragon' => 'dragonling', 'icedragon' => 'clouddragon', 'icepanda' => 'pandacub',
                     'kangaroo' => 'bunny', 'hedgehog' => 'squirrel',
                     // 2026-12-17: naujieji „Ink Shadow“ kovotojai
                     'swolf-white' => 'puppy', 'bison' => 'owlet', 'toad' => 'axolotl', 'beetle' => 'crab', 'baku' => 'tanuki', 'octo' => 'octopus', 'medusa' => 'jellyfish',
                     'gorilla' => 'kitten', 'quetzal' => 'dragonling', 'narwhal' => 'turtle', 'manta' => 'jellyfish'];
// Karate kovoje gyvūnėlis padeda pats ir tik vieną kartą (Deividas, 2026-12-17). Visų pagalba - tos pačios GT_PET_V gyvybės, todėl draugą renkiesi pagal širdį, o ne pagal jėgą.
// Skaičiuojamas tik paprastas pataikęs smūgis (hit, crit) - ne atsakas ir ne derinys. Padeda abiem arba nė vienam: jei kuris nors be gyvūnėlio, kova eina kaip be jų.
const GT_PET_V = 3;
const GT_PET_AID = ['ugnis' => 'jega', 'zaibas' => 'jega', 'zeme' => 'globa', 'vejas' => 'globa', 'vanduo' => 'gydo'];   // tipas => kuo padeda
const GT_PET_SAY = [   // kuo padeda => [trumpai, kada] - tinka ir tau, ir priešininkui
    'jega'  => ['Smūgis +{n}', 'Pirmas tikslus smūgis stipresnis'],
    'globa' => ['Žala −{n}', 'Pirmas gautas smūgis silpnesnis'],
    'gydo'  => ['Gyvybės +{n}', 'Gydo po smūgio, kurio nesušvelnino globa. Neatgaivina.'],
];

// ---------- Kortos: 5 tipai × 20 piešinių = 100 ----------
const GT_BEATS = ['ugnis' => 'vejas', 'vejas' => 'zeme', 'zeme' => 'zaibas', 'zaibas' => 'vanduo', 'vanduo' => 'ugnis'];
const GT_CARD_RULES = [   // sąlyga, kada korta gauna +2 (rodoma po „+2,“); tikrina gt_card_value
    'ugnis'  => 'jei laimėjai praeitą raundą',
    'zeme'   => 'jei priešininko korta 4 arba 5',
    'vanduo' => 'jei pralaimėjai praeitą raundą',
    'vejas'  => 'jei tavo skaičius mažesnis',
    'zaibas' => 'jei rezultatas lygus (nuo 2 raundo)',
];
const GT_CHARS = ['turtle', 'frog', 'weasel', 'stone', 'moth', 'scat', 'swolf', 'crane', 'ram', 'shark', 'kitsune', 'oni', 'ghost', 'tree', 'wdragon', 'phoenix', 'moonwolf', 'kitsune9', 'lava', 'gdragon'];   // kortos rakto dalis (c_<tipas>_<…>); pavadinimai ir piešiniai - GT_CARD_NAMES
const GT_CARD_NAMES = [   // eilė - kaip paveikslėlių: img/zaidimas/kortos/<tipas>-<1..20>.webp; nuo paprastų iki legendinių
    'ugnis' => ['Žvakė', 'Laužas', 'Žibintas', 'Žarijos', 'Fakelas', 'Kalvė', 'Raudona saulė', 'Arbatinis', 'Aitri paprika', 'Fejerverkai', 'Dūmų stulpas', 'Jonvabaliai', 'Rūstus kalnas', 'Lavos upė', 'Kometa', 'Degantis ratas', 'Liepsnos gėlė', 'Ugninė akis', 'Užtemimas', 'Amžinoji ugnis'],
    'zeme' => ['Akmenukai', 'Bambukai', 'Grybai', 'Molio puodas', 'Šaknys', 'Tiltelis', 'Bonsas', 'Kalnų takas', 'Gilė', 'Smėlio sodas', 'Urvas', 'Akmens žibintas', 'Senas ąžuolas', 'Kristalai', 'Pilies siena', 'Miško vartai', 'Milžino pėda', 'Viršūnė', 'Akmens širdis', 'Pasaulio medis'],
    'vanduo' => ['Lašas', 'Lietaus skėtis', 'Kriauklė', 'Šulinys', 'Lotosas', 'Upelis', 'Popierinis laivelis', 'Karpiai', 'Krioklys', 'Varvekliai', 'Ežero rūkas', 'Burlaivis', 'Medūza', 'Koralai', 'Didžioji banga', 'Švyturys', 'Aštuonkojis', 'Ledkalnis', 'Perlas', 'Sūkurys'],
    'vejas' => ['Plunksna', 'Pienės pūkas', 'Aitvaras', 'Vėjo varpelis', 'Popierinis lėktuvas', 'Klevo lapai', 'Vėduoklė', 'Sakuros žiedai', 'Vėjarodis', 'Malūnas', 'Drugelis', 'Kregždės', 'Vėliavos', 'Oro balionas', 'Smilgos', 'Debesų pilis', 'Viesulas', 'Fleita', 'Dangaus salos', 'Šiaurės vėjas'],
    'zaibas' => ['Kibirkštis', 'Būgnas', 'Audros debesis', 'Varpas', 'Žvaigždė', 'Žaibolaidis', 'Magnetas', 'Laikrodžio bokštas', 'Perskeltas medis', 'Griausmo kūjis', 'Strėlė', 'Mėnulis', 'Šiaurės pašvaistė', 'Ungurys', 'Krentančios žvaigždės', 'Audra jūroje', 'Žaibo vartai', 'Žvaigždynas', 'Žaibų karūna', 'Audros akis'],
];

// ---------- Knyga: kiek vietų kiekviename skyriuje. Ko dar nėra nupiešta, rodoma paslapties ženklu ----------
const GT_BOOK = ['chars' => 35, 'pets' => 20, 'items' => 20, 'cards' => 100, 'places' => 13];   // kovotojai - 35 „Ink Shadow“ (36 be išimto K10 Vabalo, game.php GAME_INK_RETIRED, 2026-12-18), gyvūnėliai - po 4 kiekvieno tipo, daiktai - 4 vietos × 5 ženklai, kortos - 5 × 20, vietos - svetainės temos

// ---------- Vietos: 13 temų. Baigus bet kurį iš trijų žaidimų, iš tos vietos lieka prisiminimas. Tik kolekcijai: nei taškų, nei galios, nei dovanų ----------
const GT_PLACES = ['light' => 'Beržo lapas', 'nature' => 'Paparčio lapas', 'mountains' => 'Erelio plunksna', 'sea' => 'Jūros kriauklė', 'dunes' => 'Smėlio rožė', 'sakura' => 'Vyšnios žiedas', 'autumn' => 'Klevo lapas',
                   'winter' => 'Ledo žvaigždė', 'dojo' => 'Popierinis žibintas', 'dark' => 'Bambuko ūglis', 'aurora' => 'Šiaurės šviesa', 'space' => 'Violetinis kristalas', 'volcano' => 'Lavos akmuo'];
const GT_BOT_PLACE = ['easy' => 'dark', 'normal' => 'dojo', 'hard' => 'volcano'];   // Senpai Bambukas - bambukų miške, Sensei Makivara - dojo, Meistras Drakonas - prie ugnikalnio

// ---------- Dovanos ----------
const GT_BOX_MIX = ['lvl' => [55, 10, 35], 'ev' => [35, 20, 45], 'wk' => [20, 10, 70]];   // [daiktai, gyvūnėliai, kortos] %
const GT_PET_LEVELS = [3, 8, 15];   // šių lygių dovanoje visada naujas gyvūnėlis
const GT_WEEK_GAMES = 3;            // tiek baigtų žaidimų per savaitę - viena dovana

/** Ar veikia „5 tipų“ sistema (tušo stilius) */
function gt_on(): bool
{
    return game_style() === 'tusas';
}

/** Daiktai: raktas => [vieta, tipas, pavadinimas] */
function gt_items(): array
{
    static $all = null;
    if ($all === null) {
        $all = [];
        foreach (GT_SLOTS as $slot => $_) {
            foreach (array_keys(GT_TYPES) as $i => $type) {
                $all['i_' . $slot . '_' . $type] = ['slot' => $slot, 'type' => $type, 'n' => GT_ITEM_NAMES[$slot][$i]];
            }
        }
    }
    return $all;
}

/** Kortos: raktas => [pavadinimas, piešinys, tipas, skaičius 1-5, retumas 1-4]. Kiekvienas skaičius ir tipas yra visų keturių retumų. */
function gt_cards(): array
{
    static $all = null;
    if ($all === null) {
        $all = [];
        foreach (array_keys(GT_TYPES) as $j => $type) {
            foreach (GT_CHARS as $i => $ch) {
                $all['c_' . $type . '_' . $ch] = ['n' => GT_CARD_NAMES[$type][$i], 'img' => $type . '-' . ($i + 1), 'type' => $type, 'num' => ($i + $j) % 5 + 1, 'r' => intdiv($i, 5) + 1];
            }
        }
    }
    return $all;
}

function gt_stars(int $qty): int
{
    $s = 0;
    foreach (GT_STARS as $need) {
        $s += $qty >= $need ? 1 : 0;
    }
    return $s;
}

/** Kiek ko turi [raktas => kiekis] - tik šios sistemos daiktai ir kortos */
function gt_owned(int $heroId): array
{
    $have = q('SELECT item_key, qty FROM game_items WHERE hero_id = ? AND (item_key LIKE "i\_%" OR item_key LIKE "c\_%")', [$heroId])->fetchAll(PDO::FETCH_KEY_PAIR);
    return array_map('intval', array_intersect_key($have, gt_items() + gt_cards()));
}

/**
 * Kovotojo rinkinys iš apsirengtų daiktų: tipų taškai (žvaigždutės), slaptas derinys, ką turi užsidėjęs.
 * $loan - kova su kitu žmogumi: visų daiktai skaičiuojami kaip trijų žvaigždučių, tuščios vietos užpildomos pasiskolintais,
 * todėl kolekcija duoda pasirinkimą, o ne pranašumą.
 */
function gt_kit(array $hero, bool $loan = false): array
{
    $owned = gt_owned((int) $hero['id']);
    $types = array_keys(GT_TYPES);
    $wear = $lent = [];   // lent - kuriose vietose daiktas pasiskolintas: kovoje prie jo taip ir parašyta
    foreach (array_keys(GT_SLOTS) as $i => $slot) {
        $k = (string) ($hero['equipped']['t_' . $slot] ?? '');
        $it = gt_items()[$k] ?? null;
        $stars = $it && $it['slot'] === $slot ? gt_stars($owned[$k] ?? 0) : 0;
        if ($stars || $loan) {
            $wear[$slot] = [$stars ? $it['type'] : $types[$i], $loan ? 3 : $stars];
        }
        if ($loan && !$stars) {
            $lent[] = $slot;
        }
    }
    return ['lent' => $lent] + gt_kit_of($wear);
}

/** [vieta => [tipas, žvaigždutės], …] → rinkinys */
function gt_kit_of(array $wear): array
{
    $pts = $cnt = array_fill_keys(array_keys(GT_TYPES), 0);
    $on = [];
    foreach ($wear as $slot => [$t, $s]) {
        $pts[$t] += $s;
        $cnt[$t]++;
        $on[] = 'i_' . $slot . '_' . $t;
    }
    $two = array_keys($cnt, 2, true);   // eilė visada kaip GT_TYPES
    $combo = count($two) === 2 ? implode('+', $two) : '';
    return ['pts' => $pts, 'combo' => isset(GT_COMBOS[$combo]) ? $combo : '', 'on' => $on, 'st' => array_map(function ($w) { return $w[1]; }, $wear)];   // st - žvaigždutės vietoje: kad kovoje prie kiekvieno daikto būtų tikras jo skaičius
}

/** Ką taškai reiškia kovoje: gyvybės, smūgio priedas, atsakomojo smūgio, išsisukimo ir itin stipraus smūgio šansai (%) */
function gt_power(array $pts): array
{
    $v = function (string $t) use ($pts): int { return (int) round((GT_BASE[$t] ?? 0) + GT_PER_POINT[$t] * $pts[$t]); };
    return ['hp' => GT_HP + $v('vanduo'), 'hit' => $v('ugnis'), 'counter' => $v('zeme'), 'dodge' => $v('vejas'), 'crit' => $v('zaibas')];
}

// ---------- Karate kova ----------

function gt_side(array $kit, array $more): array
{
    return $more + ['pts' => $kit['pts'], 'combo' => $kit['combo'], 'on' => $kit['on'], 'st' => $kit['st'], 'lent' => $kit['lent'] ?? [], 'pow' => gt_power($kit['pts'])];
}

/** Abiejų gyvūnėlių pagalba šioje kovoje: k - kuo padeda, v - kiek gyvybių, at - kuriame ėjime padėjo (0 - dar ne). null - bent vienas be gyvūnėlio, todėl nepadeda nė vienam */
function gt_fight_pets(array $a, array $b): ?array
{
    $aid = function (array $s): ?array {
        $type = GT_PETS[$s['buddy'] ?? ''] ?? '';
        return $type === '' ? null : ['k' => GT_PET_AID[$type], 'v' => GT_PET_V, 'at' => 0];
    };
    $pets = ['a' => $aid($a), 'b' => $aid($b)];
    return $pets['a'] && $pets['b'] ? $pets : null;
}

function gt_fight_side(array $hero, bool $loan): array
{
    $buddy = $hero['pet_id'] ? (string) q_value('SELECT species FROM game_pets WHERE id = ?', [(int) $hero['pet_id']]) : '';   // kuo padeda - gt_fight_pets()
    $s = gt_side(gt_kit($hero, $loan), ['hero' => (int) $hero['id'], 'name' => game_public_name($hero), 'level' => game_level($hero), 'buddy' => isset(GT_PETS[$buddy]) ? $buddy : '',
        'art' => ['species' => $hero['species'], 'belt' => game_belt($hero), 'name' => $hero['name']]]);
    // Apranga ir kovotojo savybė užšąla kovos pradžioje kartu su viskuo: pradinių daiktų gyvybės ir šansai - į pow, rankų smūgio priedai ir būdas - gear (kovoje v3)
    $s['gear'] = gt_gear($hero);
    $s['pow'] = gt_gear_pow($s['pow'], $s['gear']);
    return $s;
}

/**
 * Treniruočių partneris: lengvas - be daiktų, su vienu pagaliu ir silpnesnis; vidutinis - du daiktai; sunkus - slaptas derinys (kaskart kitas) ir moka įspėti tavo įpročius.
 * Rankos (v3): vidutinis ir sunkus kaskart atsitiktinai - kardas su skydu, du ginklai arba ilgas ginklas. Sunkiojo ženklų ginklas lieka rankoje (Upės lazda - ilgas ginklas)
 */
function gt_fight_bot(string $lvl): array
{
    $types = array_keys(GT_TYPES);
    shuffle($types);
    $build = $lvl === 'easy' ? 'one' : ['shield', 'dual', 'staff'][random_int(0, 2)];
    if ($lvl === 'hard' && ($build === 'staff') !== ($types[0] === 'vanduo')) {
        $i = $build === 'staff' ? (int) array_search('vanduo', $types, true) : 2;   // trečias tipas nedėvimas
        [$types[0], $types[$i]] = [$types[$i], $types[0]];
    }
    $wear = ['easy' => [], 'normal' => ['kimono' => [$types[0], 1], 'raistis' => [$types[1], 1]],   // ginklo vietoje - pradinio rinkinio ginklai
             'hard' => ['ginklas' => [$types[0], 3], 'raistis' => [$types[0], 2], 'kimono' => [$types[1], 3], 'amuletas' => [$types[1], 2]]][$lvl];
    $hands = ['one' => ['s_desine' => 's_pagalys'], 'shield' => ['s_desine' => 's_kardas', 's_kaire' => 's_lenta'], 'dual' => ['s_desine' => 's_pagalys', 's_kaire' => 's_pagalys'], 'staff' => ['s_desine' => 's_lazda']][$build];
    $have = array_fill_keys(array_keys(GT_KIT), 2);
    if ($lvl === 'hard') {
        $hands['t_ginklas'] = 'i_ginklas_' . $types[0];
        $have[$hands['t_ginklas']] = 6;
        unset($hands['s_desine']);
    }
    $art = gt_bot_art($lvl);
    $s = gt_side(gt_kit_of($wear), ['hero' => 0, 'bot' => $lvl, 'name' => $art['name'], 'level' => 0, 'buddy' => ['easy' => 'owlet', 'normal' => 'puppy', 'hard' => 'dragonling'][$lvl], 'art' => $art]);
    $s['pow']['hp'] -= $lvl === 'easy' ? 20 : 0;
    $s['gear'] = gt_gear(['id' => 0, 'equipped' => $hands, 'species' => $art['species']], $have);
    $s['pow'] = gt_gear_pow($s['pow'], $s['gear']);
    return $s;
}

/** Treniruočių partnerio kovotojas (visuose žaidimuose tas pats) */
function gt_bot_art(string $lvl): array
{
    $n = ['easy' => t('Senpai Bambukas'), 'normal' => t('Sensei Makivara'), 'hard' => t('Meistras Drakonas')];
    return ['species' => ['easy' => 'turtle', 'normal' => 'icepanda', 'hard' => 'gdragon'][$lvl], 'belt' => ['easy' => 3, 'normal' => 7, 'hard' => 12][$lvl], 'name' => $n[$lvl]];
}

// Taškų kova. Visos reikšmės sveikos, taisykles ir priedus saugome
// pačioje kovoje. Jau pradėtoje kovoje vienetai niekada nepasikeičia.
const GT_LIFE = ['base' => 7, 'charge' => 3, 'one' => 35, 'staff' => 2, 'two' => 15, 'windMax' => 28,
                 'per' => ['ugnis' => 6, 'vanduo' => 6, 'zeme' => 7, 'vejas' => 3, 'zaibas' => 3]];
const GT_LIFE_COMBO = [
    'ugnis+zeme' => 'Po priešininko bloko kitas pataikymas atima dar 1 gyvybę.',
    'ugnis+vanduo' => 'Pirmas pataikymas grąžina 1 gyvybę.',
    'ugnis+vejas' => 'Pataikyk du ėjimus iš eilės. Antras pataikymas atims dar 1 gyvybę.',
    'ugnis+zaibas' => 'Pirmas itin stiprus smūgis atima dar 1 gyvybę.',
    'zeme+vanduo' => 'Kai lieka mažiau nei 3 gyvybės, atgauni 1.',
    'zeme+vejas' => 'Išsisukus kitą ėjimą gauni 1 žalos tašku mažiau.',
    'zeme+zaibas' => 'Pirmas tikslus blokas atima 1 priešininko gyvybę.',
    'vanduo+vejas' => 'Pirmą kartą išsisukus grįžta 1 gyvybė.',
    'vanduo+zaibas' => 'Trečią ėjimą žaibas atima 1 priešininko gyvybę.',
    'vejas+zaibas' => 'Kai priešininkas pirmą kartą išsisuka, jis netenka 1 gyvybės.',
];
const GT_LIFE_STYLE = [
    'bare'   => 'Vienas smūgis ir vienas blokas',
    'one'    => 'Itin stipraus smūgio tikimybė +{n} %',
    'dual'   => 'Jei pirmas smūgis nepataiko, bandai kitą vietą. Antras smūgis paprastas ir Ki nekaupia.',
    'staff'  => 'Kiai prideda {n} žalos taškus.',
    'shield' => 'Skydas sugeria 1 žalos tašką kitoje vietoje.',
];

/** Paprasto daikto poveikis. Tą pačią lentelę gauna žaidimas ir skrynia. */
function gt_life_effect(string $key): array
{
    // Skydas ginasi antroje vietoje, todėl atskiro priedo neturi.
    $effects = [
        's_pagalys' => ['dodge' => 2],
        's_kardas' => ['crit' => 3],
        's_trumpas' => ['counter' => 6],
        's_dvirankis' => ['crit' => 5],
        's_lazda' => ['counter' => 15],
        's_kimono' => ['hp' => 1],
        's_liemene' => ['dodge' => 14],
        's_salmas' => ['dodge' => 11],
        's_kibiras' => ['hp' => 1],
        's_puodas' => ['counter' => 20, 'crit' => 2],
        's_amuletas' => ['dodge' => 2],
        's_lenta' => [],
    ];
    return $effects[$key] ?? [];
}

/** A borrowed element replaces just the normal slot bonus for this fight.
 *  The fighter keeps the selected weapon, its style and offhand. */
function gt_life_gear(array $gear, array $kit): array
{
    $fx = array_fill_keys(['hp', 'armor', 'dodge', 'crit', 'counter'], 0);
    $gear['borrowed'] = [];
    $slots = GT_SQUARE_SLOT;
    if ($gear['style'] === 'one' && empty($gear['sq']['desine']) && !empty($gear['sq']['kaire'])) {
        $slots['kaire'] = $slots['desine'];
        unset($slots['desine']);
    }
    foreach ($gear['sq'] as $slot => $key) {
        $elementSlot = $slots[$slot] ?? '';
        if ($elementSlot !== '' && in_array($elementSlot, $kit['lent'] ?? [], true)) {
            $gear['borrowed'][$slot] = $elementSlot;
            continue;
        }
        foreach (gt_life_effect((string) $key) as $stat => $n) {
            $fx[$stat] += $n;
        }
    }
    $gear['set'] = count($kit['on']) === count(GT_SLOTS) && count(array_filter($kit['pts'])) === 1;
    // A mixed build without sustained damage or extra life has room for a guard point.
    $gear['guardPoint'] = false;
    if (count($kit['on']) === count(GT_SLOTS) && !$gear['set'] && empty($kit['combo'])) {
        $items = gt_items();
        $count = array_count_values(array_map(static fn($k) => $items[$k]['type'] ?? '', $kit['on']));
        $fire = $count['ugnis'] ?? 0;
        $water = $count['vanduo'] ?? 0;
        $gear['guardPoint'] = (!$fire && !$water) || ($fire === 2 && !$water) || ($water === 2 && !$fire);
        if ($gear['guardPoint']) {
            ++$fx['hp'];
        }
    }
    if ($gear['set']) {
        $fx['hp']++;
    }
    $gear['fx'] = $fx;
    $gear['hit'] = ['desine' => 0, 'kaire' => 0];
    return $gear;
}

function gt_life_power(array $pts, array $gear): array
{
    $per = GT_LIFE['per'];
    $fx = $gear['fx'];
    return [
        'hp' => GT_LIFE['base'] + (int) ceil($pts['vanduo'] / $per['vanduo']) + $fx['hp'],
        // Ugnis sustiprina pirmus pataikymus po vieną tašką.
        'hit' => (int) ceil($pts['ugnis'] / $per['ugnis']),
        'counter' => GT_BASE['zeme'] + $per['zeme'] * $pts['zeme'] + $fx['counter'],
        'dodge' => GT_BASE['vejas'] + min(GT_LIFE['windMax'], $per['vejas'] * $pts['vejas']) + $fx['dodge'],
        'crit' => GT_BASE['zaibas'] + $per['zaibas'] * $pts['zaibas'] + $fx['crit'] + (['one' => GT_LIFE['one'], 'staff' => GT_LIFE['two']][$gear['style']] ?? 0),
    ];
}

function gt_life_rules(): array
{
    return ['life' => 1, 'zones' => 1, 'hit' => [1, 1], 'crit' => 1, 'shield' => 1, 'boost' => 1, 'staff' => GT_LIFE['staff'],
            'counter' => 1, 'kiai' => GT_LIFE['charge'], 'turns' => GT_TURNS, 'low' => 3,
            'perk' => 1, 'pet' => 1, 'combo' => array_fill_keys(array_keys(GT_COMBOS), 1)];
}

function gt_new_fight(array $a, array $b): array
{
    return gt_fight_state($a, $b, game_spirits());
}

/**
 * Nauja kova - visada v3 (2026-12-17): ginklai rankose, skydas, ilgas ginklas, kovotojo savybė. Taisyklių skaičiai užšąla čia ('r'),
 * todėl pakeitus konstantas vykstančios kovos baigiamos pagal savo. v2 kovos (be 'r') baigiamos senu keliu - gt_fight_resolve
 */
function gt_fight_state(array $a, array $b, bool $life = false): array
{
    $rules = $life ? gt_life_rules() : gt_fight_rules();
    if ($life) {
        $profile = static function (array $side): array {
            $side['gear'] = gt_life_gear($side['gear'], $side);
            $side['pow'] = gt_life_power($side['pts'], $side['gear']);
            $side['fireLeft'] = $side['pow']['hit'];
            if (($side['bot'] ?? '') === 'easy') {
                $side['pow']['hp'] -= 2;
            }
            return $side;
        };
        $a = $profile($a);
        $b = $profile($b);
    }
    $st = ['v' => 3, 'mode' => 'fair', 'turn' => 1, 'sides' => ['a' => $a, 'b' => $b], 'hp' => ['a' => $a['pow']['hp'], 'b' => $b['pow']['hp']],
           'max' => ['a' => $a['pow']['hp'], 'b' => $b['pow']['hp']], 'picks' => ['a' => null, 'b' => null], 'cards' => ['a' => [], 'b' => []], 'ki' => ['a' => 0, 'b' => 0],
           'pets' => gt_fight_pets($a, $b), 'perk' => ['a' => null, 'b' => null], 'r' => $rules, 'mem' => ['a' => [], 'b' => []], 'hist' => ['a' => [], 'b' => []], 'log' => [], 'last' => null, 'reactions' => [],
           'deadline' => time() + GT_TURN_SEC, 'end' => null];
    // Kovotojo savybė (GT_PERKS) - vieną kartą per kovą: gyvybės ir Kiai taškas - iškart, kitos - kai ateina jų smūgis
    foreach (['a' => $a, 'b' => $b] as $x => $s) {
        if (isset($st['pets'][$x])) {
            $st['pets'][$x]['v'] = $rules['pet'];
        }
        $k = (string) ($s['gear']['perk'] ?? '');
        if (!isset(GT_PERK_SAY[$k])) {
            continue;
        }
        $st['perk'][$x] = ['k' => $k, 'v' => $rules['perk'], 'at' => 0];
        if ($k === 'gyvybes' || $k === 'kiai') {
            if ($k === 'gyvybes') {
                $st['hp'][$x] += $rules['perk'];
                $st['max'][$x] += $rules['perk'];
                if ($life) {
                    $st['sides'][$x]['pow']['hp'] = $st['max'][$x];
                }
            } else {
                $st['ki'][$x] = $life ? $rules['kiai'] : 1;
                $st['perk'][$x]['v'] = $st['ki'][$x];
            }
            $st['perk'][$x]['at'] = 1;
            $st['log'][] = ['s' => $x, 'k' => 'perk', 'n' => 1, 't' => gt_perk_line($s['name'], $k, $st['perk'][$x]['v']), 'v' => $st['perk'][$x]['v']];
        }
    }
    return $st;
}

/** Ankstesnėse v3 kovose nebuvo zones. Jų apsauga lieka dviguba iki kovos pabaigos. */
function gt_fight_blocks3(array $rules): array
{
    return ($rules['zones'] ?? 2) === 1 ? ['galva' => ['galva'], 'krutine' => ['krutine'], 'pilvas' => ['pilvas'], 'kojos' => ['kojos']] : GT_BLOCKS;
}

/** v3 taisyklių skaičiai, užšąla kovos pradžioje: smūgis, itin stiprus ir jo riba su Kiai, atsakas, Kiai, ėjimai, rankų daugikliai, savybė, gyvūnėlis, deriniai */
function gt_fight_rules(): array
{
    return ['zones' => 1, 'hit' => GT_HIT, 'crit' => GT_CRIT, 'cap' => GT_CRIT_CAP, 'counter' => GT_COUNTER, 'kiai' => GT_KIAI, 'turns' => GT_TURNS, 'low' => (int) round(GT_HP * .25),
            'k' => ['one' => GT_ONE_K, 'dual' => GT_DUAL_K, 'staff' => GT_STAFF_K, 'shield' => GT_SHIELD_K], 'perk' => GT_PERK_V, 'pet' => GT_PET_V,
            'combo' => array_map(function (array $c): int { return $c[2]; }, GT_COMBOS)];
}

/** Kovos žurnalui: kovotojo savybė suveikė („Vardas: Galinga pradžia. Pirmas tikslus smūgis +4“) */
function gt_perk_line(string $name, string $k, int $v): string
{
    $text = $k === 'kiai' && $v > 1 ? 'Pradedi kovą su paruoštu Kiai' : GT_PERK_SAY[$k][1];
    return $name . ': ' . t(GT_PERK_SAY[$k][0]) . '. ' . t($text, ['n' => $v]);
}

/** Žaidėjo pasirinkimas iš naršyklės: smūgis, blokas, ar Kiai. null - netinkamas */
function gt_fight_choice(array $st, string $side, array $p): ?array
{
    if (($st['v'] ?? 1) >= 3) {
        return gt_fight_choice3($st, $side, $p);
    }
    $att = (string) ($p['att'] ?? '');
    $def = (string) ($p['def'] ?? '');
    return isset(GT_ATTACKS[$att], GT_BLOCKS[$def]) ? ['att' => $att, 'def' => $def, 'ki' => !empty($p['ki']) && $st['ki'][$side] >= GT_KIAI ? 1 : 0] : null;
}

/**
 * v3 pasirinkimas pagal tai, kas rankose (gear.style, užšalęs kovos pradžioje). Visi renkasi smūgį ir vieną bloką.
 * Du ginklai - būtinas ir antras smūgis (att2) į kitą vietą. Skydas - galima saugoti dar vieną vietą už bloko ribų (def2). Kitiems att2 ir def2 - netinkamas pasirinkimas
 */
function gt_fight_choice3(array $st, string $side, array $p): ?array
{
    foreach (['att', 'def', 'att2', 'def2'] as $key) {
        if (isset($p[$key]) && !is_string($p[$key])) {
            return null;
        }
    }
    $blocks = gt_fight_blocks3($st['r']);
    $att = (string) ($p['att'] ?? '');
    $def = (string) ($p['def'] ?? '');
    $att2 = (string) ($p['att2'] ?? '');
    $def2 = (string) ($p['def2'] ?? '');
    $style = (string) ($st['sides'][$side]['gear']['style'] ?? 'bare');
    if (!isset(GT_ATTACKS[$att], $blocks[$def])) {
        return null;
    }
    $pick = ['att' => $att, 'def' => $def, 'ki' => !empty($p['ki']) && $st['ki'][$side] >= $st['r']['kiai'] ? 1 : 0];
    if ($style === 'dual') {
        if (!isset(GT_ATTACKS[$att2]) || $att2 === $att) {
            return null;
        }
        $pick['att2'] = $att2;
    } elseif ($att2 !== '') {
        return null;
    }
    if ($style === 'shield' && $def2 === '' && ($st['r']['zones'] ?? 2) === 1) {
        // Senesnė naršyklė gali atsiųsti tik vieną vietą. Papildomai pridenk kitą iš eilės.
        $zones = array_keys(GT_ZONES);
        $def2 = $zones[(array_search($def, $zones, true) + 1) % count($zones)];
    }
    if ($def2 !== '') {
        if ($style !== 'shield' || !isset(GT_ZONES[$def2]) || in_array($def2, $blocks[$def], true)) {
            return null;
        }
        $pick['def2'] = $def2;
    }
    return $pick;
}

/**
 * Ėjimas: abu smūgiai vienu metu. Kiekvienam - blokas? išsisuko? itin stiprus? Tada slapti deriniai ('fx' - kas suveikė, kad vaikas matytų, kodėl).
 * Paskutinė prie smūgio prisideda gyvūnėlių pagalba ('pet'): pirma puolančio, tada gynėjo. Gyvybės grįžta pačiame gale ir tik tam, kas dar stovi.
 * $quiet - be tekstų (balanso skaičiavimui).
 */
function gt_fight_resolve(array $st, bool $quiet = false): array
{
    if (($st['v'] ?? 1) >= 3) {
        return gt_fight_resolve3($st, $quiet);
    }
    $log = $fx = $aid = $kind = $blow = [];
    $dmg = $back = ['a' => 0, 'b' => 0];
    $turn = (int) $st['turn'];
    $S = $st['sides'];
    $mem = $st['mem'];
    $luck = function (int $pct): bool { return random_int(1, 100) <= $pct; };
    $once = function (string $x, string $combo) use ($S, &$mem): int {   // slaptas derinys - vieną kartą per kovą
        if ($S[$x]['combo'] !== $combo || !empty($mem[$x]['c'])) {
            return 0;
        }
        $mem[$x]['c'] = 1;
        return GT_COMBOS[$combo][2];
    };
    $note = function (string $x, string $key, int $v) use (&$fx) { $fx[] = ['s' => $x, 'f' => $key, 'v' => $v]; };
    $pet = function (string $x, string $how, int $max) use (&$st, &$aid, $turn): int {   // gyvūnėlio pagalba - vieną kartą per kovą; $max - daugiau duoti nėra kur. Kovose, pradėtose iki 2026-12-17, 'pets' nėra - jos baigiamos kaip pradėtos
        $p = $st['pets'][$x] ?? null;
        if (!$p || $p['k'] !== $how || $p['at'] || $max < 1) {
            return 0;
        }
        $st['pets'][$x]['at'] = $turn;
        $v = min((int) $p['v'], $max);
        $aid[] = ['s' => $x, 'k' => $how, 'v' => $v];
        return $v;
    };
    foreach (['a' => 'b', 'b' => 'a'] as $x => $y) {
        $att = $st['picks'][$x]['att'];
        $kiai = !empty($st['picks'][$x]['ki']);
        $d = 0;
        if (in_array(GT_ATTACKS[$att], GT_BLOCKS[$st['picks'][$y]['def']], true)) {
            $k = 'block';
            $mem[$x]['blocked'] = ($mem[$x]['blocked'] ?? 0) + 1;
            if ($luck($S[$y]['pow']['counter'])) {
                $back[$x] = GT_COUNTER;
            }
            if ($v = $once($y, 'zeme+zaibas')) {
                $dmg[$x] += $v;
                $note($y, 'zeme+zaibas', $v);
            }
        } elseif (!$kiai && $luck($S[$y]['pow']['dodge'])) {
            $k = 'miss';
            $mem[$y]['dust'] = $turn + 1;
            if ($v = $once($y, 'vanduo+vejas')) {
                $dmg[$y] -= $v;
                $note($y, 'vanduo+vejas', $v);
            }
            if ($v = $once($x, 'vejas+zaibas')) {
                $dmg[$y] += $v;
                $note($x, 'vejas+zaibas', $v);
            }
        } else {
            $k = $luck($S[$x]['pow']['crit']) ? 'crit' : 'hit';
            $d = random_int(GT_HIT[0], GT_HIT[1]) + $S[$x]['pow']['hit'];
            $d = (int) round($d * ($k === 'crit' ? GT_CRIT : 1) * ($kiai ? GT_CRIT : 1));
            if (($mem[$x]['blocked'] ?? 0) >= 2 && ($v = $once($x, 'ugnis+zeme'))) {
                $d += $v;
                $note($x, 'ugnis+zeme', $v);
            }
            if (!empty($mem[$x]['hit']) && $mem[$x]['hit'] === $turn - 1 && ($v = $once($x, 'ugnis+vejas'))) {
                $d += $v;
                $note($x, 'ugnis+vejas', $v);
            }
            if ($k === 'crit' && ($v = $once($x, 'ugnis+zaibas'))) {
                $d += $v;
                $note($x, 'ugnis+zaibas', $v);
            }
            if ($v = $once($x, 'ugnis+vanduo')) {
                $dmg[$x] -= $v;
                $note($x, 'ugnis+vanduo', $v);
            }
            if (($mem[$y]['dust'] ?? 0) === $turn && ($v = $once($y, 'zeme+vejas'))) {
                $d = max(0, $d - $v);
                $note($y, 'zeme+vejas', $v);
            }
            $d += $pet($x, 'jega', GT_PET_V);
            $d -= $pet($y, 'globa', $d);
            $mem[$x]['hit'] = $turn;
        }
        $dmg[$y] += $d;
        $blow[$x] = $d;
        $kind[$x] = $k;
    }
    foreach (['a' => 'b', 'b' => 'a'] as $x => $y) {
        if ($turn === 3 && ($v = $once($x, 'vanduo+zaibas'))) {
            $dmg[$y] += $v;
            $dmg[$x] -= $v;
            $note($x, 'vanduo+zaibas', $v);
        }
        $st['ki'][$x] = !empty($st['picks'][$x]['ki']) ? 0 : min(GT_KIAI, $st['ki'][$x] + (in_array($kind[$x], ['hit', 'crit'], true) ? 1 : 0) + ($kind[$y] === 'block' ? 1 : 0));
    }
    $raw = [];
    foreach (['a' => 'b', 'b' => 'a'] as $x => $y) {
        $left = $st['hp'][$x] - $dmg[$x] - $back[$x];
        if ($left < GT_HP * .25 && ($v = $once($x, 'zeme+vanduo'))) {
            $left += $v;
            $note($x, 'zeme+vanduo', $v);
        }
        if ($left > 0 && in_array($kind[$y], ['hit', 'crit'], true)) {
            $left += $pet($x, 'gydo', $st['max'][$x] - $left);
        }
        $raw[$x] = min($st['max'][$x], $left);
        $st['hp'][$x] = max(0, $raw[$x]);
        $st['hist'][$x][] = $st['picks'][$x];
    }
    $st['mem'] = $mem;
    $st['last'] = ['a' => $st['picks']['a'], 'b' => $st['picks']['b'], 'turn' => $turn, 'dmg' => $dmg, 'blow' => $blow, 'back' => $back, 'kind' => $kind, 'fx' => $fx, 'pet' => $aid];
    if (!$quiet) {
        foreach (['a' => 'b', 'b' => 'a'] as $x => $y) {
            $log[] = ['s' => $x, 'k' => $kind[$x], 'n' => $turn, 't' => gt_fight_line($S[$x]['name'], $S[$y]['name'], GT_ATTACKS[$st['picks'][$x]['att']], $kind[$x], $turn + ($x === 'b' ? 1 : 0), !empty($st['picks'][$x]['ki'])),
                      'd' => $blow[$x], 'hp' => [$st['hp'][$y], $st['max'][$y]], 'x' => $x];
            if ($back[$x]) {
                $log[] = ['s' => $y, 'k' => 'back', 'n' => $turn, 't' => t('{a} užblokavo ir iškart atsako!', ['a' => $S[$y]['name']]), 'd' => $back[$x], 'hp' => [$st['hp'][$x], $st['max'][$x]], 'x' => $y];
            }
        }
        foreach ($fx as $f) {
            $log[] = ['s' => $f['s'], 'k' => 'fx', 'n' => $turn, 't' => $S[$f['s']]['name'] . ': ' . t(GT_COMBOS[$f['f']][0]) . '!', 'f' => $f['f'], 'v' => $f['v']];
        }
        foreach ($aid as $f) {
            $log[] = ['s' => $f['s'], 'k' => 'pet', 'n' => $turn, 't' => t('{a}: gyvūnėlis padėjo.', ['a' => $S[$f['s']]['name']]) . ' ' . t(GT_PET_SAY[$f['k']][0], ['n' => $f['v']]), 'v' => $f['v']];
        }
        $st['log'] = array_slice(array_merge($st['log'], $log), -60);
    }
    $st['picks'] = ['a' => null, 'b' => null];
    $st['turn']++;
    $st['deadline'] = time() + GT_TURN_SEC + GT_SHOW_SEC;
    if ($raw['a'] <= 0 || $raw['b'] <= 0 || $st['turn'] > GT_TURNS) {
        $w = $raw['a'] === $raw['b'] ? 0 : ($raw['a'] > $raw['b'] ? 1 : 2);
        $st['end'] = ['winner' => $w];
        if ($w) {   // laimėtojas visada lieka ant kojų
            $x = $w === 1 ? 'a' : 'b';
            $st['hp'][$x] = max(1, $st['hp'][$x]);
        }
        if (!$quiet) {
            $st['log'][] = ['s' => '', 'k' => 'end', 'n' => $turn, 't' => $w === 0 ? t('Lygiosios!') : t('Laimėjo') . ' ' . $S[$w === 1 ? 'a' : 'b']['name']];
        }
    }
    return $st;
}

/**
 * v3 ėjimas (Deividas 2026-12-17): kaip v2, tik pagal tai, kas rankose. Du ginklai - du smūgiai į skirtingas vietas, kiekvienas × k (antras - kaire ranka);
 * ilgas ginklas - vienas smūgis × k; skydas saugo dar vieną vietą (def2): smūgis ten pasiekia, bet × k ir atsako nesukelia. Blokas vis tiek sulaiko visą smūgį.
 * Kiekvienam smūgiui atskirai: blokas, išsisukimas, pataikymas. Itin stiprus - tik pirmas pataikęs smūgis, kartu su Kiai - ne daugiau kaip × cap.
 * Atsakas - ne daugiau kaip vienas per ėjimą. Šarvai (gear.fx.armor) kiekvieną gautą smūgį susilpnina, bet ne žemiau 1.
 * Kovotojo savybė - vieną kartą per kovą ir niekada tuo pačiu smūgiu, kaip jo paties gyvūnėlio pagalba (tada laukia kito).
 * Skaičiai - tik iš kovos pradžioje užšalusių $st['r']. 'blows' - kiekvieno smūgio baigtis (naršyklei ir žurnalui), 'perk' - kas suveikė.
 */
function gt_fight_resolve3(array $st, bool $quiet = false): array
{
    $R = $st['r'];
    $blocks = gt_fight_blocks3($R);
    $life = !empty($R['life']);
    // Laikomės būtent šios kovos taškų skalės.
    $healOpen = ['a' => false, 'b' => false];
    $beforeHp = $st['hp'];
    $beforeKi = $st['ki'];
    $explain = $life && !$quiet;
    $log = $fx = $aid = $perks = $kind = $blow = $blows = [];
    $dmg = $back = ['a' => 0, 'b' => 0];
    $hurt = $stop = ['a' => false, 'b' => false];   // hurt - šį ėjimą jį pasiekė bent vienas smūgis, stop - jis visiškai užblokavo bent vieną
    $turn = (int) $st['turn'];
    $S = $st['sides'];
    $mem = $st['mem'];
    $luck = function (int $pct): bool { return random_int(1, 100) <= $pct; };
    $once = function (string $x, string $combo) use ($S, $R, &$mem): int {   // slaptas derinys - vieną kartą per kovą
        if ($S[$x]['combo'] !== $combo || !empty($mem[$x]['c'])) {
            return 0;
        }
        $mem[$x]['c'] = 1;
        return (int) ($R['combo'][$combo] ?? 0);
    };
    $note = function (string $x, string $key, int $v) use (&$fx) { $fx[] = ['s' => $x, 'f' => $key, 'v' => $v]; };
    $pet = function (string $x, string $how, int $max) use (&$st, &$aid, $turn): int {   // gyvūnėlio pagalba - vieną kartą per kovą
        $p = $st['pets'][$x] ?? null;
        if (!$p || $p['k'] !== $how || $p['at'] || $max < 1) {
            return 0;
        }
        $st['pets'][$x]['at'] = $turn;
        $v = min((int) $p['v'], $max);
        $aid[] = ['s' => $x, 'k' => $how, 'v' => $v];
        return $v;
    };
    $perk = function (string $x, string $how, int $max) use (&$st, &$perks, $turn): int {   // kovotojo savybė - vieną kartą per kovą
        $p = $st['perk'][$x] ?? null;
        if (!$p || $p['k'] !== $how || $p['at'] || $max < 1) {
            return 0;
        }
        $st['perk'][$x]['at'] = $turn;
        $v = min((int) $p['v'], $max);
        $perks[] = ['s' => $x, 'k' => $how, 'v' => $v];
        return $v;
    };
    foreach (['a' => 'b', 'b' => 'a'] as $x => $y) {
        $me = $st['picks'][$x];
        $foe = $st['picks'][$y];
        $g = $S[$x]['gear'] ?? [];
        $style = (string) ($g['style'] ?? 'bare');
        $kiai = !empty($me['ki']);
        // Skydas keičia gauto smūgio dydį, o ne paties gynėjo puolimą.
        $hand = $style === 'shield' ? 1 : ($R['k'][$style === 'bare' ? 'one' : $style] ?? 1);
        $armor = (int) ($S[$y]['gear']['fx']['armor'] ?? 0);
        $list = [[$me['att'], 'desine']];
        if ($style === 'dual' && isset(GT_ATTACKS[$me['att2'] ?? ''])) {
            $list[] = [$me['att2'], 'kaire'];
        }
        $landed = $countered = false;
        $blow[$x] = 0;
        $blows[$x] = [];
        foreach ($list as [$att, $arm]) {
            if ($life && $landed) {
                break;   // antras ginklas yra atsarginis, ne dviguba žala
            }
            $z = GT_ATTACKS[$att];
            $d = 0;
            $one = ['att' => $att];
            if (in_array($z, $blocks[$foe['def']], true)) {
                $k = 'block';
                $stop[$y] = true;
                $mem[$x]['blocked'] = ($mem[$x]['blocked'] ?? 0) + 1;
                if (!$countered && $luck($S[$y]['pow']['counter'])) {
                    $back[$x] = $R['counter'];
                    $countered = true;
                }
                if ($v = $once($y, 'zeme+zaibas')) {
                    $dmg[$x] += $v;
                    $note($y, 'zeme+zaibas', $v);
                }
                if ($v = $perk($y, 'atsakas', 99)) {
                    $dmg[$x] += $v;
                    $one['perk'] = [$y];
                }
            } elseif ((!$kiai || ($life && $arm === 'kaire')) && $luck($S[$y]['pow']['dodge'])) {
                $k = 'miss';
                $mem[$y]['dust'] = $turn + 1;
                if ($v = $once($y, 'vanduo+vejas')) {
                    $dmg[$y] -= $v;
                    $note($y, 'vanduo+vejas', $v);
                }
                if ($v = $once($x, 'vejas+zaibas')) {
                    $dmg[$y] += $v;
                    $note($x, 'vejas+zaibas', $v);
                }
            } else {
                $sh = ($foe['def2'] ?? '') === $z;
                $k = !$landed && (!$life || $arm === 'desine') && $luck($S[$x]['pow']['crit']) ? 'crit' : 'hit';
                if ($life) {
                    $d = $R['hit'][0] + ($k === 'crit' ? $R['crit'] : 0);
                    if ($explain) {
                        $one['parts'] = ['hit'=>$R['hit'][0]];
                        if ($k === 'crit') {
                            $one['parts']['crit'] = $R['crit'];
                        }
                    }
                    if ($kiai && $arm === 'desine') {
                        $one['ki'] = $style === 'staff' ? $R['staff'] : $R['boost'];
                        $d += $one['ki'];
                        if ($explain) $one['parts']['ki'] = $one['ki'];
                    }
                    if ($sh) {
                        $one['sh'] = 1;
                        if ($explain) $one['parts']['shield'] = -min($d, $R['shield']);
                        $d = max(0, $d - $R['shield']);
                    }
                    // Skydas sugėrė visą smūgį. Neliečiame vienkartinių
                    // priedų ir nesuteikiame taško už nepataikytą smūgį.
                    if (!$d) {
                        $blows[$x][] = ['k' => 'block', 'd' => 0] + $one;
                        continue;
                    }
                    if (($mem[$x]['fire'] ?? 0) < $S[$x]['pow']['hit']) {
                        $mem[$x]['fire'] = ($mem[$x]['fire'] ?? 0) + 1;
                        $one['fire'] = 1;
                        if ($explain) $one['parts']['fire'] = 1;
                        $d++;
                    }
                } else {
                    $d = random_int($R['hit'][0], $R['hit'][1]) + $S[$x]['pow']['hit'] + (int) ($g['hit'][$arm] ?? 0);
                    $d = (int) round($d * $hand * ($sh ? $R['k']['shield'] : 1) * min($R['cap'], ($k === 'crit' ? $R['crit'] : 1) * ($kiai ? $R['crit'] : 1)));
                }
                if (($mem[$x]['blocked'] ?? 0) >= ($life ? 1 : 2) && ($v = $once($x, 'ugnis+zeme'))) {
                    $d += $v;
                    if ($explain) $one['parts']['ugnis+zeme'] = $v;
                    $note($x, 'ugnis+zeme', $v);
                }
                if (!empty($mem[$x]['hit']) && $mem[$x]['hit'] === $turn - 1 && ($v = $once($x, 'ugnis+vejas'))) {
                    $d += $v;
                    if ($explain) $one['parts']['ugnis+vejas'] = $v;
                    $note($x, 'ugnis+vejas', $v);
                }
                if ($k === 'crit' && ($v = $once($x, 'ugnis+zaibas'))) {
                    $d += $v;
                    if ($explain) $one['parts']['ugnis+zaibas'] = $v;
                    $note($x, 'ugnis+zaibas', $v);
                }
                if ($v = $once($x, 'ugnis+vanduo')) {
                    $dmg[$x] -= $v;
                    $note($x, 'ugnis+vanduo', $v);
                }
                // Pirmas šio ėjimo išsisukimas nustatė rytojaus apsaugą.
                // Nuo antro smūgio vis dar saugo ankstesnio ėjimo išsisukimas.
                if (($st['mem'][$y]['dust'] ?? 0) === $turn && ($v = $once($y, 'zeme+vejas'))) {
                    $d = max(0, $d - $v);
                    if ($explain) $one['parts']['zeme+vejas'] = -$v;
                    $note($y, 'zeme+vejas', $v);
                }
                if ($armor && $d > 0) {
                    if ($explain) $one['parts']['armor'] = -min($d - 1, $armor);
                    $d = max(1, $d - $armor);
                }
                if ($v = $pet($x, 'jega', 99)) {
                    $one['pet'][] = $x;
                    if ($explain) $one['parts']['pet'] = $v;
                } elseif ($v = $perk($x, 'smugis', 99)) {
                    $one['perk'][] = $x;
                    if ($explain) $one['parts']['perk'] = $v;
                }
                $d += $v;
                if ($v = $pet($y, 'globa', $d)) {
                    $one['pet'][] = $y;
                    if ($explain) $one['parts']['petGuard'] = -$v;
                } elseif ($v = $perk($y, 'globa', $d)) {
                    $one['perk'][] = $y;
                    if ($explain) $one['parts']['perkGuard'] = -$v;
                }
                // Gydymą paliekame kitam smūgiui, jei šį jau susilpnino to paties kovotojo globa.
                $d -= $v;
                if ($d > 0 || !$life) {
                    $landed = $hurt[$y] = true;
                    $mem[$x]['hit'] = $turn;
                    if (!$v) {
                        $healOpen[$y] = true;
                    }
                } else {
                    // Apsauga sugėrė visą žalą. Nerodome „−0“, nekaupiame
                    // Ki ir leidžiame mėginti atsarginiu ginklu.
                    $k = 'block';
                    $one['saved'] = 1;
                }
                if ($sh) {
                    $one['sh'] = 1;
                }
            }
            $dmg[$y] += $d;
            $blow[$x] += $d;
            $blows[$x][] = ['k' => $k, 'd' => $d] + $one;
        }
        $ks = array_column($blows[$x], 'k');   // ėjimo baigtis vienu žodžiu (kaip v2): geriausia iš jo smūgių
        $kind[$x] = in_array('crit', $ks, true) ? 'crit' : (in_array('hit', $ks, true) ? 'hit' : (in_array('block', $ks, true) ? 'block' : 'miss'));
    }
    foreach (['a' => 'b', 'b' => 'a'] as $x => $y) {
        if ($turn === 3 && ($v = $once($x, 'vanduo+zaibas'))) {
            $dmg[$y] += $v;
            if (!$life) {
                $dmg[$x] -= $v;
            }
            $note($x, 'vanduo+zaibas', $v);
        }
        if ($life) {
            $st['sides'][$x]['fireLeft'] = max(0, $S[$x]['pow']['hit'] - ($mem[$x]['fire'] ?? 0));
        }
        $charged = $hurt[$y] && (!$life || count($blows[$x]) === 1);
        $st['ki'][$x] = !empty($st['picks'][$x]['ki']) ? 0 : min($R['kiai'], $st['ki'][$x] + ($charged ? 1 : 0) + ($stop[$x] ? 1 : 0));
    }
    $raw = [];
    foreach (['a' => 'b', 'b' => 'a'] as $x => $y) {
        $left = $st['hp'][$x] - $dmg[$x] - $back[$x];
        if ($left < $R['low'] && ($v = $once($x, 'zeme+vanduo'))) {
            $left += $v;
            $note($x, 'zeme+vanduo', $v);
        }
        if ($left > 0 && $hurt[$x] && ($healOpen[$x] || !isset($R['zones']))) {   // gyvūnėlis, o jei jis jau padėjo ar padeda kitaip - savybė
            $left += $pet($x, 'gydo', $st['max'][$x] - $left) ?: $perk($x, 'gydo', $st['max'][$x] - $left);
        }
        $raw[$x] = min($st['max'][$x], $left);
        $st['hp'][$x] = max(0, $raw[$x]);
        $played = $st['picks'][$x];
        if ($life && count($blows[$x]) < 2) {
            unset($played['att2']);
        }
        $st['hist'][$x][] = $played;
    }
    $st['mem'] = $mem;
    $st['last'] = ['a' => $st['picks']['a'], 'b' => $st['picks']['b'], 'turn' => $turn, 'dmg' => $dmg, 'blow' => $blow, 'back' => $back, 'kind' => $kind, 'fx' => $fx, 'pet' => $aid,
                   'blows' => $blows, 'perk' => $perks];
    if (!$quiet) {
        foreach (['a' => 'b', 'b' => 'a'] as $x => $y) {
            foreach ($blows[$x] as $i => $b) {
                $log[] = ['s' => $x, 'k' => $b['k'], 'n' => $turn, 't' => gt_fight_line($S[$x]['name'], $S[$y]['name'], GT_ATTACKS[$b['att']], $b['k'], $turn + $i + ($x === 'b' ? 1 : 0), !$i && !empty($st['picks'][$x]['ki']), (!empty($b['saved']) ? 'save' : (empty($b['sh']) ? '' : 'sh')) . ($i ? '2' : '')),
                          'd' => $b['d'], 'hp' => [$st['hp'][$y], $st['max'][$y]], 'x' => $x]
                         + ($explain && !empty($b['parts']) ? ['parts'=>$b['parts']] : [])
                         + ($explain && !$i ? ['totals'=>[$beforeHp[$x], $st['hp'][$x], $beforeKi[$x], $st['ki'][$x]]] : []);
            }
            if ($back[$x]) {
                $log[] = ['s' => $y, 'k' => 'back', 'n' => $turn, 't' => t('{a} užblokavo ir iškart atsako!', ['a' => $S[$y]['name']]), 'd' => $back[$x], 'hp' => [$st['hp'][$x], $st['max'][$x]], 'x' => $y];
            }
        }
        foreach ($fx as $f) {
            $log[] = ['s' => $f['s'], 'k' => 'fx', 'n' => $turn, 't' => $S[$f['s']]['name'] . ': ' . t(GT_COMBOS[$f['f']][0]) . '!', 'f' => $f['f'], 'v' => $f['v']];
        }
        foreach ($aid as $f) {
            $log[] = ['s' => $f['s'], 'k' => 'pet', 'n' => $turn, 't' => t('{a}: gyvūnėlis padėjo.', ['a' => $S[$f['s']]['name']]) . ' ' . t(GT_PET_SAY[$f['k']][0], ['n' => $f['v']]), 'v' => $f['v']];
        }
        foreach ($perks as $f) {
            $log[] = ['s' => $f['s'], 'k' => 'perk', 'n' => $turn, 't' => gt_perk_line($S[$f['s']]['name'], $f['k'], $f['v']), 'v' => $f['v']];
        }
        $st['log'] = array_slice(array_merge($st['log'], $log), -60);
    }
    $st['picks'] = ['a' => null, 'b' => null];
    $st['turn']++;
    $st['deadline'] = time() + GT_TURN_SEC + GT_SHOW_SEC;
    // Taškų kovoje du nuliai yra lygiosios. Senose kovose lieka senoji baigtis.
    if ($life) {
        $raw = $st['hp'];
    }
    if ($raw['a'] <= 0 || $raw['b'] <= 0 || $st['turn'] > $R['turns']) {
        $w = $raw['a'] === $raw['b'] ? 0 : ($raw['a'] > $raw['b'] ? 1 : 2);
        $st['end'] = ['winner' => $w];
        if ($w) {   // laimėtojas visada lieka ant kojų
            $x = $w === 1 ? 'a' : 'b';
            $st['hp'][$x] = max(1, $st['hp'][$x]);
        }
        if (!$quiet) {
            $st['log'][] = ['s' => '', 'k' => 'end', 'n' => $turn, 't' => $w === 0 ? t('Lygiosios!') : t('Laimėjo') . ' ' . $S[$w === 1 ? 'a' : 'b']['name']];
        }
    }
    return $st;
}

/**
 * Kovos žurnalo sakinys, kaip combats: kas, kur ir kas nutiko. $n - kad sakiniai nesikartotų.
 * $how (v3): 'sh' - smūgis į skydu saugomą vietą (pasiekė, bet silpniau), '2' - antras smūgis kitu ginklu
 */
function gt_fight_line(string $a, string $b, string $zone, string $kind, int $n, bool $kiai, string $how = ''): string
{
    $say = [
        'hit'   => ['{a} smūgiuoja {z} ir pataiko.', '{a} kerta {z}. Tiksliai!', '{b} nespėja: {a} pataiko {z}.'],
        'crit'  => ['{a} sutelkia visą jėgą ir kerta {z}. Itin stipru!', 'Salė nutyla: {a} pataiko {z} iš visų jėgų!'],
        'block' => ['{a} smūgiuoja {z}, bet {b} ten jau laukia. Blokas!', '{b} ramiai užblokuoja smūgį {z}.', '{a} taiko {z}. {b} tai permatė!'],
        'miss'  => ['{a} kerta {z}, o {b} vikriai išsisuka.', '{b} žingteli į šoną, ir {a} perskrodžia orą.'],
    ][$kind];
    if ($kind === 'block' && strpos($how, 'sh') !== false) {
        $say = ['{b} skydas sugeria visą smūgį {z}.'];
    } elseif ($kind === 'block' && strpos($how, 'save') !== false) {
        $say = ['{b} apsauga sugeria smūgį {z}.'];
    }
    if (strpos($how, 'sh') !== false && ($kind === 'hit' || $kind === 'crit')) {
        $say = ['{a} smūgiuoja {z}, bet {b} pridengia skydu. Smūgis silpnesnis.', '{b} pakelia skydą: smūgis {z} pasiekia, bet silpnai.'];
    }
    return ($kiai ? t('Kiai!') . ' ' : '') . (strpos($how, '2') !== false ? t('Antru ginklu:') . ' ' : '') . t($say[$n % count($say)], ['a' => $a, 'b' => $b, 'z' => t(GT_AT[$zone])]);
}

/**
 * v3 partnerio (ar nespėjusio žaidėjo) pasirinkimas pagal jo rankas: kaip gt_fight_pick, tik du ginklai visada smogia į dvi skirtingas vietas,
 * o skydas visada saugo dar vieną vietą - „hard“ dažniau tą, kur paprastai puoli. Įpročiai skaičiuojami su abiem smūgiais ir skydu
 */
function gt_fight_pick3(array $st, string $side, string $lvl): array
{
    $o = $side === 'a' ? 'b' : 'a';
    $style = (string) ($st['sides'][$side]['gear']['style'] ?? 'bare');
    $zones = array_keys(GT_ZONES);
    $by = array_flip(GT_ATTACKS);   // vieta => smūgis
    $smart = ['easy' => 0, 'normal' => 30, 'hard' => 60][$lvl] ?? 0;
    $h = array_slice($st['hist'][$o], -4);
    $came = [];   // kur priešininkas puolė paskutiniais ėjimais
    foreach ($h as $p) {
        foreach ([$p['att'], $p['att2'] ?? ''] as $a) {
            if (isset(GT_ATTACKS[$a])) {
                $came[] = GT_ATTACKS[$a];
            }
        }
    }
    $blocks = gt_fight_blocks3($st['r']);
    $defs = array_keys($blocks);
    $def = $defs[random_int(0, 3)];
    if ($h && random_int(1, 100) <= $smart) {   // blokas, kuris būtų sulaikęs daugiausia paskutinių smūgių
        $best = [];
        foreach ($blocks as $d => $guarded) {
            $best[$d] = count(array_intersect($came, $guarded));
        }
        $top = array_keys($best, max($best), true);
        $def = $top[random_int(0, count($top) - 1)];
    }
    $free = $zones;
    if ($h && random_int(1, 100) <= $smart) {   // puola ten, kur paskutiniais ėjimais nesaugojo
        $shut = [];
        foreach (array_slice($h, -2) as $p) {
            $shut = array_merge($shut, $blocks[$p['def']], isset($p['def2']) ? [$p['def2']] : []);
        }
        $free = array_values(array_diff($zones, $shut)) ?: $zones;
    }
    $rest = array_values(array_diff($zones, $free));
    shuffle($free);
    shuffle($rest);
    $aim = array_merge($free, $rest);   // pirmiausia - laisvos vietos
    $pick = ['att' => $by[$aim[0]], 'def' => $def, 'ki' => $st['ki'][$side] >= $st['r']['kiai'] && random_int(1, 100) <= 60 ? 1 : 0];
    if ($style === 'dual') {
        $pick['att2'] = $by[$aim[1]];
    }
    if ($style === 'shield') {
        $out = array_values(array_diff($zones, $blocks[$def]));
        $pick['def2'] = $out[random_int(0, count($out) - 1)];
        $n = array_count_values(array_intersect($came, $out));
        if ($n && random_int(1, 100) <= $smart) {
            arsort($n);
            $pick['def2'] = (string) array_key_first($n);
        }
    }
    return $pick;
}

/** Partnerio (ar nespėjusio žaidėjo) pasirinkimas. „hard“ dažniau dengia ten, kur paprastai puoli, ir puola ten, kur nedengei. */
function gt_fight_pick(array $st, string $side, string $lvl): array
{
    if (($st['v'] ?? 1) >= 3) {
        return gt_fight_pick3($st, $side, $lvl);
    }
    $o = $side === 'a' ? 'b' : 'a';
    $atts = array_keys(GT_ATTACKS);
    $defs = array_keys(GT_BLOCKS);
    $pick = ['att' => $atts[random_int(0, 3)], 'def' => $defs[random_int(0, 3)], 'ki' => $st['ki'][$side] >= GT_KIAI && random_int(1, 100) <= 60 ? 1 : 0];
    $smart = ['easy' => 0, 'normal' => 30, 'hard' => 60][$lvl] ?? 0;
    $h = array_slice($st['hist'][$o], -4);
    if ($h && random_int(1, 100) <= $smart) {   // blokas, kuris būtų sulaikęs daugiausia paskutinių smūgių
        $best = [];
        foreach (GT_BLOCKS as $d => $zones) {
            $best[$d] = count(array_filter($h, function ($p) use ($zones) { return in_array(GT_ATTACKS[$p['att']], $zones, true); }));
        }
        $top = array_keys($best, max($best), true);
        $pick['def'] = $top[random_int(0, count($top) - 1)];
    }
    if ($h && random_int(1, 100) <= $smart) {
        $shut = [];
        foreach (array_slice($h, -2) as $p) {
            $shut = array_merge($shut, GT_BLOCKS[$p['def']]);
        }
        $free = array_values(array_filter($atts, function ($a) use ($shut) { return !in_array(GT_ATTACKS[$a], $shut, true); }));
        $pick['att'] = $free ? $free[random_int(0, count($free) - 1)] : $pick['att'];
    }
    return $pick;
}

// ---------- Dovanos, pradžia, rodymas ----------

/** Pradinis rinkinys (vieną kartą): penkios kortos - po vieną kiekvieno tipo ir skaičiaus - ir du daiktai */
function gt_start(array $hero): void
{
    $hid = (int) $hero['id'];
    if (q_value('SELECT 1 FROM game_items WHERE hero_id = ? AND item_key LIKE "c\_%" LIMIT 1', [$hid])) {
        return;
    }
    foreach (array_merge(gt_start_deck(), ['i_ginklas_ugnis', 'i_raistis_vejas']) as $k) {
        q('INSERT IGNORE INTO game_items (hero_id, item_key, source) VALUES (?, ?, "start")', [$hid, $k]);
    }
}

/** Penkios pradinės kortos, po vieną kiekvieno ženklo ir skaičiaus. */
function gt_start_deck(): array
{
    $deck = [];
    foreach (array_keys(GT_TYPES) as $j => $type) {
        $deck[] = 'c_' . $type . '_' . GT_CHARS[$j];   // skaičiai visi skirtingi
    }
    return $deck;
}

/** Kaladė: 5 kortos, kiekvienas tipas ir kiekvienas skaičius po kartą. Netinkama ar nepilna - pradinė. */
function gt_deck(array $hero): array
{
    $deck = array_values(array_filter((array) ($hero['equipped']['t_deck'] ?? []), 'is_string'));
    return gt_deck_ok($deck, gt_owned((int) $hero['id'])) ? $deck : gt_start_deck();
}

function gt_deck_ok(array $deck, array $owned): bool
{
    $cards = gt_cards();
    $types = $nums = [];
    foreach ($deck as $k) {
        if (!isset($cards[$k]) || empty($owned[$k])) {
            return false;
        }
        $types[$cards[$k]['type']] = $nums[$cards[$k]['num']] = 1;
    }
    return count($deck) === 5 && count($types) === 5 && count($nums) === 5;
}

/**
 * Dovana: pirmos penkios - visada nauja; toliau iš kiekvienų dešimties septynios naujos. Rūšis - pagal tai, už ką dovana.
 * Grąžina raktą: i_… daiktas, c_… korta, p_… gyvūnėlis. null - nebėra ko duoti (viskas surinkta po tris žvaigždutes).
 */
function gt_box_roll(array $hero, string $reason): ?string
{
    $hid = (int) $hero['id'];
    $owned = gt_owned($hid);
    $pets = q('SELECT species FROM game_pets WHERE hero_id = ?', [$hid])->fetchAll(PDO::FETCH_COLUMN);
    $kind = explode(':', $reason)[0];
    $opened = (int) q_value('SELECT COUNT(*) FROM game_boxes WHERE hero_id = ? AND opened_at IS NOT NULL AND reason NOT LIKE "ch:%"', [$hid]);
    $fresh = $opened < 5 || !in_array($opened % 10, [1, 4, 8], true);
    $petNew = array_values(array_diff(array_keys(GT_PETS), $pets));
    if (preg_match('/^lvl:(\d+)$/', $reason, $mm) && in_array((int) $mm[1], GT_PET_LEVELS, true) && $petNew) {
        return 'p_' . $petNew[random_int(0, count($petNew) - 1)];
    }
    $max = GT_STARS[2];
    $want = function (array $all) use ($owned, $max, &$fresh) {
        return array_values(array_filter($all, function ($k) use ($owned, $max, $fresh) { $q = $owned[$k] ?? 0; return $fresh ? $q === 0 : $q > 0 && $q < $max; }));
    };
    foreach ([$fresh, !$fresh] as $fresh) {   // jei tokių nebėra (viskas surinkta arba dar nėra kas kartojasi) - kitokia dovana
        // Pasikartojantis gyvūnėlis - atliekamas: jo reikia mainams (kitam vaikui tai gali būti kovotojo mėgstamiausias)
        $petTwin = $fresh ? [] : array_values(array_diff(array_intersect($pets, array_keys(GT_PETS)), gt_pet_spare($hid)));
        $pool = ['i' => $want(array_keys(gt_items())), 'p' => $fresh ? $petNew : $petTwin, 'c' => []];
        $cards = gt_cards();
        foreach ($want(array_keys($cards)) as $k) {
            $pool['c'] = array_merge($pool['c'], array_fill(0, [1 => 25, 2 => 16, 3 => 7, 4 => 2][$cards[$k]['r']], $k));   // 50 / 32 / 14 / 4
        }
        $w = array_combine(['i', 'p', 'c'], GT_BOX_MIX[$kind] ?? GT_BOX_MIX['lvl']);
        $w = array_filter($w, function ($v, $k) use ($pool) { return $v > 0 && $pool[$k]; }, ARRAY_FILTER_USE_BOTH);
        if (!$w) {
            continue;
        }
        $roll = random_int(1, array_sum($w));
        foreach ($w as $k => $v) {
            $roll -= $v;
            if ($roll <= 0) {
                $pick = $pool[$k][random_int(0, count($pool[$k]) - 1)];
                return $k === 'p' ? 'p_' . $pick : $pick;
            }
        }
    }
    return null;
}

/** Atidaryti dovaną ir įrašyti, kas joje */
function gt_box_open(array $hero, array $box): ?string
{
    $hid = (int) $hero['id'];
    $key = gt_box_roll($hero, (string) $box['reason']);
    // Dėžė užimama pirma: du paspaudimai iš dviejų langų - viena dovana
    if (!q('UPDATE game_boxes SET opened_at = NOW(), item_key = ? WHERE id = ? AND opened_at IS NULL', [$key ?? 'viskas', (int) $box['id']])->rowCount()) {
        return null;
    }
    if ($key === null) {
        return 'viskas';
    }
    if (strpos($key, 'p_') === 0) {
        gt_pet_give($hero, substr($key, 2), 'box');
    } else {
        q('INSERT INTO game_items (hero_id, item_key, qty, source) VALUES (?, ?, 1, "box") ON DUPLICATE KEY UPDATE qty = qty + 1', [$hid, $key]);
    }
    return $key;
}

function gt_pet_add(array $hero, string $species): void
{
    $hid = (int) $hero['id'];
    if (!isset(GT_PETS[$species]) || q_value('SELECT 1 FROM game_pets WHERE hero_id = ? AND species = ?', [$hid, $species])) {
        return;
    }
    q('INSERT INTO game_pets (hero_id, species, name, fed_at) VALUES (?, ?, ?, NOW())', [$hid, $species, t(GAME_PETS[$species][0])]);
    q('UPDATE game_heroes SET pet_id = ? WHERE id = ? AND pet_id IS NULL', [(int) db()->lastInsertId(), $hid]);
}

/** Atliekami gyvūnėliai (game_items raktas p_<rūšis>) - rūšių sąrašas */
function gt_pet_spare(int $heroId): array
{
    return array_map(function ($k) { return substr((string) $k, 2); }, q('SELECT item_key FROM game_items WHERE hero_id = ? AND item_key LIKE "p\_%" AND qty > 0', [$heroId])->fetchAll(PDO::FETCH_COLUMN));
}

/** Gyvūnėlis iš dovanos ar mainų: naujas - apsigyvena, antras toks pat - lieka atliekamas mainams */
function gt_pet_give(array $hero, string $species, string $source): void
{
    if (!isset(GT_PETS[$species])) {
        return;
    }
    if (q_value('SELECT 1 FROM game_pets WHERE hero_id = ? AND species = ?', [(int) $hero['id'], $species])) {
        q('INSERT INTO game_items (hero_id, item_key, qty, source) VALUES (?, ?, 1, ?) ON DUPLICATE KEY UPDATE qty = qty + 1', [(int) $hero['id'], 'p_' . $species, $source]);
        return;
    }
    gt_pet_add($hero, $species);
}

/** Kiek šią savaitę baigta žaidimų (kova, keturi, kortos) - prieš draugą ar partnerį, laimėta ar ne */
function gt_week_games(int $heroId): int
{
    return (int) q_value('SELECT COUNT(*) FROM game_matches WHERE status = "done" AND game IN ("kova", "keturi", "kortos") AND YEARWEEK(updated_at, 3) = YEARWEEK(CURDATE(), 3)
                           AND ((a_hero = ? AND COALESCE(state, "") NOT LIKE ?) OR (b_hero = ? AND COALESCE(state, "") NOT LIKE ?))',   // pats pasidavęs žaidimo nebaigė
                          [$heroId, '%"forfeit":"a"%', $heroId, '%"forfeit":"b"%']) + game_mini_week($heroId);   // visi trys būsenų žaidimai kartu - dar vienas
}

function gt_week_box(array $hero): void
{
    if (gt_week_games((int) $hero['id']) >= GT_WEEK_GAMES) {
        q('INSERT IGNORE INTO game_boxes (hero_id, reason, title) VALUES (?, ?, ?)', [(int) $hero['id'], 'wk:' . (int) q_value('SELECT YEARWEEK(CURDATE(), 3)'), t('Savaitės dovana')]);
    }
}

/** Lyderiai: šio mėnesio aktyvumo taškai (XP). Pirmi trys, aš ir po du šalia manęs. Vienodai taškų - ta pati vieta. */
function gt_leaders(array $hero): array
{
    $rows = q_all('SELECT h.*, SUM(pa.points) AS pts FROM game_heroes h JOIN members m ON m.id = h.member_id AND m.status = "active" JOIN point_awards pa ON pa.member_id = h.member_id
                    WHERE pa.awarded_on >= DATE_FORMAT(CURDATE(), "%Y-%m-01") AND pa.awarded_on <= CURDATE() GROUP BY h.id HAVING pts > 0 ORDER BY pts DESC, h.id');
    $out = [];
    $mine = null;
    $pos = 0;
    $prev = null;
    foreach ($rows as $i => $r) {
        if ((int) $r['pts'] !== $prev) {
            $pos = $i + 1;
            $prev = (int) $r['pts'];
        }
        $h = game_hero_decode($r);
        $me = (int) $h['id'] === (int) $hero['id'];
        $mine = $me ? $i : $mine;
        $out[] = ['pos' => $pos, 'id' => (int) $h['id'], 'name' => game_public_name($h), 'species' => $h['species'], 'belt' => 0, 'pts' => $prev, 'me' => $me];
    }
    $keep = array_filter($out, function ($i) use ($mine) { return $i < 3 || ($mine !== null && abs($i - $mine) <= 2); }, ARRAY_FILTER_USE_KEY);
    foreach ($keep as &$k) {
        $k['belt'] = game_belt(game_hero_row($k['id']));
    }
    unset($k);
    return array_values($keep);
}

/** Kas apsirengta, kaladė, pokalbiai su mokymu - rašoma į tuos pačius JSON laukus, senų raktų neliečiant */
function gt_save(array $hero, array $in): array
{
    $hid = (int) $hero['id'];
    $owned = gt_owned($hid);
    $eq = $hero['equipped'];
    $home = $hero['home'];
    $dressed = false;
    if (isset($in['wear']) && isset(gt_items()[$in['wear']]) && !empty($owned[$in['wear']])) {
        $slot = gt_items()[$in['wear']]['slot'];
        if (($eq['t_' . $slot] ?? '') === $in['wear']) {
            unset($eq['t_' . $slot]);
        } else {
            $eq = gt_gear_put($eq, gt_gear_owned($hid), array_search($slot, GT_SQUARE_SLOT, true), $in['wear']) ?? $eq;   // tas pats langelis: pradinis daiktas nusiimamas
        }
        $dressed = true;
    }
    if (isset($in['gear']) && is_array($in['gear'])) {   // aprangos langelis: {sq, k} - k tuščias = nusiimti
        $have = gt_gear_owned($hid);
        $put = is_string($in['gear']['hands'] ?? null)
            ? gt_start_hands($eq, $have, $in['gear']['hands'])
            : gt_gear_put($eq, $have, (string) ($in['gear']['sq'] ?? ''), (string) ($in['gear']['k'] ?? ''));
        if ($put !== null) {
            $eq = $put;
            $dressed = true;
        }
    }
    if ($dressed) {
        $combo = gt_kit(['id' => $hid, 'equipped' => $eq])['combo'];
        if ($combo !== '' && !in_array($combo, (array) ($home['scroll'] ?? []), true)) {
            $home['scroll'][] = $combo;   // atrastas slaptas derinys
        }
    }
    // Stovo korta tik papuošia dojo. Kaladė, kopijos ir mainai nepriklauso nuo jos.
    if (isset($in['featured']) && is_string($in['featured']) && game_spirits()) {
        $pin = $in['featured'];
        if ($pin === '') {
            $home['featured'] = '';   // explicit opt-out survives reload
        } elseif (isset(gt_cards()[$pin]) && !empty($owned[$pin])) {
            $home['featured'] = $pin;
        }
    }
    if (isset($in['deck']) && is_array($in['deck']) && gt_deck_ok($d = array_values(array_filter($in['deck'], 'is_string')), $owned)) {
        $eq['t_deck'] = $d;
    }
    if (isset($in['tut']) && in_array($in['tut'], ['dojo', 'kova', 'keturi', 'kortos', 'kortos2', 'mainai', 'busenos', 'treniruote', 'meditacija', 'miegas'], true)) {
        $home['tut'] = array_values(array_unique(array_merge((array) ($home['tut'] ?? []), [$in['tut']])));
    } elseif (array_key_exists('tut', $in) && $in['tut'] === null) {
        unset($home['tut']);   // mokymas iš naujo
    }
    if (isset($in['start']) && in_array($in['start'], GAME_INK_START, true) && empty($home['start']) && !isset(GAME_INK[$hero['species']])) {   // pirmas kovotojas - renkasi pats
        $home['start'] = $in['start'];
        $home['startVersion'] = 3;   // naujas trijų pasirinkimas, atskirtas nuo ankstesnių devynių
        q('UPDATE game_heroes SET species = ? WHERE id = ?', [$in['start'], $hid]);
    }
    if (isset($in['buddy']) && isset(GT_PETS[$in['buddy']])) {
        $sp = (string) $in['buddy'];
        $any = (int) q_value('SELECT COUNT(*) FROM game_pets WHERE hero_id = ?', [$hid]);
        if (!$any && in_array($sp, GT_PET_START, true)) {
            gt_pet_add($hero, $sp);   // pirmas draugas - renkasi pats
        }
        $pid = (int) q_value('SELECT id FROM game_pets WHERE hero_id = ? AND species = ?', [$hid, $sp]);
        if ($pid) {
            q('UPDATE game_heroes SET pet_id = ? WHERE id = ?', [$pid, $hid]);
        }
    }
    q('UPDATE game_heroes SET equipped = ?, home = ?, updated_at = NOW() WHERE id = ?', [json_encode($eq), json_encode($home), $hid]);
    return game_hero_row($hid);
}

/** Kurioje vietoje kovotojas stovi: jo paskyros tema, vaiko - šeimos paskyros; kai nepasirinkta - svetainės tema */
function gt_place(?array $hero): string
{
    if (game_spirits()) {
        // Jau vykusios kovos be išsaugoto abiejų pusių vaizdo.
        $room = $hero['home']['spiritRoom'] ?? '';
        return is_string($room) ? spirit_theme($room) : 'sakura';
    }
    $t = '';
    if ($hero && !empty($hero['account_id'])) {
        $t = (string) q_value('SELECT theme FROM accounts WHERE id = ?', [(int) $hero['account_id']]);
    }
    if ($hero && !isset(THEMES[$t]) && !empty($hero['member_id'])) {
        $t = (string) q_value('SELECT a.theme FROM account_members am JOIN accounts a ON a.id = am.account_id WHERE am.member_id = ? AND a.theme IS NOT NULL ORDER BY a.id LIMIT 1', [(int) $hero['member_id']]);
    }
    // v2.32: tik dvi žaidėjų vietos (app/themes.php place_theme) - suvenyras tos, kuri iš tikrųjų rodoma; išsaugota tema nekeičiama
    return place_theme(isset(THEMES[$t]) ? $t : site_theme());
}

/** Baigtas žaidimas: iš vietos, kurioje stovėta, lieka prisiminimas (vieną kartą) */
function gt_souvenir(int $hid, ?string $room = null): void
{
    $h = game_hero_row($hid);
    $p = $room ?? ($h ? gt_place($h) : '');
    if ($p !== '' && game_spirits()) {
        $p = spirit_theme($p);
    }
    $got = (array) ($h['home']['vietos'] ?? []);
    if ($h && (game_spirits() ? isset(SPIRIT_ROOMS[$p]) : isset(GT_PLACES[$p])) && !in_array($p, $got, true)) {
        q('UPDATE game_heroes SET home = ? WHERE id = ?', [json_encode(['vietos' => array_merge($got, [$p])] + (array) $h['home'], JSON_UNESCAPED_UNICODE), $hid]);
    }
}

/** Viskas, ko reikia langui: kolekcijos, kas apsirengta, galia, kaladė, savaitė, lyderiai */
function gt_view(array $hero): array
{
    $hid = (int) $hero['id'];
    $kit = gt_kit($hero);
    $pts = $kit['pts'];
    $on = [];
    foreach (array_keys(GT_SLOTS) as $slot) {
        $on[$slot] = (string) ($hero['equipped']['t_' . $slot] ?? '');
    }
    $have = gt_gear_owned($hid);
    $gear = gt_gear($hero, $have);
    $life = game_spirits();
    if ($life) {
        $gear = gt_life_gear($gear, $kit);
    }
    $owned = gt_owned($hid);
    $pin = (string) ($hero['home']['featured'] ?? ($life ? gt_start_deck()[0] : ''));
    return ['featured' => isset(gt_cards()[$pin]) && !empty($owned[$pin]) ? $pin : '', 'owned' => ($owned + array_intersect_key($have, GT_KIT)) ?: new stdClass(), 'on' => $on, 'pts' => $pts, 'combo' => $kit['combo'], 'scroll' => array_values((array) ($hero['home']['scroll'] ?? [])), 'pow' => $life ? gt_life_power($pts, $gear) : gt_gear_pow(gt_power($pts), $gear), 'deck' => gt_deck($hero),
            'gear' => $gear,
            'week' => [min(GT_WEEK_GAMES, gt_week_games($hid)), GT_WEEK_GAMES], 'leaders' => gt_leaders($hero), 'tut' => array_values((array) ($hero['home']['tut'] ?? [])),
            'nextGifts' => array_map(function ($g) { return [$g[0], $g[1]]; }, game_next_gifts(game_level($hero))),
            'state' => game_state_view($hero), 'fav' => GT_FAVORITE[game_ink_shown((string) $hero['species'])] ?? '', 'petSpare' => gt_pet_spare($hid), 'places' => array_values(array_intersect((array) ($hero['home']['vietos'] ?? []), array_keys(game_spirits() ? SPIRIT_ROOMS : GT_PLACES)))];
}

/** Katalogas naršyklei: tipai, daiktai, kortos, taisyklės (išversta) */
function gt_catalog(bool $lifeMatch = false): array
{
    $types = [];
    foreach (GT_TYPES as $k => $x) {
        $types[$k] = ['n' => t($x[0]), 'c' => $x[1], 'say' => t($x[2]), 'acc' => t($x[3]), 'per' => GT_PER_POINT[$k], 'beats' => GT_BEATS[$k], 'rule' => t(GT_CARD_RULES[$k])];
    }
    $items = [];
    foreach (gt_items() as $k => $it) {
        $items[$k] = [$it['slot'], $it['type'], t($it['n'])];
    }
    $cards = [];
    foreach (gt_cards() as $k => $c) {
        $cards[$k] = [t($c['n']), $c['type'], $c['num'], $c['r'], $c['img']];
    }
    $life = null;
    if (game_spirits() || $lifeMatch) {
        $life = GT_LIFE + ['rules' => gt_life_rules(), 'styles' => [], 'kit' => []];
        foreach (GT_LIFE_STYLE as $key => $line) {
            $life['styles'][$key] = t($line, ['n' => GT_LIFE[$key] ?? 1]);
        }
        foreach (GT_KIT as $key => $ignore) {
            $life['kit'][$key] = gt_life_effect($key);
        }
    }
    $combos = GT_COMBOS;
    if ($life) {
        $life['previous'] = array_map(static function ($f) { return t($f[1]); }, $combos);
        foreach (array_keys($combos) as $key) {
            $combos[$key][1] = GT_LIFE_COMBO[$key];
            $combos[$key][2] = $life['rules']['combo'][$key];
        }
    }
    return ['life' => $life, 'types' => $types, 'slots' => array_map('t', GT_SLOTS), 'items' => $items, 'att' => GT_ATTACK_NAMES, 'sec' => ['kova' => GT_TURN_SEC, 'keturi' => GT_TABLE_SEC, 'kortos' => GT_TABLE_SEC], 'fly' => GT_PET_FLY, 'fav' => GT_FAVORITE,
            'combos' => array_map(function ($f) { return [t($f[0]), t($f[1]), $f[2]]; }, $combos), 'rar' => [1 => t('Paprasta korta'), t('Reta korta'), t('Ypatinga korta'), t('Legendinė korta')], 'cards' => $cards, 'stars' => GT_STARS, 'pets' => GT_PETS, 'petStart' => GT_PET_START, 'book' => array_replace(GT_BOOK, ['places' => count(places_v225()) ?: GT_BOOK['places']]), 'charStart' => GAME_INK_START,
            'places' => array_combine(array_keys(GT_PLACES), array_map(function ($k, $n) { return [t(THEMES[$k][1]), t($n)]; }, array_keys(GT_PLACES), GT_PLACES)),
            'petDo' => array_map(function ($c) { return [t($c[0]), t($c[1])]; }, GT_POWERS), 'petAid' => GT_PET_AID, 'petV' => GT_PET_V, 'petSay' => array_map(function ($c) { return [t($c[0]), t($c[1])]; }, GT_PET_SAY), 'img' => url('img/zaidimas/daiktai/'),
            'gear' => gt_gear_catalog() + ['k' => ['one' => GT_ONE_K, 'dual' => GT_DUAL_K, 'staff' => GT_STAFF_K, 'shield' => GT_SHIELD_K]]];
}
