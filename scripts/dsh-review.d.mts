import type { ChangeAssessment, ChangeFile } from "./change-risk.mjs";

export function isDshPR(branch: string | undefined): boolean;
export function verdict(input: {
  branch: string;
  body: string;
  labels: string[];
  baseCatalog: string;
  headCatalog: string;
  files: ChangeFile[];
  manifestBefore?: string;
  manifestAfter?: string;
  workspaceBefore?: string;
  workspaceAfter?: string;
  apiBefore?: unknown;
  apiAfter?: unknown;
  pinsOk: boolean;
  surfaceOk: boolean;
}): { ok: boolean; reason: string; lane?: string; assessment?: ChangeAssessment };
