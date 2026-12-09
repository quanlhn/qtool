export type StopwatchStatus = "idle" | "running" | "paused";
export interface StopwatchState {
  readonly status: StopwatchStatus;
  readonly accumulatedMs: number;
  readonly segmentStart?: number;
}
export const IDLE_STOPWATCH: StopwatchState = {
  status: "idle",
  accumulatedMs: 0,
};
// nowMono comes from performance.now(): monotonic, so system clock changes cannot move it backwards (FR-04-W01).
export const elapsedMs = (s: StopwatchState, nowMono: number): number =>
  s.accumulatedMs +
  (s.status === "running"
    ? Math.max(0, nowMono - (s.segmentStart ?? nowMono))
    : 0);
export const startStopwatch = (
  s: StopwatchState,
  nowMono: number,
): StopwatchState =>
  s.status === "running"
    ? s
    : {
        status: "running",
        accumulatedMs: s.accumulatedMs,
        segmentStart: nowMono,
      };
export const pauseStopwatch = (
  s: StopwatchState,
  nowMono: number,
): StopwatchState =>
  s.status !== "running"
    ? s
    : { status: "paused", accumulatedMs: elapsedMs(s, nowMono) };
export const formatElapsed = (ms: number): string => {
  const tenths = Math.floor(ms / 100),
    pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(tenths / 36000))}:${pad(Math.floor(tenths / 600) % 60)}:${pad(Math.floor(tenths / 10) % 60)}.${tenths % 10}`;
};
