export function manifestBeyondDsh(before: string, after: string): string[];
export function workspaceBeyondDshPin(
  before: string | undefined,
  after: string | undefined,
): boolean;
export function apiDrift(
  before: { packages?: Record<string, { exports?: string[] }> } | undefined,
  after: { packages?: Record<string, { exports?: string[] }> } | undefined,
): string[];
export function assessInvariants(input: {
  base: string;
  head?: string;
  read?: (rev: string, file: string) => string | undefined;
}): { fatal: string[]; hard_stops: string[]; deep: boolean; summary: string };
