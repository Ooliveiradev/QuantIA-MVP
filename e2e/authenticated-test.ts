import { randomUUID } from "node:crypto";
import { test as base, expect } from "@playwright/test";
import { emulatorIdToken } from "./support/firebase-auth";

/** Authenticate through the real Next route against the Firebase Auth emulator. */
export const test = base.extend({
  context: async ({ context, baseURL }, provideContext) => {
    await context.addInitScript(() => {
      localStorage.setItem("quantia:analytics-consent", "declined");
    });
    const idToken = await emulatorIdToken(context.request);
    const response = await context.request.post("/api/auth/login", {
      headers: { Origin: baseURL!, "x-forwarded-for": randomUUID() },
      data: { idToken },
    });
    expect(response.ok()).toBe(true);
    await provideContext(context);
  },
});
export { expect };
