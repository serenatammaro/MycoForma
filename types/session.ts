/** Reserved answer id for "Non so". Never equivalent to a negative answer. */
export const UNKNOWN_ANSWER = 'unknown' as const;

export interface SessionStep {
  nodeId: string;
  /** An option id of the question, or UNKNOWN_ANSWER. */
  answer: string;
}

export interface IdentificationSession {
  sessionSchema: 1;
  datasetId: string;
  datasetVersion: string;
  steps: SessionStep[];
  startedAt: string;
  updatedAt: string;
}
