import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { searchUsers } from '@/api/categories';
import type { PublicUserSummary } from '@/api/types';
import { ActionChip } from '@/components/ui/action-chip';
import { Avatar } from '@/components/ui/avatar';
import { TextField } from '@/components/ui/text-field';
import { useColors } from '@/hooks/use-theme';
import { Spacing, Typography, type ColorPalette } from '@/theme/tokens';

/** Busca un jugador por nombre y lo elige con el botón `actionLabel`. */
export function PlayerSearch({
  actionLabel,
  disabled,
  excludeIds = [],
  onPick,
}: {
  actionLabel: string;
  disabled?: boolean;
  excludeIds?: number[];
  onPick: (player: PublicUserSummary) => void;
}) {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PublicUserSummary[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canSearch = query.trim().length >= 2;

  async function search() {
    if (!canSearch) return;
    setIsSearching(true);
    setError(null);
    try {
      setResults(await searchUsers(query.trim()));
    } catch {
      setError('No se pudo buscar jugadores.');
    } finally {
      setIsSearching(false);
    }
  }

  const visible = results?.filter((player) => !excludeIds.includes(player.id)) ?? null;

  return (
    <View style={styles.wrap}>
      <View style={styles.searchRow}>
        <TextField
          style={styles.input}
          placeholder="Buscar jugador por nombre"
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={search}
          autoCapitalize="none"
          accessibilityLabel="Buscar jugador por nombre"
        />
        <ActionChip
          icon="search"
          label={isSearching ? 'Buscando…' : 'Buscar'}
          onPress={search}
          disabled={isSearching || !canSearch}
        />
      </View>
      {error && <Text style={styles.error}>{error}</Text>}
      {visible?.length === 0 && <Text style={styles.meta}>No hay jugadores con ese nombre.</Text>}
      {visible?.map((player) => (
        <View key={player.id} style={styles.result}>
          <Avatar
            name={player.name}
            imageUrl={player.avatar_url}
            color={player.avatar_color}
            emoji={player.avatar_emoji}
            size={28}
          />
          <Text style={styles.name} numberOfLines={1}>
            {player.name}
          </Text>
          <ActionChip
            label={actionLabel}
            tone="accent"
            fill={false}
            disabled={disabled}
            onPress={() => onPick(player)}
          />
        </View>
      ))}
    </View>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    wrap: {
      gap: Spacing.xs,
    },
    searchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
    },
    input: {
      flex: 1,
    },
    result: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
    },
    name: {
      ...Typography.bodySm,
      color: colors.onSurface,
      flex: 1,
    },
    meta: {
      ...Typography.bodySm,
      color: colors.onSurfaceVariant,
    },
    error: {
      ...Typography.bodySm,
      color: colors.error,
    },
  });
