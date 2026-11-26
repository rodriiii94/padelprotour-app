import { useCallback, useEffect, useState } from 'react';

import {
  acceptRegistration,
  createCircuitRegistration,
  createPair,
  createPlayoff as createPlayoffRequest,
  createTournament as createTournamentRequest,
  createRegistration,
  deleteRegistration,
  generateRoundRobin,
  getCategory,
  listMatches,
  listMyPairs,
  listPhases,
  listRankings,
  listRegistrations,
  updateCategory,
  updateRegistrationStatus,
} from '@/api/categories';
import { getCompetition } from '@/api/competitions';
import { ApiError, type TournamentDrawInput, type Category, type Competition, type Match, type Pair, type Phase, type Ranking, type Registration } from '@/api/types';

/** `invite`: código del enlace, para leer una competición privada antes de participar en ella. */
export function useCategoryDetail(categoryId: number, invite?: string) {
  const [category, setCategory] = useState<Category | null>(null);
  const [competition, setCompetition] = useState<Competition | null>(null);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [myPairs, setMyPairs] = useState<Pair[]>([]);
  const [phases, setPhases] = useState<Phase[]>([]);
  const [matchesByPhase, setMatchesByPhase] = useState<Record<number, Match[]>>({});
  const [rankings, setRankings] = useState<Ranking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const refetch = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    (async () => {
      setError(null);
      try {
        const cat = await getCategory(categoryId, invite);
        const [comp, registrationsPage, pairs, phaseList, rankingList] = await Promise.all([
          getCompetition(cat.competition_id, invite),
          listRegistrations(categoryId, invite),
          listMyPairs(),
          listPhases(categoryId, invite),
          listRankings(categoryId, invite),
        ]);

        const matches: Record<number, Match[]> = {};
        if (phaseList.length > 0) {
          const matchPages = await Promise.all(phaseList.map((phase) => listMatches(phase.id, invite)));
          phaseList.forEach((phase, index) => {
            matches[phase.id] = matchPages[index].data;
          });
        }

        setCategory(cat);
        setCompetition(comp);
        setRegistrations(registrationsPage.data);
        setMyPairs(pairs);
        setPhases(phaseList);
        setMatchesByPhase(matches);
        setRankings(rankingList);
      } catch {
        setError('No se pudo cargar la categoría.');
      } finally {
        setIsLoading(false);
      }
    })();
  }, [categoryId, invite, reloadKey]);

  const runMutation = useCallback(
    async (action: () => Promise<unknown>, failureMessage: string) => {
      setIsMutating(true);
      setError(null);
      try {
        await action();
        refetch();
      } catch (e) {
        // El motivo concreto que da la API (p. ej. "Hay 1 resultado pendiente de validar").
        const reason = e instanceof ApiError ? Object.values(e.errors ?? {})[0]?.[0] : undefined;
        setError(reason ?? failureMessage);
      } finally {
        setIsMutating(false);
      }
    },
    [refetch]
  );

  const confirmRegistration = useCallback(
    (registrationId: number) =>
      runMutation(
        () => updateRegistrationStatus(registrationId, 'confirmed'),
        'No se pudo confirmar la inscripción.'
      ),
    [runMutation]
  );

  const rejectRegistration = useCallback(
    (registrationId: number) =>
      runMutation(
        () => updateRegistrationStatus(registrationId, 'rejected'),
        'No se pudo rechazar la inscripción.'
      ),
    [runMutation]
  );

  const joinWithPair = useCallback(
    (pairId: number) =>
      runMutation(
        () => createRegistration(categoryId, { pair_id: pairId }, invite),
        'No se pudo completar la inscripción.'
      ),
    [runMutation, categoryId, invite]
  );

  const joinIndividually = useCallback(
    (playerId: number) =>
      runMutation(
        () => createRegistration(categoryId, { player_id: playerId }, invite),
        'No se pudo completar la inscripción.'
      ),
    [runMutation, categoryId, invite]
  );

  const formPairAndJoin = useCallback(
    (partnerId: number, name?: string) =>
      runMutation(async () => {
        const pair = await createPair(partnerId, name);
        await createRegistration(categoryId, { pair_id: pair.id }, invite);
      }, 'No se pudo formar la pareja e inscribirte.'),
    [runMutation, categoryId, invite]
  );

  const generateCalendar = useCallback(
    () =>
      runMutation(
        () => generateRoundRobin(categoryId),
        'No se pudo generar el calendario (¿hay al menos 2 parejas confirmadas?).'
      ),
    [runMutation, categoryId]
  );

  const createPlayoff = useCallback(
    (size: 4 | 8) => runMutation(() => createPlayoffRequest(categoryId, size), 'No se pudo crear el playoff.'),
    [runMutation, categoryId]
  );

  const createTournament = useCallback(
    (input: TournamentDrawInput) =>
      runMutation(() => createTournamentRequest(categoryId, input), 'No se pudo hacer el sorteo.'),
    [runMutation, categoryId]
  );

  const enterCircuit = useCallback(
    (partnerId: number, playerId?: number) =>
      runMutation(
        () => createCircuitRegistration(categoryId, { partner_id: partnerId, ...(playerId ? { player_id: playerId } : {}) }, invite),
        'No se pudo completar la inscripción.'
      ),
    [runMutation, categoryId, invite]
  );

  const acceptEntry = useCallback(
    (registrationId: number) => runMutation(() => acceptRegistration(registrationId), 'No se pudo aceptar la invitación.'),
    [runMutation]
  );

  const withdrawEntry = useCallback(
    (registrationId: number) => runMutation(() => deleteRegistration(registrationId), 'No se pudo borrar la inscripción.'),
    [runMutation]
  );

  const setFinalQualifiers = useCallback(
    (places: number) =>
      runMutation(() => updateCategory(categoryId, { final_qualifiers: places }), 'No se pudieron cambiar las plazas.'),
    [runMutation, categoryId]
  );

  return {
    setFinalQualifiers,
    enterCircuit,
    acceptEntry,
    withdrawEntry,
    createTournament,
    createPlayoff,
    category,
    competition,
    registrations,
    myPairs,
    phases,
    matchesByPhase,
    rankings,
    isLoading,
    isMutating,
    error,
    refetch,
    confirmRegistration,
    rejectRegistration,
    joinWithPair,
    joinIndividually,
    formPairAndJoin,
    generateCalendar,
  };
}
