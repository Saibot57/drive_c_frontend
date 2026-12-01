/**
 * Sökningen i exportens passlista: fri text och några kända filter, t.ex.
 * `dag: onsdag medea`. Se docs/plans/narvaro-mina-pass.md, avsnitt 4.2.
 *
 * Sökningen får aldrig gå sönder på det användaren skriver:
 * - Bara nycklarna i `FILTER_KEYS` blir filter. `Historia: Historiebruk` och
 *   andra okända `ord:` söks som text.
 * - Inget av det användaren skriver blir ett reguljärt uttryck. Texten
 *   jämförs bokstav för bokstav, och `*` är det enda tecken som betyder
 *   något ("vad som helst").
 * - Ett värde som inte förstås (`dag: lördag`) påverkar inte urvalet. Det
 *   kommer med i `unknown`, så att sidan kan visa det.
 *
 * Allt här är rent.
 */

import { PLANNER_DAYS } from '@/config/plannerConstants';
import type { Stamp } from '@/utils/narvaro';

export const FILTER_KEYS = ['dag', 'vecka', 'klass', 'lärare', 'elev', 'stämpel', 'tid', 'projekt'] as const;
export type FilterKey = (typeof FILTER_KEYS)[number];

/** Det sökningen tittar på i en rad. Passar `ExportItem`. */
export type SearchItem = {
  week: string;
  day: string;
  /** "08:30", eller tomt när passet saknar tid. */
  start: string;
  title: string;
  content: string;
  passText: string;
  passName: string;
  classes: string[];
  teachers: string[];
  persons: { name: string; tags: string[]; note: string }[];
  /** Projekten passet hör till (docs/plans/narvaro-projekt.md). */
  projects?: string[];
};

/** En del av sökningen, med var den står i texten (för chippen och ✕). */
export type QueryPart = {
  kind: 'filter' | 'text' | 'not' | 'unknown';
  key?: FilterKey;
  /** Det som visas i chippet: "Dag: onsdag", "Text: medea", "Inte: film". */
  label: string;
  start: number;
  end: number;
};

export type ParsedQuery = {
  days: string[];
  weeks: [number, number][];
  classes: string[];
  teachers: string[];
  students: string[];
  /** Stämplarnas id. */
  stamps: string[];
  times: string[];
  projects: string[];
  /** Ord och fraser som alla måste finnas, och ord som inte får finnas. */
  words: string[];
  excluded: string[];
  parts: QueryPart[];
};

const norm = (s: string) => s.toLocaleLowerCase('sv').replace(/\s+/g, ' ').trim();
/** Utan prickar och ringar, för dagar och nycklar: "man" hittar måndag, "larare" lärare. */
const fold = (s: string) => norm(s).normalize('NFD').replace(/[̀-ͯ]/g, '');

const KEY_BY_FOLDED = new Map<string, FilterKey>(FILTER_KEYS.map(k => [fold(k), k]));
const KEY_LABEL: Record<FilterKey, string> = {
  dag: 'Dag', vecka: 'Vecka', klass: 'Klass', lärare: 'Lärare', elev: 'Elev', stämpel: 'Stämpel', tid: 'Tid', projekt: 'Projekt',
};

/**
 * Passar texten mönstret? `*` är "vad som helst"; annars räcker det att
 * mönstret finns någonstans i texten. Inga reguljära uttryck.
 */
export function wildcardIncludes(text: string, pattern: string): boolean {
  const hay = norm(text);
  const pieces = norm(pattern).split('*').filter(Boolean);
  let at = 0;
  for (const piece of pieces) {
    const i = hay.indexOf(piece, at);
    if (i < 0) return false;
    at = i + piece.length;
  }
  return true;
}

type Token = { text: string; start: number; end: number; quoted: boolean };

/** Ett ord eller en fras inom citattecken (utan slut gäller den till slutet). */
function readValue(q: string, from: number): Token | null {
  let i = from;
  while (i < q.length && /\s/.test(q[i])) i++;
  if (i >= q.length) return null;
  if (q[i] === '"') {
    const close = q.indexOf('"', i + 1);
    const end = close < 0 ? q.length : close + 1;
    return { text: q.slice(i + 1, close < 0 ? q.length : close), start: i, end, quoted: true };
  }
  let j = i;
  while (j < q.length && !/\s/.test(q[j])) j++;
  return { text: q.slice(i, j), start: i, end: j, quoted: false };
}

const dayFor = (value: string): string | null => {
  const v = fold(value);
  if (v.length < 2) return null;
  return PLANNER_DAYS.find(d => fold(d).startsWith(v)) ?? null;
};

const weekRange = (value: string): [number, number] | null => {
  const m = /^(\d{1,2})(?:\s*[-–]\s*(\d{1,2}))?$/.exec(value.trim());
  if (!m) return null;
  const a = Number(m[1]);
  const b = m[2] ? Number(m[2]) : a;
  if (a < 1 || a > 53 || b < 1 || b > 53) return null;
  return a <= b ? [a, b] : [b, a];
};

const TIMES: Record<string, string> = { fm: 'fm', formiddag: 'fm', em: 'em', eftermiddag: 'em' };
const timeFor = (value: string): string | null => {
  const v = fold(value);
  if (TIMES[v]) return TIMES[v];
  return /^\d{1,2}(:\d{2})?$/.test(v) ? v.padStart(v.includes(':') ? 5 : 2, '0') : null;
};

/** Läser sökrutan. `stamps` behövs för att känna igen `stämpel:`. */
export function parseQuery(query: string, stamps: readonly Stamp[] = []): ParsedQuery {
  const out: ParsedQuery = {
    days: [], weeks: [], classes: [], teachers: [], students: [], stamps: [], times: [], projects: [], words: [], excluded: [], parts: [],
  };
  const q = query ?? '';
  let i = 0;
  while (i < q.length) {
    while (i < q.length && /\s/.test(q[i])) i++;
    if (i >= q.length) break;
    const start = i;

    // Ett filter: en känd nyckel följd av kolon, med eller utan mellanslag.
    const keyMatch = /^([\p{L}]+)\s*:/u.exec(q.slice(i));
    const key = keyMatch ? KEY_BY_FOLDED.get(fold(keyMatch[1])) : undefined;
    if (keyMatch && key) {
      let value = readValue(q, i + keyMatch[0].length);
      // "dag: mån, ons": värden med komma emellan hör ihop.
      const values: string[] = [];
      let end = i + keyMatch[0].length;
      while (value) {
        end = value.end;
        const pieces = value.quoted ? [value.text] : value.text.split(',');
        values.push(...pieces.map(v => v.trim()).filter(Boolean));
        if (value.quoted || !value.text.endsWith(',')) {
          // Ett komma först i nästa ord hör också till listan.
          const next = readValue(q, end);
          if (next && !next.quoted && next.text.startsWith(',')) { value = next; continue; }
          break;
        }
        value = readValue(q, end);
      }
      i = end;
      const raw = q.slice(start, end);
      if (!values.length) {
        out.parts.push({ kind: 'unknown', key, label: raw.trim(), start, end });
        continue;
      }
      const bad: string[] = [];
      const good: string[] = [];
      values.forEach(v => {
        switch (key) {
          case 'dag': { const d = dayFor(v); if (d) { out.days.push(d); good.push(d.toLocaleLowerCase('sv')); } else bad.push(v); break; }
          case 'vecka': { const w = weekRange(v); if (w) { out.weeks.push(w); good.push(w[0] === w[1] ? String(w[0]) : `${w[0]}–${w[1]}`); } else bad.push(v); break; }
          case 'tid': { const t = timeFor(v); if (t) { out.times.push(t); good.push(t); } else bad.push(v); break; }
          case 'stämpel': {
            const hit = stamps.filter(s => wildcardIncludes(s.label, v));
            if (hit.length) { out.stamps.push(...hit.map(s => s.id)); good.push(hit.map(s => s.label).join(' / ')); } else bad.push(v);
            break;
          }
          case 'klass': out.classes.push(v); good.push(v); break;
          case 'lärare': out.teachers.push(v); good.push(v); break;
          case 'elev': out.students.push(v); good.push(v); break;
          case 'projekt': out.projects.push(v); good.push(v); break;
        }
      });
      if (good.length) out.parts.push({ kind: 'filter', key, label: `${KEY_LABEL[key]}: ${good.join(', ')}`, start, end });
      if (bad.length) out.parts.push({ kind: 'unknown', key, label: `${KEY_LABEL[key].toLocaleLowerCase('sv')}: ${bad.join(', ')}`, start, end });
      continue;
    }

    // Ett ord som inte får finnas: -film.
    if (q[i] === '-' && i + 1 < q.length && !/\s/.test(q[i + 1])) {
      const value = readValue(q, i + 1)!;
      i = value.end;
      if (value.text.replace(/\*/g, '').trim()) {
        out.excluded.push(value.text);
        out.parts.push({ kind: 'not', label: `Inte: ${value.text}`, start, end: value.end });
      }
      continue;
    }

    const value = readValue(q, i)!;
    i = value.end;
    // Ett ensamt * eller "" betyder ingenting.
    if (!value.text.replace(/\*/g, '').trim()) continue;
    out.words.push(value.text);
    out.parts.push({ kind: 'text', label: `Text: ${value.text}`, start, end: value.end });
  }
  return out;
}

/** Tar bort en del ur sökrutan (✕ på chippet). */
export function removePart(query: string, part: Pick<QueryPart, 'start' | 'end'>): string {
  return `${query.slice(0, part.start)} ${query.slice(part.end)}`.replace(/\s+/g, ' ').trim();
}

const weekNo = (weekKey: string) => Number(weekKey.slice(-2));

/** Passar raden sökningen? Tomt passar allt. */
export function matchItem(item: SearchItem, q: ParsedQuery): boolean {
  const any = (values: readonly string[], test: (v: string) => boolean) => !values.length || values.some(test);
  const text = [item.title, item.content, item.passName, item.passText].join(' · ');
  const noted = item.persons.filter(p => p.tags.length || p.note.trim());
  return any(q.days, d => d === item.day)
    && (!q.weeks.length || q.weeks.some(([a, b]) => weekNo(item.week) >= a && weekNo(item.week) <= b))
    && any(q.classes, v => item.classes.some(k => wildcardIncludes(k, v)))
    && any(q.teachers, v => item.teachers.some(t => wildcardIncludes(t, v)))
    && any(q.projects, v => (item.projects ?? []).some(p => wildcardIncludes(p, v)))
    && any(q.students, v => noted.some(p => wildcardIncludes(p.name, v)))
    && (!q.stamps.length || item.persons.some(p => p.tags.some(t => q.stamps.includes(t))))
    && any(q.times, t => {
      if (!item.start) return false;
      if (t === 'fm') return item.start < '12:00';
      if (t === 'em') return item.start >= '12:00';
      return item.start.startsWith(t);
    })
    && q.words.every(w => wildcardIncludes(text, w))
    && !q.excluded.some(w => wildcardIncludes(text, w));
}

/** Förslagen under rutan, som lägger in ett filter. */
export const FILTER_HINTS = ['dag:', 'vecka:', 'klass:', 'stämpel:', 'elev:', 'tid:', 'projekt:'] as const;
