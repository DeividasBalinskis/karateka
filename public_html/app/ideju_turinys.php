<?php
// Vidinė klubo darbo medžiaga lietuvių kalba. Esami numeriai yra nuolatiniai.
// Naujas idėjas pridėti gale. Pakeitus eiliškumą nekeisti ID.
return json_decode(<<<'CLUBTEXT'
{
 "groups": [
  [
   "Mėnesio mokesčiai",
   "Pirmiausia pašalinkime klaidas, dėl kurių tenka perskaičiuoti sąskaitas arba skambinti tėvams.",
   [
    [
     "i01",
     "Trūkstami lankomumo žymėjimai",
     1,
     1,
     "Prieš skaičiuojant mokestį parodyti grupę ir dienas, kurioms nėra žymėjimų. Treneris galėtų atskirti atšauktą treniruotę nuo pamirštos.",
     "Sutarti, kuriame kalendoriuje fiksuojami pakeitimai."
    ],
    [
     "i02",
     "Kainos ir grupės pagal datą",
     1,
     3,
     "Vaikui pakeitus grupę arba mėnesio viduryje pakėlus kainą, išsaugoti ankstesnę kainą ir jos galiojimo laiką. Perskaičiavimas parodytų taikytą taisyklę.",
     "Pasirinkti, ar mėnesį dalyti pagal datas, ar pokytį taikyti kitą mėnesį."
    ],
    [
     "i03",
     "Pokyčiai nuo praėjusio mėnesio",
     1,
     1,
     "Prieš patvirtinant parodyti naujus mokėtojus, nulines sumas ir neįprastai pasikeitusius mokesčius su priežastimi. Iš eilutės būtų galima atidaryti lankomumą.",
     "Sutarti, nuo kokio pokyčio norite įspėjimo."
    ],
    [
     "i04",
     "Šeimos nuolaida su paaiškinimu",
     2,
     2,
     "Apskaičiuoti nuolaidą keliems vaikams pagal klubo taisyklę. Sąskaitoje parodyti pradinę kainą ir nuolaidą atskiromis eilutėmis.",
     "Pateikti du pavyzdžius, kai vaikai lanko skirtingas grupes."
    ],
    [
     "i05",
     "Narystės pauzės",
     2,
     2,
     "Suderintą ligos arba išvykos laikotarpį kartą pažymėti vaiko kortelėje. Prieš išrašant parodyti, kaip pasikeis mokestis.",
     "Aprašyti, kada ir kas gali patvirtinti pauzę."
    ],
    [
     "i06",
     "Juodraščių patvirtinimas grupei",
     2,
     2,
     "Vadovas matytų bendrą sumą ir gavėjų skaičių. Išimtis paliktų peržiūrai, o tvarkingus juodraščius patvirtintų kartu. Laiškams būtų atskiras patvirtinimas.",
     "Pirmiausia išbandyti su viena grupe ir bandomaisiais adresais."
    ]
   ]
  ],
  [
   "Įmokos ir apskaita",
   "Mažiau kopijavimo iš banko ir aiški istorija, kaip paskirstytas kiekvienas euras.",
   [
    [
     "i07",
     "Banko išrašo stulpelių atpažinimas",
     1,
     2,
     "Vieną kartą susieti banko stulpelius su suma, data, pavedimo numeriu ir paskirtimi. Kitą kartą failą įkelti be rankinio perdarymo.",
     "Užtenka stulpelių pavadinimų ir trijų išgalvotų eilučių."
    ],
    [
     "i08",
     "Nesutapusių pavedimų dėžutė",
     1,
     2,
     "Jei tėvai parašo tik vaiko vardą arba suklysta nurodydami numerį, pasiūlyti galimas sąskaitas ir parodyti priežastį. Sprendimą patvirtintų žmogus.",
     "Pateikti kelis tipinius blogai užrašytos paskirties pavyzdžius be tikrų vardų."
    ],
    [
     "i09",
     "Vienas pavedimas kelioms sąskaitoms",
     1,
     3,
     "Vieną 60 € įmoką leisti paskirstyti, pavyzdžiui, 35 € ir 25 € dviem vaikams. Sistema tikrintų, kad paskirstyta suma neviršytų gautos.",
     "Sutarti, kaip tvarkyti likutį, kai mokėtojas nenurodo paskirstymo."
    ],
    [
     "i10",
     "Permokos perkėlimas",
     2,
     3,
     "Brolis galėtų užskaityti likutį kitam mėnesiui. Tėvai matytų, iš kur atsirado kreditas ir kur jis panaudotas. Taisymas išlaikytų istoriją.",
     "Su buhalteriu pasirinkti, kada galima užskaityti ir kas tai patvirtina."
    ],
    [
     "i11",
     "Saugūs mokėjimo priminimai",
     2,
     2,
     "Rodyti pradelstų sąrašą pagal dienas, patikrinti likutį prieš pat siuntimą, praleisti nesutikrintas ar ginčijamas sąskaitas. Viena žinutė šeimai su peržiūra.",
     "Pasirinkti laukimo laiką ir priminimo tekstą. Siuntimas tik po patvirtinimo."
    ],
    [
     "i12",
     "Mėnesio uždarymas buhalteriui",
     2,
     2,
     "Vienoje suvestinėje pateikti išrašyta, apmokėta, permokėta, anuliuota ir nesutikrinta. Uždaryto mėnesio pataisoms reikalauti priežasties.",
     "Paprašyti buhalterio parodyti norimą suvestinės formą be asmens duomenų."
    ],
    [
     "i13",
     "Apmokėjimas iš paskyros",
     3,
     3,
     "Kai pavedimų apskaita bus patikrinta, išbandyti pasirinkto mokėjimų teikėjo bandomąjį atsiskaitymą. Tėvams rodyti aiškią būseną, klubui tikrinti grąžinimus ir pakartotinius pranešimus.",
     "Klubui reikės pasirinkti teikėją. Pradėti tik jo bandomojoje aplinkoje."
    ]
   ]
  ],
  [
   "Klubo kasdienybė",
   "Vadovas mato, ką konkrečiai reikia padaryti šiandien, ir gali perduoti darbą kitam.",
   [
    [
     "i14",
     "Pasidalyti paruošimo darbus",
     1,
     1,
     "Šalia 17 paruošimo punktų pasirinkti atsakingą asmenį, terminą ir būseną „Laukiame“. Kiekvienas galėtų atsidaryti tik savo sąrašą.",
     "Sutarti, kas tvarko finansus, kas mokymus, kas svetainės nustatymus."
    ],
    [
     "i15",
     "Šiandienos išimtys",
     1,
     2,
     "Viename lange rodyti penkias skubiausias situacijas, pavyzdžiui, nepasirinktą mokėtoją arba nepatvirtintą egzaminą. Kiekviena eilutė vestų tiesiai į pataisymo vietą.",
     "Pasirinkti, ką pirmiausia nori matyti vadovas ir treneris."
    ],
    [
     "i16",
     "Savaitės santrauka vadovui",
     2,
     1,
     "Pirmadienį pačiame valdyme palyginti bandomąsias treniruotes, aktyvius narius, lankomumą ir neužbaigtus mokėjimus su ankstesne savaite.",
     "Sutarti, kurie trys rodikliai keičia jūsų sprendimus."
    ],
    [
     "i17",
     "Bandomosios treniruotės tęsinys",
     2,
     2,
     "Po pirmo apsilankymo treneriui parodyti trumpą pasirinkimą „Prisijungė“, „Dar galvoja“ arba „Susisiekti“. Antrą kartą šeimai nerašyti, jei tai jau padarė kitas treneris.",
     "Nuspręsti, po kiek dienų verta susisiekti."
    ],
    [
     "i18",
     "Pavaduojančio trenerio langas",
     2,
     2,
     "Pavadavimo laikui suteikti tos treniruotės sąrašą ir lankomumo žymėjimą. Pasibaigus treniruotei laikina prieiga baigtųsi.",
     "Įvardyti, kas suteikia pavadavimą ir kiek laiko jis galioja."
    ],
    [
     "i19",
     "Pristatymo klaidų sąrašas",
     2,
     2,
     "Jei laiškas grįžta, prie gavėjo parodyti priežastį ir veiksmą patikrinti adresą. Uždelstas laiškas nepatektų į pakartotinį siuntimą automatiškai.",
     "Patikrinti, kokius pranešimus palaiko klubo pašto paslauga."
    ]
   ]
  ],
  [
   "Šeimos paskyra",
   "Tėvai iš karto supranta, ką reikia padaryti ir kurio vaiko informacija rodoma.",
   [
    [
     "i20",
     "Viena šeimos savaitė",
     2,
     2,
     "Viename kalendoriuje rodyti abiejų vaikų treniruotes, išvykas ir egzaminus. Persidengiant laikams perspėti apie skirtingas vietas.",
     "Susitarti dėl kalendoriuje rodomų įvykių."
    ],
    [
     "i21",
     "Mokėjimų klausimas prie sąskaitos",
     2,
     1,
     "Tėvai galėtų pasirinkti „Jau sumokėjau“ arba „Klausimas dėl sumos“. Vadovas matytų susietą sąskaitą, o žinutė nekeistų likučio.",
     "Parinkti darbuotoją, kuris atsako už tokius klausimus."
    ],
    [
     "i22",
     "Prieš pirmą treniruotę",
     2,
     1,
     "Tėvams parodyti trumpą sąrašą su konkrečios salės įėjimu, apranga ir atvykimo laiku. Po pirmo apsilankymo kortelė susitrauktų.",
     "Kiekvienai salei pateikti po vieną įėjimo nuotrauką ir trumpą instrukciją."
    ],
    [
     "i23",
     "Vaiko paskyros peržiūra",
     2,
     2,
     "Treneris galėtų pasirinkti bandomąjį profilį pagal amžių ir diržą, kad pamatytų, ar jo ką tik paskelbtą turinį ras vaikas.",
     "Naudoti tik išgalvotus profilius ir išjungti siuntimą."
    ],
    [
     "i24",
     "Registracija atsilaisvinus vietai",
     3,
     2,
     "Kai užsipildo stovykla ar renginys, sudaryti laukiančiųjų eilę ir pasiūlyti vietą kitai šeimai ribotam laikui.",
     "Nurodyti pirmenybės ir pasiūlymo galiojimo taisykles."
    ]
   ]
  ],
  [
   "Mokymai ir egzaminai",
   "Vienas kelias nuo pirmos pamokos iki sertifikato, su trenerio sprendimu svarbiausiuose žingsniuose.",
   [
    [
     "i25",
     "Programos spragos pagal diržą",
     1,
     2,
     "Lentelėje kiekvienam diržui parodyti matomų pamokų, reikalavimų, tinkamų klausimų ir kainos būseną. Spustelėjus tuščią langelį atsidarytų redagavimas.",
     "Įvardyti, kurie diržai turi turėti teorijos testą ir kuriems jo nereikia."
    ],
    [
     "i26",
     "Patvirtinti diržą iš protokolo",
     1,
     2,
     "Po egzamino parodyti esamą ir siūlomą diržą kiekvienam išlaikiusiam nariui. Neatitikimus palikti rankinei peržiūrai. Pakartotinis paspaudimas negalėtų pakelti antrą kartą.",
     "Patvirtinti, kas sprendžia dėl nestandartinių perėjimų, ypač tarp 10 ir 9 kyu."
    ],
    [
     "i27",
     "Egzamino dienos sąrašas",
     2,
     2,
     "Treneris matytų registraciją, atvykimą, teorijos būseną, rezultatą ir ar išspausdintas sertifikatas. Finansinius laukus matytų tik įgalioti darbuotojai.",
     "Susitarti, kurių žingsnių reikia iki starto."
    ],
    [
     "i28",
     "Keli sertifikato maketai",
     2,
     2,
     "Išsaugoti atskirus maketus pagal diržą arba renginį. Prieš spausdinant visą grupę parodyti ilgiausią vardą ir perspėti apie netelpantį tekstą.",
     "Pateikti tuščius maketus ir pavyzdį su išgalvotu ilgu vardu."
    ],
    [
     "i29",
     "Pažymėjimų istorija",
     3,
     2,
     "Išsaugoti, su kuria maketo versija išduotas pažymėjimas, ir kas jį pakeitė. Pakartotinai spausdinant išlaikyti ankstesnį vaizdą.",
     "Nustatyti, kam leidžiama taisyti ir išduoti pakartotinai."
    ],
    [
     "i30",
     "Penkių minučių kartojimas",
     2,
     2,
     "Vaikui pasiūlyti tris trumpas užduotis iš silpnesnių temų ir nuorodą į atitinkamą pamokos vietą. Po savaitės pakartoti tik sunkiausias temas.",
     "Treneris susieja klausimų temas su pamokomis."
    ],
    [
     "i31",
     "Klausimai, kuriuos verta peržiūrėti",
     3,
     1,
     "Jei dauguma mokinių nuolat klysta ties tuo pačiu klausimu, treneriui parodyti jo formuluotę ir susijusią pamoką. Suvestinę skaičiuoti tik pakankamai didelei grupei.",
     "Sutarti, kada klausimą perduoti peržiūrai."
    ]
   ]
  ],
  [
   "Patikimas paleidimas",
   "Lengviau išbandyti visą kelią ir pastebėti, jei kas nors vėl sugenda.",
   [
    [
     "i32",
     "Bandomoji šeima vienu paspaudimu",
     1,
     2,
     "Tik teste sukurti išgalvotą šeimą, du vaikus, lankomumą ir vieną egzaminą. Leisti iš naujo pradėti tik šį scenarijų. Visus laiškus nukreipti į vietinę peržiūrą.",
     "Pasirinkti du tipiškus klubo atvejus. Svarbu atskirti nuo tikrų įrašų."
    ],
    [
     "i33",
     "Versijos būklė administratoriui",
     2,
     1,
     "Testo valdyme parodyti veikiančią versiją, ar baigtas duomenų atnaujinimas ir kas pasikeitė nuo paskutinio apsilankymo.",
     "Sutarti, kuriai rolei rodyti techninius perspėjimus."
    ],
    [
     "i34",
     "Greita būtinųjų veiksmų patikra",
     1,
     2,
     "Kiekvienai laidai tikrinti tėvų prieigą, PDF, įmoką, mokymus, pažymėjimą ir meniu telefone. Visą „Dojo“ rinkinį vykdyti atskirai su izoliuotais duomenimis.",
     "Atskirti bendros duomenų bazės reikalaujančius testus ir susitarti, kurios klaidos stabdo diegimą."
    ],
    [
     "i35",
     "Atkūrimo repeticija",
     2,
     2,
     "Iš bandomosios atsarginės kopijos atkurti atskirą aplinką, patikrinti sąskaitų sumas ir sertifikato foną. Rodyti paskutinio sėkmingo bandymo datą.",
     "Sutarti dėl bandymų dažnio ir izoliuotos vietos."
    ],
    [
     "i36",
     "Tiksli veiksmų istorija",
     2,
     2,
     "Vadovui rodyti mokėtojo pakeitimus, įmokų atšaukimus, rezultatų ir teisių pataisas su laiku bei priežastimi. Paiešką riboti pagal teises.",
     "Apibrėžti, kuriuos veiksmus stebėti ir kiek laiko saugoti."
    ]
   ]
  ]
 ],
 "guide": [
  [
   "g01",
   "Nuo ko pradėti",
   "Abu administratoriai mato tą patį 17 punktų sąrašą. Geltoni įrašai veda ten, kur trūksta duomenų.",
   [
    "Prisijunkite paskyra su atsarginių kopijų teisėmis. Skiltyje „Atsarginės kopijos ir sistema“ patikrinkite, ar tarp importuotų failų yra 069_idejos.sql.",
    "„Klubo paruošime“ spauskite gelsvą pavadinimą, tada eilutės pavadinimą su rodykle. Įrašę duomenis grįžkite ir pažymėkite, kad patikrinote. Paruošimo žymos bendros, o šiame gide nuomonę galite palikti kiekvienas atskirai.",
    "Klubo vadovas su buhalteriu patikrina pavadinimą, kodą, adresą, IBAN, PVM duomenis, seriją, kitą sąskaitos numerį ir terminą. Patvirtina grupių bei egzaminų kainas, paskiria atsakingą už įmokas ir pasirašantį žmogų.",
    "Svetainės administratorius ir treneris patikrina šeimų ryšius, darbuotojų teises, kopijas ir el. paštą. Pasiruošia sertifikato maketą, pamokas ir testus. Bandymams naudokite išgalvotą šeimą."
   ],
   {
    "Klubo paruošimas": "admin/parengtis.php",
    "Kopijos ir sistema": "admin/kopijos.php"
   },
   {
    "setup": "Bendras paruošimo sąrašas"
   }
  ],
  [
   "g02",
   "Sąskaitos ir įmokos",
   "Pradėkite nuo vienos grupės ir vienos bandomosios šeimos. Prieš tvirtindami nuimkite PDF siuntimo varnelę.",
   [
    "Skiltyje „Rekvizitai“ įrašykite klubo duomenis. Pakeitimai taikomi būsimoms sąskaitoms.",
    "Atverkite „Mėnesio mokestį“, pasirinkite grupę ir mėnesį. Pagal lankomumą taikoma grupės treniruotės kaina ir nustatyta riba. Jei mokestis fiksuotas, įrašykite sumą vienam nariui. Patikrinkite mokėtojus ir sumas.",
    "Sukurkite juodraščius. Peržiūrėkite kiekvienos šeimos PDF. Patvirtinant suteikiamas numeris. Tėvai mato jų paskyrai priskirtas patvirtintas ir sutikrintas sąskaitas bei pavedimo informaciją.",
    "Seną sąskaitą ar jau apmokėto užsakymo sąskaitą pirmiau sutikrinkite su išrašu. Įrašykite faktinę įmoką, datą ir pavedimo numerį. Patikrinkite dalinio mokėjimo likutį ir permoką.",
    "Kelias įmokas įrašykite per „Įmokų importą“. Atsisiųskite CSV pavyzdį, naudokite jo stulpelius, prieš patvirtindami patikrinkite peržiūrą. Klaidingą įrašą atšaukite nurodę priežastį. Tai nekeičia banko pavedimo. Automatinio ryšio su banku ir atsiskaitymo internetu dar nėra."
   ],
   {
    "Rekvizitai": "admin/saskaitos.php?skiltis=rekvizitai",
    "Mėnesio mokestis": "admin/saskaitos.php?skiltis=menesio",
    "Įmokų importas": "admin/saskaitos.php?skiltis=importas"
   },
   {
    "bill": "Nauja sąskaitų suvestinė",
    "before": "Ankstesnis vaizdas palyginimui"
   }
  ],
  [
   "g03",
   "Sertifikatas iš PSD",
   "Paruoškite tuščią A4 foną ir vieną bandomąjį spaudinį. Šablonas bendras visiems egzaminams.",
   [
    "Pasidarykite PSD kopiją. Paslėpkite kintamą vardą, diržą, datą ir pasirašančio žmogaus vardą. Palikite dekorą, logotipą ir pastovų tekstą ant nepermatomo A4 fono.",
    "Spauskite „Pasirinkti foną“. Tinka 8 bitų RGB PSD su suderinamumo peržiūra ir be papildomų kanalų. Jei failas neatsidaro, eksportuokite PNG arba JPG. Rekomenduojamas dydis 2480 × 3508 taškai arba atvirkščiai. Į serverį keliauja tik spaudai paruoštas JPG.",
    "Įrašykite, kas pasirašo. Nutempkite tekstą peržiūroje, patikrinkite vietas ir išsaugokite.",
    "Atverkite „Egzaminai“, pasirinkite egzaminą, jo protokolą ir „Sertifikatai išlaikiusiems“. Peržiūrėkite ilgiausią vardą bei diržą, išsaugokite PDF arba spausdinkite. Laiškai automatiškai nesiunčiami."
   ],
   {
    "Pasirinkti foną": "admin/sertifikatai.php",
    "Egzaminai": "admin/egzaminai.php"
   },
   {
    "cert": "Šablono įkėlimo vieta"
   }
  ],
  [
   "g04",
   "Mokymai ir egzaminai",
   "Patikrinkite kelią nuo pamokos iki testo prisijungę bandomojo mokinio arba šeimos paskyra.",
   [
    "Treneris paruošia diržų programą, vaizdo pamokas, pratimus, klausimus ir teisingus atsakymus. Patikrinkite, ar paskelbta pamoka matomame aplanke ir ar testas turi tinkamų klausimų.",
    "Egzaminų skiltyje įveskite kainas pagal diržą ir pavedimo informaciją. Bandomąją medžiagą patikrinkite prieš publikuodami. Perkėlę rezultatus patikrinkite diržą nario kortelėje.",
    "Vaikui „Mokymuose“ pasiekiamos pamokos, užduotys, pasiruošimas egzaminui ir testai. Jei šeimoje du vaikai, pasirinkite antrą ir patikrinkite jo pažangą pereidami tarp skilčių.",
    "Renginiai pasiekiami prie naujienų. Žaidimai, lygis, XP ir lyderiai yra „Dojo“."
   ],
   {
    "Diržų programa": "admin/programa.php",
    "Pamokos": "pamokos.php?tvarkyti=1",
    "Testai": "admin/testai.php",
    "Kainos": "admin/egzaminai.php#kainos"
   },
   {
    "learn": "Šeimos mokymų langas"
   }
  ]
 ]
}
CLUBTEXT
,true,512,JSON_THROW_ON_ERROR);
