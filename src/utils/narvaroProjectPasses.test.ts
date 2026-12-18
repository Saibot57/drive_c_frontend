import { describe, expect, it } from 'vitest';
import type { ScheduledEntry } from '@/types/schedule';
import { combineSheets, dayColumns, groupsKey, sessionKey } from '@/utils/narvaro';
import { weekMonday } from '@/utils/narvaroDocs';
import { CLASSES, sheets as fixtureSheets, week } from '@/utils/__fixtures__/narvaroSchedule';
import { Project } from '@/utils/narvaroProjects';
import {
  WeekInput,
  effectiveGroups,
  pickProjectPass,
  projectFilterClasses,
  toggleProjectFilter,
  projectExport,
  projectPreview,
  ruleTimes,
  setProjectPasses,
  weekOffset,
  weeksBetween,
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
    // * är vad som helst.
    expect(passes(project({ rules: [{ kind: 'text', text: 'Dockteater*' }] }), input(dock))).toHaveLength(2);
    expect(ruleMatches({ kind: 'text', text: 'dock*ater' }, entry('Dockteater grupp 2', 'Tisdag', '12:30', '14:30'))).toBe(true);
    expect(ruleMatches({ kind: 'text', text: 'dock*ater' }, entry('Docka', 'Tisdag', '12:30', '14:30'))).toBe(false);
    expect(ruleMatches({ kind: 'text', text: '*pjäs*' }, entry('Tema', 'Tisdag', '12:30', '14:30', 'Dockteater: pjäsen'))).toBe(true);
    // Bara * träffar inget.
    expect(ruleMatches({ kind: 'text', text: '**' }, dock[0])).toBe(false);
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

describe('redigeringen', () => {
  const rule = project({ rules: [{ kind: 'time', day: 'Måndag', start: '08:30' }] });

  it('passen har schemats titel och start', () => {
    const [oliv] = projectPasses(rule, input());
    expect([oliv.title, oliv.start]).toEqual(['Tema Oliv', '08:30']);
    const [utan] = projectPasses(project({ added: { [key('Måndag', 1)]: ['Oliv'] } }), input(null));
    expect([utan.title, utan.start]).toEqual(['10.00-11.30', '10:00']);
  });

  it('förhandsvisningen visar borttagna pass, markerade', () => {
    const p = { ...rule, removed: { [key('Måndag', 0)]: ['Rosa'] } };
    expect(projectPreview(p, input()).map(x => `${x.klass} ${x.removed}`)).toEqual(['Oliv false', 'Rosa true']);
  });

  it('ta bort ett regelpass skriver removed, lägg till igen tar bort det', () => {
    const k = key('Måndag', 0);
    const off = setProjectPasses(rule, input(), [k], ['Rosa'], false);
    expect(off.removed).toEqual({ [k]: ['Rosa'] });
    expect(off.added).toEqual({});
    const on = setProjectPasses(off, input(), [k], ['Rosa'], true);
    expect(on.removed).toEqual({});
    expect(on.added).toEqual({});
  });

  it('lägg till och ta bort ett klickat pass, bara för projektets klasser', () => {
    const k = key('Onsdag', 1);
    const on = setProjectPasses(rule, input(), [k], ['Oliv', 'Grund'], true);
    expect(on.added).toEqual({ [k]: ['Oliv'] });
    expect(setProjectPasses(on, input(), [k], ['Oliv'], false).added).toEqual({});
  });

  it('veckor framåt, bakåt och över årsskiftet', () => {
    expect(weekOffset('w2026-47', 2)).toBe('w2026-49');
    expect(weekOffset('w2026-52', 2)).toBe('w2027-01');
    expect(weekOffset('w2027-01', -1)).toBe('w2026-53');
    expect(weeksBetween('w2026-52', 'w2027-02')).toEqual(['w2026-52', 'w2026-53', 'w2027-01', 'w2027-02']);
    expect(weeksBetween('w2026-49', 'w2026-47')).toEqual([]);
  });

  it('tidsförslag ur schemat för klasserna', () => {
    expect(ruleTimes([input()], ['Oliv'], 'Måndag')).toEqual(['08:30', '10:00', '10:15', '11:30', '12:30', '14:00', '14:15']);
    expect(ruleTimes([input(null)], ['Oliv'], 'Måndag')).toEqual([]);
  });
});

describe('pickProjectPass', () => {
  const apart = project({ id: 'isar', rules: [{ kind: 'time', day: 'Måndag', start: '08:30' }] });
  const together = project({ id: 'ihop', together: true, classes: ['Grund', 'Rosa'], rules: [{ kind: 'time', day: 'Måndag', start: '08:30' }] });
  const index = projectIndex([apart, together], [input()]);
  const k = key('Måndag', 0);
  const pick = (openId: string, shown: string[]) =>
    pickProjectPass({ index, projects: [apart, together], key: k, openId, shown, chosen: [], ownerOfClass: () => 'other' });

  it('det öppnade projektet går först', () => {
    expect(pick('ihop', ['Oliv'])).toMatchObject({ project: { id: 'ihop' }, classes: ['Grund', 'Rosa'] });
    expect(pick('isar', ['Grund'])).toMatchObject({ project: { id: 'isar' }, classes: ['Oliv'] });
  });

  it('annars det första som har passet för kartans klasser', () => {
    expect(pick('', ['Grund'])).toMatchObject({ project: { id: 'ihop' } });
    expect(pick('', ['Oliv'])).toMatchObject({ project: { id: 'isar' }, classes: ['Oliv'] });
  });

  it('null utanför projekten', () => {
    expect(pickProjectPass({ index, projects: [apart], key: key('Måndag', 1), openId: '', shown: ['Oliv'], chosen: [], ownerOfClass: () => 'other' })).toBeNull();
  });
});

describe('projectExport', () => {
  const dock = project({
    id: 'dock', name: 'Dockteater', together: true, rules: [{ kind: 'text', text: 'studiebesök' }],
    templates: { 'Oliv+Rosa': 't' },
  });
  const tpl: GroupTemplate = { id: 't', name: 't', updatedAt: '', groups: [{ name: 'Röda', members: [{ name: 'Oliv Ett', klass: 'Oliv' }] }] };
  const run = (tables: Record<string, typeof sheets>) => projectExport({
    projects: [dock], templates: [tpl], tables, groups: {}, schedules: { [WEEK]: week({ studiebesok: true }) },
  });

  it('projektets pass de veckor där klassen har ett eget ark, med lånade grupper och namn', () => {
    const r = run({ [WEEK]: sheets });
    expect(r.weeks).toEqual([WEEK]);
    // Ihop: klasserna med samma pass är en post.
    expect(r.extra.map(x => `${x.key.split('|')[2]} ${x.classes} ${x.together}`)).toEqual(['K Oliv,Rosa true', 'L Oliv,Rosa true', 'M Oliv,Rosa true']);
    const apart = projectExport({
      projects: [{ ...dock, together: false }], templates: [], tables: { [WEEK]: sheets }, groups: {}, schedules: { [WEEK]: week({ studiebesok: true }) },
    });
    expect(apart.extra.map(x => `${x.key.split('|')[2]} ${x.classes}`)).toEqual(['K Oliv', 'K Rosa', 'L Oliv', 'L Rosa', 'M Oliv', 'M Rosa']);
    const k = key('Torsdag', 0);
    expect(r.groups[groupsKey(k, ['Oliv', 'Rosa'])]?.groups).toEqual([['Oliv Ett']]);
    expect(r.projectsOf(k, ['Rosa'])).toEqual(['Dockteater']);
    expect(r.projectsOf(key('Måndag', 0), ['Rosa'])).toEqual([]);
  });

  it('en vecka utan eget ark för klassen ger inga pass, och utan schema ger regeln inget', () => {
    // Vecka 46 har ark men inget schema; vecka 47 har schema men ärver arket.
    const r = run({ 'w2026-46': sheets });
    expect(r.weeks).toEqual(['w2026-46']);
    expect(r.extra).toEqual([]);
    const onlyOliv = run({ [WEEK]: { Oliv: sheets.Oliv } });
    expect(onlyOliv.extra.every(x => x.classes[0] === 'Oliv')).toBe(true);
  });
});

describe('klassfiltret i ett öppnat projekt', () => {
  const together = project({ id: 'ihop', together: true, classes: ['Grund', 'Oliv', 'Rosa'], rules: [{ kind: 'time', day: 'Måndag', start: '08:30' }] });
  const index = projectIndex([together], [input()]);
  const k = key('Måndag', 0);
  const pick = (only?: string[]) =>
    pickProjectPass({ index, projects: [together], key: k, openId: 'ihop', shown: ['Oliv'], chosen: [], ownerOfClass: () => 'other', only });

  it('ihop: passet visas bara för filtrets klasser', () => {
    expect(pick()?.classes).toEqual(['Grund', 'Oliv', 'Rosa']);
    expect(pick(['Oliv'])?.classes).toEqual(['Oliv']);
    expect(pick(['Oliv', 'Rosa'])?.classes).toEqual(['Oliv', 'Rosa']);
  });

  it('filtret är projektets klasser med ark, och alla när inget giltigt är valt', () => {
    expect(projectFilterClasses(together, ['Oliv', 'Rosa', 'Annan'], [])).toEqual(['Oliv', 'Rosa']);
    expect(projectFilterClasses(together, ['Oliv', 'Rosa'], ['Rosa', 'Annan'])).toEqual(['Rosa']);
    expect(projectFilterClasses(together, ['Oliv', 'Rosa'], ['Annan'])).toEqual(['Oliv', 'Rosa']);
  });

  it('den sista klassen går inte att välja bort', () => {
    expect(toggleProjectFilter(['Oliv', 'Rosa'], 'Rosa')).toEqual(['Oliv']);
    expect(toggleProjectFilter(['Oliv'], 'Oliv')).toEqual(['Oliv']);
    expect(toggleProjectFilter(['Oliv'], 'Grund')).toEqual(['Oliv', 'Grund']);
  });
});
