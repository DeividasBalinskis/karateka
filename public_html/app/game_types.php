<?php
// Dojo sistema „5 tipai“ (2026-12-15): trys kolekcijos - trys žaidimai, ir kiekvienos galia veikia kitaip:
//   daiktai      → Karate kova        (viena savybė - viena spalva: jėga, atsakas, gyvybės, vikrumas, taiklumas),
//   gyvūnėliai   → „Keturi iš eilės“  (vienas veiksmas per partiją),
//   kortos       → Kortų dvikova      (taisyklė, kuri suveikia tik esant sąlygai).
// Tipai visur tie patys. Retumas keičia tik išvaizdą, stiprumą - žvaigždutės (vienodi daiktai susideda patys).
// Veikia, kai piešimo stilius - tušas (game_style). Senieji daiktai, ginklai ir pikselių sistema lieka duomenyse ir grįžta perjungus stilių.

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
// Abu slapta renkasi vieną smūgį (4 vietos) ir vieną bloką (dvi gretimos vietos). Blokas sulaiko viską; jei ne - dar gali pavykti išsisukti;
// jei ne - pataikyta, o kartais ir itin stipriai. Daiktai keičia tik šansus, jėgą ir gyvybes. Skaičiai suderinti tools/zaidimo-balansas.php:
// visi rinkiniai prieš visus laimi 45-55 %.
const GT_ZONES = ['galva' => 'Galva', 'krutine' => 'Krūtinė', 'pilvas' => 'Pilvas', 'kojos' => 'Kojos'];   // eilė svarbi: blokas dengia gretimas
const GT_AT = ['galva' => 'į galvą', 'krutine' => 'į krūtinę', 'pilvas' => 'į pilvą', 'kojos' => 'į kojas'];
const GT_ATTACKS = ['kizami' => 'galva', 'gyaku' => 'krutine', 'maegeri' => 'pilvas', 'barai' => 'kojos'];   // smūgio raktas => kur
const GT_ATTACK_NAMES = ['kizami' => 'Mawashi geri', 'gyaku' => 'Gyaku zuki', 'maegeri' => 'Yoko geri', 'barai' => 'Ashi barai'];   // ką daro kovotojas (raktai - seni, kad tiktų vykstančios kovos)
const GT_BLOCKS = ['galva' => ['galva', 'krutine'], 'krutine' => ['krutine', 'pilvas'], 'pilvas' => ['pilvas', 'kojos'], 'kojos' => ['kojos', 'galva']];
const GT_HP = 100;
const GT_HIT = [20, 26];
const GT_TURNS = 15;               // jei per tiek ėjimų niekas nelaimėjo - laimi tas, kam liko daugiau gyvybių
const GT_CRIT = 1.5;               // itin stiprus smūgis ir Kiai
const GT_COUNTER = 12;             // atsakomasis smūgis po teisingo bloko
const GT_KIAI = 3;                 // tiek susikaupimo taškų (pataikei ar užblokavai) reikia vienam Kiai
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
                     'kangaroo' => 'bunny', 'hedgehog' => 'squirrel'];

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
const GT_BOOK = ['chars' => 30, 'pets' => 20, 'items' => 20, 'cards' => 100, 'places' => 13];   // kovotojai - po 10 kiekvieno piešinio, gyvūnėliai - po 4 kiekvieno tipo, daiktai - 4 vietos × 5 ženklai, kortos - 5 × 20, vietos - svetainės temos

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
    $wear = [];
    foreach (array_keys(GT_SLOTS) as $i => $slot) {
        $k = (string) ($hero['equipped']['t_' . $slot] ?? '');
        $it = gt_items()[$k] ?? null;
        $stars = $it && $it['slot'] === $slot ? gt_stars($owned[$k] ?? 0) : 0;
        if ($stars || $loan) {
            $wear[$slot] = [$stars ? $it['type'] : $types[$i], $loan ? 3 : $stars];
        }
    }
    return gt_kit_of($wear);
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
    return ['pts' => $pts, 'combo' => isset(GT_COMBOS[$combo]) ? $combo : '', 'on' => $on];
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
    return $more + ['pts' => $kit['pts'], 'combo' => $kit['combo'], 'on' => $kit['on'], 'pow' => gt_power($kit['pts'])];
}

function gt_fight_side(array $hero, bool $loan): array
{
    $buddy = $hero['pet_id'] ? (string) q_value('SELECT species FROM game_pets WHERE id = ?', [(int) $hero['pet_id']]) : '';   // kovoje nepadeda - tik stovi šalia
    return gt_side(gt_kit($hero, $loan), ['hero' => (int) $hero['id'], 'name' => game_public_name($hero), 'level' => game_level($hero), 'buddy' => isset(GT_PETS[$buddy]) ? $buddy : '',
        'art' => ['species' => $hero['species'], 'belt' => game_belt($hero), 'name' => $hero['name']]]);
}

/** Treniruočių partneris: lengvas - be daiktų ir silpnesnis; vidutinis - du daiktai; sunkus - slaptas derinys (kaskart kitas) ir moka įspėti tavo įpročius */
function gt_fight_bot(string $lvl): array
{
    $types = array_keys(GT_TYPES);
    shuffle($types);
    $wear = ['easy' => [], 'normal' => ['ginklas' => [$types[0], 1], 'raistis' => [$types[1], 1]],
             'hard' => ['ginklas' => [$types[0], 3], 'raistis' => [$types[0], 2], 'kimono' => [$types[1], 3], 'amuletas' => [$types[1], 2]]][$lvl];
    $art = gt_bot_art($lvl);
    $s = gt_side(gt_kit_of($wear), ['hero' => 0, 'bot' => $lvl, 'name' => $art['name'], 'level' => 0, 'buddy' => ['easy' => 'owlet', 'normal' => 'puppy', 'hard' => 'dragonling'][$lvl], 'art' => $art]);
    $s['pow']['hp'] -= $lvl === 'easy' ? 20 : 0;
    return $s;
}

/** Treniruočių partnerio kovotojas (visuose žaidimuose tas pats) */
function gt_bot_art(string $lvl): array
{
    $n = ['easy' => t('Senpai Bambukas'), 'normal' => t('Sensei Makivara'), 'hard' => t('Meistras Drakonas')];
    return ['species' => ['easy' => 'turtle', 'normal' => 'icepanda', 'hard' => 'gdragon'][$lvl], 'belt' => ['easy' => 3, 'normal' => 7, 'hard' => 12][$lvl], 'name' => $n[$lvl]];
}

function gt_fight_state(array $a, array $b): array
{
    return ['v' => 2, 'mode' => 'fair', 'turn' => 1, 'sides' => ['a' => $a, 'b' => $b], 'hp' => ['a' => $a['pow']['hp'], 'b' => $b['pow']['hp']],
            'max' => ['a' => $a['pow']['hp'], 'b' => $b['pow']['hp']], 'picks' => ['a' => null, 'b' => null], 'cards' => ['a' => [], 'b' => []], 'ki' => ['a' => 0, 'b' => 0],
            'mem' => ['a' => [], 'b' => []], 'hist' => ['a' => [], 'b' => []], 'log' => [], 'last' => null, 'reactions' => [],
            'deadline' => time() + GT_TURN_SEC, 'end' => null];
}

/** Žaidėjo pasirinkimas iš naršyklės: smūgis, blokas, ar Kiai. null - netinkamas */
function gt_fight_choice(array $st, string $side, array $p): ?array
{
    $att = (string) ($p['att'] ?? '');
    $def = (string) ($p['def'] ?? '');
    return isset(GT_ATTACKS[$att], GT_BLOCKS[$def]) ? ['att' => $att, 'def' => $def, 'ki' => !empty($p['ki']) && $st['ki'][$side] >= GT_KIAI ? 1 : 0] : null;
}

/**
 * Ėjimas: abu smūgiai vienu metu. Kiekvienam - blokas? išsisuko? itin stiprus? Tada slapti deriniai ('fx' - kas suveikė, kad vaikas matytų, kodėl).
 * $quiet - be tekstų (balanso skaičiavimui).
 */
function gt_fight_resolve(array $st, bool $quiet = false): array
{
    $log = $fx = $kind = $blow = [];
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
    foreach (['a', 'b'] as $x) {
        $left = $st['hp'][$x] - $dmg[$x] - $back[$x];
        if ($left < GT_HP * .25 && ($v = $once($x, 'zeme+vanduo'))) {
            $left += $v;
            $note($x, 'zeme+vanduo', $v);
        }
        $raw[$x] = min($st['max'][$x], $left);
        $st['hp'][$x] = max(0, $raw[$x]);
        $st['hist'][$x][] = $st['picks'][$x];
    }
    $st['mem'] = $mem;
    $st['last'] = ['a' => $st['picks']['a'], 'b' => $st['picks']['b'], 'turn' => $turn, 'dmg' => $dmg, 'blow' => $blow, 'back' => $back, 'kind' => $kind, 'fx' => $fx];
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

/** Kovos žurnalo sakinys, kaip combats: kas, kur ir kas nutiko. $n - kad sakiniai nesikartotų. */
function gt_fight_line(string $a, string $b, string $zone, string $kind, int $n, bool $kiai): string
{
    $say = [
        'hit'   => ['{a} smūgiuoja {z} ir pataiko.', '{a} kerta {z}. Tiksliai!', '{b} nespėja: {a} pataiko {z}.'],
        'crit'  => ['{a} sutelkia visą jėgą ir kerta {z}. Itin stipru!', 'Salė nutyla: {a} pataiko {z} iš visų jėgų!'],
        'block' => ['{a} smūgiuoja {z}, bet {b} ten jau laukia. Blokas!', '{b} ramiai užblokuoja smūgį {z}.', '{a} taiko {z}. {b} tai permatė!'],
        'miss'  => ['{a} kerta {z}, o {b} vikriai išsisuka.', '{b} žingteli į šoną, ir {a} perskrodžia orą.'],
    ][$kind];
    return ($kiai ? t('Kiai!') . ' ' : '') . t($say[$n % count($say)], ['a' => $a, 'b' => $b, 'z' => t(GT_AT[$zone])]);
}

/** Partnerio (ar nespėjusio žaidėjo) pasirinkimas. „hard“ dažniau dengia ten, kur paprastai puoli, ir puola ten, kur nedengei. */
function gt_fight_pick(array $st, string $side, string $lvl): array
{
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

/** Penkios paprastos kortos: ugnis 1, žemė 2, vanduo 3, vėjas 4, žaibas 5 - bet kurios paprasto retumo */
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
    if (!q('UPDATE game_boxes SET opened_at = NOW(), item_key = ? WHERE id = ? AND opened_at IS NULL', [$key ?? 'viskas', (int) $box['id']])->rowCount() || $key === null) {
        return $key === null ? 'viskas' : null;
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
    if (isset($in['wear']) && isset(gt_items()[$in['wear']]) && !empty($owned[$in['wear']])) {
        $slot = gt_items()[$in['wear']]['slot'];
        if (($eq['t_' . $slot] ?? '') === $in['wear']) {
            unset($eq['t_' . $slot]);
        } else {
            $eq['t_' . $slot] = $in['wear'];
        }
        $combo = gt_kit(['id' => $hid, 'equipped' => $eq])['combo'];
        if ($combo !== '' && !in_array($combo, (array) ($home['scroll'] ?? []), true)) {
            $home['scroll'][] = $combo;   // atrastas slaptas derinys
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
    $t = '';
    if ($hero && !empty($hero['account_id'])) {
        $t = (string) q_value('SELECT theme FROM accounts WHERE id = ?', [(int) $hero['account_id']]);
    }
    if ($hero && !isset(THEMES[$t]) && !empty($hero['member_id'])) {
        $t = (string) q_value('SELECT a.theme FROM account_members am JOIN accounts a ON a.id = am.account_id WHERE am.member_id = ? AND a.theme IS NOT NULL ORDER BY a.id LIMIT 1', [(int) $hero['member_id']]);
    }
    return isset(THEMES[$t]) ? $t : site_theme();
}

/** Baigtas žaidimas: iš vietos, kurioje stovėta, lieka prisiminimas (vieną kartą) */
function gt_souvenir(int $hid): void
{
    $h = game_hero_row($hid);
    $p = $h ? gt_place($h) : '';
    $got = (array) ($h['home']['vietos'] ?? []);
    if ($h && isset(GT_PLACES[$p]) && !in_array($p, $got, true)) {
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
    return ['owned' => gt_owned($hid) ?: new stdClass(), 'on' => $on, 'pts' => $pts, 'combo' => $kit['combo'], 'scroll' => array_values((array) ($hero['home']['scroll'] ?? [])), 'pow' => gt_power($pts), 'deck' => gt_deck($hero),
            'week' => [min(GT_WEEK_GAMES, gt_week_games($hid)), GT_WEEK_GAMES], 'leaders' => gt_leaders($hero), 'tut' => array_values((array) ($hero['home']['tut'] ?? [])),
            'nextGifts' => array_map(function ($g) { return [$g[0], $g[1]]; }, game_next_gifts(game_level($hero))),
            'state' => game_state_view($hero), 'fav' => GT_FAVORITE[$hero['species']] ?? '', 'petSpare' => gt_pet_spare($hid), 'places' => array_values(array_intersect((array) ($hero['home']['vietos'] ?? []), array_keys(GT_PLACES)))];
}

/** Katalogas naršyklei: tipai, daiktai, kortos, taisyklės (išversta) */
function gt_catalog(): array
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
    return ['types' => $types, 'slots' => array_map('t', GT_SLOTS), 'items' => $items, 'att' => GT_ATTACK_NAMES, 'sec' => ['kova' => GT_TURN_SEC, 'keturi' => GT_TABLE_SEC, 'kortos' => GT_TABLE_SEC], 'fly' => GT_PET_FLY, 'fav' => GT_FAVORITE,
            'combos' => array_map(function ($f) { return [t($f[0]), t($f[1]), $f[2]]; }, GT_COMBOS), 'rar' => [1 => t('Paprasta korta'), t('Reta korta'), t('Ypatinga korta'), t('Legendinė korta')], 'cards' => $cards, 'stars' => GT_STARS, 'pets' => GT_PETS, 'petStart' => GT_PET_START, 'book' => GT_BOOK, 'charStart' => GAME_INK_START,
            'places' => array_combine(array_keys(GT_PLACES), array_map(function ($k, $n) { return [t(THEMES[$k][1]), t($n)]; }, array_keys(GT_PLACES), GT_PLACES)),
            'petDo' => array_map(function ($c) { return [t($c[0]), t($c[1])]; }, GT_POWERS), 'img' => url('img/zaidimas/daiktai/')];
}
