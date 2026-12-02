/**
 * Att följa en elev eller en grupp genom ett projekt: projektets pass i
 * tidsordning, med närvaro, stämplar och noteringar. Se
 * docs/plans/narvaro-projekt.md, avsnitt 17.
 *
 * En elev känns igen genom veckorna på namnet utan tillägget från
 * `combineSheets` och klassen (som i de sparade indelningarna), inte på
 * namnet sidan visar: "Ali (Rosa)" en vecka och "Ali" en annan är samma elev.
 *
 * Allt här är rent.
 */

import type { ScheduledEntry } from '@/types/schedule';
import {
  AttendancePerson,
  GroupsStore,
  NotesStore,
  PassGroups,
  SessionNotes,
  Stamp,
  combineSheets,
  groupTitle,
  groupsKey,
  roster,
} from '@/utils/narvaro';
import { Sheets, knownClasses, latestSheets } from '@/utils/narvaroDocs';
import { Project, projectTemplateId } from '@/utils/narvaroProjects';
import { WeekInput, projectPasses } from '@/utils/narvaroProjectPasses';
import { GroupTemplate, TemplateMember, applyTemplate, baseName, personMember, sameMember } from '@/utils/narvaroTemplates';

export type FollowPass = {
  key: string;
  week: string;
  /** `ÅÅÅÅ-MM-DD`. */
  date: string;
  day: string;
  start: string;
  title: string;
  /** Klasserna som hör ihop i passet. */
  classes: string[];
  /** Alla i passets tabell för klasserna, också de frånvarande. */
  people: AttendancePerson[];
  /** Namnen (som i tabellen) på de närvarande. */
  present: Set<string>;
  notes: SessionNotes | undefined;
  /** Passets sparade grupper, om några. */
  stored: PassGroups | null;
  /** Projektets indelning lagd på passets elever, om projektet har en. */
  planned: PassGroups | null;
};

/**
 * Projektets pass i tidsordning, de veckor där klassen har ett eget ark.
 * Ihop blir klasserna med samma pass ett pass; var för sig ett pass per klass.
 */
export function followPasses(input: {
  project: Project;
  templates: readonly GroupTemplate[];
  tables: Record<string, Sheets>;
  schedules: Record<string, ScheduledEntry[] | null | undefined>;
  notes: NotesStore;
  groups: GroupsStore;
}): FollowPass[] {
  const { project, templates, tables, schedules, notes, groups } = input;
  const out: FollowPass[] = [];
  Object.keys(tables)
    .filter(w => project.classes.some(k => !!tables[w]?.[k]))
    .sort()
    .forEach(week => {
      const sheets = Object.fromEntries(Object.entries(latestSheets(tables, week)).map(([k, ref]) => [k, ref.table]));
      const w: WeekInput = { week, sheets, classNames: Object.keys(sheets).filter(Boolean), weekEntries: schedules[week] ?? null };
      const passes = projectPasses(project, w).filter(p => !!tables[week]?.[p.klass]);
      const units: { pass: (typeof passes)[number]; classes: string[] }[] = [];
      passes.forEach(p => {
        const same = project.together ? units.find(u => u.pass.key === p.key) : undefined;
        if (same) same.classes.push(p.klass);
        else units.push({ pass: p, classes: [p.klass] });
      });
      units.forEach(({ pass, classes }) => {
        const table = combineSheets(sheets, classes);
        const sess = notes[pass.key];
        const template = templates.find(t => t.id === projectTemplateId(project, classes));
        out.push({
          key: pass.key,
          week,
          date: pass.key.slice(0, 10),
          day: pass.day,
          start: pass.start,
          title: pass.title,
          classes,
          people: table.people,
          present: new Set(roster(table, { klass: 'all', day: pass.day, pass: pass.pass, added: sess?.added ?? [] }).present.map(p => p.name)),
          notes: sess,
          stored: groups[groupsKey(pass.key, classes)] ?? null,
          planned: template ? applyTemplate(template, table.people) : null,
        });
      });
    });
  return out;
}

/** Projektets elever ur klassernas senaste ark, med namnet sidan visar. */
export function projectStudents(project: Project, tables: Record<string, Sheets>): { member: TemplateMember; label: string }[] {
  const known = knownClasses(tables);
  return combineSheets(known, project.classes.filter(k => known[k])).people
    .map(p => ({ member: personMember(p), label: p.name }))
    .sort((a, b) => a.label.localeCompare(b.label, 'sv'));
}

/** Eleven i passet: samma namn och klass, annars samma namn när det är entydigt. */
function findPerson(people: readonly AttendancePerson[], student: TemplateMember): AttendancePerson | undefined {
  const exact = people.find(p => sameMember(personMember(p), student));
  if (exact) return exact;
  const byName = people.filter(p => baseName(p) === student.name);
  return byName.length === 1 ? byName[0] : undefined;
}

export type Presence = 'present' | 'absent' | 'outside';

export type FollowEntry = { name: string; presence: Presence; tags: string[]; note: string };

const entryFor = (pass: FollowPass, person: AttendancePerson | undefined, label: string): FollowEntry => {
  const n = person ? pass.notes?.people[person.name] : undefined;
  return {
    name: label,
    presence: !person ? 'outside' : pass.present.has(person.name) ? 'present' : 'absent',
    tags: n?.tags ?? [],
    note: n?.note.trim() ?? '',
  };
};

export type StudentRow = FollowEntry & Pick<FollowPass, 'key' | 'date' | 'day' | 'start' | 'title'>;

/** En rad per projektpass för eleven. */
export function studentTrail(passes: readonly FollowPass[], student: TemplateMember): StudentRow[] {
  return passes.map(pass => ({
    key: pass.key, date: pass.date, day: pass.day, start: pass.start, title: pass.title,
    ...entryFor(pass, findPerson(pass.people, student), student.name),
  }));
}

export type GroupRow = Pick<FollowPass, 'key' | 'date' | 'day' | 'start' | 'title'> & {
  members: FollowEntry[];
  /** Passets sparade grupp skiljer sig från indelningens. */
  changed: boolean;
};

const sameNames = (a: readonly string[], b: readonly string[]) => a.length === b.length && [...a].sort().join('\u0000') === [...b].sort().join('\u0000');

/**
 * En rad per projektpass för gruppen på plats `group` i projektets indelning.
 * Har passet egna sparade grupper från samma indelning används passets grupp
 * på samma plats, och raden säger att den ändrats när den skiljer sig.
 */
export function groupTrail(passes: readonly FollowPass[], templateId: string, group: number): GroupRow[] {
  return passes.filter(p => p.planned?.from === templateId).map(pass => {
    const planned = pass.planned!.groups[group] ?? [];
    const own = pass.stored?.from === templateId ? pass.stored.groups[group] ?? [] : null;
    const names = own ?? planned;
    const byName = new Map(pass.people.map(p => [p.name, p]));
    return {
      key: pass.key, date: pass.date, day: pass.day, start: pass.start, title: pass.title,
      members: names.map(n => entryFor(pass, byName.get(n), n)),
      changed: !!own && !sameNames(own, planned),
    };
  });
}

/** Gruppernas namn i indelningen, för valet. */
export const templateGroupNames = (template: GroupTemplate) => template.groups.map((_, i) => groupTitle(template.groups.map(g => g.name), i));

const PRESENCE: Record<Presence, string> = { present: 'närvarande', absent: 'frånvarande', outside: 'inte i passet' };
const dateLabel = (row: { date: string; day: string; start: string }) => {
  const [, m, d] = row.date.split('-').map(Number);
  return [`${row.day.slice(0, 3)} ${d}/${m}`, row.start].filter(Boolean).join(' ');
};
const noteText = (e: FollowEntry, stamps: readonly Stamp[]) => {
  const labels = e.tags.map(t => stamps.find(s => s.id === t)?.label ?? t);
  return [labels.join(', '), e.note].filter(Boolean).join('. ');
};

/** Elevens rader som text, för Kopiera. */
export function studentText(heading: string, rows: readonly StudentRow[], stamps: readonly Stamp[]): string {
  const present = rows.filter(r => r.presence === 'present').length;
  const counted = rows.filter(r => r.presence !== 'outside').length;
  return [
    heading,
    `Närvarande ${present} av ${counted} pass`,
    '',
    ...rows.map(r => {
      const text = noteText(r, stamps);
      return `${dateLabel(r)} · ${r.title} · ${PRESENCE[r.presence]}${text ? ` · ${text}` : ''}`;
    }),
  ].join('\n') + '\n';
}

/** Gruppens rader som text, för Kopiera. */
export function groupText(heading: string, rows: readonly GroupRow[], stamps: readonly Stamp[]): string {
  return [
    heading,
    ...rows.flatMap(r => [
      '',
      `${dateLabel(r)} · ${r.title}${r.changed ? ' · ändrad i passet' : ''}`,
      ...r.members.map(m => {
        const text = noteText(m, stamps);
        const away = m.presence === 'present' ? '' : ` (${PRESENCE[m.presence]})`;
        return `  ${m.name}${away}${text ? `: ${text}` : ''}`;
      }),
    ]),
  ].join('\n') + '\n';
}
