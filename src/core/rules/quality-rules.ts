import type { Finding } from "@/core/evidence/types";
import {
  buildFindingId,
  evidenceFingerprint,
} from "@/core/evidence/finding-id";
import {
  attachScreenshot,
  createEvidence,
  desktopElements,
  finalizeFinding,
  parsePx,
  type RuleContext,
} from "./context";

export function runQualityRules(ctx: RuleContext): Finding[] {
  const findings: Finding[] = [];

  const textElements = desktopElements(ctx).filter((el) => {
    const tag = el.outerHTML.split(" ")[0]?.replace("<", "").toLowerCase();
    return (
      tag === "p" ||
      tag === "span" ||
      tag === "li" ||
      tag === "label" ||
      /^h[1-6]$/.test(tag ?? "")
    );
  });

  const smallText = textElements.filter((el) => {
    const fontSize = parsePx(el.computedStyles?.fontSize);
    return fontSize !== null && fontSize < 14 && (el.textContent?.length ?? 0) > 20;
  });

  for (const target of smallText.slice(0, 2)) {
    const occurrence = findings.filter((finding) =>
      finding.id.startsWith("finding-small-text"),
    ).length;
    const findingId = buildFindingId({
      ruleKey: "finding-small-text",
      viewport: "desktop",
      selector: target.selector,
      fingerprint: evidenceFingerprint({
        boundingBox: target.boundingBox,
        selector: target.selector,
        domSnapshot: target.outerHTML,
      }),
      occurrence,
    });
    const fontSize = target.computedStyles?.fontSize ?? "unknown";
    const visualEvidence = attachScreenshot(
      ctx,
      createEvidence(
        {
          findingId,
          category: "layout",
          severity: "medium",
          confidence: 90,
          source: "computed_styles",
          viewport: "desktop",
          selector: target.selector,
          boundingBox: target.boundingBox,
          screenshot: null,
          domSnapshot: target.outerHTML,
          computedStyles: target.computedStyles,
          textContent:
            target.textContent?.slice(0, 80) ||
            `Font size ${fontSize}`,
          ruleReference: null,
        },
        ctx.timestamp,
      ),
      target.boundingBox,
      "desktop",
    );

    findings.push(
      finalizeFinding(ctx, {
        id: findingId,
        ruleId: "layout.small-text",
        title: `Body text below 14px (${fontSize})`,
        severity: "medium",
        visualEvidence: [visualEvidence],
        measurement: {
          what: "Measured computed font-size on text block.",
          value: fontSize,
          unit: "px",
        },
        evidence: {
          whatSupports: "Computed style inspection and text block screenshot.",
          whyDetected: `Font size ${fontSize} is below the 14px readability threshold.`,
          visualReference: "Highlighted text block in desktop screenshot.",
        },
        recommendation: "Use at least 16px for body copy; 14px minimum for captions.",
        businessImpact:
          "Small text reduces readability, especially on mobile and for low-vision users.",
        developerFix: `Increase font-size on ${target.selector} to 16px or use rem scale.`,
        limitation: "Legal fine print may intentionally use smaller type.",
      }),
    );
  }

  const cramped = textElements.filter((el) => {
    const lineHeight = parsePx(el.computedStyles?.lineHeight);
    const fontSize = parsePx(el.computedStyles?.fontSize);
    if (!lineHeight || !fontSize || fontSize < 12) return false;
    return lineHeight / fontSize < 1.3 && (el.textContent?.length ?? 0) > 40;
  });

  if (cramped.length > 0) {
    const target = cramped[0];
    const lineHeight = target.computedStyles?.lineHeight ?? "unknown";
    const visualEvidence = attachScreenshot(
      ctx,
      createEvidence(
        {
          findingId: "finding-tight-line-height",
          category: "layout",
          severity: "low",
          confidence: 90,
          source: "computed_styles",
          viewport: "desktop",
          selector: target.selector,
          boundingBox: target.boundingBox,
          screenshot: null,
          domSnapshot: target.outerHTML,
          computedStyles: target.computedStyles,
          textContent: `Line-height ${lineHeight}`,
          ruleReference: null,
        },
        ctx.timestamp,
      ),
      target.boundingBox,
      "desktop",
    );

    findings.push(
      finalizeFinding(ctx, {
        id: "finding-tight-line-height",
        ruleId: "layout.tight-line-height",
        title: "Tight line-height on paragraph text",
        severity: "low",
        visualEvidence: [visualEvidence],
        measurement: {
          what: "Compared line-height to font-size ratio on paragraph text.",
          value: lineHeight,
        },
        evidence: {
          whatSupports: "Computed line-height and paragraph screenshot.",
          whyDetected: "Line-height ratio is below 1.3 on a long text block.",
          visualReference: "Highlighted paragraph in desktop screenshot.",
        },
        recommendation: "Use line-height of 1.5–1.6 for body text blocks.",
        businessImpact: "Dense lines slow reading and increase cognitive load.",
        developerFix: `Set line-height: 1.5 on ${target.selector}`,
        limitation: "Headings may intentionally use tighter leading.",
      }),
    );
  }

  const buttons = desktopElements(ctx).filter((el) => {
    const tag = el.outerHTML.split(" ")[0]?.replace("<", "").toLowerCase();
    return tag === "button" || el.outerHTML.includes('role="button"');
  });

  if (buttons.length >= 2) {
    const heights = buttons
      .map((b) => b.boundingBox.height)
      .filter((h) => h > 0);
    const uniqueHeights = new Set(heights.map((h) => Math.round(h / 4) * 4));
    if (uniqueHeights.size > 3) {
      const target = buttons[0];
      const visualEvidence = attachScreenshot(
        ctx,
        createEvidence(
          {
            findingId: "finding-inconsistent-buttons",
            category: "layout",
            severity: "low",
            confidence: 65,
            source: "computed_styles",
            viewport: "desktop",
            selector: target.selector,
            boundingBox: target.boundingBox,
            screenshot: null,
            domSnapshot: null,
            computedStyles: target.computedStyles,
            textContent: `${uniqueHeights.size} distinct button heights`,
            ruleReference: null,
          },
          ctx.timestamp,
        ),
        target.boundingBox,
        "desktop",
      );

      findings.push(
        finalizeFinding(ctx, {
          id: "finding-inconsistent-buttons",
          ruleId: "layout.inconsistent-buttons",
          title: "Inconsistent button sizes detected",
          severity: "low",
          visualEvidence: [visualEvidence],
          measurement: {
            what: "Compared button bounding-box heights across the page.",
            value: uniqueHeights.size,
            unit: "distinct heights",
          },
          heuristic: {
            observation: "Buttons vary noticeably in height.",
            rationale: "Consistent button sizing reinforces affordance and brand polish.",
          },
          evidence: {
            whatSupports: "Button dimension measurements and screenshot of control styles.",
            whyDetected: `${uniqueHeights.size} distinct button heights were measured.`,
            visualReference: "Highlighted button in desktop screenshot.",
          },
          recommendation:
            "Standardize button height, padding, and border-radius across the page.",
          businessImpact:
            "Visual inconsistency weakens brand polish and affordance clarity.",
          developerFix: "Use a shared button component with fixed size tokens.",
          limitation: "Icon-only buttons may differ by design.",
        }),
      );
    }
  }

  const trustPattern =
    /privacy|terms|©|copyright|ssl|secure|gdpr|cookie|refund|guarantee/i;
  if (
    !trustPattern.test(ctx.scan.componentMap.visibleText) &&
    !trustPattern.test(ctx.scan.html)
  ) {
    const footer = ctx.pageStructure.sections.find((s) => s.type === "footer");
    const box = footer?.boundingBox ?? {
      x: 0,
      y: Math.max(0, (ctx.scan.captures[0]?.imageSize.height ?? 900) - 200),
      width: 400,
      height: 200,
    };

    const visualEvidence = attachScreenshot(
      ctx,
      createEvidence(
        {
          findingId: "finding-missing-trust-signals",
          category: "ux-heuristics",
          severity: "medium",
          confidence: 60,
          source: "page_text",
          viewport: "desktop",
          selector: footer?.selector ?? "body",
          boundingBox: box,
          screenshot: null,
          domSnapshot: null,
          computedStyles: null,
          textContent: "No privacy/terms/trust keywords found",
          ruleReference: null,
        },
        ctx.timestamp,
      ),
      box,
      "desktop",
    );

    findings.push(
      finalizeFinding(ctx, {
        id: "finding-missing-trust-signals",
        ruleId: "ux-heuristics.missing-trust-signals",
        title: "Limited trust signals detected on page",
        severity: "medium",
        visualEvidence: [visualEvidence],
        heuristic: {
          observation: "No privacy, terms, or trust keywords in visible page text.",
          rationale: "First-time visitors look for policy and security cues before committing.",
        },
        evidence: {
          whatSupports: "Visible text and HTML keyword scan.",
          whyDetected: "Trust-related keywords were not found in captured page content.",
          visualReference: "Highlighted page region in desktop screenshot.",
        },
        recommendation:
          "Surface privacy policy, security badges, or guarantees near forms and checkout.",
        businessImpact:
          "Users hesitate to share data or pay when trust cues are absent.",
        developerFix:
          "Add footer links to Privacy/Terms and security messaging near CTAs.",
        limitation: "Trust may be conveyed visually without matching keywords.",
        hypothesisOnly: true,
      }),
    );
  }

  if (ctx.captureDiagnostics.hasInfiniteScroll) {
    const capture = ctx.scan.captures.find((c) => c.viewport === "desktop");
    const box = {
      x: 0,
      y: Math.max(0, (capture?.imageSize.height ?? 900) - 80),
      width: capture?.size.width ?? 1440,
      height: 80,
    };
    const visualEvidence = attachScreenshot(
      ctx,
      createEvidence(
        {
          findingId: "finding-infinite-scroll",
          category: "ux-heuristics",
          severity: "low",
          confidence: 70,
          source: "navigation_structure",
          viewport: "desktop",
          selector: "body",
          boundingBox: box,
          screenshot: null,
          domSnapshot: null,
          computedStyles: null,
          textContent: "Page height grew during scroll capture",
          ruleReference: null,
        },
        ctx.timestamp,
      ),
      box,
      "desktop",
    );

    findings.push(
      finalizeFinding(ctx, {
        id: "finding-infinite-scroll",
        ruleId: "ux-heuristics.infinite-scroll",
        title: "Infinite scroll may hide content from capture",
        severity: "low",
        visualEvidence: [visualEvidence],
        measurement: {
          what: "Compared page height before and after incremental scroll during capture.",
          value: ctx.captureDiagnostics.postScrollHeight - ctx.captureDiagnostics.preScrollHeight,
          unit: "px growth",
        },
        evidence: {
          whatSupports: "Capture diagnostics from scroll preparation step.",
          whyDetected: "Page height grew significantly while scrolling before screenshot.",
          visualReference: "Highlighted bottom scroll region in desktop screenshot.",
        },
        recommendation:
          "For auditability, provide paginated views or load-all for key flows.",
        businessImpact:
          "Below-fold content loaded via infinite scroll may be missed in reviews.",
        developerFix:
          "Document scroll containers; consider max-height pagination for feeds.",
        limitation: "Capture still scrolls to load lazy content when possible.",
      }),
    );
  }

  return findings.filter((f) => f.hypothesisOnly || f.visualEvidence.length > 0);
}
