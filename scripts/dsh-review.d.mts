export function isDshPR(branch: string | undefined, body: string | undefined): boolean;
export function fileAllowed(file: string): boolean;
export function manifestBeyondDsh(before: string, after: string): string[];
export function workspaceBeyondDshPin(before: string, after: string): boolean;
export function scopeProblems(files: string[]): string[];
export function verdict(input: {
  branch: string;
  body: string;
  labels: string[];
  baseCatalog: string;
  headCatalog: string;
  files: string[];
  manifestBefore: string;
  manifestAfter: string;
  workspaceBefore: string;
  workspaceAfter: string;
  pinsOk: boolean;
  surfaceOk: boolean;
}): { ok: boolean; reason: string };
