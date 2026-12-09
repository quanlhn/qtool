/** Web Audio beeper without asset files (research R3). Every method reports false when the browser blocks audio. */
export class AlarmSound {
  private context?: AudioContext;
  private oscillator?: OscillatorNode;
  private timer?: ReturnType<typeof setInterval>;
  private testTimer?: ReturnType<typeof setTimeout>;
  /** Create/resume the context; call it from a user gesture so later rings are allowed. */
  async unlock(): Promise<boolean> {
    try {
      this.context ??= new AudioContext();
      // resume() stays pending while autoplay policy blocks audio, so give it a short deadline.
      if (this.context.state !== "running")
        await Promise.race([
          this.context.resume(),
          new Promise((resolve) => setTimeout(resolve, 300)),
        ]);
      return this.context.state === "running";
    } catch {
      return false;
    }
  }
  async start(): Promise<boolean> {
    if (!(await this.unlock()) || !this.context) return false;
    this.stop();
    const gain = this.context.createGain(),
      oscillator = this.context.createOscillator();
    oscillator.type = "square";
    oscillator.frequency.value = 880;
    gain.gain.value = 0.15;
    oscillator.connect(gain).connect(this.context.destination);
    oscillator.start();
    this.oscillator = oscillator;
    this.timer = setInterval(() => {
      gain.gain.value = gain.gain.value ? 0 : 0.15;
    }, 400);
    return true;
  }
  async test(): Promise<boolean> {
    const ok = await this.start();
    if (ok) this.testTimer = setTimeout(() => this.stop(), 1200);
    return ok;
  }
  stop(): void {
    clearInterval(this.timer);
    clearTimeout(this.testTimer);
    try {
      this.oscillator?.stop();
    } catch {
      /* already stopped */
    }
    this.oscillator?.disconnect();
    this.oscillator = undefined;
  }
  dispose(): void {
    this.stop();
    void this.context?.close().catch(() => undefined);
    this.context = undefined;
  }
}
