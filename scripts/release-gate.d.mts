export interface GateVerdict {
  verdict: "run" | "hold";
  target: string;
  dsh: string | null;
  floor: string | null;
  warnings: string[];
  reason: string;
}

export function isRc(version: unknown): boolean;
export function parseFloor(range: unknown): string;
export function pickRc(versions: readonly unknown[], floor: string): string | null;
export function decideGate(input: {
  target: string;
  upstream: unknown;
  versions: readonly unknown[];
  node?: string;
}): GateVerdict;
