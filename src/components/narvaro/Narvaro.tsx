'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Check, ChevronLeft, ChevronRight, ClipboardPaste, Copy, Download, Hourglass, Layers, Loader2, Lock, PenLine, Shuffle, Smartphone, Trash2, Users, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { FeatureNavigation } from '@/components/FeatureNavigation';
import { NarvaroGroups } from '@/components/narvaro/NarvaroGroups';
import { NarvaroNoteDialog } from '@/components/narvaro/NarvaroNoteDialog';
import { STAMP_BG, StampTag } from '@/components/narvaro/stampStyle';
import { NarvaroLock } from '@/components/narvaro/NarvaroLock';
import { NarvaroMobile, NarvaroMobileHeader } from '@/components/narvaro/NarvaroMobile';
import { MobileGroupChoices } from '@/components/narvaro/NarvaroMobileGroups';
import { NarvaroTemplateAsk, NarvaroTemplateBar, NarvaroTemplateMenu, type TemplateAsk } from '@/components/narvaro/NarvaroTemplateMenu';
import { NarvaroTemplates } from '@/components/narvaro/NarvaroTemplates';
import { NarvaroScheduleLine } from '@/components/narvaro/NarvaroScheduleLine';
import { NarvaroWeekMap } from '@/components/narvaro/NarvaroWeekMap';
import { NarvaroOwnerButton } from '@/components/narvaro/NarvaroOwnerButton';
import { NarvaroProjectButton } from '@/components/narvaro/NarvaroProjectButton';
import { NarvaroProjects } from '@/components/narvaro/NarvaroProjects';
import { NarvaroProjectFollow } from '@/components/narvaro/NarvaroProjectFollow';
import { useNarvaroProjects } from '@/hooks/useNarvaroProjects';
import { ChipRow, NarvaroPassChips } from '@/components/narvaro/NarvaroPassChips';
import { chip } from '@/components/narvaro/chip';
import { ClassPicker } from '@/components/narvaro/NarvaroClassPicker';
import { NarvaroExportDialog } from '@/components/narvaro/NarvaroExportDialog';
import { NarvaroSheetsDialog, PasteMessage } from '@/components/narvaro/NarvaroSheetsDialog';
import { useAuth } from '@/contexts/AuthContext';
import { NarvaroSaveStatus, useNarvaroSync } from '@/hooks/useNarvaroSync';
import { useNarvaroSchedule, useNarvaroScheduleName } from '@/hooks/useNarvaroSchedule';
import { cn } from '@/lib/utils';
import { isEditableElement } from '@/utils/dom';
import {
  AttendanceTable,
  CUSTOM_STAMP_COLORS,
  ClassSuggestion,
  MAX_PASS_NAME_LENGTH,
  classesOnDay,
  combineSheets,
  groupsKey,
  isConfident,
  suggestClass,
  GroupBy,
  GroupsStore,
  MAX_STORED_GROUP_SESSIONS,
  NotesStore,
  PassChoice,
  PassNames,
  PersonNote,
  SessionNotes,
  Stamp,
  dayColumns,
  defaultDay,
  defaultPass,
  emptySession,
  groupCount,
  groupView,
  groupsText,
  splitName,
  historyKeys,
  isoWeek,
  movePassGroup,
  addPassGroup,
  removePassGroup,
  PassGroups,
  namePass,
  noteEntries,
  parsePasted,
  passNameFor,
  pastePreview,
  randomGroups,
  roster,
  selectionForDay,
  sessionKey,
  sessionLabel,
  sessionChoice,
  sessionText,
  setPersonNote,
  toggleClassOnDay,
  toggleStamp,
  trimSessions,
  isProjectGroups,
} from '@/utils/narvaro';
import { WeekInput, effectiveGroups, setProjectPasses } from '@/utils/narvaroProjectPasses';
import { Project, projectStatus, removeProject, upsertProject } from '@/utils/narvaroProjects';
import {
  GroupTemplate,
  applyTemplate,
  newTemplateId,
  removeTemplate,
  renameTemplate,
  sortTemplates,
  templateFromPass,
  templateTargetClasses,
  updateTemplateFromPass,
  upsertTemplate,
} from '@/utils/narvaroTemplates';
import { GRUPPER_KEY, PROJEKT_KEY, groupByWeek, isoWeekKey, knownClasses, latestSheets, removeSheet, renameClass, setSheet, weekHeading, weekMonday, weekOfSession } from '@/utils/narvaroDocs';
import { usePersistentState } from '@/hooks/usePersistentState';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useWakeLock } from '@/hooks/useWakeLock';
import {
  MobilePref,
  MobileView,
  isMobileMode,
  groupsOptions,
  pickActiveStamp,
  sanitizeMobilePref,
  sanitizeStampId,
  setStamp as setStampOn,
} from '@/utils/narvaroMobile';
import { exampleTable } from '@/utils/narvaroExample';
import { PurgeTier, dismissWeek, purgeBadge, purgeInfo, purgeWhen, sanitizeDismissed, weeksNearPurge } from '@/utils/narvaroRetention';
import { entriesForChoice, entriesForClasses, myClassesNow, sortForDisplay } from '@/utils/narvaroSchedule';
import { collectTeacherNames } from '@/utils/scheduleStats';
import { WeekMapMode, adjacentPass, isCellSelected, mapWeeks, sanitizeWeekMapMode, startCell, visibleCells, weekMapDays } from '@/utils/narvaroWeekMap';
import {
  MINE_FILTER_KEY,
  MineFilter,
  Owner,
  defaultMyPass,
  noteOwner,
  overrideFor,
  ownerForChoice,
  passOwner,
  sanitizeMineFilter,
  toggleOwner,
} from '@/utils/narvaroMine';
import type { ScheduledEntry } from '@/types/schedule';
import '@/styles/schedule-theme.css';

/**
 * Närvarorutor: närvaron från Google-arket som namnrutor, för anteckningar
 * under passet och för att dela in de närvarande i grupper.
 *
 * Arket tillhör skolan och går inte att läsa härifrån, så tabellen klistras
 * in. Allt krypteras i webbläsaren med användarens lösenfras innan det
 * sparas på servern (useNarvaroSync), och inga elevnamn finns i koden.
 *
 * Varje klass har ett eget ark, som klistras in för sig och känns igen på
 * namnen nästa gång. Klasserna kan visas var för sig eller tillsammans.
 * Noteringar hör till eleven och passet; grupper till passet och till vilka
 * klasser som visas.
 *
 * Sidan är olistad: den nås med n-n-n (se FeatureNavigation).
 */

const SAVE_LABEL: Record<NarvaroSaveStatus, string> = {
  saved: 'Sparat',
  pending: 'Sparar snart',
  saving: 'Sparar…',
  error: 'Kunde inte spara. Försöker igen.',
  conflict: 'Ändrat på en annan enhet',
};

type Mode = 'notes' | 'groups';
type PendingPaste = { table: AttendanceTable; suggestion: ClassSuggestion | null };

/** Vilka klasser som visas, per enhet. Klassernas namn är inga personuppgifter. */
const VIEW_KEY = 'narvaro.view.v1';
const NO_CLASSES: string[] = [];
const sanitizeView = (raw: unknown): string[] =>
  Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : [];
const classLabel = (klass: string) => klass || 'Utan klass';
const weekNumber = (weekKey: string) => weekKey.slice(-2).replace(/^0/, '');

/** Mobilläget per enhet: eget val, annars skärmens bredd. */
const MOBILE_KEY = 'narvaro.mobile.v1';
const MOBILE_AUTO: MobilePref = 'auto';
/** Senast valda stämpeln i mobilläget (ett id, ingen personuppgift). */
const MOBILE_STAMP_KEY = 'narvaro.stamp.v1';
/** Veckor vars påminnelse om gallring är avfärdad, per enhet (bara veckonycklar). */
const DISMISSED_KEY = 'narvaro.retentionDismissed.v1';
const NO_WEEKS: string[] = [];
const NO_ENTRIES: ScheduledEntry[] = [];
const TIER_BG: Record<PurgeTier, string> = { 14: 'bg-ui-mark-grey', 7: 'bg-ui-mark-yellow', 1: 'bg-ui-mark-pink' };

/** Veckokartan hel eller bara den valda dagen, per enhet. */
const WEEK_MAP_KEY = 'narvaro.weekMap.v1';
const WEEK_MAP_DEFAULT: WeekMapMode = 'week';
const EXAMPLE_CLASS = ['exempel'];
const MINE_DEFAULT: MineFilter = 'mine';

export default function Narvaro() {
  const [now] = useState(() => new Date());
  const example = useMemo(exampleTable, []);
  const [day, setDay] = useState(() => defaultDay(example, now));
  const [pass, setPass] = useState<PassChoice>(() => defaultPass(example, defaultDay(example, now), now));

  const { user } = useAuth();
  const sync = useNarvaroSync(user?.id ?? null, now);
  const { update } = sync;
  const weekKey = isoWeekKey(now);
  // Veckan som visas. En tidigare vecka väljs i kartan och går att redigera;
  // datumen räknas då från dess måndag (`viewNow`) i stället för från i dag.
  const [viewWeek, setViewWeek] = useState(weekKey);
  const isCurrentWeek = viewWeek === weekKey;
  const viewNow = useMemo(() => (isCurrentWeek ? now : weekMonday(viewWeek) ?? now), [isCurrentWeek, viewWeek, now]);

  // Varje klass senaste tabell fram till veckan, och de valda klasserna som en tabell.
  const latest = useMemo(() => latestSheets(sync.data.tables, viewWeek), [sync.data.tables, viewWeek]);
  const currentLatest = useMemo(() => latestSheets(sync.data.tables, weekKey), [sync.data.tables, weekKey]);
  const classNames = Object.keys(latest).filter(Boolean).sort((a, b) => a.localeCompare(b, 'sv'));
  const unnamed = latest[''] ?? null;
  const allClasses = unnamed ? [...classNames, ''] : classNames;
  const [chosen, setChosen] = usePersistentState(VIEW_KEY, sanitizeView, NO_CLASSES);
  // Sätts när användaren själv väljer klass, dag eller pass. Då väljer schemat ingen klass.
  const userPicked = useRef(false);
  const sheets = useMemo(
    () => Object.fromEntries(Object.entries(latest).map(([k, ref]) => [k, ref.table])),
    [latest],
  );
  // Alla klassers dagar, så att en dag finns kvar att välja även när de valda inte har den.
  const allKey = allClasses.join('+');
  const allDays = useMemo(() => combineSheets(sheets, allClasses).days, [sheets, allKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // En klass utan pass den dagen visas inte; i klassernas ordning, oavsett i vilken ordning de valdes.
  const onDay = classesOnDay(sheets, allClasses, day);
  const shownClasses = onDay.length ? onDay : allClasses;
  const selected = selectionForDay(sheets, allClasses, chosen, day);
  const selectedKey = selected.join('+');
  const savedTable = useMemo(() => {
    if (!selected.length) return null;
    return combineSheets(sheets, selected);
    // selectedKey står för `selected`, som är en ny lista varje rendering.
  }, [sheets, selectedKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const stamps = sync.data.stamps;
  const savedNotes = sync.data.notes;
  const savedGroups = sync.data.groups;
  const savedPassNames = sync.data.passNames;
  const passOwners = sync.data.passOwners;
  const setStamps = (next: Stamp[]) => update(d => ({ ...d, stamps: next }));
  const setSavedNotes = (next: NotesStore) => update(d => ({ ...d, notes: next }));
  const setSavedGroups = (next: GroupsStore) => update(d => ({ ...d, groups: next }));
  const toggleClass = (klass: string) => {
    const next = toggleClassOnDay(selected, chosen, onDay, klass);
    userPicked.current = true;
    if (next) setChosen(next);
  };

  // Exemplet har egna anteckningar och grupper i minnet, så att det inte
  // blandas med de riktiga.
  const [showExample, setShowExample] = useState(false);
  const [exNotes, setExNotes] = useState<NotesStore>({});
  const [exGroups, setExGroups] = useState<GroupsStore>({});
  const [exPassNames, setExPassNames] = useState<PassNames>({});
  const isExample = !savedTable || showExample;
  const table = isExample ? example : savedTable;
  // Dagarna att välja bland, och tabellen en annan dag (de klasser som visas den dagen).
  const days = isExample ? table.days : allDays;
  const tableForDay = (d: string) => (isExample ? example : combineSheets(sheets, selectionForDay(sheets, allClasses, chosen, d)));
  const notes = isExample ? exNotes : savedNotes;
  const groups = isExample ? exGroups : savedGroups;
  const passNames = isExample ? exPassNames : savedPassNames;
  const setNotes = isExample ? setExNotes : setSavedNotes;
  const setGroups = isExample ? setExGroups : setSavedGroups;

  // Veckans schema ur schemaplaneraren (bara läsning). Exemplet får inget.
  const schedule = useNarvaroSchedule(sync.phase === 'ready' && !isExample, weekKey);
  const thisWeek = schedule.weeks[weekKey];
  const shownSchedule = schedule.weeks[viewWeek];
  const weekEntries = thisWeek?.entries ?? NO_ENTRIES;
  const { ensureWeek } = schedule;
  useEffect(() => { ensureWeek(viewWeek); }, [viewWeek, ensureWeek]);
  // Projekten: vilka pass i den visade veckan som hör till ett projekt, och
  // det öppnade projektet (docs/plans/narvaro-projekt.md).
  const projects = sync.data.projects;
  const shownWeekInput: WeekInput = { week: viewWeek, sheets, classNames, weekEntries: shownSchedule?.entries ?? null };
  const proj = useNarvaroProjects({ ...shownWeekInput, projects, isExample, allClasses, chosen });
  const projIndex = proj.index;
  const teacherNames = useMemo(() => collectTeacherNames(weekEntries), [weekEntries]);
  const scheduleName = useNarvaroScheduleName(user?.username, teacherNames);
  // Vems ett pass är: schemat för den visade veckan och användarens rättelser.
  const ownerFn = (tbl: AttendanceTable, d: string, classes: string[], entries: ScheduledEntry[] | null = shownSchedule?.entries ?? null) =>
    (p: PassChoice): Owner => passOwner(
      ownerForChoice({ table: tbl, day: d, pass: p, weekEntries: entries, classNames, selected: classes, myName: scheduleName.name }),
      overrideFor(passOwners, sessionKey(tbl, d, p, viewNow), classes),
    );
  // Första gången veckans schema finns: välj klassen användaren har nu, om
  // hen inte redan valt något själv. Skriver över det sparade klassvalet.
  const preselected = useRef(false);
  useEffect(() => {
    if (preselected.current || !thisWeek || isExample || !isCurrentWeek) return;
    preselected.current = true;
    if (userPicked.current) return;
    const mine = myClassesNow(combineSheets(sheets, allClasses), thisWeek.entries, classNames, scheduleName.name, now);
    if (mine.length) setChosen(mine);
    // Och ditt pass som pågår, annars ditt nästa i dag.
    const classes = selectionForDay(sheets, allClasses, mine.length ? mine : chosen, day);
    const tbl = combineSheets(sheets, classes);
    setPass(defaultMyPass(tbl, day, now, ownerFn(tbl, day, classes, thisWeek.entries)));
  }, [thisWeek]); // eslint-disable-line react-hooks/exhaustive-deps
  // Veckokartan överst. Den ersätter Dag och Pass på datorn.
  const [mapMode, setMapMode] = usePersistentState(WEEK_MAP_KEY, sanitizeWeekMapMode, WEEK_MAP_DEFAULT);
  const mapDays = weekMapDays(isExample
    ? { sheets: { exempel: example }, allClasses: EXAMPLE_CLASS, chosen: EXAMPLE_CLASS, classNames: [], weekEntries: null, myName: '', notes, weekKey, now }
    : {
      sheets, allClasses, chosen: proj.mapChosen, classNames, weekEntries: shownSchedule?.entries ?? null, myName: scheduleName.name,
      notes, weekKey: viewWeek, now, passOwners, projectsAt: proj.projectsAt,
    });
  // Mina pass: andras pass döljs i kartan och i mobilens passval.
  const [mineFilter, setMineFilter] = usePersistentState(MINE_FILTER_KEY, sanitizeMineFilter, MINE_DEFAULT);
  const visibleMap = visibleCells(mapDays, isExample ? 'all' : proj.mapFilter(mineFilter), { day, pass });
  // Med öppnat projekt: projektets rutor, utan undantaget för det valda passet.
  const projectCells = proj.open && !isExample ? visibleCells(mapDays, { project: proj.open.id }).days : null;
  // Veckoraden: veckor med ark eller noteringar, men bara de som har ett ark att visa.
  // Pricken räknar inte noteringar i andras pass, när veckans schema är inläst.
  const myName = scheduleName.name;
  const shownWeeks = useMemo(() => {
    const sheetsOf = new Map<string, Record<string, AttendanceTable>>();
    const isOthers = (k: string) => {
      const w = weekOfSession(k);
      const entries = w ? schedule.weeks[w]?.entries : undefined;
      if (!w || !entries) return false;
      if (!sheetsOf.has(w)) {
        sheetsOf.set(w, Object.fromEntries(Object.entries(latestSheets(sync.data.tables, w)).map(([c, ref]) => [c, ref.table])));
      }
      const names = Object.keys(sheetsOf.get(w)!).filter(Boolean);
      return noteOwner({ key: k, notes: savedNotes, sheets: sheetsOf.get(w)!, weekEntries: entries, classNames: names, myName, passOwners }) === 'other';
    };
    return mapWeeks(sync.data.tables, savedNotes, weekKey, isOthers)
      .filter(w => Object.keys(latestSheets(sync.data.tables, w.week)).length > 0)
      .map(w => {
        const purge = purgeInfo(w.week, now);
        return purge ? { ...w, tone: TIER_BG[purge.tier], hint: `Gallras: ${purgeBadge(purge.daysLeft).toLowerCase()}` } : w;
      });
  }, [sync.data.tables, savedNotes, weekKey, schedule.weeks, myName, passOwners, now]);
  const showWeek = (week: string) => {
    userPicked.current = true;
    setViewWeek(week);
  };
  // Med öppnat projekt visar veckoraden bara projektets veckor.
  const rowWeeks = proj.open ? shownWeeks.filter(w => w.week >= proj.open!.first && w.week <= proj.open!.last) : shownWeeks;
  const stepWeek = (step: -1 | 1) => {
    const at = rowWeeks.findIndex(w => w.week === viewWeek);
    const next = at < 0 ? rowWeeks[step > 0 ? 0 : rowWeeks.length - 1] : rowWeeks[at + step];
    if (next) showWeek(next.week);
  };
  const pickPass = (d: string, p: PassChoice) => {
    userPicked.current = true;
    setDay(d);
    setPass(p);
    if (isExample || p === 'day') return;
    // Ett projektpass: projektets klasser och läget Grupper (docs/plans/narvaro-projekt.md, 15.4).
    const shownHere = selectionForDay(sheets, allClasses, proj.mapChosen, d);
    const hit = proj.pick(
      sessionKey(combineSheets(sheets, shownHere), d, p, viewNow),
      shownHere,
      k => ownerFn(combineSheets(sheets, [k]), d, [k])(p),
    );
    if (!hit) return;
    setChosen(hit.classes);
    setMode('groups');
    setMobileView('groups');
    setManageOpen(false);
    setProjectsOpen(false);
  };
  /**
   * Klasschippen med öppnat projekt: filtret i projektet. Visas ett projektpass
   * byter passet till filtrets klasser direkt, också när klasserna är ihop.
   */
  const toggleProjectClass = (k: string) => {
    if (!proj.open) return;
    const next = proj.toggleFilter(k);
    userPicked.current = true;
    if (pass === 'day') return;
    const shownHere = selectionForDay(sheets, allClasses, next, day);
    const hit = proj.pick(
      sessionKey(combineSheets(sheets, shownHere), day, pass, viewNow),
      shownHere,
      c => ownerFn(combineSheets(sheets, [c]), day, [c])(pass),
      next,
    );
    if (hit) setChosen(hit.classes);
  };
  /** Öppnar projektet i kartan: dess klasser, och den här veckan om den ligger i perioden. */
  const openProjectNow = (id: string) => {
    const p = projects.find(x => x.id === id);
    if (!p) return;
    proj.openProject(id);
    setProjectsOpen(false);
    userPicked.current = true;
    const classes = allClasses.filter(k => p.classes.includes(k));
    if (classes.length) setChosen(classes);
    const inside = (w: string) => w >= p.first && w <= p.last;
    const target = inside(weekKey) ? weekKey : shownWeeks.map(w => w.week).find(inside);
    if (target) setViewWeek(target);
  };
  /** Ark och schema för en vecka, för att räkna fram projektens pass. */
  const weekInputFor = (week: string): WeekInput => {
    if (week === viewWeek) return shownWeekInput;
    const weekSheets = Object.fromEntries(Object.entries(latestSheets(sync.data.tables, week)).map(([k, ref]) => [k, ref.table]));
    return { week, sheets: weekSheets, classNames: Object.keys(weekSheets).filter(Boolean), weekEntries: schedule.weeks[week]?.entries ?? null };
  };
  const pickDay = (d: string) => pickPass(d, defaultPass(tableForDay(d), d, viewNow));
  const stepPass = (step: -1 | 1) => {
    const next = adjacentPass(visibleMap.days, day, pass, step);
    if (next) pickPass(next.day, next.pass);
  };

  const [klass, setKlass] = useState('all');
  const [mode, setMode] = useState<Mode>('notes');
  const [stamp, setStamp] = useState<'note' | string>('note');
  const [newStamp, setNewStamp] = useState('');
  const [excluded, setExcluded] = useState<Record<string, string[]>>({});
  const [groupBy, setGroupBy] = useState<GroupBy>('count');
  const [groupN, setGroupN] = useState(4);
  const [spread, setSpread] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  // Veckans ark: en dialog, eller ett kort på sidan innan något ark finns.
  const [pasteOpen, setPasteOpen] = useState(false);
  const sheetsInline = Object.keys(currentLatest).length === 0;
  const [pending, setPending] = useState<PendingPaste | null>(null);
  const [newClass, setNewClass] = useState('');
  const [justSaved, setJustSaved] = useState<string | null>(null);
  const [nameUnnamed, setNameUnnamed] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [pasteMsg, setPasteMsg] = useState<PasteMessage>(null);
  const [pasteRaw, setPasteRaw] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [copyFallback, setCopyFallback] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  // Sökningen exportdialogen öppnas med: tom, eller projektet från projektlistan.
  const [exportQuery, setExportQuery] = useState('');
  const [armedDelete, setArmedDelete] = useState<string | null>(null);
  // Rutan för passets namn: utkastet, eller null när den är stängd.
  const [naming, setNaming] = useState<string | null>(null);

  const [mobilePref, setMobilePref] = usePersistentState(MOBILE_KEY, sanitizeMobilePref, MOBILE_AUTO);
  const smallScreen = useMediaQuery('(max-width: 639px)');
  const mobile = isMobileMode(mobilePref, smallScreen) && sync.phase === 'ready';
  const [mobileStamp, setMobileStamp] = usePersistentState(MOBILE_STAMP_KEY, sanitizeStampId, '');
  const [mobileView, setMobileView] = useState<MobileView>('class');
  const [pickerOpen, setPickerOpen] = useState(false);
  useWakeLock(mobile);

  // Första riktiga tabellen: välj dagens veckodag och passet som pågår.
  // Byts sedan klasser behålls dag och pass, så länge de finns kvar.
  const shownKind = isExample ? 'example' : `real:${viewWeek}`;
  const initialized = useRef<string | null>(null);
  useEffect(() => {
    setKlass(k => (k === 'all' || table.groups.includes(k) ? k : 'all'));
    if (initialized.current !== shownKind) {
      initialized.current = shownKind;
      const d = defaultDay({ days }, viewNow) ?? day;
      setDay(d);
      const t = tableForDay(d);
      setPass(isExample ? defaultPass(t, d, viewNow) : defaultMyPass(t, d, viewNow, ownerFn(t, d, selectionForDay(sheets, allClasses, chosen, d))));
      return;
    }
    const d = days.includes(day) ? day : defaultDay({ days }, viewNow) ?? day;
    if (d !== day) setDay(d);
    const t = tableForDay(d);
    setPass(p => (p === 'day' || dayColumns(t, d).some(c => c.id === p) ? p : defaultPass(t, d, viewNow)));
  }, [table, viewNow, shownKind]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 1600);
    return () => clearTimeout(t);
  }, [toast]);

  // Påminnelser om gallring. "Visa" visar veckan i kartan.
  const [dismissedWeeks, setDismissedWeeks] = usePersistentState(DISMISSED_KEY, sanitizeDismissed, NO_WEEKS);
  // Mobilläget visar alltid den här veckan.
  useEffect(() => { if (mobile) setViewWeek(weekKey); }, [mobile, weekKey]);

  const key = sessionKey(table, day, pass, viewNow);
  // Passets namn hör till passet och klassen; visas flera klasser får alla samma.
  const nameClasses = isExample ? ['exempel'] : selected;
  const label = sessionLabel(table, day, pass, viewNow, passNameFor(passNames, key, nameClasses));
  const sess: SessionNotes = notes[key] ?? emptySession(label);
  const { present, absent } = roster(table, { klass, day, pass, added: sess.added });
  // Grupperna hör till passet och till de klasser som visas tillsammans.
  const gKey = groupsKey(key, nameClasses);
  const excludedHere = useMemo(() => new Set(excluded[gKey] ?? []), [excluded, gKey]);
  const active = present.filter(p => !excludedHere.has(p.name)).map(p => p.name);
  // Passets grupper: de sparade, annars projektets indelning (lånad, sparas först när den ändras).
  const effective = isExample
    ? { pass: groups[gKey] ?? null, borrowed: false, project: undefined }
    : effectiveGroups({ stored: groups[gKey], key, shown: nameClasses, index: projIndex, projects, templates: sync.data.templates, sheets });
  const storedPass = effective.pass ?? undefined;
  const stored = storedPass?.groups;
  const view = stored ? groupView(stored, active) : null;
  // Mobilen: andra pass samma dag som har grupper, när det valda saknar.
  const groupChoices = mobile && !isExample && !stored ? groupsOptions(groups, key, gKey, sheets, passNames, notes) : [];
  const pickGroups = (k: string) => {
    const c = groupChoices.find(x => x.key === k);
    if (!c) return;
    userPicked.current = true;
    setChosen(c.classes);
    setPass(c.pass);
    setMobileView('groups');
  };
  const showSchool = klass === 'all' && table.groups.length > 1;
  const showClassName = !isExample && selected.length > 1;
  // Passen enligt schemat för det valda passet, eller null när veckan saknar schema.
  const scheduleEntries = shownSchedule
    ? sortForDisplay(entriesForClasses(entriesForChoice(table, day, pass, shownSchedule.entries), classNames, selected), scheduleName.name)
    : null;
  const scheduleEmpty = `Inget pass för ${selected.map(classLabel).join(' och ')} enligt schemat`;
  // Vems det valda passet är, och knappen som rättar schemat för tillfället.
  const baseOwner: Owner = isExample ? 'unknown' : ownerForChoice({
    table, day, pass, weekEntries: shownSchedule?.entries ?? null, classNames, selected, myName: scheduleName.name,
  });
  const ownerOverride = isExample ? undefined : overrideFor(passOwners, key, selected);
  const ownerControl = !isExample && (
    <NarvaroOwnerButton
      owner={passOwner(baseOwner, ownerOverride)}
      overridden={ownerOverride !== undefined}
      onToggle={() => update(d => ({ ...d, passOwners: toggleOwner(d.passOwners, key, selected, baseOwner) }))}
    />
  );
  const colOwner = ownerFn(table, day, selected);
  // Passets projekt: namnet först i rubriken, och knappen som lägger till eller tar bort passet.
  const dayKeys = dayColumns(table, day).map(c => sessionKey(table, day, c.id, viewNow));
  const passKeys = pass === 'day' ? dayKeys : [key];
  const projectIds = isExample ? [] : Array.from(new Set(passKeys.flatMap(k => proj.projectsAt(k, selected))));
  const shownLabel = projectIds.length && pass !== 'day' ? `${projectIds.map(id => proj.names[id]).join(' / ')} · ${label}` : label;
  const changeProject = (id: string, keys: string[], include: boolean) => update(d => ({
    ...d,
    projects: d.projects.map((p: Project) => (p.id !== id ? p : {
      ...setProjectPasses(p, weekInputFor(viewWeek), keys, selected, include),
      updatedAt: new Date().toISOString(),
    })),
  }));
  const projectControl = !isExample && (
    <NarvaroProjectButton
      here={projectIds.map(id => ({ id, name: proj.names[id] }))}
      candidates={projects
        .filter(p => projectStatus(p, viewWeek) !== 'ended' && p.classes.some(k => selected.includes(k)) && (pass === 'day' || !projectIds.includes(p.id)))
        .map(p => ({ id: p.id, name: p.name }))}
      wholeDay={pass === 'day'}
      onAdd={(id, whole) => { changeProject(id, whole ? dayKeys : [key], true); setToast(`Tillagt i ${proj.names[id]}`); }}
      onRemove={id => { changeProject(id, passKeys, false); setToast(`Borttaget ur ${proj.names[id]}`); }}
    />
  );

  const updateSession = (fn: (s: SessionNotes) => SessionNotes) =>
    setNotes({ ...notes, [key]: { ...fn(sess), label } });
  const savePassName = (name: string) => {
    const labelFor = (n: string) => sessionLabel(table, day, pass, viewNow, n);
    const sel = { key, classes: nameClasses, name, labelFor };
    if (isExample) {
      const r = namePass(exNotes, exPassNames, sel);
      setExNotes(r.notes);
      setExPassNames(r.passNames);
    } else update(d => ({ ...d, ...namePass(d.notes, d.passNames, sel) }));
    setNaming(null);
  };
  useEffect(() => setNaming(null), [key]);
  // Med öppnat projekt står sidan alltid på ett projektpass: när projektet
  // öppnas, veckan byts eller filtret ändras väljs projektets pass som pågår
  // eller kommer härnäst, annars veckans första (`startCell`).
  const projectCellsKey = projectCells ? projectCells.map(d => `${d.day}:${d.cells.map(c => c.pass).join(',')}`).join('|') : '';
  useEffect(() => {
    if (!projectCells) return;
    if (projectCells.some(d => d.day === day && d.cells.some(c => isCellSelected(c, pass)))) return;
    const start = startCell(projectCells, now);
    if (start) pickPass(start.day, start.pass);
  }, [proj.open?.id, viewWeek, projectCellsKey, day, pass]); // eslint-disable-line react-hooks/exhaustive-deps
  // Slumpade och tomma grupper är inte längre en indelnings: namnen och `from` släpps.
  // Ett projektpass grupper märks med projektet och räknas inte in i gränsen för sparade pass.
  const saveGroups = (next: PassGroups | string[][]) => {
    const pg: PassGroups = Array.isArray(next) ? { groups: next } : next;
    const tagged = effective.project ? { ...pg, project: effective.project } : pg;
    setGroups(trimSessions({ ...groups, [gKey]: tagged }, MAX_STORED_GROUP_SESSIONS, isProjectGroups));
  };

  /* ---------- sparade indelningar ---------- */
  // Indelningarna är alltid de riktiga, även när exemplet visas, men läggs inte på exemplets pass.
  const templates = sync.data.templates;
  const setTemplates = (fn: (list: GroupTemplate[]) => GroupTemplate[]) => update(d => ({ ...d, templates: fn(d.templates) }));
  const [manageOpen, setManageOpen] = useState(false);
  const [projectsOpen, setProjectsOpen] = useState(false);
  // Projektet vars elever och grupper följs, i projektvyn.
  const [followId, setFollowId] = useState<string | null>(null);
  const [ask, setAsk] = useState<TemplateAsk | null>(null);
  const fromTemplate = (storedPass?.from && templates.find(t => t.id === storedPass.from)) || null;
  /** Klasserna som visas när indelningen läggs på, och var grupperna sparas. */
  const applyTarget = (t: GroupTemplate) => {
    const classes = templateTargetClasses(t, sheets, allClasses, selected, day);
    const tbl = combineSheets(sheets, classes);
    return { classes, tbl, gk: groupsKey(sessionKey(tbl, day, pass, viewNow), classes) };
  };
  const applyNow = (id: string, replace = true) => {
    const t = templates.find(x => x.id === id);
    setAsk(null);
    if (!t || isExample) return;
    const { classes, tbl, gk } = applyTarget(t);
    userPicked.current = true;
    if (classes.join('+') !== selected.join('+')) setChosen(classes);
    if (replace) {
      setSavedGroups(trimSessions({ ...savedGroups, [gk]: applyTemplate(t, tbl.people) }, MAX_STORED_GROUP_SESSIONS, isProjectGroups));
      setToast(`${t.name} lagd på`);
    }
    setMode('groups');
    setMobileView('groups');
  };
  /** Har passet redan grupper frågar datorn först; mobilen visar dem i stället. */
  const requestApply = (id: string, askFirst = true) => {
    const t = templates.find(x => x.id === id);
    if (!t || isExample) return;
    const gk = applyTarget(t).gk;
    // Projektets lånade grupper räknas också: de syns i passet.
    const has = !!(savedGroups[gk] ?? (gk === gKey ? storedPass : undefined))?.groups.some(g => g.length);
    if (!has) applyNow(id);
    else if (askFirst) setAsk({ kind: 'replace', id, name: t.name });
    else applyNow(id, false);
  };
  const startSaveAs = () => {
    if (!storedPass) return;
    setAsk({ kind: 'saveAs', absent: templateFromPass('', storedPass, table.people, active, { id: '', now: new Date() }).absent });
  };
  const saveAsTemplate = (name: string, overwrite: string | null) => {
    setAsk(null);
    if (!storedPass) return;
    const id = overwrite ?? newTemplateId();
    const { template } = templateFromPass(name, storedPass, table.people, active, { id, now: new Date() });
    setTemplates(list => upsertTemplate(list, template));
    saveGroups({ ...storedPass, from: id });
    setToast('Sparad som indelning');
  };
  const startUpdate = () => {
    if (!storedPass || !fromTemplate) return;
    const r = updateTemplateFromPass(fromTemplate, storedPass, table.people, new Date());
    setAsk({ kind: 'update', template: r.template, moved: r.moved, removed: r.removed, added: r.added, dropped: r.dropped.length });
  };

  // Med `html` får urklippet också en formaterad version, som Google Docs tar före den rena texten.
  const copyText = useCallback((text: string, html?: string) => {
    const fallback = () => setCopyFallback(text);
    const plain = () => {
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => setToast('Kopierat'), fallback);
      else fallback();
    };
    try {
      if (html && typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        navigator.clipboard.write([new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([text], { type: 'text/plain' }),
        })]).then(() => setToast('Kopierat'), plain);
      } else plain();
    } catch {
      fallback();
    }
  }, []);

  /* ---------- inklistring ---------- */

  /** Sparar tabellen som klassens för veckan och visar klassen. */
  const saveAs = useCallback((klass: string, table: AttendanceTable, suggestion: ClassSuggestion | null) => {
    update(d => setSheet(d, weekKey, klass, table));
    userPicked.current = true;
    setViewWeek(weekKey);
    setChosen([klass]);
    setPending(null);
    setNewClass('');
    setJustSaved(klass);
    setShowExample(false);
    const schools = table.groups.length ? ` från ${table.groups.length} skolor` : '';
    const known = suggestion && suggestion.klass === klass ? ` ${suggestion.matched} av ${suggestion.total} namn kändes igen.` : '';
    setPasteMsg({
      kind: 'ok',
      text: `${klass}: ${table.people.length} deltagare${schools} och ${table.cols.length} pass för vecka ${weekNumber(weekKey)}.${known}`,
    });
  }, [update, weekKey, setChosen]);

  const handlePaste = useCallback((text: string, html: string) => {
    const parsed = parsePasted(text, html);
    setJustSaved(null);
    if (!parsed) {
      setPending(null);
      setPasteMsg({ kind: 'error', text: 'Hittade inga kryssrutor. Kopiera cellerna i arket, inte en bild.' });
      setPasteRaw(pastePreview(text, html));
      return;
    }
    setPasteOpen(true);
    setPasteRaw('');
    setPasteText('');
    // Känns namnen igen sparas tabellen direkt som den klassen; annars frågar sidan.
    const suggestion = suggestClass(parsed, knownClasses(sync.data.tables));
    if (suggestion && isConfident(suggestion)) {
      saveAs(suggestion.klass, parsed, suggestion);
      return;
    }
    setPending({ table: parsed, suggestion });
    setPasteMsg(null);
  }, [sync.data.tables, saveAs]);

  /** Flyttar den nyss sparade tabellen till en annan klass. */
  const moveJustSaved = (to: string) => {
    if (!justSaved || !to || to === justSaved) return;
    const table = sync.data.tables[weekKey]?.[justSaved];
    if (!table) return;
    update(d => setSheet(removeSheet(d, weekKey, justSaved), weekKey, to, table));
    setChosen([to]);
    setJustSaved(to);
    setNewClass('');
    setPasteMsg({ kind: 'ok', text: `Flyttad till ${to}.` });
  };

  // Klistrar man in var som helst på sidan (utanför textfält) läses tabellen in.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (isEditableElement(e.target)) return;
      const text = e.clipboardData?.getData('text/plain') ?? '';
      if (!text.includes('\t')) return;
      e.preventDefault();
      setPasteOpen(true);
      handlePaste(text, e.clipboardData?.getData('text/html') ?? '');
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [handlePaste]);

  /* ---------- anteckningar ---------- */

  const onTile = (name: string) => {
    if (mode === 'groups') {
      const cur = excluded[gKey] ?? [];
      setExcluded({ ...excluded, [gKey]: cur.includes(name) ? cur.filter(n => n !== name) : [...cur, name] });
      return;
    }
    if (stamp === 'note') { setEditing(name); return; }
    updateSession(s => toggleStamp(s, name, stamp));
    setFlash(name);
    setTimeout(() => setFlash(f => (f === name ? null : f)), 350);
  };

  const addPerson = (name: string) => {
    updateSession(s => ({ ...s, added: s.added.includes(name) ? s.added : [...s.added, name] }));
    setToast(`${name} tillagd`);
  };

  const editingNote: PersonNote = (editing && sess.people[editing]) || { tags: [], note: '' };

  const addStamp = (e: React.FormEvent) => {
    e.preventDefault();
    const text = newStamp.trim();
    if (!text) return;
    const id = `s${Date.now().toString(36)}`;
    const color = CUSTOM_STAMP_COLORS[stamps.filter(s => s.custom).length % CUSTOM_STAMP_COLORS.length];
    setStamps([...stamps, { id, label: text, color, custom: true }]);
    setStamp(id);
    setNewStamp('');
  };

  /* ---------- grupper ---------- */

  const makeRandom = () => {
    if (!active.length) { setToast('Ingen att dela in'); return; }
    const spreadSet = new Set(spread ? active.filter(n => sess.people[n]?.tags.includes(spread)) : []);
    saveGroups(randomGroups(active, groupCount(groupBy, groupN, active.length), spreadSet));
  };
  const makeManual = () =>
    saveGroups(Array.from({ length: groupCount(groupBy, groupN, active.length) }, () => []));

  const entries = noteEntries(sess);
  const pastWeeks = groupByWeek(historyKeys(notes, key));
  const nearPurge = isExample || mobile ? [] : weeksNearPurge(pastWeeks.map(g => g.week), now, dismissedWeeks);
  // Kopiera veckan, för den vecka som visas.
  const viewWeekKeys = Object.keys(notes).filter(k => weekOfSession(k) === viewWeek && noteEntries(notes[k]).length > 0).sort();
  const deleteSession = () => {
    if (armedDelete !== key) { setArmedDelete(key); return; }
    const next = { ...notes };
    delete next[key];
    setNotes(next);
    setArmedDelete(null);
  };
  const cols = dayColumns(table, day);
  const sheetsThisWeek = Object.keys(sync.data.tables[weekKey] ?? {}).length;
  const sheetRows = Object.keys(currentLatest).sort((a, b) => (a ? (b ? a.localeCompare(b, 'sv') : -1) : 1)).map(k => ({
    klass: k,
    label: classLabel(k),
    thisWeek: currentLatest[k].week === weekKey,
    week: currentLatest[k].week,
    people: currentLatest[k].table.people.length,
    schools: currentLatest[k].table.groups.length,
  }));
  // Med öppnat projekt är chippen projektets klassfilter (docs/plans/narvaro-projekt.md, avsnitt 22).
  const projectClassChoices = proj.open ? allClasses.filter(k => proj.open!.classes.includes(k)) : [];
  const classChips = proj.open ? (projectClassChoices.length > 1 ? projectClassChoices.map(k => (
    <button
      key={k}
      type="button"
      className={chip(proj.filter.includes(k))}
      aria-pressed={proj.filter.includes(k)}
      onClick={() => toggleProjectClass(k)}
      title="Visa bara projektets pass och elever för de valda klasserna"
    >
      {classLabel(k)}
    </button>
  )) : null) : !isExample && shownClasses.length > 1 ? shownClasses.map(k => (
    <button
      key={k}
      type="button"
      className={chip(selected.includes(k))}
      aria-pressed={selected.includes(k)}
      onClick={() => toggleClass(k)}
      title="Välj flera för att visa klasserna tillsammans"
    >
      {classLabel(k)}
      {latest[k].week !== viewWeek && <small className="font-mono text-2xs opacity-70">v. {weekNumber(latest[k].week)}</small>}
    </button>
  )) : null;
  const schoolChips = table.groups.length > 1 ? ['all', ...table.groups].map(k => (
    <button key={k} type="button" className={chip(klass === k)} aria-pressed={klass === k} onClick={() => setKlass(k)}>
      {k === 'all' ? 'Alla' : k}
    </button>
  )) : null;
  const namingControl = naming === null ? (
    <button
      type="button"
      className={chip(false)}
      aria-label="Namnge passet"
      title="Namnge passet"
      onClick={() => setNaming(passNameFor(passNames, key, nameClasses))}
    >
      <PenLine size={14} />
    </button>
  ) : (
    <form
      className="flex gap-1.5"
      onSubmit={e => { e.preventDefault(); savePassName(naming); }}
      onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); setNaming(null); } }}
    >
      <input
        autoFocus
        value={naming}
        onChange={e => setNaming(e.target.value)}
        maxLength={MAX_PASS_NAME_LENGTH}
        placeholder="Passets namn, t.ex. Svenska"
        aria-label="Passets namn"
        title="Tomt namn tar bort det"
        className="sp-input w-48 rounded-ui-sm bg-ui-paper px-2 py-1 text-sm"
      />
      <Button type="submit" variant="neutral" size="sm" className="sp-btn">Spara</Button>
    </form>
  );
  const weekday = now.toLocaleDateString('sv-SE', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="sp-root">
      <div className="ui-backdrop fixed inset-0 z-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/bakgrund59.png" alt="" className="h-full w-full object-cover" />
      </div>

      <div className="relative z-10 flex flex-col gap-5 pb-20">
        {!mobile && (
        <div className="sp-toolbar flex flex-col items-start gap-4 p-4 lg:flex-row lg:items-center">
          <FeatureNavigation />
          <p className="font-mono text-xs uppercase tracking-wider text-ui-muted">Vecka {isoWeek(now)} · {weekday}</p>
          {sync.phase === 'ready' && (
            <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
              <SaveIndicator status={sync.saveStatus} />
              <Button variant="neutral" className="sp-btn" onClick={() => setMobilePref('on')} title="Stora rutor och stämplar i tummens räckvidd">
                <Smartphone /> Mobilläge
              </Button>
              {!sheetsInline && (
                <Button variant="neutral" className="sp-btn" onClick={() => setPasteOpen(true)} title="Klassernas ark för veckan, och inklistring">
                  <ClipboardPaste /> Veckans ark
                  <span
                    className={cn(
                      'rounded-ui-sm border border-ui-line px-1.5 text-xs font-bold text-ui-mark-fg',
                      sheetsThisWeek < Object.keys(currentLatest).length ? 'bg-ui-mark-yellow' : 'bg-ui-mark-green',
                    )}
                  >
                    {sheetsThisWeek} av {Object.keys(currentLatest).length}
                  </span>
                </Button>
              )}
              {!isExample && (
                <Button
                  variant="neutral"
                  className="sp-btn"
                  aria-pressed={projectsOpen}
                  onClick={() => { setProjectsOpen(o => !o); setManageOpen(false); setFollowId(null); }}
                  title="Projekt: teman över flera pass och klasser"
                >
                  <Layers /> Projekt
                </Button>
              )}
              {!isExample && (
                <Button variant="neutral" className="sp-btn" onClick={() => { setExportQuery(''); setExportOpen(true); }} title="Kopiera eller ladda ner noteringarna som text, med schemats titel och innehåll">
                  <Download /> Exportera
                </Button>
              )}
              <Button
                variant="neutral"
                size="icon"
                className="sp-btn"
                onClick={() => void sync.lock()}
                title="Lås och glöm nyckeln på den här enheten"
                aria-label="Lås"
              >
                <Lock />
              </Button>
            </div>
          )}
        </div>
        )}

        {sync.phase !== 'ready' ? (
          <NarvaroLock
            phase={sync.phase}
            error={sync.error}
            busy={sync.busy}
            onSetup={(p, r) => void sync.setup(p, r)}
            onUnlock={(p, r) => void sync.unlock(p, r)}
            onReset={() => void sync.reset()}
            onRetry={() => void sync.retry()}
          />
        ) : (<>
        {mobile && (
          <NarvaroMobileHeader
            label={shownLabel}
            count={present.length}
            status={<SaveIndicator status={sync.saveStatus} />}
            view={mobileView}
            onView={setMobileView}
            hasGroups={!!stored}
            pickerOpen={pickerOpen}
            onTogglePicker={() => setPickerOpen(o => !o)}
            onExit={() => { setMobilePref('off'); setPickerOpen(false); }}
            schedule={scheduleEntries && (
              <NarvaroScheduleLine variant="compact" entries={scheduleEntries} myName={scheduleName.name} resolveRoom={schedule.resolveRoom} emptyText={scheduleEmpty} />
            )}
          />
        )}
        {sync.saveStatus === 'conflict' && (
          <div role="alert" className="sp-toast flex flex-wrap items-center justify-between gap-3 bg-ui-mark-pink px-4 py-2 text-sm font-semibold text-ui-mark-fg">
            <span>Närvaron har ändrats på en annan enhet. Den senaste ändringen här sparades inte.</span>
            <Button variant="neutral" size="sm" className="sp-btn" onClick={() => void sync.refresh(true)}>Hämta det senaste</Button>
          </div>
        )}
        {sync.unreadable > 0 && (
          <div role="alert" className="sp-toast bg-ui-mark-pink px-4 py-2 text-sm font-semibold text-ui-mark-fg">
            {sync.unreadable === 1 ? 'En sparad vecka' : `${sync.unreadable} sparade veckor`} gick inte att läsa och visas inte. De ligger kvar orörda.
          </div>
        )}
        {nearPurge.length > 0 && (
          <section
            aria-label="Gallras snart"
            className={cn('sp-toast flex flex-col gap-1.5 px-4 py-2 text-sm text-ui-mark-fg', nearPurge[0].tier === 1 ? 'bg-ui-mark-pink' : 'bg-ui-mark-yellow')}
          >
            {nearPurge.map(w => (
              <div key={w.week} className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-semibold">
                  <Hourglass className="h-4 w-4 shrink-0" aria-hidden />
                  {weekHeading(w.week, weekKey)} gallras {purgeWhen(w.daysLeft)}, med alla noteringar. Kopiera det du vill spara.
                </span>
                <span className="flex gap-2">
                  <Button variant="neutral" size="sm" className="sp-btn" onClick={() => { setMode('notes'); showWeek(w.week); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
                    Visa
                  </Button>
                  <Button
                    variant="neutral"
                    size="sm"
                    className="sp-btn"
                    aria-label={`Avfärda påminnelsen om ${weekHeading(w.week, weekKey)}`}
                    onClick={() => setDismissedWeeks(dismissWeek(dismissedWeeks, w.week, now))}
                  >
                    <X /> Avfärda
                  </Button>
                </span>
              </div>
            ))}
          </section>
        )}

        {!mobile && (
          <NarvaroSheetsDialog
            open={pasteOpen}
            onOpenChange={setPasteOpen}
            inline={sheetsInline}
            weekNumber={weekNumber(weekKey)}
            rows={sheetRows}
            onRemove={k => update(d => removeSheet(d, weekKey, k))}
            pasteText={pasteText}
            onPasteText={setPasteText}
            onPaste={handlePaste}
            message={pasteMsg}
            picker={pending ? (
              <ClassPicker
                title={`Vilken klass är det här? ${pending.table.people.length} deltagare och ${pending.table.cols.length} pass.`}
                hint={pending.suggestion
                  ? `${pending.suggestion.matched} av ${pending.suggestion.total} namn finns i ${pending.suggestion.klass}.`
                  : classNames.length ? 'Inga av namnen känns igen.' : 'Ge klassen ett namn, till exempel Rosa.'}
                classes={classNames}
                suggested={pending.suggestion?.klass}
                newName={newClass}
                onNewName={setNewClass}
                onPick={k => saveAs(k, pending.table, pending.suggestion)}
                onCancel={() => { setPending(null); setNewClass(''); }}
              />
            ) : justSaved ? (
              <details className="text-sm">
                <summary className="cursor-pointer text-ui-muted underline">Fel klass?</summary>
                <ClassPicker
                  title={`Flytta arket från ${justSaved} till:`}
                  classes={classNames.filter(c => c !== justSaved)}
                  newName={newClass}
                  onNewName={setNewClass}
                  onPick={moveJustSaved}
                />
              </details>
            ) : null}
            raw={pasteRaw}
            onCopyRaw={() => copyText(pasteRaw)}
            onShowExample={() => { setShowExample(true); setPasteOpen(false); setPasteMsg({ kind: 'ok', text: 'Exemplet visas.' }); }}
          />
        )}

        {isExample && (
          <div className="sp-toast bg-ui-mark-yellow px-4 py-2 text-sm font-semibold text-ui-mark-fg">
            Exempeldata med påhittade namn.{' '}
            {savedTable
              ? <button type="button" className="underline" onClick={() => setShowExample(false)}>Tillbaka till ditt ark</button>
              : 'Klistra in ditt eget ark för att börja.'}
          </div>
        )}
        {!isExample && unnamed && !mobile && (
          <section className="sp-toast flex flex-col gap-2 bg-ui-mark-yellow px-4 py-3 text-sm text-ui-mark-fg" aria-label="Tabell utan klass">
            <ClassPicker
              title={`En tabell från vecka ${weekNumber(unnamed.week)} har ingen klass än (${unnamed.table.people.length} deltagare). Vilken klass är den?`}
              classes={classNames}
              newName={nameUnnamed}
              onNewName={setNameUnnamed}
              onPick={k => {
                update(d => renameClass(d, '', k));
                userPicked.current = true;
                setChosen(Array.from(new Set([...selected.filter(c => c !== ''), k])));
                setNameUnnamed('');
              }}
            />
          </section>
        )}
        {!isExample && isCurrentWeek && selected.some(k => latest[k] && latest[k].week !== weekKey) && (
          <div className="sp-toast bg-ui-mark-yellow px-4 py-2 text-sm font-semibold text-ui-mark-fg">
            {selected.filter(k => latest[k] && latest[k].week !== weekKey)
              .map(k => `${classLabel(k)}: tabellen är från vecka ${weekNumber(latest[k].week)}.`).join(' ')}{' '}
            Klistra in veckans ark när du har det.
          </div>
        )}

        {!mobile && (
          <NarvaroWeekMap
            days={visibleMap.days}
            day={day}
            pass={pass}
            onPick={pickPass}
            onDay={pickDay}
            mode={mapMode}
            onMode={setMapMode}
            title={`Vecka ${weekNumber(viewWeek)}`}
            weeks={isExample ? undefined : rowWeeks}
            shownWeek={viewWeek}
            onWeek={showWeek}
            onStepWeek={isExample ? undefined : stepWeek}
            notice={!isCurrentWeek && (
              <span className="inline-flex flex-wrap items-center gap-2 rounded-ui-sm border-frame border-ui-line bg-ui-mark-yellow px-2 py-1 text-sm font-semibold text-ui-mark-fg">
                Vecka {weekNumber(viewWeek)}. Det du ändrar sparas i den veckan.
                <Button variant="neutral" size="sm" className="sp-btn h-7" disabled={!viewWeekKeys.length} onClick={() => copyText(viewWeekKeys.map(k => sessionText(notes[k], table, stamps, { ...sessionChoice(table, k), groups: groups[groupsKey(k, nameClasses)]?.groups, names: groups[groupsKey(k, nameClasses)]?.names })).join('\n\n\n'))}>
                  <Copy /> Kopiera veckan
                </Button>
                <Button variant="neutral" size="sm" className="sp-btn h-7" onClick={() => showWeek(weekKey)}>Till vecka {weekNumber(weekKey)}</Button>
              </span>
            )}
            classChips={classChips}
            myName={scheduleName.name}
            teacherNames={teacherNames}
            onChooseName={scheduleName.setName}
            hasSchedule={!!shownSchedule}
            filter={isExample ? undefined : mineFilter}
            onFilter={setMineFilter}
            hidden={visibleMap.hidden}
            projectNames={proj.names}
            project={proj.open ? {
              name: proj.open.name,
              period: proj.open.first === proj.open.last
                ? `v. ${weekNumber(proj.open.first)}`
                : `v. ${weekNumber(proj.open.first)}–${weekNumber(proj.open.last)}`,
              inPeriod: viewWeek >= proj.open.first && viewWeek <= proj.open.last,
              onClose: proj.closeProject,
            } : undefined}
          />
        )}

        {(!mobile || pickerOpen) && (
        <section className="sp-card flex flex-col gap-3 p-4" aria-label={mobile ? 'Urval' : 'Valt pass'}>
          {mobile ? (<>
            {classChips && <ChipRow label="Klass">{classChips}</ChipRow>}
            {schoolChips && <ChipRow label="Skola">{schoolChips}</ChipRow>}
            <NarvaroPassChips
              days={days}
              day={day}
              onDay={pickDay}
              cols={cols}
              pass={pass}
              onPass={p => pickPass(day, p)}
              hasMarks={c => table.people.some(p => p.marks[c.index] === true)}
              naming={namingControl}
              ownerOf={isExample ? undefined : c => colOwner(c.id)}
              filter={mineFilter}
              onFilter={setMineFilter}
              projectOf={proj.open ? c => proj.projectsAt(sessionKey(table, day, c.id, viewNow), proj.mapChosen).includes(proj.open!.id) : undefined}
              onCloseProject={proj.closeProject}
            />
            {ownerControl && <ChipRow label="Vems">{ownerControl}</ChipRow>}
            {!isExample && projects.some(p => projectStatus(p, weekKey) !== 'ended') && (
              <ChipRow label="Projekt">
                {projects.filter(p => projectStatus(p, weekKey) !== 'ended').map(p => (
                  <button
                    key={p.id}
                    type="button"
                    className={chip(proj.open?.id === p.id)}
                    aria-pressed={proj.open?.id === p.id}
                    onClick={() => (proj.open?.id === p.id ? proj.closeProject() : openProjectNow(p.id))}
                  >
                    {p.name}
                  </button>
                ))}
                {projectControl}
              </ChipRow>
            )}
          </>) : (<>
            <div className="flex items-start gap-3">
              <Button variant="neutral" size="icon" className="sp-btn mt-0.5 shrink-0" aria-label="Föregående pass" onClick={() => stepPass(-1)}>
                <ChevronLeft />
              </Button>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold leading-tight">{shownLabel}</h1>
                  {namingControl}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {scheduleEntries && (
                    <NarvaroScheduleLine entries={scheduleEntries} myName={scheduleName.name} resolveRoom={schedule.resolveRoom} emptyText={scheduleEmpty} />
                  )}
                  {ownerControl}
                  {projectControl}
                </div>
              </div>
              <Button variant="neutral" size="icon" className="sp-btn mt-0.5 shrink-0" aria-label="Nästa pass" onClick={() => stepPass(1)}>
                <ChevronRight />
              </Button>
            </div>
            {schoolChips && <ChipRow label="Skola">{schoolChips}</ChipRow>}
          </>)}

          {!mobile && (<>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ui-hair pt-3">
            <div role="tablist" className="flex overflow-hidden rounded-ui-sm border-frame border-ui-line">
              {(['notes', 'groups'] as const).map(m => (
                <button
                  key={m}
                  role="tab"
                  type="button"
                  aria-selected={mode === m}
                  onClick={() => { setMode(m); setManageOpen(false); setProjectsOpen(false); }}
                  className={cn(
                    'flex items-center gap-2 px-4 py-1.5 text-sm font-semibold [&+&]:border-l-frame [&+&]:border-ui-line',
                    mode === m ? 'bg-ui-mark-green text-ui-mark-fg' : 'bg-ui-paper hover:bg-ui-surface-3',
                  )}
                >
                  {m === 'notes' ? <><PenLine size={15} /> Anteckningar</> : <><Users size={15} /> Grupper</>}
                </button>
              ))}
            </div>
            <p className="flex items-baseline gap-2">
              <b className="text-3xl font-bold tabular-nums">{present.length}</b>
              <span className="text-sm text-ui-muted">närvarande{absent.length ? ` · ${absent.length} inte markerade` : ''}</span>
            </p>
          </div>

          {mode === 'notes' ? (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-pressed={stamp === 'note'}
                  onClick={() => setStamp('note')}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-ui-sm border-frame border-ui-line bg-ui-paper px-3 py-1.5 text-sm font-semibold',
                    stamp === 'note' && 'ring-2 ring-[var(--ui-focus)] ring-offset-2',
                  )}
                >
                  <PenLine size={14} /> Skriv notering
                </button>
                {stamps.map(s => (
                  <span key={s.id} className="inline-flex">
                    <button
                      type="button"
                      aria-pressed={stamp === s.id}
                      onClick={() => setStamp(s.id)}
                      className={cn(
                        'rounded-ui-sm border-frame border-ui-line px-3 py-1.5 text-sm font-semibold text-ui-mark-fg',
                        STAMP_BG[s.color],
                        s.custom && 'rounded-r-none',
                        stamp === s.id && 'ring-2 ring-[var(--ui-focus)] ring-offset-2',
                      )}
                    >
                      {s.label}
                    </button>
                    {s.custom && (
                      <button
                        type="button"
                        aria-label={`Ta bort stämpeln ${s.label}`}
                        title="Ta bort stämpeln"
                        onClick={() => { setStamps(stamps.filter(x => x.id !== s.id)); if (stamp === s.id) setStamp('note'); }}
                        className={cn('rounded-r-ui-sm border-y-frame border-r-frame border-ui-line px-1.5 text-ui-mark-fg', STAMP_BG[s.color])}
                      >
                        ×
                      </button>
                    )}
                  </span>
                ))}
                <form className="flex gap-1.5" onSubmit={addStamp}>
                  <input
                    id="narvaro-new-stamp"
                    value={newStamp}
                    onChange={e => setNewStamp(e.target.value)}
                    maxLength={24}
                    placeholder="Ny stämpel"
                    aria-label="Ny stämpel"
                    className="sp-input w-36 rounded-ui-sm bg-ui-paper px-2 py-1 text-sm"
                  />
                  <Button type="submit" variant="neutral" size="sm" className="sp-btn">Lägg till</Button>
                </form>
              </div>
              <p className="text-sm text-ui-muted">
                {stamp === 'note'
                  ? 'Tryck på ett namn för att skriva en notering. Välj en stämpel för att markera flera snabbt.'
                  : `Tryck på namn för att sätta eller ta bort ”${stamps.find(s => s.id === stamp)?.label ?? ''}”.`}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-3">
                <div role="group" aria-label="Dela efter" className="flex overflow-hidden rounded-ui-sm border-frame border-ui-line">
                  {(['count', 'size'] as const).map(b => (
                    <button
                      key={b}
                      type="button"
                      aria-pressed={groupBy === b}
                      onClick={() => setGroupBy(b)}
                      className={cn(
                        'px-3 py-1.5 text-sm font-semibold [&+&]:border-l-frame [&+&]:border-ui-line',
                        groupBy === b ? 'bg-ui-ink text-ui-paper' : 'bg-ui-paper hover:bg-ui-surface-3',
                      )}
                    >
                      {b === 'count' ? 'Antal grupper' : 'Personer per grupp'}
                    </button>
                  ))}
                </div>
                <div className="flex items-center rounded-ui-sm border-frame border-ui-line bg-ui-paper">
                  <button type="button" className="h-9 w-9 text-lg font-bold" aria-label="Minska" onClick={() => setGroupN(n => Math.max(1, n - 1))}>−</button>
                  <output className="min-w-[2.2ch] text-center text-lg font-bold tabular-nums" aria-live="polite">{groupN}</output>
                  <button type="button" className="h-9 w-9 text-lg font-bold" aria-label="Öka" onClick={() => setGroupN(n => Math.min(30, n + 1))}>+</button>
                </div>
                <label className="flex items-center gap-1.5 text-sm font-semibold">
                  Sprid ut
                  <select
                    id="narvaro-spread"
                    value={spread}
                    onChange={e => setSpread(e.target.value)}
                    className="sp-input rounded-ui-sm bg-ui-paper px-2 py-1 text-sm"
                  >
                    <option value="">ingen</option>
                    {stamps.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                </label>
                <Button className="sp-btn" onClick={makeRandom}><Shuffle /> Slumpa grupper</Button>
                <Button variant="neutral" className="sp-btn" onClick={makeManual}>Dela in själv</Button>
                <NarvaroTemplateMenu
                  templates={sortTemplates(templates)}
                  canApply={!isExample}
                  onApply={id => requestApply(id)}
                  onManage={() => setManageOpen(true)}
                />
              </div>
              <p className="text-sm text-ui-muted">Tryck på en namnruta för att lämna personen utanför grupperna.</p>
            </div>
          )}
          </>)}
        </section>
        )}

        {mobile && (
          <MobileGroupChoices
            choices={groupChoices}
            onPick={pickGroups}
            templates={!isExample && !stored ? templates : []}
            onApplyTemplate={id => requestApply(id, false)}
          />
        )}
        {mobile && (
          <NarvaroMobile
            sessKey={key}
            view={stored ? mobileView : 'class'}
            present={present}
            absent={absent}
            sess={sess}
            stamps={stamps}
            activeStamp={pickActiveStamp(stamps, mobileStamp)}
            onPickStamp={setMobileStamp}
            storedGroups={stored}
            storedGroupNames={storedPass?.names}
            detail={p => [splitName(p.name)[1], showClassName && p.klass, showSchool && p.group].filter(Boolean).join(' · ')}
            onSetStamp={(name, id, on) => updateSession(s => setStampOn(s, name, id, on))}
            onEdit={setEditing}
            onAdd={addPerson}
          />
        )}

        {!mobile && manageOpen && (
          <NarvaroTemplates
            templates={templates}
            sheets={knownClasses(sync.data.tables)}
            defaultClasses={selected}
            status={sync.statusOf(GRUPPER_KEY)}
            onSave={t => setTemplates(list => upsertTemplate(list, t))}
            onRename={(id, name) => setTemplates(list => renameTemplate(list, id, name, new Date()))}
            onDelete={id => setTemplates(list => removeTemplate(list, id))}
            onClose={() => setManageOpen(false)}
          />
        )}
        {!mobile && projectsOpen && !isExample && followId && projects.some(p => p.id === followId) && (
          <NarvaroProjectFollow
            project={projects.find(p => p.id === followId)!}
            templates={templates}
            stamps={stamps}
            tables={sync.data.tables}
            notes={savedNotes}
            groups={savedGroups}
            schedules={schedule.weeks}
            ensureWeek={ensureWeek}
            onCopy={text => copyText(text)}
            onClose={() => setFollowId(null)}
          />
        )}
        {!mobile && projectsOpen && !isExample && !(followId && projects.some(p => p.id === followId)) && (
          <NarvaroProjects
            projects={projects}
            templates={templates}
            classes={Object.keys(knownClasses(sync.data.tables)).filter(Boolean).sort((a, b) => a.localeCompare(b, 'sv'))}
            defaultClasses={selected}
            currentWeek={weekKey}
            sheetWeeks={new Set(Object.keys(sync.data.tables).filter(w => Object.keys(sync.data.tables[w]).length > 0))}
            weekInput={weekInputFor}
            ensureWeek={ensureWeek}
            status={sync.statusOf(PROJEKT_KEY)}
            now={now}
            onSave={p => update(d => ({ ...d, projects: upsertProject(d.projects, p) }))}
            onDelete={id => { update(d => ({ ...d, projects: removeProject(d.projects, id) })); if (proj.open?.id === id) proj.closeProject(); }}
            onOpen={openProjectNow}
            onExport={id => {
              const p = projects.find(x => x.id === id);
              if (!p) return;
              setExportQuery(`projekt: "${p.name.replace(/"/g, '')}"`);
              setExportOpen(true);
            }}
            onFollow={setFollowId}
            onClose={() => setProjectsOpen(false)}
          />
        )}
        <NarvaroTemplateAsk
          ask={ask}
          templates={templates}
          onCancel={() => setAsk(null)}
          onReplace={id => applyNow(id)}
          onSaveAs={saveAsTemplate}
          onUpdate={t => { setAsk(null); setTemplates(list => upsertTemplate(list, t)); setToast('Indelningen uppdaterad'); }}
        />

        {!mobile && !manageOpen && !(projectsOpen && !isExample) && (<>

        <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(150px,1fr))]">
          {present.length ? present.map(p => {
            const n = sess.people[p.name];
            const [first, last] = splitName(p.name);
            const out = mode === 'groups' && excludedHere.has(p.name);
            return (
              <button
                key={p.name}
                type="button"
                onClick={() => onTile(p.name)}
                className={cn(
                  'sp-card-sm relative flex min-h-[86px] min-w-0 flex-col gap-1 p-3 text-left transition-transform active:translate-x-boxShadowX active:translate-y-boxShadowY',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ui-focus)] focus-visible:ring-offset-2',
                  out && 'border-dashed opacity-50 shadow-none',
                  flash === p.name && 'bg-ui-mark-yellow',
                )}
              >
                {n?.note && <PenLine size={13} className="absolute right-2 top-2" aria-label="Har notering" />}
                <span className={cn('break-words text-lg font-bold leading-tight', out && 'line-through')}>{first}</span>
                <span className="break-words text-xs text-ui-muted">
                  {[last, showClassName && p.klass, showSchool && p.group].filter(Boolean).join(' · ')}
                </span>
                {sess.added.includes(p.name) && <span className="font-mono text-2xs uppercase tracking-wider text-ui-muted">Tillagd</span>}
                {!!n?.tags.length && (
                  <span className="mt-0.5 flex flex-wrap gap-1">
                    {n.tags.map(id => <StampTag key={id} stamp={stamps.find(s => s.id === id)} small />)}
                  </span>
                )}
              </button>
            );
          }) : (
            <div className="sp-card col-span-full p-6 text-center text-sm text-ui-muted">
              Ingen är markerad för det här passet än. Välj ett annat pass, eller lägg till personer nedan.
            </div>
          )}
        </div>

        {absent.length > 0 && (
          <section className="flex flex-col gap-2" aria-label="Inte markerade">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-ui-muted">Inte markerade, tryck för att lägga till</span>
            <div className="flex flex-wrap gap-2">
              {absent.map(p => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => addPerson(p.name)}
                  className="rounded-ui-sm border-2 border-dashed border-ui-line bg-ui-paper px-3 py-1 text-sm text-ui-muted hover:text-ui-ink"
                >
                  + {p.name}
                </button>
              ))}
            </div>
          </section>
        )}

        {mode === 'groups' && view && (
          <NarvaroGroups
            view={view}
            people={sess.people}
            stamps={stamps}
            onMove={(name, target) => saveGroups(movePassGroup(storedPass ?? { groups: [] }, name, target))}
            onAddGroup={() => saveGroups(addPassGroup(storedPass ?? { groups: [] }))}
            onDeleteGroup={i => saveGroups(removePassGroup(storedPass ?? { groups: [] }, i))}
            names={storedPass?.names}
            onCopy={() => copyText(groupsText(label, view, storedPass?.names))}
            actions={!isExample && <NarvaroTemplateBar from={fromTemplate} onUpdate={startUpdate} onSaveAs={startSaveAs} />}
          />
        )}

        {mode === 'notes' && (
          <section className="sp-card flex flex-col gap-2 p-4" aria-label="Noteringar">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-bold">Noteringar · {label}</h3>
              <span className="flex gap-2">
                <Button variant="neutral" size="sm" className="sp-btn" disabled={!entries.length && !present.length} onClick={() => copyText(sessionText({ ...sess, label }, table, stamps, { day, pass, groups: stored, names: storedPass?.names }))}>
                  <Copy /> Kopiera
                </Button>
                <Button variant="neutral" size="sm" className="sp-btn" disabled={!notes[key]} onClick={deleteSession} title="Tar bort passets noteringar och tillagda">
                  <Trash2 /> {armedDelete === key ? 'Säker? Tryck igen' : 'Ta bort'}
                </Button>
              </span>
            </div>
            {entries.length ? (
              <ul className="flex flex-col divide-y divide-ui-hair">
                {entries.map(([name, n]) => (
                  <li key={name} className="grid gap-1 py-2 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] sm:gap-3">
                    <span className="break-words font-semibold">{name}</span>
                    <span className="flex min-w-0 flex-wrap items-center gap-1.5 break-words">
                      {n.tags.map(id => <StampTag key={id} stamp={stamps.find(s => s.id === id)} />)}
                      {n.note && <span>{n.note}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-ui-muted">Inga noteringar för det här passet än.</p>}
          </section>
        )}

        </>)}
        </>)}
      </div>

      <NarvaroNoteDialog
        name={editing}
        note={editingNote}
        stamps={stamps}
        added={!!editing && sess.added.includes(editing)}
        onToggleStamp={id => { if (editing) updateSession(s => toggleStamp(s, editing, id)); }}
        onClose={text => {
          if (editing) updateSession(s => setPersonNote(s, editing, { tags: s.people[editing]?.tags ?? [], note: text }));
          setEditing(null);
        }}
        onRemove={() => {
          if (editing) {
            const name = editing;
            updateSession(s => {
              const people = { ...s.people };
              delete people[name];
              return { ...s, people, added: s.added.filter(n => n !== name) };
            });
          }
          setEditing(null);
        }}
      />

      {!mobile && !isExample && (
        <NarvaroExportDialog
          open={exportOpen}
          onOpenChange={setExportOpen}
          data={sync.data}
          schedules={schedule.weeks}
          ensureWeek={ensureWeek}
          myName={scheduleName.name}
          resolveRoom={schedule.resolveRoom}
          shownKey={key}
          shownClasses={selected}
          onCopy={copyText}
          initialQuery={exportQuery}
        />
      )}

      <Dialog open={copyFallback !== null} onOpenChange={open => { if (!open) setCopyFallback(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Kopiera texten</DialogTitle>
            <DialogDescription>Webbläsaren tillät inte automatisk kopiering. Markera texten och tryck Ctrl+C eller Cmd+C.</DialogDescription>
          </DialogHeader>
          <textarea
            readOnly
            rows={8}
            value={copyFallback ?? ''}
            onFocus={e => e.currentTarget.select()}
            autoFocus
            className="sp-input w-full rounded-ui-sm bg-ui-surface-2 p-2.5 text-sm"
          />
        </DialogContent>
      </Dialog>

      {toast && (
        <div
          role="status"
          className={cn(
            'sp-toast fixed left-1/2 z-[1500] -translate-x-1/2 bg-ui-ink px-4 py-2 text-sm font-semibold text-ui-paper',
            mobile ? 'bottom-36' : 'bottom-5',
          )}
        >
          {toast}
        </div>
      )}
    </div>
  );
}

function SaveIndicator({ status }: { status: NarvaroSaveStatus }) {
  const Icon = status === 'saved' ? Check : status === 'error' || status === 'conflict' ? AlertTriangle : Loader2;
  return (
    <span role="status" className="flex items-center gap-1.5 text-xs text-ui-muted" title="Krypterat innan det sparas">
      <Icon size={14} className={cn((status === 'saving' || status === 'pending') && 'animate-spin')} />
      {SAVE_LABEL[status]}
    </span>
  );
}
