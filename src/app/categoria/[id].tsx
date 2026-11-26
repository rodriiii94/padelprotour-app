import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { searchUsers } from '@/api/categories';
import type {
  Match,
  Pair,
  Phase,
  Registration,
  PublicUserSummary,
  RegistrationStatus,
  UserSummary,
} from '@/api/types';
import { MatchStatusBadge, ScoreRows } from '@/components/match/match-scoreboard';
import { CircuitEventPanel } from '@/components/circuit/circuit-event-panel';
import { TournamentDrawCard } from '@/components/competition/tournament-draw-card';
import { ActionChip } from '@/components/ui/action-chip';
import { Button } from '@/components/ui/button';
import { GlassPanel } from '@/components/ui/glass-panel';
import { SectionLabel } from '@/components/ui/section-label';
import { PlayerNames } from '@/components/ui/player-names';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { useAuth } from '@/hooks/use-auth';
import { useGoBack } from '@/hooks/use-go-back';
import { useCategoryDetail } from '@/hooks/use-category-detail';
import { useColors } from '@/hooks/use-theme';
import { bookingPlace } from '@/lib/booking';
import { confirmAction } from '@/lib/confirm';
import { FontFamilies, Radii, Spacing, Typography, type ColorPalette } from '@/theme/tokens';

const STATUS_LABEL: Record<RegistrationStatus, string> = {
  pending: 'Pendiente',
  confirmed: 'Confirmada',
  waitlisted: 'Lista de espera',
  rejected: 'Rechazada',
};

const makeStatusColor = (colors: ColorPalette): Record<RegistrationStatus, string> => ({
  pending: colors.secondaryContainer,
  confirmed: colors.primaryContainer,
  waitlisted: colors.onSurfaceVariant,
  rejected: colors.error,
});

const dateFormatter = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

function playerName(summary: UserSummary | undefined, fallbackId: number): string {
  return summary?.name ?? `Jugador #${fallbackId}`;
}

type PlayerRef = { id: number; name: string };

function pairPlayers(
  pair: Pick<Pair, 'player1' | 'player2' | 'player1_id' | 'player2_id'>
): PlayerRef[] {
  return [
    { id: pair.player1_id, name: playerName(pair.player1, pair.player1_id) },
    { id: pair.player2_id, name: playerName(pair.player2, pair.player2_id) },
  ];
}



export default function CategoryDetailScreen() {
  const { id, invite } = useLocalSearchParams<{ id: string; invite?: string }>();
  const router = useRouter();
  const goBack = useGoBack();
  const { user } = useAuth();
  const categoryId = Number(id);
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const statusColor = useMemo(() => makeStatusColor(colors), [colors]);
  const {
    category,
    competition,
    registrations,
    myPairs,
    phases,
    matchesByPhase,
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
    createPlayoff,
    createTournament,
    enterCircuit,
    acceptEntry,
    withdrawEntry,
    setFinalQualifiers,
  } = useCategoryDetail(categoryId, invite);

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  const isOrganizer = competition?.organizer_id === user?.id;
  const isIndividual = category?.registration_mode === 'individual_rotating';
  const myRegistration = registrations.find((r) =>
    isIndividual
      ? r.player_id === user?.id
      : r.pair_id !== null && myPairs.some((pair) => pair.id === r.pair_id)
  );
  const availablePairs = myPairs.filter(
    (pair) => !registrations.some((r) => r.pair_id === pair.id && r.status !== 'rejected')
  );
  const confirmedCount = registrations.filter((r) => r.status === 'confirmed').length;
  const inviteQuery = invite ? `?invite=${encodeURIComponent(invite)}` : '';
  // Los torneos de un circuito se juegan con cuadro, como un torneo, pero con su propia inscripción.
  const isCircuitEvent = !!category?.circuit_tier;
  const isTournament = competition?.type === 'tournament' || isCircuitEvent;
  // El playoff tiene su propia pantalla: el calendario muestra solo la liga.
  const leaguePhases = phases.filter((phase) => phase.type !== 'elimination_round');
  const hasPlayoff = leaguePhases.length < phases.length;
  // El playoff solo se puede crear con la liga terminada (todo con resultado confirmado).
  const unfinishedLeagueMatches = leaguePhases
    .flatMap((phase) => matchesByPhase[phase.id] ?? [])
    .filter((match) => match.status !== 'completed').length;

  const askCreatePlayoff = (size: 4 | 8) =>
    confirmAction({
      title: `Crear playoff de ${size}`,
      message: `Entrarán las ${size} primeras de la clasificación final de la liga.`,
      confirmLabel: 'Crear playoff',
      onConfirm: () => createPlayoff(size),
    });

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable onPress={goBack} hitSlop={12}>
          <MaterialIcons name="arrow-back" size={24} color={colors.onSurface} />
        </Pressable>
      </View>

      {isLoading && <ActivityIndicator color={colors.primaryContainer} style={styles.spinner} />}

      {error && (
        <GlassPanel style={styles.card}>
          <Text style={styles.body}>{error}</Text>
        </GlassPanel>
      )}

      {category && (
        <>
          <View>
            <Text style={styles.title}>{category.name}</Text>
            {competition && <Text style={styles.meta}>{competition.name}</Text>}
          </View>

          <View style={styles.topActions}>
            {isTournament ? (
              phases.length > 0 && (
                <ActionChip
                  icon="account-tree"
                  label="Ver cuadro"
                  tone="accent"
                  onPress={() => router.push(`/torneo/${categoryId}${inviteQuery}`)}
                />
              )
            ) : (
              <ActionChip
                icon="leaderboard"
                label="Ver clasificación"
                tone="accent"
                onPress={() => router.push(`/clasificacion/${categoryId}${inviteQuery}`)}
              />
            )}
            {isCircuitEvent && competition && (
              <ActionChip
                icon="leaderboard"
                label="Clasificación general"
                onPress={() => router.push(`/circuito/${competition.id}${inviteQuery}`)}
              />
            )}
            {!isTournament && hasPlayoff && (
              <ActionChip
                icon="emoji-events"
                label="Ver playoff"
                tone="accent"
                onPress={() => router.push(`/playoff/${categoryId}${inviteQuery}`)}
              />
            )}
          </View>

          {isCircuitEvent && (
            <CircuitEventPanel
              category={category}
              registrations={registrations}
              userId={user?.id}
              isOrganizer={isOrganizer}
              hasDraw={phases.length > 0}
              isMutating={isMutating}
              onEnter={enterCircuit}
              onAccept={acceptEntry}
              onWithdraw={withdrawEntry}
              onDraw={() => createTournament({ format: 'elimination', seeding: 'draw' })}
              onSetFinalQualifiers={setFinalQualifiers}
            />
          )}

          {!isCircuitEvent && (category.match_format || category.slots) && (
            <View style={styles.pills}>
              {category.match_format && (
                <InfoPill icon="sports-tennis" label={category.match_format} />
              )}
              {category.slots && <InfoPill icon="groups" label={`${category.slots} plazas`} />}
            </View>
          )}

          {isCircuitEvent ? null : myRegistration ? (
            <GlassPanel style={styles.card}>
              <View style={styles.rowBetween}>
                <SectionLabel icon="how-to-reg" label="Tu inscripción" />
                <View
                  style={[styles.statusPill, { borderColor: statusColor[myRegistration.status] + '80' }]}>
                  <Text style={[styles.statusPillLabel, { color: statusColor[myRegistration.status] }]}>
                    {STATUS_LABEL[myRegistration.status]}
                  </Text>
                </View>
              </View>
            </GlassPanel>
          ) : isIndividual ? (
            <GlassPanel style={styles.card}>
              <SectionLabel icon="person-add-alt" label="Únete" />
              <Text style={styles.meta}>
                En esta liga te inscribes tú solo: las parejas rotan en cada jornada.
              </Text>
              <ActionChip
                icon="check"
                label="Inscribirme"
                tone="accent"
                disabled={isMutating || !user}
                onPress={() => user && joinIndividually(user.id)}
              />
            </GlassPanel>
          ) : (
            <JoinSection
              availablePairs={availablePairs}
              isMutating={isMutating}
              onJoinWithPair={joinWithPair}
              onFormPairAndJoin={formPairAndJoin}
            />
          )}

          {isOrganizer && !isCircuitEvent && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Inscripciones</Text>
              {registrations.length === 0 ? (
                <GlassPanel style={styles.card}>
                  <Text style={styles.body}>Todavía no hay inscripciones.</Text>
                </GlassPanel>
              ) : (
                <View style={styles.list}>
                  {registrations.map((registration) => (
                    <RegistrationRow
                      key={registration.id}
                      registration={registration}
                      isMutating={isMutating}
                      onConfirm={() => confirmRegistration(registration.id)}
                      onReject={() => rejectRegistration(registration.id)}
                    />
                  ))}
                </View>
              )}

              {isTournament && phases.length === 0 && (
                <TournamentDrawCard
                  confirmedRegistrations={registrations.filter((r) => r.status === 'confirmed')}
                  isMutating={isMutating}
                  onDraw={createTournament}
                />
              )}

              {!isTournament && phases.length === 0 && (
                <GlassPanel style={styles.card}>
                  <Text style={styles.cardTitle}>Calendario</Text>
                  <Text style={styles.body}>
                    {confirmedCount < 2
                      ? 'Necesitas al menos 2 parejas confirmadas para generar el calendario.'
                      : 'Genera el calendario round-robin para esta categoría.'}
                  </Text>
                  <Button
                    title={isMutating ? 'Generando…' : 'Generar calendario'}
                    onPress={generateCalendar}
                    disabled={isMutating || confirmedCount < 2}
                  />
                </GlassPanel>
              )}

              {!isTournament && !isIndividual && leaguePhases.length > 0 && !hasPlayoff && (
                <GlassPanel style={styles.card}>
                  <Text style={styles.cardTitle}>Playoff (opcional)</Text>
                  <Text style={styles.body}>
                    Al acabar la liga, enfrenta a las mejores en eliminatorias a partido único: 1º contra 4º y 2º
                    contra 3º (o hasta cuartos con 8). El ganador de la final es el campeón.
                  </Text>
                  {unfinishedLeagueMatches > 0 && (
                    <Text style={styles.body}>
                      Disponible cuando termine la liga:{' '}
                      {unfinishedLeagueMatches === 1
                        ? 'queda 1 partido sin resultado confirmado.'
                        : `quedan ${unfinishedLeagueMatches} partidos sin resultado confirmado.`}
                    </Text>
                  )}
                  <View style={styles.topActions}>
                    {([4, 8] as const).map((size) => (
                      <ActionChip
                        key={size}
                        icon="emoji-events"
                        label={`Playoff de ${size}`}
                        disabled={isMutating || confirmedCount < size || unfinishedLeagueMatches > 0}
                        onPress={() => askCreatePlayoff(size)}
                      />
                    ))}
                  </View>
                </GlassPanel>
              )}
            </View>
          )}

          {leaguePhases.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Calendario</Text>
              <View style={styles.list}>
                {leaguePhases.map((phase) => (
                  <PhaseSection
                    key={phase.id}
                    phase={phase}
                    matches={matchesByPhase[phase.id] ?? []}
                    isOrganizer={isOrganizer}
                    currentUserId={user?.id}
                  />
                ))}
              </View>
            </View>
          )}
        </>
      )}
    </Screen>
  );
}

function InfoPill({ icon, label }: { icon: 'sports-tennis' | 'groups'; label: string }) {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <View style={styles.infoPill}>
      <MaterialIcons name={icon} size={14} color={colors.onSurfaceVariant} />
      <Text style={styles.infoPillLabel}>{label}</Text>
    </View>
  );
}

function JoinSection({
  availablePairs,
  isMutating,
  onJoinWithPair,
  onFormPairAndJoin,
}: {
  availablePairs: Pair[];
  isMutating: boolean;
  onJoinWithPair: (pairId: number) => void;
  onFormPairAndJoin: (partnerId: number, name?: string) => void;
}) {
  const [showSearch, setShowSearch] = useState(false);
  const [query, setQuery] = useState('');
  const [pairName, setPairName] = useState('');
  const [results, setResults] = useState<PublicUserSummary[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  async function handleSearch() {
    if (query.trim().length < 2) return;
    setIsSearching(true);
    setSearchError(null);
    try {
      setResults(await searchUsers(query.trim()));
    } catch {
      setSearchError('No se pudo buscar jugadores.');
    } finally {
      setIsSearching(false);
    }
  }

  return (
    <GlassPanel style={styles.card}>
      <SectionLabel icon="person-add-alt" label="Únete" />

      {availablePairs.map((pair) => (
        <View key={pair.id} style={styles.rowBetween}>
          {pair.name ? (
            <Text style={styles.meta}>{pair.name}</Text>
          ) : (
            <PlayerNames style={styles.meta} players={pairPlayers(pair)} />
          )}
          <ActionChip
            label="Inscribir"
            tone="accent"
            fill={false}
            disabled={isMutating}
            onPress={() => onJoinWithPair(pair.id)}
          />
        </View>
      ))}

      {!showSearch ? (
        <ActionChip icon="person-add" label="Formar nueva pareja" onPress={() => setShowSearch(true)} />
      ) : (
        <View style={{ gap: Spacing.xs }}>
          <TextField
            placeholder="Buscar por nombre"
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={handleSearch}
            autoCapitalize="none"
          />
          <ActionChip
            icon="search"
            label={isSearching ? 'Buscando…' : 'Buscar'}
            onPress={handleSearch}
            disabled={isSearching || query.trim().length < 2}
          />
          {searchError && <Text style={styles.error}>{searchError}</Text>}
          {results.length > 0 && (
            <TextField
              placeholder="Nombre de la pareja (opcional)"
              value={pairName}
              onChangeText={setPairName}
            />
          )}
          {results.map((result) => (
            <View key={result.id} style={styles.rowBetween}>
              <PlayerNames style={styles.meta} players={[{ id: result.id, name: result.name }]} />
              <ActionChip
                label="Formar pareja"
                tone="accent"
                fill={false}
                disabled={isMutating}
                onPress={() => onFormPairAndJoin(result.id, pairName.trim() || undefined)}
              />
            </View>
          ))}
        </View>
      )}
    </GlassPanel>
  );
}

function RegistrationRow({
  registration,
  isMutating,
  onConfirm,
  onReject,
}: {
  registration: Registration;
  isMutating: boolean;
  onConfirm: () => void;
  onReject: () => void;
}) {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const statusColor = useMemo(() => makeStatusColor(colors), [colors]);
  const fallbackLabel = registration.pair_id
    ? `Pareja #${registration.pair_id}`
    : `Jugador #${registration.player_id}`;

  return (
    <GlassPanel style={styles.card}>
      <View style={styles.rowBetween}>
        <View style={[styles.row, { flex: 1 }]}>
          <MaterialIcons name="groups" size={20} color={colors.onSurfaceVariant} />
          <View style={{ flex: 1 }}>
            {registration.pair ? (
              registration.pair.name ? (
                <>
                  <Text style={styles.registrationName} numberOfLines={2}>
                    {registration.pair.name}
                  </Text>
                  <PlayerNames style={styles.meta} players={pairPlayers(registration.pair)} />
                </>
              ) : (
                <PlayerNames style={styles.registrationName} players={pairPlayers(registration.pair)} />
              )
            ) : registration.player ? (
              <PlayerNames style={styles.registrationName} players={[registration.player]} />
            ) : (
              <Text style={styles.registrationName} numberOfLines={2}>
                {fallbackLabel}
              </Text>
            )}
          </View>
        </View>
        <View
          style={[
            styles.statusPill,
            { borderColor: statusColor[registration.status] + '80' },
          ]}>
          <Text style={[styles.statusPillLabel, { color: statusColor[registration.status] }]}>
            {STATUS_LABEL[registration.status]}
          </Text>
        </View>
      </View>
      {registration.status === 'pending' && (
        <View style={styles.actionsRow}>
          <ActionChip label="Rechazar" tone="danger" fill={false} disabled={isMutating} onPress={onReject} />
          <ActionChip label="Confirmar" tone="accent" fill={false} disabled={isMutating} onPress={onConfirm} />
        </View>
      )}
    </GlassPanel>
  );
}

function MatchRow({
  match,
  isFirst,
  isOrganizer,
  currentUserId,
}: {
  match: Match;
  isFirst: boolean;
  isOrganizer: boolean;
  currentUserId?: number;
}) {
  const router = useRouter();
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <Pressable
      onPress={() => router.push(`/partido/${match.id}?isOrganizer=${isOrganizer ? '1' : '0'}`)}
      style={({ pressed }) => [styles.matchCard, !isFirst && styles.matchCardGap, pressed && styles.matchPressed]}>
      <View style={styles.matchHeader}>
        <MatchStatusBadge status={match.status} small />
        <View style={styles.matchWhen}>
          <MaterialIcons name="location-on" size={13} color={colors.onSurfaceVariant} />
          <Text style={styles.matchMeta} numberOfLines={1}>
            {bookingPlace(match) ?? 'Pista sin asignar'}
            {match.scheduled_at ? ` · ${dateFormatter.format(new Date(match.scheduled_at))}` : ''}
          </Text>
        </View>
      </View>
      <ScoreRows match={match} compact currentUserId={currentUserId} />
    </Pressable>
  );
}

function PhaseSection({
  phase,
  matches,
  isOrganizer,
  currentUserId,
}: {
  phase: Phase;
  matches: Match[];
  isOrganizer: boolean;
  currentUserId?: number;
}) {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <GlassPanel style={styles.card}>
      <SectionLabel icon="event" label={phase.name} />
      {matches.map((match, index) => (
        <MatchRow
          key={match.id}
          match={match}
          isFirst={index === 0}
          isOrganizer={isOrganizer}
          currentUserId={currentUserId}
        />
      ))}
    </GlassPanel>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    matchCard: {
      paddingVertical: Spacing.xs,
    },
    matchCardGap: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.glassBorder,
      paddingTop: Spacing.xs + 2,
    },
    matchPressed: {
      opacity: 0.7,
    },
    matchHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.xs,
      marginBottom: 2,
    },
    matchWhen: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      flexShrink: 1,
    },
    registrationName: {
      fontFamily: FontFamilies.bodyBold,
      fontSize: 16,
      lineHeight: 22,
      color: colors.primary,
      flexShrink: 1,
    },
    topActions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: Spacing.xs,
    },
    pills: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: Spacing.xs,
    },
    infoPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 6,
      paddingHorizontal: Spacing.xs + 4,
      borderRadius: Radii.full,
      borderWidth: 1,
      borderColor: colors.glassBorder,
      backgroundColor: colors.glassFill,
    },
    infoPillLabel: {
      ...Typography.bodySm,
      color: colors.onSurfaceVariant,
    },
    header: {
      flexDirection: 'row',
    },
    spinner: {
      marginTop: Spacing.lg,
    },
    title: {
      ...Typography.headlineLg,
      color: colors.primary,
    },
    meta: {
      ...Typography.bodySm,
      color: colors.onSurfaceVariant,
    },
    body: {
      ...Typography.bodySm,
      color: colors.onSurfaceVariant,
    },
    card: {
      padding: Spacing.sm,
      gap: Spacing.xs,
    },
    cardTitle: {
      ...Typography.headlineSm,
      color: colors.primary,
      flexShrink: 1,
    },
    section: {
      gap: Spacing.sm,
    },
    sectionTitle: {
      ...Typography.headlineSm,
      color: colors.primary,
    },
    list: {
      gap: Spacing.sm,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.base,
    },
    rowBetween: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: Spacing.sm,
    },
    actionsRow: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: Spacing.xs,
      marginTop: Spacing.xs,
      paddingTop: Spacing.xs,
      borderTopWidth: 1,
      borderTopColor: colors.glassBorder,
    },
    statusPill: {
      borderWidth: 1,
      borderRadius: Radii.full,
      paddingHorizontal: Spacing.xs,
      paddingVertical: 3,
    },
    statusPillLabel: {
      ...Typography.labelCaps,
      fontSize: 11,
    },
    matchMeta: {
      ...Typography.bodySm,
      color: colors.onSurfaceVariant,
      fontSize: 13,
    },
    error: {
      ...Typography.bodySm,
      color: colors.error,
    },
  });
