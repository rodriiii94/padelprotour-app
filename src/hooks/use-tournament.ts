import { useCallback, useEffect, useState } from 'react';

import { getCategory, getTournament } from '@/api/categories';
import { getCompetition } from '@/api/competitions';
import type { Category, Competition, TournamentOverview } from '@/api/types';

/** `invite`: código del enlace, para leer una competición privada antes de participar en ella. */
export function useTournament(categoryId: number, invite?: string) {
  const [category, setCategory] = useState<Category | null>(null);
  const [competition, setCompetition] = useState<Competition | null>(null);
  const [overview, setOverview] = useState<TournamentOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const refetch = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    (async () => {
      setError(null);
      try {
        const [cat, tournament] = await Promise.all([getCategory(categoryId, invite), getTournament(categoryId, invite)]);
        setCategory(cat);
        setOverview(tournament);
        setCompetition(await getCompetition(cat.competition_id, invite));
      } catch {
        setError('No se pudo cargar el torneo.');
      } finally {
        setIsLoading(false);
      }
    })();
  }, [categoryId, invite, reloadKey]);

  return { category, competition, overview, isLoading, error, refetch };
}
