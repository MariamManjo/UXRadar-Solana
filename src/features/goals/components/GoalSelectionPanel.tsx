"use client";

import { useState } from "react";
import type { WebsiteScan } from "@/features/scanner/types";
import { classifyPage } from "../page-classifier";
import {
  ALL_PAGE_TYPES,
  PAGE_TYPE_LABELS,
  type AuditGoal,
  type PageClassification,
  type PageType,
  type PreScanGoalPreference,
} from "../types";

type GoalSelectionPanelProps = {
  scan: WebsiteScan;
  preference: PreScanGoalPreference;
};

type GoalSelectionContentProps = {
  classification: PageClassification;
};

function GoalSelectionContent({ classification }: GoalSelectionContentProps) {
  const [selectedGoalIds, setSelectedGoalIds] = useState<Set<string>>(
    () =>
      new Set(
        classification.recommendedGoals
          .filter((item) => item.recommended)
          .map((item) => item.goal.id),
      ),
  );

  const toggleGoal = (goal: AuditGoal) => {
    setSelectedGoalIds((current) => {
      const next = new Set(current);
      if (next.has(goal.id)) next.delete(goal.id);
      else next.add(goal.id);
      return next;
    });
  };

  return (
    <>
      <div className="mt-10">
        <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-fg-dim">
          Recommended focus
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {classification.recommendedGoals.map(({ goal }) => {
            const active = selectedGoalIds.has(goal.id);
            return (
              <button
                key={goal.id}
                type="button"
                onClick={() => toggleGoal(goal)}
                aria-pressed={active}
                className={`rounded-full px-3 py-1.5 text-[12px] transition-all ${
                  active
                    ? "bg-accent-dim text-accent"
                    : "border border-border text-fg-dim hover:text-fg"
                }`}
              >
                {goal.label}
              </button>
            );
          })}
        </div>
      </div>

      <details className="mt-8">
        <summary className="cursor-pointer text-[12px] text-fg-dim hover:text-fg">
          Classification signals ({classification.detectedSignals.length})
        </summary>
        <ul className="mt-3 space-y-2 rounded-lg border border-border bg-surface p-4">
          {classification.detectedSignals.length === 0 ? (
            <li className="text-[12px] text-fg-dim">No strong signals detected.</li>
          ) : (
            classification.detectedSignals.map((signal) => (
              <li key={signal.id} className="font-mono text-[11px] text-fg-dim">
                [{signal.weight}] {signal.description}
              </li>
            ))
          )}
        </ul>
      </details>
    </>
  );
}

export function GoalSelectionPanel({
  scan,
  preference,
}: GoalSelectionPanelProps) {
  const [pageTypeOverride, setPageTypeOverride] = useState<PageType | "">("");

  const classification = classifyPage(
    scan,
    preference,
    pageTypeOverride || undefined,
  );

  const contentKey = `${classification.pageType}-${pageTypeOverride}`;

  return (
    <div className="mt-16 border-t border-border pt-12 animate-fade-up">
      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-accent">
        Detected page
      </p>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
        <div>
          <h3 className="text-2xl font-semibold tracking-tight text-fg">
            {PAGE_TYPE_LABELS[classification.pageType]}
          </h3>
          <p className="mt-1 text-[13px] text-fg-dim">
            {classification.confidence}% classification confidence
          </p>
        </div>

        <label className="text-[12px] text-fg-dim">
          Override page type
          <select
            value={pageTypeOverride}
            onChange={(e) =>
              setPageTypeOverride(e.target.value as PageType | "")
            }
            className="mt-1 block rounded-md border border-border bg-surface px-3 py-1.5 text-[13px] text-fg"
          >
            <option value="">Use detected type</option>
            {ALL_PAGE_TYPES.map((type) => (
              <option key={type} value={type}>
                {PAGE_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <GoalSelectionContent
        key={contentKey}
        classification={classification}
      />
    </div>
  );
}
