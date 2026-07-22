import { describe, expect, it } from "vitest";
import { isTransientError, withRetry } from "./retry";
import {
  CONSENT_ACTION_SELECTORS,
  SPA_ROOT_SELECTORS,
  SKELETON_SELECTORS,
} from "./selectors";
import { createScanLogger } from "./logger";

describe("pipeline retry", () => {
  it("retries transient failures then succeeds", async () => {
    let attempts = 0;
    const value = await withRetry(
      async () => {
        attempts += 1;
        if (attempts < 3) throw new Error("Timeout 45000ms exceeded");
        return "ok";
      },
      { attempts: 3, baseDelayMs: 1 },
    );

    expect(value).toBe("ok");
    expect(attempts).toBe(3);
  });

  it("does not retry non-transient errors", async () => {
    let attempts = 0;
    await expect(
      withRetry(
        async () => {
          attempts += 1;
          throw new Error("Invalid selector");
        },
        { attempts: 3, baseDelayMs: 1 },
      ),
    ).rejects.toThrow(/Invalid selector/);
    expect(attempts).toBe(1);
  });

  it("detects common transient messages", () => {
    expect(isTransientError(new Error("net::ERR_CONNECTION_RESET"))).toBe(true);
    expect(isTransientError(new Error("Execution context was destroyed"))).toBe(
      true,
    );
    expect(isTransientError(new Error("Validation failed"))).toBe(false);
  });
});

describe("pipeline selectors", () => {
  it("includes framework-agnostic SPA roots and skeleton hints", () => {
    expect(SPA_ROOT_SELECTORS).toContain("#__next");
    expect(SPA_ROOT_SELECTORS).toContain("#__nuxt");
    expect(SPA_ROOT_SELECTORS).toContain("#root");
    expect(SKELETON_SELECTORS.some((item) => /skeleton/i.test(item))).toBe(
      true,
    );
  });

  it("includes common consent actions without site-specific domains", () => {
    expect(CONSENT_ACTION_SELECTORS.length).toBeGreaterThan(10);
    const joined = CONSENT_ACTION_SELECTORS.join("\n");
    expect(joined).toMatch(/Accept/i);
    expect(joined).not.toMatch(/example\.com|stripe\.com|shopify/i);
  });
});

describe("scan logger", () => {
  it("records stage timing", () => {
    const logger = createScanLogger("scan-test", "desktop");
    logger.stage("stabilize", "started");
    logger.stage("stabilize", "completed", { detail: "quiet" });
    const stages = logger.getStages();
    expect(stages).toHaveLength(1);
    expect(stages[0]?.status).toBe("completed");
    expect(stages[0]?.durationMs).toBeTypeOf("number");
  });
});
