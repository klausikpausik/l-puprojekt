# The Long Darki kaardiatlas

Ava `index.html` brauseris. Leht töötab ka ilma serveri ja internetiühenduseta: kaardipildid ja andmete varukoopia on projektis olemas. Internetiühenduse korral küsib leht GitHubi raw JSON otspunktidest piirkondade, kohtade ja asukohtade värskemaid andmeid.

- Maailmakaardil või vasakul nimekirjas klõpsa piirkonna nime, et avada detailkaart.
- Maailmakaardilt piirkonda liikudes suumib kaart valitud piirkonnale ja avab seejärel detailkaardi sujuva üleminekuga. Brauseri vähendatud liikumise eelistuse korral animatsiooni ei mängita.
- Piirkonna vaates klõpsa kohanime, et seda kohta suurendada. Suurendus töötab 441 kohaga 450-st; ülejäänud üheksa nime avavad piirkonna kaardi.
- Iga 450 kohanime klõpsamine avab pildiakna. 348 koha jaoks on eraldi asukohapilt. 9 Prepper Cache'i kasutavad selgelt märgitud üldpilti; Ice Cave'il on erikaart. Veel 89 kohta näitavad täpset kaardilõiku ja 3 Great Bear Highway kirjet näitavad piirkonnakaarti, sest nende täpsed koordinaadid puuduvad. Nimekirjas eristavad **PILT** ja **KAART** pildi tüüpi. Täpse fotota 102 kohta on kirjas `missing-location-photos.json` failis.
- 14 punkrit või punkriga seotud kohta on eraldi **PUNKRID** rühmas. Nende markerid on kaardil ruudukujulised. Üheksa piirkondlikku Prepper Cache'i kasutavad sama üldpilti, sest iga punkri eraldi fotot allikast ei leitud.
- Kaarti saab lohistada, kerimisrattaga suurendada ja nuppudega vaadet muuta.
- Otsing leiab piirkondi ja kohti. `/` avab otsingu, `Esc` sulgeb selle või viib maailmakaardile.

## Andmete uuendamine

API allikas: `https://raw.githubusercontent.com/mhellevang/longdarkmap/main/data/`. Kohalikud `regions.json`, `places_index.json` ja `place_boxes.json` on varukoopiad. Kui need failid on uuendatud, käivita `node build-data.js`, et uuendada brauseri jaoks `data.js`. Kui piirkonnakaardid muutuvad, tuleb uuendada ka `maps/` kataloogis olevad pildid. Asukohapiltide loendid on `location-images.json` ja `downloaded-place-images.json`; failid on `place-images/` kataloogis. `node build-data.js` kirjutab ka täpse fotota kohtade loendi.

Failide ja kõigi kohtade pildikatte kontrollimiseks käivita `node verify-atlas.js`.

Kaardikunsti autorid on [Krueger](https://steamcommunity.com/sharedfiles/filedetails/?id=2899955301) (maailmakaart) ja [HokuOwl](https://steamcommunity.com/sharedfiles/filedetails/?id=3255435617) (piirkonnakaardid). Kohanimede lähteallikas on [The Long Dark Wiki](https://thelongdark.fandom.com/wiki/Region). Koondandmed ja koordinaadid pärinevad projektist [longdarkmap](https://github.com/mhellevang/longdarkmap). The Long Dark kuulub Hinterland Studiole.

Enamik asukohapilte pärineb The Long Dark Wikist; kaks lisapilti pärinevad [Hinterlandi foorumist](https://hinterlandforums.com/forums/topic/5854-hole-outside-trappers-homestead/) ja [Hinterlandi arendusblogist](https://www.thelongdark.com/news/dev-diary-march-2021/). Iga pildiakna link viib selle täpse allika juurde.

Veebilehe kiri on kohalikult laaditud [Barlow ja Barlow Condensed](https://github.com/google/fonts/tree/main/ofl/barlowcondensed). Fondid on SIL Open Font License 1.1 litsentsiga; litsentsitekstid on `fonts/` kataloogis.
