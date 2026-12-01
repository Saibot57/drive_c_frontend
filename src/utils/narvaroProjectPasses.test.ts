import { describe, expect, it } from 'vitest';
import type { ScheduledEntry } from '@/types/schedule';
import { combineSheets, dayColumns, groupsKey, sessionKey } from '@/utils/narvaro';
import { weekMonday } from '@/utils/narvaroDocs';
import { CLASSES, sheets as fixtureSheets, week } from '@/utils/__fixtures__/narvaroSchedule';
import { Project } from '@/utils/narvaroProjects';
import {
  WeekInput,
  effectiveGroups,
  projectClasses,
  projectHit,
  projectIndex,
  projectPasses,
  projectUnit,
  projectsAt,
  ruleMatches,
  withProjectGroups,
} from '@/utils/narvaroProjectPasses';
import { GroupTemplate } from '@/utils/narvaroTemplates';

const WEEK = 'w2026-47';
const sheets = fixtureSheets();
const input = (weekEntries: ScheduledEntry[] | null = week(), w = WEEK): WeekInput => ({ week: w, sheets, classNames: CLASSES, weekEntries });

const project = (over: Partial<Project> = {}): Project => ({
  id: 'p1', name: 'Projekt', classes: ['Oliv', 'Rosa'], together: false,
  first: 'w2026-45', last: 'w2026-49', rules: [], added: {}, removed: {}, templates: {}, updatedAt: '', ...over,
});

const table = combineSheets(sheets, ['Oliv']);
const col = (day: string, i: number) => dayColumns(table, day)[i].id;
const key = (day: string, i: number, w = WEEK) => sessionKey(table, day, col(day, i), weekMonday(w)!);
const passes = (p: Project, i: WeekInput = input()) => projectPasses(p, i).map(x => `${x.day} ${x.pass} ${x.klass} ${x.via}`);

const entry = (title: string, day: string, startTime: string, endTime: string, notes = ''): ScheduledEntry => ({
  id: title, instanceId: `${title}${day}${startTime}`, title, teacher: '', room: '', color: '#fff', duration: 0,
  day, startTime, endTime, notes,
});

describe('regler', () => {
  it('veckodag och tid träffar klassens pass, inte en annan klass pass', () => {
    const p = project({ rules: [{ kind: 'time', day: 'Måndag', start: '08:30' }] });
    expect(passes(p)).toEqual([`Måndag ${col('Måndag', 0)} Oliv rule`, `Måndag ${col('Måndag', 0)} Rosa rule`]);
    // Passet kl. 10:15 är ett annat pass.
    expect(passes(project({ rules: [{ kind: 'time', day: 'Måndag', start: '10:00' }] }))).toEqual([]);
  });

  it('text i Innehåll eller titeln, utan hänsyn till versaler, och bara som text', () => {
    // "Historia: Historiebruk" står bara i Tema Rosa.
    const hist = projectPasses(project({ rules: [{ kind: 'text', text: 'HISTORIEBRUK' }] }), input());
    expect(new Set(hist.map(x => x.klass))).toEqual(new Set(['Rosa']));
    const dock = [entry('Dockteater', 'Tisdag', '12:30', '14:30')];
    expect(passes(project({ rules: [{ kind: 'text', text: 'dockteater' }] }), input(dock)))
      .toEqual([`Tisdag ${col('Tisdag', 1)} Oliv rule`, `Tisdag ${col('Tisdag', 1)} Rosa rule`]);
    expect(passes(project({ rules: [{ kind: 'text', text: 'docka' }] }), input(dock))).toEqual([]);
    expect(ruleMatches({ kind: 'text', text: '.*' }, dock[0])).toBe(false);
    expect(ruleMatches({ kind: 'text', text: 'historia: hist' }, entry('Tema', 'Måndag', '08:30', '10:00', 'Historia: Historiebruk'))).toBe(true);
  });

  it('en heldag i schemat ger varje pass den dagen', () => {
    const p = project({ classes: ['Oliv'], rules: [{ kind: 'text', text: 'Studiebesök' }] });
    const got = projectPasses(p, input(week({ studiebesok: true })));
    expect(got.map(x => x.pass)).toEqual([col('Torsdag', 0), col('Torsdag', 1), col('Torsdag', 2)]);
  });

  it('utan schema ger reglerna inget, men klickade pass kommer med', () => {
    const p = project({ rules: [{ kind: 'time', day: 'Måndag', start: '08:30' }], added: { [key('Onsdag', 1)]: ['Oliv'] } });
    expect(passes(p, input(null))).toEqual([`Onsdag ${col('Onsdag', 1)} Oliv added`]);
  });

  it('utanför perioden ger reglerna inget, men klickade pass kommer med', () => {
    const w = 'w2026-51';
    const p = project({ rules: [{ kind: 'time', day: 'Måndag', start: '08:30' }], added: { [key('Fredag', 2, w)]: ['Rosa'] } });
    expect(passes(p, input(week(), w))).toEqual([`Fredag ${col('Fredag', 2)} Rosa added`]);
  });

  it('ett borttaget pass tas bort för klassen men inte för den andra', () => {
    const p = project({ rules: [{ kind: 'time', day: 'Måndag', start: '08:30' }], removed: { [key('Måndag', 0)]: ['Rosa'] } });
    expect(passes(p)).toEqual([`Måndag ${col('Måndag', 0)} Oliv rule`]);
  });

  it('ett klickat pass i en kolumn som inte finns kommer inte med', () => {
    expect(passes(project({ added: { '2026-11-16|Måndag|Z': ['Oliv'] } }))).toEqual([]);
  });
});

describe('uppslag och klasser', () => {
  const together = project({ id: 'ihop', together: true, classes: ['Grund', 'Oliv', 'Rosa'], rules: [{ kind: 'time', day: 'Måndag', start: '08:30' }] });
  const apart = project({ id: 'isar', first: 'w2026-46', rules: [{ kind: 'time', day: 'Måndag', start: '08:30' }] });
  const index = projectIndex([apart, together], [input()]);
  const k = key('Måndag', 0);

  it('ger projekten för passet och klasserna, i startordning', () => {
    expect(projectsAt(index, k, ['Rosa'])).toEqual(['ihop', 'isar']);
    expect(projectsAt(index, k, ['Grund'])).toEqual(['ihop']);
    expect(projectsAt(index, key('Måndag', 1), ['Rosa'])).toEqual([]);
    expect(projectHit(index, k, 'ihop')?.classes).toEqual(['Grund', 'Oliv', 'Rosa']);
  });

  it('enheten: alla klasser ihop, en klass var för sig', () => {
    expect(projectUnit(together, ['Rosa', 'Grund'])).toEqual(['Grund', 'Rosa']);
    expect(projectUnit(apart, ['Oliv', 'Rosa'], 'Rosa')).toEqual(['Rosa']);
    expect(projectUnit(apart, ['Oliv', 'Rosa'])).toEqual(['Oliv']);
  });

  it('klassen när passet öppnas: din, annars den valda, annars den första', () => {
    const hit = ['Oliv', 'Rosa'];
    expect(projectClasses({ project: apart, hit, chosen: ['Oliv'], ownerOfClass: k2 => (k2 === 'Rosa' ? 'mine' : 'other') })).toEqual(['Rosa']);
    expect(projectClasses({ project: apart, hit, chosen: ['Grund', 'Rosa'], ownerOfClass: () => 'unknown' })).toEqual(['Rosa']);
    expect(projectClasses({ project: apart, hit, chosen: [], ownerOfClass: () => 'other' })).toEqual(['Oliv']);
    expect(projectClasses({ project: together, hit: ['Rosa', 'Oliv'], chosen: [], ownerOfClass: () => 'other' })).toEqual(['Oliv', 'Rosa']);
  });
});

describe('grupperna', () => {
  const tpl = (id: string, klass: string): GroupTemplate => ({
    id, name: id, updatedAt: '',
    groups: [{ name: 'Röda', members: [{ name: 'Delad Namnsson', klass }] }, { name: 'Blå', members: [{ name: `${klass} Ett`, klass }] }],
  });
  const templates = [tpl('t-oliv', 'Oliv'), tpl('t-rosa', 'Rosa')];
  const apart = project({ rules: [{ kind: 'time', day: 'Måndag', start: '08:30' }], templates: { Oliv: 't-oliv', Rosa: 't-rosa' } });
  const index = projectIndex([apart], [input()]);
  const k = key('Måndag', 0);
  const effective = (shown: string[], stored?: { groups: string[][] }) =>
    effectiveGroups({ stored, key: k, shown, index, projects: [apart], templates, sheets });

  it('lånar projektets indelning när passet saknar grupper', () => {
    const r = effective(['Rosa']);
    expect(r.borrowed).toBe(true);
    expect(r.project).toBe('p1');
    expect(r.pass?.groups).toEqual([['Delad Namnsson (Rosa)'], ['Rosa Ett']]);
    expect(r.pass?.names).toEqual(['Röda', 'Blå']);
    expect(r.pass?.from).toBe('t-rosa');
  });

  it('var för sig: samma namn i två klasser hamnar i sin egen klass grupp', () => {
    expect(effective(['Oliv']).pass?.groups).toEqual([['Delad Namnsson (Oliv)'], ['Oliv Ett']]);
  });

  it('sparade grupper vinner', () => {
    const r = effective(['Rosa'], { groups: [['Rosa Ett']] });
    expect(r).toEqual({ pass: { groups: [['Rosa Ett']] }, borrowed: false, project: 'p1' });
  });

  it('andra klasser än projektets enhet lånar inget', () => {
    expect(effective(['Oliv', 'Rosa'])).toEqual({ pass: null, borrowed: false, project: 'p1' });
    expect(effective(['Grund'])).toEqual({ pass: null, borrowed: false });
  });

  it('lägger till lånade grupper för exporten och rör inte sparade', () => {
    const stored = { [groupsKey(k, ['Oliv'])]: { groups: [['Oliv Ett']] } };
    const out = withProjectGroups(stored, [apart], templates, [input()]);
    expect(out[groupsKey(k, ['Oliv'])]).toEqual({ groups: [['Oliv Ett']] });
    expect(out[groupsKey(k, ['Rosa'])]).toEqual({
      groups: [['Delad Namnsson (Rosa)'], ['Rosa Ett']], names: ['Röda', 'Blå'], from: 't-rosa', project: 'p1',
    });
    expect(Object.keys(out)).toHaveLength(2);
    // Utan indelning: samma objekt.
    expect(withProjectGroups(stored, [{ ...apart, templates: {} }], templates, [input()])).toBe(stored);
  });
});
