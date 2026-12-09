import { RegexRunnerService } from "./regex-runner.service";
import { RegexRunStatus } from "../models/regex-worker.models";
describe("FR-11 worker lifecycle", () => {
  afterEach(() => vi.useRealTimers());
  it("terminates at deadline, rejects stale results and can run again", () => {
    vi.useFakeTimers();
    const workers: {
      postMessage: ReturnType<typeof vi.fn>;
      terminate: ReturnType<typeof vi.fn>;
      onmessage: ((event: MessageEvent) => void) | null;
      onerror: null;
      onmessageerror: null;
    }[] = [];
    const runner = new RegexRunnerService(() => {
      const w = {
        postMessage: vi.fn(),
        terminate: vi.fn(),
        onmessage: null,
        onerror: null,
        onmessageerror: null,
      };
      workers.push(w);
      return w as unknown as Worker;
    });
    runner.run("a", "g", "a", 1);
    const oldHandler = workers[0].onmessage!,
      oldRequest = workers[0].postMessage.mock.calls[0][0];
    vi.advanceTimersByTime(1001);
    expect(runner.status()).toBe(RegexRunStatus.TimedOut);
    expect(workers[0].terminate).toHaveBeenCalledOnce();
    runner.run("b", "", "b", 2);
    oldHandler({
      data: { kind: "result", ...oldRequest, matches: [{ value: "a" }] },
    } as MessageEvent);
    expect(runner.matches()).toEqual([]);
    runner.stop();
    expect(runner.status()).toBe(RegexRunStatus.Cancelled);
    expect(workers[1].terminate).toHaveBeenCalledOnce();
    runner.destroy();
    expect(vi.getTimerCount()).toBe(0);
  });
});
