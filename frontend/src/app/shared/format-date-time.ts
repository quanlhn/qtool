const FORMAT = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "short",
  timeStyle: "short",
});
/** Local display of an ISO instant, e.g. "08/12/2026, 09:00" → used in lists of account data. */
export function formatDateTime(iso: string, timeZone?: string): string {
  const date = new Date(iso);
  return timeZone
    ? new Intl.DateTimeFormat("vi-VN", {
        dateStyle: "short",
        timeStyle: "short",
        timeZone,
      }).format(date)
    : FORMAT.format(date);
}
