import { useMemo, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { GlassPanel } from '@/components/ui/glass-panel';
import { useColors } from '@/hooks/use-theme';
import { Spacing, Typography, type ColorPalette } from '@/theme/tokens';

/** Apartado de un texto legal (privacidad, normas de uso): título y tarjeta con párrafos. */
export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <GlassPanel style={styles.card}>{children}</GlassPanel>
    </View>
  );
}

export function LegalParagraph({ children }: { children: ReactNode }) {
  const colors = useColors();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return <Text style={styles.body}>{children}</Text>;
}

const makeStyles = (colors: ColorPalette) =>
  StyleSheet.create({
    section: {
      gap: Spacing.xs,
    },
    sectionTitle: {
      ...Typography.headlineSm,
      color: colors.primary,
    },
    card: {
      padding: Spacing.sm,
      gap: Spacing.xs,
    },
    body: {
      ...Typography.bodyMd,
      color: colors.onSurface,
    },
  });
