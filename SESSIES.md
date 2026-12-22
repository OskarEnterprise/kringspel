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

| | Spelleider | Team | Ander team |
|---|---|---|---|
| Sessie starten (met de login van de HUB) | ja | | |
| Rondes starten, team verwijderen, sessie sluiten | ja | nee | nee |
| Een atelier besturen | nee | alleen het eigen | nee |
| Alle ateliers bekijken (met de code) | ja | ja | ja |

De database controleert dit zelf. Een team speelt altijd op de computer en in de browser waarmee het binnenkwam. Herladen mag, een andere browser of een privévenster niet.

De HUB-login bij het starten is een drempel, geen beveiliging: wie de code van de website kent, kan ze omzeilen.

## Een workshop geven

1. Klik op **Start een nieuwe sessie** en toon de code.
2. Teams vullen de code en een naam in en richten hun atelier in.
3. Start het spel. Na de quiz en na elke ronde zie je wie klaar is, en start jij de volgende ronde.
4. Klik na de eindstand op **Sluit de sessie en wis de gegevens**. Doe je dat niet, dan blijft de sessie in de database staan.

Laat teams een verzonnen naam kiezen en geen echte namen. De teamnamen en keuzes staan op servers van Google. Gebruik je dit met studenten, vraag dan bij de ICT-dienst na of dat mag.

## Zonder Firebase: op één netwerk

Zitten alle computers op hetzelfde netwerk, dan kan één laptop de server zijn. Maak daarvoor op die laptop de twee waarden in `online-config.js` leeg (`''`), anders gebruikt het spel toch Firebase. Start dan:

```bash
python3 tools/server.py --lan
```

Open op die laptop http://localhost:4178 om de sessie te starten. De andere teams surfen naar het adres dat in het venster verschijnt. Op schoolnetwerken is verkeer tussen toestellen vaak geblokkeerd, dus test dit vooraf. De sessies verdwijnen als de server stopt.
