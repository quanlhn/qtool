import { computed, signal } from "@angular/core";
import {
  RegexMatch,
  RegexRunResponse,
  RegexRunStatus,
} from "../models/regex-worker.models";
export class RegexRunnerService {
  readonly status = signal(RegexRunStatus.Idle);
  readonly matches = signal<readonly RegexMatch[]>([]);
  readonly replaced = signal<string | undefined>(undefined);
  /** What the browser said about a pattern it refused, "" otherwise. */
  readonly detail = signal("");
  readonly message = computed(
    () =>
      ({
        idle: "Nhập biểu thức và chọn Chạy.",
        running: "Đang thử biểu thức…",
        succeeded: "Đã chạy xong.",
        "no-match": "Không có kết quả khớp.",
        "syntax-error": "Pattern không hợp lệ.",
        "flags-error":
          "Cờ không hợp lệ: u và v không dùng cùng lúc, hoặc trình duyệt này chưa có cờ đó.",
        cancelled: "Đã dừng. Đầu vào được giữ nguyên.",
        "timed-out":
          "Biểu thức quá thời gian 1 giây. Đã hủy, hãy sửa rồi thử lại.",
        "worker-unavailable":
          "Không thể khởi chạy bộ xử lý an toàn. Hãy kiểm tra trình duyệt hoặc kết nối rồi thử lại.",
        "worker-error":
          "Không thể hoàn thành lần chạy. Đầu vào được giữ nguyên.",
      })[this.status()],
  );
  private worker?: Worker;
  private timer?: ReturnType<typeof setTimeout>;
  private runId = "";
  private inputVersion = 0;
  private deadline = 0;
  constructor(
    private readonly factory: () => Worker = () =>
      new Worker(new URL("../workers/regex.worker", import.meta.url), {
        type: "module",
      }),
  ) {}
  private release(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
    if (this.worker) {
      this.worker.onmessage = null;
      this.worker.onerror = null;
      this.worker.onmessageerror = null;
      this.worker.terminate();
      this.worker = undefined;
    }
  }
  private finish(status: RegexRunStatus): void {
    this.release();
    this.status.set(status);
  }
  run(
    pattern: string,
    flags: string,
    text: string,
    inputVersion: number,
    replacement?: string,
  ): void {
    this.release();
    this.runId = crypto.randomUUID();
    this.inputVersion = inputVersion;
    this.deadline = performance.now() + 1000;
    this.clear();
    this.status.set(RegexRunStatus.Running);
    const runId = this.runId;
    try {
      this.worker = this.factory();
      this.worker.onmessage = ({ data }: { data: RegexRunResponse }) => {
        if (
          data.runId !== this.runId ||
          data.inputVersion !== this.inputVersion ||
          this.status() !== RegexRunStatus.Running
        )
          return;
        if (performance.now() >= this.deadline) {
          this.finish(RegexRunStatus.TimedOut);
          return;
        }
        if (data.kind === "error") {
          this.detail.set(data.detail ?? "");
          this.finish(
            data.code === "invalid-flags"
              ? RegexRunStatus.FlagsError
              : data.code === "invalid-pattern"
                ? RegexRunStatus.SyntaxError
                : RegexRunStatus.Error,
          );
          return;
        }
        this.matches.set(data.matches);
        this.replaced.set(data.replaced);
        this.finish(
          data.matches.length
            ? RegexRunStatus.Succeeded
            : RegexRunStatus.NoMatch,
        );
      };
      this.worker.onerror = (event) => {
        event.preventDefault();
        if (this.runId === runId) this.finish(RegexRunStatus.Error);
      };
      this.worker.onmessageerror = () => {
        if (this.runId === runId) this.finish(RegexRunStatus.Error);
      };
      this.timer = setTimeout(
        () => {
          if (this.runId === runId && this.status() === RegexRunStatus.Running)
            this.finish(RegexRunStatus.TimedOut);
        },
        Math.max(0, this.deadline - performance.now()),
      );
      this.worker.postMessage({
        kind: "run",
        runId,
        inputVersion,
        pattern,
        flags,
        text,
        replacement,
      });
    } catch {
      this.finish(RegexRunStatus.Unavailable);
    }
  }
  stop(): void {
    if (this.status() === RegexRunStatus.Running)
      this.finish(RegexRunStatus.Cancelled);
  }
  invalidate(): void {
    this.runId = "";
    this.release();
    this.clear();
    this.status.set(RegexRunStatus.Idle);
  }
  private clear(): void {
    this.matches.set([]);
    this.replaced.set(undefined);
    this.detail.set("");
  }
  destroy(): void {
    this.invalidate();
  }
}
