import { StopwatchAlarmManagement } from "./stopwatch-alarm.management";
describe("FR-04 stopwatch/alarm management", () => {
  const setup = (audioOk = true) => {
    const clock = { mono: 0, now: new Date(2026, 11, 8, 8, 55).getTime() };
    const sound = {
      unlock: vi.fn(async () => audioOk),
      start: vi.fn(async () => audioOk),
      test: vi.fn(async () => audioOk),
      stop: vi.fn(),
      dispose: vi.fn(),
    };
    const state = new StopwatchAlarmManagement(
      sound,
      { mono: () => clock.mono, now: () => clock.now },
      "Asia/Ho_Chi_Minh",
    );
    return { clock, sound, state };
  };
  it("runs, pauses, resumes and resets the stopwatch; running blocks leaving (US1/AC1, AC2, AC7)", () => {
    const { clock, state } = setup();
    state.start();
    expect(state.active()).toBe(true);
    clock.mono = 10_000;
    state.pause();
    clock.mono = 15_000;
    state.tick();
    expect(state.elapsed()).toBe("00:00:10.0");
    expect(state.active()).toBe(false);
    state.start();
    clock.mono = 18_000;
    state.tick();
    expect(state.elapsed()).toBe("00:00:13.0");
    state.reset();
    state.tick();
    expect(state.stopwatch().status).toBe("idle");
    expect(state.elapsed()).toBe("00:00:00.0");
  });
  it("previews, arms, rings with sound until stopped and can be disarmed (US1/AC3, AC4)", async () => {
    const { clock, sound, state } = setup();
    state.alarmTime.set("09:00");
    expect(state.preview()).toContain("08/12/2026");
    expect(state.preview()).toContain("Asia/Ho_Chi_Minh");
    await state.arm();
    expect(state.alarm().status).toBe("armed");
    expect(state.active()).toBe(true);
    expect(state.audio()).toBe("ready");
    clock.now += 4 * 60_000;
    state.tick();
    expect(state.alarm().status).toBe("armed");
    clock.now += 60_000 + 500;
    state.tick();
    expect(state.alarm().status).toBe("ringing");
    expect(sound.start).toHaveBeenCalledOnce();
    state.tick();
    expect(sound.start).toHaveBeenCalledOnce();
    state.disarm();
    expect(state.alarm().status).toBe("off");
    expect(sound.stop).toHaveBeenCalled();
    await state.arm();
    state.disarm();
    clock.now += 24 * 3600_000;
    state.tick();
    expect(state.alarm().status).toBe("off");
  });
  it("reports missed after a long sleep instead of ringing (US1/AC6)", async () => {
    const { clock, sound, state } = setup();
    state.alarmTime.set("09:00");
    await state.arm();
    clock.now = new Date(2026, 11, 8, 9, 10).getTime();
    state.tick();
    expect(state.alarm().status).toBe("missed");
    expect(state.label()).toBe("09:00");
    expect(sound.start).not.toHaveBeenCalled();
    expect(state.active()).toBe(false);
  });
  it("keeps the visual state when audio is blocked (US1/AC5)", async () => {
    const { clock, state } = setup(false);
    await state.testSound();
    expect(state.audio()).toBe("blocked");
    state.alarmTime.set("08:56");
    await state.arm();
    clock.now += 60_000;
    state.tick();
    await Promise.resolve();
    expect(state.alarm().status).toBe("ringing");
    expect(state.audio()).toBe("blocked");
  });
});
