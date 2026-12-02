// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
  selectionForDay,
  toggleClassOnDay,
  cleanClassName,
  classesOnDay,
  combineSheets,
  groupsKey,
  isConfident,
  normalizeSessionKey,
  suggestClass,
  dateForDay,
  defaultDay,
  defaultPass,
  runningPass,
  dayColumns,
  gridFromHtml,
  gridFromText,
  groupCount,
  groupView,
  historyKeys,
  isoWeek,
  moveToGroup,
  movePassGroup,
  addPassGroup,
  removePassGroup,
  groupTitle,
  parseAttendance,
  parsePasted,
  passTime,
  randomGroups,
  roster,
  sanitizeGroups,
  sanitizeNotes,
  sanitizeStamps,
  sanitizeTable,
  sessionKey,
  sessionChoice,
  sessionLines,
  sessionRows,
  sessionText,
  setPersonNote,
  toggleStamp,
  trimSessions,
  emptySession,
  DEFAULT_STAMPS,
  MAX_PASS_NAME_LENGTH,
  cleanPassName,
  namePass,
  passNameFor,
  sanitizePassNames,
  sessionLabel,
  setPassName,
  firstNames,
  groupsText,
  splitName,
} from '@/utils/narvaro';
import { exampleTable } from '@/utils/narvaroExample';

/** Som arket: A1:A2 sammanslagna, dagarna sammanslagna över sina pass. */
const cb = (v: number | boolean) => `<td data-sheets-value='{"1":4,"4":${v}}'></td>`;
const person = (name: string, marks: (number | boolean)[]) => `<tr><td>${name}</td>${marks.map(cb).join('')}</tr>`;
const SHEET_HTML = `<google-sheets-html-origin><table><tbody>
  <tr><td rowspan="2">Namn</td><td colspan="3">Måndag</td><td colspan="3">Tisdag</td></tr>
  <tr><td>8.30-9.45</td><td>10.00-11.30</td><td>Studieverkstad</td><td>8.30-9.45</td><td>Studieverkstad</td><td>Studieverkstad</td></tr>
  <tr><td colspan="7">TORA VEGA</td></tr>
  ${person('Test Person', [1, 0, 1, 0, 0, 1])}
  ${person('Annan Person', [false, true, true, true, false, false])}
  <tr><td colspan="7">ÖSTRA GREVIE</td></tr>
  ${person('Tredje Person', [1, 1, 1, 1, 1, 1])}
</tbody></table>`;

// Onsdag 4 november 2026, 10.15.
const WED = new Date(2026, 10, 4, 10, 15);

describe('inläsning', () => {
  it('läser HTML från arket med sammanslagna celler', () => {
    const table = parseAttendance(gridFromHtml(SHEET_HTML));
    expect(table).not.toBeNull();
    expect(table!.groups).toEqual(['TORA VEGA', 'ÖSTRA GREVIE']);
    expect(table!.days).toEqual(['Måndag', 'Tisdag']);
    expect(table!.cols.map(c => `${c.letter}:${c.day}:${c.pass}`)).toEqual([
      'B:Måndag:8.30-9.45', 'C:Måndag:10.00-11.30', 'D:Måndag:Studieverkstad',
      'E:Tisdag:8.30-9.45', 'F:Tisdag:Studieverkstad', 'G:Tisdag:Studieverkstad',
    ]);
    expect(table!.people[0]).toMatchObject({ name: 'Test Person', group: 'TORA VEGA' });
    expect(table!.people[0].marks.slice(1)).toEqual([true, false, true, false, false, true]);
    expect(table!.people[2].group).toBe('ÖSTRA GREVIE');
  });

  it('läser tabbseparerad text med SANT och FALSKT', () => {
    const text = [
      '\tMåndag\t\tTisdag',
      '\t8.30-9.45\t10.00-11.30\t8.30-9.45',
      'KLASS A',
      'Ett Namn\tSANT\tFALSKT\tSANT',
    ].join('\n');
    const table = parsePasted(text, '');
    expect(table!.cols.map(c => c.day)).toEqual(['Måndag', 'Måndag', 'Tisdag']);
    expect(table!.people[0].marks.slice(1)).toEqual([true, false, true]);
  });

  it('klarar citerade celler med radbrytning', () => {
    expect(gridFromText('a\t"två\nrader"\tc\nd')).toEqual([['a', 'två\nrader', 'c'], ['d']]);
    expect(gridFromText('"säger ""hej"""\tx')).toEqual([['säger "hej"', 'x']]);
  });

  it('hoppar över lösa kryssrutor utanför tabellen', () => {
    const text = [
      '\tMåndag\t',
      '\t8.30-9.45\t10.00-11.30\t\t',
      'TORA VEGA',
      'Ett Namn\tTRUE\tFALSE\tFALSE\tFALSE',
      'Två Namn\tFALSE\tTRUE',
    ].join('\n');
    const table = parsePasted(text, '')!;
    expect(table.cols.map(c => c.pass)).toEqual(['8.30-9.45', '10.00-11.30']);
  });

  it('namnger kolumnerna efter bokstaven när arket saknar passrad', () => {
    expect(parsePasted('Namn\tTRUE\tFALSE', '')!.cols.map(c => c.pass)).toEqual(['Kolumn B', 'Kolumn C']);
  });

  it('ger null när det inte finns några kryssrutor', () => {
    expect(parsePasted('hej\tdå\nfoo\tbar', '')).toBeNull();
    expect(parsePasted('', '<p>ingen tabell</p>')).toBeNull();
  });

  it('faller tillbaka på texten när HTML:en inte går att läsa', () => {
    expect(parsePasted('\tMåndag\nNamn\tTRUE', '<p>bild</p>')!.people).toHaveLength(1);
  });

  it('läser tiden i passnamnet', () => {
    expect(passTime('8.30-9.45')).toEqual([510, 585]);
    expect(passTime('12:30 – 14:30')).toEqual([750, 870]);
    expect(passTime('Studieverkstad')).toBeNull();
  });
});

describe('datum och urval', () => {
  const table = parseAttendance(gridFromHtml(SHEET_HTML))!;

  it('räknar veckonummer och dagens datum i veckan', () => {
    expect(isoWeek(WED)).toBe(45);
    expect(dateForDay('Måndag', WED).getDate()).toBe(2);
    // Söndag räknas till samma vecka som måndagen före.
    expect(dateForDay('Måndag', new Date(2026, 10, 8)).getDate()).toBe(2);
  });

  it('väljer dagens veckodag om den finns, annars den första', () => {
    expect(defaultDay(table, new Date(2026, 10, 3))).toBe('Tisdag');
    expect(defaultDay(table, WED)).toBe('Måndag');
  });

  it('väljer passet som pågår, annars det senaste med kryss', () => {
    const tue = new Date(2026, 10, 3, 8, 25);
    expect(defaultPass(table, 'Tisdag', tue)).toBe('c4');
    expect(defaultPass(table, 'Måndag', WED)).toBe('c3');
  });

  it('väljer aldrig Hela dagen av sig själv när dagen har pass', () => {
    const grid = [['', 'Måndag', '', ''], ['', '8.30-9.45', '10.00-11.30', '12.30-14.00']];
    const empty = parseAttendance([...grid, ['A B', 'FALSE', 'FALSE', 'FALSE']])!;
    const [c1, c2, c3] = dayColumns(empty, 'Måndag').map(c => c.id);
    const mon = (h: number, m: number) => new Date(2026, 10, 16, h, m);
    // Inga kryss än: nästa pass efter tid, annars det senaste som börjat.
    expect(defaultPass(empty, 'Måndag', mon(7, 50))).toBe(c1);
    expect(defaultPass(empty, 'Måndag', mon(11, 40))).toBe(c3);
    expect(defaultPass(empty, 'Måndag', mon(15, 0))).toBe(c3);
    // En annan dag utan kryss: dagens första pass.
    expect(defaultPass(empty, 'Måndag', new Date(2026, 10, 17, 9, 0))).toBe(c1);
    expect(runningPass(empty, 'Måndag', mon(9, 55))).toBe(c2);
    expect(runningPass(empty, 'Måndag', mon(11, 40))).toBeNull();
    expect(runningPass(empty, 'Måndag', new Date(2026, 10, 17, 9, 0))).toBeNull();
  });

  it('räknar närvarande per pass, klass och tillagda', () => {
    const sel = { klass: 'all', day: 'Måndag', pass: 'c1', added: [] as string[] };
    expect(roster(table, sel).present.map(p => p.name)).toEqual(['Test Person', 'Tredje Person']);
    expect(roster(table, { ...sel, klass: 'TORA VEGA' }).absent.map(p => p.name)).toEqual(['Annan Person']);
    expect(roster(table, { ...sel, added: ['Annan Person'] }).present).toHaveLength(3);
    expect(roster(table, { ...sel, pass: 'day' }).present).toHaveLength(3);
  });

  it('ger olika nycklar för pass med samma namn', () => {
    expect(sessionKey(table, 'Tisdag', 'c5', WED)).not.toBe(sessionKey(table, 'Tisdag', 'c6', WED));
    expect(sessionKey(table, 'Måndag', 'day', WED)).toBe('2026-11-02|Måndag|dag');
    expect(sessionKey(table, 'Tisdag', 'c5', WED)).toBe('2026-11-03|Tisdag|F');
  });
});

describe('passens namn', () => {
  const table = parseAttendance(gridFromHtml(SHEET_HTML))!;
  const key = '2026-11-02|Måndag|B';

  it('sätter namnet före tiden i rubriken', () => {
    const col = table.cols.find(c => c.id === 'c1')!;
    expect(sessionLabel(table, 'Måndag', 'c1', WED)).toBe(`Måndag 2/11 · ${col.pass}`);
    expect(sessionLabel(table, 'Måndag', 'c1', WED, 'Svenska')).toBe(`Måndag 2/11 · Svenska · ${col.pass}`);
    expect(sessionLabel(table, 'Måndag', 'day', WED, 'Studiedag')).toBe('Måndag 2/11 · Studiedag · hela dagen');
  });

  it('städar namnet', () => {
    expect(cleanPassName('  Svenska \n  kap 4 ')).toBe('Svenska kap 4');
    expect(cleanPassName('x'.repeat(60))).toHaveLength(MAX_PASS_NAME_LENGTH);
  });

  it('ger alla visade klasser samma namn och tar bort med tomt namn', () => {
    let store = setPassName({}, key, ['Rosa', 'Grund'], ' Svenska ');
    expect(store).toEqual({ [key]: { Rosa: 'Svenska', Grund: 'Svenska' } });
    store = setPassName(store, key, ['Grund'], 'Matte');
    expect(store[key]).toEqual({ Rosa: 'Svenska', Grund: 'Matte' });
    store = setPassName(store, key, ['Rosa'], '');
    expect(store[key]).toEqual({ Grund: 'Matte' });
    expect(setPassName(store, key, ['Grund'], '   ')).toEqual({});
  });

  it('visar de visade klassernas olika namn', () => {
    const store = { [key]: { Rosa: 'Svenska', Grund: 'Matte', Oliv: 'Svenska' } };
    expect(passNameFor(store, key, ['Rosa', 'Grund', 'Oliv'])).toBe('Svenska / Matte');
    expect(passNameFor(store, key, ['Rosa', 'Oliv', 'Blå'])).toBe('Svenska');
    expect(passNameFor(store, key, ['Blå'])).toBe('');
    expect(passNameFor(store, 'annat', ['Rosa'])).toBe('');
  });

  it('ger passets anteckningar den nya rubriken', () => {
    const notes = { [key]: setPersonNote(emptySession('Måndag 2/11 · 8.30'), 'A', { tags: [], note: 'x' }) };
    const labelFor = (name: string) => ['Måndag 2/11', name, '8.30'].filter(Boolean).join(' · ');
    const named = namePass(notes, {}, { key, classes: ['Rosa'], name: 'Svenska', labelFor });
    expect(named.notes[key].label).toBe('Måndag 2/11 · Svenska · 8.30');
    expect(named.notes[key].people).toEqual(notes[key].people);
    const other = namePass(notes, {}, { key: 'annat', classes: ['Rosa'], name: 'Svenska', labelFor });
    expect(other.notes).toBe(notes);
    expect(other.passNames).toEqual({ annat: { Rosa: 'Svenska' } });
  });

  it('läser sparade namn defensivt', () => {
    expect(sanitizePassNames(null)).toEqual({});
    expect(sanitizePassNames({ [key]: { Rosa: 'Svenska', Grund: 7 }, x: [] })).toEqual({ [key]: { Rosa: 'Svenska' } });
  });
});

describe('klasser', () => {
  const rosa = parseAttendance(gridFromHtml(SHEET_HTML))!;
  const grund = parsePasted([
    '\tMåndag\t\t\tTisdag',
    '\t8.30-9.45\t10.00-11.45\tStudieverkstad\t8.30-9.45',
    'TORA VEGA',
    'Ny Elev\tTRUE\tFALSE\tFALSE\tTRUE',
    'Test Person\tFALSE\tTRUE\tFALSE\tFALSE',
  ].join('\n'), '')!;

  it('visar flera klasser som en tabell, med pass ihopparade efter kolumn', () => {
    const both = combineSheets({ Rosa: rosa, Grund: grund }, ['Rosa', 'Grund']);
    expect(both.cols.map(c => `${c.letter}:${c.pass}`)).toEqual([
      'B:8.30-9.45', 'C:10.00-11.30', 'D:Studieverkstad', 'E:8.30-9.45', 'F:Studieverkstad', 'G:Studieverkstad',
    ]);
    expect(both.people.map(p => `${p.name}/${p.klass}`)).toEqual([
      'Test Person (Rosa)/Rosa', 'Annan Person/Rosa', 'Tredje Person/Rosa', 'Ny Elev/Grund', 'Test Person (Grund)/Grund',
    ]);
    const sel = { klass: 'all', day: 'Måndag', pass: 'c1', added: [] as string[] };
    expect(roster(both, sel).present.map(p => p.name)).toEqual(['Test Person (Rosa)', 'Tredje Person', 'Ny Elev']);
  });

  it('visar bara de valda klasserna', () => {
    const one = combineSheets({ Rosa: rosa, Grund: grund }, ['Grund']);
    expect(one.people.map(p => p.klass)).toEqual(['Grund', 'Grund']);
    expect(one.cols).toHaveLength(4);
  });

  describe('samma namn två gånger i ett ark', () => {
    const tvilling = parsePasted([
      '\tMåndag',
      '\t8.30-9.45',
      'Ali Hassan\tTRUE',
      'Nils Berg\tTRUE',
      'Ali Hassan\tTRUE',
    ].join('\n'), '')!;

    it('ger den andra ett löpnummer så att namnen blir unika', () => {
      const t = combineSheets({ Rosa: tvilling }, ['Rosa']);
      expect(t.people.map(p => p.name)).toEqual(['Ali Hassan (Rosa)', 'Nils Berg', 'Ali Hassan (Rosa 2)']);
    });

    it('ger samma namn oavsett vilka klasser som visas', () => {
      const sheets = { Rosa: tvilling, Grund: grund };
      const alone = combineSheets(sheets, ['Rosa']).people.map(p => p.name);
      const both = combineSheets(sheets, ['Grund', 'Rosa']).people.filter(p => p.klass === 'Rosa').map(p => p.name);
      expect(alone).toEqual(both);
    });

    it('räknar vidare om tillägget redan är någons namn', () => {
      const krock = parsePasted('\tMåndag\n\t8.30-9.45\nAli Hassan (Rosa 2)\tTRUE', '')!;
      const t = combineSheets({ Rosa: tvilling, Annan: krock }, ['Rosa', 'Annan']);
      expect(t.people.map(p => p.name)).toEqual(['Ali Hassan (Rosa)', 'Nils Berg', 'Ali Hassan (Rosa 3)', 'Ali Hassan (Rosa 2)']);
    });

    it('visar båda i gruppvyn och delar inte noteringar', () => {
      const t = combineSheets({ Rosa: tvilling }, ['Rosa']);
      const present = roster(t, { klass: 'all', day: 'Måndag', pass: 'c1', added: [] }).present.map(p => p.name);
      expect(groupView([['Ali Hassan (Rosa)', 'Nils Berg']], present).pool).toEqual(['Ali Hassan (Rosa 2)']);
      const sess = toggleStamp(emptySession(''), 'Ali Hassan (Rosa 2)', 'aktiv');
      expect(sessionLines(sess, present, null, DEFAULT_STAMPS)).toEqual([
        'Ali Hassan (Rosa)', 'Nils Berg', 'Ali Hassan (Rosa 2): Aktiv',
      ]);
      expect(Array.from(firstNames(present).values())).toEqual(['Ali H. (Rosa)', 'Nils', 'Ali H. (Rosa 2)']);
    });

    it('läser äldre noteringar och grupper med det gemensamma namnet som den förstas', () => {
      // Innan löpnumret fick båda "Ali Hassan (Rosa)" och kunde hamna i två grupper.
      const t = combineSheets({ Rosa: tvilling }, ['Rosa']);
      const present = t.people.map(p => p.name);
      const old = sanitizeGroups({ 'x#Rosa': { groups: [['Ali Hassan (Rosa)'], ['Ali Hassan (Rosa)', 'Nils Berg']] } })['x#Rosa'].groups;
      expect(groupView(old, present)).toEqual({
        groups: [['Ali Hassan (Rosa)'], ['Nils Berg']],
        pool: ['Ali Hassan (Rosa 2)'],
      });
      const notes = sanitizeNotes({ k: { label: '', people: { 'Ali Hassan (Rosa)': { tags: ['aktiv'], note: '' } }, added: [] } });
      expect(sessionLines(notes.k, present, null, DEFAULT_STAMPS)[0]).toBe('Ali Hassan (Rosa): Aktiv');
    });
  });

  describe('klasser per dag', () => {
    const oliv = parsePasted([
      '\tOnsdag',
      '\t8.30-9.45',
      'TORA VEGA',
      'Olle Oliv\tTRUE',
    ].join('\n'), '')!;
    const sheets = { Grund: grund, Oliv: oliv };
    const all = ['Grund', 'Oliv'];

    it('visar bara klasser som har pass den dagen', () => {
      expect(classesOnDay(sheets, all, 'Måndag')).toEqual(['Grund']);
      expect(classesOnDay(sheets, all, 'Onsdag')).toEqual(['Oliv']);
      expect(classesOnDay(sheets, all, 'Fredag')).toEqual([]);
    });

    it('släpper en vald klass för dagen och tar annars den första som har dagen', () => {
      expect(selectionForDay(sheets, all, ['Grund', 'Oliv'], 'Måndag')).toEqual(['Grund']);
      expect(selectionForDay(sheets, all, ['Grund'], 'Onsdag')).toEqual(['Oliv']);
      expect(selectionForDay(sheets, all, ['Oliv'], 'Fredag')).toEqual(['Oliv']);
      expect(selectionForDay(sheets, all, [], 'Fredag')).toEqual(['Grund']);
    });

    it('behåller klasser från andra dagar i det sparade valet', () => {
      expect(toggleClassOnDay(['Grund'], ['Grund', 'Oliv'], ['Grund', 'Rosa'], 'Rosa')).toEqual(['Grund', 'Rosa', 'Oliv']);
      expect(toggleClassOnDay(['Grund', 'Rosa'], ['Grund', 'Rosa', 'Oliv'], ['Grund', 'Rosa'], 'Rosa')).toEqual(['Grund', 'Oliv']);
      expect(toggleClassOnDay(['Grund'], ['Grund', 'Oliv'], ['Grund'], 'Grund')).toBeNull();
      expect(toggleClassOnDay(['Grund', 'Oliv'], ['Grund', 'Oliv'], [], 'Oliv')).toEqual(['Grund']);
    });
  });

  it('föreslår klassen vars namn känns igen', () => {
    expect(suggestClass(rosa, { Rosa: rosa, Grund: grund })).toEqual({ klass: 'Rosa', matched: 3, total: 3 });
    expect(isConfident(suggestClass(rosa, { Grund: grund }))).toBe(false);
    expect(suggestClass(rosa, { '': rosa })).toBeNull();
  });

  it('håller grupper isär per kombination av klasser', () => {
    expect(groupsKey('2026-11-02|Måndag|B', ['Rosa', 'Grund'])).toBe(groupsKey('2026-11-02|Måndag|B', ['Grund', 'Rosa']));
    expect(groupsKey('2026-11-02|Måndag|B', ['Rosa'])).not.toBe(groupsKey('2026-11-02|Måndag|B', ['Rosa', 'Grund']));
  });

  it('rensar klassnamn från tecknen som skiljer nycklarna åt', () => {
    expect(cleanClassName('  Rosa + Grund#1 ')).toBe('Rosa Grund 1');
  });
});

describe('anteckningar', () => {
  const table = parseAttendance(gridFromHtml(SHEET_HTML))!;

  it('sätter och tar bort stämplar', () => {
    let s = toggleStamp(emptySession('x'), 'Test Person', 'aktiv');
    expect(s.people['Test Person'].tags).toEqual(['aktiv']);
    s = toggleStamp(s, 'Test Person', 'aktiv');
    expect(s.people['Test Person']).toBeUndefined();
  });

  it('skriver passet som text per klass', () => {
    let s = toggleStamp(emptySession('Måndag 2/11 · 8.30-9.45'), 'Test Person', 'aktiv');
    s = setPersonNote(s, 'Tredje Person', { tags: ['stod'], note: 'frågade om uppsatsen' });
    // Utan pass: bara de med notering, i en lista utan skolor.
    expect(sessionText(s, table, DEFAULT_STAMPS)).toBe([
      'Måndag 2/11 · 8.30-9.45', '', 'Test Person: Aktiv',
      'Tredje Person: Behöver stöd. frågade om uppsatsen',
    ].join('\n'));
  });

  it('tar med alla närvarande, och delar på grupper med en tom rad', () => {
    const s = setPersonNote(emptySession('Pass'), 'B', { tags: ['aktiv'], note: '' });
    expect(sessionLines(s, ['A', 'B', 'C'], null, DEFAULT_STAMPS)).toEqual(['A', 'B: Aktiv', 'C']);
    // En notering på någon som inte är närvarande hamnar sist.
    expect(sessionLines(s, ['A'], null, DEFAULT_STAMPS)).toEqual(['A', 'B: Aktiv']);
    // Grupper: tomma och okända hoppas över, de utan grupp sist.
    expect(sessionLines(s, ['A', 'B', 'C'], [['C', 'Okänd'], [], ['B']], DEFAULT_STAMPS)).toEqual(['C', '', 'B: Aktiv', '', 'A']);
    expect(sessionLines(s, ['A', 'B'], [[], []], DEFAULT_STAMPS)).toEqual(['A', 'B: Aktiv']);
  });

  it('ger grupperna rubriker när de har namn', () => {
    const s = setPersonNote(emptySession('Pass'), 'B', { tags: ['aktiv'], note: '' });
    expect(sessionLines(s, ['A', 'B', 'C'], [['C'], ['B']], DEFAULT_STAMPS, ['Röda', '']))
      .toEqual(['Röda:', 'C', '', 'Grupp 2:', 'B: Aktiv', '', 'Utan grupp:', 'A']);
    // Utan namn som förut.
    expect(sessionLines(s, ['A', 'B', 'C'], [['C'], ['B']], DEFAULT_STAMPS, ['', ''])).toEqual(['C', '', 'B: Aktiv', '', 'A']);
    expect(sessionRows(s, ['B'], [['B']], DEFAULT_STAMPS, ['Röda'])[0][0]).toMatchObject({ group: 1, groupName: 'Röda' });
    expect(sessionRows(s, ['B'], null, DEFAULT_STAMPS)[0][0]).toMatchObject({ group: null, groupName: null });
  });

  it('läser dag och pass ur passets nyckel', () => {
    const col = table.cols[0];
    expect(sessionChoice(table, `2026-11-02|${col.day}|${col.letter}`)).toEqual({ day: col.day, pass: col.id });
    expect(sessionChoice(table, `2026-11-02|${col.day}|dag`)).toEqual({ day: col.day, pass: 'day' });
    expect(sessionChoice(table, `2026-11-02|${col.day}|ZZ`)).toEqual({ day: col.day, pass: null });
  });

  it('listar tidigare pass med noteringar, senaste först', () => {
    const withNote = setPersonNote(emptySession('a'), 'X', { tags: [], note: 'hej' });
    const store = { '2026-11-02|a': withNote, '2026-11-03|b': withNote, '2026-11-04|c': emptySession('c'), now: withNote };
    expect(historyKeys(store, 'now')).toEqual(['2026-11-03|b', '2026-11-02|a']);
  });
});

describe('grupper', () => {
  const names = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

  it('räknar antal grupper', () => {
    expect(groupCount('count', 4, 7)).toBe(4);
    expect(groupCount('count', 10, 3)).toBe(3);
    expect(groupCount('size', 3, 7)).toBe(2);
    expect(groupCount('size', 3, 0)).toBe(1);
  });

  it('delar alla i jämna grupper', () => {
    const groups = randomGroups(names, 3);
    expect(groups.map(g => g.length).sort()).toEqual([2, 2, 3]);
    expect(groups.flat().sort()).toEqual(names);
  });

  it('sprider de med stämpeln över grupperna', () => {
    const spread = new Set(['A', 'B', 'C']);
    for (let i = 0; i < 20; i++) {
      randomGroups(names, 3, spread).forEach(g => expect(g.filter(n => spread.has(n))).toHaveLength(1));
    }
  });

  it('visar bara närvarande och lägger de utan grupp i poolen', () => {
    expect(groupView([['A', 'B'], ['C', 'X']], ['A', 'B', 'C', 'D'])).toEqual({ groups: [['A', 'B'], ['C']], pool: ['D'] });
  });

  it('visar ett namn som står i två grupper bara i den första', () => {
    expect(groupView([['A', 'B'], ['A', 'C']], ['A', 'B', 'C'])).toEqual({ groups: [['A', 'B'], ['C']], pool: [] });
  });

  it('flyttar ett namn mellan grupper och till poolen', () => {
    const start = [['A', 'B'], ['C']];
    expect(moveToGroup(start, 'A', 1)).toEqual([['B'], ['C', 'A']]);
    expect(moveToGroup(start, 'A', 'pool')).toEqual([['B'], ['C']]);
    expect(start).toEqual([['A', 'B'], ['C']]);
  });

  it('håller gruppernas namn i takt när grupper läggs till, tas bort och namn flyttas', () => {
    const pg = { groups: [['A'], ['B'], ['C']], names: ['Röda', '', 'Gröna'], from: 't1' };
    expect(addPassGroup(pg)).toEqual({ groups: [['A'], ['B'], ['C'], []], names: ['Röda', '', 'Gröna', ''], from: 't1' });
    expect(removePassGroup(pg, 1)).toEqual({ groups: [['A'], ['C']], names: ['Röda', 'Gröna'], from: 't1' });
    expect(movePassGroup(pg, 'A', 2)).toEqual({ groups: [[], ['B'], ['C', 'A']], names: ['Röda', '', 'Gröna'], from: 't1' });
    expect(addPassGroup({ groups: [['A']] })).toEqual({ groups: [['A'], []] });
    expect(removePassGroup({ groups: [['A'], ['B']] }, 0)).toEqual({ groups: [['B']] });
  });

  it('ger gruppens namn eller Grupp N', () => {
    expect(groupTitle(['Röda', ''], 0)).toBe('Röda');
    expect(groupTitle(['Röda', ''], 1)).toBe('Grupp 2');
    expect(groupTitle(undefined, 2)).toBe('Grupp 3');
  });

  it('rensar de äldsta passen', () => {
    expect(Object.keys(trimSessions({ '2026-01-03': 1, '2026-01-01': 1, '2026-01-02': 1 }, 2))).toEqual(['2026-01-03', '2026-01-02']);
  });

  it('räknar inte och rensar inte det som ska behållas (projektpass)', () => {
    const store = { '2026-01-01': { project: 'p' }, '2026-01-02': {}, '2026-01-03': {}, '2026-01-04': {} };
    const kept = trimSessions<{ project?: string }>(store, 2, g => !!g.project);
    expect(Object.keys(kept).sort()).toEqual(['2026-01-01', '2026-01-03', '2026-01-04']);
    const one = { '2026-01-01': { project: 'p' }, '2026-01-02': {} };
    expect(trimSessions<{ project?: string }>(one, 1, g => !!g.project)).toBe(one);
  });
});

describe('lagring', () => {
  it('för över äldre passnycklar med passets namn', () => {
    expect(normalizeSessionKey('2026-11-04|Onsdag|G|Studieverkstad')).toBe('2026-11-04|Onsdag|G');
    expect(normalizeSessionKey('2026-11-04|Onsdag|dag|')).toBe('2026-11-04|Onsdag|dag');
    const merged = sanitizeNotes({
      '2026-11-04|Onsdag|G|Studieverkstad': { label: 'a', people: { A: { tags: ['x'], note: '' } } },
      '2026-11-04|Onsdag|G': { label: 'b', people: { B: { tags: [], note: 'hej' } } },
    });
    expect(Object.keys(merged)).toEqual(['2026-11-04|Onsdag|G']);
    expect(Object.keys(merged['2026-11-04|Onsdag|G'].people).sort()).toEqual(['A', 'B']);
  });

  it('läser gamla eller trasiga data utan att krascha', () => {
    expect(sanitizeTable(null)).toBeNull();
    expect(sanitizeTable({ people: [{ name: 'A', marks: [null, true, 'x'] }], cols: [{ index: 1, day: 'Måndag' }] }))
      .toMatchObject({ people: [{ name: 'A', group: '', marks: [null, true, null] }], days: ['Måndag'] });
    expect(sanitizeNotes({ k: { people: { A: { tags: ['a', 3] } } }, bad: 4 }))
      .toEqual({ k: { label: '', people: { A: { tags: ['a'], note: '' } }, added: [] } });
    expect(sanitizeStamps('x')).toEqual(DEFAULT_STAMPS);
    expect(sanitizeStamps([{ id: 'a', label: 'Egen', color: 'röd', custom: true }]))
      .toEqual([{ id: 'a', label: 'Egen', color: 'grey', custom: true }]);
    expect(sanitizeGroups({ 'k#Rosa': { groups: [['A', 1]] }, x: 2, gammal: { groups: [['A']] } }))
      .toEqual({ 'k#Rosa': { groups: [['A']] } });
    // Gruppernas namn och indelningen: kortas, fylls ut till gruppernas antal, släpps om de saknas.
    expect(sanitizeGroups({
      'k#Rosa': { groups: [['A'], ['B'], []], names: ['  Röda  ', 7], from: 't1' },
      'k#Grön': { groups: [['A']], names: ['', ''], from: 3 },
      'k#Blå': { groups: [['A']], names: ['x'.repeat(50)] },
      'k#Röd': { groups: [['A']], project: 'p1' },
      'k#Gul': { groups: [['A']], project: 5 },
    })).toEqual({
      'k#Rosa': { groups: [['A'], ['B'], []], names: ['Röda', '', ''], from: 't1' },
      'k#Grön': { groups: [['A']] },
      'k#Blå': { groups: [['A']], names: ['x'.repeat(30)] },
      'k#Röd': { groups: [['A']], project: 'p1' },
      'k#Gul': { groups: [['A']] },
    });
  });

  it('exemplet går att läsa och sparas oförändrat', () => {
    const ex = exampleTable();
    expect(ex.people).toHaveLength(22);
    expect(ex.groups).toEqual(['KLASS A', 'KLASS B']);
    expect(sanitizeTable(JSON.parse(JSON.stringify(ex)))).toEqual(ex);
  });
});

describe('groupsText', () => {
  it('har bara förnamnen', () => {
    const text = groupsText('Måndag 3/11 · 8.30-9.45', { groups: [['Amira Haddad', 'Nils Berg'], []], pool: ['Sara Lind'] });
    expect(text).toBe('Måndag 3/11 · 8.30-9.45\n\nGrupp 1: Amira, Nils\nGrupp 2: (tom)\n\nInte indelade: Sara');
  });

  it('ger efternamnets initial bara åt dem som delar förnamn, även mellan grupper', () => {
    const text = groupsText('Pass', { groups: [['Ali Hassan', 'Nils Berg'], ['Ali Said']], pool: [] });
    expect(text).toBe('Pass\n\nGrupp 1: Ali H., Nils\nGrupp 2: Ali S.');
  });

  it('tar inte med klassen som combineSheets satt efter namnet', () => {
    expect(groupsText('Pass', { groups: [['Ali Hassan (Rosa)', 'Nils Berg']], pool: [] })).toBe('Pass\n\nGrupp 1: Ali, Nils');
  });

  it('använder gruppernas namn', () => {
    expect(groupsText('Pass', { groups: [['Amira'], ['Nils']], pool: [] }, ['Röda', ''])).toBe('Pass\n\nRöda: Amira\nGrupp 2: Nils');
  });

  it('behåller ett namn med ett enda ord', () => {
    expect(groupsText('Pass', { groups: [['Amira', 'Nils Berg']], pool: [] })).toBe('Pass\n\nGrupp 1: Amira, Nils');
  });
});

describe('firstNames', () => {
  it('skiljer två med exakt samma namn åt med klassen', () => {
    const short = firstNames(['Ali Hassan (Rosa)', 'Ali Hassan (Grund)', 'Ali Said']);
    expect(Array.from(short.values())).toEqual(['Ali H. (Rosa)', 'Ali H. (Grund)', 'Ali S.']);
  });

  it('låter ett namn utan efternamn stå kvar när förnamnet delas', () => {
    expect(Array.from(firstNames(['Ali', 'Ali Said']).values())).toEqual(['Ali', 'Ali S.']);
  });

  it('splitName delar på första blanktecknet', () => {
    expect(splitName('Anna Maria Ek')).toEqual(['Anna', 'Maria Ek']);
    expect(splitName('Amira')).toEqual(['Amira', '']);
  });
});
