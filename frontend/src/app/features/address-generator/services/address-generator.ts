export type AddressKind = "mac" | "ipv6";
export const COUNT_ERROR = "Số lượng phải là số nguyên từ 1 đến 100.";
const hex = (b: number) => b.toString(16).padStart(2, "0");
const mac = (b: Uint8Array) =>
  [(b[0] | 0x02) & 0xfe, ...b.subarray(1, 6)].map(hex).join(":"); // locally administered, unicast
/** 2001:db8::/32 + 96 random bits, compressed per RFC 5952. */
function ipv6(b: Uint8Array): string {
  const groups = [
    0x2001,
    0xdb8,
    ...Array.from({ length: 6 }, (_, i) => (b[i * 2] << 8) | b[i * 2 + 1]),
  ].map((g) => g.toString(16));
  let best = -1,
    bestLength = 1;
  for (let i = 0; i < 8;) {
    let j = i;
    while (j < 8 && groups[j] === "0") j++;
    if (j - i > bestLength) {
      best = i;
      bestLength = j - i;
    }
    i = j + 1;
  }
  return best < 0
    ? groups.join(":")
    : `${groups.slice(0, best).join(":")}::${groups.slice(best + bestLength).join(":")}`;
}
export function generateAddresses(
  kind: AddressKind,
  count: string,
  random: (n: number) => Uint8Array = (n) =>
    crypto.getRandomValues(new Uint8Array(n)),
): { error?: string; addresses?: string[] } {
  const text = count.trim();
  if (!/^\d+$/.test(text) || +text < 1 || +text > 100)
    return { error: COUNT_ERROR };
  const wanted = +text,
    unique = new Set<string>();
  for (
    let attempt = 0;
    unique.size < wanted && attempt < wanted * 50;
    attempt++
  )
    unique.add(kind === "mac" ? mac(random(6)) : ipv6(random(12)));
  return unique.size === wanted
    ? { addresses: [...unique] }
    : { error: "Không sinh đủ địa chỉ khác nhau, hãy thử lại." };
}
