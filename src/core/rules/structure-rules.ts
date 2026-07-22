import { hasSectionType, getSection } from "@/core/page-structure/analyzer";
import type { Finding } from "@/core/evidence/types";
import {
  attachScreenshot,
  createEvidence,
  finalizeFinding,
  type RuleContext,
} from "./context";

export function runStructureRules(ctx: RuleContext): Finding[] {
  const findings: Finding[] = [];
  const pageType = ctx.classification.pageType;

  if (
    (pageType === "landing" || pageType === "pricing") &&
    !hasSectionType(ctx.pageStructure, "hero")
  ) {
    const heroSection = getSection(ctx.pageStructure, "hero");
    const h1 = ctx.scan.componentMap.headings.find((heading) => heading.level === 1);
    const box =
      heroSection?.boundingBox ??
      (h1 ? { x: 0, y: 80, width: 800, height: 200 } : null);

    if (box) {
      const visualEvidence = attachScreenshot(
        ctx,
        createEvidence(
          {
            findingId: "finding-weak-hero",
            category: "layout",
            severity: "medium",
            confidence: 70,
            source: "page_text",
            viewport: "desktop",
            selector: heroSection?.selector ?? "h1",
            boundingBox: box,
            screenshot: null,
            domSnapshot: null,
            computedStyles: null,
            textContent: h1?.text ?? "No hero block detected",
            ruleReference: null,
          },
          ctx.timestamp,
        ),
        box,
        "desktop",
      );

      findings.push(
        finalizeFinding(ctx, {
          id: "finding-weak-hero",
          ruleId: "layout.weak-hero",
          title: "No clear hero section detected",
          severity: "medium",
          visualEvidence: [visualEvidence],
          heuristic: {
            observation: "No hero landmark detected on a landing-style page.",
            rationale: ruleRationale("layout.weak-hero"),
          },
          evidence: {
            whatSupports: "Page structure analysis and visible headline text.",
            whyDetected:
              "Expected hero block with headline and action was not found in DOM landmarks.",
            visualReference: "Highlighted top-of-page region in desktop screenshot.",
          },
          recommendation:
            "Lead with a hero: headline, supporting copy, and primary CTA above the fold.",
          businessImpact:
            "Visitors may not grasp value proposition within the first few seconds.",
          developerFix:
            "Add a top section with H1, subcopy, and one primary CTA button.",
          limitation: "Visual heroes without semantic markup may be missed.",
        }),
      );
    }
  }

  const h1Count = ctx.scan.componentMap.headings.filter((h) => h.level === 1).length;
  if (h1Count === 0) {
    const nav = getSection(ctx.pageStructure, "navigation");
    const box = nav?.boundingBox ?? { x: 0, y: 0, width: 400, height: 80 };
    const visualEvidence = attachScreenshot(
      ctx,
      createEvidence(
        {
          findingId: "finding-missing-h1",
          category: "layout",
          severity: "high",
          confidence: 90,
          source: "dom_inspection",
          viewport: "desktop",
          selector: nav?.selector ?? "body",
          boundingBox: box,
          screenshot: null,
          domSnapshot: null,
          computedStyles: null,
          textContent: "Page has no H1 heading",
          ruleReference: null,
        },
        ctx.timestamp,
      ),
      box,
      "desktop",
    );

    findings.push(
      finalizeFinding(ctx, {
        id: "finding-missing-h1",
        ruleId: "layout.missing-h1",
        title: "Page is missing a primary H1 heading",
        severity: "high",
        visualEvidence: [visualEvidence],
        measurement: {
          what: "Counted h1 elements in the captured DOM.",
          value: 0,
        },
        evidence: {
          whatSupports: "DOM heading inventory on the desktop capture.",
          whyDetected: "No h1 element was found in the rendered page structure.",
          visualReference: "Highlighted page top region in desktop screenshot.",
        },
        recommendation: "Add one descriptive H1 that states the page purpose.",
        businessImpact:
          "Users and search engines lack a clear page topic, hurting scanability and SEO.",
        developerFix: "Add a single <h1> near the top of the main content.",
        limitation: "Decorative headings in components may be missed.",
      }),
    );
  } else if (h1Count > 1) {
    const heroBox = getSection(ctx.pageStructure, "hero")?.boundingBox ?? {
      x: 0,
      y: 100,
      width: 800,
      height: 200,
    };
    const visualEvidence = attachScreenshot(
      ctx,
      createEvidence(
        {
          findingId: "finding-multiple-h1",
          category: "layout",
          severity: "medium",
          confidence: 90,
          source: "dom_inspection",
          viewport: "desktop",
          selector: "h1",
          boundingBox: heroBox,
          screenshot: null,
          domSnapshot: null,
          computedStyles: null,
          textContent: ctx.scan.componentMap.headings
            .filter((h) => h.level === 1)
            .map((h) => h.text)
            .join(" · "),
          ruleReference: null,
        },
        ctx.timestamp,
      ),
      heroBox,
      "desktop",
    );

    findings.push(
      finalizeFinding(ctx, {
        id: "finding-multiple-h1",
        ruleId: "layout.multiple-h1",
        title: `${h1Count} H1 headings detected`,
        severity: "medium",
        visualEvidence: [visualEvidence],
        measurement: {
          what: "Counted h1 elements in the captured DOM.",
          value: h1Count,
        },
        evidence: {
          whatSupports: "DOM heading inventory listing all H1 text values.",
          whyDetected: "More than one top-level heading competes for page topic.",
          visualReference: "Highlighted headline region in desktop screenshot.",
        },
        recommendation: "Use one H1 for the page topic; demote others to H2/H3.",
        businessImpact:
          "Multiple top-level headings reduce clarity for screen reader users.",
        developerFix: "Keep one <h1>; change additional headings to <h2>.",
        limitation: "Component libraries may inject extra H1s.",
      }),
    );
  }

  if (pageType === "pricing" && !hasSectionType(ctx.pageStructure, "pricing")) {
    const capture = ctx.scan.captures.find((c) => c.viewport === "desktop");
    const box = {
      x: 0,
      y: 200,
      width: capture?.size.width ?? 1440,
      height: 400,
    };
    const visualEvidence = attachScreenshot(
      ctx,
      createEvidence(
        {
          findingId: "finding-missing-pricing",
          category: "layout",
          severity: "medium",
          confidence: 60,
          source: "page_text",
          viewport: "desktop",
          selector: "body",
          boundingBox: box,
          screenshot: null,
          domSnapshot: null,
          computedStyles: null,
          textContent: ctx.scan.componentMap.visibleText.slice(0, 200),
          ruleReference: null,
        },
        ctx.timestamp,
      ),
      box,
      "desktop",
    );

    findings.push(
      finalizeFinding(ctx, {
        id: "finding-missing-pricing",
        ruleId: "layout.missing-pricing",
        title: "Pricing section not detected on pricing page",
        severity: "medium",
        visualEvidence: [visualEvidence],
        heuristic: {
          observation: "Pricing page type classified but no pricing section found.",
          rationale: ruleRationale("layout.missing-pricing"),
        },
        evidence: {
          whatSupports: "Page classification and section structure analysis.",
          whyDetected: "No pricing landmark or pricing-pattern section was detected.",
          visualReference: "Highlighted main content area in desktop screenshot.",
        },
        recommendation:
          "Surface plan names, prices, and CTAs in a dedicated pricing block above the fold.",
        businessImpact:
          "Visitors may struggle to compare plans, slowing purchase decisions.",
        developerFix:
          "Add a section with plan tiers, price points, and primary CTA per plan.",
        limitation: "Client-rendered pricing may load after scan.",
        hypothesisOnly: true,
      }),
    );
  }

  if (
    /faq|frequently asked/i.test(ctx.scan.componentMap.visibleText) &&
    !hasSectionType(ctx.pageStructure, "faq")
  ) {
    const box = { x: 0, y: 400, width: 600, height: 200 };
    const visualEvidence = attachScreenshot(
      ctx,
      createEvidence(
        {
          findingId: "finding-missing-faq",
          category: "layout",
          severity: "low",
          confidence: 60,
          source: "page_text",
          viewport: "desktop",
          selector: "body",
          boundingBox: box,
          screenshot: null,
          domSnapshot: null,
          computedStyles: null,
          textContent: "FAQ keywords in page text",
          ruleReference: null,
        },
        ctx.timestamp,
      ),
      box,
      "desktop",
    );

    findings.push(
      finalizeFinding(ctx, {
        id: "finding-missing-faq",
        ruleId: "layout.missing-faq",
        title: "FAQ content referenced but no FAQ section found",
        severity: "low",
        visualEvidence: [visualEvidence],
        heuristic: {
          observation: "FAQ language present without a grouped FAQ section.",
          rationale: ruleRationale("layout.missing-faq"),
        },
        evidence: {
          whatSupports: "Visible page text keyword scan and section structure map.",
          whyDetected: "FAQ terms appear in copy but no FAQ landmark was detected.",
          visualReference: "Highlighted content region in desktop screenshot.",
        },
        recommendation:
          "Group questions in a scannable FAQ block with headings or accordions.",
        businessImpact:
          "Users may not find answers quickly, increasing support burden.",
        developerFix: "Add <section> with FAQ heading and <details> or accordion items.",
        limitation: "FAQ may be on a separate route.",
        hypothesisOnly: true,
      }),
    );
  }

  if (!hasSectionType(ctx.pageStructure, "footer")) {
    const capture = ctx.scan.captures.find((c) => c.viewport === "desktop");
    const box = {
      x: 0,
      y: Math.max(0, (capture?.imageSize.height ?? 900) - 120),
      width: capture?.size.width ?? 1440,
      height: 120,
    };
    const visualEvidence = attachScreenshot(
      ctx,
      createEvidence(
        {
          findingId: "finding-missing-footer",
          category: "layout",
          severity: "low",
          confidence: 70,
          source: "navigation_structure",
          viewport: "desktop",
          selector: "body",
          boundingBox: box,
          screenshot: null,
          domSnapshot: null,
          computedStyles: null,
          textContent: "No footer landmark detected",
          ruleReference: null,
        },
        ctx.timestamp,
      ),
      box,
      "desktop",
    );

    findings.push(
      finalizeFinding(ctx, {
        id: "finding-missing-footer",
        ruleId: "layout.missing-footer",
        title: "No footer landmark detected",
        severity: "low",
        visualEvidence: [visualEvidence],
        heuristic: {
          observation: "No footer or contentinfo landmark at page bottom.",
          rationale: ruleRationale("layout.missing-footer"),
        },
        evidence: {
          whatSupports: "Page structure landmark scan.",
          whyDetected: "Footer landmark was not detected in the DOM.",
          visualReference: "Highlighted bottom-of-page region in desktop screenshot.",
        },
        recommendation:
          "Add a footer with legal links, contact, and trust signals.",
        businessImpact:
          "Missing footer reduces credibility and makes policy links harder to find.",
        developerFix: 'Add <footer> or role="contentinfo" with key links.',
        limitation: "Minimal landing pages may intentionally omit footers.",
      }),
    );
  }

  if (ctx.scan.componentMap.navigationLinks.length > 10) {
    const nav = getSection(ctx.pageStructure, "navigation");
    if (nav) {
      const linkCount = ctx.scan.componentMap.navigationLinks.length;
      const visualEvidence = attachScreenshot(
        ctx,
        createEvidence(
          {
            findingId: "finding-nav-overload",
            category: "navigation",
            severity: "medium",
            confidence: 70,
            source: "navigation_structure",
            viewport: "desktop",
            selector: nav.selector,
            boundingBox: nav.boundingBox,
            screenshot: null,
            domSnapshot: null,
            computedStyles: null,
            textContent: `${linkCount} nav links`,
            ruleReference: null,
          },
          ctx.timestamp,
        ),
        nav.boundingBox,
        "desktop",
      );

      findings.push(
        finalizeFinding(ctx, {
          id: "finding-nav-overload",
          ruleId: "navigation.overload",
          title: "Navigation has many top-level links",
          severity: "medium",
          visualEvidence: [visualEvidence],
          measurement: {
            what: "Counted visible links inside navigation landmarks.",
            value: linkCount,
          },
          heuristic: {
            observation: "Navigation exceeds recommended top-level link count.",
            rationale: ruleRationale("navigation.overload"),
          },
          evidence: {
            whatSupports: "Navigation link inventory and nav bar screenshot.",
            whyDetected: `${linkCount} top-level links were counted in the main navigation.`,
            visualReference: "Highlighted navigation bar in desktop screenshot.",
          },
          recommendation:
            "Reduce top-level nav items; group secondary links in menus.",
          businessImpact:
            "Choice overload in navigation slows orientation and task start.",
          developerFix: "Limit primary nav to 5–7 items; move extras to dropdowns.",
          limitation: "Mega-menus may be intentional for large sites.",
        }),
      );
    }
  }

  return findings.filter((f) => f.hypothesisOnly || f.visualEvidence.length > 0);
}

function ruleRationale(ruleId: string): string {
  const descriptions: Record<string, string> = {
    "layout.weak-hero": "Landing pages typically open with a hero block pairing headline and CTA.",
    "layout.missing-pricing": "Pricing URLs expect a dedicated plans section.",
    "layout.missing-faq": "FAQ keywords suggest answers should be grouped for scanning.",
    "layout.missing-footer": "Footers provide policy links and closing trust cues.",
    "navigation.overload": "More than ten top-level links increases orientation friction.",
  };
  return descriptions[ruleId] ?? "Heuristic threshold from page structure analysis.";
}
