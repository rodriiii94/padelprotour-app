import * as AppleAuthentication from 'expo-apple-authentication';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet } from 'react-native';

import { ApiError } from '@/api/types';
import { Radii } from '@/theme/tokens';

type Props = {
  onSignIn: (idToken: string, name?: string) => Promise<void>;
  onError: (message: string) => void;
};

const BUTTON_HEIGHT = 48;

/**
 * Botón nativo de Apple (obligatorio en la App Store al ofrecer login con Google). Solo en iOS:
 * el backend valida el `id_token` con POST /auth/apple.
 */
export function AppleSignInButton({ onSignIn, onError }: Props) {
  const [isAvailable, setIsAvailable] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    AppleAuthentication.isAvailableAsync()
      .then(setIsAvailable)
      .catch(() => setIsAvailable(false));
  }, []);

  if (!isAvailable) {
    return null;
  }

  async function handlePress() {
    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });
      if (!credential.identityToken) {
        onError('No se pudo iniciar sesión con Apple.');
        return;
      }
      // Apple solo da el nombre la primera vez que el usuario autoriza la app.
      const name = credential.fullName
        ? AppleAuthentication.formatFullName(credential.fullName).trim() || undefined
        : undefined;
      await onSignIn(credential.identityToken, name);
    } catch (e) {
      if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') {
        return;
      }
      onError(e instanceof ApiError ? e.message : 'No se pudo iniciar sesión con Apple.');
    }
  }

  return (
    <AppleAuthentication.AppleAuthenticationButton
      buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
      buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
      cornerRadius={Radii.md}
      style={styles.button}
      onPress={handlePress}
    />
  );
}

const styles = StyleSheet.create({
  button: {
    width: '100%',
    height: BUTTON_HEIGHT,
  },
});
