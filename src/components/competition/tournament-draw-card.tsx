import { MaterialIcons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Registration, TournamentDrawInput, TournamentFormat } from '@/api/types';
import { ActionChip } from '@/components/ui/action-chip';
import { GlassPanel } from '@/components/ui/glass-panel';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { useColors } from '@/hooks/use-theme';
import { confirmAction } from '@/lib/confirm';
import { FontFamilies, Spacing, Typography, type ColorPalette } from '@/theme/tokens';

type Seeding = TournamentDrawInput['seeding'];

const FORMATS: { value: TournamentFormat; label: string }[] = [
  { value: 'groups', label: 'Por grupos' },
  { value: 'elimination', label: 'Eliminación directa' },
];

const SEEDINGS: { value: Seeding; label: string }[] = [
  { value: 'draw', label: 'Sorteo' },
  { value: 'manual', label: 'Orden manual' },
];

/** Mismos límites que la API. */
const MIN_PAIRS: Record<TournamentFormat, number> = { elimination: 2, groups: 4 };
const MAX_PAIRS = 32;

const FORMAT_HELP: Record<TournamentFormat, string> = {
  groups:
    'Grupos de 3 o 4 parejas, todos contra todos. Pasan las dos primeras de cada grupo a un cuadro final cruzado.',
  elimination:
    'Cuadro a partido único desde la primera ronda. Si no cuadra el número de parejas, las mejores cabezas de serie pasan la primera ronda exentas.',
};

function pairLabel(registration: Registration): string {
  const pair = registration.pair;
  if (!pair) return `Pareja #${registration.pair_id}`;
  if (pair.name) return pair.name;
  return [pair.player1?.name, pair.player2?.name].filter(Boolean).join(' / ');
}

/** Sorteo del cuadro de un torneo: formato, cómo se ordenan las cabezas de serie y, si es a mano, el orden. */
export function TournamentDrawCard({
  confirmedRegistrations,
  isMutating,
  onDraw,
}: {
  confirmedRegistrations: Registration[];
  isMutating: boolean;
  onDraw: (input: TournamentDrawInput) => void;
}) {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [format, setFormat] = useState<TournamentFormat>('groups');
  const [seeding, setSeeding] = useState<Seeding>('draw');
  const [order, setOrder] = useState<number[]>([]);

  const byPair = new Map(
    confirmedRegistrations.filter((r) => r.pair_id !== null).map((r) => [r.pair_id as number, r])
  );
  // Las inscripciones pueden cambiar: se conserva el orden elegido y se añaden al final las nuevas.
  const orderedIds = [
    ...order.filter((id) => byPair.has(id)),
    ...[...byPair.keys()].filter((id) => !order.includes(id)),
  ];
  const pairCount = orderedIds.length;
  const tooFew = pairCount < MIN_PAIRS[format];
  const tooMany = pairCount > MAX_PAIRS;

  const move = (index: number, delta: -1 | 1) => {
    const next = [...orderedIds];
    [next[index], next[index + delta]] = [next[index + delta], next[index]];
    setOrder(next);
  };

  const submit = () =>
    confirmAction({
      title: 'Hacer el sorteo',
      message:
        `${format === 'groups' ? 'Por grupos (y cuadro final)' : 'Eliminación directa'} con ${pairCount} parejas` +
        `${seeding === 'draw' ? ', por sorteo' : ', en el orden indicado'}. ` +
        'Podrás deshacerlo mientras no haya ningún resultado.',
      confirmLabel: 'Hacer el sorteo',
      onConfirm: () =>
        onDraw({ format, seeding, ...(seeding === 'manual' ? { pair_ids: orderedIds } : {}) }),
    });

  return (
    <GlassPanel style={styles.card}>
      <Text style={styles.cardTitle}>Cuadro del torneo</Text>

      <Text style={styles.label}>FORMATO</Text>
      <SegmentedControl options={FORMATS} value={format} onChange={(value) => value && setFormat(value)} />
      <Text style={styles.body}>{FORMAT_HELP[format]}</Text>

      <Text style={styles.label}>CABEZAS DE SERIE</Text>
      <SegmentedControl options={SEEDINGS} value={seeding} onChange={(value) => value && setSeeding(value)} />
      <Text style={styles.body}>
        {seeding === 'draw'
          ? 'El orden se sortea al generar el cuadro.'
          : 'Ordena las parejas de mejor a peor: la primera es la cabeza de serie 1.'}
      </Text>

      {seeding === 'manual' && (
        <View style={styles.list}>
          {orderedIds.map((pairId, index) => {
            const registration = byPair.get(pairId) as Registration;
            const label = pairLabel(registration);
            return (
              <View key={pairId} style={styles.row}>
                <Text style={styles.seed}>{index + 1}</Text>
                <Text style={styles.name} numberOfLines={1}>
                  {label}
                </Text>
                <Pressable
                  onPress={() => move(index, -1)}
                  disabled={index === 0}
                  accessibilityRole="button"
                  accessibilityLabel={`Subir a ${label}`}
                  hitSlop={6}
                  style={[styles.arrow, index === 0 && styles.arrowDisabled]}>
                  <MaterialIcons name="arrow-upward" size={18} color={colors.onSurface} />
                </Pressable>
                <Pressable
                  onPress={() => move(index, 1)}
                  disabled={index === orderedIds.length - 1}
                  accessibilityRole="button"
                  accessibilityLabel={`Bajar a ${label}`}
                  hitSlop={6}
                  style={[styles.arrow, index === orderedIds.length - 1 && styles.arrowDisabled]}>
                  <MaterialIcons name="arrow-downward" size={18} color={colors.onSurface} />
                </Pressable>
              </View>
            );
          })}
        </View>
      )}

      {(tooFew || tooMany) && (
        <Text style={styles.body}>
          {tooFew
            ? `Hacen falta al menos ${MIN_PAIRS[format]} parejas confirmadas (hay ${pairCount}).`
            : `El máximo son ${MAX_PAIRS} parejas (hay ${pairCount}).`}
        </Text>
      )}

      <ActionChip
        icon="shuffle"
        label={isMutating ? 'Generando…' : 'Generar cuadro'}
        tone="accent"
        disabled={isMutating || tooFew || tooMany}
        onPress={submit}
      />
    </GlassPanel>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    card: {
      padding: Spacing.sm,
      gap: Spacing.xs,
    },
    cardTitle: {
      ...Typography.headlineSm,
      color: colors.primary,
    },
    label: {
      fontFamily: FontFamilies.bodyBold,
      fontSize: 11,
      letterSpacing: 1.2,
      color: colors.onSurfaceVariant,
      marginTop: Spacing.xs,
    },
    body: {
      ...Typography.bodySm,
      color: colors.onSurfaceVariant,
    },
    list: {
      gap: 2,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      paddingVertical: 4,
      borderBottomWidth: 1,
      borderBottomColor: colors.glassBorder,
    },
    seed: {
      fontFamily: FontFamilies.headline,
      fontSize: 14,
      width: 22,
      textAlign: 'center',
      color: colors.primaryContainer,
    },
    name: {
      ...Typography.bodySm,
      flex: 1,
      color: colors.onSurface,
    },
    arrow: {
      padding: 6,
    },
    arrowDisabled: {
      opacity: 0.3,
    },
  });
