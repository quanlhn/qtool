import { COUNT_ERROR, generateAddresses } from "./address-generator";
describe("FR-14 address generator", () => {
  it("creates 100 unique locally administered unicast MACs (US6/AC1)", () => {
    const { addresses = [] } = generateAddresses("mac", "100");
    expect(addresses).toHaveLength(100);
    expect(new Set(addresses).size).toBe(100);
    for (const a of addresses) {
      expect(a).toMatch(/^([0-9a-f]{2}:){5}[0-9a-f]{2}$/);
      expect(parseInt(a.slice(0, 2), 16) & 0b11).toBe(0b10);
    }
  });
  it("creates 100 unique RFC 5952 IPv6 addresses in 2001:db8::/32 (US6/AC2)", () => {
    const { addresses = [] } = generateAddresses("ipv6", "100");
    expect(addresses).toHaveLength(100);
    expect(new Set(addresses).size).toBe(100);
    for (const a of addresses) {
      expect(new URL(`http://[${a}]/`).hostname).toBe(`[${a}]`);
      expect(a.startsWith("2001:db8:")).toBe(true);
    }
  });
  it("compresses the longest zero run and leaves a single zero group alone", () => {
    const fixed = (bytes: number[]) => () => new Uint8Array(bytes);
    expect(
      generateAddresses(
        "ipv6",
        "1",
        fixed([0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]),
      ).addresses,
    ).toEqual(["2001:db8:0:0:1::"]);
    expect(
      generateAddresses(
        "ipv6",
        "1",
        fixed([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      ).addresses,
    ).toEqual(["2001:db8::"]);
    expect(
      generateAddresses(
        "ipv6",
        "1",
        fixed([0, 1, 0, 0, 0, 2, 0, 3, 0, 4, 0x0a, 0xbc]),
      ).addresses,
    ).toEqual(["2001:db8:1:0:2:3:4:abc"]);
    expect(
      generateAddresses("mac", "1", fixed([0xff, 1, 2, 3, 4, 5])).addresses,
    ).toEqual(["fe:01:02:03:04:05"]);
  });
  it("regenerates duplicates and stops if randomness cannot produce enough values", () => {
    const sequence = [
      [1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1],
      [2, 2, 2, 2, 2, 2],
    ];
    let i = 0;
    expect(
      generateAddresses("mac", "2", () => new Uint8Array(sequence[i++]))
        .addresses,
    ).toEqual(["02:01:01:01:01:01", "02:02:02:02:02:02"]);
    expect(
      generateAddresses("mac", "2", () => new Uint8Array(6)).error,
    ).toBeDefined();
  });
  it("validates the count (US6/AC4, edge cases)", () => {
    for (const count of ["0", "2.5", "101", "", "-1", "abc"])
      expect(generateAddresses("mac", count)).toEqual({ error: COUNT_ERROR });
    expect(generateAddresses("mac", " 007 ").addresses).toHaveLength(7);
  });
});
