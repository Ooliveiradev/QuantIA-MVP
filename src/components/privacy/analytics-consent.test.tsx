// @vitest-environment happy-dom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AnalyticsConsent } from "./analytics-consent";

const analytics = vi.hoisted(() => ({
  get: vi.fn(() => ({})),
  supported: vi.fn(async () => true),
  consent: vi.fn(),
  enabled: vi.fn(),
}));
vi.mock("@/lib/firebase/client", () => ({ getFirebaseApp: () => ({}) }));
vi.mock("firebase/analytics", () => ({
  getAnalytics: analytics.get,
  isSupported: analytics.supported,
  setConsent: analytics.consent,
  setAnalyticsCollectionEnabled: analytics.enabled,
}));

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});
afterEach(() => cleanup());

it("não carrega Analytics sem consentimento e permite recusar", async () => {
  render(<AnalyticsConsent />);
  expect(
    screen.getByRole("region", { name: "Preferências de privacidade" }),
  ).toBeTruthy();
  expect(analytics.get).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Recusar" }));
  expect(localStorage.getItem("quantia:analytics-consent")).toBe("declined");
  expect(screen.getByRole("button", { name: "Privacidade" })).toBeTruthy();
  expect(analytics.get).not.toHaveBeenCalled();
});

it("carrega Analytics após aceitar e permite retirar consentimento", async () => {
  render(<AnalyticsConsent />);
  fireEvent.click(screen.getByRole("button", { name: "Aceitar análise" }));
  await waitFor(() => expect(analytics.get).toHaveBeenCalledOnce());
  expect(analytics.consent).toHaveBeenCalledWith({
    analytics_storage: "granted",
  });
  fireEvent.click(screen.getByRole("button", { name: "Privacidade" }));
  fireEvent.click(screen.getByRole("button", { name: "Recusar" }));
  await waitFor(() =>
    expect(analytics.enabled).toHaveBeenCalledWith({}, false),
  );
  expect(analytics.consent).toHaveBeenCalledWith({
    analytics_storage: "denied",
  });
});

it("respeita escolha já gravada e alterações de outra aba", async () => {
  localStorage.setItem("quantia:analytics-consent", "declined");
  render(<AnalyticsConsent />);
  expect(screen.getByRole("button", { name: "Privacidade" })).toBeTruthy();
  expect(analytics.get).not.toHaveBeenCalled();
  await act(async () => {
    localStorage.removeItem("quantia:analytics-consent");
    window.dispatchEvent(new Event("storage"));
  });
  expect(
    screen.getByRole("region", { name: "Preferências de privacidade" }),
  ).toBeTruthy();
});
