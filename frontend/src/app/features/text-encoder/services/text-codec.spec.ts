import {
  HASH_UNAVAILABLE,
  decodeBase64,
  decodeUrl,
  encodeBase64,
  encodeUrl,
  generateUuids,
  hashText,
} from "./text-codec";
const text = (r: { ok: boolean; text?: string; error?: string }) =>
  r.ok ? r.text : "LỖI: " + r.error;
const uuids = (r: ReturnType<typeof generateUuids>) =>
  "uuids" in r ? r.uuids : [];
describe("FR-20 text codec", () => {
  it("encodes UTF-8 text to Base64 and back (FR-20-M01)", () => {
    expect(text(encodeBase64("Xin chào 👋", false))).toBe("WGluIGNow6BvIPCfkYs=");
    expect(text(decodeBase64("WGluIGNow6BvIPCfkYs="))).toBe("Xin chào 👋");
    expect(text(decodeBase64(" WGluIGNow6Bv\nIPCfkYs "))).toBe("Xin chào 👋");
    expect(text(encodeBase64("??>>", false))).toBe("Pz8+Pg==");
    expect(text(encodeBase64("??>>", true))).toBe("Pz8-Pg");
    expect(text(decodeBase64("Pz8-Pg"))).toBe("??>>");
    const long = "đ".repeat(100_000);
    expect(text(decodeBase64(text(encodeBase64(long, false))!))).toBe(long);
    expect(text(decodeBase64(""))).toBe("");
  });
  it("tells wrong Base64 from binary data (FR-20-M01)", () => {
    for (const bad of ["A", "abc$", "ab=c", "QQ=", "QUI====", "xin chào"])
      expect(text(decodeBase64(bad))).toContain("Không phải Base64");
    expect(text(decodeBase64("iVBORw0KGgo="))).toContain(
      "8 byte nhưng không phải văn bản UTF-8",
    );
  });
  it("encodes one URL value or a whole address (FR-20-M02)", () => {
    const url = "https://a.vn/tìm kiếm?q=a&b=c d";
    expect(text(encodeUrl("cà phê & trà", "component"))).toBe(
      "c%C3%A0%20ph%C3%AA%20%26%20tr%C3%A0",
    );
    expect(text(encodeUrl(url, "address"))).toBe(
      "https://a.vn/t%C3%ACm%20ki%E1%BA%BFm?q=a&b=c%20d",
    );
    expect(text(decodeUrl(text(encodeUrl(url, "component"))!, false))).toBe(url);
    expect(text(decodeUrl("a+b%2B", true))).toBe("a b+");
    expect(text(decodeUrl("a+b", false))).toBe("a+b");
    expect(text(decodeUrl("100%", false))).toContain("dấu %");
    expect(text(decodeUrl("%FF", false))).toContain("UTF-8");
    expect(text(encodeUrl("\ud800", "component"))).toContain("bị hỏng");
  });
  it("hashes with WebCrypto, known vectors (FR-20-M03)", async () => {
    const hex = Object.fromEntries(
      (await hashText("abc")).map((h) => [h.algorithm, h.hex]),
    );
    expect(hex["SHA-1"]).toBe("a9993e364706816aba3e25717850c26c9cd0d89d");
    expect(hex["SHA-256"]).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
    expect(hex["SHA-384"]).toHaveLength(96);
    expect(hex["SHA-512"].startsWith("ddaf35a193617abacc417349ae204131")).toBe(
      true,
    );
    expect((await hashText(""))[0].hex.startsWith("e3b0c44298fc1c14")).toBe(
      true,
    );
    await expect(
      hashText("a", null as unknown as SubtleCrypto),
    ).rejects.toThrow(HASH_UNAVAILABLE);
  });
  it("makes unique v4 and time-ordered v7 UUIDs (FR-20-M04)", () => {
    const v4 = uuids(generateUuids("v4", "100"));
    expect(new Set(v4).size).toBe(100);
    for (const u of v4)
      expect(u).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
      );
    const now = 0x017f22e279b0; // RFC 9562 appendix A.6 example time
    for (const byte of [0, 255]) {
      const v7 = uuids(
        generateUuids("v7", " 100 ", now, (n) => new Uint8Array(n).fill(byte)),
      );
      expect(v7[0].startsWith("017f22e2-79b0-7")).toBe(true);
      expect(v7[0][19]).toMatch(/[89ab]/);
      expect(new Set(v7).size).toBe(100);
      expect([...v7].sort()).toEqual(v7);
    }
    for (const bad of ["0", "101", "1.5", "", "abc", "-1"])
      expect(generateUuids("v4", bad)).toHaveProperty("error");
  });
});
