import { computed, signal } from "@angular/core";
import {
  IDLE_STOPWATCH,
  StopwatchState,
  elapsedMs,
  formatElapsed,
  pauseStopwatch,
  startStopwatch,
} from "./services/stopwatch";
import {
  alarmCheck,
  formatTrigger,
  nextTrigger,
} from "./services/alarm-schedule";
import { AlarmSound } from "./services/alarm-sound";

export type AlarmStatus = "off" | "armed" | "ringing" | "missed";
export interface AlarmState {
  readonly status: AlarmStatus;
  readonly hour: number;
  readonly minute: number;
  readonly triggerAt: number;
}
export interface Clock {
  mono(): number;
  now(): number;
}
type Sound = Pick<AlarmSound, "unlock" | "start" | "test" | "stop" | "dispose">;

export class StopwatchAlarmManagement {
  readonly stopwatch = signal<StopwatchState>(IDLE_STOPWATCH);
  readonly alarm = signal<AlarmState>({
    status: "off",
    hour: 0,
    minute: 0,
    triggerAt: 0,
  });
  readonly audio = signal<"unknown" | "ready" | "blocked">("unknown");
  readonly alarmTime = signal("");
  private readonly nowMono = signal(0);
  private readonly nowMs = signal(0);
  readonly elapsed = computed(() =>
    formatElapsed(elapsedMs(this.stopwatch(), this.nowMono())),
  );
  /** Date the selected time would ring at, shown before arming (FR-04-W02). */
  readonly preview = computed(() => {
    const t = this.parse(this.alarmTime());
    return t
      ? formatTrigger(
          nextTrigger(t.hour, t.minute, new Date(this.nowMs())),
          this.timeZone,
        )
      : "";
  });
  readonly scheduled = computed(() =>
    formatTrigger(new Date(this.alarm().triggerAt), this.timeZone),
  );
  readonly label = computed(
    () =>
      `${String(this.alarm().hour).padStart(2, "0")}:${String(this.alarm().minute).padStart(2, "0")}`,
  );
  readonly active = computed(
    () =>
      this.stopwatch().status === "running" ||
      ["armed", "ringing"].includes(this.alarm().status),
  );
  private timer?: ReturnType<typeof setInterval>;
  private readonly visibility = () => this.tick();

  constructor(
    private readonly sound: Sound,
    private readonly clock: Clock = {
      mono: () => performance.now(),
      now: () => Date.now(),
    },
    readonly timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
  ) {
    this.tick();
  }

  init(): void {
    this.timer = setInterval(() => this.tick(), 100);
    document.addEventListener("visibilitychange", this.visibility);
  }
  destroy(): void {
    clearInterval(this.timer);
    document.removeEventListener("visibilitychange", this.visibility);
    this.sound.dispose();
  }

  start(): void {
    this.stopwatch.update((s) => startStopwatch(s, this.clock.mono()));
    this.tick();
  }
  pause(): void {
    this.stopwatch.update((s) => pauseStopwatch(s, this.clock.mono()));
    this.tick();
  }
  reset(): void {
    this.stopwatch.set(IDLE_STOPWATCH);
  }

  async arm(): Promise<void> {
    const t = this.parse(this.alarmTime());
    if (!t) return;
    this.alarm.set({
      status: "armed",
      ...t,
      triggerAt: nextTrigger(
        t.hour,
        t.minute,
        new Date(this.clock.now()),
      ).getTime(),
    });
    this.audio.set((await this.sound.unlock()) ? "ready" : "blocked");
  }
  disarm(): void {
    this.sound.stop();
    this.alarm.update((a) => ({ ...a, status: "off" }));
  }
  async testSound(): Promise<void> {
    this.audio.set((await this.sound.test()) ? "ready" : "blocked");
  }

  tick(): void {
    this.nowMono.set(this.clock.mono());
    this.nowMs.set(this.clock.now());
    const a = this.alarm();
    if (a.status !== "armed") return;
    const result = alarmCheck(a.triggerAt, this.nowMs());
    if (result === "missed") this.alarm.set({ ...a, status: "missed" });
    if (result === "ring") {
      this.alarm.set({ ...a, status: "ringing" });
      void this.sound
        .start()
        .then((ok) => this.audio.set(ok ? "ready" : "blocked"));
    }
  }

  private parse(value: string): { hour: number; minute: number } | null {
    const m = /^(\d{2}):(\d{2})$/.exec(value);
    if (!m) return null;
    const hour = +m[1],
      minute = +m[2];
    return hour < 24 && minute < 60 ? { hour, minute } : null;
  }
}
