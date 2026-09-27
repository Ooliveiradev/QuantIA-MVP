import { randomUUID } from "node:crypto";
import { test as base, expect } from "@playwright/test";

/** Authenticate through the real Next route against the local fake provider. */
export const test = base.extend({
  context: async ({ context, baseURL }, provideContext) => {
    const response = await context.request.post("/api/auth/login", {
      headers: { Origin: baseURL!, "x-forwarded-for": randomUUID() },
      data: { email: "beta@example.test", password: "synthetic-password" },
    });
    expect(response.ok()).toBe(true);
    await provideContext(context);
  },
});
export { expect };
