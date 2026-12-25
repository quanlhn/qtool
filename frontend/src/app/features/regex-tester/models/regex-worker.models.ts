export interface RegexCapture {
  readonly index: number;
  readonly name?: string;
  readonly matched: boolean;
  readonly value: string | null;
}
export interface RegexMatch {
  readonly value: string;
  readonly start: number;
  readonly end: number;
  readonly captures: readonly RegexCapture[];
}
export interface RegexRunRequest {
  readonly kind: "run";
  readonly runId: string;
  readonly inputVersion: number;
  readonly pattern: string;
  readonly flags: string;
  readonly text: string;
  /** Replacement text with $1, $<name>; undefined when only matching. */
  readonly replacement?: string;
}
export type RegexOutcome =
  | {
      readonly kind: "result";
      readonly matches: readonly RegexMatch[];
      readonly replaced?: string;
    }
  | {
      readonly kind: "error";
      readonly code: "invalid-flags" | "invalid-pattern" | "execution-failed";
      /** The browser's own message for a pattern it refuses. */
      readonly detail?: string;
    };
export type RegexRunResponse = RegexOutcome & {
  readonly runId: string;
  readonly inputVersion: number;
};
export enum RegexRunStatus {
  Idle = "idle",
  Running = "running",
  Succeeded = "succeeded",
  NoMatch = "no-match",
  SyntaxError = "syntax-error",
  FlagsError = "flags-error",
  Cancelled = "cancelled",
  TimedOut = "timed-out",
  Unavailable = "worker-unavailable",
  Error = "worker-error",
}
