import { getReference, resolveAxeReference } from "@/core/references/registry";
import type { Evidence, Finding } from "@/core/evidence/types";
import {
  buildFindingId,
  evidenceFingerprint,
} from "@/core/evidence/finding-id";
import {
  attachScreenshot,
  createEvidence,
  desktopElements,
  finalizeFinding,
  htmlHasLabelFor,
  mobileElements,
  type RuleContext,
} from "./context";

function buildAxeEvidence(
  ctx: RuleContext,
  findingId: string,
  violation: RuleContext["axeViolations"][number],
  nodeIndex: number,
): Evidence | null {
  const node = violation.nodes[nodeIndex];
  if (!node) return null;

  const desktopEl = desktopElements(ctx).find((el) =>
    node.html ? el.outerHTML.includes(node.html.slice(0, 40)) : false,
  );

  const mobileEl = mobileElements(ctx).find((el) =>
    node.html ? el.outerHTML.includes(node.html.slice(0, 40)) : false,
  );

  const target = desktopEl ?? mobileEl;
  const viewport = desktopEl ? "desktop" : "mobile";
  const ref = resolveAxeReference(violation.tags);

  return attachScreenshot(
    ctx,
    createEvidence(
      {
        findingId,
        category: "accessibility",
        severity:
          violation.impact === "critical" || violation.impact === "serious"
            ? "high"
            : "medium",
        confidence: 98,
        source: "accessibility_scan",
        viewport,
        selector: node.target.join(" > ") ?? "unknown",
        boundingBox: target?.boundingBox ?? null,
        screenshot: null,
        domSnapshot: node.html ?? null,
        computedStyles: target?.computedStyles ?? null,
        textContent: node.failureSummary ?? violation.description,
        ruleReference: ref,
      },
      ctx.timestamp,
    ),
    target?.boundingBox ?? null,
    viewport,
  );
}

export function runAccessibilityRules(ctx: RuleContext): Finding[] {
  const findings: Finding[] = [];

  const inputs = desktopElements(ctx).filter((el) =>
    /^input|textarea|select$/i.test(
      el.outerHTML.split(" ")[0]?.replace("<", "") ?? "",
    ),
  );

  const unlabeled = inputs.filter((el) => {
    const html = el.outerHTML.toLowerCase();
    const hasAria =
      html.includes("aria-label") ||
      html.includes("aria-labelledby") ||
      (html.includes('id="') && htmlHasLabelFor(ctx.scan.html, el.selector));
    return !hasAria && !htmlHasLabelFor(ctx.scan.html, el.selector);
  });

  if (unlabeled.length > 0) {
    const target = unlabeled[0]!;
    const findingId = buildFindingId({
      ruleKey: "finding-missing-labels",
      viewport: "desktop",
      selector: target.selector,
      fingerprint: evidenceFingerprint({
        boundingBox: target.boundingBox,
        selector: target.selector,
        domSnapshot: target.outerHTML,
      }),
      occurrence: 0,
    });
    const ref = getReference("wcag-2.2-3.3.2");
    const visualEvidence = attachScreenshot(
      ctx,
      createEvidence(
        {
          findingId,
          category: "forms",
          severity: "high",
          confidence: 98,
          source: "dom_inspection",
          viewport: "desktop",
          selector: target.selector,
          boundingBox: target.boundingBox,
          screenshot: null,
          domSnapshot: target.outerHTML,
          computedStyles: target.computedStyles,
          textContent: target.textContent || "Form field without label",
          ruleReference: ref,
        },
        ctx.timestamp,
      ),
      target.boundingBox,
      "desktop",
    );

    findings.push(
      finalizeFinding(ctx, {
        id: findingId,
        ruleId: "forms.missing-label",
        title: "Form field missing an accessible label",
        severity: "high",
        visualEvidence: [visualEvidence],
        domSelector: target.selector,
        highlightedRegion: target.boundingBox,
        measurement: {
          what: "Checked label association via for/id, aria-label, and aria-labelledby.",
          value: "no association found",
        },
        evidence: {
          whatSupports:
            "DOM inspection of the highlighted input and surrounding markup.",
          whyDetected:
            "The control has no programmatic or visible label tying it to a field name.",
          visualReference:
            "Highlighted input in the desktop screenshot matches the reported selector.",
        },
        recommendation:
          "Associate each input with a visible label using for/id or aria-labelledby.",
        businessImpact:
          "Screen reader users cannot identify the field purpose, increasing form abandonment.",
        developerFix: `Add <label for="..."> or aria-label on ${target.selector}`,
        limitation: "May miss visually hidden or programmatic labels.",
      }),
    );
  }

  const images = desktopElements(ctx).filter((el) =>
    el.outerHTML.startsWith("<img"),
  );
  const missingAlt = images.filter(
    (el) => !/alt\s*=\s*["'][^"']*["']/i.test(el.outerHTML),
  );

  if (missingAlt.length > 0) {
    const target = missingAlt[0]!;
    const findingId = buildFindingId({
      ruleKey: "finding-missing-alt",
      viewport: "desktop",
      selector: target.selector,
      fingerprint: evidenceFingerprint({
        boundingBox: target.boundingBox,
        selector: target.selector,
        domSnapshot: target.outerHTML,
      }),
      occurrence: 0,
    });
    const ref = getReference("wcag-2.2-1.1.1");
    const visualEvidence = attachScreenshot(
      ctx,
      createEvidence(
        {
          findingId,
          category: "accessibility",
          severity: "high",
          confidence: 98,
          source: "html_attributes",
          viewport: "desktop",
          selector: target.selector,
          boundingBox: target.boundingBox,
          screenshot: null,
          domSnapshot: target.outerHTML,
          computedStyles: target.computedStyles,
          textContent: "Image missing alt text",
          ruleReference: ref,
        },
        ctx.timestamp,
      ),
      target.boundingBox,
      "desktop",
    );

    findings.push(
      finalizeFinding(ctx, {
        id: findingId,
        ruleId: "accessibility.missing-alt",
        title: "Image missing alt text",
        severity: "high",
        visualEvidence: [visualEvidence],
        domSelector: target.selector,
        highlightedRegion: target.boundingBox,
        measurement: {
          what: "Checked img element for a non-empty alt attribute.",
          value: "alt attribute missing",
        },
        evidence: {
          whatSupports:
            "HTML attribute inspection and screenshot of the image element.",
          whyDetected: "The image tag has no alt attribute in the captured DOM.",
          visualReference:
            "Highlighted image region in the desktop screenshot.",
        },
        recommendation:
          'Provide descriptive alt text, or alt="" if the image is decorative.',
        businessImpact:
          "Non-sighted users miss image meaning; comprehension and trust suffer.",
        developerFix: `Add alt attribute to ${target.selector}`,
        limitation: "Cannot judge alt text quality automatically.",
      }),
    );
  }

  for (const violation of ctx.axeViolations.slice(0, 12)) {
    for (
      let nodeIndex = 0;
      nodeIndex < Math.min(violation.nodes.length, 2);
      nodeIndex += 1
    ) {
      const node = violation.nodes[nodeIndex]!;
      const targetPath = node.target.join(">");
      const findingId = buildFindingId({
        ruleKey: `finding-axe-${violation.id}`,
        viewport: "desktop",
        selector: targetPath,
        fingerprint: evidenceFingerprint({
          targetPath,
          domSnapshot: node.html,
        }),
        occurrence: nodeIndex,
      });
      const visualEvidence = buildAxeEvidence(
        ctx,
        findingId,
        violation,
        nodeIndex,
      );
      if (!visualEvidence || !visualEvidence.boundingBox) continue;

      findings.push(
        finalizeFinding(ctx, {
          id: findingId,
          ruleId: "accessibility.axe-violation",
          title: violation.help,
          severity:
            violation.impact === "critical" || violation.impact === "serious"
              ? "high"
              : "medium",
          visualEvidence: [visualEvidence],
          domSelector: visualEvidence.selector,
          highlightedRegion: visualEvidence.boundingBox,
          measurement: {
            what: "axe-core accessibility scan against the rendered DOM.",
            value: violation.id,
          },
          evidence: {
            whatSupports:
              "Automated accessibility scan result linked to DOM node and screenshot.",
            whyDetected: violation.description,
            visualReference:
              "Highlighted element in the viewport screenshot matches the failing node.",
          },
          recommendation: violation.description,
          businessImpact:
            "Blocks assistive technology users and may violate accessibility requirements.",
          developerFix:
            violation.nodes[nodeIndex]?.failureSummary ?? violation.help,
          limitation:
            "Automated checks cover a subset of WCAG success criteria.",
        }),
      );
    }
  }

  return findings;
}

export function runMobileAccessibilityRules(ctx: RuleContext): Finding[] {
  const findings: Finding[] = [];
  const targets = mobileElements(ctx).filter((el) => {
    const tag = el.outerHTML.split(" ")[0]?.replace("<", "").toLowerCase();
    return (
      tag === "button" ||
      tag === "a" ||
      el.outerHTML.includes('role="button"')
    );
  });

  const small = targets.filter(
    (el) => el.boundingBox.height < 44 || el.boundingBox.width < 44,
  );

  small.slice(0, 3).forEach((target, occurrence) => {
    const findingId = buildFindingId({
      ruleKey: "finding-small-tap-target",
      viewport: "mobile",
      selector: target.selector,
      fingerprint: evidenceFingerprint({
        boundingBox: target.boundingBox,
        selector: target.selector,
        domSnapshot: target.outerHTML,
      }),
      occurrence,
    });
    const ref = getReference("apple-hig-targets");
    const visualEvidence = attachScreenshot(
      ctx,
      createEvidence(
        {
          findingId,
          category: "mobile",
          severity: "medium",
          confidence: 90,
          source: "computed_styles",
          viewport: "mobile",
          selector: target.selector,
          boundingBox: target.boundingBox,
          screenshot: null,
          domSnapshot: target.outerHTML,
          computedStyles: target.computedStyles,
          textContent:
            target.textContent ||
            `Tap target ${target.boundingBox.width}×${target.boundingBox.height}px`,
          ruleReference: ref,
        },
        ctx.timestamp,
      ),
      target.boundingBox,
      "mobile",
    );

    findings.push(
      finalizeFinding(ctx, {
        id: findingId,
        ruleId: "mobile.small-tap-target",
        title: `Tap target measures ${target.boundingBox.height}×${target.boundingBox.width}px`,
        severity: "medium",
        visualEvidence: [visualEvidence],
        viewport: "mobile",
        domSelector: target.selector,
        highlightedRegion: target.boundingBox,
        measurement: {
          what: "Measured interactive bounding box on mobile viewport (390px).",
          value: `${target.boundingBox.width}×${target.boundingBox.height}`,
          unit: "px",
        },
        evidence: {
          whatSupports:
            "Computed bounding box and mobile screenshot crop of the control.",
          whyDetected:
            "Width or height is below the 44px recommended minimum touch target.",
          visualReference: "Highlighted control in the mobile screenshot.",
        },
        recommendation: "Increase touch targets to at least 44×44 CSS pixels.",
        businessImpact:
          "Undersized targets increase mis-taps and slow task completion on mobile.",
        developerFix: `Set min-height and min-width: 44px on ${target.selector}`,
        limitation: "Measured at mobile viewport (390px) only.",
      }),
    );
  });

  return findings;
}
