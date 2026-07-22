import type { Page } from "playwright";
import type {
  DetectedSection,
  PageSectionType,
  PageStructureAnalysis,
  PrimaryCta,
} from "./types";

type RawSection = {
  type: PageSectionType;
  selector: string;
  label: string;
  confidence: number;
  boundingBox: { x: number; y: number; width: number; height: number };
};

type RawAnalysis = {
  sections: RawSection[];
  primaryCta: PrimaryCta | null;
};

export async function analyzePageStructure(
  page: Page,
): Promise<PageStructureAnalysis> {
  const raw = await page.evaluate((): RawAnalysis => {
    const isVisible = (element: Element): boolean => {
      const style = window.getComputedStyle(element);
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        Number.parseFloat(style.opacity) === 0
      ) {
        return false;
      }
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    };

    const box = (element: Element) => {
      const rect = element.getBoundingClientRect();
      return {
        x: Math.round(rect.x + window.scrollX),
        y: Math.round(rect.y + window.scrollY),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      };
    };

    const selectorFor = (element: Element, index: number): string => {
      const tag = element.tagName.toLowerCase();
      if (element.id) return `${tag}#${element.id}`;
      const classes = Array.from(element.classList).slice(0, 2).join(".");
      if (classes) return `${tag}.${classes}`;
      return `${tag}[data-uxr-section="${index}"]`;
    };

    const textOf = (element: Element): string =>
      (element.textContent ?? "").replace(/\s+/g, " ").trim().toLowerCase();

    const matchesPattern = (element: Element, patterns: RegExp[]): boolean => {
      const haystack = `${textOf(element)} ${element.className} ${element.id}`;
      return patterns.some((pattern) => pattern.test(haystack));
    };

    const sections: RawSection[] = [];
    let sectionIndex = 0;

    const pushSection = (
      element: Element,
      type: PageSectionType,
      label: string,
      confidence: number,
    ) => {
      if (!isVisible(element)) return;
      const rect = box(element);
      if (rect.width < 40 || rect.height < 24) return;
      sections.push({
        type,
        selector: selectorFor(element, sectionIndex++),
        label,
        confidence,
        boundingBox: rect,
      });
    };

    const navCandidates = Array.from(
      document.querySelectorAll(
        'nav, [role="navigation"], header nav, header [role="navigation"]',
      ),
    );
    for (const nav of navCandidates.slice(0, 2)) {
      pushSection(nav, "navigation", "Navigation", navCandidates.length > 0 ? 92 : 70);
    }

    if (navCandidates.length === 0) {
      const header = document.querySelector("header");
      if (header && header.querySelectorAll("a").length >= 2) {
        pushSection(header, "navigation", "Header navigation", 75);
      }
    }

    const heroCandidates = [
      ...Array.from(document.querySelectorAll("main section, section, [class*='hero'], [id*='hero']")),
    ].filter(isVisible);

    const hero =
      heroCandidates.find((el) => el.querySelector("h1")) ??
      heroCandidates.find((el) => matchesPattern(el, [/hero|banner|jumbotron/i])) ??
      document.querySelector("h1")?.closest("section, header, main, div");

    if (hero && hero instanceof Element) {
      pushSection(hero, "hero", "Hero", hero.querySelector("h1") ? 90 : 72);
    } else if (document.querySelector("h1")) {
      const h1 = document.querySelector("h1");
      if (h1) pushSection(h1, "hero", "Page headline", 68);
    }

    const ctaCandidates = Array.from(
      document.querySelectorAll(
        'a, button, [role="button"], input[type="submit"]',
      ),
    ).filter(isVisible);

    const ctaPattern =
      /get started|sign up|start free|book demo|buy now|try free|contact sales|subscribe|join now|learn more/i;

    const primaryCtaEl = ctaCandidates.find((el) => {
      const label =
        (el.textContent ?? "").trim() ||
        el.getAttribute("aria-label") ||
        el.getAttribute("value") ||
        "";
      return ctaPattern.test(label) && box(el).height >= 28;
    });

    let primaryCta: PrimaryCta | null = null;
    if (primaryCtaEl) {
      const label =
        (primaryCtaEl.textContent ?? "").trim() ||
        primaryCtaEl.getAttribute("aria-label") ||
        "";
      primaryCta = {
        selector: selectorFor(primaryCtaEl, sectionIndex++),
        text: label.slice(0, 120),
        boundingBox: box(primaryCtaEl),
      };
      pushSection(primaryCtaEl, "cta", label.slice(0, 80) || "Primary CTA", 85);
    }

    const pricingEl =
      document.querySelector(
        '[class*="pricing"], [id*="pricing"], [data-section="pricing"]',
      ) ??
      Array.from(document.querySelectorAll("section, div")).find((el) =>
        matchesPattern(el, [/pricing|plans|per month|\$\d+/i]),
      );

    if (pricingEl) {
      pushSection(pricingEl, "pricing", "Pricing", 82);
    }

    const testimonialEl =
      document.querySelector(
        '[class*="testimonial"], [id*="testimonial"], blockquote',
      ) ??
      Array.from(document.querySelectorAll("section, div")).find((el) =>
        matchesPattern(el, [/testimonial|customer story|what customers say|reviews/i]),
      );

    if (testimonialEl) {
      pushSection(testimonialEl, "testimonials", "Testimonials", 78);
    }

    const faqEl =
      document.querySelector('[class*="faq"], [id*="faq"], details')?.closest("section, div") ??
      Array.from(document.querySelectorAll("section, div")).find((el) =>
        matchesPattern(el, [/faq|frequently asked/i]),
      );

    if (faqEl) {
      pushSection(faqEl, "faq", "FAQ", 80);
    }

    const footer = document.querySelector('footer, [role="contentinfo"]');
    if (footer) {
      pushSection(footer, "footer", "Footer", 95);
    }

    const seen = new Set<PageSectionType>();
    for (const section of sections) {
      if (!seen.has(section.type)) {
        seen.add(section.type);
      }
    }

    return { sections, primaryCta };
  });

  return {
    sections: raw.sections,
    detectedTypes: [...new Set(raw.sections.map((section) => section.type))],
    primaryCta: raw.primaryCta,
  };
}

export function hasSectionType(
  structure: PageStructureAnalysis,
  type: PageSectionType,
): boolean {
  return structure.detectedTypes.includes(type);
}

export function getSection(
  structure: PageStructureAnalysis,
  type: PageSectionType,
): DetectedSection | undefined {
  return structure.sections.find((section) => section.type === type);
}
