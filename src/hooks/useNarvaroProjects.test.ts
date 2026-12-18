// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { CLASSES, sheets, week } from '@/utils/__fixtures__/narvaroSchedule';
import { combineSheets, dayColumns, sessionKey } from '@/utils/narvaro';
import { weekMonday } from '@/utils/narvaroDocs';
import { OPEN_PROJECT_KEY, Project } from '@/utils/narvaroProjects';
import { NarvaroProjectsInput, useNarvaroProjects } from '@/hooks/useNarvaroProjects';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** En minimal renderHook. Repot har inget testbibliotek för React. */
const renderHook = (initial: NarvaroProjectsInput) => {
  const result: { current: ReturnType<typeof useNarvaroProjects> } = { current: undefined as never };
  let props = initial;
  const Probe = () => {
    result.current = useNarvaroProjects(props);
    return null;
  };
  const root = createRoot(document.createElement('div'));
  act(() => { root.render(React.createElement(Probe)); });
  return {
    result,
    rerender(next: Partial<NarvaroProjectsInput>) {
      props = { ...props, ...next };
      act(() => { root.render(React.createElement(Probe)); });
    },
    unmount() { act(() => root.unmount()); },
  };
};

const WEEK = 'w2026-47';
const project: Project = {
  id: 'hist', name: 'Historia', classes: ['Oliv', 'Rosa'], together: false, first: 'w2026-45', last: 'w2026-49',
  rules: [{ kind: 'time', day: 'Måndag', start: '08:30' }], added: {}, removed: {}, templates: {}, updatedAt: '',
};
const input = (over: Partial<NarvaroProjectsInput> = {}): NarvaroProjectsInput => ({
  projects: [project], isExample: false, week: WEEK, sheets: sheets(), allClasses: CLASSES, classNames: CLASSES,
  weekEntries: week(), chosen: ['Grund'], ...over,
});
const table = combineSheets(sheets(), ['Oliv']);
const mondayB = sessionKey(table, 'Måndag', dayColumns(table, 'Måndag')[0].id, weekMonday(WEEK)!);

afterEach(() => window.localStorage.clear());

describe('useNarvaroProjects', () => {
  it('utan öppnat projekt: sidans klassval och Mina pass', () => {
    const { result, unmount } = renderHook(input());
    expect(result.current.open).toBeNull();
    expect(result.current.mapChosen).toEqual(['Grund']);
    expect(result.current.mapFilter('mine')).toBe('mine');
    expect(result.current.projectsAt(mondayB, ['Rosa'])).toEqual(['hist']);
    expect(result.current.names).toEqual({ hist: 'Historia' });
    unmount();
  });

  it('ett öppnat projekt styr kartans klasser och filter och minns per enhet', () => {
    const { result, unmount } = renderHook(input());
    act(() => result.current.openProject('hist'));
    expect(result.current.open?.id).toBe('hist');
    expect(result.current.mapChosen).toEqual(['Oliv', 'Rosa']);
    expect(result.current.mapFilter('mine')).toEqual({ project: 'hist' });
    expect(JSON.parse(window.localStorage.getItem(OPEN_PROJECT_KEY)!)).toBe('hist');
    act(() => result.current.closeProject());
    expect(result.current.open).toBeNull();
    unmount();
  });

  it('ett borttaget projekt och exemplet ger inget öppnat projekt', () => {
    const { result, rerender, unmount } = renderHook(input());
    act(() => result.current.openProject('hist'));
    rerender({ isExample: true });
    expect(result.current.open).toBeNull();
    rerender({ isExample: false, projects: [] });
    expect(result.current.open).toBeNull();
    unmount();
  });

  it('klassfiltret: alla projektets klasser när projektet öppnas, minst en, och kartan följer det', () => {
    const { result, unmount } = renderHook(input({ projects: [{ ...project, together: true }] }));
    act(() => result.current.openProject('hist'));
    expect(result.current.filter).toEqual(['Oliv', 'Rosa']);
    act(() => { result.current.toggleFilter('Rosa'); });
    expect(result.current.filter).toEqual(['Oliv']);
    expect(result.current.mapChosen).toEqual(['Oliv']);
    act(() => { result.current.toggleFilter('Oliv'); });
    expect(result.current.filter).toEqual(['Oliv']);
    // Ihop: passet visas bara för filtrets klasser.
    expect(result.current.pick(mondayB, ['Oliv'], () => 'other')?.classes).toEqual(['Oliv']);
    // Öppnas projektet igen börjar filtret om.
    act(() => result.current.openProject('hist'));
    expect(result.current.filter).toEqual(['Oliv', 'Rosa']);
    unmount();
  });

  it('väljer projektets klass när ett projektpass öppnas', () => {
    const { result, unmount } = renderHook(input());
    const got = result.current.pick(mondayB, ['Oliv', 'Rosa'], k => (k === 'Rosa' ? 'mine' : 'other'));
    expect(got?.project.id).toBe('hist');
    expect(got?.classes).toEqual(['Rosa']);
    unmount();
  });
});
