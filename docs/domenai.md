# Domenai: ltkf.lt ir Budo subdomenas

Būsena: **paruošta Deividui** (2026-12-06). Gyva karateka.lt šie žingsniai neliečia.
Sprendimas (decisions.md, 2026-11-21): ltkf.lt = papildomas domenas karateka hostinge. Budo - karateka subdomene (veliau.md).

## 1. Budo subdomenas (5 min, saugu)

Vardas: `varzybos.karateka.lt` (siūlymas; jei kitas - rašyk). Daroma taip pat, kaip buvo sukurtas `test.karateka.lt`.

1. **domenai.lt** → prisijungti → *Paslaugos* / *Hostingas* → **Valdymo panelė (cPanel)**.
2. cPanel → *Domenai* (*Domains*) → **Sukurti naują domeną** (*Create A New Domain*; senesnėje panelėje *Subdomains*).
3. *Domain*: `varzybos.karateka.lt`. **Nuimti** varnelę *Share document root* (kitaip rodys gyvą karateka.lt).
   *Document Root*: `domains/varzybos.karateka.lt/public_html` → *Submit*.
4. cPanel → *SSL/TLS Status* → pažymėti `varzybos.karateka.lt` → **Run AutoSSL** (kad veiktų https).
5. Pokalbyje: **„subdomenas yra“**. Aplankas lieka tuščias, kol aš paruošiu Budo įkėlimą (atskiras darbas, planas pirma).

## 2. ltkf.lt prie karateka hostingo

### 2a. Pirma patikrinti (prisijungus ten, kur registruotas ltkf.lt)
- *DNS* / *Vardų serveriai*: kokie dabar? Ar yra **MX** įrašai (el. paštas, pvz. `...@ltkf.lt`)?
- Ar ltkf.lt dabar rodo kokią nors svetainę?
- Parašyk man atsakymus. Jei el. paštas yra - jo nelaužom (žr. 2c B variantą).

### 2b. Pridėti domeną hostinge (saugu: kol DNS nepakeisti, niekas nepasikeičia)
1. cPanel → *Domenai* → **Sukurti naują domeną** → *Domain*: `ltkf.lt`.
2. **Nuimti** *Share document root*. *Document Root*: `domains/ltkf.lt/public_html` → *Submit*.

### 2c. Nukreipti ltkf.lt (tik kai parašysiu „galima jungti“)
LTKF kodas dar priklauso nuo karateka.lt (nustatymai, prisijungimas, keliai) - tai D6 4 dalis, mano darbas.
Kol jis nepadarytas, ltkf.lt rodytų tuščią aplanką.

- **A variantas (nėra el. pašto):** registratoriaus panelėje pakeisti *vardų serverius* (*Nameservers*) į tuos pačius,
  kuriuos naudoja karateka.lt (domenai.lt → *Domenai* → karateka.lt → *Vardų serveriai*). Įsigalioja per kelias valandas, iki 24 h.
- **B variantas (yra el. paštas):** vardų serverių nekeisti. *DNS įrašuose* pakeisti tik `A` įrašus `ltkf.lt` ir `www`
  į hostingo IP (cPanel dešinėje: *Shared IP Address*). **MX įrašų neliesti.**
- Po to: cPanel → *SSL/TLS Status* → `ltkf.lt` ir `www.ltkf.lt` → **Run AutoSSL**.

## 3. Įkėlimas iš GitHub (vėliau, kai paprašysiu)
Dabartinė FTP paskyra `ikelimas` mato tik test aplanką. Naujiems aplankams reikės atskirų FTP paskyrų
(kaip `docs/github-domenai.md`, tik kitas *Directory*). Slaptažodžiai - tik GitHub paslaptyse.
