import { initializeApp, deleteApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

/** All users are synthetic and exist only inside the local Auth emulator. */
export default async function seedFirebase() {
  process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
  const app = initializeApp({ projectId: "quantia-d533b" }, "quantia-e2e-seed");
  try {
    for (const [uid, email] of [
      ["beta-e2e-user", "beta@example.test"],
      ["other-e2e-user", "other@example.test"],
    ]) {
      await getAuth(app).createUser({
        uid,
        email,
        password: "synthetic-password",
        emailVerified: true,
      });
    }
  } finally {
    await deleteApp(app);
  }
}
