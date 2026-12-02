import { describe, expect, it } from 'vitest';
import { emptySession, NotesStore } from '@/utils/narvaro';
import { CLASSES, ME, sheet, sheets, week } from '@/utils/__fixtures__/narvaroSchedule';
import {
  WeekMapInput,
  adjacentPass,
  isCellSelected,
  mapWeeks,
  sanitizeWeekMapMode,
  startCell,
  visibleCells,
  weekMapDays,
} from '@/utils/narvaroWeekMap';

const base = (over: Partial<WeekMapInput> = {}): WeekMapInput => ({
  sheets: sheets(),
  allClasses: CLASSES,
  chosen: ['Grund'],
  classNames: CLASSES,
  weekEntries: week(),
  myName: ME,
  notes: {},
  weekKey: 'w2026-47',
  now: new Date(2026, 10, 16, 10, 20),
  ...over,
});
const dayOf = (input: WeekMapInput, name: string) => weekMapDays(input).find(d => d.day === name)!;
const note = (name: string) => ({ ...emptySession(''), people: { [name]: { tags: [], note: 'x' } } });

describe('weekMapDays', () => {
  it('fem dagar med en ruta per kolumn i arket och rätt datum', () => {
    const days = weekMapDays(base());
    expect(days.map(d => d.day)).toEqual(['Måndag', 'Tisdag', 'Onsdag', 'Torsdag', 'Fredag']);
    expect(days.map(d => d.cells.length)).toEqual([3, 3, 3, 4, 3]);
    expect(days[0].date).toEqual(new Date(2026, 10, 16));
    expect(days.map(d => d.isToday)).toEqual([true, false, false, false, false]);
  });

  it('rutan har schemats titel, lärare, tid och antal för den valda klassen', () => {
    const [b, c, d] = dayOf(base(), 'Måndag').cells;
    expect([b.letters, b.time, b.title, b.teachers]).toEqual(['B', '08:30', 'Tema Grund', ['Robin']]);
    expect(c.time).toBe('10:15');
    expect(d.present).toBe(2);
    expect(d.empty).toBe(false);
    expect(b.more).toBe(0);
  });

  it('det egna passet först bland klassernas, och fler pass räknas', () => {
    const [b] = dayOf(base({ chosen: ['Grund', 'Rosa'] }), 'Måndag').cells;
    expect(b.title).toBe('Tema Rosa');
    expect(b.mine).toBe(true);
    expect(b.more).toBe(1);
    const [, f] = dayOf(base(), 'Tisdag').cells;
    expect([f.title, f.mine, f.more]).toEqual(['Engelska 2', true, 2]);
  });

  it('utan schema heter rutorna som i arket', () => {
    const [b, , d] = dayOf(base({ weekEntries: null }), 'Måndag').cells;
    expect([b.title, b.time, b.teachers, b.mine]).toEqual(['8.30-9.45', '08:30', [], false]);
    expect(d.title).toBe('12.30-14.00');
    const [e] = dayOf(base({ weekEntries: null }), 'Tisdag').cells;
    expect([e.title, e.time]).toEqual(['Studieverkstad', '']);
  });

  it('studiebesöket slås ihop till en ruta som väljer hela dagen', () => {
    const cells = dayOf(base({ weekEntries: week({ studiebesok: true }) }), 'Torsdag').cells;
    expect(cells.map(c => c.letters)).toEqual(['K–M', 'N']);
    expect(cells[0]).toMatchObject({ pass: 'day', time: '08:30–15:30', title: 'Studiebesök i Malmö', mine: true });
    expect(cells[0].columns).toHaveLength(3);
    expect(isCellSelected(cells[0], cells[0].columns[1])).toBe(true);
    expect(isCellSelected(cells[0], 'day')).toBe(true);
    expect(cells[1].title).toBe('Studieverkstad');
  });

  it('en tom kolumn i arket', () => {
    const empty = sheet(['Ingen Kryss']);
    empty.people[0].marks = empty.people[0].marks.map(m => (m === null ? null : false));
    const [b] = dayOf(base({ sheets: { ...sheets(), Grund: empty } }), 'Måndag').cells;
    expect([b.present, b.empty]).toEqual([0, true]);
  });

  it('pricken: bara noteringar från de valda klasserna', () => {
    const notes: NotesStore = { '2026-11-16|Måndag|D': note('Oliv Ett') };
    expect(dayOf(base({ notes }), 'Måndag').cells[2].hasNotes).toBe(false);
    expect(dayOf(base({ notes, chosen: ['Oliv'] }), 'Måndag').cells[2].hasNotes).toBe(true);
    const grund: NotesStore = { '2026-11-16|Måndag|D': note('Grund Ett') };
    expect(dayOf(base({ notes: grund }), 'Måndag').cells.map(c => c.hasNotes)).toEqual([false, false, true]);
  });

  it('en ihopslagen ruta får pricken av hela dagens eller en kolumns noteringar', () => {
    const input = (notes: NotesStore) => base({ notes, weekEntries: week({ studiebesok: true }) });
    expect(dayOf(input({ '2026-11-19|Torsdag|dag': note('Grund Ett') }), 'Torsdag').cells[0].hasNotes).toBe(true);
    expect(dayOf(input({ '2026-11-19|Torsdag|L': note('Grund Ett') }), 'Torsdag').cells[0].hasNotes).toBe(true);
    expect(dayOf(input({}), 'Torsdag').cells[0].hasNotes).toBe(false);
  });

  it('en tidigare vecka räknar datumen från sin måndag', () => {
    const days = weekMapDays(base({ weekKey: 'w2026-46' }));
    expect(days[0].date).toEqual(new Date(2026, 10, 9));
    expect(days.some(d => d.isToday)).toBe(false);
    const notes: NotesStore = { '2026-11-09|Måndag|B': note('Grund Ett') };
    expect(weekMapDays(base({ weekKey: 'w2026-46', notes }))[0].cells[0].hasNotes).toBe(true);
  });
});

describe('vems passet är', () => {
  it('ur schemat för de valda klasserna', () => {
    expect(dayOf(base(), 'Måndag').cells.map(c => c.owner)).toEqual(['other', 'other', 'other']);
    expect(dayOf(base({ chosen: ['Rosa'] }), 'Måndag').cells.map(c => c.owner)).toEqual(['mine', 'mine', 'mine']);
    // Engelska 2 (Kim) bland nivågrupperna gäller också Grund.
    expect(dayOf(base(), 'Tisdag').cells[1].owner).toBe('mine');
  });

  it('heldagspasset med "Alla" är andras, utan schema okänt', () => {
    expect(dayOf(base({ weekEntries: week({ studiebesok: true }) }), 'Torsdag').cells[0].owner).toBe('other');
    expect(dayOf(base({ weekEntries: null }), 'Måndag').cells.map(c => c.owner)).toEqual(['unknown', 'unknown', 'unknown']);
  });

  it('rättelsen för passet och klassen vinner', () => {
    const [b] = dayOf(base(), 'Måndag').cells;
    const key = '2026-11-16|Måndag|' + b.letters;
    const cell = dayOf(base({ passOwners: { [key]: { Grund: true } } }), 'Måndag').cells[0];
    expect([cell.owner, cell.overridden]).toEqual(['mine', true]);
    expect(dayOf(base({ passOwners: { [key]: { Rosa: true } } }), 'Måndag').cells[0].owner).toBe('other');
  });

  it('Mina pass döljer andras pass men behåller det valda', () => {
    const days = weekMapDays(base());
    const all = visibleCells(days, 'all');
    expect(all.hidden).toBe(0);
    const mine = visibleCells(days, 'mine');
    expect(mine.days[0].cells).toEqual([]);
    expect(mine.days[1].cells.map(c => c.owner)).toEqual(expect.arrayContaining(['mine']));
    expect(mine.hidden).toBe(days.flatMap(d => d.cells).filter(c => c.owner === 'other').length);
    const kept = visibleCells(days, 'mine', { day: 'Måndag', pass: days[0].cells[1].pass });
    expect(kept.days[0].cells.map(c => c.pass)).toEqual([days[0].cells[1].pass]);
  });
});

describe('projekt i kartan', () => {
  // Projektet har torsdagens tre första kolumner (studiebesöket).
  const inProject = (key: string) => /\|Torsdag\|[KLM]$/.test(key);
  const projectsAt = (key: string) => (inProject(key) ? ['p1'] : []);

  it('rutorna får projekten, och en heldag i projektet blir en ruta per pass', () => {
    const cells = dayOf(base({ weekEntries: week({ studiebesok: true }), projectsAt }), 'Torsdag').cells;
    expect(cells.map(c => c.letters)).toEqual(['K', 'L', 'M', 'N']);
    expect(cells.map(c => c.projects)).toEqual([['p1'], ['p1'], ['p1'], []]);
    // Varje ruta har sin kolumns tid, inte heldagens start.
    expect(cells.slice(0, 3).map(c => c.time)).toEqual(['08:30', '10:15', '12:30']);
    expect(cells[0].title).toBe('Studiebesök i Malmö');
  });

  it('utan projekt slås heldagen ihop som förut', () => {
    const cells = dayOf(base({ weekEntries: week({ studiebesok: true }) }), 'Torsdag').cells;
    expect(cells.map(c => c.letters)).toEqual(['K–M', 'N']);
    expect(cells[0].projects).toEqual([]);
  });

  it('ett öppnat projekt döljer pass utanför projektet, också egna, men behåller det valda', () => {
    const days = weekMapDays(base({ projectsAt }));
    const shown = visibleCells(days, { project: 'p1' });
    expect(shown.days.flatMap(d => d.cells).map(c => c.letters)).toEqual(['K', 'L', 'M']);
    expect(shown.hidden).toBe(days.flatMap(d => d.cells).length - 3);
    const kept = visibleCells(days, { project: 'p1' }, { day: 'Måndag', pass: days[0].cells[0].pass });
    expect(kept.days[0].cells).toHaveLength(1);
    expect(visibleCells(days, { project: 'annat' }).days.flatMap(d => d.cells)).toEqual([]);
  });
});

describe('adjacentPass', () => {
  const days = weekMapDays(base({ weekEntries: week({ studiebesok: true }) }));
  const id = (day: string, i: number) => days.find(d => d.day === day)!.cells[i].pass;

  it('går framåt och bakåt inom dagen och över dagar', () => {
    expect(adjacentPass(days, 'Måndag', id('Måndag', 0), 1)).toEqual({ day: 'Måndag', pass: id('Måndag', 1) });
    expect(adjacentPass(days, 'Måndag', id('Måndag', 2), 1)).toEqual({ day: 'Tisdag', pass: id('Tisdag', 0) });
    expect(adjacentPass(days, 'Tisdag', id('Tisdag', 0), -1)).toEqual({ day: 'Måndag', pass: id('Måndag', 2) });
  });
  it('en ihopslagen ruta är ett steg', () => {
    expect(adjacentPass(days, 'Onsdag', id('Onsdag', 2), 1)).toEqual({ day: 'Torsdag', pass: 'day' });
    expect(adjacentPass(days, 'Torsdag', 'day', 1)).toEqual({ day: 'Torsdag', pass: id('Torsdag', 1) });
  });
  it('från hela dagen: framåt till dagens första, bakåt till förra dagens sista', () => {
    expect(adjacentPass(days, 'Tisdag', 'day', 1)).toEqual({ day: 'Tisdag', pass: id('Tisdag', 0) });
    expect(adjacentPass(days, 'Tisdag', 'day', -1)).toEqual({ day: 'Måndag', pass: id('Måndag', 2) });
  });
  it('null vid veckans början och slut', () => {
    expect(adjacentPass(days, 'Måndag', id('Måndag', 0), -1)).toBeNull();
    expect(adjacentPass(days, 'Fredag', id('Fredag', 2), 1)).toBeNull();
    expect(adjacentPass(days, 'Måndag', 'day', -1)).toBeNull();
  });
});

describe('mapWeeks', () => {
  it('veckor med ark eller noteringar och den här veckan, äldst först', () => {
    const tables = { 'w2026-45': { Grund: sheet(['A B']) }, 'w2026-44': {} };
    const notes: NotesStore = {
      '2026-11-10|Tisdag|F': note('A B'),
      '2026-10-27|Tisdag|F': emptySession('tom'),
    };
    expect(mapWeeks(tables, notes, 'w2026-47')).toEqual([
      { week: 'w2026-45', hasNotes: false },
      { week: 'w2026-46', hasNotes: true },
      { week: 'w2026-47', hasNotes: false },
    ]);
  });

  it('andras pass ger ingen prick', () => {
    const tables = { 'w2026-46': { Grund: sheet(['A B']) } };
    const notes: NotesStore = { '2026-11-10|Tisdag|F': note('A B') };
    expect(mapWeeks(tables, notes, 'w2026-47', () => true)[0]).toEqual({ week: 'w2026-46', hasNotes: false });
    expect(mapWeeks(tables, notes, 'w2026-47', () => false)[0]).toEqual({ week: 'w2026-46', hasNotes: true });
  });
});

describe('sanitizeWeekMapMode', () => {
  it('bara day eller week', () => {
    expect(sanitizeWeekMapMode('day')).toBe('day');
    expect(sanitizeWeekMapMode('week')).toBe('week');
    expect(sanitizeWeekMapMode(3)).toBe('week');
  });
});

describe('startCell', () => {
  const days = weekMapDays(base({ weekEntries: null }));
  const at = (d: Date) => startCell(days, d);

  it('passet som pågår eller kommer härnäst', () => {
    // Måndag 16/11 kl. 10.20: passet 10.00 pågår.
    expect(at(new Date(2026, 10, 16, 10, 20))).toEqual({ day: 'Måndag', pass: days[0].cells[1].pass });
    // Kl. 11.50: 10.00-passet är mer än en kvart över tiden, nästa är 12.30.
    expect(at(new Date(2026, 10, 16, 11, 50))).toEqual({ day: 'Måndag', pass: days[0].cells[2].pass });
    // Efter måndagens sista pass: tisdagens första.
    expect(at(new Date(2026, 10, 16, 18, 0))?.day).toBe('Tisdag');
  });

  it('en tidigare vecka: veckans första; en tom karta: null', () => {
    expect(at(new Date(2027, 0, 1))).toEqual({ day: 'Måndag', pass: days[0].cells[0].pass });
    expect(startCell([], new Date())).toBeNull();
  });
});
