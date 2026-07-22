export const PageType = {
  Landing: "landing",
  SignIn: "sign-in",
  SignUp: "sign-up",
  Pricing: "pricing",
  Checkout: "checkout",
  EcommerceProduct: "ecommerce-product",
  Dashboard: "dashboard",
  Onboarding: "onboarding",
  Contact: "contact",
  Article: "article",
  Unknown: "unknown",
} as const;

export type PageType = (typeof PageType)[keyof typeof PageType];

export const PAGE_TYPE_LABELS: Record<PageType, string> = {
  landing: "Landing page",
  "sign-in": "Sign-in page",
  "sign-up": "Sign-up page",
  pricing: "Pricing page",
  checkout: "Checkout page",
  "ecommerce-product": "Product page",
  dashboard: "Dashboard",
  onboarding: "Onboarding flow",
  contact: "Contact page",
  article: "Article page",
  unknown: "Unknown page",
};

export interface DetectedSignal {
  id: string;
  description: string;
  weight: number;
  pageType: PageType;
}

export interface AuditGoal {
  id: string;
  label: string;
}

export interface GoalRecommendation {
  goal: AuditGoal;
  recommended: boolean;
}

export interface PageClassification {
  pageType: PageType;
  confidence: number;
  detectedSignals: DetectedSignal[];
  recommendedGoals: GoalRecommendation[];
}

export type PreScanGoalPreference =
  | "auto"
  | "general_usability"
  | "mobile_usability"
  | "accessibility";

export const PRE_SCAN_GOAL_OPTIONS: Array<{
  id: PreScanGoalPreference;
  label: string;
}> = [
  { id: "auto", label: "Let UXRadar detect automatically" },
  { id: "general_usability", label: "General usability" },
  { id: "mobile_usability", label: "Mobile usability" },
  { id: "accessibility", label: "Accessibility" },
];

export const ALL_PAGE_TYPES = Object.values(PageType);
