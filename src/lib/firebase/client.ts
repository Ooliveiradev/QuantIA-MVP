import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";

/** Browser configuration is public by design; never include Admin credentials here. */
export function getFirebaseApp(): FirebaseApp | null {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID;
  const measurementId = process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID;
  if (!apiKey || !appId) return null;

  return getApps().length
    ? getApp()
    : initializeApp({
        apiKey,
        appId,
        authDomain: "quantia-d533b.firebaseapp.com",
        projectId: "quantia-d533b",
        measurementId,
      });
}
