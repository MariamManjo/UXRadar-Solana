import { getSection } from "@/core/page-structure/analyzer";
import type { Finding } from "@/core/evidence/types";
import {
  attachScreenshot,
  createEvidence,
  desktopElements,
  finalizeFinding,
  type RuleContext,
} from "./context";

export function runConversionRules(ctx: RuleContext): Finding[] {
  const findings: Finding[] = [];
  const pageType = ctx.classification.pageType;

  const buttons = desktopElements(ctx).filter((el) => {
    const tag = el.outerHTML.split(" ")[0]?.replace("<", "").toLowerCase();
    return (
      tag === "button" ||
      tag === "a" ||
      el.outerHTML.includes('role="button"')
    );
  });

  const primaryCtas = buttons.filter((el) => {
    const text = (el.textContent || "").toLowerCase();
    return /get started|sign up|try|buy|subscribe|start|demo|contact|book|join|download|register|pricing|free trial/.test(
      text,
    );
  });

  if (primaryCtas.length > 3) {
    const hero = getSection(ctx.pageStructure, "hero");
    const box = hero?.boundingBox ?? primaryCtas[0]?.boundingBox;
    if (box) {
      const visualEvidence = attachScreenshot(
        ctx,
        createEvidence(
          {
            findingId: "finding-cta-competition",
            category: "ux-heuristics",
            severity: "medium",
            confidence: 70,
            source: "dom_inspection",
            viewport: "desktop",
            selector: hero?.selector ?? primaryCtas[0].selector,
            boundingBox: box,
            screenshot: null,
            domSnapshot: null,
            computedStyles: null,
            textContent: `${primaryCtas.length} primary-style CTAs detected`,
            ruleReference: null,
          },
          ctx.timestamp,
        ),
        box,
        "desktop",
      );

      findings.push(
        finalizeFinding(ctx, {
          id: "finding-cta-competition",
          ruleId: "ux-heuristics.cta-competition",
          title: "Multiple competing primary CTAs",
          severity: "medium",
          visualEvidence: [visualEvidence],
          measurement: {
            what: "Counted action-oriented buttons and links matching CTA keywords.",
            value: primaryCtas.length,
          },
          heuristic: {
            observation: "Several equally prominent calls to action compete for attention.",
            rationale:
              "More than three primary-style CTAs dilute focus on the main conversion goal.",
          },
          evidence: {
            whatSupports: "DOM button inventory and hero-region screenshot.",
            whyDetected: `${primaryCtas.length} primary-style CTAs were detected in the viewport.`,
            visualReference: "Highlighted hero region showing competing actions.",
          },
          recommendation:
            "Designate one primary CTA per viewport; demote others to secondary style.",
          businessImpact:
            "Competing CTAs split attention and can lower click-through on the main goal.",
          developerFix:
            "Style one button as primary; use outline/ghost for secondary actions.",
          limitation: "Heuristic keyword matching may misclassify nav links.",
        }),
      );
    }
  }

  const ctaSection = getSection(ctx.pageStructure, "cta");
  if (
    (pageType === "landing" || pageType === "sign-up") &&
    !ctaSection &&
    primaryCtas.length === 0
  ) {
    const hero = getSection(ctx.pageStructure, "hero");
    if (hero) {
      const visualEvidence = attachScreenshot(
        ctx,
        createEvidence(
          {
            findingId: "finding-missing-cta",
            category: "ux-heuristics",
            severity: "high",
            confidence: 70,
            source: "dom_inspection",
            viewport: "desktop",
            selector: hero.selector,
            boundingBox: hero.boundingBox,
            screenshot: null,
            domSnapshot: null,
            computedStyles: null,
            textContent: "No primary CTA detected in hero",
            ruleReference: null,
          },
          ctx.timestamp,
        ),
        hero.boundingBox,
        "desktop",
      );

      findings.push(
        finalizeFinding(ctx, {
          id: "finding-missing-cta",
          ruleId: "ux-heuristics.missing-cta",
          title: "No clear call-to-action in hero area",
          severity: "high",
          visualEvidence: [visualEvidence],
          heuristic: {
            observation: "Hero present but no primary action-oriented control detected.",
            rationale: "Conversion pages expect one obvious next step above the fold.",
          },
          evidence: {
            whatSupports: "Hero section structure and button text pattern scan.",
            whyDetected: "No CTA keywords were found on controls inside the hero.",
            visualReference: "Highlighted hero region in desktop screenshot.",
          },
          recommendation:
            "Add a single prominent CTA aligned with the page goal (e.g. Sign up, Get started).",
          businessImpact:
            "Without a clear next step, visitors may leave without converting.",
          developerFix:
            "Place one primary button in the hero with action-oriented label.",
          limitation: "CTA may use non-standard wording.",
        }),
      );
    }
  }

  const testimonials = getSection(ctx.pageStructure, "testimonials");
  if (
    pageType === "landing" &&
    !testimonials &&
    !/testimonial|review|trusted by|customers say/i.test(
      ctx.scan.componentMap.visibleText,
    )
  ) {
    const hero = getSection(ctx.pageStructure, "hero");
    const box = hero?.boundingBox ?? {
      x: 0,
      y: 300,
      width: 800,
      height: 300,
    };
    const visualEvidence = attachScreenshot(
      ctx,
      createEvidence(
        {
          findingId: "finding-missing-social-proof",
          category: "ux-heuristics",
          severity: "low",
          confidence: 60,
          source: "page_text",
          viewport: "desktop",
          selector: hero?.selector ?? "body",
          boundingBox: box,
          screenshot: null,
          domSnapshot: null,
          computedStyles: null,
          textContent: "No testimonial or review language detected",
          ruleReference: null,
        },
        ctx.timestamp,
      ),
      box,
      "desktop",
    );

    findings.push(
      finalizeFinding(ctx, {
        id: "finding-missing-social-proof",
        ruleId: "ux-heuristics.missing-social-proof",
        title: "No testimonials or social proof section detected",
        severity: "low",
        visualEvidence: [visualEvidence],
        heuristic: {
          observation: "Landing page lacks testimonial or review language.",
          rationale: "Social proof near the pitch reduces perceived risk for new visitors.",
        },
        evidence: {
          whatSupports: "Visible text keyword scan and section structure map.",
          whyDetected: "No testimonial section or review phrases were detected.",
          visualReference: "Highlighted landing content region in desktop screenshot.",
        },
        recommendation:
          "Add customer quotes, logos, or review snippets near the primary CTA.",
        businessImpact:
          "Lack of social proof can reduce trust and conversion on landing pages.",
        developerFix:
          "Add a testimonials block with names, roles, and specific outcomes.",
        limitation: "Social proof may appear as video or dynamic widgets.",
        hypothesisOnly: true,
      }),
    );
  }

  return findings.filter((f) => f.hypothesisOnly || f.visualEvidence.length > 0);
}
