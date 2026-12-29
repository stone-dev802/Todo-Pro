declare const require: (moduleName: string) => any;

export type AppUser = {
  uid: string;
  email: string | null;
};

function firebaseConfig() {
  return {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  };
}

export function isFirebaseConfigured(): boolean {
  const config = firebaseConfig();
  return Boolean(config.apiKey && config.projectId && config.appId);
}

let appCache: any = null;

export function getFirebaseApp() {
  if (appCache) return appCache;

  const { initializeApp, getApps, getApp } = require('firebase/app');
  appCache = getApps().length ? getApp() : initializeApp(firebaseConfig());
  return appCache;
}

function requireAuthModule() {
  try {
    // The React Native build of @firebase/auth exposes getReactNativePersistence.
    return require('@firebase/auth');
  } catch {
    return require('firebase/auth');
  }
}

let authCache: any = null;

export function getFirebaseAuth() {
  if (authCache) return authCache;

  const app = getFirebaseApp();
  const authModule = requireAuthModule();
  const storageModule = require('@react-native-async-storage/async-storage');
  const asyncStorage = storageModule?.default ?? storageModule;
  const { initializeAuth, getAuth, getReactNativePersistence } = authModule;

  if (initializeAuth && getReactNativePersistence) {
    try {
      authCache = initializeAuth(app, {
        persistence: getReactNativePersistence(asyncStorage),
      });
      return authCache;
    } catch {
      // The auth instance is already initialized, fall back to getAuth below.
    }
  }

  authCache = getAuth(app);
  return authCache;
}

let dbCache: any = null;

export function getFirebaseDb() {
  if (dbCache) return dbCache;

  const app = getFirebaseApp();
  const { initializeFirestore, getFirestore } = require('firebase/firestore');

  try {
    dbCache = initializeFirestore(app, {
      experimentalForceLongPolling: true,
      ignoreUndefinedProperties: true,
    });
  } catch {
    dbCache = getFirestore(app);
  }

  return dbCache;
}
