import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { deleteTournament } from '@/api/categories';
import { ApiError, type GroupStanding } from '@/api/types';
import { BracketView } from '@/components/bracket/bracket-view';
import { ActionChip } from '@/components/ui/action-chip';
import { GlassPanel } from '@/components/ui/glass-panel';
import { Screen } from '@/components/ui/screen';
import { useAuth } from '@/hooks/use-auth';
import { useGoBack } from '@/hooks/use-go-back';
import { useColors } from '@/hooks/use-theme';
import { useTournament } from '@/hooks/use-tournament';
import { confirmAction } from '@/lib/confirm';
import { signedDiff } from '@/lib/standings';
import { FontFamilies, Spacing, Typography, type ColorPalette } from '@/theme/tokens';

const STAT_COLUMNS: { key: string; label: string; value: (row: GroupStanding) => string | number }[] = [
  { key: 'played', label: 'PJ', value: (row) => row.played },
  { key: 'won', label: 'G', value: (row) => row.won },
  { key: 'lost', label: 'P', value: (row) => row.lost },
  { key: 'sets', label: 'DS', value: (row) => signedDiff(row.sets_won, row.sets_lost) },
];

export default function TournamentScreen() {
  const { id, invite } = useLocalSearchParams<{ id: string; invite?: string }>();
  const categoryId = Number(id);
  const router = useRouter();
  const goBack = useGoBack();
  const { user } = useAuth();
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { category, competition, overview, isLoading, error, refetch } = useTournament(categoryId, invite);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  const isOrganizer = user !== null && competition?.organizer_id === user.id;
  const groupsHaveResults = overview?.groups.some((group) => group.standings.some((row) => row.played > 0));
  const bracketHasResults = overview?.bracket?.rounds.some((round) =>
    round.matches.some((slot) => slot.status && slot.status !== 'scheduled')
  );
  const canUndo = isOrganizer && overview && !groupsHaveResults && !bracketHasResults;

  const handleUndo = () =>
    confirmAction({
      title: 'Deshacer el sorteo',
      message: 'Se borrarán los grupos, el cuadro y sus partidos. Podrás volver a sortear.',
      confirmLabel: 'Deshacer',
      onConfirm: async () => {
        setIsDeleting(true);
        setDeleteError(null);
        try {
          await deleteTournament(categoryId);
          router.replace(`/categoria/${categoryId}`);
        } catch (e) {
          const first = e instanceof ApiError ? Object.values(e.errors ?? {})[0]?.[0] : undefined;
          setDeleteError(first ?? 'No se pudo deshacer el sorteo.');
          setIsDeleting(false);
        }
      },
    });

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable onPress={goBack} hitSlop={12} accessibilityRole="button" accessibilityLabel="Volver">
          <MaterialIcons name="arrow-back" size={24} color={colors.onSurface} />
        </Pressable>
      </View>

      <View>
        <Text role="heading" aria-level={1} style={styles.title}>
          Cuadro
        </Text>
        {category && (
          <Text style={styles.meta}>
            {category.name}
            {competition ? ` · ${competition.name}` : ''}
          </Text>
        )}
      </View>

      {isLoading && <ActivityIndicator color={colors.primaryContainer} style={styles.spinner} />}

      {(error ?? deleteError) && (
        <GlassPanel style={styles.card}>
          <Text style={styles.body}>{error ?? deleteError}</Text>
        </GlassPanel>
      )}

      {overview && overview.groups.length > 0 && (
        <View style={styles.section}>
          <Text role="heading" aria-level={2} style={styles.sectionTitle}>
            Fase de grupos
          </Text>
          <View style={styles.groups}>
            {overview.groups.map((group) => {
              // Antes del primer resultado no hay a quién marcar como clasificada.
              const hasStarted = group.standings.some((row) => row.played > 0);
              return (
              <GlassPanel key={group.phase_id} style={styles.group}>
                <View style={styles.groupHeader}>
                  <Text style={[styles.headerCell, styles.nameCell]}>{group.name.toUpperCase()}</Text>
                  {STAT_COLUMNS.map((column) => (
                    <Text key={column.key} style={[styles.headerCell, styles.statCell]}>
                      {column.label}
                    </Text>
                  ))}
                  <Text style={[styles.headerCell, styles.pointsCell]}>Pts</Text>
                </View>
                {group.standings.map((row) => {
                  const qualifies = hasStarted && row.qualifies;
                  const lines = row.pair_name
                    ? [{ text: row.pair_name, secondary: false }, { text: row.players.join(' / '), secondary: true }]
                    : row.players.map((text) => ({ text, secondary: false }));
                  return (
                    <View
                      key={row.pair_id}
                      accessible
                      accessibilityLabel={`${group.name}, ${row.position}º: ${row.name}, ${row.points} puntos, ${row.won} ganados y ${row.lost} perdidos${qualifies ? ', pasa al cuadro' : ''}`}
                      style={[styles.groupRow, qualifies && styles.qualifies]}>
                      <View style={styles.nameCell}>
                        <View style={styles.nameLine}>
                          <Text style={[styles.position, qualifies && styles.positionQualifies]}>{row.position}</Text>
                          <View style={styles.nameStack}>
                            {lines.map((line, index) => (
                              <Text
                                key={index}
                                style={line.secondary ? styles.nameSecondary : styles.name}
                                numberOfLines={1}>
                                {line.text}
                              </Text>
                            ))}
                          </View>
                        </View>
                      </View>
                      {STAT_COLUMNS.map((column) => (
                        <Text key={column.key} style={[styles.cell, styles.statCell]}>
                          {column.value(row)}
                        </Text>
                      ))}
                      <Text style={[styles.points, styles.pointsCell]}>{row.points}</Text>
                    </View>
                  );
                })}
              </GlassPanel>
              );
            })}
          </View>
          <Text style={styles.note}>
            Pasan al cuadro final las dos primeras de cada grupo (en verde). Los partidos de cada grupo están en el
            calendario de la categoría.
          </Text>
        </View>
      )}

      {overview && (
        <View style={styles.section}>
          <Text role="heading" aria-level={2} style={styles.sectionTitle}>
            {overview.format === 'groups' ? 'Cuadro final' : 'Eliminatorias'}
          </Text>
          {overview.bracket ? (
            <BracketView bracket={overview.bracket} isOrganizer={isOrganizer} />
          ) : (
            <GlassPanel style={styles.card}>
              <Text style={styles.body}>
                Se creará solo cuando se confirme el último partido de la fase de grupos, con las dos primeras de cada
                grupo cruzadas (la 1ª de un grupo contra la 2ª de otro).
              </Text>
            </GlassPanel>
          )}
          {overview.bracket && (
            <Text style={styles.note}>
              Eliminatorias a partido único: el ganador pasa de ronda en cuanto se confirma su resultado y el del
              otro cruce. El número junto a cada pareja es {competition?.type === 'circuit' ? 'su orden en el sorteo' : 'su cabeza de serie'};
              «Exenta» significa que pasa la ronda sin jugar.
            </Text>
          )}
        </View>
      )}

      {canUndo && (
        <ActionChip
          icon="undo"
          label={isDeleting ? 'Deshaciendo…' : 'Deshacer el sorteo'}
          tone="danger"
          disabled={isDeleting}
          onPress={handleUndo}
        />
      )}
    </Screen>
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
    card: {
      padding: Spacing.sm,
    },
    section: {
      gap: Spacing.sm,
    },
    sectionTitle: {
      ...Typography.headlineSm,
      color: colors.primary,
    },
    groups: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: Spacing.sm,
    },
    group: {
      flexGrow: 1,
      flexBasis: 320,
      paddingVertical: Spacing.xs,
    },
    groupHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: Spacing.sm,
      paddingBottom: 6,
      gap: 4,
    },
    groupRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: Spacing.sm,
      paddingVertical: 9,
      gap: 4,
      borderTopWidth: 1,
      borderTopColor: colors.glassBorder,
    },
    qualifies: {
      backgroundColor: colors.primaryContainer + '14',
    },
    headerCell: {
      fontFamily: FontFamilies.bodyBold,
      fontSize: 11,
      letterSpacing: 1,
      color: colors.onSurfaceVariant,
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
      width: 16,
      color: colors.onSurfaceVariant,
    },
    nameStack: {
      flex: 1,
      minWidth: 0,
    },
    name: {
      ...Typography.bodySm,
      color: colors.onSurface,
    },
    nameSecondary: {
      fontFamily: FontFamilies.body,
      fontSize: 12,
      lineHeight: 17,
      color: colors.onSurfaceVariant,
    },
    positionQualifies: {
      color: colors.primaryContainer,
    },
    statCell: {
      width: 26,
      textAlign: 'center',
    },
    pointsCell: {
      width: 30,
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
    note: {
      ...Typography.bodySm,
      color: colors.onSurfaceVariant,
    },
  });
