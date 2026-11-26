import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { deletePlayoff } from '@/api/categories';
import { ApiError } from '@/api/types';
import { BracketView } from '@/components/bracket/bracket-view';
import { ActionChip } from '@/components/ui/action-chip';
import { GlassPanel } from '@/components/ui/glass-panel';
import { Screen } from '@/components/ui/screen';
import { useAuth } from '@/hooks/use-auth';
import { useGoBack } from '@/hooks/use-go-back';
import { usePlayoff } from '@/hooks/use-playoff';
import { useColors } from '@/hooks/use-theme';
import { confirmAction } from '@/lib/confirm';
import { Spacing, Typography, type ColorPalette } from '@/theme/tokens';

export default function PlayoffScreen() {
  const { id, invite } = useLocalSearchParams<{ id: string; invite?: string }>();
  const categoryId = Number(id);
  const router = useRouter();
  const goBack = useGoBack();
  const { user } = useAuth();
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { category, competition, bracket, isLoading, error, refetch } = usePlayoff(categoryId, invite);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  const isOrganizer = user !== null && competition?.organizer_id === user.id;
  const hasResults = bracket?.rounds.some((round) => round.matches.some((slot) => slot.status && slot.status !== 'scheduled'));

  const handleDelete = () =>
    confirmAction({
      title: 'Eliminar playoff',
      message: 'Se borrarán el cuadro y sus partidos. La liga no cambia. Podrás crearlo de nuevo.',
      confirmLabel: 'Eliminar',
      onConfirm: async () => {
        setIsDeleting(true);
        setDeleteError(null);
        try {
          await deletePlayoff(categoryId);
          router.replace(`/categoria/${categoryId}`);
        } catch (e) {
          const first = e instanceof ApiError ? Object.values(e.errors ?? {})[0]?.[0] : undefined;
          setDeleteError(first ?? 'No se pudo eliminar el playoff.');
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
          Playoff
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

      {bracket && <BracketView bracket={bracket} isOrganizer={isOrganizer} />}

      {bracket && (
        <Text style={styles.note}>
          Eliminatorias a partido único: el ganador pasa de ronda en cuanto se confirma su resultado y el del otro
          cruce. El número junto a cada pareja es su posición en la liga.
        </Text>
      )}

      {bracket && isOrganizer && !hasResults && (
        <ActionChip
          icon="delete-outline"
          label={isDeleting ? 'Eliminando…' : 'Eliminar playoff'}
          tone="danger"
          disabled={isDeleting}
          onPress={handleDelete}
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
    note: {
      ...Typography.bodySm,
      color: colors.onSurfaceVariant,
    },
  });
