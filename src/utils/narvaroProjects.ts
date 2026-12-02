/**
 * Projekt i Närvarorutor: ett tema som går över flera pass och ofta flera
 * klasser, med klasserna ihop eller var för sig, regler som pekar ut passen
 * ur schemat, klickade och borttagna pass och eventuellt en sparad indelning.
 * Se docs/plans/narvaro-projekt.md.
 *
 * Den här filen har modellen: typerna, städningen av det som lästs in och
 * ändringarna. Vilka pass ett projekt har räknas i `narvaroProjectPasses.ts`,
 * som behöver schemat och veckorna. Uppdelningen gör att `narvaroDocs.ts` kan
 * importera modellen utan en cirkel.
 *
 * Allt här är rent.
 */

import { PLANNER_DAYS } from '@/config/plannerConstants';
import { cleanClassName } from '@/utils/narvaro';
import { newTemplateId } from '@/utils/narvaroTemplates';

/** En regel som pekar ut schemapass. */
export type ProjectRule =
  /** Schemapass som börjar den veckodagen och tiden ("Måndag", "08:30"). */
  | { kind: 'time'; day: string; start: string }
  /**
   * Schemapass vars titel eller Innehåll har texten, utan hänsyn till
   * versaler. `*` betyder vad som helst ("Dock*teater").
   */
  | { kind: 'text'; text: string };

export type Project = {
  /** Slumpat, ändras aldrig. */
  id: string;
  name: string;
  /** Klasserna i projektet. Ett ark utan klass (`''`) kan inte vara med. */
  classes: string[];
  /** Ihop (en lista) eller var för sig (en lista per klass). */
  together: boolean;
  /** Första och sista veckan (`w2026-45`). Reglerna gäller bara där emellan. */
  first: string;
  last: string;
  rules: ProjectRule[];
  /** Klickade pass: passets nyckel (`sessionKey`) till klasserna. */
  added: Record<string, string[]>;
  /** Pass som en regel tagit med men som tagits bort: passets nyckel till klasserna. */
  removed: Record<string, string[]>;
  /**
   * Indelningarna (`GroupTemplate.id`). Nyckeln är klasserna som `groupsKey`
   * skriver dem (`templatesKey`): alla projektets klasser när de är ihop, annars
   * en klass i taget.
   */
  templates: Record<string, string>;
  /** ISO-tid för den senaste ändringen. */
  updatedAt: string;
};

export type ProjektDoc = { projects: Project[] };

export const MAX_PROJECTS = 30;
export const MAX_PROJECT_RULES = 20;
/** Högsta antalet klickade och borttagna pass per projekt, var för sig. */
export const MAX_PROJECT_KEYS = 200;
export const MAX_PROJECT_NAME_LENGTH = 40;
export const MAX_RULE_TEXT_LENGTH = 40;

export const cleanProjectName = (name: string) =>
  name.replace(/\s+/g, ' ').trim().slice(0, MAX_PROJECT_NAME_LENGTH);

/** Regelns text. Bara `*` och blanksteg är ingen text: den skulle träffa allt. */
export const cleanRuleText = (text: string) => {
  const clean = text.replace(/\s+/g, ' ').trim().slice(0, MAX_RULE_TEXT_LENGTH);
  return clean.replace(/[*\s]/g, '') ? clean : '';
};

export const newProjectId = newTemplateId;

/** Klasserna som de står i slutet av `groupsKey`: sorterade och med `+` emellan. */
export const templatesKey = (classes: readonly string[]) => [...classes].sort().join('+');

/**
 * Indelningen för klasserna i ett pass. Ihop gäller en indelning för alla
 * projektets klasser, också när någon av dem saknar passet. Var för sig har
 * varje klass sin.
 */
export const projectTemplateId = (project: Project, unit: readonly string[]): string | undefined =>
  project.templates[project.together ? templatesKey(project.classes) : templatesKey(unit)];

/** Indelningarna städade efter klasserna: en för alla ihop, annars en per klass i projektet. */
export function normalizeProjectTemplates(project: Project): Record<string, string> {
  if (project.together) {
    const id = project.templates[templatesKey(project.classes)] ?? Object.values(project.templates)[0];
    return id ? { [templatesKey(project.classes)]: id } : {};
  }
  return Object.fromEntries(project.classes.filter(k => project.templates[k]).map(k => [k, project.templates[k]]));
}

const WEEK = /^w\d{4}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
/** `ÅÅÅÅ-MM-DD|Dag|Kolumn`. Hela dagen (`…|dag`) är aldrig ett projektpass. */
const PASS_KEY = /^\d{4}-\d{2}-\d{2}\|[^|]+\|[^|]+$/;
export const isProjectPassKey = (key: string) => PASS_KEY.test(key) && !key.endsWith('|dag');

/* ---------- lagring ---------- */

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown) => (typeof v === 'string' ? v : '');

function cleanClasses(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  raw.forEach(v => {
    const k = cleanClassName(str(v));
    if (k && !out.includes(k)) out.push(k);
  });
  return out;
}

function cleanRules(raw: unknown): ProjectRule[] {
  if (!Array.isArray(raw)) return [];
  const out: ProjectRule[] = [];
  raw.filter(isRecord).forEach(r => {
    if (out.length >= MAX_PROJECT_RULES) return;
    if (r.kind === 'time' && (PLANNER_DAYS as readonly string[]).includes(str(r.day)) && TIME.test(str(r.start))) {
      out.push({ kind: 'time', day: str(r.day), start: str(r.start) });
    } else if (r.kind === 'text' && cleanRuleText(str(r.text))) {
      out.push({ kind: 'text', text: cleanRuleText(str(r.text)) });
    }
  });
  return out;
}

function cleanPasses(raw: unknown): Record<string, string[]> {
  if (!isRecord(raw)) return {};
  const out: Record<string, string[]> = {};
  Object.keys(raw).filter(isProjectPassKey).sort().slice(-MAX_PROJECT_KEYS).forEach(key => {
    const classes = cleanClasses(raw[key]);
    if (classes.length) out[key] = classes;
  });
  return out;
}

function cleanTemplates(raw: unknown): Record<string, string> {
  if (!isRecord(raw)) return {};
  const out: Record<string, string> = {};
  Object.entries(raw).forEach(([key, id]) => {
    const classes = key.split('+').map(cleanClassName).filter(Boolean);
    if (classes.length && str(id)) out[templatesKey(classes)] = str(id);
  });
  return out;
}

/**
 * Läser projekten defensivt: fel form släpps, namn och texter kortas, och
 * veckorna byts om de står i fel ordning. En klass som saknar ark ligger
 * kvar, eftersom arket kan komma tillbaka.
 */
export function sanitizeProjects(raw: unknown): Project[] {
  if (!Array.isArray(raw)) return [];
  const ids = new Set<string>();
  const out: Project[] = [];
  raw.filter(isRecord).forEach(p => {
    const id = str(p.id);
    const name = cleanProjectName(str(p.name));
    const classes = cleanClasses(p.classes);
    const a = str(p.first);
    const b = str(p.last);
    if (!id || ids.has(id) || !name || !classes.length || !WEEK.test(a) || !WEEK.test(b) || out.length >= MAX_PROJECTS) return;
    ids.add(id);
    out.push({
      id,
      name,
      classes,
      together: p.together === true,
      first: a <= b ? a : b,
      last: a <= b ? b : a,
      rules: cleanRules(p.rules),
      added: cleanPasses(p.added),
      removed: cleanPasses(p.removed),
      templates: cleanTemplates(p.templates),
      updatedAt: str(p.updatedAt),
    });
  });
  return out;
}

export function sanitizeProjektDoc(raw: unknown): ProjektDoc {
  return { projects: sanitizeProjects(isRecord(raw) ? raw.projects : null) };
}

/* ---------- ändringar ---------- */

const renameIn = (classes: readonly string[], from: string, to: string) =>
  Array.from(new Set(classes.map(k => (k === from ? to : k))));

const renamePasses = (store: Record<string, string[]>, from: string, to: string) =>
  Object.fromEntries(Object.entries(store).map(([k, classes]) => [k, renameIn(classes, from, to)]));

/**
 * Byter namn på en klass i projekten. En tabell utan klass (`''`) kan inte
 * vara med i ett projekt, så när den får ett namn ändras inget.
 */
export function renameProjectsClass(list: readonly Project[], from: string, to: string): Project[] {
  if (!from || !to || from === to) return [...list];
  return list.map(p => ({
    ...p,
    classes: renameIn(p.classes, from, to),
    added: renamePasses(p.added, from, to),
    removed: renamePasses(p.removed, from, to),
    templates: Object.fromEntries(Object.entries(p.templates).map(([k, id]) => [templatesKey(renameIn(k.split('+'), from, to)), id])),
  }));
}

/**
 * Tar bort klickade och borttagna pass som `isGone` säger är gallrade.
 * Projektet själv, reglerna och perioden ligger kvar.
 */
export function pruneProjects(list: readonly Project[], isGone: (key: string) => boolean): Project[] {
  const prune = (store: Record<string, string[]>) => {
    const keys = Object.keys(store);
    return keys.some(isGone) ? Object.fromEntries(keys.filter(k => !isGone(k)).map(k => [k, store[k]])) : store;
  };
  return list.map(p => {
    const added = prune(p.added);
    const removed = prune(p.removed);
    return added === p.added && removed === p.removed ? p : { ...p, added, removed };
  });
}

/** Ordningen projekten gäller i: det som började först, sedan det som ändrats först. */
export function projectOrder(list: readonly Project[]): Project[] {
  return [...list].sort((a, b) => a.first.localeCompare(b.first) || a.updatedAt.localeCompare(b.updatedAt) || a.id.localeCompare(b.id));
}

/* ---------- listan ---------- */

export function emptyProject(id: string, classes: readonly string[], week: string, now: Date): Project {
  return {
    id,
    name: 'Nytt projekt',
    classes: classes.filter(Boolean),
    together: true,
    first: week,
    last: week,
    rules: [],
    added: {},
    removed: {},
    templates: {},
    updatedAt: now.toISOString(),
  };
}

/** Ersätter projektet med samma id, eller lägger till det. */
export function upsertProject(list: readonly Project[], project: Project): Project[] {
  return list.some(p => p.id === project.id) ? list.map(p => (p.id === project.id ? project : p)) : [...list, project];
}

export const removeProject = (list: readonly Project[], id: string): Project[] => list.filter(p => p.id !== id);

export type ProjectStatus = 'ongoing' | 'upcoming' | 'ended';

/** Pågår, kommande eller avslutat, efter perioden och veckan (`w2026-47`). */
export function projectStatus(project: Project, week: string): ProjectStatus {
  if (week < project.first) return 'upcoming';
  if (week > project.last) return 'ended';
  return 'ongoing';
}

/**
 * Ett nytt projekt med samma inställningar, utan klickade och borttagna pass.
 * Används som förlaga.
 */
export function copyProject(project: Project, id: string, now: Date): Project {
  return {
    ...project,
    id,
    name: cleanProjectName(`${project.name} (kopia)`),
    added: {},
    removed: {},
    updatedAt: now.toISOString(),
  };
}

/** Vilket projekt kartan och mobilen visar, per enhet. Ett id, ingen personuppgift. */
export const OPEN_PROJECT_KEY = 'narvaro.openProject.v1';
export const sanitizeOpenProject = (raw: unknown): string => (typeof raw === 'string' ? raw.slice(0, 100) : '');
