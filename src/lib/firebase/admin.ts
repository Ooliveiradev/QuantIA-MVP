import "server-only";
import {
  applicationDefault,
  cert,
  getApp,
  getApps,
  initializeApp,
} from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

const PROJECT_ID = "quantia-d533b";
const ADMIN_APP_NAME = "quantia-admin";

function getAdminApp() {
  // Firebase Admin honors emulator variables automatically; never accept
  // unsigned emulator tokens or redirect writes in a production process.
  if (
    process.env.NODE_ENV === "production" &&
    (process.env.FIREBASE_AUTH_EMULATOR_HOST ||
      process.env.FIRESTORE_EMULATOR_HOST)
  )
    return null;
  const existing = getApps().find((app) => app.name === ADMIN_APP_NAME);
  if (existing) return getApp(ADMIN_APP_NAME);

  const json = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  const adc = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();
  const emulator =
    process.env.NODE_ENV !== "production" &&
    !!process.env.FIREBASE_AUTH_EMULATOR_HOST;
  if (!json && !adc && !emulator) return null;

  try {
    const serviceAccount = json
      ? (JSON.parse(json) as { project_id?: string })
      : null;
    if (serviceAccount && serviceAccount.project_id !== PROJECT_ID) return null;
    const credential = json
      ? cert(serviceAccount as Parameters<typeof cert>[0])
      : emulator
        ? undefined
        : applicationDefault();
    return initializeApp(
      { ...(credential ? { credential } : {}), projectId: PROJECT_ID },
      ADMIN_APP_NAME,
    );
  } catch {
    return null;
  }
}

export function getFirebaseAdminAuth(): Auth | null {
  const app = getAdminApp();
  return app ? getAuth(app) : null;
}

export function getFirebaseAdminDb(): Firestore | null {
  const app = getAdminApp();
  return app ? getFirestore(app) : null;
}
