import { apiFetch, withInvite } from './client';
import type {
  Category,
  CategoryInput,
  Match,
  MatchBooking,
  MatchBookingInput,
  MatchMessage,
  MatchSet,
  MatchStatus,
  Pair,
  Paginated,
  Phase,
  PlayoffBracket,
  TournamentDrawInput,
  TournamentOverview,
  PublicUserSummary,
  Ranking,
  Registration,
  RegistrationStatus,
} from './types';

export function createCategory(competitionId: number, input: CategoryInput): Promise<Category> {
  return apiFetch<Category>(`/competitions/${competitionId}/categories`, {
    method: 'POST',
    body: input,
  });
}

export function updateCategory(id: number, input: Partial<CategoryInput>): Promise<Category> {
  return apiFetch<Category>(`/categories/${id}`, { method: 'PUT', body: input });
}

export function getCategory(id: number, invite?: string): Promise<Category> {
  return apiFetch<Category>(withInvite(`/categories/${id}`, invite));
}

export function listRegistrations(categoryId: number, invite?: string): Promise<Paginated<Registration>> {
  return apiFetch<Paginated<Registration>>(withInvite(`/categories/${categoryId}/registrations`, invite));
}

/**
 * `invite`: mismo código del enlace que abrió la categoría. El servidor exige poder ver la
 * competición (participante o código correcto) para poder inscribirse en ella.
 */
export function createRegistration(
  categoryId: number,
  input: { pair_id: number } | { player_id: number },
  invite?: string
): Promise<Registration> {
  return apiFetch<Registration>(withInvite(`/categories/${categoryId}/registrations`, invite), {
    method: 'POST',
    body: input,
  });
}

export function updateRegistrationStatus(
  registrationId: number,
  status: RegistrationStatus
): Promise<Registration> {
  return apiFetch<Registration>(`/registrations/${registrationId}`, {
    method: 'PUT',
    body: { status },
  });
}

export function listMyPairs(): Promise<Pair[]> {
  return apiFetch<Pair[]>('/pairs');
}

export function createPair(partnerId: number, name?: string): Promise<Pair> {
  return apiFetch<Pair>('/pairs', {
    method: 'POST',
    body: name ? { partner_id: partnerId, name } : { partner_id: partnerId },
  });
}

export function searchUsers(query: string): Promise<PublicUserSummary[]> {
  return apiFetch<PublicUserSummary[]>(`/users?search=${encodeURIComponent(query)}`);
}

export function listPhases(categoryId: number, invite?: string): Promise<Phase[]> {
  return apiFetch<Phase[]>(withInvite(`/categories/${categoryId}/phases`, invite));
}

export function listMatches(phaseId: number, invite?: string): Promise<Paginated<Match>> {
  return apiFetch<Paginated<Match>>(withInvite(`/phases/${phaseId}/matches`, invite));
}

export function generateRoundRobin(categoryId: number): Promise<Phase[]> {
  return apiFetch<Phase[]>(`/categories/${categoryId}/round-robin`, { method: 'POST' });
}

export function getMatch(id: number): Promise<Match> {
  return apiFetch<Match>(`/matches/${id}`);
}

export function createMatchSet(
  matchId: number,
  input: { set_number: number; side1_games: number; side2_games: number }
): Promise<MatchSet> {
  return apiFetch<MatchSet>(`/matches/${matchId}/sets`, { method: 'POST', body: input });
}

export function updateMatchStatus(
  matchId: number,
  input: { status: MatchStatus; winner_side?: 1 | 2 }
): Promise<Match> {
  return apiFetch<Match>(`/matches/${matchId}`, { method: 'PUT', body: input });
}

export function listRankings(categoryId: number, invite?: string): Promise<Ranking[]> {
  return apiFetch<Ranking[]>(withInvite(`/categories/${categoryId}/rankings`, invite));
}

/** Un jugador del partido propone los sets; el partido queda pendiente de validar por un rival. */
export function proposeMatchResult(
  matchId: number,
  sets: { side1_games: number; side2_games: number }[]
): Promise<Match> {
  return apiFetch<Match>(`/matches/${matchId}/result-proposal`, { method: 'POST', body: { sets } });
}

/** Un rival (o el organizador) confirma el resultado propuesto: el partido pasa a completado. */
export function confirmMatchResult(matchId: number): Promise<Match> {
  return apiFetch<Match>(`/matches/${matchId}/result-proposal/confirm`, { method: 'POST' });
}

/** Rechaza (un rival) o retira (quien propuso) el resultado: el partido vuelve a programado. */
export function rejectMatchResult(matchId: number): Promise<Match> {
  return apiFetch<Match>(`/matches/${matchId}/result-proposal/reject`, { method: 'POST' });
}

/** Mensajes del chat de un partido, los más recientes primero (30 por página). */
export function listMatchMessages(matchId: number, page = 1): Promise<Paginated<MatchMessage>> {
  return apiFetch<Paginated<MatchMessage>>(`/matches/${matchId}/messages?page=${page}`);
}

export function sendMatchMessage(matchId: number, body: string): Promise<MatchMessage> {
  return apiFetch<MatchMessage>(`/matches/${matchId}/messages`, { method: 'POST', body: { body } });
}

export function deleteMatchMessage(messageId: number): Promise<void> {
  return apiFetch<void>(`/match-messages/${messageId}`, { method: 'DELETE' });
}

export function reportMatchMessage(messageId: number): Promise<{ message: string }> {
  return apiFetch<{ message: string }>(`/match-messages/${messageId}/report`, { method: 'POST' });
}

/** Reserva de pista del partido (día/hora, club, pista, enlace de Playtomic). `null` borra el campo. */
export function updateMatchBooking(matchId: number, input: MatchBookingInput): Promise<MatchBooking> {
  return apiFetch<MatchBooking>(`/matches/${matchId}/booking`, { method: 'PUT', body: input });
}

/** Clubes donde ya ha jugado el usuario, los más recientes primero (sugerencias). */
export function listMyClubs(): Promise<string[]> {
  return apiFetch<string[]>('/me/clubs');
}

export function getPlayoff(categoryId: number, invite?: string): Promise<PlayoffBracket> {
  return apiFetch<PlayoffBracket>(withInvite(`/categories/${categoryId}/playoff`, invite));
}

/** Playoff con las `size` primeras de la clasificación (solo el organizador). */
export function createPlayoff(categoryId: number, size: 4 | 8): Promise<PlayoffBracket> {
  return apiFetch<PlayoffBracket>(`/categories/${categoryId}/playoff`, { method: 'POST', body: { size } });
}

/** Solo mientras ningún partido del playoff tenga resultado. */
export function deletePlayoff(categoryId: number): Promise<void> {
  return apiFetch<void>(`/categories/${categoryId}/playoff`, { method: 'DELETE' });
}

export function getTournament(categoryId: number, invite?: string): Promise<TournamentOverview> {
  return apiFetch<TournamentOverview>(withInvite(`/categories/${categoryId}/tournament`, invite));
}

/** Sorteo del cuadro de un torneo (solo el organizador). */
export function createTournament(categoryId: number, input: TournamentDrawInput): Promise<TournamentOverview> {
  return apiFetch<TournamentOverview>(`/categories/${categoryId}/tournament`, { method: 'POST', body: input });
}

/** Deshace el sorteo, solo mientras ningún partido tenga resultado. */
export function deleteTournament(categoryId: number): Promise<void> {
  return apiFetch<void>(`/categories/${categoryId}/tournament`, { method: 'DELETE' });
}

/**
 * Inscripción en un torneo de circuito con un compañero, que tiene que aceptarla. El
 * organizador puede indicar también `player_id` para inscribir a otros (queda confirmada).
 */
export function createCircuitRegistration(
  categoryId: number,
  input: { partner_id: number; player_id?: number },
  invite?: string
): Promise<Registration> {
  return apiFetch<Registration>(withInvite(`/categories/${categoryId}/circuit-registrations`, invite), {
    method: 'POST',
    body: input,
  });
}

/** El compañero invitado acepta la inscripción en el torneo. */
export function acceptRegistration(registrationId: number): Promise<Registration> {
  return apiFetch<Registration>(`/registrations/${registrationId}/accept`, { method: 'POST' });
}

/** Borra la inscripción (borrarse, rechazar una invitación o, el organizador, quitar a una pareja). */
export function deleteRegistration(registrationId: number): Promise<void> {
  return apiFetch<void>(`/registrations/${registrationId}`, { method: 'DELETE' });
}

/** El organizador da por retirada a una pareja de un partido del cuadro: pasa el rival. */
export function retireFromMatch(matchId: number, side: 1 | 2): Promise<Match> {
  return apiFetch<Match>(`/matches/${matchId}/retirement`, { method: 'POST', body: { side } });
}
