import type { RuleReference } from "@/core/evidence/types";

type ReferenceDefinition = {
  id: string;
  label: string;
  standard: string;
  path: string;
  baseUrl: string;
};

const DEFINITIONS: ReferenceDefinition[] = [
  {
    id: "wcag-2.2-1.1.1",
    label: "1.1.1 Non-text Content",
    standard: "WCAG 2.2",
    path: "Understanding/non-text-content.html",
    baseUrl: "https://www.w3.org/WAI/WCAG22",
  },
  {
    id: "wcag-2.2-1.3.1",
    label: "1.3.1 Info and Relationships",
    standard: "WCAG 2.2",
    path: "Understanding/info-and-relationships.html",
    baseUrl: "https://www.w3.org/WAI/WCAG22",
  },
  {
    id: "wcag-2.2-1.4.3",
    label: "1.4.3 Contrast (Minimum)",
    standard: "WCAG 2.2",
    path: "Understanding/contrast-minimum.html",
    baseUrl: "https://www.w3.org/WAI/WCAG22",
  },
  {
    id: "wcag-2.2-3.3.2",
    label: "3.3.2 Labels or Instructions",
    standard: "WCAG 2.2",
    path: "Understanding/labels-or-instructions.html",
    baseUrl: "https://www.w3.org/WAI/WCAG22",
  },
  {
    id: "wcag-2.2-4.1.1",
    label: "4.1.1 Parsing (obsolete)",
    standard: "WCAG 2.2",
    path: "Understanding/parsing.html",
    baseUrl: "https://www.w3.org/WAI/WCAG22",
  },
  {
    id: "aria-1.2-name",
    label: "Accessible Name",
    standard: "ARIA",
    path: "",
    baseUrl: "https://www.w3.org/WAI/ARIA/apg/practices/names-and-descriptions/",
  },
  {
    id: "html-label",
    label: "label element",
    standard: "HTML",
    path: "label",
    baseUrl: "https://developer.mozilla.org/en-US/docs/Web/HTML/Element",
  },
  {
    id: "html-img-alt",
    label: "img alt attribute",
    standard: "HTML",
    path: "img#attributes",
    baseUrl: "https://developer.mozilla.org/en-US/docs/Web/HTML/Element",
  },
  {
    id: "apple-hig-targets",
    label: "Minimum tap targets",
    standard: "Apple HIG",
    path: "",
    baseUrl: "https://developer.apple.com/design/human-interface-guidelines/accessibility",
  },
  {
    id: "google-lighthouse-aria",
    label: "ARIA audit",
    standard: "Google Lighthouse",
    path: "",
    baseUrl: "https://developer.chrome.com/docs/lighthouse/accessibility",
  },
];

function buildUrl(def: ReferenceDefinition): string {
  if (!def.path) return def.baseUrl;
  if (def.baseUrl.includes("mozilla.org")) {
    return `${def.baseUrl}/${def.path}`;
  }
  return `${def.baseUrl}/${def.path}`;
}

const REGISTRY = new Map<string, RuleReference>(
  DEFINITIONS.map((def) => [
    def.id,
    {
      id: def.id,
      label: def.label,
      standard: def.standard,
      url: buildUrl(def),
    },
  ]),
);

export function getReference(id: string): RuleReference | null {
  return REGISTRY.get(id) ?? null;
}

export function resolveAxeReference(tags: string[]): RuleReference | null {
  if (tags.includes("wcag2aa") || tags.includes("wcag21aa")) {
    return getReference("wcag-2.2-1.4.3");
  }
  if (tags.includes("wcag2a")) {
    return getReference("wcag-2.2-3.3.2");
  }
  return getReference("google-lighthouse-aria");
}
