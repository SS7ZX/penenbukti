import type { BatchStatus } from "../../types/batch";

const TRANSITIONS: Record<BatchStatus, readonly BatchStatus[]> = {
  DRAFT: ["INGESTING"],
  INGESTING: ["BLOCKED_NEEDS_CLARIFICATION", "READY_FOR_APPROVAL", "FAILED_SYSTEM"],
  BLOCKED_NEEDS_CLARIFICATION: ["INGESTING", "READY_FOR_APPROVAL"],
  READY_FOR_APPROVAL: ["PUBLISHED", "BLOCKED_NEEDS_CLARIFICATION"], // downgrade on failed re-validation
  PUBLISHED: ["SAMPLE_ORDERED"],
  SAMPLE_ORDERED: [],
  FAILED_SYSTEM: ["INGESTING"],
};

export class StateTransitionError extends Error {
  readonly httpStatus = 409;
  constructor(from: BatchStatus, to: BatchStatus) {
    super(`Status batch tidak dapat diubah dari ${from} ke ${to}.`);
    this.name = "StateTransitionError";
  }
}

export function assertTransition(from: BatchStatus, to: BatchStatus): void {
  if (!TRANSITIONS[from].includes(to)) throw new StateTransitionError(from, to);
}
