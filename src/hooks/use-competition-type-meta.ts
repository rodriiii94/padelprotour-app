import { useMemo } from 'react';

import type { CompetitionType } from '@/api/types';
import { useColors } from '@/hooks/use-theme';

type TypeMeta = { icon: 'emoji-events' | 'sports-tennis' | 'military-tech'; label: string; color: string };

/** Icono, nombre y color de cada tipo de competición. */
export function useCompetitionTypeMeta(): Record<CompetitionType, TypeMeta> {
  const colors = useColors();

  return useMemo(
    () => ({
      tournament: { icon: 'emoji-events', label: 'Torneo', color: colors.secondaryContainer },
      league: { icon: 'sports-tennis', label: 'Liga', color: colors.primaryContainer },
      circuit: { icon: 'military-tech', label: 'Circuito', color: colors.secondary },
    }),
    [colors]
  );
}
