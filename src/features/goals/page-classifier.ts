import type { WebsiteScan } from "@/features/scanner/types";
import {
  getGoalsForPageType,
  UNIVERSAL_GOALS,
} from "./goal-catalog";
import type {
  AuditGoal,
  DetectedSignal,
  GoalRecommendation,
  PageClassification,
  PageType,
  PreScanGoalPreference,
} from "./types";
import { PageType as PageTypeEnum } from "./types";

interface ClassificationContext {
  pathname: string;
  title: string;
  description: string;
  headings: string[];
  visibleText: string;
  buttonLabels: string[];
  navLabels: string[];
  html: string;
}

interface FormSignals {
  hasPasswordInput: boolean;
  hasEmailInput: boolean;
  hasForgotPasswordLink: boolean;
  hasPaymentFields: boolean;
  hasCardInput: boolean;
  hasProductSignals: boolean;
  hasContactForm: boolean;
  hasOnboardingSteps: boolean;
}

type ScoreMap = Record<PageType, number>;

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

function buildContext(scan: WebsiteScan): ClassificationContext {
  const finalUrl = scan.metadata.finalUrl || scan.url;
  let pathname = "/";
  try {
    pathname = new URL(finalUrl).pathname;
  } catch {
    pathname = "/";
  }

  return {
    pathname: pathname.toLowerCase(),
    title: normalizeText(scan.metadata.title),
    description: normalizeText(scan.metadata.description ?? ""),
    headings: scan.componentMap.headings.map((h) => normalizeText(h.text)),
    visibleText: normalizeText(scan.componentMap.visibleText),
    buttonLabels: scan.componentMap.buttons.map((b) => normalizeText(b.text)),
    navLabels: scan.componentMap.navigationLinks.map((l) =>
      normalizeText(l.text),
    ),
    html: scan.html.toLowerCase(),
  };
}

function extractFormSignals(html: string, visibleText: string): FormSignals {
  const text = `${html} ${visibleText}`;
  return {
    hasPasswordInput: /type=["']password["']|name=["']password["']/.test(html),
    hasEmailInput:
      /type=["']email["']|name=["']email["']|autocomplete=["']email["']/.test(
        html,
      ),
    hasForgotPasswordLink: /forgot\s*(your\s*)?password|reset\s*password/.test(
      text,
    ),
    hasPaymentFields:
      /payment|card\s*number|cvv|cvc|billing/.test(text) &&
      /type=["']text["']|type=["']tel["']|autocomplete=["']cc-/.test(html),
    hasCardInput: /autocomplete=["']cc-/.test(html),
    hasProductSignals:
      /add\s*to\s*cart|buy\s*now|in\s*stock|sku|product-details/.test(text),
    hasContactForm:
      /contact\s*us|send\s*message|get\s*in\s*touch/.test(text) &&
      /<form[\s\S]*?<\/form>/.test(html),
    hasOnboardingSteps:
      /step\s*\d|welcome|get\s*started|onboarding|setup\s*guide/.test(text),
  };
}

function pathnameMatches(pathname: string, patterns: string[]): boolean {
  return patterns.some(
    (pattern) =>
      pathname === pattern ||
      pathname.startsWith(`${pattern}/`) ||
      pathname.includes(pattern),
  );
}

function textMatches(text: string, patterns: RegExp[]): boolean {
  return patterns.some((pattern) => pattern.test(text));
}

function addSignal(
  signals: DetectedSignal[],
  pageType: PageType,
  id: string,
  description: string,
  weight: number,
  scores: ScoreMap,
): void {
  signals.push({ id, description, weight, pageType });
  scores[pageType] += weight;
}

function scoreFromPathname(
  ctx: ClassificationContext,
  signals: DetectedSignal[],
  scores: ScoreMap,
): void {
  const rules: Array<{ type: PageType; patterns: string[]; label: string }> = [
    { type: PageTypeEnum.SignIn, patterns: ["/sign-in", "/signin", "/login"], label: "sign-in/login path" },
    { type: PageTypeEnum.SignUp, patterns: ["/sign-up", "/signup", "/register"], label: "sign-up/register path" },
    { type: PageTypeEnum.Pricing, patterns: ["/pricing", "/plans"], label: "pricing path" },
    { type: PageTypeEnum.Checkout, patterns: ["/checkout", "/payment", "/cart/checkout"], label: "checkout path" },
    { type: PageTypeEnum.EcommerceProduct, patterns: ["/product/", "/products/"], label: "product path" },
    { type: PageTypeEnum.Dashboard, patterns: ["/dashboard", "/app", "/account"], label: "dashboard/app path" },
    { type: PageTypeEnum.Onboarding, patterns: ["/onboarding", "/welcome", "/setup"], label: "onboarding path" },
    { type: PageTypeEnum.Contact, patterns: ["/contact"], label: "contact path" },
    { type: PageTypeEnum.Article, patterns: ["/blog/", "/article/", "/news/"], label: "article path" },
  ];

  for (const rule of rules) {
    if (pathnameMatches(ctx.pathname, rule.patterns)) {
      addSignal(
        signals,
        rule.type,
        `path-${rule.type}`,
        `Pathname contains ${rule.label}`,
        40,
        scores,
      );
    }
  }
}

function scoreFromMetadata(
  ctx: ClassificationContext,
  signals: DetectedSignal[],
  scores: ScoreMap,
): void {
  const titleRules: Array<{ type: PageType; patterns: RegExp[]; label: string }> = [
    { type: PageTypeEnum.SignIn, patterns: [/sign\s*in/, /log\s*in/], label: "Sign in" },
    { type: PageTypeEnum.SignUp, patterns: [/sign\s*up/, /register/, /create\s*account/], label: "Sign up" },
    { type: PageTypeEnum.Pricing, patterns: [/pricing/, /plans/], label: "Pricing" },
    { type: PageTypeEnum.Checkout, patterns: [/checkout/, /payment/], label: "Checkout" },
    { type: PageTypeEnum.Contact, patterns: [/contact/], label: "Contact" },
    { type: PageTypeEnum.Onboarding, patterns: [/onboarding/, /welcome/, /get\s*started/], label: "Onboarding" },
    { type: PageTypeEnum.Dashboard, patterns: [/dashboard/], label: "Dashboard" },
  ];

  for (const rule of titleRules) {
    const haystack = `${ctx.title} ${ctx.description}`;
    if (textMatches(haystack, rule.patterns)) {
      addSignal(
        signals,
        rule.type,
        `title-${rule.type}`,
        `Page title or description contains "${rule.label}"`,
        25,
        scores,
      );
    }
  }
}

function scoreFromContent(
  ctx: ClassificationContext,
  form: FormSignals,
  signals: DetectedSignal[],
  scores: ScoreMap,
): void {
  if (form.hasPasswordInput && form.hasEmailInput && !form.hasPaymentFields) {
    const isSignUp = textMatches(
      `${ctx.title} ${ctx.visibleText} ${ctx.buttonLabels.join(" ")}`,
      [/sign\s*up/, /register/, /create\s*account/],
    );
    const type = isSignUp ? PageTypeEnum.SignUp : PageTypeEnum.SignIn;
    addSignal(
      signals,
      type,
      "form-auth",
      "Email and password inputs detected",
      30,
      scores,
    );
  }

  if (form.hasForgotPasswordLink) {
    addSignal(
      signals,
      PageTypeEnum.SignIn,
      "forgot-password",
      '"Forgot password" link detected',
      20,
      scores,
    );
  }

  if (form.hasPaymentFields || form.hasCardInput) {
    addSignal(
      signals,
      PageTypeEnum.Checkout,
      "payment-fields",
      "Payment or card input fields detected",
      35,
      scores,
    );
  }

  if (form.hasProductSignals) {
    addSignal(
      signals,
      PageTypeEnum.EcommerceProduct,
      "product-content",
      'Product commerce signals such as "Add to cart" detected',
      30,
      scores,
    );
  }

  if (form.hasContactForm) {
    addSignal(
      signals,
      PageTypeEnum.Contact,
      "contact-form",
      "Contact form patterns detected",
      25,
      scores,
    );
  }

  if (form.hasOnboardingSteps) {
    addSignal(
      signals,
      PageTypeEnum.Onboarding,
      "onboarding-steps",
      "Onboarding or step-based flow language detected",
      25,
      scores,
    );
  }

  const headingText = ctx.headings.join(" ");
  if (
    textMatches(headingText, [/pricing/, /plans/, /\$\d+/]) ||
    (pathnameMatches(ctx.pathname, ["/pricing", "/plans"]) &&
      textMatches(ctx.visibleText, [/per\s*month/, /\/mo\b/, /annual/]))
  ) {
    addSignal(
      signals,
      PageTypeEnum.Pricing,
      "pricing-content",
      "Pricing-related headings or visible text detected",
      20,
      scores,
    );
  }

  if (
    ctx.pathname === "/" ||
    ctx.pathname === "" ||
    textMatches(ctx.title, [/home/]) ||
    textMatches(`${ctx.title} ${ctx.description}`, [/saas/, /platform/, /product/])
  ) {
    addSignal(
      signals,
      PageTypeEnum.Landing,
      "root-path",
      "Homepage or product landing signals detected",
      25,
      scores,
    );
  }

  if (
    ctx.headings.some((h) => textMatches(h, [/blog/, /article/, /news/])) ||
    textMatches(ctx.pathname, [/\/\d{4}\//, /\/blog\//])
  ) {
    addSignal(
      signals,
      PageTypeEnum.Article,
      "article-content",
      "Article or blog content patterns detected",
      20,
      scores,
    );
  }
}

function emptyScores(): ScoreMap {
  return {
    landing: 0,
    "sign-in": 0,
    "sign-up": 0,
    pricing: 0,
    checkout: 0,
    "ecommerce-product": 0,
    dashboard: 0,
    onboarding: 0,
    contact: 0,
    article: 0,
    unknown: 0,
  };
}

function resolvePageType(scores: ScoreMap): { pageType: PageType; confidence: number } {
  const entries = Object.entries(scores) as Array<[PageType, number]>;
  entries.sort((a, b) => b[1] - a[1]);

  const [topType, topScore] = entries[0];
  const [, secondScore] = entries[1] ?? [PageTypeEnum.Unknown, 0];

  if (topScore <= 0) {
    return { pageType: PageTypeEnum.Unknown, confidence: 40 };
  }

  const margin = topScore - secondScore;
  const confidence = Math.min(98, Math.max(45, 45 + topScore * 0.4 + margin * 0.5));

  return { pageType: topType, confidence: Math.round(confidence) };
}

function applyPreScanPreference(
  goals: AuditGoal[],
  preference: PreScanGoalPreference,
): AuditGoal[] {
  if (preference === "auto") return goals;

  const goalMap = new Map(goals.map((goal) => [goal.id, goal]));

  if (preference === "general_usability") {
    goalMap.set(
      UNIVERSAL_GOALS["general-usability"].id,
      UNIVERSAL_GOALS["general-usability"],
    );
  }
  if (preference === "mobile_usability") {
    goalMap.set(
      UNIVERSAL_GOALS["mobile-usability"].id,
      UNIVERSAL_GOALS["mobile-usability"],
    );
  }
  if (preference === "accessibility") {
    goalMap.set(UNIVERSAL_GOALS.accessibility.id, UNIVERSAL_GOALS.accessibility);
  }

  return Array.from(goalMap.values());
}

function toRecommendations(goals: AuditGoal[]): GoalRecommendation[] {
  return goals.map((goal) => ({ goal, recommended: true }));
}

export function classifyPage(
  scan: WebsiteScan,
  preference: PreScanGoalPreference = "auto",
  overridePageType?: PageType,
): PageClassification {
  const ctx = buildContext(scan);
  const form = extractFormSignals(ctx.html, ctx.visibleText);
  const signals: DetectedSignal[] = [];
  const scores = emptyScores();

  scoreFromPathname(ctx, signals, scores);
  scoreFromMetadata(ctx, signals, scores);
  scoreFromContent(ctx, form, signals, scores);

  const resolved = overridePageType
    ? { pageType: overridePageType, confidence: 100 }
    : resolvePageType(scores);

  const baseGoals = getGoalsForPageType(resolved.pageType);
  const goals = applyPreScanPreference(baseGoals, preference);

  return {
    pageType: resolved.pageType,
    confidence: resolved.confidence,
    detectedSignals: signals.sort((a, b) => b.weight - a.weight),
    recommendedGoals: toRecommendations(goals),
  };
}

export function buildClassificationContext(scan: WebsiteScan): ClassificationContext {
  return buildContext(scan);
}

export function extractFormSignalsFromScan(scan: WebsiteScan): FormSignals {
  const ctx = buildContext(scan);
  return extractFormSignals(ctx.html, ctx.visibleText);
}

export type { ClassificationContext, FormSignals };
