import type { GateVerdict } from "./release-gate.mjs";

export interface ExistingIssue {
  number: number;
  title: string;
  body: string;
  labels: string[];
}

export interface SyncPlan {
  action: "create" | "update" | "close" | "noop";
  title?: string;
  body?: string;
  labels?: string[];
  removeLabels?: string[];
  number?: number;
  comment?: string | null;
  reason: string;
}

export function releaseTrackingDisabled(
  stamp: { release?: string; follow?: boolean } | null,
): boolean;
export function normalizeVersion(value: unknown): string;
export function defaultAssignee(repo: unknown): string;
export function renderIssueBody(input: {
  target: string;
  forkVersion: string;
  gate: GateVerdict;
}): string;
export function planSync(input: {
  target: string;
  gate: GateVerdict;
  forkVersion: string;
  stamp: { release?: string } | null;
  existing: ExistingIssue | null;
}): SyncPlan;
