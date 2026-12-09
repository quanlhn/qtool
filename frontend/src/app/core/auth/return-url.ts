/** Only same-site paths are accepted as a return target (FR-01-A04): "/x" yes, "//evil" or "https://…" no. */
export function safeReturnUrl(
  value: string | null | undefined,
  fallback = "/",
): string {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.startsWith("/\\")
  )
    return fallback;
  if (value.startsWith("/login") || value.startsWith("/register"))
    return fallback;
  return value;
}
