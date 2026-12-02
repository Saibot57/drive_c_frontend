# Närvarorutor: projekt

Status: Pågår

Läget 2026-12-01: vision och syfte (avsnitt 1–9) efter en intervju med
Tobias, och den tekniska planen (avsnitt 10–21). Steg 0 (backend) är byggt
2026-12-01 (backend #62) och ska ut före frontend. Alla steg 1–7 är byggda
2026-12-01 (#301). De två öppna frågorna är besvarade (avsnitt 9). Kvar är
Tobias prov mot riktig backend (avsnitt 20).

Bygger på [narvaro-schemakoppling.md](narvaro-schemakoppling.md),
[narvaro-veckokarta.md](narvaro-veckokarta.md),
[narvaro-sparade-grupper.md](narvaro-sparade-grupper.md),
[narvaro-mina-pass.md](narvaro-mina-pass.md) och exporten
([narvaro-export.md](narvaro-export.md), [narvaro-excel.md](narvaro-excel.md)).
Planen ska gå att lämna till en ny session: det som behövs står här eller i
filerna den pekar på.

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
| **Öppnat projekt** | Ett projekt som kartan och mobilen visar just nu. Då syns alla projektets pass, även andras. |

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

- **Öppna projektet** (i listan över projekt, eller i mobilens passval). Då
  visar kartan och mobilens passchip projektets pass, även de som hålls av
  andra. Utan öppnat projekt gäller Mina pass / Alla som i dag, och andras
  projektpass döljs i Mina pass.
- I kartan står projektets namn på projektpassen.
- När ett projektpass öppnas, i kartan eller på mobilen:
  - **visas projektets klasser**: ihop, alla i en lista; var för sig, den
    klass där ditt namn står i schemat, annars den du valde senast,
  - **visas projektets indelning** om passet saknar grupper (har passet
    redan grupper gäller de),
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
- **Följa en elev** genom projektet, i projektets egen vy: elevens närvaro,
  stämplar och noteringar pass för pass.
- **Följa en grupp** genom projektet, i samma vy: gruppens elever och deras
  noteringar pass för pass.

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
- Projektets indelning, som visas av sig själv.
- Projektpassens grupper sparas så länge veckan finns, utan gränsen på 40
  pass som gäller andra pass (`MAX_STORED_GROUP_SESSIONS`).
- Projektets namn i kartan, rubriken och exporten.
- Öppna ett projekt, så att kartan och mobilen visar dess pass.
- Mobilen använder projekten (öppna, klasser, grupper, namn) men skapar dem
  inte.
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
  projekt ändrar inte vems ett pass är. Passlistan får filtret `projekt:`,
  som visar projektets pass även när "Bara mina pass" är på, och även pass
  utan noteringar.
- **Excel-exporten** (`narvaro-excel-v2.md` på grenen
  `claude/narvaro-excel-mockuper`, upplägget är inte valt): "följa en elev"
  och "följa en grupp" liknar Elevkort och Pass i upplägg D. Kolumnen
  Projekt (avsnitt 16) behöver komma med i det upplägg som väljs.
- **Hela dagen** (grenen `claude/narvaro-hela-dagen`, inte i `main`
  2026-12-01): ändrar när Hela dagen väljs och hur den syns. Avsnitt 15.2
  ändrar också hur heldagar ritas i kartan. Den som bygger steg 5 läser in
  den grenen först, om den kommit in i `main`.

## 8. Beslut från intervjun

| Fråga | Beslut |
|---|---|
| Vad ett projekt är | Ett ämnesövergripande tema, som Dockteatern eller Historia. |
| Problemen det löser | Se projektets pass, slippa ställa in varje pass, hämta anteckningar. |
| Längd | Varierar mycket, från några pass till en termin. |
| Ihop och var för sig | Ihop är en lista med gemensamma grupper. Var för sig är en lista per klass. |
| Välja pass | Veckodag och tid, text i schemat och klick i kartan. Regeln utgår från schemapasset. |
| Text i schemat | Texten får stå var som helst i titeln eller Innehåll, och `*` är vad som helst (`Dockteater*`, `Dock*teater`), som i exportens sökning. Tillagt 2026-12-01 (#302). |
| Pass som inte blev av | Kan tas bort ur projektet för sig. |
| Heldag | Varje pass den dagen hör till projektet, med egna anteckningar. Kartan visar en ruta per pass. |
| Vecka utan schema | Regeln hittar inga pass den veckan. Passen kan klickas in. |
| Förindelade grupper | En sparad indelning (ihop) eller en per klass (var för sig). Visas av sig själv när passet saknar grupper. |
| Öppna ett projektpass | Projektets klasser, läget Grupper och projektets namn i rubriken. |
| Var för sig, båda klasserna samtidigt | Den klass där ditt namn står i schemat, annars den som valdes senast. |
| Flera projekt på samma pass | Ja. Grupperna tas från det projekt som började först. |
| Ihop i exporten | Alltid ett stycke per pass, med eller utan grupper. |
| Projektpass och Mina pass | Oberoende. Ett projektpass räknas inte som ditt och döljs i Mina pass, utom när projektet är **öppnat**. |
| Andras pass i exporten | Kommer med när arket har kryss, även utan noteringar. |
| I efterhand | Export, en elev genom projektet, en grupp genom projektet. Eleven och gruppen följs i projektets egen vy. |
| Gruppernas gräns på 40 pass | Gäller inte projektpass. Deras grupper sparas så länge veckan finns. |
| Pass utan projekt | Som i dag. |
| Mobilen | Använder och öppnar projekt men skapar och ändrar dem inte. |
| Slut och gallring | Slutar efter sista veckan. Gallras med veckorna. Projektet ligger kvar tills det tas bort. |

## 9. Öppna frågor

Inga. Frågorna nedan besvarades av Tobias 2026-12-01.

1. **Flera projekt på samma pass: ja.** Ett pass kan höra till flera
   projekt. Varje projekt räknar fram sina pass för sig. Rubriken och
   exporten visar alla namnen, kartans ruta det första och "+N" (alla namnen
   som hjälptext), och grupperna tas från det projekt som började först
   (avsnitt 13).
2. **Ihop i exporten: ja.** Ett pass i ett projekt där klasserna är ihop blir
   alltid ett stycke i exporten, med eller utan grupper.

Besvarat i den tekniska planen: klasser utan ark (avsnitt 12.3) och var
projekten sparas (avsnitt 11).

---

# Teknisk plan

## 10. Översikt

| Del | Var | Avsnitt |
|---|---|---|
| Nyckeln `projekt` godkänns | backend `api/narvaro_routes.py` | 11.3 |
| Typer, städning, regler och vilka pass som hör till projektet | ny `src/utils/narvaroProjects.ts` | 11, 12 |
| Sparning i eget dokument | `utils/narvaroDocs.ts`, `hooks/useNarvaroSync.ts` | 11 |
| Lånade grupper och gränsen på 40 | `utils/narvaro.ts`, `utils/narvaroProjects.ts` | 13 |
| Skapa och ändra | ny `components/narvaro/NarvaroProjects.tsx` | 14 |
| Passkortets knapp | ny `components/narvaro/NarvaroProjectButton.tsx` | 14.3 |
| Kartan, öppnat projekt och mobilen | `utils/narvaroWeekMap.ts`, `NarvaroWeekMap.tsx`, `NarvaroPassChips.tsx` | 15 |
| Exporten | `utils/narvaroExport.ts`, `utils/narvaroSearch.ts`, `NarvaroExportDialog.tsx` | 16 |
| Följa elev och grupp | ny `utils/narvaroProjectFollow.ts`, ny `components/narvaro/NarvaroProjectFollow.tsx` | 17 |
| Kopplingen i sidan | ny `hooks/useNarvaroProjects.ts` | 18 |

`Narvaro.tsx` (1 352 rader) får bara kopplingar. Allt med logik läggs i
`utils/` med test, och tillståndet för projekten i `useNarvaroProjects`.

## 11. Datamodell och sparning

### 11.1 Typerna (`utils/narvaroProjects.ts`)

```ts
/** En regel som pekar ut schemapass. */
export type ProjectRule =
  /** Schemapass som börjar den veckodagen och tiden ("Måndag", "08:30"). */
  | { kind: 'time'; day: string; start: string }
  /** Schemapass vars titel eller Innehåll har texten (utan hänsyn till versaler). */
  | { kind: 'text'; text: string };

export type Project = {
  id: string;            // slumpat som GroupTemplate.id, ändras aldrig
  name: string;          // högst 40 tecken, cleanPassName-stil
  classes: string[];     // cleanClassName; '' (ark utan klass) tillåts inte
  together: boolean;     // ihop eller var för sig
  first: string;         // veckonyckel, `w2026-45`
  last: string;          // veckonyckel, first <= last
  rules: ProjectRule[];
  /** Klickade pass: passets nyckel (`sessionKey`) till klasserna. */
  added: Record<string, string[]>;
  /** Pass som en regel tagit med men som tagits bort: nyckel till klasserna. */
  removed: Record<string, string[]>;
  /** Indelningarna: `'+'`-förenade klasser (ihop) eller klassen (var för sig) till `GroupTemplate.id`. */
  templates: Record<string, string>;
  updatedAt: string;     // ISO, för listans ordning
};

export type ProjektDoc = { projects: Project[] };
```

- Nyckeln i `templates` är samma som slutet på `groupsKey` (`Oliv+Rosa`,
  eller `Rosa`). Ihop: en post med alla projektets klasser sorterade. Var för
  sig: en post per klass. Det är det `groupsKey` redan använder, så
  uppslaget blir direkt.
- Pass är alltid kolumner, aldrig Hela dagen (`…|dag`). "Hela dagen" i
  passkortet lägger till dagens alla kolumner (14.3).
- Gränser i `sanitizeProjects`: högst 30 projekt, 20 regler per projekt,
  200 nycklar i `added` och `removed` var, namn 40 tecken, regeltext 40
  tecken. Okända regler, tomma klasser och nycklar som inte är
  `sessionKey`-form släpps. `first` och `last` byts om de står i fel
  ordning. En klass som inte längre har något ark ligger kvar (den kan komma
  tillbaka).
- `id` skapas med samma hjälp som indelningarna (`newTemplateId` i
  `narvaroTemplates.ts`; flytta den till en gemensam plats om importen blir
  cirkulär).

### 11.2 Ett eget dokument `projekt`

`NarvaroData` får `projects: Project[]`. De sparas krypterade i ett **eget
dokument med nyckeln `projekt`** (`PROJEKT_KEY` i `narvaroDocs.ts`), av samma
skäl som `grupper` ([narvaro-sparade-grupper.md](narvaro-sparade-grupper.md),
avsnitt 3.2):

- Ett projekt går över flera veckor och ska ligga kvar efter gallringen.
  Fasta dokument gallras inte.
- Inte i `grupper`: en flik med äldre kod läser `grupper` med
  `sanitizeGrupperDoc`, som bara behåller `templates`. Ändrar den fliken en
  indelning skrivs dokumentet om utan projekten. Ett okänt dokument rör den
  äldre koden inte alls (`enterReady` hoppar över okända nycklar, och
  `documentsToSave` lägger bara till veckor).
- Ingen 409 mellan en indelning på en enhet och ett projekt på en annan.

Ändringar:

- `emptyData`, `mergeWeeks` (ny parameter `projects`), `enterReady` (läser
  `PROJEKT_KEY` med `sanitizeProjektDoc`), `mergeLegacy` (behåller
  serverns projekt).
- `documentsToSave` lägger bara med `projekt` när det finns minst ett projekt
  eller dokumentet redan finns (`knownKeys`), som `grupper`. Tas det sista
  bort sparas `{ projects: [] }`.
- `renameClass` byter klassen i projektens `classes`, i värdena i `added`
  och `removed` och i nycklarna i `templates` (`renameProjectsClass`).
- **Gallring**: `pruneProjects(projects, now)` tar bort nycklar i `added` och
  `removed` vars vecka är gallrad (`isExpiredWeek(weekOfSession(k))`).
  Körs i `documentsToSave`, så att det inte ligger kvar datum för gallrade
  pass. Projektet själv, regler och period ligger kvar (beslut 8).
- 409 på `projekt` hanteras som på de andra dokumenten. Redigeringen (14.2)
  är öppen tills `statusOf(PROJEKT_KEY)` är `saved`, som indelningarnas.

Storlek: 30 projekt med 200 klickade pass är några tiotal kB, under
`MAX_PAYLOAD_BYTES` (256 kB). Dokumentet räknas in i `MAX_DOCUMENTS_PER_USER =
80` (53 veckor + `keyinfo`, `settings`, `grupper` och `projekt`).

### 11.3 Backend (steg 0)

I `drive_c_backend`:

- `FIXED_KEYS = ('keyinfo', 'settings', 'grupper', 'projekt')` i
  `api/narvaro_routes.py`, och modulens docstring och kommentaren vid
  `MAX_DOCUMENTS_PER_USER`.
- Test som för `grupper` (`test_grupper_is_a_fixed_document_that_is_never_purged`
  i `tests/test_narvaro.py`): skapas, uppdateras med version, gallras inte.
- Ingen migration: `doc_key` är text och `week_start` blir `None`.
- En rad i `DEPLOY.md`: **före frontend**. Ny frontend mot gammal backend
  fungerar tills någon skapar ett projekt; då svarar backend 400 och
  sparningen försöker om utan slut (samma läge som `grupper`, se raden
  2026-11-26).
- Uppdatera granskningsstatus bara om ett fynd berörs (inget känt).

## 12. Vilka pass som hör till ett projekt

### 12.1 Regeln mot schemat

`ruleMatches(rule, entry)`:

- `time`: `entry.day === rule.day && entry.startTime === rule.start`.
- `text`: titeln eller `notes` innehåller texten, jämfört med
  `toLocaleLowerCase('sv')` och `includes`. Det användaren skriver blir aldrig
  ett reguljärt uttryck (som i `narvaroSearch.ts`).

### 12.2 `projectPasses(project, week)`

```ts
type WeekInput = {
  week: string;                         // veckonyckel
  sheets: Sheets;                       // latestSheets för veckan
  classNames: string[];                 // alla klasser med namn
  weekEntries: ScheduledEntry[] | null; // null: schemat saknas eller är inte inläst
};
type ProjectPass = { key: string; day: string; pass: string; klass: string; via: 'rule' | 'added' };
export function projectPasses(project: Project, input: WeekInput): ProjectPass[];
```

För varje klass i `project.classes` som har ett ark:

1. `table = combineSheets(sheets, [klass])`. Nyckeln räknas med
   `sessionKey(table, day, col.id, weekMonday(week))`. Kolumnens bokstav är
   densamma i alla klassers ark (`combineSheets` parar efter index), så
   samma pass har samma nyckel i alla klasser.
2. **Regler** (bara när veckan ligger inom `first`–`last` och `weekEntries`
   inte är `null`): för varje kolumn, `entriesForColumn(col, dayCols,
   dayEntries)`, sedan `entriesForOwner(…, classNames, [klass])` (som inte tar
   med pass som namnger en annan känd klass). Kolumnen hör till projektet om
   något av dem matchar någon regel. En heldag i schemat täcker alla dagens
   kolumner (`coveringHalf`), så **varje pass** den dagen kommer med.
3. **Klickade**: nycklarna i `added` för veckan, för klassen, om kolumnen
   finns i arket. Gäller också utanför perioden.
4. **Borttagna**: nyckel och klass i `removed` tas bort, oavsett hur passet
   kom med.

Resultatet sorteras på datum och kolumn.

### 12.3 Klasser utan ark och veckor utan schema

- En klass utan ark en vecka använder sitt senaste ark (`latestSheets`), som
  sidan i övrigt. Exporten säger redan "Närvaro enligt arket från v. X".
- Utan schema (eller innan veckans schema lästs in) ger reglerna inget.
  Klickade pass gäller ändå (beslut 8).
- Projektvyn och exporten läser in veckornas scheman med `ensureWeek` för
  varje vecka i perioden, och visar "Läser in schemat för v. 46" tills de
  finns.

### 12.4 Uppslag

```ts
/** Passnyckel till projektens träffar: projektets id och klasserna. */
export type ProjectIndex = Map<string, { id: string; classes: string[] }[]>;
export function projectIndex(projects: Project[], weeks: WeekInput[]): ProjectIndex;
/** Projekten för passet och de visade klasserna, i projektens startordning. */
export function projectsAt(index: ProjectIndex, key: string, classes: readonly string[]): string[];
/** Klasserna som hör ihop i passet: alla träffade (ihop) eller klassen (var för sig). */
export function projectUnit(project: Project, hit: string[], klass?: string): string[];
```

Projektens startordning är `first`, sedan `updatedAt`. Flera projekt på samma
pass ger flera träffar (avsnitt 9).

### 12.5 Klassen när ett projektpass öppnas

`projectClasses({ project, hit, chosen, ownerOfClass })`:

- Ihop: `hit` (de av projektets klasser som har passet).
- Var för sig: den klass i `hit` vars schemapass namnger användaren
  (`ownerOfClass(klass) === 'mine'`, med `scheduleOwner` per klass), annars
  den första i `hit` som finns i `chosen`, annars den första i `hit`.

### 12.6 Testfall (`narvaroProjects.test.ts`)

- Tidsregeln träffar måndagens 08:30-pass för Oliv men inte Rosas pass som
  börjar 10:00.
- Textregeln träffar "Dockteater" i Innehåll och i titeln, inte "docka".
  `Historia: x` och `.*` söks som text.
- En heldag i schemat ("Dockteater" 08:30–15:00) ger alla dagens kolumner
  som var sitt pass.
- Ett pass som namnger en annan klass ("Tema Rosa") tas inte med för Oliv.
- Utan schema ger reglerna inget, men klickade pass kommer med.
- Utanför perioden ger reglerna inget, men klickade pass kommer med.
- `removed` tar bort ett regelpass för en klass men inte för den andra.
- Ihop: `projectUnit` ger alla klasser som har passet. Var för sig: klassen.
- `projectClasses`: ditt namn i Rosas pass ger Rosa; utan namn den som
  valdes senast.
- `sanitizeProjects`: skräp, fel ordning på veckorna, för många projekt,
  regler och nycklar, tom klass.
- `pruneProjects` tar bort gallrade nycklar och behåller projektet.
- `renameProjectsClass` byter klassen i `classes`, `added`, `removed` och i
  `templates` nycklar (även i `Oliv+Rosa`, med ny sortering).
- `documentsToSave` (i `narvaroDocs.test.ts`): `projekt` skickas tomt när det
  sista projektet tagits bort och dokumentet är känt, och inte alls när det
  aldrig funnits.

## 13. Grupperna

### 13.1 Lånade grupper

Projektets indelning **skrivs inte** in i passet när passet visas. Sidan
räknar fram den varje gång, och den sparas först när användaren ändrar något
i passets grupper. Annars sparar varje enhet som visar passet, det kan ge 409,
och veckodokumentet växer av pass som ingen rört.

```ts
/** Passets grupper: de sparade, annars projektets indelning lagd på passets elever. */
export function effectiveGroups(input: {
  stored: PassGroups | undefined;
  unit: string[];                 // klasserna som visas, sorterade som i groupsKey
  projects: Project[];            // projekten för passet, i startordning
  templates: GroupTemplate[];
  people: AttendancePerson[];     // combineSheets(sheets, unit).people
}): { pass: PassGroups | null; borrowed: boolean; project?: string };
```

- Lånade grupper gäller bara när de visade klasserna är projektets enhet
  (`unit` = nyckeln i `project.templates`). Visas andra klasser lånas inget.
- Var för sig: indelningen läggs på klass för klass, med
  `combineSheets(sheets, [klass]).people`. Aldrig alla klasser med en
  indelning per klass, eftersom matchningen på bara namnet (varv 2 i
  `applyTemplate`) då kan placera en elev i fel klass.
- Det lånade passet har `from` satt (från `applyTemplate`), så "Från:
  Labbgrupper", Uppdatera indelningen och Spara som indelning fungerar som
  för ett sparat pass.
- I `Narvaro.tsx` byts `storedPass` mot `effectiveGroups(…).pass` där
  grupperna läses (`view`, mobilen, `startSaveAs`, `startUpdate`,
  `groupChoices`). Allt som ändrar grupper (`moveToGroup`, Ny grupp, Ta bort
  grupp, byte av gruppnamn) utgår från det och sparar resultatet med
  `saveGroups`. Då sparas passet första gången det ändras.
- Slumpa grupper och Tomma grupper ersätter de lånade som i dag.
- Mobilens "Grupper finns för …" (`groupsOptions`) behövs inte för ett
  projektpass med indelning: passet har redan grupper.

### 13.2 Gränsen på 40

- `PassGroups` får `project?: string`, projektets id, när ett projektpass
  grupper sparas. `sanitizeGroups` läser fältet (sträng eller utelämnas).
- `trimSessions(store, max, keep?)`: poster där `keep(value)` är sant räknas
  inte och tas aldrig bort. `saveGroups` och `applyNow` skickar
  `keep: g => !!g.project`.
- Projektpassen gallras ändå med sin vecka.
- En äldre flik som sparar veckan tappar `project` (sanitize släpper okända
  fält). Passet kan då rensas bland de 40. Godtas, som när `passNames` kom.

### 13.3 Grupperna i exporten och projektvyn

`withProjectGroups(groups, passes, projects, templates, sheetsByWeek)` ger
`groups` med de lånade grupperna tillagda för projektpass som saknar sparade.
Exporten och projektvyn får den i stället för `data.groups`. Exportens
`unitsFor` ändras inte.

### 13.4 Testfall

- Ett projektpass utan sparade grupper får indelningen, med de närvarande i
  sina grupper och `borrowed: true`.
- Ett sparat pass vinner över indelningen.
- Var för sig: två klasser med var sin indelning, och en elev med samma namn
  i båda klasserna hamnar i sin egen klass grupp.
- Andra klasser än projektets enhet: inget lånas.
- `trimSessions` med `keep`: projektpass räknas inte och tas inte bort.
- `sanitizeGroups`: `project` läses; ett gammalt pass utan fältet som förut.
- `withProjectGroups` lägger till lånade grupper och rör inte sparade.

## 14. Skapa och ändra projekt (datorn)

### 14.1 Listan

Knappen **Projekt** i sidhuvudet, bredvid Veckans ark och Exportera, öppnar
`NarvaroProjects.tsx`. Vyn tar gruppdelens plats som Hantera indelningar
(`NarvaroTemplates.tsx`) och ritas oberoende av passet. Den är inte en
dialog ovanpå sidan.

- Tre rubriker: **Pågår**, **Kommande** och **Avslutade**, efter perioden och
  dagens vecka.
- En rad per projekt: namn, klasser, "ihop" eller "var för sig", "v. 45–49",
  antal pass hittills (enligt de inlästa veckorna). Avslutade projekt vars
  veckor gallrats får "Veckorna är gallrade".
- Knappar: **Öppna** (15.3), **Följ** (17), **Exportera** (16), **Ändra**,
  **Kopiera** (ett nytt projekt med samma inställningar, utan klickade och
  borttagna pass), **Ta bort** (med fråga).
- **Nytt projekt** överst.

### 14.2 Redigeringen

1. **Namn**.
2. **Klasser**: samma knappar som `NarvaroClassPicker`. **Ihop** / **Var
   för sig**.
3. **Veckor**: första och sista vecka, två listor med veckor från fyra veckor
   bakåt till 40 veckor framåt. Veckor med ark är markerade.
4. **Pass**:
   - **Veckodag och tid**: dag (`PLANNER_DAYS`) och tid. Tiderna föreslås ur
     schemapassen för projektets klasser den dagen i de inlästa veckorna, och
     en egen tid kan skrivas (`HH:MM`).
   - **Text i schemat**: ett fält.
   - Under reglerna visas **passen som de hittar**, vecka för vecka: datum,
     tid, schemats titel, klass, och om passet kom med av en regel eller
     klickades in. En ruta per pass att kryssa ur (`removed`) och kryssa i
     igen. Veckor utan schema står med texten "Inget schema för veckan".
5. **Grupper**: ingen, eller en indelning. Ihop: en lista med indelningarna.
   Var för sig: en lista per klass. **Ny indelning…** öppnar Hantera
   indelningar och kommer tillbaka.
6. **Spara** och **Avbryt**. Redigeringen ändrar en kopia, som
   indelningarnas. Efter Spara är den öppen tills `projekt` är sparat.

### 14.3 Passkortet

`NarvaroProjectButton.tsx` bredvid Inte mitt pass / Mitt pass:

- Hör passet till projekt visas namnen ("Dockteater").
- Menyn: **Lägg till i** ett projekt som pågår eller är kommande och har
  någon av de visade klasserna, **Lägg till hela dagen i**, och **Ta bort ur**
  för projekten passet hör till. Ändringen gäller de visade klasserna som
  finns i projektet.
- Ta bort ur ett pass som en regel tagit med skriver `removed`. Ta bort ett
  klickat pass tar bort det ur `added`. Lägg till ett borttaget regelpass
  tar bort det ur `removed`.
- Radix-fällan från indelningarna: en dialog som öppnas från en
  `DropdownMenu` kräver `modal={false}` på menyn.

## 15. Kartan, det öppnade projektet och mobilen

### 15.1 Rutorna

`WeekMapInput` får `projectsAt?: (key: string, classes: string[]) => string[]`,
och `WeekMapCell` får `projects: string[]` (projektens id). Komponenten slår
upp namnen. En ruta med projekt får projektets namn under titeln, och första
namnet + "+1" när det är flera.

### 15.2 Heldagar

`weekMapDays` slår i dag ihop kolumner i följd vars enda schemapass är samma
heldagspass till en ruta som väljer Hela dagen. **En kolumn som är ett
projektpass slås inte ihop** (beslut 8: en ruta per pass). Andra heldagar
ritas som i dag.

### 15.3 Öppnat projekt

- Ett öppnat projekt sparas per enhet i `narvaro.openProject.v1` (projektets
  id eller tomt) med `usePersistentState` och `sanitizeOpenProject` (ett id som
  inte finns blir tomt).
- **Öppna** i listan öppnar projektet och visar dagens vecka om den ligger i
  perioden, annars projektets första vecka med ark.
- Med öppnat projekt:
  - Kartans huvud visar **Projekt: Dockteater ✕** i stället för reglaget Mina
    pass / Alla. ✕ stänger projektet och reglaget kommer tillbaka.
  - Kartan räknas på **projektets klasser**, oavsett sidans klassval, så att
    alla projektets pass syns även när passet visar en klass i taget.
  - Rutor som inte hör till projektet döljs, som andras pass i Mina pass:
    `visibleCells(days, { project: id })`. Raden under rutnätet säger "12
    pass utanför projektet dolda · Visa alla".
  - ‹ › går mellan projektets pass.
  - Utanför perioden: "Projektet pågår v. 45–49".
- Utan öppnat projekt fungerar Mina pass / Alla som i dag. Ett projektpass
  som är andras döljs i Mina pass.

### 15.4 Att öppna ett projektpass

`pickPass` får rutan. Hör den till ett projekt (det öppnade först, annars
det första i `cell.projects`):

1. `setChosen(projectClasses(…))` (12.5).
2. `setMode('groups')` och på mobilen `setMobileView('groups')`.
3. Rubriken får projektets namn först: "Dockteater · Tisdag 24/11 ·
   10.00-11.30". Namnet sparas inte i `SessionNotes.label`; projektets namn
   kan ändras.

Det sker bara när användaren väljer en projektruta, inte när sidan startar
eller när ett annat pass väljs.

### 15.5 Mobilen

- Passvalet (`pickerOpen`) får raden **Projekt** med de projekt som pågår.
  Ett tryck öppnar projektet, ett tryck till stänger det.
- Med öppnat projekt visar `NarvaroPassChips` projektets pass och chippet
  **Alla**. Ett projektpass öppnas som i 15.4.
- Mobilen skapar och ändrar inte projekt.

### 15.6 Testfall (`narvaroWeekMap.test.ts`)

- `projects` sätts på rätt rutor för de valda klasserna.
- En heldag som är projektpass blir en ruta per kolumn; en annan heldag
  slås ihop som förut.
- `visibleCells` med projekt döljer rutor utanför projektet och räknar dem.
- `adjacentPass` går bara mellan synliga rutor (finns redan, test med
  projekt).

## 16. Exporten

### 16.1 Pass utan noteringar

`ExportInput` får

```ts
/** Pass som ska med även utan noteringar, med klasserna. */
extra?: ReadonlyArray<{ key: string; classes: string[] }>;
/** Projektens namn för ett pass och dess klasser. */
projectsOf?: (key: string, classes: readonly string[]) => string[];
```

- `sessionsOfWeek` tar med nycklarna i `extra` för veckan, också utan
  noteringar.
- I `weekBlocks` blir styckets klasser noteringarnas klasser och `extra`s
  klasser (de som är valda). Ett stycke **utan noteringar** kommer bara med
  om någon är kryssad i arket eller tillagd för hand (`marked` eller
  `added`), alltså när närvaron är tagen (beslut 8).
- Ett sådant stycke skriver alla närvarande utan noteringar, som exporten
  redan gör för elever utan notering.
- Dialogen bygger `extra` av projektens pass (`projectPasses` för varje vecka
  och projekt) och `groups` med `withProjectGroups` (13.3).

### 16.2 Projektets namn

- Texten: raden under rubriken får "Projekt: Dockteater".
- `ExportItem` får `projects: string[]`.
- Excel: kolumnen **Projekt** efter Mitt pass, namnen med " / " emellan.
  Samordnas med `narvaro-excel-v2.md` (avsnitt 7).

### 16.3 Sökningen och dialogen

- `narvaroSearch.ts`: ny nyckel `projekt:` i `FILTER_KEYS`, som jämför med
  `item.projects` (delsträng, utan hänsyn till versaler). Förslaget
  `projekt:` läggs till under sökrutan.
- Med `projekt:` i sökningen gäller inte "Bara mina pass", och dialogen
  säger "Bara mina pass gäller inte projekt".
- Veckorna i listan: veckor med noteringar (som i dag) och veckor med
  projektpass. Scheman läses in med `ensureWeek` som i dag.
- **Exportera** i projektlistan öppnar dialogen med `projekt: "Dockteater"`
  i sökrutan och alla synliga pass markerade.

### 16.4 Testfall (`narvaroExport.test.ts`, `narvaroSearch.test.ts`)

- Ett pass i `extra` utan noteringar men med kryss kommer med, med alla
  närvarande.
- Ett pass i `extra` utan kryss och utan tillagda kommer inte med.
- `extra` och noteringar för samma pass ger ett stycke, inte två.
- Projektets namn står i texten, i `exportItems` och i Excel-kolumnen.
- `projekt: dock` hittar Dockteatern; `projekt: "en öde ö"` med citattecken.
- Lånade grupper i exporten: stycket skrivs grupp för grupp.

## 17. Följa en elev och en grupp

### 17.1 Logiken (`utils/narvaroProjectFollow.ts`)

```ts
type FollowPass = {
  key: string; week: string; date: string; day: string;
  title: string;        // schemats titel och Innehåll, annars arkets passtext
  classes: string[];
  present: Set<string>; // basnamn + klass, se nedan
  notes: SessionNotes | undefined;
  groups: PassGroups | null; // sparade eller lånade
};
export function followPasses(input: { project; weeks: WeekInput[]; notes; groups; templates }): FollowPass[];
export function studentTrail(passes: FollowPass[], student: { name: string; klass: string }): StudentRow[];
export function groupTrail(passes: FollowPass[], template: GroupTemplate, group: number): GroupRow[];
export function followText(rows: StudentRow[] | GroupRow[], stamps: Stamp[]): string;
```

- En elev känns igen genom veckorna med **basnamn och klass** (`baseName`
  och `klass` som i `narvaroTemplates.ts`), inte med namnet sidan visar.
  "Ali (Rosa)" en vecka och "Ali" en annan är samma elev.
- `studentTrail`: en rad per projektpass: datum, titel, **närvarande**,
  **frånvarande** eller **inte i passet** (eleven finns inte i passets
  klasser), stämplar och notering.
- `groupTrail`: en rad per projektpass med gruppens medlemmar enligt
  indelningen och, för var och en, närvaro, stämplar och notering. Har
  passet egna sparade grupper som skiljer sig, används passets grupp med
  samma plats och samma namn, och raden säger "Ändrad i passet".
- `followText` ger samma rader som text att kopiera till Google Dokument.

### 17.2 Vyn (`NarvaroProjectFollow.tsx`)

Öppnas med **Följ** i projektlistan, på datorn, i samma plats som listan.

- Överst: **Elev** eller **Grupp**. Elev: en lista med projektets elever
  (från klassernas senaste ark), sökbar. Grupp: indelningens grupper (var för
  sig: klass först).
- Raderna pass för pass, äldst först, med summa överst: "Närvarande 9 av 11
  pass".
- **Kopiera** ger `followText`.
- Innan veckornas scheman lästs in visas raderna med arkets tid, och titlarna
  kommer när schemat kommer.

### 17.3 Testfall (`narvaroProjectFollow.test.ts`)

- En elev som heter "Ali (Rosa)" en vecka och "Ali" en annan följs genom
  båda.
- Närvarande, frånvarande och inte i passet.
- `groupTrail` med lånade grupper, och med ett pass där gruppen ändrats.
- Var för sig: en grupp ur Rosas indelning tar inte med Olivs pass.
- `followText` har en rad per pass och stämplarnas namn.

## 18. Kopplingen i sidan (`hooks/useNarvaroProjects.ts`)

Hooken håller det som rör projekt, så att `Narvaro.tsx` bara får några rader:

- `openProject`, `setOpenProject` (`narvaro.openProject.v1`).
- `index` för den visade veckan (`projectIndex` med `shownSchedule`), och
  `projectsAt` till kartan.
- `effective` för passet (13.1) och `saveGroups` med `keep` (13.2).
- `openPass(cell)` som väljer klasser och läge (15.4).
- `exportExtras(weeks)` till exportdialogen (16.1).

Den testas med en egen `renderHook` och `// @vitest-environment jsdom` som
`usePlannerSync.test.ts`: att ett öppnat projekt som tagits bort blir tomt,
och att `openPass` väljer projektets klasser.

## 19. Steg

Varje steg avslutas med `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm test`
och `pnpm build`. Bocka av steget här och uppdatera raden i
`docs/plans/README.md` i samma PR. Avvikelser skrivs i avsnitt 20.

- [x] **0. Backend.** (2026-12-01, backend #62)
  `projekt` i `FIXED_KEYS`, test och rad i `DEPLOY.md` (11.3). Ut före steg 2.
- [x] **1. Modellen och reglerna.** (2026-12-01, #301) `narvaroProjects.ts` med typer,
  `sanitizeProjects`, `projectPasses`, `projectIndex`, `projectsAt`,
  `projectUnit`, `projectClasses`, `pruneProjects`, `renameProjectsClass`,
  med test (12.6).
- [x] **2. Sparningen.** (2026-12-01, #301) `PROJEKT_KEY`, `NarvaroData.projects`,
  `documentsToSave`, `enterReady`, `renameClass`, med test.
- [x] **3. Grupperna.** (2026-12-01, #301) `effectiveGroups`, `withProjectGroups`,
  `PassGroups.project`, `trimSessions` med `keep`, kopplingen i
  `Narvaro.tsx` och mobilen, med test (13.4).
- [x] **4. Skapa och ändra.** (2026-12-01, #301) `NarvaroProjects.tsx`, knappen Projekt,
  `NarvaroProjectButton.tsx`.
- [x] **5. Kartan och det öppnade projektet.** (2026-12-01, #301) `projects` i rutorna,
  heldagarna, `narvaro.openProject.v1`, `visibleCells` med projekt,
  `openPass`, mobilens passval och passchip, med test (15.6).
- [x] **6. Exporten.** (2026-12-01, #301) `extra`, `projectsOf`, kolumnen Projekt, `projekt:`
  och Exportera från listan, med test (16.4).
- [x] **7. Följa elev och grupp.** (2026-12-01, #301) `narvaroProjectFollow.ts` med test och
  `NarvaroProjectFollow.tsx`.

Steg 1–3 kan bli en PR, 4–5 en och 6–7 en. Steg 4 går att prova först när
steg 0 är ute.

## 20. Prov i webbläsaren

Mot riktig backend, i Neo och Kronberg, på 1440 och 1024 px och i
mobilläget.

1. Skapa Historia: Oliv och Rosa, var för sig, v. 45–49, regeln måndag 08:30.
   Listan under reglerna visar fem måndagar per klass. Kryssa ur en.
2. Skapa Dockteater: Rosa, Grund och Oliv, ihop, regeln text "Dockteater",
   en indelning. En heldag i schemat ger en ruta per pass i kartan.
3. Öppna Dockteater: kartan visar projektets pass, även andras, och döljer
   resten. ✕ ger Mina pass tillbaka, och andras dockteaterpass döljs.
4. Välj ett dockteaterpass: alla tre klasserna visas, läget är Grupper,
   indelningen syns och rubriken börjar med "Dockteater". Ladda om: passet
   har inte sparats. Flytta en elev: passet sparas.
5. Historia, måndag med båda klasserna: klassen där ditt namn står visas.
6. Passkortet: Lägg till ett extrapass i Historia, Ta bort ur, Lägg till hela
   dagen.
7. Exportera Dockteater: andras pass med kryss kommer med utan noteringar,
   med "Projekt: Dockteater". Ett pass utan kryss kommer inte med. Excel har
   kolumnen Projekt.
8. Följ en elev i Dockteatern: närvaro och noteringar pass för pass,
   Kopiera ger texten. Följ en grupp.
9. Mobilen: öppna Dockteater i passvalet, passchippen visar projektets pass,
   ett pass öppnas i Grupper.
10. En äldre flik (före steg 2) ändrar en stämpel: projekten finns kvar.

## 22. Filtret i ett öppnat projekt (2026-12-02)

Tobias öppnade Dockteatern och såg ett pass utanför projektet (måndagens
Tema Oliv), och klasschippen filtrerade inte kartan. Orsakerna:

- När veckan byttes valde sidan ett startpass utan att känna till projekt
  (`defaultMyPass`), och kartan visar alltid det valda passet
  (`visibleCells`).
- Med öppnat projekt räknades kartan på alla projektets klasser, oavsett
  chippen. Chippen styrde bara passkortet.
- Minst en klass måste vara vald, eftersom passkortet visar ett pass för
  minst en klass.

Beslut:

| Fråga | Beslut |
|---|---|
| Klasschippen med öppnat projekt | Ett eget filter, skilt från sidans klassval. Bara projektets klasser, alla valda när projektet öppnas, minst en. Kartan och ‹ › visar projektets pass för de valda klasserna. |
| Ihop och filtret | Passet visas bara för filtrets klasser: med Oliv vald visar Dockteaterns pass bara Olivs elever. De gemensamma grupperna (sparade för alla klasserna) syns då inte; de syns igen med alla klasser valda. Klassvisa indelningar (var för sig) syns som förut. |
| Startpasset | När projektet öppnas, veckan byts eller filtret ändras och det valda passet inte hör till projektet väljs projektets pass som pågår eller kommer härnäst (`startCell`), annars veckans första. |
| Veckoraden | Bara veckorna i projektets period. |

Byggt 2026-12-02 (#303): `projectFilterClasses`, `toggleProjectFilter` och
`pickProjectPass(…, only)` i `narvaroProjectPasses.ts`, `startCell` i
`narvaroWeekMap.ts`, filtret i `useNarvaroProjects` (per projekt, i minnet),
och kopplingen i `Narvaro.tsx` (chippen, effekten för startpasset och
veckoraden). Med test. Provat i webbläsaren mot det påhittade API:t: ett pass
utanför projektet byts mot projektets när projektet öppnas, och Oliv ensam ger
3 i stället för 6 närvarande i ett ihop-pass.

## 21. Avvikelser från planen

Skrivs av sessionen som bygger stegen.

### Steg 0 (2026-12-01)

- Testet för `grupper` blev ett parametriserat test för `grupper` och
  `projekt` (`test_fixed_documents_are_never_purged`).
- Modellens docstring (`models/narvaro_models.py`) räknade inte upp
  `grupper`. Nu står både `grupper` och `projekt` där.

### Steg 1–3 (2026-12-01)

- **Två filer i stället för en.** `utils/narvaroProjects.ts` har modellen
  (typer, `sanitizeProjects`, `sanitizeProjektDoc`, `renameProjectsClass`,
  `pruneProjects`, `projectOrder`, `templatesKey`). `utils/narvaroProjectPasses.ts`
  har det som behöver veckor och schema (`projectPasses`, `projectIndex`,
  `projectsAt`, `projectHit`, `projectUnit`, `projectClasses`,
  `effectiveGroups`, `withProjectGroups`). `narvaroDocs.ts` importerar
  modellen, och uträkningen behöver `weekMonday` ur `narvaroDocs.ts`. I en fil
  hade importen gått i en cirkel (som `PassOwners` i mina pass).
- `pruneProjects(list, isGone)` tar en funktion i stället för `now`, av samma
  skäl. `documentsToSave` skickar den gallringen som gäller för veckorna.
- `effectiveGroups` tar passets nyckel, de visade klasserna, uppslaget,
  projekten, indelningarna och arken, i stället för `unit` och `people`. Den
  ger också `project` när passet redan har sparade grupper eller saknar
  indelning, så att `saveGroups` kan märka passet med projektet ändå.
- `withProjectGroups(groups, projects, templates, weeks)` märker de lånade
  grupperna med `project`.
- `isProjectGroups` i `narvaro.ts` är `keep` för `trimSessions`.
- **Ingen hook än.** Uppslaget för den visade veckan är en `useMemo` i
  `Narvaro.tsx` (cirka tio rader). `useNarvaroProjects` (avsnitt 18) skrivs i
  steg 5, när det öppnade projektet tillkommer.
- Lägg på indelning frågar nu också när passet har projektets lånade grupper,
  eftersom de syns i passet.
- Inte provat i webbläsaren: ett projekt går inte att skapa förrän i steg 4.
  Sidan utan projekt beter sig som förut (alla tester gröna).

### Steg 4–5 (2026-12-01)

- Ny logik med test: `projectPreview` (passen med de borttagna markerade,
  för redigeringen), `setProjectPasses` (passkortets Lägg till och Ta bort),
  `pickProjectPass` (projektet och klasserna när ett pass väljs),
  `weekOffset`, `weeksBetween` och `ruleTimes` i `narvaroProjectPasses.ts`;
  `emptyProject`, `upsertProject`, `removeProject`, `projectStatus`,
  `copyProject`, `OPEN_PROJECT_KEY` och `sanitizeOpenProject` i
  `narvaroProjects.ts`. `ProjectPass` har också `start` och `title`.
- **Ihop har en indelning för alla projektets klasser**, också i ett pass där
  någon klass saknas (`projectTemplateId`). Avsnitt 13.1 slog upp den på
  klasserna som har passet, och då fick ett sådant pass inga grupper.
  `normalizeProjectTemplates` städar indelningarna när klasserna eller ihop
  och var för sig ändras.
- `useNarvaroProjects` har uppslaget (flyttat från `Narvaro.tsx`), det
  öppnade projektet, namnen, `projectsAt`, kartans klasser och filter och
  `pick`. `exportExtras` kommer i steg 6.
- Kartan: en heldagsruta som inte slås ihop får sin kolumns tid i stället för
  heldagens start (`weekMapDays`), annars stod 08:30 på alla. Gäller också
  utan projekt när ett heldagspass står ensamt i en kolumn.
- Med öppnat projekt säger raden under kartan "N pass utanför projektet
  dolda · Stäng projektet", inte "Visa alla".
- Listan visar inte antal pass, eftersom det kräver alla veckors scheman för
  alla projekt. Antalet syns i redigeringen.
- Redigeringen har ingen knapp **Ny indelning…**. En text pekar till
  Hantera indelningar. Knapparna **Följ** och **Exportera** kommer i steg 6
  och 7.
- Veckolistorna i redigeringen går från 20 veckor bakåt till 40 framåt (inte
  4 bakåt), så att ett projekt som redan pågått kan läggas in i efterhand.
- Mobilen: raden **Projekt** i passvalet har de projekt som pågår eller är
  kommande och passkortets projektknapp. Passchippen får **Stäng projektet**.
- Rubriken får projektets namn bara för ett pass, inte för Hela dagen.
- Provat i webbläsaren mot ett påhittat API (2026-12-01, vecka 49, två klasser
  med påhittade namn, en heldag "Dockteater" i schemat): ett nytt projekt med
  textregeln visar torsdagens tre pass, Öppna visar dem i kartan med rätt
  tider och döljer de andra 13, ett pass öppnas i Grupper med "Dockteater ·
  Torsdag 3/12 · 8.30-10.00", projektknappen erbjuder Ta bort ur, Stäng
  projektet ger Mina pass tillbaka, och mobilens passval har raden Projekt.
  Inga fel i konsolen. **Lånade grupper är inte provade i webbläsaren**,
  bara i testerna.

### Steg 6–7 (2026-12-01)

- `projectExport` i `narvaroProjectPasses.ts` ger exportdialogen veckorna,
  projektens pass (`extra`), passens grupper med de lånade och
  `projectsOf`. Den räknar **bara veckor där klassen har ett eget
  inklistrat ark**, så att en vecka som inte varit än inte får närvaro ur
  ett äldre ark (`latestSheets`). Planen lät dialogen bygga detta och
  hooken ha `exportExtras`; ingen av dem behövdes.
- Ett stycke utan noteringar kommer med när någon är kryssad eller tillagd i
  passet (`weekBlocks`), och raden "Projekt: Dockteater" står under
  rubriken.
- Med `projekt:` i sökningen är rutan Bara mina pass avstängd, med texten
  "Bara mina pass gäller inte projekt."
- **Exportera** i projektlistan öppnar dialogen med `projekt: "Namn"`, alla
  klasser valda och alla pass som visas markerade.
- **Tiden för ett heldagspass i exporten.** Passlistan och Excels Start och
  Slut tog schemapassets tid, och en heldag gav 08:30 på alla pass.
  `passSpan` tar kolumnens tid när schemapasset är mer än en timme längre än
  kolumnen. Det gäller också utan projekt.
- Ett klickat pass titel tas helst från ett schemapass som nämner klassen
  ("Tema Oliv"), inte det första i kolumnen ("Tema Grund" när Grund saknar
  ark den veckan).
- Följ: `utils/narvaroProjectFollow.ts` har `followPasses`, `projectStudents`,
  `studentTrail`, `groupTrail(passes, templateId, group)`, `studentText`,
  `groupText` och `templateGroupNames` (planen hade en `followText`). En elev
  hittas på namn och klass, annars på namnet när det är entydigt i passet.
- Vyn `NarvaroProjectFollow.tsx` öppnas med **Följ** i projektlistan och tar
  listans plats. Eleven väljs i en lista med sökruta.
- Provat i webbläsaren mot samma påhittade API som steg 4–5: stämpeln Aktiv på
  en elev i ett dockteaterpass, Följ visar "Närvarande 3 av 3 pass" och
  stämpeln, och Exportera visar projektets sex pass (två klasser, tre pass)
  markerade med "Projekt: Dockteater" och alla närvarande, även i pass utan
  noteringar. Inga fel i konsolen. Gruppvyn i Följ är inte provad i
  webbläsaren, bara i testerna.

### Svaren på de öppna frågorna (2026-12-01, #302)

- Ihop i exporten: `ExportInput.extra` har `together`, och `projectExport`
  ger en post per pass med alla klasserna när projektet är ihop.
  `unitsFor` gör dem till ett stycke; täcker en indelning lika många klasser
  går grupperna före. Utan `together` blir det ett stycke per klass, som
  förut.
- Flera projekt på samma pass krävde ingen ändring i logiken. Kartans ruta
  har alla projektens namn som hjälptext.

### `*` i textregeln (2026-12-01, #302)

- Tobias ville kunna skriva `Dockteater*`. Textregeln jämförde bokstav för
  bokstav, så `*` träffade ingenting. `ruleMatches` använder nu
  `wildcardIncludes` ur `narvaroSearch.ts`: texten får stå var som helst och
  `*` är vad som helst. Utan `*` fungerar en regel som förut.
- En regel med bara `*` och blanksteg skulle träffa allt. `cleanRuleText`
  släpper den, och `ruleMatches` träffar inget med den.
