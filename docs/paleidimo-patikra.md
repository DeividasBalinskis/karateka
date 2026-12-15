# Paleidimo patikra: karateka.lt ir ltkf.lt

Atnaujinta 2026-12-15. ☐ - nepadaryta, ☑ - padaryta. Skliaustuose - kas daro.

**Svarbiausia**
- Žingsniai su 🔴 liečia **gyvą karateka.lt**. Juos darom tik po aiškaus Deivido „GO“ pokalbyje, o „GO“ dar nėra.
- Naują svetainę paruošiam šalia senos, atskirame aplanke ir atskiroje duomenų bazėje. Perjungimas = du aplankų pervadinimai, grįžimas = tie patys du atgal.
- Slaptažodžiai įrašomi tik serveryje. Į pokalbį, failus ar GitHub jų nerašom.

Panelė: domenai.lt → *Hostingas* → karateka.lt **Valdyti** → *Serverio valdymas* → **Prisijungti prie serverio** (DirectAdmin).
Mygtukų vardai panelėje gali šiek tiek skirtis. Jei nerandi - nuotrauka į pokalbį, nieko nespausti spėjant.

---

# A. karateka.lt

## A1. Prieš „GO“
- ☐ Test svetainėje yra paskutinė versija, o `main` ją turi (Deividas: pokalbyje „į main“).
- ☐ Testai žali: `bash tests/checks.sh` ir visi naršyklės testai (Claude).
- ☐ test.karateka.lt → Valdymas → Nustatymai → **Atsarginės kopijos ir sistema** → „Importuoti db failai“ žalia (Deividas).
- ☐ Denis peržiūrėjo test svetainę, jo 💡 sąraše nėra nieko, kas stabdo paleidimą (Deividas).
- ☐ Atsakyta į klausimus skyriuje D (Deividas).
- ☐ Privatumo puslapis papildytas pagal `docs/privatumo-papildymai.md` (Deividas atsako į „Neaišku“, Claude įrašo).
- ☑ Žaidimas: naujoje Dojo sistemoje viskas gaunama dovanomis, nieko keisti nereikia (`GAME_UNLOCK_ALL` liko tik senam pikselių stiliui).

## A2. Atsarginės kopijos (nieko nekeičia)
1. ☐ DirectAdmin → *File Manager* → `domains/karateka.lt` → pažymėti `public_html` → **Compress** (zip) → atsisiųsti į kompiuterį. (Deividas)
   Kartu matomi ir paslėpti failai: `.htaccess`, `.well-known`, paieškos patvirtinimo failai. Jų sąrašą ar nuotrauką įkelti į pokalbį.
2. ☐ DirectAdmin → *phpMyAdmin*: ar sena svetainė turi duomenų bazę? Jei taip - ją pasirinkti → **Export** → *Quick* → SQL → **Export**. Jei nėra, praleisti. (Deividas)
3. ☐ test.karateka.lt → Valdymas → Nustatymai → **Atsarginės kopijos ir sistema** → „Sukurti kopiją dabar“ → **Atsisiųsti** (failas `karateka-test-….sql.gz`). (Deividas)
4. ☐ Ten pat: „Nuotraukos ir failai“ → **Atsisiųsti .zip**. (Deividas)
5. ☐ Visus keturis failus sudėti į vieną aplanką kompiuteryje su data, pvz. `karateka-pries-paleidima-2027-01-10`. Nekelti į bendrus diskus: viduje narių duomenys. (Deividas)
6. ☐ Pasižiūrėti (nekeisti), kokia PHP versija nustatyta karateka.lt ir kokia test.karateka.lt. Parašyti pokalbyje. (Deividas)

## A3. Nauja duomenų bazė (gyva svetainė dar nesikeičia)
Nuo šio žingsnio iki A6 pabaigos **test svetainėje nieko nekeisti**: kas pakeista po kopijos, į gyvą nepateks.

1. ☐ DirectAdmin → *MySQL Management* → **Create New Database** → nauja bazė ir naujas jos vartotojas. Vardus ir slaptažodį pasilikti sau. (Deividas)
2. ☐ *phpMyAdmin* → kairėje pasirinkti **naują tuščią** bazę (ne `aus15792_test`) → **Import** → A2 3 žingsnio `.sql.gz` → **Import**. (Deividas)
3. ☐ Kairėje turi atsirasti lentelės `accounts`, `members`, `site_settings` ir kitos. Klaidą (pvz. „per didelis failas“) nukopijuoti į pokalbį. (Deividas)
4. ☐ Išjungti test svetainės būsenas dar prieš perjungimą: naujoje bazėje → **SQL** → įklijuoti → **Go** / **Vykdyti**. (Deividas)
   ```sql
   DELETE FROM site_settings WHERE name IN ('game_access', 'ltkf_mode', 'feedback_button', 'feedback_api_key', 'budo_url');
   ```
   Viršuje kairėje turi būti **nauja** bazė, ne `aus15792_test`. Po to: Dojo paslėptas, LTKF išjungta, 💡 mato tik treneriai ir adminas, API raktas neveikia, Budo veikia karateka.lt adresu.
   Jei D klausimuose nuspręsta kitaip (pvz. Dojo atidarytas), tą vardą iš eilutės išimti.
5. ☐ Naujoje bazėje → **Search** / **Ieškoti** → `test.karateka.lt` → visos lentelės. Rezultato nuotrauka į pokalbį: gali būti nuorodų į test svetainę, kurias reikės pataisyti. (Deividas)

## A4. Naujas aplankas šalia senos svetainės (gyva svetainė dar nesikeičia)
1. ☐ Paketas `svetaine-vX.YY.zip`: projekto aplanke `tools\paruosti-ikelimui.ps1` → dešinys pelės klavišas → **Run with PowerShell** → failas atsiranda `ikelimui\`. (Claude arba Deividas)
2. ☐ DirectAdmin → *File Manager* → `domains/karateka.lt` → sukurti aplanką **`public_html_naujas`** → įkelti zip → **Extract** → zip ištrinti. (Deividas)
3. ☐ **Nuotraukos ir failai.** Automatinis įkėlimas (GitHub) ir zip paketas `uploads` aplanko neperkelia, todėl kopijuojam ranka:
   *File Manager* → atidaryti `domains/test.karateka.lt/public_html/uploads` → pažymėti aplankus → **Copy** → į `domains/karateka.lt/public_html_naujas/uploads`. (Deividas)
   - Prieš kopijuojant naujame `uploads` turi būti tik `.htaccess` (neleidžia vykdyti įkeltų failų kodo). Jo netrinti ir neperrašyti.
   - Turi būti (jei yra test svetainėje): `news`, `site`, `events`, `lessons`, `quiz`, `feedback`, `diplomai`, `teisejai`, `pateisinimai`, `parduotuve`, `ltkf`.
   - `kopijos` neperkelti (ten test bazės kopijos).
   - Po kopijavimo palyginti: kur test aplanke yra paslėptas `.htaccess` (pvz. `feedback`, `ltkf/deze`), jis turi būti ir naujame - jis saugo privačius failus.
4. ☐ `config.php`: nukopijuoti iš `domains/test.karateka.lt/public_html/config.php` į `public_html_naujas/config.php` ir pakeisti pagal lentelę. (Deividas)

| Laukas | Gyvai | Pastaba |
|---|---|---|
| `env` | `'live'` | paslepia versijos ženkliuką, klaidų tekstus, testines varžybas, auksines peržiūros žymas |
| `site_url` | `'https://karateka.lt'` | be „/“ gale; iš čia nuorodos laiškuose |
| `base_path` | `''` | |
| `force_https` | `true` | |
| `db` | naujos bazės duomenys iš A3 | **ne** `aus15792_test` |
| `setup_key` | naujas ilgas atsitiktinis tekstas | administratorius jau yra bazėje, rakto neprireiks |
| `links_key` | toks pat kaip test; jei test tuščias - naujas ilgas atsitiktinis tekstas | senos slaptos nuorodos veikia, bet jei raktas kitas, nukopijuoti jas galima tik po „↻ Nauja nuoroda“ |
| `notify_email`, `mail` | klubo paštas, `secure` = `'ssl'` arba `'tls'` | kompiuterio ar bandomojo pašto serverio neturi likti |
| `sms` → `provider` | `'log'`, kol nenuspręsta kitaip | `log` = bandomasis režimas, SMS nesiunčiamos; `twilio` = siunčiamos ir kainuoja |
| `translate` → `key` | kaip test | nebūtina |
| `varzybos` | lauko neturi būti | tai sena išorinė sistema, dabar Budo |
| `ltkf_url`, `ltkf_draft` | neįrašyti | LTKF lieka paslėpta; įrašoma tik C dalyje |

## A5. Seni adresai
- ☑ `page1.html` ir `page1.html#vaikams` - naujame pakete jau yra, nukreipia į pagrindinį puslapį.
- ☐ Kiti seni adresai: projekte jų sąrašo **nėra, todėl neaišku**. Sąrašą sudaro Claude iš A2 1 žingsnio zip (failų pavadinimai); gyvos svetainės tam liesti nereikia.
- ☐ Jei adresų atsiras: Claude paruošia eilutes failui `public_html_naujas/.htaccess`, po vieną `Redirect 301 /senas.html /naujas.php`. Pirma jos bandomos test svetainėje.

## A6. 🔴 Perjungimas (apie 10 min.) - tik po „GO“
Laikas: kai nėra treniruočių ir registracijos, pvz. vakare. Prie kompiuterio - Deividas, pokalbyje - Claude.

1. ☐ 🔴 *File Manager* → `domains/karateka.lt` → `public_html` → **Rename** → `public_html_senas`. (Deividas)
2. ☐ 🔴 Iškart: `public_html_naujas` → **Rename** → `public_html`. (Deividas)
   Jei panelė neleidžia pervadinti - sustoti ir parašyti. Nieko netrinti.
3. ☐ 🔴 Iš `public_html_senas` į `public_html` nukopijuoti, jei yra: `.well-known` ir paieškos patvirtinimo failą. Senojo `.htaccess` nekopijuoti - pirma parodyti pokalbyje. (Deividas)
4. ☐ 🔴 DirectAdmin → karateka.lt → PHP versiją nustatyti tokią pat kaip test svetainės (8.x), jei A2 6 žingsnyje skyrėsi. (Deividas)
5. ☐ Atidaryti `https://karateka.lt/admin` → prisijungti iš naujo → viršuje neturi būti versijos ženkliuko. (Deividas)

## A7. 🔴 Išjungti, kas skirta tik testavimui (karateka.lt, ne test)
1. ☐ Valdymas → Nustatymai → **Visi nustatymai** - pasitikrinti, ar A3 4 žingsnis suveikė: (Deividas)
   - aplinka (env) - `live`;
   - Dojo (`game_access`) ir LTKF būsena (`ltkf_mode`) - nenustatyta. Jungiklio Dojo ekrane nėra, todėl keičiama tik A3 4 žingsniu arba per Claude;
   - SMS teikėjas - `log (bandomasis režimas)`, jei taip nuspręsta A4 lentelėje.
2. ☐ Valdymas → Nustatymai → **Atsarginės kopijos ir sistema** → „Sukurti kopiją dabar“. (Deividas)
3. ☐ Valdymas → Nustatymai → **Testavimas** → „Ištrinti visus testinius“. (Deividas)
4. ☐ Valdymas → Nustatymai → **Duomenų priežiūra** - peržiūrėti sąrašus. Pavyzdines prekes, renginius ir naujienas ištrinti ranka jų puslapiuose. (Deividas)
5. ☐ Valdymas → **Atsiliepimai** → apačioje „Kam rodomas mygtukas „Atsiliepimas““ - „Tik treneriams ir adminui“ arba „Niekam (išjungta)“; „API prieiga“ - išjungta. (Deividas)
6. ☐ Valdymas → **Visos nuorodos** → išjungti nuorodas, sukurtas tik bandymui. (Deividas)
7. ☐ Valdymas → Nustatymai → **Registracija** - įjungta tik tai, kas jau priimama. (Deividas)
8. ☐ Robotai ir `noindex`: kode paieškų draudimo test svetainei **nėra**, todėl išjungti nėra ko. Patikrinti, ar `public_html` neliko `robots.txt` su `Disallow: /`. (Deividas)
9. ☑ Klaidų tekstai lankytojams nerodomi, kai `env` = `live`. Atskiro „debug“ jungiklio nėra.

## A8. Patikra po perjungimo (15 min.)
Telefone ir kompiuteryje, privačiame lange.

- ☐ `karateka.lt`, `www.karateka.lt` ir `http://karateka.lt` - atsidaro su https, be įspėjimų. (Claude)
- ☐ Pagrindinis puslapis, tvarkaraštis, renginiai, naujienos su nuotraukomis; kalbos LT / EN / RU. (Claude)
- ☐ `karateka.lt/page1.html` nuveda į pagrindinį; kiti A5 adresai - taip pat. (Claude)
- ☐ `karateka.lt/config.php` rodo tuščią puslapį; `/app/VERSION` ir `/uploads/kopijos/` neatsidaro. (Claude)
- ☐ Prisijungti, atsijungti, „Pamiršau slaptažodį“ - laiškas ateina (patikrinti ir šlamštą). (Deividas)
- ☐ „2 treniruotės nemokamai“ forma - laiškas ateina klubui. (Deividas)
- ☐ Registracija su tikru el. paštu, tada ją ištrinti. (Deividas)
- ☐ Tėvų, trenerio ir testuotojo paskyros mato tik savo meniu; testuotojas nemato Dojo. (Deividas, Denis)
- ☐ Budo: atidaryti vienas varžybas; testinės viešai nerodomos. (Denis)
- ☐ `karateka.lt/ltkf/` neprisijungus rodo „Puslapis nerastas.“ (Claude)
- ☐ Valdymas → Atsarginės kopijos ir sistema: nėra įspėjimo, kad kopijos pasiekiamos iš interneto; „Sukurti kopiją dabar“ veikia. (Deividas)

## A9. Grįžti atgal (iki 10 min.)
Kada: svetainė neatsidaro, neveikia prisijungimas arba nematyti duomenų, ir per 10 min. nepavyksta pataisyti. Sprendžia Deividas.

1. 🔴 *File Manager* → `domains/karateka.lt` → `public_html` → **Rename** → `public_html_naujas`. (Deividas)
2. 🔴 `public_html_senas` → **Rename** → `public_html`. (Deividas)
3. Atidaryti `karateka.lt` privačiame lange - vėl sena svetainė. Duomenų bazės grąžinti nereikia: sena nebuvo liesta. (Deividas)
4. 🔴 Jei A6 4 žingsnyje keista PHP versija - grąžinti senąją. (Deividas)
5. Nauja bazė ir `public_html_naujas` lieka kaip buvo, ieškoma priežasties. (Claude)

Jei aplankų pervadinti nepavyksta: į `public_html` išskleisti zip iš A2 1 žingsnio. Tai trunka ilgiau.

## A10. Pirma savaitė
- ☐ Kasdien: 💡 atsiliepimai ir DirectAdmin klaidų žurnalas (*Error Log*). (Deividas, Claude)
- ☐ Test svetainė lieka. Ji kode nepaslėpta nuo paieškų: uždėti slaptažodį (*Password Protected Directories*) ar ne - sprendžia Deividas.
- ☐ Į gyvą svetainę versijos keliamos tik ranka, po „GO“. GitHub įkelia **tik į test**. (Claude paketą, Deividas įkelia)
- ☐ `public_html_senas` ištrinti ne anksčiau kaip po mėnesio ir tik pasitikrinus, kad A2 zip atsidaro. (Deividas)

---

# B. Budo adresas (budo.karateka.lt)
- ☑ Subdomenas ir https yra, aplankas tuščias (`docs/domenai.md`).
- ☐ Kodas ruošiamas atskirai (2026-12-15): `public_html/app/budo_host.php`, įjungiama Valdymas → Nustatymai → „Budo adresas“. Žingsniai bus `docs/domenai.md`. (Claude)
- Paleidimo dieną laukelis tuščias: varžybų puslapiai veikia karateka.lt adresu. Įjungti tik po A8 patikros. 🔴 (Deividas)
- LTKF nuorodos į varžybas Budo adresą paima iš to paties laukelio.

---

# C. ltkf.lt

**Kodas paruoštas (2026-12-15):** LTKF veikia ir aplanke `/ltkf/`, ir savo adresu, iš tos pačios bazės. Nuorodos persijungia pačios.
Redaguojama visada per `karateka.lt/ltkf/` (ten veikia prisijungimas), ltkf.lt tik rodo.

## C1. Ko laukiam
- ⏳ **Hostingo plano.** Dabartinis leidžia vieną domeną. Reikia domenai.lt atsakymo į laišką iš `docs/domenai.md` 1 skyriaus. Iki jo nemokėti ir nespausti „Keisti domeną“. (Deividas)
- ⏳ karateka.lt paleidimo (A dalis): LTKF naudoja gyvą duomenų bazę.
- ⏳ Tikrų federacijos duomenų (C2).

## C2. Turinys (galima pradėti jau dabar test svetainėje)
Redaktoriai: Valdymas → LTKF svetainė → „⚙ Būsena ir nuorodos“ → **Redaktoriai** → sukurti nuorodą (Deividas). Pildo federacijos redaktoriai.

- ☐ Apie ir Kontaktai: valdybos vardai, kodas, adresas, sąskaita, telefonas, el. paštas, socialiniai tinklai, tarptautinė narystė.
- ☐ Klubams: mokesčio suma ir terminai, visi [patikslinti].
- ☐ Klubai ir teisėjai: Valdymas → Federacijos registrai (miestas, treneris, kategorijos).
- ☐ Teisėjai: sakinys „Lygiai – pavyzdys. Tikrą tvarką patvirtins teisėjų komisija.“ - pakeisti tikra tvarka arba paslėpti skiltį.
- ☐ Rezultatai: sakinys „Ar rodyti pilną pavardę – federacijos sprendimas.“ - nuspręsti ir pakeisti.
- ☐ Dokumentai: įkelti failus vietoj „Bus įkelta“.
- ☐ Tikras logotipas (dabar laikinas ženklas): failą duoda federacija, įdeda Claude.
- Pavyzdiniai renginiai, naujienos ir rezultatai patys dings įrašius `'ltkf_draft' => false`.

## C3. ⏳ Laukia plano: pridėti domeną
1. ☐ DirectAdmin → *Domeno valdymas* → **Įtraukti naują** → `ltkf.lt` → **Sukurti**. (Deividas)
2. ☐ LTKF failai, vienas variantas (parinks Claude, kai bus aišku, ką leidžia planas):
   - **atskiras domenas:** aplanko `public_html/ltkf` turinį (su paslėptais `.htaccess`) nukopijuoti į `domains/ltkf.lt/public_html`. Klubo svetainę `domains/karateka.lt/public_html` randa pati.
     Svarbu: po kiekvienos naujos versijos kopijuoti iš naujo. Jei hostingas leidžia nuorodą (*symlink*) į `karateka.lt/public_html/ltkf`, kopijuoti nereikia.
   - **alias (domain pointer) prie karateka.lt:** failų kopijuoti nereikia. 🔴 Į karateka.lt `public_html/.htaccess` įrašyti:
     ```
     RewriteEngine On
     RewriteCond %{HTTP_HOST} ^(www\.)?ltkf\.lt$ [NC]
     RewriteRule !^ltkf/ /ltkf%{REQUEST_URI} [L]
     ```
   Visi trys būdai išbandyti kompiuteryje (2026-12-15), hostinge - ne.

## C4. ⏳ Perjungimas (po „galima jungti“)
1. ☐ Vardų zona: `docs/domenai.md` 4 skyrius - tik **A** įrašai, MX, TXT ir `mail` neliesti. Pirma nusifotografuoti. (Deividas)
2. ☐ SSL `ltkf.lt` ir `www.ltkf.lt`: ten pat, 4 žingsnis. Tada DirectAdmin įjungti nukreipimą į https. (Deividas)
   Nuo čia iki 4 žingsnio ltkf.lt rodo „Puslapis nerastas.“ - taip ir turi būti.
3. ☐ 🔴 karateka.lt `config.php` įrašyti dvi eilutes (Deividas, po „GO“):
   ```php
   'ltkf_url'   => 'https://ltkf.lt',
   'ltkf_draft' => false,
   ```
4. ☐ 🔴 Iškart po to: `karateka.lt/admin/ltkf-perziura.php` → **Vieša** → „Išsaugoti būseną“. (Deividas)
   Reikia abiejų žingsnių, ir būtent tokia tvarka. Kitaip karateka.lt apačioje bus nuoroda į dar neatsidarančią LTKF.

## C5. Patikra
- ☐ `https://ltkf.lt` - visi meniu punktai atsidaro, nėra „Juodraštis“, „Pavyzdys“ ir [laužtinių skliaustų]. (Claude)
- ☐ LT / EN / RU perjungimas. (Claude)
- ☐ Partnerių logotipai, nuotraukos ir dokumentai atsidaro; „Visi rezultatai ↗“ veda į varžybų puslapį. (Claude)
- ☐ Redaktoriaus nuoroda atidaro `karateka.lt/ltkf/`, pakeitimas matosi ltkf.lt. (Deividas)

## C6. Grįžti atgal
1. 🔴 karateka.lt `config.php` ištrinti `ltkf_url` ir `ltkf_draft` eilutes. (Deividas)
2. 🔴 `karateka.lt/admin/ltkf-perziura.php` → **Išjungta** → „Išsaugoti būseną“ (LTKF dingsta iškart). (Deividas)
3. klientams.iv.lt → grąžinti A įrašus į `109.235.66.132` (įsigalioja per 1-2 val.). (Deividas)

---

# D. Klausimai Deividui
1. Duomenys: ar į gyvą svetainę keliam **visą** test bazę ir tada išvalom pavyzdžius (taip aprašyta A3 ir A7), ar pradedam nuo tuščios?
2. Dojo paleidimo dieną: paslėptas ar atidarytas nariams?
3. SMS: lieka bandomasis režimas ar įjungiam tikrą siuntimą (kainuoja)?
4. Ar sena karateka.lt turi duomenų bazę ir ar joje yra ką išsaugoti? Neaišku.
5. 💡 mygtukas gyvoje svetainėje: personalui ar niekam?
6. Ar kas nors naudoja @ltkf.lt paštą? Neaišku.
7. LTKF „Rezultatai“ rodo **visas** viešas Budo varžybas, o kalendorius - tik federacijos patvirtintas. Ar rezultatuose irgi turi būti tik patvirtintos?
