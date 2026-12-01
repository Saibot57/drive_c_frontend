# Närvarorutor: en mer användbar Excel-export

Status: Planerad

Läget 2026-12-01: undersökning, frågor och mockuper klara. Tobias väntar med
Excel-delen. **Upplägget är inte valt.** Ingen kod i appen är ändrad. Arbetet
fortsätter med att Tobias väljer upplägg (avsnitt 5) och att stegen i
avsnitt 7 skrivs ut.

Bygger på Excel-exporten ([narvaro-excel.md](narvaro-excel.md)) och ska
samordnas med "Mina pass" (`narvaro-mina-pass.md` på grenen
`claude/narvaro-mina-pass-plan`, se avsnitt 6).

## 1. Vad användaren vill

Datan ska bli tillgänglig, sökbar och lätt att förstå i ett kalkylark.
Tobias svar 2026-12-01:

| Fråga | Svar |
|---|---|
| Vad filen används till | Allt: se tillbaka på ett pass, följa en elev över tid, sammanställa och räkna, dela och arkivera |
| Program | Google Kalkylark, om filen fungerar lika bra i Excel |
| Omfång | Varierar: ett pass, ett urval, en vecka eller allt |
| Filtrera på | Elev, datum och pass, klass eller ämne (stämpel inte bland de viktigaste) |

Bakgrund: arket som klistras in har hela klassens vecka, också andra lärares
pass. Tobias håller bara några. Schemakopplingen pekar oftast ut rätt pass.
Han använder både mobil och dator.

## 2. Det som sparas (sammanfattning)

- **Veckodokument** (`w2026-47`, krypterat): `sheets` (klassernas ark med
  kolumner och kryss), `notes` (per pass `datum|dag|kolumn`: stämplar och
  fritext per elev, och tillagda elever), `groups` (de 40 senaste passen),
  `passNames`.
- **`settings`**: stämplarna. **`grupper`**: de sparade indelningarna.
- **Schemakopplingen** sparas inte. Den räknas fram från veckodag och
  överlappande tid, och klassen tas ur titeln.
- **Gallring**: en vecka vars måndag är äldre än 365 dagar tas bort.
  Exporten är det enda sättet att behålla den.

## 3. Bristerna i dagens fil

1. Den skiljer inte på Tobias pass och andras.
2. Urvalet görs per vecka och klass, inte per pass.
3. Den har 23+ kolumner, och Notering står långt till höger. Det är svårt att
   läsa på mobil.
4. Närvarande utan notering ger många rader utan innehåll.
5. Stämplarna står som `1` utan namn och färg.
6. Det finns bara ett blad: ingen översikt per elev eller pass.
7. Ämne tas ur texten före kolon i Innehåll. I Tobias riktiga data har bara
   v. 47 den formen ("Historia: …"); andra veckor står "Medea", "En öde ö…".

## 4. Mockuper

Mockuperna ligger i `mockups/narvaro-excel/` och är byggda med openpyxl.
Namnen är påhittade (`narvaroExample.ts`). Datan är v. 47–48, Rosa och Oliv,
9 pass och 109 rader. Formlerna är räknade om i LibreOffice. De är inte
provade i Google Kalkylark.

| Fil | Upplägg | Bra för | Sämre för |
|---|---|---|---|
| `A-lang-tabell.xlsx` | En rad per elev och pass i en Excel-tabell. Datum, Tid, Pass, Ämne, Klass, Elev, Stämplar (text), Notering först; Mitt pass, lärare, sal och övrigt efter; en färgad ✓-kolumn per stämpel. Rader utan notering är grå. | Filter, pivottabeller, alla omfång | Läsa ett pass eller en elev, mobil |
| `B-flik-per-pass.xlsx` | Översikt med en rad per pass och en länk till passets flik. Passets flik ser ut som textexporten, grupp för grupp. | Läsa ett pass i efterhand, skriva ut, mobil | Följa en elev, räkna. Hundratals flikar över en termin |
| `C-matris.xlsx` | Elev × pass, med stämplarnas bokstäver i färg och ✎ för fritext (som anteckning i cellen). Summor per elev. Fritexten finns också på en egen flik. | Översikt över klassen, mönster | Läsa fritext, mobil, många pass |
| `D-elevkort.xlsx` | Flikarna Elevkort och Pass har en väljare (en lista i en gul ruta) och visar elevens alla pass eller passets alla elever. Allt hämtas ur fliken Data (som A). Bara INDEX, MATCH och COUNTIF. | Följa en elev och se tillbaka på ett pass i samma fil, och Data för egna sammanställningar | Väljaren måste upptäckas, en i taget, högst 60 rader per kort |

**Rekommendation:** D, med Data byggd som A, och matrisen från C som en
valfri extra flik.

## 5. Öppna frågor för Tobias

1. Vilket upplägg, eller vilken kombination av A–D?
2. Ska närvarande utan notering vara med som rader (som i dag) eller väljas
   bort i dialogen?
3. Ämne: ska kolumnen finnas kvar när Innehåll sällan har "Ämne: …"? Ett
   alternativ är att visa Innehåll i sin helhet och låta Ämne vara titeln
   utan klass.
4. Ska filen provas i Google Kalkylark med mockuperna innan planen skrivs
   färdigt? (Tabeller, villkorsstyrd formatering, listval och interna länkar
   behöver provas där.)

## 6. Samordning med "Mina pass"

Sessionen om att hämta anteckningar bygger (enligt den 2026-12-01):

- `ExportInput.only?: ReadonlySet<string>`, de kryssade styckena, med id
  `${sessionKey}|${klasser.join('+')}`. `exportText`, `exportHtml` och
  `exportRows` tar bara med dem när `only` finns.
- `exportItems(input)`: rader för passlistan i exportdialogen.
- `owner: 'mine' | 'other' | 'unknown'` ur `utils/narvaroMine.ts`, med
  undantag per pass i veckofältet `passOwners`.
- Kolumnen **Mitt pass** (1 eller tom) i `exportRows`.

Den här planen bygger därför vidare på `exportRows` med `only` och Mitt
pass. Den gör ingen egen passlista i dialogen.

## 7. Teknik (utkast, beror på valet)

- `src/utils/xlsx.ts` klarar i dag ett blad med fet och låst rubrikrad,
  filter, datum och klockslag. A–D behöver dessutom flera blad, fyllnadsfärg,
  radbrytning, villkorsstyrd formatering, och för D formler, listval och
  namngivna områden; för B interna länkar och för C anteckningar.
  Förslag: bygg ut `xlsx.ts` del för del med test, i stället för ett nytt
  bibliotek (exceljs är stort och nämns inte i projektet). Beslutas när
  upplägget är valt.
- Logiken läggs i `utils/narvaroExport.ts` eller i en ny
  `utils/narvaroExcel.ts`, med test. Inget i `Narvaro.tsx`.
- Ingen ändring i backend. Filen byggs i webbläsaren och skickas ingenstans.

## 8. Prov (när det är byggt)

1. Öppna filen i Google Kalkylark (uppladdad och konverterad) och i Excel:
   ingen reparationsfråga, och väljare, färger och filter fungerar.
2. Mobil: Kalkylark-appen visar Elevkort och Pass läsbart.
3. Lång fritext med radbrytning och en notering som börjar med "=" kommer
   fram som den skrevs.
