import type { AuditFinding, ToolResult } from "@/lib/audit/schemas";
import { TOOL_VERSION } from "@/lib/audit/schemas";

const AUDIT_TIMESTAMP = "2026-07-10T12:00:00.000Z";

export const MOCK_FINDING_CATALOG: Record<string, AuditFinding> = {
  "finding-contrast-ratio": {
    id: "finding-contrast-ratio",
    title: "Text contrast below WCAG AA threshold",
    category: "accessibility",
    severity: "high",
    confidence: "high",
    evidenceType: "published_standard",
    evidenceLabel: "standards_based",
    exactEvidence:
      "Secondary navigation link color #8B8B8B on #FFFFFF background yields contrast ratio 3.2:1.",
    affectedElement: "nav a.text-secondary",
    affectedViewport: "desktop",
    detectionMethod: "axe-core color-contrast rule (automatic)",
    source: {
      id: "axe-core",
      name: "axe-core",
      adapterId: "axe",
      version: "4.10.2",
    },
    standardReference: {
      id: "wcag-2.2-1.4.3",
      name: "WCAG 2.2",
      criterion: "1.4.3 Contrast (Minimum)",
      url: "https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html",
      level: "AA",
    },
    recommendation:
      "Increase text color to at least #595959 on white, or darken the background behind secondary links.",
    businessHypothesis:
      "Low-contrast navigation may reduce discoverability of key pages for users with low vision.",
    limitations:
      "Contrast measured on computed styles at scan time. Does not account for user zoom or OS high-contrast modes.",
    requiresManualVerification: false,
    auditTimestamp: AUDIT_TIMESTAMP,
    toolVersion: TOOL_VERSION,
    screenshotRegion: {
      x: 48,
      y: 12,
      width: 320,
      height: 36,
      viewport: "desktop",
    },
    measuredValue: "3.2",
    measuredUnit: "contrast ratio",
  },
  "finding-tap-targets": {
    id: "finding-tap-targets",
    title: "Interactive target height below 44px",
    category: "mobile",
    severity: "medium",
    confidence: "high",
    evidenceType: "objective_measurement",
    evidenceLabel: "verified_automatically",
    exactEvidence:
      "Mobile menu button bounding box measured at 36×36px on 390×844 viewport.",
    affectedElement: "button.mobile-menu-toggle",
    affectedViewport: "mobile",
    detectionMethod: "Playwright getBoundingClientRect() measurement",
    source: {
      id: "playwright",
      name: "Playwright",
      adapterId: "playwright",
      version: "1.49.0",
    },
    recommendation:
      "Increase tap target to minimum 44×44px and add 8px spacing between adjacent controls.",
    businessHypothesis:
      "Undersized tap targets may increase mis-taps and reduce mobile navigation completion.",
    limitations:
      "Measurement taken at one viewport size. Does not test all breakpoints or gesture targets.",
    requiresManualVerification: false,
    auditTimestamp: AUDIT_TIMESTAMP,
    toolVersion: TOOL_VERSION,
    screenshotRegion: {
      x: 340,
      y: 8,
      width: 40,
      height: 40,
      viewport: "mobile",
    },
    measuredValue: "36",
    measuredUnit: "px height",
  },
  "finding-form-labels": {
    id: "finding-form-labels",
    title: "Form inputs lack associated labels",
    category: "accessibility",
    severity: "high",
    confidence: "high",
    evidenceType: "published_standard",
    evidenceLabel: "standards_based",
    exactEvidence:
      'Two of three registration inputs use placeholder text only. axe reports missing label for input[name="email"].',
    affectedElement: 'form.signup input[name="email"]',
    affectedViewport: "desktop",
    detectionMethod: "axe-core label rule + Playwright DOM inspection",
    source: {
      id: "axe-core",
      name: "axe-core",
      adapterId: "axe",
      version: "4.10.2",
    },
    standardReference: {
      id: "wcag-2.2-3.3.2",
      name: "WCAG 2.2",
      criterion: "3.3.2 Labels or Instructions",
      url: "https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions.html",
      level: "A",
    },
    recommendation:
      "Add visible <label> elements linked via for/id or aria-labelledby on each form field.",
    businessHypothesis:
      "Missing labels may increase form abandonment for assistive technology users.",
    limitations:
      "Automated label detection may miss visually hidden but accessible labels. Manual review recommended.",
    requiresManualVerification: true,
    auditTimestamp: AUDIT_TIMESTAMP,
    toolVersion: TOOL_VERSION,
    screenshotRegion: {
      x: 48,
      y: 420,
      width: 280,
      height: 120,
      viewport: "desktop",
    },
  },
  "finding-lcp-slow": {
    id: "finding-lcp-slow",
    title: "Largest Contentful Paint exceeds recommended threshold",
    category: "performance",
    severity: "medium",
    confidence: "high",
    evidenceType: "objective_measurement",
    evidenceLabel: "verified_automatically",
    exactEvidence:
      "Lighthouse lab measurement reports LCP of 3.2s. LCP element identified as hero image.",
    affectedElement: "img.hero-banner",
    affectedViewport: "desktop",
    detectionMethod: "Lighthouse performance audit (lab data)",
    source: {
      id: "lighthouse",
      name: "Lighthouse",
      adapterId: "lighthouse",
      version: "12.1.0",
    },
    recommendation:
      "Optimize hero image delivery: compress, serve WebP/AVIF, add fetchpriority=high, preload LCP resource.",
    businessHypothesis:
      "Slow LCP may increase bounce rate before users engage with primary content.",
    limitations:
      "Lab data from simulated throttling. Field performance may differ. CrUX data unavailable for this origin.",
    requiresManualVerification: false,
    auditTimestamp: AUDIT_TIMESTAMP,
    toolVersion: TOOL_VERSION,
    measuredValue: "3200",
    measuredUnit: "ms",
  },
  "finding-cta-hierarchy": {
    id: "finding-cta-hierarchy",
    title: "Multiple CTAs share similar visual weight",
    category: "conversion",
    severity: "medium",
    confidence: "low",
    evidenceType: "expert_heuristic",
    evidenceLabel: "expert_heuristic",
    exactEvidence:
      "Hero section contains three button-styled elements with comparable size, color saturation, and placement.",
    affectedElement: "section.hero .actions",
    affectedViewport: "desktop",
    detectionMethod: "AI interpretation of DOM structure and computed styles",
    source: {
      id: "ai-interpretation",
      name: "AI Interpretation Layer",
      adapterId: "ai-interpretation",
      version: "0.1.0-mock",
    },
    recommendation:
      "Designate one primary CTA. Reduce secondary actions to text links or ghost buttons.",
    businessHypothesis:
      "Competing CTAs may dilute conversion focus and reduce sign-up completion on the homepage.",
    limitations:
      "Heuristic assessment only. A/B testing required to validate conversion impact.",
    requiresManualVerification: true,
    auditTimestamp: AUDIT_TIMESTAMP,
    toolVersion: TOOL_VERSION,
    screenshotRegion: {
      x: 48,
      y: 180,
      width: 360,
      height: 48,
      viewport: "desktop",
    },
  },
  "finding-trust-signals": {
    id: "finding-trust-signals",
    title: "Trust signals absent above the fold",
    category: "trust",
    severity: "low",
    confidence: "low",
    evidenceType: "business_hypothesis",
    evidenceLabel: "hypothesis_requiring_validation",
    exactEvidence:
      "No security badges, customer logos, or policy links detected in the first viewport on desktop.",
    affectedElement: "section.hero",
    affectedViewport: "desktop",
    detectionMethod: "AI interpretation of visible content patterns",
    source: {
      id: "ai-interpretation",
      name: "AI Interpretation Layer",
      adapterId: "ai-interpretation",
      version: "0.1.0-mock",
    },
    psychologyPrinciple: {
      id: "social-proof",
      name: "Social proof",
      description:
        "People tend to look for signals that others have trusted a product before committing.",
      requiresValidation: true,
    },
    recommendation:
      "Consider adding verifiable trust signals (privacy policy link, security certification if applicable, customer logos with permission).",
    businessHypothesis:
      "Absence of trust signals may reduce willingness to sign up for first-time visitors.",
    limitations:
      "Detection is pattern-based. Does not assess trust signal quality or relevance. Requires user research to validate.",
    requiresManualVerification: true,
    auditTimestamp: AUDIT_TIMESTAMP,
    toolVersion: TOOL_VERSION,
    screenshotRegion: {
      x: 48,
      y: 80,
      width: 480,
      height: 200,
      viewport: "desktop",
    },
  },
};

type CreateMockToolResultParams = {
  adapterId: string;
  adapterName: string;
  url: string;
  status: ToolResult["status"];
  limitations: string;
  rawMetrics: Record<string, unknown>;
  findingIds: string[];
};

export function createMockToolResult(
  params: CreateMockToolResultParams,
): ToolResult {
  const findings = params.findingIds
    .map((id) => MOCK_FINDING_CATALOG[id])
    .filter(Boolean);

  return {
    adapterId: params.adapterId,
    adapterName: params.adapterName,
    status: params.status,
    findings,
    rawMetrics: params.rawMetrics,
    limitations: params.limitations,
    completedAt: AUDIT_TIMESTAMP,
  };
}

export function getMockFinding(id: string): AuditFinding | undefined {
  return MOCK_FINDING_CATALOG[id];
}
