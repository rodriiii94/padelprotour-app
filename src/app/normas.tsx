import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { TermsContent, TERMS_UPDATED_AT } from '@/components/legal/terms-content';
import { Screen } from '@/components/ui/screen';
import { useColors } from '@/hooks/use-theme';
import { Typography, type ColorPalette } from '@/theme/tokens';

/** Pública: se enlaza desde el registro, así que se puede leer sin iniciar sesión. */
export default function NormasScreen() {
  const router = useRouter();
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          hitSlop={12}>
          <MaterialIcons name="arrow-back" size={24} color={colors.onSurface} />
        </Pressable>
      </View>

      <Text style={styles.title}>Normas de uso</Text>
      <Text style={styles.meta}>Última actualización: {TERMS_UPDATED_AT}</Text>

      <TermsContent />
    </Screen>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
    },
    title: {
      ...Typography.headlineLg,
      color: colors.primary,
    },
    meta: {
      ...Typography.bodySm,
      color: colors.onSurfaceVariant,
    },
  });
