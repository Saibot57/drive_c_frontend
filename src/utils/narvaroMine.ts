/**
 * Mina pass i Närvarorutor: vems ett pass är enligt schemat, och
 * användarens rättelser av det. Se docs/plans/narvaro-mina-pass.md.
 *
 * Ett pass är användarens när namnet står i lärarfältet för klassens pass i
 * schemat. "Alla" räknas inte, och ett pass utan lärare är andras. Utan
 * schemapass för kolumnen, eller utan schema för veckan, vet sidan inte, och
 * passet visas då ändå. En rättelse gäller bara det tillfället, per klass.
 *
 * Allt här är rent.
 */

import type { ScheduledEntry } from '@/types/schedule';
import {
  AttendanceTable,
  NotesStore,
  PassChoice,
  PassOwners,
  combineSheets,
  dayColumns,
  defaultPass,
  normalizeSessionKey,
  sessionChoice,
  weekdayName,
} from '@/utils/narvaro';
import { entriesForChoice, entryClasses, sessionClasses } from '@/utils/narvaroSchedule';
import { splitTeacherNames } from '@/utils/scheduleStats';

export type Owner = 'mine' | 'other' | 'unknown';

/** Kartans och mobilens läge per enhet: bara mina pass eller alla. */
export type MineFilter = 'mine' | 'all';

export const MINE_FILTER_KEY = 'narvaro.mineFilter.v1';

export const sanitizeMineFilter = (raw: unknown): MineFilter => (raw === 'all' ? 'all' : 'mine');

/** Står namnet i lärarfältet? Ett tomt namn står aldrig där. */
export function namedTeacher(entry: ScheduledEntry, myName: string): boolean {
  const name = myName.trim().toLocaleLowerCase('sv');
  if (!name) return false;
  return splitTeacherNames(entry.teacher).some(n => n.toLocaleLowerCase('sv') === name);
}

/**
 * Vems passen är enligt schemat. `entries` är klassens schemapass för
 * kolumnen, eller null när veckan saknar schema.
 */
export function scheduleOwner(entries: readonly ScheduledEntry[] | null, myName: string): Owner {
  if (!entries || !entries.length || !myName.trim()) return 'unknown';
  return entries.some(e => namedTeacher(e, myName)) ? 'mine' : 'other';
}

/**
 * Schemapassen som räknas för klasserna: alla utom de som namnger en annan
 * känd klass ("Tema Oliv" när Rosa visas). Strängare än `entriesForClasses`,
 * som tar med alla pass när ett av dem saknar klass i titeln, så att Tema
 * Oliv inte gör Rosas pass till användarens när Grund saknar ark.
 */
export function entriesForOwner(entries: readonly ScheduledEntry[], classNames: string[], selected: readonly string[]): ScheduledEntry[] {
  return entries.filter(e => {
    const named = entryClasses(e.title, classNames);
    return !named.length || named.some(k => selected.includes(k));
  });
}

/**
 * Vems passet är för de visade klasserna enligt schemat: klassens pass för
 * kolumnen (eller hela dagen). Se `entriesForOwner`.
 */
export function ownerForChoice(input: {
  table: AttendanceTable;
  day: string;
  pass: PassChoice;
  weekEntries: ScheduledEntry[] | null;
  classNames: string[];
  selected: string[];
  myName: string;
}): Owner {
  const { table, day, pass, weekEntries, classNames, selected, myName } = input;
  if (!weekEntries) return 'unknown';
  const entries = entriesForOwner(entriesForChoice(table, day, pass, weekEntries), classNames, selected);
  return scheduleOwner(entries, myName);
}

/**
 * Användarens rättelse för passet och klasserna, eller undefined. Är någon
 * av klasserna rättad till "mitt" gäller det, annars "inte mitt".
 */
export function overrideFor(store: PassOwners, key: string, classes: readonly string[]): boolean | undefined {
  const owners = store[key];
  if (!owners) return undefined;
  const values = classes.map(k => owners[k]).filter((v): v is boolean => typeof v === 'boolean');
  if (!values.length) return undefined;
  return values.some(Boolean);
}

/** Schemats svar med användarens rättelse. */
export function passOwner(base: Owner, override: boolean | undefined): Owner {
  if (override === undefined) return base;
  return override ? 'mine' : 'other';
}

/** Visas passet i läget Mina pass? Okända pass visas, så att inget försvinner utan schema. */
export const shownAsMine = (owner: Owner) => owner !== 'other';

/** Sätter (eller med null tar bort) rättelsen för klasserna. */
export function setOwner(store: PassOwners, key: string, classes: readonly string[], mine: boolean | null): PassOwners {
  const owners = { ...store[key] };
  classes.forEach(k => {
    if (mine === null) delete owners[k];
    else owners[k] = mine;
  });
  const next = { ...store };
  if (Object.keys(owners).length) next[key] = owners;
  else delete next[key];
  return next;
}

/**
 * Knappen Inte mitt pass / Mitt pass. Ger ett tryck samma svar som schemat
 * tas rättelsen bort i stället för att sparas.
 */
export function toggleOwner(store: PassOwners, key: string, classes: readonly string[], base: Owner): PassOwners {
  const current = passOwner(base, overrideFor(store, key, classes));
  const target = !shownAsMine(current);
  return setOwner(store, key, classes, target === shownAsMine(base) ? null : target);
}

/**
 * Passet sidan öppnar på: användarens pass som pågår (från tio minuter före
 * start), annars användarens nästa samma dag, annars `defaultPass`. Bara
 * pass som schemat (eller en rättelse) säger är användarens räknas.
 */
export function defaultMyPass(
  table: AttendanceTable,
  day: string,
  now: Date,
  ownerOf: (pass: PassChoice) => Owner,
): PassChoice {
  if (day === weekdayName(now)) {
    const minutes = now.getHours() * 60 + now.getMinutes();
    const mine = dayColumns(table, day).filter(c => c.time && ownerOf(c.id) === 'mine');
    const running = mine.find(c => c.time && minutes >= c.time[0] - 10 && minutes <= c.time[1]);
    if (running) return running.id;
    const next = mine.find(c => c.time && c.time[0] - 10 > minutes);
    if (next) return next.id;
  }
  return defaultPass(table, day, now);
}

/**
 * Vems ett sparat pass är, för pricken i veckoraden och för exporten.
 * Klasserna är de som har noteringar i passet, annars alla. `sheets` är
 * veckans ark (`latestSheets`).
 */
export function noteOwner(input: {
  key: string;
  notes: NotesStore;
  sheets: Record<string, AttendanceTable>;
  weekEntries: ScheduledEntry[] | null;
  classNames: string[];
  myName: string;
  passOwners: PassOwners;
}): Owner {
  const { key, notes, sheets, weekEntries, classNames, myName, passOwners } = input;
  const all = Object.keys(sheets);
  const sess = notes[key];
  const from = sess ? sessionClasses(sess, sheets) : [];
  const classes = from.length ? from : all;
  const table = combineSheets(sheets, classes);
  const { day, pass } = sessionChoice(table, key);
  const base = pass ? ownerForChoice({ table, day, pass, weekEntries, classNames, selected: classes, myName }) : 'unknown';
  return passOwner(base, overrideFor(passOwners, normalizeSessionKey(key), classes));
}
