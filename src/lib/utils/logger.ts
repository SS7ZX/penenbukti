export const logError = (scope: string, error: unknown): void =>
  console.error(`[${scope}]`, error instanceof Error ? error.message : "Unknown error");
