import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { updateCompetition } from '@/api/competitions';
import { ApiError, type CircuitOverview, type CircuitStanding } from '@/api/types';
import { PointsTableEditor, fromDraft, toDraft, type PointsDraft } from '@/components/circuit/points-table-editor';
import { ActionChip } from '@/components/ui/action-chip';
import { Avatar } from '@/components/ui/avatar';
import { GlassPanel } from '@/components/ui/glass-panel';
import { PlayerNames } from '@/components/ui/player-names';
import { Screen } from '@/components/ui/screen';
import { useAuth } from '@/hooks/use-auth';
import { useCircuit } from '@/hooks/use-circuit';
import { useGoBack } from '@/hooks/use-go-back';
import { useColors } from '@/hooks/use-theme';
import { CIRCUIT_ROUNDS, ROUND_LABEL } from '@/lib/circuit';
import { FontFamilies, Spacing, Typography, type ColorPalette } from '@/theme/tokens';

/** Clasificación general de un circuito, por jugador, y su tabla de puntos. */
export default function CircuitStandingsScreen() {
  const { id, invite } = useLocalSearchParams<{ id: string; invite?: string }>();
  const goBack = useGoBack();
  const { user } = useAuth();
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { competition, circuit, isLoading, error, refetch } = useCircuit(Number(id), invite);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  const isOrganizer = user !== null && competition?.organizer_id === user.id;
  const eventNames = new Map(circuit?.events.map((event) => [event.id, event.name]));

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable onPress={goBack} hitSlop={12} accessibilityRole="button" accessibilityLabel="Volver">
          <MaterialIcons name="arrow-back" size={24} color={colors.onSurface} />
        </Pressable>
      </View>

      <View>
        <Text role="heading" aria-level={1} style={styles.title}>
          Clasificación general
        </Text>
        {competition && <Text style={styles.meta}>{competition.name}</Text>}
      </View>

      {isLoading && <ActivityIndicator color={colors.primaryContainer} style={styles.spinner} />}

      {error && (
        <GlassPanel style={styles.card}>
          <Text style={styles.body}>{error}</Text>
        </GlassPanel>
      )}

      {circuit && circuit.standings.length === 0 && (
        <GlassPanel style={styles.card}>
          <Text style={styles.body}>Aún no hay puntos: aparecerán en cuanto se sortee el cuadro del primer torneo.</Text>
        </GlassPanel>
      )}

      {circuit && circuit.standings.length > 0 && (
        <GlassPanel style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.headerCell, styles.nameCell]}>JUGADOR</Text>
            <Text style={[styles.headerCell, styles.statCell]}>PJ</Text>
            <Text style={[styles.headerCell, styles.statCell]}>G</Text>
            <Text style={[styles.headerCell, styles.pointsCell]}>PTS</Text>
          </View>
          {circuit.standings.map((row) => (
            <StandingRow
              key={row.player.id}
              row={row}
              qualifies={row.position <= circuit.final_qualifiers}
              isMine={row.player.id === user?.id}
              isExpanded={expandedId === row.player.id}
              eventNames={eventNames}
              onToggle={() => setExpandedId((current) => (current === row.player.id ? null : row.player.id))}
            />
          ))}
        </GlassPanel>
      )}

      {circuit && circuit.standings.length > 0 && (
        <Text style={styles.note}>
          PJ: torneos jugados · G: torneos ganados. En verde, los {circuit.final_qualifiers} primeros, que irían a la
          Master Final. Empates: más torneos ganados, mejor resultado y más torneos jugados. Toca a un jugador para ver
          sus puntos en cada torneo.
        </Text>
      )}

      {circuit && competition && (
        <PointsCard circuit={circuit} isOrganizer={isOrganizer} competitionId={competition.id} onSaved={refetch} />
      )}
    </Screen>
  );
}

function StandingRow({
  row,
  qualifies,
  isMine,
  isExpanded,
  eventNames,
  onToggle,
}: {
  row: CircuitStanding;
  qualifies: boolean;
  isMine: boolean;
  isExpanded: boolean;
  eventNames: Map<number, string>;
  onToggle: () => void;
}) {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <View style={[styles.rowWrap, qualifies && styles.qualifies]}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: isExpanded }}
        accessibilityLabel={`${row.position}º: ${row.player.name}, ${row.points} puntos, ${row.played} torneos jugados y ${row.won} ganados`}
        style={styles.row}>
        <View style={[styles.nameCell, styles.nameLine]}>
          <Text style={[styles.position, qualifies && styles.positionQualifies]}>{row.position}</Text>
          <Avatar
            name={row.player.name}
            imageUrl={row.player.avatar_url}
            color={row.player.avatar_color}
            emoji={row.player.avatar_emoji}
            size={26}
          />
          <Text style={[styles.name, isMine && styles.mine]} numberOfLines={1}>
            {row.player.name}
          </Text>
        </View>
        <Text style={[styles.cell, styles.statCell]}>{row.played}</Text>
        <Text style={[styles.cell, styles.statCell]}>{row.won}</Text>
        <Text style={[styles.points, styles.pointsCell]}>{row.points}</Text>
      </Pressable>
      {isExpanded && (
        <View style={styles.results}>
          <PlayerNames style={styles.link} players={[{ id: row.player.id, name: 'Ver perfil' }]} />
          {row.results.map((result) => (
            <View key={result.category_id} style={styles.resultRow}>
              <Text style={styles.resultName} numberOfLines={1}>
                {eventNames.get(result.category_id) ?? 'Torneo'}
              </Text>
              <Text style={styles.resultRound}>{ROUND_LABEL[result.result]}</Text>
              <Text style={styles.resultPoints}>{result.points}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

/** Tabla de puntos del circuito; el organizador puede cambiarla y la clasificación se recalcula sola. */
function PointsCard({
  circuit,
  isOrganizer,
  competitionId,
  onSaved,
}: {
  circuit: CircuitOverview;
  isOrganizer: boolean;
  competitionId: number;
  onSaved: () => void;
}) {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [draft, setDraft] = useState<PointsDraft | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const table = draft ? fromDraft(draft) : null;

  async function save() {
    if (!table) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      await updateCompetition(competitionId, { circuit_points: table });
      setDraft(null);
      onSaved();
    } catch (e) {
      setSaveError(e instanceof ApiError ? e.message : 'No se pudo guardar la tabla de puntos.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <GlassPanel style={styles.card}>
      <Text style={styles.cardTitle}>Puntos por torneo</Text>
      {draft ? (
        <>
          <PointsTableEditor draft={draft} onChange={setDraft} />
          {saveError && <Text style={styles.error}>{saveError}</Text>}
          <View style={styles.actions}>
            <ActionChip label="Cancelar" fill={false} onPress={() => setDraft(null)} disabled={isSaving} />
            <ActionChip
              icon="check"
              label={isSaving ? 'Guardando…' : 'Guardar'}
              tone="accent"
              onPress={save}
              disabled={isSaving || !table}
            />
          </View>
        </>
      ) : (
        <>
          {CIRCUIT_ROUNDS.map((round) => (
            <View key={round} style={styles.resultRow}>
              <Text style={styles.resultName}>{ROUND_LABEL[round]}</Text>
              <Text style={styles.resultPoints}>{circuit.points_table[round]}</Text>
              <Text style={styles.double}>Major {circuit.points_table[round] * 2}</Text>
            </View>
          ))}
          <Text style={styles.note}>
            Cada jugador suma los puntos de la ronda más lejana a la que llega. Pasar exenta cuenta como llegar a la
            ronda siguiente, y «Participación» es para quien cae antes de octavos.
          </Text>
          {isOrganizer && (
            <ActionChip icon="edit" label="Cambiar puntos" onPress={() => setDraft(toDraft(circuit.points_table))} />
          )}
        </>
      )}
    </GlassPanel>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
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
    note: {
      ...Typography.bodySm,
      color: colors.onSurfaceVariant,
    },
    error: {
      ...Typography.bodySm,
      color: colors.error,
    },
    card: {
      padding: Spacing.sm,
      gap: Spacing.xs,
    },
    cardTitle: {
      ...Typography.headlineSm,
      color: colors.primary,
    },
    table: {
      paddingVertical: Spacing.xs,
    },
    tableHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: Spacing.sm,
      paddingBottom: 6,
      gap: 4,
    },
    headerCell: {
      fontFamily: FontFamilies.bodyBold,
      fontSize: 11,
      letterSpacing: 1,
      color: colors.onSurfaceVariant,
    },
    rowWrap: {
      borderTopWidth: 1,
      borderTopColor: colors.glassBorder,
    },
    qualifies: {
      backgroundColor: colors.primaryContainer + '14',
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: Spacing.sm,
      paddingVertical: 9,
      gap: 4,
    },
    nameCell: {
      flex: 1,
      minWidth: 0,
    },
    nameLine: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
    },
    position: {
      fontFamily: FontFamilies.headline,
      fontSize: 14,
      width: 22,
      color: colors.onSurfaceVariant,
    },
    positionQualifies: {
      color: colors.primaryContainer,
    },
    name: {
      ...Typography.bodySm,
      color: colors.onSurface,
      flexShrink: 1,
    },
    mine: {
      fontFamily: FontFamilies.bodyBold,
    },
    statCell: {
      width: 28,
      textAlign: 'center',
    },
    pointsCell: {
      width: 44,
      textAlign: 'right',
    },
    cell: {
      ...Typography.bodySm,
      color: colors.onSurface,
      fontVariant: ['tabular-nums'],
    },
    points: {
      fontFamily: FontFamilies.headline,
      fontSize: 15,
      color: colors.primaryContainer,
      fontVariant: ['tabular-nums'],
    },
    results: {
      paddingHorizontal: Spacing.sm,
      paddingBottom: Spacing.sm,
      paddingLeft: Spacing.sm + 30,
      gap: 6,
    },
    link: {
      ...Typography.bodySm,
      color: colors.primaryContainer,
    },
    resultRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
    },
    resultName: {
      ...Typography.bodySm,
      color: colors.onSurface,
      flex: 1,
    },
    resultRound: {
      ...Typography.bodySm,
      color: colors.onSurfaceVariant,
    },
    resultPoints: {
      fontFamily: FontFamilies.headline,
      fontSize: 14,
      color: colors.primaryContainer,
      minWidth: 36,
      textAlign: 'right',
      fontVariant: ['tabular-nums'],
    },
    double: {
      ...Typography.bodySm,
      color: colors.onSurfaceVariant,
      minWidth: 80,
      textAlign: 'right',
    },
    actions: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: Spacing.xs,
    },
  });
