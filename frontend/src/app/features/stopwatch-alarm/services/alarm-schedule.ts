export const MISSED_AFTER_MS = 60_000;
/** Next local wall-clock occurrence; a time in the current minute counts as passed (FR-04-W02). */
export function nextTrigger(hour: number, minute: number, now: Date): Date {
  const today = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    hour,
    minute,
  );
  // Rebuild from date parts instead of adding 24h so DST days keep the chosen wall-clock time.
  return today.getTime() > now.getTime()
    ? today
    : new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
        hour,
        minute,
      );
}
export const alarmCheck = (
  triggerAt: number,
  nowMs: number,
): "wait" | "ring" | "missed" =>
  nowMs < triggerAt
    ? "wait"
    : nowMs - triggerAt > MISSED_AFTER_MS
      ? "missed"
      : "ring";
export const formatTrigger = (at: Date, timeZone: string): string =>
  new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(at) + ` (${timeZone})`;
