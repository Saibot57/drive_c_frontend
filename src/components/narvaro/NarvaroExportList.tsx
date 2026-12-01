'use client';

import React from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ExportItem } from '@/utils/narvaroExport';
import { FILTER_HINTS, QueryPart } from '@/utils/narvaroSearch';

/**
 * Exportens passlista och sökruta: ett stycke per pass och klass att kryssa
 * i, grupperat per vecka. Logiken finns i `utils/narvaroExport.ts` och
 * `utils/narvaroSearch.ts`; se docs/plans/narvaro-mina-pass.md, avsnitt 4.
 */

const LABEL = 'font-mono text-2xs font-bold uppercase tracking-widest text-ui-muted';
const weekNumber = (weekKey: string) => weekKey.slice(-2).replace(/^0/, '');
const shortDate = (iso: string) => `${Number(iso.slice(8, 10))}/${Number(iso.slice(5, 7))}`;

const PART_TONE: Record<QueryPart['kind'], string> = {
  filter: 'bg-ui-mark-blue',
  text: 'bg-ui-paper',
  not: 'bg-ui-mark-grey',
  unknown: 'bg-ui-mark-yellow',
};

type SearchProps = {
  query: string;
  onQuery: (query: string) => void;
  parts: QueryPart[];
  onRemove: (part: QueryPart) => void;
};

export function NarvaroExportSearch({ query, onQuery, parts, onRemove }: SearchProps) {
  const addHint = (hint: string) => onQuery(`${query.trim()} ${hint} `.trimStart());
  return (
    <div className="flex flex-col gap-1.5">
      <input
        type="search"
        value={query}
        onChange={e => onQuery(e.target.value)}
        placeholder="Sök, t.ex. medea eller dag: onsdag"
        aria-label="Sök bland passen"
        className="sp-input w-full rounded-ui-sm bg-ui-paper px-2.5 py-1.5 text-sm"
      />
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        {parts.map(p => (
          <span
            key={`${p.start}-${p.label}`}
            className={cn('inline-flex items-center gap-1 rounded-ui-sm border border-ui-line px-1.5 py-0.5 font-semibold text-ui-mark-fg', PART_TONE[p.kind])}
          >
            {p.kind === 'unknown' ? `Förstår inte: ${p.label}` : p.label}
            <button type="button" aria-label={`Ta bort ${p.label}`} onClick={() => onRemove(p)} className="opacity-70 hover:opacity-100">
              <X size={12} />
            </button>
          </span>
        ))}
        <span className="text-ui-muted">Lägg till:</span>
        {FILTER_HINTS.map(h => (
          <button key={h} type="button" className="font-mono text-ui-muted underline hover:text-ui-ink" onClick={() => addHint(h)}>
            {h}
          </button>
        ))}
        <span className="text-ui-muted" title='"exakt fras", -ord utesluter, * är vad som helst'>&quot;fras&quot; · -ord · ord*</span>
      </div>
    </div>
  );
}

type ListProps = {
  items: ExportItem[];
  picked: ReadonlySet<string>;
  onToggle: (id: string, on: boolean) => void;
};

/** Raderna, nyast först och grupperade per vecka. */
export function NarvaroExportList({ items, picked, onToggle }: ListProps) {
  if (!items.length) {
    return <p className="rounded-ui-sm border border-ui-hair p-3 text-sm text-ui-muted">Inga pass med noteringar passar urvalet.</p>;
  }
  const weeks = Array.from(new Set(items.map(i => i.week)));
  return (
    <div className="max-h-80 overflow-y-auto rounded-ui-sm border border-ui-hair" role="group" aria-label="Pass med noteringar">
      {weeks.map(w => {
        const inWeek = items.filter(i => i.week === w);
        return (
          <div key={w}>
            <div className={cn(LABEL, 'sticky top-0 z-[1] flex justify-between bg-ui-surface-2 px-2.5 py-1')}>
              <span>Vecka {weekNumber(w)}</span>
              <span>{inWeek.length} pass</span>
            </div>
            {inWeek.map(i => {
              const title = i.title || (i.passText === 'Hela dagen' ? 'Hela dagen' : i.passText) || 'Pass';
              const sub = [i.classes.join(', '), i.teachers.join(', '), i.rooms.join(', '), i.passName && `passnamn: ${i.passName}`]
                .filter(Boolean).join(' · ');
              return (
                <label
                  key={i.id}
                  className={cn(
                    'grid cursor-pointer grid-cols-[20px_76px_44px_minmax(0,1fr)_auto] items-start gap-2 border-t border-ui-hair px-2.5 py-1.5 text-sm hover:bg-ui-surface-3',
                    i.owner === 'other' && 'opacity-60',
                  )}
                >
                  <input type="checkbox" className="mt-0.5" checked={picked.has(i.id)} onChange={e => onToggle(i.id, e.target.checked)} />
                  <span className="font-mono text-xs tabular-nums">{i.day.slice(0, 3)} {shortDate(i.date)}</span>
                  <span className="font-mono text-xs tabular-nums">{i.start || 'dag'}</span>
                  <span className="min-w-0">
                    <span className="font-semibold">{title}</span>
                    {i.content && <span className="text-ui-muted"> · {i.content}</span>}
                    {!i.title && <span className="text-ui-muted"> · inget schemapass</span>}
                    <br />
                    <span className="text-xs text-ui-muted">{sub}</span>
                  </span>
                  <span className="whitespace-nowrap font-mono text-xs text-ui-muted" title="Med stämpel eller notering, av närvarande">
                    {i.noted} av {i.people}
                  </span>
                </label>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
