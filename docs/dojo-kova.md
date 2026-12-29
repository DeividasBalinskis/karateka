# Dojo • taškinė kova 2.47

Naujame dvasių žaidime mažas gyvybių skaičius leidžia perskaičiuoti ėjimą galvoje. Kiekvienas smūgis, gynyba ir vienkartinė pagalba keičia rezultatą sveikais vienetais. Pavyzdžiui, įprastas smūgis (1) su Kiai (+1) į skydo dengiamą vietą (−1) atima 1 gyvybę. Tiksliai pasirinktas blokas sustabdytų visą smūgį.

## Ką verta parodyti vaikui

1. **Skrynia.** Pasirink, kaip laikysi ginklus, ir palygink vertes prieš patvirtindamas. Galvos apdangalas, kimono ir medalionas keičia rodiklius atskirai.
2. **Veidrodis.** Pasirink personažą ir draugą. Kiekvienas turi savo priedą. Mėgstamiausio draugo širdelės papildomos kovinės galios nesuteikia.
3. **Kova.** Pasirink smūgio ir bloko vietas. Jei laikai skydą, pažymėk dar vieną saugomą vietą. Jei laikai du ginklus, pažymėk kitą smūgio vietą.
4. **Ki.** Paspausk bet kurio žaidėjo Ki. Palygink likusias galias. Tikslus blokas ir sėkmingas pagrindinis smūgis duoda po 1 Ki. Tame pačiame ėjime gali gauti abu. Sukaupęs 3 Ki gali įjungti Kiai. Tą ėjimą Ki vėl bus 0, net jei varžovas užblokuos. Išsisukimas nuo pagrindinio Kiai smūgio nepadeda.
5. **Suvestinė.** Žiūrėk, į kurią vietą pataikei ir kas sustiprino ar susilpnino smūgį. Skydas dengia antrą vietą ir sumažina žalą 1. Jis nesuteikia papildomo Ki už bloką.

## Pagrindas

- Personažas pradeda turėdamas 7 gyvybes. Pradinis kimono duoda dar 1. Personažo ištvermė gali pridėti dar 1. Aukštesnis lygis savaime nedaugina žalos.
- Itin stiprus smūgis prideda 1 žalos tašką. Kiai prideda 1, su ilgu ginklu – 2. Viena laisva ranka suteikia 35 procentinius punktus prie itin stipraus smūgio tikimybės, ilgas ginklas – 15.
- Jei nepavyko pirmas smūgis, antru ginklu galima smogti į atsarginę vietą. Šis smūgis negali būti itin stiprus, jam netaikomas Kiai ir jis nekaupia Ki.
- Vienkartinę pagalbą gyvūnėliai suteikia, kai juos turi abu. Jei tuo pačiu būdu gali padėti ir augintinis, ir personažas, pirmiausia padeda augintinis.
- Jei po 15 ėjimų abu turi gyvybių, laimi turintis daugiau. Vienodas likutis arba abiejų pralaimėjimas vienu metu reiškia lygiąsias.

## Daiktai ir deriniai

| Ženklas | Kaip skaičiuojamos uždėtų daiktų žvaigždutės |
| --- | --- |
| Ugnis | Pirmi sėkmingi smūgiai atima po 1 gyvybę daugiau. Nuo 1 iki 6 žvaigždučių sustiprina vieną smūgį, 7–12 – du. |
| Vanduo | Pirmos 1–6 žvaigždutės prideda 1 gyvybę, 7–12 – dvi. |
| Žemė | Atsakomojo smūgio po tikslaus bloko tikimybė prasideda nuo 10 %. Kiekviena žvaigždutė prideda 7 procentinius punktus. |
| Vėjas | Išsisukimo tikimybė prasideda nuo 6 %. Žvaigždutė prideda 3 procentinius punktus. Šių žvaigždučių priedas negali viršyti 28 punktų. |
| Žaibas | Itin stipraus smūgio tikimybė prasideda nuo 8 %. Kiekviena žvaigždutė prideda 3 procentinius punktus. |

Keturi vieno ženklo daiktai prideda 1 gyvybę. Dvi skirtingų ženklų poros įjungia vieną iš dešimties derinių. Kovojant su draugu visi ženklai tampa trijų žvaigždučių. Trūkstamos vietos užpildomos skolintais ženklais. Jie suteikia to langelio priedą tik tai kovai ir nekeičia nuosavybės. Ginklo valdymo būdas išlieka.

## Kur keisti ir kaip patikrinti

Skaičius saugo `GT_LIFE` ir `gt_life_effect()` faile `app/game_types.php`. `gt_new_fight()` parenka taisykles pradedant kovą. Naujų kovų požymis yra `state.r.life`. Tęsiant kovą taisyklės imamos iš tos kovos duomenų. Senų kovų ir kitų žaidimo režimų gyvybių skalė lieka ankstesnė.

Patikros apima `07zzf-dojo-kovos-budai`, `07zzr-spirit-dojo`, `07zz-dojo-mainai` ir `07zy-dojo-busenos`. Keičiant balansą patikrink abi puses, pradinę aprangą, kovą su paskolintais daiktais, kelis vienu metu suveikiančius priedus, iš naujo atvertą kovą ir prarastą serverio atsakymą. Prieš galutinį balansavimą reikia ir tikrų žaidėjų bandymų. Atsitiktiniai ėjimai neparodo, ar žmonės supranta, kada verta saugoti Ki.
