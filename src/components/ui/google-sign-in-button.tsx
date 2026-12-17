import { Image } from 'expo-image';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text } from 'react-native';

import { ApiError } from '@/api/types';
import { isGoogleSignInConfigured, signInWithGoogle } from '@/lib/google-signin';
import { Radii, Spacing } from '@/theme/tokens';

type Props = {
  onIdToken: (idToken: string) => void | Promise<void>;
  onError: (message: string) => void;
};

/** Mismo alto que el botón nativo de Apple, para que los dos se vean como pareja. */
const BUTTON_HEIGHT = 48;
const LOGO_SIZE = 20;
/** Colores del botón claro de las guías de marca de Google. */
const GOOGLE_BUTTON_BACKGROUND = '#FFFFFF';
const GOOGLE_BUTTON_TEXT = '#1F1F1F';

const googleLogo = require('../../../assets/images/google-g.svg');

/** Oculto en web (la librería nativa no tiene soporte web) y si no hay `webClientId` configurado. */
export function GoogleSignInButton({ onIdToken, onError }: Props) {
  const [isSigningIn, setIsSigningIn] = useState(false);

  if (Platform.OS === 'web' || !isGoogleSignInConfigured) {
    return null;
  }

  async function handlePress() {
    setIsSigningIn(true);
    try {
      const idToken = await signInWithGoogle();
      if (idToken) {
        await onIdToken(idToken);
      }
    } catch (e) {
      onError(e instanceof ApiError ? e.message : 'No se pudo iniciar sesión con Google.');
    } finally {
      setIsSigningIn(false);
    }
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Continuar con Google"
      accessibilityState={{ disabled: isSigningIn, busy: isSigningIn }}
      disabled={isSigningIn}
      onPress={handlePress}
      style={({ pressed }) => [styles.button, (pressed || isSigningIn) && styles.dimmed]}>
      <Image source={googleLogo} style={styles.logo} contentFit="contain" />
      <Text style={styles.label}>{isSigningIn ? 'Conectando…' : 'Continuar con Google'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: '100%',
    height: BUTTON_HEIGHT,
    borderRadius: Radii.md,
    backgroundColor: GOOGLE_BUTTON_BACKGROUND,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
  },
  dimmed: {
    opacity: 0.7,
  },
  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
  },
  label: {
    color: GOOGLE_BUTTON_TEXT,
    fontSize: 19,
    fontWeight: '500',
  },
});
