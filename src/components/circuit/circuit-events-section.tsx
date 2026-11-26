import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import type { CircuitEvent } from '@/api/types';
import { ActionChip } from '@/components/ui/action-chip';
import { Button } from '@/components/ui/button';
import { GlassPanel } from '@/components/ui/glass-panel';
import { useCircuit } from '@/hooks/use-circuit';
import { useColors } from '@/hooks/use-theme';
import { EVENT_STATUS_LABEL, TIER_LABEL, formatDeadline } from '@/lib/circuit';
import { Radii, Spacing, Typography, type ColorPalette } from '@/theme/tokens';

/** Los torneos de un circuito, en la ficha de la competición. */
export function CircuitEventsSection({ competitionId, isOrganizer }: { competitionId: number; isOrganizer: boolean }) {
  const router = useRouter();
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { circuit, isLoading, error, refetch } = useCircuit(competitionId);

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  return (
    <View style={styles.section}>
      <ActionChip
        icon="leaderboard"
        label="Clasificación general"
        tone="accent"
        onPress={() => router.push(`/circuito/${competitionId}`)}
      />

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Torneos</Text>
        {isOrganizer && (
          <Button
            title="Nuevo torneo"
            variant="ghost"
            onPress={() =>
              router.push({ pathname: '/crear-categoria', params: { competitionId: String(competitionId), circuit: '1' } })
            }
          />
        )}
      </View>

      {isLoading && <ActivityIndicator color={colors.primaryContainer} />}
      {error && <Text style={styles.body}>{error}</Text>}

      {circuit && circuit.events.length === 0 && (
        <GlassPanel style={styles.card}>
          <Text style={styles.body}>
            {isOrganizer
              ? 'Crea el primer torneo: los jugadores se inscriben por parejas hasta la fecha límite y luego sorteas el cuadro.'
              : 'Todavía no hay torneos.'}
          </Text>
        </GlassPanel>
      )}

      {circuit?.events.map((event) => (
        <EventRow key={event.id} event={event} />
      ))}
    </View>
  );
}

function EventRow({ event }: { event: CircuitEvent }) {
  const router = useRouter();
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const isOpen = event.status === 'registration_open';

  return (
    <Pressable onPress={() => router.push(`/categoria/${event.id}`)} accessibilityRole="button">
      <GlassPanel style={styles.card}>
        <View style={styles.titleRow}>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {event.name}
          </Text>
          {event.circuit_tier !== 'regular' && <Text style={styles.tier}>{TIER_LABEL[event.circuit_tier]}</Text>}
        </View>
        <View style={styles.row}>
          <MaterialIcons
            name={event.status === 'finished' ? 'emoji-events' : isOpen ? 'how-to-reg' : 'account-tree'}
            size={16}
            color={isOpen ? colors.primaryContainer : colors.onSurfaceVariant}
          />
          <Text style={[styles.meta, isOpen && styles.open]}>
            {EVENT_STATUS_LABEL[event.status]}
            {isOpen && event.registration_closes_at ? ` hasta el ${formatDeadline(event.registration_closes_at)}` : ''}
          </Text>
        </View>
        <Text style={styles.meta}>
          {event.champion
            ? `Campeones: ${event.champion}`
            : `${event.confirmed_pairs} ${event.confirmed_pairs === 1 ? 'pareja confirmada' : 'parejas confirmadas'}`}
        </Text>
      </GlassPanel>
    </Pressable>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    section: {
      gap: Spacing.sm,
    },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    sectionTitle: {
      ...Typography.headlineSm,
      color: colors.primary,
    },
    card: {
      padding: Spacing.sm,
      gap: Spacing.xs,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.xs,
    },
    cardTitle: {
      ...Typography.headlineSm,
      color: colors.primary,
      flexShrink: 1,
    },
    tier: {
      ...Typography.labelCaps,
      fontSize: 11,
      color: colors.secondary,
      borderWidth: 1,
      borderColor: colors.secondary + '80',
      borderRadius: Radii.full,
      paddingHorizontal: Spacing.xs,
      paddingVertical: 2,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.base,
    },
    meta: {
      ...Typography.bodySm,
      color: colors.onSurfaceVariant,
    },
    open: {
      color: colors.primaryContainer,
    },
    body: {
      ...Typography.bodySm,
      color: colors.onSurfaceVariant,
    },
  });
