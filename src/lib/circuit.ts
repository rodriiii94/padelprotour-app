import type { CircuitEventStatus, CircuitPointsTable, CircuitRound, CircuitTier } from '@/api/types';

/** Mismos valores que la API cuando el organizador no ha cambiado la tabla. */
export const DEFAULT_CIRCUIT_POINTS: CircuitPointsTable = {
  champion: 100,
  final: 60,
  semifinal: 35,
  quarterfinal: 20,
  round_of_16: 10,
  participation: 5,
};

/** De la mejor ronda a la peor, para pintar la tabla. */
export const CIRCUIT_ROUNDS: CircuitRound[] = [
  'champion',
  'final',
  'semifinal',
  'quarterfinal',
  'round_of_16',
  'participation',
];

export const ROUND_LABEL: Record<CircuitRound, string> = {
  champion: 'Campeón',
  final: 'Finalista',
  semifinal: 'Semifinales',
  quarterfinal: 'Cuartos',
  round_of_16: 'Octavos',
  participation: 'Participación',
};

export const TIER_LABEL: Record<CircuitTier, string> = {
  regular: 'Normal',
  major: 'Major',
  final: 'Master Final',
};

/** Major y Master Final valen el doble. */
export const TIER_MULTIPLIER: Record<CircuitTier, number> = { regular: 1, major: 2, final: 2 };

export const EVENT_STATUS_LABEL: Record<CircuitEventStatus, string> = {
  registration_open: 'Inscripción abierta',
  registration_closed: 'Inscripción cerrada',
  in_play: 'En juego',
  finished: 'Terminada',
};

/** Mínimo de parejas confirmadas para sortear el cuadro de un torneo (como la API). */
export const CIRCUIT_MIN_PAIRS = 4;

export const MAX_BRACKET_PAIRS = 32;

const deadlineFormatter = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatDeadline(date: string): string {
  return deadlineFormatter.format(new Date(date));
}
