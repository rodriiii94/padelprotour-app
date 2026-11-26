import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import type { PlayoffBracket, PlayoffSide, PlayoffSlot } from '@/api/types';
import { GlassPanel } from '@/components/ui/glass-panel';
import { useColors } from '@/hooks/use-theme';
import { formatBookingWhen } from '@/lib/booking';
import { FontFamilies, Radii, Spacing, Typography, type ColorPalette } from '@/theme/tokens';

/** A partir de este ancho caben las rondas en columnas, como un cuadro de torneo. */
const COLUMNS_MIN_WIDTH = 720;

const TROPHY_COLOR = '#ffc857';

/** Cuadro de eliminatorias (playoff de liga o torneo): el campeón si lo hay y cada ronda con sus cruces. */
export function BracketView({ bracket, isOrganizer }: { bracket: PlayoffBracket; isOrganizer: boolean }) {
  const router = useRouter();
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const asColumns = useWindowDimensions().width >= COLUMNS_MIN_WIDTH;

  const openMatch = (slot: PlayoffSlot) => {
    if (slot.match_id) router.push(`/partido/${slot.match_id}?isOrganizer=${isOrganizer ? '1' : '0'}`);
  };

  return (
    <>
      {bracket.champion && (
        <GlassPanel style={styles.champion} accessible accessibilityLabel={`Campeón: ${bracket.champion.name}`}>
          <MaterialIcons name="emoji-events" size={32} color={TROPHY_COLOR} />
          <View style={styles.flex}>
            <Text style={styles.championLabel}>CAMPEÓN</Text>
            <Text style={styles.championName}>{bracket.champion.name}</Text>
          </View>
        </GlassPanel>
      )}

      <View style={asColumns ? styles.columns : styles.stack}>
        {bracket.rounds.map((round) => (
          <View key={round.phase_id} style={asColumns ? styles.column : styles.round}>
            <Text role="heading" aria-level={2} style={styles.roundTitle}>
              {round.name}
            </Text>
            <View style={asColumns ? styles.columnMatches : styles.roundMatches}>
              {round.matches.map((slot) => (
                <SlotCard
                  key={slot.position}
                  slot={slot}
                  roundName={round.name}
                  onPress={() => openMatch(slot)}
                  styles={styles}
                />
              ))}
            </View>
          </View>
        ))}
      </View>
    </>
  );
}

type Styles = ReturnType<typeof makeStyles>;

function slotSummary(slot: PlayoffSlot, roundName: string): string {
  const [a, b] = slot.sides.map((side) => side.name ?? side.placeholder);
  // El marcador viene desde el lado 1: se lee desde el ganador ("ganó X, 6-4 3-6 6-2").
  const winnerScore =
    slot.winner_side === 2
      ? slot.score?.split(' ').map((set) => set.split('-').reverse().join('-')).join(' ')
      : slot.score;
  const result =
    slot.retired_side
      ? `se retiró ${slot.sides[slot.retired_side - 1].name}`
      : slot.winner_side && winnerScore
      ? `ganó ${slot.sides[slot.winner_side - 1].name}, ${winnerScore}`
      : slot.status === 'pending_validation'
        ? 'resultado pendiente de validar'
        : slot.match_id
          ? 'por jugar'
          : 'por decidir';
  return `${roundName}: ${a} contra ${b}, ${result}`;
}

function SlotCard({
  slot,
  roundName,
  onPress,
  styles,
}: {
  slot: PlayoffSlot;
  roundName: string;
  onPress: () => void;
  styles: Styles;
}) {
  const sets = slot.score?.split(' ').map((set) => set.split('-')) ?? [];
  const isPlayable = slot.match_id !== null;

  return (
    <Pressable
      onPress={onPress}
      disabled={!isPlayable}
      accessibilityRole={isPlayable ? 'link' : undefined}
      accessibilityLabel={slotSummary(slot, roundName)}
      style={({ pressed }) => [pressed && styles.pressed]}>
      <GlassPanel style={styles.slot}>
        {slot.sides.map((side, index) => (
          <SideRow
            key={index}
            side={side}
            games={sets.map((set) => set[index])}
            isWinner={slot.winner_side === index + 1}
            isLoser={slot.winner_side !== null && slot.winner_side !== index + 1}
            styles={styles}
          />
        ))}
        {slot.retired_side ? (
          <Text style={styles.slotFooter}>Retirada</Text>
        ) : slot.status === 'pending_validation' ? (
          <Text style={styles.slotFooter}>Resultado por validar</Text>
        ) : isPlayable && !slot.winner_side ? (
          <Text style={styles.slotFooter}>
            {slot.scheduled_at ? formatBookingWhen(slot.scheduled_at) : 'Pendiente de jugar'}
          </Text>
        ) : null}
      </GlassPanel>
    </Pressable>
  );
}

function SideRow({
  side,
  games,
  isWinner,
  isLoser,
  styles,
}: {
  side: PlayoffSide;
  games: (string | undefined)[];
  isWinner: boolean;
  isLoser: boolean;
  styles: Styles;
}) {
  if (side.placeholder !== undefined) {
    return (
      <View style={styles.sideRow}>
        <Text style={styles.seed} />
        <Text style={styles.placeholder} numberOfLines={1}>
          {side.placeholder}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.sideRow}>
      <Text style={styles.seed}>{side.seed ?? ''}</Text>
      <Text
        style={[styles.sideName, isWinner && styles.sideNameWinner, isLoser && styles.sideNameLoser]}
        numberOfLines={1}>
        {side.name}
      </Text>
      {games.map((value, index) => (
        <Text key={index} style={[styles.games, isWinner && styles.gamesWinner]}>
          {value}
        </Text>
      ))}
    </View>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    flex: {
      flex: 1,
    },
    champion: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      padding: Spacing.sm,
      borderColor: TROPHY_COLOR + '66',
    },
    championLabel: {
      fontFamily: FontFamilies.bodyBold,
      fontSize: 11,
      letterSpacing: 1.2,
      color: TROPHY_COLOR,
    },
    championName: {
      ...Typography.headlineSm,
      color: colors.primary,
    },
    columns: {
      flexDirection: 'row',
      gap: Spacing.sm,
    },
    column: {
      flex: 1,
      gap: Spacing.xs,
    },
    // Cada partido ocupa el mismo hueco vertical que los dos que lo alimentan: así queda
    // a la altura de sus cruces de origen, como en un cuadro.
    columnMatches: {
      flex: 1,
      justifyContent: 'space-around',
      gap: Spacing.sm,
    },
    stack: {
      gap: Spacing.md,
    },
    round: {
      gap: Spacing.xs,
    },
    roundMatches: {
      gap: Spacing.xs,
    },
    roundTitle: {
      fontFamily: FontFamilies.bodyBold,
      fontSize: 12,
      letterSpacing: 1.2,
      textTransform: 'uppercase',
      color: colors.onSurfaceVariant,
    },
    slot: {
      paddingHorizontal: Spacing.sm,
      paddingVertical: Spacing.xs,
      gap: 2,
      borderRadius: Radii.lg,
    },
    pressed: {
      opacity: 0.7,
    },
    sideRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      minHeight: 28,
    },
    seed: {
      ...Typography.bodySm,
      width: 16,
      textAlign: 'center',
      color: colors.onSurfaceVariant,
      fontVariant: ['tabular-nums'],
    },
    sideName: {
      ...Typography.bodySm,
      flex: 1,
      color: colors.onSurface,
    },
    sideNameWinner: {
      fontFamily: FontFamilies.bodyBold,
      color: colors.primary,
    },
    sideNameLoser: {
      color: colors.onSurfaceVariant,
    },
    placeholder: {
      ...Typography.bodySm,
      flex: 1,
      fontStyle: 'italic',
      color: colors.onSurfaceVariant,
    },
    games: {
      ...Typography.bodySm,
      width: 18,
      textAlign: 'center',
      color: colors.onSurfaceVariant,
      fontVariant: ['tabular-nums'],
    },
    gamesWinner: {
      fontFamily: FontFamilies.bodyBold,
      color: colors.primaryContainer,
    },
    slotFooter: {
      ...Typography.bodySm,
      fontSize: 12,
      color: colors.onSurfaceVariant,
      paddingLeft: 16 + Spacing.xs,
    },
  });
