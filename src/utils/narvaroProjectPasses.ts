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
import { Sheets, isoWeekKey, latestSheets, weekMonday } from '@/utils/narvaroDocs';
import { Owner, entriesForOwner } from '@/utils/narvaroMine';
import { Project, ProjectRule, projectOrder, projectTemplateId, templatesKey } from '@/utils/narvaroProjects';
import { entriesForColumn, entryClasses } from '@/utils/narvaroSchedule';
import { minutesToTime } from '@/utils/scheduleTime';
import { wildcardIncludes } from '@/utils/narvaroSearch';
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
  /** "08:30": schemapassets start, annars kolumnens, annars tomt. */
  start: string;
  /** Schemapassets titel, annars arkets passtext. */
  title: string;
};

/**
 * Matchar schemapasset regeln? Texten får stå var som helst i titeln eller
 * Innehåll, och `*` är "vad som helst" (som i exportens sökning). Texten
 * blir aldrig ett reguljärt uttryck.
 */
export function ruleMatches(rule: ProjectRule, entry: ScheduledEntry): boolean {
  if (rule.kind === 'time') return entry.day === rule.day && entry.startTime === rule.start;
  // Bara `*` skulle träffa allt; `cleanRuleText` släpper sådana regler, men en trasig regel ska inte heller göra det.
  if (!rule.text.replace(/[*\s]/g, '')) return false;
  return wildcardIncludes(entry.title, rule.text) || wildcardIncludes(entry.notes ?? '', rule.text);
}

export const inPeriod = (project: Project, week: string) => week >= project.first && week <= project.last;

type Candidate = ProjectPass & { order: number; removed: boolean };

/** Alla pass som regler eller klick pekar ut, också de borttagna. */
function candidates(project: Project, input: WeekInput): Candidate[] {
  const monday = weekMonday(input.week);
  if (!monday) return [];
  const useRules = inPeriod(project, input.week) && !!input.weekEntries && project.rules.length > 0;
  const out: Candidate[] = [];
  project.classes.forEach((klass, ki) => {
    if (!input.sheets[klass]) return;
    const table = combineSheets(input.sheets, [klass]);
    table.days.forEach(day => {
      const dayCols = dayColumns(table, day);
      const dayEntries = input.weekEntries ? input.weekEntries.filter(e => e.day === day) : [];
      dayCols.forEach(col => {
        const key = sessionKey(table, day, col.id, monday);
        const entries = entriesForOwner(entriesForColumn(col, dayCols, dayEntries), input.classNames, [klass]);
        const matched = useRules ? entries.find(e => project.rules.some(r => ruleMatches(r, e))) : undefined;
        const byClick = !matched && !!project.added[key]?.includes(klass);
        if (!matched && !byClick) return;
        // Titeln: helst ett schemapass som nämner klassen ("Tema Oliv").
        const entry = matched ?? entries.find(e => entryClasses(e.title, input.classNames).includes(klass)) ?? entries[0];
        out.push({
          key,
          day,
          pass: col.id,
          klass,
          via: matched ? 'rule' : 'added',
          // Kolumnens tid först: ett heldagspass står för flera kolumner.
          start: col.time ? minutesToTime(col.time[0]) : entry?.startTime ?? '',
          title: entry?.title.trim() || col.pass,
          order: col.index * 100 + ki,
          removed: !!project.removed[key]?.includes(klass),
        });
      });
    });
  });
  return out.sort((a, b) => a.key.slice(0, 10).localeCompare(b.key.slice(0, 10)) || a.order - b.order);
}

const strip = (c: Candidate): ProjectPass =>
  ({ key: c.key, day: c.day, pass: c.pass, klass: c.klass, via: c.via, start: c.start, title: c.title });

/** Projektets pass en vecka, sorterade på datum, kolumn och klassernas ordning i projektet. */
export function projectPasses(project: Project, input: WeekInput): ProjectPass[] {
  return candidates(project, input).filter(c => !c.removed).map(strip);
}

/** Passen som reglerna och klicken pekar ut, med de borttagna markerade. För redigeringen. */
export function projectPreview(project: Project, input: WeekInput): (ProjectPass & { removed: boolean })[] {
  return candidates(project, input).map(c => ({ ...strip(c), removed: c.removed }));
}

/**
 * Lägger till eller tar bort passen (nycklarna) för klasserna. Ett pass som en
 * regel tar med tas bort med `removed`; ett klickat tas bort ur `added`. Att
 * lägga till ett borttaget regelpass tar bort det ur `removed`.
 */
export function setProjectPasses(project: Project, input: WeekInput, keys: readonly string[], classes: readonly string[], include: boolean): Project {
  const byRule = new Set(candidates({ ...project, added: {}, removed: {} }, input).map(c => `${c.key}\u0000${c.klass}`));
  const added = { ...project.added };
  const removed = { ...project.removed };
  const put = (store: Record<string, string[]>, key: string, klass: string, on: boolean) => {
    const list = store[key] ?? [];
    const next = on ? Array.from(new Set([...list, klass])) : list.filter(k => k !== klass);
    if (next.length) store[key] = next;
    else delete store[key];
  };
  keys.forEach(key => classes.filter(k => project.classes.includes(k)).forEach(klass => {
    const rule = byRule.has(`${key}\u0000${klass}`);
    put(removed, key, klass, !include && rule);
    put(added, key, klass, include && !rule);
  }));
  return { ...project, added, removed };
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
    const template = templates.find(t => t.id === projectTemplateId(p, unit));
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
      const template = templates.find(t => t.id === projectTemplateId(project, unit));
      if (!template) return;
      const people: AttendancePerson[] = combineSheets(week.sheets, unit).people;
      add(gk, { ...applyTemplate(template, people), project: project.id });
    }));
  }));
  return out;
}

/* ---------- att öppna ett projektpass ---------- */

/**
 * Projektet och klasserna när användaren väljer ett pass. Det öppnade
 * projektet går först; annars det första projektet som har passet för någon
 * av klasserna i kartan. Null när passet inte hör till något projekt.
 */
export function pickProjectPass(input: {
  index: ProjectIndex;
  projects: readonly Project[];
  key: string;
  openId: string;
  /** Klasserna kartan visar. */
  shown: readonly string[];
  chosen: readonly string[];
  ownerOfClass: (klass: string) => Owner;
  /**
   * Klassfiltret i det öppnade projektet. Passet visas bara för de klasserna,
   * också när klasserna är ihop (docs/plans/narvaro-projekt.md, avsnitt 22).
   */
  only?: readonly string[];
}): { project: Project; classes: string[] } | null {
  const { index, projects, key, openId, shown, chosen, ownerOfClass, only } = input;
  const hits = (index.get(key) ?? []).filter(h => h.id === openId || h.classes.some(k => shown.includes(k)));
  const hit = hits.find(h => h.id === openId) ?? hits[0];
  const project = hit && projects.find(p => p.id === hit.id);
  if (!hit || !project) return null;
  const inFilter = only && hit.id === openId ? hit.classes.filter(k => only.includes(k)) : hit.classes;
  const classes = projectClasses({ project, hit: inFilter, chosen, ownerOfClass });
  return classes.length ? { project, classes } : null;
}

/** Projektets klasser som har ark, med filtret: de valda, eller alla när inget giltigt är valt. */
export function projectFilterClasses(project: Project, allClasses: readonly string[], filter: readonly string[]): string[] {
  const all = allClasses.filter(k => project.classes.includes(k));
  const picked = all.filter(k => filter.includes(k));
  return picked.length ? picked : all;
}

/** Växlar en klass i filtret. Den sista valda klassen går inte att välja bort. */
export function toggleProjectFilter(current: readonly string[], klass: string): string[] {
  const next = current.includes(klass) ? current.filter(k => k !== klass) : [...current, klass];
  return next.length ? next : [...current];
}

/* ---------- veckor och tider för redigeringen ---------- */

/** Veckan `n` veckor före (negativt) eller efter. */
export function weekOffset(week: string, n: number): string {
  const monday = weekMonday(week);
  if (!monday) return week;
  return isoWeekKey(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 7 * n));
}

/** Veckorna från `first` till och med `last`, högst `max`. */
export function weeksBetween(first: string, last: string, max = 60): string[] {
  const out: string[] = [];
  for (let w = first; w <= last && out.length < max; w = weekOffset(w, 1)) out.push(w);
  return out;
}

/** Schemapassens starttider en veckodag för klasserna, de inlästa veckorna. Förslag till tidsregeln. */
export function ruleTimes(weeks: readonly WeekInput[], classes: readonly string[], day: string): string[] {
  const times = new Set<string>();
  weeks.forEach(w => entriesForOwner((w.weekEntries ?? []).filter(e => e.day === day), w.classNames, classes)
    .forEach(e => { if (/^\d{2}:\d{2}$/.test(e.startTime)) times.add(e.startTime); }));
  return Array.from(times).sort();
}

/* ---------- exporten ---------- */

export type ProjectExport = {
  /** Veckorna där något projekt har ett eget ark för någon av sina klasser. */
  weeks: string[];
  /** Projektens pass, för `ExportInput.extra`. Ihop blir klasserna med samma pass en post. */
  extra: { key: string; classes: string[]; together?: boolean }[];
  /** Passens grupper med projektens lånade grupper. */
  groups: GroupsStore;
  /** Projektens namn för ett pass och dess klasser. */
  projectsOf: (key: string, classes: readonly string[]) => string[];
};

/**
 * Det exporten behöver om projekten (docs/plans/narvaro-projekt.md, 16.1).
 * Bara veckor där en av projektets klasser har ett eget inklistrat ark räknas,
 * så att en vecka som ännu inte varit inte får närvaro ur ett äldre ark.
 */
export function projectExport(input: {
  projects: readonly Project[];
  templates: readonly GroupTemplate[];
  tables: Record<string, Sheets>;
  groups: GroupsStore;
  /** Veckans schemapass; saknas veckan eller är den null gäller bara klickade pass. */
  schedules: Record<string, ScheduledEntry[] | null | undefined>;
}): ProjectExport {
  const { projects, templates, tables, groups, schedules } = input;
  const weeks = Object.keys(tables)
    .filter(w => projects.some(p => p.classes.some(k => !!tables[w]?.[k])))
    .sort();
  const inputs: WeekInput[] = weeks.map(week => {
    const sheets = Object.fromEntries(Object.entries(latestSheets(tables, week)).map(([k, ref]) => [k, ref.table]));
    return { week, sheets, classNames: Object.keys(sheets).filter(Boolean), weekEntries: schedules[week] ?? null };
  });
  // Ett projekts pass bara de veckor där klassen har ett eget ark.
  const own = (week: string, klass: string) => !!tables[week]?.[klass];
  const extra = projectOrder(projects).flatMap(p => inputs.flatMap(w => {
    const passes = projectPasses(p, w).filter(x => own(w.week, x.klass));
    if (!p.together) return passes.map(x => ({ key: x.key, classes: [x.klass] }));
    const byKey = new Map<string, string[]>();
    passes.forEach(x => byKey.set(x.key, [...(byKey.get(x.key) ?? []), x.klass]));
    return Array.from(byKey, ([key, classes]) => ({ key, classes, together: true }));
  }));
  const index = projectIndex(projects, inputs);
  const names = new Map(projects.map(p => [p.id, p.name]));
  return {
    weeks,
    extra,
    groups: withProjectGroups(groups, projects, templates, inputs),
    projectsOf: (key, classes) => projectsAt(index, key, classes).map(id => names.get(id) ?? ''),
  };
}
