import { AppUser, getFirebaseAuth, isFirebaseConfigured } from './firebaseClient';

export type { AppUser } from './firebaseClient';

declare const require: (moduleName: string) => any;

function authErrorCode(error: unknown): string {
  return String((error as { code?: string })?.code ?? '');
}

function friendlyAuthError(error: unknown): string {
  switch (authErrorCode(error)) {
    case 'auth/invalid-email':
      return 'Adresse e-mail invalide.';
    case 'auth/missing-password':
      return 'Saisis ton mot de passe.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'E-mail ou mot de passe incorrect.';
    case 'auth/email-already-in-use':
      return 'Un compte existe déjà avec cet e-mail.';
    case 'auth/weak-password':
      return 'Le mot de passe doit contenir au moins 6 caractères.';
    case 'auth/too-many-requests':
      return 'Trop de tentatives. Réessaie dans quelques minutes.';
    case 'auth/network-request-failed':
      return 'Connexion impossible. Vérifie ta connexion Internet.';
    case 'auth/user-disabled':
      return 'Ce compte a été désactivé.';
    default:
      return 'Opération impossible pour le moment. Réessaie.';
  }
}

function toAppUser(user: any): AppUser | null {
  if (!user?.uid) return null;
  return { uid: user.uid, email: user.email ?? null };
}

export function subscribeToAuth(onChange: (user: AppUser | null) => void): () => void {
  if (!isFirebaseConfigured()) {
    onChange(null);
    return () => {};
  }

  const { onAuthStateChanged } = require('@firebase/auth');
  return onAuthStateChanged(getFirebaseAuth(), (user: any) => onChange(toAppUser(user)));
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase n’est pas configuré.');
  }

  const { signInWithEmailAndPassword } = require('@firebase/auth');
  try {
    await signInWithEmailAndPassword(getFirebaseAuth(), email.trim(), password);
  } catch (error) {
    throw new Error(friendlyAuthError(error));
  }
}

export async function signUpWithEmail(email: string, password: string): Promise<void> {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase n’est pas configuré.');
  }

  const { createUserWithEmailAndPassword } = require('@firebase/auth');
  try {
    await createUserWithEmailAndPassword(getFirebaseAuth(), email.trim(), password);
  } catch (error) {
    throw new Error(friendlyAuthError(error));
  }
}

export async function signOutUser(): Promise<void> {
  if (!isFirebaseConfigured()) return;

  const { signOut } = require('@firebase/auth');
  await signOut(getFirebaseAuth());
}
