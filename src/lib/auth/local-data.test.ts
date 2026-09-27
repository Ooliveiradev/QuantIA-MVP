// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clearLocalProjectData,
  LOCAL_PROJECT_KEYS,
} from "@/lib/auth/local-data";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("privacidade dos dados locais", () => {
  it("remove apenas projetos e escopos do QuantIA", () => {
    LOCAL_PROJECT_KEYS.forEach((key) => localStorage.setItem(key, "private"));
    localStorage.setItem("unrelated", "preserve");
    expect(clearLocalProjectData()).toBe(true);
    LOCAL_PROJECT_KEYS.forEach((key) =>
      expect(localStorage.getItem(key)).toBeNull(),
    );
    expect(localStorage.getItem("unrelated")).toBe("preserve");
  });
  it("informa falha e tenta limpar as demais chaves", () => {
    const remove = vi
      .spyOn(window.localStorage, "removeItem")
      .mockImplementationOnce(() => {
        throw new Error("denied");
      });
    expect(clearLocalProjectData()).toBe(false);
    expect(remove).toHaveBeenCalledTimes(3);
  });
});
