'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { chip } from '@/components/narvaro/chip';
import { cn } from '@/lib/utils';
import type { ScheduleWeeks } from '@/hooks/useNarvaroSchedule';
import type { GroupsStore, NotesStore, Stamp } from '@/utils/narvaro';
import type { Sheets } from '@/utils/narvaroDocs';
import { Project, templatesKey } from '@/utils/narvaroProjects';
import {
  FollowEntry,
  Presence,
  followPasses,
  groupText,
  groupTrail,
  projectStudents,
  studentText,
  studentTrail,
  templateGroupNames,
} from '@/utils/narvaroProjectFollow';
import type { GroupTemplate } from '@/utils/narvaroTemplates';

type Props = {
  project: Project;
  templates: readonly GroupTemplate[];
  stamps: readonly Stamp[];
  tables: Record<string, Sheets>;
  notes: NotesStore;
  groups: GroupsStore;
  schedules: ScheduleWeeks;
  ensureWeek: (week: string) => void;
  onCopy: (text: string) => void;
  onClose: () => void;
};

const PRESENCE: Record<Presence, string> = { present: 'Närvarande', absent: 'Frånvarande', outside: 'Inte i passet' };
const PRESENCE_BG: Record<Presence, string> = { present: 'bg-ui-mark-green', absent: 'bg-ui-mark-pink', outside: 'bg-ui-surface-3' };
const dateLabel = (row: { date: string; day: string; start: string }) => {
  const [, m, d] = row.date.split('-').map(Number);
  return [`${row.day.slice(0, 3)} ${d}/${m}`, row.start].filter(Boolean).join(' ');
};

/**
 * Följ en elev eller en grupp genom projektet: projektets pass i tidsordning
 * med närvaro, stämplar och noteringar (docs/plans/narvaro-projekt.md,
 * avsnitt 17). Logiken finns i `utils/narvaroProjectFollow.ts`. Tar
 * projektlistans plats på sidan.
 */
export function NarvaroProjectFollow({ project, templates, stamps, tables, notes, groups, schedules, ensureWeek, onCopy, onClose }: Props) {
  const [mode, setMode] = useState<'student' | 'group'>('student');
  const [search, setSearch] = useState('');
  const [student, setStudent] = useState<string>('');
  const [group, setGroup] = useState<string>('');

  // Veckorna där projektets klasser har ark; deras scheman behövs för reglerna.
  const weeks = useMemo(
    () => Object.keys(tables).filter(w => project.classes.some(k => !!tables[w]?.[k])).sort(),
    [tables, project.classes],
  );
  useEffect(() => { weeks.forEach(ensureWeek); }, [weeks, ensureWeek]);
  const loading = weeks.some(w => schedules[w] === undefined);

  const passes = useMemo(() => followPasses({
    project,
    templates,
    tables,
    schedules: Object.fromEntries(weeks.map(w => [w, schedules[w]?.entries ?? null])),
    notes,
    groups,
  }), [project, templates, tables, weeks, schedules, notes, groups]);

  const students = useMemo(() => projectStudents(project, tables), [project, tables]);
  const shownStudents = students.filter(s => s.label.toLocaleLowerCase('sv').includes(search.trim().toLocaleLowerCase('sv')));
  const chosenStudent = students.find(s => s.label === student) ?? null;

  // Indelningarna: en för alla när klasserna är ihop, annars en per klass.
  const groupChoices = useMemo(() => {
    const keys = project.together ? [templatesKey(project.classes)] : project.classes;
    return keys.flatMap(k => {
      const t = templates.find(x => x.id === project.templates[k]);
      if (!t) return [];
      return templateGroupNames(t).map((name, i) => ({
        value: `${t.id}|${i}`,
        label: project.together ? name : `${k}: ${name}`,
        templateId: t.id,
        index: i,
      }));
    });
  }, [project, templates]);
  const chosenGroup = groupChoices.find(g => g.value === group) ?? null;

  const studentRows = chosenStudent ? studentTrail(passes, chosenStudent.member) : [];
  const groupRows = chosenGroup ? groupTrail(passes, chosenGroup.templateId, chosenGroup.index) : [];
  const heading = mode === 'student'
    ? `${chosenStudent?.label ?? ''} · ${project.name}`
    : `${chosenGroup?.label ?? ''} · ${project.name}`;

  const entry = (e: FollowEntry, withName: boolean) => {
    const labels = e.tags.map(t => stamps.find(s => s.id === t)?.label ?? t);
    return (
      <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        {withName && <b>{e.name}</b>}
        <span className={cn('rounded-ui-sm px-1.5 text-xs font-semibold text-ui-mark-fg', PRESENCE_BG[e.presence])}>{PRESENCE[e.presence]}</span>
        {labels.length > 0 && <span className="text-sm font-semibold">{labels.join(', ')}</span>}
        {e.note && <span className="text-sm">{e.note}</span>}
      </span>
    );
  };

  return (
    <section className="sp-card flex flex-col gap-3 p-4" aria-label={`Följ i ${project.name}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold">Följ i {project.name}</h3>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="neutral"
            className="sp-btn"
            disabled={mode === 'student' ? !studentRows.length : !groupRows.length}
            onClick={() => onCopy(mode === 'student' ? studentText(heading, studentRows, stamps) : groupText(heading, groupRows, stamps))}
          >
            <Copy /> Kopiera
          </Button>
          <Button variant="neutral" className="sp-btn" onClick={onClose}><ArrowLeft /> Tillbaka till projekten</Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Följ">
        {(['student', 'group'] as const).map(m => (
          <button key={m} type="button" aria-pressed={mode === m} className={cn(chip(mode === m), 'text-sm')} onClick={() => setMode(m)}>
            {m === 'student' ? 'Elev' : 'Grupp'}
          </button>
        ))}
        {loading && <span className="text-xs text-ui-muted">Hämtar scheman…</span>}
      </div>

      {mode === 'student' ? (
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Sök elev"
            aria-label="Sök elev"
            className="sp-input w-48 rounded-ui-sm bg-ui-paper px-2 py-1 text-sm"
          />
          <select
            aria-label="Elev"
            value={student}
            onChange={e => setStudent(e.target.value)}
            className="sp-input min-w-0 rounded-ui-sm bg-ui-paper px-2 py-1 text-sm text-ui-ink"
          >
            <option value="">Välj elev ({shownStudents.length})</option>
            {shownStudents.map(s => <option key={s.label} value={s.label}>{s.label}</option>)}
          </select>
        </div>
      ) : groupChoices.length ? (
        <select
          aria-label="Grupp"
          value={group}
          onChange={e => setGroup(e.target.value)}
          className="sp-input w-fit rounded-ui-sm bg-ui-paper px-2 py-1 text-sm text-ui-ink"
        >
          <option value="">Välj grupp</option>
          {groupChoices.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
        </select>
      ) : (
        <p className="text-sm text-ui-muted">Projektet har ingen indelning. Välj en under Ändra.</p>
      )}

      {mode === 'student' && chosenStudent && (
        <div className="flex flex-col gap-1">
          <p className="text-sm font-semibold">
            Närvarande {studentRows.filter(r => r.presence === 'present').length} av {studentRows.filter(r => r.presence !== 'outside').length} pass
          </p>
          <ul className="flex flex-col divide-y divide-ui-hair">
            {studentRows.map(r => (
              <li key={r.key} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-1.5">
                <span className="w-28 shrink-0 font-mono text-xs">{dateLabel(r)}</span>
                <span className="min-w-[8rem] font-semibold">{r.title}</span>
                {entry(r, false)}
              </li>
            ))}
          </ul>
        </div>
      )}
      {mode === 'group' && chosenGroup && (
        <ul className="flex flex-col divide-y divide-ui-hair">
          {groupRows.map(r => (
            <li key={r.key} className="flex flex-col gap-1 py-2">
              <span className="flex flex-wrap items-baseline gap-x-3">
                <span className="font-mono text-xs">{dateLabel(r)}</span>
                <span className="font-semibold">{r.title}</span>
                {r.changed && <span className="text-xs italic text-ui-muted">ändrad i passet</span>}
              </span>
              {r.members.length
                ? r.members.map(m => <span key={m.name} className="pl-4">{entry(m, true)}</span>)
                : <span className="pl-4 text-sm text-ui-muted">Ingen i gruppen.</span>}
            </li>
          ))}
        </ul>
      )}
      {!passes.length && !loading && <p className="text-sm text-ui-muted">Projektet har inga pass med ark än.</p>}
    </section>
  );
}
