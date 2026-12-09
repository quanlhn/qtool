import { importProvidersFrom } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { NbThemeModule } from "@nebular/theme";
import { SvgThumbnailComponent } from "./svg-thumbnail.component";
import { SvgThumbnailQueue } from "../services/svg-thumbnail-queue";
import { SvgThumbnail } from "../models/svg-library.models";

const png = (id: string): SvgThumbnail => ({
  itemId: id,
  blob: new Blob(["png"], { type: "image/png" }),
  mimeType: "image/png",
  width: 128,
  height: 128,
  version: 1,
});
describe("FR-06 viewport PNG loading", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("bounds concurrency, cancels queued requests and never reads an original", async () => {
    const finish: (() => void)[] = [];
    const getThumbnail = vi.fn(
      (id: string) =>
        new Promise<SvgThumbnail>((resolve) =>
          finish.push(() => resolve(png(id))),
        ),
    );
    const queue = new SvgThumbnailQueue({ getThumbnail });
    const jobs = Array.from({ length: 8 }, (_, index) =>
      queue.load(String(index)),
    );
    jobs[7].cancel();
    expect(getThumbnail).toHaveBeenCalledTimes(4);
    finish.shift()!();
    await jobs[0].promise;
    await Promise.resolve();
    expect(getThumbnail).toHaveBeenCalledTimes(5);
    for (let index = 0; index < 6; index++) {
      finish.shift()?.();
      await Promise.resolve();
      await Promise.resolve();
    }
    await Promise.all(jobs.map((job) => job.promise));
    expect(getThumbnail).toHaveBeenCalledTimes(7);
  });
  it("does not read inactive cards, ignores stale reads, revokes URLs, and retries PNG errors", async () => {
    const revoke = vi.fn(),
      create = vi.fn(() => "blob:png");
    vi.stubGlobal("URL", { createObjectURL: create, revokeObjectURL: revoke });
    let finish!: (value: SvgThumbnail) => void;
    const getThumbnail = vi.fn(
      () =>
        new Promise<SvgThumbnail>((resolve) => {
          finish = resolve;
        }),
    );
    TestBed.configureTestingModule({
      providers: [
        importProvidersFrom(NbThemeModule.forRoot({ name: "default" })),
        {
          provide: SvgThumbnailQueue,
          useValue: new SvgThumbnailQueue({ getThumbnail }),
        },
      ],
    });
    const fixture = TestBed.createComponent(SvgThumbnailComponent);
    fixture.componentRef.setInput("itemId", "a");
    fixture.componentRef.setInput("name", "arrow.svg");
    fixture.componentRef.setInput("active", false);
    fixture.detectChanges();
    expect(getThumbnail).not.toHaveBeenCalled();
    fixture.componentRef.setInput("active", true);
    fixture.detectChanges();
    expect(getThumbnail).toHaveBeenCalledOnce();
    fixture.componentRef.setInput("active", false);
    fixture.detectChanges();
    finish(png("a"));
    await fixture.whenStable();
    expect(create).not.toHaveBeenCalled();
    getThumbnail.mockImplementationOnce(async () => {
      throw new Error("read");
    });
    fixture.componentRef.setInput("active", true);
    fixture.detectChanges();
    await fixture.whenStable();
    await vi.waitFor(() =>
      expect(fixture.componentInstance.failed()).toBe(true),
    );
    getThumbnail.mockResolvedValueOnce(png("a"));
    fixture.componentInstance.retry();
    fixture.detectChanges();
    await fixture.whenStable();
    await vi.waitFor(() =>
      expect(fixture.componentInstance.url()).toBe("blob:png"),
    );
    fixture.destroy();
    expect(revoke).toHaveBeenCalledExactlyOnceWith("blob:png");
  });
});
