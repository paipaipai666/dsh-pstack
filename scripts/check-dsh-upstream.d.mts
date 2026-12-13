export function channelOf(version: string): string;
export function riskOf(current: string, target: string): string;
export function automergeEligible(risk: string, channel: string, previousChannel: string): boolean;
export function selectTarget(current: string, versions: string[]): string | null;
