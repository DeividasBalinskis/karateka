# Dojo progresija ir 5 tipų sistema

Dabar galioja šis skyrius (2026-12-15). Žemiau palikta senoji 2026-11-25 sistema - ji veikia tik pikselių stiliuje (`game_style` = `pikseliai`).

## Trumpai
Klube gauni XP (aktyvumo taškus) → kyla lygis → lygis duoda dovaną → dovanoje daiktas, korta, gyvūnėlis ar žvaigždutė → su jais žaidi Dojo.
Lygį kelia treniruotės, egzaminai, varžybos ir kita veikla klube. Žaidimai XP neduoda: maži žaidimai galėtų duoti kelis taškus per savaitę, bet tai **išjungta**, kol Deividas pamatys skaičius (žr. „Būsenos“).

## Lygiai
Lygis n → n+1 kainuoja `2 + floor((n-1) / 2)` XP: 2, 2, 3, 3, 4, 4 … Nuo 60 lygio kaina nebekyla (31 XP). Dovana - už kiekvieną lygį, be pabaigos.
Trys skaičiai keičiami Valdymas → Taškai: pirmo lygio kaina, keliais taškais brangsta, kas kiek lygių (`xp_level_base`, `xp_level_step`, `xp_level_every`).
Jei bazėje buvo išsaugoti tik du senieji skaičiai, lieka senoji taisyklė „kas 5 lygius“ - niekam lygis nenukrenta.

| Lygis | Iš viso XP | Įprastas vaikas (apie 11 XP per mėn.) |
|---|---|---|
| 5 | 10 | 1 mėn. |
| 9-10 | 28-34 | 3 mėn. |
| 14 | 62 | 6 mėn. |
| 20-21 | 119-130 | 1 metai |
| 30 | 254 | 2 metai |
| 37 | 378 | 3 metai |
| 50 | 674 | 5 metai |
| 60 | 959 | 7 metai |

## Dovanos
- Kiekvienas lygis - dovana. 3, 8 ir 15 lygis - dar ir gyvūnėlio kiaušinis. Kas 5 lygius - naujas kovotojas.
- Renginys su „Buvo“ - dovana.
- 3 baigti žaidimai per savaitę - 1 dovana (laimėti nebūtina; pats pasidavęs žaidimo nebaigė). Skaičiuoja serveris, „Greita kova“ neįskaitoma.
- Visi trys maži žaidimai (treniruotė, meditacija, miegas) per tą pačią savaitę - kartu kaip vienas baigtas žaidimas. Savaitės dovana vis tiek viena.
- „Kata ritmas“: S įvertinimas - dovana, vieną kartą už kiekvieną katą.
- Dovanoje pasitaikęs antras toks pat gyvūnėlis lieka **atliekamas mainams** (`game_items` raktas `p_<rūšis>`).

## Būsenos ir maži žaidimai (2026-12-16, `app/game_states.php`)
Kovotojas namie stovi, treniruojasi, medituoja arba miega - vaikas pasirenka skydelyje. Kiekviena būsena turi mažą žaidimą (apie pusę minutės): „Taikiniai“, „Kvėpavimas“, „Sapnai“.
Tai tik žaidimas: apie tikrą miegą ar sveikatą nieko neklausiama ir nesaugoma. Laiką skaičiuoja serveris, rezultatas įrašomas vieną kartą (`game_minis`).
Papildomi XP - nustatymas `game_bonus_week` (Valdymas → Aktyvumo taškai → „Dojo maži žaidimai“), 0-3 per savaitę, **pradžioje 0**. Skaičiai, kodėl taip: retai sportuojantis vaikas per mėnesį gauna apie 5,5 XP, aktyvus - apie 18.
Riba 1 per savaitę retai sportuojančiam pridėtų iki +78 %, aktyviam - iki +23 %, todėl daugiau kaip 1 nerekomenduojama. Gautų tik tas, kas per 7 dienas buvo treniruotėje.

## Mėgstamiausi draugai (`GT_FAVORITE`)
Kiekvienas iš 36 kovotojų turi vieną mėgstamiausią gyvūnėlį (Ledyno drakonas - Debesų drakoniuką, Ledyno panda - Panduką). Kai jis šalia - abu džiaugiasi kartu. Galios ir XP tai neprideda: tai priežastis ieškoti ir mainytis, ne pranašumas.

## Gyvūnėliai (2026-12-16)
18 rūšių, po 4 pozas (`img/zaidimas/gyvuneliai/<rūšis>.webp`: ramus, veikia, miega, glostomas; `-d` - skarelė, nudažoma jo tipo spalva). Savas būdas, kai niekas neliečia - `WAY` faile `assets/game-ink.js`.
Glostymas (`GameArt.pat`): kovotojas su savo piešiniais (`-r` žingsniai ir poilsis, `-g` glostymas) prieina ir priklaupia. Nuo 2026-12-16 vakaro savus 16 piešinių turi visi 25; naujam užtenka įdėti abu lapus - kodas juos randa pats.
Piešinius iš originalų kerpa `tools/zaidimo-stilius/kirpti-narsykleje.js` (paleidžia testai 07zz1 ir 07zz7, kai yra `.ai/pictures`).

## Mainai (`app/game_trade.php`, Inventorius → Mainai)
1. Pradžioje išjungta; įsijungia pats vaikas. Išsijungus visi laukiantys prašymai atšaukiami.
2. Draugas randamas tik parašius **tikslų** jo vardą žaidime („Jonas P.“) arba jei su juo jau žaista, ir tik jei jis pats įsijungęs mainus. Žaidėjų sąrašo nėra; per 10 minučių - ne daugiau kaip 20 paieškų.
3. Matosi tik tai, ką draugas pats pažymėjo mainams. Pažymėti galima tik atliekamus: pats daiktas ar korta ir pasiektos žvaigždutės visada lieka.
4. Korta keičiama į kortą, daiktas į daiktą, gyvūnėlis į gyvūnėlį. Įvyksta tik draugui sutikus: abi pusės viena duomenų bazės operacija arba visai ne.
5. Neatsakytas prašymas po 7 dienų nebegalioja. Vienu metu - ne daugiau kaip 5 prašymai.

## 5 tipai
Ugnis, Žemė, Vanduo, Vėjas, Žaibas. Tas pats tipas kiekviename žaidime daro vis kitką:

| Žaidimas | Kas padeda | Kaip |
|---|---|---|
| Karate kova | 20 daiktų: 4 vietos (ginklas, raištis, kimono, medalionas) × 5 tipai | Tipas keičia šansus, smūgio jėgą ir gyvybes; 2 + 2 skirtingų tipų daiktai - vienas iš 10 slaptų derinių, suveikia kartą per kovą |
| Karate kova | Gyvūnėlis (tas, kuris šalia) | Padeda pats, vieną kartą per kovą; visų pagalba vienodo dydžio - 3 gyvybės (žr. „Karate kova“) |
| Keturi iš eilės | Gyvūnėlis (18, po 3-4 kiekvieno tipo) | Viena galia per žaidimą; gyvūnėlis niekada neužbaigia ketverto už tave |
| Kortų dvikova | Kortos (100 = 20 piešinių × 5 tipai; piešiniai - daiktai ir vaizdai, ne kovotojai), krūvelė iš 10: 5 savos ir 5 paprastos, rankoje 3 | Tipas nugali tipą, +2 pagal savo sąlygą, +2 už „Laiptus“ (skaičius vienetu didesnis už praeitos kortos) ir „Dvynius“ (toks pat ženklas kaip praeitos) |

Žvaigždutė (1-3) šiek tiek sustiprina daiktą. Prieš draugą visi daiktai skaičiuojami kaip trijų žvaigždučių, o tuščios vietos užpildomos pasiskolintais - laimi ne tas, kas ilgiau renka. Prieš kompiuterį galioja tikri daiktai.

## Karate kova: kaip combats.ru, tik paprasčiau
Naujoje kovoje abu slapta pasirenka smūgio vietą ir saugo vieną iš keturių vietų (galvą, krūtinę, pilvą ar kojas). Skydas leidžia pasirinkti dar vieną skirtingą vietą, kur gautas smūgis sumažėja perpus. Du ginklai leidžia kirsti į dvi skirtingas vietas silpniau, ilgas dvirankis kerta vieną kartą stipriau. Pradėta kova išsaugo jos pradžioje galiojusias taisykles. Abu pasirinkimai išsprendžiami kartu.
1. Pataikyta į bloką - **blokas sulaiko viską, žalos 0**. Ginklai bloko nepramuša (Deividas, 2026-12-15).
2. Neužblokuota - dar gali pavykti išsisukti (6 %, su vėjo daiktais daugiau).
3. Pataikyta - 20-26 žalos iš 100 gyvybių; kartais itin stipriai (× 1,5).
4. Užblokavus kartais atsakoma smūgiu (12 žalos).
5. **Kiai:** pataikei ar užblokavai - gauni susikaupimo tašką; 3 taškai = vienas × 1,5 smūgis, kada pats nori.
6. **Gyvūnėlis padeda pats, vieną kartą per kovą (2026-12-17):** ugnis ir žaibas - pirmas tikslus smūgis +3; žemė ir vėjas - pirmas gautas smūgis −3; vanduo - po pirmo gauto smūgio grąžina 3 gyvybes. Skaičiuojamas tik paprastas pataikęs smūgis (ne blokas, ne atsakas, ne derinys), pridedama po visų daugiklių, nuo pralaimėjimo negelbsti.
   Padeda abiem arba nė vienam: jei kuris nors be gyvūnėlio, kova eina be jų. Kovos, pradėtos iki šio pakeitimo, baigiamos pagal senas taisykles. Skaičiai: `GT_PET_V`, `GT_PET_AID`; patikra - `tests/setup/gyvuneliu-pagalba.php`.
Kova trunka apie 6 ėjimus, ilgiausiai 15. Po kiekvieno ėjimo kovos eiga parašoma žodžiais. Viską skaičiuoja serveris.

**Smūgis suprantamas be žodžių (2026-12-16):** staigus šuolis 105 ms → įtampa 150 ms (beveik nejuda) → kirtis 50 ms → baigtis 250 ms → ramus grįžimas 230 ms. Skaičiai: `T_UP`, `T_WAIT`, `T_GO`, `T_BACK` faile `assets/game-ink.js`.
Pataikė - liemuo bloškiamas atgal, šiltas pliūpsnis, vieta parausta, žemas dūžis. Užblokavo - blokas pakeltas dar prieš smūgį, vėsus lankas, kūnas stovi, atšoka puolantis, medžio garsas su antru atgarsiu. Išsisuko - smūgis pro šalį, tik oras. Viską lemia tikras serverio rezultatas (`blow()` faile `assets/game-dvikovos.js`).
**Įranga kovoje (v2.23)**. Virš kovotojo matomos penkios vietos (galva, kimono, krūtinės papuošalas ir abi rankos). Užvedus, palietus ar pasiekus klaviatūra matomas poveikis. Pasirinkta bloko vieta paryškėja, papildoma skydo zona žymima „½“. Gyvūnėlio gebėjimas ir viena iš šešių kovotojo savybių gali padėti po kartą per kovą. Pradinių daiktų negalima mainyti. Senose kovose lieka keturios vietos ir gretimų zonų blokas.
Ėjimui - **30 s** (`GT_TURN_SEC`). Keturiems iš eilės su draugu ir kortoms palikta **45 s** (`GT_TABLE_SEC`): ten reikia perskaityti kortas arba pasirinkti gyvūnėlio galią (2-3 paspaudimai), 30 s jaunesniam vaikui per mažai.

## Kiek turinio reikia (100 vaikų)
Skaičiuota pagal tikras dovanų taisykles. Vaikas po 1 / 2 / 3 metų turi:

| Kaip dažnai sportuoja | Lygis | Kovotojai | Gyvūnėliai | Kortos | Daiktai |
|---|---|---|---|---|---|
| 1 k. per savaitę | 14 / 21 / 26 | 3 / 5 / 6 | 5 / 8 / 10 | 18 / 29 / 41 | 10 / 15 / 19 |
| 2 k. per savaitę | 21 / 30 / 37 | 5 / 7 / 8 | 8 / 12 / 14 | 27 / 47 / 73 | 14 / 20 / 20 |
| 3 k. ir renginiai | 27 / 39 / 48 | 6 / 8 / 10 | 10 / 14 / 15 | 33 / 68 / 100 | 18 / 20 / 20 |

Išvada: 25 kovotojų, 18 gyvūnėlių, 100 kortų ir 20 daiktų paleidimui užtenka. Lentelė skaičiuota su 21 kovotoju ir 15 gyvūnėlių. Uoliausiems vaikams gyvūnėliai, daiktai ir kortos baigiasi trečiais metais - iki tol pridėti naujų.
Nuo v2.23 vaikas renkasi iš trijų (Kitsunė, Ledyno panda, Ežys). Likusieji atrakinami žaidžiant. Anksčiau pradėję išsaugo devynis pirmuosius. Administratorius su savo kovotoju gali rinktis visus 36, tačiau negali per bandymų meniu keisti vaiko inventoriaus.

## Knyga
Keturi skyriai: kovotojai (30 vietų), gyvūnėliai (20), kortos (100), daiktai (20). Turimi - spalvoti, dar negauti - šešėliai, dar nenupiešti - paslapties ženklas.
Naujas piešinys: failas į `public_html/img/zaidimas/…`, eilutė `GAME_INK` ar `GT_PETS` - paslapties vieta užsipildo pati.

## Balansas (tikrinama `tools/zaidimo-balansas.php`, `tools/zaidimo-balansas-stalo.php`)
- Karate kova, 126 000 kovų: 68 iš 70 rinkinių laimi 45-55 %, kova trunka apie 6,5 ėjimo.
- Prieš kompiuterį be daiktų / su rinkiniu: lengvas 64 / 83 %, vidutinis 46 / 72 %, sunkus 34 / 58 %.
- Gyvūnėlio pagalba karate kovoje: trys jos rūšys viena prieš kitą laimi 49-51 % (po 5000 kovų kiekvienai porai, `tests/setup/gyvuneliu-pagalba.php`). Rinkinių skaičiai viršuje - be gyvūnėlių, jie nepasikeitė.
- Gyvūnėliai („Keturi iš eilės“) 41-56 %. Kortų tipai laimi 47-55 % raundų, dvikova trunka apie 4 raundus.
- Pakeitus bet kurį skaičių `app/game_types.php`, abu skriptai paleidžiami iš naujo. Tikslas: nė vienas pasirinkimas ne geresnis kaip ~60 %.


# Senoji sistema (patvirtinta 2026-11-25, v1.96; tik pikselių stilius)

Skaičiuoklė derinimui: claude.ai artifact „Dojo progresija“ (privatus; išsaugoti skaičiai jo db `nustatymai/pasirinkta`).
Deividas patvirtino 2026-11-25 („Taip, daryk“), sprendimas - `docs/decisions.md`. Kode: `app/xp.php` (`xp_level_cost`, `xp_level`),
`app/game.php` (`game_week_win_box`, `GAME_EGG_LEVELS`). Personažas - kas 5 lygius (atsitiktinis, atskira dovana, `GAME_CHAR_START` = Kitsunė).

## Kaip yra dabar (kodas, 2026-11-24)
- XP = aktyvumo taškai (`point_categories`): treniruotė 1, egzaminas 10, varžybos LT 5 (+ vieta 15/10/7), užsienyje 10 (+30/20/15),
  seminaras 5, renginys 3, testas 2 + išlaikytas 5, pagalba treneriui 5, teisėjavimas 5/10, kita 5.
- Lygio kaina: `xp_level_base` + `xp_level_step` × floor((n−1)/5) XP (nuo v1.96; senas `xp_per_level` ištrintas db/063). Vaikas, kuris treniruojasi 2 kartus per savaitę, po metų yra 2 lygio.
- Dovanų dėžė: už kiekvieną lygį (2-60), už renginį su „Buvo“, už 3 pergales per dieną (`game_daily_win_box`, gali būti kasdien).
- Dėžės svoriai: paprastas 50, retas 32, epinis 14, legendinis 4; neturimas ×3; tik iš dėžių ×2 (`game_box_open`).
- Apranga ir ginklai: 81 (kimono 19, ginklai 15, galva 8, kairė ranka 6, kaklas 6, diržas 6, nugara 6, aura 6, rankos 5, veidas 4).
  Dar 9 spalvos, 4 kiaušiniai, 8 namai, 26 dekoracijos, 11 fonų. Personažų 23 žaidime (+3 lape). Gyvūnėlių 10, daugiausia 6.

## Siūloma sistema
1. XP = aktyvumo taškai, kaip dabar. Taškų vertes nustato treneris, žaidimas jų nekeičia.
2. Lygiai: lygis n → n+1 kainuoja `5 + 2 × floor((n-1) / 5)` XP (pirmi 5 lygiai po 5, toliau 7, 9, 11 …). Daugiausia 60.
   Keičia `xp_level()` (`app/xp.php`), todėl pasikeis ir lygis vaikų pradžios puslapyje. Lygis neribojamas, dovanos - iki 60 lygio.
3. Dovanų dėžė: kiekvienas lygis (iki 60), kiekvienas renginys su „Buvo“, pergalės žaidime - 3 pergalės per savaitę (pirmadienis-sekmadienis) = 1 dėžė, ne daugiau.
4. Tikri prizai: kiaušinis 3, 8 ir 15 lygyje; naujas atsitiktinis personažas kas 5 lygius (atskira dovana su animacija; pradžioje - Kitsunė).
5. Dėžės svoriai kaip dabar.
6. Daiktų dėžėse bent 3 × tiek, kiek įprastas vaikas gauna dovanų per metus.

## Ką rodo skaičiuoklė (numatyti skaičiai)
| Vaikas | XP/mėn. | Lygis po metų | Dovanų per metus | 3 gyvūnai po |
|---|---|---|---|---|
| Ramus (1×/sav.) | 5,5 | 11 | 25 | 8 mėn. |
| Įprastas (2×/sav., 2 varžybos) | 10,9 | 18 | 47 | 4 mėn. |
| Aktyvus (3×/sav., 5 varžybos) | 18,3 | 25 | 82 | 3 mėn. |

Dabartinė sistema (100 XP lygiui) tiems patiems vaikams po metų: 1, 2 ir 3 lygis.
Paleidimui: ~15 personažų, 12 gyvūnų, ~140 daiktų dėžėse (3 × 47).
