'use client';

import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * Hela dagen syns tydligt, och en varning när ett pass pågår medan Hela
 * dagen är valt, så att noteringar inte hamnar där av misstag. Se
 * docs/plans/narvaro-mina-pass.md, avsnitt 9.
 */

export function WholeDayBadge() {
  return (
    <span className="shrink-0 rounded-ui-sm border border-ui-line bg-ui-mark-yellow px-1.5 py-0.5 text-xs font-bold uppercase tracking-wide text-ui-mark-fg">
      Hela dagen
    </span>
  );
}

/** "Du antecknar för hela dagen. Passet som pågår är 08:30 Tema Oliv." */
export function WholeDayWarning({ running, onSwitch }: { running: string; onSwitch: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-2 rounded-ui-sm border-frame border-ui-line bg-ui-mark-yellow px-3 py-2 text-sm font-semibold text-ui-mark-fg">
      <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1">Du antecknar för hela dagen. Passet som pågår är {running}.</span>
      <Button variant="neutral" size="sm" className="sp-btn h-7" onClick={onSwitch}>Byt till passet</Button>
    </div>
  );
}
