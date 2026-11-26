import { useCallback, useEffect, useState } from 'react';

import { getCircuit, getCompetition } from '@/api/competitions';
import type { CircuitOverview, Competition } from '@/api/types';

/** Circuito con sus torneos y su clasificación general. */
export function useCircuit(competitionId: number, invite?: string) {
  const [competition, setCompetition] = useState<Competition | null>(null);
  const [circuit, setCircuit] = useState<CircuitOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const refetch = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    (async () => {
      setError(null);
      try {
        const [comp, overview] = await Promise.all([
          getCompetition(competitionId, invite),
          getCircuit(competitionId, invite),
        ]);
        setCompetition(comp);
        setCircuit(overview);
      } catch {
        setError('No se pudo cargar el circuito.');
      } finally {
        setIsLoading(false);
      }
    })();
  }, [competitionId, invite, reloadKey]);

  return { competition, circuit, isLoading, error, refetch };
}
