import { describe, expect, it } from 'vitest';
import {
  MAX_PROJECT_KEYS,
  MAX_PROJECT_RULES,
  MAX_PROJECTS,
  Project,
  copyProject,
  emptyProject,
  projectStatus,
  removeProject,
  sanitizeOpenProject,
  upsertProject,
  isProjectPassKey,
  normalizeProjectTemplates,
  projectTemplateId,
  projectOrder,
  pruneProjects,
  renameProjectsClass,
  sanitizeProjects,
  templatesKey,
} from '@/utils/narvaroProjects';

const project = (over: Partial<Project> = {}): Project => ({
  id: 'p1',
  name: 'Dockteater',
  classes: ['Rosa', 'Oliv'],
  together: true,
  first: 'w2026-45',
  last: 'w2026-49',
  rules: [{ kind: 'text', text: 'Dockteater' }],
  added: {},
  removed: {},
  templates: {},
  updatedAt: '2026-11-01T00:00:00.000Z',
  ...over,
});

describe('sanitizeProjects', () => {
  it('läser ett giltigt projekt oförändrat', () => {
    const p = project({
      added: { '2026-11-02|Måndag|B': ['Rosa'] },
      removed: { '2026-11-09|Måndag|B': ['Oliv'] },
      templates: { 'Oliv+Rosa': 't1' },
      rules: [{ kind: 'time', day: 'Måndag', start: '08:30' }, { kind: 'text', text: 'Historia' }],
    });
    expect(sanitizeProjects(JSON.parse(JSON.stringify([p])))).toEqual([p]);
  });

  it('släpper skräp och det som saknar namn, klasser eller veckor', () => {
    expect(sanitizeProjects(null)).toEqual([]);
    expect(sanitizeProjects({ projects: [] })).toEqual([]);
    expect(sanitizeProjects([
      3,
      { ...project(), id: '' },
      { ...project(), name: '   ' },
      { ...project(), classes: ['', '+'] },
      { ...project(), first: '2026-45' },
    ])).toEqual([]);
  });

  it('släpper dubbletter av id och kortar namn', () => {
    const out = sanitizeProjects([project({ name: `  ${'x'.repeat(60)} ` }), project({ name: 'Annan' })]);
    expect(out).toHaveLength(1);
    expect(out[0].name).toBe('x'.repeat(40));
  });

  it('byter veckorna när de står i fel ordning', () => {
    const [p] = sanitizeProjects([project({ first: 'w2026-49', last: 'w2026-45' })]);
    expect([p.first, p.last]).toEqual(['w2026-45', 'w2026-49']);
  });

  it('städar klasser, regler, pass och indelningar', () => {
    const [p] = sanitizeProjects([{
      ...project(),
      classes: ['Rosa', 'Rosa', 'Ol#iv', 3],
      together: 'ja',
      rules: [
        { kind: 'time', day: 'Lördag', start: '08:30' },
        { kind: 'time', day: 'Måndag', start: '8:30' },
        { kind: 'text', text: '   ' },
        { kind: 'text', text: ' * * ' },
        { kind: 'okänd' },
        { kind: 'text', text: `  ${'a'.repeat(50)}` },
      ],
      added: { '2026-11-02|Måndag|B': ['Rosa', ''], '2026-11-02|Måndag|dag': ['Rosa'], trasig: ['Rosa'], '2026-11-03|Tisdag|C': [] },
      removed: 'nej',
      templates: { 'Rosa+Oliv': 't1', '': 't2', Grund: 3 },
    }]);
    expect(p.classes).toEqual(['Rosa', 'Ol iv']);
    expect(p.together).toBe(false);
    expect(p.rules).toEqual([{ kind: 'text', text: 'a'.repeat(40) }]);
    expect(p.added).toEqual({ '2026-11-02|Måndag|B': ['Rosa'] });
    expect(p.removed).toEqual({});
    expect(p.templates).toEqual({ 'Oliv+Rosa': 't1' });
  });

  it('har gränser för projekt, regler och pass', () => {
    const many = Array.from({ length: MAX_PROJECTS + 5 }, (_, i) => project({ id: `p${i}` }));
    expect(sanitizeProjects(many)).toHaveLength(MAX_PROJECTS);
    const rules = Array.from({ length: MAX_PROJECT_RULES + 3 }, () => ({ kind: 'text', text: 'x' }));
    const added = Object.fromEntries(Array.from({ length: MAX_PROJECT_KEYS + 10 }, (_, i) =>
      [`2026-11-${String(1 + (i % 28)).padStart(2, '0')}|Måndag|${i}`, ['Rosa']]));
    const [p] = sanitizeProjects([{ ...project(), rules, added }]);
    expect(p.rules).toHaveLength(MAX_PROJECT_RULES);
    expect(Object.keys(p.added)).toHaveLength(MAX_PROJECT_KEYS);
  });
});

describe('ändringar', () => {
  it('känner igen passnycklar, men inte hela dagen', () => {
    expect(isProjectPassKey('2026-11-02|Måndag|B')).toBe(true);
    expect(isProjectPassKey('2026-11-02|Måndag|dag')).toBe(false);
    expect(isProjectPassKey('2026-11-02|Måndag|B|8.30')).toBe(false);
  });

  it('skriver klasserna som groupsKey gör', () => {
    expect(templatesKey(['Rosa', 'Grund', 'Oliv'])).toBe('Grund+Oliv+Rosa');
  });

  it('byter namn på en klass överallt i projektet', () => {
    const p = project({
      classes: ['Rosa', 'Grund'],
      added: { '2026-11-02|Måndag|B': ['Rosa', 'Grund'] },
      removed: { '2026-11-09|Måndag|B': ['Rosa'] },
      templates: { 'Grund+Rosa': 't1', Rosa: 't2' },
    });
    const [r] = renameProjectsClass([p], 'Rosa', 'Aaa');
    expect(r.classes).toEqual(['Aaa', 'Grund']);
    expect(r.added).toEqual({ '2026-11-02|Måndag|B': ['Aaa', 'Grund'] });
    expect(r.removed).toEqual({ '2026-11-09|Måndag|B': ['Aaa'] });
    expect(r.templates).toEqual({ 'Aaa+Grund': 't1', Aaa: 't2' });
    // En tabell utan klass kan inte vara med i ett projekt.
    expect(renameProjectsClass([p], '', 'Oliv')).toEqual([p]);
  });

  it('tar bort gallrade pass men behåller projektet', () => {
    const p = project({ added: { '2025-10-27|Måndag|B': ['Rosa'], '2026-11-02|Måndag|B': ['Rosa'] } });
    const [r] = pruneProjects([p], k => k.startsWith('2025'));
    expect(r.added).toEqual({ '2026-11-02|Måndag|B': ['Rosa'] });
    expect(r.rules).toEqual(p.rules);
    // Inget att ta bort: samma objekt.
    expect(pruneProjects([r], k => k.startsWith('2025'))[0]).toBe(r);
  });

  it('ordnar projekten efter start', () => {
    const a = project({ id: 'a', first: 'w2026-47' });
    const b = project({ id: 'b', first: 'w2026-45', updatedAt: '2026-11-02' });
    const c = project({ id: 'c', first: 'w2026-45', updatedAt: '2026-11-01' });
    expect(projectOrder([a, b, c]).map(p => p.id)).toEqual(['c', 'b', 'a']);
  });
});

describe('listan', () => {
  const now = new Date(2026, 10, 16);

  it('ett nytt projekt utan ark utan klass', () => {
    const p = emptyProject('n', ['Rosa', ''], 'w2026-47', now);
    expect(p).toMatchObject({ classes: ['Rosa'], first: 'w2026-47', last: 'w2026-47', together: true, rules: [] });
  });

  it('lägger till, ersätter och tar bort', () => {
    const a = project({ id: 'a' });
    let list = upsertProject([], a);
    list = upsertProject(list, { ...a, name: 'Nytt' });
    expect(list.map(p => p.name)).toEqual(['Nytt']);
    expect(removeProject(list, 'a')).toEqual([]);
  });

  it('pågår, kommande och avslutat', () => {
    const p = project({ first: 'w2026-45', last: 'w2026-49' });
    expect(projectStatus(p, 'w2026-44')).toBe('upcoming');
    expect(projectStatus(p, 'w2026-45')).toBe('ongoing');
    expect(projectStatus(p, 'w2026-49')).toBe('ongoing');
    expect(projectStatus(p, 'w2026-50')).toBe('ended');
  });

  it('en kopia har samma inställningar men inga klickade eller borttagna pass', () => {
    const p = project({ added: { '2026-11-02|Måndag|B': ['Rosa'] }, removed: { '2026-11-09|Måndag|B': ['Rosa'] } });
    const c = copyProject(p, 'ny', now);
    expect(c).toMatchObject({ id: 'ny', name: 'Dockteater (kopia)', rules: p.rules, classes: p.classes, added: {}, removed: {} });
  });

  it('det öppnade projektet är ett id eller tomt', () => {
    expect(sanitizeOpenProject('p1')).toBe('p1');
    expect(sanitizeOpenProject(3)).toBe('');
  });
});

describe('indelningarna', () => {
  it('ihop: en för alla klasser, också när en klass saknar passet', () => {
    const p = project({ together: true, classes: ['Rosa', 'Oliv'], templates: { 'Oliv+Rosa': 't' } });
    expect(projectTemplateId(p, ['Rosa'])).toBe('t');
    expect(projectTemplateId({ ...p, together: false }, ['Rosa'])).toBeUndefined();
  });

  it('städas efter klasserna och ihop eller var för sig', () => {
    const apart = project({ together: false, classes: ['Rosa'], templates: { Rosa: 'r', Oliv: 'o' } });
    expect(normalizeProjectTemplates(apart)).toEqual({ Rosa: 'r' });
    // Byte till ihop: den första indelningen gäller alla klasser.
    expect(normalizeProjectTemplates({ ...apart, together: true, classes: ['Rosa', 'Grund'] })).toEqual({ 'Grund+Rosa': 'r' });
    expect(normalizeProjectTemplates({ ...apart, templates: {} })).toEqual({});
  });
});
