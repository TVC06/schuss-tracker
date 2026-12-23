# Schuss tracker

Mobiele webapp voor schuss met vier spelers. Geen externe database, npm-installatie of externe afbeeldingen nodig.

## Installatie met Docker Compose

1. Kopieer `.env.example` naar `.env` in dezelfde map als `compose.yaml`.
2. Zet een uniek, willekeurig wachtwoord van minimaal 12 tekens bij `ADMIN_PASSWORD`. Gebruik bij voorkeur 24 of meer willekeurige letters en cijfers. Geef de bestandsrechten alleen aan de beheerder. Commit dit bestand nooit.
3. Pas eventueel `APP_NAME` aan. Compose geeft die naam bij de build door aan de app en het installatiebestand.
4. Start met `docker compose up -d --build`. Open op de server http://127.0.0.1:3003 en log in als **Thomas**. Gebruik voor andere spelers de registratieknop.

Docker publiceert poort 3003 op alle netwerkinterfaces met `3003:3003`. Voor een proxy op dezelfde server kun je dit beperken tot `127.0.0.1:3003:3003` in compose.yaml. Gebruik een reverse proxy met HTTPS op een eigen domein aan de root van de site. Zet daarvoor `SECURE_COOKIE=true` en voer opnieuw `docker compose up -d --build` uit. Als de proxy zelf in Docker draait, verbind de proxy en tracker met hetzelfde Docker-netwerk en stuur door naar `tracker:3003`. Stel de proxy in op een maximale aanvraaggrootte van minstens 128 KB. Beperk registratie via de proxy als de site alleen voor een besloten groep bedoeld is. Standaard mag iedereen die de site bereikt zich registreren.

Bij een wijziging van het beheerderswachtwoord worden de sessies van Thomas bij de volgende start ingetrokken. De naam Thomas is gereserveerd, ook met andere hoofdletters. Thomas kan elke groep zien en beheren.

## Spelen

- Elke nieuwe gebruiker begint met Mijn groep. Tik op de groepsnaam om te wisselen of een groep toe te voegen.
- Tik op je profiel voor een foto of om een bestaande gebruikersnaam aan je vriendenlijst toe te voegen. De lijst is persoonlijk en eenzijdig. Geef vrienden apart toegang via Groep. De eigenaar en Thomas kunnen de toegang weer intrekken.
- Tik links en rechts naast A en B. Kies een bestaande naam of voer een nieuwe naam in. Namen zijn binnen een groep uniek zonder onderscheid tussen hoofdletters en kleine letters. Geef naamgenoten een andere aanduiding. Scores zijn gekoppeld aan de naam in die groep. Een naam invullen verleent geen accountrechten.
- Tik op de winnende helft. Je kunt je keuze veranderen tot je op Indienen tikt. De vier namen blijven staan voor een revanche.
- Ranglijst toont individuele scores of gezamenlijke resultaten per duo, ongeacht de volgorde binnen een team. Winrate is het aantal zeges gedeeld door alle gespeelde partijen. Er is geen minimumaantal wedstrijden.
- Via Groep verberg en herstel je spelers. De andere spelers houden hun resultaten. Via Historiek kun je een foutieve partij verwijderen en eventueel opnieuw invoeren. Verwijderde partijen tellen voor niemand mee. Herstellen kan vanuit dezelfde lijst. Groepswijzigingen staan in het logboek. Gearchiveerde groepen zijn via de groepskiezer te herstellen. Archiveren wist geen persoonsgegevens.

## Gebruik op de gsm

Open de HTTPS-site eerst online, meld aan en wacht tot de mat geladen is. Kies in Safari via Delen voor Zet op beginscherm of in Chrome voor App installeren. Open ook de geïnstalleerde app de eerste keer online en log zo nodig opnieuw in.

Spelen, groepswijzigingen, de ranglijst en het logboek werken daarna lokaal. De wachtrij wordt bij verbinding, bij openen en elke 30 seconden in de actieve app verzonden. Een gesloten app synchroniseert bij de volgende opening. Elke wijziging heeft een eigen ID tegen dubbel tellen. Registratie, inloggen, uitloggen, foto’s en persoonlijk vriendenbeheer vereisen verbinding. Bij verlopen sessie opnieuw aanmelden met hetzelfde account. Tik op een foutmelding om een geweigerde wijziging te bekijken en opnieuw te proberen of weg te gooien. Controleer eerst of de uitslag al bestaat.

Gebruik een vertrouwd toestel. De lokale kopie blijft offline beschikbaar tot uitloggen. Wis geen browserdata en verwijder de app niet met openstaande wijzigingen. Opslagruimte van de browser is eindig. Een ingetrokken groepslid kan offline een oude kopie zien tot de volgende synchronisatie.

## Onderhoud en tests

De server is bedoeld voor kleinschalig gebruik met één container. Alle data staan in het volume `scores` in `/app/data/store.json`, inclusief wachtwoordhashes, sessies en foto’s. Maak geregeld een beveiligde back-up. Stop de service voor herstel. Gebruik geen `docker compose down -v` als je de gegevens wilt bewaren. Het systeem leest de volledige dataset in het geheugen en verstuurt per synchronisatie de toegankelijke groepen. Voor grote publieke installaties zijn een database en paginering aangewezen.

Met Node.js 24 kun je lokaal testen met `node test.mjs` en starten met `node --env-file=.env server.mjs`. Zet voor een lokale test zonder Docker ook `HOST=127.0.0.1` in .env. De tests gebruiken een tijdelijke opslagmap en poort 18599. De browser vereist localhost of HTTPS voor de offline functies.

## Delen en accountbeheer

Via Ranglijst → Delen maak je op je toestel een PNG van de volledige geselecteerde ranglijst met de actieve sortering, datum, namen en beschikbare profielfoto’s. Controleer het voorbeeld en kies Delen of PNG downloaden. Delen via de systeemdialoog hangt af van browser en toestel.

Via je profiel kun je na synchronisatie met je huidige wachtwoord je account verwijderen. Thomas kan via Accounts beheren andere accounts verwijderen zonder hun wachtwoord. Het vaste beheerdersaccount blijft bestaan. De server verwijdert het account, foto, vriendschappen en sessies. In groepen waar de gebruiker lid is of was krijgen overeenkomstige spelersnamen een vervangende naam. Een eerder aangemaakte gast met dezelfde naam kan daar ook onder vallen. Losse gastnamen in andere groepen blijven staan. De eerste overblijvende groepsgenoot wordt eigenaar. Groepen zonder leden worden gearchiveerd voor Thomas. Bestaande back-ups, gedeelde afbeeldingen en offline kopieën op andere toestellen worden niet op afstand gewist.

## Bereikbaarheid via een tunnel

Open /health op de publieke HTTPS-host en vergelijk met de uitvoer van `curl http://127.0.0.1:3003/health` op de Docker-host. Bij een werkende verbinding verschijnt JSON met ok en een actuele UTC-tijd. De app slaat deze route niet offline op. Bij een tunnel die zelf als container op hetzelfde Docker-netwerk draait is het interne doel doorgaans `http://tracker:3003`. Bij een tunnelproces op de Docker-host gebruik je `http://127.0.0.1:3003`.
