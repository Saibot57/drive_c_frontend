import { describe, expect, it } from 'vitest';
import { DEFAULT_STAMPS } from '@/utils/narvaro';
import { SearchItem, matchItem, parseQuery, removePart, wildcardIncludes } from '@/utils/narvaroSearch';

const item = (over: Partial<SearchItem> = {}): SearchItem => ({
  week: 'w2026-47',
  day: 'Onsdag',
  start: '08:30',
  title: 'Tema Rosa',
  content: 'En öde ö...',
  passText: '8.30-9.45',
  passName: '',
  classes: ['Rosa'],
  teachers: ['Tobias'],
  persons: [
    { name: 'Alva Berg', tags: ['aktiv'], note: '' },
    { name: 'Bo Dal', tags: [], note: '' },
  ],
  ...over,
});
const hits = (q: string, over: Partial<SearchItem> = {}) => matchItem(item(over), parseQuery(q, DEFAULT_STAMPS));

describe('wildcardIncludes', () => {
  it('delar av ordet räcker, och * är vad som helst', () => {
    expect(wildcardIncludes('Historia: Historiebruk', 'histor*')).toBe(true);
    expect(wildcardIncludes('Historia: Historiebruk', 'h*bruk')).toBe(true);
    expect(wildcardIncludes('Historia: Historiebruk', 'bruk*hist')).toBe(false);
    expect(wildcardIncludes('Medea', 'MEDEA')).toBe(true);
  });

  it('tecken som annars betyder något i reguljära uttryck är vanliga tecken', () => {
    expect(wildcardIncludes('Ma2 (tillval)', '(tillval)')).toBe(true);
    expect(wildcardIncludes('a.b', '.')).toBe(true);
    expect(wildcardIncludes('ab', '.')).toBe(false);
    expect(wildcardIncludes('x', '[')).toBe(false);
  });
});

describe('parseQuery och matchItem', () => {
  it('tom sökning passar allt', () => {
    expect(hits('')).toBe(true);
    expect(hits('   ')).toBe(true);
    expect(parseQuery('   ').parts).toEqual([]);
  });

  it('dag: med hela namnet, förkortning, utan prickar och flera dagar', () => {
    expect(hits('dag: onsdag')).toBe(true);
    expect(hits('dag:ons')).toBe(true);
    expect(hits('Dag: måndag')).toBe(false);
    expect(hits('dag: man', { day: 'Måndag' })).toBe(true);
    expect(hits('dag: mån, ons')).toBe(true);
    expect(hits('dag: mån,tis')).toBe(false);
    expect(parseQuery('dag: mån, ons').days).toEqual(['Måndag', 'Onsdag']);
  });

  it('vecka: en vecka eller ett spann', () => {
    expect(hits('vecka: 47')).toBe(true);
    expect(hits('vecka: 45-47')).toBe(true);
    expect(hits('vecka: 47–45')).toBe(true);
    expect(hits('vecka: 48')).toBe(false);
  });

  it('klass:, lärare: och tid:', () => {
    expect(hits('klass: rosa')).toBe(true);
    expect(hits('klass: oliv')).toBe(false);
    expect(hits('lärare: tob')).toBe(true);
    expect(hits('larare: victor')).toBe(false);
    expect(hits('tid: fm')).toBe(true);
    expect(hits('tid: em')).toBe(false);
    expect(hits('tid: 8')).toBe(true);
    expect(hits('tid: fm', { start: '' })).toBe(false);
  });

  it('elev: bara den som har en stämpel eller notering', () => {
    expect(hits('elev: alva')).toBe(true);
    expect(hits('elev: bo')).toBe(false);
  });

  it('projekt: efter projektets namn, med citattecken för flera ord', () => {
    expect(hits('projekt: dock', { projects: ['Dockteater'] })).toBe(true);
    expect(hits('projekt: "en öde ö"', { projects: ['En öde ö'] })).toBe(true);
    expect(hits('projekt: dock', { projects: ['Historia'] })).toBe(false);
    expect(hits('projekt: dock')).toBe(false);
    expect(parseQuery('projekt: dock').parts[0].label).toBe('Projekt: dock');
  });

  it('stämpel: efter stämpelns namn, med citattecken för flera ord', () => {
    expect(hits('stämpel: aktiv')).toBe(true);
    expect(hits('stämpel: "behöver stöd"')).toBe(false);
    expect(parseQuery('stämpel: "behöver stöd"', DEFAULT_STAMPS).stamps).toEqual(['stod']);
  });

  it('fri text i titel, innehåll, passnamn och arkets passtext; alla ord måste finnas', () => {
    expect(hits('öde')).toBe(true);
    expect(hits('tema öde')).toBe(true);
    expect(hits('tema medea')).toBe(false);
    expect(hits('"en öde ö"')).toBe(true);
    expect(hits('8.30')).toBe(true);
    expect(hits('prov', { passName: 'Prov kap 4' })).toBe(true);
  });

  it('-ord utesluter', () => {
    expect(hits('-film')).toBe(true);
    expect(hits('-öde')).toBe(false);
  });

  it('filter och text tillsammans', () => {
    expect(hits('dag: onsdag öde')).toBe(true);
    expect(hits('dag: onsdag medea')).toBe(false);
  });
});

describe('det som inte får gå sönder', () => {
  it('okända ord med kolon söks som text', () => {
    const q = parseQuery('Historia: Historiebruk');
    expect(q.words).toEqual(['Historia:', 'Historiebruk']);
    expect(q.parts.every(p => p.kind === 'text')).toBe(true);
    expect(hits('Historia: Historiebruk', { content: 'Historia: Historiebruk' })).toBe(true);
  });

  it('ett ensamt *, citattecken utan slut och konstiga tecken', () => {
    expect(hits('*')).toBe(true);
    expect(hits('"en öde')).toBe(true);
    expect(parseQuery('"en öde').words).toEqual(['en öde']);
    expect(() => parseQuery('(( [ \\ $ ^ ? + ]')).not.toThrow();
    expect(hits('(( [')).toBe(false);
    expect(hits('""')).toBe(true);
    // Ett ensamt minus är text.
    expect(parseQuery('-').words).toEqual(['-']);
  });

  it('ett värde som inte förstås påverkar inte urvalet men syns', () => {
    const q = parseQuery('dag: lördag vecka: abc');
    expect(q.days).toEqual([]);
    expect(q.weeks).toEqual([]);
    expect(q.parts.map(p => [p.kind, p.label])).toEqual([['unknown', 'dag: lördag'], ['unknown', 'vecka: abc']]);
    expect(hits('dag: lördag')).toBe(true);
    expect(parseQuery('dag:').parts[0].kind).toBe('unknown');
    expect(parseQuery('stämpel: finns-inte', DEFAULT_STAMPS).parts[0].kind).toBe('unknown');
  });

  it('chippen visar det tolkade, och ✕ tar bort delen ur rutan', () => {
    const query = 'dag: onsdag medea -film';
    const q = parseQuery(query);
    expect(q.parts.map(p => p.label)).toEqual(['Dag: onsdag', 'Text: medea', 'Inte: film']);
    expect(removePart(query, q.parts[0])).toBe('medea -film');
    expect(removePart(query, q.parts[1])).toBe('dag: onsdag -film');
  });
});
