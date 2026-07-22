import type { FindingNarrative } from "./types";

const AXE_NARRATIVES: Record<string, Omit<FindingNarrative, "evidenceLabel"> & { evidenceLabel?: string }> = {
  "color-contrast": {
    title: "Text is hard to read against its background",
    problem:
      "Low contrast makes this text harder to scan quickly, especially outdoors or on lower-quality displays.",
    whyItMatters:
      "When words fade into the background, people squint, skip, or misread key information.",
    businessImpact:
      "Hard-to-read copy reduces comprehension of offers, pricing, and calls to action.",
    recommendation:
      "Darken text or lighten its background until body copy is comfortably readable.",
    evidenceLabel: "Low-contrast text",
  },
  "link-in-text-block": {
    title: "Links are not distinguishable in running text",
    problem:
      "Links inside paragraphs do not stand out enough to spot while scanning.",
    whyItMatters:
      "Hidden links slow exploration and make helpful paths easy to miss.",
    businessImpact:
      "Fewer in-content clicks mean fewer paths to sign-up, docs, and support.",
    recommendation:
      "Give links a clear color and underline so they read as actions within text.",
    evidenceLabel: "Link within text",
  },
  "link-name": {
    title: "A link does not describe where it goes",
    problem:
      "A link relies on vague wording, so its destination is unclear out of context.",
    whyItMatters:
      "Ambiguous links force guessing and reduce confidence before the click.",
    businessImpact:
      "Mis-clicks and skipped links weaken navigation to pricing, docs, and signup.",
    recommendation:
      "Rewrite link text to state the destination or outcome in plain language.",
    evidenceLabel: "Ambiguous link",
  },
  "button-name": {
    title: "A button does not say what it does",
    problem:
      "A button label does not explain the outcome, so people hesitate to press it.",
    whyItMatters:
      "Unclear actions feel risky; users pause instead of moving forward.",
    businessImpact:
      "Vague buttons depress clicks on trials, purchases, and form submissions.",
    recommendation:
      "Use a verb-led label that names the result, such as “Start free trial”.",
    evidenceLabel: "Unclear button label",
  },
  "image-alt": {
    title: "An image lacks a meaningful description",
    problem:
      "An informative image has no text alternative, so its message is lost to many users.",
    whyItMatters:
      "Visual-only information excludes people and weakens the narrative on slow networks.",
    businessImpact:
      "Product story and proof points may never register with part of the audience.",
    recommendation:
      "Describe what the image adds to the story, not just what it looks like.",
    evidenceLabel: "Image without alt text",
  },
  label: {
    title: "A control is not associated with its label",
    problem:
      "A form control and its label are not clearly connected, so purpose is easy to miss.",
    whyItMatters:
      "Disconnected labels increase errors, especially on small screens.",
    businessImpact:
      "Form mistakes and abandonment rise on signup and billing flows.",
    recommendation:
      "Visually and programmatically pair each field with its label.",
    evidenceLabel: "Form control and label",
  },
  "label-title-only": {
    title: "A field relies on placeholder text alone",
    problem:
      "Placeholder text is doing the job of a label, which disappears while typing.",
    whyItMatters:
      "Once placeholders vanish, people forget what the field asked for.",
    businessImpact:
      "Completion rates drop when users must delete input to remember the question.",
    recommendation:
      "Keep a persistent visible label; use placeholders only for examples.",
    evidenceLabel: "Field with placeholder-only label",
  },
  "document-title": {
    title: "The browser tab title is not helpful",
    problem:
      "The tab title does not identify this page when many tabs are open.",
    whyItMatters:
      "Weak titles make returning to the right page harder during research.",
    businessImpact:
      "Confusion in multi-tab workflows can interrupt return visits and conversions.",
    recommendation:
      "Write a concise tab title that names the page and brand.",
    evidenceLabel: "Page title",
  },
  "html-has-lang": {
    title: "The page language is not declared",
    problem:
      "Assistive tech may guess the wrong language, affecting pronunciation and reading.",
    whyItMatters:
      "Wrong language settings make the product feel foreign or broken.",
    businessImpact:
      "Global visitors may distrust or misread content on international campaigns.",
    recommendation:
      "Declare the primary page language in the HTML root element.",
    evidenceLabel: "Page language setting",
  },
  "landmark-one-main": {
    title: "The main content area is unclear",
    problem:
      "Screen reader users cannot jump straight to the primary content block.",
    whyItMatters:
      "Without a main landmark, every visit starts with repetitive navigation noise.",
    businessImpact:
      "Power users and assistive-tech users take longer to reach the core task.",
    recommendation:
      "Wrap primary content in a single main landmark.",
    evidenceLabel: "Main content region",
  },
  region: {
    title: "Content regions are not labeled for navigation",
    problem:
      "Page regions lack names, so jumping between sections is tedious.",
    whyItMatters:
      "Unlabeled regions force linear reading instead of efficient scanning.",
    businessImpact:
      "Slower orientation hurts task completion on dense product pages.",
    recommendation:
      "Name major sections with headings or aria labels.",
    evidenceLabel: "Unlabeled page region",
  },
  "aria-valid-attr": {
    title: "Custom accessibility markup is incorrect",
    problem:
      "Invalid accessibility attributes may confuse assistive technology.",
    whyItMatters:
      "Broken semantics can silence controls or announce the wrong role.",
    businessImpact:
      "Some users cannot complete flows that drive revenue or retention.",
    recommendation:
      "Fix or remove invalid aria attributes on the highlighted control.",
    evidenceLabel: "Control with invalid aria",
  },
  "aria-required-attr": {
    title: "A custom control is missing required semantics",
    problem:
      "A widget is missing aria details that explain its role and state.",
    whyItMatters:
      "Without state and role, the control may be invisible or misleading.",
    businessImpact:
      "Broken widgets block tasks such as filters, menus, and modals.",
    recommendation:
      "Add the required aria role and state attributes for this pattern.",
    evidenceLabel: "Custom interactive control",
  },
  "duplicate-id": {
    title: "Duplicate IDs may break form relationships",
    problem:
      "Repeated IDs can disconnect labels, hints, and inputs from each other.",
    whyItMatters:
      "Broken relationships create unpredictable behavior for keyboards and screen readers.",
    businessImpact:
      "Forms and modals may fail silently, blocking sign-up or payment.",
    recommendation:
      "Give each ID a unique value across the page.",
    evidenceLabel: "Element with duplicate id",
  },
  "heading-order": {
    title: "Heading levels skip steps",
    problem:
      "Headings jump levels, so the outline of the page feels illogical when navigating by headings.",
    whyItMatters:
      "Skipped levels make skimming and screen-reader navigation harder.",
    businessImpact:
      "People miss sections that explain value, pricing, and objections.",
    recommendation:
      "Use heading levels in order without skipping from H2 to H4.",
    evidenceLabel: "Heading structure",
  },
  "list": {
    title: "List markup does not match what people see",
    problem:
      "Items look like a list visually but are not structured as one.",
    whyItMatters:
      "Assistive tech may not announce how many items exist or that they belong together.",
    businessImpact:
      "Feature lists and plan bullets may be under-read on comparison pages.",
    recommendation:
      "Use proper list elements for grouped bullets or steps.",
    evidenceLabel: "Visual list block",
  },
  "nested-interactive": {
    title: "Interactive elements are nested inside each other",
    problem:
      "Buttons or links sit inside other controls, creating conflicting tap targets.",
    whyItMatters:
      "Nested actions confuse both touch and keyboard users about what will activate.",
    businessImpact:
      "Accidental activations frustrate users during checkout and navigation.",
    recommendation:
      "Separate nested controls so each has a single clear action.",
    evidenceLabel: "Nested interactive controls",
  },
  "scrollable-region-focusable": {
    title: "A scrollable region cannot be reached by keyboard",
    problem:
      "Keyboard users may be unable to scroll a panel that mouse users can move.",
    whyItMatters:
      "Trapped content feels broken and excludes people who do not use a mouse.",
    businessImpact:
      "Hidden table or carousel content may never be seen before drop-off.",
    recommendation:
      "Allow keyboard focus inside scrollable regions or provide equivalent navigation.",
    evidenceLabel: "Scrollable panel",
  },
  "tabindex": {
    title: "Focus order may not match visual order",
    problem:
      "Tab order may jump unpredictably because of manual focus indices.",
    whyItMatters:
      "Surprising focus paths disorient keyboard and switch-device users.",
    businessImpact:
      "Hard-to-navigate forms and modals increase abandonment.",
    recommendation:
      "Remove positive tabindex values and rely on natural document order.",
    evidenceLabel: "Focus order issue",
  },
};

export function resolveAxeNarrative(axeRuleId: string): FindingNarrative | null {
  const entry = AXE_NARRATIVES[axeRuleId];
  if (!entry) return null;

  return {
    title: entry.title,
    problem: entry.problem,
    whyItMatters: entry.whyItMatters,
    businessImpact: entry.businessImpact,
    recommendation: entry.recommendation,
    evidenceLabel: entry.evidenceLabel ?? "Highlighted control",
  };
}

export function fallbackAxeNarrative(): FindingNarrative {
  return {
    title: "This control creates a barrier for some visitors",
    problem:
      "The highlighted control is difficult to use with assistive technology or keyboard navigation.",
    whyItMatters:
      "When basics fail, people assume the whole product is rough around the edges.",
    businessImpact:
      "Excluded users abandon flows and share friction with others.",
    recommendation:
      "Review the highlighted control so its role, name, and state are clear to everyone.",
    evidenceLabel: "Highlighted control",
  };
}
