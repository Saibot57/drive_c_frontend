'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Copy, Download, FolderOpen, Pencil, Plus, Route, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { chip } from '@/components/narvaro/chip';
import { cn } from '@/lib/utils';
import type { NarvaroSaveStatus } from '@/hooks/useNarvaroSync';
import { PLANNER_DAYS } from '@/config/plannerConstants';
import { isExpiredWeek, weekMonday } from '@/utils/narvaroDocs';
import {
  MAX_PROJECT_NAME_LENGTH,
  MAX_PROJECT_RULES,
  MAX_RULE_TEXT_LENGTH,
  Project,
  ProjectRule,
  ProjectStatus,
  cleanProjectName,
  cleanRuleText,
  copyProject,
  emptyProject,
  newProjectId,
  normalizeProjectTemplates,
  projectOrder,
  projectStatus,
  templatesKey,
} from '@/utils/narvaroProjects';
import { WeekInput, projectPreview, ruleTimes, setProjectPasses, weekOffset, weeksBetween } from '@/utils/narvaroProjectPasses';
import type { GroupTemplate } from '@/utils/narvaroTemplates';

type Props = {
  projects: readonly Project[];
  templates: readonly GroupTemplate[];
  /** Alla klasser med ark. */
  classes: readonly string[];
  /** Klasserna som visas på sidan, förval för ett nytt projekt. */
  defaultClasses: readonly string[];
  /** Den här veckan (`w2026-47`). */
  currentWeek: string;
  /** Veckor med ett eget inklistrat ark. */
  sheetWeeks: ReadonlySet<string>;
  /** Veckans ark och schema, för att räkna fram passen. */
  weekInput: (week: string) => WeekInput;
  /** Läser in veckans schema om det inte finns. */
  ensureWeek: (week: string) => void;
  /** Status för dokumentet med projekten (`statusOf`). */
  status: NarvaroSaveStatus;
  now: Date;
  onSave: (project: Project) => void;
  onDelete: (id: string) => void;
  onOpen: (id: string) => void;
  /** Exportdialogen med projektets pass. */
  onExport: (id: string) => void;
  /** Följ en elev eller en grupp genom projektet. */
  onFollow: (id: string) => void;
  onClose: () => void;
};

const weekNumber = (week: string) => week.slice(-2).replace(/^0/, '');
const weekLabel = (week: string) => {
  const m = weekMonday(week);
  return m ? `v. ${weekNumber(week)} · ${m.getDate()}/${m.getMonth() + 1}` : week;
};
const period = (p: Project) => (p.first === p.last ? `v. ${weekNumber(p.first)}` : `v. ${weekNumber(p.first)}–${weekNumber(p.last)}`);
const dayDate = (key: string) => {
  const [, m, d] = key.slice(0, 10).split('-').map(Number);
  return `${d}/${m}`;
};
const ruleText = (r: ProjectRule) => (r.kind === 'time' ? `${r.day}ar ${r.start}` : `"${r.text}" i schemat`);
const STATUS_TITLE: Record<ProjectStatus, string> = { ongoing: 'Pågår', upcoming: 'Kommande', ended: 'Avslutade' };

/** Var en sparning står: väntar på att börja, pågår, eller inget. Som i Hantera indelningar. */
type Wait = 'idle' | 'started' | 'inflight';

/**
 * Projekten i Närvarorutor: listan och redigeringen av ett projekt (docs/plans/narvaro-projekt.md,
 * avsnitt 14). Tar gruppdelens plats på sidan, som Hantera indelningar.
 * Redigeringen ändrar en kopia, och är öppen tills projekten har sparats.
 */
export function NarvaroProjects(props: Props) {
  const { projects, templates, classes, defaultClasses, currentWeek, sheetWeeks, weekInput, ensureWeek, status, now } = props;
  const [draft, setDraft] = useState<Project | null>(null);
  const [armed, setArmed] = useState<string | null>(null);
  const [wait, setWait] = useState<Wait>('idle');
  const [ruleDay, setRuleDay] = useState<string>(PLANNER_DAYS[0]);
  const [ruleStart, setRuleStart] = useState('');
  const [ruleWord, setRuleWord] = useState('');
  const statusRef = useRef(status);
  statusRef.current = status;

  useEffect(() => {
    if (wait === 'started' && status !== 'saved') setWait('inflight');
    else if (wait === 'inflight' && status === 'saved') { setWait('idle'); setDraft(null); }
  }, [status, wait]);
  useEffect(() => {
    if (wait !== 'started') return;
    const t = setTimeout(() => {
      if (statusRef.current === 'saved') { setWait('idle'); setDraft(null); }
    }, 1500);
    return () => clearTimeout(t);
  }, [wait]);

  // Veckorna i perioden, och deras scheman.
  const weeks = useMemo(() => (draft ? weeksBetween(draft.first, draft.last, 45) : []), [draft]);
  const weeksKey = weeks.join(',');
  useEffect(() => { weeks.forEach(ensureWeek); }, [weeksKey, ensureWeek]); // eslint-disable-line react-hooks/exhaustive-deps

  if (draft) {
    const inputs = weeks.map(weekInput);
    const times = ruleTimes(inputs, draft.classes, ruleDay);
    const set = (next: Partial<Project>) => setDraft({ ...draft, ...next });
    const addRule = (rule: ProjectRule) => {
      if (draft.rules.length >= MAX_PROJECT_RULES || draft.rules.some(r => JSON.stringify(r) === JSON.stringify(rule))) return;
      set({ rules: [...draft.rules, rule] });
    };
    const weekOptions = Array.from(new Set([
      ...Array.from({ length: 61 }, (_, i) => weekOffset(currentWeek, i - 20)),
      draft.first,
      draft.last,
    ])).filter(w => !isExpiredWeek(w, now)).sort();
    const save = () => {
      const clean: Project = {
        ...draft,
        name: cleanProjectName(draft.name) || 'Projekt',
        updatedAt: new Date().toISOString(),
      };
      props.onSave({ ...clean, templates: normalizeProjectTemplates(clean) });
      setWait('started');
    };
    const busy = wait !== 'idle';
    const templateSelect = (key: string, label: string) => (
      <label key={key} className="flex items-center gap-2 text-sm">
        <span className="min-w-[4rem] font-semibold">{label}</span>
        <select
          value={draft.templates[key] ?? ''}
          onChange={e => {
            const rest = Object.fromEntries(Object.entries(draft.templates).filter(([k]) => k !== key));
            set({ templates: e.target.value ? { ...rest, [key]: e.target.value } : rest });
          }}
          className="sp-input min-w-0 rounded-ui-sm bg-ui-paper px-2 py-1 text-sm text-ui-ink"
        >
          <option value="">Inga förindelade grupper</option>
          {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </label>
    );

    return (
      <section className="sp-card flex flex-col gap-4 p-4" aria-label="Redigera projekt">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm font-semibold">
            Projektets namn
            <input
              value={draft.name}
              onChange={e => set({ name: e.target.value.slice(0, MAX_PROJECT_NAME_LENGTH) })}
              maxLength={MAX_PROJECT_NAME_LENGTH}
              className="sp-input rounded-ui-sm bg-ui-paper px-2 py-1.5 text-base font-bold"
            />
          </label>
          <div className="flex gap-2">
            <Button variant="neutral" className="sp-btn" disabled={busy} onClick={() => setDraft(null)}>Avbryt</Button>
            <Button className="sp-btn" disabled={busy || !draft.classes.length} onClick={save}>{busy ? 'Sparar…' : 'Spara'}</Button>
          </div>
        </div>
        {status === 'conflict' && wait === 'inflight' && (
          <p role="alert" className="rounded-ui-sm bg-ui-mark-pink px-3 py-2 text-sm font-semibold text-ui-mark-fg">
            Projekten har ändrats på en annan enhet. Läs in på nytt och gör om ändringen.
          </p>
        )}
        {status === 'error' && wait === 'inflight' && (
          <p role="status" className="text-sm text-ui-muted">Kunde inte spara än. Försöker igen.</p>
        )}

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Klasser">
          <span className="text-sm font-semibold">Klasser</span>
          {classes.map(k => (
            <button
              key={k}
              type="button"
              aria-pressed={draft.classes.includes(k)}
              onClick={() => set({ classes: draft.classes.includes(k) ? draft.classes.filter(x => x !== k) : classes.filter(x => x === k || draft.classes.includes(x)) })}
              className={cn(chip(draft.classes.includes(k)), 'text-sm')}
            >
              {k}
            </button>
          ))}
          <span className="mx-1 h-5 border-l border-ui-hair" aria-hidden />
          {([true, false] as const).map(together => (
            <button
              key={String(together)}
              type="button"
              aria-pressed={draft.together === together}
              onClick={() => set({ together })}
              title={together ? 'Klasserna i en lista, med gemensamma grupper' : 'En lista per klass, med egna grupper'}
              className={cn(chip(draft.together === together), 'text-sm')}
            >
              {together ? 'Ihop' : 'Var för sig'}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold">Veckor</span>
          <select
            aria-label="Första veckan"
            value={draft.first}
            onChange={e => set({ first: e.target.value, last: e.target.value > draft.last ? e.target.value : draft.last })}
            className="sp-input rounded-ui-sm bg-ui-paper px-2 py-1 text-sm text-ui-ink"
          >
            {weekOptions.map(w => <option key={w} value={w}>{weekLabel(w)}{sheetWeeks.has(w) ? ' · ark' : ''}</option>)}
          </select>
          till
          <select
            aria-label="Sista veckan"
            value={draft.last}
            onChange={e => set({ last: e.target.value, first: e.target.value < draft.first ? e.target.value : draft.first })}
            className="sp-input rounded-ui-sm bg-ui-paper px-2 py-1 text-sm text-ui-ink"
          >
            {weekOptions.map(w => <option key={w} value={w}>{weekLabel(w)}{sheetWeeks.has(w) ? ' · ark' : ''}</option>)}
          </select>
          <span className="text-ui-muted">Projektet slutar av sig självt efter den sista veckan.</span>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold">Pass enligt schemat</span>
          {draft.rules.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {draft.rules.map((r, i) => (
                <span key={i} className={cn(chip(false), 'items-center text-sm')}>
                  {ruleText(r)}
                  <button type="button" aria-label={`Ta bort ${ruleText(r)}`} onClick={() => set({ rules: draft.rules.filter((_, j) => j !== i) })}>
                    <X size={14} />
                  </button>
                </span>
              ))}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <form
              className="flex flex-wrap items-center gap-1.5"
              onSubmit={e => {
                e.preventDefault();
                if (/^([01]\d|2[0-3]):[0-5]\d$/.test(ruleStart)) { addRule({ kind: 'time', day: ruleDay, start: ruleStart }); setRuleStart(''); }
              }}
            >
              <span>Veckodag och tid</span>
              <select
                aria-label="Veckodag"
                value={ruleDay}
                onChange={e => setRuleDay(e.target.value)}
                className="sp-input rounded-ui-sm bg-ui-paper px-2 py-1 text-sm text-ui-ink"
              >
                {PLANNER_DAYS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
              <input
                aria-label="Tid"
                list="narvaro-projekt-tider"
                value={ruleStart}
                onChange={e => setRuleStart(e.target.value.trim())}
                placeholder="08:30"
                className="sp-input w-20 rounded-ui-sm bg-ui-paper px-2 py-1 text-sm"
              />
              <datalist id="narvaro-projekt-tider">{times.map(t => <option key={t} value={t} />)}</datalist>
              <Button type="submit" variant="neutral" size="sm" className="sp-btn" disabled={!/^([01]\d|2[0-3]):[0-5]\d$/.test(ruleStart)}>
                Lägg till
              </Button>
            </form>
            <form
              className="flex flex-wrap items-center gap-1.5"
              onSubmit={e => {
                e.preventDefault();
                const text = cleanRuleText(ruleWord);
                if (text) { addRule({ kind: 'text', text }); setRuleWord(''); }
              }}
            >
              <span>Text i schemat</span>
              <input
                aria-label="Text i schemats titel eller Innehåll"
                value={ruleWord}
                onChange={e => setRuleWord(e.target.value)}
                maxLength={MAX_RULE_TEXT_LENGTH}
                placeholder="Dockteater*"
                title="* betyder vad som helst, till exempel Dock*teater"
                className="sp-input w-40 rounded-ui-sm bg-ui-paper px-2 py-1 text-sm"
              />
              <Button type="submit" variant="neutral" size="sm" className="sp-btn" disabled={!cleanRuleText(ruleWord)}>Lägg till</Button>
            </form>
          </div>
          <p className="text-xs text-ui-muted">
            Texten söks i schemapassets titel och Innehåll, och * betyder vad som helst (Dock*teater).
            Enstaka pass och hela dagar läggs till i passkortet, med knappen Projekt.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold">Förindelade grupper</span>
          {draft.together
            ? templateSelect(templatesKey(draft.classes), 'Alla')
            : draft.classes.map(k => templateSelect(k, k))}
          <p className="text-xs text-ui-muted">
            {templates.length
              ? 'Indelningen visas av sig själv i projektets pass som saknar grupper.'
              : 'Inga sparade indelningar än. Gör en under Grupper, Lägg på indelning, Hantera indelningar.'}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold">Passen</span>
          {inputs.map(input => {
            const rows = projectPreview(draft, input);
            return (
              <div key={input.week} className="flex flex-col gap-1">
                <span className="font-mono text-2xs font-bold uppercase tracking-widest text-ui-muted">
                  {weekLabel(input.week)}{!input.weekEntries && ' · inget schema inläst'}
                </span>
                {rows.length ? rows.map(r => (
                  <label key={`${r.key}|${r.klass}`} className={cn('flex flex-wrap items-center gap-2 text-sm', r.removed && 'text-ui-muted line-through')}>
                    <input
                      type="checkbox"
                      checked={!r.removed}
                      onChange={() => setDraft(setProjectPasses(draft, input, [r.key], [r.klass], r.removed))}
                    />
                    <span className="font-mono text-xs">{r.day.slice(0, 3)} {dayDate(r.key)} {r.start}</span>
                    <span className="font-semibold">{r.title}</span>
                    <span className="text-ui-muted">{r.klass}{r.via === 'added' ? ' · tillagt' : ''}</span>
                  </label>
                )) : <span className="text-sm text-ui-muted">Inga pass.</span>}
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  const groups = (['ongoing', 'upcoming', 'ended'] as const).map(s => ({
    status: s,
    list: projectOrder(projects).filter(p => projectStatus(p, currentWeek) === s),
  }));
  const open = (p: Project) => { setDraft(p); setWait('idle'); };
  return (
    <section className="sp-card flex flex-col gap-3 p-4" aria-label="Projekt">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold">Projekt</h3>
        <div className="flex flex-wrap gap-2">
          <Button
            className="sp-btn"
            disabled={!classes.length}
            onClick={() => open(emptyProject(newProjectId(), defaultClasses.filter(k => classes.includes(k)), currentWeek, new Date()))}
          >
            <Plus /> Nytt projekt
          </Button>
          <Button variant="neutral" className="sp-btn" onClick={props.onClose}><ArrowLeft /> Tillbaka till passet</Button>
        </div>
      </div>
      <p className="max-w-prose text-sm text-ui-muted">
        Ett projekt samlar passen i ett tema, för en eller flera klasser. Öppna ett projekt för att se dess pass i kartan,
        också de som andra håller.
      </p>
      {projects.length === 0 && <p className="text-sm text-ui-muted">Inga projekt än.</p>}
      {groups.filter(g => g.list.length).map(g => (
        <div key={g.status} className="flex flex-col gap-1">
          <span className="font-mono text-2xs font-bold uppercase tracking-widest text-ui-muted">{STATUS_TITLE[g.status]}</span>
          <ul className="flex flex-col divide-y divide-ui-hair">
            {g.list.map(p => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <button type="button" onClick={() => open(p)} className="min-w-0 text-left">
                  <span className="block break-words font-semibold underline-offset-2 hover:underline">{p.name}</span>
                  <span className="font-mono text-xs text-ui-muted">
                    {p.classes.join(', ')} · {p.together ? 'ihop' : 'var för sig'} · {period(p)}
                    {isExpiredWeek(p.last, now) && ' · veckorna är gallrade'}
                  </span>
                </button>
                <span className="flex flex-wrap gap-2">
                  <Button variant="neutral" size="sm" className="sp-btn" onClick={() => props.onOpen(p.id)}><FolderOpen /> Öppna</Button>
                  <Button variant="neutral" size="sm" className="sp-btn" onClick={() => props.onFollow(p.id)}><Route /> Följ</Button>
                  <Button variant="neutral" size="sm" className="sp-btn" onClick={() => props.onExport(p.id)}><Download /> Exportera</Button>
                  <Button variant="neutral" size="sm" className="sp-btn" onClick={() => open(p)}><Pencil /> Ändra</Button>
                  <Button variant="neutral" size="sm" className="sp-btn" onClick={() => open(copyProject(p, newProjectId(), new Date()))}>
                    <Copy /> Kopiera
                  </Button>
                  <Button
                    variant="neutral"
                    size="sm"
                    className="sp-btn"
                    onClick={() => { if (armed === p.id) { props.onDelete(p.id); setArmed(null); } else setArmed(p.id); }}
                    onBlur={() => setArmed(a => (a === p.id ? null : a))}
                  >
                    <Trash2 /> {armed === p.id ? 'Säker? Tryck igen' : 'Ta bort'}
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
