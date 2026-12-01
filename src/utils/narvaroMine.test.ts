import { describe, expect, it } from 'vitest';
import { combineSheets, dayColumns, PassChoice } from '@/utils/narvaro';
import { CLASSES, ME, sheets, week } from '@/utils/__fixtures__/narvaroSchedule';
import {
  Owner,
  defaultMyPass,
  noteOwner,
  overrideFor,
  ownerForChoice,
  passOwner,
  sanitizeMineFilter,
  scheduleOwner,
  setOwner,
  shownAsMine,
  toggleOwner,
} from '@/utils/narvaroMine';
import type { ScheduledEntry } from '@/types/schedule';

const entry = (teacher: string, title = 'Tema Rosa'): ScheduledEntry => ({
  id: 'x', instanceId: 'x', title, teacher, room: '', color: '#fff', duration: 0,
  day: 'Måndag', startTime: '08:30', endTime: '10:00',
});

describe('scheduleOwner', () => {
  it('namnet i lärarfältet, också bland flera och med mellanslag', () => {
    expect(scheduleOwner([entry('Victor, Tobias')], 'Tobias')).toBe('mine');
    expect(scheduleOwner([entry('Tobias  ')], ' tobias ')).toBe('mine');
  });

  it('ett pass utan lärare är andras, och "Alla" räknas inte', () => {
    expect(scheduleOwner([entry('')], 'Tobias')).toBe('other');
    expect(scheduleOwner([entry('Alla')], 'Tobias')).toBe('other');
    expect(scheduleOwner([entry('Tobiasson')], 'Tobias')).toBe('other');
  });

  it('okänt utan schema, utan schemapass eller utan namn', () => {
    expect(scheduleOwner(null, 'Tobias')).toBe('unknown');
    expect(scheduleOwner([], 'Tobias')).toBe('unknown');
    expect(scheduleOwner([entry('Tobias')], '  ')).toBe('unknown');
  });
});

describe('ownerForChoice', () => {
  const table = combineSheets(sheets(), CLASSES);
  const col = (day: string, i: number) => dayColumns(table, day)[i].id;
  const at = (day: string, pass: PassChoice, selected: string[], weekEntries: ScheduledEntry[] | null = week()) =>
    ownerForChoice({ table, day, pass, weekEntries, classNames: CLASSES, selected, myName: ME });

  it('bara den valda klassens pass räknas när passen är uppdelade på klass', () => {
    expect(at('Måndag', col('Måndag', 0), ['Rosa'])).toBe('mine');
    expect(at('Måndag', col('Måndag', 0), ['Oliv'])).toBe('other');
    expect(at('Måndag', col('Måndag', 0), ['Oliv', 'Rosa'])).toBe('mine');
  });

  it('nivågrupper gäller alla klasser', () => {
    // Engelska 2 (Kim) på tisdagen, samtidigt som Engelska 1 och Grund.
    expect(at('Tisdag', col('Tisdag', 1), ['Grund'])).toBe('mine');
  });

  it('en annan klass pass räknas inte, också när Grund saknar ark', () => {
    const two = combineSheets({ Oliv: sheets().Oliv, Rosa: sheets().Rosa }, ['Oliv', 'Rosa']);
    const first = dayColumns(two, 'Måndag')[0].id;
    const own = (selected: string[], myName: string) =>
      ownerForChoice({ table: two, day: 'Måndag', pass: first, weekEntries: week(), classNames: ['Oliv', 'Rosa'], selected, myName });
    // Sam har Tema Oliv; Rosas pass är Kims. Tema Grund namnger ingen känd klass och räknas för båda.
    expect(own(['Rosa'], 'Sam')).toBe('other');
    expect(own(['Oliv'], 'Sam')).toBe('mine');
    expect(own(['Rosa'], 'Robin')).toBe('mine');
  });

  it('heldagspass med "Alla" är inte användarens; utan schema okänt', () => {
    expect(at('Torsdag', 'day', ['Rosa'], week({ studiebesok: true }))).toBe('other');
    expect(at('Måndag', col('Måndag', 0), ['Rosa'], null)).toBe('unknown');
  });
});

describe('rättelser', () => {
  const KEY = '2026-11-16|Måndag|B';

  it('läser rättelsen för klasserna', () => {
    const store = { [KEY]: { Rosa: true, Oliv: false } };
    expect(overrideFor(store, KEY, ['Rosa'])).toBe(true);
    expect(overrideFor(store, KEY, ['Oliv'])).toBe(false);
    expect(overrideFor(store, KEY, ['Oliv', 'Rosa'])).toBe(true);
    expect(overrideFor(store, KEY, ['Grund'])).toBeUndefined();
    expect(overrideFor({}, KEY, ['Rosa'])).toBeUndefined();
  });

  it('rättelsen vinner över schemat', () => {
    expect(passOwner('other', true)).toBe('mine');
    expect(passOwner('mine', false)).toBe('other');
    expect(passOwner('unknown', undefined)).toBe('unknown');
    expect(['mine', 'other', 'unknown'].map(o => shownAsMine(o as Owner))).toEqual([true, false, true]);
  });

  it('sätter och tar bort per klass', () => {
    let store = setOwner({}, KEY, ['Oliv', 'Rosa'], true);
    expect(store).toEqual({ [KEY]: { Oliv: true, Rosa: true } });
    store = setOwner(store, KEY, ['Oliv'], null);
    expect(store).toEqual({ [KEY]: { Rosa: true } });
    expect(setOwner(store, KEY, ['Rosa'], null)).toEqual({});
  });

  it('ett tryck rättar, ett till tar bort rättelsen', () => {
    const once = toggleOwner({}, KEY, ['Rosa'], 'other');
    expect(once).toEqual({ [KEY]: { Rosa: true } });
    expect(toggleOwner(once, KEY, ['Rosa'], 'other')).toEqual({});
    const notMine = toggleOwner({}, KEY, ['Rosa'], 'mine');
    expect(notMine).toEqual({ [KEY]: { Rosa: false } });
    expect(toggleOwner(notMine, KEY, ['Rosa'], 'mine')).toEqual({});
    // Ett okänt pass visas; första trycket döljer det.
    expect(toggleOwner({}, KEY, ['Rosa'], 'unknown')).toEqual({ [KEY]: { Rosa: false } });
  });

  it('läget per enhet', () => {
    expect(sanitizeMineFilter('all')).toBe('all');
    expect(sanitizeMineFilter('x')).toBe('mine');
    expect(sanitizeMineFilter(undefined)).toBe('mine');
  });
});

describe('defaultMyPass', () => {
  const table = combineSheets(sheets(), CLASSES);
  const [b, c, d] = dayColumns(table, 'Måndag').map(x => x.id);
  const owners: Record<string, Owner> = { [b]: 'other', [c]: 'mine', [d]: 'mine' };
  const ownerOf = (p: PassChoice) => owners[p] ?? 'unknown';
  const at = (h: number, m: number) => new Date(2026, 10, 16, h, m);

  it('mitt pass som pågår, från tio minuter före', () => {
    expect(defaultMyPass(table, 'Måndag', at(10, 30), ownerOf)).toBe(c);
    expect(defaultMyPass(table, 'Måndag', at(12, 25), ownerOf)).toBe(d);
  });

  it('annars mitt nästa pass samma dag, och inte ett annat som pågår', () => {
    expect(defaultMyPass(table, 'Måndag', at(8, 40), ownerOf)).toBe(c);
  });

  it('annars som förut', () => {
    expect(defaultMyPass(table, 'Måndag', at(15, 0), ownerOf)).toBe(d);
    expect(defaultMyPass(table, 'Tisdag', at(8, 40), ownerOf)).not.toBe(c);
  });
});

describe('noteOwner', () => {
  const all = sheets();
  const table = combineSheets(all, CLASSES);
  const b = dayColumns(table, 'Måndag')[0];
  const key = `2026-11-16|Måndag|${b.letter}`;
  const notes = { [key]: { label: '', people: { 'Rosa Ett': { tags: ['aktiv'], note: '' } }, added: [] } };
  const at = (over: Partial<Parameters<typeof noteOwner>[0]> = {}) =>
    noteOwner({ key, notes, sheets: all, weekEntries: week(), classNames: CLASSES, myName: ME, passOwners: {}, ...over });

  it('klassen med noteringar avgör', () => {
    expect(at()).toBe('mine');
    const oliv = { [key]: { label: '', people: { 'Oliv Ett': { tags: ['aktiv'], note: '' } }, added: [] } };
    expect(at({ notes: oliv })).toBe('other');
  });

  it('rättelsen gäller, och utan schema är det okänt', () => {
    expect(at({ passOwners: { [key]: { Rosa: false } } })).toBe('other');
    expect(at({ weekEntries: null })).toBe('unknown');
  });
});
