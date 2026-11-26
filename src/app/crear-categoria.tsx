import { MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { createCategory } from '@/api/categories';
import { ApiError, type CircuitTier } from '@/api/types';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { TextField } from '@/components/ui/text-field';
import { useColors } from '@/hooks/use-theme';
import { TIER_LABEL } from '@/lib/circuit';
import { Spacing, Typography, type ColorPalette } from '@/theme/tokens';

const TIER_OPTIONS: { value: CircuitTier; label: string }[] = [
  { value: 'regular', label: TIER_LABEL.regular },
  { value: 'major', label: TIER_LABEL.major },
  { value: 'final', label: TIER_LABEL.final },
];

const TIER_HELP: Record<CircuitTier, string> = {
  regular: 'Reparte los puntos de la tabla del circuito.',
  major: 'Reparte el doble de puntos.',
  final:
    'Torneo de cierre con el doble de puntos. Solo se pueden inscribir jugadores entre los primeros de la clasificación general. Se crea cuando todos los torneos tienen campeón.',
};

/** "AAAA-MM-DD" y "HH:MM" en hora local, a ISO; null si no son válidos. */
function deadlineToIso(date: string, time: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
  const deadline = new Date(`${date}T${time}:00`);
  return Number.isNaN(deadline.getTime()) ? null : deadline.toISOString();
}

export default function CrearCategoriaScreen() {
  const router = useRouter();
  const { competitionId, circuit } = useLocalSearchParams<{ competitionId: string; circuit?: string }>();
  const isCircuit = circuit === '1';
  const [tier, setTier] = useState<CircuitTier>('regular');
  const [deadlineDate, setDeadlineDate] = useState('');
  const [deadlineTime, setDeadlineTime] = useState('23:59');
  const [qualifiers, setQualifiers] = useState('16');
  const [name, setName] = useState('');
  const [matchFormat, setMatchFormat] = useState('');
  const [slots, setSlots] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  function close() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/competiciones');
    }
  }

  const deadline = deadlineToIso(deadlineDate, deadlineTime);
  const isQualifiersValid = /^\d+$/.test(qualifiers) && Number(qualifiers) >= 2;
  const canSubmit = !!name && (!isCircuit || (deadline !== null && (tier !== 'final' || isQualifiersValid)));

  async function handleSubmit() {
    setError(null);
    setIsSubmitting(true);
    try {
      await createCategory(Number(competitionId), {
        name,
        match_format: matchFormat || null,
        ...(isCircuit
          ? {
              circuit_tier: tier,
              registration_closes_at: deadline ?? undefined,
              final_qualifiers: tier === 'final' ? Number(qualifiers) : null,
            }
          : { slots: slots ? Number(slots) : null }),
      });
      close();
    } catch (e) {
      const reason = e instanceof ApiError ? (Object.values(e.errors ?? {})[0]?.[0] ?? e.message) : undefined;
      setError(reason ?? (isCircuit ? 'No se pudo crear el torneo.' : 'No se pudo crear la categoría.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable onPress={close} hitSlop={12}>
          <MaterialIcons name="close" size={24} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.title}>{isCircuit ? 'Nuevo torneo' : 'Nueva categoría'}</Text>
      </View>

      {isCircuit ? (
        <>
          <TextField placeholder="Nombre (p. ej. Torneo 1)" value={name} onChangeText={setName} />
          <SegmentedControl options={TIER_OPTIONS} value={tier} onChange={(value) => value && setTier(value)} />
          <Text style={styles.hint}>{TIER_HELP[tier]}</Text>
          <Text style={styles.label}>FIN DE LA INSCRIPCIÓN</Text>
          <View style={styles.deadlineRow}>
            <TextField
              style={styles.deadlineDate}
              placeholder="AAAA-MM-DD"
              value={deadlineDate}
              onChangeText={setDeadlineDate}
              autoCapitalize="none"
              accessibilityLabel="Día de cierre de la inscripción"
            />
            <TextField
              style={styles.deadlineTime}
              placeholder="HH:MM"
              value={deadlineTime}
              onChangeText={setDeadlineTime}
              autoCapitalize="none"
              accessibilityLabel="Hora de cierre de la inscripción"
            />
          </View>
          {tier === 'final' && (
            <>
              <Text style={styles.label}>JUGADORES CLASIFICADOS</Text>
              <TextField
                placeholder="16"
                value={qualifiers}
                onChangeText={setQualifiers}
                keyboardType="number-pad"
                accessibilityLabel="Jugadores clasificados para la Master Final"
              />
              <Text style={styles.hint}>
                Los primeros de la clasificación general que pueden inscribirse. Si alguno renuncia, súbelo para que
                entre el siguiente.
              </Text>
            </>
          )}
          <TextField
            placeholder="Formato de partido (opcional)"
            value={matchFormat}
            onChangeText={setMatchFormat}
          />
        </>
      ) : (
        <>
          <View style={styles.infoRow}>
            <MaterialIcons name="info-outline" size={16} color={colors.onSurfaceVariant} />
            <Text style={styles.hint}>De pareja fija — así se puede generar el calendario luego.</Text>
          </View>

          <TextField placeholder="Nombre (p. ej. 4ª Masculina)" value={name} onChangeText={setName} />
          <TextField
            placeholder="Formato de partido (opcional)"
            value={matchFormat}
            onChangeText={setMatchFormat}
          />
          <TextField
            placeholder="Plazas (opcional)"
            value={slots}
            onChangeText={setSlots}
            keyboardType="number-pad"
          />
        </>
      )}

      {error && <Text style={styles.error}>{error}</Text>}

      <Button
        title={isSubmitting ? 'Creando…' : isCircuit ? 'Crear torneo' : 'Crear categoría'}
        onPress={handleSubmit}
        disabled={isSubmitting || !canSubmit}
      />
    </Screen>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
    },
    title: {
      ...Typography.headlineMd,
      color: colors.primary,
    },
    infoRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    hint: {
      ...Typography.bodySm,
      color: colors.onSurfaceVariant,
      flex: 1,
    },
    label: {
      ...Typography.labelCaps,
      fontSize: 11,
      color: colors.onSurfaceVariant,
    },
    deadlineRow: {
      flexDirection: 'row',
      gap: Spacing.xs,
    },
    deadlineDate: {
      flex: 2,
    },
    deadlineTime: {
      flex: 1,
    },
    error: {
      ...Typography.bodySm,
      color: colors.error,
    },
  });
