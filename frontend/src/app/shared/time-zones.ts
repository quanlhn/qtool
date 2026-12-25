/** Names of the same zone that browsers still report; the server and this app use the current one. */
const RENAMED: Readonly<Record<string, string>> = {
  "Asia/Saigon": "Asia/Ho_Chi_Minh",
  "Asia/Calcutta": "Asia/Kolkata",
  "Asia/Katmandu": "Asia/Kathmandu",
  "Asia/Rangoon": "Asia/Yangon",
  "Europe/Kiev": "Europe/Kyiv",
};
const VIETNAM = "Asia/Ho_Chi_Minh";
const current = (zone: string) => RENAMED[zone] ?? zone;

export const deviceTimeZone = (): string =>
  current(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");

export interface TimeZoneOption {
  readonly value: string;
  readonly label: string;
}

/**
 * Options for a time zone select: Vietnam, the device zone and UTC first. The saved zone is always there, even when
 * this browser does not list its name; otherwise the select would silently show another zone (FR-02-R01, FR-17-D03).
 */
export function timeZoneOptions(saved = ""): readonly TimeZoneOption[] {
  const listed =
    (
      Intl as unknown as { supportedValuesOf?(key: string): string[] }
    ).supportedValuesOf?.("timeZone") ?? [];
  return [
    ...new Set([
      VIETNAM,
      ...(saved ? [saved] : []),
      deviceTimeZone(),
      "UTC",
      ...listed.map(current),
    ]),
  ].map((value) => ({ value, label: label(value) }));
}
const label = (zone: string) =>
  zone === VIETNAM
    ? "Việt Nam (UTC+7, Asia/Ho_Chi_Minh)"
    : zone.replaceAll("_", " ");
