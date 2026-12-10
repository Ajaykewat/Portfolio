import type { FirebaseApp } from 'firebase/app';
import type { Analytics } from 'firebase/analytics';
import type { FirebasePerformance } from 'firebase/performance';

const firebaseConfig = {
  apiKey: import.meta.env.PUBLIC_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.PUBLIC_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.PUBLIC_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.PUBLIC_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.PUBLIC_FIREBASE_APP_ID || '',
  measurementId: import.meta.env.PUBLIC_FIREBASE_MEASUREMENT_ID || '',
};

export function isFirebaseConfigured(): boolean {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
}

let cachedAppPromise: Promise<FirebaseApp | null> | null = null;
let cachedAnalyticsPromise: Promise<Analytics | null> | null = null;
let cachedPerformancePromise: Promise<FirebasePerformance | null> | null = null;

export function getFirebaseApp(): Promise<FirebaseApp | null> {
  if (!isFirebaseConfigured()) return Promise.resolve(null);
  if (cachedAppPromise) return cachedAppPromise;

  cachedAppPromise = (async () => {
    const { initializeApp, getApps, getApp } = await import('firebase/app');
    return getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  })();

  return cachedAppPromise;
}

export async function getFirestoreClient() {
  const app = await getFirebaseApp();
  if (!app) return null;
  const firestore = await import('firebase/firestore/lite');
  return {
    db: firestore.getFirestore(app),
    addDoc: firestore.addDoc,
    collection: firestore.collection,
    serverTimestamp: firestore.serverTimestamp,
  };
}

export function getFirebaseAnalytics(): Promise<Analytics | null> {
  if (typeof window === 'undefined' || !firebaseConfig.measurementId || !isFirebaseConfigured()) {
    return Promise.resolve(null);
  }

  if (!cachedAnalyticsPromise) {
    cachedAnalyticsPromise = (async () => {
      try {
        const app = await getFirebaseApp();
        if (!app) return null;
        const { getAnalytics, isSupported } = await import('firebase/analytics');
        return (await isSupported()) ? getAnalytics(app) : null;
      } catch {
        return null;
      }
    })();
  }

  return cachedAnalyticsPromise;
}

export function getFirebasePerformance(): Promise<FirebasePerformance | null> {
  if (typeof window === 'undefined' || !isFirebaseConfigured()) {
    return Promise.resolve(null);
  }

  if (!cachedPerformancePromise) {
    cachedPerformancePromise = (async () => {
      try {
        const app = await getFirebaseApp();
        if (!app) return null;
        const { getPerformance } = await import('firebase/performance');
        return getPerformance(app);
      } catch {
        return null;
      }
    })();
  }

  return cachedPerformancePromise;
}
