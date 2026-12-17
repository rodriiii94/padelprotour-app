import { MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { PlayerProfileView } from '@/components/profile/player-profile-view';
import { GlassPanel } from '@/components/ui/glass-panel';
import { Screen } from '@/components/ui/screen';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { usePlayerProfile } from '@/hooks/use-player-profile';
import { useColors } from '@/hooks/use-theme';
import { blockUser, followUser, reportUser, unblockUser, unfollowUser } from '@/api/users';
import { ActionChip } from '@/components/ui/action-chip';
import { confirmAction } from '@/lib/confirm';
import { Spacing, Typography, type ColorPalette } from '@/theme/tokens';

export default function PlayerProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { profile, isLoading, error, refetch } = usePlayerProfile(Number(id));
  const [isToggling, setIsToggling] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  async function toggleFollow() {
    if (!profile) return;
    setIsToggling(true);
    try {
      await (profile.is_following ? unfollowUser(profile.id) : followUser(profile.id));
      await refetch();
    } finally {
      setIsToggling(false);
    }
  }

  function toggleBlock() {
    if (!profile) return;
    if (profile.is_blocked) {
      runToggle(() => unblockUser(profile.id), `Has desbloqueado a ${profile.name}.`);
      return;
    }
    confirmAction({
      title: `Bloquear a ${profile.name}`,
      message: 'Dejarás de ver sus mensajes en los chats. Puedes desbloquearlo cuando quieras desde aquí.',
      confirmLabel: 'Bloquear',
      onConfirm: () => runToggle(() => blockUser(profile.id), `Has bloqueado a ${profile.name}.`),
    });
  }

  function report() {
    if (!profile) return;
    confirmAction({
      title: `Denunciar a ${profile.name}`,
      message: 'Por ejemplo, por un nombre, una foto o una presentación ofensivos. Lo revisaremos en menos de 24 horas.',
      confirmLabel: 'Denunciar',
      onConfirm: async () => {
        try {
          setNotice((await reportUser(profile.id)).message);
        } catch {
          setNotice('No se pudo enviar la denuncia.');
        }
      },
    });
  }

  async function runToggle(action: () => Promise<void>, done: string) {
    setIsToggling(true);
    try {
      await action();
      await refetch();
      setNotice(done);
    } catch {
      setNotice('No se pudo completar la acción.');
    } finally {
      setIsToggling(false);
    }
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          hitSlop={12}>
          <MaterialIcons name="arrow-back" size={24} color={colors.onSurface} />
        </Pressable>
      </View>

      {isLoading && <ActivityIndicator color={colors.primaryContainer} style={styles.spinner} />}

      {error && (
        <GlassPanel style={styles.card}>
          <Text style={styles.body}>{error}</Text>
        </GlassPanel>
      )}

      {profile && (
        <PlayerProfileView
          profile={profile}
          action={
            user && user.id !== profile.id ? (
              <View style={styles.actions}>
                <Button
                  title={profile.is_following ? 'Siguiendo' : 'Seguir'}
                  variant={profile.is_following ? 'secondary' : 'primary'}
                  disabled={isToggling}
                  onPress={toggleFollow}
                />
                <View style={styles.moderation}>
                  <ActionChip
                    icon="block"
                    label={profile.is_blocked ? 'Desbloquear' : 'Bloquear'}
                    disabled={isToggling}
                    onPress={toggleBlock}
                  />
                  <ActionChip icon="outlined-flag" label="Denunciar" tone="danger" onPress={report} />
                </View>
                {notice && <Text style={styles.body}>{notice}</Text>}
              </View>
            ) : undefined
          }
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
    actions: {
      gap: Spacing.xs,
    },
    moderation: {
      flexDirection: 'row',
      gap: Spacing.xs,
    },
    spinner: {
      marginTop: Spacing.lg,
    },
    card: {
      padding: Spacing.sm,
    },
    body: {
      ...Typography.bodySm,
      color: colors.onSurfaceVariant,
    },
  });
