export interface LockMismatch {
  file: string;
  name: string;
  expected: string;
  actual: string | undefined;
}

export function skillFolderHash(skillDir: string): string;
export function lockMismatches(): LockMismatch[];
