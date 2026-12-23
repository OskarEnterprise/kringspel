# Sessies koppelen aan een database

GitHub Pages kan zelf niets bewaren. Om teams vanaf verschillende computers samen te laten spelen, gebruikt Kringspel een gratis **Firebase Realtime Database** van Google. Je stelt dat één keer in.

**Dit is al gebeurd.** Het project heet `kringspel`, de database staat in België en `online-config.js` is ingevuld. De stappen hieronder heb je alleen nodig als je naar een ander Google-account verhuist.

## Instellen

1. Ga naar [console.firebase.google.com](https://console.firebase.google.com), meld je aan met een Google-account en maak een project, bijvoorbeeld `kringspel`. Google Analytics heb je niet nodig.
2. Open **Realtime Database** en klik op **Create Database**. Kies locatie **Belgium (europe-west1)** en **locked mode**.
3. Open het tabblad **Rules**. Vervang alles door de inhoud van `database.rules.json` en klik op **Publish**.
4. Open **Authentication**, klik op **Get started** en zet bij **Sign-in method** de optie **Anonymous** aan. Spelers merken hier niets van: elke computer krijgt een eigen sleutel.
5. Open **Project settings** (het tandwiel) en voeg onder **Your apps** een web-app toe. Je krijgt een blok met `apiKey` en `databaseURL`.
6. Zet die twee waarden in `online-config.js` en upload dat bestand naar GitHub. Staat `databaseURL` er niet bij? Je vindt het adres bovenaan bij Realtime Database.

De `apiKey` mag openbaar zijn. Hij zegt alleen welk project het is. De regels uit stap 3 bepalen wat iemand mag.

## Wie mag wat?

| | Master | Team | Ander team |
|---|---|---|---|
| Sessie starten (met het masterwachtwoord) | ja | | |
| Rondes starten, tussenstand tonen, team verwijderen, spel stoppen, sessie sluiten | ja | nee | nee |
| Een atelier besturen | nee | alleen het eigen | nee |
| Alle ateliers en berichten bekijken (met de code) | ja | ja | ja |
| Berichten sturen (tijdens de tussenstand en op het einde) | nee | alleen in eigen naam | nee |
| Berichten uit- en aanzetten | ja | nee | nee |

De database controleert dit zelf. Een team speelt altijd op de computer en in de browser waarmee het binnenkwam. Herladen mag, een andere browser of een privévenster niet.

Het masterwachtwoord is `master`. Je wijzigt het in `data.js` bij `MASTER_PASSWORD`. Het is een drempel, geen echte beveiliging: `data.js` staat openbaar online, dus wie de code opent, kan het lezen. Wie het kent, kan een eigen sessie starten, maar geen lopende sessie overnemen.

## Een workshop geven

1. Klik op **Meld je aan als master**, vul het wachtwoord in en klik op **Start een nieuwe sessie**. Toon de QR-code of de code. Klik op de QR-code om hem groot te tonen.
2. Teams scannen de QR-code met hun gsm of vullen de code in. Ze kiezen een naam en richten hun atelier in.
3. Start het spel. Elk team krijgt eerst de uitleg in acht stappen en dan de quiz. Je ziet per team de coins, de circulariteit en wie klaar is. Klik na elke ronde op **Toon de tussenstand** en daarna op **Start ronde …**. Een team dat nog bezig is, houdt zijn aankopen, maar kan die ronde niets meer kopen.
4. Teams kunnen tijdens de tussenstand en op het einde berichten sturen, niet tijdens een ronde. Wil je dat niet, klik dan bij **Beheer** op **Berichten uitzetten**. Dat kan op elk moment.
5. Klik na de eindstand op **Sluit de sessie en wis alles**. Laat teams eerst hun berichten sturen: na het sluiten kan dat niet meer. Doe je dat niet, dan blijft de sessie in de database staan.

Ging het venster van de master dicht? Open de site opnieuw op dezelfde computer en in dezelfde browser. Lukt dat niet vanzelf, meld je dan aan als master en kies **Ga verder met sessie …**.

## Meerdere sessies tegelijk

Dat kan. Elke sessie heeft een eigen code, teams en berichten. Klik als master op **Start nog een sessie**: die opent in een nieuw tabblad. Hou per sessie één tabblad open. Een mastertabblad op de achtergrond pauzeert en is weer bij zodra je het opent; de teams spelen intussen verder. Een andere begeleider kan ook op een eigen computer een sessie starten.

Het gratis plan van Firebase laat 100 verbindingen tegelijk toe. Elk team en elke master telt voor één verbinding.

## Privacy

Laat teams een verzonnen naam kiezen en geen echte namen. De teamnamen, keuzes en berichten staan op servers van Google. Gebruik je dit met studenten, vraag dan bij de ICT-dienst na of dat mag.

## Zonder Firebase: op één netwerk

Zitten alle computers op hetzelfde netwerk, dan kan één laptop de server zijn. Maak daarvoor op die laptop de twee waarden in `online-config.js` leeg (`''`), anders gebruikt het spel toch Firebase. Start dan:

```bash
python3 tools/server.py --lan
```

Open op die laptop http://localhost:4178 om de sessie te starten. De andere teams surfen naar het adres dat in het venster verschijnt. Op schoolnetwerken is verkeer tussen toestellen vaak geblokkeerd, dus test dit vooraf. De sessies verdwijnen als de server stopt.
