import type { Finding } from "@/core/evidence/types";
import { fallbackAxeNarrative, resolveAxeNarrative } from "./axe-narratives";
import { buildNarrativeContext } from "./context";
import { limitWords } from "./limit-words";
import { resolveRuleNarrative } from "./rule-narratives";
import type { FindingNarrative } from "./types";

function applyLimits(narrative: FindingNarrative): FindingNarrative {
  return {
    title: limitWords(narrative.title, 12),
    problem: limitWords(narrative.problem, 60),
    whyItMatters: limitWords(narrative.whyItMatters, 60),
    businessImpact: limitWords(narrative.businessImpact, 60),
    recommendation: limitWords(narrative.recommendation, 60),
    evidenceLabel: limitWords(narrative.evidenceLabel, 20),
  };
}

function resolveNarrative(finding: Finding): FindingNarrative | null {
  const ctx = buildNarrativeContext(finding);

  if (finding.id.startsWith("finding-axe-") && ctx.axeRuleId) {
    return applyLimits(resolveAxeNarrative(ctx.axeRuleId) ?? fallbackAxeNarrative());
  }

  const ruleNarrative = resolveRuleNarrative(finding.id, ctx);
  if (ruleNarrative) return applyLimits(ruleNarrative);

  return null;
}

function preserveDeveloperFix(finding: Finding, narrative: FindingNarrative): string {
  if (finding.developerFix && finding.developerFix.length > 10) {
    return finding.developerFix;
  }
  return narrative.recommendation;
}

export function enrichFindingNarrative(finding: Finding): Finding {
  const narrative = resolveNarrative(finding);
  if (!narrative) return finding;

  const visualEvidence = finding.visualEvidence.map((item, index) =>
    index === 0
      ? {
          ...item,
          textContent: `${narrative.evidenceLabel}. See highlighted area in screenshot.`,
        }
      : item,
  );

  return {
    ...finding,
    title: narrative.title,
    problem: narrative.problem,
    whyItMatters: narrative.whyItMatters,
    businessImpact: narrative.businessImpact,
    recommendation: narrative.recommendation,
    developerFix: preserveDeveloperFix(finding, narrative),
    visualEvidence,
    evidence: {
      ...finding.evidence,
      whatSupports: narrative.evidenceLabel,
      visualReference: finding.evidence.visualReference,
    },
  };
}

export function enrichFindingsNarrative(findings: Finding[]): Finding[] {
  return findings.map(enrichFindingNarrative);
}
