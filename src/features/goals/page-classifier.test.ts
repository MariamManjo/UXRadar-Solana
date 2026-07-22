import { describe, expect, it } from "vitest";
import type { WebsiteScan } from "@/features/scanner/types";
import {
  EMPTY_CAPTURE_DIAGNOSTICS,
  EMPTY_PAGE_STRUCTURE,
} from "@/core/page-structure/types";
import { classifyPage } from "@/features/goals/page-classifier";
import { PageType } from "@/features/goals/types";

function mockScan(overrides: Partial<WebsiteScan> = {}): WebsiteScan {
  return {
    id: "scan-test",
    url: "https://example.com/sign-in",
    hostname: "example.com",
    startedAt: "2026-01-01T00:00:00.000Z",
    completedAt: "2026-01-01T00:00:01.000Z",
    metadata: {
      title: "Sign in",
      description: "Sign in to your account",
      url: "https://example.com/sign-in",
      finalUrl: "https://example.com/sign-in",
    },
    captures: [],
    html: `
      <form>
        <input type="email" name="email" />
        <input type="password" name="password" />
        <a href="/forgot-password">Forgot password?</a>
        <button>Sign in</button>
      </form>
    `,
    componentMap: {
      headings: [{ level: 1, text: "Sign in" }],
      buttons: [{ text: "Sign in", type: "submit", href: null, selector: "button" }],
      navigationLinks: [],
      visibleText: "Sign in to your account. Forgot password?",
    },
    errors: [],
    status: "completed",
    domEvidence: [],
    accessibilityScan: { status: "completed", violations: [] },
    axeResults: [],
    pageStructure: EMPTY_PAGE_STRUCTURE,
    captureDiagnostics: EMPTY_CAPTURE_DIAGNOSTICS,
    ...overrides,
  };
}

describe("page classifier", () => {
  it("classifies sign-in pages", () => {
    const result = classifyPage(mockScan());
    expect(result.pageType).toBe(PageType.SignIn);
    expect(result.confidence).toBeGreaterThan(50);
    expect(result.recommendedGoals.map((g) => g.goal.label)).toContain(
      "Sign-in completion",
    );
    expect(result.recommendedGoals.map((g) => g.goal.label)).not.toContain(
      "Demo bookings",
    );
  });

  it("classifies checkout pages", () => {
    const result = classifyPage(
      mockScan({
        url: "https://shop.example.com/checkout",
        metadata: {
          title: "Checkout",
          description: "Complete your payment",
          url: "https://shop.example.com/checkout",
          finalUrl: "https://shop.example.com/checkout",
        },
        html: `<form><input autocomplete="cc-number" /><input name="payment" /></form>`,
        componentMap: {
          headings: [{ level: 1, text: "Checkout" }],
          buttons: [{ text: "Pay now", type: "submit", href: null, selector: "button" }],
          navigationLinks: [],
          visibleText: "Payment details checkout",
        },
      }),
    );

    expect(result.pageType).toBe(PageType.Checkout);
    expect(result.recommendedGoals.map((g) => g.goal.label)).toContain(
      "Checkout completion",
    );
    expect(result.recommendedGoals.map((g) => g.goal.label)).not.toContain(
      "Demo bookings",
    );
  });

  it("classifies landing pages at root", () => {
    const result = classifyPage(
      mockScan({
        url: "https://saas.example.com/",
        metadata: {
          title: "Acme — Modern SaaS platform",
          description: "Book a demo or start free trial",
          url: "https://saas.example.com/",
          finalUrl: "https://saas.example.com/",
        },
        html: "<main><h1>Modern SaaS platform</h1></main>",
        componentMap: {
          headings: [{ level: 1, text: "Modern SaaS platform" }],
          buttons: [
            { text: "Book a demo", type: null, href: "/demo", selector: "a" },
            { text: "Start free trial", type: null, href: "/signup", selector: "a" },
          ],
          navigationLinks: [],
          visibleText: "Book a demo. Start free trial. Enterprise platform.",
        },
      }),
    );

    expect(result.pageType).toBe(PageType.Landing);
    expect(result.recommendedGoals.map((g) => g.goal.label)).toContain(
      "Demo bookings",
    );
  });

  it("respects page type override", () => {
    const result = classifyPage(mockScan(), "auto", PageType.Pricing);
    expect(result.pageType).toBe(PageType.Pricing);
    expect(result.recommendedGoals.map((g) => g.goal.label)).toContain(
      "Pricing clarity",
    );
  });

  it("adds accessibility preference without unrelated goals", () => {
    const result = classifyPage(mockScan(), "accessibility");
    const labels = result.recommendedGoals.map((g) => g.goal.label);
    expect(labels).toContain("Accessibility");
    expect(labels).not.toContain("Demo bookings");
  });

  it("records deterministic signals", () => {
    const result = classifyPage(mockScan());
    expect(
      result.detectedSignals.some((s) => s.description.includes("password")),
    ).toBe(true);
  });
});
