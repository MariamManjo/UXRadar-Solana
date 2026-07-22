/**
 * Heuristic selectors for consent, marketing, and blocking overlays.
 * Prefer clicking labeled actions; fall back to hiding only clearly dismissible layers.
 */
export const CONSENT_ACTION_SELECTORS = [
  // Common CMP / cookie buttons
  'button:has-text("Accept")',
  'button:has-text("Accept all")',
  'button:has-text("Accept All")',
  'button:has-text("I agree")',
  'button:has-text("Agree")',
  'button:has-text("Allow all")',
  'button:has-text("Allow All")',
  'button:has-text("Got it")',
  'button:has-text("OK")',
  'button:has-text("Okay")',
  'button:has-text("Continue")',
  'button:has-text("Dismiss")',
  'button:has-text("Close")',
  'button:has-text("No thanks")',
  'button:has-text("Not now")',
  'button:has-text("Maybe later")',
  '[aria-label*="accept" i]',
  '[aria-label*="agree" i]',
  '[aria-label*="close" i]',
  '[aria-label*="dismiss" i]',
  '#onetrust-accept-btn-handler',
  '.onetrust-close-btn-handler',
  '#accept-cookie-banner',
  '#acceptAllButton',
  'button[id*="accept" i]',
  'button[class*="accept" i]',
  '[data-testid*="accept" i]',
  '[data-testid*="cookie" i] button',
  '.cc-btn.cc-dismiss',
  '.cc-allow',
  '.osano-cm-accept',
  '.osano-cm-accept-all',
  '#CybotCookiebotDialogBodyLevelButtonLevelOptinAllowAll',
  '#CybotCookiebotDialogBodyButtonAccept',
] as const;

export const OVERLAY_ROOT_SELECTORS = [
  '#onetrust-banner-sdk',
  '#onetrust-consent-sdk',
  '#CybotCookiebotDialog',
  '.osano-cm-window',
  '.cc-window',
  '[id*="cookie" i]',
  '[class*="cookie" i]',
  '[id*="consent" i]',
  '[class*="consent" i]',
  '[class*="gdpr" i]',
  '[id*="gdpr" i]',
  '[class*="newsletter" i]',
  '[class*="promo-modal" i]',
  '[class*="app-banner" i]',
  '[class*="install-banner" i]',
  '[role="dialog"]',
  '[aria-modal="true"]',
] as const;

export const SKELETON_SELECTORS = [
  '[class*="skeleton" i]',
  '[class*="shimmer" i]',
  '[class*="placeholder" i]',
  '[data-skeleton]',
  '[aria-busy="true"]',
] as const;

export const SPA_ROOT_SELECTORS = [
  "#__next",
  "#__nuxt",
  "#root",
  "#app",
  "#main",
  "[data-reactroot]",
  "svelte-app",
  "app-root",
] as const;
