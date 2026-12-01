/**
 * Vilka pass som hör till ett projekt, och projektets grupper i passen. Se
 * docs/plans/narvaro-projekt.md, avsnitt 12 och 13. Modellen ligger i
 * `narvaroProjects.ts`.
 *
 * Ett projektpass är en kolumn i en klass ark ett visst datum. Reglerna
 * pekar ut schemapass, och en kolumn hör till projektet när något av
 * klassens schemapass i kolumnen matchar en regel. Klickade pass gäller
 * också utan schema och utanför perioden, och borttagna pass tas bort hur de
 * än kom med.
 *
 * Allt här är rent.
 */

import type { ScheduledEntry } from '@/types/schedule';
import {
  AttendancePerson,
  GroupsStore,
  PassGroups,
  combineSheets,
  dayColumns,
  groupsKey,
  sessionKey,
} from '@/utils/narvaro';
import { Sheets, weekMonday } from '@/utils/narvaroDocs';
import { Owner, entriesForOwner } from '@/utils/narvaroMine';
import { Project, ProjectRule, projectOrder, templatesKey } from '@/utils/narvaroProjects';
import { entriesForColumn } from '@/utils/narvaroSchedule';
import { GroupTemplate, applyTemplate } from '@/utils/narvaroTemplates';

/** En vecka som projektens pass räknas för. */
export type WeekInput = {
  week: string;
  /** Veckans ark per klass, det senaste fram till veckan (`latestSheets`). */
  sheets: Sheets;
  /** Alla klasser med namn, för att känna igen dem i schemats titlar. */
  classNames: string[];
  /** Veckans schemapass, eller null när veckan saknar schema eller inte lästs in. */
  weekEntries: ScheduledEntry[] | null;
};

export type ProjectPass = {
  key: string;
  day: string;
  /** Kolumnens id. */
  pass: string;
  klass: string;
  /** Med av en regel, eller klickat. */
  via: 'rule' | 'added';
};

const lower = (s: string | undefined) => (s ?? '').toLocaleLowerCase('sv');

/** Matchar schemapasset regeln? Texten jämförs bokstav för bokstav, aldrig som ett reguljärt uttryck. */
export function ruleMatches(rule: ProjectRule, entry: ScheduledEntry): boolean {
  if (rule.kind === 'time') return entry.day === rule.day && entry.startTime === rule.start;
  const text = lower(rule.text);
  return !!text && (lower(entry.title).includes(text) || lower(entry.notes).includes(text));
}

export const inPeriod = (project: Project, week: string) => week >= project.first && week <= project.last;

/** Projektets pass en vecka, sorterade på datum, kolumn och klassernas ordning i projektet. */
export function projectPasses(project: Project, input: WeekInput): ProjectPass[] {
  const monday = weekMonday(input.week);
  if (!monday) return [];
  const useRules = inPeriod(project, input.week) && !!input.weekEntries && project.rules.length > 0;
  const out: (ProjectPass & { order: number })[] = [];
  project.classes.forEach((klass, ki) => {
    if (!input.sheets[klass]) return;
    const table = combineSheets(input.sheets, [klass]);
    table.days.forEach(day => {
      const dayCols = dayColumns(table, day);
      const dayEntries = useRules ? input.weekEntries!.filter(e => e.day === day) : [];
      dayCols.forEach(col => {
        const key = sessionKey(table, day, col.id, monday);
        if (project.removed[key]?.includes(klass)) return;
        const byRule = useRules && entriesForOwner(entriesForColumn(col, dayCols, dayEntries), input.classNames, [klass])
          .some(e => project.rules.some(r => ruleMatches(r, e)));
        const byClick = !byRule && !!project.added[key]?.includes(klass);
        if (byRule || byClick) out.push({ key, day, pass: col.id, klass, via: byRule ? 'rule' : 'added', order: col.index * 100 + ki });
      });
    });
  });
  return out
    .sort((a, b) => a.key.slice(0, 10).localeCompare(b.key.slice(0, 10)) || a.order - b.order)
    .map(p => ({ key: p.key, day: p.day, pass: p.pass, klass: p.klass, via: p.via }));
}

/* ---------- uppslag ---------- */

export type ProjectHit = { id: string; classes: string[] };
/** Passets nyckel till projekten som har passet, i projektens ordning (`projectOrder`). */
export type ProjectIndex = Map<string, ProjectHit[]>;

export function projectIndex(projects: readonly Project[], weeks: readonly WeekInput[]): ProjectIndex {
  const index: ProjectIndex = new Map();
  projectOrder(projects).forEach(project => weeks.forEach(week => projectPasses(project, week).forEach(p => {
    const hits = index.get(p.key) ?? [];
    const hit = hits.find(h => h.id === project.id);
    if (hit) hit.classes.push(p.klass);
    else hits.push({ id: project.id, classes: [p.klass] });
    index.set(p.key, hits);
  })));
  return index;
}

/** Projekten (id) som har passet för någon av klasserna. */
export function projectsAt(index: ProjectIndex, key: string, classes: readonly string[]): string[] {
  return (index.get(key) ?? []).filter(h => h.classes.some(k => classes.includes(k))).map(h => h.id);
}

/** Projektets träff i passet, eller null. */
export const projectHit = (index: ProjectIndex, key: string, id: string): ProjectHit | null =>
  (index.get(key) ?? []).find(h => h.id === id) ?? null;

/**
 * Klasserna som hör ihop i passet: alla projektets klasser som har passet när
 * de är ihop, annars en klass (`klass`, eller den första som har passet).
 */
export function projectUnit(project: Project, hit: readonly string[], klass?: string): string[] {
  const mine = project.classes.filter(k => hit.includes(k));
  if (project.together) return mine;
  const one = klass && mine.includes(klass) ? klass : mine[0];
  return one ? [one] : [];
}

/**
 * Klasserna som visas när ett projektpass öppnas. Ihop: alla som har passet.
 * Var för sig: klassen där användaren står i schemat, annars den första som
 * redan är vald, annars den första.
 */
export function projectClasses(input: {
  project: Project;
  hit: readonly string[];
  chosen: readonly string[];
  ownerOfClass: (klass: string) => Owner;
}): string[] {
  const { project, hit, chosen, ownerOfClass } = input;
  const mine = project.classes.filter(k => hit.includes(k));
  if (project.together || mine.length <= 1) return mine;
  const pick = mine.find(k => ownerOfClass(k) === 'mine') ?? mine.find(k => chosen.includes(k)) ?? mine[0];
  return [pick];
}

/* ---------- grupperna ---------- */

const sameClasses = (a: readonly string[], b: readonly string[]) => templatesKey(a) === templatesKey(b);

export type EffectiveGroups = {
  pass: PassGroups | null;
  /** Grupperna kommer från projektets indelning och är inte sparade i passet. */
  borrowed: boolean;
  /** Projektet passet hör till för de visade klasserna, om något. */
  project?: string;
};

/**
 * Passets grupper: de sparade, annars projektets indelning lagd på de
 * visade klassernas elever. Indelningen lånas bara när de visade klasserna är
 * projektets enhet i passet (alla projektets klasser med passet när de är
 * ihop, en klass när de är var för sig). Grupperna sparas inte här; de sparas
 * först när användaren ändrar något i passet.
 */
export function effectiveGroups(input: {
  stored: PassGroups | undefined;
  key: string;
  /** Klasserna som visas, som i `groupsKey`. */
  shown: readonly string[];
  index: ProjectIndex;
  projects: readonly Project[];
  templates: readonly GroupTemplate[];
  sheets: Sheets;
}): EffectiveGroups {
  const { stored, key, shown, index, projects, templates, sheets } = input;
  const ids = projectsAt(index, key, shown);
  const units = ids.flatMap(id => {
    const project = projects.find(p => p.id === id);
    const hit = projectHit(index, key, id);
    if (!project || !hit) return [];
    const unit = projectUnit(project, hit.classes, shown.length === 1 ? shown[0] : undefined);
    return unit.length && sameClasses(unit, shown) ? [{ project, unit }] : [];
  });
  const project = units[0]?.project.id ?? ids[0];
  if (stored) return { pass: stored, borrowed: false, ...(project && { project }) };
  for (const { project: p, unit } of units) {
    const template = templates.find(t => t.id === p.templates[templatesKey(unit)]);
    if (template) return { pass: applyTemplate(template, combineSheets(sheets, unit).people), borrowed: true, project: p.id };
  }
  return { pass: null, borrowed: false, ...(project && { project }) };
}

/**
 * Passens grupper med projektens indelningar tillagda för projektpass som
 * saknar sparade grupper, för exporten och projektvyn. Sparade grupper rörs
 * inte.
 */
export function withProjectGroups(
  groups: GroupsStore,
  projects: readonly Project[],
  templates: readonly GroupTemplate[],
  weeks: readonly WeekInput[],
): GroupsStore {
  let out = groups;
  const add = (gk: string, pg: PassGroups) => {
    if (out === groups) out = { ...groups };
    out[gk] = pg;
  };
  projectOrder(projects).forEach(project => weeks.forEach(week => {
    const passes = projectPasses(project, week);
    const units = new Map<string, string[][]>();
    passes.forEach(p => {
      const list = units.get(p.key) ?? [];
      if (project.together) {
        if (!list.length) list.push([]);
        list[0].push(p.klass);
      } else list.push([p.klass]);
      units.set(p.key, list);
    });
    units.forEach((list, key) => list.forEach(unit => {
      const gk = groupsKey(key, unit);
      if (out[gk]) return;
      const template = templates.find(t => t.id === project.templates[templatesKey(unit)]);
      if (!template) return;
      const people: AttendancePerson[] = combineSheets(week.sheets, unit).people;
      add(gk, { ...applyTemplate(template, people), project: project.id });
    }));
  }));
  return out;
}
