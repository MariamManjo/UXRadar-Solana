import type { AuditFinding, ToolResult } from "@/lib/audit/schemas";

export type ScanOptions = {
  viewports?: Array<"desktop" | "mobile" | "tablet">;
  goal?: string;
};

export interface ScannerAdapter {
  readonly id: string;
  readonly name: string;
  scan(url: string, options?: ScanOptions): Promise<ToolResult>;
}

export type AdapterFindingsBuilder = (
  url: string,
  options?: ScanOptions,
) => AuditFinding[];
