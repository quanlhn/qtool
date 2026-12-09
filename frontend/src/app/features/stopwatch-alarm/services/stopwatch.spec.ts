import {
  IDLE_STOPWATCH,
  elapsedMs,
  formatElapsed,
  pauseStopwatch,
  startStopwatch,
} from "./stopwatch";
describe("FR-04-W01 stopwatch", () => {
  it("counts 10s run + 3s run and ignores the 5s pause (US1/AC1)", () => {
    let s = startStopwatch(IDLE_STOPWATCH, 1000);
    s = pauseStopwatch(s, 11_000);
    expect(elapsedMs(s, 16_000)).toBe(10_000);
    s = startStopwatch(s, 16_000);
    expect(elapsedMs(s, 19_000)).toBe(13_000);
    s = pauseStopwatch(s, 19_000);
    expect(s).toEqual({ status: "paused", accumulatedMs: 13_000 });
  });
  it("derives elapsed time from marks, ignores invalid repeats and never goes negative", () => {
    const running = startStopwatch(IDLE_STOPWATCH, 500);
    expect(startStopwatch(running, 9_000)).toBe(running);
    expect(pauseStopwatch(IDLE_STOPWATCH, 1)).toBe(IDLE_STOPWATCH);
    expect(elapsedMs(running, 30_500)).toBe(30_000);
    expect(elapsedMs(running, 100)).toBe(0);
  });
  it("formats tenths and more than 24 hours", () => {
    expect(formatElapsed(13_049)).toBe("00:00:13.0");
    expect(formatElapsed(25 * 3600_000 + 61_900)).toBe("25:01:01.9");
  });
});
