/** Types derived from openapi.yaml's `AuthToken` and `User` schemas. */

export type PreferredSide = 'right' | 'left' | 'both';
export type DominantHand = 'right' | 'left';
export type AvatarColor = 'lime' | 'orange' | 'sky' | 'violet' | 'rose' | 'teal';
export type SocialNetwork = 'instagram' | 'tiktok' | 'x' | 'youtube' | 'facebook';
/** Network => user handle (no URL, no leading @). */
export type SocialLinks = Partial<Record<SocialNetwork, string>>;
export type AchievementKey = 'first_win' | 'matches_10' | 'matches_50' | 'win_streak_5' | 'champion';

/** Profile data shared by the own account and the public profile. */
export interface ProfileFields {
  level: string | null;
  club: string | null;
  city: string | null;
  bio: string | null;
  preferred_side: PreferredSide | null;
  dominant_hand: DominantHand | null;
  avatar_color: AvatarColor | null;
  avatar_emoji: string | null;
  /** Foto de perfil (512x512); si existe, sustituye al avatar de color/emoji. */
  avatar_url: string | null;
  racket: string | null;
  motto: string | null;
  /** Slots like "mon-evening" (day x morning/afternoon/evening). */
  availability: string[] | null;
  social_links: SocialLinks | null;
}

/** The authenticated user's own account — the only place the email is ever returned. */
export interface User extends ProfileFields {
  /** false: la cuenta solo entra con Google/Apple. */
  has_password?: boolean;
  id: number;
  name: string;
  email: string;
  /** When the name can be changed again; null/absent = can change it now. */
  name_change_available_at?: string | null;
  /** null: todavía no ha aceptado las normas de uso (la app se lo pide antes de seguir). */
  terms_accepted_at: string | null;
  created_at: string;
  updated_at: string;
}

/** Body of `PUT /me` — send only what changes. */
export type ProfileInput = Partial<ProfileFields> & { name?: string };

/** What a player search returns about someone else. Never includes the email. */
export interface PublicUserSummary {
  id: number;
  name: string;
  level: string | null;
  club: string | null;
  city: string | null;
  avatar_color: AvatarColor | null;
  avatar_emoji: string | null;
  avatar_url: string | null;
}

export interface MatchMessage {
  id: number;
  body: string;
  created_at: string;
  author: PublicUserSummary;
}

export interface PlayerStats {
  matches_played: number;
  wins: number;
  losses: number;
  win_rate: number | null;
  current_streak: number;
  best_streak: number;
  sets_won: number;
  sets_lost: number;
  games_won: number;
  games_lost: number;
  competitions_played: number;
}

/** `GET /users/{id}` — public to any authenticated user, never includes the email. */
export interface PlayerProfile extends ProfileFields {
  id: number;
  name: string;
  created_at: string;
  stats: PlayerStats;
  achievements: AchievementKey[];
  usual_partner: { id: number; name: string; matches: number } | null;
  followers_count: number;
  following_count: number;
  is_following: boolean;
  /** Lo has bloqueado: no ves sus mensajes. */
  is_blocked: boolean;
}

export interface AuthToken {
  token: string;
  user: User;
}

/** `POST /register` no longer logs the user in — the account still needs email verification. */
export interface RegisterResult {
  message: string;
  user: User;
}

export type CompetitionType = 'tournament' | 'league' | 'circuit';

export interface Competition {
  id: number;
  type: CompetitionType;
  name: string;
  venue: string | null;
  start_date: string | null;
  end_date: string | null;
  registration_closes_at: string | null;
  organizer_id: number;
  is_private: boolean;
  /** Solo ligas ("ida y vuelta"): siempre false en un torneo, aunque se envíe true. */
  double_round: boolean;
  /** Solo circuitos: la tabla de puntos que ha cambiado el organizador (null: la predefinida). */
  circuit_points?: CircuitPointsTable | null;
  /**
   * Only present when the caller is the organizer (key absent entirely
   * for anyone else); can still be `null` for competitions created
   * before this field existed.
   */
  invite_token?: string | null;
  /** Solo en GET /me/competitions: juegas en ella (aunque además la organices). */
  is_playing?: boolean;
  /** Set by POST /competitions/{id}/cancel. Null means active. */
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CompetitionInput {
  type: CompetitionType;
  name: string;
  venue?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  registration_closes_at?: string | null;
  is_private?: boolean;
  /** Solo ligas: cada pareja se enfrenta dos veces (ida y vuelta). Se ignora en un torneo. */
  double_round?: boolean;
  /** Solo circuitos: todas las rondas. */
  circuit_points?: CircuitPointsTable;
}

export type RegistrationMode = 'fixed_pair' | 'individual_rotating' | null;

export interface Category {
  id: number;
  competition_id: number;
  name: string;
  match_format: string | null;
  slots: number | null;
  registration_mode: RegistrationMode;
  /** Formato del cuadro de un torneo, desde el sorteo; null en ligas y antes del sorteo. */
  tournament_format?: TournamentFormat | null;
  /** Solo en circuitos: tipo de torneo. */
  circuit_tier?: CircuitTier | null;
  /** Solo en circuitos: fin del plazo de inscripción del torneo. */
  registration_closes_at?: string | null;
  /** Solo en la Master Final: puestos de la clasificación que pueden inscribirse. */
  final_qualifiers?: number | null;
  created_at: string;
  updated_at: string;
}

export interface CategoryInput {
  name: string;
  match_format?: string | null;
  slots?: number | null;
  registration_mode?: RegistrationMode;
  circuit_tier?: CircuitTier;
  registration_closes_at?: string;
  final_qualifiers?: number | null;
}

export type RegistrationStatus = 'pending' | 'confirmed' | 'waitlisted' | 'rejected';

/** Minimal player data embedded in Pair/Registration/Match — GET only, absent on POST/PUT responses. */
export interface UserSummary {
  id: number;
  name: string;
}

export interface Pair {
  id: number;
  player1_id: number;
  player2_id: number;
  player1?: UserSummary;
  player2?: UserSummary;
  name: string | null;
  created_at: string;
  updated_at: string;
}

export interface Registration {
  id: number;
  category_id: number;
  pair_id: number | null;
  player_id: number | null;
  status: RegistrationStatus;
  /** Quién hizo la inscripción; en un circuito, su compañero es quien la acepta. */
  registered_by?: number | null;
  /** Present (with player1/player2 embedded) only when pair_id is set, GET only. */
  pair?: Pair;
  /** Present only when player_id is set, GET only. */
  player?: UserSummary;
  created_at: string;
  updated_at: string;
}

export type PhaseType = 'group' | 'elimination_round' | 'matchday';

export interface Phase {
  id: number;
  category_id: number;
  type: PhaseType;
  name: string;
  order: number;
  created_at: string;
  updated_at: string;
}

export type MatchStatus = 'scheduled' | 'in_progress' | 'pending_validation' | 'completed';

export interface MatchSet {
  id: number;
  match_id: number;
  set_number: number;
  side1_games: number;
  side2_games: number;
}

export interface Match {
  id: number;
  phase_id: number;
  side1_player1_id: number;
  side1_player2_id: number;
  side2_player1_id: number;
  side2_player2_id: number;
  /**
   * Embedded on GET (index/show, result-proposal responses and round-robin
   * generation) only — richer than the plain UserSummary in Pair/Registration,
   * avatar included, so the calendar can show a photo next to each name.
   */
  side1_player1?: PublicUserSummary;
  side1_player2?: PublicUserSummary;
  side2_player1?: PublicUserSummary;
  side2_player2?: PublicUserSummary;
  scheduled_at: string | null;
  court: string | null;
  /** Club de la reserva de pista (se apunta a mano, ver `updateMatchBooking`). */
  club?: string | null;
  /** Enlace al partido en Playtomic; solo se abre, la app no lee nada de él. */
  playtomic_url?: string | null;
  status: MatchStatus;
  winner_side: 1 | 2 | null;
  /** Lado que se retiró: el rival gana sin sets. */
  retired_side?: 1 | 2 | null;
  /** Hueco del partido en su ronda de playoff (0, 1…); null fuera del playoff. */
  bracket_position?: number | null;
  /** Quién propuso el resultado mientras el partido está en `pending_validation`. */
  result_proposed_by?: number | null;
  /** Cuándo se propuso; 12 h después, sin respuesta, se confirma solo. */
  result_proposed_at?: string | null;
  match_sets?: MatchSet[];
}

export interface MatchBookingInput {
  scheduled_at: string | null;
  club: string | null;
  court: string | null;
  playtomic_url: string | null;
}

export type MatchBooking = MatchBookingInput & { id: number };

export interface Ranking {
  id: number;
  category_id: number;
  pair_id: number | null;
  player_id: number | null;
  points: number;
  position: number;
  /** Partidos completados que cuentan para la clasificación (fases de grupo y jornadas). */
  played: number;
  won: number;
  lost: number;
  sets_won: number;
  sets_lost: number;
  games_won: number;
  games_lost: number;
  calculated_at: string;
  /** Embebidos en GET /categories/{id}/rankings: la pareja con sus jugadores, o el jugador. */
  pair?: Pair | null;
  player?: UserSummary | null;
  /** Solo en GET /categories/{id}/rankings: últimos 5 resultados que puntúan, del más antiguo al más reciente. */
  form?: FormResult[];
  /** Solo en GET /categories/{id}/rankings: sus partidos; primero los jugados por fecha, luego los pendientes. */
  matches?: StandingMatch[];
}

export type FormResult = 'W' | 'L';

/** Un partido visto desde una fila de la clasificación. */
export interface StandingMatch {
  id: number;
  phase: string;
  status: MatchStatus;
  scheduled_at: string | null;
  club: string | null;
  court: string | null;
  /** Nombre de la pareja rival, o sus dos jugadores ("Ana / Luis"). */
  opponent: string;
  /** Compañero en ese partido; solo en ligas individuales con rotación. */
  partner: string | null;
  /** null hasta que el resultado está confirmado. */
  result: 'won' | 'lost' | null;
  /** Sets con los juegos propios primero ("6-3 7-5"); existe desde que se propone el resultado. */
  score: string | null;
}

export interface Paginated<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface ApiErrorBody {
  message: string;
  errors?: Record<string, string[]>;
}

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(status: number, body: ApiErrorBody) {
    super(body.message);
    this.status = status;
    this.errors = body.errors;
  }
}

/** Una pareja en un hueco del cuadro, o el texto de quién llegará si aún no se sabe. */
export type PlayoffSide =
  | { seed: number | null; pair_id: number | null; name: string; placeholder?: undefined }
  | { placeholder: string; seed?: undefined; pair_id?: undefined; name?: undefined };

export interface PlayoffSlot {
  position: number;
  /** null hasta que se conocen las dos parejas. */
  match_id: number | null;
  status: MatchStatus | null;
  /** Cuando el resultado está confirmado. */
  winner_side: 1 | 2 | null;
  scheduled_at: string | null;
  /** Juegos del lado 1 primero: "6-3 7-5". */
  score: string | null;
  /** Lado que se retiró (el otro pasó sin sets). */
  retired_side?: 1 | 2 | null;
  sides: [PlayoffSide, PlayoffSide];
}

export interface PlayoffRound {
  phase_id: number;
  name: string;
  matches: PlayoffSlot[];
}

/** `GET /categories/{id}/playoff` */
export interface PlayoffBracket {
  size: 4 | 8;
  champion: { pair_id: number; name: string } | null;
  rounds: PlayoffRound[];
}

export type TournamentFormat = 'elimination' | 'groups';

/** Una fila de la tabla de un grupo de torneo. */
export interface GroupStanding {
  position: number;
  pair_id: number;
  name: string;
  /** Nombre propio de la pareja, si lo tiene. */
  pair_name: string | null;
  players: string[];
  points: number;
  played: number;
  won: number;
  lost: number;
  sets_won: number;
  sets_lost: number;
  games_won: number;
  games_lost: number;
  /** Entre las dos primeras: pasa al cuadro final. */
  qualifies: boolean;
}

/** `GET /categories/{id}/tournament` */
export interface TournamentOverview {
  format: TournamentFormat;
  /** Vacío en eliminación directa. */
  groups: { phase_id: number; name: string; standings: GroupStanding[] }[];
  /** En formato de grupos, null hasta que se confirma el último partido de grupos. */
  bracket: PlayoffBracket | null;
}

export interface TournamentDrawInput {
  format: TournamentFormat;
  seeding: 'draw' | 'manual';
  /** Con orden manual: todas las parejas confirmadas, la mejor primero. */
  pair_ids?: number[];
}

export type CircuitTier = 'regular' | 'major' | 'final';

export type CircuitRound = 'champion' | 'final' | 'semifinal' | 'quarterfinal' | 'round_of_16' | 'participation';

/** Puntos por ronda alcanzada en un torneo normal (Major y Master Final valen el doble). */
export type CircuitPointsTable = Record<CircuitRound, number>;

export type CircuitEventStatus = 'registration_open' | 'registration_closed' | 'in_play' | 'finished';

export interface CircuitEvent {
  id: number;
  name: string;
  circuit_tier: CircuitTier;
  registration_closes_at: string | null;
  final_qualifiers: number | null;
  status: CircuitEventStatus;
  confirmed_pairs: number;
  /** Nombre de la pareja campeona, cuando se ha jugado la final. */
  champion: string | null;
}

export interface CircuitStanding {
  position: number;
  player: PublicUserSummary;
  points: number;
  /** Torneos jugados. */
  played: number;
  /** Torneos ganados. */
  won: number;
  /** Mejor resultado en un torneo (puntos). */
  best: number;
  results: { category_id: number; points: number; result: CircuitRound }[];
}

/** `GET /competitions/{id}/circuit` */
export interface CircuitOverview {
  points_table: CircuitPointsTable;
  final_qualifiers: number;
  events: CircuitEvent[];
  standings: CircuitStanding[];
}
