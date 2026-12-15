<?php
// config.example.php - šablonas. Nukopijuokite į config.php ir įrašykite tikrus duomenis.
// config.php yra .gitignore sąraše ir niekada nekeliamas į Git.

return [
    'env'         => 'test',                       // local | test | live
    'site_url'    => 'https://test.karateka.lt',   // be "/" gale
    'base_path'   => '',                           // jei svetainė ne domeno šaknyje, pvz. '/test'
    'force_https' => true,
    'notify_email'=> 'info@karateka.lt',
    'setup_key'   => 'CHANGE_ME_LONG_RANDOM',      // ištrinkite/pakeiskite sukūrę pirmą administratorių
    'links_key'   => '',                           // C3: slaptų nuorodų kopijų raktas (ilgas atsitiktinis); tuščias - iš DB nustatymų.
                                                   // Pakeitus, nuorodos veikia toliau, bet nukopijuoti jas galima tik po „↻ Nauja nuoroda“
    'retention'   => ['unfinished_days' => 30],    // nebaigtos registracijos ištrinamos po N dienų
    'ranking'     => ['scope' => 'category'],     // reitingas: category (vaikai/jaunimas/suaugę) | group | club

    // Automatinis Denio tekstų vertimas į EN / RU (nemokamai): DeepL API Free raktas (baigiasi ":fx").
    // Susikurti: deepl.com → API → „DeepL API Free“ (500 000 simbolių per mėn. nemokamai) → API Keys. Tuščia - vertimai tik ranka.
    'translate' => ['key' => ''],

    // Federacijos (LTKF) svetainė - nuoroda apačioje ir prie LTKF logotipo. Tuščia: test svetainėje - juodraštis /ltkf/, oficialioje - be nuorodos.
    'ltkf_url' => '',
    // LTKF oficialioje svetainėje rodoma tik tada, kai duomenys tikri: 'ltkf_draft' => false (nuima juostą „Juodraštis“ ir žymes „Pavyzdys“).
    // 'ltkf_draft' => false,

    // Visi svetainės laiškai (ir „2 treniruotės nemokamai“ forma - ji siunčia adresu notify_email).
    // secure: ssl (465 prievadas) arba tls (587, STARTTLS). Be šifravimo laiškai siunčiami tik į Mailpit šiame kompiuteryje.
    'mail' => [
        'host'      => 'smtp.example.com',
        'port'      => 465,
        'secure'    => 'ssl',
        'user'      => 'info@karateka.lt',
        'pass'      => 'CHANGE_ME',
        'from'      => 'info@karateka.lt',
        'from_name' => 'Karateka',
    ],
    // SMS (tik adminui: Treneriams -> SMS). provider: log - bandomasis režimas (niekas nesiunčiama), twilio - tikras siuntimas
    'sms' => [
        'provider'     => 'log',
        'from'         => 'Karateka',   // siuntėjo vardas (iki 11 raidžių) arba numeris
        'price_eur'    => 0.05,         // vienos SMS dalies kaina - kainai skaičiuoti
        'twilio_sid'   => '',
        'twilio_token' => '',
    ],
    // Varžybų sistema (varzybos.karateka.lt ar ltkf.lt). Be šio bloko serveryje varžybų mygtukai nerodomi.
    // 'key' - tas pats raktas kaip varžybų sistemos config.php -> api_keys -> karateka.
    // 'varzybos' => [
    //     'url'       => 'https://varzybos.karateka.lt',
    //     'key'       => 'ILGAS-ATSITIKTINIS-RAKTAS',
    //     'club_name' => 'Karate Ateitis',
    //     'club_city' => 'Vilnius',
    // ],
    'db' => [
        'host' => 'localhost',
        'name' => 'database_name',
        'user' => 'database_user',
        'pass' => 'CHANGE_ME',
    ],
];
