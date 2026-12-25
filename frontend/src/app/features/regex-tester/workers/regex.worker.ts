/// <reference lib="webworker" />
import { executeRegex } from "../services/regex-engine";
import type {
  RegexRunRequest,
  RegexRunResponse,
} from "../models/regex-worker.models";
addEventListener("message", ({ data }: { data: RegexRunRequest }) => {
  if (data.kind !== "run") return;
  const response: RegexRunResponse = {
    ...executeRegex(data.pattern, data.flags, data.text, data.replacement),
    runId: data.runId,
    inputVersion: data.inputVersion,
  };
  postMessage(response);
});
