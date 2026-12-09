import { RegexDraftStore } from "./regex-draft.store";
describe("FR-10 draft handoff", () => {
  it("consumes only the relevant pending attempt and replaces fields atomically", () => {
    const draft = new RegexDraftStore();
    draft.edit("text", "my draft");
    const first = draft.queue("hex-color"),
      second = draft.queue("digits");
    draft.consume(first);
    expect(draft.pendingAttemptId()).toBe(second);
    expect(draft.text()).toBe("my draft");
    draft.apply({
      id: "digits",
      pattern: "[0-9]+",
      flags: "",
      matchingExample: "123",
    });
    expect(draft.pendingPresetId()).toBeNull();
    expect(draft.text()).toBe("123");
    expect(draft.lastAppliedPresetId()).toBe("digits");
  });
});
