import * as Device from 'expo-device';
import { Platform } from 'react-native';

import { apiFetch, apiUpload } from './client';
import type { AuthToken, ProfileInput, RegisterResult, User } from './types';

const WEB_DEVICE_KEY = 'padelontour_device_id';

// El servidor revoca los tokens con el mismo nombre de dispositivo al iniciar sesión.
// En web todos los navegadores se llamarían igual, así que cada uno lleva su propio id.
function deviceName(): string {
  if (Platform.OS !== 'web') {
    return Device.deviceName ?? `${Platform.OS}-app`;
  }
  let id = globalThis.localStorage?.getItem(WEB_DEVICE_KEY);
  if (!id) {
    id = Math.random().toString(36).slice(2, 10);
    globalThis.localStorage?.setItem(WEB_DEVICE_KEY, id);
  }
  return `web-${id}`;
}

export function register(input: {
  name: string;
  email: string;
  password: string;
  accept_terms: boolean;
}): Promise<RegisterResult> {
  return apiFetch<RegisterResult>('/register', {
    method: 'POST',
    auth: false,
    body: input,
  });
}

export function login(input: { email: string; password: string }): Promise<AuthToken> {
  return apiFetch<AuthToken>('/login', {
    method: 'POST',
    auth: false,
    body: { ...input, device_name: deviceName() },
  });
}

export function verifyEmail(input: { token: string }): Promise<AuthToken> {
  return apiFetch<AuthToken>('/email/verify', {
    method: 'POST',
    auth: false,
    body: { ...input, device_name: deviceName() },
  });
}

export function resendVerification(input: { email: string }): Promise<{ message: string }> {
  return apiFetch<{ message: string }>('/email/resend', {
    method: 'POST',
    auth: false,
    body: input,
  });
}

export function loginWithGoogle(input: { id_token: string }): Promise<AuthToken> {
  return apiFetch<AuthToken>('/auth/google', {
    method: 'POST',
    auth: false,
    body: { ...input, device_name: deviceName() },
  });
}

/** Apple solo envía el nombre la primera vez, fuera del `id_token`. */
export function loginWithApple(input: { id_token: string; name?: string }): Promise<AuthToken> {
  return apiFetch<AuthToken>('/auth/apple', {
    method: 'POST',
    auth: false,
    body: { ...input, device_name: deviceName() },
  });
}

export function acceptTerms(): Promise<User> {
  return apiFetch<User>('/me/accept-terms', { method: 'POST' });
}

export function logout(): Promise<void> {
  return apiFetch<void>('/logout', { method: 'POST' });
}

export function me(): Promise<User> {
  return apiFetch<User>('/me');
}

export function updateProfile(input: ProfileInput): Promise<User> {
  return apiFetch<User>('/me', { method: 'PUT', body: input });
}

/** Elimina la cuenta (se anonimiza). Pide la contraseña, o el email si la cuenta solo usa Google/Apple. */
export function deleteAccount(input: { password?: string; email?: string }): Promise<void> {
  return apiFetch<void>('/me', { method: 'DELETE', body: input });
}

/** Sube la foto de perfil (ya recortada a cuadrado en el cliente; el servidor la vuelve a normalizar). */
export async function uploadAvatar(uri: string): Promise<User> {
  const form = new FormData();
  if (Platform.OS === 'web') {
    form.append('avatar', await (await fetch(uri)).blob(), 'avatar.jpg');
  } else {
    // En React Native un archivo se manda como { uri, name, type }.
    form.append('avatar', { uri, name: 'avatar.jpg', type: 'image/jpeg' } as unknown as Blob);
  }
  return apiUpload<User>('/me/avatar', form);
}

export function deleteAvatar(): Promise<User> {
  return apiFetch<User>('/me/avatar', { method: 'DELETE' });
}
