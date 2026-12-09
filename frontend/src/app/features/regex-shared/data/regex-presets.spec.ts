import { REGEX_PRESETS } from "./regex-presets";
import { executeRegex } from "../../regex-tester/services/regex-engine";
describe("FR-10 canonical presets", () => {
  it("matches documented examples, rejects negatives and trailing newlines", () => {
    expect(REGEX_PRESETS).toHaveLength(4);
    for (const preset of REGEX_PRESETS) {
      const yes = executeRegex(
        preset.pattern,
        preset.flags,
        preset.matchingExample,
      );
      expect(yes.kind === "result" && yes.matches.length === 1).toBe(true);
      for (const text of [
        ...preset.nonMatchingExamples,
        preset.matchingExample + "\n",
      ]) {
        const no = executeRegex(preset.pattern, preset.flags, text);
        expect(no.kind === "result" && no.matches.length === 0).toBe(true);
      }
    }
  });
});
