# Privatumo puslapio papildymai - juodraštis

Puslapis `privatumas.php` dar **nepakeistas**. Čia surašyta, ką svetainė jau daro, bet puslapyje to nėra arba parašyta kitaip.
Faktai paimti iš kodo ir duomenų bazės (2026-12-15). Teisinio pagrindo ir laikymo terminų čia nėra - jie pažymėti „neaišku“, juos turi pasakyti klubas.

## Ko puslapyje trūksta

| Sritis | Ką sistema saugo ar perduoda | Kas mato | Neaišku |
|---|---|---|---|
| Parduotuvės užsakymas | vardas, telefonas, el. paštas, pastaba, prekės ir suma. Pirkti galima be paskyros, užsakymas atsidaro per slaptą nuorodą | treneriai, turintys parduotuvės teisę, ir pats pirkėjas | kiek laiko saugoti |
| Sąskaitos faktūros | pirkėjo pavadinimas ar vardas, įmonės ar asmens kodas (nebūtinas), PVM kodas, adresas, el. paštas, prekės | turintys sąskaitų teisę | kiek laiko saugoti (klausti buhalterio) |
| Registracija į egzaminą per nuorodą | vardas, pavardė, el. paštas, gimimo data, klubas, kyu, telefonas | treneriai, egzamino protokolas | kiek laiko saugoti |
| Federacijos registrai (LTKF) | narių vardai, klubas, laipsnis; teisėjų kategorija, licencijos numeris ir galiojimas; klubų treneris, el. paštas, telefonas | turintys LTKF teisę; kas rodoma viešai - žr. LTKF svetainę | kas atsako už šiuos duomenis: klubas ar federacija |
| Varžybų transliacija | vaizdas ir garsas iš telefono kameros eina per vdo.ninja ir Meshcast į Budo puslapį; jei įdėta nuoroda, rodoma ir YouTube | kiekvienas, kas atsidaro viešą varžybų puslapį | ar tėvai apie tai įspėjami registruojant |
| Įrašas telefone | filmuojančio žmogaus telefone gali likti varžybų įrašas | to telefono savininkas | kas ir kada jį ištrina |
| Dojo (žaidimas) | veikėjas, daiktai, žaidimų rezultatai, mėnesio lentelė | kiti žaidėjai mato „Vardas P.“ ir taškus | kol žaidimas paslėptas, į puslapį nedėti |
| Pasirinkta tema | įrašoma į paskyrą, kad būtų ta pati visuose įrenginiuose | tik pats žmogus | - |

## Kas parašyta kitaip, negu yra

1. **Vardai varžybų puslapiuose.** Puslapyje rašoma „vardas, pavardė“. Iš tikrųjų jaunesni nei 18 metų viešai rodomi kaip „Vardas P.“.
2. **Slapukai.** Sąraše nėra `sriftas` (pasirinktas raidžių dydis ar šriftas; keičia tik išvaizdą).
3. **Reitingas.** Puslapyje - „Top 5“. Atidarius Dojo nariams, atsiras ir mėnesio lentelė.

## Ką daryti

1. Deividas (su klubo vadovu) atsako į stulpelį „Neaišku“.
2. Tada tekstas perkeliamas į `privatumas.php`, verčiamas į EN ir RU, viršuje keičiama data.
3. Puslapyje parašyta, kad apie esminius pakeitimus nariams pranešama el. paštu - laišką siųsti ar ne, sprendžia klubas.
