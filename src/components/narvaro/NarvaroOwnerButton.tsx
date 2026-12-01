'use client';

import React from 'react';
import { UserCheck, UserX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Owner, shownAsMine } from '@/utils/narvaroMine';

/**
 * Knappen i passkortet som rättar schemat: Inte mitt pass eller Mitt pass.
 * Rättelsen gäller bara det tillfället (docs/plans/narvaro-mina-pass.md).
 */
export function NarvaroOwnerButton({ owner, overridden, onToggle }: { owner: Owner; overridden: boolean; onToggle: () => void }) {
  const mine = shownAsMine(owner);
  return (
    <Button
      variant="neutral"
      size="sm"
      className="sp-btn h-7"
      onClick={onToggle}
      title={overridden
        ? 'Du har ändrat schemats svar för det här tillfället. Tryck för att ändra tillbaka.'
        : 'Gäller bara det här tillfället. Schemat ändras inte.'}
    >
      {mine ? <UserX /> : <UserCheck />}
      {mine ? 'Inte mitt pass' : 'Mitt pass'}
      {overridden && <span className="text-2xs font-normal italic">(ändrat)</span>}
    </Button>
  );
}
