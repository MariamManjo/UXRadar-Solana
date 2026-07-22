import type { CaptureDiagnostics } from "@/core/page-structure/types";

export type PipelineStageStatus =
  | "started"
  | "completed"
  | "skipped"
  | "failed"
  | "retried";

export type PipelineStageLog = {
  stage: string;
  viewport?: string;
  status: PipelineStageStatus;
  startedAt: string;
  endedAt?: string;
  durationMs?: number;
  detail?: string;
  attempt?: number;
};

export type FrameworkHint =
  | "react"
  | "next"
  | "vue"
  | "nuxt"
  | "angular"
  | "svelte"
  | "remix"
  | "unknown-spa"
  | "static";

export type PipelineDiagnostics = CaptureDiagnostics & {
  stages: PipelineStageLog[];
  overlaysDismissed: string[];
  frameworkHints: FrameworkHint[];
  navigationRecoveries: number;
  retries: number;
  finalUrl: string;
  visualStabilityMs: number;
  pageIdentity: string;
};

export function createEmptyPipelineDiagnostics(
  finalUrl = "",
): PipelineDiagnostics {
  return {
    lazyImagesTriggered: 0,
    scrollDepthPx: 0,
    hasStickyHeader: false,
    hasInfiniteScroll: false,
    preScrollHeight: 0,
    postScrollHeight: 0,
    captureWarnings: [],
    stages: [],
    overlaysDismissed: [],
    frameworkHints: [],
    navigationRecoveries: 0,
    retries: 0,
    finalUrl,
    visualStabilityMs: 0,
    pageIdentity: "",
  };
}

export type ScanLogger = {
  stage: (
    stage: string,
    status: PipelineStageStatus,
    detail?: Record<string, unknown>,
  ) => void;
  warn: (message: string, detail?: Record<string, unknown>) => void;
  error: (message: string, detail?: Record<string, unknown>) => void;
  getStages: () => PipelineStageLog[];
};

export function createScanLogger(scanId: string, viewport?: string): ScanLogger {
  const stages: PipelineStageLog[] = [];
  const open = new Map<string, { startedAt: number; index: number }>();

  function emit(
    level: "info" | "warn" | "error",
    event: string,
    detail?: Record<string, unknown>,
  ): void {
    const payload = {
      scanId,
      viewport,
      event,
      ...detail,
    };
    const line = `[scan] ${JSON.stringify(payload)}`;
    if (level === "error") console.error(line);
    else if (level === "warn") console.warn(line);
    else console.info(line);
  }

  return {
    stage(stage, status, detail) {
      const now = Date.now();
      const key = `${stage}:${detail?.attempt ?? 0}`;

      if (status === "started") {
        const entry: PipelineStageLog = {
          stage,
          viewport,
          status,
          startedAt: new Date(now).toISOString(),
          attempt:
            typeof detail?.attempt === "number" ? detail.attempt : undefined,
          detail:
            typeof detail?.detail === "string"
              ? detail.detail
              : detail
                ? JSON.stringify(detail)
                : undefined,
        };
        stages.push(entry);
        open.set(key, { startedAt: now, index: stages.length - 1 });
        emit("info", stage, { status, ...detail });
        return;
      }

      const started = open.get(key);
      if (started) {
        const entry = stages[started.index]!;
        entry.status = status;
        entry.endedAt = new Date(now).toISOString();
        entry.durationMs = now - started.startedAt;
        if (detail?.detail && typeof detail.detail === "string") {
          entry.detail = detail.detail;
        } else if (detail) {
          entry.detail = JSON.stringify(detail);
        }
        open.delete(key);
      } else {
        stages.push({
          stage,
          viewport,
          status,
          startedAt: new Date(now).toISOString(),
          endedAt: new Date(now).toISOString(),
          durationMs: 0,
          detail: detail ? JSON.stringify(detail) : undefined,
        });
      }

      emit(status === "failed" ? "error" : "info", stage, {
        status,
        ...detail,
      });
    },
    warn(message, detail) {
      emit("warn", message, detail);
    },
    error(message, detail) {
      emit("error", message, detail);
    },
    getStages: () => [...stages],
  };
}
