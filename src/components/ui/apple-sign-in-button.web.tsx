type Props = {
  onSignIn: (idToken: string, name?: string) => Promise<void>;
  onError: (message: string) => void;
};

/** En web no hay login con Apple: el botón nativo solo existe en iOS. */
export function AppleSignInButton(_props: Props) {
  return null;
}
