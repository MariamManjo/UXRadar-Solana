import type { Finding } from "@/core/evidence/types";
import {
  filterFindingsWithEvidence,
  type RuleContext,
} from "./context";
import { runRegisteredRules } from "./registry";

export { createRuleContext, type RuleContext } from "./context";
export {
  RULE_REGISTRY,
  RULE_RUNNERS,
  getRuleById,
  getRuleByFindingId,
} from "./registry";

export function runEvidenceRules(ctx: RuleContext): Finding[] {
  return filterFindingsWithEvidence(runRegisteredRules(ctx));
}
