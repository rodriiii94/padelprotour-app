import { useMemo, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { TermsContent } from '@/components/legal/terms-content';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { useAuth } from '@/hooks/use-auth';
import { useColors } from '@/hooks/use-theme';
import { Spacing, Typography, type ColorPalette } from '@/theme/tokens';

/**
 * Se muestra en lugar de la app a quien aún no ha aceptado las normas de uso: cuentas de
 * antes de que existieran y las creadas con Google o Apple (que no pasan por el registro).
 */
export function TermsAcceptance() {
  const { acceptTerms, logout } = useAuth();
  const [isAccepting, setIsAccepting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  async function accept() {
    setIsAccepting(true);
    setError(null);
    try {
      await acceptTerms();
    } catch {
      setError('No se pudo guardar. Inténtalo de nuevo.');
      setIsAccepting(false);
    }
  }

  return (
    <Screen>
      <Text style={styles.title}>Normas de uso</Text>
      <Text style={styles.intro}>
        Antes de seguir, lee y acepta las normas. Así PadelProTour sigue siendo un sitio agradable
        para todos.
      </Text>

      <TermsContent />

      {error && <Text style={styles.error}>{error}</Text>}

      <Button
        title={isAccepting ? 'Guardando…' : 'Acepto las normas'}
        onPress={accept}
        disabled={isAccepting}
        style={styles.accept}
      />
      <Button title="Cerrar sesión" variant="ghost" onPress={logout} disabled={isAccepting} />
    </Screen>
  );
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    title: {
      ...Typography.headlineLg,
      color: colors.primary,
    },
    intro: {
      ...Typography.bodyMd,
      color: colors.onSurfaceVariant,
    },
    error: {
      ...Typography.bodySm,
      color: colors.error,
    },
    accept: {
      marginTop: Spacing.sm,
    },
  });
