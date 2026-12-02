'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Download, FileSpreadsheet, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { chip } from '@/components/narvaro/chip';
import { NarvaroExportList, NarvaroExportSearch } from '@/components/narvaro/NarvaroExportList';
import type { ScheduleWeeks } from '@/hooks/useNarvaroSchedule';
import { downloadBlob } from '@/utils/download';
import type { NarvaroData } from '@/utils/narvaroDocs';
import { ExportInput, exportClasses, exportFileName, exportHtml, exportItems, exportRows, exportText, exportWeeks } from '@/utils/narvaroExport';
import { matchItem, parseQuery, removePart } from '@/utils/narvaroSearch';
import { projectExport } from '@/utils/narvaroProjectPasses';
import { XLSX_MIME, buildXlsx } from '@/utils/xlsx';

/**
 * Exportera noteringar: en lista med pass att kryssa i, med sökruta,
 * "Bara mina pass" och klasser. Kopiera ger texten för de kryssade passen,
 * och .txt och Excel samma pass. Allt byggs i `utils/narvaroExport.ts` och
 * `utils/narvaroSearch.ts`; se docs/plans/narvaro-mina-pass.md, avsnitt 4.
 * Projektens pass kommer med även utan noteringar när närvaron är tagen, och
 * `projekt:` i sökningen visar dem också när "Bara mina pass" är i
 * (docs/plans/narvaro-projekt.md, avsnitt 16).
 */

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: Pick<NarvaroData, 'tables' | 'notes' | 'groups' | 'passNames' | 'passOwners' | 'stamps' | 'projects' | 'templates'>;
  /** Sökningen när dialogen öppnas, t.ex. `projekt: "Dockteater"`. Då markeras alla pass som visas. */
  initialQuery?: string;
  schedules: ScheduleWeeks;
  ensureWeek: (week: string) => void;
  myName: string;
  resolveRoom: (title: string, room?: string) => string;
  /** Passet som visas på sidan (`sessionKey`), förvalt när det har noteringar. */
  shownKey: string;
  /** Klasserna som visas på sidan, förvalda när dialogen öppnas. */
  shownClasses: readonly string[];
  /** `html` är samma text med formatering, för Google Docs. */
  onCopy: (text: string, html: string) => void;
};

const LABEL = 'font-mono text-2xs font-bold uppercase tracking-widest text-ui-muted';

export function NarvaroExportDialog({
  open, onOpenChange, data, schedules, ensureWeek, myName, resolveRoom, shownKey, shownClasses, onCopy, initialQuery = '',
}: Props) {
  // Projektens pass, lånade grupper och namn, och veckorna de finns i.
  const projectData = useMemo(() => projectExport({
    projects: data.projects,
    templates: data.templates,
    tables: data.tables,
    groups: data.groups,
    schedules: Object.fromEntries(Object.entries(schedules).map(([w, s]) => [w, s?.entries ?? null])),
  }), [data.projects, data.templates, data.tables, data.groups, schedules]);
  const weeks = useMemo(
    () => Array.from(new Set([...exportWeeks(data.notes).map(w => w.week), ...projectData.weeks])).sort().reverse(),
    [data.notes, projectData.weeks],
  );
  const classChoices = useMemo(() => exportClasses(data.tables, weeks), [data.tables, weeks]);
  const [classes, setClasses] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [mineOnly, setMineOnly] = useState(true);
  const [picked, setPicked] = useState<Set<string>>(() => new Set());

  // Alla veckor med noteringar finns i listan; deras scheman läses in när dialogen öppnas.
  useEffect(() => {
    if (open) weeks.forEach(ensureWeek);
  }, [open, weeks, ensureWeek]);

  const pickedClasses = classes.filter(k => classChoices.includes(k));
  const base = useMemo((): ExportInput => ({
    weeks,
    classes: pickedClasses,
    tables: data.tables,
    notes: data.notes,
    groups: projectData.groups,
    passNames: data.passNames,
    passOwners: data.passOwners,
    stamps: data.stamps,
    // Ett schema som inte är inläst än ger rader utan titel, som fylls i när det kommer.
    schedules: Object.fromEntries(weeks.map(w => [w, schedules[w]?.entries ?? null])),
    myName,
    resolveRoom,
    today: new Date(),
    extra: projectData.extra,
    projectsOf: projectData.projectsOf,
    // `pickedClasses` är en ny lista varje rendering; nyckeln står för den.
  }), [weeks, pickedClasses.join('+'), data, schedules, myName, resolveRoom, projectData]); // eslint-disable-line react-hooks/exhaustive-deps
  const items = useMemo(() => exportItems(base), [base]);
  const loading = weeks.some(w => schedules[w] === undefined);

  // Varje gång dialogen öppnas: klasserna och passet som visas på sidan.
  const preselected = useRef(false);
  useEffect(() => {
    if (!open) return;
    preselected.current = false;
    // Från ett projekt: alla projektets klasser, så att inget pass faller bort.
    setClasses(initialQuery ? [...classChoices] : [...shownClasses]);
    setQuery(initialQuery);
    setPicked(new Set());
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const parsed = useMemo(() => parseQuery(query, data.stamps), [query, data.stamps]);
  // `projekt:` visar projektets pass, också andras.
  const byProject = parsed.projects.length > 0;
  // Nyast vecka först; inom veckan i tidsordning.
  const visible = useMemo(() => items
    .filter(i => (byProject || !mineOnly || i.owner !== 'other') && matchItem(i, parsed))
    .sort((a, b) => b.week.localeCompare(a.week)), [items, mineOnly, parsed, byProject]);
  useEffect(() => {
    if (!open || preselected.current) return;
    // Från ett projekt: alla pass som visas. Annars passet som visas på sidan.
    const here = initialQuery ? visible : items.filter(i => i.id.startsWith(`${shownKey}|`));
    if (!here.length) return;
    preselected.current = true;
    setPicked(new Set(here.map(i => i.id)));
  }, [open, items, visible]); // eslint-disable-line react-hooks/exhaustive-deps
  // Alla markerade pass exporteras, också de som sökningen eller "Bara mina pass" döljer just nu.
  const chosen = items.filter(i => picked.has(i.id));
  const hiddenPicked = chosen.filter(i => !visible.includes(i));
  const only = useMemo(() => new Set(chosen.map(i => i.id)), [chosen.map(i => i.id).join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  const exported = useMemo(() => {
    if (!only.size) return { input: null, text: '', html: '' };
    const input: ExportInput = { ...base, only, weeks: Array.from(new Set(chosen.map(i => i.week))) };
    return { input, text: exportText(input), html: exportHtml(input) };
  }, [base, only]); // eslint-disable-line react-hooks/exhaustive-deps
  const { input, text, html } = exported;

  // Kalkylarket byggs först vid klick, eftersom det inte behövs för förhandsvisningen.
  const downloadXlsx = () => {
    if (!input) return;
    const { columns, rows, widths } = exportRows(input);
    const file = buildXlsx({ name: 'Noteringar', columns, rows, widths });
    downloadBlob(new Blob([file], { type: XLSX_MIME }), exportFileName(input.weeks, 'xlsx'));
  };

  const toggle = (list: string[], value: string) =>
    (list.includes(value) ? list.filter(v => v !== value) : [...list, value]);
  const togglePick = (id: string, on: boolean) => setPicked(prev => {
    const next = new Set(prev);
    if (on) next.add(id);
    else next.delete(id);
    return next;
  });
  const allShown = visible.length > 0 && visible.every(i => picked.has(i.id));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Exportera noteringar</DialogTitle>
          <DialogDescription>
            Kryssa i passen du vill ha. Varje pass får schemats titel och innehåll som rubrik. Kopiera ger rubriker och fetstil i Google Dokument. Texten har elevernas namn i klartext, så lägg den bara där den får finnas.
          </DialogDescription>
        </DialogHeader>

        {weeks.length === 0 ? (
          <p className="text-sm text-ui-muted">Det finns inga noteringar eller projektpass att exportera än.</p>
        ) : (
          <div className="flex flex-col gap-3">
            <NarvaroExportSearch query={query} onQuery={setQuery} parts={parsed.parts} onRemove={p => setQuery(removePart(query, p))} />

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <label className="inline-flex items-center gap-1.5 text-sm font-semibold">
                <input type="checkbox" checked={mineOnly && !byProject} disabled={byProject} onChange={e => setMineOnly(e.target.checked)} />
                Bara mina pass
              </label>
              {byProject && <span className="text-xs text-ui-muted">Bara mina pass gäller inte projekt.</span>}
              {classChoices.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={LABEL}>Klasser</span>
                  {classChoices.map(k => (
                    <button key={k} type="button" aria-pressed={classes.includes(k)} className={chip(classes.includes(k))} onClick={() => setClasses(toggle(classes, k))}>
                      {k || 'Utan klass'}
                    </button>
                  ))}
                </div>
              )}
              {loading && (
                <span className="flex items-center gap-1.5 text-xs text-ui-muted"><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> Hämtar scheman…</span>
              )}
            </div>

            <NarvaroExportList items={visible} picked={picked} onToggle={togglePick} />

            <div className="flex flex-wrap items-center gap-3 text-sm">
              <button
                type="button"
                className="font-semibold underline disabled:opacity-50"
                disabled={!visible.length}
                onClick={() => setPicked(prev => {
                  const next = new Set(prev);
                  visible.forEach(i => (allShown ? next.delete(i.id) : next.add(i.id)));
                  return next;
                })}
              >
                {allShown ? 'Avmarkera alla som visas' : 'Markera alla som visas'}
              </button>
              <span className="text-ui-muted">
                {chosen.length} pass markerade{hiddenPicked.length > 0 && `, varav ${hiddenPicked.length} dolda av sökningen`}
              </span>
              {hiddenPicked.length > 0 && (
                <button
                  type="button"
                  className="font-semibold underline"
                  onClick={() => setPicked(prev => new Set(Array.from(prev).filter(id => !hiddenPicked.some(i => i.id === id))))}
                >
                  Avmarkera de dolda
                </button>
              )}
            </div>

            {text ? (
              <pre className="max-h-60 overflow-auto whitespace-pre-wrap rounded-ui-sm border border-ui-line bg-ui-surface-2 p-2.5 font-mono text-xs" aria-label="Förhandsvisning">
                {text}
              </pre>
            ) : (
              <p className="text-sm text-ui-muted">Markera ett eller flera pass ovan.</p>
            )}

            <div className="flex flex-wrap gap-2">
              <Button variant="neutral" className="sp-btn" disabled={!text} onClick={() => onCopy(text, html)} title="Klistras in i Google Dokument med rubriker och fetstil">
                <Copy /> Kopiera
              </Button>
              <Button
                variant="neutral"
                className="sp-btn"
                disabled={!text}
                onClick={() => downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), exportFileName(input?.weeks ?? []))}
              >
                <Download /> Ladda ner .txt
              </Button>
              <Button
                variant="neutral"
                className="sp-btn"
                disabled={!text}
                onClick={downloadXlsx}
                title="En rad per elev och pass, med en kolumn per stämpel"
              >
                <FileSpreadsheet /> Ladda ner Excel
              </Button>
            </div>
            <p className="text-xs text-ui-muted">
              Excel-filen har en rad per elev och pass. I Google Drive öppnas den i Kalkylark; välj Arkiv → Spara som Google Kalkylark för att göra om den.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
