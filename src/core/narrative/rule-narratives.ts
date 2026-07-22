import type { FindingNarrative } from "./types";
import type { NarrativeContext } from "./context";
import { quoteLabel } from "./context";

type NarrativeBuilder = (ctx: NarrativeContext) => FindingNarrative;

const RULE_NARRATIVES: Array<{ match: (id: string) => boolean; build: NarrativeBuilder }> = [
  {
    match: (id) => id.startsWith("finding-missing-labels"),
    build: (ctx) => ({
      title: "A form field has no clear label",
      problem: `People cannot tell what to enter in ${ctx.elementLabel ? quoteLabel(ctx.elementLabel) : "this field"} at a glance.`,
      whyItMatters:
        "Unlabeled fields create hesitation and errors, especially on mobile or when users are distracted.",
      businessImpact:
        "Form confusion raises abandonment on sign-up, checkout, and lead flows.",
      recommendation:
        "Place a visible label above or beside each field that states the expected input.",
      evidenceLabel: "Unlabeled form field",
    }),
  },
  {
    match: (id) => id.startsWith("finding-missing-alt"),
    build: () => ({
      title: "An image carries meaning without a text equivalent",
      problem:
        "Screen reader users and people on slow connections miss what this image communicates.",
      whyItMatters:
        "When visuals replace words without a description, the story feels incomplete.",
      businessImpact:
        "Key product proof or instructions may be skipped, weakening trust and comprehension.",
      recommendation:
        "Add concise alt text that states the image purpose, or mark it decorative if purely visual.",
      evidenceLabel: "Image without description",
    }),
  },
  {
    match: (id) => id.startsWith("finding-small-tap-target"),
    build: (ctx) => ({
      title: "A primary action is hard to tap on mobile",
      problem:
        "The primary action is difficult to tap accurately on smaller phones because only part of the visual button is interactive.",
      whyItMatters:
        "Thumb reach and precision drop during one-handed use, so people hesitate or miss the tap.",
      businessImpact:
        "Missed taps stall sign-up, checkout, and support tasks on mobile.",
      recommendation:
        "Expand the tappable area to match the visible button with comfortable padding on all sides.",
      evidenceLabel: ctx.elementLabel
        ? `${quoteLabel(ctx.elementLabel)} on mobile`
        : "Mobile action control",
    }),
  },
  {
    match: (id) => id === "finding-cta-competition",
    build: (ctx) => {
      const count = ctx.ctaCount ?? "several";
      return {
        title: "Too many competing actions upfront",
        problem:
          "Visitors are presented with many competing actions before understanding the product. Multiple equally prominent CTAs increase decision friction and reduce focus.",
        whyItMatters:
          "When every button shouts equally, people pause instead of committing to one next step.",
        businessImpact:
          "Split attention lowers click-through on the action that actually drives revenue.",
        recommendation:
          "Choose one primary action per screen and style secondary options with less visual weight.",
        evidenceLabel: `${count} competing calls to action in hero`,
      };
    },
  },
  {
    match: (id) => id === "finding-missing-cta",
    build: () => ({
      title: "The page does not guide visitors to a next step",
      problem:
        "After reading the headline, visitors are left without an obvious action to take.",
      whyItMatters:
        "People decide quickly whether to stay; without a clear next step, momentum fades.",
      businessImpact:
        "Interest does not convert when there is no prominent path to sign up or try the product.",
      recommendation:
        "Add one confident primary button in the hero that matches the page goal.",
      evidenceLabel: "Hero without primary action",
    }),
  },
  {
    match: (id) => id === "finding-missing-social-proof",
    build: () => ({
      title: "Social proof is missing near the pitch",
      problem:
        "First-time visitors see claims without customer voices, logos, or results to validate them.",
      whyItMatters:
        "Unknown products feel riskier when no peers appear to have succeeded with them.",
      businessImpact:
        "Weak proof slows trial starts and lengthens the sales cycle on landing pages.",
      recommendation:
        "Place specific quotes, logos, or outcomes beside the main value proposition.",
      evidenceLabel: "Landing area without social proof",
    }),
  },
  {
    match: (id) => id === "finding-weak-hero",
    build: () => ({
      title: "The opening does not establish a clear value story",
      problem:
        "The page opens without a focused hero that pairs a headline, support copy, and action.",
      whyItMatters:
        "Visitors scan in seconds; a vague opening forces them to hunt for why they should care.",
      businessImpact:
        "Weak first impressions increase bounce before the product story lands.",
      recommendation:
        "Lead with one headline, one sentence of proof, and one primary action above the fold.",
      evidenceLabel: "Page introduction area",
    }),
  },
  {
    match: (id) => id === "finding-missing-h1",
    build: () => ({
      title: "The page topic is not stated clearly",
      problem:
        "There is no single headline that tells visitors what this page is about.",
      whyItMatters:
        "Without a anchor topic, scanning feels noisy and orientation takes longer.",
      businessImpact:
        "Unclear pages hurt comprehension, SEO relevance, and task completion.",
      recommendation:
        "Add one descriptive headline at the top of the main content.",
      evidenceLabel: "Top of page without main headline",
    }),
  },
  {
    match: (id) => id === "finding-multiple-h1",
    build: () => ({
      title: "Several headlines compete for top priority",
      problem:
        "Multiple top-level headlines make it unclear which message is the main one.",
      whyItMatters:
        "Competing titles dilute hierarchy and make the page harder to skim.",
      businessImpact:
        "Visitors may misread the offer and leave before finding the right path.",
      recommendation:
        "Keep one primary headline; demote supporting titles to secondary levels.",
      evidenceLabel: "Multiple headline levels",
    }),
  },
  {
    match: (id) => id === "finding-missing-pricing",
    build: () => ({
      title: "Pricing is hard to find on a pricing page",
      problem:
        "Visitors expecting plans and prices cannot locate a clear pricing block.",
      whyItMatters:
        "Price uncertainty triggers comparison shopping elsewhere or delayed decisions.",
      businessImpact:
        "Hidden pricing slows upgrades and increases sales-support load.",
      recommendation:
        "Surface plan names, prices, and inclusions in a dedicated section near the top.",
      evidenceLabel: "Pricing page content area",
    }),
  },
  {
    match: (id) => id === "finding-missing-faq",
    build: () => ({
      title: "Questions are scattered instead of grouped",
      problem:
        "FAQ language appears on the page but not in a scannable questions block.",
      whyItMatters:
        "Buried answers force people to read everything or give up and contact support.",
      businessImpact:
        "Support volume rises when self-serve answers are hard to find.",
      recommendation:
        "Group questions under a clear FAQ heading with expandable items.",
      evidenceLabel: "FAQ content area",
    }),
  },
  {
    match: (id) => id === "finding-missing-footer",
    build: () => ({
      title: "The page ends without a proper footer",
      problem:
        "Legal links, contact paths, and closing trust cues are missing at the page bottom.",
      whyItMatters:
        "Footers signal legitimacy; their absence can feel abrupt or unfinished.",
      businessImpact:
        "Harder access to policies and contact details can reduce trust and compliance confidence.",
      recommendation:
        "Add a footer with privacy, terms, and key company links.",
      evidenceLabel: "Bottom of page",
    }),
  },
  {
    match: (id) => id === "finding-nav-overload",
    build: (ctx) => {
      const count = ctx.navLinkCount ?? "many";
      return {
        title: "Navigation offers too many choices at once",
        problem: `The main menu shows ${count} top-level links, which overwhelms first-time orientation.`,
        whyItMatters:
          "More options increase cognitive load before visitors understand the product map.",
        businessImpact:
          "Choice overload slows exploration and pushes people toward exit instead of depth.",
        recommendation:
          "Limit top-level items and tuck secondary links into focused submenus.",
        evidenceLabel: "Main navigation bar",
      };
    },
  },
  {
    match: (id) => id.startsWith("finding-small-text"),
    build: (ctx) => ({
      title: "Body copy is uncomfortably small to read",
      problem:
        "Key paragraphs use type that is hard to read comfortably without zooming.",
      whyItMatters:
        "Small text strains eyes and discourages reading longer explanations.",
      businessImpact:
        "People skip details that support conversion, such as benefits and policies.",
      recommendation:
        "Set body copy to at least 16px and reserve smaller sizes for captions only.",
      evidenceLabel: ctx.elementLabel
        ? `Small text: ${quoteLabel(ctx.elementLabel)}`
        : "Small body text block",
    }),
  },
  {
    match: (id) => id === "finding-tight-line-height",
    build: () => ({
      title: "Paragraphs feel cramped to read",
      problem:
        "Lines of body text sit too close together, making blocks feel dense.",
      whyItMatters:
        "Tight leading slows scanning and makes pages feel harder than they are.",
      businessImpact:
        "Long copy gets abandoned before it can persuade or answer objections.",
      recommendation:
        "Increase line spacing to around 1.5× the font size for body paragraphs.",
      evidenceLabel: "Dense paragraph block",
    }),
  },
  {
    match: (id) => id === "finding-inconsistent-buttons",
    build: () => ({
      title: "Buttons look like unrelated products",
      problem:
        "Action buttons vary in size and shape across the page, breaking visual rhythm.",
      whyItMatters:
        "Inconsistent controls weaken affordance — people are unsure what is clickable.",
      businessImpact:
        "Polish signals quality; uneven buttons can erode confidence in the product.",
      recommendation:
        "Use one button system with shared height, padding, and corner radius.",
      evidenceLabel: "Mixed button styles",
    }),
  },
  {
    match: (id) => id === "finding-missing-trust-signals",
    build: () => ({
      title: "Trust cues are thin for a first visit",
      problem:
        "Privacy, security, or policy signals are not visible where people look for reassurance.",
      whyItMatters:
        "New visitors weigh risk before sharing data or paying; silence feels like a gamble.",
      businessImpact:
        "Thin trust cues increase hesitation on forms, trials, and checkout.",
      recommendation:
        "Show privacy links, security notes, or guarantees near high-commitment actions.",
      evidenceLabel: "Area lacking trust signals",
    }),
  },
  {
    match: (id) => id === "finding-infinite-scroll",
    build: () => ({
      title: "Content may load endlessly below the fold",
      problem:
        "The page keeps growing as visitors scroll, so key sections may never fully appear in review.",
      whyItMatters:
        "Infinite feeds hide structure; people lose sense of progress and completeness.",
      businessImpact:
        "Important messages below dynamic content may be missed during quick evaluations.",
      recommendation:
        "Offer paginated or bounded views for flows that must be auditable end to end.",
      evidenceLabel: "Scrolling content area",
    }),
  },
];

export function resolveRuleNarrative(
  findingId: string,
  ctx: NarrativeContext,
): FindingNarrative | null {
  for (const rule of RULE_NARRATIVES) {
    if (rule.match(findingId)) return rule.build(ctx);
  }
  return null;
}
