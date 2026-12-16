# LTKF svetainė

Lietuvos tradicinio karate federacijos svetainė. Paprastas PHP; duomenų bazė ir `config.php` - klubo svetainės (karateka.lt).
Be duomenų bazės rodomi tik failai iš `turinys/`.

## Adresai

| Kur atidaroma | Nuorodos į klubą ir Budo | Redagavimas, 💡 |
|---|---|---|
| klubo svetainės aplanke `/ltkf/` (test, kompiuteris) | santykinės `../` | veikia |
| savo adresu (ltkf.lt) | pilni adresai iš klubo `config.php` | tik skaitoma - redaguojama klubo adresu `/ltkf/` |

Adresas atpažįstamas automatiškai. Viskas vienoje vietoje - `inc/adresai.php`. Kode ir toliau rašoma `../` - išsiunčiant puslapį pakeičiama pati.

Nebūtini klubo `config.php` laukai (čia - tik pavyzdžiai):

```php
'site_url'   => 'https://klubo-adresas.lt',   // jau yra
'ltkf_url'   => 'https://ltkf-adresas.lt',    // jau yra; tuščia - LTKF tik aplanke /ltkf/
'ltkf_draft' => false,                        // nėra lauko - juodraštis
```

Budo adresas - Valdymas → Nustatymai → „Budo adresas“ (bendras visai sistemai). Tuščias - varžybų puslapiai klubo svetainėje.

„Kitos svetainės“ (viršuje, telefono meniu ir apačioje) - `KITOS_SVETAINES` faile `inc/isdestymas.php`. Adresai ten santykiniai, todėl test svetainėje veda į test.

Jei LTKF failai guli atskirame domeno aplanke ir klubo svetainė ne šalia (`domains/karateka.lt/public_html`):
`inc/nustatymai.local.php` (neįkeliamas į git) → `<?php return ['klubo_dir' => '/kelias/iki/public_html'];`

## Juodraštis

- Kol `config.php` nėra `'ltkf_draft' => false`: juosta „Juodraštis“, žymės „Pavyzdys“, o oficialioje svetainėje (`env` = `live`)
  LTKF mato tik administratorius, redaktoriai ir turintys peržiūros nuorodą - net jei Valdyme pažymėta „Vieša“.
- Su `'ltkf_draft' => false` pavyzdiniai renginiai, naujienos ir rezultatai neberodomi. [Laužtinius skliaustus] reikia pakeisti tikrais duomenimis.
- Būsena (išjungta / juodraštis / vieša): klubo svetainė → Valdymas → LTKF svetainė → viršuje „⚙ Būsena ir nuorodos“.

## Turinys

- Tekstai, meniu, naujienos, dokumentai - redaguojami pačioje svetainėje („✏️ Redaguoti puslapį“). Klubai ir teisėjai - Valdymas → Federacijos registrai.
- Pradiniai tekstai ir sąrašai - aplanke `turinys/`.
- Vertimai EN / RU - `inc/lang/` (kuriami iš `tools/vertimai/ltkf.tsv`).
