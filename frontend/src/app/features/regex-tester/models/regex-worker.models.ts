export interface RegexCapture {
  readonly index: number;
  readonly matched: boolean;
  readonly value: string | null;
}
export interface RegexMatch {
  readonly value: string;
  readonly start: number;
  readonly end: number;
  readonly captures: readonly RegexCapture[];
  readonly namedCaptures: readonly {
    name: string;
    matched: boolean;
    value: string | null;
  }[];
}
export interface RegexRunRequest {
  readonly kind: "run";
  readonly runId: string;
  readonly inputVersion: number;
  readonly pattern: string;
  readonly flags: string;
  readonly text: string;
}
export type RegexOutcome =
  | { readonly kind: "result"; readonly matches: readonly RegexMatch[] }
  | {
      readonly kind: "error";
      readonly code: "invalid-flags" | "invalid-pattern" | "execution-failed";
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
