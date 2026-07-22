import type { FindingCategory } from "@/core/evidence/schema";
import type { EvidenceSource } from "@/core/evidence/types";
import type { Finding } from "@/core/evidence/types";
import { runAccessibilityRules, runMobileAccessibilityRules } from "./accessibility-rules";
import { runConversionRules } from "./conversion-rules";
import { runQualityRules } from "./quality-rules";
import { runStructureRules } from "./structure-rules";
import type { RuleContext } from "./context";

export interface ConfidenceRange {
  min: number;
  max: number;
}

export interface RuleDefinition {
  id: string;
  name: string;
  description: string;
  category: FindingCategory;
  source: EvidenceSource;
  confidenceRange: ConfidenceRange;
  /** Stable finding id prefix or exact id. */
  findingId: string;
}

export type RuleRunner = (ctx: RuleContext) => Finding[];

export const RULE_REGISTRY: RuleDefinition[] = [
  {
    id: "forms.missing-label",
    name: "Missing form label",
    description: "Detects inputs without an associated visible or programmatic label.",
    category: "forms",
    source: "dom_inspection",
    confidenceRange: { min: 95, max: 100 },
    findingId: "finding-missing-labels",
  },
  {
    id: "accessibility.missing-alt",
    name: "Missing image alt text",
    description: "Detects images without an alt attribute.",
    category: "accessibility",
    source: "html_attributes",
    confidenceRange: { min: 95, max: 100 },
    findingId: "finding-missing-alt",
  },
  {
    id: "accessibility.axe-violation",
    name: "Accessibility scan violation",
    description: "Surfaces axe-core violations with DOM and screenshot evidence.",
    category: "accessibility",
    source: "accessibility_scan",
    confidenceRange: { min: 95, max: 100 },
    findingId: "finding-axe",
  },
  {
    id: "mobile.small-tap-target",
    name: "Undersized tap target",
    description: "Measures interactive control bounding boxes on mobile viewport.",
    category: "mobile",
    source: "computed_styles",
    confidenceRange: { min: 85, max: 95 },
    findingId: "finding-small-tap-target",
  },
  {
    id: "layout.weak-hero",
    name: "Weak hero section",
    description: "Heuristic check for a clear hero block on landing and pricing pages.",
    category: "layout",
    source: "navigation_structure",
    confidenceRange: { min: 50, max: 75 },
    findingId: "finding-weak-hero",
  },
  {
    id: "layout.missing-h1",
    name: "Missing H1",
    description: "Checks for a single primary page heading.",
    category: "layout",
    source: "dom_inspection",
    confidenceRange: { min: 85, max: 95 },
    findingId: "finding-missing-h1",
  },
  {
    id: "layout.multiple-h1",
    name: "Multiple H1 headings",
    description: "Counts more than one top-level heading on the page.",
    category: "layout",
    source: "dom_inspection",
    confidenceRange: { min: 85, max: 95 },
    findingId: "finding-multiple-h1",
  },
  {
    id: "layout.missing-pricing",
    name: "Missing pricing section",
    description: "Heuristic check for pricing content on pricing pages.",
    category: "layout",
    source: "page_text",
    confidenceRange: { min: 50, max: 70 },
    findingId: "finding-missing-pricing",
  },
  {
    id: "layout.missing-faq",
    name: "Missing FAQ section",
    description: "Detects FAQ keywords without a grouped FAQ block.",
    category: "layout",
    source: "page_text",
    confidenceRange: { min: 50, max: 70 },
    findingId: "finding-missing-faq",
  },
  {
    id: "layout.missing-footer",
    name: "Missing footer",
    description: "Checks for a footer or contentinfo landmark.",
    category: "layout",
    source: "navigation_structure",
    confidenceRange: { min: 50, max: 75 },
    findingId: "finding-missing-footer",
  },
  {
    id: "navigation.overload",
    name: "Navigation overload",
    description: "Counts top-level navigation links.",
    category: "navigation",
    source: "navigation_structure",
    confidenceRange: { min: 50, max: 75 },
    findingId: "finding-nav-overload",
  },
  {
    id: "ux-heuristics.cta-competition",
    name: "Competing CTAs",
    description: "Detects multiple prominent call-to-action controls.",
    category: "ux-heuristics",
    source: "visual_heuristic",
    confidenceRange: { min: 55, max: 75 },
    findingId: "finding-cta-competition",
  },
  {
    id: "ux-heuristics.missing-cta",
    name: "Missing primary CTA",
    description: "Checks for a clear call to action in the hero on conversion pages.",
    category: "ux-heuristics",
    source: "visual_heuristic",
    confidenceRange: { min: 55, max: 75 },
    findingId: "finding-missing-cta",
  },
  {
    id: "ux-heuristics.missing-social-proof",
    name: "Missing social proof",
    description: "Heuristic check for testimonials or review language on landing pages.",
    category: "ux-heuristics",
    source: "page_text",
    confidenceRange: { min: 50, max: 65 },
    findingId: "finding-missing-social-proof",
  },
  {
    id: "layout.small-text",
    name: "Small body text",
    description: "Measures computed font-size on text blocks.",
    category: "layout",
    source: "computed_styles",
    confidenceRange: { min: 85, max: 95 },
    findingId: "finding-small-text",
  },
  {
    id: "layout.tight-line-height",
    name: "Tight line height",
    description: "Compares line-height ratio to font-size on paragraphs.",
    category: "layout",
    source: "computed_styles",
    confidenceRange: { min: 85, max: 92 },
    findingId: "finding-tight-line-height",
  },
  {
    id: "layout.inconsistent-buttons",
    name: "Inconsistent button sizes",
    description: "Compares button bounding-box heights across the page.",
    category: "layout",
    source: "computed_styles",
    confidenceRange: { min: 50, max: 70 },
    findingId: "finding-inconsistent-buttons",
  },
  {
    id: "ux-heuristics.missing-trust-signals",
    name: "Missing trust signals",
    description: "Searches visible text for privacy, terms, and trust keywords.",
    category: "ux-heuristics",
    source: "page_text",
    confidenceRange: { min: 50, max: 65 },
    findingId: "finding-missing-trust-signals",
  },
  {
    id: "ux-heuristics.infinite-scroll",
    name: "Infinite scroll detected",
    description: "Detects page height growth during capture scroll.",
    category: "ux-heuristics",
    source: "navigation_structure",
    confidenceRange: { min: 55, max: 75 },
    findingId: "finding-infinite-scroll",
  },
];

export const RULE_RUNNERS: RuleRunner[] = [
  runAccessibilityRules,
  runMobileAccessibilityRules,
  runStructureRules,
  runConversionRules,
  runQualityRules,
];

export function getRuleById(ruleId: string): RuleDefinition | undefined {
  return RULE_REGISTRY.find((rule) => rule.id === ruleId);
}

export function getRuleByFindingId(findingId: string): RuleDefinition | undefined {
  return RULE_REGISTRY.find(
    (rule) =>
      findingId === rule.findingId ||
      findingId.startsWith(`${rule.findingId}-`) ||
      findingId.startsWith(`${rule.findingId}__`) ||
      (rule.findingId === "finding-axe" && findingId.startsWith("finding-axe-")) ||
      (rule.findingId === "finding-small-text" &&
        findingId.startsWith("finding-small-text")) ||
      (rule.findingId === "finding-small-tap-target" &&
        findingId.startsWith("finding-small-tap-target")) ||
      (rule.findingId === "finding-missing-alt" &&
        findingId.startsWith("finding-missing-alt")) ||
      (rule.findingId === "finding-missing-labels" &&
        findingId.startsWith("finding-missing-labels")),
  );
}

export function runRegisteredRules(ctx: RuleContext): Finding[] {
  return RULE_RUNNERS.flatMap((runner) => runner(ctx));
}
