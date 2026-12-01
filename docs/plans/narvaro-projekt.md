# Närvarorutor: projekt

Status: Planerad

Läget 2026-12-01: utkast till vision och syfte efter en intervju med Tobias.
Det finns ingen teknisk plan och ingen kod. Den tekniska planen skrivs när
Tobias ber om den.

Bygger på [narvaro-schemakoppling.md](narvaro-schemakoppling.md),
[narvaro-veckokarta.md](narvaro-veckokarta.md),
[narvaro-sparade-grupper.md](narvaro-sparade-grupper.md),
[narvaro-mina-pass.md](narvaro-mina-pass.md) och exporten
([narvaro-export.md](narvaro-export.md), [narvaro-excel.md](narvaro-excel.md)).

## 1. Vad användaren vill

> "Jag vill kunna starta projekt. När man startar ett projekt kan man lägga
> in vilka klasser som är med, och om de är med ihop/samtidigt eller var för
> sig, välja vilka lektionspass som hör till projektet och välja om det finns
> förindelade grupper."

## 2. Syfte

Ett projekt är ett **ämnesövergripande tema** som går över flera pass och
ofta flera klasser. I dag vet Närvarorutor inte att passen hör ihop. Varje
pass ställs in för sig (klasser, grupper), och i efterhand måste passen letas
fram ett och ett.

Ett projekt ska

1. **visa vilka pass som är projektets**, i kartan och på mobilen;
2. **ställa in passet av sig självt**: rätt klasser, projektets grupper och
   projektets namn, så att lektionen kan börja direkt;
3. **samla det som hänt**, så att anteckningar och närvaro för hela projektet
   går att exportera och följa per elev och per grupp.

Hur länge ett projekt pågår varierar mycket: från några pass till en termin.

## 3. Två exempel

**Dockteatern (pågår, ihop).** Rosa, Grund och Oliv är indelade i
klassöverskridande grupper. Under vissa heldagar och pass skriver grupperna
en pjäs, gör dockor, dekor och kuliss och framför till sist en dockteater.
Många av passen hålls av andra lärare.

- Klasserna visas ihop, i en lista.
- En indelning gäller alla pass.
- En heldag betyder att **varje pass** den dagen hör till projektet, var och
  ett med egna anteckningar men samma grupper.

**Historia (v. 45–49, var för sig).** Oliv och Rosa har haft historia varje
måndag, var för sig, med ett avslutande prov 2026-12-01.

- Klasserna visas var för sig: Olivs pass och Rosas pass.
- Passen följer en regel: måndagar, en viss tid, v. 45–49.

## 4. Begrepp

| Begrepp | Betyder |
|---|---|
| **Projekt** | Ett namn, klasser, ihop eller var för sig, en period, vilka pass som hör dit och eventuellt en indelning. |
| **Ihop** | Projektets klasser visas i en gemensam lista, med gemensamma grupper och en rubrik. Det motsvarar att välja flera klasser i dag (`combineSheets`). |
| **Var för sig** | Varje klass har sina egna rutor och, om projektet har grupper, sin egen indelning. Passen hör ändå till samma projekt. |
| **Projektpass** | Ett pass (`sessionKey`: datum, dag och kolumn) för en av projektets klasser som hör till projektet, enligt en regel eller för att det klickats in. |
| **Regel** | Ett sätt att peka ut många pass på en gång: veckodag och tid ("måndagar 08.30, v. 45–49") eller text i schemat ("Dockteater" i titel eller Innehåll). Regeln utgår från schemapasset, alltså rutan i schemaplaneraren. |
| **Projektets indelning** | En sparad indelning (se [narvaro-sparade-grupper.md](narvaro-sparade-grupper.md)). Ihop: en indelning. Var för sig: en per klass. |

## 5. Användningsfall

### 5.1 Starta ett projekt (på datorn)

1. Namn, t.ex. "Dockteater".
2. Klasser: Rosa, Grund, Oliv. Ihop eller var för sig.
3. Period: första och sista vecka. Projektet slutar av sig självt efter den
   sista veckan.
4. Pass, på något av tre sätt som går att blanda:
   - **veckodag och tid** (återkommande),
   - **text i schemat** (titel eller Innehåll),
   - **klicka i veckokartan**, pass för pass, eller en hel dag, som då tar
     med varje pass den dagen.

   Ett pass som en regel tagit med kan tas bort för sig, till exempel en
   inställd lektion. Regeln gäller ändå för de andra passen.
5. Förindelade grupper: ingen, en befintlig indelning eller en ny.

### 5.2 Under lektionen

- I kartan syns projektets pass tydligt, med projektets namn.
- När ett projektpass öppnas, i kartan eller på mobilen:
  - **visas projektets klasser**: ihop, alla i en lista; var för sig, den
    klass där ditt namn står i schemat, annars den du valde senast,
  - **läggs projektets indelning på** om passet saknar grupper (har passet
    redan grupper rörs de inte),
  - **öppnas läget Grupper**,
  - **står projektets namn i rubriken**, t.ex. "Dockteater · Tisdag 24/11 ·
    10.00-11.30".
- På mobilen gäller samma sak. Projekt skapas och ändras på datorn.

### 5.3 Andras pass

Många projektpass hålls av andra. **Ett projektpass blir inte ditt pass**:
Mina pass avgörs av schemat som i dag
([narvaro-mina-pass.md](narvaro-mina-pass.md)). Men passet hör till
projektet, och har någon tagit närvaro där (kryss i arket) kommer det med i
projektet.

### 5.4 I efterhand

- **Exportera projektet**: alla projektpass, även andras, när närvaron är
  tagen. **Kryssen räcker**: ett pass utan noteringar kommer med, så att det
  syns vem som var där och vem som missat. Text, Google Dokument och Excel.
- **Följa en elev** genom projektet: elevens närvaro, stämplar och
  noteringar pass för pass.
- **Följa en grupp** genom projektet: gruppens elever och deras noteringar
  pass för pass.

### 5.5 När projektet är slut

Projektet slutar efter sin sista vecka och ligger sedan i en lista över
avslutade projekt. Anteckningar och närvaro gallras med veckorna efter 365
dagar, som i dag. Exporten är sättet att spara dem längre.

När alla projektets veckor har gallrats ligger projektet kvar, med namn och
inställningar, tills användaren tar bort det. Det kan då användas som förlaga
till ett nytt projekt.

## 6. Vad som ingår och inte ingår

**Ingår**

- Skapa, ändra och ta bort projekt på datorn.
- Klasser, ihop eller var för sig, period, regler, klickade pass och pass
  som tagits bort ur en regel.
- Projektets indelning, som läggs på av sig själv.
- Projektpassens grupper sparas så länge veckan finns, utan gränsen på 40
  pass som gäller andra pass (`MAX_STORED_GROUP_SESSIONS`).
- Projektets namn i kartan, rubriken och exporten.
- Mobilen använder projekten (klasser, grupper, namn) men skapar dem inte.
- Export av ett projekt, med andras pass där närvaron är tagen.
- En vy för en elev och en grupp genom projektet.

**Ingår inte**

- Ändringar i Mina pass. Ett projektpass räknas inte som ditt.
- Ändringar för pass som inte hör till något projekt. Allt fungerar som i dag.
- Att spara något längre än 365 dagar. Projektets pass gallras med veckorna.
- Att skapa eller ändra projekt på mobilen.
- Att dela projekt med kollegor. Allt är per användare och krypterat.

## 7. Hur projekt hänger ihop med annat arbete

- **Sparade indelningar** ([narvaro-sparade-grupper.md](narvaro-sparade-grupper.md)):
  projektet pekar på en indelning (eller en per klass) i stället för att ha
  en egen kopia. Lägg på, Uppdatera och redigeringen fungerar då som de är.
  Förval av en indelning för återkommande pass sköts upp i den planen
  (avsnitt 10). Projekt är det förvalet.
- **Mina pass och passlistan i exporten** ([narvaro-mina-pass.md](narvaro-mina-pass.md)):
  projekt ändrar inte vems ett pass är. Passlistan kan få filtret
  `projekt:`. Den bör då visa projektets pass även när "Bara mina pass" är
  på, och även pass utan noteringar.
- **Excel-exporten** (`narvaro-excel-v2.md` på grenen
  `claude/narvaro-excel-mockuper`, upplägget är inte valt): "följa en elev"
  och "följa en grupp" liknar Elevkort och Pass i upplägg D. Ett projekt kan
  vara ett naturligt omfång för filen.

## 8. Beslut från intervjun

| Fråga | Beslut |
|---|---|
| Vad ett projekt är | Ett ämnesövergripande tema, som Dockteatern eller Historia. |
| Problemen det löser | Se projektets pass, slippa ställa in varje pass, hämta anteckningar. |
| Längd | Varierar mycket, från några pass till en termin. |
| Ihop och var för sig | Ihop är en lista med gemensamma grupper. Var för sig är en lista per klass. |
| Välja pass | Veckodag och tid, text i schemat och klick i kartan. Regeln utgår från schemapasset. |
| Pass som inte blev av | Kan tas bort ur projektet för sig. |
| Heldag | Varje pass den dagen hör till projektet, med egna anteckningar. |
| Vecka utan schema | Regeln hittar inga pass den veckan. Passen kan klickas in. |
| Förindelade grupper | En sparad indelning (ihop) eller en per klass (var för sig). Läggs på av sig själv när passet saknar grupper. |
| Öppna ett projektpass | Projektets klasser, läget Grupper och projektets namn i rubriken. |
| Var för sig, båda klasserna samtidigt | Den klass där ditt namn står i schemat, annars den som valdes senast. |
| Projektpass och Mina pass | Oberoende. Ett projektpass räknas inte som ditt. |
| Andras pass i exporten | Kommer med när arket har kryss, även utan noteringar. |
| I efterhand | Export, en elev genom projektet, en grupp genom projektet. |
| Gruppernas gräns på 40 pass | Gäller inte projektpass. Deras grupper sparas så länge veckan finns. |
| Pass utan projekt | Som i dag. |
| Mobilen | Använder projekt men skapar och ändrar dem inte. |
| Slut och gallring | Slutar efter sista veckan. Gallras med veckorna. Projektet ligger kvar tills det tas bort. |

## 9. Öppna frågor

1. **Flera projekt på samma pass.** Tobias vet inte än om det behövs.
   Planen bör inte göra det omöjligt.
2. **Klasser utan ark.** Vad visas när en av projektets klasser saknar ark en
   vecka, eller saknar passet i sitt ark?
3. **Var projekten sparas.** Troligen ett eget krypterat dokument, som
   `grupper`, eftersom ett projekt går över flera veckor och ska ligga kvar
   efter gallringen. Det kräver en ny nyckel i backendens `FIXED_KEYS`, och
   backend måste ut först. Avgörs i den tekniska planen.

## 10. Att väga in i den tekniska planen

Punkterna kommer från sessionen för sparade indelningar (2026-12-01).

1. **Lånade grupper.** Skrivs indelningen in i `groups` när ett projektpass
   öppnas, sparas den på varje enhet som visar passet. Det kan ge 409, och
   veckodokumentet växer. Ett alternativ är att räkna fram grupperna med
   `applyTemplate` när passet visas och spara först när användaren ändrar
   något i passet.
2. **Gränsen på 40 pass** sätts i `saveGroups` i `Narvaro.tsx`
   (`trimSessions(…, MAX_STORED_GROUP_SESSIONS)`). För att undanta
   projektpass måste den veta vilka `groupsKey` som hör till ett projekt.
   Med lånade grupper sparas de flesta projektpass inte alls, och då blir
   problemet mindre.
3. **Var för sig, en indelning per klass.** Anropa `applyTemplate` klass för
   klass med `combineSheets(sheets, [klass]).people` och spara under
   `groupsKey(pass, [klass])`. Kör den inte på alla klasser med en indelning
   per klass. Då kan matchningen på bara namnet (varv 2) placera elever i
   fel klass.
