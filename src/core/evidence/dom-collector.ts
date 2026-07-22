import type { Page } from "playwright";
import type { DomElementSnapshot, ViewportName } from "@/core/evidence/types";

const STYLE_KEYS = [
  "color",
  "backgroundColor",
  "fontSize",
  "fontWeight",
  "display",
  "width",
  "height",
  "padding",
  "margin",
  "border",
  "opacity",
  "visibility",
] as const;

function buildSelector(element: Element, index: number): string {
  const id = element.id ? `#${element.id}` : "";
  const tag = element.tagName.toLowerCase();
  if (id) return `${tag}${id}`;
  const classes = Array.from(element.classList).slice(0, 2).join(".");
  if (classes) return `${tag}.${classes}`;
  return `${tag}[data-uxr="${index}"]`;
}

export async function collectDomEvidence(
  page: Page,
  viewport: ViewportName,
): Promise<DomElementSnapshot[]> {
  return page.evaluate(
    ({ styleKeys, vp }) => {
      const isVisible = (element: Element): boolean => {
        const style = window.getComputedStyle(element);
        if (
          style.display === "none" ||
          style.visibility === "hidden" ||
          style.opacity === "0"
        ) {
          return false;
        }
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      };

      const selectors =
        'input, textarea, select, button, a, img, nav, h1, h2, h3, [role="button"]';
      const elements = Array.from(document.querySelectorAll(selectors))
        .filter(isVisible)
        .slice(0, 80);

      return elements.map((element, index) => {
        const style = window.getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        const computedStyles: Record<string, string> = {};
        for (const key of styleKeys) {
          computedStyles[key] = style[key as keyof CSSStyleDeclaration] as string;
        }

        const id = element.id ? `#${element.id}` : "";
        const tag = element.tagName.toLowerCase();
        const classes = Array.from(element.classList).slice(0, 2).join(".");
        const selector = id
          ? `${tag}${id}`
          : classes
            ? `${tag}.${classes}`
            : `${tag}[data-uxr="${index}"]`;

        return {
          selector,
          boundingBox: {
            x: Math.round(rect.x),
            y: Math.round(rect.y),
            width: Math.round(rect.width),
            height: Math.round(rect.height),
          },
          computedStyles,
          textContent: (element.textContent ?? "").trim().slice(0, 200),
          outerHTML: element.outerHTML.slice(0, 500),
          viewport: vp,
        };
      });
    },
    { styleKeys: STYLE_KEYS, vp: viewport },
  );
}

export function findElementBySelector(
  snapshots: DomElementSnapshot[],
  matcher: (snap: DomElementSnapshot) => boolean,
): DomElementSnapshot | undefined {
  return snapshots.find(matcher);
}

export { buildSelector };
