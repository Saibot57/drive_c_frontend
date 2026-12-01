'use client';

import React from 'react';
import { ChevronDown, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

type Item = { id: string; name: string };

type Props = {
  /** Projekten passet hör till för de visade klasserna. */
  here: Item[];
  /** Projekt som pågår eller är kommande och har någon av de visade klasserna. */
  candidates: Item[];
  /** Hela dagen är vald: Lägg till och Ta bort gäller dagens alla pass. */
  wholeDay: boolean;
  onAdd: (id: string, wholeDay: boolean) => void;
  onRemove: (id: string) => void;
};

/**
 * Knappen i passkortet som visar passets projekt och lägger till eller tar
 * bort passet ur ett projekt (docs/plans/narvaro-projekt.md, 14.3). Ändringen
 * gäller de visade klasserna som finns i projektet.
 */
export function NarvaroProjectButton({ here, candidates, wholeDay, onAdd, onRemove }: Props) {
  if (!here.length && !candidates.length) return null;
  return (
    // Inte modal, som Lägg på indelning: annars kan sidan bli oklickbar.
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="neutral" size="sm" className="sp-btn h-7" title="Projekten passet hör till">
          <Layers />
          {here.length ? here.map(p => p.name).join(' · ') : 'Projekt'}
          <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72">
        {candidates.length > 0 && (
          <>
            <DropdownMenuLabel className="text-xs text-ui-muted">{wholeDay ? 'Lägg till dagens alla pass i' : 'Lägg till passet i'}</DropdownMenuLabel>
            {candidates.map(p => (
              <DropdownMenuItem key={p.id} onSelect={() => onAdd(p.id, wholeDay)}>{p.name}</DropdownMenuItem>
            ))}
            {!wholeDay && (
              <>
                <DropdownMenuLabel className="text-xs text-ui-muted">Lägg till dagens alla pass i</DropdownMenuLabel>
                {candidates.map(p => (
                  <DropdownMenuItem key={`dag-${p.id}`} onSelect={() => onAdd(p.id, true)}>{p.name} · hela dagen</DropdownMenuItem>
                ))}
              </>
            )}
          </>
        )}
        {here.length > 0 && (
          <>
            {candidates.length > 0 && <DropdownMenuSeparator />}
            <DropdownMenuLabel className="text-xs text-ui-muted">{wholeDay ? 'Ta bort dagens pass ur' : 'Ta bort passet ur'}</DropdownMenuLabel>
            {here.map(p => (
              <DropdownMenuItem key={`bort-${p.id}`} onSelect={() => onRemove(p.id)}>{p.name}</DropdownMenuItem>
            ))}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
