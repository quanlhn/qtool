import { SvgThumbnail } from "../models/svg-library.models";

interface Job {
  run(): void;
  cancel(): void;
}
/** Four reads at most; leaving the viewport removes work that has not started. */
export class SvgThumbnailQueue {
  private running = 0;
  private readonly waiting: Job[] = [];
  constructor(
    private readonly reader: {
      getThumbnail(id: string): Promise<SvgThumbnail>;
    },
  ) {}
  load(id: string): { promise: Promise<SvgThumbnail | null>; cancel(): void } {
    let cancelled = false,
      started = false;
    let finish!: (value: SvgThumbnail | null) => void;
    let fail!: (reason: unknown) => void;
    const promise = new Promise<SvgThumbnail | null>((resolve, reject) => {
      finish = resolve;
      fail = reject;
    });
    const job: Job = {
      run: () => {
        if (cancelled) return;
        started = true;
        this.running++;
        void this.reader
          .getThumbnail(id)
          .then(
            (value) => finish(cancelled ? null : value),
            (error) => (cancelled ? finish(null) : fail(error)),
          )
          .finally(() => {
            this.running--;
            this.drain();
          });
      },
      cancel: () => {
        cancelled = true;
        if (!started) {
          const index = this.waiting.indexOf(job);
          if (index >= 0) this.waiting.splice(index, 1);
          finish(null);
        }
      },
    };
    this.waiting.push(job);
    this.drain();
    return { promise, cancel: job.cancel };
  }
  private drain(): void {
    while (this.running < 4 && this.waiting.length) this.waiting.shift()!.run();
  }
}
