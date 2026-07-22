"use client";

import { useState } from "react";
import type { WebsiteScan } from "@/features/scanner/types";
import { classifyPage } from "@/features/goals/page-classifier";
import {
  ALL_PAGE_TYPES,
  PAGE_TYPE_LABELS,
  type AuditGoal,
  type PageType,
} from "@/features/goals/types";

type PageFocusSectionProps = {
  scan: WebsiteScan;
};

export function PageFocusSection({ scan }: PageFocusSectionProps) {
  const [pageTypeOverride, setPageTypeOverride] = useState<PageType | "">("");
  const [changingType, setChangingType] = useState(false);
  const classification = classifyPage(
    scan,
    "auto",
    pageTypeOverride || undefined,
  );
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

  const pageLabel = PAGE_TYPE_LABELS[classification.pageType];

  return (
    <section className="border-b border-border pb-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-fg">
            {pageLabel}{" "}
            <span className="font-normal text-fg-dim">
              ({classification.confidence}% confidence)
            </span>
          </p>
          {!changingType ? (
            <button
              type="button"
              onClick={() => setChangingType(true)}
              className="mt-2 text-[12px] text-fg-dim transition-colors hover:text-accent"
            >
              Change page type
            </button>
          ) : (
            <label className="mt-2 block text-[11px] text-fg-dim">
              Page type
              <select
                value={pageTypeOverride || classification.pageType}
                onChange={(e) => {
                  const value = e.target.value as PageType;
                  setPageTypeOverride(value);
                }}
                className="mt-1 block w-full max-w-xs rounded border border-border bg-bg px-2 py-1.5 text-[12px] text-fg"
              >
                {ALL_PAGE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {PAGE_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>

      <div className="mt-5">
        <p className="text-[11px] text-fg-dim">Recommended focus</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {classification.recommendedGoals.map(({ goal }) => {
            const active = selectedGoalIds.has(goal.id);
            return (
              <button
                key={goal.id}
                type="button"
                onClick={() => toggleGoal(goal)}
                aria-pressed={active}
                className={`rounded-full px-3 py-1 text-[12px] transition-colors ${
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
    </section>
  );
}
