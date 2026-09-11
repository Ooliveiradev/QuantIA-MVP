// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ReportIssueButton } from "./report-issue-button";

describe("ReportIssueButton Component", () => {
  afterEach(() => {
    cleanup();
  });

  it("renderiza variante padrão 'outline'", () => {
    render(<ReportIssueButton variant="outline" />);
    const btn = screen.getByRole("button", { name: /reportar problema/i });
    expect(btn).toBeDefined();
  });

  it("renderiza variante 'prominent'", () => {
    render(<ReportIssueButton variant="prominent" />);
    const btn = screen.getByRole("button", { name: /reportar problema/i });
    expect(btn).toBeDefined();
    expect(btn.className).toContain("bg-amber-500");
  });

  it("renderiza variante 'floating' fixa", () => {
    render(<ReportIssueButton variant="floating" />);
    const btn = screen.getByRole("button", { name: /reportar problema/i });
    expect(btn).toBeDefined();
    expect(btn.className).toContain("fixed");
  });
});
