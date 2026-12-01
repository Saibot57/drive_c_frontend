# Närvarorutor: mina pass och passlistan i exporten

Status: Pågår

Läget 2026-12-01: alla steg 1–5 är byggda (#299). Kvar är proven i avsnitt 8 mot
riktig backend. Avvikelserna står i avsnitt 10.

Skriven 2026-12-01 efter en intervju med Tobias och en genomgång av hans
export för v. 45–48 och veckoscheman för v. 45–49 (elevnamnen bytta). Fyra
vägar ritades i en klickbar mockup (privat på claude.ai, "Hämta
anteckningar"). Tobias valde förslag 1 (passlistan i exporten) och
förslag 4 (mina pass ur schemat). Planen ska gå att lämna till en ny
session: det som behövs står här eller i filerna den pekar på.

Bygger på [narvaro-schemakoppling.md](narvaro-schemakoppling.md),
[narvaro-veckokarta.md](narvaro-veckokarta.md),
[narvaro-export.md](narvaro-export.md) och
[narvaro-excel.md](narvaro-excel.md).

## 1. Vad användaren vill

> "Att ta anteckningar under en lektion fungerar förhållandevis bra. Ett
> problem är att det sparas en massa lektioner som inte jag har hållit i
> och där jag inte har några anteckningar. [...] Särskilt inte när det
> gäller att hämta anteckningar."

Det intervjun visade:

- Tobias hämtar anteckningar **långt i efterhand** (inför betyg och
  samtal), oftast för **ett pass eller ett urval av pass**, och klistrar in
  dem i **Google Dokument**. Han använder exportdialogen, och den räcker
  inte: han **kan inte välja pass**, och det är **svårt att se vilket pass**
  ett stycke är (rubriken är arkets tid; schemats titel står på raden
  under).
- Närvaroarket innehåller **hela klassens vecka**. Kartan visar därför
  varje kolumn, och i v. 47 för Oliv är 14 av 15 pass andras. Det är det
  som känns som "en massa lektioner". Det som sparas är inte problemet:
  exporten tar bara med pass med noteringar, och i exporten för v. 45–48
  står Tobias som lärare i alla pass som har en schemarad.
- Elever utan notering ska **vara kvar** i texten (hela listan, som i dag).
- Mobilen behöver ingen export. Den används under lektionen.

## 2. Beslut

| Fråga | Beslut |
|---|---|
| Väg | Förslag 1 (passlistan) och 4 (mina pass ur schemat). Inte ett val av pass vid inklistringen, och ingen egen Hämta-vy. |
| Vad som sparas från arket | Oförändrat. Hela arket sparas, eftersom närvaron behövs för passen. |
| Vems ett pass är | Ditt när namnet i "Du i schemat" står i lärarfältet för klassens pass (`namedIn`, flera namn går bra: "Victor, Tobias"). **Ett pass utan lärare är andras.** |
| Rätta schemat | Knappen Inte mitt pass / Mitt pass i passkortet. Gäller **bara det tillfället**, för klassen. Sparas krypterat i veckans dokument. |
| Kartan | Reglaget **Mina pass / Alla**, Mina pass förvalt, minns per enhet. Utan schema för veckan visas alla. |
| Startpass | Sidan öppnar på **ditt** pågående pass, annars ditt nästa i dag, annars som i dag. |
| Mobilläget | Mina pass gäller också där: Pass-chippen visar dina pass och ett chip **Alla**. |
| Veckoraden | Som i dag (veckor med ark). Pricken räknar bara noteringar i dina pass när veckans schema är inläst. |
| Exporten | En **passlista** att kryssa i, med sökruta, "Bara mina pass" (förvalt) och klasser. Text, .txt och Excel bygger på de kryssade passen. |
| Sökningen | Fri text och kända filter (`dag:` m.fl., avsnitt 4). Okänt blir text, inget kan få listan att fallera, och det som tolkats syns som chip. |
| Texten | Samma innehåll som i dag (alla närvarande), men rubriken börjar med schemats titel och Innehåll. |
| Backend | Ingen ändring. Det nya fältet ligger i det krypterade veckodokumentet. |

## 3. Förslag 4: mina pass

### 3.1 Regeln

`ownership(entries, myName, override)` i en ny `src/utils/narvaroMine.ts`
(med test):

- `override` (sparat undantag) vinner.
- Annars: minst ett av klassens schemapass i kolumnen har namnet i
  lärarfältet (`namedIn` i `narvaroSchedule.ts`). **Inte** `isMine`, som
  också räknar "Alla" som ditt.
- Utan schemapass i kolumnen, eller utan schema för veckan: `'unknown'`.
  Kartan visar då passet också i Mina pass, så att inget försvinner när
  schemat saknas. Med schema men utan lärare blir det `false`.

`WeekMapCell.mine` räknas i dag i `weekMapDays`. Den byts mot
`owner: 'mine' | 'other' | 'unknown'` och `overridden: boolean`.

### 3.2 Undantagen

Nytt fält i `NarvaroData` och `WeekDoc`:

```ts
/** Passets nyckel (`sessionKey`) till klassen och om passet är ditt. */
export type PassOwners = Record<string, Record<string, boolean>>;
```

- Samma form som `PassNames`: nyckeln börjar med datumet, så
  `weekOfSession` lägger undantaget i rätt veckodokument och det gallras
  med veckan.
- `sanitizePassOwners` (bara `boolean`), `splitWeeks`, `sanitizeWeekDoc`,
  `mergeWeeks`, `renameClass` och `emptyWeek` får fältet, som `passNames`
  fick det ([narvaro-passnamn.md](narvaro-passnamn.md)).
- Ett tryck som ger samma svar som schemat tar bort undantaget i stället
  för att spara det.
- En äldre frontend som sparar veckan tappar fältet (sanitize tar bort
  okända fält). Det är samma läge som när `passNames` kom och godtas.

### 3.3 Kartan

- Reglaget i kartans huvud. Läget sparas i `narvaro.mineFilter.v1`
  (`'mine' | 'all'`, standard `'mine'`) med `usePersistentState` och en
  `sanitize`-funktion.
- I Mina pass döljs rutor med `owner === 'other'`. Under rutnätet:
  "14 pass dolda · Visa alla". "Hela dagen" står kvar över varje dag.
- Utan schema för veckan: "Inget schema för veckan. Alla pass visas."
- `adjacentPass` (‹ ›) går bara mellan rutor som visas.
- Är det valda passet andras när läget byts till Mina pass, behålls det
  valt och visas tills användaren väljer ett annat.

### 3.4 Passkortet

Knappen **Inte mitt pass** (eller **Mitt pass**) bredvid "Enligt schemat".
Visas flera klasser sätts undantaget för var och en av dem. Ett sparat
undantag syns i kartan med texten "ändrat av dig".

### 3.5 Startpasset

`defaultMyPass(table, day, now, owners)` i `narvaroMine.ts`: ditt pass som
pågår (tio minuter före start, som `defaultPass`), annars ditt nästa samma
dag, annars `defaultPass`. Används där `Narvaro.tsx` i dag väljer passet
första gången (effekten med `initialized`).

### 3.6 Mobilläget

`NarvaroPassChips` får `owner` per kolumn och visar bara dina kolumner
plus chippet **Alla**, som visar alla. Läget delar nyckeln med kartan.

### 3.7 Veckoraden

`mapWeeks` får en valfri funktion som säger om en nyckel är andras. När
veckans schema är inläst räknas bara noteringar i dina pass för pricken.
Utan inläst schema räknas alla, som i dag.

## 4. Förslag 1: passlistan i exporten

### 4.1 Dialogen

```
Exportera noteringar
[ dag: onsdag medea_______________ ]  [✓] Bara mina pass   Oliv Rosa Grund
  Dag: onsdag ✕   Text: medea ✕          (förslag: dag: vecka: klass: stämpel: elev:)
── VECKA 47 ──────────────────────────────────── 1 pass ──
[ ] Ons 18/11 08:30  Tema Rosa · En öde ö...        15 av 20
                     Rosa · Tobias · Rådhuset
── VECKA 45 ───────────────────────────────────── 1 pass ─
[✓] Ons 4/11  10:00  Tema Oliv · En öde ö...        11 av 19
[Markera alla som visas]           1 av 2 pass markerade
┌ förhandsvisning av de markerade ┐
[Kopiera till Google Dokument] [Ladda ner .txt] [Ladda ner Excel]
```

- En rad per pass och klass (samma stycken som exporten gör i dag), nyast
  först, grupperade per vecka. Raden visar dag, datum, start, schemats
  titel och Innehåll, klass, lärare, sal, passnamn och "noterade av
  närvarande". Ett pass utan schemapass heter "Hela dagen" eller arkets
  passtext.
- Andras pass syns nedtonade när "Bara mina pass" är av.
- Alla veckor med noteringar finns i listan. Veckornas scheman läses in när
  dialogen öppnas (`ensureWeek`). Raderna visas direkt med arkets tid och
  får titel och Innehåll när schemat kommer.
- Förvalt när dialogen öppnas: passet som visas på sidan, om det har
  noteringar.
- Veckochippen tas bort. Perioden väljs med `vecka:`.

### 4.2 Sökningen

Ren logik i `src/utils/narvaroSearch.ts` (med test). `parseQuery(text)` ger
filter, ord, uteslutna ord och det som inte förstods. `matchPass(item, q)`
säger om en rad passar.

| Skriv | Visar |
|---|---|
| `dag: onsdag`, `dag: ons`, `dag: mån, ons` | De dagarna |
| `vecka: 47`, `vecka: 45-47` | Veckan eller veckorna |
| `klass: rosa` | Klassen |
| `lärare: victor` | Pass där läraren står i schemat |
| `elev: alva` | Pass där eleven har en stämpel eller notering |
| `stämpel: "behöver stöd"` | Pass där någon har stämpeln |
| `tid: fm`, `tid: em` | Start före respektive från 12:00 |
| `"en öde ö"` | Exakt fras |
| `-film` | Pass utan ordet |
| `histor*` | `*` är "vad som helst" |
| Ord utan filter | Söks i schemats titel, Innehåll och passnamnet. Alla ord måste finnas. |

Reglerna, så att sökningen inte kan gå sönder:

- Bara nycklarna i tabellen är filter (skiftläget spelar ingen roll, `:`
  med eller utan mellanslag). `Historia: Historiebruk` och andra okända
  `ord:` söks som text.
- Det användaren skriver blir aldrig ett reguljärt uttryck. Texten jämförs
  bokstav för bokstav, och `*` är det enda tecken som betyder något.
- Ett värde som inte förstås (`dag: lördag`, `vecka: abc`) påverkar inte
  urvalet. Det visas som ett gult chip, "förstår inte: dag: lördag".
- Citattecken utan slut gäller till radens slut. En tom ruta visar allt.
- Under rutan visas det tolkade som chip. ✕ tar bort delen ur rutan.
- Klickbara förslag under rutan lägger in `dag:`, `vecka:`, `klass:`,
  `stämpel:` och `elev:`.

### 4.3 Exporten bygger på valet

`ExportInput` får `only?: ReadonlySet<string>`, med styckenas id
(`${key}|${klasser}`). `exportText`, `exportHtml` och `exportRows` tar bara
med de stycken som finns i mängden. En ny `exportItems(input)` ger listans
rader (det som `weekBlocks` redan räknar fram, plus id, start och ägare),
så att listan och texten bygger på samma stycken.

Rubriken i texten börjar med schemats titel och Innehåll:

```
Tema Oliv · Historia: Historiebruk · Oliv
Måndag 16/11 kl. 08:30 · v. 47 · Historiebruk OLIV · Tobias · Citadellet
```

Utan schemapass är rubriken som i dag. I Google Dokument blir den första
raden rubrik 2 och den andra kursiv. Excel-filen får kolumnen **Mitt
pass** (`1` eller tom).

## 5. Kollegor

Allt ovan är per användare: egna krypterade data, egna undantag och eget
namn i "Du i schemat". En kollega med eget konto och tillgång till de
delade schemana kan använda funktionen som den är. Två små saker hör inte
till den här planen men behövs då:

- "Du i schemat" sparas per enhet (`narvaro.scheduleName.v1`). Det bör
  flyttas till inställningsdokumentet, så att det följer med mellan
  enheter.
- Sidan är olistad (n-n-n) och behöver en plats i `FeatureNavigation`.

## 6. Filer

- Nytt: `utils/narvaroMine.ts`, `utils/narvaroSearch.ts`, med test.
- Ändras: `utils/narvaro.ts` (`PassOwners`, sanitize), `utils/narvaroDocs.ts`
  (veckodokumentet), `utils/narvaroWeekMap.ts` (`owner`, filtret,
  `mapWeeks`), `utils/narvaroExport.ts` (`only`, `exportItems`, rubriken,
  kolumnen), `hooks/useNarvaroSync.ts` om fältet behöver föras med där,
  `NarvaroWeekMap.tsx`, `NarvaroPassChips.tsx`, `NarvaroExportDialog.tsx`.
- Passkortets knapp blir en egen liten komponent (`NarvaroOwnerButton.tsx`)
  i stället för mer kod i `Narvaro.tsx`. Passlistan blir
  `NarvaroExportList.tsx`.

## 7. Steg

Varje steg avslutas med `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm test`
och `pnpm build`. Bocka av steget här och uppdatera raden i
`docs/plans/README.md` i samma PR.

- [x] **1. Regeln och undantagen.** (2026-12-01) `narvaroMine.ts`, `PassOwners` i data
  och veckodokument, med test (ingen lärare är andras, "Alla" räknas inte,
  undantaget vinner, ett tryck tillbaka tar bort undantaget, utan schema
  `'unknown'`).
- [x] **2. Kartan och passkortet.** (2026-12-01) `owner` i `weekMapDays`, reglaget,
  "N pass dolda", ‹ › över synliga rutor, knappen i passkortet.
- [x] **3. Startpasset, mobilen och veckoraden.** (2026-12-01) `defaultMyPass`,
  `NarvaroPassChips` med Alla, pricken i `mapWeeks`.
- [x] **4. Sökningen.** (2026-12-01) `narvaroSearch.ts` med test för varje rad i 4.2 och
  för det som inte får gå sönder (`Historia: x`, `*`, `"` utan slut,
  `dag: lördag`, tom ruta, bara mellanslag).
- [x] **5. Passlistan och exporten.** (2026-12-01) `exportItems`, `only`, den nya
  rubriken, kolumnen Mitt pass, `NarvaroExportList.tsx` och dialogen.

Steg 1–3 och 4–5 är oberoende och kan bli två PR:er.

## 8. Prov i webbläsaren

Mot riktig backend, i Neo och Kronberg, på 1440 och 1024 px och i
mobilläget.

1. v. 47, Oliv: Mina pass visar måndagens Historiebruk och döljer resten.
   Alla visar alla 15.
2. Ett pass utan lärare (v. 48, torsdag) är dolt i Mina pass. Mitt pass
   gör det synligt, kvar efter omladdning och på en annan enhet.
3. En vecka utan schema visar alla pass.
4. Öppna sidan under ett eget pass: det passet är valt.
5. Mobilen: Pass-chippen visar bara egna pass, Alla visar resten.
6. Exportdialogen: `dag: onsdag` ger bara onsdagar, `medea` ger
   Medea-passen, `Historia: Historiebruk` söks som text, `dag: lördag`
   visas som "förstår inte".
7. Kryssa två pass och kopiera: Google Dokument får två stycken med
   schemats titel först. .txt och Excel har samma två pass.

## 9. Öppet

- Två pass i v. 47 ("Måndag 16/11 · hela dagen", Oliv och Rosa) har
  noteringar utan schemarad, samma dag som Historiebruk-passen. Undersökt
  2026-12-01, se 9.1.
- Ämnet före kolon i Innehåll (`subjectOf`) finns bara i några veckor.
  Excel-kolumnen Ämne blir därför ofta titeln. Det ändras inte här.

### 9.1 Noteringar på Hela dagen (2026-12-01)

Den troliga orsaken: `defaultPass` valde Hela dagen när inget pass pågick
och arket saknade kryss, t.ex. när arket klistrats in på morgonen innan
närvaron tagits och sidan öppnades före 08:20, och under lunchen. Sidan
byter inte pass av sig själv när lektionen börjar, och i mobilläget kortas
rubriken så att "hela dagen" inte syns. Oliv och Rosa visades tillsammans,
så det blev ett pass som exporten delade på klasserna. Tobias minns inte
hur det gick till, så orsaken är inte bekräftad.

Rättat samma dag (#300):

- [x] `defaultPass` väljer aldrig Hela dagen när dagen har pass: det som
  pågår, annars i dag nästa pass efter tid, annars sista med kryss,
  annars det senaste som börjat eller dagens första. Ny `runningPass`.
- [x] En gul etikett **Hela dagen** före rubriken i passkortet och i
  mobilens rubrik, där den inte kortas av (`NarvaroWholeDay.tsx`).
- [x] En varning när Hela dagen är valt medan ett pass pågår: "Du
  antecknar för hela dagen. Passet som pågår är 10.00-11.30 Tema Oliv."
  med knappen **Byt till passet**, i passkortet och i mobilläget.

Inte byggt: att flytta befintliga noteringar från Hela dagen till ett pass.
v. 47 får rättas för hand om det behövs.

## 10. Avvikelser från planen

Skrivs av sessionen som bygger stegen.

### Steg 1–5 (2026-12-01)

- Byggda i en följd, i samma gren.
- **Strängare regel för vems passet är.** `entriesForOwner` i
  `narvaroMine.ts` räknar klassens pass som alla schemapass utom de som
  namnger en annan känd klass. `entriesForClasses` tar med alla pass så
  fort ett av dem saknar klass i titeln, och då blev Rosas pass Tobias när
  bara Oliv och Rosa hade ark ("Tema Grund" känns inte igen som klass, och
  hans Tema Oliv kom med). Kartans titel och fetstil använder fortfarande
  `entriesForClasses` och ändras inte här.
- `PassOwners`, `sanitizePassOwners` och `renamePassOwnersClass` ligger i
  `narvaro.ts` bredvid `PassNames`, inte i `narvaroMine.ts`, så att
  `narvaroDocs.ts` inte importerar i en cirkel.
- Kartans rutor har `owner` och `overridden` utöver `mine`. `mine` styr
  fortfarande fetstilen (och räknar "Alla" som användarens, som förut).
  Filtret är en egen funktion, `visibleCells`.
- Utan schema är passen `'unknown'` och visas i Mina pass. Exportens "Bara
  mina pass" visar dem också, så att Hela dagen-pass utan schemarad inte
  försvinner.
- Mobilen: Pass-chippen får ett streckat chip **Alla (+N)** / **Bara
  mina** sist i raden, och passvalet en rad **Vems** med knappen. Chippet
  syns bara när något är dolt eller när Alla är valt.
- Startpasset sätts också när veckans schema kommer, i samma effekt som
  väljer klassen användaren har nu, eftersom schemat oftast kommer efter
  att sidan valt pass första gången.
- Exporttexten: med **ett** schemapass blir raden under rubriken
  "Måndag 16/11 · 10.00-11.30 · v. 47 · Kim · Rådhuset", och raderna
  Schema/Innehåll faller bort (de står i rubriken). Med flera schemapass
  (nivågrupperna) står datumraden först och Schema-raderna som förut.
  Rubriken är som förut när veckan saknar schema.
- Exportdialogen: veckochippen är borttagna och alla veckor med noteringar
  finns i listan. "Markera alla som visas" blir "Avmarkera alla som visas"
  när alla är markerade. Alla markerade pass exporteras, också de som
  sökningen döljer; raden säger "varav N dolda av sökningen" och har
  **Avmarkera de dolda** (rättat 2026-12-01 i #300 efter Codex granskning av #299;
  först exporterades bara de som syntes, och dolda markeringar föll bort
  tyst).
- Sökningen: `stämpel:` med flera ord kräver citattecken
  (`stämpel: "behöver stöd"`). Ett ensamt minus är text. `tid:` tar också
  ett klockslag (`tid: 8`, `tid: 10:15`).
- `Narvaro.tsx` växte med cirka 70 rader, mest koppling (reglaget, knappen,
  startpasset, veckoradens prick i en `useMemo`). Logiken ligger i
  `utils/`. Nya komponenter: `NarvaroOwnerButton.tsx` och
  `NarvaroExportList.tsx` (listan och sökrutan).
- Provat i webbläsaren mot ett påhittat API med Tobias veckoscheman v. 45–49
  och påhittade elever i Oliv och Rosa, måndag 30/11 kl. 10.20: Mina pass
  visar Oliv tre pass och Rosa inget (det valda står kvar), Mitt pass på
  torsdagens Studieverkstad visar rutan med "Ditt, ändrat av dig",
  `dag: måndag historia -film dag: lördag` ger rätt chip (lördag gult) och
  ett pass, Kopiera-texten har schemats titel först, och mobilens passval
  visar Vems-raden.
