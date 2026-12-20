import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getApps, initializeApp } from 'firebase/app';
import {
  getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut,
  type Auth, type User,
} from 'firebase/auth';

interface FirebaseAuthContextValue {
  isLoaded: boolean;
  isSignedIn: boolean;
  user: User | null;
  error: string | null;
  getToken: () => Promise<string | null>;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextValue | null>(null);

function firebaseAuth(): Auth {
  const config = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  };
  const missing = Object.entries(config).filter(([, value]) => !value).map(([key]) => key);
  if (missing.length) {
    throw new Error(`Missing Firebase client configuration: ${missing.join(', ')}.`);
  }
  const app = getApps().find((candidate) => candidate.name === '[DEFAULT]') ?? initializeApp(config);
  return getAuth(app);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Firebase sign-in could not be initialized.';
}

export function FirebaseAuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<Auth | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    try {
      const instance = firebaseAuth();
      setAuth(instance);
      unsubscribe = onAuthStateChanged(instance, (nextUser) => {
        setUser(nextUser);
        setError(null);
        setIsLoaded(true);
      }, (authError) => {
        setError(`Could not initialize Firebase sign-in: ${authError.message}`);
        setIsLoaded(true);
      });
    } catch (authError) {
      setError(errorMessage(authError));
      setIsLoaded(true);
    }
    return () => unsubscribe?.();
  }, []);

  const getToken = useCallback(async () => user ? user.getIdToken() : null, [user]);
  const signInWithGoogle = useCallback(async () => {
    if (!auth) throw new Error(error ?? 'Firebase sign-in is unavailable.');
    await signInWithPopup(auth, new GoogleAuthProvider());
  }, [auth, error]);
  const signOutUser = useCallback(async () => {
    if (auth) await signOut(auth);
  }, [auth]);
  const value = useMemo(() => ({
    isLoaded,
    isSignedIn: user !== null,
    user,
    error,
    getToken,
    signInWithGoogle,
    signOutUser,
  }), [error, getToken, isLoaded, signInWithGoogle, signOutUser, user]);

  return <FirebaseAuthContext.Provider value={value}>{children}</FirebaseAuthContext.Provider>;
}

export function useFirebaseAuth(): FirebaseAuthContextValue {
  const auth = useContext(FirebaseAuthContext);
  if (!auth) throw new Error('useFirebaseAuth must be used within FirebaseAuthProvider.');
  return auth;
}
