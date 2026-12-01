import { describe, expect, it } from 'vitest';
import { DEFAULT_STAMPS, combineSheets, dayColumns, groupsKey, sessionKey } from '@/utils/narvaro';
import { weekMonday } from '@/utils/narvaroDocs';
import { sheet, sheets, week } from '@/utils/__fixtures__/narvaroSchedule';
import { Project } from '@/utils/narvaroProjects';
import {
  followPasses,
  groupText,
  groupTrail,
  projectStudents,
  studentText,
  studentTrail,
  templateGroupNames,
} from '@/utils/narvaroProjectFollow';
import { GroupTemplate } from '@/utils/narvaroTemplates';

const W47 = 'w2026-47';
const W46 = 'w2026-46';
const keyOf = (w: string, day: string, i: number) => {
  const t = combineSheets(sheets(), ['Oliv']);
  return sessionKey(t, day, dayColumns(t, day)[i].id, weekMonday(w)!);
};
const K47 = keyOf(W47, 'Torsdag', 0);
const B46 = keyOf(W46, 'Måndag', 0);

// Vecka 46 har bara Olivs ark (namnet utan tillägg), och Delad Namnsson är inte kryssad på måndagens första pass.
const oliv46 = () => {
  const t = sheet(['Oliv Ett', 'Delad Namnsson']);
  return { ...t, people: t.people.map(p => (p.name === 'Delad Namnsson' ? { ...p, marks: p.marks.map((m, i) => (i === 1 ? false : m)) } : p)) };
};
const tables = () => ({ [W46]: { Oliv: oliv46() }, [W47]: sheets() });

const project: Project = {
  id: 'p', name: 'Dockteater', classes: ['Oliv'], together: false, first: W46, last: W47,
  rules: [{ kind: 'text', text: 'studiebesök' }], added: { [B46]: ['Oliv'] }, removed: {},
  templates: { Oliv: 't' }, updatedAt: '',
};
const template: GroupTemplate = {
  id: 't', name: 'Grupper', updatedAt: '',
  groups: [{ name: 'Röda', members: [{ name: 'Delad Namnsson', klass: 'Oliv' }, { name: 'Oliv Ett', klass: 'Oliv' }] }, { name: '', members: [] }],
};
const passes = (over: { groups?: Record<string, { groups: string[][]; from?: string }> } = {}) => followPasses({
  project,
  templates: [template],
  tables: tables(),
  schedules: { [W46]: week(), [W47]: week({ studiebesok: true }) },
  notes: {
    [K47]: { label: '', people: { 'Delad Namnsson (Oliv)': { tags: ['aktiv'], note: 'Bra fråga' } }, added: [] },
  },
  groups: over.groups ?? {},
});
const delad = { name: 'Delad Namnsson', klass: 'Oliv' };

describe('followPasses', () => {
  it('projektets pass i tidsordning, de veckor klassen har ett eget ark', () => {
    const p = passes();
    expect(p.map(x => `${x.week} ${x.day} ${x.start}`)).toEqual([
      `${W46} Måndag 08:30`, `${W47} Torsdag 08:30`, `${W47} Torsdag 10:15`, `${W47} Torsdag 12:30`,
    ]);
    expect(p[1].title).toBe('Studiebesök i Malmö');
    expect(p[0].planned?.groups[0]).toEqual(['Delad Namnsson', 'Oliv Ett']);
    expect(p[1].planned?.groups[0]).toEqual(['Delad Namnsson (Oliv)', 'Oliv Ett']);
  });
});

describe('studentTrail', () => {
  it('följer eleven genom veckorna, också när namnet skrivs olika', () => {
    const rows = studentTrail(passes(), delad);
    expect(rows.map(r => r.presence)).toEqual(['absent', 'present', 'present', 'present']);
    expect(rows[1]).toMatchObject({ tags: ['aktiv'], note: 'Bra fråga' });
  });

  it('en elev ur en annan klass är inte i passet', () => {
    expect(studentTrail(passes(), { name: 'Rosa Ett', klass: 'Rosa' }).map(r => r.presence)).toEqual(['outside', 'outside', 'outside', 'outside']);
  });

  it('texten har en rad per pass, närvaron och stämplarnas namn', () => {
    const text = studentText('Delad Namnsson · Dockteater', studentTrail(passes(), delad), DEFAULT_STAMPS);
    expect(text).toContain('Närvarande 3 av 4 pass');
    expect(text).toContain('Tor 19/11 08:30 · Studiebesök i Malmö · närvarande · Aktiv. Bra fråga');
    expect(text).toContain('Mån 9/11 08:30 · Tema Oliv · frånvarande');
  });
});

describe('groupTrail', () => {
  it('gruppens elever pass för pass ur indelningen', () => {
    const rows = groupTrail(passes(), 't', 0);
    expect(rows).toHaveLength(4);
    expect(rows[0].members.map(m => `${m.name} ${m.presence}`)).toEqual(['Delad Namnsson absent', 'Oliv Ett present']);
    expect(rows[1].members.map(m => `${m.name} ${m.presence}`)).toEqual(['Delad Namnsson (Oliv) present', 'Oliv Ett present']);
    expect(rows.every(r => !r.changed)).toBe(true);
  });

  it('ett pass med egna grupper ur indelningen används och säger att det ändrats', () => {
    const rows = groupTrail(passes({ groups: { [groupsKey(B46, ['Oliv'])]: { groups: [['Oliv Ett'], ['Delad Namnsson']], from: 't' } } }), 't', 0);
    expect(rows[0].members.map(m => m.name)).toEqual(['Oliv Ett']);
    expect(rows[0].changed).toBe(true);
    const text = groupText('Röda · Dockteater', rows, DEFAULT_STAMPS);
    expect(text).toContain('Mån 9/11 08:30 · Tema Oliv · ändrad i passet\n  Oliv Ett');
    expect(text).toContain('  Delad Namnsson (Oliv): Aktiv. Bra fråga');
  });

  it('gruppernas namn, "Grupp N" när namnet saknas', () => {
    expect(templateGroupNames(template)).toEqual(['Röda', 'Grupp 2']);
  });
});

describe('projectStudents', () => {
  it('eleverna i projektets klasser ur de senaste arken', () => {
    expect(projectStudents(project, tables()).map(s => s.label)).toEqual(['Delad Namnsson (Oliv)', 'Oliv Ett']);
  });
});
