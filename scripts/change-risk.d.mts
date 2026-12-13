export interface ChangeFile {
  path: string;
  additions?: number;
  deletions?: number;
}

export interface ChangeStats {
  handLoc: number;
  handFiles: number;
  vendorLoc: number;
  vendorFiles: number;
  docsLoc: number;
  docsFiles: number;
  metaLoc: number;
  metaFiles: number;
  testLoc: number;
  testFiles: number;
  testsDeleted: number;
  dirs: number;
  dirList: string[];
  sourceFiles: string[];
  sourceChanged: boolean;
  presetChanged: boolean;
  protectedFiles: string[];
  securityFiles: string[];
}

export interface ChangeAssessment {
  lane: "green" | "yellow" | "red";
  depth: "light" | "deep";
  prior: string;
  fatal: string[];
  hardStops: string[];
  stats: ChangeStats;
  api: { removedExports: string[] };
  reasons: string[];
}

export function fileClass(file: string): string;
export function diffStats(files: ChangeFile[]): ChangeStats;
export function scopeProblems(files: Array<string | ChangeFile>): string[];
export function fileAllowed(file: string): boolean;
export function manifestBeyondVersion(before: string, after: string): string[];
export function manifestBeyondDsh(before: string, after: string): string[];
export function workspaceBeyondDshPin(before: string, after: string): boolean;
export function apiDrift(
  before: { packages?: Record<string, { imported?: string[]; exports?: string[] }> } | undefined,
  after: { packages?: Record<string, { imported?: string[]; exports?: string[] }> } | undefined,
): { removedExports: string[] };
export function assessChange(input: {
  kind?: "dsh" | "pstack";
  prior: string;
  files: ChangeFile[];
  apiBefore?: unknown;
  apiAfter?: unknown;
  manifestBefore?: string;
  manifestAfter?: string;
  workspaceBefore?: string;
  workspaceAfter?: string;
  metadata?: { known?: boolean; channel?: string; previousChannel?: string; profile?: string };
  gates?: { pinsOk?: boolean; surfaceOk?: boolean };
}): ChangeAssessment;
