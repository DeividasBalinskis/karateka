<?php
// LTKF svetainės nustatymai. Adresai ir juodraščio žymė - inc/adresai.php (reikšmės iš klubo svetainės config.php).
// Slaptažodžių čia nėra: serveryje raktus laikykite faile
// inc/nustatymai.local.php (jis neįkeliamas į GitHub), pvz.:
//   <?php return ['varzybos' => ['url' => 'https://varzybos.ltkf.lt', 'public_url' => 'https://varzybos.ltkf.lt', 'key' => '...']];

require_once __DIR__ . '/adresai.php';
$vietoje = (ltkf_config()['env'] ?? 'live') === 'local';   // kompiuteryje (Docker)

$n = [
    'pavadinimas' => 'Lietuvos tradicinio karate federacija',
    'trumpas'     => 'LTKF',
    'el_pastas'   => 'info@ltkf.lt',      // [patikslinti]
    'telefonas'   => '[telefonas]',
    'demo'        => ltkf_juodrastis(),   // juosta „Juodraštis“ ir žymės „Pavyzdys“; išjungiama klubo config.php: 'ltkf_draft' => false

    // Varžybų sistema. Kompiuteryje (Docker) jungiamasi prie lokalios varžybų sistemos, jei ji paleista.
    // Nepaleista - kalendorius ir rezultatai rodo pavyzdinius duomenis, svetainė veikia toliau.
    // Serveryje - tuščia (varžybos imamos iš Budo toje pačioje duomenų bazėje), nebent įrašyta nustatymai.local.php.
    'varzybos' => [
        'url'        => $vietoje ? 'http://host.docker.internal:8090' : '',
        'public_url' => $vietoje ? 'http://localhost:8090' : '',
        'key'        => $vietoje ? 'vietinis-raktas-pakeiskite-serveryje' : '',
    ],
];

if (is_file(__DIR__ . '/nustatymai.local.php')) {
    $n = array_replace_recursive($n, require __DIR__ . '/nustatymai.local.php');
}
return $n;
