export { classifyPage } from "./page-classifier";
export { getGoalsForPageType, GOALS_BY_PAGE_TYPE } from "./goal-catalog";
export type {
  PageType,
  PageClassification,
  AuditGoal,
  GoalRecommendation,
  PreScanGoalPreference,
  DetectedSignal,
} from "./types";
export {
  PageType as PageTypeEnum,
  PAGE_TYPE_LABELS,
  PRE_SCAN_GOAL_OPTIONS,
  ALL_PAGE_TYPES,
} from "./types";
