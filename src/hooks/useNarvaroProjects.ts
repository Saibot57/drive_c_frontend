'use client';

import { useCallback, useMemo } from 'react';
import type { ScheduledEntry } from '@/types/schedule';
import { usePersistentState } from '@/hooks/usePersistentState';
import type { Sheets } from '@/utils/narvaroDocs';
import type { MineFilter, Owner } from '@/utils/narvaroMine';
import { OPEN_PROJECT_KEY, Project, sanitizeOpenProject } from '@/utils/narvaroProjects';
import { ProjectIndex, pickProjectPass, projectIndex, projectsAt as projectsAtIndex } from '@/utils/narvaroProjectPasses';

/**
 * Projekten i Närvarorutor för sidan: uppslaget för den visade veckan och
 * det öppnade projektet, som kartan och mobilen visar. Logiken finns i
 * `utils/narvaroProjects.ts` och `utils/narvaroProjectPasses.ts`; se
 * docs/plans/narvaro-projekt.md, avsnitt 15 och 18.
 */
export type NarvaroProjectsInput = {
  projects: readonly Project[];
  /** Exemplet visas: inga projekt. */
  isExample: boolean;
  week: string;
  sheets: Sheets;
  allClasses: readonly string[];
  classNames: string[];
  /** Den visade veckans schemapass, eller null. */
  weekEntries: ScheduledEntry[] | null;
  /** Sidans klassval. */
  chosen: readonly string[];
};

const NO_PROJECT = '';

export function useNarvaroProjects(input: NarvaroProjectsInput) {
  const { projects, isExample, week, sheets, allClasses, classNames, weekEntries, chosen } = input;
  const [openId, setOpenId] = usePersistentState(OPEN_PROJECT_KEY, sanitizeOpenProject, NO_PROJECT);
  // Ett projekt som tagits bort (eller exemplet) ger inget öppnat projekt.
  const open = (!isExample && projects.find(p => p.id === openId)) || null;

  const classKey = classNames.join('+');
  const index: ProjectIndex = useMemo(
    () => projectIndex(isExample ? [] : projects, [{ week, sheets, classNames, weekEntries }]),
    [isExample, projects, week, sheets, classKey, weekEntries], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const names = useMemo(() => Object.fromEntries(projects.map(p => [p.id, p.name])), [projects]);
  const projectsAt = useCallback((key: string, classes: readonly string[]) => projectsAtIndex(index, key, classes), [index]);

  /** Med öppnat projekt räknas kartan på projektets klasser, oavsett sidans val. */
  const mapChosen: string[] = open ? allClasses.filter(k => open.classes.includes(k)) : [...chosen];
  const mapFilter = (mine: MineFilter): MineFilter | { project: string } => (open ? { project: open.id } : mine);

  /** Projektet och klasserna när användaren väljer passet, eller null. */
  const pick = (key: string, shown: readonly string[], ownerOfClass: (klass: string) => Owner) =>
    pickProjectPass({ index, projects, key, openId: open?.id ?? NO_PROJECT, shown, chosen, ownerOfClass });

  return {
    index,
    open,
    openProject: (id: string) => setOpenId(id),
    closeProject: () => setOpenId(NO_PROJECT),
    names,
    projectsAt,
    mapChosen,
    mapFilter,
    pick,
  };
}
