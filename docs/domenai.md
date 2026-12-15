# Domenai: ltkf.lt ir Budo subdomenas

Būsena: **laukia Deivido** (atnaujinta 2026-12-15: ankstesni žingsniai buvo cPanel, o hostingo panelė yra DirectAdmin).
Sprendimas (decisions.md, 2026-11-21): ltkf.lt = papildomas domenas karateka hostinge. Budo - karateka subdomene (veliau.md).

## Kas kur yra (patikrinta 2026-12-15)

| | karateka.lt | ltkf.lt |
|---|---|---|
| Registruotas | domenai.lt, iki 2027-12-10 | Interneto vizija (iv.lt), iki 2028-09-03 |
| Kur prisijungti | domenai.lt (klubo paskyra) | klientams.iv.lt |
| Vardų serveriai | ns1-ns3.domenai.lt | ns1-ns4.serveriai.lt (tai ta pati Interneto vizija) |
| Svetainės IP (A) | 193.46.84.142 | 109.235.66.132, rodo „Jau greitai!“ |
| Paštas (MX) | mx.oradomail.com | įrašai yra; ar kas nors naudoja @ltkf.lt - nežinoma |

- Hostingo planas „Paštas + svetainė“ leidžia tik **vieną** domeną (panelėje „Domenai 1 / 1“). Duomenų bazių skaičius neribojamas.
- Toje pačioje paskyroje yra dar du planai „Startas Cloud“ (galioja iki 2026-08-30, bet rodo „Veikia“). Kam jie - nežinoma.
- `budo.karateka.lt` sukurtas 2026-12-15, https veikia (sertifikatas bendras su karateka.lt, www ir test), aplankas tuščias.

**ltkf.lt registracijos į domenai.lt perkelti nereikia.** Domenas lieka Interneto vizijoje, tik jo adresas nukreipiamas į karateka hostingą.

## 1. Antras domenas: dabartinis planas neleidžia

Patikrinta 2026-12-15 panelėje: *Domeno valdymas* → **Domenai 1 / 1**, mygtuko „Įtraukti naują“ nėra.
**Nespausti „Keisti domeną“** (pakeistų gyvos karateka.lt vardą) ir „Ištrinti“.

Ką žinom apie planus (domenai.lt, kainos be PVM):
- Dabar: „Paštas + svetainė“, 3,99 €/mėn., iki 2027-12-10.
- „Startas Cloud“: svetainių skaičius neribojamas, pirmas laikotarpis 3,99 €/mėn., pratęsimas 6,99 €/mėn.
- Pagerinimo langas (2026-12-15): į „Startas Cloud“, neribotas svetainių kiekis, 12 mėn. = 57,93 € su PVM, kitas mokėjimas 2027-12-15 po 8,99 €/mėn. be PVM. Neaišku, kas nutinka jau apmokėtam laikui iki 2027-12-10 ir kur dingsta „+ 2 mėnesiai dovanų“ - klausti prieš mokant.
- Planą galima keisti bet kada, „svetainės veikla nesutriks“. Ar lieka tas pats serveris, IP ir duomenų bazės - neparašyta.

Neskubėti mokėti: ltkf.lt prireiks tik po naujos karateka.lt paleidimo. Dabar užtenka laiško info@domenai.lt (iš paskyros el. pašto):

> Sveiki, karateka.lt hostinge (planas „Paštas + svetainė“, Domenai 1 / 1) noriu rodyti ir antrą domeną ltkf.lt, registruotą kitur.
> 1) Ar tam tinka pagerinimas į „Startas Cloud“? Matau 57,93 € už 12 mėn. ir kitą mokėjimą 2027-12-15. Ar užskaitomas jau apmokėtas laikas iki 2027-12-10 ir 2 dovanų mėnesiai?
> 2) Ar keičiant planą karateka.lt ir jos subdomenai liks tame pačiame serveryje, su tuo pačiu IP, failais ir duomenų bazėmis?
> 3) Paskyroje matau du planus „Startas Cloud“, galiojusius iki 2026-08-30. Ar jie mokami ir ar galima vieną panaudoti šiam tikslui?
> 4) Ar dabartiniame plane galima ltkf.lt pridėti kaip karateka.lt alias (domain pointer)?

Kai planas leis: *Domeno valdymas* → **Įtraukti naują** → `ltkf.lt` (be www, mažosiomis) → **Sukurti**. Atsiras `domains/ltkf.lt/public_html`.

Jei @ltkf.lt paštas naudojamas: DirectAdmin → ltkf.lt → *MX įrašai* → nuimti „Use this server to handle my e-mails“
(kitaip laiškai iš šio serverio į @ltkf.lt liktų jame).

## 2. Budo subdomenas

Vardas: `budo.karateka.lt` (Deividas, 2026-12-15). Daroma taip pat, kaip spalį buvo sukurtas `test.karateka.lt`.

Panelė: domenai.lt → *Hostingas* → karateka.lt **Valdyti** → *Serverio valdymas* → **Prisijungti prie serverio** (DirectAdmin). Viskas padaryta ir patikrinta 2026-12-15.

1. DirectAdmin → viršuje domenas **karateka.lt** → subdomenų valdymas (galima rasti per paiešką viršuje).
2. Naujas subdomenas: `budo` → sukurti. Turi atsirasti `domains/budo.karateka.lt/public_html`; jei kitur - parašyti.
3. SSL: *Išplėstinės funkcijos* → **SSL sertifikatai** → *Aktyvuoti automatinį SSL sertifikatą* → papildomai pažymėti `budo.karateka.lt`.
   **Sertifikatas bendras su gyva svetaine:** `karateka.lt`, `www.karateka.lt`, `test.karateka.lt` turi likti pažymėti.
   Prieš *Išsaugoti* - ekrano nuotrauka į pokalbį. Jei langas atrodo kitaip (nuo 2026 m. vasaros gali būti „Įjungti ACME“) - irgi nuotrauka.
4. Pokalbyje: „SSL yra“.

### Įjungti Budo šiuo adresu (kodas paruoštas v2.19)
Budo lieka toje pačioje svetainėje ir duomenų bazėje - į subdomeną įkeliami tik du maži failai.
1. DirectAdmin → *File Manager* → `domains/budo.karateka.lt/public_html` → **Upload** → iš projekto aplanko `deploy/budo/` įkelti `index.php` ir `.htaccess`.
   Jei ten yra pradinis `index.html` - pervadinti į `index.html.bak`.
2. Naršyklėje atidaryti `https://budo.karateka.lt` - turi matytis varžybų rezultatai.
3. Valdymas → Nustatymai → **Budo adresas** → įrašyti `https://budo.karateka.lt` → *Išsaugoti*. Sistema pati patikrina, ar adresas veikia, ir tik tada įjungia.
4. Visus vieną kartą atjungs - prisijungti iš naujo. **Nedaryti varžybų dieną.**
5. Atšaukti: tą patį laukelį ištuštinti.
6. Paleidus naują karateka.lt gyvai: faile `domains/budo.karateka.lt/public_html/index.php` eilutėje `$svetaine` pakeisti `test.karateka.lt` į `karateka.lt`.

## 3. Kūrėjo darbas (D6 4 dalis ir Budo)

Pirma nauja karateka.lt paleidžiama gyvai: LTKF ir Budo naudoja tą pačią duomenų bazę, o gyvos dar nėra.
Tada LTKF atskiriama nuo karateka.lt (nustatymai, prisijungimas, `../` keliai) ir paruošiamas Budo adresas. Planas pirma.

## 4. Nukreipti ltkf.lt (tik kai pokalbyje parašyta „galima jungti“)

1. **klientams.iv.lt** → *Paslaugos* → **Plačiau..** → ltkf.lt → **Redaguoti zoną**.
2. Nusifotografuoti visus įrašus (kad būtų kaip grąžinti).
3. Pakeisti tik **A** įrašus `@` ir `www`: iš `109.235.66.132` į `193.46.84.142`. **MX, TXT ir `mail` neliesti.** Išsaugoti. Įsigalioja per 1-2 val.
4. DirectAdmin → domenas **ltkf.lt** → *SSL sertifikatai* → automatinis → `ltkf.lt` ir `www.ltkf.lt` → *Išsaugoti*.
   domenai.lt pagalba rašo, kad SSL reikia jų vardų serverių. Jei sertifikato neišduos - rašyti jų pagalbai,
   o jei @ltkf.lt pašto niekas nenaudoja, pakeisti vardų serverius:
   klientams.iv.lt → ltkf.lt → *Inicijuoti vardų serverių keitimą* → *Kiti* → `ns1.domenai.lt`, `ns2.domenai.lt`, `ns3.domenai.lt` (iki 48 val.).
5. Atšaukti: grąžinti A įrašus į `109.235.66.132`.

## 5. Įkėlimas iš GitHub (vėliau, kai paprašysiu)
Dabartinė FTP paskyra `ikelimas` mato tik test aplanką. Naujiems aplankams reikės atskirų FTP paskyrų
(kaip `docs/github-domenai.md`, tik kitas aplankas). Slaptažodžiai - tik GitHub paslaptyse.

## Šaltiniai
- domenai.lt: [antras domenas](https://www.domenai.lt/pagalba/lt/articles/8611548), [SSL](https://www.domenai.lt/pagalba/lt/articles/8616847-let-s-encrypt-ssl-sertifikato-aktyvavimas)
- iv.lt: [zonos redagavimas](https://pagalba.iv.lt/lt/articles/380773-zonos-redagavimas), [vardų serverių keitimas](https://pagalba.iv.lt/lt/articles/380771-vardu-serveriu-keitimas)
