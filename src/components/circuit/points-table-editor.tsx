import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { CircuitPointsTable } from '@/api/types';
import { TextField } from '@/components/ui/text-field';
import { useColors } from '@/hooks/use-theme';
import { CIRCUIT_ROUNDS, ROUND_LABEL } from '@/lib/circuit';
import { FontFamilies, Spacing, Typography, type ColorPalette } from '@/theme/tokens';

/** Texto de cada campo mientras se edita (puede quedar vacío a medias). */
export type PointsDraft = Record<keyof CircuitPointsTable, string>;

export function toDraft(table: CircuitPointsTable): PointsDraft {
  return Object.fromEntries(CIRCUIT_ROUNDS.map((round) => [round, String(table[round])])) as PointsDraft;
}

/** La tabla si todos los campos son enteros entre 0 y 10000; si no, null. */
export function fromDraft(draft: PointsDraft): CircuitPointsTable | null {
  const entries = CIRCUIT_ROUNDS.map((round) => [round, draft[round].trim()] as const);
  if (entries.some(([, value]) => !/^\d{1,5}$/.test(value) || Number(value) > 10000)) return null;
  return Object.fromEntries(entries.map(([round, value]) => [round, Number(value)])) as CircuitPointsTable;
}

/**
 * Tabla de puntos editable: una fila por ronda con los puntos de un torneo normal y, al lado,
 * lo que vale en un Major o la Master Final (el doble).
 */
export function PointsTableEditor({ draft, onChange }: { draft: PointsDraft; onChange: (draft: PointsDraft) => void }) {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <View style={styles.table}>
      <View style={styles.row}>
        <Text style={[styles.header, styles.roundCell]}>RONDA ALCANZADA</Text>
        <Text style={[styles.header, styles.valueCell]}>NORMAL</Text>
        <Text style={[styles.header, styles.doubleCell]}>MAJOR ×2</Text>
      </View>
      {CIRCUIT_ROUNDS.map((round) => {
        const value = Number(draft[round]);
        return (
          <View key={round} style={styles.row}>
            <Text style={[styles.round, styles.roundCell]}>{ROUND_LABEL[round]}</Text>
            <TextField
              style={styles.valueCell}
              value={draft[round]}
              onChangeText={(text) => onChange({ ...draft, [round]: text.replace(/\D/g, '') })}
              keyboardType="number-pad"
              accessibilityLabel={`Puntos por ${ROUND_LABEL[round].toLowerCase()}`}
            />
            <Text style={[styles.double, styles.doubleCell]}>{Number.isFinite(value) ? value * 2 : '–'}</Text>
          </View>
        );
      })}
    </View>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    table: {
      gap: Spacing.xs,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
    },
    header: {
      fontFamily: FontFamilies.bodyBold,
      fontSize: 11,
      letterSpacing: 1,
      color: colors.onSurfaceVariant,
    },
    roundCell: {
      flex: 1,
    },
    valueCell: {
      width: 84,
      textAlign: 'center',
    },
    doubleCell: {
      width: 72,
      textAlign: 'center',
    },
    round: {
      ...Typography.bodySm,
      color: colors.onSurface,
    },
    double: {
      ...Typography.bodySm,
      color: colors.onSurfaceVariant,
      fontVariant: ['tabular-nums'],
    },
  });
