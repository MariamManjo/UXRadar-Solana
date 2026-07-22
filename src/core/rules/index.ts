import type { Finding } from "@/core/evidence/types";
import { ensureUniqueFindingIds } from "@/core/evidence/finding-id";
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
  return ensureUniqueFindingIds(
    filterFindingsWithEvidence(runRegisteredRules(ctx)),
  );
}
