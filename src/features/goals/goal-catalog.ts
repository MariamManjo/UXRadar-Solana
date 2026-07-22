import type { AuditGoal, PageType } from "./types";

export const GOALS_BY_PAGE_TYPE: Record<PageType, AuditGoal[]> = {
  "sign-in": [
    { id: "sign-in-completion", label: "Sign-in completion" },
    { id: "form-clarity", label: "Form clarity" },
    { id: "auth-friction", label: "Authentication friction" },
    { id: "password-recovery", label: "Password recovery" },
    { id: "trust-security", label: "Trust & security" },
    { id: "mobile-usability", label: "Mobile usability" },
    { id: "accessibility", label: "Accessibility" },
  ],
  "sign-up": [
    { id: "registration-completion", label: "Registration completion" },
    { id: "form-clarity", label: "Form clarity" },
    { id: "password-requirements", label: "Password requirements" },
    { id: "error-prevention", label: "Error prevention" },
    { id: "trust", label: "Trust" },
    { id: "mobile-usability", label: "Mobile usability" },
    { id: "accessibility", label: "Accessibility" },
  ],
  landing: [
    { id: "sign-ups", label: "Sign-ups" },
    { id: "demo-bookings", label: "Demo bookings" },
    { id: "value-proposition", label: "Value proposition clarity" },
    { id: "cta-hierarchy", label: "CTA hierarchy" },
    { id: "trust", label: "Trust" },
    { id: "mobile-usability", label: "Mobile usability" },
    { id: "accessibility", label: "Accessibility" },
  ],
  pricing: [
    { id: "plan-comparison", label: "Plan comparison" },
    { id: "pricing-clarity", label: "Pricing clarity" },
    { id: "decision-confidence", label: "Decision confidence" },
    { id: "cta-hierarchy", label: "CTA hierarchy" },
    { id: "trust", label: "Trust" },
    { id: "mobile-usability", label: "Mobile usability" },
    { id: "accessibility", label: "Accessibility" },
  ],
  checkout: [
    { id: "checkout-completion", label: "Checkout completion" },
    { id: "payment-trust", label: "Payment trust" },
    { id: "form-friction", label: "Form friction" },
    { id: "error-prevention", label: "Error prevention" },
    { id: "mobile-usability", label: "Mobile usability" },
    { id: "accessibility", label: "Accessibility" },
  ],
  "ecommerce-product": [
    { id: "purchase-intent", label: "Purchase intent" },
    { id: "add-to-cart", label: "Add-to-cart clarity" },
    { id: "product-information", label: "Product information" },
    { id: "delivery-confidence", label: "Delivery confidence" },
    { id: "trust", label: "Trust" },
    { id: "mobile-usability", label: "Mobile usability" },
    { id: "accessibility", label: "Accessibility" },
  ],
  dashboard: [
    { id: "task-completion", label: "Task completion" },
    { id: "navigation-clarity", label: "Navigation clarity" },
    { id: "information-hierarchy", label: "Information hierarchy" },
    { id: "error-prevention", label: "Error prevention" },
    { id: "mobile-usability", label: "Mobile usability" },
    { id: "accessibility", label: "Accessibility" },
  ],
  onboarding: [
    { id: "activation", label: "Activation" },
    { id: "time-to-value", label: "Time to value" },
    { id: "step-clarity", label: "Step clarity" },
    { id: "progress-visibility", label: "Progress visibility" },
    { id: "skip-back-behavior", label: "Skip/back behavior" },
    { id: "mobile-usability", label: "Mobile usability" },
    { id: "accessibility", label: "Accessibility" },
  ],
  contact: [
    { id: "form-completion", label: "Form completion" },
    { id: "contact-clarity", label: "Contact clarity" },
    { id: "trust", label: "Trust" },
    { id: "mobile-usability", label: "Mobile usability" },
    { id: "accessibility", label: "Accessibility" },
  ],
  article: [
    { id: "readability", label: "Readability" },
    { id: "content-hierarchy", label: "Content hierarchy" },
    { id: "navigation", label: "Navigation" },
    { id: "mobile-usability", label: "Mobile usability" },
    { id: "accessibility", label: "Accessibility" },
  ],
  unknown: [
    { id: "general-usability", label: "General usability" },
    { id: "mobile-usability", label: "Mobile usability" },
    { id: "accessibility", label: "Accessibility" },
    { id: "trust", label: "Trust" },
  ],
};

export const UNIVERSAL_GOALS: Record<string, AuditGoal> = {
  "general-usability": { id: "general-usability", label: "General usability" },
  "mobile-usability": { id: "mobile-usability", label: "Mobile usability" },
  accessibility: { id: "accessibility", label: "Accessibility" },
};

export function getGoalsForPageType(pageType: PageType): AuditGoal[] {
  return GOALS_BY_PAGE_TYPE[pageType];
}
